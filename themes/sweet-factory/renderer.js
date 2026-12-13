const sites=id==='uptime';
const hosts=id==='paseo';
const agenda=id==='calendar';
const system=id==='host-resources';
const alarm=sample('urgent')?red:sample('warning')?gold:C;

if(sites){
 rect(0,0,128,128,'#24121b'); tx('SUGAR CHECK',64,10,11,E,120);
 times(5,i=>{const name=sample('rows',i,'name'),state=sample('rows',i,'state'),y=22+i*21,hue=state==='up'?mint:state==='down'?red:state==='warn'?gold:grey;if(name){oval(18,y+8,8,8,hue);tx(name,31,y+11,11,W,66);times(14,j=>{const n=sample('rows',i,'history','length'),v=sample('rows',i,'history',n-14+j);rect(84+j*3,y+3,2,10,v==='up'?mint:v==='down'?red:v==='warn'?gold:grey);});}});
}else if(hosts){
 rect(0,0,128,128,'#24121b'); tx('PASEO PICK-N-MIX',64,11,10,E,124);
 times(3,i=>{const x=22+i*42,y=42+(i%2)*38,name=sample('rows',i,'name'),off=sample('rows',i,'status'); if(name){rect(x-18,y-15,36,47,'#7a3e68');tx(name,x,y-5,9,W,34);tx(sample('rows',i,'agents',0),x-12,y+11,14,C,16);tx(sample('rows',i,'agents',1),x+12,y+11,14,gold,16);tx(sample('rows',i,'agents',2),x-12,y+27,14,mint,16);tx(sample('rows',i,'agents',3),x+12,y+27,14,red,16);}else tx(off?off:'PASEO OFF',x,y,8,grey,38);});
}else if(agenda){
 rect(0,0,128,128,'#24121b'); oval(64,50,54,39,'#7a3e68'); tx(sample('clock')?sample('clock'):sample('duration'),64,57,27,W,110); tx(sample('clock')?sample('date'):sample('range'),64,79,10,E,112); tx(sample('title'),64,98,13,W,116); tx(sample('subtitle'),64,112,9,'#fff1c7',116); if(!sample('clock')){rect(14,120,100,3,grey);rect(14,120,sample('progress'),3,alarm);}
}else if(system){
 rect(0,0,128,128,'#24121b');
 const pink='#ff85b4',cream='#fff1c7',plum='#7a3e68';
 tx(sample('name'),64,8,12,cream,120);
 if(!sample('metrics',0,0)) tx(sample('status')?sample('status'):'NO DATA',64,59,14,W,120);
 else {
  rect(5,21,56,74,plum); rect(8,24,50,59,pink);
  rect(10,26,46,54,'#391e35');
  times(6,j=>{
   const icing=j%2?pink:cream;
   rect(3+j*10,18,10,8,icing); dot(8+j*10,26,5,icing);
  });
  rect(22,87,22,8,'#24121b'); rect(26,95,14,5,pink);
  dot(13,89,3,mint); dot(53,89,3,gold);
  times(5,i=>{
   const key=sample('metrics',i,0),v=sample('metrics',i,1),y=27+(i-1)*21;
   const h=v===null?grey:v<90?i%2?mint:cream:red,unit=key==='TEMP'?'°':key==='GTEMP'?'°':'%';
   if(key){
    if(i) rect(66,y-9,60,18,'#49243d');
    tx(key,i?80:33,i?y:42,i?9:12,pink,i?26:42);
    tx(v===null?'—':v,i?v===null?109:104:v===null?33:26,i?y:62,i?13:22,h,i?20:29);
    if(v!==null) tx(unit,i?119:48,i?y:60,i?10:13,h,i?11:13);
   }
  });
 }
 rect(0,114,128,12,plum);
 times(9,j=>{
  const x=j*16+16*t-8;
  dot(x,120,4,pink); dot(x,120,2,'#24121b');
 });
 times(5,j=>{
  const x=j*32+32*t-16;
  oval(x,109,10,5,cream); rect(x-10,108,20,3,pink);
  oval(x,106,10,4,mint); oval(x-3,105,3,1,W);
 });
}else{
 rect(0,0,128,128,'#24121b');tx(sample('week')?'WEEKLY BATCH':'TODAY\'S BATCH',64,11,10,E,120);times(2,i=>{const x=35+i*58,v=sample('entry',i?'merged':'created'),p=sample('entry',i?'previousMerged':'previousCreated'),d=v-p;rect(x-19,31,38,38,i?C:gold);tx(v===null?'—':v,x,56,19,'#24121b',34);tx(i?'MERGED':'CREATED',x,82,8,E,42);if(v!==null)if(p!==null)tx((d>0?'+':'')+d,x,98,11,d>0?mint:d<0?red:grey,38);});tx(sample('stale')?'STALE':'FRESH',64,119,10,sample('stale')?red:mint,120);
}
