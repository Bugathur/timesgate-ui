'use strict';
// Run from the target checkout. No server, persistent settings or device access.
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const fromProject=require('node:module').createRequire(path.resolve('package.json'));
const { themes,drawFrame,timing }=fromProject('./dashboard/renderer');
const { artwork }=fromProject('./dashboard/art');
const { createCanvas }=fromProject('@napi-rs/canvas');
const { GIFEncoder,quantize,applyPalette }=fromProject('gifenc');
async function main(){
let [theme,mode='active']=process.argv.slice(2);
if (theme && fs.existsSync(path.join(theme,'manifest.json'))) {
  const {prepare,readPackage,buildPackage}=fromProject('./dashboard/theme-packages');
  const pkg=prepare(buildPackage?await buildPackage(theme):readPackage(theme));
  fromProject('./dashboard/renderer').syncPackages([pkg]);
  theme=pkg.name;
}
if (!Object.hasOwn(themes,theme) || !['active','idle','error'].includes(mode)) {
  console.error('Укажите имя темы и режим active, idle или error. Доступны',Object.keys(themes));
  process.exit(1);
}
const demo=vm.runInNewContext(fs.readFileSync('public/theme-demo.js','utf8')+';themeDemo');
const samples=demo(mode);
const ids=fromProject('./dashboard/theme-settings').widgets;
const dir=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'timesgate-theme-'));
console.log(theme,mode,dir);

// Walk GIF records rather than matching control bytes inside compressed pixels.
function stats(buf) {
  let pos=13, frames=0, ms=0;
  function palette(flags) { if (flags&128) pos+=3*(2<<(flags&7)); }
  palette(buf[10]);
  while (pos<buf.length) {
    const tag=buf[pos++];
    if (tag===0x3b) break;
    if (tag===0x21) {
      if (buf[pos++]===0xf9) ms+=10*buf.readUInt16LE(pos+2);
    } else if (tag===0x2c) {
      frames++;
      pos+=8;
      palette(buf[pos++]);
      pos++;
    } else throw Error('Ошибка структуры GIF');
    while (buf[pos]) pos+=1+buf[pos];
    pos++;
  }
  return {frames,ms,fps:ms?Number((frames*1000/ms).toFixed(2)):0};
}
const width=128*ids.length;
const strip=createCanvas(width,128).getContext('2d');
const tile=createCanvas(128,128);
const period=Math.max(...ids.map(id=>timing(id,theme).period),100);
const count=Math.ceil(period*fromProject('./dashboard/timeline').fps/1000);
const enc=GIFEncoder();
for (let frame=0;frame<count;frame++) {
  for (const [i,id] of ids.entries()) {
    const data=samples[id];
    drawFrame(tile,id,data.slides?.[0] || data,theme,frame*period/count);
    strip.drawImage(tile,i*128,0);
  }
  const pixels=strip.getImageData(0,0,width,128).data;
  if([0,21,49].includes(frame))fs.writeFileSync("/tmp/old/"+process.argv[2].split("/")[1]+frame+".png",strip.canvas.toBuffer("image/png"));
  const palette=quantize(pixels,256);
  const boundary=i=>10*Math.round(i*period/count/10);
  enc.writeFrame(applyPalette(pixels,palette),width,128,{palette,delay:boundary(frame+1)-boundary(frame),repeat:0});
}
enc.finish();
fs.writeFileSync('/tmp/old/'+process.argv[2].split('/')[1]+'.gif',enc.bytes());

}
main().catch(e=>{console.error(e);process.exitCode=1;});
