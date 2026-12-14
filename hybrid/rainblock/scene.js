'use strict';
const ink='#07071b', steel='#384074', cyan='#49edff', pink='#ff48ac', gold='#ffda65',
  mint='#52ffac', red='#ff485e', fog='#8793b4', white='#fff6ea', violet='#be90ff';
const {sin,cos,PI,min,max,round}=Math, tau=2*PI;
const wave=u=>.5-.5*cos(tau*u), clamp=v=>max(0,min(1,v));

module.exports.paint=function(g,id,d,t){
  const q=t*tau;
  function box(x,y,w,h,c){g.fillStyle=c;g.fillRect(round(x),round(y),round(w),round(h))}
  function path(c,w,...p){
    g.beginPath();g.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);
    if(w){g.lineWidth=w;g.strokeStyle=c;g.stroke()}else{g.fillStyle=c;g.fill()}
  }
  function neon(c,fn){g.shadowColor=c;g.shadowBlur=5;fn();g.shadowBlur=0}
  function text(s,x,y,size,c,w,lit=false){
    g.font=`bold ${size}px oswald,oswaldCyr,"DejaVu Sans"`;g.fillStyle=c;
    const draw=()=>g.fillText(String(s??'—'),x,y,w);
    if(lit)neon(c,draw);else draw();
  }
  // Hand-bent tubes: rain, electric, mouth.
  function ad(x,y,c){
    box(x-8,y-2,17,46,ink);box(x-8,y,1,42,c);box(x+8,y,1,42,c);
    neon(c,()=>{
      path(c,1.4,x-5,y+2,x+5,y+2);path(c,1.4,x-5,y+13,x-5,y+6,x+5,y+6,x+5,y+13,x+3,y+13);
      path(c,1.4,x,y+2,x,y+13);for(let a of [-3,2])for(let b of [8,11])box(x+a,y+b,2,1,c);
      path(c,1.5,x-5,y+21,x-5,y+18,x+5,y+18,x+5,y+21);
      for(let j of [16,23,26,29,33,40])box(x-4,y+j,9,1,c);
      path(c,1.3,x,y+16,x,y+31,x+5,y+31,x+6,y+29);
      for(let a of [-4,4])for(let b of [23,33])box(x+a,y+b,1,7,c);
    });
  }
  function city(){
    const sky=g.createLinearGradient(0,0,0,100);sky.addColorStop(0,'#100935');sky.addColorStop(.68,'#9b286f');sky.addColorStop(1,'#19579a');
    g.globalAlpha=.32;box(0,0,128,128,sky);g.globalAlpha=1;
    for(let i=0;i<11;i++){
      const x=i*13-5,y=5+(i*47)%55;
      box(x,y,12,120,'#19144580');box(x+4,y-15,1,15,steel);box(x+4,y-15,1,2,red);
      for(let j=0;j<20;j++)for(let k=0;k<3;k++)if((j*7+k*11+i)%13<6)box(x+1+k*4,y+3+j*5,2,2,(i+j)%3?'#4066a9':'#d35798');
    }
    path(ink,2,-3,14,30,26,69,32,104,27,135,12);
  }
  function rain(){
    for(let i=0;i<93;i++){
      const y=(i*67+t*140*(2+i%3))%140-8,x=(i*53+140-y*.21)%137;
      path(i%4?'#93cdff38':'#beeeff77',.7,x,y,x-1.6,y+4+i%5);
    }
  }
  function wet(y,c,x=64){
    box(0,y,128,128-y,ink);
    for(let i=0;i<128-y;i++)for(let j of [-1,0,1]){
      const a=x+j*43+sin(i*43+q*2)*4,w=5+(i*31+13)%27;
      box(a-w/2,y+i,w,1,(j?j<0?pink:cyan:c)+(i%3?'63':'bd'));
    }
  }
  function taxi(x,y,c,s=1){
    g.save();g.translate(x,y);g.scale(s,s);
    path(ink,0,-27,-6,-17,-7,-12,-14,5,-14,15,-7,26,-4,29,1,22,6,-23,6,-29,1);
    path(c,0,-26,-5,15,-6,26,-3,28,0,-24,1);path('#326695',0,-15,-7,-11,-12,4,-12,12,-7);
    path(cyan,1,-13,-10,-11,-12,4,-12,11,-7);path(ink,2,-4,-12,-3,-6);
    box(-6,-16,8,2,gold);box(-27,-3,6,3,red);box(-19,2,35,1,c);
    for(let j of [-17,16]){box(j-6,1,12,5,ink);neon(cyan,()=>box(j-4,5,8,2,cyan))}
    path('#fff8bf42',0,24,-3,58,-6,58,4,24,0);neon(gold,()=>box(21,-3,6,2,white));g.restore();
  }
  function notice(s){ad(13,5,pink);wet(101,pink);taxi(25+75*wave(t),89+2*sin(q),gold);box(0,49,128,23,ink);text(s||'OFFLINE',64,60,17,red,122,true)}
  function paseo(){
    const rows=d.rows?.slice(0,3);if(!rows?.length)return notice('PASEO OFF');
    rows.forEach(({name,agents:a,status},i)=>{
      const y=1+i*42,n=Array.from(name||'').reduce((s,l)=>(s*31+l.charCodeAt(0))%997,0);
      const [work,ask,done,err]=a||[],off=!a||/off/i.test(status||''),busy=!err&&work,rest=!err&&!work&&!ask;
      const c=off?fog:err?red:work?cyan:ask?gold:done?mint:violet;
      const u=t*(err?4:work?3:ask?2:1)+n/997,k=wave(u),X=106+(busy?4-9*k:err?3*sin(u*tau):0),Y=y+(rest?18+2*k:busy?15+5*k:19-8*k);
      box(0,y,128,41,ink);box(0,y,2,36,c);box(0,y+38,128,3,steel);box(4,y+38,75,1,c);
      box(82,y,46,38,c+'32');for(let j=0;j<6;j++)box(83+j*8,y,2,37,ink);
      box(85,y+1,36,2,c);box(80,y,3,39,steel);
      text(name,40,y+9,15,white,72);if(off){
        text(status||'PASEO OFF',40,y+27,15,fog,75);
        for(let j=0;j<8;j++)box(84,y+4+j*4,44,3,steel);text('×',106,y+20,26,white,28);return;
      }
      ;[cyan,gold,mint,red].forEach((col,j)=>text(a[j],11+j*19,y+27,19,col,18,true));
      // Service android: segmented arms, lit visor and individual antenna.
      path(ink,0,94,y+37,98,Y+8,X+8,Y+6,117,y+37);box(102,Y+9,8,4,c);
      for(let h of [-1,1]){
        const r=wave(u+h*.12),x=busy?92+h*5:106+17*h,b=y+(err?16-11*r:busy?32-8*r:ask&&h>0?14-8*k:32);
        path(ink,6,X+6*h,Y+10,106+12*h,y+28,x,b);path(c,3,X+6*h,Y+10,106+12*h,y+28,x,b);box(x-2,b-2,5,5,white);
      }
      const ant=X+(n%2?6:-6);box(ant,Y-10,1,5,white);box(ant-1,Y-11,3,3,c);
      box(X-12,Y-4,24,9,c);box(X-10,Y-7,20,14,n%3===0?violet:n%3===1?white:'#ffa35b');box(X-9,Y-4,18,9,ink);
      for(let h of [-1,1])neon(c,()=>box(X-2+h*4-(busy?2:0),Y-2,3,rest?3:6,c));
      if(err||ask){box(115,y+2,12,16,ink);text(err?'!':'?',121,y+10,16,err?red:gold,11,true)}
      if(busy){path(steel,0,84,y+21,92,y+24,98,y+37,84,y+37);path(cyan,2,85,y+23,91,y+25,95,y+34)}
      if(rest){box(90,y+29,7,7,gold);path(white,1,92,y+27,94,y+24,92+2*sin(q),y+20)}
    });
    if(rows.length<3){wet(118,pink);taxi(15+95*wave(t),108+3*sin(q),pink)}
  }
  function uptime(){
    if(!d.rows?.length)return notice('NO SITES');
    ad(116,2,pink);ad(116,80,cyan);
    const colors={up:mint,warn:gold,down:red},rows=d.rows.slice(0,5);
    const stop=rows.findIndex(r=>r.state==='down');
    rows.forEach(({name,state,history},i)=>{
      const y=2+i*25,c=colors[state]||fog,h=(history||[]).slice(-14);
      box(0,y,104,24,ink);box(0,y,3,24,c);box(4,y+23,99,1,steel);
      text(name,43,y+7,14,white,73);neon(c,()=>box(83,y+3,17,9,c));
      if(state!=='up')text(state==='down'?'×':state==='warn'?'!':'?',92,y+7,12,ink,13);
      for(let j=0;j<14;j++){
        const x=5+j*7,b=colors[h[j-14+h.length]]||fog;
        box(x,y+15,5,7,b);box(x,y+16,5,1,ink+'72');box(x,y+21,5,1,white+'92');
      }
    });
    const y=stop<0?13+101*wave(t):14+25*stop+3*sin(q*2),c=stop<0?cyan:red;
    box(105,y-11,22,23,ink);neon(c,()=>box(106,y-9,20,17,c));
    for(let h of [-1,1])box(113+h*(3+3*wave(t*2)),y-7,6,14,steel);
    box(106,y+10,20,2,c);
  }
  // Street-facing masonry and a recessed service wall, mirrored across the alley.
  function block(side,width,roof,c){
    g.save();if(side){g.translate(128,0);g.scale(-1,1)}
    box(0,roof,width,128,ink);
    path('#272451',0,width,roof,width+10,roof+8,width+10,128,width,128);
    for(let y=roof+3;y<122;y+=9){
      box(0,y,width,1,steel);
      for(let x=2;x<width-3;x+=5)box(x,y+2,3,4,(x*3+y)%7<3?c+'aa':'#252951');
      path(ink,2,width,y,width+10,y+6);
    }
    for(let x of [width-4,width+4]){
      box(x-1,roof+5,4,126,ink);box(x,roof+5,2,126,steel);box(x,roof+5,1,126,c+'88');
      for(let y=roof+8;y<120;y+=16)box(x-1,y,4,2,'#68678c');
    }
    box(0,roof,width,2,c);box(width-7,roof-7,2,7,steel);box(width-7,roof-8,2,2,red);
    g.restore();
  }
  function resources(){
    if(!d.metrics?.length)return notice(d.status);
    block(0,24,0,pink);block(1,29,13,cyan);
    path(ink,2,17,4,43,20,73,28,107,13);
    ad(77,27,pink);
    wet(119,cyan);
    const lift=wave(t);
    taxi(60+9*sin(q),108-78*lift,gold,.46+.32*(1-lift));
    box(25,0,78,16,ink);text(d.name,64,8,15,white,74,true);
    d.metrics.slice(0,5).forEach(([key,v],i)=>{
      const dir=i%2?-1:1,x=[24,103,30,99,23][i],y=[16,29,52,77,88][i];
      const c=v==null?fog:v>=90?red:[cyan,violet,gold,mint,pink][i],load=clamp((v||0)/100);
      const edge=x+dir*20,wall=dir>0?0:128;
      path(steel,3,wall,y-3,edge,y+9,wall,y+29);
      // Folded sheet-metal blade sign, shaded return and luminous glass face.
      path('#51436b',0,edge,y,edge+dir*6,y+5,edge+dir*6,y+29,edge,y+32);
      box(x-21,y,42,31,ink);box(x-20,y+1,40,12,c+'38');
      box(x-19,y,38,1,c);box(x-20,y+30,40,2,steel);
      for(let j=0;j<10;j++)box(edge+(dir>0?1:-5),y+5+j*2.4,4,1,j<10*(1-load)?ink:c);
      text(key,x,y+7,12,c,38);text(v==null?'—':v+(/TEMP/i.test(key)?'°':'%'),x,y+22,17,v>=90?red:white,39,true);
      const axle=edge+dir*4;
      if(v!=null){
        const a=q*(1+round(load*4))+i;
        box(axle-5,y-3,11,11,ink);
        for(let j=0;j<3;j++)path(c,2,axle,y+2,axle+5*cos(a+j*tau/3),y+2+5*sin(a+j*tau/3));
        box(axle-1,y+1,2,2,white);
        if(v>=90)for(let j=0;j<4;j++){
          const u=(t*2+j*.25)%1;
          path(red,1,axle+dir*6,y+5,axle+dir*(7+12*u),y+5+u*u*15-j*2);
        }
      }
    });
  }
  function calendar(){
    const clock=!!d.clock,c=d.stale||d.urgent?red:d.warning?gold:cyan;
    if(!clock&&d.minutes==null)return notice(d.title);
    ad(10,2,pink);ad(118,2,c);box(19,0,90,48,ink);
    text(clock?d.date:d.live?'ДО КОНЦА':'ДО СТАРТА',64,8,13,c,87);
    text(clock?d.clock:d.duration,64,31,32,white,87,true);
    const p=clock?Number(d.clock.slice(-2))/60:clamp((d.progress||0)/100),end=10+p*108;
    const k=wave(t*(d.urgent?3:d.warning?2:1)),x=d.stale?64:end+(end>64?-1:1)*56*clamp(k*1.6-.25);
    wet(77,c,x);box(9,79,110,3,steel);box(9,79,p*108,3,c);box(end-2,77,4,7,white);
    taxi(x,69-k*7,d.stale?fog:d.warning||d.urgent?c:gold);
    if(d.stale)text('!',116,62,23,red,13,true);
    box(0,86,128,42,ink);text(d.title,64,95,16,white,124);text(clock?d.subtitle:d.range,64,110,13,c,122);
    if(!clock){text(d.next?.time,18,122,11,gold,34);text(d.next?.name,71,122,11,white,66);text(d.count,116,122,11,pink,21)}
    else wet(119,c,x);
  }
  function github(){
    const e=d.entry;if(!e)return notice(d.message);
    block(0,34,17,cyan);block(1,33,24,mint);ad(66,19,pink);
    box(7,0,114,15,ink);text(d.week?'PR / НЕДЕЛЯ':'PR / ДЕНЬ',57,8,14,white,94);
    text(d.stale?'!':'●',112,8,15,d.stale?red:mint,14,true);
    wet(116,pink);
    const approach=clamp((wave(t)-.05)*1.6),handoff=clamp((t-.42)/.16);
    const pair=e.created>0&&e.merged>0;
    [[e.created,e.previousCreated],[e.merged,e.previousMerged]].forEach(([v,prev],i)=>{
      const x=i?101:27,c=i?mint:cyan,f=clamp((v||0)/(d.week?50:10)),delta=v-prev;
      const y=i?25:18,dir=i?-1:1;
      box(x-26,y,52,46,ink);box(x-26,y,52,2,c);
      text(i?'ВЛИТО':'СОЗДАНО',x,y+9,12,white,50);
      text(v,x,y+28,25,c,47,true);
      const ledge=x-dir*7;
      box(ledge-20,y+40,40,15,ink);text(v==null||prev==null?'—':delta>0?'+'+delta:delta||'=',ledge,y+47,15,delta<0?red:delta>0?mint:gold,37);
      const dock=i?110:99,ax=i?112:16;
      box(ax-19,dock,38,5,ink);box(ax-19,dock,38,1,c);
      for(let j=0;j<7;j++)box(ax-15+5*j,dock+2,3,2,j<round(f*7)?c:steel);
      if(v>0){
        const X=ax+dir*48*approach,Y=dock-6-(i?2:24)*approach+sin(q*2)*2;
        g.save();g.translate(X,Y);g.scale(dir,1);taxi(0,0,c,.76);
        for(let j=0;j<Math.ceil(f*5);j++)box(-16+5*j,-2,3,2,white);
        g.restore();
        if(pair&&approach===1)path(gold,1,64,74,64,92);
        if(pair?(i?t>.58&&t<.96:t<.42&&t>.04):true){
          box(X-5,Y+(i?-20:6),10,7,gold);box(X-1,Y+(i?-20:6),2,7,ink);
        }
      }
    });
    if(pair&&t>=.42&&t<=.58){
      const y=75+7*handoff;neon(gold,()=>box(59,y,10,7,gold));box(63,y,2,7,ink);
    }
  }
  g.save();try{
    g.beginPath();g.rect(0,0,128,128);g.clip();
    g.textAlign='center';g.textBaseline='middle';city();
    ({calendar,paseo,uptime,'github-activity':github,'host-resources':resources})[id]();
    g.globalAlpha=.68;rain();
  }finally{g.restore()}
};
