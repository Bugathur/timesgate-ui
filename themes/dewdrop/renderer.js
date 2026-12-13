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
const pulse=0.5+0.5*sin(q*3);

rect(0,0,128,128,'#061b1b');
times(12,i=>{const x=8+i*11+sin(q+i)*3;const y=18+abs(sin(q*1.7+i))*31;path('#174f50',1,x,y,x+sin(q+i)*4,y+12);dot(x,y,1,'#65f2cf');});
times(5,i=>{const y=75+i*11;path(i%2?'#123b4e':'#0d3036',2,0,y,128,y+sin(q*2+i)*3);});
const lily=38+pulse*5;
translate(64,lily);
times(10,i=>{const a=i*0.628+q*0.06;const x=cos(a)*18;const y=sin(a)*10;oval(x,y,25,9,i%2?'#123b4e':'#1a6961');});
dot(0,0,10,'#d6a8ff');dot(0,0,5,'#effff8');
times(8,i=>{const a=i*0.785;dot(cos(a)*14,sin(a)*7,1.5,'#65f2cf');});
translate(-64,-lily);

if(sites){
  tx('DEWDROP // SITES',64,10,11,C,124);
  times(5,i=>{const name=sample('rows',i,'name');if(name){const state=sample('rows',i,'state');const hue=state==='up'?mint:state==='down'?red:state==='warn'?gold:grey;const y=27+i*12;rect(5,y-5,118,10,'#0c3032');dot(10,y,3,hue);tx(name,17,y,10,W,65);const count=sample('rows',i,'history','length');times(12,j=>{const v=sample('rows',i,'history',count-12+j);dot(88+j*2.7,y,1.5,v==='up'?mint:v==='down'?red:v==='warn'?gold:grey);});}});
}else if(hosts){
  tx('PASEO // WATERLINE',64,10,11,C,124);
  times(3,i=>{const name=sample('rows',i,'name');if(name){const y=29+i*29;const offline=sample('rows',i,'agents',1)===null;tx(name,6,y,11,offline?grey:W,55);if(offline)tx(sample('rows',i,'status')?sample('rows',i,'status'):'PASEO OFF',6,y+14,9,grey,55);else times(4,j=>{const value=sample('rows',i,'agents',j);tx(value===null?'—':value,4+j*31,y+16,16,j===0?'#65f2cf':j===1?'#6aa8ff':j===2?'#d6a8ff':'#effff8',27);});}});
}else if(agenda){
  const clock=sample('clock');
  tx(clock?sample('date'):sample('live')?'IN PROGRESS':'UP NEXT',64,14,11,alarm,120);
  tx(clock?clock:sample('duration'),64,47,clock?31:27,W,122);
  tx(sample('title'),64,76,13,C,122);
  tx(clock?sample('subtitle'):sample('range'),64,91,11,W,122);
  if(!clock){rect(8,108,112,3,grey);rect(8,108,1.12*sample('progress'),3,alarm);tx(sample('next','time')?sample('next','time'):'—',18,121,10,W,34);tx(sample('next','name')?sample('next','name'):'—',72,121,10,W,67);tx(sample('count')?sample('count'):'—',116,121,11,alarm,18);}
}else if(system){
  rect(0,0,128,128,'#03191f');
  tx(sample('name')?sample('name'):'HOST RESOURCES',64,9,13,'#baffeb',120);
  times(8,i=>{dot(64+cos(i*0.785)*9,106+sin(i*0.785)*6,4,'#966bbf');});
  dot(64,106,5,'#fff1c5');
  oval(64,119,16+pulse*5,2,'#176761');
  if(!sample('metrics',0,0))tx(sample('status')?sample('status'):'NO SIGNAL',64,62,14,W,120);
  else times(5,i=>{
    const key=sample('metrics',i,0);const value=sample('metrics',i,1);
    const d=i-2;const edge=abs(d)===2;
    const x=64+d*(edge?22:34);const y=edge?107:d===0?45:65;
    const rim=i%2?'#83ceff':'#6fffe0';const hue=value<90?W:red;
    poly(rim,x-17,y-8,x,y-28,x+17,y-8);
    dot(x,y,19,rim);
    poly('#093b4b',x-15,y-8,x,y-25,x+15,y-8);
    dot(x,y,17.5,'#093b4b');
    dot(x-10,y-13,1+pulse,'#efffff');
    tx(key?key:'—',x,y-6,10,rim,31);
    tx(value===null?'—':value,value===null?x:x-4,y+6,13,hue,22);
    if(value!==null)tx(key==='TEMP'?'°':key==='GTEMP'?'°':'%',x+11,y+6,10,hue,10);
  });
}else if(github){
  tx(sample('week')?'WEEKLY GROWTH':'TODAY\'S GROWTH',64,13,12,C,124);
  times(2,i=>{const value=i?landed:made;const previous=sample('entry',i?'previousMerged':'previousCreated');const delta=value===null?null:previous===null?null:value-previous;const x=35+i*58;tx(i?'MERGED':'CREATED',x,48,10,W,50);tx(value===null?'—':value,x,76,25,i?'#6aa8ff':'#65f2cf',48);if(delta!==null){tx(delta>0?'+':'',x-12,96,11,delta>0?mint:delta<0?red:grey,12);tx(abs(delta),x+6,96,11,delta>0?mint:delta<0?red:grey,30);}});
}
