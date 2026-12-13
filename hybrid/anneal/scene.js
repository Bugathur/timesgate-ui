// Anneal. All distances, including the optical model, are in display pixels.
const {sin,cos,sqrt,abs,min,max,floor,PI}=Math;
const tau=2*PI, sat=x=>max(0,min(1,x)), bell=x=>max(0,1-x*x)**2;
const ease=x=>sat(x)**2*(3-2*sat(x));
const breath=q=>(1-cos(q))*.5;
const snow='#fff9e8',ice='#69ebff',gold='#ffd744',mint='#52ffac',red='#ff4358',ash='#a6adbb';
const signal=s=>({up:mint,warn:gold,down:red})[s]||ash;
const seed=name=>Array.from(name||'').reduce((n,c)=>(n*31+c.codePointAt(0))>>>0,0);

// Radii of the revolving wall from lip to foot. A narrow, hot gather
// stretches first; the shoulder catches up as pressure reaches the bulb.
function profile(k,u,pressure){
  const circle=sqrt(max(0,4*u*(1-u)));
  switch(k){
    case 1:return .19+.81*sqrt(max(0,1-((1-u)/(.32+.14*pressure)-1)**2)); // round flask
    case 2:return .22+.46*bell(u/.19)+.78*ease((u-.18)*2.1)-.37*ease((u-.85)*7)+.21*pressure*bell((u-.37)*6);
    case 3:return .14+.89*circle*ease(u*(1.27+.54*pressure)); // pear
    case 4:return .12+.86*(1-ease(u*(1.94-.72*pressure)))+.55*ease((u-.81)*6); // coupe
    case 5:return .32+.68*ease((u-.19)*(3+4*pressure))-.14*ease((u-.87)*8);
    case 6:return circle*(.81+.42*(u-.5));
    default:return circle;
  }
}

// Sample the scene behind the curved wall, not the pixels just shaded.
// Two narrow shop windows reflect on the near wall, the orange furnace
// appears inverted inside it. The second moving arc is the back surface.
function optics(g,objects){
  const frame=g.getImageData(0,0,128,128),p=frame.data,back=p.slice();
  for(const {x,y,w,h,c,k=0,turn=0,heat=0,pressure=0} of objects){
    const dye=[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));
    for(let j=max(0,floor(y-h));j<min(128,y+h);j++){
      const v=(j+.5-y)/h,u=(v+1)*.5;
      if(u<0||u>1)continue;
      const r=w*profile(k,u,pressure),slope=w*(profile(k,min(1,u+.014),pressure)-profile(k,max(0,u-.014),pressure))/(.056*h);
      const ny=-slope/sqrt(1+slope*slope),latitude=sqrt(1-ny*ny);
      for(let i=max(0,floor(x-r));i<min(128,x+r);i++){
        const a=(i+.5-x)/max(.1,r),z=sqrt(max(0,1-a*a))*latitude;
        const nx=a*latitude,edge=1-z;
        const groove=sin(14*a+turn+v*3)*(k===2||k===5?.048:.012);
        const f=nx+groove+.075*sin(turn)+ny*.18;
        const window=(bell((f+.54)*13)+.53*bell((f+.69)*26))*bell((ny+.32)*1.48);
        const glint=bell((f+.32)*14)*bell((ny+.58)*10);
        const kiln=bell((f-.72)*9)*(.5+.5*bell(ny*2))+.7*bell((ny+.82)*10);
        const ring=bell((z-.4)*10),focus=bell((z-.65+.15*nx)*6)*sat(.68+ny-nx*.56);
        const white=window+glint+ring*.16+edge**6*.41+.43*bell((z-.31)*27)*sat(ny-nx);
        const tint=.085+.46*edge+.76*ring+1.12*focus+.33*bell((f+.78)*6);
        const fire=kiln+heat*(.12+.66*edge+.25*focus+.3*sat(-ny));
        const ref=4*(min(127,max(0,floor(j-ny*h*1.54))) *128+min(127,max(0,floor(i-f*r*1.64))));
        const o=4*(j*128+i),alpha=sat(r-abs(i+.5-x)+.65);
        for(let l=0;l<3;l++){
          const value=back[ref+l]*(.12+.46*z)+dye[l]*tint*(1-.46*sat(heat))+white*(l?272:246)+fire*(l===0?255:l===1?116:28);
          p[o+l]+=(min(255,value)-p[o+l])*alpha;
        }
      }
    }
  }
  g.putImageData(frame,0,0);
}

