const kinetic = require('./kinetic');
const { createCanvas } = require('@napi-rs/canvas');
const { quantize, GIFEncoder, applyPalette } = require('gifenc');
const crypto = require('node:crypto');

const {styles,palettes,backdrop} = require('./styles');
const motion = require('./motion');
const {lazyGif} = require('./motion-gif');
const layouts = require('./layouts');
const themes = {
  'Neon Pulse':['#040810','#f3f6ff','#a3b2ca','#222e43','#53caff','#46efaf','#ff627a','#ffc452','#b199ff'],
  Midnight:['#091630','#d7ecff','#96afcf','#233e61','#69adff','#61d8af','#ff8889','#fbbe74','#b4a1ed'],
  'Retro Arcade':['#170b26','#fffbd6','#ffb9e8','#442052','#26e4ff','#72ff81','#ff4572','#ffdc4a','#fc7edd'],
  Terminal:['#021005','#a5ffae','#62bd80','#103f26','#46dcff','#26ff63','#ff6060','#f4e151','#91ffa3'],
  Minimal:['#000000','#ffffff','#bfbfbf','#2b2b2b','#73bdff','#56dc90','#ff625e','#ffd54d','#ccc9ff'],
  ...palettes, ...layouts.palettes, ...kinetic.palettes
};

