'use strict';
const {brushes}=require('../sunbreak/cast');
const {calendarDuration}=require('../../dashboard/duration');
const {sin,cos,PI,min,max}=Math;
const snow='#f1ffff',blue='#67dcff',gold='#ffda65',mint='#62ffb5',red='#ff6477',grey='#98a6bf',night='#070f2c';
const colors=[blue,gold,mint,red];
const fraction=v=>max(0,min(1,v||0));

module.exports=function(g,id,d,t){
 g.save();
 const {oval,poly,line,text}=brushes(g),q=t*PI*2;
 function label(s,x,y,size,c=snow,w=120){
  text(s,x,y+1,size,night,w);text(s,x,y,size,c,w);
 }
 function halo(x,y,r,c){
  const h=g.createRadialGradient(x,y,0,x,y,r);
  h.addColorStop(0,c);h.addColorStop(1,c.slice(0,7)+'00');
  g.fillStyle=h;g.fillRect(x-r,y-r,2*r,2*r);
 }
 function spark(x,y,r,c){
  poly(c,0,x-r,y,x-r*.22,y-r*.25,x,y-r*1.6,x+r*.22,y-r*.25,x+r,y,x+r*.22,y+r*.25,x,y+r*1.6,x-r*.22,y+r*.25);
 }
 function ice(x,y,h,c,w=5){
  if(h<=0)return;
  const a=y-h,b=a+h*.32;
  poly(c,0,x-w,y,x-w,b,x,a,x+w,b,x+w,y);
  poly('#101e697f',0,x,y,x,a,x+w,b,x+w,y);
  poly('#ffffffb0',0,x-w,b,x,a,x-w*.55,b,x-w,y);
 }
 function sky(y,mx,my){
  const sky=g.createLinearGradient(0,0,0,y);
  sky.addColorStop(0,'#100d36');sky.addColorStop(.64,'#204681');sky.addColorStop(1,'#64dfea');
  g.fillStyle=night;g.fillRect(0,0,128,128);g.fillStyle=sky;g.fillRect(0,0,128,y);
  for(let x=0;x<128;x+=2){
   const a=y*.52+9*sin(x*.064+q)+4*sin(x*.13-q);
   const veil=g.createLinearGradient(0,a-32,0,a);
   veil.addColorStop(0,'#756aff00');veil.addColorStop(.8,'#48ffc342');veil.addColorStop(1,'#7effee88');
   g.fillStyle=veil;g.fillRect(x,a-32,2,32);
  }
  halo(mx,my,35,'#83eeffb0');oval(mx,my,12,12,'#dcfff9');
  for(let layer=0;layer<2;layer++)for(let i=0;i<16;i++){
   const x=i*10-8+layer*5+sin(q)*layer*2,h=9+((i*17+layer*13)%21)+layer*7;
   const c=layer?'#0c214a':'#246197';
   for(let j=0;j<4;j++){
    const b=y-h+j*h*.2,w=h*(.09+j*.043);
    poly(c,0,x,b,x-w,b+h*.43,x+w,b+h*.43);
    line('#87cdff88',.8,x-w,b+h*.43,x,b+2);
   }
  }
  poly('#6cb4ed',0,0,y-6,40,y-2,88,y-4,128,y-9,128,y,0,y);
  for(let i=0;i<52;i++){
   const x=(i*47+12+8*sin(q+i))%128,b=(i*31+t*y*(1+i%2))%y;
   oval(x,b,i%4?.55:1,.85,'#e1ffffbc');
  }
 }
 // Local origin at the ribs. Forelegs fold first, hind hooves trail on takeoff.
 function stag(x,y,s,c,growth,leap,nod,phase,rest=false,kind=0){
  g.save();g.translate(x,y);g.scale(s,s);g.rotate(-.19*leap);
  const shade='#4677b7',rim=kind===1?gold:kind===2?'#ffabfa':mint;
  halo(0,-5,34,c+'56');
  for(const side of [-1,1])for(const dir of [-1,1]){
   const root=dir*10,k=dir*(9+leap*(9+side*5)),end=dir*(11+side*3+leap*(12+side*6));
   const coat=side<0?shade:c;
   if(rest){oval(root,5,8,4,coat);continue}
   const knee=k+dir*side*3,foot=19-leap*(9+side*4);
   poly(coat,0,root-4,0,root+4,0,knee+1,9-leap*4,knee-1,9-leap*4);
   line(coat,1.9,knee,8-leap*4,end,foot,end+2,foot+1);
  }
  poly(snow,0,-13,-4,-23,-10+sin(phase)*3,-19,-2,-12,1);
  oval(0,0,16,6.6,c);oval(-11,0,6,7,c);
  poly(snow,0,-13,4,1,5,14,0,10,6,0,7);
  for(let j=0;j<5;j++)oval(-12+j*4,-3+j%2*2,1,1,snow);
  g.translate(10,0);g.rotate(rest?.63:nod);
  poly(c,0,-7,-3,6,-18,11,-14,5,3,0,6);
  poly(snow,0,10,-16,7,0,4,6,3,-2,1,0);
  g.translate(8,-16);
  if(rest)g.rotate(-.8);
  g.save();g.scale(.65+growth*.43,.56+growth*.49);
  for(const dir of [-1,1]){
   g.save();g.scale(dir<0?1:-.59,dir<0?1:.86);
   const h=kind===1?24:20;
   line(rim,2.1,0,0,-4,-7,-14,-10,-20,-16,-21,-h);
   line(snow,1.3,-4,-7,-5,-14,-3,-18);
   line(rim,1.6,-12,-10,-13,-16,-10,-h);
   line(rim,1.3,-19,-15,-26,-17,-29,-21);
   if(growth>.45)line(snow,1.2,-13,-16,-17,-20,-16,-24);
   spark(-21,-h,2+sin(phase),snow);g.restore();
  }
  g.restore();
  poly(c,0,0,-2,-10,-7,-7,-1,0,2);
  oval(0,0,5,5,c);poly(c,0,1,-4,11,1,10,4,1,5);
  oval(10,2,1.7,1.6,night);oval(2,0,1.45,rest?.45:1.55,night);
  if(!rest)oval(2.4,-.5,.5,.5,snow);
  line(rim,2,-7,4,0,8);spark(-1,10,2.6,gold);
  g.restore();
 }
 function notice(s){label(s||'НЕТ ДАННЫХ',64,67,16)}
 function paseo(){
  sky(128,18,19);
  g.fillStyle='#060b2cea';g.fillRect(42,0,86,128);
  if(!d.rows?.length)return notice('PASEO OFF');
  d.rows.slice(0,3).forEach(({name,agents:a,status},i)=>{
   const y=42*i+1,hash=Array.from(name||'').reduce((n,c)=>n*31+c.codePointAt(0)>>>0,0);
   const kind=({Atlas:0,Delta:1,Orion:2})[name]??hash%3;
   const c=[blue,'#ffb878','#df9aff'][kind],p=q*2+hash%7,b=(1-cos(p))/2;
   poly('#94dfff',0,0,y+37,23,y+39,46,y+36,39,y+40,0,y+42);
   label(name,82,y+9,15,c,74);
   if(!a){ice(21,y+39,29,grey,10);line(red,2,9,y+34,32,y+13);label(status||'OFFLINE',85,y+28,14,grey,80);return}
   const [run,ask,,err]=a,rest=!err&&!run&&!ask;
   let jump=0,nod=0,x=18;
   if(err){
    jump=b;nod=-.52*b;
    for(let n=0;n<3;n++)line(red,2,33,y+16+n*4,38+5*b,y+11+n*7);
    halo(22,y+23,26,'#ff173fbc');
   }else if(run){
    if(kind===0){jump=b;x+=6*sin(p);ice(21,y+38,12*b,mint)}
    if(kind===1){nod=1.15*b;ice(36,y+39,16*(1-b),blue,4)}
    if(kind===2){nod=-.42*b;spark(35,y+21-14*b,3+b,gold);halo(35,y+21-14*b,10,'#ffc251b0')}
   }else if(ask){nod=.6*sin(p);jump=b*.55}
   stag(x,y+(rest?32:26)-5*jump+sin(p),rest?.62:.59,c,min(.72,run*.15),jump,nod,p,rest,kind);
   if(ask||err)label(err?'!':'?',121,y+9,17,err?red:gold,10);
   a.slice(0,4).forEach((v,j)=>label(v,53+j*21,y+29,18,colors[j],20));
  });
 }
 function uptime(){
  sky(47,98,17);
  if(!d.rows?.length)return notice('НЕТ САЙТОВ');
  const bad=d.rows.find(r=>r.state==='down')||d.rows.find(r=>r.state==='warn');
  const lift=(1-cos(q*2))/2,signal={up:mint,down:red,warn:gold};
  const c=bad?signal[bad.state]:mint;
  stag(52+19*sin(q),30-6*lift,.68,snow,.52,lift,bad?-.6*lift:0,q);
  for(let j=0;j<6;j++)ice(90+j*6,46,(6+3*j)*(bad?.7+.3*sin(q*2-j):.42),c,3);
  d.rows.slice(0,5).forEach(({name,state,history=[]},i)=>{
   const y=55+i*16,col=signal[state]||grey;
   label(name,23,y,13,snow,44);
   for(let j=0;j<14;j++){
    const v=history[history.length-14+j],x=49+j*5;
    ice(x,y+5,v?9+2*sin(q*2-j*.45+i):3,v?signal[v]||grey:grey,2);
   }
   halo(122,y,7,col+'aa');spark(122,y,4.4,col);
  });
 }
 function calendar(){
  sky(87,107,55);
  const c=d.urgent?red:d.warning?gold:snow,f=fraction(d.progress/100),lift=(1-cos(q))/2;
  g.fillStyle='#080e34ad';g.fillRect(0,0,128,45);
  label(d.clock?d.date:d.live?'ДО КОНЦА':'ДО СТАРТА',64,8,13,blue,102);
  label(d.clock||calendarDuration(d.minutes),64,31,d.clock?34:29,c,115);
  if(d.stale)label('!',120,10,20,red,12);
  const x=d.clock?56+27*sin(q):19+89*f;
  for(let i=0;i<10;i++)spark(x-i*4,79-i*.7+3*sin(q*2-i),1.6,mint);
  stag(x,73-lift*6,.66,c,d.clock?.75:f,lift,.25*cos(q),q);
  if(!d.clock){line('#4c669c',3,5,86,123,86);line(mint,3,5,86,5+118*f,86);spark(5+118*f,86,3,snow)}
  label(d.title,64,d.clock?98:96,15);
  label(d.clock?d.subtitle:d.range,64,d.clock?117:110,13,blue);
  if(!d.clock){label(d.next?.time||'—',18,122,11,snow,34);label(d.next?.name,72,122,11,snow,70);label(d.count,118,122,11,gold,17)}
 }
 function resources(){
  sky(81,24,35);label(d.name,64,9,15);
  if(!d.metrics?.length)return notice(d.status);
  const lift=(1-cos(q*2))/2;
  stag(60+33*sin(q),47-7*lift,.69,snow,.72,lift,.12*cos(q),q);
  d.metrics.slice(0,5).forEach(([key,v],i)=>{
   const x=13+25.5*i,f=fraction(v/100),c=v==null?grey:v>=90?red:[blue,mint,'#ce9aff',gold,'#83acff'][i];
   const h=v==null?0:4+34*f*(.88+.12*sin(q*2-i));
   halo(x,81-h,17,c+'89');ice(x-7,81,h*.6,c,4);ice(x+7,81,h*.46,c,4);ice(x,81,h,c,7);
   if(h)spark(x,81-h,2+sin(q*2-i),snow);
   const cx=i%2?38+(i-1)*26:21+i*21.5,cy=i%2?115:91;
   label(key,cx,cy-5,10,c,39);label(v==null?'—':v+(/temp/i.test(key)?'°':'%'),cx,cy+6,14,v>=90?red:snow,37);
  });
 }
 function github(){
  sky(87,64,47);label(d.week?'НЕДЕЛЯ':'СЕГОДНЯ',64,9,14);
  oval(112,9,4,4,d.stale?red:mint);
  if(!d.entry)return notice(d.message);
  const e=d.entry;
  for(const i of [0,1]){
   const v=i?e.merged:e.created,prev=i?e.previousMerged:e.previousCreated;
   const c=i?mint:'#e2a2ff',x=32+64*i,f=fraction(v/(d.week?50:10));
   const leap=f*(1-cos(q*2+i*PI))/2;
   g.save();g.translate(x,0);g.scale(i?-1:1,1);
   for(let j=0;j<5;j++)ice(-22+j*10,86,(5+24*f)*(.75+.23*sin(q*2-j+i)),c,5);
   stag(-6+10*leap,65-17*leap,.86,c,f,leap,-.17*sin(q*2),q,false,i);g.restore();
   label(i?'ВЛИТО':'СОЗДАНО',x,95,12,c,59);
   label(v??'—',x-11,114,22,snow,35);
   label(v==null||prev==null?'—':v===prev?'=':v>prev?'+'+(v-prev):v-prev,x+18,115,15,v<prev?red:mint,26);
  }
 }
 try{({paseo,uptime,calendar,'host-resources':resources,'github-activity':github})[id]()}finally{g.restore()}
};
