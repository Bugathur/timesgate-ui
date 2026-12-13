const sites=id==='uptime', hosts=id==='paseo', agenda=id==='calendar', system=id==='host-resources';
const stale=sample('stale'), ask=sample('rows',0,'agents',1)+sample('rows',1,'agents',1)+sample('rows',2,'agents',1);
const faults=sample('rows',0,'agents',3)+sample('rows',1,'agents',3)+sample('rows',2,'agents',3);
const made=sample('entry','created'), landed=sample('entry','merged');
const alarm=sample('urgent')?red:sample('warning')?gold:C;
const peak=max(sample('metrics',0,1),sample('metrics',1,1),sample('metrics',2,1),sample('metrics',3,1),sample('metrics',4,1));
const accent=stale?grey:sites?(sample('pressure')?red:C):hosts?(ask?gold:faults?red:mint):agenda?alarm:system?(peak>89?red:C):(landed>made?mint:C);
// Rain Runner uses a wet road and a moving dashboard rail behind every data view.
rect(0,0,128,128,'#06131b');
times(12,i=>{const x=(i*17+q*18)%145-8;poly('#123642',x,0,x-18,128,x-30,128);});
rect(0,91,128,37,'#0b2028');
times(5,i=>{const x=8+i*29;rect(x,96,2,24,'#55d8db');});
if(sites){
 tx('UPTIME',8,12,11,C,48); if(!sample('rows',0,'name'))tx('NO SITES',64,66,14,grey,116);
 times(5,i=>{const name=sample('rows',i,'name');if(name){const y=28+i*17;const state=sample('rows',i,'state');const hue=state==='up'?mint:state==='down'?red:state==='warn'?gold:grey;tx(name,7,y,11,W,76);dot(120,y-4,4,hue);const n=sample('rows',i,'history','length');times(12,j=>{const v=sample('rows',i,'history',n-12+j);rect(7+j*5.2,y+3,4,5,v==='up'?mint:v==='down'?red:v==='warn'?gold:grey);});}});
}else if(hosts){
 tx('PASEO',8,12,11,C,48); if(!sample('rows',0,'name'))tx('PASEO OFF',64,66,13,grey,116);
 times(3,i=>{const name=sample('rows',i,'name');if(name){const y=32+i*20;tx(name,7,y,12,W,43);times(4,j=>tx(sample('rows',i,'agents',j),55+j*18,y,14,j===0?blue:j===1?gold:j===2?mint:red,17));}});
}else if(agenda){
 tx(stale?'CALENDAR !':'CALENDAR',8,12,11,alarm,100);const clock=sample('clock');
 if(clock){tx(clock,64,48,31,W,124);tx(sample('date'),64,78,12,alarm,124);tx(sample('title'),64,101,14,W,124);tx(sample('subtitle'),64,119,11,C,124);}
 else {tx(sample('live')?'LIVE':'NEXT',8,34,11,alarm,35);tx(sample('duration'),120,34,13,W,35);tx(sample('title'),64,52,15,W,124);tx(sample('range'),64,71,11,alarm,124);rect(8,83,112,4,grey);rect(8,83,1.12*sample('progress'),4,alarm);tx(sample('next','time')?sample('next','time'):'—',9,110,12,W,36);tx(sample('next','name'),70,110,11,W,70);tx(sample('count'),120,110,13,alarm,15);}
}else if(system){
 rect(0,0,128,128,'#06101c');
 tx(sample('name'),64,10,15,W,118);
 if(!sample('metrics',0,0))tx(sample('status')?sample('status'):'НЕТ ДАННЫХ',64,64,15,grey,120);
 else times(5,i=>{
  const k=sample('metrics',i,0),v=sample('metrics',i,1),h=v===null?grey:v>89?red:C;
  const x=i<2?32+i*64:22+(i-2)*42;
  if(i<2){
   dot(x,53,31,'#102b39');dot(x,53,27,'#06101c');
   times(10,j=>{
    const a=3.14+j*.349;
    path(j*10<v?h:'#375069',5,x+25*cos(a),53+25*sin(a),x+30*cos(a),53+30*sin(a));
   });
   tx(k,x,39,12,h,39);
  }else tx(k,x,97,12,h,39);
  const y=i<2?58:115;
  tx(v===null?'—':v,x-(v===null?0:i<2?6:5),y,i<2?23:17,v>89?red:W,i<2?39:28);
  if(v!==null)tx(k==='TEMP'?'°':k==='GTEMP'?'°':'%',x+(i<2?17:14),y,12,h,11);
 });
 times(8,j=>{const z=((j%4+t)%4)/4,s=j<4?-1:1;path(C,1,64+s*53*z,73+14*z,64+s*(53*z+6),75+14*z);});
}else{
 tx(sample('week')?'WEEK':'TODAY',8,15,12,C,72);tx(stale?'!':'OK',120,15,12,stale?red:mint,20);
 times(2,i=>{const v=i?landed:made,prev=sample('entry',i?'previousMerged':'previousCreated'),diff=v-prev,y=47+i*32;tx(i?'MERGED':'CREATED',8,y,10,W,52);tx(v===null?'—':v,68,y,24,i?mint:C,34);if(v!==null){if(prev!==null){tx(diff>0?'↑':diff<0?'↓':'=',102,y,14,diff?accent:grey,10);tx(abs(diff),119,y,13,diff?accent:grey,18);}}});
}
