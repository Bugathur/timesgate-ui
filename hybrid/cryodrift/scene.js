// Europa, borehole 9. Coordinates in the local frame of each pressure vessel.
module.exports.paint=function(g,id,d,t){
 const ink='#020d26',white='#efffff',blue='#6beaff',gold='#ffd651',green='#50ffab',red='#ff5355',grey='#96acc4',orange='#ff771a';
 const {sin,cos,PI}=Math,A=t*2*PI,wave=(p=A)=>(1-cos(p))/2,clip=v=>Math.max(0,Math.min(1,v));
 function stops(z,...colors){colors.forEach((c,i)=>z.addColorStop(i/(colors.length-1),c));return z}
 const grad=(x,y,u,v,...c)=>stops(g.createLinearGradient(x,y,u,v),...c);
 function box(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h)}
 function oval(x,y,r,h,c){g.fillStyle=c;g.beginPath();g.ellipse(x,y,r,h,0,0,2*PI);g.fill()}
 function glow(x,y,r,c){oval(x,y,r,r,stops(g.createRadialGradient(x,y,0,x,y,r),c,c+'00'))}
 function path(p){g.beginPath();g.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1])}
 function poly(c,...p){path(p);g.fillStyle=c;g.fill()}
 function line(c,w,...p){path(p);g.strokeStyle=c;g.lineWidth=w;g.stroke()}
 function text(s,x,y,size,c=white,width=122){
  if(s==null)return;
  g.save();g.translate(x,y);g.font=`bold ${size}px DejaVu Sans, sans-serif`;g.textAlign='center';g.textBaseline='middle';
  s=String(s);while(s.length>4&&g.measureText(s).width>width*1.52)s=s.slice(0,-2)+'…';
  g.scale(Math.min(1,width/Math.max(1,g.measureText(s).width)),1);g.lineWidth=size>20?4:2.6;g.strokeStyle=ink;g.strokeText(s,0,0);
  g.fillStyle=size>20?grad(0,-size*.4,0,size*.4,white,white,c):c;g.fillText(s,0,0);g.restore()
 }
 function crystal(x,y,w,h,c=blue){
  g.save();g.translate(x,y);g.scale(w,h);
  poly(grad(0,0,0,1,c,'#107fbdad','#06246091'),0,.16,.66,0,1,.13,.92,1,.08,1);
  poly('#ffffff70',0,.16,.66,0,.32,.71);poly('#0023607a',.66,0,1,.13,.92,1,.55,.49);
  poly('#afffff68',.08,1,.52,.52,.95,.32,.56,.63);poly(c,.66,0,.55,.49,.59,.22);
  poly(white,0,.16,.66,0,1,.13,.64,.055,.06,.22);
  poly('#dfffffb0',.14,.28,.44,.22,.28,.27,.25,.38);g.restore()
 }
 function chips(x,y,p,c=blue){for(let j=0;j<8;j++){
  let u=x+sin(j*7)*p*13,v=y-(8+j*2)*p+13*p*p,r=2.7-p;
  poly(j%2?white:c,u-r,v,u+r,v-r,u,v+r*1.5)
 }}
 function sub(x,y,s,angle,n=0,mode='scan',p=A){
  const off=mode==='off',alert=mode==='alarm',work=mode==='work',sleep=mode==='sleep',q=mode==='?',k=wave(p),lamp=alert?red:q?gold:blue;
  g.save();g.translate(x,y);g.rotate(angle);g.scale(s,s);
  if(!off&&!sleep){
   poly(grad(14,0,80,0,lamp+'c0',lamp+'00'),14,-2,81,-19-10*k,81,12+12*k,14,3);
   for(let j=0;j<6;j++)oval(-22-j*3+sin(p+j),-j*1.6+3*cos(p+j),1.2,.9,blue+'ac')
  }
  line('#6c99b1',2,-12,6,-14,13,12,13,14,11);line(ink,3,-7,-6,-7,-15,2,-15);
  box(-20,-6,9,12,ink);box(-21,-5,4,10,grey);box(-24,-2,4,4,ink);oval(-24,0,1.3,off?6:2+6*k,blue);
  oval(0,0,19,12,ink);oval(0,-.5,18,10.5,grad(0,-11,0,10,white,off?grey:'#ffac29',off?'#566586':'#ff5804','#651f29'));
  box(-12,-8,3,16,ink);box(-9,-8,1,16,white);box(-5,-6,5,2,white);
  for(let i=0;i<3;i++)box(-6+i*2,2,1,4,ink);
  oval(10,-1,10,10,ink);oval(10,-1,8.5,8.5,'#91bbcb');oval(10,-1,7.3,7.3,grad(6,-7,14,6,blue,ink,'#09639c'));
  if(off||sleep)oval(10,-1,7,7,off?grey:orange);
  line(off||sleep?ink:white,2,5,-2,9,sleep?0:-6,13,-4);
  if(!off&&!sleep){glow(18,3,8,lamp);oval(18,3,2,2,white)}
  box(-6,-12,8,3,ink);box(-5,-13,6,3,[white,gold,green,blue][n%4]);
  if(alert||q){glow(2,-16,11+8*k,lamp);oval(2,-16,4,4,lamp);for(let i=-1;i<=1;i++)line(lamp,2,2+6*i,-21,2+(9+k*5)*i,-24-5*k)}
  if(work){line(ink,5,1,9,17,14,26+k*8,6);line(gold,2,1,9,17,14,26+k*8,6);oval(17,14,3,3,grey)}
  g.restore()
 }
 function notice(s){sub(55,51,1.6,.24,0,'off');text(s||'НЕТ ДАННЫХ',64,95,16,grey)}
 function water(){
  g.globalAlpha=.38;box(0,0,128,128,grad(0,0,28,128,'#1479ad','#053363',ink,'#03254e'));g.globalAlpha=1;
  for(let i=0;i<17;i++){
   let x=i*13-13;poly(grad(x,0,x,110,'#72ffff46','#19aafa00'),x,0,x+3+i%6,0,x-39,127,x-66,127);
   crystal(x-36,128-(i*29%45),19,54,'#247ab1');crystal(x,-12,15,19+i*17%22)
  }
  for(let i=0;i<110;i++){
   const drift=id==='github-activity'||id==='host-resources'?0:1;
   box(i*71%128+drift*sin(A+i)*2,(i*47%128)+drift*3*cos(A+i),i%4?1:1.6,1,'#a9ffff77');
  }
 }
 function paseo(){
  if(!d.rows?.length)return notice('PASEO OFF');
  const h=128/Math.min(3,d.rows.length);
  d.rows.slice(0,3).forEach(({name,agents:a,status},i)=>{
   let n=0;for(const ch of name||'')n=(n*31+ch.charCodeAt(0))%997;
   const off=!a||/offline|paseo off/i.test(status||''),mode=off?'off':a[3]?'alarm':a[0]?'work':a[1]?'?':a[2]?'sleep':'idle';
   const y=h*(i+.5),p=A+n,k=wave(p),run=mode==='work',bad=mode==='alarm',q=mode==='?',sleep=mode==='sleep';
   const x=run?13+11*k:20+(off?0:3*sin(p)),v=y+(bad?6-12*k:q?4-9*k:sleep||off?6:3*sin(p));
   crystal(-3,y+13,45,11);crystal(36,y-14,10,39,off?grey:blue);
   if(run&&k>.56)chips(40,y+3,(k-.56)*2);
   sub(x,v,.72,bad?-.55*sin(p*2):q?-.45*k:run?.23*sin(p):off?.36:.07,n,mode,p);
   if(bad||q||(!off&&a[1]))text(bad?'!':'?',38,y-10,16,bad?red:gold,10);
   if(sleep)text('z',31,y-8-k*4,11);if(off)line(red,2,8,y+13,32,y-7);
   text(name,85,y-10,13,white,79);
   if(off)text(status||'PASEO OFF',86,y+7,13,grey,79);
   else [blue,gold,green,red].forEach((c,j)=>text(a[j]??'–',55+j*20.5,y+7,17,c,17.5))
  })
 }
 function uptime(){
  if(!d.rows?.length)return notice(d.status);
  const color=s=>({up:green,warn:gold,down:red}[s]||grey);
  d.rows.slice(0,5).forEach(({name,state,history},i)=>{
   const y=5+i*21,p=wave(A+i),broken=state==='down',c=color(state);
   line('#adffff',1,0,y+3,126,y+3);
   const a=(history||[]).slice(-14);
   for(let j=0;j<14;j++){
    let s=a[j+a.length-14],x=44+j*5.1,h=s==='down'?5:s==='warn'?8:s==='up'?11+3*sin(j+i+A):4;
    crystal(x,y+2,5,h,color(s));box(x,y+4,4,Math.min(h-1,6),color(s));
    if(s==='down')oval(x+2,y+9+p*6,1.6,2,red)
   }
   text(name,21,y+8,11,white,41);const v=y+7+(broken?8*p:state==='warn'?3*p:0);
   glow(121,v,8,c);poly(c,121,v-7,127,v,121,v+7,115,v);if(broken)line(ink,2,117,v,122,v-2,121,v+2,126,v)
  });
  let j=d.rows.findIndex(r=>r.state==='down');if(j<0)j=d.rows.findIndex(r=>r.state==='warn');
  const x=24+(j<0?75:33)*wave(),y=116+2*sin(A);
  poly(grad(0,115,0,12,'#cfffff91','#6affff21'),x+6,y,j<0?x+5:109,j<0?66:j*21+12,j<0?x+42:128,j<0?66:j*21+12);
  sub(x,y,.76,-.28)
 }
 function resources(){
  if(!d.metrics?.length)return notice(d.status);
  const slots=[[20,24],[108,24],[19,75],[109,75],[64,105]],metrics=d.metrics.slice(0,5);
  // The fifth floe rises from below. Keep the centre clear for the pressure sphere.
  oval(64,58,66,61,stops(g.createRadialGradient(64,58,8,64,58,63),'#087ba2',ink,'#043669ac'));
  let dx=0,dy=0;
  metrics.forEach(([,v],i)=>{
   const [x,y]=slots[i],a=Math.atan2(y-58,x-64),load=clip(v/100),hot=v>=90;
   const k=wave(A-i*2),hit=hot?Math.round(k**9*6)/6:0,r=48-26*load+(hot?Math.round(6*hit)-3:Math.round(-5*k)),w=9+load*12;
   dx-=hit*cos(a)*4;dy-=hit*sin(a)*4;
   g.save();g.translate(64,58);g.rotate(a+PI/2);
   if(v!=null){
    poly(grad(0,-r,0,-77,hot?red:white,'#3ebde9','#053875'),0,-r,-w,-r-17,-w-8,-85,w+9,-85,w,-r-23);
    poly('#073463a8',0,-r,4,-r-18,w+6,-76,w,-r-23);
    poly('#caffff9c',0,-r,-w,-r-17,-w+4,-r-34);
    line(white,1,-w,-r-17,0,-r,w,-r-23);
    crystal(-w,-76,w,69-r);crystal(3,-81,w,66-r);
    if(hot){
     glow(0,-r-7,16,red);line(ink,2+hit*3,-12,-r-13,1,-r-9,-2,-r-16,14,-r-19);
     line(red,1,-12,-r-14,1,-r-10,-2,-r-17,14,-r-20);
     if(hit>.05)chips(0,-r,hit,red)
    }
   }
   g.restore()
  });
  g.save();g.translate(64+Math.round(dx),58+Math.round(dy+3*sin(A)));g.rotate(.025*Math.round(5*sin(A)));
  for(const s of [-1,1]){
   poly(grad(0,5,0,45,'#adffffbb','#6efaff00'),s*15,4,s*43,46,s*19,46);
   oval(s*16,0,7,10,ink);oval(s*16,-1,5,8,orange);oval(s*18,3,3,3,white);
   glow(s*18,3,9,blue)
  }
  oval(0,0,18,19,ink);oval(0,0,16,18,grad(0,-18,0,17,white,'#ffb820',orange,'#a02a10'));
  oval(0,-1,13,13,ink);oval(0,-1,10,10,grad(-6,-9,4,9,white,'#16b6eb',ink,'#094273'));
  for(let j=0;j<8;j++)oval(11.6*cos(j*PI/4),11.6*sin(j*PI/4)-1,.85,.85,grey);
  line(white,2,-7,-4,-4,-8,0,-9);box(-5,13,10,2,ink);g.restore();
  text(d.name,64,8,14);
  metrics.forEach(([key,v],i)=>{
   const [x,y]=slots[i],c=v==null?grey:v>=90?red:blue;
   text(key,x,y-6,11,c,37);
   text(v==null?'–':v+(/temp|°/i.test(key)?'°':'%'),x,y+8,17,v>=90?red:white,38)
  })
 }
 function calendar(){
  const clock=!!d.clock,c=d.stale?grey:d.urgent?red:d.warning?gold:blue;
  if(!clock&&d.minutes==null)return notice(d.title);
  const p=A*(d.urgent?3:d.warning?2:1),k=wave(p);
  g.save();g.translate(92,59);g.rotate(-.27);oval(0,0,36,36,grad(-30,-20,20,28,'#fffada','#eb894e','#481e48',ink));g.clip();
  for(let i=0;i<29;i++)line(i%2?'#ffdab650':'#7e293a78',1+i%4,-40,i*2-30,4,i*2-28,40,i*2-32);
  oval(8,10,10,4,'#ffb875');oval(8,10,8,3,'#ac3929');g.restore();
  for(let i=0;i<9;i++)crystal(i*17-6,72+9*sin(i),25,44);
  const x=clock?21+43*k:14+98*clip((d.progress||0)/100),y=clock?69:56;
  if(!clock){line(ink,5,9,76,119,76);line(c,3,9,76,x,76);oval(x,76,3,3,white)}
  if(d.urgent||d.warning)chips(x,y+10,k,c);
  sub(x,y+4*sin(p),clock?1.18:.82,-.18*cos(p),1,d.stale?'off':d.urgent?'alarm':'scan',p);
  text(d.stale?'! '+(clock?d.date:d.live?'ДО КОНЦА':'ДО НАЧАЛА')+' • УСТАРЕЛО':clock?d.date:d.live?'ДО КОНЦА':'ДО НАЧАЛА',64,7,12,d.stale?gold:c);
  text(clock?d.clock:d.duration,64,clock?34:28,clock?39:28,c,120);
  box(0,clock?93:80,128,48,'#010d27e6');text(d.title,64,clock?102:88,15);text(clock?d.subtitle:d.range,64,clock?119:102,13,c);
  if(!clock){text(d.next?.time||'—',19,119,12,gold,35);text(d.next?.name,71,119,12,white,65);text('+'+(d.count??'–'),116,119,12,c,21)}
 }
 function github(){
  if(!d.entry||d.error)return notice(d.status||'API OFF');
  text(d.week?'НЕДЕЛЯ':'ДЕНЬ',32,8,13,white,60);text(d.stale?'УСТАРЕЛО':'PR • LIVE',95,8,11,d.stale?gold:green,61);
  const e=d.entry,scale=v=>v?clip(Math.log2(v+1)/7):0;
  const ease=(start,end)=>wave(PI*clip((t-start)/(end-start)));
  const pull=ease(.09,.24),drop=ease(.27,.49),push=ease(.5,.63),rise=ease(.73,.98);
  const cargo=e.created||e.merged,travel=pull-push;
  const x=cargo?82+21*travel+5*(push-rise):96+5*sin(A),y=cargo?44+59*(drop-rise):69+4*cos(A);
  ;[e.created,e.merged].forEach((v,i)=>{
   const h=i?103:44,c=i?green:blue,r=scale(v);
   for(let j=0;j<5;j++)crystal(j*10-8,h+4-5*sin(j),16,21,c);
   if(v){
    const join=i?push-ease(.75,.95):1-pull+rise;
    crystal(39,h-10,10+6*r,26,c);
    for(let j=0;j<Math.ceil(r*6);j++)crystal(45+j*2,h+6-join*12+j,6,9+12*join,c);
    if(i&&join>0){glow(53,h,15*join,green);crystal(48,h-8*join,16*join,19*join,green)}
    if(!i&&pull>0&&pull<1)chips(55,h+4,pull,c);
   }
   text(i?'ВЛИТО':'СОЗДАНО',26,h-18,11,c,51);text(v??'–',24,h+2,26,c,44);
  });
  const lift=e.created?1:ease(.28,.42),release=e.merged?ease(.6,.68):ease(.43,.5);
  const size=lift-release+(e.created?ease(.9,.99):0);
  if(cargo&&size>0){
   const r=6+6*(scale(e.created)*(1-drop)+scale(e.merged)*drop),u=x-26;
   line(gold,2,x-10,y+6,u+6,y+7,u,y+4);
   crystal(u-r*size*.7,y-r*size,r*size*1.4,r*size*2,blue)
  }
  g.save();g.translate(Math.round(x),Math.round(y));g.scale(-1,1);
  sub(0,0,.92,0,1,'scan',A);g.restore();
  // Keep the previous period legible even as the lift crosses the lower shelf.
  ;[e.created,e.merged].forEach((v,i)=>{
   const b=i?e.previousMerged:e.previousCreated,cmp=v==null||b==null?'–':v>b?'↑':v<b?'↓':'=';
   text(cmp+' '+(b??'–'),i?75:89,i?84:25,15,cmp==='↑'?green:cmp==='↓'?gold:white,45)
  })
 }
 g.save();g.lineJoin='round';try{water();({paseo,calendar,uptime,'github-activity':github,'host-resources':resources})[id]()}finally{g.restore()}
}
