// Tilt — two-tone enamel, rubber skirts and silvered score reels.
const {sin,cos,PI,min,max,exp}=Math, tau=2*PI;
const ink='#0b1026',steel='#7296ae',ice='#ddfaff',cream='#fff0c4',red='#ff4051',
  gold='#ffcb32',mint='#48ffa0',blue='#51dbff',jade='#00d7c3',grey='#98a3b2';
const unit=x=>max(0,min(1,x)),phase=x=>x-Math.floor(x);
const hash=s=>Array.from(s||'').reduce((n,c)=>(n*31+c.codePointAt(0))>>>0,0);
// Rebound of a sprung part, measured from the instant of contact.
function kick(t,at){
  const u=phase(t-at);
  return 1.65*sin(32*u)*exp(-9*u)*(1-u);
}
// Each waypoint is an impact. Between impacts the ball falls under gravity.
function fly(t,points){
  const i=points.findIndex(p=>p[0]>t),[a,x,y]=points[i-1],[b,X,Y,h=0]=points[i];
  const u=(t-a)/(b-a);
  return [x+(X-x)*u,y+(Y-y)*u-4*h*u*(1-u)];
}

function paint(g,id,d,t){
  g.save();
  g.lineJoin=g.lineCap='round';
  t=phase(t);
  const q=t*tau;
  function fill(c){g.fillStyle=c;g.fill()}
  function oval(x,y,r,h,c){g.beginPath();g.ellipse(x,y,r,h,0,0,tau);fill(c)}
  function box(x,y,w,h,r,c){g.beginPath();g.roundRect(x,y,w,h,r);fill(c)}
  function path(p){g.beginPath();for(let i=0;i<p.length;i+=2)g.lineTo(p[i],p[i+1])}
  function poly(c,...p){path(p);g.closePath();fill(c)}
  function line(c,w,...p){path(p);g.strokeStyle=c;g.lineWidth=w;g.stroke()}
  function shade(y,h,...colors){
    const grad=g.createLinearGradient(0,y,0,y+h);
    colors.forEach((c,i)=>grad.addColorStop(i/(colors.length-1),c));return grad;
  }
  function text(s,x,y,size,c,w,limit=0){
    s=String(s??'');
    g.font=`600 ${size}px "oswald","oswaldCyr","DejaVu Sans"`;
    g.textBaseline='alphabetic';g.textAlign='center';g.fillStyle=c;
    if(limit&&g.measureText(s).width>w*1.17){
      while(s.length&&g.measureText(s+'…').width>w*1.17)s=s.slice(0,-1);
      s+='…';
    }
    g.fillText(s,x,Math.round(y+g.measureText('H0').actualBoundingBoxAscent*.5),w);
  }
  function rail(...p){line(ink,5,...p);line(steel,3,...p);line(ice,1,...p.map((v,i)=>i%2?v-.75:v))}
  function ball(x,y,r=6,c=blue){
    oval(x+1,y+3,r+1,r*.83,'#03051dbb');
    oval(x,y,r+.7,r+.7,ink);
    oval(x,y,r,r,shade(y-r,2*r,'#fff',ice,steel,ink,c));
    oval(x-r*.32,y-r*.39,r*.32,r*.27,'#fff');
    oval(x+r*.36,y+r*.54,r*.24,r*.1,ice);
  }
  function lamp(x,y,r,c){
    oval(x,y+1,r+1.5,r+1.5,ink);oval(x,y,r,r,c);oval(x-.3*r,y-.38*r,r*.43,r*.24,cream);
  }
  function star(x,y,r,c,n=5,a=-PI/2){
    const p=[];
    for(let i=0;i<n*2;i++){
      const b=a+i*PI/n,l=i%2?r*.46:r;p.push(x+cos(b)*l,y+sin(b)*l);
    }
    poly(c,...p);
  }
  function bat(x,y,angle,len,c){
    g.save();g.translate(x,y);g.rotate(angle);
    line(ink,12,0,1,len,1);line(c,9,0,0,len,0);
    line(cream,5,0,-1,len,-1);line('#fff',1,0,-3,len,-3);
    ball(0,0,3.8,c);g.restore();
  }
  function ribbon(s,c=gold){
    poly(ink,9,0,119,0,109,16,19,16);poly(c,13,0,115,0,108,14,20,14);
    text(s,64,7,13,ink,75,true);
  }
  function notice(s){
    rail(6,106,38,86,90,86,122,106);
    ball(64+20*sin(q),83,8);star(64,39,14,gold,6,q);
    box(4,51,120,23,5,ink);text(s||'НЕТ ДАННЫХ',64,62,15,cream,114,true);
  }

  function github(){
    const e=d.entry;
    ribbon('PR · '+(d.week?'НЕДЕЛЯ':'СЕГОДНЯ'));
    lamp(112,8,5,!e?grey:d.stale?red:mint);
    if(d.stale)text('!',112,8,10,ink,6);
    if(!e)return notice(d.message);
    const values=[e.created,e.merged],prev=[e.previousCreated,e.previousMerged];
    const forces=values.map(v=>v/(v+(d.week?25:5)));
    // Two opposed playfields share the throat at (64,71). The receiving
    // ball waits there until struck; its outgoing arc inherits the impulse.
    for(let i=0;i<2;i++){
      const v=values[i],f=forces[i],other=forces[1-i],c=i?jade:red;
      const change=Math.sign(v-prev[i]),col=change>0?mint:change<0?'#ff7966':gold;
      const u=phase(t+i*.5+.09),hit=kick(u,.31),swing=kick(u,.16);
      g.save();
      if(i){g.translate(128,142);g.rotate(PI)}
      rail(68,19,103,19,119,34,119,59,103,74);
      for(let j=0;j<5;j++)lamp(74+j*7,25,2.4,j<Math.ceil(f*5)?gold:steel);
      const spin=kick(u,.05),size=7+8*f+3*spin;
      const turn=change*(.3*spin+.24*hit+tau/6*unit((u-.05)*3)*(1+Math.floor(f*3)));
      star(91,44,size,v?c:steel,6,turn);star(91,44,size*.52,cream,6,turn);
      bat(111,58,PI-.43+(.34+.68*f)*swing,27,c);
      const [x,y]=fly(u,[[0,64,65],[.1,111,34,4+12*other],[.18,88,57,2],
        [.31,60+5*f,43,3+17*f],[.41,76+19*f,52,7*f],[.5,64,65,1],[1,64,65]]);
      ball(x,y,6,c);
      g.restore();
      const X=i?98:30,Y=i?99:43,R=23+5*f+2*hit;
      oval(X,Y+3,R+1,R,ink);oval(X,Y,R,R,shade(Y-R,R*2,ice,steel,ink,ice));
      oval(X,Y,R-2,R-2,c);oval(X,Y,21,21,ink);
      for(let j=0;j<12;j++){
        const a=j*tau/12+hit*.33*(i?-1:1);
        oval(X+(R-3)*cos(a),Y+(R-3)*sin(a),1.25,1.25,cream);
      }
      box(X-25,Y-22,50,12,4,c);text(i?'ВЛИТО':'СОЗДАНО',X,Y-16,11,ink,44);
      text(v,X,Y+1,26,cream,36);
      box(X-19,Y+12,38,13,5,ink);
      if(change)poly(col,X-15,Y+18+4*change,X-7,Y+18+4*change,X-11,Y+18-4*change);
      else text('=',X-11,Y+18,14,col,9);
      text(prev[i],X+5,Y+18,13,ice,22);
    }
  }

  function resources(){
    ribbon(d.name||'—');
    if(!d.metrics?.length)return notice(d.status);
    const slots=[[30,36],[98,36],[104,82],[64,104],[24,82]];
    const order=[0,2,4,1,3].filter(i=>i<d.metrics.length);
    const points=order.map((i,j)=>{
      const [x,y]=slots[i],a=Math.atan2(64-y,64-x),v=d.metrics[i][1];
      const distance=24+5*unit(v/100);
      return [j/order.length,x+distance*cos(a),y+distance*sin(a),1+5*unit(v/100)];
    });
    points.push([1,...points[0].slice(1)]);
    const u=phase(t+.06);
    d.metrics.slice(0,5).forEach(([key,v],i)=>{
      const [x,y]=slots[i],f=unit(v/100),k=kick(u,order.indexOf(i)/order.length);
      const c=v==null?grey:v>=90?red:[blue,gold,jade,'#ff8b38','#bc99ff'][i];
      const r=17+5*f+(v==null?0:k*(1+3*f));
      if(v>=90)star(x,y,r+4,red,12,k*.25);
      oval(x,y+3,r+1,r,ink);oval(x,y,r,r,shade(y-r,2*r,ice,steel,ink,ice));
      oval(x,y,r-1.6,r-1.6,ink);
      for(let j=0;j<16;j++){
        const a=PI*.5+j*tau/16+.28*k*f;
        const b=r-3;
        line(j<Math.ceil(16*f)?c:'#374562',3.3,x+b*cos(a),y+b*sin(a),x+b*cos(a+.15),y+b*sin(a+.15));
      }
      box(x-17,y-13,34,12,4,c);text(key,x,y-7,11,ink,31);
      box(x-17,y-1,34,15,4,v>=90?'#9c102a':ink);
      text(v==null?'—':v+(/TEMP$/i.test(key)?'°':'%'),x,y+6,16,v==null?grey:cream,32);
    });
    ball(...fly(u,points),5.5);
  }

  function uptime(){
    if(!d.rows?.length)return notice('НЕТ САЙТОВ');
    const color=s=>({up:mint,down:red,warn:gold}[s]||grey);
    const rows=d.rows.slice(0,5);
    rows.forEach(({name,state,history},i)=>{
      const y=13+(i-(rows.length-1)/2)*25+51,c=color(state);
      const u=phase(t*2+hash(name)%53/53),k=kick(u,.45);
      const bad=state==='down',warn=state==='warn',off=c===grey;
      poly(ink,0,y-12,96,y-12,87,y+12,0,y+12);
      text(name,28,y-5,12,cream,52,true);
      const checks=(history||[]).slice(-14);
      for(let j=0;j<14;j++){
        const x=5+6*j,s=checks[j+checks.length-14];
        box(x-2.4,y+2,4.8,7,1.4,j<14-checks.length?'#283449':color(s));
        if(s)line(ice,.7,x-1,y+3,x+1,y+3);
      }
      rail(57,y+1,91,y-1,103,y-5);
      const x=111+(off?0:k*(bad?7:warn?6:3));
      line(ink,7,x,y,126,y);line(c,3,x,y,126,y);
      if(bad||warn)star(x,y,11+2*k,c,8,k*.45);
      lamp(x,y,off?6:8,c);
      if(bad)line(ink,2.6,x-4,y,x+4,y);
      else if(warn)text('!',x,y,14,ink,6);
      else if(off)text('?',x,y,10,ink,6);
      else line(ink,2,x-4,y,x-1,y+3,x+4,y-3);
      const a=bad?2:warn?1:0;
      const p=fly(u,[[0,60,y-4],[.45,99,y-6,1],[.61,86-11*a,y-4,2],[.73,88-8*a,y-5,1],[1,60,y-4,1]]);
      ball(off?60:p[0],off?y-4:p[1],4,c);
    });
  }

  function paseo(){
    if(!d.rows?.length)return notice('PASEO OFF');
    const rows=d.rows.slice(0,3),colors=[blue,gold,mint,'#ff6672'];
    rows.forEach(({name,agents:a,status},i)=>{
      const y=64+(i-(rows.length-1)/2)*42,n=hash(name),u=phase(t*(a?.[3]?4:2)+n%67/67);
      const [busy,ask,done,err]=a||[],rest=a&&!err&&!busy&&!ask;
      const c=!a?grey:err?red:busy?blue:ask?gold:done?mint:steel;
      const k=kick(u,.42),lift=!a?0:rest?1+sin(q+n%7):err?7+5*k:busy?4+9*k:10+4*k;
      poly(ink,35,y-4,48,y-19,128,y-19,128,y+19,40,y+19);
      poly(c,41,y-4,51,y-18,124,y-18,119,y-4);
      text(name,83,y-11,13,ink,65,true);
      if(!a)text(status||'PASEO OFF',84,y+7,14,grey,78,true);
      else a.forEach((v,j)=>text(v,52+j*21,y+7,19,colors[j],19));
      const X=18,Y=y+6-lift;
      rail(3,y+17,18,y+13,36,y+17);
      for(let j=0;j<4;j++){
        const h=(y+14-Y)/4;
        line(steel,3,X-6,Y+j*h,X+6,Y+(j+1)*h);
        line(ice,1,X-6,Y+j*h-1,X+6,Y+(j+1)*h-1);
      }
      if(err)star(X,Y,14+2*k,gold,8,k);
      oval(X,Y+2,13,10,ink);oval(X,Y,13,10,shade(Y-10,20,cream,c,c,ink));
      line(cream,2,X-12,Y+5,X+12,Y+5);
      if(!a)line(ink,3,X-6,Y-5,X+6,Y+4);
      else if(err||(!busy&&ask))text(err?'!':'?',X,Y-2,14,ink,10);
      else star(X,Y-2,6,ink,4+n%4,busy?tau*(u+.2*k):n%6);
      if(a){
        const [x,b]=fly(u,[[0,35,y+11],[.42,32,y-1,err?11:busy?6:10],[.65,39,y+9,4],[1,35,y+11,3]]);
        ball(rest?34:x,rest?y+11+sin(q):b,5,c);
      }
      if(busy&&ask){lamp(40,y-12-3*k,5,gold);text('?',40,y-12-3*k,9,ink,6)}
    });
  }

  function calendar(){
    if(!d.clock&&d.minutes==null)return notice(d.title);
    const c=d.urgent?red:d.warning?gold:jade,clock=!!d.clock;
    ribbon(clock?d.date:d.live?'ДО КОНЦА':'ДО СТАРТА',c);
    if(d.stale){lamp(114,8,7,red);text('!',114,8,13,ink,8)}
    const y=clock?38:33,h=clock?40:32;
    box(3,y-h/2-2,122,h+5,6,ink);
    const reel=shade(y-h/2,h,'#987560',cream,'#fffdf1',cream,'#ac793e');
    if(clock){
      const digits=d.clock.replace(':','').padStart(4,'0');
      [18,45,83,110].forEach((x,i)=>{
        box(x-12,y-h/2,24,h,3,reel);text(digits[i],x,y,38,ink,22);
        line('#39212860',1,x-12,y,x+12,y);
      });
      for(const dy of [-6,6])lamp(64,y+dy,2.6,red);
    }else{
      box(6,y-h/2,116,h,4,reel);text(d.duration,64,y,28,ink,111);
      line('#39212850',1,6,y,122,y);
    }
    const minute=clock?Number(d.clock.slice(-2)):0;
    const base=clock?94:79,u=d.stale?.4:phase(t*(d.urgent?3:d.warning?2:1)+.08);
    const impact=kick(u,.25)+kick(u,.79),r=8+impact*2;
    rail(6,base-25,12,base-6,45,base+3);rail(122,base-25,116,base-6,83,base+3);
    const gear=tau*(Math.floor(u*2)+unit((phase(u*2)-.5)*5))/8;
    for(let i=0;i<8;i++){
      const a=i*PI/4+gear+.26*impact;
      line(clock&&i<Math.ceil(minute*8/60)?jade:gold,3,64+7*cos(a),base-19+7*sin(a),64+(r+3)*cos(a),base-19+(r+3)*sin(a));
    }
    lamp(64,base-19,r,c);
    star(64,base-19,r*.76,ink,4,gear+.26*impact);
    bat(20,base-9,.31-.62*kick(u,0),30,red);
    bat(108,base-9,PI-.31+.62*kick(u,.53),30,red);
    ball(...fly(u,[[0,43,base-12],[.13,27,base-23,3],[.25,50,base-17],
      [.4,64,base-5,-2],[.53,86,base-12],[.68,105,base-23,3],[.79,78,base-17],[.91,65,base-5,-2],[1,43,base-12]]),5.5,gold);
    box(2,base+5,124,122-base,5,ink);
    if(!clock){
      const x=10+108*unit((d.progress||0)/100);
      line(steel,3,10,86,118,86);line(c,4,10,86,x,86);ball(x,86,4,c);
    }
    text(d.title,64,clock?106:97,14,cream,118,true);
    text(clock?d.subtitle:d.range,64,clock?120:109,12,c,116,true);
    if(!clock){
      text(d.next?.time||'—',18,121,11,gold,31);
      text(d.next?.name,71,121,11,ice,68,true);
      box(106,115,20,12,4,c);text(d.count??'—',116,121,11,ink,18);
    }
  }
  try{
    ({'github-activity':github,'host-resources':resources,uptime,paseo,calendar})[id]();
  }finally{g.restore()}
}
module.exports={paint};
