const sites=id==='uptime';
const hosts=id==='paseo';
const agenda=id==='calendar';
const system=id==='host-resources';
const stale=sample('stale');
if(sites){
 tx('service / uptime',7,10,9,F,114);
 times(5,i=>{const name=sample('rows',i,'name');if(name){const y=23+i*20;const state=sample('rows',i,'state');const hue=state==='up'?mint:state==='warn'?gold:state==='down'?red:grey;tx(name,7,y,12,W,46);tx(state,121,y,8,hue,14);times(14,j=>{const v=sample('rows',i,'history',j);dot(55+j*4.7,y+7,1.7,v==='up'?mint:v==='warn'?gold:v==='down'?red:grey);});}});
}else if(hosts){
 tx('paseo / live index',7,10,9,F,114);
 times(3,i=>{const name=sample('rows',i,'name');if(name){const y=29+i*29;tx(name,7,y,13,W,43);tx(sample('rows',i,'agents',0),55,y,17,blue,17);tx(sample('rows',i,'agents',1),74,y,17,gold,17);tx(sample('rows',i,'agents',2),93,y,17,mint,17);tx(sample('rows',i,'agents',3),112,y,17,red,17);rect(7,y+7,42,1,F);}});
 tx('работа',55,119,7,blue,17);tx('вопрос',74,119,7,gold,17);tx('новое',93,119,7,mint,17);tx('ошибка',112,119,7,red,17);
}else if(agenda){
 const clock=sample('clock');
 tx('calendar / agenda',7,10,9,F,114);
 if(clock){tx(clock,7,39,30,W,114);tx(sample('date'),7,58,11,C,114);tx(sample('title'),7,80,16,W,114);tx(sample('subtitle'),7,99,11,F,114);}
 else {tx(sample('live')?'до конца':'до старта',7,33,10,C,55);tx(sample('duration'),121,33,13,W,60);tx(sample('title'),7,57,17,W,114);tx(sample('range'),7,77,11,F,114);rect(7,91,114,4,grey);rect(7,91,1.14*sample('progress'),4,C);tx(sample('next','time'),7,113,11,C,35);tx(sample('next','name'),48,113,11,W,72);}
}else if(system){
 const paper='#fff8e9';
 const black='#080808';
 rect(0,0,128,128,paper);
 rect(0,0,128,17,black);
 tx(sample('name'),64,8,13,paper,120);
 if(!sample('metrics',0,0)){
  tx(sample('status')?sample('status'):'НЕТ ДАННЫХ',64,64,22,black,120);
 }else{
  rect(0,82,128,46,black);
  times(5,i=>{
   const key=sample('metrics',i,0);
   const v=sample('metrics',i,1);
   const unit=key==='TEMP'?'°':key==='GTEMP'?'°':'%';
   const wave=round(4*sin(q-i));
   if(i===0){
    const ink=v<90?black:red;
    tx(v===null?'—':v,45,48+wave,64,ink,88);
    rect(90,22,38,19,black);
    tx(key,109,31,14,paper,36);
    if(v!==null) tx(unit,109,60-wave,33,ink,35);
   }else{
    const x=16+32*(i-1);
    const ink=v<90?paper:red;
    tx(key,x,93,10,paper,30);
    tx(v===null?'—':v,v===null?x:x-5,112+wave,16,ink,20);
    if(v!==null) tx(unit,x+10,112+wave,10,ink,10);
   }
  });
 }
}else{
 const week=sample('week');
 tx(week?'github / week':'github / today',7,10,9,F,114);tx(stale?'stale':'fresh',121,10,8,stale?red:mint,38);
 tx('created',7,37,10,W,48);tx(sample('entry','created'),105,37,22,C,30);tx('merged',7,68,10,W,48);tx(sample('entry','merged'),105,68,22,mint,30);tx('previous',7,99,9,grey,48);tx(sample('entry',week?'previousMerged':'previousCreated'),105,99,14,grey,30);
}
