/* A short path from each screen to its content. No device requests on navigation. */
(() => {
  const heading = document.querySelector('#screens');
  const gate = document.querySelector('#gate');
  document.getElementById('showNums').checked=true;applyNums();
  const originalHelp = gate.nextElementSibling; originalHelp.hidden = true;
  const explanation = document.createElement('p'); explanation.className = 'ui-help'; explanation.textContent = 'Выберите экран для настройки. Назначения контроллера могут отличаться от изображения на часах после изменений в приложении Divoom.'; gate.before(explanation);
  const observed = document.createElement('div'); observed.className = 'device-content-observation';
  const observedHeading = document.createElement('h3'); observedHeading.textContent = 'Коллекция в Divoom';
  const observedNote = document.createElement('p'); observedNote.className = 'hint'; observedNote.setAttribute('role','status');
  const observedImage = document.createElement('img'); observedImage.hidden = true;
  const refresh = document.createElement('button'); refresh.textContent = 'Обновить сведения Divoom';
  observed.append(observedHeading, observedNote, observedImage, refresh); explanation.before(observed);
  let observedUnit, observationRequest = 0;
  async function loadObservation() {
    const request = ++observationRequest, unit = state?.unit;
    refresh.disabled = true; observedNote.textContent = 'Получаю сведения и оригинальное превью из Divoom…'; observedImage.hidden = true;
    try {
      const response = await fetch('/api/gallery/clock-observation' + (unit ? '?unit=' + encodeURIComponent(unit) : ''));
      const data = await response.json(); if (!response.ok) throw Error(data.error || 'Сведения Divoom недоступны.');
      if (request !== observationRequest) return;
      observedHeading.textContent = data.collection?.name || 'Коллекция № ' + data.collectionClockId;
      observedHeading.translate = false;
      observedNote.textContent = 'Оригинальное превью коллекции Divoom · получено ' + new Date(data.fetchedAt).toLocaleTimeString('ru-RU') + '. Это пример оформления, не снимок устройства: цифры и погода на превью примерные. Активный режим на часах пока не подтверждён.';
      if (data.collection?.asset?.previewUrl) { observedImage.src = data.collection.asset.previewUrl; observedImage.alt = 'Оригинальное превью: ' + observedHeading.textContent; observedImage.hidden = false; }
    } catch (error) { if (request === observationRequest) { observedHeading.textContent = 'Сведения Divoom'; observedNote.textContent = 'Не удалось получить сведения: ' + error.message; } }
    finally { if (request === observationRequest) refresh.disabled = false; }
  }
  refresh.onclick = loadObservation;
  const current = document.createElement('div'); current.className = 'screen-current';
  const title = document.createElement('h3'), summary = document.createElement('p'); summary.className = 'hint';
  const actions = document.createElement('div'); actions.className='screen-actions'; current.append(title, summary, actions); heading.append(current);
  const action = (label, fn, primary=false) => { const button=document.createElement('button'); button.textContent=label; if(primary)button.className='primary'; button.onclick=async()=>{try{await fn();}catch(error){summary.textContent=window.TGI18n.t(error.message);if(/не включён/.test(error.message)){const recovery=document.createElement('button');recovery.textContent='Открыть управление плагинами';recovery.onclick=()=>TGNavigation.open('plugins');summary.append(document.createTextNode(' '),recovery);}}};actions.append(button); };
  const nativeEditor=()=>{if(!window.TGNativeEditor)throw Error('Плагин редактора оформлений не включён. Включите его в управлении плагинами.');return window.TGNativeEditor;};
  let state = null;
  function updateCurrent() {
    const screen = TGScreenActions.focused, content = state?.screenContent?.[screen];
    title.textContent = 'Настройка экрана ' + (screen + 1) + ' · ' + TGScreenActions.describe(content); title.translate = false;
    summary.textContent = state?.automatic?.[screen] ? 'Автоматическое обновление работает на сервере.' : content?.type === 'unchanged' || !content ? 'Контроллер пока не назначал содержимое этому экрану. То, что было на часах до подключения, не считывается.' : 'Изменение этого экрана не затрагивает остальные.';
    actions.replaceChildren();
    if(content?.document) action('Редактировать оформление', async()=>{if(await nativeEditor().openDocument(content,screen))TGNavigation.open('plugin-native');},true);
    else if(content?.plugin) action('Настроить плагин',()=>TGNavigation.open('plugin-'+content.plugin),true);
    action('Создать оформление', async()=>{if(await nativeEditor().create({screen}))TGNavigation.open('plugin-native');}, !content || content.type==='unchanged');
    action('Выбрать графику',()=>{if(!window.TGMediaLibrary)throw Error('Плагин библиотеки не включён. Включите его в управлении плагинами.');TGMediaLibrary.open();});
    action('Выбрать циферблат',()=>TGNavigation.open('clock-faces'));
    action('Выбрать плагин',()=>{window.dispatchEvent(new CustomEvent('tg-plugin-target',{detail:{screen}}));TGNavigation.openGroup('Плагины');});
    if(content?.plugin) action('Снять плагин с этого экрана',()=>engineCall('options',{assignment:{plugin:null,screens:[screen]}}));
  }
  [...gate.children].forEach((button,screen)=>{
    const caption=document.createElement('span'); caption.className='screen-card-caption'; caption.translate=false; button.append(caption);
    button.onclick=()=>{selected=new Set([screen]);drawSel();TGScreenActions.focus(screen);updateCurrent();};
  });
  onEngineState(next=>{state=next;[...gate.children].forEach((button,screen)=>{const label=TGScreenActions.describe(next.screenContent?.[screen]);button.querySelector('.screen-card-caption').textContent='В контроллере: '+label+(next.automatic?.[screen]?' · Обновляется':'');button.setAttribute('aria-label','Настройка экрана '+(screen+1)+'. '+label);});updateCurrent();if(observedUnit!==next.unit){observedUnit=next.unit;loadObservation();}});
  selected=new Set([TGScreenActions.focused]); drawSel(); updateCurrent();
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
  const description=document.createElement('p');description.className='ui-help';description.textContent='Для настройки панелей используйте редактор оформлений и библиотеку. Здесь доступны журнал и прямые команды для диагностики.';raw.querySelector('h2').after(description);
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
  const help=document.createElement('p');help.className='ui-help';help.textContent='Для Times Gate 2 удобнее добавлять текст в редакторе оформлений: с предпросмотром, шрифтами и фоном.';legacyText.querySelector('h2').after(help);
  const pluginList=document.getElementById('plList'); if(pluginList){const label=document.createElement('label');label.className='plugin-search';label.textContent='Найти плагин';const input=document.createElement('input');input.type='search';input.placeholder='Название или описание';label.append(input);pluginList.before(label);input.oninput=()=>{for(const row of pluginList.children)row.hidden=!row.textContent.toLocaleLowerCase().includes(input.value.toLocaleLowerCase());};}
  window.dispatchEvent(new Event('tg-navigation-updated'));
})();
