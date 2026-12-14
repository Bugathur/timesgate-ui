const {signals}=require('../hybrid/engine');
const {overlay}=require('../hybrid/type');
const {calendarDuration}=require('../dashboard/duration');
// Only built-in modules; a package can select a key, never supply a module path.
const studios=new Map([
  ['xenozoo',require('../hybrid/xenozoo/scene').paint],
  ['rainblock',require('../hybrid/rainblock/scene').paint],
  ['saltjet',require('../hybrid/saltjet/scene').paint],
  ['mammoth',require('../hybrid/mammoth/scene').paint],
  ['plasmatic',require('../hybrid/plasmatic/scene').paint],
  ['cryodrift',require('../hybrid/cryodrift/scene').paint],
  ['gantry',require('../hybrid/gantry/scene').paint],
  ['discotron',require('../hybrid/discotron/scene').paint],
  ['lunacircus',require('../hybrid/lunacircus/scene').paint],
  ['pneuma',require('../hybrid/pneuma/scene').paint],
  ['offset',require('../hybrid/offset/scene').paint],
  ['roost',require('../hybrid/roost/scene').paint],
  ['deli',require('../hybrid/deli/scene').paint],
  ['rodeo',require('../hybrid/rodeo/scene').paint],
  ['lorgnette',require('../hybrid/lorgnette/scene').paint],
  ['molten',require('../hybrid/molten/scene').paint],
  ['faience',require('../hybrid/faience/scene').paint],
  ['rallye',require('../hybrid/rallye/scene').paint],
  ['sutra',require('../hybrid/sutra/scene').paint],
  ['bellowscope',require('../hybrid/bellowscope/scene').paint],
  ['burrow',require('../hybrid/burrow/scene').paint],
  ['anneal',require('../hybrid/anneal/scene').paint],
  ['sampler',require('../hybrid/sampler/scene').paint],
  ['tilt',require('../hybrid/tilt/scene').paint]
]);
// Full-frame trusted painters need no baked atlas. Never resolve a package-supplied path.
const canvasScenes=new Map([
  ['dragons',require('../hybrid/fantasy/dragons')],
  ['moss',require('../hybrid/fantasy/moss')],
  ['rose',require('../hybrid/fantasy/rose')],
  ['potion',require('../hybrid/fantasy/potion')],
  ['kitsune',require('../hybrid/fantasy/kitsune')],
  ['skyport',require('../hybrid/fantasy/skyport')],
  ['djinn',require('../hybrid/fantasy/djinn')],
  ['grimoire',require('../hybrid/fantasy/grimoire')],
  ['mimics',require('../hybrid/fantasy/mimics')],
  ['boreal',require('../hybrid/fantasy/boreal')]
]);
const states=[{power:0,alarm:0},{power:.5,alarm:0},{power:1,alarm:0},
  {power:.6,alarm:.5},{power:1,alarm:1}];
const stride=768+128*128;
const {cycleFrames}=require('../dashboard/timeline');
const byteLength=states.length*cycleFrames*stride;
const legacyBytes=4288000; // Pre-migration v2 packages, read only.
const validLength=n=>n===byteLength||n===legacyBytes;
function player({atlas,style,name,canvas}){
  if(canvas){
    const draw=canvasScenes.get(style);
    if(!draw)throw Error('Unknown Canvas scene');
    return (g,id,data,t)=>{
      g.save();
      try{g.clearRect(0,0,128,128);draw(g,id,data,t)}finally{g.restore()}
      return true;
    };
  }
  if(!validLength(atlas?.length))throw Error('Missing hybrid frames');
  const count=atlas.length/(states.length*stride);
  const live=style==='cirrus'?require('../hybrid/cirrus-live').create():null;
  const paint=style==='sunbreak'?require('../hybrid/sunbreak/scene').beach:studios.get(style);
  return (g,id,data,t,backgroundOnly=false)=>{
    const {power,alarm}=signals(id,data);
    const state=alarm>=.8?4:alarm>0?3:Math.round(power*2);
    const shift=live?Math.round(count*({'github-activity':.2,uptime:.38,paseo:.56,calendar:.76}[id]||0)):0;
    const first=(state*count+(Math.floor(t*count+1e-6)+shift)%count)*stride;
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
module.exports={states,byteLength,validLength,player,studioStyles:[...studios.keys()],canvasStyles:[...canvasScenes.keys()]};
