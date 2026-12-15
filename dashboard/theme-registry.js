const fs=require('node:fs');
const path=require('node:path');
const {fork}=require('node:child_process');
const {randomUUID}=require('node:crypto');
const {defaults,prepare}=require('./theme-packages');
const {themes,syncPackages}=require('./renderer');
const {widgets}=require('./theme-settings');
const {check,local}=require('./common');

function render(packet,preview) {
  return new Promise((resolve,reject)=>{
    const child=fork(path.join(__dirname,'theme-check.js'),[],{
      execArgv:['--max-old-space-size=256'], timeout:60000, env:{LANG:'C.UTF-8'}
    });
    child.once('error',reject);
    child.once('exit',()=>reject(Error('Theme rendering stopped or timed out')));
    child.once('message',result=>{
      if(result.error) reject(Object.assign(Error(result.error),{status:400}));
      else resolve(result);
    });
    child.send({packet,preview});
  });
}

function registry(colors,canRemove,changed) {
  const dir=process.env.TG_THEME_DIR || path.join(__dirname,'../runtime/themes');
  const file=path.join(dir,'registry.json');
  const entries=new Map(defaults.map(packet=>[packet.manifest.id,{packet,bundled:true}]));
  const listeners=new Set();
  let revision=randomUUID(),busy=false;
  function verify(packet) {
    let pkg;
    try { pkg=prepare(packet); }
    catch(e) { throw Object.assign(e,{status:400}); }
    const prev=entries.get(pkg.id);
    check(prev ? prev.packet.manifest.name===pkg.name :
      !Object.hasOwn(themes,pkg.name) && ![...entries.values()].some(e=>e.packet.manifest.name===pkg.name),
      'Theme ID and name must be unique and stable',409);
    return pkg;
  }
  // The registry is the atomic commit point. Immutable atlases stay outside
  // its JSON so changing one package never rewrites every animation.
  const frameFile=digest=>path.join(dir,digest+'.frames');
  function packetFor(entry) {
    return entry.frames ? {manifest:entry.packet.manifest,source:entry.frames.toString('base64')} : entry.packet;
  }
  if(fs.existsSync(file)) {
    for(const entry of JSON.parse(fs.readFileSync(file,'utf8'))) {
      if(entry.packet.manifest.apiVersion===2 && entry.packet.manifest.canvas!==true){
        check(/^[0-9a-f]{64}$/.test(entry.digest),'Invalid frame digest');
        entry.frames=fs.readFileSync(frameFile(entry.digest));
      }
      const pkg=verify(packetFor(entry));
      if(entry.frames)check(pkg.digest===entry.digest,'Corrupt hybrid frames');
      entry.prepared=pkg;
      entries.set(pkg.id,entry);
    }
  }
  let packages=[];
  function refresh() {
    for(const pkg of packages) delete colors[pkg.name];
    packages=[...entries.values()].map(e=>e.prepared||prepare(e.packet));
    syncPackages(packages);
    for(const pkg of packages) colors[pkg.name]=pkg.palette[1];
    revision=randomUUID();
    for(const res of listeners) res.write('data: '+revision+'\n\n');
  }
  refresh();
  function commit(id,entry) {
    const next=new Map(entries);
    if(entry) next.set(id,entry);
    else next.delete(id);
    fs.mkdirSync(dir,{recursive:true});
    if(entry?.frames){
      const target=frameFile(entry.digest);
      fs.writeFileSync(target+'.tmp',entry.frames,{mode:0o600});
      fs.renameSync(target+'.tmp',target);
    }
    const records=[...next.values()].filter(e=>!e.bundled).map(({packet,digest})=>({packet,digest}));
    fs.writeFileSync(file+'.tmp',JSON.stringify(records),{mode:0o600});
    fs.renameSync(file+'.tmp',file);
    const previous=entries.get(id)?.digest;
    if(entry) entries.set(id,entry);
    else entries.delete(id);
    refresh();
    if(previous && !packages.some(p=>p.digest===previous)){
      try {fs.unlinkSync(frameFile(previous));} catch(e) {if(e.code!=='ENOENT')console.warn('Unused theme frames:',e.code);}
    }
  }
  function info({atlas,...meta}) { return meta; }
  function catalog() {
    return {revision,packages:packages.map(info),colors};
  }
  async function request(ctx,res) {
    local(ctx);
    const {method,path:route,body}=ctx;
    if(method==='GET' && route==='/installed') return packages.map(({tree,atlas,...meta})=>meta);
    if(method==='GET' && route.startsWith('/frames/')){
      const pkg=packages.find(p=>p.digest && route==='/frames/'+p.digest);
      check(pkg,'Unknown frame set',404);
      res.writeHead(200,{'Content-Type':'application/octet-stream','Cache-Control':'private, max-age=31536000, immutable'});
      res.end(pkg.atlas);
      return;
    }
    if(method==='GET' && route==='/events') {
      res.writeHead(200,{'Content-Type':'text/event-stream','X-Accel-Buffering':'no'});
      res.write('data: '+revision+'\n\n');
      listeners.add(res);
      res.once('close',()=>listeners.delete(res));
      return;
    }
    check(!busy,'Theme rendering in progress',409);
    busy=true;
    try {
      if(method==='DELETE') {
        const id=route.slice(1), old=entries.get(id);
        check(old,'Unknown package',404);
        check(!defaults.some(p=>p.manifest.id===id),'Bundled package',409);
        check(canRemove(old.packet.manifest.name),'Theme in use',409);
        commit(id,null);
        changed(old.packet.manifest.name,true);
        return {removed:id};
      }
      check(method==='POST' && ['/install','/preview'].includes(route),'Unknown route',404);
      const old=entries.get(body?.manifest?.id ?? body?.id);
      if(route==='/preview') {
        check(old && widgets.includes(body.widget) && ['active','idle','error'].includes(body.mode),'Invalid preview');
        const result=await render(packetFor(old),{widget:body.widget,mode:body.mode});
        return Buffer.from(result.gif,'base64');
      }
      const packet={manifest:body?.manifest,source:body?.source};
      check(JSON.stringify(packet.manifest||{}).length<=16384,'Manifest too large');
      const pkg=verify(packet);
      await render(packet);
      commit(pkg.id,pkg.atlas
        ? {packet:{manifest:packet.manifest},digest:pkg.digest,frames:pkg.atlas,prepared:pkg}
        : {packet,prepared:pkg});
      changed(pkg.name);
      return {ok:true,id:pkg.id,name:pkg.name};
    } finally { busy=false; }
  }
  return {request,catalog,get revision(){return revision;}};
}
module.exports={registry};
