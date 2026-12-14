// Offline art lab. No connection to the controller or its registry.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {createCanvas}=require('@napi-rs/canvas');
const {GIFEncoder,quantize,applyPalette}=require('gifenc');
const {lazyGif}=require('../../dashboard/motion-gif');
const timeline=require('../../dashboard/timeline');
const demo=require('../../public/theme-demo');
require('../fonts.cjs').register();
const names=['dragons','moss','rose','potion','kitsune','skyport','djinn','grimoire','mimics','boreal'];
const feature=[1,4,3,3,2,2,0,4,1,0];
const out=fs.mkdtempSync('/tmp/fantasy-');console.log(out);
const data=demo('active'),ids=Object.keys(data),stats=[];
const hosts=(...agents)=>({rows:data.paseo.rows.map(({name},i)=>({name,agents:agents[i],status:'OFFLINE'}))});
const mixed=hosts([3,0,2,0],[0,2,0,0],[0,0,6,0]);
const alarm=hosts([4,1,3,2],[0,0,0,0],[2,1,0,0]);
const pages=ids.map(id=>id==='paseo'?mixed:data[id].slides?.[0]||data[id]);
const special=[demo('error').uptime,hosts([123,100,999,101],null,[0,0,0,0]),
 {...demo('idle').calendar,minutes:1008,warning:true,title:'Планирование команды'},
 {name:'Orion',metrics:[['CPU',100],['RAM',0],['GPU',null],['GTEMP',95],['DISK',89]]},
 {week:true,stale:true,entry:{created:123,merged:87,previousCreated:95,previousMerged:100}}];
function film(cols,rows){
 const canvas=createCanvas(cols*132-4,rows*132-4),g=canvas.getContext('2d');
 g.fillStyle='#080810';g.fillRect(0,0,canvas.width,canvas.height);
 return {canvas,put(tile,i){g.drawImage(tile,i%cols*132,Math.floor(i/cols)*132)}};
}
function writeFilm(name,frames){
 const enc=GIFEncoder();
 for(const [f,{canvas}] of frames.entries()){
  const {width:w,height:h}=canvas,pixels=canvas.getContext('2d').getImageData(0,0,w,h).data;
  const palette=quantize(pixels,256);
  enc.writeFrame(applyPalette(pixels,palette),w,h,{palette,delay:timeline.delay(f),repeat:0});
 }
 enc.finish();fs.writeFileSync(path.join(out,name+'.gif'),enc.bytes());
}
function inspect(buf){
 let pos=13,count=0,ms=0;
 function skip(c){if(c&128)pos+=3*(2<<(c&7))}
 skip(buf[10]);
 while(pos<buf.length){
  const tag=buf[pos++];if(tag===59)break;
  if(tag===33){if(buf[pos++]===249)ms+=buf.readUInt16LE(pos+2)*10}
  else{assert.equal(tag,44);count++;pos+=8;skip(buf[pos++]);pos++}
  while(buf[pos])pos+=1+buf[pos];pos++;
 }
 return {ms,fps:count*1000/ms};
}
const check=process.argv.includes('--check'),frames=check?0:timeline.cycleFrames;
const montage=()=>Array.from({length:frames},()=>film(5,2));
const gallery=montage(),questions=montage(),critical=montage(),all=film(5,10),stress=film(5,10);
for(const [i,name] of names.entries()){
 const draw=require('./'+name),tile=createCanvas(128,128);
 function paint(canvas,id,d,t){
  const g=canvas.getContext('2d');g.save();g.clearRect(0,0,128,128);
  try{draw(g,id,d,t)}finally{g.restore()}
 }
 for(const [j,id] of ids.entries()){
  paint(tile,id,{},0);
  paint(tile,id,special[j],.36);stress.put(tile,5*i+j);
  paint(tile,id,pages[j],.24);all.put(tile,5*i+j);
  if(check)continue;
  const start=performance.now(),model=data[id],slides=model.slides||[pages[j]];
  const gif=lazyGif(slides,(c,d,t)=>paint(c,id,d,t),(model.seconds||5)*1000,5000).read();
  const elapsed=Math.round(performance.now()-start);
  const {fps,ms}=inspect(gif);assert.equal(ms,1000*(model.seconds||5)*slides.length);assert.equal(fps,timeline.fps);
  stats.push({name,id,bytes:gif.length,elapsed,ms,fps});
  fs.writeFileSync(path.join(out,`${name}-${id}.gif`),gif);
 }
 if(check)continue;
 const strips=Array.from({length:frames},()=>film(5,1));
 for(let f=0;f<frames;f++){
  for(const [j,id] of ids.entries()){
   paint(tile,id,pages[j],f/frames);strips[f].put(tile,j);
   if(j===feature[i])gallery[f].put(tile,i);
   if(j===1)questions[f].put(tile,i);
  }
  paint(tile,'paseo',alarm,f/frames);critical[f].put(tile,i);
 }
 writeFilm(name,strips);
 console.log(name,stats.slice(-5).map(s=>s.fps));
}
all.canvas.savePng(path.join(out,'all.png'));stress.canvas.savePng(path.join(out,'stress.png'));
if(!check){
 writeFilm('gallery',gallery);writeFilm('teams',questions);writeFilm('alarm',critical);
 fs.writeFileSync(path.join(out,'stats.json'),JSON.stringify(stats,null,2));
}
