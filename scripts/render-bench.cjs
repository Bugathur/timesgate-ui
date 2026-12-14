// Run in a disposable image. No server, network, installed themes or device state.
const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const {createCanvas}=require('@napi-rs/canvas');
const {timing,motionFrame}=require('../dashboard/renderer');
const {artwork}=require('../dashboard/art');
const {framesFor}=require('../dashboard/timeline');
const demo=require('../public/theme-demo')('active');
const gpu=process.env.TG_RENDER_BACKEND==='gpu';
const rounds=Number(process.argv[2]||7);
const cases=[['calendar','Outrun'],['uptime','Matrix Rain'],['paseo','Bento Shift'],['host-resources','Bellows']];
const median=a=>Number(a.sort((x,y)=>x-y)[Math.floor(a.length/2)].toFixed(2));
const verify=`
from PIL import Image
import io,sys,json,numpy as np
def read(data):
    im=Image.open(io.BytesIO(data))
    assert im.size==(128,128)
    for i in range(im.n_frames):
        im.seek(i)
        yield im.info['duration'],np.asarray(im.convert('RGB'),dtype=np.int16)
data=sys.stdin.buffer.read()
n=int.from_bytes(data[:4],'little')
errors=[]; duration=0
for (t,a),(u,b) in zip(read(data[4:4+n]),read(data[4+n:]),strict=True):
    assert t==u
    duration+=t
    errors.append(np.abs(a-b).mean())
print(json.dumps(dict(frames=len(errors),ms=duration,mae=round(float(np.mean(errors)),4),worst=round(float(max(errors)),4))))`;
async function bench(id,theme){
  const data=demo[id],slides=data.slides||[data],period=timing(id,theme).period;
  const scene=gpu?require('../renderer/gpu').create(id,theme,slides):null;
  const canvas=createCanvas(128,128),ctx=canvas.getContext('2d');
  function paint(slide,t){
    motionFrame(canvas,id,slide,theme,t);
    return ctx.getImageData(0,0,128,128).data;
  }
  const frame=[],full=[];
  const count=framesFor(period);
  let bytes;
  for(let trial=0;trial<=rounds;trial++){
    const slide={...slides[0]};
    let start=performance.now();
    for(let i=0;i<count;i+=32){
      const phases=Array.from({length:Math.min(count-i,32)},(_,k)=>(i+k)/count);
      if(scene?.scene)scene.render(slide,phases,paint,true);
      else for(const t of phases)paint(slide,t);
    }
    if(trial)frame.push(performance.now()-start);
    start=performance.now();
    // New cache for every iteration; include first tile, IPC and the final GIF.
    const item=artwork(id)(data,theme,true,'preview');
    bytes=await item.prepare();
    if(trial)full.push(performance.now()-start);
    assert.equal(item.gif,bytes);
  }
  const ref=artwork(id)(data,theme,true,'preview').gif;
  const header=Buffer.alloc(4);header.writeUInt32LE(ref.length);
  const check=JSON.parse(execFileSync(process.env.TG_V3_PYTHON,['-c',verify],{input:Buffer.concat([header,ref,bytes])}));
  const ms=slides.length>1?slides.length*data.seconds*1000:period;
  const last=require('../renderer').status().last;
  console.log('RESULT',JSON.stringify({id,theme,backend:last.backend,rounds,rawFrames:count,rawMs:median(frame),gifMs:median(full),bytes:bytes.length,...check}));
  assert.equal(check.frames,framesFor(ms));assert.equal(check.ms,ms);
  assert.equal(!!last.device,gpu);
  if(!scene?.scene)assert.ok(ref.equals(bytes));
  assert.ok(check.mae<1 && check.worst<3);
}
(async()=>{for(const args of cases)await bench(...args);})();
