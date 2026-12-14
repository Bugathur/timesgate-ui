const fs=require('node:fs'),path=require('node:path');
const {createCanvas}=require('@napi-rs/canvas');
const {GIFEncoder,quantize,applyPalette}=require('gifenc');
const {bake}=require('../bake.cjs');
const {player}=require('../player');
const {lazyGif}=require('../../dashboard/motion-gif');
const {cycleFrames,delay}=require('../../dashboard/timeline');
const demo=require('../../public/theme-demo');
const out=fs.mkdtempSync('/tmp/sunbreak-');
async function main(){
 require('../fonts.cjs').register();
 console.log(out);
 const sky=player({style:'sunbreak',atlas:Buffer.from(await bake(path.join(__dirname,'../../themes/sunbreak'),{}),'base64')});
 const active=demo('active'),idle=demo('idle'),error=demo('error');
 const ids=Object.keys(active);
 const hosts=(...agents)=>({rows:active.paseo.rows.map(({name},i)=>({name,agents:agents[i],status:'OFFLINE'}))});
 const mixed=hosts([3,0,2,0],[0,2,0,0],[0,0,6,0]);
 const critical=hosts([4,1,3,2],[0,0,0,0],[2,1,0,0]);
 const test=hosts([123,100,999,101],null,[0,0,0,0]);
 function draw(canvas,id,d,t){
  sky(canvas.getContext('2d'),id,d,t);
 }
 function single(name,id,d){
  const gif=lazyGif(d.slides||[d],(c,s,t)=>draw(c,id,s,t),(d.seconds||5)*1000,5000).read();
  console.log(name,gif.length);fs.writeFileSync(path.join(out,name+'.gif'),gif);
 }
 const regular={...active,paseo:mixed};
 const trouble={...error,paseo:critical,calendar:{...idle.calendar,warning:true},'github-activity':active['github-activity'].slides[1]};
 for(const id of ids)single(id,id,regular[id]);
 single('alarm','paseo',critical);single('edge','paseo',test);
 const tile=createCanvas(128,128);
 for(const [name,set] of [['five',regular],['alert',trouble],['cats',null]]){
  const w=set?656:520,h=set?128:256;
  const strip=createCanvas(w,h),g=strip.getContext('2d'),enc=GIFEncoder();g.imageSmoothingEnabled=false;
  for(let f=0;f<cycleFrames;f++){
   g.fillStyle='#061727';g.fillRect(0,0,w,h);
   (set?ids:['paseo','paseo']).forEach((id,i)=>{
    const data=set?set[id]:i?critical:mixed;
    draw(tile,id,data.slides?.[0]||data,f/cycleFrames);
    g.drawImage(tile,(h+h/32)*i,0,h,h);
   });
   if(f===0||f===18)strip.savePng(path.join(out,name+f+'.png'));
   const data=g.getImageData(0,0,w,h).data,palette=quantize(data,256);
   enc.writeFrame(applyPalette(data,palette),w,h,{palette,delay:delay(f),repeat:0});
  }
  enc.finish();fs.writeFileSync(path.join(out,name+'.gif'),enc.bytes());
 }
}
main().catch(e=>{console.error(e);process.exitCode=1});
