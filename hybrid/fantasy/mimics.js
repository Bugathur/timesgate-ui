'use strict';
const {brushes}=require('../sunbreak/cast');
const {calendarDuration}=require('../../dashboard/duration');
const ink='#100b23', ivory='#fff6d5', gold='#ffdc57', red='#ff5369', mint='#49ffad', ice='#55ddff';
const colors=[ice,gold,mint,red,'#cf88ff','#9ba0bc'];
const shade=['#3054c9','#bf4b16','#087774','#991644','#6a2ccd','#484568'];
const {round,sin,min,max}=Math;
const clamp=n=>min(1,max(0,n));
const hash=s=>Array.from(String(s)).reduce((h,c)=>(31*h+c.codePointAt(0))>>>0,0);

module.exports=function(g,id,d,t){
 g.save();g.beginPath();g.rect(0,0,128,128);g.clip();
 try {draw()} finally {g.restore()}
 function draw(){
 const {text}=brushes(g), q=2*Math.PI*(t%1);
 function r(x,y,w,h,c){g.fillStyle=c;g.fillRect(round(x),round(y),round(w),round(h))}
 function glow(x,y,size,c){
  const a=g.createRadialGradient(x,y,0,x,y,size);
  a.addColorStop(0,c+'99');a.addColorStop(1,c+'00');r(x-size,y-size,size*2,size*2,a);
 }
 function label(s,x,y,size,c=ivory,w=120){
  text(s,x,y+1,size,ink,w);text(s,x,y,size,c,w);
 }
 function spark(x,y,n){r(x-n,y,n*2+1,1,ivory);r(x,y-n,1,n*2+1,ivory)}
 function jewel(x,y,k,n=3){
  for(let i=-n;i<=n;i++){
   const a=n-floorFacet(i,n);
   r(x-a,y+i,2*a+1,1,shade[k]);r(x-a,y+i,a+1,1,colors[k]);
   if(i<=0)r(x,y+i,a,1,colors[k]);
  }
  r(x-n+1,y-1,n,1,ivory);r(x-1,y-n+1,1,n,ivory);
 }
 function floorFacet(i,n){return i<0?Math.floor(-i*.65):min(n,i)}
 function torch(x,y){
  const f=round(2*sin(q*5+x));glow(x,y,26,'#ff6320');
  r(x-2,y+3,4,10,'#672239');r(x-4,y+2,8,3,gold);r(x-3,y+5,6,2,'#aa431a');
  for(let i=0;i<12+f;i++){
   const a=round(4*(1-i/(12+f))),dx=round(sin(q*4+i*.5+x)*i/6);
   r(x+dx-a,y+1-i,a*2+1,1,i<6?'#ff8a17':'#ff421d');
   if(i<8)r(x+dx-1,y+1-i,3,1,i<4?ivory:gold);
  }
  r(x-f,y-14+f,1,2,gold);
 }
 function hoard(x,y,h,k){
  for(let i=h;i>=0;i-=3){
   const span=h-i+3;
   for(let j=-span;j<=span;j+=6){
    const b=(i*17+j*31+5000)%13,xx=x+j+b%3;
    if(b<4)jewel(xx,y-i,b===0?k:b+1);
    else {r(xx-3,y-i,7,3,'#b9461c');r(xx-3,y-i,6,2,gold);r(xx-2,y-i,2,1,ivory)}
   }
  }
  if(sin(q*2+x)>.4)spark(x+2,y-h-2,2);
 }
 // Local coordinates: the floor stays at zero while the hinged lid follows the bite.
 function mimic(x,y,type,mode,p,s=1){
  const alarm=mode==='alarm',nap=mode==='nap',ask=mode==='ask',off=mode==='off';
  const k=off?5:alarm?3:ask?1:[0,4,2][type],c=colors[k],dark=shade[k];
  const u=(1+sin(p))/2,leap=alarm?round(6*max(0,sin(p))):0;
  const gape=off?0:nap?round(1+u*2):alarm?10:ask?5+round(4*u):3+round(8*u);
  g.save();g.translate(round(x),round(y));g.scale(s,s);
  r(-17,-2,34,3,ink);g.translate(alarm?round(2*sin(p*2)):0,-leap);
  const lid=-9-gape;
  glow(0,-14,23,c);
  r(-15,lid-8,30,8-lid,ink);r(-12,lid,24,gape+2,'#440e32');
  r(-8,-10,16,3,'#b01551');
  for(const a of [-1,1]){
   const edge=a===1?10:-14;
   r(edge,-5,4,5,dark);r(edge,-2,5,2,gold);
   for(let i=0;i<3;i++){
    const h=i===0?5:3,tx=a*(11-i*4);
    r(tx-1,lid,3,h-1,ivory);r(tx,lid+h-1,1,ivory);
    r(tx-1,-10,3,2,'#ffccaf');r(tx,-11,1,1,ivory);
   }
  }
  r(-15,-9,30,7,'#762540');r(-14,-7,28,3,'#ce5021');r(-14,-9,28,2,gold);
  r(-16,lid-6,32,7,ink);r(-13,lid-10,26,10,dark);r(-10,lid-11,20,2,c);
  r(-14,lid-7,28,6,'#a43524');r(-13,lid-7,26,2,'#fc7625');
  r(-15,lid-2,30,2,gold);r(-14,lid-2,28,1,ivory);
  for(const a of [-1,1]){
   const ex=a*6,edge=a===1?10:-13;
   for(const [top,h] of [[lid-8,8],[-9,7]]){
    r(edge,top,4,h,'#ae431c');r(edge,top,3,h,gold);r(edge,top+2,2,1,ivory);
   }
   if(type===0){r(a*12-1,lid-11,4,4,gold);r(a*14,lid-14,2,5,ivory)}
   if(type===1){r(a*14-3,lid-6,7,3,c);r(a*17-2,lid-9,4,5,dark);r(a*18-1,lid-10,3,2,c)}
   if(type!==2){
    r(ex-3,lid-9,7,7,ink);
    r(ex-2,lid-7,5,nap||off?1:4,c);
    if(!nap&&!off){r(ex,lid-7,2,4,ink);r(ex-2,lid-7,2,1,ivory)}
    if(alarm)r(ex-a*2-1,lid-9,3,3,red);
   }
  }
  if(type===2){
   r(-6,lid-12,13,10,ink);r(-4,lid-11,9,nap||off?2:8,ivory);
   if(!nap&&!off){r(-3,lid-10,7,6,c);r(-1,lid-10,3,6,ink);r(-2,lid-10,2,2,ivory)}
  }
  jewel(0,-6,k,3);
  if(alarm||ask||nap){
   const len=nap?6:8+round(5*u);
   for(let i=0;i<len;i++){
    const tx=round(i*sin(p+.2*i)*.6);
    r(tx-3,-13+i,7,2,'#ed2760');r(tx-2,-13+i,2,1,'#ff8c90');
   }
  }else if(!off){
   if(type===0){r(-17,-14,16,3,'#ff3970');jewel(-round(17*u),-14,k,3)}
   if(type===1){const cy=-13-round(22*u);r(-2,cy-3,5,7,'#f8781d');r(-2,cy-3,4,6,gold);r(-1,cy-2,1,4,ivory)}
   if(type===2){const h=round(13*u);r(13,-11-h,4,h,dark);jewel(15,-11-h,k,4)}
  }
  g.restore();
 }
 r(0,0,128,128,ink);
 for(let i=0;i<13;i++)for(let j=-1;j<7;j++){
  const x=j*22+(i%2)*11,y=i*11;
  r(x,y,21,10,['#251942','#21163c','#2b1d49'][(i*7+j+3)%3]);
  r(x+1,y,18,1,'#40305a');r(x+2,y+2,4,1,'#342550');r(x+16,y+7,5,3,'#191130');
 }
 function notice(s){torch(12,30);torch(116,30);hoard(64,125,29,4);mimic(64,107,1,'off',q,1.7);label(s||'НЕТ ДАННЫХ',64,46,15)}
 if(id==='paseo'){
  if(!d.rows?.length)return notice('PASEO OFF');
  d.rows.slice(0,3).forEach(({name,agents:a,status},i)=>{
   const y=i*43,h=hash(name),type=({Atlas:0,Delta:1,Orion:2})[name]??h%3;
   const mode=!a?'off':a[3]?'alarm':a[0]?'work':a[1]?'ask':'nap';
   const p=q*(mode==='alarm'?5:mode==='nap'?1:2+min(3,a?.[0]||0))+h%13;
   r(0,y+40,128,2,ink);r(0,y+40,128,1,'#724255');
   hoard(5,y+37,8,type);hoard(39,y+37,6,type);
   mimic(21,y+39,type,mode,p);
   if(mode==='alarm'||a?.[1]||mode==='nap')label(mode==='alarm'?'!':a[1]?'?':'Z',41,y+9+2*sin(p),14,mode==='alarm'?red:gold,8);
   torch(121,y+12);label(name,80,y+9,15,ivory,67);
   r(45,y+19,83,20,'#100921db');
   if(!a)label(status||'OFFLINE',86,y+29,14,colors[5],81);
   else a.slice(0,4).forEach((v,j)=>label(v,55+20.5*j,y+29,20,colors[j],19));
  });return;
 }
 if(id==='uptime'){
  if(!d.rows?.length)return notice('НЕТ САЙТОВ');
  const key=s=>({up:2,warn:1,down:3})[s]??5;
  d.rows.slice(0,5).forEach(({name,state,history=[]},i)=>{
   const y=i*25,k=key(state);
   mimic(15,y+25,i%3,k===2?'nap':k===3?'alarm':k===1?'ask':'off',q*(k===3?4:2)+i,.64);
   label(name,70,y+8,14,ivory,82);glow(119,y+8,10,colors[k]);jewel(119,y+8,k,5);
   for(let j=0;j<14;j++)jewel(33+7*j,y+20,key(history[history.length-14+j]));
   if(k===2)spark(33+7*Math.floor(13*(1+sin(q+i))/2),y+18,1);
  });return;
 }
 torch(10,14);torch(118,14);
 if(id==='host-resources'){
  if(!d.metrics?.length)return notice(d.status);
  label(d.name,64,9,16,gold,92);
  d.metrics.slice(0,5).forEach(([key,v],i)=>{
   const y=29+i*22,k=v==null?5:v>=90?3:[0,4,2,1,0][i],n=round(37*clamp(v/100)),p=q*3+i;
   label(key,18,y,13,ivory,34);
   r(37,y+4,42,3,ink);
   if(v!=null){
    for(let j=0;j<n;j+=4){const h=4+round(6*clamp(v/100))+j*7%5;
     r(38+j,y+5-h,4,h,shade[k]);r(38+j,y+5-h,2,h,colors[k]);r(39+j,y+4-h,2,2,ivory)}
    glow(39+n,y,12,colors[k]);jewel(39+n,y-3*max(0,sin(p)),k,4);
    if(k===3)for(let j=0;j<3;j++)r(45+j*11,y-8+sin(p+j)*3,2,4,gold);
   }
   label(v==null?'—':v+(/TEMP/i.test(key)?'°':'%'),105,y,18,colors[k],44);
  });return;
 }
 if(id==='calendar'){
  const c=d.stale||d.urgent?red:d.warning?gold:ice;
  if(d.clock){
   label(d.date,64,9,13,ivory,92);
   hoard(15,76,23,4);hoard(115,76,24,2);
   mimic(64,72,0,d.stale?'off':d.urgent?'alarm':d.warning?'ask':'work',q*2,1.39);
   r(0,77,128,51,'#100922ef');
   label(d.clock,39,100,29,c,74);label(d.title,102,91,13,ivory,49);
   label(d.subtitle,102,108,11,gold,48);
   if(d.stale)label('!',118,10,15,red,9);return;
  }
  label(d.clock?d.date:d.live?'ДО КОНЦА':'ДО СТАРТА',64,8,13,ivory,90);
  label(d.clock||calendarDuration(d.minutes),64,31,d.clock?36:28,c,113);
  if(d.stale)label('!',122,34,18,red,9);
  const x=d.clock?64:20+88*clamp((d.progress||0)/100);
  hoard(15,86,22,4);hoard(115,86,24,2);
  if(!d.clock){r(19,86,90,2,ink);r(19,86,x-19,2,gold)}
  mimic(x,85,0,d.stale?'off':d.urgent?'alarm':d.warning?'ask':'work',q*(d.live?5:2),.96);
  r(0,89,128,39,'#100922bf');label(d.title,64,d.clock?99:96,15);
  label(d.clock?d.subtitle:d.range,64,d.clock?117:109,13,c);
  if(!d.clock){label(d.next?.time||'—',18,122,11,gold,34);label(d.next?.name,72,122,11,ivory,70);label(d.count,118,122,11,gold,17)}
  return;
 }
 if(!d.entry)return notice(d.message);
 label(d.week?'НЕДЕЛЯ':'СЕГОДНЯ',61,10,15,ivory,76);jewel(104,10,d.stale?3:2,4);
 ['created','merged'].forEach((field,i)=>{
  const x=32+64*i,v=d.entry[field],old=d.entry[i?'previousMerged':'previousCreated'];
  const f=clamp(v/(d.week?50:10)),k=i?2:0;
  label(i?'ВЛИТО':'СОЗДАНО',x,28,13,colors[k],60);
  label(v??'—',x,49,28,ivory,58);
  label(old==null||v==null?'—':v===old?'=':(v>old?'+':'')+(v-old),x,71,16,old==null?colors[5]:v>old?mint:v<old?red:gold,56);
  hoard(x,126,5+round(22*f),k);mimic(x,125-round(6*f),i+1,v==null?'off':v?'work':'nap',q*(2+round(f*3))+i,1);
 });
 }
};
