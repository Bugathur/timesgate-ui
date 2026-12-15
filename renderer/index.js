const {fork}=require('node:child_process');
const mode=process.env.TG_RENDER_BACKEND || 'cpu';
const fallback=process.env.TG_RENDER_FALLBACK!=='off';
const timeout=Number(process.env.TG_RENDER_TIMEOUT_MS)||60000;
const queue=[];
let child,active,timer,retryAfter=0,last;
function status(){
  return {mode,fallback,queue:queue.length,running:!!active,worker:child?.pid,last};
}
function stop(){
  child?.kill('SIGKILL');
  child=null;
}
function complete(worker,result){
  if(worker!==child || !active)return;
  clearTimeout(timer);
  const {job,resolve,reject,backend}=active;
  active=null;
  if(result.error){
    stop();
    const retry=backend==='gpu' && fallback;
    console.error('Render failed:',backend,result.error,retry?'retry on CPU':'');
    if(retry){
      retryAfter=Date.now()+60000;
      queue.unshift({job,resolve,reject,cpu:true});
    }else reject(Error(result.error));
  }else{
    last={backend:result.backend,device:result.device,theme:job.theme,widget:job.id,format:job.rgbaCount?'JPEG31':'GIF'};
    console.log(JSON.stringify({event:'render',...last}));
    resolve(result.rgba ?? result.gif);
    worker.unref();
    worker.channel?.unref();
  }
  pump();
}
function spawn(){
  const worker=fork(require.resolve('./worker'),[],{serialization:'advanced',execArgv:[]});
  worker.on('message',msg=>complete(worker,msg));
  const failed=error=>{
    if(child!==worker)return;
    if(active)complete(worker,{error});else child=null;
  };
  worker.on('error',e=>failed(e.message));
  worker.on('exit',(code,signal)=>failed(`Worker exited: ${signal||code}`));
  return worker;
}
function pump(){
  if(active || !queue.length)return;
  active=queue.shift();
  active.backend=!active.cpu && ['gpu','auto'].includes(mode) && Date.now()>=retryAfter?'gpu':'cpu';
  const worker=child ??= spawn();
  worker.ref();
  worker.channel?.ref();
  timer=setTimeout(()=>complete(worker,{error:'Render timeout'}),timeout);
  try { worker.send({...active.job,backend:active.backend}); }
  catch(e){complete(worker,{error:e.message});}
}
function submit(job){
  if(queue.length>=32)return Promise.reject(Error('Render queue full'));
  return new Promise((resolve,reject)=>{queue.push({job,resolve,reject});pump();});
}
function jpegFrames(id,theme,data,count){
  if(!['gpu','auto'].includes(mode) || count<=1)return null;
  if(theme!=='Matrix Rain' && theme!=='Outrun' &&
      !(theme==='Bellows' && id==='host-resources' && data.metrics))return null;
  return submit({id,theme,slides:[data],rgbaCount:count});
}
module.exports={submit,status,jpegFrames};
