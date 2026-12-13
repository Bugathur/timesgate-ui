const sites=id==='uptime';
const hosts=id==='paseo';
const agenda=id==='calendar';
const system=id==='host-resources';
const top=sites?0:hosts?74:agenda?14:system?30:32;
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
// The marsh continues down behind the measurements.
rect(0,top+40,128,128,'#0c3446');
times(7,i=>{
 const z=i*19;
 path('#135069',2,z,128,z+sin(q+i)*6,top+46+i%3*7);
});
{
translate(0,top);

rect(0,40,128,14,D);
dot(103,16,15,F);
if(system)tx(sample('name'),103,16,12,B,27);

times(5,i=>{
 const x=6+i*6;
 path(C,1.5,x,46,x-4+sin(q+i),17+i*4);
 oval(x-4+sin(q+i),16+i*4,2,6,E);
});
path(E,2,38,26,34,43,41,43);
path(E,2,46,26,47,45,54,45);
oval(41,25,19,10,W);
poly(D,18,29,39,18,51,24,39,30);
const dive=max(0,-cos(q));
const hit=dive*dive*(0.68+0.32*power);
const x=62+14*hit;
const y=9+22*hit;
path(W,8,51,25,51-5*hit,13+7*hit,x,y);
path(C,3,51,28,47-5*hit,13+7*hit,x,y);
poly(E,x+4,y-2,x+24,y+12,x+3,y+3);
poly(D,x-16,y-2,x-3,y-6,x+6,y-2);
oval(x,y,9,6,W);
dot(x+3,y-1,2.4,K);
const catchFish=max(0,min(1,-sin(q)*4,hit*4));
const fishX=100+(1-catchFish)*13*sin(q)-14*(1-hit)*catchFish;
const fishY=45-(24-22*hit)*catchFish*(power);
poly(accent,fishX+6,fishY,fishX+14,fishY-5,fishX+14,fishY+5);
oval(fishX,fishY,9,4,accent);
dot(fishX-5,fishY-1,1,K);
times(5,i=>{
 const u=i*19;
 rect(u,47+i%2*4,10+4*sin(q+i),1,C);
 dot(98+(i-2)*hit*8,43-hit*(8+i%2*6),1.6,C);
});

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
   dot(48,y,5,hue);
   const count=sample('rows',i,'history','length');
   times(14,j=>{
    const v=sample('rows',i,'history',count-14+j);
    const x=55+j*5.2;
    const tone=v==='up'?mint:v==='down'?red:v==='warn'?gold:grey;
    rect(x,y-3,4,6,tone);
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

  tx(label,cx,7,12,hue,40);
  if(question===null)tx(off?off:'PASEO OFF',cx,42,9,grey,41);
  else times(4,j=>{
   const v=sample('rows',i,'agents',j);
   tx(v,cx,22+j*15,16,j===0?blue:j===1?gold:j===2?mint:red,40);
  });

  }
 });
}else if(agenda){
 const ink=stale?grey:alarm;
 const clock=sample('clock');
 const title=sample('title');
 if(stale)tx('!',120,top+10,16,red,12);
 if(clock){
  tx(sample('date'),64,7,13,ink,124);
  tx(clock,64,84,32,W,124);
  tx(title,64,107,14,ink,124);
  tx(sample('subtitle'),64,121,12,W,124);
 }else{
  const next=sample('next','time');
  tx(sample('live')?'ДО КОНЦА':'ДО СТАРТА',31,7,11,ink,59);tx(sample('duration'),96,7,13,W,59);
  tx(title,64,77,14,W,124);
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


  times(5,i=>{
   const x=i<2?32+64*i:21+(i-2)*43;
   const y=i<2?7:91;
   const span=i<2?59:40;
   const dy=i<2?14:19;

   const key=sample('metrics',i,0);
   const v=sample('metrics',i,1);
   const ink=v===null?grey:v>89?red:W;
   tx(key,x,y,11,C,span);
   tx(v===null?'—':v,x-(v===null?0:4),y+dy,19,ink,span-8);
   if(v!==null)tx(key==='TEMP'?'°':key==='GTEMP'?'°':'%',x+span/2-4,y+dy,10,ink,8);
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

  const x=32+64*i;
  tx(label,x,22,11,W,61);
  tx(v===null?'—':v,x,98,25,i?mint:C,60);
  if(v!==null)if(previous!==null){
   tx(trend,x-17,120,15,hue,18);
   tx(abs(diff),x+8,120,15,hue,37);
  }
 });
}
