const {sin,cos,min,max,PI,abs}=Math;
const [bg,ink,red,accent,gold]=['#f6e8cb', '#171b20', '#cf3324', '#536a55', '#ffdf30'];
const black='#170f28',grey='#9496a1',green='#4df697';
const status=s=>({up:green,warn:gold,down:'#ff4045'})[s]||grey;
const phase=u=>u-Math.floor(u), arc=u=>4*u*(1-u);
function paint(g,id,d,t){
 g.lineJoin=g.lineCap='round';
 const q=2*PI*t;
 function oval(x,y,r,h,c,a=0){
  g.beginPath();g.ellipse(x,y,r,h,a,0,2*PI);g.fillStyle=c;g.fill()
 }
 function rect(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h)}
 function stroke(c,w,...p){
  g.beginPath();for(let j=0;j<p.length;j+=2)g.lineTo(p[j],p[j+1]);
  g.strokeStyle=c;g.lineWidth=w;g.stroke()
 }
 function tri(c,x,y,u,v,r,h){
  g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.lineTo(r,h);g.fillStyle=c;g.fill()
 }
 function text(s,x,y,size,c,w){
  g.font='bold '+size+'px "DejaVu Serif",serif';g.fillStyle=c;g.textAlign='center';g.textBaseline='alphabetic';
  g.fillText(String(s??'—'),x,Math.round(y+g.measureText('H0').actualBoundingBoxAscent*.5),w)
 }
 function crane(x,y,r,a,c,s=1){
  g.save();g.translate(x,y);g.scale(s*r,r);
  tri(ink,-15,4,0,-2,7,2);tri(c,-8,-1,-16,-14*a,4,1);
  tri(ink,-3,1,1,-17*a,8,-11*a);
  stroke(ink,2,2,1,8,1,10,-7,14,-7);
  oval(13,-8,2,1.5,red);tri(ink,13,-7,22,-6,13,-5);
  g.restore()
 }
 function leaf(x,y,a,r,c){
  g.save();g.translate(x,y);g.rotate(a);
  g.fillStyle=c;g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(r*.4,-r*.32,r,0);
  g.quadraticCurveTo(.47*r,.12*r,0,0);g.fill();g.restore()
 }
 if(id==='uptime'){
  if(!d.rows?.length)text('Нет сайтов',64,64,16,ink,120);
  d.rows?.slice(0,5).forEach(({name,state,history=[]},i)=>{
   const c=status(state),bad=state==='down',warn=state==='warn',u=phase(t*2+i*.17);
   const hist=history.slice(-14);
   const y=12+i*25,A=bad?1.5:warn?.5:.1;
   text(name,29,y-4,14,ink,54);
   stroke(ink,3,3,y+8,111,y+8);
   hist.forEach((v,j)=>{
    const x=101-(hist.length-j-1)*7;
    oval(x,y+7,3.2,4,ink);oval(x,y+7,2.4,3,status(v))
   });
   leaf(108,y+6,-1.2+A+.23*sin(q),17,c);
   if(bad||warn)leaf(118-10*u,y-9+19*u,u*6,7,c);
   oval(65,y-4,5,5,ink);oval(65,y-4,4,4,c)
  });
 }else if(id==='paseo'){
  if(!d.rows?.length)text('PASEO OFF',64,64,16,ink,120);
  d.rows?.slice(0,3).forEach(({name,agents:a,status},i)=>{
   const k=Array.from(name||'').reduce((n,c)=>(n*31+c.codePointAt(0))>>>0,0);
   const [run,ask,done,err]=a||[],work=run&&!err;
   const u=phase(t*(err?4:work?min(4,1+run):ask?2:1)+k%17/17),z=arc(u);
   const hue='hsl('+k%360+',85%,62%)';
   const y=21+43*i,x=43,X=105,Y=y+6-(work?z*7:err?z*10:0);
   rect(2,y-1,82,19,ink);
   text(name,x,y-10,15,ink,80);
   oval(X,y,16,16,!a?grey:err?red:hue);
   if(a){
    crane(X,Y,.99,err?sin(u*6.28):work?.2+.8*cos(u*6.28):ask?z:done?-.48:.05,err?gold:accent,-1);
    if(!work&&ask&&!err||err||work&&ask){
     oval(120,y-12,7,7,ink);text(err?'!':'?',120,y-12,13,err?'#ff5252':gold,9)
    }
   }else stroke(ink,2,93,y+11,116,y-10)
   if(!a)text(status||'PASEO OFF',x,y+8,12,grey,75);
   else a.forEach((v,j)=>text(v,x+(j-1.5)*20,y+8,15,['#50dbff',gold,green,'#ff6165'][j],17));
  });
 }else if(id==='calendar'){
  const clock=d.clock,p=clock?Number(clock.split(':')[1])/60:(d.progress||0)/100;
  const tone=d.stale?grey:d.urgent?'#992416':d.warning?'#865900':ink;
  const u=phase(t*(d.urgent?3:d.warning?2:1)),label=clock?d.date:d.live?'ДО КОНЦА':'ДО СТАРТА';
  const Y=clock?53:42;
  oval(23+82*p,Y,29,29,d.stale?grey:d.urgent?'#f5694a':d.warning?'#eba742':'#ed8462');
  crane(-25+182*u,Y-24,.95,sin(q*4),accent);
  tri(ink,0,Y+24,130,Y+15,28,Y+21);
  stroke(ink,1,4,Y+26,115,Y+21);
  text(label,60,8,13,tone,100);text(clock||d.duration,64,Y,clock?34:24,ink,122);
  text(d.title,64,Y+37,16,tone,120);text(clock?d.subtitle:d.range,64,Y+54,12,ink,119);
  if(!clock)leaf(6+114*p,Y+25,-.9,12,red)
  if(!clock){
   text(d.next?d.next.time+' '+d.next.name:'—',52,120,12,ink,98);
   text(d.count??'—',115,120,12,ink,21)
  }
  if(d.stale){oval(118,10,9,9,black);text('!',118,10,15,gold,10)}
 }else if(id==='host-resources'){
  const metrics=d.metrics||[];
  metrics.slice(0,5).forEach(([key,v],i)=>{
   const n=v==null?0:min(1,max(0,v/100)),c=v==null?grey:v>=90?red:ink;
   const label=v==null?'—':v+(['TEMP','GTEMP'].includes(key)?'°':'%');
   const u=phase(t*(1+Math.floor(n*3))+i*.24);
   const x=14+i*25,Y=i%2?54:24,h=9+38*n,X=x+sin(q+i)*4;
   stroke(accent,5,x,132,X,127-h);
   for(let j=1;j<h/12;j++)stroke(ink,1,x-5,127-j*12,x+5,126-j*12);
   if(v!=null)for(let j=0;j<1+5*n;j++)leaf(X,127-h+j*4,(j%2?-2.4:-.65)+.3*cos(q+j),9+n*8,v>=90?red:accent);
   rect(x-12,Y-7,24,28,bg);text(key,x,Y,11,ink,24);text(label,x,Y+15,14,c,24)
  });
  text(d.name,64,8,14,ink,116)
 }else{
  const e=d.entry;
  text(d.week?'НЕДЕЛЯ':'СЕГОДНЯ',57,9,13,ink,93);
  text(!e?'×':d.stale?'!':'●',115,9,15,e&&!d.stale?ink:red,18);
  if(!e){text('API OFF',64,65,21,ink,116);return}
  for(let i=0;i<2;i++){
   const v=i?e.merged:e.created,prev=i?e.previousMerged:e.previousCreated;
   const delta=prev==null?'—':v>prev?'+'+(v-prev):v===prev?'=':v-prev;
   const name=i?'ВЛИТО':'СОЗДАНО',n=min(1,v/(d.week?50:10));
   const x=i?93:34,y=i?92:39;
   oval(x,y,21,21,i?'#c3c6a9':'#efaa87');
   text(name,x,y-12,10,ink,57);text(v,x,y+3,19,ink,41);text(delta,x,y+20,12,ink,38);
   for(let j=0;j<min(5,v);j++){
    const u=phase(t+.16*j);
    crane(i?48-75*u:78+75*u,i?96-u*26:54-u*26,j?.43:.87,sin(3*q+j),accent,i?-1:1)
   }

  }
 }
}
module.exports={paint};
