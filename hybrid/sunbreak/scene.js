const {cat,brushes,behavior,ink,white,coral,lemon}=require('./cast');
const {calendarDuration}=require('../../dashboard/duration');
const {PI,sin,cos,min,max}=Math;
const teal='#006862',muted='#52677c';
const signal=s=>({up:'#35ebaa',warn:lemon,down:coral}[s]||'#9eaab6');
function beach(g,id,d,t){
 const {oval,poly,line,box,text}=brushes(g),q=t*PI*2;
 function palm(x,y,scale){
  g.save();g.translate(x,y);g.scale(scale,Math.abs(scale));
  for(let i=0;i<7;i++){
   const a=i*.51-.7+.09*sin(q+i),len=25+7*cos(i*3);
   g.save();g.rotate(a);
   const green=i%2?'#07585a':'#09835e';
   poly(green,0,0,0,len*.35,-6,len*.7,-3,len,9,len*.72,3,len*.48,2,len*.46,5,len*.27,2);
   line('#7eae44',.75,0,0,len*.44,-1,len*.71,1);g.restore();
  }
  oval(3,3,3,4,'#a86633',1);oval(-1,5,3,3,'#86472c',1);g.restore();
 }
 function umbrella(x,y,r){
  line('#6c442a',2,x,y,x-5,y+r*1.6);
  for(let i=0;i<6;i++){
   const a=i*PI/6,b=a+PI/6;
   const c=i%2?white:coral;
   poly(c,0,x,y-r*.66,x+r*cos(a),y-r*.66*sin(a),x+r*cos(b),y-r*.66*sin(b),x+r*cos(b),y,x+r*cos(a),y);
   oval(x+r*(cos(a)+cos(b))/2,y,r*(cos(a)-cos(b))*.5,2,c);
  }
  oval(x,y-r*.67,1.5,1.5,ink);
 }
 function notice(s){box(3,53,122,22,ink,8);text(s||'НЕТ ДАННЫХ',64,63,14,white,114)}
 if(id==='paseo'){
  if(!d.rows?.length)return notice('PASEO OFF');
  const colors=['#73dfff',lemon,'#69f3a5','#ff7264'];
  d.rows.slice(0,3).forEach(({name,agents,status},i)=>{
   const y=22+i*42,mode=behavior(agents);
   const accent=mode==='alarm'?coral:mode==='wave'?lemon:mode==='away'?'#aaaaaa':mode==='nap'?'#8ce9c0':'#6deaff';
   // Each station has its own mooring and longboard.
   oval(26,y+16,23,3,'#11284b44');
   oval(24,y+14,21,3.8,accent,1);line(white,1,6,y+14,40,y+14);
   cat(g,23,y,name,agents,t,.97);
   box(43,y-15,84,32,ink,7);box(47,y-15,76,13,accent,5);
   text(name,85,y-9,12,ink,72,'exo-2');
   if(!agents)text(status||'PASEO OFF',85,y+7,12,white,76);
   else agents.forEach((v,j)=>text(v,54+j*20.5,y+7,17,colors[j],19));
  });
  return;
 }
 if(id==='calendar'){
  palm(-4,1,.97);palm(132,-1,-.83);
  const warning=d.urgent?coral:d.warning?lemon:white;
  const clock=d.clock||calendarDuration(d.minutes);
  text(d.clock?d.date:d.live?'ДО КОНЦА':'ДО СТАРТА',64,8,12,ink,76);
  if(d.stale)text('!',106,12,18,coral,12);
  // Embossed postcard type, fixed even as the floating cat rolls.
  for(const [dy,c] of [[3,teal],[1,ink],[0,d.urgent||d.warning?warning:ink]])text(clock,64,31+dy,d.clock?38:29,c,109,'exo-2');
  const x=d.clock?60+15*sin(q):19+90*min(1,max(0,(d.progress||0)/100)),y=73+2*cos(q*2);
  oval(x,y+9,24,4,'#00567480');
  oval(x,y+5,23,7,coral,1);oval(x,y+5,14,4,teal);
  cat(g,x,y-4,'Delta',d.urgent?[0,0,0,1]:d.warning?[0,1,0,0]:[0,0,0,0],t,.81);
  for(let i=-1;i<=1;i++)oval(x+i*12,y+10-i*i,4,2.4,white);
  if(!d.clock){line(teal,2,18,89,110,89);line(lemon,2,18,89,x,89)}
  text(d.title,64,d.clock?102:97,15,ink,119,'exo-2');
  text(d.clock?d.subtitle:d.range,64,d.clock?118:110,13,teal,117);
  if(!d.clock){text(d.next?.time||'—',18,122,11,ink,34);text(d.next?.name,72,122,11,ink,71);text(d.count,118,122,11,ink,17)}
  return;
 }
 if(id==='uptime'){
  if(!d.rows?.length)return notice('НЕТ САЙТОВ');
  d.rows.slice(0,5).forEach(({name,state,history},i)=>{
   const y=10+i*18;
   box(1,y-8,43,16,ink,5);text(name,22,y-1,12,white,40);
   const rope=[];
   for(let j=0;j<14;j++)rope.push(57+5.1*j,y+sin(q*2+j*.45+i)*2+(state==='down'?j*.24:0));
   line(ink,1.2,...rope);
   for(let j=0;j<14;j++)oval(rope[2*j],rope[2*j+1],2.08,j===13?3.9:2.9,signal(history?.at(j-14)),.85);
   line(ink,1.5,47,y-6,47,y+7);poly(signal(state),1,47,y-6,55,y-3+sin(q*3+i),47,y+2);
  });
  const bad=d.rows.some(r=>r.state==='down'),warn=d.rows.some(r=>r.state==='warn');
  umbrella(17,103,16);cat(g,38,111,'Delta',bad?[0,0,0,1]:warn?[0,1,0,0]:[0,0,1,0],t,.86);
  // The lifeguard sends a rescue float out when a buoy fails.
  const x=bad?66+42*(1-cos(q))*.5:85,y=bad?111-18*(1-cos(q))*.5:111;
  line('#ac7549',1,49,115,x,y);oval(x,y,13,6,coral,1);oval(x,y,7,3,'#ffde97');
  for(const s of [-1,1])box(x+s*10-2,y-2,4,4,white,1);
  return;
 }
 if(id==='host-resources'){
  palm(-4,0,.96);palm(132,1,-.85);
  text(d.name,64,9,15,ink,72,'exo-2');
  if(!d.metrics?.length)return notice(d.status);
  d.metrics.slice(0,5).forEach(([key,v],i)=>{
   const x=i<2?32+i*64:21+43*(i-2),high=v>=90;
   const f=min(1,max(0,(v||0)/100)),c=high?'#bd2130':v==null?muted:ink;
   const label=v==null?'—':v+(key.endsWith('TEMP')?'°':'%');
   if(i<2){
    // Wind-filled kites, line length and tail response depend on load.
    const y=45-f*10;
    line(ink,1,x,y+12,x+sin(q+i)*4,73);
    for(let n=0;n<3;n++){
     const a=x+sin(q*2+i+n)*3,b=y+18+5*n;
     poly(coral,0,a-4,b-2,a+4,b+2,a+4,b-2,a-4,b+2);
    }
    poly(i?lemon:white,1.2,x,y-18,x+29,y-4,x+22,y+12,x,y+17,x-22,y+12,x-29,y-4);
    text(key,x,y-8,11,c,32);text(label,x,y+5,17,c,40);
   }else{
    // Three sand forts. Missing readings leave the mast bare.
    const y=91-15*f;
    line(ink,1.4,x,y-14,x,y);
    if(v!=null)poly(high?coral:teal,.6,x,y-14,x+12,y-13+2*sin(q*(high?5:2)+i),x+10,y-7,x,y-8);
    poly('#c27935',1,x-16,y,x+16,y,x+21,124,x-21,124);
    poly('#ffda88',0,x-15,y,x+12,y,x+16,123,x-20,123);
    for(let j=-1;j<=1;j++)box(x+j*12-4,y-4,8,6,'#ffe79d',1,.75);
    text(key,x,99,12,c,33);text(label,x,115,16,c,34);
   }
  });
  return;
 }
 palm(-2,1,.82);palm(130,0,-.8);
 text(d.week?'НЕДЕЛЯ':'СЕГОДНЯ',64,10,14,ink,76,'exo-2');
 oval(101,10,3,3,d.stale?coral:'#38ed92',1);
 if(!d.entry)return notice(d.message);
 const e=d.entry;
 [[e.created,e.previousCreated],[e.merged,e.previousMerged]].forEach(([v,prev],i)=>{
  const berth=32+i*64,delta=v-prev;
  const force=min(1,(v||0)/(d.week?50:10));
  const gust=((t+.86-i*.23)%1+1)%1;
  const run=force*sin(PI*min(1,gust/.76))**2;
  const x=berth-3+7*run,y=82+1.6*sin(q*2+i*3)-10*run;
  const height=29+Math.round(14*force+5*run);
  const hue=i?teal:'#c03133';
  line(ink,2,x-21,y,x-21,y-height-4);
  poly(i?white:lemon,1,x-19,y-height,x+6,y-height+3,x+15+7*run,y-16,x+23,y-5,x-19,y-5);
  text(v??'—',x-1,y-15,21,hue,33);
  poly(hue,1,x-28,y-4,x+28,y-4,x+18,y+5,x-19,y+5);
  line(white,1.5,x-22,y-1,x+20,y-1);
  for(let j=0;j<Math.min(9,v||0);j++){
   const u=(t*3+j*.37)%1;
   oval(x-19+5*sin(j+q*3)-u*10,y+5+u*(4+9*run),2*(1-u)+.6,1,white);
  }
  text(i?'ВЛИТО':'СОЗДАНО',berth,101,12,ink,58);
  text(v==null||prev==null?'—':delta>0?'+'+delta:delta<0?delta:'=',berth,118,17,delta<0?'#ab2634':teal,57);
 });
}
module.exports={beach};
