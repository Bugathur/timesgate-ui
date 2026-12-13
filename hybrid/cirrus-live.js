const {cirrusField}=require('../hybrid/cirrus/field');
const {calendarDuration}=require('../dashboard/duration');
const colors=['#aba6cc','#64ffc9','#ffdc41','#ff425e'];
const counts=[[91,211,255],[255,226,76],[107,255,177],[255,92,111]];
const cream=[255,243,216],gold=[255,201,125],hot=[255,133,91];

// Compute glyph coverage once per slide. Only the illuminated fringe moves.
function prepare(field,id,data){
 const d=id==='calendar'&&!data.clock?{...data,duration:calendarDuration(data.minutes)}:data;
 const {objects:o,mask}=field(id,d);
 const pixels=mask.getContext('2d').getImageData(0,0,512,368).data;
 const ink=[];
 for(let y=0;y<90;y++)for(let x=0;x<128;x++){
  let r=0,g=0,b=0,halo=0;
  for(let j=0;j<4;j++)for(let i=0;i<4;i++){
   const k=((4*y+j)*512+4*x+i)*4;
   r+=pixels[k];g+=pixels[k+1];b+=pixels[k+2];
  }
  for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++){
   if(x+i<0||x+i>127||y+j<0)continue;
   const k=((4*(y+j)+2)*512+4*(x+i)+2)*4;
   halo+=Math.max(pixels[k],pixels[k+1])/(1+i*i+j*j);
  }
  if(!(r+g+b+halo))continue;
  let color=b?gold:cream;
  if(g&&id==='paseo')color=counts[Math.max(0,Math.min(3,Math.round((x-52)/21)))];
  if(g)for(let i=0;i<20;i+=4)if(o[i]&&Math.abs(y-o[i])<11&&o[i+2]<0)color=o[i+2]===-2?[180,180,200]:hot;
  ink.push({k:(128*y+x)*4,color,a:Math.min(1,(r+g+b)/3350),h:Math.min(.67,halo/1570),phase:x*1.12+y*.71});
 }
 return {ink,o};
}
function create(){
 const field=cirrusField(typeof document==='undefined'?require('@napi-rs/canvas').createCanvas(512,512):document.createElement('canvas'));
 let key,slide;
 return (g,frame,id,data,t)=>{
  const next=id+JSON.stringify(data);
  if(next!==key){slide=prepare(field,id,data);key=next}
  const {ink,o}=slide,q=t*Math.PI*2,p=frame.data;
  for(const {k,color,a,h,phase} of ink){
   const glow=h*(.8+.2*Math.sin(phase+2*q));
   for(let c=0;c<3;c++)p[k+c]=(p[k+c]*(1-glow)+[224,141,148][c]*glow)*(1-a)+color[c]*a;
  }
  g.putImageData(frame,0,0);g.save();
  function dot(x,y,r,c){g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()}
  for(let i=0;i<5;i++){
   const [y,value,,start]=o.subarray(i*4,i*4+4);
   if(y&&value>0){
    for(let j=0;j<8;j++){
     const u=j/7,a=q+u*5+3*i,x=start+2+u*value*(o[20]?21:40),cy=y+2+1.1*Math.sin(a);
     const r=(2+Math.sin(u*Math.PI)*(3+o[20])+Math.cos(2*a))*(.65+.35*value);
     const grad=g.createLinearGradient(x,cy-r,x,cy+r);
     grad.addColorStop(0,'#ac709c');grad.addColorStop(.7,'#b57286');grad.addColorStop(1,'#ffcb94');dot(x,cy,r,grad);
    }
   }
   const [s,l,r,cy]=o.subarray(24+i*4,28+i*4);
   if(id==='uptime'&&cy){
    dot(48,cy,4.7,colors[s]+'55');dot(48,cy,3.3,colors[s]);
    for(let j=0;j<14;j++)dot(56.5+5*j,cy+2*Math.sin(i+j*.34+q),j===13?2.3:1.75,colors[((j<7?l:r)>>(2*(j%7)))&3]);
   }
   if(id==='paseo'&&s){
    if(r){g.strokeStyle=colors[2];g.beginPath();g.arc(73,s,10+Math.sin(2*q),0,Math.PI*2);g.stroke()}
    if(l)for(let j=0;j<Math.min(35,l*5);j++)dot(4+j,s+10+Math.sin(q+j*.2),.9,'#94cfff');
    if(cy)dot(124,s-8,2+Math.sin(3*q),colors[3]);
   }
  }
  if(o[22]){g.fillStyle='#ffcb94';g.fillRect(0,73,128*o[22],1)}
  if(data.stale&&id==='calendar')dot(121,8,3,colors[3]);
  g.restore();return true;
 };
}
module.exports={create};
