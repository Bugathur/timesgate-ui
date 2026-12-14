// Ember Express — airmail above the caldera
const {brushes}=require('../sunbreak/cast');
const {calendarDuration}=require('../../dashboard/duration');
const {sin,cos,PI,min,max}=Math;
const night='#201333',cream='#fff5ce',gold='#ffda52',red='#ff5763',mint='#55ffb0',ice='#6ceaff',ash='#a9a4bc';
const coats=[[ice,'#147fc1'],['#ff9260','#c63159'],['#62ffbe','#058c93'],['#e799ff','#9041cb']];
const signal=s=>({up:mint,warn:gold,down:red}[s]||ash);
const clamp=n=>min(1,max(0,n));

module.exports=function(g,id,d,t){
 const {oval,poly,line,box,text}=brushes(g),q=t*2*PI;
 const sky=g.createLinearGradient(0,0,0,128);
 ['#160f36','#442061','#c63662','#ff993d'].forEach((c,i)=>sky.addColorStop(i/3,c));
 box(0,0,128,128,sky);
 for(let i=0;i<36;i++){
  const u=(t+i*.38)%1;
  oval((73*i+6*sin(q+i)+7)%128,128-126*u,.8,1.7-u,i%2?'#ffcd6777':'#ffcfd966');
 }
 poly('#702451',0,0,92,16,106,38,78,59,107,86,87,102,105,128,76,128,128,0,128);
 function label(s,x,y,size,c,w){
  g.font=`700 ${size}px "exo-2","exo-2Cyr","DejaVu Sans"`;
  g.textAlign='center';g.textBaseline='middle';g.strokeStyle=night;g.lineWidth=3;
  g.strokeText(String(s??''),x,y,w);g.fillStyle=c;g.fillText(String(s??''),x,y,w);
 }
 function notice(s){box(2,48,124,30,night,9);label(s||'НЕТ ДАННЫХ',64,63,15,cream,116)}
 function volcano(x,y,r,f){
  g.save();g.translate(x,y);g.scale(r,r);
  for(let j=0;j<7&&f>0;j++){
   const u=(2*t+j/7+x*.07)%1,h=4*u*(1-u)*(5+21*f)*(1-j%3*.17);
   oval((j-3)*5*u,-h,2.4-u,3,j%2?gold:'#ff5134');
  }
  poly(night,0,-37,55,-10,0,10,0,37,55);
  poly('#633164',0,-32,52,-10,1,1,3,-12,16,-10,19);
  const lava=f>0?'#ff4629':'#745572';
  poly(lava,0,-11,0,11,0,19,18,8,7,5,14+6*sin(3*q+x),1,6,-6,9,-20,31);
  oval(0,0,11,3,lava);oval(0,-1,9,1.6,f>0?'#fff07a':ash);
  g.restore();
 }
 if(id!=='host-resources')for(let i=0;i<3;i++)volcano(9+i*55,102+10*sin(i*4),.84,.58);
 function parcel(x,y,s,c=gold){
  g.save();g.translate(x,y);g.scale(s,s);
  box(-7,-5,14,11,'#cc5732',1,1);box(-7,-5,13,9,c,1);
  box(-8,-6,16,3,cream,1,1);box(-2,-6,3,11,'#fb4250');
  for(const a of [-1,1])oval(a*2,-7,3,1.5,red,.7,a*-.5);
  g.restore();
 }
 function dragon(x,y,s,name,a,carry=true){
  const hash=Array.from(name||'').reduce((n,c)=>n+c.codePointAt(0),0);
  const [coat,shade]=coats[hash%4],p=q+hash,alarm=a?.[3],ask=a?.[1],busy=a?.[0];
  const rest=!busy&&!ask&&!alarm,w=sin((alarm?6:4)*q+hash),call=(1+sin(3*p))/2;
  g.save();g.translate(x,y);g.scale(s,Math.abs(s));
  if(!a){
   poly(night,1,-17,9,-11,-6,0,-12,14,-4,19,10);
   oval(1,5,12,9,'#514668');oval(1,6,9,7,night);
   line(ash,3,-5,1,7,11);line(ash,3,7,1,-5,11);g.restore();return;
  }
  g.translate(rest?0:3*sin(p),rest?5+sin(2*p):alarm?2-6*call:busy?3*sin(2*p):3-7*call);
  const tip=rest?4:6*sin(3*p);
  const tail=[4,5,13,9,20,7,23,tip];
  line(night,6,...tail);line(shade,4,...tail);poly(gold,1,19,tip,24,tip-6,26,tip+2,23,tip+1);
  oval(5,5,11,8,shade,1.4);oval(3,8,8,5,cream);
  const lift=rest?0:10+8*w;
  poly(coat,1.3,4,3,10,-6,23,-lift,20,3-lift*.45,22,6-lift*.32,15,4,13,8);
  poly(shade,0,7,2,12,-4,21, -lift+2,16,2-lift*.25,12,4);
  line(cream,1,7,1,11,-5,21,-lift+1);
  poly('#f22d59',1,-3,3,12,-1,20,-5+tip*.4,18,0,22,2,3,7);
  if(carry&&!alarm){parcel(-5,rest?8:11+sin(4*p),.92);oval(1,9,3,2,coat,1)}
  g.save();g.translate(-6,rest?2:-2);g.rotate(rest?-.15:ask&&!busy?.33*call:alarm?.25*call:.06*w);
  for(const j of [-7,6])poly(gold,1,j-4,-6,j+hash%5,-15,j+4,-5);
  poly(coat,1,5,-4,16,-10,13,-2,15,-1,8,3);
  oval(0,0,12,10,coat,1.4);oval(-6,4,10,5.5,cream,1);
  oval(-8,2,8,4,coat);oval(-13,2,1,.85,night);
  if(rest)line(night,1.6,-6,-2,-3,0,0,-2);
  else{
   oval(-3,-2,4.6,5.6,cream,1);oval(-4,-2,3,4,night);oval(-5,-4,1.3,1.4,'white');
   line(night,1.3,-7,alarm?-9:-7,-2,alarm?-6:-9);
  }
  oval(4,2,2.7,1.4,'#ff7783');
  if(alarm||ask&&!busy){oval(-11,6,4,1+3*call,night);oval(-11,6+2*call,2.5,1,red)}
  else line(night,1,-15,5,-9,6,-5,4);
  poly('white',0,-9,6,-6,5,-7,8);
  for(let j=0;j<=hash%4;j++)oval(3+j*1.7,-5+j%2*2,1,1,shade);
  g.restore();
  if(alarm||ask){
   const h=alarm?red:gold;
   oval(12,-10,7+call,8+call,h,1);text(alarm?'!':'?',12,-10,15,night,11);
   if(alarm)for(let k=-1;k<=1;k++)line(red,2,-23,4,-24-5*call,4+k*(3+4*call));
  }else if(rest)label('z',13,-6-7*call,10,cream,10);
  g.restore();
 }
 if(id==='paseo'){
  if(!d.rows?.length)return notice('PASEO OFF');
  d.rows.slice(0,3).forEach(({name,agents,status},i)=>{
   const y=22+42*i;
   poly('#200f36ed',0,0,y-19,68,y-19,78,y-11,72,y-3,78,y+18,0,y+18);
   line('#ad536a',1,2,y+18,66,y+18,72,y+15);
   label(name,37,y-10,15,cream,68);
   if(!agents)label(status||'PASEO OFF',37,y+7,13,ash,69);
   else agents.forEach((v,j)=>text(v,10+18*j,y+7,String(v).length>2?16:19,[ice,gold,mint,red][j],17));
   dragon(102,y,.87,name,agents);
  });return;
 }
 if(id==='calendar'){
  const c=d.stale||d.urgent?red:d.warning?gold:cream;
  label(d.clock?d.date:d.live?'ДО КОНЦА':'ДО СТАРТА',64,8,13,c,100);
  if(d.stale)label('!',119,9,17,red,12);
  const stamp=d.clock||calendarDuration(d.minutes);
  label(stamp,64,33,d.clock?40:32,'#be4937',119);label(stamp,64,30,d.clock?40:32,c,119);
  const f=clamp((d.progress||0)/100),x=d.clock?64-30*sin(q):22+84*f;
  if(!d.clock){line(night,5,8,85,120,85);line(gold,3,8,85,8+112*f,85)}
  dragon(x,68,d.clock?1.02:-.83,'Atlas',d.stale?null:[1,d.warning,0,d.urgent]);
  box(0,d.clock?91:89,128,40,'#200f36ed',5);
  label(d.title,64,d.clock?101:97,15,cream,121);
  label(d.clock?d.subtitle:d.range,64,d.clock?118:110,13,gold,119);
  if(!d.clock){label(d.next?.time||'—',19,122,11,ice,35);label(d.next?.name,72,122,11,cream,68);label(d.count,118,122,11,mint,17)}
  return;
 }
 if(id==='uptime'){
  if(!d.rows?.length)return notice('НЕТ САЙТОВ');
  const rows=d.rows.slice(0,5),down=rows.some(r=>r.state==='down'),warn=rows.some(r=>r.state==='warn');
  rows.forEach(({name,state,history},i)=>{
   const y=10+i*18;
   label(name,21,y,13,cream,40);
   const dy=state==='down'?4*sin(4*q):sin(q+i);
   poly(signal(state),1,44,y-6,53,y-6+dy,53,y+3+dy,48,y+7,44,y+3);
   for(let j=0;j<14;j++){
    const x=55+j*5.2,h=y+1.6*sin(i+q*2-j*.55),c=signal(history?.at(j-14));
    box(x,h-5,4.4,10,c,1);box(x,h+2,4.4,3,'#20133355');
    line(cream,.8,x+1,h-3,x+3,h-3);
   }
  });
  const u=(1-cos(q))/2;
  dragon(94-39*u,109,.88,'Delta',[1,warn,0,down],false);
  parcel(72-39*u,down?110-14*u:111+7*u,1.22,down?red:warn?gold:mint);
  return;
 }
 if(id==='host-resources'){
  label(d.name,64,9,16,cream,117);
  if(!d.metrics?.length)return notice(d.status);
  d.metrics.slice(0,5).forEach(([key,v],i)=>{
   const f=clamp(v/100),high=v>=90,c=v==null?ash:high?red:i%2?gold:ice;
   const value=v==null?'—':v+(/TEMP/i.test(key)?'°':'%');
   const x=i<2?31+i*66:21+(i-2)*43;
   if(i<2){
    g.save();g.translate(64,58);g.scale(i?1:-1,1);
    const lift=f*(23+10*sin(q*(high?5:3)+i));
    poly(c,1,0,0,15,-27,62,-8-lift,57,0,62,7,39,4,32,12,18,7,10,14);
    poly(high?'#932039':'#582565',0,5,0,17,-24,59,-5-lift,52,1,34,0,30,7,18,3,11,9);
    line(c,2,17,-24,32,9);line(c,2,17,-24,56,4);g.restore();
   }else volcano(x,89-12*f,1,f);
   label(key,x,i<2?30:97,12,cream,i<2?50:39);
   label(value,x,i<2?50:116,i<2?21:18,c,i<2?55:40);
  });
  dragon(64,69,.47,'Orion',[1,0,0,d.metrics.some(([,v])=>v>=90)],false);return;
 }
 label(d.week?'НЕДЕЛЯ':'СЕГОДНЯ',64,10,16,cream,96);
 oval(119,10,5,5,d.stale||!d.entry?red:mint,1);
 if(d.stale)text('!',119,10,10,night,6);
 if(!d.entry)return notice(d.message);
 const e=d.entry;
 [[e.created,e.previousCreated],[e.merged,e.previousMerged]].forEach(([v,prev],i)=>{
  const x=32+i*64,c=i?mint:gold,delta=v-prev;
  const force=clamp(v/(d.week?50:10)),u=(1-cos(q+i*.8))/2;
  const flight=71-(v?(i?1-u:u)*(8+9*force):0);
  dragon(x,flight-17,i?-.75:.75,i?'Delta':'Orion',v==null?null:[v,0,0,0],false);
  parcel(x,flight+8,1.65+force*.45,c);
  label(v??'—',x,flight+8,20,cream,41);
  label(i?'ВЛИТО':'СОЗДАНО',x,101,12,cream,60);
  label(v==null||prev==null?'—':delta>0?'+'+delta:delta<0?delta:'=',x,118,18,delta<0?red:mint,58);
 });
};
