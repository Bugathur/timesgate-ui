'use strict';
const ink='#281c30', paper='#fff1bf', rust='#a44437', red='#f54630', sea='#53c9c0', gold='#ffda47', grey='#9d99a2';
const {sin,cos,min,max,PI}=Math;
module.exports.paint=function(g,id,d,t){
 const q=t*2*PI, beat=(1-cos(q))/2;
 g.lineJoin=g.lineCap='round';
 function fill(c,w){if(c){g.fillStyle=c;g.fill()}if(w){g.strokeStyle=ink;g.lineWidth=w;g.stroke()}}
 function oval(x,y,a,b,c,w=0,r=0){g.beginPath();g.ellipse(x,y,a,b,r,0,2*PI);fill(c,w)}
 function path(c,w,x,y,...parts){g.beginPath();g.moveTo(x,y);for(const p of parts){if(p.length===2)g.lineTo(...p);else g.bezierCurveTo(...p)}fill(c,w)}
 function line(c,w,x,y,...pts){g.beginPath();g.moveTo(x,y);for(const p of pts)g.lineTo(...p);g.strokeStyle=c;g.lineWidth=w;g.stroke()}
 function at(x,y,s,r,fn){g.save();g.translate(x,y);g.scale(s,s);g.rotate(r);fn();g.restore()}
 function text(v,x,y,h,c=ink,width=120,edge=0){
  g.font=`bold ${h}px "oswald","oswaldCyr","DejaVu Sans"`;g.textAlign='center';g.textBaseline='middle';
  if(edge){g.lineWidth=edge;g.strokeStyle=ink;g.strokeText(String(v??'—'),x,y,width)}g.fillStyle=c;g.fillText(String(v??'—'),x,y,width)
 }
 // Two suns, basalt needles and horizontal strokes of dry pigment.
 const sky=g.createLinearGradient(0,0,0,128);sky.addColorStop(0,'#e58a48');sky.addColorStop(.59,'#ffda88');sky.addColorStop(1,'#dc7941');
 g.globalAlpha=.35;g.fillStyle=sky;g.fillRect(0,0,128,128);g.globalAlpha=1;oval(99,43,23,23,paper);oval(70,50,5,5,rust);
 for(let i=0;i<13;i++){
  let x=i*11,y=69+17*sin(i*8);path(i%2?'#ce7041':'#e99550',0,x-14,89,[x-1,86,x-8,y,x,y],[x+5,y,x+1,79,x+18,89]);
  oval(x,y,5,1.4,rust)
 }
 path('#b45038',0,0,77,[55,98,93,69,128,76],[128,128],[0,128]);
 path('#ed9c4c',0,0,85,[53,77,82,111,128,85],[128,128],[0,128]);
 for(let i=0;i<630;i++)oval((i*71.37)%129,64+64*sin(i*31.7),.45+(i%13===0?5:0),.46,i%2?'#fff5b930':'#74233424');
 function beast(x,y,s,n,mode,ask=false){
  const f=q+n*.73,a=(1-cos(f*2))/2,call=mode==='call',work=mode==='work',sleep=mode==='sleep',hear=mode==='hear';
  const coat=sleep?grey:[sea,'#ff995d','#c6bd73','#b4a1dd'][n%4];
  at(x,y,s,0,()=>{
   oval(17,38,19,2,'#73313199');
   path(coat,1.5,13,35,[1,39,0,26,4,24],[3,30,8,31,13,30]);
   oval(16,29,9,9,coat,1.6);oval(19,31,5,6,paper);oval(13,36,6,2.4,coat,1.3);oval(24,36,5,2.5,coat,1.3);
   if(work){oval(34,34,6,5,'#c55d30',1.5);if(a>.62){line(ink,1.5,34,29,[32,33],[36,34],[34,39]);for(let k=-1;k<=1;k+=2)line(paper,2,34+k*6,29,[34+k*10,24])}}
   oval(23,29,3,6,coat,1.3,call?1+a:work?-1.35:.35);
   at(18,sleep?26:call?19-a*5:work?15+6*a:18+sin(f)*1.6,1,sleep?.24:call?-.39:hear?-.23*a:work?.47*a:0,()=>{
    oval(4,-8,4,10,coat,1.4,.4+sin(f)*.24);
    oval(1,1,11,10,coat,1.6);oval(3,5,8,5,paper);
    at(-6,-1,1,sleep?-.7:hear?.64+a*.42:call?.44*a:sin(f-.6)*.3,()=>{
     path(coat,1.5,2,3,[-5,7,-14,-2,-12,-12],[-10,-17,1,-11,2,3]);
     path('#b45649',0,0,2,[-7,1,-10,-6,-10,-10],[-5,-9,-2,-5,0,2]);line(ink,.8,-7,-7,[-3,-1],[-6,-2]);
    });
    for(let j=0;j<3;j++)line(ink,1.2,-4+j*2,-8,[-7+j*3,-12-j%2*2]);
    if(call){oval(6,7,4,3.8,ink);oval(6,9,2,1,red)}else path(null,1.1,1,5,[3,8,6,8,8,5]);
    const tip=sleep?5:work?4+2*a:call?-2:1+sin(f*2)*2;
    path(coat,1.35,6,-2,[13,-1,16,tip+2,21,tip],[24,tip+5,14,tip+7,6,4]);
    oval(21,tip,3.3,3.7,call?red:ink,1);oval(22,tip-1,1,.8,paper);
    for(const j of [9,3]){
     if(sleep||cos(f)<-.988)path(null,1.5,j-3,-3,[j,-1,j+1,-1,j+3,-3]);
     else {oval(j,-4,3.6,5.6,'#fffada',1.2);oval(j+1,hear?-6:work?-2:-4,1.6,2.7,ink)}
    }
    for(let j=0;j<3;j++)oval(-4+j*1.6,2+j%2*2,.68,.68,rust);
   });
   if(call){for(let j=0;j<3;j++)line(red,2.3,39,9,[41+a*3,3+j*5])}
   if(ask||hear){oval(32,7,6,7,gold,1.2);text('?',32,7,13)}
   if(sleep)text('Z',34,10+sin(f)*3,12);
  });
 }
 function scientist(x,y,s,reach){
  at(x,y,s,0,()=>{
   oval(-7,12,10,13,sea,2);oval(1,15,12,13,paper,2);oval(1,9,12,3,red,1.6);
   oval(0,-5,16,16,'#a4dad0',1.8);oval(-1,-6,12,12,ink);oval(3,-5,8,10,'#ffa469',1);
   path(rust,1,-8,3,[-15,-16,3,-23,10,-13],[4,-14,5,-8,-2,-8],[-1,4]);
   oval(-9,-2,5,6,paper,1.5);oval(-9,-2,2,3,red);
   oval(7,-6,3,4,paper,1);oval(8,-6,1,2,ink);path('#ffa469',1,10,-5,[19,0,14,0,9,0]);
   line(ink,1,5,1,[8,2]);path(null,1,-7,-18,[2,-23,12,-18,14,-11]);oval(-6,-16,5,1.6,'white',0,-.45);
   line(ink,9,0,15,[13,19],[22,13-reach]);line(paper,6,0,15,[13,19],[22,13-reach]);oval(23,12-reach,4,5,red,1.4);
  });
 }
 function notice(msg){scientist(33,62,1.4,beat*12);beast(69,35,1.3,1,'sleep');text(msg||'НЕТ ДАННЫХ',64,107,16,paper,120,4)}
 if(id==='paseo'){
  const rows=d.rows?.slice(0,3);if(!rows?.length)return notice('PASEO OFF');
  rows.forEach(({name,agents:a,status},i)=>{
   const y=(128/rows.length)*(i+.5),n=[...String(name)].reduce((h,c)=>(h*31+c.charCodeAt(0))%997,0);
   path(ink,0,42,y-4,[51,y-21,104,y-20,129,y-17],[129,y+18],[66,y+20,40,y+21,42,y-4]);
   const off=!a||/OFF/i.test(status||'')||a.every(v=>v==null);
   beast(0,y-20,1,n,off?'sleep':a[3]?'call':a[0]?'work':a[1]?'hear':'rest',!off&&a[1]>0);
   text(name,85,y-9,13,paper,73);
   if(off)text(status||'PASEO OFF',85,y+7,12,grey,75);
   else [ '#77dcff',gold,'#75ec97','#ff7163'].forEach((c,j)=>text(a[j],54+j*20.8,y+7,18,c,19));
  });
 }else if(id==='uptime'){
  const rows=d.rows?.slice(0,5);if(!rows?.length)return notice('НЕТ САЙТОВ');
  const bad=rows.some(r=>r.state==='down'),warn=rows.some(r=>r.state==='warn');
  const color=v=>({up:'#4adc84',down:red,warn:gold}[v]||grey);
  scientist(30,111,1.08,bad?17*beat:6*beat);beast(67,85,1.05,2,bad?'call':warn?'hear':'rest');
  rows.forEach(({name,history,state},i)=>{
   const y=9+i*17,h=history?.slice(-14)||[];
   text(name,18,y,12,ink,34);line(ink,2,38,y,[126,y]);
   for(let j=0;j<14;j++){
    const x=41+j*5.6,b=y+sin(j*.24)*3*sin(q+i),v=h[j+h.length-14];
    oval(x,b,2.7,4.7,color(v),1.1,.23*sin(q+j));oval(x-.6,b-2,.7,1,paper)
   }
   oval(122,y,5.2,6.6,color(state),1.7);oval(121,y-2,1.3,1.6,paper);
   if(state==='down')text('!',122,y,11);
  });
 }else if(id==='calendar'){
  const clock=!!d.clock,c=d.stale?grey:d.urgent?red:d.warning?gold:sea;
  if(!clock&&d.minutes==null)return notice(d.title);
  text(clock?d.date:d.live?'ДО КОНЦА':'ДО СТАРТА',64,8,13,ink,96);
  text(d.clock||d.duration,64,32,clock?39:31,paper,115,5);
  const p=clock?Number(d.clock.slice(-2))/60:max(0,min(1,(d.progress||0)/100)),x=20+88*p;
  scientist(18,69,.85,beat*13);
  const bx=clock?53+beat*20:46+p*32;
  at(bx+40,48,.94,0,()=>{g.scale(-1,1);beast(0,0,1,1,d.stale?'sleep':d.urgent?'call':d.warning?'hear':'rest')});
  if(!d.stale)oval(39+(bx-37)*beat,78-15*sin(PI*beat)-12*beat,3,3,c,1.2);
  if(!clock){line(ink,6,20,86,[108,86]);line(c,3,20,86,[x,86]);oval(x,86,4,4,c,1)}
  if(d.stale||d.warning||d.urgent){oval(118,10,8,8,c,1);text('!',118,10,14)}
  text(d.title,64,clock?101:97,15,paper,120,4);text(clock?d.subtitle:d.range,64,clock?118:110,12,ink);
  if(!clock){text(d.next?.time,19,122,11,ink,35);text(d.next?.name,70,122,11,ink,65);text(d.count,116,122,11,ink,20)}
 }else if(id==='host-resources'){
  if(!d.metrics?.length)return notice(d.status);
  beast(43,65,.95,2,d.metrics.some(m=>m[1]>=90)?'call':'rest');
  d.metrics.slice(0,5).forEach(([key,v],i)=>{
   const [x,y]=[[21,44],[64,45],[107,44],[23,101],[105,101]][i],r=v==null?0:min(1,max(0,v/100)),a=sin(q+i),h=16+r*(8+2*a),c=v==null?grey:v>=90?red:i%2?sea:gold;
   line(ink,2,x,y,[x+3*a,y-h-5]);oval(x+5*a,y-h-3,6,2,c,1,.45*a);
   oval(x,y,19+r*2,h,c,1.8);oval(x,y,17,h-2,ink);oval(x-10,y-h+3,4,1,paper,0,-.47);
   text(key,x,y-6,10,c,29);text(v==null?'—':v+(/TEMP$/i.test(key)?'°':'%'),x,y+6,15,paper,32);
  });
  text(d.name,64,8,14,ink);
 }else if(id==='github-activity'){
  if(!d.entry)return notice(d.message);
  text('PR · '+(d.week?'НЕДЕЛЯ':'СЕГОДНЯ'),59,9,14,ink,97);oval(117,9,7,7,d.stale?red:sea,1.5);if(d.stale)text('!',117,9,13);
  const e=d.entry;
  ;[e.created,e.merged].forEach((v,i)=>{
   const x=32+i*64,old=i?e.previousMerged:e.previousCreated,r=v/(v+(d.week?25:5))||0,a=i?1-beat:beat,c=i?sea:paper;
   text(i?'ВЛИТО':'СОЗДАНО',x,25,11,ink,60);
   if(v>0)beast(x-22,63-r*(16+15*a),1,i,'rest');
   path(c,2,x-25,67,[x-15,74],[x-8,65],[x,73],[x+13,64],[x+23,72],[x+28,119,x-29,120,x-25,67]);
   for(let j=0;j<5;j++)oval(x-13+j*6,99-j%2,1.5,1,rust);
   text(v,x,86,25,ink,42);text(old==null||v==null?'—':(v>old?'↑ ':v<old?'↓ ':'= ')+old,x,117,16,paper,56,4);
  });
 }
};
