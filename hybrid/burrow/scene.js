'use strict';

const {sin,cos,PI,min,max}=Math;
const ink='#241522',night='#321b28',cream='#fff3cd',gold='#ffcb59',pink='#ff997e';
const blue='#74dfff',yellow='#ffe354',green='#74f19e',red='#ff665e',grey='#b1abb2';
const signal=s=>({up:green,warn:yellow,down:red}[s]||grey);
const clamp=x=>max(0,min(1,x));
const rise=a=>(1-cos(a))/2;

function paint(g,id,d,t){
  const q=2*PI*t;
  g.lineJoin=g.lineCap='round';
  function fill(c,b){
    g.fillStyle=c;g.fill();
    if(b){g.strokeStyle=ink;g.lineWidth=b;g.stroke()}
  }
  function oval(x,y,w,h,c,b=0,a=0){g.beginPath();g.ellipse(x,y,w,h,a,0,2*PI);fill(c,b)}
  function box(x,y,w,h,c,r=2,b=0){g.beginPath();g.roundRect(x,y,w,h,r);fill(c,b)}
  function path(p){g.beginPath();for(let i=0;i<p.length;i+=2)g.lineTo(p[i],p[i+1])}
  function poly(c,...p){path(p);g.closePath();fill(c,1)}
  function line(c,w,...p){path(p);g.strokeStyle=c;g.lineWidth=w;g.stroke()}
  function text(s,x,y,size,c,width,face='oswald'){
    g.font=`${face==='oswald'?600:700} ${size}px "${face}","${face}Cyr","DejaVu Sans",sans-serif`;
    g.textBaseline='alphabetic';g.textAlign='center';g.fillStyle=c;
    g.fillText(String(s??''),x,Math.round(y+g.measureText('H0').actualBoundingBoxAscent/2),width);
  }
  function halo(x,y,r){
    const h=g.createRadialGradient(x,y,0,x,y,r);
    h.addColorStop(0,'#ffb235cd');h.addColorStop(1,'#ff781000');oval(x,y,r,r,h);
  }
  function lamp(x,y,on=true){
    if(on)halo(x,y,18);
    oval(x,y,4.6,6,on?gold:'#78616a',1);
    oval(x,y,2.4,4,on?cream:ink);box(x-5,y+4,10,3,'#984733',1,1);
    poly('#b65e35',x-6,y-3,x-2,y-8,x+2,y-8,x+6,y-3);
    line(gold,1,x-5,y-3,x+4,y-3);
  }
  function notice(s){
    line(ink,2,64,0,64,37);lamp(64,40,false);
    box(3,53,122,24,ink,12);text(s||'НЕТ ДАННЫХ',64,64,15,cream,114);
  }
  function plank(x,y,w){
    box(x,y,w,5,'#863e2a',2,1);line('#eb9c4e',1.6,x+2,y+1,x+w-2,y+1);
    for(let i=5;i<w-3;i+=13)line('#512532',1,i+x,y+3,i+x+3,y+3);
  }
  function paw(x,y,a=0){
    oval(x,y,4.8,3.8,pink,1,a);
    for(let i=-1;i<=1;i++)oval(x+2*i*cos(a)+2*sin(a),y+2*i*sin(a)-2*cos(a),.88,2,cream,0,a);
  }
  function letter(x,y,c){
    box(x-8,y-5.5,16,11,c,1,1);line('#984332',1,x-7,y-5,x,y,x+7,y-5);oval(x,y,1.8,1.8,red);
  }

  // Felt marionette. The head hinges separately from the shoulder and tool.
  function mole(x,y,scale,name,act,ask=false,speed=0){
    const hash=Array.from(name||'').reduce((n,c)=>(n*31+c.codePointAt(0))>>>0,0);
    const job=hash%4,coat=['#51425f','#35405a','#573442','#344e58'][job];
    const cap=['#ec5c38','#19ac9c','#be72ac','#ee9c2c'][job];
    const a=q+(hash%17)*.37,beat=a*(2+min(3,speed)),stroke=rise(beat)**2;
    const nap=act==='nap',call=act==='call',wait=act==='ask',work=act==='work';
    const leap=rise(3*a)**2,breath=sin(a*2);
    g.save();g.translate(x,y);g.scale(scale,Math.abs(scale));
    oval(4,16,18,3,'#160d1fb0');
    if(act==='off'){
      oval(3,2,19,17,ink,1);
      for(let j=-2;j<=2;j++)box(j*6+1,-10+j*j*1.6,6,26-j*j*1.6,'#866055',1,1);
      plank(-14,4,35);lamp(21,8,false);g.restore();return;
    }
    const dy=nap?6+breath:call?2-6*leap:wait?2-4*leap:work?3*stroke-1:breath;
    oval(-3,10,12,9,coat,1);oval(1,11,8,7,'#c38d77');
    box(-12,5+dy*.5,22,6,cap,3,1);
    g.save();g.translate(nap?3:work?stroke*3:0,dy);
    g.rotate(nap?.23:call?-.22-.21*leap:wait?-.32+.15*breath:work?-.15+.35*stroke:.06*breath);
    oval(-1,-1,13.4,11.8,'#da8657',1.3);oval(-.5,0,13,11.2,coat);
    oval(-6,1,6,6,'#ffffff14');
    // Long suede muzzle, button nose and a single bright glass eye.
    oval(7,3,10,5.7,'#f1bc8e',.7,-.22);
    oval(10,1,7,3.5,cream,0,-.28);
    if(call){oval(10,6,3.6,2.5+1.6*leap,ink);oval(10,7.5,2,.9,pink)}
    else line(ink,1.1,7,4,9,5,11,4);
    oval(17,-1,4,3.4,'#e95261',1);oval(16,-2,1.6,1,'#ffd3ac');
    oval(0,3,2.7,1.5,'#df7361');
    for(let j=-1;j<2;j++)line(cream,.65,3,4+j,-6,5+j*3);
    if(nap||cos(a*2)>.988)line(cream,1.5,2,-2,4,nap?-.5:-3,6,-2);
    else{
      oval(4,-2.5,3.4,call||wait?4.5:3.7,cream,.8);
      oval(5,-2.5,2.2,3,ink);oval(5.5,-4,1,1,'white');
      if(call||wait)line(cream,1,1,-7,4,-8);
    }
    if(job===0){oval(-5,-10,10,5,cap,1,-.2);oval(-8,-15,3,2.6,cream,.7)}
    if(job===1){poly(cap,-14,-7,-7,-17,4,-9);oval(-7,-16,3,2.5,gold)}
    if(job===2){oval(-4,-10,10,5,cap,1);oval(-7,-13,4,2,pink)}
    if(job===3){oval(-4,-9,10,6,cap,1);oval(2,-11,3.8,4,cream,1);oval(3,-11,2,2,gold)}
    line(ink,4,-13,-7,job===3?8:0,-9);line(cap,2.4,-13,-7,job===3?8:0,-9);
    g.restore();
    function arm(u,v){line(ink,7,-6,10,u,v);line(coat,5,-6,10,u,v);paw(u,v,.4)}
    if(nap){
      oval(10,14,14,4.5,cap,1);paw(3,13);paw(14,13);
      text('z',22,-3+breath*2,11,cream,7);text('Z',26,-12+sin(a)*2,12,blue,8);
    }else if(call){
      // Both paws cup the mouth, then fly apart as the voice carries.
      paw(16+6*leap,8-6*leap);arm(6,7+7*leap);
      for(let j=-1;j<=1;j++)line(red,2,21,-4+dy+3*j,25+4*leap,-4+dy+7*j);
      oval(-12,-10,5,8,red,1);text('!',-12,-10,15,ink,7);
    }else if(wait){
      paw(8,12);arm(-12,7-17*leap);
    }else if(work){
      if(job===3){ // Tap the brass rivet into the bench.
        box(14,11,14,6,'#9b5032',1,1);line(gold,3,21,8+4*stroke,21,13);
        const h=-6+13*stroke;line(gold,3,5,10,23,h);
        box(19,h-5,8,10,'#aedce1',1,1);arm(9,7+3*stroke);
        if(stroke>.69)for(let j=0;j<3;j++)line(yellow,1.4,24,4,25+j*2,-2-j*2);
      }else if(job===0){ // Stir a copper bowl, splashing cream.
        const u=18+7*sin(beat),v=2+5*cos(beat);
        line(gold,2.6,u,v,19,14);arm(u-2,v+2);
        oval(18,11,11,7,'#e26536',1);oval(18,9,11,3,cream,1);
        for(let j=0;j<3;j++)oval(23+2*j,8-12*rise(beat-j*.6),1,1.6,cream);
      }else if(job===1){ // Pull a letter up, then seal it.
        letter(19,5+8*stroke,cream);arm(12,5+9*stroke);paw(24,11);
        if(stroke>.65)oval(19,12,3,3,red,1);
      }else{
        oval(18,14,10,4,green,1);line(gold,2,14,15,25,-2+14*stroke);arm(16,6+8*stroke);
        line(pink,1.5,18,13,26,-1+14*stroke,30,16);
      }
    }else if(act==='crank'){
      const u=3+8*cos(2*a),v=11+5*sin(2*a);
      oval(3,11,9,7,'#723832',1);line(gold,2,3,11,u,v);arm(u,v);
    }else{paw(-6,13);paw(9,13)}
    g.restore();
    if(wait||ask){
      const u=x+24*scale,v=y+(-10-3*leap)*Math.abs(scale);
      oval(u,v,6.3,7.6,yellow,1);text('?',u,v,14,ink,9);
    }
  }

  if(id==='paseo'){
    if(!d.rows?.length)return notice('PASEO OFF');
    const rows=d.rows.slice(0,3);
    rows.forEach(({name,agents:b,status},i)=>{
      const y=22+42*i+(3-rows.length)*21,left=i%2===0,x=left?86:42;
      const act=!b?'off':b[3]?'call':b[0]?'work':b[1]?'ask':'nap';
      oval(64,y,65,20,night,1);oval(left?24:104,y,24,20,'#673233',1);
      halo(left?26:102,y,26);
      box(x-41,y-15,82,32,ink,8);plank(x-40,y+15,80);
      text(name,x,y-9,13,cream,74,'exo-2');
      if(!b)text(status||'PASEO OFF',x,y+7,14,grey,75);
      else [blue,yellow,green,red].forEach((c,j)=>text(b[j],x-30+j*20,y+6,18,c,18));
      mole(left?16:112,y,.93*(left?1:-1),name,act,act==='work'&&b[1],b?.[0]);
      plank(left?0:81,y+16,47);
    });
    return;
  }

  if(id==='uptime'){
    if(!d.rows?.length)return notice('НЕТ САЙТОВ');
    const rows=d.rows.slice(0,5),n=rows.length;
    const level=i=>64+25*(i-(n-1)/2);
    // A wilted mushroom leans away from the adjacent healthy roots.
    rows.forEach(({name,state,history},i)=>{
      const y=level(i),c=signal(state),a=q*2+i*1.7;
      const bend=state==='down'?1+.27*sin(a):state==='warn'?.55*sin(a):state==='up'?.13*sin(a):-.8;
      box(36,y-12,96,23,night,11,1);
      g.save();g.translate(44,y+2);g.rotate(bend);
      const lift=state==='up'?2*rise(a)**3:state==='warn'?3*rise(2*a):0;
      line(cream,3,0,1,0,-5-lift);oval(0,-5-lift,6.6,4.6,c,1);
      oval(-2,-6-lift,1.3,1,cream);oval(2,-7-lift,1,1,cream);g.restore();
      if(state==='down'){
        const u=(t*3+i*.3)%1;
        oval(52+3*u,y+1+8*u,1.5*(1-u),2*(1-u),red);
      }
      text(name,89,y-5,13,cream,70,'exo-2');
      line('#995638',1.8,43,y+6,91,y+6,124,y+5);
      for(let j=0;j<14;j++){
        const k=(history?.length||0)-14+j,x=43+j*6.2;
        const h=signal(history?.[k]),v=y+5.5+(state==='up'?1.5:state==='warn'?1:.2)*sin(a-j*.46);
        if(k<0)oval(x,v,1.3,1.3,'#816064');
        else{
          oval(x,v,2.52,3.55,h,.6,.35);oval(x-.5,v-1,.75,.9,cream);
        }
      }
    });
    const rank=s=>({down:3,warn:2,up:0}[s]??1);
    const worst=rows.reduce((r,s)=>rank(s.state)>rank(r.state)?s:r);
    const stops=rows.filter(s=>rank(s.state)===rank(worst.state));
    const pos=rise(q)*(stops.length-1),i=Math.floor(pos);
    const stop=stops[Math.round(pos)],target=level(rows.indexOf(stops[i]));
    const next=level(rows.indexOf(stops[min(i+1,stops.length-1)]));
    const y=max(17,min(111,target+(next-target)*rise((pos-i)*PI)+8*sin(q)));
    line(ink,3,3,0,3,y+12,32,y+12,32,0);line(gold,1,3,0,3,y+12,32,y+12,32,0);
    mole(13,y,.72,'Atlas',stop.state==='down'?'call':stop.state==='warn'?'ask':'look');
    plank(0,y+11,36);lamp(29,y+5,rank(stop.state)!==1);
    return;
  }

  if(id==='calendar'){
    const clock=!!d.clock,s=clock?d.clock:d.duration;
    if(!s)return notice(d.message);
    const accent=d.urgent?red:d.warning?yellow:cream;
    // End grain: the numbers are deep cuts with a moving polished bevel.
    const cy=clock?35:30;
    for(let i=0;i<5;i++)box(1+i*2,0+i*2,126-4*i,cy+24-4*i,['#40202b','#ac552b','#733125','#d37b38','#612828'][i],19-i*2);
    for(let i=0;i<4;i++)line('#8b3c29',1,12,cy-7+i*6,39,cy-10+i*6,101,cy-6+i*6,117,cy-8+i*6);
    text(clock?d.date:d.live?'ДО КОНЦА':'ДО СТАРТА',64,10,12,cream,93,'exo-2');
    const sheen=g.createLinearGradient(0,0,120,0);
    const h=.5+.36*sin(q);
    for(const [p,c] of [[0,accent],[h-.13,gold],[h,cream],[h+.13,accent],[1,accent]])sheen.addColorStop(p,c);
    for(const [dy,c] of [[3,'#ed9844'],[2,ink],[1,ink],[0,sheen]])text(s,64,cy+dy,clock?37:28,c,107,'exo-2');
    if(d.stale){oval(114,11,7,9,red,1);text('!',114,11,16,ink,8)}
    const f=clamp((d.progress||0)/100),x=clock?64+(16+Number(d.clock.slice(-2))*.31)*sin(q*2):17+94*f;
    const y=clock?75-6*sin(q*2)**2:66;
    if(clock){
      line(ink,5,64,57,x,y+7);line(gold,2,64,57,x,y+7);
      oval(x,y+5,19,15,gold,2);oval(x,y+5,16,12,'#b9602a');
      for(const u of [10,118]){line(ink,2,u,51,u,65);lamp(u,71,!d.stale)}
    }else{
      const hook=f<.5?102:26,angle=q*(d.urgent?4:d.warning?3:2);
      const u=hook+14*sin(angle),v=69-6*sin(angle)**2;
      line(ink,3,hook,53,u,v);line(gold,1,hook,53,u,v);lamp(u,v,!d.stale);
    }
    const side=!clock&&x>76?-1:1;
    mole(x-side*3,y,side*(clock?.94:.75),'Delta',d.stale?'off':d.urgent?'call':d.warning?'ask':clock?'look':'crank');
    if(!clock){
      plank(11,78,106);line(ink,4,16,80,112,80);line(accent,2,16,80,x,80);oval(x,80,3,3,gold,1);
    }
    const base=clock?94:84;
    box(1,base,126,128-base,ink,8);
    if(d.title?.length>20){
      const mid=Math.round(d.title.length/2),gap=d.title.indexOf(' ',mid-3),at=gap>0&&gap<mid+5?gap:mid;
      text(d.title.slice(0,at),64,base+4,10,cream,119);
      text(d.title.slice(at).trim(),64,base+14,10,cream,119);
    }else text(d.title,64,base+8,15,cream,119,'exo-2');
    text(clock?d.subtitle:d.range,64,base+23,14,gold,116);
    if(!clock){
      text(d.next?.time||'—',18,base+36,12,blue,32);
      text(d.next?.name,72,base+36,11,cream,70,'exo-2');text(d.count,118,base+36,12,green,16);
    }
    return;
  }

  if(id==='host-resources'){
    box(20,0,88,17,ink,8);text(d.name,64,8,15,cream,78,'exo-2');
    if(!d.metrics?.length)return notice(d.status);
    const hot=d.metrics.some(([,v])=>v>=90);
    halo(63,47,37);mole(59,46,1.34,'Atlas',hot?'call':'crank');
    plank(37,65,56);
    // Two suspended flasks and three wide preserving jars. Each has its
    // own meniscus and a bubble which rises and bursts at the surface.
    d.metrics.slice(0,5).forEach(([key,v],i)=>{
      const hang=i<2,x=hang?20+i*88:21+43*(i-2),high=v>=90;
      const a=q*2+i*2,load=clamp((v??0)/100),missing=v==null;
      const top=hang?10+10*load:76,bottom=hang?top+48:125;
      const c=missing?grey:high?red:[blue,green,'#dda0ff',gold,'#ffa166'][i];
      if(hang)line(gold,1.8,x,0,x,top);
      box(x-19,top,38,bottom-top,'#582533',hang?17:9,1.6);
      box(x-17,top+2,34,bottom-top-4,ink,hang?15:7);
      const surface=bottom-3-load*40;
      if(!missing){
        g.save();g.clip();g.globalAlpha=.38;
        box(x-18,surface,36,bottom-surface,c,0);
        g.globalAlpha=1;
        const wave=sin(a)*2*load;
        line(c,2,x-17,surface+wave,x-12,surface-wave);
        line(c,2,x+17,surface-wave,x+12,surface+wave);
        const temp=key.endsWith('TEMP'),storage=key==='DISK',memory=key.endsWith('RAM')||key==='SWAP';
        for(let j=0;j<Math.ceil(load*5);j++){
          const u=(t*(high?4:2)+i*.27+j*.21)%1;
          const bx=x+(j%2?14:-14),by=bottom-4-u*load*38;
          if(storage){
            // Occupied disk: nuts remain piled from the floor upwards.
            for(const s of [-1,1])oval(x+s*14,bottom-7-j*8,1.8,3,c,0,s*.3);
          }else if(memory){
            for(const s of [-1,1])line(c,2,x+s*13,bottom-6-j*8,x+s*16,bottom-6-j*8);
          }
          else if(temp)oval(bx,by,1,2.6,c);
          else if(key==='GPU')oval(bx,by,2.5,1.1,c,0,a+j);
          else oval(bx,by,1.4,1.5,c);
        }
        g.restore();
      }
      const lid=top-4-(high?6:3)*load*rise(a)**4;
      if(!hang&&load){
        // The pantry is alive: sprouts prise off the lids; heat vents instead.
        const height=load*(8+10*rise(a-.6)),bend=5*sin(a-.8);
        if(key.endsWith('TEMP')){
          for(let j=0;j<3;j++){
            const u=(t*2+j/3)%1;
            oval(x+7*sin(a+j),lid-height*u,1+3*u,2+u,high?red:'#fff0cdaa');
          }
        }else{
          line(green,2,x,lid,x+bend*.3,lid-height*.6,x+bend,lid-height);
          for(const s of [-1,1])oval(x+bend+s*4,lid-height,6*load,3*load,c,1,s*-.56);
        }
      }
      box(x-12,lid,24,6,high?red:'#c7763a',2,1);line(gold,1,x-10,lid+1,x+10,lid+1);
      line(cream,1,x-16,top+12,x-16,top+18);
      for(const [dy,color] of [[1.5,ink],[0,high?'#ff9b83':c]]){
        text(key,x,top+13+dy,12,color,29);
        text(missing?'—':v+(key.endsWith('TEMP')?'°':'%'),x,top+30+dy,17,dy?ink:high?'#ffd3b4':cream,32);
      }
    });
    return;
  }

  // Post office: incoming envelopes and outgoing sealed packets travel
  // separately. An empty tray stays empty, even when the other is busy.
  const e=d.entry;
  box(17,0,94,18,ink,9);text(d.week?'НЕДЕЛЯ':'СЕГОДНЯ',57,9,14,cream,70,'exo-2');
  oval(101,9,5,6,d.stale||!e?red:green,1);if(d.stale||!e)text('!',101,9,11,ink,6);
  if(!e)return notice(d.message);
  halo(61,62,46);mole(57,62,1.62,'Orion',e.created||e.merged?'work':'nap');
  plank(3,88,122);
  for(let i=0;i<2;i++){
    const v=i?e.merged:e.created,prev=i?e.previousMerged:e.previousCreated;
    const change=v==null||prev==null?null:v-prev,c=i?green:gold;
    const x=i?109:18,y=i?110:31;
    box(i?0:31,y-13,97,27,ink,10);
    const mid=i?0:31;
    text(i?'ВЛИТО':'СОЗДАНО',mid+23,y,12,c,42);
    text(v??'—',mid+58,y,21,cream,22);
    text(change==null?'—':change>0?'+'+change:change||'=',mid+83,y,14,change==null?grey:change<0?red:green,22);
    const force=v/(v+(d.week?25:5)),count=v?Math.ceil(force*6):0;
    for(let j=0;j<count;j++)letter(x,82-j*5,c);
    box(x-16,81,32,8,'#a95032',2,1);line(c,2,x-13,83,x+13,83);
    if(v){
      const u=(t*(1+Math.round(2*force))+i*.45)%1;
      const p=rise(PI*u);
      g.save();g.translate(x+(i?7:9)*p,i?62+52*p:26+(54-count*5)*p);
      g.rotate(.32*sin(2*PI*u));g.scale(sin(u*PI)**.35,sin(u*PI)**.35);
      letter(0,0,c);g.restore();
    }else{line(ink,2,x,i?44:0,x,50);lamp(x,56,v===0)}
  }
}

module.exports={paint};
