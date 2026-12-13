const sites=id==='uptime';
const hosts=id==='paseo';
const agenda=id==='calendar';
const system=id==='host-resources';
const stale=sample('stale');
if(sites){
 rect(4,4,120,120,C);
 tx('UPTIME',8,12,10,F,50);
 times(5,i=>{
  const y=25+i*20;
  const name=sample('rows',i,'name');
  if(name){
   const state=sample('rows',i,'state');
   const hue=state==='up'?D:state==='warn'?E:state==='down'?red:grey;
   tx(name,9,y,11,W,43);dot(117,y-4,4,hue);
   times(14,j=>{const v=sample('rows',i,'history',j);rect(53+j*4.2,y-8,3,7,v==='up'?D:v==='warn'?E:v==='down'?red:grey);});
  }
 });
}else if(hosts){
 tx('PASEO',8,12,10,F,50);
 times(3,i=>{
  const y=27+i*31;
  const name=sample('rows',i,'name');
  if(name){
   tx(name,8,y,12,W,43);
   tx(sample('rows',i,'agents',0),58,y,16,blue,16);
   tx(sample('rows',i,'agents',1),77,y,16,gold,16);
   tx(sample('rows',i,'agents',2),96,y,16,mint,16);
   tx(sample('rows',i,'agents',3),115,y,16,red,16);
  }
 });
 tx('RUN',58,119,7,blue,16);tx('ASK',77,119,7,gold,16);tx('NEW',96,119,7,mint,16);tx('ERR',115,119,7,red,16);
}else if(agenda){
 const clock=sample('clock');
 if(clock){tx(clock,64,35,31,W,120);tx(sample('date'),64,61,11,F,120);tx(sample('title'),64,78,15,C,120);tx(sample('subtitle'),64,96,11,W,120);}
 else {tx(sample('live')?'ДО КОНЦА':'ДО СТАРТА',64,14,10,F,120);tx(sample('duration'),64,32,15,W,120);tx(sample('title'),64,55,14,C,120);tx(sample('range'),64,75,11,W,120);rect(8,91,112,5,grey);rect(8,91,1.12*sample('progress'),5,C);tx(sample('next','time'),28,115,12,W,38);tx(sample('next','name'),79,115,11,F,70);}
}else if(system){
 tx(sample('name'),64,9,14,F,120);
 if(!sample('metrics',0,0)){
  tx(sample('status')?sample('status'):'НЕТ ДАННЫХ',64,64,14,C,120);
 }else times(5,i=>{
  const key=sample('metrics',i,0);
  const v=sample('metrics',i,1);
  const unit=key==='TEMP'?'°':key==='GTEMP'?'°':'%';
  const ink=v<90?F:red;
  const x=45+5*i;
  const y=38+21*i;
  rect(0,y-20,x-6,21,'#19163b');
  poly('#39306d',x-6,y-20,x-1,y-15,x-1,y,x-6,y);
  rect(0,y,x+13,2,D);
  rect(x+13,y,115-x,1,'#383268');
  tx(key,x-25,y-10,11,C,37);
  times(3,j=>{
   const cx=x+7*j;
   const h=round((j===1?8:4)+(0.5+0.5*sin(q-i-j))*(4+7*min(1,max(0,v/100))));
   const tip=cx+3*j-3;
   poly(j===1?C:E,cx-4,y,cx-4,y-h+4,tip,y-h,cx,y);
   poly(D,cx,y,tip,y-h,cx+4,y-h+4,cx+4,y);
   poly(F,tip,y-h,cx-4,y-h+4,cx,y-h+3);
  });
  tx(v===null?'—':v,v===null?106:99,y-10,16,ink,30);
  if(v!==null) tx(unit,121,y-10,12,ink,12);
 });
}else{
 const week=sample('week');
 tx(week?'НЕДЕЛЯ':'СЕГОДНЯ',8,12,11,C,90);tx(stale?'!':'OK',113,12,10,stale?red:mint,15);
 tx('СОЗДАНО',8,39,9,W,55);tx(sample('entry','created'),83,39,22,C,36);tx('ПРЕДЫДУЩЕЕ',8,52,8,grey,65);tx(sample('entry','previousCreated'),83,52,12,grey,36);
 tx('ВЛИТО',8,79,9,W,55);tx(sample('entry','merged'),83,79,22,mint,36);tx('ПРЕДЫДУЩЕЕ',8,92,8,grey,65);tx(sample('entry','previousMerged'),83,92,12,grey,36);
}
