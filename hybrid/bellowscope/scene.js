const {sin,cos,min,max,PI,abs}=Math;
const [bg,ink,red,accent,gold]=['#57127e', '#fff4ea', '#ff3c67', '#00ead6', '#ffdf30'];
const black='#170f28',grey='#9496a1',green='#4df697';
const status=s=>({up:green,warn:gold,down:'#ff4045'})[s]||grey;
const phase=u=>u-Math.floor(u), arc=u=>4*u*(1-u);
function paint(g,id,d,t){
 g.lineJoin=g.lineCap='round';
 const q=2*PI*t;
 function oval(x,y,r,h,c,a=0){
  g.beginPath();g.ellipse(x,y,r,h,a,0,2*PI);g.fillStyle=c;g.fill()
 }
 function rect(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h)}
 function stroke(c,w,...p){
  g.beginPath();for(let j=0;j<p.length;j+=2)g.lineTo(p[j],p[j+1]);
  g.strokeStyle=c;g.lineWidth=w;g.stroke()
 }
 function tri(c,x,y,u,v,r,h){
  g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.lineTo(r,h);g.fillStyle=c;g.fill()
 }
 function text(s,x,y,size,c,w){
  g.font='700 '+size+'px "exo-2","exo-2Cyr","DejaVu Sans"';g.fillStyle=c;g.textAlign='center';g.textBaseline='alphabetic';
  g.fillText(String(s??'—'),x,Math.round(y+g.measureText('H0').actualBoundingBoxAscent*.5),w)
 }
 function eye(x,y,r,h,dx,c,lid=1){
  oval(x,y,r+2,h+2,black);
  for(let i=-2;i<=2;i++)stroke(black,2,x+r*i*.35,y-h*.65,x+r*i*.46,y-h*1.25);
  g.save();g.beginPath();g.ellipse(x,y,r,h*lid,0,0,2*PI);g.clip();
  oval(x,y,r,h,ink);oval(x+dx,y,h,h,c);oval(x+dx,y,h*.65,h*.78,black);
  oval(x+dx-h*.34,y-h*.46,h*.27,h*.27,ink);g.restore()
 }
 function mouth(x,y,r,h,c){
  oval(x,y,r+4,h+4,c);oval(x,y,r,h,black);
  oval(x,y+h*.54,r*.55,h*.4,'#ff7789');
  for(let j=-2;j<=2;j++)rect(x+j*r*.3-r*.13,y-h*.8,r*.25,h*.48,ink)
 }
 if(id==='uptime'){
  if(!d.rows?.length)text('Нет сайтов',64,64,16,ink,120);
  d.rows?.slice(0,5).forEach(({name,state,history=[]},i)=>{
   const c=status(state),bad=state==='down',warn=state==='warn',u=phase(t*2+i*.17);
   const hist=history.slice(-14);
   const y=13+i*25;
   mouth(95,y,25,bad?8+arc(u)*2:warn?6:3+arc(u)*3,c);
   text(name,31,y-4,14,ink,57);
   hist.forEach((v,j)=>oval(59-(hist.length-j-1)*4.2,y+6,1.7,j===hist.length-1?4:2,status(v)));
   if(bad)oval(96,y+7,9,2+arc(u)*6,red)
  });
 }else if(id==='paseo'){
  if(!d.rows?.length)text('PASEO OFF',64,64,16,ink,120);
  d.rows?.slice(0,3).forEach(({name,agents:a,status},i)=>{
   const k=Array.from(name||'').reduce((n,c)=>(n*31+c.codePointAt(0))>>>0,0);
   const [run,ask,done,err]=a||[],work=run&&!err;
   const u=phase(t*(err?4:work?min(4,1+run):ask?2:1)+k%17/17),z=arc(u);
   const hue='hsl('+k%360+',85%,62%)';
   const y=21+43*i,x=84,X=20;
   eye(X,y,17,14,work?8*cos(6.28*u):ask?-6:0,!a?grey:err?red:hue,!a?.03:err?.35+z*.65:work?.3+.7*z:ask?1:done?.08:.48);
   if(err||ask)text(err?'!':'?',36,y-11,19,err?red:gold,10);
   if(err)oval(X,y+8+11*u,3,5*(1-u),red);
   rect(x-40,y-18,80,35,'#130c30ad');text(name,x,y-10,15,a?ink:grey,77)
   if(!a)text(status||'PASEO OFF',x,y+8,12,grey,75);
   else a.forEach((v,j)=>text(v,x+(j-1.5)*20,y+8,15,['#50dbff',gold,green,'#ff6165'][j],17));
  });
 }else if(id==='calendar'){
  const clock=d.clock,p=clock?Number(clock.split(':')[1])/60:(d.progress||0)/100;
  const tone=d.stale?grey:d.urgent?gold:d.warning?gold:ink;
  const u=phase(t*(d.urgent?3:d.warning?2:1)),label=clock?d.date:d.live?'ДО КОНЦА':'ДО СТАРТА';
  const Y=clock?54:43;
  eye(64,Y,60,clock?31:22,(p-.5)*60,d.urgent?red:d.warning?gold:accent,d.stale?.05:1-.95*Math.pow(cos(PI*u),40));
  rect(4,Y-13,120,26,black);
  text(clock||d.duration,64,Y,clock?33:23,ink,115);
  text(label,59,9,13,tone,98);
  text(d.title,64,Y+(clock?43:37),16,tone,119);text(clock?d.subtitle:d.range,64,Y+(clock?61:54),13,ink,115);
  if(!clock)stroke(accent,3,6,107,6+p*116,107)
  if(!clock){
   text(d.next?d.next.time+' '+d.next.name:'—',52,120,12,ink,98);
   text(d.count??'—',115,120,12,ink,21)
  }
  if(d.stale){oval(118,10,9,9,black);text('!',118,10,15,gold,10)}
 }else if(id==='host-resources'){
  const metrics=d.metrics||[];
  metrics.slice(0,5).forEach(([key,v],i)=>{
   const n=v==null?0:min(1,max(0,v/100)),c=v==null?grey:v>=90?red:ink;
   const label=v==null?'—':v+(['TEMP','GTEMP'].includes(key)?'°':'%');
   const u=phase(t*(1+Math.floor(n*3))+i*.24);
   const x=[29,100,64,29,100][i],y=[37,37,67,97,97][i];
   eye(x,y,23,6+10*n,9*sin(q+i),v==null?grey:v>=90?red:[gold,accent,'#ab83ff','#72df50','#ff7b32'][i],v==null?.02:1-.88*Math.pow(cos(PI*u),24));
   rect(x-17,y-6,34,13,black);text(label,x,y,14,ink,33);text(key,x,y+20,11,c,45)
  });
  text(d.name,64,8,14,ink,116)
 }else{
  const e=d.entry;
  text(d.week?'НЕДЕЛЯ':'СЕГОДНЯ',57,9,13,ink,93);
  text(!e?'×':d.stale?'!':'●',115,9,15,e&&!d.stale?ink:red,18);
  if(!e){text('API OFF',64,65,21,ink,116);return}
  for(let i=0;i<2;i++){
   const v=i?e.merged:e.created,prev=i?e.previousMerged:e.previousCreated;
   const delta=prev==null?'—':v>prev?'+'+(v-prev):v===prev?'=':v-prev;
   const name=i?'ВЛИТО':'СОЗДАНО',n=min(1,v/(d.week?50:10));
   const x=i?96:32;
   text(name,x,26,12,ink,58);text(v,x,44,23,ink,53);text(delta,x,60,13,accent,51);
   const u=phase(t*2),open=.5+(i?-1:1)*.5*cos(2*PI*u);
   mouth(x,99,23,3+n*13*open,i?accent:red);
   if(!i&&v)eye(32+64*u,96-20*arc(u),7*arc(u),6*arc(u),1,gold,1)

  }
 }
}
module.exports={paint};
