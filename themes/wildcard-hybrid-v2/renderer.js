const sites=id==='uptime', hosts=id==='paseo', agenda=id==='calendar', system=id==='host-resources';
const stale=sample('stale'), ask=sample('rows',0,'agents',1)+sample('rows',1,'agents',1)+sample('rows',2,'agents',1);
const faults=sample('rows',0,'agents',3)+sample('rows',1,'agents',3)+sample('rows',2,'agents',3);
const made=sample('entry','created'), landed=sample('entry','merged');
const peak=max(sample('metrics',0,1),sample('metrics',1,1),sample('metrics',2,1),sample('metrics',3,1),sample('metrics',4,1));
const accent=stale?grey:sites?mint:hosts?(ask?gold:faults?red:C):agenda?(sample('urgent')?red:sample('warning')?gold:mint):(peak>89?red:C);
// Wildcard Hybrid is a split-card control board: every widget gets its own composition.
rect(0,0,128,128,'#160d24');rect(4,4,120,120,'#211334');
times(8,i=>{const a=i*.78+q*.4;dot(14+i*15,18+18*sin(a),i%3+1,i%2?C:B);});
if(sites){
 tx('SITES',10,14,12,B,46);tx(stale?'STALE':'LIVE',118,14,10,stale?grey:mint,28);times(5,i=>{const name=sample('rows',i,'name');if(name){const y=29+i*18,state=sample('rows',i,'state'),h=state==='up'?mint:state==='down'?red:state==='warn'?gold:grey;rect(9,y-9,110,14,'#321a48');tx(name,14,y,11,W,65);dot(112,y-4,3,h);const n=sample('rows',i,'history','length');times(10,j=>rect(15+j*6,y+5,4,2,sample('rows',i,'history',n-10+j)==='up'?mint:red));}});
}else if(hosts){
 tx('PASEO // AGENTS',9,14,11,B,110);if(!sample('rows',0,'name'))tx('OFFLINE',64,68,14,grey,110);times(3,i=>{const name=sample('rows',i,'name');if(name){const y=34+i*27;tx(name,10,y,12,W,46);times(4,j=>{const v=sample('rows',i,'agents',j);rect(60+j*15,y-11,13,20,j===0?B:j===1?gold:j===2?mint:red);tx(v,66+j*15,y+2,12,'#160d24',13);});}});
}else if(agenda){
 const ink=stale?grey:(sample('urgent')?red:sample('warning')?gold:B);tx('CALENDAR',9,14,11,ink,75);const clock=sample('clock');
 if(clock){tx(clock,64,47,30,W,124);tx(sample('date'),64,75,12,ink,124);tx(sample('title'),64,98,14,W,124);tx(sample('subtitle'),64,116,11,B,124);}
 else {tx(sample('live')?'IN PROGRESS':'UP NEXT',9,34,10,ink,62);tx(sample('duration'),119,34,12,W,35);tx(sample('title'),64,53,15,W,124);tx(sample('range'),64,70,11,ink,124);rect(10,82,108,5,'#4a2858');rect(10,82,1.08*sample('progress'),5,ink);tx(sample('next','time')?sample('next','time'):'--',12,109,12,W,35);tx(sample('next','name'),70,109,11,W,65);tx(sample('count'),118,109,13,ink,18);}
}else if(system){
 rect(0,0,128,128,'#190d2c');
 tx(sample('name'),64,10,15,W,120);
 if(!sample('metrics',0,0))tx(sample('status')?sample('status'):'НЕТ ДАННЫХ',64,64,15,grey,120);
 else times(5,i=>{
  const y=31+i*21,k=sample('metrics',i,0),v=sample('metrics',i,1);
  const h=v===null?grey:v>89?red:i%2?mint:'#ff9cde';
  const x=42+.39*max(0,min(100,v));
  tx(k,20,y,13,W,38);
  path('#553865',2,42,y,81,y);
  if(v!==null){
   path(h,2,42,y,x,y);
   oval(x,y,5,5+sin(q*2+i),h);
   dot(x+2*cos(q+i),y+2*sin(q+i),2,'#190d2c');
   tx(k==='TEMP'?'°':k==='GTEMP'?'°':'%',121,y,12,h,12);
  }
  tx(v===null?'—':v,101,y,17,h,28);
 });
}else{
 tx(sample('week')?'THIS WEEK':'TODAY',10,16,12,B,85);tx(stale?'STALE':'SYNCED',118,16,9,stale?red:mint,38);times(2,i=>{const v=i?landed:made,prev=sample('entry',i?'previousMerged':'previousCreated'),d=v-prev,y=51+i*33;rect(9,y-15,110,25,'#321a48');tx(i?'MERGED':'CREATED',16,y,10,W,49);tx(v===null?'--':v,77,y,22,i?mint:B,30);if(v!==null){if(prev!==null){tx(d>0?'+':d<0?'-':'=',105,y,13,d?accent:grey,9);tx(abs(d),116,y,12,d?accent:grey,16);}}});
}
