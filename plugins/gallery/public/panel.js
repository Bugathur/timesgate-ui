(() => {
  const p = TG.plugin('gallery'), el = name => p.el('#gallery-' + name);
  let starts=[1],cursor=0,next=null,serial=0,browseSerial=0,assets=[],cloudLoaded=false,filterTimer,pickingBackground=false,lastMetadata=[];
  const info=(message,error=false)=>{el('status').hidden=!message;el('status').textContent=message;el('status').dataset.error=error;if(error&&/Отправка отменена/.test(message)){el('status').append(button('Управление отправкой',()=>TGNavigation.open('device-output')));}if(error&&/Включите плагин/.test(message)){el('status').append(button('Открыть управление плагинами',()=>TGNavigation.open('plugins')));}if(error&&/адрес сервера|адрес ресурсов/.test(message)){el('status').append(button('Настроить адрес ресурсов',()=>TGNavigation.open('resource-settings')));}};
  const action=fn=>async()=>{try{await fn();}catch(error){info(window.TGI18n?.t(error.message)||error.message,true);}};
  const text=(tag,value,cls)=>{const node=document.createElement(tag);node.textContent=value;if(cls)node.className=cls;return node;};
  const button=(label,fn,primary=false)=>{const b=text('button',label);if(primary)b.className='primary';b.onclick=action(async()=>{b.disabled=true;try{await fn();}finally{b.disabled=false;}});return b;};
  const link=(name,url,filename)=>{const a=text('a',name);a.href=url;a.download=filename||'';return a;};
  function tab(name){for(const id of ['local','cloud']){const active=id===name;el(id).hidden=!active;el(id+'-tab').setAttribute('aria-selected',active);el(id+'-tab').tabIndex=active?0:-1;}if(name==='cloud'&&!cloudLoaded){cloudLoaded=true;categories.then(()=>browse(true)).catch(error=>info(error.message,true));}}
  for(const id of ['local','cloud']){el(id+'-tab').onclick=()=>tab(id);el(id+'-tab').onkeydown=event=>{if(['ArrowLeft','ArrowRight'].includes(event.key)){const next=id==='local'?'cloud':'local';tab(next);el(next+'-tab').focus();}};}
  function details(asset){return asset.status==='decoded'?`${asset.width} × ${asset.height} · ${asset.frames>1?'Анимация · '+(asset.durationMs/1000).toFixed(1)+' с':'Изображение'}`:'Файл сохранён, но формат не удалось прочитать';}
  function preview(card,asset){
    card._asset=asset;const area=card.querySelector('.gallery-preview');area.replaceChildren();
    if(asset.status==='decoded'){const image=document.createElement('img');image.src=asset.previewUrl;image.alt=asset.name;image.translate=false;image.loading='lazy';area.append(image);}else area.textContent='Предпросмотр недоступен';
    card.querySelector('.gallery-description').textContent=details(asset)+(asset.source==='clock-preview'?' · превью циферблата':'');
    const downloads=card.querySelector('.gallery-downloads');downloads.replaceChildren(link('Исходный файл',asset.originalUrl,asset.id+'.dat'));
    if(asset.status==='decoded'){downloads.append(link('GIF',asset.gifUrl,asset.id+'.gif'),link('PNG',asset.pngUrl,asset.id+'.png'),link('WebP',asset.previewUrl,asset.id+'.webp'));if(asset.layersUrl)downloads.append(link('Слои',asset.layersUrl,'layers.json'));}
  }
  function card(metadata){
    const c=document.createElement('article');c.className='gallery-card';const image=text('div','Загружаю предпросмотр…','gallery-preview');const body=document.createElement('div');body.className='gallery-card-body';
    const title=text('strong',metadata.FileName||metadata.name||'Циферблат '+(metadata.ClockId||''));title.translate=false;title.title=title.textContent;
    const author=text('p',[metadata.UserName||metadata.NickName||metadata.author,metadata.LikeCnt!=null?'♥ '+metadata.LikeCnt:null].filter(Boolean).join(' · '),'hint');author.translate=false;
    const description=text('p','','gallery-description hint'),controls=text('div','','gallery-card-actions'),more=document.createElement('details');more.className='gallery-card-more';more.append(text('summary','Скачать и другие действия'),text('div','','gallery-downloads'));const raw=document.createElement('details');raw.append(text('summary','Сведения об источнике'),text('pre',JSON.stringify(metadata,null,2)));more.append(raw);body.append(title,author,description,controls,more);c.append(image,body);return c;
  }
  async function background(asset){
    if(!window.TGNativeEditor)throw Error('Включите плагин «Редактор оформлений» в настройках.');
    const config=await TG.plugin('native').api('/config');if(!config.resourceBase)throw Error('В настройках не указан доступный часам адрес сервера.');
    const url=config.resourceBase.replace(/\/$/,'')+asset.gifUrl;
    if(pickingBackground){await window.TGNativeEditor.setBackground(url);setPicking(false);}else if(!window.TGNativeEditor.create({screen:TGScreenActions.focused,background:url}))return;
    window.TGNavigation?.open('plugin-native');
  }
  const imported=new Map(),added=new Set();
  async function importAsset(metadata,card){
    let asset=imported.get(metadata.FileId);if(!asset){info('Добавляю в библиотеку…');asset=await p.api('/import',{metadata});imported.set(metadata.FileId,asset);}
    added.add(asset.id);preview(card,asset);await library();window.dispatchEvent(new CustomEvent('tg-media-changed',{detail:{origin:'gallery'}}));
    if(asset.status!=='decoded')throw Error('Оригинал сохранён. Этот формат пока не удалось прочитать; использовать его как фон нельзя.');
    return asset;
  }
  async function showAsset(asset,screens) {
    screens ||= await TGScreenActions.choose({title:asset.name,image:asset.previewUrl}); if(!screens)return;
    const result=await p.api('/show',{id:asset.id,screens});if(result.cancelled)throw Error('Отправка отменена. Откройте «Устройство → Отправка на устройство».');
    info('Команда показа отправлена на экраны '+screens.map(i=>i+1).join(', ')+'.');
  }
  async function mayDelete(asset) {
    const {uses}=await p.api('/usage?id='+asset.id);
    if(window.TGNativeEditor?.background?.includes('/uploads/library/'+asset.id+'/'))uses.push('открытый черновик');
    if(uses.length){info('Этот файл используется: '+uses.join(', ')+'. Сначала замените фон или содержимое экранов.',true);el('status').append(button('Открыть редактор',()=>TGNavigation.open('plugin-native')));return false;}
    return confirm('Удалить «'+asset.name+'» из библиотеки? Файл и его оригинал будут удалены.');
  }
  function renderMetadata(items){
    lastMetadata=items;
    const request=++serial;el('results').replaceChildren();if(!items.length){el('results').append(text('p','Ничего не найдено. Попробуйте другую категорию или поисковый запрос.','gallery-empty'));return;}
    for(const metadata of items){
      const c=card(metadata);el('results').append(c);const controls=c.querySelector('.gallery-card-actions');
      if(!metadata.FileId){c.querySelector('.gallery-preview').textContent='У записи нет графического файла';continue;}
      controls.append(button(pickingBackground?'Использовать этот фон':'Показать…',async()=>{if(pickingBackground)return background(await importAsset(metadata,c));const screens=await TGScreenActions.choose({title:metadata.FileName||'Показать графику',image:c._asset?.previewUrl});if(!screens)return;await showAsset(await importAsset(metadata,c),screens);},true));
      if(!pickingBackground)controls.append(button('Создать оформление',async()=>background(await importAsset(metadata,c))));
      const add=button('В библиотеку',async()=>{await importAsset(metadata,c);add.textContent='✓ Добавлено';info('Добавлено в вашу библиотеку.');});controls.append(add);
      if(metadata.LayerFileId)c.querySelector('.gallery-card-more').append(button('Скачать исходные слои',async()=>{await p.api('/import',{metadata:{FileId:metadata.LayerFileId,FileName:(metadata.FileName||'Графика')+' (слои)',GalleryId:metadata.GalleryId,UserName:metadata.UserName,speed:c._asset?.durations?.[0],source:'divoom-layers'}});await library();info('Слои добавлены в библиотеку.');}));
      p.api('/preview?fileId='+encodeURIComponent(metadata.FileId)).then(asset=>{if(serial===request)preview(c,{...asset,name:metadata.FileName||asset.name});}).catch(error=>{c.querySelector('.gallery-preview').textContent='Не удалось загрузить превью';c.querySelector('.gallery-preview').title=error.message;});
    }
  }
  async function browse(reset=false){
    const request=++browseSerial;if(reset){starts=[1];cursor=0;}const query=new URLSearchParams({category:el('category').value,type:el('type').value,size:el('size').value,sort:el('sort').value,search:el('search').value,start:starts[cursor],count:12});
    info('Загружаю каталог Divoom…');el('prev').disabled=true;el('next').disabled=true;
    const result=await p.api('/browse?'+query);if(request!==browseSerial)return;next=result.next;el('page').textContent=`Страница ${cursor+1} · найдено ${result.received}`;el('prev').disabled=cursor===0;el('next').disabled=!next;renderMetadata(result.items);info('');
  }
  const switches=['rotation','favoritesOnly','daily'], numbers=['every','jitter','seconds','avoid','maxDuration','maxGiB'];
  let prefs, limit=48;
  function progress(data) {
    const s=data.stats, page=data.current;
    const mode=data.running?'Загрузка':data.finishedAt?'Обход завершён':'Остановлено';
    el('progress').textContent=[mode,page?'Категория '+page.category+' · позиция '+page.start:'',
      'Записей '+(s.discovered||0),'Загружено '+(s.downloaded||0),'Анимаций '+(s.animations||0),
      'Повторов '+(s.duplicates||0),'Ошибок '+(s.errors||0),((data.bytes||0)/2**30).toFixed(2)+' ГиБ',data.error,
      data.lastShow?'Последний показ на экране '+(data.lastShow.screen+1)+' · '+data.lastShow.name:''].filter(Boolean).join(' · ');
    el('start').disabled=data.running;el('pause').disabled=!data.running;
    prefs=data.options;
  }
  function choices(id,items,selected) {
    el(id).replaceChildren(...items.map(item=>{
      const input=document.createElement('input');input.type='checkbox';input.value=item.id;input.checked=selected.includes(item.id);
      const label=document.createElement('label');label.append(input,window.TGI18n?.t(item.name)||item.name);return label;
    }));
  }
  function selected(id){return Array.from(el(id).querySelectorAll('input:checked'),x=>Number(x.value));}
  function flags(controls,id) {
    if(!prefs)return;
    for(const [kind,title,undo] of [['favorites','☆ В избранное','★ Избранное'],['blocked','Исключить из показа','Разрешить показ']]) {
      controls.append(button(prefs[kind].includes(id)?undo:title,async()=>{
        progress(await p.api('/sync',{flag:{id,kind}}));renderLibrary();
      }));
    }
  }
  for(const name of ['start','pause'])el(name).onclick=action(async()=>progress(await p.api('/sync',{action:name})));
  el('refresh').onclick=action(library);
  el('save').onclick=action(async()=>{
    const options={screens:selected('slots'),excluded:selected('skip')};
    for(const k of switches) options[k]=el(k).checked;
    for(const k of numbers) options[k]=Number(el(k).value);
    progress(await p.api('/sync',options));info('Настройки заставок сохранены.');
  });
  const ready=p.api('/sync').then(data=>{
    progress(data);
    for(const k of switches)el(k).checked=prefs[k];
    for(const k of numbers)el(k).value=prefs[k];
    choices('slots',[0,1,2,3,4].map(id=>({id,name:String(id+1)})),prefs.screens);
    renderLibrary();
  });
  const timer=setInterval(()=>{
    if(!el('manage')?.isConnected){clearInterval(timer);return;}
    if(el('manage').open&&!document.hidden)p.api('/sync').then(progress).catch(()=>{});
  },5000);
  function renderLibrary(){
    const query=el('local-search').value.trim().toLocaleLowerCase('ru');const list=assets.filter(asset=>(asset.name+' '+(asset.author||'')).toLocaleLowerCase('ru').includes(query)).sort((a,b)=>Number(added.has(b.id))-Number(added.has(a.id)));el('library').replaceChildren();
    if(!list.length){const empty=text('div','','gallery-empty');empty.append(text('strong',query?'Ничего не найдено':'Здесь будут ваши фоны и анимации'),text('p',query?'Попробуйте другое название.':'Загрузите изображение или GIF либо выберите графику из каталога Divoom.'));if(!query)empty.append(button('Открыть каталог Divoom',()=>tab('cloud')));el('library').append(empty);return;}
    for(const asset of list.slice(0,limit)){
      const c=card(asset);if(added.has(asset.id)){c.classList.add('gallery-added');c.querySelector('.gallery-card-body').prepend(text('span','Добавлено','gallery-added-label'));}preview(c,asset);const controls=c.querySelector('.gallery-card-actions');
      if(asset.status==='decoded'){
        controls.append(button(pickingBackground?'Использовать этот фон':'Показать…',()=>pickingBackground?background(asset):showAsset(asset),true));
        if(!pickingBackground)controls.append(button('Создать оформление',()=>background(asset)));
      }
      const extra=text('div','','row');flags(extra,asset.id);extra.append(button('Переименовать',async()=>{const name=prompt('Название изображения или анимации',asset.name);if(name?.trim()){await p.api('/rename',{id:asset.id,name:name.trim()});await library();window.dispatchEvent(new CustomEvent('tg-media-changed',{detail:{origin:'gallery'}}));}}),button('Удалить',async()=>{if(await mayDelete(asset)){await p.api('/delete',{id:asset.id});imported.clear();await library();window.dispatchEvent(new CustomEvent('tg-media-changed',{detail:{origin:'gallery'}}));}}));c.querySelector('.gallery-card-more').append(extra);el('library').append(c);
    }
    if(list.length>limit)el('library').append(button('Ещё изображения',async()=>{limit+=48;renderLibrary();}));
  }
  async function library(){assets=await p.api('/library');renderLibrary();}
  el('local-search').oninput=renderLibrary;
  for(const id of ['category','type','size','sort'])el(id).onchange=action(()=>browse(true));
  el('search').oninput=()=>{clearTimeout(filterTimer);filterTimer=setTimeout(action(()=>browse(true)),500);};
  el('search').onkeydown=event=>{if(event.key==='Enter'){event.preventDefault();clearTimeout(filterTimer);action(()=>browse(true))();}};
  el('next').onclick=action(async()=>{if(next){starts[++cursor]=next;await browse();el('cloud').scrollIntoView({block:'start',behavior:'smooth'});}});
  el('prev').onclick=action(async()=>{if(cursor){cursor--;await browse();}});
  async function account(){const state=await p.api('/account');el('account').textContent=state.connected?'Аккаунт подключён':'Без авторизации';el('logout').hidden=!state.connected;}
  el('login').onclick=action(async()=>{await p.api('/login',{email:el('email').value,password:el('password').value});el('password').value='';await account();info('Аккаунт подключён.');});el('logout').onclick=action(async()=>{await p.api('/logout',{});await account();});
  el('upload').onchange=action(async()=>{const files=[...el('upload').files];if(!files.length)return;el('local-search').value='';tab('local');let failures=[];el('upload').disabled=true;try{for(const [index,file]of files.entries()){info(`Загружаю ${index+1} из ${files.length}: ${file.name}`);try{const response=await fetch('/api/gallery/upload?name='+encodeURIComponent(file.name),{method:'POST',body:file});const asset=await response.json();if(!response.ok)throw Error(asset.error);added.add(asset.id);if(asset.status!=='decoded')failures.push(file.name+': формат не удалось прочитать, оригинал сохранён');}catch(error){failures.push(file.name+': '+error.message);}}await library();window.dispatchEvent(new CustomEvent('tg-media-changed',{detail:{origin:'gallery'}}));info(failures.length?failures.join('; '):'Файлы добавлены. Выберите фон для оформления или покажите графику на экране.',!!failures.length);}finally{el('upload').disabled=false;el('upload').value='';}});
  el('clock-resources').onclick=action(async()=>{info('Загружаю графику циферблатов…');renderMetadata(await p.api('/clock-resources'));info('Графику можно использовать фоном. Уже нарисованный текст останется частью изображения.');});
  el('import-file').onclick=action(async()=>{const asset=await p.api('/import',{metadata:{FileId:el('file-id').value,FileName:'Ресурс Divoom'}});added.add(asset.id);await library();window.dispatchEvent(new CustomEvent('tg-media-changed',{detail:{origin:'gallery'}}));tab('local');info(details(asset));});
  el('store').onclick=action(async()=>{const result=await p.api('/store-categories');const list=result.ClassifyList||result.List||[];if(!Array.isArray(list)||!list.length){info('Магазин не вернул доступных категорий для этого аккаунта.',true);return;}el('store-category').replaceChildren(...list.map(item=>new Option(item.Name||item.ClassifyName||item.TypeName||'Категория '+item.ClassifyId,item.ClassifyId??item.Id??item.TypeId)));info('Категории загружены. Выберите категорию и откройте магазин.');});
  el('store-list').onclick=action(async()=>{const result=await p.api('/store?category='+encodeURIComponent(el('store-category').value));renderMetadata((result.ClockList||[]).map(item=>({...item,FileName:item.ClockName,FileId:item.ImagePixelId||item.ClockImagePixelId||item.PreviewImageId,source:item.ImagePixelId?'clock-face-resource':'clock-preview'})));info('Доступные ресурсы магазина. Превью отмечены отдельно.');});
  const categories=p.api('/categories').then(list=>{el('category').replaceChildren(...list.map(category=>new Option(window.TGI18n?.t(category.name)||category.name,category.id)));});
  Promise.all([categories,ready]).then(()=>choices('skip',Array.from(el('category').options,o=>({id:Number(o.value),name:o.text})),prefs.excluded)).catch(e=>info(e.message,true));
  categories.catch(error=>info(error.message,true));account().catch(error=>info(error.message,true));library().catch(error=>info(error.message,true));
  window.addEventListener('tg-media-changed',event=>{if(event.detail?.origin!=='gallery')library().catch(error=>info(error.message,true));});
  function setPicking(value){pickingBackground=value;el('pick-context').hidden=!value;renderLibrary();if(lastMetadata.length)renderMetadata(lastMetadata);}
  function openLibrary(pick){setPicking(pick);tab('local');window.TGNavigation?.open('plugin-gallery');}
  el('pick-cancel').onclick=()=>{setPicking(false);window.TGNavigation.open('plugin-native');};
  window.TGMediaLibrary={open:()=>openLibrary(false),pick:options=>TGContentPicker.pick(options),pickBackground:async()=>{const asset=await TGContentPicker.pick({title:'Фон оформления'});if(asset)await background(asset);},refresh:library};
})();
