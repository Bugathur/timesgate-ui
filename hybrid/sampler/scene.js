// Counted linen. Each bit is one pair of strands; the return stitch lies on top.
const digits=[
 [28,62,99,99,99,99,99,99,99,62,28],
 [12,28,60,108,12,12,12,12,12,63,63],
 [62,127,99,3,7,14,28,56,112,127,127],
 [126,127,3,6,28,30,7,3,99,127,62],
 [6,14,30,54,102,102,127,127,6,6,15],
 [127,127,96,96,126,127,3,3,99,127,62],
 [14,30,48,96,126,127,99,99,99,62,28],
 [127,127,99,6,6,12,12,24,24,24,60],
 [62,127,99,99,54,28,54,99,99,127,62],
 [28,62,99,99,99,127,63,3,6,60,56]
];
const red='#b30d26',wine='#760f27',ink='#222239',gold='#de8511',leaf='#075c50',flax='#fff3d4',grey='#787579';
const {sin,cos,min,max,round,PI}=Math;
const wave=a=>.5-.5*cos(a), clamp=x=>max(0,min(1,x));
const seed=name=>Array.from(String(name)).reduce((h,c)=>(31*h+c.codePointAt(0))>>>0,0);

function paint(g,id,d,t){
 const q=t*2*PI;
 g.save();g.lineJoin=g.lineCap='round';
 function line(c,w,...pts){
  g.beginPath();for(let i=0;i<pts.length;i+=2)g.lineTo(pts[i],pts[i+1]);
  g.strokeStyle=c;g.lineWidth=w;g.stroke();
 }
 function text(str,x,y,size,c,width){
  g.font=`600 ${size}px "oswald","oswaldCyr","DejaVu Sans"`;
  g.textAlign='center';g.textBaseline='alphabetic';g.fillStyle=c;
  let s=String(str??'');
  if(g.measureText(s).width>width*1.35){
   s=s.slice(0,32);while(s.length&&g.measureText(s+'…').width>width*1.29)s=s.slice(0,-1);s+='…';
  }
  g.fillText(s,x,round(y+g.measureText('H0').actualBoundingBoxAscent*.5),width);
 }
 function cross(x,y,u,c){
  const a=u*.35;
  line(c,u*.54,x-a,y-a,x+a,y+a);
  line(c,u*.54,x-a,y+a,x+a,y-a);
  if(u>=3)line('#fff2cd59',.6,x-a,y+a-.55,x+a,y-a-.55);
 }
 function diamond(x,y,u,n,c,core){
  for(let i=-n;i<=n;i++)for(let j=-n;j<=n;j++){
   const k=Math.abs(i)+Math.abs(j);
   if(k===n||k<n&&core)cross(x+i*u,y+j*u,u,k===n?c:core);
  }
 }
 function hem(y,x=4,end=125,c=red){
  for(;x<end;x+=4)cross(x,y,3,x%8===0?c:wine);
 }
 function pull(x,y,a,b,c,slack){
  g.beginPath();g.moveTo(x,y);g.bezierCurveTo(x,y+slack,a-8,b+slack,a,b);
  g.strokeStyle=c;g.lineWidth=1.45;g.stroke();
  line(ink,2,a,b,a+11,b-8);line('#fffefa',.75,a,b-.5,a+10,b-8);
  line(ink,2.7,a,b,a+1,b-.7);line(flax,.8,a,b,a+1,b-.7);
 }
 function number(value,x,y,u,c,limit=120){
  const s=String(value),w=[...s].reduce((a,b)=>a+(b===':'?4:8),-1);
  g.save();g.translate(x,y);g.scale(min(1,limit/(u*w)),1);
  let dx=(1-w)*u/2;
  for(const char of s){
   if(char===':'){
    for(const dy of [-2.5,2.5])diamond(dx+u,dy*u,u*.92,1,wine,red);
    dx+=4*u;continue;
   }
   digits[char]?.forEach((bits,i)=>{
    for(let j=0;j<7;j++)if(bits&(64>>j))cross(dx+j*u,(i-5)*u,u,c===red&&i===10?wine:c);
   });dx+=8*u;
  }
  g.restore();
 }
 // Feet stay pegged to the cloth. Tail feathers fan out before the wing lifts.
 function bird(x,y,u,face,lift,nod,trim,sleep=false,away=false){
  g.save();g.translate(x,y);g.scale(face*u,u);
  const body=away?grey:red,edge=away?grey:wine;
  function run(a,b,row,c){for(let i=a;i<=b;i++)cross(i,row,1,c)}
  for(const foot of [-2,1]){line(edge,.72,foot,-3,foot,0,foot+1,0)}
  for(let i=0;i<9;i++){
   const h=-4-round(i*(.24+.73*lift));
   for(let j=0;j<3;j++)cross(-4-i,h+2*j-3,1,j===1?trim:body);
   if(i%3===2)cross(-4-i,h-4,1,edge);
  }
  [[-6,4],[-5,5],[-5,5],[-4,5],[-3,4],[-2,3]].forEach(([a,b],i)=>run(a,b,i-7,i===5?edge:body));
  g.save();g.translate(4,-6);g.rotate(nod*.83);
  for(let i=0;i<6;i++)run(-2,i===0?1:2,-5+i,body);
  run(-1,1,-6,edge);cross(-2,-7,1,trim);cross(0,-7,1,trim);
  run(3,4,-3,ink);cross(5,-3,1,gold);
  if(sleep)line(ink,.7,0,-3,1,-3);else{cross(1,-4,1.55,flax);cross(1,-4,.79,ink)}
  g.restore();
  g.save();g.translate(1,-4);g.rotate(lift*.84);
  for(let i=0;i<8;i++){
   const h=-round(i*.48);cross(-i,h-2,1,edge);cross(-i,h-1,1,trim);cross(-i,h,1,i%2?edge:flax);
  }
  g.restore();g.restore();
 }
 // Eight ray rosette. Outer stitches come undone first, exposing the heart.
 function bloom(x,y,u,r,c,phase){
  const petals=round(r*(.69+.31*wave(phase)));
  for(let a=0;a<8;a++){
   const dx=round(cos(a*PI/4)),dy=round(sin(a*PI/4));
   for(let i=1;i<=petals;i++){
    const k=dx&&dy?Math.ceil(i*.75):i;
    cross(x+dx*k*u,y+dy*k*u,u,c);
    if(i>2&&i<petals)for(const side of [-1,1])cross(x+(dx*k+dy*side)*u,y+(dy*k-dx*side)*u,u,c);
   }
  }
  diamond(x,y,u,1,c,gold);
 }
 function notice(s){
  bird(61,56,3,1,wave(q),.45,grey,false,true);
  text(s||'НЕТ ДАННЫХ',64,78,17,ink,117);hem(99);
 }
 function calendar(){
  const clock=!!d.clock, accent=d.urgent?red:d.warning?'#b45b00':ink;
  if(!clock&&!d.duration)return notice(d.status);
  if(!clock&&d.duration==='—')return notice(d.title);
  function title(y){
   const s=String(d.title||'');
   if(s.length<19)return text(s,64,y,clock?16:15,ink,119);
   let cut=Math.ceil(s.length/2);
   for(let i=0;i<5;i++){
    if(s[cut+i]===' '){cut+=i;break}
    if(s[cut-i]===' '){cut-=i;break}
   }
   text(s.slice(0,cut),64,y-4,10,ink,121);
   text(s.slice(cut).trim(),64,y+5,10,ink,121);
  }
  text(clock?d.date:d.live?'ДО КОНЦА':'ДО СТАРТА',64,7,13,accent,82);
  for(const x of [10,118]){
   if(d.stale||d.warning||d.urgent)text(d.stale?'×':d.urgent?'!!':'!',x,8,17,d.stale?grey:accent,16);
   else diamond(x,8,3,2,red,gold);
  }
  const beat=q*(d.urgent?3:d.warning?2:1),open=d.stale?0:wave(beat),y=clock?50:43;
  const h=y-(clock?14:11)-open*(clock?10:7);
  line(leaf,2,64,y,64,h);
  for(const side of [1,-1]){
   const a=beat+side*.36;
   for(let k=1;k<6;k++)diamond(64+side*k*2,y-k*2,2,k===3?1:0,leaf,leaf);
   g.save();g.translate(64,0);g.scale(side,1);
   pull(0,h,5+open*6,h+4,red,13*(1-open));g.restore();
   bird(64-side*33,y-1,clock?2.38:2.02,side,wave(a),.8*(1-wave(a-.47)),gold);
  }
  bloom(64,h,clock?2.25:1.9,2+open*2+(clock?Number(d.clock.slice(-2))/60:0),d.stale?grey:red,beat);
  if(clock){
   number(d.clock,64,73,3.46,red);
   title(102);text(d.subtitle,64,119,14,leaf,115);
   if(String(d.subtitle||'').length<=14){
    for(const x of [11,117])diamond(x,119,2.6,2,red,gold);
   }
  }else{
   const chunks=String(d.duration).match(/\d+|[^\d\s]+/g)||[];
   const len=chunks.reduce((n,s)=>n+(/\d/.test(s)?s.length*19:6+s.length*10),0);
   g.save();g.translate(64,59);g.scale(min(1,119/len),1);
   let x=-len/2;
   for(const s of chunks){
    if(/\d/.test(s)){number(s,x+s.length*9.5,0,2.35,d.warning?accent:red);x+=s.length*19}
    else{text(s,x+5*s.length+1,5,17,accent,s.length*10);x+=6+s.length*10}
   }g.restore();
   const p=clamp((d.progress||0)/100);
   for(let i=0;i<=38;i++)cross(7+3*i,77,3,i/38<p?red:'#baa58b');
   diamond(7+114*p,77,2.6,1,ink,gold);
   title(88);text(d.range,64,104,13,leaf,116);
   text(d.next?.time||'—',19,119,12,ink,35);text(d.next?.name,72,119,12,ink,67);text(d.count,117,119,13,red,17);
  }
 }
 function paseo(){
  if(!d.rows?.length)return notice('PASEO OFF');
  d.rows.slice(0,3).forEach(({name,agents:a,status},i)=>{
   const y=21+43*i,hash=seed(name),p=q+(hash%17)*.37;
   const alarm=a?.[3],busy=!alarm&&a?.[0],ask=a?.[1],rest=a&&!alarm&&!busy&&!ask;
   const lift=alarm?wave(3*p):busy?wave(2*p):ask?wave(p):.25*wave(p);
   const trim=a?[gold,leaf,ink,flax][hash%4]:grey;
   if(i)hem(y-22);
   text(name,64,y-11,14,ink,58);
   g.save();g.translate(0,y-10);g.scale(.68,.58);g.translate(0,-y);
   if(busy){
    const n=round(lift*6);
    for(let k=0;k<n;k++)cross(5+k*4,y+16,3,'#007aaa');
    pull(5+n*4,y+16,15+lift*14,y+16-lift*4,'#007ba4',4*(1-lift));
   }
   const nod=rest ? .72+lift : busy ? wave(2*p-.6) : ask ? -.46 : 0;
   bird(23,y+13-(alarm?8*lift:0),1.68,1,lift,nod,trim,rest,!a);
   if(rest)for(let k=-3;k<=3;k++)cross(22+k*3,y+16-Math.abs(k),3,leaf);
   if(alarm)text('!',39,y-9-5*lift,17,red,8);
   if(ask){
    const x=alarm?8:38,b=y-10+4*cos(p);
    line('#bd7500',1.4,x,b,x-1,y-2);
    diamond(x,b,2.6,2,'#a96400','#ffca09');
   }
   g.restore();
   // The shuttle crosses the warp from the right as the bird pulls from the left.
   const end=98+19*lift;
   if(a){
    for(let k=0;k<6;k++)diamond(98+k*5,y-11,1.7,1,98+k*5<=end?trim:wine,gold);
    pull(125,y-6,end,y-12,alarm?red:ask?gold:ink,4);
   }
   if(!a){text(status||'OFFLINE',64,y+8,15,grey,108);return}
   const colors=['#007aaa','#b57800','#06734a',red];
   for(let j=0;j<4;j++){
     const x=16+j*32,v=String(a[j]??0);
     number(v,x,y+9,1.55,colors[j],28);
     if(j<3)diamond(x+16,y+9,1.5,1,wine,gold);
   }
  });
 }
 function uptime(){
  if(!d.rows?.length)return notice('НЕТ САЙТОВ');
  const color=s=>({up:'#078451',warn:'#eda409',down:'#d40c20'}[s]||grey);
  d.rows.slice(0,5).forEach(({name,state,history},i)=>{
   const y=13+i*25,p=q+seed(name)%13,c=color(state),bad=state==='down',warn=state==='warn';
   text(name,48,y-5,13,ink,53);
   const span=warn?5:3;
   if(bad){
    for(const dir of [-1,1])line(c,3.6,5,y+dir*7,18,y-dir*7);
    pull(12,y+4,10+6*wave(2*p),y+10,c,3);
   }else if(state==='up'||warn)bloom(11,y,2.1,span,c,p);
   else diamond(11,y,2.4,3,c);
   const h=(history||[]).slice(-14);
   for(let j=0;j<14;j++){
    const x=25+j*7.45,k=h.length-14+j;
    if(k<0)line('#bda88a',1,x-1,y+7,x+1,y+7);
    else cross(x,y+7,5.9,color(h[k]));
   }
   const n=round((bad?2:warn?5:state==='up'?9:0)*wave(p));
   for(let j=0;j<n;j++)cross(79+j*4,y-5+(j%2?1:-2),3.7,bad?red:j%2?wine:c);
   pull(77+n*4,y-6,81+n*3.6,y-3,bad?red:c,4);
  });
 }
 function resources(){
  if(!d.metrics?.length)return notice(d.status);
  // Five stems share the root, never the length or tension of a neighbour.
  const slots=[[64,42,64,7],[20,18,22,42],[108,18,106,42],[21,85,23,106],[107,85,105,106]];
  const root=75;
  d.metrics.slice(0,5).forEach(([key,v],i)=>{
   const [x,y,tx,ty]=slots[i],hot=v>=90,p=q+i*1.27,ratio=clamp(v/100);
   const c=v==null?grey:hot?red:[wine,leaf,ink,wine,leaf][i];
   const bx=i===1?45:i===2?83:64,by=i===1||i===2?47:root;
   line(v==null?grey:leaf,2,64,root,bx,by,x,y);
   const tension=wave(p),reach=.77-.48*tension;
   for(let k=0;k<round(ratio*4);k++){
    const f=.43+k*.13;
    if(f>reach)diamond(x+(bx-x)*f+(i===0?4*(k%2?1:-1):0),y+(by-y)*f,2,1,c,gold);
   }
   if(v==null)diamond(x,y,2,2,grey);
   else{
    bloom(x,y,2,1+6*ratio,hot?red:i%2?wine:red,p);
    const ax=x+(bx-x)*reach,ay=y+(by-y)*reach;
    g.save();g.translate(ax,ay);g.rotate(Math.atan2(y-by,x-bx)+.63);
    pull(-8,0,0,0,hot?red:c,hot?10:4*(1-tension));g.restore();
    if(hot){
     for(const a of [-1,1])diamond(x+a*16,y,2,1,red,gold);
    }
   }
   text(key,tx,ty,12,c,42);
   text(v==null?'—':v+(/TEMP|°/i.test(key)?'°':'%'),tx,ty+13,16,hot?red:ink,42);
  });
  diamond(64,root,3,4,red,wine);diamond(64,root,3,2,flax,gold);
  text(d.name,64,97,14,ink,49);
  for(const x of [56,64,72])diamond(x,114,2.4,x===64?2:1,red,gold);
 }
 function github(){
  text(d.week?'НЕДЕЛЯ':'СЕГОДНЯ',64,9,15,ink,80);
  if(!d.entry)return notice(d.message);
  for(const x of [12,116]){
   if(d.stale)text('!',x,9,17,red,9);else diamond(x,9,3,2,leaf,gold);
  }
  // A single thread joins the two stems; its tension follows both heads.
  const {created,merged}=d.entry;
  if(created&&merged){
   const u=wave(q),limit=d.week?25:5;
   const a=63-26*created/(created+limit),b=63-26*merged/(merged+limit);
   const x=32+64*u,y=a+(b-a)*u+15*sin(PI*u);
   line(wine,1.3,32,a,x,y);line(leaf,1.3,x,y,96,b);
   diamond(x,y,2,2,u<.5?red:leaf,gold);
  }
  for(const i of [0,1]){
   const e=d.entry,v=i?e.merged:e.created,prev=i?e.previousMerged:e.previousCreated;
   const x=32+64*i,p=q+i*1.9,c=i?leaf:red;
   const growth=v/(v+(d.week?25:5)),h=round(26*growth),y=63-h;
   const trend=prev==null?0:Math.sign(v-prev),open=wave(p),radius=round(2+growth*(3+6*open));
   line(leaf,2,x,71,x,y);
   for(let k=0;k<round(growth*6);k++){
    const side=k%2?1:-1,b=70-5*k;
    for(let j=1;j<=6;j++)diamond(x+side*j*2,b-j*1.6,2,j===4?2:j>1&&j<6?1:0,leaf,leaf);
   }
   pull(x,y,x-22+open*25,y+1+trend*6*(1-open),c,14*(1-open));
   // A gain stitches new buds up the margins; losses shed the petals.
   if(trend)for(let j=0;j<3;j++){
    const f=(t+j/3+i*.2)%1;
    const a=x+(j%2?1:-1)*(20+4*sin(2*PI*f));
    if(f>.05&&f<.95)diamond(a,trend>0?68-43*f:25+43*f,2.25,round(2*sin(PI*f)),trend>0?leaf:wine,gold);
   }
   if(v){
    bloom(x,y,2.1,min(radius,8),c,p);
    if(i)diamond(x,y,2.3,2,wine,gold);
   }else diamond(x,y,2.4,2,c);
   text(i?'ВЛИТО':'СОЗДАНО',x,79,13,ink,58);
   number(v,x,98,2.15,c,56);
   const a=x-17;
   if(prev==null)text('—',x,119,13,grey,32);
   else{
    if(trend){line(c,2,a,119+trend*4,a,119-trend*5);line(c,2,a-4,119,a,119-trend*5,a+4,119)}
    else text('=',a,118,15,ink,10);
    text(prev,x+6,119,14,ink,33);
   }
  }
 }
 try{({calendar,paseo,uptime,'host-resources':resources,'github-activity':github})[id]?.()}
 finally{g.restore()}
}
module.exports={paint};
