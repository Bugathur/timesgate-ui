const {brushes,behavior}=require('../sunbreak/cast');
const {calendarDuration}=require('../../dashboard/duration');
const {sin,cos,PI,max,min}=Math;
const ink='#263b39',paper='#fff7da',pine='#21604f',red='#bc283b',gold='#ffca44';
const caps=['#e96543','#499f91','#9564a0','#ec9241','#5785ad'];

module.exports=function moss(g,id,d,t){
 g.save();
 const {oval:o,line:l,box:b,poly:p,text}=brushes(g),q=t*2*PI;
 function label(s,x,y,size,w,c=ink){
  g.save();g.shadowColor=paper;g.shadowBlur=3;
  text(s,x,y,size,c,w,'exo-2');g.restore();
 }
 function wash(y,h,...colors){
  const a=g.createLinearGradient(0,y,0,y+h);
  colors.forEach((c,i)=>a.addColorStop(i/(colors.length-1),c));return a;
 }
 function leaf(x,y,r,a,c){
  o(x,y,r,r*.39,c,0,a);l('#fffaca88',.7,x-r*cos(a),y-r*sin(a),x,y);
 }
 function bank(y){
  o(64,y+12,82,16,'#a8c976');
  for(let i=0;i<32;i++){
   const x=i*4,y1=y+3*sin(i*7)+3;
   leaf(x,y1,4+i%4,-1+.65*sin(i)+.2*sin(q+i),['#44836a','#79ac62','#d1d971'][i%3]);
   if(i%4===0)o(x,y1-4,2,2,i%8?paper:gold);
  }
 }
 function grove(){
  b(0,0,128,128,wash(0,128,'#9bd8d3','#fff7cd','#d8e6ab','#6aa784'));
  o(78,36,32,32,'#fffada99');o(78,36,24,24,'#fffadf');
  for(let i=0;i<12;i++){
   const x=i*12+sin(i)*6,h=14+sin(i*4)*13;
   l('#659b852e',3+i%6,x,119,x+5,h,x-4,-6);
   l('#659b852e',2,x+4,h+28,x-11,h+6);
   for(let j=0;j<4;j++)o(x+8*cos(j*4),h-12+8*sin(j),13,10,'#89b98937');
  }
  p('#fffbd953',0,62,0,96,0,43,128,-12,128);
  for(const s of [-1,1]){
   const x=64+64*s;
   l('#69896a',12,x,135,x-5*s,74,x+2*s,32,x-6*s,-4);
   l('#486e60',4,x,53,x-11*s,24,x-32*s,9);
   for(let i=0;i<38;i++)leaf(x-s*(i%9)*4,4+10*sin(i*7)+i%5,7,s*sin(i)+.2*cos(q),['#326f60','#65a467','#b4cb61','#f7dc72'][i%4]);
  }
  for(let i=0;i<30;i++)o(64+61*sin(i*12)+4*cos(q+i),60+56*cos(i*7)+6*sin(q+i),1,1,'#fffde6');
  bank(119);
 }
 // A crooked chimney, scalloped roof and a little round, backlit door.
 function house(x,y,r,h,c,a,hot=false){
  o(x,y,r*.94,3,'#254a4844');
  const u=x+2*sin(a),v=y-h;
  p(wash(v,h,'#ae7757','#fff2c2','#edd49a'),1,u-r*.5,v,u+r*.5,v,x+r*.65,y,x-r*.68,y);
  b(x-r*.32,y-10,r*.64,10,'#774838',4,1);
  o(x,y-6,2.7,2.7,hot?'#ff7850':gold);l(ink,.8,x-3,y-6,x+3,y-6);l(ink,.8,x,y-9,x,y-3);
  const z=u+r*.55;
  l('#804739',4,z,v-4,z+1,v-r*.83);
  for(let j=0;j<3;j++){
   const f=(t*2+j/3)%1;
   g.globalAlpha=1-f;o(z+5*sin(f*3),v-r*.85-f*14,1+3*f,1+2*f,hot?'#dd5030':paper);g.globalAlpha=1;
  }
  g.save();g.translate(u,v);g.rotate(.12*sin(a));
  o(0,0,r,3.8,'#ffc586',1);
  g.beginPath();g.moveTo(-r,0);g.bezierCurveTo(-r*.76,-r*.51,-r*.28,-r*.99,r*.12,-r*.86);
  g.bezierCurveTo(r*.56,-r*.81,r*.49,-r*.36,r,0);g.quadraticCurveTo(0,-3,-r,0);
  g.fillStyle=wash(-r,r,'#ffd392',c,hot?'#991933':'#934444');g.fill();g.strokeStyle=ink;g.lineWidth=1.2;g.stroke();
  for(const [i,j,k] of [[-.48,-.34,.14],[-.11,-.63,.18],[.32,-.37,.11],[.04,-.23,.07]])o(i*r,j*r,k*r,k*r*.74,paper);
  g.restore();
 }
 function spirit(name,agents,x,y,scale=1){
  const hash=Array.from(name||'').reduce((n,c)=>(n*31+c.codePointAt(0))>>>0,0);
  const m=behavior(agents),a=q+hash%13,beat=(1+sin(3*a))/2;
  const alarm=m==='alarm',work=m==='type',ask=m==='wave',nap=m==='nap';
  g.save();g.translate(x,y);g.scale(scale,scale);
  o(0,0,15,3,'#25564566');
  if(m==='away'){house(0,0,13,16,'#859790',a);l(red,3,-7,-12,7,-2);g.restore();return}
  const jump=alarm?8*beat:ask?4*beat:work?2*beat:0;
  g.translate(0,-jump);g.rotate(nap?-.48+.06*sin(a):.12*sin(2*a));
  const coat=caps[hash%5];
  for(const s of [-1,1])o(s*5,-2,4,2.6,ink);
  o(0,-11,11,nap?9:12,coat,1.4);o(0,-12,9,7,paper);
  for(const s of [-1,1]){
   if(nap||sin(2*a)>.99)l(ink,1.4,s*4-1.6,-12,s*4+1.6,-12);
   else o(s*4,-13,1.45,2.2,ink);
   o(s*6,-10,1.7,1,'#f69a78');
  }
  o(0,-10,alarm?2.3:1.2,alarm?2.7:1,ink);
  leaf(-4,-25,7,-2.5+.32*sin(a),pine);leaf(4,-25,6,-.7+.3*cos(a),'#86af34');
  o(0,-20,12,4,coat,1);o(-4,-21,3,1.5,paper);
  function arm(s,u,v){l(ink,4,s*8,-7,u,v);o(u,v,2.7,2.7,paper,1)}
  if(alarm||ask){
   arm(-1,-14,-8-(alarm?13*beat:0));arm(1,14+3*cos(3*a),-9-13*beat);
   o(-14,-22,6,7,alarm?red:gold,1);text(alarm?'!':'?',-14,-22,13,alarm?paper:ink,9);
  }else if(work){
   // Each craft has its own stroke: pounding, sawing or stirring.
   const job=[1,0,1,0,2][hash%5],u=job===1?10+8*beat:job===2?14+4*cos(3*a):14,v=job===0?-5-13*beat:-8+2*sin(3*a);
   arm(-1,-11,-5);arm(1,u,v);l(ink,2,u,v,u+1,v-5);
   if(!job)b(u-4,v-8,10,5,'#adc7c9',1,1);
   else if(job===1)p(paper,1,u-8,v,u+5,v-3,u+5,v+2,u-8,v+3);
   else l('#854c2b',2,u-2,v-8,14,-2);
   b(8,-5,13,6,job===2?pine:'#995336',3,1);
   for(let i=0;i<3;i++)o(12+i*4,-6-(1-beat)*(6+i*3),1,1,gold);
   if(agents[1]){o(-14,-23,6,7,gold,1);text('?',-14,-23,13,ink,9)}
  }else label('z',13,-22+4*sin(a),12,9);
  g.restore();
 }
 function notice(s){house(64,85,27,34,caps[0],q);b(3,90,122,23,paper,10);label(s||'Нет данных',64,101,15,117,red)}
 function residents(){
  if(!d.rows?.length)return notice('PASEO OFF');
  d.rows.slice(0,3).forEach(({name,agents,status},i)=>{
   const y=41+i*42;
   o(64,y,72,5,'#58885d');leaf(8,y-4,8,-2,pine);
   b(46,y-38,77,18,'#fff7daed',9);label(name,84,y-29,14,72);
   b(42,y-21,85,21,'#203c40',9);
   spirit(name,agents,21,y-2,.93);
   if(!agents)text(status||'PASEO OFF',84,y-11,13,paper,78);
   else agents.forEach((n,j)=>text(n,54+20.4*j,y-11,17,['#6edcff',gold,'#8ffa99','#ff8073'][j],19));
  });
 }
 function garden(){
  label(d.name,64,9,16,92);
  if(!d.metrics?.length)return notice(d.status);
  for(let row=0;row<2;row++){
   const y=53+row*55;bank(y);
   d.metrics.slice(0,5).forEach(([key,v],i)=>{
    if(+(i>=2)!==row)return;
    const x=row?21+(i-2)*43:32+i*64,a=q+i*2,hot=v>=90;
    const f=min(1,max(0,(v||0)/100)),grow=f*(.73+.27*sin(a));
    house(x,y-11,9+4*grow,6+10*grow,v==null?'#909d99':hot?red:caps[i],a,hot);
    b(x-20,y-12,40,30,hot?red:'#fff9e4f5',9);
    text(v==null?'—':v+(/TEMP/i.test(key)?'°':'%'),x,y-4,15,hot?paper:ink,38);
    text(key,x,y+10,11,hot?paper:pine,38);
   });
  }
 }
 function berries(){
  if(!d.rows?.length)return notice('Нет сайтов');
  const color=s=>({up:'#309c57',down:'#e32d43',warn:'#ffbf17'}[s]||'#98a09f');
  d.rows.slice(0,5).forEach(({name,state,history=[]},i)=>{
   const y=13+i*25,a=q+i,fall=state==='down',r=fall?6*sin(a):2*sin(a);
   b(4,y-11,103,13,'#fff9e1dc',6);label(name,55,y-5,12,97);
   l(pine,2,0,y+3,60,y+7,105,y+4,115,y+r);
   const h=history.slice(-14);
   for(let j=0;j<14;j++){
    const x=5+j*7.45,v=y+6+1.7*sin(a+j*.42),s=h[j+h.length-14];
    o(x,v,3.25,4,color(s),.8);o(x-1,v-1,1,.9,paper);
   }
   leaf(110,y+r-6,6,-2.7,pine);leaf(120,y+r-7,6,-.45,'#739e39');
   o(115,y+r+1,9,8,color(state),1.3);
   for(const s of [-1,1])o(115+s*3,y+r,1.2,1.9,ink);
   l(ink,1.2,113,y+r+4,115,y+r+(fall?2:5),117,y+r+4);
   if(fall)o(121,y+r+5+6*(1+sin(2*a)),1.6,2.4,'#57c6ed');
  });
 }
  function diary(){
  const c=d.urgent?red:d.warning?'#b05112':ink;
  if(d.clock){
   house(25,49,22,18,caps[0],q);house(108,49,15,16,caps[2],q+2);bank(50);
   spirit('Pip',d.urgent?[0,0,0,1]:d.warning?[0,1,0,0]:[1,0,0,0],64+20*sin(q),49-7*sin(2*q)**2,1);
   b(2,52,124,75,paper,16);label(d.date,64,59,12,100,pine);
   label(d.clock,64,80,33,111,c);label(d.title,64,103,14,119,c);label(d.subtitle,64,118,12,110,pine);
   if(d.stale)label('!',113,62,15,10,red);return;
  }
  label(d.clock?d.date:d.live?'До конца':'До старта',64,8,13,91);
  if(d.stale)label('!',116,11,20,12,red);
  label(d.clock||calendarDuration(d.minutes),64,31,d.clock?36:29,113,c);
  house(21,83,18,19,caps[0],q);house(108,83,14,15,caps[2],q+2);bank(84);
  const x=d.clock?64+23*sin(q):15+98*min(1,max(0,(d.progress||0)/100));
  l(pine,4,2,86,126,86);l(gold,2,2,86,x,86);
  spirit('Pip',d.urgent?[0,0,0,1]:d.warning?[0,1,0,0]:[1,0,0,0],x,84-7*sin(2*q)**2,.82);
  b(0,89,128,39,paper,5);label(d.title,64,d.clock?100:96,15,122,c);
  label(d.clock?d.subtitle:d.range,64,d.clock?117:110,13,120,pine);
  if(!d.clock){label(d.next?.time||'—',18,122,10,34);label(d.next?.name,71,122,10,69);label(d.count,117,122,11,19,red)}
 }
 function harvest(){
  label(d.week?'Неделя':'Сегодня',64,10,16,83);o(111,11,5,5,d.stale?red:pine,1);
  if(!d.entry)return notice(d.message);
  ['created','merged'].forEach((key,i)=>{
   const n=d.entry[key],prev=d.entry[i?'previousMerged':'previousCreated'],x=32+i*64;
   const f=min(1,(n||0)/(d.week?50:10)),a=q+i*PI;
   const y=77-f*27,u=x+6*sin(a);
   l(pine,4,x,90,u,y);leaf(x-7,82,10,-2.5,pine);leaf(x+8,80,11,-.7,'#77ab49');
   if(n)for(let j=0;j<8;j++){
    const angle=j*PI/4+.26*sin(a),r=8+f*7+2*cos(2*a);
    o(u+r*cos(angle),y+r*sin(angle),r*.63,5,i?'#a785cd':'#ff9671',1,angle);
   }
   o(u,y,11,11,gold,1);o(u-4,y-1,1.6,2,ink);o(u+4,y-1,1.6,2,ink);o(u,y+3,2,1,ink);
   b(x-30,87,60,40,'#fff9dcf5',10);label(i?'Влито':'Создано',x,95,12,55);
   text(n??'—',x-11,114,22,ink,33);
   const delta=n==null||prev==null?null:n-prev;
   label(delta==null?'—':delta>0?'+'+delta:delta||'=',x+17,114,14,24,delta<0?red:pine);
  });
  const x=64+40*cos(q),y=30+7*sin(2*q);
  for(const s of [-1,1])o(x+s*4,y-4,3+2*sin(8*q),6,paper,.7,s*.7);
  o(x,y,6,4,gold,1);l(ink,2,x,y-3,x,y+3);
 }
 grove();
 ({uptime:berries,paseo:residents,calendar:diary,'host-resources':garden,'github-activity':harvest})[id]?.();
 g.restore();
};
