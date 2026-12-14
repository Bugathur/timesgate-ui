const { createCanvas } = require('@napi-rs/canvas');
const { quantize, GIFEncoder, applyPalette } = require('gifenc');
const kinetic=require('./kinetic');
const crypto = require('node:crypto');

const {lazyGif} = require('./motion-gif');
const { v3, themes, timing, drawTile, motionFrame } = require('./renderer');
function tile(id, data, theme, phase, background) {
  return drawTile(background || createCanvas(128,128),id,data,theme,phase,!!background);
}

// Keep recent immutable encodings for the device while commands wait in its shared queue.
const redraws=new Map();
function invalidate(name) {
  redraws.set(name,(redraws.get(name) || 0)+1);
}
function artwork(id) {
  const cache = new Map();
  function render(data, theme, animate, base) {
    // Keep an identical key across wall-clock rotations. The panels advance
    // using GIF frame delays, without a new PlayGif request at each boundary.
    const loop = data.slides?.length > 1;
    const scene = timing(id, theme);
    const moving = animate && scene.moving;
    if (!moving && (loop || !['calendar','paseo'].includes(id))) animate=false;
    const version=kinetic.scenes[theme];
    const key = crypto.createHash('sha256').update(JSON.stringify([id,theme,animate,data,base,redraws.get(theme)])).digest('hex').slice(0,24);
    if (cache.has(key)) return cache.get(key);
    if(Object.hasOwn(v3,theme)){
      const item=require('./v3').picture(v3[theme],id,data,animate,base,key);
      cache.set(key,item);
      if(cache.size>12)cache.delete(cache.keys().next().value);
      return item;
    }
    if (moving) {
      const slides = loop ? data.slides : [data];
      const period=scene.period;
      const speed = loop ? data.seconds*1000 : period;
      // A queued lazy encoding must finish with its original drawing program.
      const paint = (canvas,slide,t) => {
        if (!version?.illustrated) return motionFrame(canvas,id,slide,theme,t);
        kinetic.draw(canvas.getContext('2d'),id,slide,theme,t,version);
        return canvas;
      };
      const first = paint(createCanvas(128,128),slides[0],0);
      let bytes, pending;
      const read=()=>bytes ??= lazyGif(slides,paint,speed,period).read();
      function prepare(){
        if(bytes)return Promise.resolve(bytes);
        return pending ??= require('../renderer').submit({id,theme,slides,speed,period,pkg:version?.pkg})
          .then(result=>bytes ??= result).finally(()=>{pending=null;});
      }
      const job = {screen:0, frames:[first], urgent:!!data.urgent};
      if (loop && id==='host-resources') job.cycleMs=speed*slides.length;
      if (base) {
        job.gifUrl=base+'/api/'+id+'/preview.gif?v='+key;
        job.prepare=prepare;
      }
      const item={key,prepare,get gif(){return read()},result:{speed:loop?speed:Math.round(scene.delay),parts:[{key,jobs:[job]}]}};
      cache.set(key,item);
      if(cache.size>12) cache.delete(cache.keys().next().value);
      return item;
    }
    const first = tile(id,data.slides?.[0] || data,theme,0);
    const frames = [first];
    const steps=animate && scene.phased ? Math.ceil(scene.period/scene.delay) : 1;
    const speed = loop ? data.seconds*1000 : scene.phased?scene.period/steps:scene.delay;
    if (loop) for (const slide of data.slides.slice(1)) frames.push(tile(id,slide,theme,0));
    if (animate && scene.phased) {
      for (let k=1; k<steps; k++) frames.push(tile(id,data,theme,8*k/steps));
    }
    const enc = GIFEncoder();
    const images = frames.map(canvas => canvas.getContext('2d').getImageData(0,0,128,128).data);
    const animated = images.some(p => !Buffer.from(p.buffer).equals(Buffer.from(images[0].buffer)));
    let frameIndex=0;
    for (const p of animated?images:[images[0]]) {
      const palette = quantize(p,256);
      const delay=10*(Math.round((frameIndex+1)*speed/10)-Math.round(frameIndex*speed/10));
      enc.writeFrame(applyPalette(p,palette),128,128,{palette,delay,repeat:0});
      frameIndex++;
    }
    enc.finish();
    const gif = Buffer.from(enc.bytes());
    const job = { screen:0, frames:[first], urgent:!!data.urgent };
    if (loop && id==='host-resources') job.cycleMs=speed*frames.length;
    if (animated && base) job.gifUrl = base + '/api/' + id + '/preview.gif?v=' + key;
    const item = { key, gif, result:{speed,parts:[{key,jobs:[job]}]} };
    cache.set(key,item);
    if(cache.size>12) cache.delete(cache.keys().next().value);
    return item;
  }
  render.find = key => cache.get(key);
  return render;
}
module.exports = {invalidate,tile, themes, artwork, motionFrame};
