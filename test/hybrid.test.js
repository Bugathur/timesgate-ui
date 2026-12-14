const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const vm=require('node:vm');
const {createCanvas}=require('@napi-rs/canvas');
const {prepare}=require('../dashboard/theme-packages');
const {registry}=require('../dashboard/theme-registry');
const {rendererScript}=require('../dashboard/theme-gallery');
const {byteLength}=require('../hybrid/player');
const {drawFrame,syncPackages}=require('../dashboard/renderer');
const demo=require('../public/theme-demo');
const dir=process.env.TG_THEME_DIR=fs.mkdtempSync(path.join(os.tmpdir(),'tg-shaders-'));
test.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
const manifest={...require('../themes/fjord/manifest.json'),id:'ice-test',name:'Ice Test'};
const bytes=Buffer.alloc(byteLength);
for(let f=0;f<byteLength/17152;f++)bytes[f*17152]=f;
const packet={manifest,source:bytes.toString('base64')};

test('hybrid validates fixed-size pixels and built-in type styles',()=>{
  assert.throws(()=>prepare({...packet,source:'invalid'}));
  assert.throws(()=>prepare({...packet,manifest:{...manifest,style:'unknown'}}));
  assert.throws(()=>prepare({...packet,source:'?'+packet.source.slice(1)}));
});
test('hybrid states, static frames, browser bundle and all five widgets',()=>{
  const pkg=prepare(packet);
  syncPackages([pkg]);
  const context={window:{}};
  vm.runInNewContext(rendererScript(),context);
  const browser=context.window.TGRenderer;
  browser.syncPackages([pkg]);
  const a=createCanvas(128,128),b=createCanvas(128,128);
  for(const [id,d] of Object.entries(demo('active'))){
    const slide=d.slides?.[0]||d;
    drawFrame(a,id,slide,manifest.name,1700);
    browser.drawFrame(b,id,slide,manifest.name,1700);
    assert.deepEqual(a.data(),b.data());
  }
  function pixel(mode,t){
    drawFrame(a,'uptime',demo(mode).uptime,manifest.name,t);
    return a.getContext('2d').getImageData(64,54,1,1).data[0];
  }
  assert.equal(pixel('idle',0),0);
  assert.equal(pixel('idle',100),3);
  assert.equal(pixel('error',5000),660%256);
  syncPackages([]);
});
test('custom hybrid UI preserves atlas, draws selected widgets and rejects unsafe code',()=>{
  const custom=ui=>prepare({...packet,manifest:{...manifest,full:['calendar'],ui}});
  assert.throws(()=>custom('eval("x")'));
  const pkg=custom("if(sample('duration')==='16ч 48м')rect(0,0,10,10,'#00ff00');");
  const context={window:{}};
  vm.runInNewContext(rendererScript(),context);
  for(const renderer of [require('../dashboard/renderer'),context.window.TGRenderer]){
    renderer.syncPackages([pkg]);
    const c=createCanvas(128,128),g=c.getContext('2d');
    renderer.drawFrame(c,'calendar',{minutes:1008},pkg.name,100);
    assert.deepEqual([...g.getImageData(1,1,1,1).data],[0,255,0,255]);
    assert.equal(g.getImageData(64,64,1,1).data[0],3);
    renderer.drawFrame(c,'uptime',demo('active').uptime,pkg.name,100);
    const expected=createCanvas(128,128);
    renderer.syncPackages([prepare(packet)]);
    renderer.drawFrame(expected,'uptime',demo('active').uptime,pkg.name,100);
    assert.deepEqual(c.data(),expected.data());
    renderer.syncPackages([]);
  }
});
test('hybrid install, cached frames, invalid update, reload and removal',async()=>{
  const manager=registry({},()=>true,()=>{});
  const call=(path,body,method='POST',res)=>manager.request({local:true,method,path,body},res);
  await call('/install',packet);
  const meta=manager.catalog().packages.find(p=>p.id===manifest.id);
  assert.ok(meta.digest && !meta.atlas);
  let frame;
  await call('/frames/'+meta.digest,null,'GET',{writeHead(){},end(data){frame=data}});
  assert.deepEqual(frame,bytes);
  await assert.rejects(call('/install',{manifest,source:''}));
  assert.ok(fs.statSync(path.join(dir,'registry.json')).size<4096);
  syncPackages([]);
  const fresh=registry({},()=>true,()=>{});
  assert.equal(fresh.catalog().packages.find(p=>p.id===manifest.id).digest,meta.digest);
  await fresh.request({local:true,method:'DELETE',path:'/'+manifest.id});
  assert.ok(!fs.existsSync(path.join(dir,meta.digest+'.frames')));
});
