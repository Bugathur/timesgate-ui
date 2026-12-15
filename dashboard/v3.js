const {execFile,execFileSync}=require('node:child_process');
const {join}=require('node:path');
const {pages,widgets}=require('../v3/data.cjs');
const python=process.env.TG_V3_PYTHON;
const args=['-B',join(__dirname,'../v3/controller.py')];
const {fps}=require('./timeline');
const options={timeout:45000,maxBuffer:Infinity,encoding:'buffer',
  env:{LANG:'C.UTF-8',OPENBLAS_NUM_THREADS:'1',OMP_NUM_THREADS:'1'}};
// Bound both resident renderers and waiting work. Device jobs take priority.
const queue=[];
let running=0;
function pump(){
  while(running<2 && queue.length){
    const {input,resolve,reject}=queue.shift();
    running++;
    const child=execFile(python,args,options,(err,bytes)=>{
      running--;
      if(err) reject(err);
      else resolve(bytes);
      pump();
    });
    child.stdin.on('error',()=>{});
    child.stdin.end(input);
  }
}
function picture(world,id,data,animate,base,key){
  const slides=pages(id,data);
  const loop=slides.length>1;
  const seconds=loop?data.seconds:5;
  const params={world,widget:widgets.indexOf(id),pages:slides,animate:!!animate,seconds,fps};
  let bytes,pending;
  function prepare(device=false){
    if(bytes)return Promise.resolve(bytes);
    if(pending)return pending;
    if(queue.length>=64 && !device)return Promise.reject(Error('Preview queue full'));
    pending=new Promise((resolve,reject)=>{
      const task={resolve,reject,input:JSON.stringify(params)};
      if(device)queue.unshift(task);else queue.push(task);
      pump();
    }).then(b=>bytes=b).finally(()=>{pending=null;});
    return pending;
  }
  const speed=loop?seconds*1000:Math.round(1000/fps);
  const job={screen:0,urgent:!!data.urgent,frames:[]};
  if(base && (animate || loop)){
    job.gifUrl=base+'/api/'+id+'/preview.gif?v='+key;
    job.prepare=()=>prepare(true);
  }else{
    const {createCanvas}=require('@napi-rs/canvas');
    for(const page of slides){
      const raw=execFileSync(python,args,{...options,encoding:null,maxBuffer:128*128*3,input:JSON.stringify({...params,pages:[page],animate:false,still:true})});
      const canvas=createCanvas(128,128),g=canvas.getContext('2d'),im=g.createImageData(128,128);
      for(let j=0,k=0;j<raw.length;j+=3,k+=4){
        im.data.set(raw.subarray(j,j+3),k);im.data[k+3]=255;
      }
      g.putImageData(im,0,0);
      job.frames.push(canvas);
    }
  }
  if(loop && id==='host-resources')job.cycleMs=speed*slides.length;
  return {key,prepare,result:{speed,parts:[{key,jobs:[job]}]}};
}
// Device rendering shares the bounded Python worker queue with GIF previews.
async function rgbFrames(world,id,data,count){
  const input=JSON.stringify({world,widget:widgets.indexOf(id),pages:pages(id,data),
    animate:count>1,seconds:5,fps:count>1?count/5:1,rawFrames:true});
  const bytes=await new Promise((resolve,reject)=>{
    if(queue.length>=64)return reject(Error('Renderer queue full'));
    queue.unshift({input,resolve,reject});pump();
  });
  if(bytes.length!==count*128*128*3)throw Error('Invalid V3 RGB frame size');
  return bytes;
}
module.exports={picture,rgbFrames};
