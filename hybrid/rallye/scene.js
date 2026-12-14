const {sin,cos,min,max,PI,abs}=Math;
const [bg,ink,red,accent,gold]=['#002557', '#fffbd4', '#ff5032', '#b4fc32', '#ffdf30'];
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
  g.font='700 '+size+'px "oswald","oswaldCyr","DejaVu Sans"';g.fillStyle=c;g.textAlign='center';g.textBaseline='alphabetic';
  g.fillText(String(s??'—'),x,Math.round(y+g.measureText('H0').actualBoundingBoxAscent*.5),w)
 }
 function bat(x,y,r,a,c){
  g.save();g.translate(x,y);g.rotate(a);
  stroke(black,r*.5,0,0,0,r*1.8);stroke(ink,r*.34,0,0,0,r*1.8);
  oval(0,1,r*.84,r,black);oval(0,-1,r*.81,r,ink);oval(0,-1,r*.73,r*.91,c);
  stroke('#ffffff88',1,-r*.55,-r*.32,-r*.2,-r*.7);
  g.restore()
 }
 function ball(x,y,r,dir){
  tri('#fffbb680',x,y-r,x-dir*3*r,y+1,x,y+r);oval(x,y,r,r,ink);oval(x-1,y-1,r*.4,r*.4,'white')
 }
 if(id==='uptime'){
  if(!d.rows?.length)text('Нет сайтов',64,64,16,ink,120);
  d.rows?.slice(0,5).forEach(({name,state,history=[]},i)=>{
   const c=status(state),bad=state==='down',warn=state==='warn',u=phase(t*2+i*.17);
   const hist=history.slice(-14);
   const x=13+25*i;
   rect(x-10,20,20,106,black);
   text(name,x,10,11,ink,22);
   for(let j=0;j<14;j++)rect(x-8,23+5*j,16,3,status(hist[j+hist.length-14]));
   bat(x,113+(bad?4:3*(1-arc(u))),9,bad?1.4:warn?.7:-.2,c);
   if(!bad)ball(x,103-(warn?3:12)*arc(u),3,0);
   else text('×',x,102,17,red,18)
  });
 }else if(id==='paseo'){
  if(!d.rows?.length)text('PASEO OFF',64,64,16,ink,120);
  d.rows?.slice(0,3).forEach(({name,agents:a,status},i)=>{
   const k=Array.from(name||'').reduce((n,c)=>(n*31+c.codePointAt(0))>>>0,0);
   const [run,ask,done,err]=a||[],work=run&&!err;
   const u=phase(t*(err?4:work?min(4,1+run):ask?2:1)+k%17/17),z=arc(u);
   const hue='hsl('+k%360+',85%,62%)';
   const y=21+43*i,x=i===1?43:85,X=i===1?106:21;
   tri(accent,X-22,y+17,X+21,y+15,X-15,y+20);
   bat(X+(err?sin(u*6.28)*6:0),y+5-(ask&&!work?12*z:0),11,!a?1.45:err?z*2:work?z-.55:done?1.2:.15,!a?grey:err?red:hue);
   if(work)ball(X-10*cos(u*6.28),y-6-z*10,3,1);
   if(err||ask)text(err?'!':'?',X+13,y-9,17,err?'#ff6862':gold,10);
   text(name,x,y-9,14,ink,76)
   if(!a)text(status||'PASEO OFF',x,y+8,12,grey,75);
   else a.forEach((v,j)=>text(v,x+(j-1.5)*20,y+8,15,['#50dbff',gold,green,'#ff6165'][j],17));
  });
 }else if(id==='calendar'){
  const clock=d.clock,p=clock?Number(clock.split(':')[1])/60:(d.progress||0)/100;
  const tone=d.stale?grey:d.urgent?red:d.warning?gold:ink;
  const u=phase(t*(d.urgent?3:d.warning?2:1)),label=clock?d.date:d.live?'ДО КОНЦА':'ДО СТАРТА';
  text(label,59,9,13,tone,100);
  tri(red,-20,26,160,14,0,59);tri(red,0,59,160,14,128,53);
  text(clock||d.duration,64,37,clock?42:26,ink,120);
  const Y=clock?88:76,X=16+96*p;
  stroke(accent,2,9,Y,119,Y);stroke(ink,3,X,Y-11,X,Y+2);
  bat(11,Y-6,9,.48+.4*cos(2*PI*u),red);bat(117,Y-6,9,-.48+.4*cos(2*PI*u),accent);
  if(!d.stale)ball(64-46*cos(2*PI*u),Y-4-16*arc(phase(u*2)),4,sin(u*6.28));
  text(d.title,64,Y+10,15,tone,121);text(clock?d.subtitle:d.range,64,Y+25,12,ink,116)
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
   const x=[21,63,106,38,89][i],y=[48,56,48,103,103][i];
   const lift=n*14*arc(u);
   bat(x,y+5-lift*.45,18,.45*cos(i*2)+.18*arc(u),v==null?grey:v>=90?red:'#0877b8');
   if(v!=null)ball(x+14*cos(6.28*u),y-11-lift,3,sin(6.28*u));
   rect(x-17,y+6,34,16,black);text(key,x,y,11,ink,26);text(label,x,y+14,15,ink,33)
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
   const x=i?97:31;
   text(name,x,29,13,ink,58);text(v,x,51,28,i?accent:ink,50);
   text(delta,x,71,14,ink,55);
   stroke(ink,1,0,117,128,117);stroke(ink,2,64,95,64,118);
   const u=phase(t*2+i*.5),r=8+n*8;
   bat(i?113:15,108,r,(i?-1:1)*(.35+abs(sin(q*2))*.67),i?accent:red);
   if(v&&u<.5)ball(i?106-84*u*2:22+84*u*2,102-(9+13*n)*arc(u*2),4,i?-1:1)

  }
 }
}
module.exports={paint};
