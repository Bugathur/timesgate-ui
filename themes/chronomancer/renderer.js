const sites=id==='uptime';
const hosts=id==='paseo';
const agenda=id==='calendar';
const system=id==='host-resources';
const stale=sample('stale');
const alarm=sample('urgent')?red:sample('warning')?gold:C;

if(sites){
 rect(0,0,128,128,'#120b08');
 tx('CHRONICLE',5,10,10,E,118);
 tx('WATCH / '+sample('rows','length'),5,24,9,D,118);
 times(5,i=>{
  const y=31+i*18, name=sample('rows',i,'name'), state=sample('rows',i,'state');
  const hue=state==='up'?mint:state==='down'?red:state==='warn'?gold:grey;
  if(name){
   rect(5,y,118,14,'#5c3022'); dot(10,y+7,3,hue); tx(name,17,y+9,10,W,70);
   times(14,j=>{const n=sample('rows',i,'history','length');const v=sample('rows',i,'history',n-14+j);rect(91+j*2,y+4,1,6,v==='up'?mint:v==='down'?red:v==='warn'?gold:grey);});
  }
 });
}else if(hosts){
 rect(0,0,128,128,'#120b08');
 tx('PASEO',5,11,11,E,118); tx('FOUR SIGNALS',5,22,8,D,118);
 times(3,i=>{
  const y=29+i*32, name=sample('rows',i,'name'), off=sample('rows',i,'status');
  if(name){
   tx(name,6,y+8,11,W,116); tx(sample('rows',i,'agents',0),8,y+24,16,C,24); tx(sample('rows',i,'agents',1),38,y+24,16,gold,24); tx(sample('rows',i,'agents',2),68,y+24,16,mint,24); tx(sample('rows',i,'agents',3),98,y+24,16,red,24);
 }else tx(off?off:'PASEO OFF',64,y+15,10,grey,118);
 });
}else if(agenda){
 rect(0,0,128,128,'#120b08'); rect(5,5,118,118,'#5c3022');
 tx(sample('clock')?'TIMEKEEPER':sample('live')?'TIMEKEEPER':'NEXT EVENT',64,16,9,E,112);
 tx(sample('clock')?sample('clock'):sample('duration'),64,52,29,W,116);
 tx(sample('date')?sample('date'):sample('range'),64,72,11,alarm,116);
 tx(sample('title'),64,91,14,W,116); tx(sample('subtitle'),64,105,10,D,116);
 if(!sample('clock')){rect(12,112,104,3,grey);rect(12,112,1.04*sample('progress'),3,alarm);tx(sample('next','time'),17,124,9,W,34);tx(sample('next','name'),75,124,9,W,76);}
}else if(system){
 rect(0,0,128,128,'#120b08');
 rect(0,0,128,15,'#5c3022'); tx(sample('name'),64,7,11,W,120);
 times(2,k=>{
  const x=k?109:19,y=71,brass='#bd793b';
  dot(x,y,12,brass);
  times(10,j=>{
   const a=j*0.628319+(k?-1:1)*t*3.141593;
   rect(x+13*cos(a)-2,y+13*sin(a)-2,4,4,brass);
  });
  dot(x,y,9,'#301911');
  times(5,j=>{
   const a=j*1.256637+(k?-1:1)*t*3.141593;
   path(brass,2,x,y,x+10*cos(a),y+10*sin(a));
  });
  dot(x,y,3,gold);
 });
 if(!sample('metrics',0,0)) tx(sample('status')?sample('status'):'NO DATA',64,71,12,W,58);
 else times(5,i=>{
  const key=sample('metrics',i,0),v=sample('metrics',i,1);
  const x=i?i%2?23:105:64,y=i?i<3?36:106:71,radius=i?20:29;
  const h=v===null?grey:v<90?mint:red,unit=key==='TEMP'?'°':key==='GTEMP'?'°':'%';
  if(key){
   dot(x,y,radius,'#ae6533'); dot(x,y,radius-2,gold); dot(x,y,radius-3,'#241610');
   tx(key,x,y-(i?6:9),i?9:12,W,i?28:40);
   tx(v===null?'—':v,x-(v===null?0:i?5:7),y+6,i?13:19,h,i?19:31);
   if(v!==null) tx(unit,x+(i?10:16),y+5,i?10:13,h,i?10:14);
   const a=3.92699+4.71239*min(1,max(0,v/100));
   if(v!==null) dot(x+(radius-2)*cos(a),y+(radius-2)*sin(a),2.5,h);
  }
 });
}else{
 rect(0,0,128,128,'#120b08'); tx(sample('week')?'WEEKLY LEDGER':'TODAY\'S LEDGER',5,11,10,E,118);
 times(2,i=>{const x=34+i*60,v=sample('entry',i?'merged':'created'),p=sample('entry',i?'previousMerged':'previousCreated'),d=v-p;tx(i?'MERGED':'CREATED',x,34,9,D,50);dot(x,63,18,i?C:gold);tx(v===null?'—':v,x,68,18,W,38);if(v!==null)if(p!==null)tx((d>0?'+':'')+d,x,91,11,d>0?mint:d<0?red:grey,42);});
 tx(stale?'STALE':'SYNCED',64,117,10,stale?red:mint,118);
}
