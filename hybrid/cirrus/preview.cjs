const fs=require('node:fs'),path=require('node:path');
const {createCanvas,loadImage}=require('@napi-rs/canvas');
const {lazyGif}=require('../../dashboard/motion-gif');
const {cycleFrames,delay}=require('../../dashboard/timeline');
const demo=require('../../public/theme-demo')('active');
const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8');
const out=fs.mkdtempSync('/tmp/cirrus-');
async function main(){
 const browser=await require('puppeteer-core').launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 try{
  const page=await browser.newPage();
  await page.addScriptTag({content:read('../engine.js')+'\n'+read('field.js')});
  await page.evaluate(async(fonts,shader,count)=>{
   for(const f of fonts){const face=new FontFace(f.family,`url(data:font/woff2;base64,${f.src})`,{weight:f.weight,unicodeRange:f.range});document.fonts.add(await face.load())}
   const c=document.createElement('canvas'),draw=hybrid(c,{cirrus:shader},{cirrus:cirrusField()});
   window.sequence=(id,d)=>Array.from({length:count},(_,i)=>{draw('cirrus',id,d,i/count);return c.toDataURL().split(',')[1]});
  },require('../fonts.cjs').browser().filter(f=>f.family==='exo-2'),read('../common.glsl')+'\n'+read('scene.glsl'),cycleFrames);
  const host=demo['host-resources'].slides[0];
  const cases=[['atlas',host],['swap',{...host,metrics:host.metrics.map(([k],i)=>[k,[12,70,19,45,4][i]])}],['edge',{name:'Orion',metrics:[['CPU',100],['RAM',0],['GPU',null],['GTEMP',95],['DISK',89]]}],['day',demo['github-activity'].slides[0]],['week',{week:true,entry:{created:123,merged:87,previousCreated:95,previousMerged:100}}]];
  const idle=require('../../public/theme-demo')('idle'),error=require('../../public/theme-demo')('error');
  const meeting=idle.calendar;
  meeting.duration=require('../../dashboard/duration').calendarDuration(meeting.minutes);
  cases.push(['uptime',demo.uptime,'uptime'],['paseo',demo.paseo,'paseo'],['calendar',demo.calendar,'calendar'],['down',error.uptime,'uptime'],['ask',idle.paseo,'paseo'],['meeting',meeting,'calendar']);
  const sheet=createCanvas(128*cases.length,384),ctx=sheet.getContext('2d');
  const cache=new Map(),paint=(c,d,t)=>c.getContext('2d').drawImage(cache.get(d)[Math.round(t*cycleFrames)%cycleFrames],0,0);
  function write(name,slides,ms){const gif=lazyGif(slides,paint,ms,5000).read();fs.writeFileSync(path.join(out,name+'.gif'),gif);console.log(name,gif.length)}
  for(const [i,[name,d]] of cases.entries()){
    const frames=await page.evaluate(([id,d])=>window.sequence(id,d),[cases[i][2]||(d.metrics?'host-resources':'github-activity'),d]);
   const images=await Promise.all(frames.map(f=>loadImage(Buffer.from(f,'base64'))));cache.set(d,images);
   [0,26,49].forEach((f,j)=>ctx.drawImage(images[f],128*i,128*j));write(name,[d],5000);
  }
  sheet.savePng(path.join(out,'frames.png'));
  const {GIFEncoder,quantize,applyPalette}=require('gifenc');
  const strip=createCanvas(528,256),g=strip.getContext('2d');g.imageSmoothingEnabled=false;
  for(const [name,left,right] of [['comparison',0,1],['sunset',0,3]]){
   const enc=GIFEncoder();
   for(let f=0;f<cycleFrames;f++){
    g.fillStyle='#080817';g.fillRect(0,0,528,256);
    [left,right].forEach((index,i)=>g.drawImage(cache.get(cases[index][1])[f],272*i,0,256,256));
    const data=g.getImageData(0,0,528,256).data,palette=quantize(data,256);
    enc.writeFrame(applyPalette(data,palette),528,256,{palette,delay:delay(f),repeat:0});
   }
   enc.finish();fs.writeFileSync(path.join(out,name+'.gif'),enc.bytes());
  }
  write('resources',cases.slice(0,3).map(c=>c[1]),15000);
  write('github',cases.slice(3,5).map(c=>c[1]),20000);
  for(const [name,order] of [['five',[5,6,7,0,3]],['alternate',[8,9,10,2,4]]]){
   const enc=GIFEncoder(),row=createCanvas(656,128).getContext('2d');
   for(let f=0;f<cycleFrames;f++){
    row.fillStyle='#070612';row.fillRect(0,0,656,128);
    order.forEach((index,i)=>row.drawImage(cache.get(cases[index][1])[f],132*i,0));
    const data=row.getImageData(0,0,656,128).data,palette=quantize(data,256);
    enc.writeFrame(applyPalette(data,palette),656,128,{palette,delay:delay(f),repeat:0});
   }
   enc.finish();fs.writeFileSync(path.join(out,name+'.gif'),enc.bytes());
  }
 }finally{await browser.close()}
}
console.log(out);main().catch(e=>{console.error(e);process.exitCode=1});
