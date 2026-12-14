const {brushes}=require('../sunbreak/cast');
const {sin,cos,PI,min,max}=Math;
const colors=['#55deff','#ffdb43','#57f89b','#ff5159'];
const status=s=>({up:'#25d785',warn:'#ffbf20',down:'#f33245'}[s]||'#9598a7');
const hash=s=>Array.from(s||'').reduce((n,c)=>(n*31+c.codePointAt(0))>>>0,0);
function paint(g,id,d,t){
 const {oval,poly,line,box,text}=brushes(g),q=2*PI*t;
 const rows=d.rows||[],e=d.entry,clock=d.clock;
 const ink='#fffff8',white='#102a76',red='#b0152d',gold='#a5680b';
 const T=(s,x,y,size,w,c=white)=>text(s,x,y,size,c,w,'comfortaa');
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
 const blue='#317bc5';
 function flower(x,y,r,a,n=8){
  for(let j=0;j<n;j++){
   const b=2*PI*j/n,k=r*(.25+.1*sin(a+j));
   oval(x+.58*r*cos(b),y+.58*r*sin(b),r*.41,k,j%2?white:blue,0,b);
  }
  oval(x,y,r*.2,r*.2,gold);
 }
 function plate(x,y,r,a,c){
  oval(x+2,y+3,r,r,'#17254e47');
  oval(x,y,r,r,c);oval(x,y,r-2,r-2,ink);
  for(let j=0;j<12;j++){
   const b=j*PI/6;
   oval(x+(r-4)*cos(b),y+(r-4)*sin(b),2,1.3,blue,0,b+a);
  }
 }
 function crack(x,y,r,a){
  line(red,2,x,y,x+4,y-r*.36,x-2,y-r*.5,x+3,y-r);
  poly(red,0,x+1,y-r,x+8,y-r+3,x+6+4*sin(a),y-r-5);
 }
 if(id==='uptime'){
  rows.slice(0,5).forEach(({name,state,history},i)=>{
   const y=13+i*25,x=16+i*7,a=q+i,c=status(state);
   plate(x,y,11,a,c);
   if(state==='down')crack(x,y+6,14,a);
   else flower(x,y,state==='warn'?5+3*sin(a):7,a);
   T(name,(x+138)/2,y-5,11,113-x);
   const h=(history||[]).slice(-14);
   for(let j=0;j<14;j++){
    const X=x+17+j*(104-x)/13;
    oval(X,y+5+1.6*sin(a+j*.43),2,j===13?5:3,status(h[h.length-14+j]),0,j%2?.6:-.6);
   }
  });
 }else if(id==='paseo'){
  rows.slice(0,3).forEach(({name,agents:A,status},i)=>{
   const x=20,y=23+42*i,n=hash(name),[run,ask,done,err]=A||[];
   const a=q*(err?4:run?2:1)+n,h=12+(n%6);
   const X=83;
   T(name,X,y-7,13,80);
   if(A){
    oval(x+2,y+9,16,3,'#102a7640');
    oval(x,y,15,12,ink,1.4);
    box(x-8,y-h,16,10,ink,2,1);
    line(white,2,x-9,y-h,x+9,y-h);
    flower(x,y+1,run?8+3*sin(a):done?7:4,a,5+n%5);
    if(err)crack(x,y+9,h+8,a);
    if(ask||err){
     const X=x+13,Y=y-h+5+4*sin(a);
     oval(X,Y,6,7,err?red:colors[1]);T(err?'!':'?',X,Y,12,10,err?ink:white);
    }
    if(run&&!err){
     const u=(sin(a)+1)/2;
     line(blue,2,x-8,y-h+1,x-10-9*u,y-h+5*u);
     oval(x-16,y-h+u*18,2,3,blue);
    }
   }else T('×',x,y,20,20);
   box(44,y+2,80,16,white,5);
   if(A)A.forEach((v,j)=>T(v,54+j*20,y+10,13,17,colors[j]));
   else T(status||'PASEO OFF',84,y+10,10,75,ink);
  });
 }else if(id==='host-resources'){
  T(d.name,64,9,12,117);
  d.metrics.slice(0,5).forEach(([k,v],i)=>{
   const x=23+41*(i%3)+20*(i>=3),y=33+55*(i>=3),a=q+i,r=5+min(v||0,100)*.1;
   line(white,1,x,y,x,y+12);
   if(v!=null){
    plate(x,y,r,a,v>=90?red:white);
    flower(x,y,r*.82,a);
    if(v>=90)crack(x,y+5,r,a);
   }
   T(k,x,y+17,10,36);T(metric(k,v),x,y+29,12,36,v>=90?red:white);
  });
 }else if(id==='calendar'){
  plate(64,64,63,q,alert);
  const a=progress*2*PI-PI/2;
  for(let j=0;j<12;j++){
   const b=j*PI/6;
   flower(64+54*cos(b),64+54*sin(b),6,q+j);
  }
  oval(64+54*cos(a),64+54*sin(a),8,8,gold);
  flower(64+54*cos(a),64+54*sin(a),7,q*2);
  if(d.stale||d.urgent)crack(109,55,26,q);
  T(clock?d.date:d.live?'ДО КОНЦА':'ДО СТАРТА',64,28,12,72,alert);
  T(clock||d.duration,64,clock?53:46,clock?35:20,100,alert);
  T(d.title,64,clock?78:65,13,91);T(clock?d.subtitle:d.range,64,clock?93:79,11,78);
  if(!clock)T([d.next?.time,d.next?.name,'·',d.count].join(' '),64,94,10,69);
 }else{
  T(period+(d.stale?' !':' ✓'),64,11,13,120,d.stale?red:white);
  [e.created,e.merged].forEach((v,i)=>{
   const x=31+66*i,y=72,a=q+i*PI;
   T(i?'ВЛИТО':'СОЗДАНО',x,30,11,60);
   line(white,3,x-16,y-14,x-29,y-15,x-25,y,x-13,y+4);
   oval(x,y,23,23,ink,1.3);
   oval(x,y-15,24,7,white);
   oval(x,y-15,22,5,v?gold:ink);
   for(let j=0;j<min(v,12);j++)flower(x-19+j*3.4,y+13+3*sin(a+j*.4),3,a+j);
   T(v,x,y-1,16,40);T(delta(i),x,111,16,50);
   if(v)oval(x+(1-2*i)*33*(1+sin(a)),y-16-16*cos(a)**2,2,3,gold);
  });
 }
}
module.exports={paint};
