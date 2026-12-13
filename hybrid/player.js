const {signals}=require('../hybrid/engine');
const {overlay}=require('../hybrid/type');
const {calendarDuration}=require('../dashboard/duration');
// Only built-in modules; a package can select a key, never supply a module path.
const studios=new Map([
  ['burrow',require('../hybrid/burrow/scene').paint],
  ['anneal',require('../hybrid/anneal/scene').paint],
  ['sampler',require('../hybrid/sampler/scene').paint],
  ['tilt',require('../hybrid/tilt/scene').paint]
]);
const states=[{power:0,alarm:0},{power:.5,alarm:0},{power:1,alarm:0},
  {power:.6,alarm:.5},{power:1,alarm:1}];
const stride=768+128*128;
const byteLength=states.length*50*stride;
function player({atlas,style,name}){
  if(atlas?.length!==byteLength)throw Error('Missing hybrid frames');
  const live=style==='cirrus'?require('../hybrid/cirrus-live').create():null;
  const paint=style==='sunbreak'?require('../hybrid/sunbreak/scene').beach:studios.get(style);
  return (g,id,data,t,backgroundOnly=false)=>{
    const {power,alarm}=signals(id,data);
    const state=alarm>=.8?4:alarm>0?3:Math.round(power*2);
    const shift=live?({'host-resources':0,'github-activity':10,uptime:19,paseo:28,calendar:38}[id]||0):0;
    const first=(state*50+(Math.floor(t*50+1e-6)+shift)%50)*stride;
    const frame=g.createImageData(128,128),rgba=frame.data;
    for(let i=0,j=0;i<16384;i++,j+=4){
      const offset=first+atlas[first+768+i]*3;
      rgba[j]=atlas[offset];rgba[j+1]=atlas[offset+1];rgba[j+2]=atlas[offset+2];rgba[j+3]=255;
    }
    if(live&&!backgroundOnly)return live(g,frame,id,data,t);
    g.putImageData(frame,0,0);
    if(backgroundOnly)return true;
    g.save();
    try{
      if(paint)paint(g,id,id==='calendar'&&!data.clock&&data.minutes!=null?
        {...data,duration:calendarDuration(data.minutes)}:data,t);
      else overlay(g,name||style,id,data,t,style);
    }finally{g.restore()}
    return true;
  };
}
module.exports={states,byteLength,player,studioStyles:[...studios.keys()]};
