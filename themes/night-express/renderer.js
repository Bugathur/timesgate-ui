const sites=id==='uptime';
const hosts=id==='paseo';
const agenda=id==='calendar';
const system=id==='host-resources';
const github=id==='github-activity';
const stale=sample('stale');
const alarm=sample('urgent')?red:sample('warning')?gold:C;
const peak=max(sample('metrics',0,1),sample('metrics',1,1),sample('metrics',2,1),sample('metrics',3,1),sample('metrics',4,1));
const made=sample('entry','created');
const landed=sample('entry','merged');
const motion=0.5+0.5*sin(q*2);

rect(0,0,128,128,'#050817');
times(18,i=>{const x=(i*37+q*18)%140-6;const y=(i*23+sin(i)*9)%92+4;dot(x,y,1,i%3? '#273c70':'#41d9ff');});
rect(0,91,128,37,'#0b102b');
poly('#151b45',0,92,32,78,64,94,96,76,128,90,128,128,0,128);
const rail=18+motion*9;
times(4,i=>{const y=99+i*7;path(i%2?'#8468ff':'#273c70',2,0,y,128,y+sin(q*3+i)*2);});
times(5,i=>{const x=(q*28+i*29)%150-12;rect(x,95+sin(q*4+i)*3,18,2,'#41d9ff');});

if(sites){
  tx('NIGHT WATCH',64,10,12,C,120);
  times(5,i=>{const name=sample('rows',i,'name');if(name){const state=sample('rows',i,'state');const hue=state==='up'?mint:state==='down'?red:state==='warn'?gold:grey;const y=27+i*12;dot(7,y,3,hue);tx(name,14,y,10,W,70);const count=sample('rows',i,'history','length');times(12,j=>{const v=sample('rows',i,'history',count-12+j);rect(88+j*3,y-3,2,6,v==='up'?mint:v==='down'?red:v==='warn'?gold:grey);});}});
}else if(hosts){
  tx('PASEO // EXPRESS',64,10,11,C,124);
  times(3,i=>{const name=sample('rows',i,'name');if(name){const y=30+i*29;const offline=sample('rows',i,'agents',1)===null;tx(name,6,y,11,offline?grey:W,54);if(offline)tx(sample('rows',i,'status')?sample('rows',i,'status'):'PASEO OFF',6,y+14,9,grey,54);else times(4,j=>{const value=sample('rows',i,'agents',j);tx(value===null?'—':value,4+j*31,y+16,16,j===0?'#41d9ff':j===1?'#8468ff':j===2?'#65f2cf':'#ff4f91',27);});}});
}else if(agenda){
  const clock=sample('clock');
  tx(clock?sample('date'):sample('live')?'ARRIVING':'NEXT STOP',64,14,11,alarm,120);
  tx(clock?clock:sample('duration'),64,47,clock?31:27,W,122);
  tx(sample('title'),64,76,13,C,122);
  tx(clock?sample('subtitle'):sample('range'),64,91,11,W,122);
  if(!clock){rect(8,108,112,3,grey);rect(8,108,1.12*sample('progress'),3,alarm);tx(sample('next','time')?sample('next','time'):'—',18,121,10,W,34);tx(sample('next','name')?sample('next','name'):'—',72,121,10,W,67);tx(sample('count')?sample('count'):'—',116,121,11,alarm,18);}
}else if(system){
  rect(0,0,128,128,'#050817');
  rect(2,1,124,17,'#ffcb59');
  tx(sample('name')?sample('name'):'HOST RESOURCES',64,10,13,'#080c20',118);
  if(!sample('metrics',0,0))tx(sample('status')?sample('status'):'NO SIGNAL',64,63,14,W,120);
  else times(5,i=>{
    const key=sample('metrics',i,0);const value=sample('metrics',i,1);
    const y=28+i*17;const hue=value<90?'#ffda73':red;
    rect(2,y-8,124,16,i%2?'#111a35':'#202d50');
    rect(2,y-8,17,16,'#323970');tx(i+1,10,y,11,W,14);
    tx(key?key:'—',47,y,13,'#99efff',52);
    rect(76,y-7,1,14,'#536382');
    tx(value===null?'—':value,value===null?101:95,y,15,hue,31);
    if(value!==null)tx(key==='TEMP'?'°':key==='GTEMP'?'°':'%',116,y,13,hue,15);
  });
  rect(0,123,128,2,'#907dff');
  times(2,j=>{
    const x=q*128/6.283-j*128;
    times(3,i=>{
      const a=x+i*28;
      rect(a,109,26,12,'#bdeaff');rect(a,117,26,3,'#6546de');
      rect(a+1,110,24,7,'#13204b');
      times(4,k=>{rect(a+2+k*6,111,4,4,gold);});
      dot(a+5,121,2,grey);dot(a+21,121,2,grey);
    });
    poly('#bdeaff',x+82,109,x+91,109,x+103,118,x+103,121,x+82,121);
    poly('#13204b',x+86,110,x+91,110,x+99,116,x+86,116);
    dot(x+102,119,2,gold);rect(x+105,119,12,1,gold);
  });
}else if(github){
  tx(sample('week')?'WEEKLY FLIGHT':'TODAY\'S FLIGHT',64,13,12,C,124);
  times(2,i=>{const value=i?landed:made;const previous=sample('entry',i?'previousMerged':'previousCreated');const delta=value===null?null:previous===null?null:value-previous;const x=35+i*58;tx(i?'MERGED':'CREATED',x,48,10,W,50);tx(value===null?'—':value,x,76,25,i?'#41d9ff':'#8468ff',48);if(delta!==null){tx(delta>0?'+':'',x-12,96,11,delta>0?mint:delta<0?red:grey,12);tx(abs(delta),x+6,96,11,delta>0?mint:delta<0?red:grey,30);}});
}
