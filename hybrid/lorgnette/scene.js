const {brushes}=require('../sunbreak/cast');
const {sin,cos,PI,min,max}=Math;
const colors=['#55deff','#ffdb43','#57f89b','#ff5159'];
const status=s=>({up:'#25d785',warn:'#ffbf20',down:'#f33245'}[s]||'#9598a7');
const hash=s=>Array.from(s||'').reduce((n,c)=>(n*31+c.codePointAt(0))>>>0,0);
function paint(g,id,d,t){
 const {oval,poly,line,box,text}=brushes(g),q=2*PI*t;
 const rows=d.rows||[],e=d.entry,clock=d.clock;
 const ink='#110d2a',white='#f2fcff',red='#ff466f',gold='#ffe676';
 const T=(s,x,y,size,w,c=white)=>text(s,x,y,size,c,w,'oswald');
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
 const spectrum=['#ff3670','#ffc356','#62ffe9','#7593ff','#ce75ff'];
 function lens(x,y,r,c,a){
  const h=g.createRadialGradient(x+r*.34,y+r*.25,0,x,y,r);
  [c+'ee',c+'52',ink+'ce',c].forEach((v,i)=>h.addColorStop([0,.52,.86,1][i],v));
  oval(x,y,r,r,h);
  oval(x-r*.36,y-r*.55,r*.33,r*.09,white,0,-.55);
  oval(x+r*.66*cos(a),y+r*.66*sin(a),1.5,1.5,white);
 }
 function split(x,y,X,v,a){
  g.save();g.globalAlpha=.83;
  spectrum.forEach((c,j)=>{
   const Y=y+(j-2)*v+.6*v*sin(a);
   poly(c+'50',0,x,y-1,X,Y-v*.47,X,Y+v*.47,x,y+1);
   line(c,1,x,y,X,Y);
  });g.restore();
 }
 if(id==='uptime'){
  rows.slice(0,5).forEach(({name,state,history},i)=>{
   const x=14+i*25,c=status(state),a=q+i;
   const y=29+6*cos(a)+(state==='down'?13:0);
   line('#ffffff70',1,x,0,x,y);
   if(state==='down')split(x,y,x+19,6,a);
   else if(state==='warn')split(x,y,x-13,3,a);
   else line(c,2,x,y,x,120);
   lens(x,y,10,c,a);
   box(x-12,1,24,14,ink,2);T(name,x,8,11,23);
   for(let j=0;j<14;j++){
    const b=status((history||[]).slice(-14).reverse()[13-j]);
    box(x-7,54+j*5,14,j===13?6:3,b,1);
   }
   line(white,1,x-9,118,x-9,126,x+9,126,x+9,118);
  });
 }else if(id==='paseo'){
  rows.slice(0,3).forEach(({name,agents:A,status},i)=>{
   const [run,ask,done,err]=A||[],n=hash(name),a=q*(err?4:run?3:1)+n;
   const x=i===1?101:27,y=21+i*43,s=i===1?-1:1;
   const c=!A?'#848294':err?red:ask&&!run?gold:run?spectrum[n%5]:done?colors[2]:'#aca9bc';
   const r=err?14+4*sin(a):run?13+2*cos(a):ask?15:done?10:7;
   if(A&&(run||ask||err))split(x,y,x-30*s,err?10:run?6:3,a);
   line(c,2,x,y,x+30*s,y+(run||err?10*sin(a):0));
   lens(x,y,r,c,a);
   if(!A)line(white,2,x-9,y+8,x+9,y-8);
   if(err||ask)T(err?'!':'?',x,y,19,12,err?white:gold);
   const X=x+58*s;
   T(name,X,y-10,13,75);
   if(A)A.forEach((v,j)=>T(v,X-31+j*21,y+8,15,18,colors[j]));
   else T(status||'PASEO OFF',X,y+8,13,77);
  });
 }else if(id==='host-resources'){
  T(d.name,64,9,15,115);
  // Five collimators focus on the same aperture.
  d.metrics.slice(0,5).forEach(([k,v],i)=>{
   const y=29+i*21,x=54+min(v||0,100)*.29,c=v>=90?red:spectrum[i];
   if(v!=null){
    const focus=64+(1-min(1,v/100))*(y-64)+4*sin(q+i);
    poly(c+'55',0,x,y-7,x,y+7,117,focus);
    line(c,1,44,y,x,y,117,focus);
    lens(x,y,5+min(v,100)/22,c,q+i);
    oval(117,focus,3,3,c);
    if(v>=90)T('!',x,y,15,7);
   }
   T(k,11,y,11,20);T(metric(k,v),35,y,13,21,v>=90?red:white);
  });
  lens(117,64,10,white,q);
 }else if(id==='calendar'){
  const x=15+98*progress,y=clock?78:60;
  line(alert,1,0,y,128,y);split(x,y,x>64?0:128,d.stale?1:d.urgent?14:d.warning?9:6,q);
  lens(x,y,clock?16:10,alert,q);
  T(clock?d.date:d.live?'ДО КОНЦА':'ДО СТАРТА',61,9,13,97,alert);
  if(d.stale)T('!',118,9,17,10,red);
  const title=clock||d.duration;
  for(const s of [-1,1,0])T(title,64+s*2,clock?40:32,clock?45:28,119,s?spectrum[s+1]:white);
  T(d.title,64,clock?101:81,16,122);
  T(clock?d.subtitle:d.range,64,clock?119:98,13,120,gold);
  if(!clock)T([d.next?.time,d.next?.name,'·',d.count].join(' '),64,118,12,120);
 }else{
  T(period+(d.stale?' !':' ✓'),64,10,14,118,d.stale?red:white);
  [e.created,e.merged].forEach((v,i)=>{
   const x=31+66*i,r=9+min(19,Math.sqrt(v)*4),a=q+i*PI;
   if(v)split(x,64,64,r*.52,a);
   lens(x,64,r,spectrum[i*2],a);
   T(i?'ВЛИТО':'СОЗДАНО',x,28,12,60);
   box(x-15,52,30,24,ink,9);T(v,x,64,24,50);T(delta(i),x,109,18,57,spectrum[i*2]);
  });
 }
}
module.exports={paint};