function paint(g,id,d,t){
  const q=t*tau;
  g.save();
  g.lineJoin=g.lineCap='round';
  function line(c,w,...xy){
    g.beginPath();for(let i=0;i<xy.length;i+=2)g.lineTo(xy[i],xy[i+1]);
    g.strokeStyle=c;g.lineWidth=w;g.stroke();
  }
  function oval(x,y,w,h,c){
    g.beginPath();g.ellipse(x,y,w,h,0,0,tau);g.fillStyle=c;g.fill();
  }
  function glow(x,y,r,c){
    const a=g.createRadialGradient(x,y,0,x,y,r);
    a.addColorStop(0,c);a.addColorStop(1,c.slice(0,7)+'00');oval(x,y,r,r,a);
  }
  function type(s,x,y,size,c=snow,width=122,stroke=2.6){
    g.font=`600 ${size}px "oswald","oswaldCyr","DejaVu Sans",sans-serif`;
    g.textAlign='center';g.textBaseline='alphabetic';
    const b=Math.round(y+g.measureText('H0').actualBoundingBoxAscent*.5);
    if(stroke){g.lineWidth=stroke;g.strokeStyle='#090610ef';g.strokeText(String(s??''),x,b,width)}
    g.fillStyle=c;g.fillText(String(s??''),x,b,width);
  }
  function pipe(x,y,end){
    line('#231821',6,x,y,end,y);line('#916459',3.8,x,y,end,y);
    line('#ffe6ac',.9,x,y-1,end,y-1);line('#3e2732',1,x,y+1,end,y+1);
    glow(end,y,12,'#ff4400c0');oval(end,y,2,4,'#ffb441');
  }
  function lip(x,y,r,c){
    oval(x,y,r+1,2.4,c);oval(x,y-.4,r-1,1.3,'#21131d');
    line(snow,1,x-r*.7,y+1,x-r*.22,y+1.6);
  }
  function notice(s){
    optics(g,[{x:64,y:66,w:40,h:38,c:ash,turn:q}]);
    line(ash,2,40,39,86,92);type(s||'НЕТ ДАННЫХ',64,66,16,snow,118,4);
  }
  function resources(){
    if(!d.metrics?.length){notice(d.status);type(d.name,64,10,15);return}
    // Different depth planes: two vessels on the back rail, a fluted vase,
    // then the stemmed cup and heavy squared decanter on the marver.
    const forms=[ [22,44,21,24,1,'#ff8822'],[64,59,21,38,2,'#00e4ed'],
      [106,48,21,32,3,'#d867ff'],[27,88,26,18,4,'#3994ff'],[99,104,27,19,5,'#4dff92'] ];
    const walls=[];
    forms.forEach(([x,cy,r,b,k,color],i)=>{
      const v=d.metrics[i]?.[1],valid=Number.isFinite(v),high=v>=90;
      const a=valid?sat(v/100):0,phase=q-i*.66;
      const push=breath(phase),expand=breath(phase-.54);
      const c=!valid?ash:high?red:color;
      const w=r*(.57+.26*a+(.035+.135*a)*expand);
      const h=b*(.75+.13*a+(.045+.075*a)*push),base=cy+b+(i===3?15:0);
      const y=base-h,top=y-h;
      const heat=valid?a*(.28+.58*push)+(high?.62:0):0;
      oval(x,base,w+3,3,'#030108df');glow(x,base-3,w,c+'65');
      if(i===3){
        line('#61bcff',2.4,x,base-3,x,122);line(snow,.8,x-1,base-3,x-1,122);
        lip(x,123,17,c);
      }
      if(i===0||i===2){
        const end=x+(i===0?-1:1)*top*.52;
        line('#543844',4,end,-2,x,top+2);line('#d69972',1,end-1,-2,x-1,top);
        if(valid){glow(x,top,9,'#ff4400bd');line('#ffd363',2,x,top,x,top+2+push*7*a)}
      }
      glow(x,top+6,w,high?'#ff2100d0':c+'52');
      walls.push({x,y,w,h,c,k,turn:phase,heat,pressure:a*(.35+.65*expand)});
    });
    optics(g,walls);
    walls.forEach(({x,y,w,h,k,c,pressure},i)=>{
      const [key,v]=d.metrics[i]||['',null],valid=Number.isFinite(v);
      lip(x,y-h,w*profile(k,0,pressure),v>=90?'#ff5324':c);
      if(k!==3)lip(x,y+h-1,w*profile(k,1,pressure),c);
      const cy=forms[i][1]+(i===3?5:2);
      type(key,x,cy-7,11,v>=90?'#ff9071':snow,36);
      type(valid?v+(key.endsWith('TEMP')?'°':'%'):'—',x,cy+7,17,valid?snow:ash,39,3.3);
    });
    type(d.name,64,8,15,snow,115);
  }
  function uptime(){
    if(!d.rows?.length)return notice('НЕТ САЙТОВ');
    const rows=d.rows.slice(0,5),step=128/rows.length;
    const walls=[];
    rows.forEach(({name,state,history},i)=>{
      const x=step*(i+.5),c=signal(state),phase=q+seed(name)%19;
      const drop=breath(phase),down=state==='down',warn=state==='warn',up=state==='up';
      const end=x+(warn?6:up?2:0)*sin(phase),y=down?101+15*drop:up?101+8*drop:104;
      type(name,x,8,12,snow,step-2);
      line('#ac7762',1.3,x,15,x,87,end,96);
      for(let j=0;j<14;j++){
        const sy=18+j*5.25,b=signal(history?.[history.length+j-14]);
        const flare=bell((j-6.5+8*cos(phase))*.57),r=4+flare*3;
        oval(x,sy,r+1,2.65,'#140c15');oval(x,sy,r,2.15,b);
        oval(x,sy,r*.74,1.55,'#0e122967');oval(x-1,sy-.7,1.35,.55,snow);
        if(flare>.1)oval(x+2,sy+.3,flare*2,flare*1.4,snow);
      }
      if(down){line(red,2.5,x,89,end,y-8);glow(end,y,18,'#ff22009c')}
      if(warn)glow(end,y,15,'#ffbd0066');
      walls.push({x:end,y,w:warn?6:9,h:down?10:up?12+3*drop:11,c,k:6,turn:phase});
    });
    optics(g,walls);
    walls.forEach(({x,y,c},i)=>{
      oval(x,y+3,5,5,c);oval(x-1.6,y+1,1.4,1,snow);
      if(rows[i].state==='down')line('#390316',1.6,x-5,y-3,x+1,y,x-2,y+4,x+5,y+7);
      if(c===ash)line('#252131',2,x-4,y+3,x+4,y+3);
    });
  }
  function paseo(){
    if(!d.rows?.length)return notice('PASEO OFF');
    const rows=d.rows.slice(0,3),walls=[],labels=[];
    rows.forEach(({name,agents:a,status},i)=>{
      const y=64+(i-(rows.length-1)/2)*42,n=seed(name),phase=q+n%23;
      const error=a?.[3],busy=a?.[0],ask=a?.[1],p=breath(phase);
      const c=!a?ash:error?red:busy?ice:ask?gold:mint;
      // Glass is gathered on a vertical punty, between the two pairs of figures.
      let x=64,cy=y+6,w=11,h=9;
      if(!a){line(ash,2,64,y-6,64,y);line(ash,2,64,y+12,64,y+19)}
      else{
        if(error){cy=y+6-2*p;w=13+4*p;h=9+3*p;
          for(let j=0;j<8;j++){
            const r=j*PI/4,b=13+7*p;
            line(red,2,x+10*cos(r),cy+9*sin(r),x+b*cos(r),cy+.68*b*sin(r));
          }
        }else if(busy){w=8+10*p;h=7+6*breath(phase-.6);cy=y+6}
        else if(ask){cy=y+9-7*p;h=10;w=12}
        else {cy=y+10;w=a[2]?15:9;h=5+p}
        g.save();g.translate(x,y+21);g.rotate(-PI/2);pipe(0,0,y+23-cy-h);g.restore();
        glow(x,cy,20,c+'67');
        walls.push({x,y:cy,w,h,c,k:[0,6,5][n%3],turn:phase,heat:error?.92:busy?.54*p:0});
      }
      labels.push(()=>{
        if(!a){line(ash,2,55,y+12,73,y);type(status||'PASEO OFF',64,y+7,14,ash,90)}
        else{
          if(error||ask){const sx=error||!busy?x:79,sy=error||!busy?cy:y-3-3*p;
            glow(sx,sy,10,error?'#ff1b00':'#ffb400');type(error?'!':'?',sx,sy,18,error?snow:gold,12)}
          else if(busy)oval(x+sin(phase)*w*.55,cy+cos(phase)*h*.55,3,2,snow);
          else line(mint,1.5,x-8,cy,x+7,cy);
          a.slice(0,4).forEach((v,j)=>type(v,[11,33,95,117][j],y+7,20,[ice,gold,mint,red][j],20));
        }
        type(name,64,y-14,13,snow,100);
      });
    });
    optics(g,walls);labels.forEach(draw=>draw());
  }
  function github(){
    type(d.week?'PR · НЕДЕЛЯ':'PR · СЕГОДНЯ',47,9,14,snow,87);
    type(d.stale?'СТАР.':d.entry?'LIVE':'API',108,9,11,d.stale||!d.entry?red:mint,33);
    if(!d.entry)return notice(d.message||'ОШИБКА API');
    const e=d.entry,walls=[];
    [[e.created,e.previousCreated],[e.merged,e.previousMerged]].forEach(([v,prev],i)=>{
      const y=43+i*55,dir=i?-1:1,base=i?110:18;
      const amount=v/(v+(d.week?19:4)),r=8+14*sqrt(amount),travel=v?breath(q+i*.6):0;
      // The two gatherers share the furnace. Each pull heats the opposite pipe.
      if(v)glow(i?0:128,i?43:98,14+24*amount*travel,'#ff6300b0');
      const delta=v-prev,c=i?'#cc74ff':ice;
      const x=base+dir*(i?8+10*travel:5+13*travel),small=base+dir*(i?41-24*travel:21+25*travel);
      const sy=y-Math.sign(delta)*(i?1-travel:travel)*13;
      pipe(i?133:-5,y,x-dir*r*.77);
      if(v){
        const join=i?travel:1-travel;
        if(join>.22)line(c,1+12*ease((join-.22)*1.4),x,y,small,sy);
        glow(small,sy,r,'#ff6500a0');
        walls.push({x:small,y:sy,w:r*(i?.65:.29+.18*travel),h:r*.58,c,turn:q,heat:.68});
      }
      walls.push({x,y,w:r*(i?1+.13*travel:1),h:r*(.94+.14*travel),c,turn:q,heat:v?.18+.4*travel:0});
      const cx=i?30:98;
      type(i?'ВЛИТО':'СОЗДАНО',cx,y-17,12,c,54);
      type(v,cx,y+1,26,snow,51);
      type((delta>0?'+'+delta:delta<0?delta:'=')+'  ('+prev+')',cx,y+20,12,delta>0?mint:delta<0?red:ash,56);
    });
    optics(g,walls);
  }
  // Use the real font as a mould. A blurred coverage gradient gives each
  // stroke its own rounded edge, including the two stationary colon beads.
  function crystal(value,cy,sz,c){
    type(value,64,cy+1,sz,'#103451',119,4);
    const frame=g.getImageData(0,0,128,64),p=frame.data;
    g.fillStyle='#000';g.fillRect(0,0,128,64);type(value,64,cy,sz,'#fff',119,0);
    const mask=g.getImageData(0,0,128,64).data;
    const dye=[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));
    for(let y=1;y<63;y++)for(let x=1;x<127;x++){
      const i=4*(y*128+x),alpha=mask[i]/255;
      if(!alpha)continue;
      let dx=0,dy=0;
      for(let j=-3;j<=3;j++)for(let k=-3;k<=3;k++){
        const weight=(mask[i+4*(j*128+k)]||0)/(255*(1+j*j+k*k));
        dx-=k*weight;dy-=j*weight;
      }
      const spec=bell((dx*.17+dy*.13+.72)*4),rim=sat((dx*dx+dy*dy)/24);
      const band=bell((y-cy-1+.04*x)*.57),shine=bell((x-64-58*cos(q)-.36*(y-cy))*.12);
      const light=.48+.34*rim+.19*cos((y-cy)*.39);
      for(let l=0;l<3;l++){
        const col=light*dye[l]+(spec+.39*band+.3*shine)*255+54+rim*sat(dy*.22)*(l===0?175:55);
        p[i+l]+=(min(255,col)-p[i+l])*alpha;
      }
    }
    g.putImageData(frame,0,0);
  }
  function calendar(){
    if(!d.clock&&!d.duration)return notice(d.message);
    const clock=!!d.clock,c=d.urgent?red:d.warning?gold:ice;
    type(clock?d.date:d.live?'ДО КОНЦА':'ДО СТАРТА',d.stale?47:64,8,13,c,d.stale?89:120);
    if(d.stale)type('СТАР.',109,8,11,red,33);
    const value=d.clock||d.duration,sz=clock?46:37,cy=clock?39:34;
    crystal(value,cy,sz,c);
    const y=clock?85:69,x=clock?18+92*Number(d.clock.slice(-2))/59:9+110*sat((d.progress||0)/100);
    const h=clock?9:5,start=clock?58:50,phase=d.stale?0:(t*(d.urgent?3:d.warning?2:1)+.25)%1;
    const grow=ease(phase*2.7),fall=ease((phase-.38)*3.2),impact=bell((phase-.72)*4);
    line('#583a41',4,8,y,120,y);line('#ffb571',1,8,y-1,120,y-1);
    if(!clock)line(c,4,8,y,x,y);
    const drop=start+h*grow+fall*(y-start-h),r=h*grow*(1-ease((phase-.62)*9));
    if(phase<.52)line('#ff9444',2,x,start,x,start+h*grow*(1-ease((phase-.38)*8)));
    glow(x,y,17+12*impact,'#ff4400a8');
    const walls=[{x,y,w:(clock?19:6)+impact*h,h:h*(.45-.2*impact),c,heat:impact,turn:q}];
    if(r>.4)walls.push({x,y:drop,w:r*.76,h:r,c,k:6,heat:1,turn:q});
    optics(g,walls);
    const title=String(d.title||'');
    if(title.length>22){
      const middle=Math.floor(title.length/2),space=title.indexOf(' ',middle-4);
      const cut=space>0&&space<=middle+5?space:middle;
      type(title.slice(0,cut),64,clock?96:79,10,snow,122,1.7);
      type(title.slice(cut).trim(),64,clock?107:89,10,snow,122,1.7);
    }else type(title,64,clock?101:83,16,snow,122);
    type(clock?d.subtitle:d.range,64,clock?119:99,14,gold);
    if(!clock){
      type(d.next?.time||'—',18,117,12,c,34);type(d.next?.name,71,117,12,snow,67);
      type('+'+(d.count??0),116,117,12,mint,21);
    }
  }
  try{({uptime,paseo,calendar,'host-resources':resources,'github-activity':github})[id]?.()}
  finally{g.restore()}
}
module.exports={paint};
