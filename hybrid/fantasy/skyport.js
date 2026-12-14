const {brushes}=require('../sunbreak/cast');
const {calendarDuration}=require('../../dashboard/duration');
const {sin,cos,min,max}=Math, navy='#112944',cream='#fff6d2',gold='#ffd454',red='#ff6861',mint='#61ffac',blue='#6be4ff';
const clamp=n=>max(0,min(1,n));

module.exports=function(g,id,d,t){
 g.save();
 const {oval,box,line,poly,text}=brushes(g),q=t*2*Math.PI;
 function shade(y,h,...colors){
  const a=g.createLinearGradient(0,y,0,y+h);
  colors.forEach((c,i)=>a.addColorStop(i/(colors.length-1),c));return a;
 }
 function label(s,x,y,size,w,c=cream){
  text(s,x,y,size,c,w);
  g.strokeStyle=navy;g.lineWidth=2.8;
  g.strokeText(String(s??''),x,Math.round(y+g.measureText('H0').actualBoundingBoxAscent/2),w);
  text(s,x,y,size,c,w);
 }
 function cloud(x,y,r){
  const c=shade(y-r,r*1.6,'#fffbdc','#ebfffc','#87cbdc');
  for(const [a,b,s] of [[-1,.16,.57],[.76,0,.7],[0,-.17,.9],[.16,.33,.51]])oval(x+a*r,y+b*r,r*s,r*s*.86,c);
  oval(x,y+.36*r,1.9*r,.26*r,c);
 }
 function isle(x,y,s,roof='#da5743'){
  g.save();g.translate(x,y);g.scale(s,s);
  poly('#344269',0,-20,0,20,0,14,9,10,8,6,16,2,14,-3,21,-10,11,-14,12);
  poly('#aa7063',0,-20,0,-6,2,-3,21,-11,8,-14,12);
  poly('#655276',0,-3,21,0,4,10,1,6,13,3,11);
  for(const [a,h] of [[0,18],[-9,9],[8,12]]){
   box(a-3,-h,7,h,'#fff1c1');box(a+1,-h,3,h,'#9689a1');
   poly(roof,0,a-5,-h,a,-h-10,a+5,-h);poly('#ffb15e',0,a-5,-h,a,-h-10,a-2,-h);
   box(a-1,2-h,1.8,4,navy);
  }
  line(navy,.8,0,-27,0,-33);poly(roof,0,0,-33,9,-31+2*sin(3*q+x),0,-29);
  oval(0,0,21,4,'#186665');oval(-1,-1,20,2.4,'#a9d955');
  for(const a of [-15,14,17])oval(a,-4,2,4,'#308662');
  g.restore();
 }
 function prop(x,y,r,a){
  const dx=cos(a)*r*.42,dy=sin(a)*r;
  line(navy,3,x-dx,y-dy,x+dx,y+dy);line(cream,1.4,x-dx,y-dy,x+dx,y+dy);oval(x,y,2,2,gold,1);
 }
 function ship(x,y,s,c){
  g.save();g.translate(x,y);g.scale(s,s);g.rotate(.06*sin(q*2));
  line(navy,1,-14,4,-8,16,9,16,15,3);
  poly('#a34c3d',1,-13,13,15,13,9,19,-8,19);line(gold,2,-9,15,10,15);
  poly(c,1,-21,0,-34,-13,-32,0,-35,9);
  oval(0,0,29,13,shade(-13,26,cream,c,'#8c4544'),1);
  for(const i of [-16,13])oval(i,0,2,11,'#fff8cd9c',0,i*.015);
  oval(5,-6,17,3,'#ffffe598');line(navy,1,-28,3,27,3);prop(-34,1,8,7*q);
  g.restore();
 }
 // Far spires and two banks of vapour pass the camera at different speeds.
 box(0,0,128,128,shade(0,128,'#117eba','#39d0cf','#fff1bb','#80d7e3'));
 oval(102,25,22,22,'#fffcc335');oval(102,25,14,14,'#fffbd8');
 for(let i=0;i<5;i++)cloud((i*48+240-240*t)%240-48,46+14*sin(i*8),11+i*2);
 g.globalAlpha=.38;
 for(let i=0;i<4;i++)isle((i*53+212-212*t)%212-32,72+19*cos(i*4),.6+i*.14,'#367ca2');
 g.globalAlpha=1;
 for(let i=0;i<5;i++)cloud((i*61+305-305*t)%305-80,111+9*sin(i*2),24+i*3);

 function pilot({name,agents:a,status},y){
  const hash=Array.from(name||'').reduce((n,c)=>(33*n+c.codePointAt(0))>>>0,7);
  const p=q+hash%17,coat=['#ef7944','#985acb','#1cbca1','#db486a','#408ee2'][hash%5];
  const alarm=a?.[3],work=!alarm&&a?.[0],ask=a?.[1],nap=a&&!alarm&&!work&&!ask;
  g.save();g.translate(20,y);
  cloud(0,12,10);
  if(a){
   const drive=p*(3+min(4,a[0])),lift=alarm?6*max(0,sin(p*3)):work?2*sin(drive):nap?-4:3*sin(2*p);
   g.translate(work?3*sin(p*2):0,-lift);
   poly(coat,1,-4,1,-18,-3+4*sin(3*p),-14,4,-18,8+3*sin(3*p),0,6);
   oval(0,6,8,7,coat,1);oval(0,-3,10,10,'#7d402c',1);oval(1,0,8,6,'#ffcb8c');
   line(gold,2,-4,-11,4,-11);
   for(const k of [-1,1]){
    oval(k*4,-5,4,3.5,gold,1);oval(k*4,-5,3,2.6,'#214672');oval(k*4-1,-6,1.6,.7,blue);
    if(nap)line(navy,1,k*3-1,1,k*3+1,1);else oval(k*3+1,1,1,1.6,navy);
    const h=alarm?-3+6*sin(3*p+k):work?6+4*sin(drive+k):ask&&k>0?-4+5*cos(2*p):9;
    line(navy,5,k*6,7,k*12,h);line(coat,3,k*6,7,k*12,h);oval(k*12,h,2.5,2.5,cream,1);
    if((alarm||ask&&!work)&&k>0){
     line(navy,1,12,h,12,h-10);poly(alarm?red:gold,1,12,h-10,21,h-9+2*sin(4*p),20,h-2,12,h-4);
    }
   }
   if(work){
    line(cream,1,-17,1,-12,1);line(cream,1,-20,6,-14,6);
    prop(14,6,9,drive);
   }
   if(alarm||ask||nap)label(alarm?'!':nap?'Z':'?',nap?12+3*sin(p): -14,-9+2*sin(2*p),13,10,alarm?red:nap?cream:gold);
  }else ship(0,0,.52,'#8e9ba8');
  g.restore();
  label(name,84,y-10,13,78);
  box(42,y-1,85,19,navy,8);
  if(a)[blue,gold,mint,red].forEach((c,j)=>text(a[j],53+j*21,y+8,15,c,19));
  else text(status||'OFFLINE',84,y+8,13,cream,78);
 }
 function notice(s){label(s||'НЕТ ДАННЫХ',64,63,16,120)}
 if(id==='paseo'){
  const rows=d.rows?.slice(0,3)||[];
  if(!rows.length)notice('PASEO OFF');
  rows.forEach((r,i)=>pilot(r,64+42*(i-(rows.length-1)/2)));
 }else if(id==='host-resources'){
  label(d.name,64,8,14,115);
  if(!d.metrics?.length)notice(d.status);
  const islands=d.metrics?.slice(0,5).map(([key,v],i)=>{
   const x=[21,64,107,39,89][i],hot=v>=90,y=(i<3?48:103)-Math.round(17*clamp((v??0)/100));
   const bob=1.6*sin(q*2+i);
   isle(x,y+3+bob,.93,hot?'#ff2638':'#3653af');
   return {key,v,x,y,hot,bob};
  });
  islands?.forEach(({key,v,x,y,hot,bob})=>{
   if(hot)label('!',x+14,y-10+bob,14,8,red);
   label(key,x,y,11,37,hot?red:gold);
   label(v==null?'—':v+(/temp|°|thermal/i.test(key)?'°':'%'),x,y+14,16,39,hot?red:cream);
  });
 }else if(id==='uptime'){
  const rows=d.rows?.slice(0,5)||[],color=s=>({up:mint,warn:gold,down:red}[s]||'#98aaba');
  if(!rows.length)notice('НЕТ САЙТОВ');
  rows.forEach(({name,state,history},i)=>{
   const y=10+i*21,h=history?.slice(-14)||[];
   label(name,26,y,12,48);
   line(navy,2,54,y,124,y);
   for(let j=0;j<14;j++){
    const x=54+5.25*j,b=y+1.6*sin(j*.44-q*2+i);
    line(navy,1,x,y,x,b+3);box(x-2,b-4,4,9,color(h[j+h.length-14]),2,1);
   }
   oval(26,y+8,15,2.5,color(state),1);
  });
  const bad=rows.find(r=>r.state==='down')||rows.find(r=>r.state==='warn');
  const x=bad?64+18*sin(q):64+41*sin(q),y=114+3*cos(q*2);
  ship(x,y,.66,bad?color(bad.state):mint);
  if(bad)label('! '+bad.name,x+26,y,12,34,color(bad.state));
 }else if(id==='calendar'){
  const c=d.stale||d.urgent?red:d.warning?gold:cream;
  if(d.clock){
   isle(12,66,1.16);isle(115,72,.92);
   ship(65+14*sin(q),39+5*cos(2*q),1.25,'#ff9344');
   box(1,1,126,16,navy,8);text(d.date,64,8,13,c,111);
   if(d.stale)text('!',117,8,14,red,9);
   const rig=65+14*sin(q);
   for(const s of [-1,1])line(navy,1,rig+11*s,60+5*cos(2*q),64+42*s,69);
   box(16,68,96,34,navy,5);box(20,71,88,28,cream,3);
   text(d.clock,64,84,31,navy,83,'exo-2');
   text(d.title,64,108,13,navy,119);text(d.subtitle,64,121,11,navy,117);g.restore();return;
  }
  label(d.clock?d.date:d.live?'ДО КОНЦА':'ДО СТАРТА',64,8,12,92,c);
  if(d.stale)label('!',119,10,18,10,red);
  label(d.clock||calendarDuration(d.minutes),64,31,d.clock?36:28,119,c);
  isle(7,80,1.12);isle(119,78,.85);
  const x=d.clock?64+30*sin(q):17+94*clamp((d.progress||0)/100);
  if(!d.clock){line(navy,4,17,85,111,85);line(gold,2,17,85,x,85)}
  ship(x,65+4*sin(q*2),.9,c===cream?'#ff9b37':c);
  label(d.title,64,d.clock?99:96,15,121);
  label(d.clock?d.subtitle:d.range,64,d.clock?116:109,12,117,c);
  if(!d.clock){label(d.next?.time||'—',19,121,11,34);label(d.next?.name,72,121,11,68);label(d.count,118,121,11,16,gold)}
 }else if(id==='github-activity'){
  label(d.week?'НЕДЕЛЯ':'СЕГОДНЯ',54,9,14,94);
  oval(111,9,5,5,d.stale||!d.entry?red:mint,1);
  if(!d.entry)notice(d.message);
  else ['Created','Merged'].forEach((k,i)=>{
   const v=d.entry[k.toLowerCase()],prev=d.entry['previous'+k],c=i?mint:gold,y=43+55*i;
   const power=clamp((v||0)/(d.week?50:10)),flight=(1-cos(q+i*Math.PI))/2;
   const x=31+(i?1-flight:flight)*(8+30*power);
   isle(i?3:80,y+16,.7);ship(x,y+5-12*flight*power,.44+.39*power,c);
   label(i?'ВЛИТО':'СОЗДАНО',99,y-15,11,53,c);
   label(v??'—',99,y+3,23,49);
   label(v==null||prev==null?'—':v===prev?'=':(v>prev?'+':'−')+Math.abs(v-prev),99,y+21,13,50,v<prev?red:v>prev?mint:cream);
  });
 }
 g.restore();
};
