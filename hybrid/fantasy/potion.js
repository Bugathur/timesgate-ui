const {brushes,behavior}=require('../sunbreak/cast');
const {calendarDuration}=require('../../dashboard/duration');
const {sin,cos,PI,min,max}=Math;
const gold='#ffdc73',cream='#fff6d8',mint='#66ffab',red='#ff5269',blue='#60eaff',pink='#ff85f6',ink='#120b25';
const status=s=>({up:mint,warn:gold,down:red}[s]||'#9292a8');

module.exports=function(g,id,d,t){
  g.save();
  const {box,oval,line,poly,text}=brushes(g),q=2*PI*t;
  const wall=g.createRadialGradient(63,57,4,63,57,89);
  wall.addColorStop(0,'#46235b');wall.addColorStop(1,'#0e071c');
  box(0,0,128,128,wall);
  for(let i=0;i<36;i++)box(i*37%127,i*73%128,1,1,'#ac6eb6');
  function star(x,y,r,c){
    poly(c,0,x-r,y,x-r*.23,y-r*.22,x,y-r*1.35,x+r*.23,y-r*.22,x+r,y,x+r*.23,y+r*.22,x,y+r*1.35,x-r*.23,y+r*.22);
  }
  function shelf(y){
    box(0,y,128,5,'#582644');box(0,y,128,1.5,'#d07857');
    for(let i=0;i<6;i++)box(i*23+4,y+2,11,1,'#8e4050');
  }
  function pot(x,y,r,c){
    oval(x,y+5,r,10,'#090819');oval(x,y+6,r-3,8,'#393054');
    oval(x,y,r+1,4,gold,1);oval(x,y,r-1,3,c);
    for(let j=0;j<4;j++){
      const u=(2*t+j*.27)%1,a=x+sin(j*4+q)*r*.66;
      oval(a,y-10*u,2*(1-u),2*(1-u),c);
    }
    star(x,y+8,3,gold);
  }
  function frog(x,y,name,a,scale=1){
    const h=Array.from(name||'').reduce((n,s)=>(31*n+s.codePointAt(0))>>>0,0);
    const m=behavior(a),sleep=m==='nap',call=m==='alarm',work=m==='type',ask=m==='wave';
    const p=q+h%13,b=(1-cos(p*2))/2,skin=['#93ed59','#60dfa1','#cfeb50'][h%3];
    const cap=['#a36aff','#fb538e','#477afd','#ed7737','#be52e7'][h%5];
    g.save();g.translate(x,y);g.scale(scale,scale);
    oval(0,14,18,3,'#080514');
    if(!a){
      oval(0,10,16,5,'#746482');poly('#746482',1,-11,10,-5,-5,9,-12,5,-4,11,10);
      line(red,3,-13,13,13,-13);g.restore();return;
    }
    const lift=call?5*b:work?2*sin(3*p):sleep?-2+b:2*b;
    oval(-9,12,6,3,skin,1);oval(9,12,6,3,skin,1);
    oval(0,7-lift/2,12,9,skin,1);oval(0,9-lift/2,8,6,'#ffe999');
    for(const s of [-1,1]){
      const tip=call?-4-11*b:ask&&s>0?1-13*b:10;
      line(skin,3,s*9,7-lift,s*16,tip);oval(s*16,tip,2.4,2,skin);
    }
    g.save();g.translate(0,-lift);g.rotate(sleep?.14:sin(p*2)*.07);
    poly(cap,1,-11,-6,-4,-17,7,-19,3,-15,11,-6);
    oval(0,-7,15,3,cap,1);star(0,-12,3,gold);
    oval(0,2,14,8,skin,1);
    for(const s of [-1,1]){
      oval(7*s,-3,6,6,skin,1);
      if(sleep||sin(2*p)>.985)line(ink,1.6,s*7-3,-3,s*7,-2,s*7+3,-3);
      else {oval(s*7,-3,4,4,cream);oval(s*7+(work?1:0),work?-2:-3,2,2.8,ink);oval(s*7,-4,.8,.8,cream)}
      oval(10*s,4,2,1.3,'#ff987e');
    }
    if(call){oval(0,5,6,2+3*b,'#591536');oval(0,6+b,4,1+b,red)}
    else line(ink,1.2,-5,4,0,5,5,4);
    g.restore();
    if(work){
      line('#df9956',2.6,6+7*sin(3*p),-3+2*cos(3*p),7,10);
      pot(6,9,9,blue);
    }
    if(sleep)text('z',15,-8-6*b,10+3*b,mint,9);
    if(call||ask||a[1])text(call?'!':'?',17,-12+2*sin(p*3),16,call?red:gold,9);
    g.restore();
  }
  function flask(key,v,i){
    const x=i<2?32+i*64:21+43*(i-2),y=i<2?15:70,r=i<2?29:19;
    const hot=v>=90,f=min(1,max(0,(v??0)/100)),p=q+i;
    const c=hot?red:[blue,pink,mint,'#ffa944','#b690ff'][i];
    g.save();g.translate(x,y);
    const pop=hot?7*max(0,sin(3*p))**2:0;
    box(-6,-pop,12,7,'#c87946',2,1);box(-5,1-pop,10,2,gold);
    box(-8,4,16,12,'#644979',2);box(-10,4,20,3,'#d0befa',1);
    g.beginPath();
    if(i===0)g.ellipse(0,30,r,21,0,0,PI*2);
    else if(i===2)g.roundRect(-r,10,2*r,41,6);
    else {
      const w=i===1?10:i===3?15:8;
      g.moveTo(-w,10);g.lineTo(w,10);g.lineTo(r,i===1?38:22);
      g.lineTo(r-2,46);g.lineTo(r-6,51);g.lineTo(6-r,51);g.lineTo(2-r,46);g.lineTo(-r,i===1?38:22);g.closePath();
    }
    g.fillStyle='#36244d';g.fill();g.strokeStyle=hot?red:'#c9b9ff';g.lineWidth=2;g.stroke();g.clip();
    const surface=50-39*f;
    if(v!=null){
      const wave=[];
      for(let j=-r;j<=r;j++)wave.push(j,surface+sin(j*.21+p*3)*(1+f*2));
      poly(c,0,...wave,r,55,-r,55);line(cream,1.2,...wave);
      for(let j=0;j<4+f*12;j++){
        const u=(t*(hot?5:2)+j*.377)%1;
        const a=(r-3)*sin(j*7)+2*sin(p*2+j),b=51-u*39*f;
        oval(a,b,1+j%3,1+j%3,'#39095855');oval(a-.6,b-.7,.8,.8,cream);
      }
    }
    box(2-r,14,3,26,'#ffffff88',2);
    box(-r+5,18,2*r-10,27,'#100921dd',6);
    text(key,0,24,11,hot?'#ff8b89':gold,2*r-10);
    text(v==null?'—':v+(key.endsWith('TEMP')?'°':'%'),0,37,16,cream,2*r-9);
    g.restore();
  }
  function render(){
    const empty=s=>{frog(64,49,'fog',null,1.6);text(s||'НЕТ ДАННЫХ',64,91,15,cream,120)};
    if(id==='host-resources'){
      if(!d.metrics?.length)return empty(d.status);
      shelf(67);shelf(123);
      d.metrics.slice(0,5).forEach(([k,v],i)=>flask(k,v,i));
      text(d.name,64,7,14,cream,99);return;
    }
    if(id==='paseo'){
      if(!d.rows?.length)return empty('PASEO OFF');
      d.rows.slice(0,3).forEach(({name,agents,status},i)=>{
        const y=22+42*i;
        shelf(y+17);frog(21,y+2,name,agents,.89);
        text(name,85,y-12,13,cream,81);
        if(!agents)text(status||'PASEO OFF',85,y+6,13,'#c0b9d1',78);
        else agents.forEach((v,j)=>text(v,53+21*j,y+6,18,[blue,gold,mint,red][j],20));
      });return;
    }
    if(id==='uptime'){
      if(!d.rows?.length)return empty('НЕТ САЙТОВ');
      const rows=d.rows.slice(0,5),bad=rows.some(r=>r.state==='down'),warn=rows.some(r=>r.state==='warn');
      rows.forEach(({name,state,history},i)=>{
        const y=9+17*i,c=status(state);
        text(name,20,y,12,cream,38);
        poly(c,0,46,y-7,51,y,46,y+7,41,y);star(45,y-1,2,cream);
        for(let j=0;j<14;j++){
          const x=55+j*5.25,b=y+1.6*sin(i+q*2-j*.54),s=history?.at(j-14);
          box(x-2,b-5,4,10,'#564165',2);box(x-2,b-3,4,8,status(s),2);
          box(x-1,b-2,1,2,cream);
        }
      });
      shelf(85);frog(25,111,'sage',bad?[0,0,0,1]:warn?[0,1,0,0]:[0,0,0,0]);
      const c=bad?red:warn?gold:mint;
      pot(87,112,29,c);
      const b=(1-cos(q*2))/2;
      for(let j=-1;j<=1;j++){
        const x=87+18*j,y=111-(13-j*j*5)*b;
        oval(x,y,5,5,c);oval(x-2,y-2,1,1,cream);
        if(b>.45)text(bad?'×':warn?'!':'✓',x,y,10,ink,9);
      }return;
    }
    if(id==='calendar'){
      const c=d.urgent?red:d.warning?gold:mint;
      text(d.clock?d.date:d.live?'ДО КОНЦА':'ДО СТАРТА',64,7,12,gold,98);
      if(d.stale)text('!',119,9,18,red,9);
      const clock=d.clock||calendarDuration(d.minutes);
      for(const dy of [2,0])text(clock,64,30+dy,d.clock?37:30,dy?'#9b438a':d.warning||d.urgent?c:cream,120);
      const b=(1-cos(q*(d.urgent?3:1)+1.2))/2,x=64+14*sin(q),y=72-10*b;
      for(let i=0;i<10;i++)star(64+52*sin(i*7+q),65+11*cos(i*3+q),1.6+sin(i+q),gold);
      oval(x,y,11,11,gold);oval(x+4,y-3,9,9,'#432154');
      if(b>.32)frog(x,y+1,'luna',d.urgent?[0,0,0,1]:d.warning?[0,1,0,0]:[0,0,0,0],min(.82,(b-.32)*2));
      pot(64,76,37,c);
      if(!d.clock){
        const end=12+104*min(1,max(0,(d.progress||0)/100));
        line('#785179',3,12,87,116,87);line(c,3,12,87,end,87);star(end,87,3,cream);
      }
      text(d.title,64,d.clock?101:97,15,cream,122);
      text(d.clock?d.subtitle:d.range,64,d.clock?118:110,13,c,120);
      if(!d.clock){text(d.next?.time||'—',18,122,11,gold,34);text(d.next?.name,72,122,11,cream,71);text(d.count,118,122,11,gold,17)}
      return;
    }
    if(!d.entry)return empty(d.message);
    text(d.week?'НЕДЕЛЯ':'СЕГОДНЯ',64,9,14,cream,83);star(114,9,5,d.stale?red:mint);
    const e=d.entry;
    [[e.created,e.previousCreated],[e.merged,e.previousMerged]].forEach(([v,prev],i)=>{
      const x=32+64*i,c=i?mint:pink,f=min(1,(v||0)/(d.week?50:10));
      const bloom=(1-cos(q+i*PI+1.4))/2,y=63-(18+10*f)*bloom;
      // One seed splits into petals; two vines entwine into one crystal.
      if(v>0){
        for(const s of [-1,1]){
          const a=x+s*(i?16:6)*bloom;
          line('#56bf84',3,x,70,a,(y+70)/2,x,y);
          oval(a+s*4,(y+72)/2,7,3,mint,1,-s*.55);
        }
        const r=3+9*bloom*f;
        if(i)poly(c,1,x,y-r*1.4,x+r,y,x,y+r*1.4,x-r,y);
        else for(let j=0;j<6;j++)oval(x+r*cos(j*PI/3+q),y+r*sin(j*PI/3+q),r*.58,r*.58,c,1);
        star(x,y,r*.85,gold);
      }
      pot(x,68,27,c);shelfForPot(x,v,c);
      text(i?'ВЛИТО':'СОЗДАНО',x,101,12,cream,58);
      const diff=v-prev;
      text(v==null||prev==null?'—':diff>0?'+'+diff:diff||'=',x,118,17,diff<0?red:diff>0?mint:gold,57);
    });
  }
  function shelfForPot(x,v,c){
    oval(x,80,24,13,ink);line(c,2,x-17,91,x+17,91);text(v??'—',x,80,20,cream,42);
  }
  render();g.restore();
};
