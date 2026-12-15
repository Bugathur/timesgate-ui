const {motionFrame}=require('../dashboard/renderer');
const kinetic=require('../dashboard/kinetic');
const {lazyGif}=require('../dashboard/motion-gif');
let previous;
function render({id,theme,slides,speed,period,pkg,backend,rgbaCount}) {
  // A queued job keeps its own immutable package, including any baked atlas.
  if(previous)kinetic.remove(previous);
  previous=pkg?.name;
  if(pkg)kinetic.register(pkg);
  const gpu=backend==='gpu'?require('./gpu').create(id,theme,slides):null;
  const paint=(canvas,data,t)=>motionFrame(canvas,id,data,theme,t);
  if(rgbaCount){
    // JPEG needs full RGBA, not the GIF palette indices. EGL accepts up to 32 phases.
    const canvas=gpu?null:require('@napi-rs/canvas').createCanvas(128,128);
    const chunks=[];
    for(let start=0;start<rgbaCount;start+=32){
      const phases=Array.from({length:Math.min(32,rgbaCount-start)},(_,i)=>(start+i)/rgbaCount);
      if(gpu?.scene)chunks.push(gpu.render(slides[0],phases,null,true));
      else if(canvas)for(const t of phases){
        paint(canvas,slides[0],t);
        chunks.push(Buffer.from(canvas.data()));
      }
      else throw Error('Missing GPU scene');
    }
    return {rgba:Buffer.concat(chunks),device:gpu?.device,backend:gpu?'GPU':'CPU'};
  }
  const gif=lazyGif(slides,paint,speed,period,gpu).read();
  return {gif,device:gpu?.device,backend:gpu?(gpu.scene?'GPU':'Canvas + GPU palette'):'CPU'};
}
process.on('message',job=>{
  try { process.send(render(job)); }
  catch(error) { process.send({error:error.message}); }
});
