'use strict';
const N='#101a46',B='#214ba2',R='#f13439',D='#9d1837',C='#fff0c1',Y='#ffca47',A='#70deff',M='#54efa9',G='#909ab4';
const {sin,cos,PI}=Math,T=2*PI,unit=v=>Math.max(0,Math.min(1,v));
function flight(u){
  const a=Math.abs(u%1-.5)*2;
  return [1-Math.min(1,a/.84)**2,Math.max(0,1-((1-a)/.16)**2)];
}
module.exports.paint=function(g,id,d,t){
 const q=T*t;
 g.save();g.beginPath();g.rect(0,0,128,128);g.clip();g.lineCap=g.lineJoin='round';
 function rect(c,x,y,w,h){g.fillStyle=c;g.fillRect(x,y,w,h)}
 function fill(c){g.fillStyle=c;g.fill()}
 function dot(c,x,y,r,h=r){g.beginPath();g.ellipse(x,y,r,h,0,0,T);fill(c)}
 function path(p){g.beginPath();for(let i=0;i<p.length;i+=2)g.lineTo(p[i],p[i+1])}
 function poly(c,...p){path(p);fill(c)}
 function line(c,w,...p){path(p);g.strokeStyle=c;g.lineWidth=w;g.stroke()}
 function star(c,x,y,r,n=5,a=0){const p=[];for(let i=0;i<n*2;i++){let b=i*PI/n+a,s=i%2?r*.42:r;p.push(x+s*sin(b),y-s*cos(b))}poly(c,...p)}
 function text(s,x,y,size,c=C,w=118,trim=false){
  s=String(s??'—');g.font=`bold ${size}px "oswald","oswaldCyr","DejaVu Sans"`;g.textAlign='center';g.textBaseline='alphabetic';
  if(trim&&g.measureText(s).width>w*1.35){while(s.length>1&&g.measureText(s+'…').width>w*1.3)s=s.slice(0,-1);s+='…'}
  g.fillStyle=c;g.fillText(s,x,Math.round(y+g.measureText('H0').actualBoundingBoxAscent/2),w);
 }
 function ribbon(s,y,c=R,w=96){
  for(const k of [-1,1]){poly(D,64+k*w/2,y-5,64+k*64,y-5,64+k*59,y+2,64+k*64,y+8,64+k*41,y+8);star(Y,64+k*54,y+1,4)}
  rect(c,64-w/2,y-8,w,16);text(s,64,y,13,c===R?C:N,w-5,true);
 }
 function notice(s){moon(64,39,19);ribbon(s||'НЕТ ДАННЫХ',72);star(Y,64,101,9,5,q)}
 function moon(x,y,r){dot(C,x,y,r);dot(N,x+r*.35,y-r*.2,r*.83);star(Y,x+r*.46,y-r*.2,r*.48,5,q);for(let i=0;i<3;i++)dot('#efae64',x-r*(.8-i*.15),y+r*(.08+i*.27),r*.09)}
 function bed(x,y,w,sag){
  for(const k of [-1,1]){let a=x+k*w;line(R,3,a,y,a+k*2,y+5);dot(Y,a,y,2)}
  for(const [c,b] of [[R,2],[C,0]]){g.beginPath();g.moveTo(x-w,y+b);g.quadraticCurveTo(x,y+b+sag*2,x+w,y+b);g.strokeStyle=c;g.lineWidth=2;g.stroke()}
 }
 // Local pivot at the waist. Extend the boots on takeoff, tuck on contact.
 function clown(x,y,z,c,lift,bend,angle=0,style=0,sleep=false){
  g.save();g.translate(x,y);g.scale(z,z);g.rotate(angle);
  for(let k of [-1,1]){
   let a=k*(4+6*lift),b=10-4*bend-5*lift;
   line(C,3,k*2,0,k*(3+4*bend),4,a,b);line(c,3,a,b,a+2*k,b);
   let hand=-2-10*lift+2*k*bend;
   line(c,3,k*3,-5,k*8,-3-3*lift,k*11,hand);dot(C,k*11,hand,2.1);
  }
  poly(c,-6,-8,6,-8,3,2,-3,2);star(Y,0,-3,3);line(Y,1.4,-3,1,3,1);
  for(let i=-2;i<=2;i++)dot(C,i*2.6,-7.5-Math.abs(i),1.9);
  dot(N,0,-15,8.6);dot(C,0,-15,8);dot(B,0,-14,6.6,5.6);dot(N,0,-13,6,4.5);
  for(let k of [-1,1]){dot(c,k*7.5,-14,1.6,3);dot(A,k*2.4,-14,sleep?1.6:1,sleep?.5:1.75)}
  dot(R,0,-12,1.8);line(C,1.2,-4,-17,-2,-18);
  const tip=(style%3-1)*5+2*sin(q+style);
  poly(c,-5,-21,tip,-28,5,-21);line(Y,1,-5,-21,5,-21);dot(Y,tip,-28,1.8);
  g.restore();
 }
 function paseo(){
  const rows=d.rows?.slice(0,3);if(!rows?.length)return notice('PASEO OFF');
  rows.forEach(({name,agents,status},i)=>{
   let h=0;for(const ch of name||'')h=(31*h+ch.codePointAt(0))>>>0;
   const y=64+42*(i-(rows.length-1)/2),a=agents?.length===4&&agents.some(v=>v!=null)?agents:null;
   const [run,ask,done,err]=a||[],rest=a&&!err&&!run&&!ask,sleep=rest&&done>0;
   const c=!a?G:err?R:run?A:ask?Y:done?M:C;
   const u=t*(err?4:2)+h%101/101,[f,k]=flight(u),wave=sin(T*u),coat=[R,A,'#ff8154',M,Y][h%5];
   rect(N,37,y-19,91,38);poly(c,35,y-18,128,y-18,123,y-3,40,y-3);text(name,81,y-11,13,N,78,true);
   if(!a){text(status||'PASEO OFF',82,y+8,14,G,86);moon(18,y,13);line(G,3,6,y+13,30,y-13);return}
   a.forEach((v,j)=>text(v,48+j*22,y+8,18,[A,Y,M,'#ff6261'][j],21));
   const jump=err||run,sag=jump?3*k:1,foot=y+14+sag-(jump?10*f:0);
   bed(18,y+14,15,sag);
   if(err)star(D,18,y-2,19,10,wave*.25);
   const pose=err?.72+.28*wave:run?f:ask?.6+.4*wave:0;
   clown(18,foot-(sleep?3:6)+pose*2+(rest?wave*.6:0),jump?.65:.79,err?R:coat,pose,jump?k:rest?.6:0,sleep?-.86:jump?.32*wave:0,h,sleep);
   if(ask||err||sleep){dot(err?R:ask?Y:N,30,y-12,7);text(err?'!':ask?'?':'Z',30,y-12,13,err||sleep?C:N,10)}
   if(run&&!err)for(let j of [-1,1])dot(coat,18+j*13,y+1-11*(.5+.5*j*wave),2.6);
  });
 }
 function uptime(){
  const rows=d.rows?.slice(0,5);if(!rows?.length)return notice('НЕТ САЙТОВ');
  const color=s=>({up:M,warn:Y,down:'#ff4949'})[s]||G;
  rows.forEach(({name,state,history},i)=>{
   const y=64+25*(i-(rows.length-1)/2),c=color(state),bad=state==='down',warn=state==='warn',u=q+i*2;
   const x=75+(bad?4:warn?9:16)*sin(u),sag=bad?3:warn?2:1+sin(u)**2;
   rect(N,0,y-12,128,24);text(name,26,y-5,13,C,49,true);
   line(C,1,53,y-1,x,y+sag,100,y-1);
   dot(c,x,y+sag-2,3);dot(N,x,y+sag-2,1.5);
   clown(x,y+sag-5,bad?.26:.3,bad?R:A,.45,.2,bad?PI/2:warn?sin(3*u)*.8:.26*cos(u),i);
   const checks=(history||[]).slice(-14);
   for(let j=0;j<14;j++){let v=j+checks.length-14;poly(v<0?'#344169':color(checks[v]),2+j*7,y+3,8+j*7,y+3,8+j*7,y+9,5+j*7,y+12,2+j*7,y+9)}
   star(c,113,y,13,9,.24*sin(u));dot(c,113,y,9);
   if(state==='up')line(N,2.4,109,y,112,y+3,117,y-4);else text(bad?'×':warn?'!':'?',113,y,15,N,14);
  });
 }
 function calendar(){
  const clock=!!d.clock;if(!clock&&d.minutes==null)return notice(d.title);
  const c=d.stale?G:d.urgent?R:d.warning?Y:C;
  ribbon(clock?d.date:d.live?'ДО КОНЦА':'ДО СТАРТА',9,c);
  if(d.stale){dot(R,117,10,9);text('!',117,10,16)}
  const digits=clock?d.clock:d.duration??d.minutes;
  text(digits,65,36,clock?39:31,D,114);text(digits,63,34,clock?39:31,C,114);
  const u=t*(d.urgent?3:d.warning?2:1),[f,k]=flight(u),y=clock?92:82;
  const p=clock?Number(d.clock.slice(-2))/60:unit((d.progress||0)/100),x=19+90*p;
  moon(x>64?25:103,67,15);bed(x,y,16,4*k);
  const z=clock?.81:.65,angle=T*unit((u%1-.09)/.82);
  g.save();g.translate(x,y+4*k-z*(19-4*k)-f*(clock?10:7));g.rotate(angle);
  clown(0,9*z,z,R,f,k,0,1);g.restore();
  line(B,3,6,y+5,122,y+5);line(c,3,6,y+5,6+116*p,y+5);star(Y,6+116*p,y+5,4);
  text(d.title,64,clock?106:96,15,C,122,true);text(clock?d.subtitle:d.range,64,clock?121:109,12,d.urgent?'#ff6861':Y,117,true);
  if(!clock){text(d.next?.time,18,121,11,A,34);text(d.next?.name,70,121,11,C,65,true);rect(R,105,115,23,13);text(d.count,116,121,12,C,21)}
 }
 function resources(){
  if(!d.metrics?.length)return notice(d.status);
  ribbon(d.name,9);
  const pads=d.metrics.slice(0,5).map(([key,v],i,list)=>{
   const p=unit(v/100),x=64+25*(i-(list.length-1)/2);
   return {key,v,x,p,top:v==null?90:80-Math.round(27*p),sag:0};
  });
  // Traverse the live springs in both directions. Locked pads stay folded.
  const live=pads.filter(o=>o.v!=null),route=live.concat(live.slice(1,-1).reverse());
  const beat=t*(route.length===2?4:Math.max(3,route.length)),u=beat%1,i=Math.floor(beat);
  const a=route[i%route.length],b=route[(i+1)%route.length];
  const [air,press]=flight(u);
  if(a){
   const landing=u<.5?a:b;
   landing.sag=Math.round((4+7*landing.p)*press);
  }
  rect(N,0,94,128,34);
  for(const {key,v,x,top,sag} of pads){
   const y=top+sag,hot=v>=90,c=v==null?G:hot?R:A;
   if(v!=null){
    rect(N,x-8,y+3,16,92-y);rect(hot?D:B,x-4,y+3,8,92-y);
    const step=(92-y)/4;
    for(let j=0;j<4;j++){
     const h=y+3+j*step;
     line(hot?R:B,2,x-7,h,x+7,h+step*.45);
     line(hot?Y:C,2,x+7,h+step*.45,x-7,h+step);
    }
   }
   rect(c,x-11,y,22,5);rect(v==null?G:C,x-11,y,22,2);
   for(let j=-1;j<=1;j++)poly(N,x+6*j-2,y+2,x+6*j+2,y+2,x+6*j,y+5);
   poly(hot?R:B,x-9,92,x+9,92,x+12,98,x-12,98);
   rect(hot?D:N,x-12,98,24,30);
   text(key,x,104,11,v==null?G:hot?Y:A,23);
   text(v==null?'—':v+(/temp|°/i.test(key)?'°':'%'),x,119,16,v==null?G:C,23);
  }
  if(!a)return moon(64,53,22);
  const f=unit((u-.08)/.84),x=a.x+(b.x-a.x)*f;
  const feet=(a.top+a.sag)*(1-f)+(b.top+b.sag)*f-air*(9+5*a.p+Math.abs(a.top-b.top)*.32);
  const z=.69-.1*air;
  clown(x,feet-z*(10-4*press-5*air),z,R,air,press,.36*air*Math.sign(b.x-a.x),1);
 }
 function github(){
  ribbon(d.week?'PR · НЕДЕЛЯ':'PR · ДЕНЬ',9);
  dot(!d.entry?G:d.stale?Y:M,117,9,7);if(d.stale)text('!',117,9,12,N,8);
  if(!d.entry||[d.entry.created,d.entry.merged].every(v=>v==null))return notice(d.message);
  for(let j=0;j<2;j++){
   const s=j?1:-1,x=64+s*33,e=d.entry,v=j?e.merged:e.created,b=j?e.previousMerged:e.previousCreated;
   const p=v==null?0:v/(v+(d.week?25:5)),[f,k]=flight(2*t+j*.5),y=78-(4+25*p)*f+4*k;
   const c=j?A:Y;
   text(j?'ВЛИТО':'СОЗДАНО',x,25,12,C,60);
   const palm=99+4*k-Math.min(4+25*p,7)*f;
   line(R,10,64+s*8,116,x+s*5,116,x,palm);line(C,6,x+s*5,116,x,palm);dot(C,x,palm,9,4);
   dot(c,x,y,20,20-2*k);dot(j?B:D,x,y,17,17-2*k);
   line(c,1.5,x-23,y+5,x-17,y+8,x+17,y+8,x+23,y+4);
   text(v,x,y-2,22,C,33);star(C,x-12,y-13,4,4,q);
   rect(N,x-19,115,38,13);const diff=v-b;
   text(b==null||v==null?'—':(diff>0?'+':diff===0?'=':'')+(diff===0?'':diff),x,121,13,diff<0?'#ff7666':diff>0?M:C,37);
  }
  clown(64,125,1.57,R,.4+.18*sin(2*q),0,.12*sin(2*q),1);
 }
 g.globalAlpha=.35;rect(N,0,0,128,128);g.globalAlpha=1;
 for(let i=0;i<24;i++){let a=i*T/24;poly('#182e6c',64,91,64+160*cos(a),91+160*sin(a),64+160*cos(a+.12),91+160*sin(a+.12))}
 for(let i=0;i<27;i++)star(i%3?A:Y,(i*73+6)%128,(i*i*11+31)%127,1.8+.7*sin((id==='host-resources'?0:q)+i),4);
 for(const x of [0,128]){let s=x? -1:1;poly(R,x,0,x+22*s,0,x,66);poly(C,x+9*s,0,x+16*s,0,x,55)}
 ;({paseo,uptime,calendar,'host-resources':resources,'github-activity':github})[id]?.();
 g.restore();
};
