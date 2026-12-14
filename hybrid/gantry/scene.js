'use strict';
const K='#060d21',B='#263960',S='#708eb2',I='#c1daeb',W='#fffbed',R='#ff3439',D='#971837',Y='#ffcf42',C='#50eeff',G='#48ff99',A='#ff6267';
const clamp=x=>Math.max(0,Math.min(1,x)), wave=x=>.5-.5*Math.cos(x*2*Math.PI);
module.exports.paint=function(g,id,d,t){
 g.save();g.beginPath();g.rect(0,0,128,128);g.clip();
 const u=wave(t),lock=clamp(2*u-.42);
 g.lineJoin='round';g.textAlign='center';g.textBaseline='middle';
 function rect(c,x,y,w,h){g.fillStyle=c;g.fillRect(x,y,w,h)}
 function path(p){g.beginPath();for(let i=0;i<p.length;i+=2)g.lineTo(p[i],p[i+1])}
 function line(c,w,...p){path(p);g.strokeStyle=c;g.lineWidth=w;g.stroke()}
 function plate(c,...p){path(p);g.closePath();g.fillStyle=c;g.fill();g.strokeStyle=K;g.lineWidth=1.35;g.stroke()}
 function dot(c,x,y,r){g.beginPath();g.arc(x,y,r,0,7);g.fillStyle=c;g.fill()}
 function local(x,y,s,a,f){g.save();g.translate(x,y);g.scale(s,s);g.rotate(a);f();g.restore()}
 function clip(x,y,w,h,f){g.save();g.beginPath();g.rect(x,y,w,h);g.clip();f();g.restore()}
 function text(v,x,y,n,c,w,long=false){
  let str=String(v??'—');g.font=`700 ${n}px oswald,oswaldCyr,"DejaVu Sans"`;
  if(long&&g.measureText(str).width>w*1.35){while(str.length&&g.measureText(str+'…').width>w*1.3)str=str.slice(0,-1);str+='…'}
  g.fillStyle=c;g.fillText(str,x,y,w);
 }
 function pair(f){for(const side of [-1,1]){g.save();g.scale(side,1);f(side);g.restore()}}
 function joint(x,y,c){dot(K,x,y,7);dot(S,x,y,5.5);dot(B,x,y,4);dot(c,x,y,2.5);rect(W,x-2,y-2,2,1)}
 function flare(x,y,r,c){if(r<1)return;local(x,y,r/10,-.3,()=>{for(const a of [0,1.57])local(0,0,1,a,()=>{line(c,2,-10,0,10,0);line(W,1,-7,0,7,0)});dot(W,0,0,3)})}
 function sky(y,h,c){clip(0,y,128,h,()=>{
  g.globalAlpha=.48;rect('#165e98',0,y,128,h);g.globalAlpha=1;
  for(let i=0;i<24;i++){let x=i*31%151-13;line(i%4?B:c,i%3+1,x,y+h,x+34+i%5,y)}
 })}
 // Split cheek fairings, rotary ear bearings and telescoping optical bridge.
 function helm(x,y,s,a,z,c,variant=0,scan=u){local(x,y,s,a,()=>{
  plate(B,-22,14,-20,-12,-12,-22,11,-22,22,-9,21,17,0,26);
  plate(K,-20,-8,20,-8,13,12,0,20,-14,12);
  pair(side=>{
   const light=side<0;
   plate(light?W:I,0,-24,13,-21,22,-10,20,0,6,-6,0,-4);
   line(S,1,11,-20,10,-13,17,-8);
   plate(c,0,0,17,-6,12,3,3,5);
   line(W,1.6,3,1,14,-3);
   local(20+8*(1-z),1,1,.48*(1-z),()=>{
    plate(light?W:S,-5,-11,5,-14,8,11,0,20,-8,15,-5,2);
    plate(R,0,-10,variant===1?10:5,-24-variant*3,6,6,1,12);
    joint(1,1,Y);
    for(let i=0;i<3;i++)line(K,1.4,-3,8+i*2,2,9+i*2);
   });
   plate(light?W:I,0,6,7,3,13,1,14,14,5,21,0,20);
   line(B,1.4,4,10,10,7,11,12,7,15);
   plate(light?R:D,0,12,5,14,5,22,0,26);
   local(0,-5-9*(1-z),1,0,()=>{
    plate(light?W:I,0,-7,16,-7,24,0,17,-1,0,6);
    line(S,1,3,2,16,-3,21,-1);
   });
  });
  plate(R,-7,-24,5,-26,8,-14,4,-3,0,1,-5,-4);
  line('#ff9680',2,-5,-22,-3,-9);plate(K,-4,-18,4,-19,3,-10,-3,-9);rect(c,-2,-16,4,5);
  if(variant===2)plate(Y,-2,-25,2,-34,3,-24);
  if(c!==S)flare(-13+26*scan,1-4*Math.abs(scan-.5),4,c);
 })}
 function notice(msg){sky(0,128,S);helm(64,53,1.45,.16,0,S);rect(K,0,95,128,26);text(msg||'OFFLINE',64,108,16,W,120,true)}
 function calendar(){
  const clock=!!d.clock, end=clock?96:81,c=d.stale?S:d.urgent?A:d.warning?Y:C;
  if(!clock&&d.minutes==null)return notice(d.title);
  let q=wave(t*(d.urgent?3:d.warning?2:1)),z=d.stale?0:clamp(q*2-.45);
  sky(37,end-37,c);
  clip(0,37,128,end-37,()=>{
   local(64,end,1,0,()=>pair(()=>{
    plate(R,12,2,35,-20,59,-29,72,-22,74,3);
    plate(W,34,-13,60,-26,71,-20,69,-11,36,0);
    line(Y,3,42,-5,62,-14);
   }));
   helm(55+10*z,(end+37)/2+4-4*z,clock?1.26:1.04,-.22+.26*z,z,c,2,clock?Number(d.clock.slice(-2))/60:q);
   if(!d.stale)flare(66,end-36,14*Math.max(0,1-Math.abs(q-.77)*8),c);
  });
  rect(K,0,0,128,38);rect(K,0,end,128,128-end);
  text(clock?d.date:d.live?'ДО КОНЦА':'ДО СТАРТА',64,7,12,c,92);
  text(clock?d.clock:d.duration,64,26,27,W,115);
  if(d.stale||d.warning||d.urgent){rect(d.stale?A:c,112,1,15,14);text(d.stale?'×':'!',119,8,14,K,13)}
  if(!clock){rect(B,0,end,128,4);rect(c,0,end,128*clamp((d.progress||0)/100),4)}
  text(d.title,64,clock?105:93,14,W,124,true);text(clock?d.subtitle:d.range,64,clock?120:107,12,c,123,true);
  if(!clock){text(d.next?.time,18,121,11,Y,34);text(d.next?.name,70,121,11,I,66,true);rect(c,105,115,22,13);text(d.count,116,121,11,K,21)}
 }
 function paseo(){
  if(!d.rows?.length)return notice('PASEO OFF');
  const h=128/Math.min(3,d.rows.length);
  d.rows.slice(0,3).forEach(({name,agents:b,status},i)=>{
   const hash=Array.from(name||'').reduce((n,v)=>(31*n+v.charCodeAt(0))>>>0,0),y=Math.floor(i*h),m=y+h/2;
   const off=!b||/OFF/i.test(status||''),[work,ask,done,err]=off?[]:b;
   const single=h>80,width=single?128:60,high=single?83:h;
   const c=off?S:err?A:work?C:ask?Y:G,q=wave(t*(err?3:work?2:1)+hash%23/23);
   g.globalAlpha=.68;rect(err?'#490c24':K,0,y,128,Math.ceil(h));g.globalAlpha=1;
   clip(0,y,width,high,()=>{
    rect(err?D:B,0,y,width,high);
    const type=(hash+(name||'').length+(hash>>>5))%3;
    const turn=off?0:err?0:work?10*q-5:ask?-3*q:1;
    const tilt=off?.28:err?.32*q-.16:work?.28*q-.14:ask?-.36*q:.035*q;
    const lift=off?7:err?5-10*q:work?2-4*q:ask?-4*q:q;
    local(width/2,y+high*.5,single?2:1,0,()=>{
     plate(R,-40,32,-28,13,28,13,40,32);
     local(turn,lift,err?.93+.22*q:1,tilt,()=>{
      plate(K,-23,-10,-14,-21,14,-21,23,-10,17,13,0,22,-17,13);
      pair(side=>{
       const shell=side<0?W:I,slide=err?5*q:work?5*(1-q):0;
       plate(shell,0,-22,14,-21,23,-12,18,-7,0,-1);
       plate(side<0?R:D,16,-7,26,-22,28,9,16,17,13,4);
       plate(shell,18,-13,27,-19,23,-3,19,3,16,0);
       line(S,2,4,-5,18,-11);
       if(!off){
        plate(c,1,1,16,type===1?-6:-4,12,4,4,6);
        line(W,1.6,4,2,12,-1);
       }else line(S,2,4,4,13,1);
       local(slide,0,1,-slide*.055,()=>{
        plate(shell,5,7,17,1,18,12,8,19,3,16);
        line(B,2,9,9,15,6);line(B,2,9,13,15,10);
       });
      });
      plate(W,-9,10,0,3,9,10,6,17,0,20,-6,17);
      plate(R,-5,12,0,9,5,12,4,20,-4,20);
      const crest=type===1?10:6;
      plate(type===2?Y:R,-crest,-23,crest,-23,5,-7,0,0,-5,-7);
      plate(K,-4,-17,4,-17,3,-8,0,-5,-3,-8);rect(c,-2,-15,4,6);
      if(work&&!err)flare(-14+28*q,1,7,C);
     });
     if(off)rect('#07142fa8',-32,-33,64,66);
     if(err||ask){dot(K,21,-12,9);dot(err?R:Y,21,-12,8);text(err?'!':'?',21,-12,15,err?W:K,13)}
    });
   });
   const x=single?64:94,yy=single?106:m;
   text(name,x,yy-10,15,W,single?119:64,true);
   if(off)text(status||'PASEO OFF',x,yy+9,13,I,64);
   else b.forEach((v,j)=>text(v,x+(j-1.5)*(single?31:17),yy+9,18,[C,Y,G,A][j],single?29:15));
   rect(B,0,y,128,1);
  });
 }
 function uptime(){
  if(!d.rows?.length)return notice('НЕТ САЙТОВ');
  const rows=d.rows.slice(0,5),color=v=>({up:G,warn:Y,down:A}[v]||S);
  const target=rows.findIndex(r=>r.state==='down'),h=100/rows.length;
  sky(0,128,Y);
  for(let x=0;x<128;x+=12)line(Y,2,x,0,x+6,10,x+12,0);
  rect(K,0,10,128,3);
  const x=14+98*(target<0?u:lock);
  rect(K,x-12,1,24,14);rect(Y,x-10,2,20,8);line(K,2,x-6,9,x-2,2,x+3,9,x+7,2);
  const y=17+4*wave(2*t);line(K,3,x,11,x,y);joint(x,y,target<0?C:A);
  for(const s of [-1,1])line(Y,2,x+s*4,y,x+s*(10-4*lock),y+5,x+s*4,y+8);
  rows.forEach(({name,state,history=[]},i)=>{
   const m=28+h*(i+.5),c=color(state),a=(history||[]).slice(-14);
   g.globalAlpha=.65;rect(K,0,m-h/2+1,128,h-2);g.globalAlpha=1;text(name,24,m,12,W,45,true);
   for(let j=0;j<14;j++){let v=a[j+a.length-14];rect(color(v),49+j*4.6,m-5,3.55,10)}
   dot(B,120,m,8);dot(c,120,m,6);rect(W,117,m-4,3,2);
   if(state==='down')text('!',120,m,11,K,9);
   if(i===target||target<0&&i===Math.floor(u*rows.length*.999))line(c,2,49,m+7,49+62*lock,m+7);
  });
  if(target>=0)line(A,2,127,12,127,28+h*(target+.5)*lock);
  flare(x,y+4,6*lock,target<0?C:A);
 }
 function resources(){
  if(!d.metrics?.length)return notice(d.status);
  g.globalAlpha=.32;rect(B,0,0,128,128);g.globalAlpha=1;
  const pods=d.metrics.slice(0,5).map(([key,v],i)=>{
   const p=clamp((v??0)/100),q=wave(t+i*.13),stroke=p*(.66+.34*clamp(2*q-.35));
   const x=[21,107,21,107,64][i],y=Math.round(i<2?49-18*stroke:i<4?81+31*stroke:90+22*stroke);
   return {key,v,x,y,stroke,q};
  });
  // Shoulders rise, forearms drop and the central breastplate extends independently.
  pods.forEach(({x,y,v,stroke,q},i)=>{
   const base=i===4?71:65,hot=v>=90;
   rect(K,x-12,Math.min(base,y),24,Math.abs(y-base));
   for(const s of [-1,1]){
    line(S,6,x+s*7,base,x+s*7,y);line(W,2,x+s*7-1,base,x+s*7-1,y);
   }
   local(x,base,1,i<2?Math.PI:0,()=>{
    const l=Math.abs(y-base)-9;
    plate(hot?R:W,-9,0,9,0,16*stroke+4,l,-16*stroke-4,l);
    line(hot?Y:R,6,0,0,0,l);joint(0,0,v==null?S:hot?Y:C);
    if(hot)flare(0,0,10*q,Y);
   });
  });
  const heat=pods.find(p=>/TEMP/i.test(p.key)),busy=pods[0].stroke;
  helm(64,49+5*busy,.91,-.12+.2*busy,1-busy,heat?.v>=90?A:C,2,u);
  pods.forEach(({key,v,x,y})=>{
   local(x,y,1,0,()=>{
    plate(v>=90?R:v==null?S:I,-21,-15,14,-15,21,-8,21,15,-14,15,-21,8);
    plate(K,-19,-13,13,-13,19,-7,19,13,-13,13,-19,7);
    text(key,0,-7,11,I,35);text(v==null?'—':v+(/TEMP/i.test(key)?'°':'%'),0,6,16,v>=90?A:v==null?S:W,35);
   });
  });
  rect(K,0,0,128,15);text(d.name,64,7,14,W,118,true);
 }
 function github(){
  const e=d.entry;if(!e)return notice(d.message);
  sky(16,54,C);rect(K,0,0,128,16);text('PR / '+(d.week?'НЕДЕЛЯ':'ДЕНЬ'),55,8,13,W,100);dot(d.stale?A:G,117,8,6);if(d.stale)text('!',117,8,11,K,8);
  rect(K,0,70,128,58);line(B,2,64,70,64,128);
  local(64,46,1,0,()=>pair(side=>{
   const right=side>0,v=right?e.merged:e.created,c=right?G:C,p=v>0?v/(v+(d.week?25:5)):0;
   const dx=v==null?32:v===0?18+3*u:(1-lock)*(12+p*24);
   local(dx,0,1,0,()=>{
    plate(I,0,-8,16,-19,34,-16,49,12,24,30,0,24);
    plate(W,21,-15,38,-27,60,-19,69,4,44,10,32,1);
    plate(R,37,-25,59,-17,63,-7,36,-13,28,-11);
    joint(44,8,c);
    local(12,5,1,-p*(1-lock),()=>{
     plate(R,-12,-10,20,-19,16,7,-12,17);plate(D,-11,8,17,-1,16,7,-11,17);
     for(let j=0;j<3;j++)line(Y,2,4+j*4,2,6+j*4,-8);
    });
    line(c,3,3,18,3,18-p*30);
   });
  }));
  helm(64,30+12*(1-lock),.51,0,lock,Y);if(e.created>0&&e.merged>0)flare(64,52,16*Math.max(0,1-Math.abs(u-.76)*9),Y);
  [[e.created,e.previousCreated],[e.merged,e.previousMerged]].forEach(([v,b],i)=>{
   const x=32+64*i,c=i?G:C;
   text(i?'ВЛИТО':'СОЗДАНО',x,78,11,c,60);text(v,x,98,25,W,58);
   text((v==null||b==null?'?':v>b?'▲':v<b?'▼':'=')+' '+(b??'—'),x,119,14,v>b?G:v<b?A:I,59);
  });
 }
 ({calendar,paseo,uptime,'host-resources':resources,'github-activity':github}[id]||(()=>notice()))();
 g.restore();
};
