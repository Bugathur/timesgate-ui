const {brushes,behavior}=require('../sunbreak/cast');
const {calendarDuration}=require('../../dashboard/duration');

// The brass city, an hour before dawn.
module.exports=function(g,id,d,t){
 const {sin,cos,min,max,PI}=Math,Q=2*PI*t;
 const night='#100929',gold='#ffbd45',ivory='#fff4bf',red='#ff5265',blue='#51eaff',mint='#55ffab',yellow='#ffe24c',grey='#908ca7';
 const gems=[blue,yellow,mint,red];
 g.save();
 const {oval,box,line,poly,text}=brushes(g);
 function silk(y,h,...colors){
  const b=g.createLinearGradient(0,y,0,y+h);
  colors.forEach((c,i)=>b.addColorStop(i/(colors.length-1),c));return b;
 }
 function star(x,y,r,c){poly(c,0,x-r,y,x-.22*r,y-.25*r,x,y-r*1.35,x+.22*r,y-.25*r,x+r,y,x+.22*r,y+.25*r,x,y+r*1.35,x-.22*r,y+.25*r)}
 function moon(x,y,r){
  g.save();g.shadowBlur=9;g.shadowColor=gold;g.fillStyle=ivory;g.beginPath();
  g.arc(x,y,r,-.12,PI*1.54);g.bezierCurveTo(x-r*.74,y+.12*r,x+.4*r,y+.63*r,x+r,y-.12*r);g.fill();g.restore();
 }
 function dome(x,y,r,c=gold){
  line(c,1,x,y-r*1.42,x,y);oval(x,y-r*1.4,1.4,1.4,ivory);
  g.beginPath();g.moveTo(x,y-r*1.25);
  for(const s of [-1,1]){
   g.bezierCurveTo(x+s*.25*r,y-.84*r,x+s*1.25*r,y-.75*r,x+s*.84*r,y);
   g.lineTo(x,y);g.lineTo(x,y-r*1.25);
  }
  g.fillStyle=silk(y-r,r,ivory,c,'#a94732',c);g.fill();
  oval(x-r*.44,y-r*.56,r*.25,r*.08,ivory,0,-.7);line(c,2,x-r,y,x+r,y);
 }
 function lamp(x,y,k){
  g.save();g.translate(x,y);g.scale(k,k);
  oval(-10,-2,5,4,gold);oval(-11,-2,3,2,night);
  poly(gold,0,3,-2,19,-7,11,0,4,3);oval(0,0,10,5,silk(-5,10,ivory,gold,'#a03629'));
  line(gold,2,-6,6,6,6);oval(0,-5,6,2,gold);oval(0,-8,2,2,ivory);star(0,0,3,blue);g.restore();
 }
 function rug(x,y,w,h,p){
  const wave=u=>y+sin(u*6+p)*2;
  for(let j=0;j<w;j++){
   const a=wave(j/w);g.fillStyle='#651558';g.fillRect(x+j,a,1.1,h);
   for(const b of [a,a+h-2]){g.fillStyle=j%6<3?gold:'#ee547b';g.fillRect(x+j,b,1.1,2)}
  }
  for(const j of [0,w])for(let n=1;n<h;n+=5)line(gold,1,x+j,wave(j/w)+n,x+j-4,wave(j/w)+n+3+sin(p+n));
 }
 function sky(){
  box(0,0,128,128,silk(0,128,'#090728','#321664','#bd477b'));
  for(let i=0;i<60;i++)star(i*47%128,i*i*7%101,.9+.6*sin(i+Q*2),i%3?ivory:blue);
  moon(111,16,12);
  for(let i=0;i<9;i++){
   const x=i*16,y=98+16*sin(i*7.9);box(x-8,y,16,60,night);dome(x,y,8);
   for(let j=0;j<3;j++)box(x-5+j*4,y+4,2,6,gold,1);
  }
 }
 function notice(s){box(0,46,128,33,night);text(s||'—',64,63,16,ivory,122)}
 function spirit({name,agents:a,status},i){
  const hash=Array.from(name||'').reduce((n,c)=>(31*n+c.codePointAt(0))>>>0,0);
  const p=Q+hash%17,mode=behavior(a),sleep=mode==='nap',alarm=mode==='alarm',ask=mode==='wave';
  const c=alarm?red:ask?yellow:[blue,'#ff8bdf',mint,'#bc99ff'][hash%4];
  const base=64+(i-(min(3,d.rows.length)-1)/2)*42;
  g.save();g.translate(0,base);
  rug(42,-18,84,36,p);box(43,-15,82,30,night,6);
  text(name,84,-8,14,ivory,76);
  if(!a){lamp(20,7,.98);text(status||'OFFLINE',84,8,14,grey,75);g.restore();return}
  a.slice(0,4).forEach((v,j)=>text(v,53+j*20.5,8,17,gems[j],19));
  const x=19+3*sin(p),y=sleep?0+sin(p):-6+2*cos(2*p),beat=sin(4*p);
  for(let j=0;j<=16;j++){
   const u=j/16,r=1+u*6;
   oval(28+(x-28)*u+7*sin(7*u-2*p)*sin(PI*u),12+(y-8)*u,r,r*.75,j%6?c:ivory);
  }
  lamp(14,15,.7);
  oval(x,y+6,9,5,c);line(gold,2,x-6,y+9,x+5,y+9);
  for(const s of [-1,1]){
   const hx=x+s*(sleep?4:alarm?13+2*beat:12),hy=y+(sleep?6:alarm?-5+5*s*beat:ask&&s>0?-7+beat*3:4+s*4*beat);
   line(c,4,x+s*6,y+5,x+s*10,y+7,hx,hy);oval(hx,hy,2.7,2.7,ivory);
   if(mode==='type'){
    const lift=max(0,s*cos(4*p)),b=hy-5-9*lift;
    if(hash%3===0)star(hx,b,3+lift,gold);
    else if(hash%3===1)oval(hx,b,3,1+2*lift,gold);
    else poly(gold,0,hx-4,b,hx,b-3,hx+4,b,hx,b+3);
   }
  }
  oval(x,y,8,7,c);oval(x,y+1,7,5,night);
  for(const s of [-1,1])oval(x+s*3,y,1.5,sleep?.5:2,ivory);
  if(alarm)oval(x,y+4,2,2,red);
  oval(x,y-6,9,4,ivory);oval(x-2,y-7,6,3,gold,0,.32);poly(c,0,x,y-10,x+3,y-6,x,y-3,x-3,y-6);
  if(alarm||a[1]||sleep)text(alarm?'!':sleep?'z':'?',35,-12,14,alarm?red:sleep?ivory:yellow,10);
  g.restore();
 }
 function bazaar(){
  if(!d.rows?.length)return notice('НЕТ САЙТОВ');
  const color=s=>({up:mint,warn:yellow,down:red}[s]||grey);
  d.rows.slice(0,5).forEach(({name,state,history=[]},i)=>{
   const p=Q+i,y=13+25*i,c=color(state),bad=state==='down',sag=bad?8:state==='warn'?5:3;
   box(0,y-11,49,22,night,6);text(name,24,y,13,c,46);
   let last=y-5;
   for(let j=0;j<14;j++){
    const x=52+5*j,b=y-5+sin(PI*j/13)*(sag+2*sin(p)),h=color(history[history.length-14+j]);
    line(gold,1,x-5,last,x,b);last=b;
    poly(h,0,x-2,b+2,x,b,x+2,b+2,x+2,b+6,x,b+8,x-2,b+6);
   }
   const x=117+4*sin(2*p);line(gold,1,117,y-12,x,y-7);star(x,y-6,bad?5:3,c);
   if(bad)for(let k=0;k<4;k++)star(82+6*k,y+6+6*((t*3+k/4)%1),2,red);
  });
 }
 function palace(){
  text(d.name,56,8,15,ivory,88);
  if(!d.metrics?.length)return notice(d.status);
  d.metrics.slice(0,5).forEach(([key,v],i)=>{
   const x=i<2?32+i*64:21+43*(i-2),foot=i<2?70:131,r=i<2?25:20;
   const f=min(1,max(0,v/100)),hot=v>=90,c=v==null?grey:hot?red:gold;
   const y=foot-32-14*f,p=Q+i;
   box(x-r,y,r*2,foot-y,night);dome(x,y,r*.65,c);
   for(const s of [-1,1]){
    const a=x+s*(r-1);line(c,2,a,y-3,a,foot);
    if(v!=null)for(let j=0;j<5;j++){
     const u=(t*(hot?4:2)+j/5)%1;star(a+sin(j+p*2)*2,y-u*(4+16*f),2*(1-u),hot?red:blue);
    }
   }
   text(key,x,y+8,12,c,2*r-5);text(v==null?'—':v+(/TEMP$/i.test(key)?'°':'%'),x,y+23,17,hot?'#ff8080':ivory,2*r-4);
  });
 }
 function caravan(){
  const clock=!!d.clock,c=d.urgent?red:d.warning?yellow:ivory;
  if(clock){
   text(d.date,48,10,14,c,85);
   const x=64-41*cos(Q),y=33-8*sin(Q*2);
   rug(x-19,y,40,6,Q*2);lamp(x-2,y-6,.91);
   for(let j=0;j<20;j++)star(x-3*j,y+sin(Q*3+j*.6)*4,2-j/12,blue);
   rug(8,51,114,42,Q);box(12,56,105,31,night,5);
   text(d.clock,64,70,34,silk(55,30,c,ivory,gold),96);
   box(2,96,124,32,night,7);text(d.title,64,103,14,ivory,119);text(d.subtitle,64,119,13,blue,119);
   if(d.stale)text('!',94,10,15,red,9);return;
  }
  text(clock?d.date:d.live?'ДО КОНЦА':'ДО СТАРТА',57,8,13,c,90);
  if(d.stale)text('!',97,9,18,red,9);
  const digits=d.clock||calendarDuration(d.minutes);
  text(digits,64,35,clock?38:30,'#a94732',122);
  text(digits,64,33,clock?38:30,silk(18,30,c,ivory,c,gold),122);
  const f=clock?.5-.44*cos(Q):min(1,max(0,(d.progress||0)/100)),x=20+88*f,y=73+4*sin(Q*2)-8*sin(PI*f);
  line(night,4,8,81,120,81);line(gold,2,8,81,8+112*f,81);star(8+112*f,81,3,c);
  rug(x-16,y,33,6,Q*2);lamp(x-2,y-5,.74);
  for(let i=0;i<12;i++)star(x-18-3*i,y+sin(i+Q*3)*3,2-i/7,blue);
  box(0,86,128,42,night,6);text(d.title,64,95,16,ivory,122);text(clock?d.subtitle:d.range,64,clock?115:109,14,blue,120);
  if(!clock){text(d.next?.time||'—',19,122,11,gold,36);text(d.next?.name,72,122,11,ivory,68);text(d.count,118,122,11,mint,17)}
 }
 function wishes(){
  text(d.week?'НЕДЕЛЯ':'СЕГОДНЯ',57,10,15,ivory,88);oval(101,9,4,4,d.stale?red:mint);
  if(!d.entry)return notice(d.message||'НЕТ ДАННЫХ');
  const e=d.entry;
  [[e.created,e.previousCreated],[e.merged,e.previousMerged]].forEach(([v,prev],i)=>{
   const x=32+i*64,c=i?mint:blue,p=Q+3*i,f=min(1,(v||0)/(d.week?50:10));
   const y=80-f*(16+5*sin(2*p));
   for(let j=0;j<26;j++){
    const u=j/25,r=2+u*(8+5*f),a=x+18*(1-u)+sin(u*10-p*2)*10*sin(PI*u);
    oval(a,108+(y-108)*u,r,r,j%5?c:ivory);
   }
   for(let j=0;j<10;j++)oval(x+20*cos(j*PI/5),y+15*sin(j*PI/5),9+2*sin(p+j),9,c);
   oval(x,y,26,20,night);text(v??'—',x,y-5,24,silk(y-15,18,ivory,c),46);
   const delta=v-prev;
   text(v==null||prev==null?'—':delta===0?'=':(delta>0?'+':'')+delta,x,y+11,13,delta<0?red:delta?mint:gold,42);
   lamp(x-5,115,1.42);box(x-30,18,60,17,night,8);text(i?'ВЛИТО':'СОЗДАНО',x,27,12,c,56);
  });
 }
 sky();
 if(id==='paseo')d.rows?.length?d.rows.slice(0,3).forEach(spirit):notice('PASEO OFF');
 else if(id==='uptime')bazaar();
 else if(id==='calendar')caravan();
 else if(id==='host-resources')palace();
 else if(id==='github-activity')wishes();
 g.restore();
};
