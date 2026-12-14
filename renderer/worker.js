const {motionFrame}=require('../dashboard/renderer');
const kinetic=require('../dashboard/kinetic');
const {lazyGif}=require('../dashboard/motion-gif');
let previous;
function render({id,theme,slides,speed,period,pkg,backend}) {
  // A queued job keeps its own immutable package, including any baked atlas.
  if(previous)kinetic.remove(previous);
  previous=pkg?.name;
  if(pkg)kinetic.register(pkg);
  const gpu=backend==='gpu'?require('./gpu').create(id,theme,slides):null;
  const paint=(canvas,data,t)=>motionFrame(canvas,id,data,theme,t);
  const gif=lazyGif(slides,paint,speed,period,gpu).read();
  return {gif,device:gpu?.device,backend:gpu?(gpu.scene?'GPU':'Canvas + GPU palette'):'CPU'};
}
process.on('message',job=>{
  try { process.send(render(job)); }
  catch(error) { process.send({error:error.message}); }
});
