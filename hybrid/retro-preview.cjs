// Run from timesgate-ui with gifuct-js on NODE_PATH. Only local trusted packages.
const fs=require('node:fs'),{parseGIF,decompressFrame}=require('gifuct-js');
const {createCanvas,ImageData}=require('@napi-rs/canvas'),{GIFEncoder,quantize,applyPalette}=require('gifenc');
const demo=require('../public/theme-demo'),{artwork}=require('../dashboard/art'),R=require('../dashboard/renderer'),P=require('../dashboard/theme-packages');
const names='xenozoo rainblock saltjet mammoth plasmatic cryodrift gantry discotron lunacircus pneuma'.split(' '),ids=Object.keys(demo('active'));
const root=process.env.OUT||'/tmp/tg80';fs.mkdirSync(root,{recursive:true});
const file=(n,i)=>`${root}/${n}-${i}.gif`;
async function build(n){
 const packet=await P.buildPackage('themes/'+n),pkg=P.prepare(packet);R.syncPackages([pkg]);
 if(process.env.AUDIT){
  // Hold all Canvas geometry still. Only the baked light field changes.
  const {player}=require('./player'),canvas=createCanvas(128,128),g=canvas.getContext('2d');
  const dark=player({...pkg,atlas:Buffer.alloc(pkg.atlas.length)}),normal=player(pkg);
  const paint=require('./'+n+'/scene').paint;
  const count=ids.map(id=>{
   const sample=demo('active')[id],data=sample.slides?.[0]||sample;
   function render(bg,t){bg(g,id,data,t,true);g.save();paint(g,id,data,.2);g.restore();return g.getImageData(0,0,128,128).data}
   const off=render(dark,0),start=render(normal,0),other=render(normal,.34);
   let pixels=0,animated=0;
   for(let p=0;p<start.length;p+=4){
    const diff=b=>Math.max(...[0,1,2].map(k=>Math.abs(start[p+k]-b[p+k])));
    if(diff(off)>3)pixels++;if(diff(other)>3)animated++;
   }
   return `${pixels}:${animated}`;
  });
  console.log(n,count.join(' '));
  fs.writeFileSync(`${root}/${n}.packet`,JSON.stringify(packet));
 }
 const a=demo('active'),b=demo('error'),c=demo('idle'),r=ids[3],h=ids[4];
 b.paseo.rows.forEach((v,i)=>v.agents=[[4,1,3,2],[2,1,0,0],[0,1,2,0]][i]);
 b.calendar={...c.calendar,minutes:3,urgent:true,progress:90};
 b.uptime.rows[1].history=['up','warn'];
 b[r].slides[0].metrics=[['CPU',100],['RAM',0],['GPU',null],['GTEMP',95],['DISK',89]];
 b[h].slides[0].entry={created:2,merged:12,previousCreated:6,previousMerged:5};
 const report=[];
 for(const [j,set] of [a,b,c].entries())for(const [i,id] of ids.entries()){
  const start=performance.now(),{gif}=artwork(id)(set[id],pkg.name,true,''),ms=Math.round(performance.now()-start);
  fs.writeFileSync(file(n,i+5*j),gif);
  const frames=parseGIF(gif).frames.filter(x=>x.image),seconds=frames.reduce((s,f)=>s+f.gce.delay,0)/100;
  report.push({id,j,ms,bytes:gif.length,seconds,fps:frames.length/seconds});
 }
 const long='Межпланетная экспедиция',tile=createCanvas(128,128);
 for(const [i,arr] of [[{rows:[]},{rows:[{name:long,state:'up',history:['up']}]}],
 [{rows:[]},...[[0,0,6,0],[0,0,0,0],[123,456,789,100]].flatMap(agents=>{const rows=[{name:long,agents},{name:'Delta',status:'OFFLINE'},{name:'Atlas',status:'PASEO OFF'}];return [{rows},{rows:[...rows].reverse()}]})],
 [demo('error').calendar,...[1008,60,45].map(minutes=>({...c.calendar,title:long,minutes,warning:true,live:true}))],
 ...[[[100,0,4,50,22],[4,0,100,50,22],[null,null,null,null,null]].map(v=>({name:long,metrics:['CPU','VRAM','GPU','GTEMP','DISK'].map((k,i)=>[k,v[i]])}))],
 [{entry:null,stale:true},...[{created:17},{merged:17}].map(o=>({entry:{...a[h].slides[0].entry,...o}}))]].entries()){
  const hashes=arr.map((d,k)=>{
   const {gif}=artwork(ids[i])(d,pkg.name,true,'');
   fs.writeFileSync(file(n,`edge${i}-${k}`),gif);
   return [0,1200,2500,4900].map(t=>{R.drawFrame(tile,ids[i],d,pkg.name,t);return require('node:crypto').createHash('sha256').update(tile.data()).digest('hex')}).join()
  });
  if(new Set(hashes).size!==arr.length)console.warn(n,ids[i],'duplicate');
 }
 fs.writeFileSync(`${root}/${n}.json`,JSON.stringify(report));console.log(n,report.slice(0,5).map(x=>[x.fps,Math.round(x.bytes/1024),x.ms].join('/')).join(' '));
}
function film(n,i){
 const parsed=parseGIF(fs.readFileSync(file(n,i))),canvas=createCanvas(128,128),g=canvas.getContext('2d');
 let at=0;const frames=[];
 for(const f of parsed.frames){if(!f.image)continue;if(at>=5000)break;
  const {patch,dims:{left,top,width,height},delay}=decompressFrame(f,parsed.gct,true);
  const p=g.getImageData(left,top,width,height);for(let k=0;k<patch.length;k+=4)if(patch[k+3])p.data.set(patch.subarray(k,k+4),k);
  g.putImageData(p,left,top);at+=delay;frames.push([at,g.getImageData(0,0,128,128)]);
 }
 return t=>frames.find(([end])=>end>t)[1];
}
function sheet(name,list,cols=5,scale=1){
 const films=list.map(x=>film(...x)),w=128*cols,h=128*list.length/cols,c=createCanvas(w,h),g=c.getContext('2d'),enc=GIFEncoder();
 const timeline=require('../dashboard/timeline');
 for(let k=0;k<timeline.cycleFrames;k++){
  films.forEach((f,i)=>g.putImageData(f(Math.round(k*100/timeline.fps)*10),i%cols*128,Math.floor(i/cols)*128));
  if([0,21,49].includes(k))fs.writeFileSync(`${root}/${name}-${k}.png`,c.toBuffer('image/png'));
  const p=g.getImageData(0,0,w,h).data,palette=quantize(p,256),idx=applyPalette(p,palette),s=w*scale;
  const out=scale===1?idx:Uint8Array.from({length:s*h*scale},(_,j)=>idx[Math.floor(j/s/scale)*w+Math.floor(j%s/scale)]);
  enc.writeFrame(out,s,h*scale,{palette,delay:timeline.delay(k),repeat:0});
 }
 enc.finish();fs.writeFileSync(`${root}/${name}.gif`,enc.bytes());
}
async function main(){
 const args=process.argv.slice(2);
 if(args[0]!=='show'){for(const n of args.length?args:names)try{await build(n)}catch(e){console.error(n,e.message);process.exitCode=1}return}
 const row=(n,j=0)=>ids.map((_,i)=>[n,i+j]);
 for(const n of names){sheet(n,row(n));sheet(n+'-red',row(n,5))}
 sheet('matrix',names.flatMap(n=>row(n)));sheet('alerts',names.flatMap(n=>row(n,5)));
 sheet('five',[['rainblock',0],['xenozoo',1],['saltjet',2],['pneuma',3],['lunacircus',4]]);
 sheet('actors',['xenozoo','discotron','gantry'].flatMap(n=>[1,11,6].map(i=>[n,i])),3,2);
 sheet('edge',names.flatMap(n=>['1-5','2-1','3-0','3-1','4-0'].map(x=>[n,'edge'+x])));
}
main();
