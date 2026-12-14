const {brushes}=require('../sunbreak/cast');
const {sin,cos,PI,min,max}=Math;
const colors=['#55deff','#ffdb43','#57f89b','#ff5159'];
const status=s=>({up:'#25d785',warn:'#ffbf20',down:'#f33245'}[s]||'#9598a7');
const hash=s=>Array.from(s||'').reduce((n,c)=>(n*31+c.codePointAt(0))>>>0,0);
function paint(g,id,d,t){
 const {oval,poly,line,box,text}=brushes(g),q=2*PI*t;
 const rows=d.rows||[],e=d.entry,clock=d.clock;
 const ink='#11131b',white='#f9fbff',red='#ff5224',gold='#ffd643';
 const T=(s,x,y,size,w,c=white)=>text(s,x,y,size,c,w,'exo-2');
 const alert=d.stale?'#838492':d.urgent?red:d.warning?gold:white;
 const progress=clock?Number(clock.slice(-2))/60:(d.progress||0)/100;
 const period=d.week?'НЕДЕЛЯ':'СЕГОДНЯ';
 function metric(k,v){
  return v==null?'—':v+(['TEMP','GTEMP'].includes(k)?'°':'%');
 }
 function delta(i){
  const n=i?e.merged:e.created,p=i?e.previousMerged:e.previousCreated;
  return p==null?'—':n===p?'=':n>p?'+'+(n-p):n-p;
 }
 if(id==='uptime'&&!rows.length||id==='paseo'&&!rows.length||id==='host-resources'&&!d.metrics?.length||id==='github-activity'&&!e){
  T(d.status||(id==='github-activity'?'API ×':'Нет данных'),64,64,16,115);return;
 }
 function metal(y,h,a){
  const c=g.createLinearGradient(0,y-h,0,y+h);
  ['#586278','#ffffff','#b0c6d9','#827e88','#c07750','#ff873f','#e1e9fa'].forEach((v,i)=>c.addColorStop([0,.17,.42+.045*sin(a),.47+.045*sin(a),.71,.89,1][i],v));
  return c;
 }
 function blob(x,y,r,h,a){
  oval(x,y+3,r,h,'#00000090');
  oval(x,y,r,h,metal(y,h,a));
  oval(x-r*.44,y-h*.51,r*.3,h*.12,white,0,-.36);
  oval(x+r*.75,y+h*.1,r*.07,h*.4,'#ffffff70',0,.19);
 }
 function flow(x,y,X,Y,r,a){
  const z=(1+sin(a))/2;
  blob(x+(X-x)*z,y+(Y-y)*z,r*(1+.33*cos(a)),r,a);
 }
 if(id==='uptime'){
  rows.slice(0,5).forEach(({name,state,history},i)=>{
   const y=13+i*25,a=q*2+i,c=status(state);
   T(name,23,y,12,43);
   const h=(history||[]).slice(-14);
   for(let j=0;j<14;j++){
    const x=48+j*4.5;
    oval(x,y+4*cos(a-j*.27),2,j===13?7:4,status(h[h.length-14+j]));
   }
   const Y=y+(state==='down'?6:state==='warn'?4*sin(a):0);
   blob(118,Y,9,state==='down'?5:10,a);oval(118,Y,5,4,c);
   if(state==='down')flow(118,y-8,118,Y,3,a);
  });
 }else if(id==='paseo'){
  rows.slice(0,3).forEach(({name,agents:A,status},i)=>{
   const [run,ask,done,err]=A||[],n=hash(name),a=q*(err?4:run?2:1)+n;
   const y=22+i*42,x=21+43*i;
   if(A){
    if(err||run||ask)flow(x,y-4,x+(i===2?-1:1)*27,y-16,6,a);
    blob(x,y-7,15+(n%4),err?8+5*sin(a):run?10+3*cos(a):ask?13:done?7:4,a);
    if(err||ask)oval(x,y-7,8,7,err?red:gold);
    if(err||ask)T(err?'!':'?',x,y-7,15,12,ink);
   }else T('×',x,y-8,17,18);
   T(name,i===0?80:i===1?22:47,y-8,13,i===1?42:77);
   if(A)A.forEach((v,j)=>T(v,16+j*32,y+11,16,30,colors[j]));
   else T(status||'PASEO OFF',64,y+11,13,113);
  });
 }else if(id==='calendar'){
  const y=clock?47:35,h=clock?23:15;
  T(clock?d.date:d.live?'ДО КОНЦА':'ДО СТАРТА',61,10,14,100,alert);
  if(d.stale)T('!',120,9,16,9,red);
  const Y=clock?84:64;
  for(let i=0;i<5;i++){
   const x=15+i*24,a=q*(d.urgent?3:d.warning?2:1)+i+progress*6;
   if(!d.stale)flow(x,y+7,x,Y,4,a);
  }
  T(clock||d.duration,64,y,h*2.35,124,metal(y,h,q));
  blob(64,Y,61,4,q);oval(5+118*progress,Y,6,6,alert===white?red:alert);
  T(d.title,64,clock?102:80,15,122);T(clock?d.subtitle:d.range,64,clock?120:97,12,122,gold);
  if(!clock)T([d.next?.time,d.next?.name,'·',d.count].join(' '),64,117,12,122);
 }else if(id==='host-resources'){
  T(d.name,64,9,13,117);
  d.metrics.slice(0,5).forEach(([k,v],i)=>{
   const x=32+64*(i%2),y=35+65*(i>>1),X=i===4?64:x,Y=i===4?67:y;
   const r=12+min(100,v||0)*.20,a=q+i;
   if(v!=null){
    flow(X,Y,64,67,r*.34,a);
    if(v>0)blob(X+Math.cos(a)*r,Y+Math.sin(a)*r*.8,2+v*.035,2+v*.04,a);
    blob(X,Y,r,r*.79+2*cos(a),a);
   }
   box(X-18,Y-11,36,23,v>=90?red:'#08090cdb',9);
   T(k,X,Y-6,10,35);T(metric(k,v),X,Y+6,13,35);
  });
 }else{
  T(period+(d.stale?' !':' ✓'),64,9,13,120,d.stale?red:white);
  [e.created,e.merged].forEach((v,i)=>{
   const y=40+57*i,x=95-62*i,a=q+i*PI,r=9+min(21,Math.sqrt(v)*4);
   if(v)flow(x,y,64,68,r*.51,a);
   blob(x,y,r,r*.82,a);
   box(x-17,y-11,34,22,ink,11);T(v,x,y,18,32);
   T(i?'ВЛИТО':'СОЗДАНО',128-x,y-8,12,61);
   T(delta(i),128-x,y+10,18,57,gold);
  });
 }
}
module.exports={paint};
