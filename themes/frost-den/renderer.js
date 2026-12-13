const sites=id==='uptime';
const hosts=id==='paseo';
const agenda=id==='calendar';
const system=id==='host-resources';
const top=sites?15:hosts?48:agenda?32:system?0:74;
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
// Snow and long shadows cross the border of the den.
poly('#213565',0,top+44,128,top+42,128,128,0,128);
times(6,i=>{
 const u=i*23;
 poly('#16254c',u,top+44,u+20,128,u+36,128);
});
{
translate(0,top);

dot(20,15,15,F);
times(9,i=>{
 const x=2+i*16;
 const h=12+i*7%25;
 poly(D,x-11,49,x,49-h,x+11,49);
 poly(E,x-6,40,x,46-h,x+4,37);
});
oval(63,44,77,9,E);
const jump=(1+cos(q))/2;
const y=36-jump*(5+12*power);
oval(64,46,31,5,D);
oval(64,40,19,11,C);
const tail=99+10*sin(q);
path(C,12,76,43,tail,35,tail+6,24+9*cos(q));
path(F,11,tail+6,24+9*cos(q),tail+7,19+9*cos(q));
times(2,i=>{
 const s=i*2-1;
 poly(C,64+s*21,y,64+s*20,y-18,64+s*5,y-7);
 poly(B,64+s*17,y-5,64+s*18,y-13,64+s*10,y-7);
});
poly(C,39,y+2,49,y-9,79,y-9,89,y+2,64,y+17);
poly(F,39,y+2,54,y+4,64,y+10,74,y+4,89,y+2,64,y+17);
times(2,i=>{
 const x=53+i*22;
 oval(x,y+1,2.5,1+jump*2,B);
});
oval(64,y+10,4,3,B);
oval(64,48,68,5,W);
times(2,i=>{
 const x=44+i*40;
 oval(x,45-jump*4,7,5,C);
 oval(x,47-jump*4,6,3,F);
});
times(8,i=>{dot(23+i*12,43-jump*(i%3*7+6),2,accent);});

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
   tx(title,21,y,12,W,40);
   dot(120,y,5,hue);
   const count=sample('rows',i,'history','length');
   times(14,j=>{
    const v=sample('rows',i,'history',count-14+j);
    const x=43+j*5.2;
    const tone=v==='up'?mint:v==='down'?red:v==='warn'?gold:grey;
    rect(x,y-5,4,10,tone);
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
  const x=24;
  const y=12+i*24+(24*i<top?0:54);
  const cx=21+43*i;
  const hue=question?gold:W;

  tx(label,x,y,13,hue,45);
  if(question===null)tx(off?off:'PASEO OFF',88,y,12,grey,76);
  else times(4,j=>{
   const v=sample('rows',i,'agents',j);
   tx(v,57+j*20,y,16,j===0?blue:j===1?gold:j===2?mint:red,19);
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
  tx(sample('date'),64,93,13,ink,124);
  tx(title,64,107,14,ink,124);
  tx(sample('subtitle'),64,121,12,W,124);
 }else{
  const next=sample('next','time');
  tx(sample('live')?'ДО КОНЦА':'ДО СТАРТА',31,7,11,ink,59);tx(sample('duration'),96,7,13,W,59);
  tx(title,64,23,14,W,124);
  tx(sample('range'),64,92,12,ink,124);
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

  tx(label,64,63,15,C,120);
  times(5,i=>{
   const x=13+25.5*i;
   const y=81;
   const span=24;
   const dy=23;

   const key=sample('metrics',i,0);
   const v=sample('metrics',i,1);
   const ink=v===null?grey:v>89?red:W;
   tx(key,x,y,11,C,span);
   tx(v===null?'—':v,x-(v===null?0:4),y+dy,19,ink,span-8);
   if(v!==null)tx(key==='TEMP'?'°':key==='GTEMP'?'°':'%',x+span/2-4,y+dy,10,ink,8);
   rect(x-span/2,y+dy+13,span*min(1,max(0,v/100)),3,v>89?red:C);
  });
 }
}else{
 const week=sample('week');

 tx(week?'НЕДЕЛЯ':'СЕГОДНЯ',56,7,13,C,101);
 tx(made===null?'!':stale?'!':'✓',115,7,14,stale?red:mint,20);
 times(2,i=>{
  const v=i?landed:made;
  const previous=sample('entry',i?'previousMerged':'previousCreated');
  const diff=v-previous;
  const hue=diff>0?mint:diff<0?red:grey;
  const trend=diff>0?'↑':diff<0?'↓':'=';
  const label=i?'ВЛИТО':'СОЗДАНО';

  const y=29+i*30;
  tx(label,26,y,11,W,50);
  tx(v===null?'—':v,70,y,21,i?mint:C,36);
  if(v!==null)if(previous!==null){
   tx(trend,94,y,13,hue,11);
   tx(abs(diff),113,y,14,hue,27);
  }
 });
}
