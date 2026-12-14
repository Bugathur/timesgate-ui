'use strict';
module.exports.paint=function(g,id,d,t){
 const K='#13082e',W='#fffbed',P='#ff40b0',B='#43ecff',Y='#ffeb42',G='#70ff84',R='#ff454e',V='#7233ed',M='#9897bf';
 const {sin,cos,PI}=Math,T=2*PI*t,b=5*T,u=sin(b),pulse=(1-cos(2*b))/2;
 g.save();g.lineJoin=g.lineCap='round';g.textAlign='center';g.textBaseline='middle';
 function rect(c,x,y,w,h){g.fillStyle=c;g.fillRect(x,y,w,h)}
 function oval(c,x,y,w,h=w){g.beginPath();g.ellipse(x,y,w,h,0,0,7);g.fillStyle=c;g.fill()}
 function path(c,w,...p){g.beginPath();g.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);if(w){g.lineWidth=w;g.strokeStyle=c;g.stroke()}else{g.fillStyle=c;g.fill()}}
 function txt(s,x,y,size,c=W,max=124,shadow=false){
  s=String(s??'—');g.font=`900 ${size}px DejaVu Sans, sans-serif`;
  if(s.length>8&&/[a-zа-я]/i.test(s)&&g.measureText(s).width>max*1.65){let n=Math.max(2,Math.floor(s.length*max*1.45/g.measureText(s).width)),i=Math.round((s.length-n)*(.5-.5*cos(T)));s=s.slice(i,i+n)}
  if(shadow){g.strokeStyle=K;g.lineWidth=3;g.strokeText(s,x,y,max)}g.fillStyle=c;g.fillText(s,x,y,max)
 }
 function star(x,y,r,c=W){path(c,0,x-r,y,x-1,y-1,x,y-r*1.4,x+1,y-1,x+r,y,x+1,y+1,x,y+r*1.4,x-1,y+1)}
 function ball(x,y,r){
  path(W,1,x,0,x,y);oval(W,x,y,r+1);oval(K,x,y,r);
  g.save();g.translate(x,y);g.scale(r/16,r/16);g.rotate(.26);
  for(let j=-5;j<5;j++)for(let i=0;i<24;i++){
   let a=i*PI/12+T,l=j*.3;if(cos(a)<.14)continue;
   const tile=[];for(const [da,dl] of [[0,0],[.22,0],[.22,.265],[0,.265]])tile.push(16*sin(a+da)*cos(l+dl),16*sin(l+dl));
   path([V,P,B,W,'#abaaff'][Math.abs(i*17+j*31+j*i)%5],0,...tile)
  }g.restore();star(x-r*.55,y-r*.56,4+pulse*3);star(x+r*.76,y+r*.48,5-pulse*2)
 }
 function floor(y){rect(K,0,y,128,128-y);for(let j=0;j<4;j++)for(let i=-9;i<9;i++){
  const a=8+j*3,h=(128-y)/4,z=y+j*h,c=[P,V,B,'#462087'][(i+j+12)%4];
  path(c,0,64+i*a,z,63+(i+1)*a,z,63+(i+1)*(a+3),z+h-1,64+i*(a+3),z+h-1)
 }}
 // Feet stay planted through the backbeat; the free leg kicks opposite the pointing hand.
 function dancer(x,y,scale,seed,mode,ask=false){
  const err=mode==='!',run=mode==='dance',rest=mode==='rest',sleep=mode==='sleep',q=mode==='?',a=b+seed*.41,s=sin(a),hit=s*s;
  const skin=[G,B,'#ff994a','#dfa2ff'][seed%4],suit=err?R:q?Y:[P,V,P,B][seed%4];
  g.save();g.translate(x,y);g.scale(scale,scale);oval(K,0,0,17,3);
  let dx=run?4*s:2*sin(T),dy=sleep?-10:rest?-17+sin(T):err?-24-7*hit:-22-4*hit;
  for(let k of [-1,1]){
   let kick=run?Math.max(0,k*s)**4:0,fx=k*(8+8*kick),fy=-2-11*kick;
   path(K,7,dx,dy+5,k*6-dx,-9,fx,fy);path(skin,5,dx,dy+5,k*6-dx,-9,fx,fy);oval(W,fx+k,fy,5,2.7);rect(suit,fx-4,fy,9,2)
  }
  g.translate(dx,dy);g.rotate(run?.23*s:sleep?.52:.08*sin(a));
  for(let k of [-1,1]){
   const lift=err?.84+.16*s:q&&k===1?.9+.1*s:run?.5+.5*k*s:0;
   const hx=k*(rest||sleep?8:16),hy=9-32*lift;
   for(let [c,w] of [[K,6],[skin,4]])path(c,w,k*4,0,k*13,4-lift*9,hx,hy);
   oval(W,hx,hy,3.2);if(lift>.6)path(W,2,hx,hy,hx+k*2,hy-5)
  }
  path(K,0,-12,-6,12,-6,6,9,-6,9);path(suit,0,-10,-5,10,-5,5,8,-5,8);star(0,2,4,K);rect(Y,-5,7,10,2);
  g.rotate(-.16*cos(a));let h=seed%3;
  for(let k of [-1,1]){path(skin,2,k*5,-19,k*(7+h*2)+s,-26);oval(Y,k*(7+h*2)+s,-26,2);oval(suit,k*11,-13,3,5)}
  oval(K,0,-13,12,10+h);oval(skin,0,-14,11,9+h);oval(W,-4,-20,3,1);
  for(let k of [-1,1]){oval(K,k*4.6,-14,4,4.7);if(!sleep)oval(W,k*4.6+1,-16,1.4);else rect(B,k*4.6-3,-14,6,1)}
  if(err||q)oval(K,0,-8,2,2.5);else path(K,1.4,-2,-9,0,-8,2,-9);
  g.restore();if(ask||q||err||sleep)txt(err?'!':sleep?'Z':'?',x+13*scale,y-(sleep?37:err?55:59)*scale,15*scale,err?R:Y,12*scale,true)
 }
 const bg=g.createLinearGradient(0,0,0,128);bg.addColorStop(0,K);bg.addColorStop(1,'#651dbe');g.globalAlpha=.38;rect(bg,0,0,128,128);g.globalAlpha=1;
 for(let i=0;i<42;i++)oval(i%3?V:W,i*53%128,i*i*7%127,.8);
 for(let x of [0,128]){path(P,0,x,10,x?108:20,57,x,86);for(let i=0;i<7;i++)path(K,2,x,24+i*7,x?116:12,18+i*7)}
 function off(s){floor(94);ball(64,27,19);rect(K,0,54,128,30);txt(s||'OFFLINE',64,69,16,Y)}
 const rows=(d.rows||[]).slice(0,5);
 if(id==='paseo'){
  rows.splice(3);if(!rows.length)off('PASEO OFF');
  const w=128/rows.length,wide=rows.length===3&&rows.some(r=>r.agents?.some(n=>n>=10));floor(80);
  rows.forEach(({name,agents:A,status},i)=>{
   let x=w*(i+.5),seed=Array.from(name||'').reduce((n,c)=>(n*31+c.charCodeAt(0))%113,0),[work,ask,done,err]=A||[],c=!A?M:err?R:work?B:ask?Y:done?G:P;
   let y=wide?77:93;
   path(c+'40',0,x-3,0,x+3,0,x+w*.48,y,x-w*.48,y);oval(c,x,y,w*.46,4);oval(K,x,y,w*.35,2);
   if(i)rect(K,x-w/2,0,2,y+5);
   if(A)dancer(x,y,wide?.91:1.04,seed,err?'!':work?'dance':ask?'?':done?'rest':'sleep',!!ask);
   else{oval(K,x,50,16);path(M,3,x-9,41,x+9,59,x,50,x+9,41,x-9,59);txt(status||'PASEO OFF',x,73,10,M,w-3,true)}
   rect(c,x-w/2+1,2,w-2,15);txt(name,x,10,12,K,w-4);
   if(!wide&&A){
    rect('#06031a',x-w/2,99,w,29);rect(c,x-w/2+2,100,w-4,2);
    if(i)rect('#9272dc',Math.round(x-w/2),103,1,23);
    const step=(w-4)/4;
    A.forEach((v,j)=>txt(v,Math.round(x+step*(j-1.5)),114,16,[B,Y,G,R][j],step-2))
   }
  });
  if(wide){
   rect(K,0,82,128,46);path(P,2,64,80,64,105);
   rows.forEach(({agents:A},i)=>{
    if(!A)return;let x=[31,64,97][i],y=i===1?116:94;
    rect(P,x-30,y-11,60,2);
    A.forEach((v,j)=>{
    const s=String(v??'—'),c=[B,Y,G,R][j],left=x-31+j*16;
     if(s.length<3)return txt(s,left+7,y,13,c,13);
     // Seven-segment LED strip, no font hinting at four pixels per digit.
     for(let k=0;k<3;k++){
      let bits=[119,36,93,109,46,107,123,37,127,111][+s[k]],l=left+k*5;
      for(let m=0;m<7;m++)if(bits&(1<<m)){
       if(m%3===0)rect(c,l,y-6+m*2,4,2);
       else rect(c,l+(m%3===2?3:0),y-5+(m>3?6:0),1,6)
      }
     }
    })
   })
  }
 }else if(id==='uptime'){
  if(!rows.length)off('NO SIGNAL');
  const color=s=>({up:G,warn:Y,down:R}[s]||M);
  rows.forEach(({name,state,history},i)=>{
   let y=14+25*i,c=color(state),k=Math.round(6.5-6.5*cos(T+i));
   if(state==='down')k=13-Math.round(2*pulse);
   path(P,0,1,y-11,126,y-11,121,y+10,1,y+10);rect(K,0,y-10,123,18);txt(name,19,y,12,W,36);
   const h=(history||[]).slice(-14);
   for(let j=0;j<14;j++){let x=39+j*5,down=j===k?3:0;rect(color(h[j-14+h.length]),x,y-8+down,4,14-down);if(j%7!==2&&j%7!==6)rect(K,x+3,y-8,2,7)}
   oval(c,116,y-1,7);oval(K,116,y-1,4);path(W,2,116,y-1,116+4*sin(b+i),y-5);
   path(K,5,42+5*k,y-10,41+5*k,y-4);path(Y,3,42+5*k,y-10,41+5*k,y-4)
  })
 }else if(id==='host-resources'){
  if(!d.metrics?.length)off(d.status);else{
   txt(d.name,64,8,14,Y,116,true);
   d.metrics.slice(0,5).forEach(([key,v],i)=>{
    const x=[36,92,21,64,107][i],y=i<2?45:102,r=i<2?25:20;
    const hot=v>=90,c=v==null?M:hot?R:[B,P,G,Y,'#bb98ff'][i],load=Math.max(0,Math.min(1,v/100));
    // Contact occupies the last quarter beat. The cone sinks under impact,
    // then springs back to its rim as the passenger leaves the surface.
    const phase=(t*5+i*.38)%1,f=Math.min(1,phase/.75),air=4*f*(1-f),
     rise=air*load*16,press=Math.sin(PI*(phase-.75)/.25)*Number(phase>.75)*load;
    rect(K,x-r,y,2*r,26);oval(c,x,y,r,5);oval(K,x,y,r-2,4);
    oval(V,x,y+press*2,r-5,3);oval(c,x,y+press*2,12-rise*.45,2);
    if(v!=null){
     const z=y-rise+press*2,lean=sin(b+i)*load;
     for(const k of [-1,1]){
      if(rise>4)path(c,1.5,x+k*6,y-3,x+k*8,z+2);
      if(hot)path(Y,2,x+k*12,y-7,x+k*17,y-14,x+k*13,y-14,x+k*17,y-21);
     }
     g.save();g.translate(x+lean*3,z);g.rotate(lean*.24);g.scale(1+.36*press,1-.42*press);
     for(const k of [-1,1]){
      const hand=-3-rise*.56;
      path(W,2,k*5,-5,k*10,hand);oval(c,k*10,hand,2);
      oval(W,k*4,-1,3,1.6)
     }
     oval(c,0,-7,8,6);oval(K,0,-7,6,4);oval(W,lean*2,-8,3,3-press*2);oval(K,lean*3,-8,1.5);
     for(const k of [-1,1])rect(hot?Y:P,k*8-1.5,-10,3,6);
     g.restore()
    }else path(M,2,x-4,y-15,x+4,y-7,x-4,y-7,x+4,y-15);
    if(hot)rect(R,x-r+1,y+5,2*r-2,9);
    txt(key,x,y+10,10,hot?K:W,2*r-3);txt(v==null?'—':v+(key.endsWith('TEMP')?'°':'%'),x,y+20,14,c,2*r-3)
   })
  }
 }else if(id==='github-activity'){
  const e=d.entry;txt(d.week?'PR / НЕДЕЛЯ':'PR / ДЕНЬ',64,9,14,d.stale?R:Y);
  if(e?.created==null||e?.merged==null)off('API OFF');else{
   dancer(64,66,.94,3,d.stale?'!':e.created||e.merged?'dance':'rest');
   ;[[e.created,e.previousCreated,B],[e.merged,e.previousMerged,G]].forEach(([n,p,c],i)=>{
    let x=32+64*i,y=77,a=n?T*(1+Math.min(4,n)):0;
    oval(c,x,y,31);oval(K,x,y,29);for(let r=17;r<30;r+=3){g.beginPath();g.arc(x,y,r,0,7);g.strokeStyle='#493174';g.lineWidth=1;g.stroke()}
    for(let k of [a,a+PI]){g.beginPath();g.arc(x,y,23,k,k+.45);g.strokeStyle='#a1a1ff';g.lineWidth=9;g.stroke()}
    oval(c,x,y,16);txt(n,x,y,20,K,29);txt(i?'MERGED':'CREATED',x,38,12,c,53,true);
    rect(K,x-31,108,62,20);txt(p==null?'—':`${n>p?'↑':n<p?'↓':'='} ${p}`,x,118,16,n<p?R:n>p?G:W,56)
   });if(d.stale)txt('STALE',64,54,12,R,48,true)
  }
 }else{
  const clock=!!d.clock,c=d.stale?M:d.urgent?R:d.warning?Y:B;
  floor(75);ball(64,58,18);for(let k of [-1,1])dancer(64+k*39,84,.82,k+2,d.stale?'rest':d.urgent?'!':'dance');
  rect(K,0,0,128,39);txt(d.stale?'УСТАРЕЛО':clock?d.date:d.live?'ДО КОНЦА':'ДО НАЧАЛА',64,7,12,c);
  txt(clock?d.clock:d.duration??d.minutes,65,28,30,P,119);txt(clock?d.clock:d.duration??d.minutes,63,26,30,W,119);
  rect(K,0,87,128,41);if(!clock){rect(V,0,86,128,3);rect(c,0,86,1.28*(d.progress||0),3)}
  txt(d.title,64,clock?98:96,14,W);txt(clock?d.subtitle:d.range,64,clock?116:109,12,c);
  if(!clock){txt(d.next?.time,19,121,11,Y,36);txt(d.next?.name,71,121,11,W,65);txt('+'+(d.count??'—'),116,121,11,G,22)}
 }
 g.restore()
};
