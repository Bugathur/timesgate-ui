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
const clock=sample('clock');
const bloom=(1-cos(q))*0.5;
const spread=0.25+bloom*(0.39+power*0.36);
const large=agenda?1:hosts?0.57:system?0.63:sites?0.62:0.93;
const cy=agenda?49:hosts?60:system?62:sites?63:58;
translate(64,cy);
times(16,i=>{
 const a=i*0.3927+0.13*sin(q);
 const u=cos(a)*large;
 const v=sin(a)*large;
 const len=15+38*spread;
 const base=9+len*0.45;
 poly(i%2?C:E,0,0,u*base-v*10,v*base+u*10,u*len,v*len,u*base+v*10,v*base-u*10);
});
dot(0,0,large*21,'#713815');
times(12,i=>{
 const a=i*0.5236;
 dot(cos(a)*16*large,sin(a)*16*large,1.3,F);
});
const bx=(1-bloom)*42+4;
const by=-7-(1-bloom)*18+4*sin(2*q);
oval(bx-3,by-5,4,4+2*sin(9*q),W);
oval(bx+3,by-5,4,4-2*sin(9*q),W);
oval(bx,by,8,5,K);
rect(bx-3,by-4,3,8,accent);
rect(bx+2,by-4,3,8,accent);
translate(-64,-cy);
if(sites){
 if(!sample('rows',0,'name')){rect(5,54,118,20,B);tx('НЕТ САЙТОВ',64,64,14,grey,118);}
 times(5,i=>{
  const name=sample('rows',i,'name');
  if(name){
   const a=-1.5708+1.256637*i;
   const state=sample('rows',i,'state');
   const hue=state==='up'?mint:state==='down'?red:state==='warn'?gold:grey;
   const count=sample('rows',i,'history','length');
   const x=64+cos(a)*37;
   const y=63+sin(a)*40;
   rect(x-16,y-7,32,14,B);
   tx(name,x,y,11,hue,30);
   dot(x,y+9,2,hue);
   times(14,j=>{
    const v=sample('rows',i,'history',count-14+j);
    const tone=v==='up'?mint:v==='down'?red:v==='warn'?gold:grey;
    const k=a+(j-6.5)*0.079;
    path(tone,3.3,64+cos(k)*54,63+sin(k)*54,64+cos(k)*61,63+sin(k)*61);
   });
  }
 });
}else if(system){
 tx(sample('name'),64,120,14,C,121);
 if(!sample('metrics',0,0))tx(sample('status'),64,14,13,grey,120);
 times(5,i=>{
  const a=-1.5708+1.256637*i;
  const x=64+cos(a)*45;
  const y=59+sin(a)*45;
  const key=sample('metrics',i,0);
  const v=sample('metrics',i,1);
  if(key){
   const hue=v===null?grey:v>89?red:W;
   oval(x,y,21,15,B);
   tx(key,x,y-7,11,C,37);
   tx(v===null?'—':v,x-4,y+6,17,hue,28);
   if(v!==null)tx(key==='TEMP'?'°':key==='GTEMP'?'°':'%',x+14,y+6,10,hue,10);
  }
 });
}else if(hosts){
 if(!sample('rows',0,'name'))tx('PASEO OFF',64,16,14,grey,110);
 times(3,i=>{
  const x=i===0?64:i===1?29:99;
  const y=i===0?8:90;
  const label=sample('rows',i,'name');
  const question=sample('rows',i,'agents',1);
  if(label){
   rect(x-28,y-7,56,45,B);
   tx(label,x,y,12,question?gold:W,47);
   if(question===null)tx(sample('rows',i,'status')?sample('rows',i,'status'):'PASEO OFF',x,y+19,11,grey,54);
   else times(4,j=>{
    tx(sample('rows',i,'agents',j),x-14+j%2*28,y+15+floor(j/2)*15,15,j===0?blue:j===1?gold:j===2?mint:red,26);
   });
  }
 });
}else if(agenda){
 const ink=stale?grey:alarm;
 rect(0,0,128,16,B);
 rect(0,56,128,33,'#0b2116ee');
 rect(0,90,128,38,B);
 tx(clock?sample('date'):sample('live')?'ДО КОНЦА':'ДО СТАРТА',61,8,12,ink,108);
 if(stale)tx('!',120,8,14,red,12);
 tx(clock?clock:sample('duration'),64,72,clock?31:24,W,119);
 tx(sample('title'),64,97,13,ink,122);
 tx(clock?sample('subtitle'):sample('range'),64,clock?116:109,11,W,122);
 if(!clock){
  rect(0,88,128,3,grey);
  rect(0,88,1.28*sample('progress'),3,ink);
  tx(sample('next','time'),18,122,11,W,35);
  tx(sample('next','name'),73,122,10,W,70);
  tx(sample('count'),118,122,12,ink,18);
 }
}else{
 tx(sample('week')?'НЕДЕЛЯ':'СЕГОДНЯ',60,9,13,C,106);
 tx(made===null?'!':stale?'!':'✓',117,9,14,stale?red:mint,18);
 times(2,i=>{
  const x=23+82*i;
  const v=i?landed:made;
  const prev=sample('entry',i?'previousMerged':'previousCreated');
  const delta=v-prev;
  const hue=delta>0?mint:delta<0?red:grey;
  oval(x,66,22,22,B);
  tx(v===null?'—':v,x,66,26,W,39);
  tx(i?'ВЛИТО':'СОЗДАНО',32+i*64,100,11,F,61);
  if(v!==null)if(prev!==null){
   tx(delta>0?'↑':delta<0?'↓':'=',x-12,117,15,hue,14);
   tx(abs(delta),x+8,117,16,hue,29);
  }
 });
}
