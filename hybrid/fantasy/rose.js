const {brushes,behavior}=require('../sunbreak/cast');
const {calendarDuration}=require('../../dashboard/duration');
const {sin,cos,PI,min,max}=Math, tau=2*PI;
const lead='#090921',gold='#ffd581',ivory='#fff9de',grey='#9196b3';
const colors=['#68eaff','#ffe457','#63ffac','#ff626d','#da92ff'];
const [sky,yellow,green,red]=colors;
const stateColor=s=>({up:green,warn:yellow,down:red}[s]||grey);
const clamp=x=>max(0,min(1,x));

module.exports=function(g,id,d,t){
 g.save();
 const {oval,poly,line,box,text}=brushes(g),q=t*tau;
 function local(x,y,a,draw){g.save();g.translate(x,y);g.rotate(a);draw();g.restore()}
 function ring(x,y,r,c=gold,w=1){g.beginPath();g.arc(x,y,r,0,tau);g.strokeStyle=c;g.lineWidth=w;g.stroke()}
 function star(x,y,r,c=ivory){
  const b=r*.21;
  poly(c,0,x,y-r,x+b,y-b,x+r*.74,y,x+b,y+b,x,y+r,x-b,y+b,x-r*.74,y,x-b,y-b);
 }
 function label(s,x,y,size,w,c=ivory){
  g.shadowColor=lead;g.shadowBlur=3;
  text(s,x,y,size,c,w);g.shadowBlur=0;
 }
 // A split cabochon, with a bright edge on the side facing the light.
 function gem(x,y,w,h,c){
  poly(c,1,x,y-h,x+w,y,x,y+h,x-w,y);
  poly('#13072d71',0,x,y-h,x+w,y,x,y+h);
  line('#fffaddad',.8,x-w*.68,y,x,y-h*.7);
 }
 function rose(x,y,r,n,a){
  ring(x,y,r,'#98604c',2);ring(x,y,r-3);
  for(let i=0;i<n;i++)local(x,y,a+tau*i/n,()=>{
   const h=r*(.76+.15*cos(i*tau/n+q)),w=h*2.7/n;
   g.beginPath();g.moveTo(0,0);g.bezierCurveTo(-w,-h*.35,-w,-h*.72,0,-h);
   g.bezierCurveTo(w,-h*.72,w,-h*.35,0,0);
   g.fillStyle=['#2359b2','#972459','#5733aa','#007687'][i%4];g.fill();
   g.lineWidth=.85;g.strokeStyle=gold;g.stroke();
   gem(0,-h*.62,w*.42,h*.27,colors[i%5]);
   oval(0,-r+2,1.5,1.5,gold);
  });
  if(n===20)oval(x,y,28,28,'#090921bd');
  else {star(x,y,r*.45,gold);star(x,y,r*.28)}
 }
 function bird(name,agents,x,y,kind){
  const hash=Array.from(name||'').reduce((n,c)=>(n*31+c.codePointAt(0))>>>0,0);
  const mode=behavior(agents),alarm=mode==='alarm',ask=mode==='wave',work=mode==='type',sleep=mode==='nap';
  const a=q+hash%13,beat=(1+sin(a*(alarm?5:3)))/2,wake=clamp(1.3+1.6*cos(a));
  const c=alarm?red:[sky,'#ff994a','#cb94ff'][kind];
  local(x,y,0,()=>{
   ring(0,0,18,'#b5864e');line(gold,1,-17,13,16,13);
   if(!agents){gem(0,0,10,14,grey);line(lead,3,-8,9,8,-9);return}
   if(agents[1]&&!alarm)label('?',15,-10+2*sin(3*a),14,9,yellow);
   const lift=sleep?0:ask?3+4*sin(2*a):wake*(alarm?7:5)*beat;
   const tilt=sleep?.32:ask?-.35+.27*sin(2*a):work?.44*beat:-.18;
   local(0,3-lift+(sleep?2:0),tilt,()=>{
    // Forked swallow, crested firebird and tufted owl.
    if(kind!==2)for(let k=-1;k<=1;k+=2)poly(c,1,-3,1,-19,8+k*(kind?3:6),-6,9);
    oval(0,1,kind===2?10:9,sleep?7:10,c,1);
    oval(3,3,6,6,ivory);
    const flap=sleep?.1:ask?.6+.38*sin(2*a):.2+wake*beat*(alarm?1.12:.9);
    local(-2,1,flap*1.35-.65,()=>{
     for(let j=2;j>=0;j--)poly(j===1?gold:c,1,2,-3,-15+j*2,-6+j*4,-8,4,0,4);
    });
    local(kind===2?1:5,sleep?-2:-6,ask?-.25:0,()=>{
     if(kind===1)for(let i=0;i<3;i++)poly(i===1?red:gold,.7,-6,-2,-11+i*5,-10-i,-1,-4);
     if(kind===2)for(const s of [-1,1])poly(c,1,0,-4,9*s,-10,8*s,0);
     oval(0,0,kind===2?9:7,7,c,1);
     const bx=kind===2?0:6,by=kind===2?3:1;
     poly(gold,.8,bx-2,by-2,bx+(kind===2?2:7),by,bx,by+2+(alarm?beat*5:0));
     for(const e of kind===2?[-4,4]:[2]){
      oval(e,0,3.8,3.8,ivory);
      if(sleep||cos(a*2)>.985)line(lead,1.4,e-2,0,e,1,e+2,0);
      else {oval(e+.5,0,2.4,2.7,lead);oval(e+1,-1,.8,.8,ivory)}
     }
    });
   });
   if(alarm)label('!',16,-8-5*beat,17,7,red);
   if(work)gem(11,10,3+beat*2,4,sky);
   if(sleep)star(12,-10,3+2*sin(a),gold);
  });
 }
 box(0,0,128,128,lead);
 // Leaded lozenges behind the tracery. A travelling shaft crosses the nave.
 for(let j=-1;j<10;j++)for(let i=-1;i<7;i++){
  const x=i*24+(j&1)*12,y=j*16;
  poly(['#172f60','#31194d','#102044','#40203f'][(i+2*j+8)%4],2,x,y-16,x+12,y,x,y+16,x-12,y);
 }
 const light=64+100*sin(q),beam=g.createLinearGradient(light-36,0,light+36,24);
 beam.addColorStop(0,'#00000000');beam.addColorStop(.5,'#ffbaff42');beam.addColorStop(1,'#00000000');
 box(0,0,128,128,beam);
 for(const x of [2,126]){line('#c89159',1,x,0,x,128);for(let y=4;y<128;y+=24)star(x,y,4,gold)}
 function notice(s){rose(64,58,47,12,.5*sin(q));box(0,74,128,25,lead);label(s||'—',64,86,16,120)}
 if(id==='paseo'){
  if(!d.rows?.length)notice('PASEO OFF');
  const species=new Map(),rows=d.rows?.slice(0,3)||[];
  for(const name of rows.map(r=>r.name).sort()){
   let k=Array.from(name||'').reduce((n,c)=>(n+c.codePointAt(0))%3,0);
   while([...species.values()].includes(k))k=(k+1)%3;
   species.set(name,k);
  }
  rows.forEach(({name,agents,status},i)=>{
   const y=64+42*(i-(min(3,d.rows.length)-1)/2);
   box(40,y-17,86,35,'#090921da',8);line(gold,.8,34,y+19,117,y+19,125,y+12);
   bird(name,agents,20,y,species.get(name));
   label(name,82,y-10,15,75,gold);
   if(!agents)label(status||'PASEO OFF',83,y+8,13,80,grey);
   else agents.slice(0,4).forEach((v,j)=>label(v,51+21*j,y+8,18,20,colors[j]));
  });
 }else if(id==='host-resources'){
  if(!d.metrics?.length)notice(d.status);
  else {
   rose(64,68,54,20,.13*sin(q));
   d.metrics.slice(0,5).forEach(([key,v],i)=>{
    const a=i*tau/5,f=clamp((v||0)/100),c=v==null?grey:v>=90?red:[sky,green,colors[4],yellow,'#ff95bb'][i];
    local(64,68,a,()=>{
     const h=7+f*(24+5*sin(q*2+i));
     gem(0,-5-h/2,4+8*f,h/2,c);star(0,-5-h,3+f*3);
    });
    const x=64+44*sin(a),y=68-43*cos(a)+(i>=2?5:4);
    oval(x,y,22,17,lead);ring(x,y,18,'#bb8447',.7);
    label(key,x,y-7,11,34,c);label(v==null?'—':v+(/TEMP/i.test(key)?'°':'%'),x,y+6,16,36,v>=90?red:ivory);
   });
   star(64,68,10+3*cos(q*3));
  }
  label(d.name,64,7,14,104,gold);
 }else if(id==='uptime'){
  if(!d.rows?.length)notice('НЕТ САЙТОВ');
  d.rows?.slice(0,5).forEach(({name,state,history},i)=>{
   const y=64+(i-(min(d.rows.length,5)-1)/2)*25,c=stateColor(state),bad=state==='down';
   const a=q*2+i,arc=bad?.75:state==='warn'?.45:.16;
   local(12,y-10,arc*sin(bad?a*2:a),()=>{
    oval(0,16,3,3,gold);oval(0,9,6,7,c,1);poly(c,1,-5,9,-9,15,9,15,5,9);
    line(gold,1,-7,14,7,14);star(-2,7,3);oval(0,1,2,2,gold);
   });
   const h=(history||[]).slice(-14);
   label(name,71,y-5,14,91);
   for(let j=0;j<14;j++){
    const x=24+j*7.55,b=y+7+1.8*sin(a-j*.46);
    gem(x,b,3.9,5,stateColor(h[j-14+h.length]));
    if(cos(a-j*.46)>.92)star(x,b,3);
   }
   if(bad)star(118,y-6,6+3*sin(a),red);
  });
 }else if(id==='calendar'){
  const clock=!!d.clock,c=d.urgent||d.stale?red:d.warning?yellow:gold;
  rose(64,61,59,16,.48*sin(q));
  const p=clock?.5+.44*sin(q):clamp((d.progress||0)/100);
  for(let j=0;j<23;j++)gem(9+j*5,77,2.6,4,j<22*p?c:grey);
  const x=9+110*p;
  local(x,60,0,()=>{
   for(const s of [-1,1])local(0,0,s*.55*sin(q*3),()=>{
    for(let i=0;i<4;i++)poly(i%2?c:ivory,1,s*5,0,s*(32-i*4),-10+i*6,s*12,6);
   });
   oval(0,0,12,12,c,1);oval(4*sin(q),-3,9,9,lead);star(0,-2,7);
  });
  box(8,0,112,46,'#090921db',12);box(3,83,122,45,'#090921ed',6);
  label(clock?d.date:d.live?'ДО КОНЦА':'ДО СТАРТА',64,8,13,96,c);
  if(d.stale)label('!',117,10,18,9,red);
  label(d.clock||calendarDuration(d.minutes),64,30,clock?36:30,109,d.urgent||d.warning?c:ivory);
  label(d.title,64,clock?96:91,16,118);label(clock?d.subtitle:d.range,64,clock?115:106,13,117,c);
  if(!clock){label(d.next?.time||'—',19,120,12,34,sky);label(d.next?.name,72,120,12,68);label(d.count,117,120,12,16,gold)}
 }else if(id==='github-activity'){
  label(d.week?'НЕДЕЛЯ':'СЕГОДНЯ',64,9,15,85);gem(113,9,6,7,d.stale||!d.entry?red:green);
  if(!d.entry)notice(d.message);
  else ['Created','Merged'].forEach((key,i)=>{
   const x=33+i*62,v=d.entry[key.toLowerCase()],prev=d.entry['previous'+key],delta=v-prev;
   const c=i?green:sky,f=clamp((v||0)/(d.week?50:10));
   // Twin lancets: the crystal vault opens, then catches the falling shards.
   local(x,83,0,()=>{
    poly(lead,1,-28,42,-28,-36,-21,-49,0,-65,21,-49,28,-36,28,42);
    line(gold,1,-28,41,-28,-36,-21,-49,0,-65,21,-49,28,-36,28,41);
    rose(0,-36,20,8,(i?1:-1)*.65*sin(q));
    for(let k=-2;k<=2;k++){
     const u=(t*2+i*.4+k*.06+1)%1,h=6+f*(40-6*Math.abs(k))*(.8+.2*cos(tau*u));
     gem(k*10,-h/2,6,h/2,c);
     if(f)star(k*10,-56+(56-h)*u,7*sin(PI*u));
    }
    oval(0,-34,20,14,'#090921ed');label(v??'—',0,-34,26,40);
    label(i?'ВЛИТО':'СОЗДАНО',0,10,12,54,c);
    label(v==null||prev==null?'—':delta>0?'+'+delta:delta<0?delta:'=',0,30,20,51,delta<0?red:delta>0?green:gold);
   });
  });
 }
 g.restore();
};
