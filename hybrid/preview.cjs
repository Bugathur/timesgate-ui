const fs=require('node:fs'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8');
const out=path.resolve(process.argv[2]||fs.mkdtempSync('/tmp/tg-lab-'));
fs.mkdirSync(out,{recursive:true});
const names=['fjord','pelagia','umbra'];
const sources=Object.fromEntries(names.map(n=>[n,read('common.glsl')+'\n'+read('../themes/'+n+'/scene.glsl')]));
// Embed the same OFL faces in the offline viewer and the headless export.
const fonts=require('./fonts.cjs').browser();
const licenses=fonts.filter(f=>f.range==='U+0400-04FF').map(f=>read('fonts/'+f.family+'-LICENSE')).join('\n');
const bundle=['const typefaces='+JSON.stringify(fonts)+';',read('../public/theme-demo.js'),read('engine.js'),read('../dashboard/duration.js'),read('type.js'),'const sources='+JSON.stringify(sources)+';'].join('\n');
const html=read('gallery.html').replace('/*BUNDLE*/',()=>bundle)+'\n<!--\n'+licenses+'\n-->';
fs.writeFileSync(path.join(out,'lab.html'),html);
console.log(out);
if(process.argv.includes('--html'))process.exit();
const demo=require('../public/theme-demo');
const {cycleFrames,delay}=require('../dashboard/timeline');
const {createCanvas,loadImage}=require('@napi-rs/canvas');
const {lazyGif}=require('../dashboard/motion-gif');
const {GIFEncoder,quantize,applyPalette}=require('gifenc');
const assert=require('node:assert/strict');
async function run(){
 const browser=await require('puppeteer-core').launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 try{
  const page=await browser.newPage();
  page.on('pageerror',e=>console.error(e.message));
  await page.goto(require('node:url').pathToFileURL(path.join(out,'lab.html')).href+'#export');
  await page.evaluate(()=>window.ready);
  assert(await page.evaluate(()=>document.fonts.size===6 && [...document.fonts].every(font=>font.status==='loaded')));
  const get=async(...args)=>loadImage(Buffer.from(await page.evaluate(a=>window.renderSample(...a),args),'base64'));
  // Optional external view model, including complete multi-page rotations.
  if(process.argv[3]==='--render'){
   const [name,id,file]=process.argv.slice(4);
   assert(names.includes(name) && Object.hasOwn(demo('active'),id),'Invalid scene or widget');
   const model=JSON.parse(fs.readFileSync(file,'utf8'));
   const slides=model.slides||[model];
   assert(slides.length>0&&slides.length<=3);
   const ms=slides.length>1?model.seconds*1000:5000;
   assert([5000,15000,20000].includes(ms));
   const sequences=new Map();
   for(const slide of slides){
    const frames=[];
    for(let f=0;f<cycleFrames;f++)frames.push(await get(names.indexOf(name),id,slide,f/cycleFrames,true));
    sequences.set(slide,frames);
   }
   const paint=(c,d,t)=>c.getContext('2d').drawImage(sequences.get(d)[Math.round(t*cycleFrames)%cycleFrames],0,0);
   const gif=lazyGif(slides,paint,ms,5000).read();
   fs.writeFileSync(path.join(out,name+'-'+id+'.gif'),gif);
   return;
  }
  const check=createCanvas(640,384),ctx=check.getContext('2d');
  for(const mode of ['active','idle','error']){
   for(const [i] of names.entries()){
    for(const [j,[id,data]] of Object.entries(demo(mode)).entries()){
     const img=await get(i,id,data.slides?.[0]||data,.28,true);
     ctx.drawImage(img,j*128,i*128);
    }
   }
   fs.writeFileSync(path.join(out,mode+'.png'),check.toBuffer('image/png'));
  }
  if(process.argv.includes('--check'))return;
  const reel=createCanvas(384,128),g=reel.getContext('2d');
  const samples=[['calendar','active'],['paseo','active'],['host-resources','error']];
  const seq=[];
  for(const [i,[id,mode]] of samples.entries()){
   const d=demo(mode)[id],slide=d.slides?.[0]||d,frames=[];
   for(let f=0;f<cycleFrames;f++)frames.push(await get(i,id,slide,f/cycleFrames,true));
   seq.push(frames);
   const pixels=(canvas,_,t)=>canvas.getContext('2d').drawImage(frames[Math.round(t*cycleFrames)%cycleFrames],0,0);
   const gif=lazyGif([slide],pixels,5000,5000).read();
   fs.writeFileSync(path.join(out,names[i]+'.gif'),gif);
   console.log(names[i],gif.length);
  }
  const encoder=GIFEncoder(),art=GIFEncoder(),zoom=GIFEncoder();
  const wide=createCanvas(768,256),w=wide.getContext('2d');
  w.imageSmoothingEnabled=false;
  for(let f=0;f<cycleFrames;f++){
   for(const [i,[id,mode]] of samples.entries()){
    const data=demo(mode)[id];
    const img=await get(i,id,data.slides?.[0]||data,f/cycleFrames,false);
    g.drawImage(img,128*i,0);
   }
   const colors=quantize(g.getImageData(0,0,384,128).data,256);
   w.drawImage(reel,0,0,768,256);
   art.writeFrame(applyPalette(w.getImageData(0,0,768,256).data,colors),768,256,{palette:colors,delay:delay(f),repeat:0});
   seq.forEach((frames,i)=>g.drawImage(frames[f],128*i,0));
   const rgba=g.getImageData(0,0,384,128).data,palette=quantize(rgba,256);
   w.drawImage(reel,0,0,768,256);
   zoom.writeFrame(applyPalette(w.getImageData(0,0,768,256).data,palette),768,256,{palette,delay:delay(f),repeat:0});
   encoder.writeFrame(applyPalette(rgba,palette),384,128,{palette,delay:delay(f),repeat:0});
  }
  zoom.finish();
  fs.writeFileSync(path.join(out,'zoom.gif'),zoom.bytes());
  art.finish();
  fs.writeFileSync(path.join(out,'art.gif'),art.bytes());
  encoder.finish();
  fs.writeFileSync(path.join(out,'strip.gif'),encoder.bytes());
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
