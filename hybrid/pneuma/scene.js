// Pneuma — longitudinal sections of a pneumatic cathedral
const {sin,cos,PI,max,min}=Math,T=2*PI
const black='#04060d', ivory='#fff0ce', bone='#c5aa95',shade='#604958',green='#39ffac',blue='#62daff',red='#ff5855',gold='#ffd454',grey='#96a0ae'
const wave=u=>.5-.5*cos(T*u), clamp=v=>max(0,min(1,v))
function paint(g,id,d,t){
 g.save();g.lineCap=g.lineJoin='round'
 function gradient(x,y,X,Y,...colors){
  const a=g.createLinearGradient(x,y,X,Y);colors.forEach((c,i)=>a.addColorStop(i/(colors.length-1),c));return a
 }
 function oval(x,y,w,h,c){g.fillStyle=c;g.beginPath();g.ellipse(x,y,w,h,0,0,T);g.fill()}
 function line(c,w,x,y,...p){
  g.beginPath();g.moveTo(x,y);if(p.length===6)g.bezierCurveTo(...p);else g.lineTo(...p)
  g.strokeStyle=c;g.lineWidth=w;g.stroke()
 }
 // Triplex etched contours: occlusion, violet nacre, reflected edge.
 function rib(w,...p){
  line(black,w+1.6,...p);line(shade,w,...p)
  g.save();g.translate(-w*.1,-w*.16);line(bone,w*.49,...p)
  g.translate(0,-w*.13);line(ivory,w*.15,...p);g.restore()
 }
 function pearl(x,y,w,h,c){
  oval(x,y,w+1,h+1,black);oval(x,y,w,h,gradient(x-w,y-h,x+w,y+h,ivory,c,c,'#10202a',c));oval(x-w*.33,y-h*.51,w*.29,h*.15,'#ffffeb')
 }
 function mirror(f,x=64){for(const s of [-1,1]){g.save();g.translate(x,0);g.scale(s,1);f(s);g.restore()}}
 function text(v,x,y,n,c=ivory,w=122,scroll=false){
  if(v==null||v==='')return
  g.save();g.font=`bold ${n}px "DejaVu Sans",sans-serif`;g.textAlign='center';g.textBaseline='middle'
  const length=g.measureText(String(v)).width
  if(scroll&&length>w*1.35){g.beginPath();g.rect(x-w/2,y-n,w,2*n);g.clip();x+=(length-w)*(.5-clamp((wave(t)-.12)/.76));w=length}
  g.lineWidth=3;g.strokeStyle=black;g.strokeText(String(v),x,y,w);g.fillStyle=c;g.fillText(String(v),x,y,w);g.restore()
 }
 function notice(s){pearl(64,48,13,5,grey);text(s||'НЕТ ДАННЫХ',64,72,16,grey,118,true)}
 // Fluted vault in the distance
 g.globalAlpha=.24;g.fillStyle=gradient(0,0,0,128,black,'#082421',black);g.fillRect(0,0,128,128);g.globalAlpha=1
 mirror(()=>{for(let i=0;i<13;i++){
  const x=5*i;line('#04090f',4,x,134,x,-6,x+15,28,x+41,-6);line('#243136',.8,x-1,134,x-1,-6,x+14,28,x+40,-6)
 }})
 function uptime(){
  const rows=d.rows?.slice(0,5);if(!rows?.length)return notice('НЕТ САЙТОВ')
  const color=s=>({up:green,warn:gold,down:red}[s]||grey)
  rib(10,9,-6,32,31,-1,90,16,135)
  rows.forEach(({name,state,history},i)=>{
   const y=64+(i-(rows.length-1)/2)*25,u=t-i*.13,c=color(state),bad=state==='down',a=wave(u*(bad?2:1)),x=13+(bad?10:4)*a
   for(let j=0;j<4;j++)rib(2.1,x,y+5,35+j*6,y+5,20+j*9,y-12,44+j*6,y-12)
   const h=(history||[]).slice(-14)
   for(let j=0;j<14;j++){
    const X=32+j*7,Y=y+6-2*sin(j*.44),C=color(h[j+h.length-14]);oval(X,Y,3.8,6,black);oval(X,Y,3,5,C);oval(X+1,Y+1,1.3,4,'#0000004a');oval(X-1,Y-2,.75,1,ivory)
   }
   rib(4,x,y,27,y-13,70,y-6,129,y-2)
   oval(x,y,10,12,shade);pearl(x,y,8,bad?4+6*a:9,c)
   oval(x,y,bad?3+a:1.6,2+4*a,black)
   if(bad)for(const s of [-1,1])line(red,2,x-6,y+s*7,1,y+s*10)
   text(name,77,y-6,13,ivory,90,true)
  })
 }
 function paseo(){
  const rows=d.rows?.slice(0,3);if(!rows?.length)return notice('PASEO OFF')
  rows.forEach(({name,agents:b,status},i)=>{
   const code=Array.from(name||'').reduce((n,c)=>n*33%997+c.charCodeAt(0),0),u=t+code/97
   const y=64+(i-(rows.length-1)/2)*42,off=!b||/off/i.test(status||''),[work,ask,,err]=off?[]:b
   const c=off?grey:err?red:work?blue:ask?gold:green,a=wave(u*(err?3:work?2:1)),rise=off?-6:err?10*a:work?4*a:ask?9*a:2*a
   const x=off?14:err?19+7*a:work?15+10*a:18,Y=y-2-rise
   for(let j=0;j<6;j++)rib(3,-4,y+18-j*7,8,y+17-j*6,2,Y-13,x+j*1.3,Y-6)
   for(let j=0;j<4+code%4;j++)line(bone,1,x-9+j*2,Y-5,x-8+j*2,Y-10-j%3)
   oval(x,Y,12,9,shade);pearl(x,Y,10,7,off?grey:bone)
   oval(x+3,Y,7,5,black);oval(x+4,Y,5,off?.4:err?4:work?2:ask?3:1,c)
   const gap=err?5+9*a:work?2+5*(1-a):ask?5:1
   rib(4,x-5,Y+4,x-3,Y+14,x+7,Y+gap+6,x+10,Y+gap+3)
   if(err||work||ask){line(c,2,x+4,Y+5,x+11,Y+4+gap/2);pearl(x+11,Y+4+gap/2,2,gap*.38,c)}
   if(ask)pearl(43,y-11,3,4+2*a,gold)
   if(err)for(let k=-1;k<=1;k++)line(red,1.6,39,Y+8,45,Y+8+k*(4+4*a))
   text(name,86,y-11,14,ivory,75,true)
   if(off)return text(status||'PASEO OFF',86,y+7,14,grey,78)
   b.forEach((v,j)=>text(v??'–',54+j*21,y+7,17,[blue,gold,green,red][j],20))
   rib(2,0,y+20,50,y+13,90,y+24,130,y+16)
  })
 }
 function resources(){
  text(d.name,64,9,15);if(!d.metrics?.length)return notice(d.status)
  for(let j=0;j<7;j++)mirror(()=>rib(4,0,126-j*3,40,130-j*4,50,112-j*6,66,100-j*7))
  const slots=[[47,20,19,30],[81,20,109,30],[33,77,18,64],[95,77,110,64],[64,17,64,109]]
  d.metrics.slice(0,5).forEach(([key,v],i)=>{
   const [x,top,X,Y]=slots[i],p=clamp(v/100||0),c=v==null?grey:v>=90?red:green
   const base=i===4?94:i<2?108:112,H=(base-top-9)*p,lip=base-6-H+min(H,13)*wave(t-i*.16)
   const w=i===4?9:i<2?7:6
   line(black,2*w+2,x,base,x,lip);line(gradient(x-w,0,x+w,0,shade,ivory,shade,black,bone),2*w,x,base,x,lip)
   for(let j=base;j>lip;j-=3)line('#392839',.9,x-w,j,x+w,j+1)
   line(black,w+1,x,base,x,lip);if(p)line(c,w-2,x,base,x,lip)
   if(p)pearl(x,base-(base-lip)*wave(t-i*.16),2,3,c)
   oval(x,lip,w+2,6,bone);oval(x,lip,w,5,black);pearl(x,lip,w-2,3,c)
   if(i!==4)line(c,1,X,Y+18,x,lip+4)
   text(key,X,Y-5,11,bone,34);text(v==null?'–':v+(/temp|°|cpu t/i.test(key)?'°':'%'),X,Y+9,16,v==null||v>=90?c:ivory,35)
  })
 }
 function github(){
  const e=d.entry;text(d.week?'PR · НЕДЕЛЯ':'PR · СЕГОДНЯ',59,9,13,ivory,102);pearl(118,8,5,6,!e?grey:d.stale?red:green)
  if(d.stale)text('!',118,9,11,black)
  if(!e)return notice(d.message)
  rib(9,64,20,64,124)
  ;[[e.created,e.previousCreated,blue,'СОЗДАНО'],[e.merged,e.previousMerged,green,'ВЛИТО']].forEach(([v,prev,c,label],i)=>{
   const x=32+64*i,p=v/(v+(d.week?25:5))||0,a=wave(t-i*.34),w=12+(12+4*a)*p,h=14+10*p+15*p*a,y=62+4*p*a
   mirror(()=>{
    for(let k=0;k<4;k++)rib(2.6,2,46,15,12+k*5,43-k*4,68,17-k*4,102)
    const z=wave(t-i*.34)
    line(v?c:grey,1.5,4,43,33,12,w+14,88,10,102)
    if(v)pearl(10+16*sin(PI*z),37+65*z,2,3,c)
   },x)
   rib(6,64,25,62,54,x,15,x,y)
   pearl(x,y,w,h,v==null?grey:c);oval(x,y,w*.92,h*.95,'#05101abb')
   for(let j=-4;j<=4;j++){
    const r=w*Math.sqrt(1-j*j/24),Y=y+j*h/5
    rib(3,x-r-3,Y-3,x-r,Y+6,x+r,Y+6,x+r+3,Y-3)
   }
   oval(x,y,w*.82,h*.69,gradient(x-w,y,x+w,y,c,black,black,black,c));text(v??'–',x,63,26,c,47)
   text(label,x,25,11,ivory,57)
   const s=v==null||prev==null?'?':v>prev?'↑':v<prev?'↓':'='
   text(s+' '+(prev??'–'),x,113,17,s==='↓'?red:s==='↑'?green:grey,53)
  })
 }
 function calendar(){
  const clock=!!d.clock,c=d.stale?grey:d.urgent?red:d.warning?gold:green,u=t*(d.urgent?3:d.warning?2:1),a=d.stale?0:wave(u),y=clock?72:62
  if(!clock&&d.minutes==null)return notice(d.title)
  mirror(()=>{
   for(let j=0;j<8;j++){
    const X=17+j*6,H=y+16-j*2-(d.stale?0:10*wave(u-j*.06))
    rib(5,X,-3,X,15,X-15,H,X,H);pearl(X,H,2,4,c)
    rib(3,0,y+18-j*2,28,y+20-j*2,X,H+15,X,H)
   }
  })
  const r=6+10*a
  pearl(64,y,15,r,c);oval(64,y,4,r*.92,black)
  mirror(()=>{for(let j=0;j<4;j++)rib(2.6,0,y-r-j*3,20,y-r,9,y+8,30+j*8,y+12)})
  text(clock?d.date:d.live?'ДО КОНЦА':'ДО СТАРТА',64,8,13,ivory,100)
  if(d.stale)text('!',117,10,18,red)
  const value=clock?d.clock:d.duration??d.minutes+'м',Y=clock?34:29
  text(value,64,Y,clock?38:29,gradient(0,Y-14,0,Y+14,ivory,ivory,c),119)
  if(!clock){const X=9+110*clamp((d.progress||0)/100);line(shade,5,9,84,119,84);line(c,3,9,84,X,84);pearl(X,84,4,4,c)}
  text(d.title,64,clock?102:96,14,ivory,121,true);text(clock?d.subtitle:d.range,64,clock?119:109,12,c,120,true)
  if(!clock){text(d.next?.time||'–',18,121,11,gold,34);text(d.next?.name,69,121,11,ivory,65,true);text(d.count??'–',115,121,11,c,22)}
 }
 ;({uptime,paseo,calendar,'host-resources':resources,'github-activity':github})[id]?.()
 g.restore()
}
module.exports={paint}
