const sites=id==='uptime';
const hosts=id==='paseo';
const agenda=id==='calendar';
const system=id==='host-resources';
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
rect(0,0,128,56,'#153e62');
dot(24,22,15,F);
poly(D,0,49,10,37,29,53,44,41,70,53,128,22,128,81,0,81);
rect(0,56,128,72,'#085273');
times(9,i=>{
 rect(14+9*sin(i+q),58+7*i,17-i,2,'#44afbf');
});
const swell=(1-cos(q))*0.5;
const x=23+4*sin(q);
const y=89-swell*(9+25*power);
path(W,2,x,y,x+sin(q)*5,y-40);
poly(accent,x+sin(q)*5,y-42,x+sin(q)*5-14,y-40+sin(4*q)*3,x+sin(q)*5,y-36);
poly(F,x-2,y-35,x-2,y-4,x-18,y-5);
poly(accent,x+2,y-33,x+15+5*power,y-5,x+2,y-4);
poly(B,x-21,y-2,x+23,y-2,x+13,y+8,x-13,y+8);
rect(x-18,y,35,2,E);
times(4,i=>{
 const u=i*15-4;
 const v=98+5*sin(q+i)-swell*(9+26*power);
 oval(u,v,13,6,C);
 oval(u-1,v+4,13,7,D);
 oval(u,v+9,13,7,'#085273');
});
times(4,i=>{
 path(C,1,3+i*8,111+4*sin(q+i),10+i*8,109+4*sin(q+i));
});
poly(B,44,0,128,0,128,128,49,128,43,91,49,61);
if(sites){
 if(!sample('rows',0,'name'))tx('НЕТ САЙТОВ',87,65,13,grey,75);
 times(5,i=>{
  const label=sample('rows',i,'name');
  const state=sample('rows',i,'state');
  const lineY=9+25*i;
  if(label){
   dot(57,lineY,5,state==='up'?mint:state==='down'?red:state==='warn'?gold:grey);
   tx(label,94,lineY,13,W,59);
   const count=sample('rows',i,'history','length');
   times(14,j=>{
    const v=sample('rows',i,'history',count-14+j);
    rect(52+5.25*j,lineY+8,4,6,v==='up'?mint:v==='warn'?gold:v==='down'?red:grey);
   });
  }
 });
}else if(hosts){
 if(!sample('rows',0,'name'))tx('PASEO OFF',87,65,13,grey,75);
 times(3,i=>{
  const label=sample('rows',i,'name');
  const askHere=sample('rows',i,'agents',1);
  const off=sample('rows',i,'status');
  const pos=9+i*42;
  if(label){
   tx(label,87,pos,14,askHere?gold:W,66);
   if(askHere===null)tx(off?off:'PASEO OFF',88,pos+18,11,grey,72);
   else times(4,j=>{
    tx(sample('rows',i,'agents',j),69+j%2*37,pos+14+floor(j/2)*14,14,j===0?blue:j===1?gold:j===2?mint:red,34);
   });
  }
 });
}else if(agenda){
 const clock=sample('clock');
 const ink=stale?grey:alarm;
 if(stale)tx('!',40,8,15,red,12);
 if(clock){
  tx(sample('date'),87,16,12,ink,76);
  tx(clock,87,46,26,W,77);
  tx(sample('title'),87,80,14,ink,76);
  tx(sample('subtitle'),87,104,11,W,76);
 }else{
  tx(sample('live')?'ДО КОНЦА':'ДО СТАРТА',87,9,12,ink,76);
  tx(sample('duration'),87,33,19,W,76);
  tx(sample('title'),87,56,13,W,75);
  tx(sample('range'),87,73,11,ink,74);
  rect(52,84,71,4,grey);
  rect(52,84,0.71*sample('progress'),4,ink);
  tx(sample('next','time'),73,101,12,W,43);
  tx(sample('count'),111,101,13,ink,24);
  tx(sample('next','name'),87,118,11,W,74);
 }
}else if(system){
 tx(sample('name'),87,9,14,C,74);
 if(!sample('metrics',0,0))tx(sample('status'),87,65,12,grey,75);
 times(5,i=>{
  const key=sample('metrics',i,0);
  const v=sample('metrics',i,1);
  const ink=v===null?grey:v>89?red:W;
  const pos=30+22*i;
  if(key){
   tx(key,66,pos,11,C,30);
   tx(v===null?'—':v,99,pos,17,ink,31);
   if(v!==null)tx(key==='TEMP'?'°':key==='GTEMP'?'°':'%',120,pos,10,ink,11);
  }
 });
}else{
 tx(sample('week')?'НЕДЕЛЯ':'СЕГОДНЯ',81,10,12,C,61);
 tx(made===null?'!':stale?'!':'✓',119,10,13,stale?red:mint,14);
 times(2,i=>{
  const v=i?landed:made;
  const prev=sample('entry',i?'previousMerged':'previousCreated');
  const delta=v-prev;
  const hue=delta>0?mint:delta<0?red:grey;
  const pos=32+i*54;
  tx(i?'ВЛИТО':'СОЗДАНО',88,pos,12,W,74);
  tx(v===null?'—':v,70,pos+22,23,C,39);
  if(v!==null)if(prev!==null){
   tx(delta>0?'↑':delta<0?'↓':'=',96,pos+23,15,hue,13);
   tx(abs(delta),114,pos+23,15,hue,24);
  }
 });
}
