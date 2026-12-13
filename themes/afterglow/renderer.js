// The cutter crosses the reflection. The sail reefs in heavy weather.
const sites=id==='uptime', hosts=id==='paseo', clock=sample('clock');
const x=-23+t*174, y=79+1.4*sin(q*3);
const sail=26-5*sample('power')-7*sample('alarm');
times(3,i=>{
 const a=x-13-i*7;
 path(C,1,a,y+2+i,a+6+2*sin(q*5+i),y+2+i);
});
poly(B,x-14,y-3,x+16,y-4,x+10,y+1,x-10,y+1);
path(B,1,x,y-3,x,y-sail);
poly(B,x-1,y-sail,x-2,y-6,x-13,y-5,x-8,y-12);
poly('#51203e',x+2,y-sail+4,x+12,y-6,x+2,y-6);
path(C,1,x+2,y-sail+4,x+12,y-6);
const stale=sample('stale');
if(sites){
 if(!sample('rows',0,'name')){rect(0,0,128,24,B);tx('НЕТ САЙТОВ',64,12,15,F,120);}
 times(5,i=>{
  const name=sample('rows',i,'name');
  if(name){
   const cy=i<2?8+16*i:89+15*(i-2),s=sample('rows',i,'state');
   rect(0,cy-8,128,16,'#140f29eb');
   dot(6,cy,3,s==='up'?mint:s==='warn'?gold:s==='down'?red:grey);
   tx(name,32,cy-1,13,F,41);
   times(14,j=>{
    const h=sample('rows',i,'history',sample('rows',i,'history','length')-14+j);
    rect(55+5*j,cy-(j===13?5:3),3,j===13?10:6,h==='up'?mint:h==='warn'?gold:h==='down'?red:grey);
   });
  }
 });
}else if(hosts){
 rect(0,0,128,21,'#140f29ed');
 tx('ХОСТ',21,9,11,C,39);
 times(4,j=>{tx(j===0?'RUN':j===1?'?':j===2?'NEW':'!',52+21*j,9,11,j===0?blue:j===1?gold:j===2?mint:red,20);});
 if(!sample('rows',0,'name'))tx('PASEO OFF',64,110,17,F,120);
 times(3,i=>{
  const name=sample('rows',i,'name'),cy=i===0?31:99+(i-1)*19;
  if(name){
   rect(0,cy-10,128,20,'#140f29ed');
   tx(name,21,cy-1,14,sample('rows',i,'agents',1)?gold:F,39);
   if(sample('rows',i,'agents',0)===null)tx(sample('rows',i,'status')?sample('rows',i,'status'):'PASEO OFF',85,cy-1,13,grey,80);
   else times(4,j=>{tx(sample('rows',i,'agents',j),52+21*j,cy-1,17,j===0?blue:j===1?gold:j===2?mint:red,19);});
  }
 });
}else if(id==='calendar'){
 const hue=stale?grey:sample('urgent')?red:sample('warning')?gold:C;
 rect(0,0,128,35,'#140f2988');
 if(clock){
  tx(clock,38,16,31,F,70);
  tx(sample('date'),101,16,13,hue,47);
  rect(0,91,128,37,'#140f29cc');
  tx(sample('title'),64,99,16,F,120);
  tx(sample('subtitle'),64,118,14,C,120);
 }else if(sample('minutes')!==null){
  tx(sample('duration'),32,15,21,F,61);
  tx(sample('live')?'ДО КОНЦА':'ДО СТАРТА',96,7,12,hue,59);
  tx(sample('range'),96,23,12,F,60);
  rect(0,88,128,40,B);rect(0,88,1.28*sample('progress'),2,hue);
  tx(sample('title'),64,98,15,F,121);
  tx(sample('next','time'),18,118,12,C,33);tx(sample('next','name'),72,118,12,F,69);tx(sample('count'),117,118,12,C,19);
 }else tx('НЕТ ДАННЫХ',64,15,15,F,120);
 if(stale){rect(0,35,128,13,B);tx('УСТАРЕЛО',64,41,11,gold,110);}
}else if(id==='host-resources'){
 rect(0,0,128,34,'#140f29dd');rect(0,92,128,36,'#140f29ed');
 tx(sample('name'),64,15,15,C,sample('metrics',0,0)?41:120);
 if(!sample('metrics',0,0))tx(sample('status')?sample('status'):'НЕТ ДАННЫХ',64,109,15,F,120);
 else times(5,i=>{
  const k=sample('metrics',i,0),v=sample('metrics',i,1),cx=i<2?21+86*i:21+43*(i-2),cy=i<2?6:98;
  const hue=v===null?grey:v>89?red:C;
  tx(k,cx,cy,11,hue,39);
  tx(v===null?'—':v,cx-(v===null?0:5),cy+16,19,v>89?red:F,28);
  if(v!==null){
   tx(k==='TEMP'?'°':k==='GTEMP'?'°':'%',cx+13,cy+16,12,hue,10);
   rect(cx-17,cy+26,34,2,'#48314e');rect(cx-17,cy+26,.34*min(100,max(0,v)),2,hue);
  }
 });
}else{
 rect(0,0,128,22,'#140f29cc');
 tx(sample('week')?'НЕДЕЛЯ':'СЕГОДНЯ',64,10,15,C,94);
 dot(117,11,3,stale?red:sample('entry','created')===null?grey:mint);
 rect(0,87,128,41,'#140f29eb');
 if(sample('entry','created')===null)tx(sample('message')?sample('message'):'НЕТ ДАННЫХ',64,106,14,F,121);
 else times(2,i=>{
  const cx=32+64*i,v=sample('entry',i?'merged':'created'),prev=sample('entry',i?'previousMerged':'previousCreated'),delta=v-prev;
  tx(i?'ВЛИТО':'СОЗДАНО',cx,94,12,C,58);
  tx(v===null?'—':v,cx-12,114,24,F,36);
  if(prev!==null)if(v!==null){tx(delta>0?'+':delta<0?'-':'=',cx+10,114,14,delta>0?mint:delta<0?red:grey,9);if(delta)tx(abs(delta),cx+22,114,13,delta>0?mint:red,18);}
 });
}
