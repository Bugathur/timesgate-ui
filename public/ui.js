/* A short path from each screen to its content. No device requests on navigation. */
(() => {
  const heading = document.querySelector('#screens');
  const gate = document.querySelector('#gate');
  document.getElementById('showNums').checked=true;applyNums();
  const originalHelp = gate.nextElementSibling; originalHelp.hidden = true;
  const current = document.createElement('div'); current.className = 'screen-current';
  const title = document.createElement('h3'), summary = document.createElement('p'); summary.className = 'hint'; summary.hidden = true;
  const actions = document.createElement('div'); actions.className='screen-actions'; current.append(title, summary, actions); heading.append(current);
  const action = (label, fn, primary=false) => { const button=document.createElement('button'); button.textContent=label; if(primary)button.className='primary'; button.onclick=async()=>{try{summary.hidden=true;await fn();}catch(error){summary.hidden=false;summary.textContent=window.TGI18n.t(error.message);}};actions.append(button); };
  const nativeEditor=()=>{if(!window.TGNativeEditor)throw Error('Редактор оформлений выключен. Включите его в разделе «Плагины».');return window.TGNativeEditor;};
  let state = null, activeUnit, epoch = 0, descriptors = {}, cloudTiles = {}, lastCloud = 0;
  const pending = new Map(), resolved = new Map(), keys = new Map();
  const tiles = [...gate.children].map((button,screen)=>{
    const picture=document.createElement('img');picture.className='screen-artwork';picture.alt='';picture.hidden=true;button.prepend(picture);
    const caption=document.createElement('span');caption.className='screen-card-caption';caption.translate=false;button.append(caption);
    const badge=document.createElement('span');badge.className='screen-load-state';badge.hidden=true;badge.setAttribute('role','status');button.append(badge);
    const number=button.querySelector('span');number.classList.add('screen-number');
    button.onclick=()=>{selected=new Set([screen]);drawSel();TGScreenActions.focus(screen);updateCurrent();};
    return {button,picture,caption,badge,canvas:button.querySelector('canvas'),request:0};
  });
  function cache() { try { localStorage.setItem('tg-screen-artwork-'+activeUnit,JSON.stringify(descriptors)); } catch {} }
  let actionsKey;
  function updateCurrent() {
    const screen=TGScreenActions.focused, content=state?.screenContent?.[screen];
    const nextKey=JSON.stringify([activeUnit,screen,content?.type,content?.plugin,content?.compositionId,content?.document]);if(nextKey===actionsKey)return;actionsKey=nextKey;
    title.textContent='Экран '+(screen+1); actions.replaceChildren();
    if(content?.document)action('Редактировать оформление',async()=>{if(await nativeEditor().openDocument(content,screen))TGNavigation.open('plugin-native');},true);
    else if(content?.plugin)action('Настроить плагин',()=>TGNavigation.open('plugin-'+content.plugin),true);
    action('Создать оформление',async()=>{if(await nativeEditor().create({screen}))TGNavigation.open('plugin-native');},!content||content.type==='unchanged');
    action('Выбрать графику',()=>TGMediaLibrary.open());
    action('Выбрать циферблат',()=>window.TGClockFaces.openForScreen(screen));
    action('Выбрать плагин',()=>window.TGChoosePlugin(screen));
    if(content?.plugin)action('Снять плагин',()=>engineCall('options',{assignment:{plugin:null,screens:[screen]}}));
  }
  function badge(screen,text,error=false) { const t=tiles[screen];t.badge.textContent=text;t.badge.hidden=!text;t.button.classList.toggle('screen-error',error);t.button.setAttribute('aria-busy',String(!!text&&!error)); }
  // Show progress immediately for this browser, including short operations between polls.
  const originalFetch=window.fetch.bind(window), localSending=new Map();
  window.fetch=async (input,options)=>{
    const url=new URL(typeof input==='string'?input:input.url,location.href);let targets=[];
    if(url.origin===location.origin&&options?.method==='POST'&&typeof options.body==='string'){
      try{const b=JSON.parse(options.body),p=b.payload;
        if(url.pathname==='/api/gallery/show')targets=b.screens||[];
        else if(url.pathname==='/api/native/apply'&&b.document)targets=[b.document.LcdIndex];
        else if(url.pathname==='/api/engine/send')targets=b.screens||[];
        else if(url.pathname==='/api/engine/options'&&b.assignment?.plugin)targets=b.assignment.screens||[];
        else if(url.pathname==='/api/device/upload')targets=[...new Set(b.commands.flatMap(c=>c.LcdArray.flatMap((on,i)=>on?[i]:[])))];
        else if(url.pathname==='/api/device'&&/^(Draw\/|Device\/PlayGif|Channel\/Set(ClockSelectId|5LcdWholeClockId))/.test(p?.Command))targets=p.LcdArray?p.LcdArray.flatMap((on,i)=>on?[i]:[]):Number.isInteger(p.LcdIndex)?[p.LcdIndex]:[0,1,2,3,4];
      }catch{}
    }
    targets=targets.filter(i=>Number.isInteger(i)&&i>=0&&i<5);const generation=epoch;
    for(const screen of targets){localSending.set(screen,(localSending.get(screen)||0)+1);badge(screen,'Отправка…');}
    try{const response=await originalFetch(input,options);if(targets.length){const result=await response.clone().json().catch(()=>({}));if(!response.ok||result.error||result.cancelled)throw Object.assign(Error(result.error||'Отправка отменена'),{response});}return response;}
    catch(error){if(generation===epoch)for(const screen of targets)badge(screen,'Не отправлено',true);if(error.response)return error.response;throw error;}
    finally{if(generation===epoch){for(const screen of targets)localSending.set(screen,Math.max(0,(localSending.get(screen)||0)-1));if(targets.length)pollEngine();}}
  };
  async function display(screen,descriptor) {
    const t=tiles[screen], key=JSON.stringify(descriptor);if(keys.get(screen)===key)return;keys.set(screen,key);
    const request=++t.request;t.loading=true;t.failed=false;badge(screen,'Загрузка…');t.button.title=descriptor.catalog?'Превью Divoom':'Отправленное изображение';
    const source=descriptor.url||descriptor.document?.BackgroudGif;
    try {
      if(source){const image=new Image();image.src=source;await image.decode();if(request!==t.request)return;t.picture.src=source;t.picture.hidden=false;
        if(descriptor.crop){const {screen:slot,width,height}=descriptor.crop;t.picture.style.width=(width/height*100)+'%';t.picture.style.left=(-slot*(width-height)/4/height*100)+'%';t.picture.style.objectFit='fill';}
        else{t.picture.style.width='100%';t.picture.style.left='0';t.picture.style.objectFit='cover';}}
      else t.picture.hidden=true;
      if(request!==t.request)return;
      const ctx=t.canvas.getContext('2d');ctx.clearRect(0,0,128,128);
      if(descriptor.document)drawNative(t.canvas,descriptor.document,{});
      t.canvas.classList.toggle('screen-text-layer',!!descriptor.document);
      t.button.classList.add('has-artwork');descriptors[screen]=descriptor;cache();badge(screen,'');
      if(descriptor.document?.ItemList?.some(i=>i.type===23)){
        const response=await fetch('/api/native/preview-values',{method:'POST',headers:{'Content-Type':'application/json','X-TG-Unit':activeUnit},body:JSON.stringify({items:descriptor.document.ItemList.filter(i=>i.type===23)})});
        if(response.ok&&request===t.request)drawNative(t.canvas,descriptor.document,await response.json());
      }
    } catch(error){if(request===t.request){t.failed=true;keys.delete(screen);badge(screen,'Не удалось загрузить',true);}}
    finally {if(request===t.request)t.loading=false;}
  }
  function drawNative(canvas,doc,values){
    TGNativeRender.draw(canvas,doc,values,performance.now(),()=>TGNativeRender.draw(canvas,doc,values));
  }

  async function clockDescriptor(id,screen,whole){
    const key=activeUnit+':'+id;if(!resolved.has(key)){if(!pending.has(key))pending.set(key,fetch('/api/gallery/clock-preview?unit='+encodeURIComponent(activeUnit)+'&clockId='+id).then(async r=>{const data=await r.json();if(!r.ok||!data.asset?.previewUrl)throw Error(data.error||'Нет превью');resolved.set(key,data);return data;}).finally(()=>pending.delete(key)));await pending.get(key);}
    const result=resolved.get(key),asset=result.asset;
    return {url:asset.previewUrl,catalog:true,...(whole&&asset.width>=4*asset.height?{crop:{screen,width:asset.width,height:asset.height}}:{})};
  }
  async function renderScreen(screen){
    const generation=epoch,content=state?.screenContent?.[screen],record=state?.screenPreviews?.[screen];
    const signature=JSON.stringify([record||content,!record?cloudTiles[screen]:null]);const token=activeUnit+':'+signature;
    if(tiles[screen].contentToken===token){if(state?.sending?.[screen]||localSending.get(screen))badge(screen,'Отправка…');else if(state?.sendErrors?.[screen])badge(screen,'Не отправлено',true);else if(!tiles[screen].loading&&!tiles[screen].failed&&descriptors[screen])badge(screen,'');return;}
    tiles[screen].contentToken=token;
    try {
      let descriptor=record;
      if(record?.kind==='clock')descriptor=await clockDescriptor(record.clockId,screen,record.whole);
      else if(!record&&content?.type==='clock')descriptor=await clockDescriptor(content.clockId,screen,content.command==='Channel/Set5LcdWholeClockId');
      else if(!record&&content?.assetId){const response=await fetch('/api/gallery/library');const assets=await response.json();const asset=assets.find(a=>a.id===content.assetId);descriptor=asset&&{url:asset.previewUrl};}
      else if(!record&&content?.document)descriptor={document:content.document};
      descriptor ||= cloudTiles[screen];
      if(generation!==epoch)return;
      if(descriptor)await display(screen,descriptor);
      if(state?.sending?.[screen])badge(screen,'Отправка…');else if(state?.sendErrors?.[screen])badge(screen,'Не отправлено',true);
    }catch(error){if(generation===epoch){tiles[screen].failed=true;badge(screen,'Нет превью',true);}}
  }
  async function loadCloud(){
    if(!activeUnit || heading.classList.contains('navigation-hidden'))return;const generation=epoch;lastCloud=Date.now();
    try{const response=await fetch('/api/gallery/clock-observation?unit='+encodeURIComponent(activeUnit));const data=await response.json();if(!response.ok||generation!==epoch)return;
      const asset=data.collection?.asset;if(asset?.previewUrl)for(let screen=0;screen<5;screen++){cloudTiles[screen]={url:asset.previewUrl,catalog:true,...(asset.width>=4*asset.height?{crop:{screen,width:asset.width,height:asset.height}}:{})};renderScreen(screen);}
    }catch{};
  }
  const form=document.getElementById('theme-rotation');
  document.getElementById('open-theme-catalog').onclick=event=>{
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    TGNavigation.open('themes');
  };
  const enabled=document.getElementById('random-screens'), minutes=document.getElementById('theme-minutes');
  const message=document.getElementById('theme-message'), light=document.getElementById('theme-light');
  let dirty=false, sourceId;
  form.oninput=()=>{dirty=true; message.textContent='';};
  form.onsubmit=async event=>{
    event.preventDefault();
    const button=form.querySelector('button');
    button.disabled=true;
    try {
      await TG.plugin(sourceId).api('config',{randomScreens:enabled.checked,themeMinutes:minutes.valueAsNumber});
      dirty=false;
      await pollEngine();
      message.textContent='Сохранено';
    } catch (error) {message.textContent=error.message;}
    finally {button.disabled=false;}
  };
  function showRotation(next){
    const plugin=Object.entries(next.plugins || {}).find(([,v])=>typeof v?.rotation?.randomScreens==='boolean');
    form.hidden=!plugin;
    if(!plugin)return;
    sourceId=plugin[0];
    const r=plugin[1].rotation;
    if(!dirty){
      enabled.checked=r.randomScreens;
      minutes.value=r.themeMinutes;
    }
    light.hidden=!r.randomScreens || !r.edgeColor;
    if(!light.hidden){
      light.style.setProperty('--edge',r.edgeColor);
      light.textContent='Подсветка '+r.edgeColor.toUpperCase();
    }
    document.getElementById('theme-next').textContent=r.randomScreens
      ? 'Следующая смена в '+new Date(r.nextThemeAt).toLocaleTimeString('ru-RU')
      : 'Используются настройки тем виджетов';
  }
  onEngineState(next=>{
    state=next;
    showRotation(next);
    if(activeUnit!==next.unit){activeUnit=next.unit;epoch++;keys.clear();localSending.clear();cloudTiles={};try{descriptors=JSON.parse(localStorage.getItem('tg-screen-artwork-'+activeUnit)||'{}');}catch{descriptors={};}
      for(const [screen,t]of tiles.entries()){t.contentToken=null;t.request++;t.picture.hidden=true;t.button.classList.remove('has-artwork');t.canvas.getContext('2d').clearRect(0,0,128,128);if(descriptors[screen])display(screen,descriptors[screen]);else badge(screen,'Загрузка…');}loadCloud();}
    for(const [screen,t]of tiles.entries()){const label=TGScreenActions.describe(next.screenContent?.[screen]);const theme=next.screenThemes?.[screen];
      t.caption.textContent=theme && next.plugins?.[next.assignments?.[screen]]?.rotation
        ? label+' · '+theme : label;t.button.setAttribute('aria-label','Экран '+(screen+1)+'. '+label);renderScreen(screen);}updateCurrent();
  });
  new MutationObserver(()=>{if(!heading.classList.contains('navigation-hidden')&&Date.now()-lastCloud>60000)loadCloud();}).observe(heading,{attributes:true,attributeFilter:['class']});
  selected=new Set([TGScreenActions.focused]);drawSel();updateCurrent();
  // Legacy renderers keep their existing contract, but choose targets at the send action.
  for(const id of ['sendImg','sendGif','sendText','clearText']) {
    const button=document.getElementById(id), original=button.onclick;
    button.onclick=async event=>{const span=id==='sendImg'&&document.getElementById('span').checked;const screens=await TGScreenActions.choose({title:span?'Показать панораму на пяти экранах':button.textContent,all:span});if(!screens)return;selected=new Set(screens);drawSel();try{return await original.call(button,event);}finally{selected=new Set([TGScreenActions.focused]);drawSel();}};
  }
  const resourceForm=document.getElementById('resource-settings-form'), resourceInput=document.getElementById('resource-base'), resourceResult=document.getElementById('resource-settings-result');
  fetch('/api/resource-settings').then(response=>response.json()).then(data=>{resourceInput.value=data.base||'';}).catch(error=>resourceResult.textContent=error.message);
  resourceForm.onsubmit=async event=>{event.preventDefault();try{const response=await fetch('/api/resource-settings',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({base:resourceInput.value})});const data=await response.json();if(!response.ok)throw Error(data.error);resourceInput.value=data.base;resourceResult.textContent='Адрес сохранён. Новые назначения будут использовать этот адрес.';window.dispatchEvent(new Event('tg-resource-settings-changed'));}catch(error){resourceResult.textContent=error.message;}};
  // Technical commands remain available in diagnostics, apart from everyday controls.
  const raw=document.querySelector('#raw').closest('section');raw.querySelector('h2').textContent='Диагностика';
  function associateLabels(root){for(const label of root.querySelectorAll('label:not([for])')){if(label.querySelector('input,select,textarea'))continue;const control=label.nextElementSibling;if(control?.matches('input[id],select[id],textarea[id]'))label.htmlFor=control.id;}}
  associateLabels(document);
  new MutationObserver(records=>{for(const r of records)for(const node of r.addedNodes)if(node.nodeType===1)associateLabels(node);}).observe(document.querySelector('#pluginPanels'),{subtree:true,childList:true});
  // Browse on opening a section or changing category; there is no separate "load" step.
  const faces=document.querySelector('#faces').closest('section');let loaded=false;
  const load=()=>{if(!faces.classList.contains('navigation-hidden')&&!loaded){loaded=true;document.querySelector('#loadFaces').click();}};
  new MutationObserver(load).observe(faces,{attributes:true,attributeFilter:['class']});load();
  document.querySelector('#loadFaces').textContent='Обновить';
  const id=document.querySelector('#clockId');const row=id.closest('.row'),details=document.createElement('details');details.className='ui-details';details.innerHTML='<summary>Установить по известному ID</summary>';row.before(details);details.append(row);
  // Older dedicated panels are kept for panorama and legacy firmware workflows.
  const picture=document.querySelector('#imgFile').closest('section');picture.querySelector('h2').textContent='Панорамное изображение'; document.getElementById('span').checked=true;
  const gif=document.querySelector('#gifFile').closest('section');gif.dataset.navigationGroup='Контент';gif.querySelector('h2').textContent='GIF по ссылке';
  const legacyText=document.querySelector('#text').closest('section');legacyText.dataset.navigationGroup='Контент';legacyText.querySelector('h2').textContent='Текст (совместимость)';
  const pluginList=document.getElementById('plList'); if(pluginList){const label=document.createElement('label');label.className='plugin-search';label.textContent='Найти плагин';const input=document.createElement('input');input.type='search';input.placeholder='Название или описание';label.append(input);pluginList.before(label);input.oninput=()=>{for(const row of pluginList.children)row.hidden=!row.textContent.toLocaleLowerCase().includes(input.value.toLocaleLowerCase());};}
  window.dispatchEvent(new Event('tg-navigation-updated'));
})();