function tile(id, data, theme, phase, background) {
  const canvas = background || createCanvas(128,128), g = canvas.getContext('2d');
  if (Object.hasOwn(kinetic.palettes,theme)) { kinetic.draw(g,id,data,theme,0); return canvas; }
  if (Object.hasOwn(layouts.palettes,theme)) {
    layouts.draw(g,id,data,theme,phase,!!background);
    return canvas;
  }
  const [bg,ink,muted,line,blue,green,red,gold,violet] = themes[theme];
  const retro = theme === 'Retro Arcade', term = theme === 'Terminal', minimal = theme === 'Minimal';
  const font = styles[theme]?.[0];
  const face = term || retro || font==='mono' ? 'DejaVu Sans Mono' : font==='serif' ? 'DejaVu Serif' : 'DejaVu Sans';
  const cyber = theme==='Cyberpunk', gothic = theme==='Warhammer Gothic', pocket = theme==='Game Pocket';
  const dim = phase > 3 && !minimal;
  const neon = theme === 'Neon Pulse';
  const sweep = [0,1,2,3,4,3,2,1][phase];
  function box(x,y,w,h,c) {
    g.fillStyle = c;
    g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
  }
  function text(s,x,y,size,color=ink,align='left',max=118) {
    g.font = (minimal ? '' : 'bold ') + size + 'px "' + face + '"';
    g.fillStyle = color;
    g.textAlign = align;
    const chars = Array.from(String(s).replace(/\s+/g,' ').slice(0,100));
    if (font && size>=19 && g.measureText(chars.join('')).width > max) {
      size=Math.floor(size*max/g.measureText(chars.join('')).width);
      g.font='bold '+size+'px "'+face+'"';
    }
    if (g.measureText(chars.join('')).width > max) {
      while (chars.length > 1 && g.measureText(chars.join('')+'…').width > max) chars.pop();
      chars.push('…');
    }
    if (cyber && size>=13) {
      g.fillStyle='#be126e'; g.fillText(chars.join(''),x+1,y+1); g.fillStyle=color;
    }
    g.fillText(chars.join(''),x,y);
  }
  function centered(s,y,size,color) { text(s,64,y,size,color,'center'); }
  function dots(n,index) {
    for(let i=0;i<n;i++) box(124-9*(n-i),10,6,3,i===index?blue:line);
  }
  function mark(x,y,c,s,pulse) {
    const radius = pulse && !dim ? 9 : 7;
    if (gothic || cyber || theme==='Blueprint') {
      for(let j=-radius;j<=radius;j++) {
        const half=gothic ? radius-Math.max(0,j-2) : cyber ? radius-2 : radius+2-Math.abs(j);
        box(x-half+(cyber?Math.round(-j/3):0),y+j,2*half+1,1,c);
      }
    } else if (retro || pocket || theme==='Matrix Rain') box(x-radius,y-radius,2*radius,2*radius,c);
    else {
      box(x-radius,y-radius+2,2*radius,2*radius-4,c);
      box(x-radius+2,y-radius,2*radius-4,2*radius,c);
    }
    if (font && s==='✓') {
      for(let j=0;j<3;j++) box(x-4+j,y+j,2,2,bg);
      for(let j=0;j<6;j++) box(x-2+j,y+2-j,2,2,bg);
    } else text(s,x,y+4,12,bg,'center');
  }
  if (!background) {
    box(0,0,128,128,bg);
    backdrop(theme,box,id==='paseo'?phase:0);
  }
  if (id === 'uptime') {
    const palette = { up:green, warn:gold, down:red, unknown:muted };
    data.rows.forEach(({name,state,history},i) => {
      const y = 2+25*i;
      text(name,6,y+13,13);
      for(let j=0;j<14;j++) box(6+6*j,y+17,term?5:4,minimal?2:3,palette[history[j+history.length-14]] || line);
      if (retro) box(5+10*phase,y+21,6,1,palette[state]);
      mark(110,y+11,palette[state],{ up:'✓', warn:'!', down:'×', unknown:'–' }[state],state==='warn' || state==='down');
    });
  } else if (id === 'paseo') {
    data.rows.forEach(({name,agents,status},i) => {
      const y = i*42;
      text(name,6,y+15,12,muted);
      const total = agents?.reduce((a,b) => a+b,0);
      text(total ?? '—',121,y+15,13,ink,'right');
      if (!agents || !total) text(agents ? 'СВОБОДНО' : status || 'PASEO OFF',6,y+32,10,muted);
      let k=0;
      agents?.forEach((value,j) => {
        const color = [blue,gold,green,red][j];
        if (total > 10) {
          box(6+j*30,y+22,4,11,color);
          text(value,12+j*30,y+32,value > 99 ? 8:11,color,'left',22);
          return;
        }
        for(let a=0;a<value;a++,k++){
          const x=6+k*12;
          box(x,y+21,9,13,color);
          if (gothic || cyber) for(let n=0;n<3;n++) {
            box(x,y+21+n,3-n,1,bg);
            box(x+(cyber?6:0)+n,y+33-n,3-n,1,bg);
          }
          if (pocket || theme==='Blueprint') box(x+1,y+22,7,1,bg);
          if (retro && j === 0) {
            box(x,y+21,2,3,bg); box(x+7,y+21,2,3,bg);
            box(x+2,y+25,1,2,bg); box(x+6,y+25,1,2,bg);
            box(x+(phase%2?2:5),y+31,2,3,bg);
            continue;
          }
          if (!j && !minimal) box(x,y+22+((phase+k)%6)*2,9,2,ink);
          if (j===1 || j===3) text(j===1?'?':'!',x+4.5,y+31,10,dim?ink:bg,'center');
        }
      });
      if(i<2) box(6,y+39,115,1,line);
    });
  } else if (id === 'host-resources') {
    const { name, metrics, status, index, length } = data;
    text(name,6,16,14); dots(length,index);
    if (!metrics) centered(status || 'НЕТ ДАННЫХ',74,12,muted);
    else metrics.forEach(([key,v],i) => {
      const x=14+25*i;
      const high=v!==null && v>=90;
      const color=high?red:[blue,green,gold,violet,ink][i], temperature=key.endsWith('TEMP');
      text(v===null?'—':v+(temperature?'°':'%'),x,35,v===100?8:9,v===null?muted:color,'center',25);
      const level=Math.min(16,Math.max(0,Math.round(v*.16)));
      for(let j=0;j<16;j++) {
        const fill = j>=level ? line : j===level-1 && high && dim ? ink : color;
        box(x-8,101-j*4,16,minimal||theme==='Midnight'?4:3,fill);
      }
      if (level && neon) box(x-8+3*sweep,101-(level-1)*4,4,2,ink);
      if (level && retro) {
        for(let j=0;j<level;j++) box(x-1,101-j*4,2,3,bg);
        box(x-7,101-(level-1)*4,7,1,dim?color:ink);
      }
      text(key,x,119,key.length>=4?7:8,high?red:muted,'center',25);
    });
  } else if (id === 'calendar') {
    if(data.clock) {
      centered(data.date.toUpperCase(),20,11,muted);
      centered(data.clock,64,33,ink);
      box(14,79,100,2,line);
      centered(data.title,100,12,blue);
      if (data.subtitle) centered(data.subtitle,117,10,muted);
    } else {
      const accent=data.live?violet:data.urgent?red:data.warning?gold:blue;
      centered(data.live?'ОСТАЛОСЬ':'ДО ВСТРЕЧИ',14,10,muted);
      const duration=data.minutes<60?data.minutes+' мин':Math.floor(data.minutes/60)+'ч '+(data.minutes%60)+'м';
      const durationSize = font==='serif' ? (duration.length>6?20:25) : duration.length>6?22:29;
      centered(duration,49,durationSize,data.urgent&&dim&&!data.live?ink:accent);
      centered(data.range,68,14);
      centered(data.title,85,13,blue);
      box(7,93,114,3,line);box(7,93,114*data.progress/100,3,accent);
      if (retro || pocket || cyber || gothic) for(let j=0;j<114;j+=6) box(7+j,93,1,3,bg);
      if (data.next) {
        text(data.next.time,7,110,11,muted);
        text(data.next.name,121,110,11,ink,'right',72);
      }
      centered(data.count?'Ещё '+data.count+' сегодня':'На сегодня всё',124,10,muted);
    }
    if (data.stale) mark(118,10,gold,'!',true);
  } else if (id === 'github-activity') {
    text(data.week?'НЕДЕЛЯ':'СЕГОДНЯ',6,16,13);
    dots(2,+data.week);
    if(!data.entry) {
      centered('GitHub',64,21,violet);
      centered(data.message,88,11,muted);
    } else {
      const {created,merged,previousCreated,previousMerged} = data.entry;
      const scale = Math.max(created,merged,previousCreated,previousMerged,1);
      [[created,previousCreated],[merged,previousMerged]].forEach(([v,prev],i) => {
        const y=50*i, d=v-prev, accent=i?violet:blue;
        text(i?'ВЛИТО':'СОЗДАНО',7,y+35,10,muted);
        text(v,6,y+63,v>999?19:27,accent,'left',66);
        text((d>0?'↑ +':d<0?'↓ ':'= ')+d,121,y+60,13,d>0?green:d<0?gold:muted,'right',53);
        box(7,y+68,114,3,line);
        box(7,y+68,Math.round(v/scale*114),3,accent);
        if (retro || pocket || cyber || gothic) for(let j=6;j<114;j+=7) box(7+j,y+68,1,3,bg);
        if (neon && v) {
          const width = Math.round(v/scale*114);
          box(7+(width-1)*sweep/4,y+68,Math.min(3,width),3,ink);
        }
        const marker = 7+Math.round(prev/scale*114);
        box(marker,y+66,2,7,ink);
        if ((retro || neon) && !v) box(marker-1,y+62+sweep/2,4,2,accent);
        else if (retro) box(marker-1,y+65,4,1,ink);
      });
      if (data.stale) mark(92,11,gold,'!',true);
    }
  }
  if (term) box(122,8+phase*15,2,7,green);
  if (retro) { box(0,0,128,2,violet); box(0,126,128,2,blue); }
  return canvas;
}

