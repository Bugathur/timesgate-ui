const displayDuration = typeof module === 'undefined' ? calendarDuration : require('../dashboard/duration').calendarDuration;
// Fixed type positions. Only reflected light and the surrounding gauges move.
function overlay(g,name,id,d,t,style=name){
  const countdown=id==='calendar' && !d.clock ? displayDuration(d.minutes) : null;
  // `name` is the package theme id; style remains the compatible base family.
  const ice=style==='fjord',sea=style==='pelagia',space=style==='umbra';
  const themeVariants=['Blue Note','Chronomancer','Crystal Depths','Dewdrop','Great Wave','Living Type','Night Express','Rain Runner','Sweet Factory','Wildcard Hybrid'];
  const themeSeed=Array.from(name||'').reduce((n,c)=>(n*33+c.charCodeAt(0))>>>0,7);
  const variant=themeVariants.indexOf(name)>=0?themeVariants.indexOf(name):themeSeed%10;
  const face=ice?'oswald':sea?'comfortaa':'exo-2';
  const ink=ice?'#e4fffc':sea?'#f2edff':'#fff4da';
  const tint=ice?'#74ffdf':sea?'#81edff':'#ffb96b';
  const night=ice?'#031227':sea?'#08082a':'#10091c';
  const red='#ff697f',gold='#ffd46c',mint='#69ffd0',grey='#a1adc4';
  const status=d.stale?grey:d.urgent?red:d.warning?gold:tint;
  const colors=['#68ceff',gold,mint,red];
  function rect(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h)}
  function fade(y,end,alpha=.95){
    const c=g.createLinearGradient(0,y,0,end);
    c.addColorStop(0,night);c.addColorStop(.52,night+'df');c.addColorStop(1,night+'00');
    g.globalAlpha=alpha;rect(0,Math.min(y,end),128,Math.abs(y-end),c);g.globalAlpha=1;
  }
  function dot(x,y,r,c){g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()}
  function arc(x,y,r,start,end,c,w=1){
    g.beginPath();g.arc(x,y,r,start,end);g.strokeStyle=c;g.lineWidth=w;g.stroke();
  }
  function type(value,x,y,size,color=ink,width=122,tracking=0,align='center'){
    if(value==null||value==='')return;
    let str=String(value);
    g.font=(ice?'600 ':'700 ')+size+'px "'+face+'","'+face+'Cyr","DejaVu Sans",sans-serif';
    g.letterSpacing=tracking+'px';
    g.textBaseline='alphabetic';g.textAlign=align;
    // Data is never abbreviated. Shrink deterministically instead, including
    // Cyrillic, host names, statuses, resource values and GitHub counters.
    while(g.measureText(str).width>width && size>6){
      size-=1;
      g.font=(ice?'600 ':'700 ')+size+'px "'+face+'","'+face+'Cyr","DejaVu Sans",sans-serif';
    }
    const m=g.measureText('H0');
    g.fillStyle=color;
    g.shadowColor=night;g.shadowBlur=3;g.shadowOffsetY=1;
    g.fillText(str,x,Math.round(y+m.actualBoundingBoxAscent*.5),width);
    g.shadowBlur=0;g.shadowOffsetY=0;g.shadowColor='transparent';
  }
  function label(s,x,y,width=120,c=tint,align='center'){
    type(String(s||'').toUpperCase(),x,y,ice?11:10,c,width,ice?1.2:.55,align);
  }
  function bevel(x,y,w,c){
    for(let i=0;i<4;i++)rect(x+i*3,y-i,2,1,c);
    rect(x+10,y-3,w-10,1,c);
  }
  function heading(s,y=9){
    label(s,64,y,80,status);
    if(ice){rect(5,y,16,1,tint+'99');rect(107,y,11,1,tint+'99')}
    if(sea){for(const x of [18,110]){dot(x,y,1.4,tint);arc(x,y,4,0,6.29,tint+'77')}}
    if(space){bevel(2,y+2,18,tint);bevel(102,y+2,16,tint)}
  }
  function message(s){fade(128,70);label(s||'НЕТ ДАННЫХ',64,111,118,grey)}
  function luminous(value,x,y,size,width){
    const hue=g.createLinearGradient(0,y-size*.4,0,y+size*.45);
    hue.addColorStop(0,'#ffffff');hue.addColorStop(.52,ink);hue.addColorStop(1,tint);
    type(value,x,y,size,hue,width,ice?1:0);
  }
  if(id==='calendar'){
    if(d.clock){
      if(ice){
        fade(128,82);fade(0,24,.82);
        heading(d.date);
        // Keep a slim mirrored fragment of the numerals in the water.
        luminous(d.clock,64,74,37,110);
        const reflection=g.getImageData(10,78,108,11);
        for(let i=0;i<6;i++){
          const shift=Math.round(2*Math.sin(i*3+t*2*Math.PI));
          const row=reflection.data.subarray((10-i*2)*432,(11-i*2)*432);
          for(let j=0;j<108;j++){
            if(row[j*4+1]>185)rect(10+j+shift,90+i*2,1,1,'#93ffe4'+['70','55','44','30','22','18'][i]);
          }
        }
        type(d.title,64,106,13,status,120,.5);
        type(d.subtitle,64,121,11,ink,117,1.3);
      }else if(sea){
        fade(0,43);fade(128,89);
        luminous(d.clock,41,15,25,76);
        const [day,...date]=(d.date||'').split(',');
        type(day,105,8,10,status,41,.65);
        type(date.join(',').trim(),105,21,10,ink,43);
        type(d.title,64,104,13,ink,116);
        type(d.subtitle,64,120,10,tint,111,.5);
        for(const x of [9,119])dot(x,119,1.5,tint);
      }else{
        fade(0,32);fade(128,77);
        type(d.date,8,11,11,status,100,.9,'left');bevel(95,13,30,tint);
        luminous(d.clock,43,98,27,79);
        type(d.title,6,120,11,ink,64,0,'left');
        type(d.subtitle,124,120,10,status,56,0,'right');
        rect(6,111,116,1,tint+'77');
      }
    }else{
      fade(0,45);fade(128,81);
      const pct=Math.min(1,Math.max(0,d.progress/100||0));
      type(countdown,28,16,d.minutes>=60?15:18,ink,53);
      label(d.live?'До конца':'До старта',89,8,70,status);
      type(d.range,89,23,11,ink,72);
      if(sea){
        arc(64,63,32,.24,2.9,tint+'44',2);
        arc(64,63,32,.24,.24+2.66*pct,status,2);
      }else{
        rect(6,33,116,2,tint+'55');rect(6,33,Math.round(116*pct),2,status);
      }
      type(d.title,64,103,ice?15:13,ink,119);
      type(d.next?.time,20,120,11,status,36);
      type(d.next?.name,73,120,11,ink,64);
      type(d.count,118,120,11,status,17);
    }
    if(d.stale)type('!',120,27,15,gold,12);
  }else if(id==='paseo'){
    if(!d.rows?.length)return message('PASEO OFF');
    fade(128,sea?56:68);if(!sea)fade(0,24,.75);
    d.rows.slice(0,3).forEach(({name:host,agents,status:off},i)=>{
      // One row per host leaves room for a readable name and all four values.
      const step=31+variant%3, y=20+i*step, left=5+variant%5, counterX=70+(variant%5)*3;
      const rowWidth=123-left;
      rect(left-1,y-14,rowWidth,1,tint+'55');
      label(host,left,y-3,counterX-left-7,agents?.[1]?gold:ink,'left');
      if(!agents){type(off||'PASEO OFF',left,y+10,8,grey,counterX-left-7,0,'left');return}
      agents.forEach((v,j)=>type(v,counterX+j*11,y+10,11,colors[j],10,0,'center'));
      if(sea){
        const c=agents?.[1]?gold:agents?.[3]?red:tint;
        arc(115,y-6,7,-2.36,.63,c+'99');dot(115,y-6,1,c);
      }else{
        if(agents?.[1])type('?',variant%2?74:77,y-5,11,gold,7);
        if(space)bevel(variant%2?4:8,y+13,variant%2?120:112,tint);
      }
    });
  }else if(id==='host-resources'){
    if(!d.metrics?.length)return message(d.status);
    fade(0,47);fade(128,76);
    label(d.name,64,9,45,ink);
    d.metrics.slice(0,5).forEach(([key,v],i)=>{
      const x=[22,106,21,64,107][i],y=i<2?8:99;
      const hue=v==null?grey:v>=90?red:tint;
      label(key,x,y,38,hue);
      const digits=v==null?'–':String(v);
      const size=ice?19:17;
      type(digits,x-(v==null?0:4),y+17,size,v>=90?red:ink,29);
      if(v!=null)type(key.endsWith('TEMP')?'°':'%',x+14,y+14,11,hue,10);
      if(sea){
        const a=i<2?.36:3.5;
        arc(x,y+9,21,a,a+2.45,tint+'44');
        arc(x,y+9,21,a,a+2.45*Math.max(0,Math.min(1,(v||0)/100)),hue,2);
      }else{
        const bar=y+26;
        for(let j=0;j<9;j++){
          const c=v!=null&&j*100/9<v?hue:hue+'44';
          if(space){rect(x-17+4*j,bar,3,2,c);rect(x-16+4*j,bar-1,3,1,c)}
          else rect(x-17+4*j,bar,3,1,c);
        }
      }
    });
    if(space){
      for(const side of [-1,1])for(let i=0;i<9;i++){
        const angle=i*.15-.6;
        const x=64+side*43*Math.cos(angle),y=62+43*Math.sin(angle);
        rect(Math.round(x)-1,Math.round(y),i%4?2:4,1,tint+'aa');
      }
    }
  }else if(id==='uptime'){
    if(!d.rows?.length)return message('НЕТ САЙТОВ');
    const color=s=>({up:mint,warn:gold,down:red})[s]||grey;
    fade(0,47);fade(128,59);
    d.rows.slice(0,5).forEach(({name:host,state,history},i)=>{
      const y=[9,26,85,102,119][i];
      const hue=color(state);
      if(space)rect(4,y-4,3,9,hue);
      else dot(6,y,3,hue);
      type(host,13,y,ice?13:11,ink,37,0,'left');
      for(let j=0;j<14;j++){
        const c=color(history?.at(j-14)),x=55+j*5.2;
        if(sea)dot(x,y,j===13?2.45:1.75,c);
        else rect(Math.round(x)-1,y-(j===13?5:3),3,j===13?10:6,c);
      }
    });
  }else{
    if(!d.entry)return message(d.message);
    fade(0,26);fade(128,74);heading(d.week?'Неделя':'Сегодня');
    dot(124,9,2.5,d.stale?gold:mint);
    const e=d.entry;
    [[e.created,e.previousCreated],[e.merged,e.previousMerged]].forEach(([v,prev],i)=>{
      const x=32+i*64,delta=v-prev;
      label(i?'Влито':'Создано',x,95,58);
      luminous(v??'–',x-11,115,ice?24:21,35);
      if(v!=null&&prev!=null)type(delta>0?'+'+delta:delta<0?delta:'=',x+17,115,13,delta>0?mint:delta<0?red:grey,27);
    });
    if(space)rect(63,92,1,32,tint+'88');
    if(sea)dot(64,109,2,tint);
  }
}

if(typeof module!=='undefined')module.exports={overlay};
