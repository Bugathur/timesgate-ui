const {createCanvas}=require('@napi-rs/canvas');
const {themes,drawTile}=require('../dashboard/renderer');
const motion=require('../dashboard/motion');
const egl=require('./egl.node');
const device=egl.init(require('node:fs').readFileSync(require.resolve('./compute.glsl'),'utf8'));
const size=128*128;

// Reuse the CPU painter for glyphs, gradients and the car sprite. The shader
// animates and composites these four textures for up to 32 phases at a time.
function layers(id,data,theme) {
  const texture=Buffer.alloc(4*size*4);
  if(theme==='Bellows') {
    const kinetic=require('../dashboard/kinetic');
    const ctx=createCanvas(128,128).getContext('2d');
    kinetic.draw(ctx,id,data,theme,0,{...kinetic.scenes.Bellows,labelsOnly:true});
    texture.set(ctx.getImageData(0,0,128,128).data,0);
    for(let i=0;i<5;i++)texture.writeFloatLE(Math.max(0,Math.min(100,data.metrics[i]?.[1]||0)),4*(size+i));
    return texture;
  }
  const matrix=theme==='Matrix Rain';
  let seed=827665+(matrix?6:4);
  const rnd=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
  const native=matrix?id==='uptime':!!data.clock;
  for (const [i,layer] of ['sky','sun','text','car'].entries()) {
    if(matrix && layer!=='text')continue;
    const canvas=createCanvas(128,128),ctx=canvas.getContext('2d');
    if(layer==='text' && !native){
      ctx.fillStyle=themes[theme][0]+(matrix?'99':'bd');
      ctx.fillRect(0,0,128,128);
      drawTile(canvas,id,data,theme,0,true);
    }else motion.draw(ctx,id,data,theme,themes[theme],0,layer);
    texture.set(ctx.getImageData(0,0,128,128).data,i*size*4);
  }
  if(matrix){
    for(let i=0;i<21;i++){
      texture.writeFloatLE(rnd(),8*i);
      texture.writeUInt32LE(6+Math.floor(rnd()*10),8*i+4);
    }
    return texture;
  }
  for(let i=0;i<45;i++) {
    const x=Math.round(rnd()*128),y=Math.round(rnd()*34);
    const cross=i%13===0;
    const value=Math.round(rnd()*65535)|((1+i%3)<<16)|(cross?0x40000:0);
    for (const d of cross?[0,-1,1,-128,128]:[0]) {
      const p=y*128+x+d;
      if(p>=0 && x<128 && Math.abs(p%128-x)<=1)texture.writeUInt32LE(value|(d?0x80000:0),(size*3+p)*4);
    }
  }
  return texture;
}
function create(id,theme,slides) {
  let page,texture;
  const bellows=theme==='Bellows' && id==='host-resources' && slides.every(s=>s.metrics);
  const mode=theme==='Outrun'?2:theme==='Matrix Rain'?4:bellows?6:0;
  const render=(slide,phases,paint,raw=false)=>{
    if(mode) {
      if(slide!==page){texture=layers(id,slide,theme);page=slide;}
      return egl.run(raw?mode:mode+1,phases.length,texture,Buffer.from(Float32Array.from(phases).buffer));
    }
    const rgba=Buffer.allocUnsafe(phases.length*size*4);
    phases.forEach((phase,i)=>rgba.set(paint(slide,phase),i*size*4));
    return raw?rgba:egl.run(1,phases.length,rgba,null);
  };
  return {
    device,render,scene:!!mode,
    palette(colors){egl.run(0,colors.length,Buffer.from(colors.flatMap(c=>[c[0],c[1],c[2],255])),null);},
    frames(slide,phases,paint){
      const bytes=render(slide,phases,paint);
      return phases.map((_,i)=>bytes.subarray(i*size,(i+1)*size));
    }
  };
}
module.exports={device,create};
