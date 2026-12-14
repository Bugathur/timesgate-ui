// Offset. Registration marks, process inks and an eccentric platen.
const K='#18141c',R='#f43c25',B='#009cbc',Y='#ffca13',W='#ffefcf',G='#00b377',M='#877f83'
const {cos,sin,PI,min,max}=Math
function paint(g,id,d,t){
 const q=t*2*PI
 function rect(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h)}
 function disc(x,y,r,c){g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,PI*2);g.fill()}
 function type(s,x,y,size,w,c=K){
  g.font='600 '+size+'px "oswald","oswaldCyr","DejaVu Sans"'
  g.textAlign='center';g.textBaseline='alphabetic';g.fillStyle=c
  g.fillText(String(s??'—'),x,y,w)
 }
 function register(x,y,r,a,c){
  disc(x,y,r,K);disc(x,y,r*.84,c)
  g.save();g.translate(x,y);g.rotate(a)
  rect(-r,-1,2*r,2,K);rect(-1,-r,2,2*r,K);disc(0,0,r*.26,W);g.restore()
 }
 if(id==='paseo'&&!d.rows?.length)return type('PASEO OFF',64,70,19,116)
 if(id==='uptime'){
  const rows=d.rows||[]
  if(!rows.length)return type('НЕТ САЙТОВ',64,70,19,116)
  const width=124/rows.length
  rows.forEach(({name,state,history=[]},i)=>{
   const x=2+width*(i+.5),c=s=>({up:G,warn:Y,down:R}[s]||M)
   const jam=state==='down',slip=state==='warn',a=q+i
   rect(x-10,1,20,124,K)
   g.save();g.translate(x,19);g.rotate(-PI/2);type(name,0,5,13,25,W);g.restore()
   const h=history.slice(-14)
   for(let j=0;j<14;j++){
    const y=38+j*5,s=h[h.length-14+j],dx=s==='down'?4:s==='warn'?-3:0
    rect(x-7+dx,y,14,4,c(s))
    if(j===13)rect(x-9,y+4,18,1,W)
   }
   const y=117+(jam?4*sin(3*a):sin(a))
   register(x+(slip?4*sin(a):0),y,10,jam?.22*sin(4*a):a,c(state))
   if(jam||slip){disc(x,y,8,c(state));type(jam?'!':'?',x,y+6,16,12)}
  })
 }else if(id==='paseo'){
  ;(d.rows||[]).slice(0,3).forEach(({name,agents:a,status},i)=>{
   const y=2+i*42,h=Array.from(name).reduce((s,c)=>s*7+c.charCodeAt(0),0)%997
   const [run,ask,done,bad]=a||[],c=!a?M:bad?R:ask?Y:run?B:done?G:W
   const u=q*(bad?4:run?min(4,run):ask?2:1)+h
   const kick=(1-cos(u))/2,lift=!a?0:bad?12*kick:run?9*kick:ask?6*kick:done?2*kick:0
   rect(2,y+16,124,23,K)
   rect(2,y,44,16,[B,Y,R,G][h%4])
   type(name,85,y+13,15,76)
   rect(5,y+1,36,6,K);rect(17,y+2,12,10+lift,K)
   rect(6,y+5+lift,34,6,c)
   if(ask||bad){
    disc(38,y+8,7,bad?R:Y);type(bad?'!':'?',38,y+13,13,7,K)
   }
   if(!a)rect(4,y+6,37,3,W)
   if(a)a.forEach((v,j)=>type(v,17+31*j,y+35,19,26,['#58ddff','#ffe354','#67ffae','#ff6256'][j]))
   else type(status||'PASEO OFF',64,y+34,16,110,W)
  })
 }else if(id==='calendar'){
  const clock=!!d.clock,c=d.stale?M:d.urgent?R:d.warning?Y:B
  const p=clock?Number(d.clock.slice(-2))/60:d.progress/100||0
  const a=d.stale?0:q*(d.urgent?3:d.warning?2:1),shift=3*(1-cos(a))
  rect(0,0,128,17,K)
  type(clock?d.date:d.live?'ДО КОНЦА':'ДО СТАРТА',57,14,14,105,W)
  type(d.stale?'×':d.urgent||d.warning?'!':'✳',118,14,15,14,c)
  const s=clock?d.clock:d.duration||'—',sz=clock?53:s.length>5?28:37,y=clock?69:55
  // The key plate stays pinned while the cyan and red plates converge.
  type(s,64-shift,y-2,sz,113,B);type(s,64+shift,y+2,sz,113,R);type(s,64,y,sz,113)
  const b=y+11
  rect(0,b-4,128,8,K);rect(0,b-4,128*p,8,c)
  register(8+112*p,b,8,a,c)
  type(d.title,64,b+23,18,121)
  type(clock?d.subtitle:d.range,64,b+39,15,119)
  if(!clock){
   rect(0,110,128,18,K)
   type(d.next?d.next.time+' '+d.next.name:'—',52,124,13,99,W)
   type(d.count,115,124,14,21,Y)
  }
 }else if(id==='host-resources'){
  type(d.name,64,15,17,68)
  const centres=[[24,29],[104,29],[64,65],[24,101],[104,101]]
  ;(d.metrics||[]).slice(0,5).forEach(([key,v],i)=>{
   const [x,y]=centres[i],r=Number.isFinite(v)?min(1,v/100):null
   const c=v>=90?R:[B,Y,M,G,'#9b69e6'][i]
   const a=q+i,drift=v>=90?4*sin(a*3):sin(a)
   disc(x,y,24,K);disc(x,y,23,W)
   if(r!==null){
    g.save();g.translate(x+drift,y);g.rotate(a*(i%2?-1:1))
    for(let j=0;j<16;j++){
     g.rotate(PI/8)
     rect(11,-1-i*.25,1+11*r,2+i*.5,c)
    }
    g.restore()
   }
   disc(x,y,15,v>=90?R:K)
   type(key,x,y-2,11,23,W);type(r===null?'—':v+(/^(G?TEMP)$/.test(key)?'°':'%'),x,y+11,13,25,W)
   if(v>=90)type('!',x+17,y-11,16,6,K)
  })
 }else{
  const e=d.entry
  rect(0,0,128,16,K)
  type(d.week?'НЕДЕЛЯ':'СЕГОДНЯ',43,13,13,83,W)
  type(!e?'API ×':d.stale?'СТАРО':'LIVE',105,13,12,42,!e||d.stale?Y:'#72ffb9')
  if(!e)return type('НЕТ СВЯЗИ',64,77,24,110)
  for(const [i,n,prev,c] of [[0,e.created,e.previousCreated,B],[1,e.merged,e.previousMerged,R]]){
   const x=32+64*i,u=q*min(4,1+Math.floor(n/5))
   type(i?'ВЛИТО':'СОЗДАНО',x,32,14,60)
   const r=10+min(19,Math.sqrt(n)*4)
   register(x,63,r,n?u*(i?-1:1):0,c)
   rect(x-25,48,50,31,K);type(n,x,75,30,47,W)
   type(prev==null?'—':n===prev?'=':n>prev?'+'+(n-prev):n-prev,x,107,17,60)
   for(let j=0;j<min(16,n);j++){
    const z=(j+t)%min(n,16)/min(n,16)
    rect(i?117-58*z:58*z,111+i*6,10,9,c)
   }
  }
  register(64,117,10,q,e.created&&e.merged?Y:W)
 }
}
module.exports={paint}
