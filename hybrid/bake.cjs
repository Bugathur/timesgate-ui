// Host-only compiler. Neither controller nor gallery runs package code.
const fs=require('node:fs');
const path=require('node:path');
const {quantize,applyPalette}=require('gifenc');
const {createCanvas,loadImage}=require('@napi-rs/canvas');
const {states}=require('./player');
const {cycleFrames}=require('../dashboard/timeline');
const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8');

async function bake(dir,manifest){
  const source=fs.readFileSync(path.join(dir,'scene.glsl'),'utf8');
  if(source.length>65536)throw Error('Shader too large');
  const layers=manifest.layers||[];
  if(!Array.isArray(layers)||layers.length>8)throw Error('Invalid layers');
  const images=[];
  for(const {file,frames=1,x=0,y=0,drift=0} of layers){
    if(!/^[a-z0-9_-]+\.png$/.test(file)||![frames,x,y,drift].every(Number.isInteger)||frames<1||frames>cycleFrames)
      throw Error('Invalid PNG layer');
    const data=fs.readFileSync(path.join(dir,file));
    if(data.toString('hex',0,8)!=='89504e470d0a1a0a'||data.readUInt32BE(16)>128*frames||data.readUInt32BE(20)>128)
      throw Error('Invalid sprite dimensions');
    const image=await loadImage(data);
    if(image.width%frames)throw Error('Invalid sprite strip');
    images.push({image,frames,x,y,drift});
  }
  const browser=await require('puppeteer-core').launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',
    args:['--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
  try{
    const page=await browser.newPage();
    await page.addScriptTag({content:read('engine.js')});
    // GLSL is passed as data, never inserted into script or HTML.
    await page.evaluate(shader=>{
      const c=document.createElement('canvas'),draw=hybrid(c,{scene:shader});
      window.sampleFrame=(t,state)=>{
        draw('scene',null,null,t,false,state);
        const bytes=c.getContext('2d').getImageData(0,0,128,128).data;
        let s='';
        for(let i=0;i<bytes.length;i+=4096)s+=String.fromCharCode(...bytes.subarray(i,i+4096));
        return btoa(s);
      };
    },read('common.glsl')+'\n'+source);
    const ctx=createCanvas(128,128).getContext('2d');
    const chunks=[];
    for(const state of states)for(let f=0;f<cycleFrames;f++){
      const t=f/cycleFrames;
      let rgba=new Uint8ClampedArray(Buffer.from(await page.evaluate((t,s)=>window.sampleFrame(t,s),t,state),'base64'));
      if(images.length){
        const pixels=ctx.createImageData(128,128);
        pixels.data.set(rgba);ctx.putImageData(pixels,0,0);
        for(const {image,frames,x,y,drift} of images){
          const width=image.width/frames;
          ctx.drawImage(image,Math.floor(t*frames)*width,0,width,image.height,
            x+Math.round(drift*Math.sin(t*2*Math.PI)),y,width,image.height);
        }
        rgba=ctx.getImageData(0,0,128,128).data;
      }
      const palette=quantize(rgba,256),rgb=Buffer.alloc(768);
      rgb.set(palette.flat());
      chunks.push(rgb,Buffer.from(applyPalette(rgba,palette)));
    }
    return Buffer.concat(chunks).toString('base64');
  }finally{await browser.close()}
}
module.exports={bake};
