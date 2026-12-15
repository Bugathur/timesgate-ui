// One time-independent dashboard snapshot, one page, one complete theme loop.
const {createCanvas}=require('@napi-rs/canvas');
const {timing,drawFrame,drawTile,v3}=require('./renderer');
const {createHash}=require('node:crypto');
const {setImmediate:yieldFrame}=require('node:timers/promises');
const budget=600*1024;

function page(data,index){
  const count=data.slides?.length || 1;
  return {data:data.slides?.[index%count] ?? data,count,index:index%count};
}

function renderJob(id,theme,slide,animate,revision){
  const {data,index,count}=slide;
  const key=createHash('sha256').update(JSON.stringify(['jpeg31',id,theme,animate,revision,index,data])).digest('hex').slice(0,24);
  return {key,jobs:[{theme,urgent:!!data.urgent,pageIndex:index,pageCount:count,
    jpeg:()=>encode(id,theme,data,animate)}]};
}

async function encode(id,theme,data,animate=true){
  const scene=timing(id,theme);
  const period=animate?scene.period:0;
  const count=period ? Math.min(125,Math.round(period/40)) : 1;
  const canvas=createCanvas(128,128),ctx=canvas.getContext('2d');
  const rgb=Object.hasOwn(v3,theme)?await require('./v3').rgbFrames(v3[theme],id,data,count):null;
  const rgba=await require('../renderer').jpegFrames(id,theme,data,count);
  if(rgba && rgba.length!==count*65536)throw Error('Invalid GPU frame size');
  const image=ctx.createImageData(128,128);
  const frames=[];
  for(let i=0;i<count;i++){
    if(rgba){
      image.data.set(rgba.subarray(i*65536,(i+1)*65536));
      ctx.putImageData(image,0,0);
    }else if(rgb){
      for(let j=0,k=i*49152;j<image.data.length;j+=4,k+=3){
        image.data[j]=rgb[k];image.data[j+1]=rgb[k+1];image.data[j+2]=rgb[k+2];image.data[j+3]=255;
      }
      ctx.putImageData(image,0,0);
    }else if(!animate && scene.moving)drawTile(canvas,id,data,theme,0);
    else drawFrame(canvas,id,data,theme,i*period/count);
    frames.push(ctx.getImageData(0,0,128,128));
    if(i%6===5)await yieldFrame();
  }
  if(count===1 || frames.every(f=>Buffer.from(f.data.buffer).equals(Buffer.from(frames[0].data.buffer)))){
    return {still:canvas};
  }
  // Keep the period intact. Use a quality floor and sample fewer frames for dense art.
  let quality=70, n=count;
  for(;;){
    const delay=Math.round(period/n), header=Buffer.from([31,n,0,0,8,8]);
    header.writeUInt16BE(delay,2);
    const parts=[header];
    for(let i=0;i<n;i++){
      ctx.putImageData(frames[Math.floor(i*count/n)],0,0);
      const jpg=canvas.toBuffer('image/jpeg',quality),len=Buffer.alloc(4);
      len.writeUInt32BE(jpg.length);parts.push(len,jpg);
      if(i%8===7)await yieldFrame();
    }
    const file=Buffer.concat(parts);
    if(file.length<=budget)return {file,quality,delay,frames:n,first:parts[2]};
    if(quality>50)quality=50;
    else {
      n=Math.min(n-1,Math.floor(n*budget/file.length*0.98));
      if(n<2)throw Error('JPEG loop exceeds device budget');
    }
  }
}
module.exports={page,renderJob,encode};
