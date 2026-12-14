// Бестиарий на полях. Координаты миниатюр отсчитываются от опоры.
const {brushes}=require('../sunbreak/cast');
const {calendarDuration}=require('../../dashboard/duration');
const {sin,cos,PI,min,max}=Math;
const ink='#20171a', red='#ae1722', gold='#c99129', cream='#fff4ce', green='#14704d';
const clamp=x=>min(1,max(0,x));

module.exports=function grimoire(g,id,d,t){
 const q=2*PI*(t%1);
 g.save();
 const {oval,line,poly}=brushes(g);
 function at(x,y,r,s,draw){g.save();g.translate(x,y);g.rotate(r);g.scale(s,s);draw();g.restore()}
 function word(s,x,y,size,c=ink,w=120,italic=false){
  g.font=`${italic?'italic ':''}bold ${size}px "DejaVu Serif", Georgia, serif`;
  g.fillStyle=c;g.textAlign='center';g.textBaseline='alphabetic';
  g.fillText(String(s??''),x,y+Math.round(size*.35),w);
 }
 function curve(c,w,x,y,...p){
  g.beginPath();g.moveTo(x,y);
  for(let i=0;i<p.length;i+=6)g.bezierCurveTo(...p.slice(i,i+6));
  g.strokeStyle=c;g.lineWidth=w;g.stroke();
 }
 function star(x,y,r,c=red){poly(c,0,x,y-r,x+r*.23,y-r*.22,x+r*.78,y,x+r*.23,y+r*.22,x,y+r,x-r*.23,y+r*.22,x-r*.78,y,x-r*.23,y-r*.22)}
 function leaf(x,y,r,s,c){at(x,y,r,s,()=>{
  g.beginPath();g.moveTo(0,0);g.bezierCurveTo(-7,-5,-1,-10,2,-13);g.quadraticCurveTo(6,-3,0,0);g.fillStyle=c;g.fill();
  line(cream,.8,0,-1,1,-9);
 })}
 const page=g.createRadialGradient(57,56,22,62,62,91);
 page.addColorStop(0,'#fff8df');page.addColorStop(.76,'#fae7bc');page.addColorStop(1,'#d7ad71');
 g.fillStyle=page;g.fillRect(0,0,128,128);
 for(let i=1;i<510;i++){
  g.fillStyle=i%3?'#71340916':'#fffffb80';
  g.fillRect(64+64*sin(i*67),64+64*sin(i*i*13),1+i%4,.65);
 }
 for(const x of [2,126]){
  line('#ae522b88',.7,x,0,x,128);
  for(const y of [5,123])star(x,y,5);
 }
 function quill(x,y,r,s){at(x,y,r,s,()=>{
  poly(ink,0,0,0,-2,-10,-8,-16,-4,-15,-9,-21,-8,-31,-4,-27,-7,-34,1,-50,7,-39,8,-30,4,-25,8,-27,6,-18,1,-10);
  for(let j=0;j<5;j++)line(j<2?red:gold,1.3,0,-13-j*5,5,-18-j*5);
  curve(cream,1,0,-5,-3,-23,0,-37,1,-46);line(red,2,-2,-8,2,-8);
 })}
 function notice(s){quill(57,50,.55+.23*sin(q),.9);word(s||'Нет данных',64,65,17,red,117,true);star(64,91,7+2*cos(q),gold)}

 function vine(){
  if(!d.rows?.length)return notice('Нет сайтов');
  const colors={up:green,warn:'#dc9400',down:'#d11d29'};
  const rows=d.rows.slice(0,5),step=126/rows.length;
  rows.forEach(({name,state,history=[]},i)=>{
   const y=step*(i+.5)+7,a=q+i*1.7,bad=state==='down',c=colors[state]||'#817970';
   word(name,54,y-12,15,bad?red:ink,74,true);
   // Current seal is separate from the fourteen leaves.
   for(let j=0;j<6;j++)oval(10+4*cos(j*PI/3),y-11+4*sin(j*PI/3),2.8,2.8,c);
   oval(10,y-11,3.8,3.8,ink);word(bad?'×':state==='warn'?'!':state==='up'?'•':'?',10,y-11,10,cream,7);
   const wave=j=>y+1.5*sin(j*.66-a);
   for(let j=0;j<14;j++){
    const x=8+j*8.55,h=history[history.length-14+j];
    if(j)line(ink,1,x-8.55,wave(j-1),x,wave(j));
    leaf(x-2,wave(j)+2,.62+.24*sin(j-a),.62,colors[h]||'#938b82');
   }
   // A little bookworm arches, then pulls its tail up to the head.
   const x=104+7*sin(a),lift=bad?5:state==='warn'?3:1;
   for(let k=5;k>=0;k--)oval(x+k*(2.5+.7*cos(4*a)),y-8-sin(k*.63)*(3+3*sin(4*a)),3,3,k%2?red:ink);
   const h=y-10-lift*(1+sin(a*3));
   line(ink,1,x,h,x-4,h-5);oval(x-4,h-5,1.4,1.4,red);oval(x,h,5,4,ink);oval(x-2,h-1,1.3,1.3,cream);
   if(bad)word('!',x-8,y-13,15,red,6);
  });
 }

 function bestiary(){
  if(!d.rows?.length)return notice('PASEO OFF');
  const rows=d.rows.slice(0,3);
  rows.forEach(({name,agents:v,status},i)=>{
   const hash=Array.from(String(name)).reduce((h,c)=>(31*h+c.charCodeAt(0))>>>0,0);
   const kind=hash%22%3,y=64+(i-(rows.length-1)/2)*42,a=q+hash%17;
   const alarm=!!v?.[3],work=!alarm&&!!v?.[0],ask=!alarm&&!!v?.[1],sleep=v&&!alarm&&!work&&!ask;
   const beat=sin(a*(3+min(4,v?.[0]||0))),jump=alarm?10*max(0,sin(3*a)):ask&&!work?5+4*sin(2*a):0;
   word(name,83,y-11,16,ink,76,true);
   for(const x of [47,120])star(x,y-11,4,gold);
   if(!v){word(status||'PASEO OFF',82,y+8,13,red,82);oval(20,y,10,10,'#857265');oval(20,y,8,8,cream);line(red,2,10,y+10,30,y-10);return}
   v.forEach((n,j)=>word(n,50+j*21.6,y+8,20,['#0075ab','#ac7100',green,red][j],20));
   const x=15+(work&&kind===2?3*sin(a*2):0),base=y+14-jump;
   curve(red,1,5,y+16,16,y+19,30,y+14,38,y+16);
   at(x,base,0,1,()=>{
    if(sleep)g.scale(1.08,.67+.05*sin(2*a));
    else g.scale(.94,.97-jump*.024);
    const nod=work?3*beat:sin(a),head=-16+nod;
    curve(ink,2,-3,-4,-16,-2,-12,-15+nod,-8,-10);
    oval(0,-7,9,8,ink);oval(2,-7,4,5,cream);
    at(1,head,ask?.22*sin(3*a):0,1,()=>{
     if(kind===0)for(const k of [-1,1])leaf(k*3,-4,k*.42+.25*sin(2*a),.92,ink);
     if(kind===1)poly(gold,0,6,-3,15,1,6,3);
     if(kind===2)for(const k of [-1,1])curve(red,3,k*5,-3,k*10,-7,k*10,-10,k*7,-12);
     oval(0,0,9,8,ink);
     for(const k of [-2,5]){
      if(sleep)line(cream,1,k-2,1,k,2,k+2,1);
      else {oval(k,0,2.6,3,cream);oval(k+1,0,1.3,2,ink)}
     }
     if(alarm)oval(2,5,3,2+sin(3*a),red);
     else poly(red,0,0,4,4,4,2,6);
    });
    line(red,2,-7,-11,6,-10);leaf(-6,-11,-1.7+.3*sin(3*a),.58,red);
    if(work){
     if(kind===0)quill(13+3*sin(a*2),1+beat,.17+.14*beat,.58);
     if(kind===1){ // raven pecks type into an open folio
      poly(red,0,6,-6,13,-4,21,-8,20,-1,13,1,6,-1);line(cream,1,13,-4,13,0);
      line(ink,3,6,head+3,14,-9+4*beat);
     }
     if(kind===2)for(let k=0;k<3;k++)star(14+5*cos(a*3+k*2.094),-14+9*sin(a*3+k*2.094),3,k?red:gold);
    }
    for(const k of [-1,1])line(ink,3,k*6,-8,k*10,alarm?-16+5*k*sin(a*6):ask&&!work?-18+4*k*beat:work?-7+k*4*beat:-4);
   });
   if(alarm||ask){oval(33,y-11,6,8,alarm?red:'#ffc22d');word(alarm?'!':'?',33,y-11,14,alarm?cream:ink,10)}
   if(sleep)word('z',29+3*sin(a),y-8+4*cos(a),14,red,10,true);
  });
 }

 function hours(){
  const c=d.urgent?red:d.warning?'#a46200':ink;
  word(d.clock?d.date:d.live?'До конца':'До начала',64,9,15,red,100,true);
  if(d.stale)word('!',119,10,19,red,9);
  const time=d.clock||calendarDuration(d.minutes);
  word(time,64,33,d.clock?37:30,c,115);
  const p=d.clock?1:clamp((d.progress||0)/100),u=(1-cos(q))*.5;
  const end=10+108*p,x=10+(end-10)*u;
  const flourish=z=>73+4*sin(z*.21)+2*sin(z*.42);
  for(let j=10;j<x;j++)line(red,1.6,j,flourish(j),min(j+1,x),flourish(min(j+1,x)));
  quill(x,flourish(x),.98*cos(q),.43+.22*cos(q)**2);
  for(let j=16;j<x;j+=16)leaf(j,flourish(j),-.7,.55*clamp((x-j)/7),ink);
  if(!d.clock){line('#be9960',1,10,82,118,82);line(red,2,10,82,end,82);star(end,82,5)}
  word(d.title,64,d.clock?92:93,17,ink,119,true);
  word(d.clock?d.subtitle:d.range,64,d.clock?111:107,14,red,117);
  if(!d.clock){word(d.next?.time||'—',21,120,12,ink,36);word(d.next?.name,74,120,12,ink,66,true);word(d.count,117,120,12,red,15)}
 }

 function garden(){
  word(d.name,64,10,18,red,103,true);
  if(!d.metrics?.length)return notice(d.status);
  d.metrics.slice(0,5).forEach(([key,v],i)=>{
   const x=i<3?23+i*41:43+(i-3)*42,base=i<3?44:98;
   const a=q+i*2,h=clamp(v/100),critical=v>=90,c=critical?red:ink;
   const bloom=(.32+.68*h)*(.82+.18*cos(a*2)),y=base-3-13*h-3*h*sin(a),dx=5*sin(a);
   curve(c,1.7,x,base,x-8,base-6,x+dx+4,y+6,x+dx,y);
   for(const k of [-1,1])leaf(x,base,k*(1.15+.22*sin(a)),.52+h*.42,c);
   if(v!=null){
    for(let k=0;k<7;k++)leaf(x+dx,y,k*2*PI/7+.3*sin(a),bloom*.84,critical?red:k%2?ink:'#ba482c');
    oval(x+dx,y,3,3,gold);oval(x+dx,y,1.6,1.6,ink);
   }
   if(critical)word('!',x+14,y,16,red,7);
   word(key,x,base+7,12,c,38);word(v==null?'—':v+(/TEMP$/i.test(key)?'°':'%'),x,base+21,17,c,37);
  });
  for(const k of [-1,1])at(64+k*51,106+7*sin(q+k),.3*k,1,()=>{
   curve(red,1,0,0,k*12,12,-k*11,14,0,20);
   for(const side of [-1,1])leaf(0,0,side*(.7+.43*cos(q*4)),.86,ink);
   oval(0,0,2,4,red);
  });
 }

 function ravens(){
  word(d.week?'Неделя':'Сегодня',64,11,18,ink,92,true);
  star(117,11,7,d.stale||!d.entry?red:green);
  if(d.stale)word('!',107,10,16,red,7);
  if(!d.entry)return notice(d.message);
  const e=d.entry;
  [[e.created,e.previousCreated],[e.merged,e.previousMerged]].forEach(([v,prev],i)=>{
   const x=33+62*i,k=i?-1:1,c=i?red:ink,a=q+i*PI;
   const delta=v==null||prev==null?null:v-prev,h=clamp(v/(d.week?50:10));
   const lift=h*(1-cos(a))/2,y=57-16*lift;
   at(x+3*k*lift,y,0,.92,()=>{
    g.scale(k,1);
    for(let j=0;j<3;j++)leaf(-7,1,-2.1+j*.28,1.45,c);
    oval(0,0,14,8,c,0,-.25);
    const peck=(1-h)*max(0,sin(a*2))**3;
    at(6,-2,.85*peck-.12*cos(a),1,()=>{
     oval(4,-5,8,8,c);
     poly(gold,0,10,-8,20,-4,10,-2);oval(6,-7,2.7,2.7,cream);oval(7,-7,1.4,1.4,ink);
     if(v)star(16,3,4+h*4,delta<0?red:gold);
    });
    for(let j=0;j<6;j++)leaf(1,-2,-1.35+j*.21+(.13+.72*lift)*sin(a*5),.8+(5-j)*.12+h*.34,c);
    for(let j=0;j<2;j++)line(gold,1.4,2+j*4,6,j*4-4*lift,11,j*4+4-4*lift,11);
   });
   curve(c,1.6,x-27,70,x-15,65,x+19,74,x+27,67);
   word(v??'—',x,83,26,c,55);word(i?'Влито':'Создано',x,101,13,ink,58,true);
   word(delta==null?'—':delta>0?'+'+delta:delta||'=',x,117,17,delta<0?red:green,54);
  });
 }
 ({uptime:vine,paseo:bestiary,calendar:hours,'host-resources':garden,'github-activity':ravens})[id]();
 g.restore();
};
