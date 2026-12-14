'use strict';
const ink='#10072e',pink='#ff218b',blue='#49faff',gold='#ffea53',red='#ff4854',green='#4affab',grey='#98a0bd',white='#fffaff';
const signals={up:green,warn:gold,down:red};
const {sin,cos,PI}=Math;
module.exports.paint=function(g,id,d,t){
 const q=t*2*PI, surge=(1-cos(q))/2;
 function rect(c,x,y,w,h){g.fillStyle=c;g.fillRect(x,y,w,h)}
 function grad(y,h,...colors){const a=g.createLinearGradient(0,y,0,y+h);colors.forEach((c,i)=>a.addColorStop(i/(colors.length-1),c));return a}
 function poly(c,...p){g.fillStyle=c;g.beginPath();for(let i=0;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);g.closePath();g.fill()}
 function oval(c,x,y,w,h=w){g.fillStyle=c;g.beginPath();g.ellipse(x,y,w,h,0,0,2*PI);g.fill()}
 function text(s,x,y,size,w,c=white,slant=.17){
  s=String(s??'—');g.save();g.translate(x,y);g.transform(1,0,-slant,1,0,0);
  g.font=`bold ${size}px "DejaVu Sans",sans-serif`;g.textAlign='center';g.textBaseline='alphabetic';
  if(s.length>6&&g.measureText(s).width>w*1.52){while(s.length&&g.measureText(s+'…').width>w*1.45)s=s.slice(0,-1);s+='…'}
  const b=Math.round(size*.36);g.lineJoin='round';g.lineWidth=size>21?5:3;g.strokeStyle=ink;if(c!==ink)g.strokeText(s,0,b,w);
  g.fillStyle=c||grad(-b,b*2,white,'#8bdcff','#506ee2',white,'#ff78dc');g.fillText(s,0,b,w);g.restore();
 }
 function flats(h,x,r){
  g.globalAlpha=.68;rect(grad(0,h,ink,'#6822a1','#ff2889'),0,0,128,h);g.globalAlpha=1;
  for(let i=0;i<32;i++)rect('#ffd6ff99',i*57%128,i*i*7%(h-6),1,1);
  const sun=grad(h-r,r*1.25,'#fffca4','#ff9e38','#ff315f');
  for(let k=0;k<r;k++){
   const w=Math.sqrt(r*r-k*k)*1.12;
   if(k>r*.64||k%6>2-k/r*3)rect(sun,x-w,h-k-1,2*w,1);
  }
  for(let i=-1;i<10;i++){
   const a=i*16,b=h-3-Math.abs(11*sin(i*8));
   poly('#471267',a-18,h,a,b,a+26,h);poly('#ac237b',a,b,a+26,h,a+8,h);
  }
  g.globalAlpha=.55;rect(grad(h,50,'#ff82a4','#8324af',ink),0,h,128,128-h);g.globalAlpha=1;
  for(let i=0;i<34;i++)rect(i%3?'#ff933b88':'#fff496aa',x-r*.65+sin(i*71+q)*9,h+i,r*1.3-i,1);
  for(let i=-7;i<8;i++)poly('#6efaffaa',x,h,x+i*62,149,x+i*62+2,149);
  for(let i=0;i<10;i++){
   const z=((i+t*3)%10/10)**2;
   rect('#ffc9ff99',0,h+z*104,128,.5+z);
  }
  rect(white,0,h,128,1);
 }
 // Local origin is the turbine hub. The rider folds onto the tank under acceleration.
 function jet(x,y,s,c,thrust,bank=0,wave=0,trim=pink){
  g.save();g.translate(x,y);g.scale(s,s);g.rotate(bank);
  if(thrust){
   const l=12+thrust*(39+6*sin(4*q));
   poly(c,-14,-4,-l-32,3,-23,3,-l,8,-11,6);poly(white,-18,-2,-l,2,-16,3);
   for(let i=0;i<9;i++)rect(white,-20-((i*17+t*90)%45),5+i%4*2,3+i%5,1);
  }
  poly(ink,-22,-9,-9,-8,3,-4,14,-13,36,-11,49,-6,25,7,-13,9,-23,5);
  poly(trim,-19,-7,4,-2,25,-10,47,-6,19,3,-19,6);
  poly(white,6,-3,21,-12,39,-10,46,-7,25,-8);
  poly(c,14,-12,18,-20,29,-17,36,-12);
  poly(ink,15,-12,20,-18,28,-16,34,-12);
  poly(blue,-9,6,36,-2,22,5,-12,8);
  poly(ink,-18,-6,-32,-17,-18,-15,-4,-4);
  poly(c,-26,-15,-18,-13,-10,-7,-19,-9);
  oval(ink,-14,0,11,8);oval(c,-16,0,7,6);oval(ink,-17,0,5,4);oval(white,-18,0,2,3);
  for(let i=0;i<3;i++)poly(ink,18+i*4,-5,21+i*4,-5,17+i*4,0,14+i*4,0);
  const a=-5+thrust*13,b=-25+thrust*5;
  poly(ink,-13,-6,a-5,b,a+5,b,17,-16,16,-12,a+3,b+6,3,-9,11,-7,4,0,-8,-2);
  poly(trim,-10,-7,a-5,b+3,a+1,b+4,-3,-9,6,-6,1,-4);
  poly(white,a-3,b+3,a+2,b+4,0,-10,-5,-11);
  oval(ink,a,b-5,10,9);oval(trim,a,b-6,9,7);oval(white,a-1,b-8,7,4);
  poly(ink,a-3,b-8,a+10,b-8,a+8,b-2,a,b-3);rect(blue,a+2,b-7,7,2);
  if(wave){const hand=a-17+6*sin(q*3),top=b-6-wave*10;
   poly(ink,a,b+4,a-15,b+5,hand-3,top,hand+3,top,a-11,b,a,b);oval(c,hand,top,4);
  }
  g.restore();
 }
 function notice(s){jet(58,85+4*sin(q),1.25,grey,0);text(s,64,108,16,115)}
 if(id==='calendar'){
  const clock=!!d.clock,c=d.stale?grey:d.urgent?red:d.warning?gold:blue;
  flats(69,83,60);
  if(!clock&&d.minutes==null)return notice(d.title);
  const u=d.stale?0:(1-cos(q*(d.urgent?3:d.warning?2:1)))/2;
  const x=clock?34+33*u:28+Math.min(1,Math.max(0,(d.progress||0)/100))*65;
  g.save();g.globalAlpha=.38;g.translate(0,181);g.scale(1,-.68);jet(x,124-7*u,1,c,0,-.13);g.restore();
  oval('#301263af',x,90,35,3);jet(x,85-5*u,clock?.96:.91,c,d.stale?0:.45+.55*u,-.09-.17*u,0,d.urgent?red:pink);
  text(clock?d.date:d.live?'ДО КОНЦА':'ДО СТАРТА',61,8,12,100,c);
  if(d.stale)text('!',118,10,20,10,red);
  text(clock?d.clock:d.duration??d.minutes,62,31,37,113,null,.26);
  if(!clock){rect(ink,4,87,120,4);rect(c,4,88,120*(d.progress||0)/100,2)}
  text(d.title,64,clock?103:98,14,118);text(clock?d.subtitle:d.range,64,clock?119:110,13,115,c);
  if(!clock){text(d.next?.time,18,121,11,32,gold);text(d.next?.name,70,121,11,66);text(d.count,116,121,11,19,green)}
 }else if(id==='uptime'){
  flats(39,94,38);const rows=d.rows?.slice(0,5)||[];
  if(!rows.length)return notice('НЕТ САЙТОВ');
  const bad=rows.some(r=>r.state==='down'),slow=rows.some(r=>r.state==='warn');
  jet(39+surge*(bad?11:35),47-7*surge,1.08,bad?red:slow?gold:blue,bad?0:slow?.35:.9,bad?.13:-.16,bad?surge:0);
  rows.forEach(({name,state,history},i)=>{
   const y=61+i*14,c=signals[state]||grey;
   poly(ink,0,y-6,128,y-6,124,y+6,0,y+6);text(name,22,y,11,40);
   const a=history?.slice(-14)||[];
   for(let j=0;j<14;j++){
    const x=55+j*5,k=j+a.length-14;
    poly(k<0?'#423459':signals[a[k]]||grey,x,y+4,x+2,y-4,x+6,y-4,x+4,y+4);
   }
   oval(c,48,y,4+sin(q*2+i)*.65);oval(white,47,y-1,1.3);
  });
 }else if(id==='paseo'){
  flats(65,36,55);const rows=d.rows?.slice(0,3)||[];
  if(!rows.length)return notice(d.status||'PASEO OFF');
  rows.forEach(({name,agents,status},i)=>{
   const seed=Array.from(name||'').reduce((n,ch)=>(n*31+ch.charCodeAt(0))%997,0);
   const y=64+(i-(rows.length-1)/2)*42,a=/OFF/i.test(status||'')?null:agents;
   const [run,ask,done,err]=a||[],c=!a?grey:err?red:run?blue:ask?gold:done?green:white;
   const u=(1+sin(q*(err?3:run?2:1)+seed))/2;
   const x=13+(run&&!err?9*u:5),lift=err?9*u:run?6*u:ask?4*u:0;
   poly(ink,37,y+19,50,y-19,128,y-19,128,y+19);
   poly(c,43,y-4,49,y-18,126,y-18,121,y-4);
   oval('#27124a',22,y+16,20,2);
   jet(x,y+11-lift,.55,c,err?0:run?.65+.35*u:0,err?.25*sin(3*q):run?-.18:0,err||(!run&&ask)?.2+.8*u:0,a?`hsl(${seed%360},95%,65%)`:grey);
   if(err||ask)text(err?'!':'?',36,y-11,18,11,err?red:gold);
   text(name,85,y-11,14,70,ink);
   if(!a)text(status||'PASEO OFF',84,y+7,13,80,grey);
   else [blue,gold,green,red].forEach((col,j)=>text(a[j],51+21.5*j,y+7,20,19,col,.1));
  });
 }else if(id==='host-resources'){
  flats(69,88,58);text(d.name,63,12,22,113,null);
  if(!d.metrics?.length)return notice(d.status);
  d.metrics.slice(0,5).forEach(([key,v],i)=>{
   const x=13+25.4*i,y=97-i*3,c=v==null?grey:v>=90?red:[blue,gold,pink,green,'#afaaff'][i];
   const load=Math.max(0,Math.min(100,v||0))/100,h=load*(49+12*sin(q*2+i));
   if(h){poly(c,x-9,y,x+3,y-h,x+4,y-h*.46,x+11,y-h*.8,x+8,y);poly(white,x-5,y,x+2,y-h*.68,x+5,y)}
   poly(ink,x-13,y+4,x-9,y-7,x+10,y-7,x+13,y+5,x+13,128,x-13,128);
   rect(c,x-8,y-6,16,3);rect('#8782da',x-10,y-1,20,1);
   text(key,x,y+7,11,23,c);text(v==null?'—':v+(/TEMP/i.test(key)?'°':'%'),x,y+21,15,22,v>=90?red:white,.08);
  });
 }else{
  flats(61,62,54);const e=d.entry;
  text(d.week?'PR / НЕДЕЛЯ':'PR / ДЕНЬ',59,10,17,101,null);oval(d.stale?red:e?green:grey,118,10,5);
  if(!e||e.created==null&&e.merged==null)return notice(d.message||'НЕТ ДАННЫХ');
  [[e.created,e.previousCreated,blue,'СОЗДАНО'],[e.merged,e.previousMerged,gold,'ВЛИТО']].forEach(([v,p,c,label],i)=>{
   const y=48+i*53,l=v/(v+(d.week?25:5))||0,u=(1-cos(q+i*1.4))/2;
   const x=64+l*(17+22*u);
   poly(ink,0,y-24,56,y-24,43,y+24,0,y+24);text(label,26,y-17,10,45,c);
   text(v,23,y+1,25,40,null);text(p==null||v==null?'—':v===p?'=':v>p?'+'+(v-p):v-p,21,y+17,12,39,v<p?red:v>p?green:white);
   oval('#371555',x,y+20,26,2);jet(x,y+15-11*l*u,.72,c,l,-.07-l*u*.25,0,c);
  });
 }
};
