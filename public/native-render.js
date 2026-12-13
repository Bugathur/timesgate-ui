// Shared device-font renderer for the editor and the five screen tiles.
(() => {
  const cache=new Map(),pending=new Map();
  const unit=()=>window.TG?.state?.unit||'';
  const key=(id,text)=>unit()+':'+id+':'+[...new Set([...text])].sort().join('');
  async function glyphs(id,text){const k=key(id,text);if(cache.has(k))return cache.get(k);if(!pending.has(k))pending.set(k,fetch('/api/native/font-glyphs?'+new URLSearchParams({id,text}),{headers:{'X-TG-Unit':unit()}}).then(async r=>{const value=await r.json();if(!r.ok)throw Error(value.error||'Шрифт недоступен');cache.set(k,value);return value;}).finally(()=>pending.delete(k)));return pending.get(k);}
  function value(item,values={}){const now=new Date(),pad=v=>String(v).padStart(2,'0');const clock={1:pad(now.getSeconds()),2:pad(now.getMinutes()),3:pad(now.getHours()),4:now.getHours()<12?'AM':'PM',5:`${pad(now.getHours())}:${pad(now.getMinutes())}`,6:now.toLocaleTimeString('ru-RU'),7:String(now.getFullYear()),8:String(now.getDate()),9:String(now.getMonth()+1),10:`${now.getMonth()+1}/${now.getFullYear()}`,11:`${now.getDate()}.${now.getMonth()+1}`,12:now.toLocaleDateString('ru-RU'),13:now.toLocaleDateString('ru-RU',{weekday:'short'}),14:now.toLocaleDateString('ru-RU',{weekday:'short'}),15:now.toLocaleDateString('ru-RU',{weekday:'long'}),16:now.toLocaleDateString('ru-RU',{month:'long'})};return item.type===22?item.TextString||'':item.type===23?values[item.TextId]??'':clock[item.type]||'';}
  function stamp(font,char,color){const data=font.glyphs[char];if(!data)return null;font.stamps||=new Map();const key=char+color;if(font.stamps.has(key))return font.stamps.get(key);const canvas=document.createElement('canvas');canvas.width=font.w;canvas.height=font.h;const ctx=canvas.getContext('2d'),image=ctx.createImageData(font.w,font.h),bytes=Uint8Array.from(atob(data),c=>c.charCodeAt(0)),packed=parseInt(color.slice(1),16);if(font.type===3)image.data.set(bytes);else for(let i=0;i<bytes.length;i++)if(bytes[i])image.data.set(bytes[i]===1?[packed>>16,packed>>8&255,packed&255,255]:[0,0,0,255],i*4);ctx.putImageData(image,0,0);font.stamps.set(key,canvas);return canvas;}
  const advance = (font, char) => font.advances?.[char] ?? font.w + 1;
  const measure = (font, text) => Math.max(0, [...text].reduce((width, char) => width + advance(font, char), 0) - 1);
  function wrap(font, text, width) {
    const lines = []; let line = '', used = 0;
    for (const char of text) {
      if (char === '\n') { lines.push(line); line = ''; used = 0; continue; }
      const step = advance(font, char);
      if (line && used + step - 1 > width) { lines.push(line); line = ''; used = 0; }
      line += char; used += step;
    }
    lines.push(line); return lines;
  }
  function paint(ctx, item, text, font, elapsed = 0) {
    const width = measure(font, text);
    let x = Math.round(item.x + (item.align === 3 ? (item.TextWidth - width) / 2 : item.align === 5 ? item.TextWidth - width : 0));
    const y = item.y;
    if (item.align === 0) {
      const travel = width + item.TextWidth, offset = (elapsed / 1000 * Math.max(1, item.speed) * .5) % Math.max(1, travel);
      x = Math.round(item.dir === 1 ? item.x - width + offset : item.x + item.TextWidth - offset);
    }
    if (item.align === 2) {
      const lines = wrap(font, text, item.TextWidth), height = lines.length * (font.h + 1);
      const offset = height > item.Textheight ? Math.floor((elapsed / 1000 * Math.max(1, item.speed) * .25) % (height + item.Textheight)) : 0;
      lines.forEach((line, row) => {
        let left = item.x;
        for (const char of line) { const glyph = stamp(font, char, item.color); if (glyph) ctx.drawImage(glyph, left, y + row * (font.h + 1) - offset); left += advance(font, char); }
      });
      return;
    }
    for (const char of text) { const glyph = stamp(font, char, item.color); if (glyph) ctx.drawImage(glyph, x, y); x += advance(font, char); }
  }
  function draw(canvas,doc,values={},elapsed=0,onReady){const ctx=canvas.getContext('2d');ctx.clearRect(0,0,128,128);const issues=[];for(const item of doc.ItemList||[]){const text=value(item,values);if(!text){if(item.type>=17&&item.type<=21)issues.push('Данные устройства доступны только на часах');if(item.type===23)issues.push('Нет значения источника');continue;}const k=key(item.font,text),font=cache.get(k);ctx.save();ctx.beginPath();ctx.rect(item.x,item.y,item.TextWidth,item.Textheight);ctx.clip();ctx.imageSmoothingEnabled=false;
      if(font&&!font.missing?.length){paint(ctx,item,text,font,elapsed);if(font.type===2)issues.push('Анимация шрифта показана первым кадром');}else{issues.push(font?'В шрифте нет части символов':'Загрузка шрифта');if(!font&&!pending.has(k))glyphs(item.font,text).then(()=>onReady?.()).catch(()=>{cache.set(k,{missing:[...text]});onReady?.();});ctx.fillStyle=item.color;ctx.font=Math.min(item.Textheight,14)+'px sans-serif';ctx.textAlign=item.align===3?'center':item.align===5?'right':'left';ctx.fillText(text,item.x+(item.align===3?item.TextWidth/2:item.align===5?item.TextWidth:0),item.y+Math.min(item.Textheight,14));}ctx.restore();}return [...new Set(issues)];}
  function label(font){return (Number(font.id)===2?'Обычный':Number(font.id)===4?'Обычный':({0:'Пиксельный',1:'Пиксельный',2:'Анимированные символы',3:'Цветной'})[font.type]||'Шрифт')+' · '+font.high+' пикс.';}
  async function choose(fonts,text,current){const opener=document.activeElement,dialog=document.createElement('dialog');dialog.className='content-picker font-picker';dialog.innerHTML='<div class="picker-heading"><h2>Выберите шрифт</h2><button aria-label="Закрыть">Закрыть</button></div><label>Пример текста<input class="font-example" maxlength="120"></label><label>Найти шрифт<input class="font-search" type="search" placeholder="Размер, номер или название"></label><label class="picker-check"><input class="font-all" type="checkbox"> Показать шрифты без этих символов</label><div class="font-grid"></div><div class="picker-pages"></div>';
    const example=dialog.querySelector('.font-example'),search=dialog.querySelector('.font-search'),all=dialog.querySelector('.font-all'),grid=dialog.querySelector('.font-grid'),pages=dialog.querySelector('.picker-pages');example.value=text||'Ваш текст 123';let page=0,serial=0,result=null,timer;
    function render(){const generation=++serial,q=search.value.toLowerCase(),sample=example.value||'123';const list=fonts.filter(f=>(all.checked||!f.charset||[...sample].every(c=>c===' '||f.charset.includes(c)))&&(`${label(f)} ${f.id} ${f.name||''}`).toLowerCase().includes(q)).sort((a,b)=>Number(b.id===current)-Number(a.id===current)||Number(a.type)-Number(b.type)||Number(a.id)-Number(b.id));grid.replaceChildren();pages.replaceChildren();if(!list.length){grid.textContent='Подходящих шрифтов нет. Измените пример или поиск.';return;}const total=Math.ceil(list.length/12);page=Math.min(page,total-1);
      for(const font of list.slice(page*12,page*12+12)){const button=document.createElement('button');button.className='font-card';button.disabled=true;button.setAttribute('aria-pressed',String(font.id===current));const canvas=document.createElement('canvas');canvas.width=256;canvas.height=64;const title=document.createElement('strong');title.textContent=label(font);const meta=document.createElement('small');meta.textContent=`№${font.id} · ${font.width} × ${font.high}`;const status=document.createElement('span');status.textContent='Загружаю образец…';button.append(canvas,title,meta,status);button.onclick=()=>{result=font.id;dialog.close();};grid.append(button);
        glyphs(font.id,sample).then(data=>{if(generation!==serial)return;if(data.missing.length){status.textContent='Нет символов: '+data.missing.join(' ');button.disabled=true;return;}button.disabled=false;status.textContent=data.type===2?'Первый кадр анимации':'';const temp=document.createElement('canvas');temp.width=Math.max(1,measure(data,sample));temp.height=data.h;paint(temp.getContext('2d'),{x:0,y:0,TextWidth:temp.width,Textheight:data.h,color:'#ffffff',align:4},sample,data);const ctx=canvas.getContext('2d'),scale=Math.min(3,240/temp.width,56/data.h);ctx.imageSmoothingEnabled=false;ctx.drawImage(temp,0,0,temp.width,data.h,8,(64-data.h*scale)/2,temp.width*scale,data.h*scale);}).catch(()=>{if(generation===serial){status.textContent='Образец недоступен';button.disabled=true;button.title='Оригинальный файл не удалось прочитать';}});}
      for(const [caption,delta]of [['Назад',-1],['Далее',1]]){const b=document.createElement('button');b.textContent=caption;b.disabled=page+delta<0||page+delta>=total;b.onclick=()=>{page+=delta;render();};pages.append(b);}const count=document.createElement('span');count.textContent=`${page+1} / ${total}`;pages.insertBefore(count,pages.lastChild);}
    for(const input of [example,search,all])input.oninput=()=>{clearTimeout(timer);timer=setTimeout(()=>{page=0;render();},250);};dialog.querySelector('.picker-heading button').onclick=()=>dialog.close();document.body.append(dialog);dialog.showModal();render();return new Promise(resolve=>dialog.onclose=()=>{serial++;clearTimeout(timer);dialog.remove();opener?.focus();resolve(result);});}
  window.TGNativeRender={draw,glyphs,label,choose,value,measure};
})();
