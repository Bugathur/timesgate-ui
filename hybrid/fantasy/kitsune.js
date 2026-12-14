'use strict';
const {brushes}=require('../sunbreak/cast');
const {calendarDuration}=require('../../dashboard/duration');
const {sin,cos,PI,min,max}=Math, tau=2*PI;
const ink='#362032',red='#cb1737',rose='#ff7892',pink='#ffc4cd',paper='#fff8ed',gold='#ffbd30',green='#008960';
const clamp=n=>min(1,max(0,n));

module.exports=function(g,id,d,t){
 const {oval,line,poly,box,text}=brushes(g),q=t*tau;
 function at(x,y,s,a,paint){
  g.save();g.translate(x,y);g.scale(s,s);g.rotate(a);paint();g.restore();
 }
 function bloom(x,y,r,a=0,c=rose){
  at(x,y,r,a,()=>{
   for(let j=0;j<5;j++){
    g.rotate(tau/5);oval(0,-.59,.38,.53,c);poly(paper,0,-.14,-1.15,0,-.89,.14,-1.15);
   }
   oval(0,0,.24,.24,gold);
  });
 }
 function gate(x,y,s){
  at(x,y,s,0,()=>{
   for(const k of [-1,1]){
    line(red,5,k*15,3,k*18,44);line(ink,6,k*18,40,k*18,45);
   }
   line(red,3,-23,12,23,12);line(red,5,-23,2,23,2);
   poly(ink,0,-28,-4,-15,-2,15,-2,28,-4,25,1,0,3,-25,1);
   box(-3,4,6,8,ink);line(gold,1,0,6,0,9);
  });
 }
 function parasol(x,y,r,a,c=red){
  at(x,y,r/24,a,()=>{
   line(ink,1.8,0,0,0,36);line(ink,3,0,-2,0,2);
   for(let j=-8;j<8;j++){
    const u=j*3,v=u+3,h=9+u*u/140,k=9+v*v/140;
    poly(j%2?c:'#f34756',0,0,0,u,h,v,k);line('#92213b',.48,0,0,u,h);
    line(paper,.95,u,h-2,v,k-2);
   }
   oval(0,1,4,1.4,ink);
  });
 }
 // The seal comes down twice per beat. The impression outlives the paw.
 function fox(x,y,s,name,mode='walk',question=false){
  let seed=0;for(const ch of name)seed=(seed*31+ch.charCodeAt(0))%997;
  const p=q+seed*.13,beat=(1+sin(4*p))/2,nap=mode==='nap',call=mode==='call',work=mode==='work',ask=mode==='ask';
  const lift=call?8*beat:work?3*(1-beat):ask?3*sin(p*2):nap?-3+sin(p):2*sin(p*2);
  const sash=[red,'#8e3967','#1f6779','#ef6539'][seed%4];
  at(x,y,s,0,()=>{
   oval(0,17,17,2,'#ac445c44');
   at(-5,14,1,.29*sin(p*2),()=>{
    g.beginPath();g.moveTo(2,0);g.bezierCurveTo(-15,8,-22,-3,-17,-17);g.bezierCurveTo(-15,-8,-3,-15,2,0);g.fillStyle='white';g.fill();g.strokeStyle=ink;g.lineWidth=1.3;g.stroke();
    poly(rose,0,-17,-16,-13,-12,-11,-8,-15,-10,-17,-7);
   });
   for(const k of [-1,1])oval(k*5,15+(mode==='walk'?k*2*sin(4*p):0),3,2,'white',1);
   poly(sash,1,-7,4-lift,7,4-lift,10,15,-10,15);line(gold,2,-7,12,7,12);
   at(0,-lift,1,nap?-.23:ask?.27*sin(2*p):.09*sin(3*p),()=>{
    for(const k of [-1,1]){
     poly('white',1.4,k*3,-7,k*13,-16,k*12,0);
     poly(red,0,k*6,-6,k*11,-12,k*10,-3);
    }
    poly('white',1.4,-12,-5,-5,-9,5,-9,12,-5,12,0,15,2,5,8,0,9,-5,8,-15,2,-12,0);
    poly(red,0,0,-8,2,-5,0,-2,-2,-5);
    for(const k of [-1,1]){
     line(red,1.6,k*4,-3,k*9,-5);line(red,1.3,k*8,3,k*12,1);
     if(nap||sin(p*3)>.98)line(ink,1.5,k*4,1,k*7,0);
     else oval(k*6,0,1.65,2.4,ink);
    }
    oval(0,3,1.8,1.1,ink);if(call)oval(0,5.5,2,1+beat,red);
    bloom(-10,-8,3.8,p,seed%2?rose:gold);
   });
   if(work){
    box(6,15,16,3,paper,1,1);box(12,14,5,2,`rgba(201,14,41,${beat})`);
    box(11,1+8*beat,7,6,red,1,1);oval(10,2+8*beat,3,3,'white',1);
   }
   if(call||ask)for(const k of call?[-1,1]:[1]){
    line(sash,4,k*7,10,k*15,7-beat*12);oval(k*15,7-beat*12,3,4,'white',1);
   }
   if(call||question||ask){oval(18,-12,5,7,call?red:gold,1);text(call?'!':'?',18,-12,11,call?'white':ink,8)}
   if(nap)text('z',15,-8+3*sin(p),12,ink,9);
  });
 }
 box(0,0,128,128,paper);
 oval(94,35,34,34,'#ffd7ce');
 for(let i=0;i<7;i++)oval((i*37+7*sin(q+i))%135,18+i*16,46,3,'#ffe7e0');
 line(ink,3,-3,31,9,13,39,4,45,-3);line(ink,1,8,17,24,16,35,10);
 for(let i=0;i<13;i++)bloom(i*3,20-i*1.4+6*sin(4*i),3+i%4,i+.2*sin(q),i%3?pink:rose);
 for(let i=0;i<28;i++){
  const f=(t+i*.38197)%1;
  oval((i*71+f*62+9*sin(2*q+i))%150-9,144*f-8,2.8,.45+Math.abs(sin(q*3+i)),i%3?rose:pink,0,q*2+i);
 }
 function notice(msg){gate(64,34,1.5);box(0,55,128,22,paper);text(msg||'НЕТ ДАННЫХ',64,66,14,ink,122)}
 if(id==='paseo'){
  if(!d.rows?.length)return notice('PASEO OFF');
  d.rows.slice(0,3).forEach(({name,agents:a,status},i)=>{
   const y=22+i*42;
   line('#ed9daa',1,0,y+20,128,y+20);
   if(a)fox(19,y+1,.89,name,a[3]?'call':a[0]?'work':a[1]?'ask':'nap',!!a[1]);
   else {parasol(20,y-12,16,.22*sin(q));line(ink,3,6,y+14,34,y-14)}
   text(name,84,y-11,14,ink,81);
   box(41,y-1,86,20,ink,5);
   if(!a)text(status||'PASEO OFF',84,y+9,13,paper,81);
   else a.forEach((v,j)=>text(v,52+j*21,y+9,17,['#64ddff','#ffdb44','#69f59d','#ff727c'][j],19));
  });
 }else if(id==='uptime'){
  if(!d.rows?.length)return notice('НЕТ САЙТОВ');
  const colors={up:green,warn:'#f6ae00',down:red},bad=d.rows.some(r=>r.state==='down');
  gate(99,95,.72);parasol(36+11*sin(q),92,27,.15*cos(q));
  fox(39+11*sin(q),114,.68,'葵',bad?'call':'walk');
  d.rows.slice(0,5).forEach(({name,state,history},i)=>{
   const y=9+18*i,c=colors[state]||'#89828b',h=(history||[]).slice(-14);
   oval(6,y,5,7,c);text(name,34,y,13,ink,42);
   let last=y;
   for(let j=0;j<14;j++){
    const x=58+j*5.1,z=y+sin(j*PI/13)*(3+(state==='down'?4:1)*sin(q*2-j*.4+i));
    if(j)line(ink,.8,x-5,last,x,z);last=z;
    const key=h[j+h.length-14];
    oval(x,z,2.25,key?4:1.6,key?colors[key]||'#89828b':'#dfced2');
    if(key)line(paper,.6,x-1,z-2,x-1,z);
   }
  });
 }else if(id==='calendar'){
  const clock=!!d.clock,c=d.urgent?red:d.warning?'#b45b00':ink;
  if(clock){
   // A narrow vermilion seal and a two-storey clock beside the procession.
   box(4,4,50,82,paper,4);box(5,5,48,80,red,4);
   const [hh,mm]=d.clock.split(':');
   text(hh,29,25,36,paper,43,'exo-2');text(mm,29,64,36,paper,43,'exo-2');
   for(const dx of [-3,3])oval(29+dx,44,1.6,1.6,paper);
   text(d.date,90,11,13,ink,65);gate(102,41,.93);
   const x=89+9*sin(q);parasol(x,43,29,.12*sin(q*2));
   fox(x-12,73,.72,'桜',d.urgent?'call':'walk');fox(x+12,74,.64,'月');
   box(0,90,128,38,paper);text(d.title,64,99,15,ink,121);
   text(d.subtitle,64,117,13,red,117);if(d.stale)text('!',117,25,16,red,10);
   return;
  }
  text(clock?d.date:d.live?'ДО КОНЦА':'ДО СТАРТА',64,8,13,c,91);
  if(d.stale)text('!',119,10,21,red,10);
  text(d.clock||calendarDuration(d.minutes),64,31,clock?38:29,c,118,'exo-2');
  const x=clock?63+22*sin(q):26+76*clamp((d.progress||0)/100);
  gate(101,53,.77);parasol(x,49,32,.16*sin(q*2));
  fox(x-12,74,.68,'桜',d.urgent?'call':'walk');fox(x+12,74,.62,'月');
  if(!clock){line(ink,2,26,87,102,87);line(red,3,26,87,x,87);bloom(x,87,4,q)}
  box(0,91,128,37,paper);text(d.title,64,clock?100:98,15,ink,123);
  text(clock?d.subtitle:d.range,64,clock?118:111,13,red,120);
  if(!clock){text(d.next?.time||'—',18,122,11,ink,34);text(d.next?.name,72,122,11,ink,69);text(d.count,118,122,11,red,17)}
 }else if(id==='host-resources'){
  if(!d.metrics?.length)return notice(d.status);
  text(d.name,64,9,16,ink,99);
  d.metrics.slice(0,5).forEach(([key,v],i)=>{
   const x=[33,95,22,64,106][i],y=i<2?45:100,hot=v>=90;
   // A gust travels across the parasols; only its leading edge spins them.
   const gust=Math.max(0,1-Math.abs(((t*5+5-i)%5)-1.2)/1.2);
   const turn=sin(gust*PI/2)**2,r=18+(i<2?11:3)*clamp((v||0)/100)+turn*1.5;
   if(v!=null)at(x,y,r,(hot?.87:.42)*turn,()=>{
    for(let j=0;j<24;j++){
     g.rotate(tau/24);poly(hot?(j%2?red:'#ef3941'):j%2?rose:pink,0,0,0,1,0,.966,.259);
     line(hot?ink:red,.025,0,0,1,0);line(paper,.045,.88,0,.85,.228);
    }
   });
   oval(x,y,17,15,hot?red:'#fffaf3');
   text(key,x,y-8,11,hot?paper:red,35);text(v==null?'—':v+(/TEMP/i.test(key)?'°':'%'),x,y+6,16,hot?paper:ink,39);
  });
 }else if(id==='github-activity'){
  const e=d.entry;if(!e)return notice(d.message);
  text(d.week?'НЕДЕЛЯ':'СЕГОДНЯ',64,10,15,ink,80);oval(115,9,5,5,d.stale?red:green);
  gate(64,79,1.04);
  [[e.created,e.previousCreated],[e.merged,e.previousMerged]].forEach(([v,prev],i)=>{
   const x=32+64*i,p=q+i*PI,force=clamp((v||0)/(d.week?50:10));
   const c=prev==null||v==null||v===prev?ink:v>prev?green:red;
   text(i?'ВЛИТО':'СОЗДАНО',x,27,12,ink,59);text(v??'—',x,47,29,c,57);
   text(prev==null||v==null?'—':v===prev?'=':(v>prev?'+':'')+(v-prev),x,66,14,c,51);
   const h=force*(1+sin(p*2))*7;
   parasol(x,91-h,15+force*14,.28*cos(p),i?'#94224c':red);
   fox(x,111-h*.42,.85,i?'雪':'春',v?'walk':'nap');
   for(let j=0;j<min(7,v);j++){
    const f=(t+j*.37+i*.5)%1;
    bloom(x+(i?-1:1)*(f*54-7),107-29*sin(PI*f),3*sin(PI*f),p+j);
   }
  });
 }
};
