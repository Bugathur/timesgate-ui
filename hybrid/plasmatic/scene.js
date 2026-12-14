// Skeletons in a 16 by 30 em. The first point carries the optic bulb.
const worms=[
 [8,0,20,0,17,30,7,30,-3,30,-2,0,8,0],
 [1,8,5,6,8,0,10,0,11,7,8,22,10,30],
 [0,6,4,-5,19,0,15,10,12,17,0,22,0,30,5,28,12,31,16,29],
 [0,3,14,-6,23,7,6,14,24,13,16,37,0,28],
 [6,0,5,7,0,12,0,19,4,20,10,18,17,19,null,13,6,13,14,12,22,13,30],
 [15,0,10,1,6,-1,2,1,2,5,0,10,1,14,22,4,20,37,0,28],
 [14,0,0,-1,-6,30,7,30,20,31,18,7,1,16],
 [0,1,6,-1,10,2,16,0,13,9,4,19,5,30],
 [8,14,-3,11,-1,0,8,0,18,0,17,11,8,14,-4,18,-2,30,8,30,18,30,19,18,8,14],
 [2,30,17,31,21,0,9,0,-4,0,-3,22,15,14]
];
const I='#17158c',P='#fff8a5',W='#fffef1',B='#60dcff',Y='#ffcf15',R='#ff526c',G='#41ea92',A='#aaa5bf',F='#ff91c8';
const {sin,cos,min,max,PI}=Math;
module.exports.paint=function(g,id,d,t){
 const q=t*2*PI,beat=(a=0)=>(1-cos(q+a))/2;
 g.save();g.lineCap=g.lineJoin='round';
 function oval(x,y,r,h,c,w=0){g.beginPath();g.ellipse(x,y,r,h,0,0,7);g.fillStyle=c;g.fill();if(w)stroke(I,w)}
 function stroke(c,w){g.strokeStyle=c;g.lineWidth=w;g.stroke()}
 function trace(a){g.beginPath();for(let i=0;i<a.length;){if(!i||a[i]===null){if(i)i++;g.moveTo(a[i++],a[i++])}else{g.bezierCurveTo(...a.slice(i,i+6));i+=6}}}
 function tube(a,w,c){trace(a);stroke(I,w+2.6);stroke(c,w)}
 function txt(s,x,y,h,m,c=I){
  s=String(s??'—');g.font=`900 ${h}px DejaVu Sans, sans-serif`;g.textAlign='center';g.textBaseline='middle';
  while(s.length>4&&g.measureText(s).width>m*1.65)s=s.slice(0,-2)+'…';
  g.fillStyle=c;g.fillText(s,x,y+.3,m);
 }
 function eye(x,y,r,a=0){
  const h=r*(1-.82*max(0,cos(q+a))**40);
  oval(x,y,r,h,W,1.35);x+=r*.34*sin(q+a);oval(x,y,r*.45,h*.74,I);oval(x+.13*r,y-.32*h,r*.14,h*.17,W);
 }
 function num(s,x,y,w,h,c){
  s=String(s);if(!/^\d+$/.test(s))return txt(s,x,y,h,w);
  const k=min(h/40,w/(28*s.length));
  for(let i=0;i<s.length;i++){
   const a=worms[s[i]],p=q+i*2+x;
   g.save();g.translate(x+(i-(s.length-1)/2)*28*k,y);g.scale(k,k);g.translate(-8,-15);
   if(k>.48){
    const u=7+6*sin(p),v=35+6*beat(i+x);
    tube([9,28,17,35,-1,34,u,v],3,c);oval(u,v,2,2,c,1);
   }
   trace(a);stroke(I,10);stroke(c,5.3);
   if(k>.46){g.translate(-.9,-1);trace(a);stroke(W,1);g.translate(.9,1);eye(a[0],a[1],5,i+x);}
   g.restore();
  }
 }
 // Screen-printed spores and stray ink.
 for(let i=0;i<440;i++){
  const x=i*71%129,y=(i*i*31+i*17)%131;
  if(i%37===0)oval(x,y,1.6,1.6,P,.8);else {g.fillStyle='#32229843';g.fillRect(x,y,1,1)}
 }
 function notice(s){oval(64,58,43,32,F,2);eye(64,48,20,2);tube([7,82,35,86,94,78,121,82],19,I);txt(s||'НЕТ ДАННЫХ',64,82,14,115,P)}
 function sites(){
  if(!d.rows?.length)return notice('НЕТ САЙТОВ');
  const color=s=>({up:G,warn:Y,down:R}[s]||A),rows=d.rows.slice(0,5);
  rows.forEach(({name,state,history},i)=>{
   const y=64+(i-(rows.length-1)/2)*25,bad=state==='down',u=beat(i),c=color(state);
   const head=y+(bad?5*u:3*sin(q+i));
   for(let j=0;j<14;j++){
    const x=42+j*5,v=y+4*sin(q*2+j*.52+i)*(bad?.32:1),r=history?.at(j-14);
    const foot=x+3*sin(q*2+i+j*.52);
    trace([x,v,x-4,v+6,foot,v+5,foot,v+8]);stroke(I,1);
    oval(x,v,2.85,4.6,r==null?A:color(r),1.1);oval(x-.4,v-2,.85,.85,W);
   }
   oval(118,head,8.5,bad?6:8,c,1.5);
   if(bad){txt('×',118,head,15,11);oval(121,y-9,3*u,4*u,R)}
   else {const x=116+6*u;tube([116,head,110,y-11,120,y-6,x,y-8],1,c);eye(x,y-8,3,i);eye(120,head,4,i+.5);if(state==='warn')txt('!',110,y-8,11,5)}
   txt(name,20,y,12,37);
  });
 }
 function hosts(){
  if(!d.rows?.length)return notice('PASEO OFF');
  const rows=d.rows.slice(0,3);
  rows.forEach(({name,agents:a,status},i)=>{
   const seed=Array.from(name||'').reduce((n,l)=>(n*31+l.charCodeAt(0))%997,0),y=64+(i-(rows.length-1)/2)*42;
   const [run,ask,,err]=a||[],c=!a?A:err?R:run?B:ask?Y:G,u=beat(seed),v=y+(!a?6:err?5-11*u:run?3*sin(2*q+seed):2*u);
   for(let j=0;j<5;j++){
    const x=4+j*7,b=y+(!a?14:err&&j%4===0?10-25*u:run?11+5*sin(q*2+j+seed):14);
    tube([18,v,x,v-9,x+6*sin(q+j),b,x,b],3,c);oval(x,b,2,2,c,1);
   }
   oval(18,v,12+seed%3,err?10:12,c,1.6);
   for(let j=0;j<5;j++)oval(10+j*3,v+6+sin(j),1,1,I);
   if(!a)txt('× ×',18,v-2,11,22);
   else {
    const n=1+seed%3;
    for(let j=0;j<n;j++)eye(18+(j-(n-1)/2)*8,v-3,8-n*1.4,seed+j);
    if(err){oval(18,v+6,5,2+5*u,I);txt('!',34,y-12,18,7,'#c4163e')}
    else if(run){const x=7+21*u;tube([16,v+6,10,v+15,29,y+7,x,y+14],2,F);oval(x,y+14,3,3,Y,1)}
    if(ask){oval(33,y-8-6*u,5.5,6,Y,1);txt('?',33,y-8-6*u,11,9)}
   }
   tube([45,y-12,65,y-15,100,y-10,120,y-12],12,I);txt(name,83,y-12,12,79,P);
   if(!a)txt(status||'PASEO OFF',83,y+8,13,84);
   else a.forEach((value,j)=>{const x=50+j*22,col=[B,Y,G,R][j];
    if(value>=10||value==null){oval(x,y+7,10.8,11,col,1);txt(value,x,y+7,15,20)}else num(value,x,y+6,20,24,col);
   });
  });
 }
 function resources(){
  txt(d.name,64,8,14,116);if(!d.metrics?.length)return notice(d.status);
  const slots=[[23,30],[105,30],[106,85],[64,111],[22,85]],list=d.metrics.slice(0,5);
  list.forEach(([,v],i)=>{
   const [x,y]=slots[i],f=min(1,max(0,(v??0)/100)),c=v==null?A:v>=90?R:[B,F,G,Y,B][i];
   g.save();g.translate(64,66);g.rotate(Math.atan2(y-66,x-64));
   const l=15+(Math.hypot(x-64,y-66)-34)*f,b=(8+17*f)*sin(q+i*4);
   tube([0,0,18,b,l-4,-b,l,0],3+10*f,c);
   for(let j=1;j<5;j++)oval(l*j/5,0,1,1,I);
   const tip=5*sin(q+i)*f;
   tube([l,0,l+4,0,l-3,tip,l,tip],3,c);
   eye(l,tip,3+3*f,i);g.restore();
  });
  oval(64,66,15,15,F,2);eye(64,66,11,1);
  list.forEach(([key,v],i)=>{
   const [x,y]=slots[i],hot=v>=90;
   oval(x,y,22,16,hot?R:P,1.4);txt(key,x,y-8,10,34);
   txt(v==null?'—':v+(/TEMP/i.test(key)?'°':'%'),x,y+5,16,40);
  });
 }
 function github(){
  const e=d.entry;txt('PR / '+(d.week?'НЕДЕЛЯ':'СЕГОДНЯ')+(d.stale?' · СТАРО':''),64,8,12,122,d.stale?'#be1247':I);
  if(!e)return notice(d.message);
  [[e.created,e.previousCreated],[e.merged,e.previousMerged]].forEach(([v,prev],i)=>{
   const y=44+55*i,c=i?G:F,f=v>0?v/(v+(d.week?25:5)):0,u=beat(i*3),dir=v==null||prev==null?0:Math.sign(v-prev);
   const x=57+f*(14+17*u),b=y+5-dir*13*u;
   for(let j=-1;j<=1;j++){
    const z=b+j*11+4*sin(q+j+i);
    tube([28,y,52,y+27*j,x-13,z-13*j,x,z],5,c);eye(x,z,4,j+i);
   }
   oval(26,y,25,25,I);txt(i?'ВЛИТО':'СОЗДАНО',26,y-16,9,41,P);num(v,26,y+3,45,33,c);
   txt('БЫЛО',108,y-16,9,36);txt(prev,108,y-3,15,36);
   oval(108,y+14,14,10,dir>0?G:dir<0?R:B,1);txt(v==null||prev==null?'?':dir>0?'↑':dir<0?'↓':'=',108,y+14,19,20);
  });
 }
 function calendar(){
  const clock=d.clock,c=d.stale?A:d.urgent?R:d.warning?Y:F;
  if(!clock&&d.minutes==null)return notice(d.title);
  txt(clock?d.date:d.live?'ДО КОНЦА':'ДО СТАРТА',64,8,13,99);
  if(d.stale||d.warning||d.urgent){oval(117,9,7,7,d.stale?A:c,1);txt(d.stale?'×':d.urgent?'!!':'!',117,9,13,10)}
  const x=clock?12+104*(Number(clock.slice(-2))/60):10+108*min(1,max(0,(d.progress||0)/100));
  const y=clock?84:76;
  for(let i=0;i<13;i++){
   const a=i*10+4,b=y-8-(5+10*beat(i*.6))*Math.exp(-((a-x)**2)/430),u=a+5*sin(q+i);
   tube([a,y,a+7,y-7,u-6,b,u,b],2.7,a<=x?c:B);oval(u,b,2,2,c,1);
  }
  tube([6,y,42,y,78,y,122,y],5,I);tube([6,y,8,y,x,y,x,y],4,c);eye(x,y-4*beat(),7,1);
  if(clock){
   [...clock.replace(':','')].forEach((n,i)=>num(n,[16,43,85,112][i],41,27,42,i%2?B:c));
   for(const v of [35,49])eye(64,v,4,2);
  }else{
   const s=d.duration||`${d.minutes} мин`,m=s.match(/^(\d+)\s*(\D+)$/);
   if(m){num(m[1],47,37,82,36,c);txt(m[2],105,41,20,39)}else txt(s,64,38,27,120);
  }
  txt(d.title,64,clock?102:92,15,121);txt(clock?d.subtitle:d.range,64,clock?119:106,12,120);
  if(!clock){txt(d.next?.time,19,120,11,36);txt(d.next?.name,72,120,11,67);oval(117,120,10,7,c,1);txt(d.count,117,120,11,18)}
 }
 try{({uptime:sites,paseo:hosts,calendar,'host-resources':resources,'github-activity':github}[id])()}finally{g.restore()}
};
