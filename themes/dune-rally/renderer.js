const sites=id==='uptime';
const hosts=id==='paseo';
const agenda=id==='calendar';
const system=id==='host-resources';
const top=sites?74:hosts?24:agenda?46:system?44:0;
const stale=sample('stale');
const ask=sample('rows',0,'agents',1)+sample('rows',1,'agents',1)+sample('rows',2,'agents',1);
const faults=sample('rows',0,'agents',3)+sample('rows',1,'agents',3)+sample('rows',2,'agents',3);
const work=sample('rows',0,'agents',0)+sample('rows',1,'agents',0)+sample('rows',2,'agents',0);
const notes=sample('rows',0,'agents',2)+sample('rows',1,'agents',2)+sample('rows',2,'agents',2);
const alarm=sample('urgent')?red:sample('warning')?gold:C;
const peak=max(sample('metrics',0,1),sample('metrics',1,1),sample('metrics',2,1),sample('metrics',3,1),sample('metrics',4,1));
const made=sample('entry','created');
const landed=sample('entry','merged');
const power=sites?min(1,0.2+pressure*2):hosts?ask?1:min(1,(work+notes+faults)/9):agenda?sample('clock')?sample('clock',1)===':'?sample('clock',0)/24:sample('clock',0)*10/24+sample('clock',1)/24:sample('urgent')?1:sample('warning')?0.8:pressure:system?min(1,peak/100):min(1,(made+landed)/16);
const accent=stale?grey:sites?pressure?red:C:hosts?ask?gold:faults?red:work?blue:mint:agenda?alarm:system?peak>89?red:C:landed>made?mint:C;
// Sunset is reflected across the whole sky.
rect(0,0,128,top,'#4e2048');
poly('#612046',0,top,128,top-34,128,top);
poly('#39183c',0,128,128,top+47,128,128);
{
translate(0,top);

rect(0,0,128,54,'#692455');
dot(90,22,21,C);
times(4,i=>{rect(65,23+i*5,50,i+1,'#692455');});
poly(D,0,31,29,13,51,30,73,25,111,40,128,21,128,54,0,54);
poly(E,0,37,42,30,68,46,95,36,128,40,128,54,0,54);
poly(B,0,40,42,34,64,48,96,39,128,43,128,54,0,54);
const travel=((t+0.46)%1);
const x=210*travel-33+17*sin(6.283185*travel);
const lift=max(0,1-abs(x-64)/40);
const y=36-3*cos((x-42)*0.07)-lift*(4+9*power);
oval(x,41+4*lift,20-7*lift,2,K);
translate(x,y);
times(6,i=>{dot(-20-i*5,3+i%2*2-abs(sin(q*4+i))*i,1+i/2,F);});
poly(accent,-22,-12,-15,-12,-10,-21,6,-21,13,-13,22,-11,23,0,-22,0);
poly(B,-12,-13,-9,-19,-2,-19,-2,-13);
poly(B,1,-19,5,-19,10,-13,1,-13);
rect(-20,-10,40,3,W);
rect(18,-10,5,4,C);
rect(-25,-14,5,12,K);
times(2,i=>{
 const a=i*28-14;
 dot(a,0,7,K);
 dot(a,0,4,F);
 path(D,2,a,0,a+3*cos(q*9),3*sin(q*9));
});
translate(-x,-y);

}
translate(0,-top);
if(sites){
 if(!sample('rows',0,'name'))tx('НЕТ САЙТОВ',64,top>36?18:110,14,grey,118);
 times(5,i=>{
  const title=sample('rows',i,'name');
  if(title){
   const y=7+15*i+(15*i<top?0:54);
   const state=sample('rows',i,'state');
   const hue=state==='up'?mint:state==='down'?red:state==='warn'?gold:grey;
   tx(title,107,y,12,W,40);
   dot(80,y,5,hue);
   const count=sample('rows',i,'history','length');
   times(14,j=>{
    const v=sample('rows',i,'history',count-14+j);
    const x=1+j*5.2;
    const tone=v==='up'?mint:v==='down'?red:v==='warn'?gold:grey;
    rect(x,y-4,4,8,tone);
   });
  }
 });
}else if(hosts){
 if(!sample('rows',0,'name'))tx('PASEO OFF',64,top>35?18:110,13,grey,118);
 times(3,i=>{
  const label=sample('rows',i,'name');
  if(label){
  const off=sample('rows',i,'status');
  const question=sample('rows',i,'agents',1);
  const x=104;
  const y=12+i*24+(24*i<top?0:54);
  const cx=21+43*i;
  const hue=question?gold:W;

  tx(label,x,y,13,hue,45);
  if(question===null)tx(off?off:'PASEO OFF',40,y,12,grey,76);
  else times(4,j=>{
   const v=sample('rows',i,'agents',j);
   tx(v,10+j*20,y,16,j===0?blue:j===1?gold:j===2?mint:red,19);
  });

  }
 });
}else if(agenda){
 const ink=stale?grey:alarm;
 const clock=sample('clock');
 const title=sample('title');
 if(stale)tx('!',120,top+10,16,red,12);
 if(clock){
  tx(clock,64,16,32,W,124);
  tx(sample('date'),64,39,13,ink,124);
  tx(title,64,107,14,ink,124);
  tx(sample('subtitle'),64,121,12,W,124);
 }else{
  const next=sample('next','time');
  tx(sample('live')?'ДО КОНЦА':'ДО СТАРТА',31,7,11,ink,59);tx(sample('duration'),96,7,13,W,59);
  tx(title,64,23,14,W,124);
  tx(sample('range'),64,38,12,ink,124);
  rect(4,103-2,120,4,grey);rect(4,103-2,1.2*sample('progress'),4,ink);
  tx(next?next:'—',19,117,12,W,36);tx(sample('next','name'),73,117,11,W,70);tx(sample('count'),118,117,13,ink,19);
 }
}else if(system){
 const label=sample('name');
 const status=sample('status');
 if(!sample('metrics',0,0)){
  tx(label,64,top>35?9:103,14,W,120);
  tx(status?status:'—',64,top>35?25:120,13,grey,120);
 }else{

  tx(label,64,105,15,C,120);
  times(5,i=>{
   const x=13+25.5*i;
   const y=8;
   const span=24;
   const dy=19;

   const key=sample('metrics',i,0);
   const v=sample('metrics',i,1);
   const ink=v===null?grey:v>89?red:W;
   tx(key,x,y,11,C,span);
   tx(v===null?'—':v,x-(v===null?0:4),y+dy,16,ink,span-8);
   if(v!==null)tx(key==='TEMP'?'°':key==='GTEMP'?'°':'%',x+span/2-4,y+dy,10,ink,8);
   rect(x-span/2,y+dy+13,span*min(1,max(0,v/100)),3,v>89?red:C);
  });
 }
}else{
 const week=sample('week');

 tx(week?'НЕДЕЛЯ':'СЕГОДНЯ',56,61,13,C,101);
 tx(made===null?'!':stale?'!':'✓',115,61,14,stale?red:mint,20);
 times(2,i=>{
  const v=i?landed:made;
  const previous=sample('entry',i?'previousMerged':'previousCreated');
  const diff=v-previous;
  const hue=diff>0?mint:diff<0?red:grey;
  const trend=diff>0?'↑':diff<0?'↓':'=';
  const label=i?'ВЛИТО':'СОЗДАНО';

  const x=32+64*i;
  tx(label,x,76,11,W,61);
  tx(v===null?'—':v,x,98,25,i?mint:C,60);
  if(v!==null)if(previous!==null){
   tx(trend,x-17,120,15,hue,18);
   tx(abs(diff),x+8,120,15,hue,37);
  }
 });
}