function motionFrame(canvas, id, data, theme, t) {
  const g = canvas.getContext('2d');
  g.save();
  const complete = motion.draw(g, id, data, theme, themes[theme], t);
  g.restore();
  if (!complete) tile(id, data, theme, 0, canvas);
  return canvas;
}

// Keep recent immutable encodings for the device while commands wait in its shared queue.
function artwork(id) {
  const cache = new Map();
  function render(data, theme, animate, base) {
    // Keep an identical key across wall-clock rotations. The panels advance
    // using GIF frame delays, without a new PlayGif request at each boundary.
    const loop = data.slides?.length > 1;
    const moving = animate && motion.supports(theme);
    if (!moving && (loop || !['calendar','paseo'].includes(id))) animate=false;
    const key = crypto.createHash('sha256').update(JSON.stringify([id,theme,animate,data,base])).digest('hex').slice(0,24);
    if (cache.has(key)) return cache.get(key);
    if (moving) {
      const slides = loop ? data.slides : [data];
      const period=Object.hasOwn(kinetic.palettes,theme)?5000:12000;
      const speed = loop ? data.seconds*1000 : period;
      const paint = (canvas,slide,t) => motionFrame(canvas,id,slide,theme,t);
      const first = paint(createCanvas(128,128),slides[0],0);
      const gif = lazyGif(slides,paint,speed,period);
      const job = {screen:0, frames:[first], urgent:!!data.urgent};
      if (loop && id==='host-resources') job.cycleMs=speed*slides.length;
      if (base) {
        job.gifUrl=base+'/api/'+id+'/preview.gif?v='+key;
        job.prepare=gif.prepare;
      }
      const item={key,get gif(){return gif.read()},result:{speed:loop?speed:100,parts:[{key,jobs:[job]}]}};
      cache.set(key,item);
      if(cache.size>12) cache.delete(cache.keys().next().value);
      return item;
    }
    const first = tile(id,data.slides?.[0] || data,theme,0);
    const frames = [first];
    const speed = loop ? data.seconds*1000 : theme==='Midnight'?360:180;
    if (loop) for (const slide of data.slides.slice(1)) frames.push(tile(id,slide,theme,0));
    if (animate && theme !== 'Minimal') {
      for (let k=1; k<8; k++) frames.push(tile(id,data,theme,k));
    }
    const enc = GIFEncoder();
    const images = frames.map(canvas => canvas.getContext('2d').getImageData(0,0,128,128).data);
    const animated = images.some(p => !Buffer.from(p.buffer).equals(Buffer.from(images[0].buffer)));
    for (const p of animated?images:[images[0]]) {
      const palette = quantize(p,256);
      enc.writeFrame(applyPalette(p,palette),128,128,{palette,delay:speed,repeat:0});
    }
    enc.finish();
    const gif = Buffer.from(enc.bytes());
    const job = { screen:0, frames:[first], urgent:!!data.urgent };
    if (loop && id==='host-resources') job.cycleMs=speed*frames.length;
    if (animated && base) job.gifUrl = base + '/api/' + id + '/preview.gif?v=' + key;
    const item = { key, gif, result:{speed,parts:[{key,jobs:[job]}]} };
    cache.set(key,item);
    if(cache.size>12) cache.delete(cache.keys().next().value);
    return item;
  }
  render.find = key => cache.get(key);
  return render;
}
module.exports = {tile, themes, artwork, motionFrame};
