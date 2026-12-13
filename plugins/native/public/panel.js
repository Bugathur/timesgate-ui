(() => {
  const p = TG.plugin('native'), el = id => p.el('#native-' + id);
  let config = { sources: {}, compositions: {}, names: {}, sourceNames: {} }, fonts = [], selected = 0, savedId = '', sourceId = '', dirty = false, values = {}, previewTimer, previewSerial = 0, previewKey = '', resourceList = [], sourceTarget = null;
  const draftKey=sessionStorage.getItem('tg-editor-key')||(crypto.randomUUID?.()||'editor-'+[...crypto.getRandomValues(new Uint8Array(16))].map(n=>n.toString(16).padStart(2,'0')).join(''));sessionStorage.setItem('tg-editor-key',draftKey);
  let reloadDraftSaved=false, sourceReturn=null, inspectedFields=[], inspectSerial=0, animationFrame=0;
  let drag=null;
  const undoStack=[],redoStack=[];let historyGroup='',historyAt=0;
  function updateToolbar(){el('save').disabled=!dirty&&!!savedId;el('copy').hidden=el('delete').hidden=!savedId;el('apply').textContent=dirty||!savedId?'Сохранить и показать':'Показать на экране';el('undo').disabled=!undoStack.length;el('redo').disabled=!redoStack.length;}
  function resetHistory(){undoStack.length=redoStack.length=0;historyGroup='';updateToolbar();}
  function restoreHistory(from,to){if(!from.length)return;to.push({json:el('json').value,selected});const entry=from.pop();selected=entry.selected;el('json').value=entry.json;dirty=true;el('save-state').textContent='Есть несохранённые изменения';historyGroup='';sync();updateToolbar();}

  const externalSources = new Set();
  const types = ['Секунды', 'Минуты', 'Часы', 'До / после полудня', 'Время ЧЧ:ММ', 'Время ЧЧ:ММ:СС', 'Год', 'День', 'Месяц', 'Месяц и год', 'Месяц и день', 'Дата', 'День недели (2 буквы)', 'День недели (3 буквы)', 'День недели', 'Название месяца', 'Температура', 'Максимальная температура', 'Минимальная температура', 'Погода', 'Уровень шума', 'Текст', 'Метрика из HTTP'];
  const initial = () => ({ Command: 'Draw/SendHttpItemList', LcdIndex: 0, NewFlag: 1, BackgroudGif: '', ItemList: [{ TextId: 2, type: 22, x: 0, y: 48, font: 4, TextWidth: 128, Textheight: 20, dir: 0, speed: 100, align: 3, color: '#ffffff', TextString: 'Ваш текст' }] });
  const documentValue = () => TGNativeIds.normalize(JSON.parse(el('json').value));
  const userOption = (label, value) => { const option = new Option(label, value); option.translate = false; return option; };
  const text = (tag, content, cls) => { const node = document.createElement(tag); node.textContent = content; if (cls) node.className = cls; return node; };
  const notice = (message, error = false) => { el('result').hidden = !message; el('result').textContent = message; el('result').dataset.error = error; if(error && /не включён|Включите плагин/.test(message)){const button=text('button','Открыть управление плагинами');button.onclick=()=>TGNavigation.open('plugins');el('result').append(document.createTextNode(' '),button);}if(error && /Отправка отменена/.test(message)){const button=text('button','Управление отправкой');button.onclick=()=>TGNavigation.open('device-output');el('result').append(document.createTextNode(' '),button);}if(error && /адрес сервера|адрес ресурсов/i.test(message)){const button=text('button','Настроить адрес ресурсов');button.onclick=()=>TGNavigation.open('resource-settings');el('result').append(document.createTextNode(' '),button);} };
  const run = (fn, success) => async event => {
    const button = event?.currentTarget?.tagName === 'BUTTON' ? event.currentTarget : null;
    if (button) button.disabled = true;
    try { const result = await fn(); if (success) notice(typeof success === 'function' ? success(result) : success); }
    catch (error) { notice(window.TGI18n?.t(error.message) || error.message, true); }
    finally { if (button) button.disabled = false; updateToolbar(); }
  };
  function write(doc, changed = true) {
    if(changed&&el('json').value){const json=el('json').value,next=JSON.stringify(TGNativeIds.normalize(doc),null,2),group=drag?'drag':document.activeElement?.id||'';if(next!==json){if(!group||group!==historyGroup||Date.now()-historyAt>700){undoStack.push({json,selected});if(undoStack.length>80)undoStack.shift();}redoStack.length=0;historyGroup=group;historyAt=Date.now();}}
    el('json').value = JSON.stringify(TGNativeIds.normalize(doc), null, 2); if (changed) { reloadDraftSaved=false; notice(''); dirty = true; el('save-state').textContent = 'Есть несохранённые изменения'; } updateToolbar(); draw(); scheduleValues(); }
  async function refresh() {
    config = await p.api('/config'); config.names ||= {}; config.sourceNames ||= {};
    el('saved').replaceChildren(new Option('Выберите оформление…', ''), ...Object.keys(config.compositions).map(id => userOption(config.names[id] || id, id)));
    el('saved').value = savedId;
    el('sources').replaceChildren(new Option('Новый источник…', ''), ...Object.keys(config.sources).map(id => userOption(config.sourceNames[id] || id, id)));
    el('sources').value = sourceId; renderSources();
  }
  function markSaved() { dirty = false; el('save-state').textContent = 'Сохранено'; updateToolbar(); }
  const generatedId = prefix => prefix + '-' + (crypto.randomUUID?.() || Date.now().toString(36));
  const mayDiscard = () => !dirty || confirm('Изменения не сохранены. Открыть другое оформление?');
  el('id').oninput = () => { reloadDraftSaved=false; dirty = true; el('save-state').textContent = 'Есть несохранённые изменения'; updateToolbar(); };
  el('saved').onchange = run(() => {
    const id = el('saved').value; if (!id) return;
    if (!mayDiscard()) { el('saved').value = savedId; return; }
    savedId = id; el('id').value = config.names[id] || id; selected = 0; resetHistory(); write(config.compositions[id], false); sync(); markSaved(); notice('');
  });
  async function saveCurrent() {
    const name = el('id').value.trim(); if (!name) throw Error('Введите название оформления.');
    const id = savedId || generatedId('panel');
    await p.api('/save', { id, name, document: documentValue() }); savedId = id; await refresh(); markSaved();
  }
  el('save').onclick = run(saveCurrent, 'Оформление сохранено.');
  el('copy').onclick = run(async () => { const name = el('id').value.trim() + ' — копия', id = generatedId('panel'); await p.api('/save', { id, name, document: documentValue() }); savedId = id; el('id').value = name; await refresh(); markSaved(); }, 'Копия сохранена.');
  el('delete').onclick = run(async () => {
    if (!savedId) throw Error('Это оформление ещё не сохранено.');
    if (!confirm('Удалить сохранённое оформление «' + el('id').value + '»?')) return;
    await p.api('/delete', { id: savedId }); savedId = ''; await refresh(); updateToolbar(); el('save-state').textContent = 'Сохранённая копия удалена';
  });
  function create({ screen = window.TGScreenActions?.focused || 0, background = '' } = {}) {
    if (!mayDiscard()) return false; savedId = ''; resetHistory(); el('saved').value = ''; el('id').value = 'Новое оформление'; selected = 0; const doc = initial(); doc.LcdIndex = screen; doc.BackgroudGif = background; write(doc); resetHistory();sync(); tab('design'); notice(''); return true;
  }
  el('new').onclick = () => {if(create())p.el('.ne-document-menu').open=false;};
  el('open').onclick=run(async()=>{const dialog=document.createElement('dialog');dialog.className='content-picker';const heading=text('h2','Мои оформления'),search=document.createElement('input'),list=document.createElement('div'),close=text('button','Закрыть');search.type='search';search.placeholder='Найти оформление';search.setAttribute('aria-label','Найти оформление');list.className='ne-saved-list';function render(){list.replaceChildren();for(const id of Object.keys(config.compositions).filter(id=>(config.names[id]||id).toLowerCase().includes(search.value.toLowerCase()))){const b=text('button',''),canvas=document.createElement('canvas'),name=text('strong',config.names[id]||id);canvas.width=canvas.height=128;canvas.style.cssText='width:80px;height:80px;image-rendering:pixelated;background-color:#111';const doc=config.compositions[id];if(doc.BackgroudGif){canvas.style.backgroundImage='url('+JSON.stringify(doc.BackgroudGif)+')';canvas.style.backgroundSize='cover';}const paint=()=>TGNativeRender.draw(canvas,doc,{},0,paint);paint();b.append(canvas,name);b.translate=false;b.onclick=async()=>{el('saved').value=id;await el('saved').onchange();dialog.close();};list.append(b);}if(!list.children.length)list.textContent='Сохранённых оформлений нет.';}search.oninput=render;close.onclick=()=>dialog.close();dialog.append(heading,search,list,close);document.body.append(dialog);dialog.showModal();render();dialog.onclose=()=>dialog.remove();p.el('.ne-document-menu').open=false;});
  el('undo').onclick=()=>restoreHistory(undoStack,redoStack);el('redo').onclick=()=>restoreHistory(redoStack,undoStack);
  document.addEventListener('keydown',event=>{if(p.el('#native-design').hidden||p.el('#native-design').closest('section').classList.contains('navigation-hidden')||event.target.closest('input,textarea,[contenteditable=true]'))return;if((event.ctrlKey||event.metaKey)&&['z','y'].includes(event.key.toLowerCase())){event.preventDefault();restoreHistory(event.shiftKey||event.key.toLowerCase()==='y'?redoStack:undoStack,event.shiftKey||event.key.toLowerCase()==='y'?undoStack:redoStack);}});

  el('apply').onclick = run(async () => { await saveCurrent(); const result=await p.api('/apply', { id: savedId, name: el('id').value.trim(), document: documentValue() });if(result.cancelled)throw Error('Отправка отменена. Проверьте управление отправкой устройства.');return result; }, result => result?.cancelled ? 'Отправка отменена. Откройте «Устройство → Отправка на устройство».' : 'Оформление отправлено на экран ' + (Number(el('screen').value) + 1) + '.');
  function download(data, extension) { const url = URL.createObjectURL(new Blob([data], { type: 'application/json' })); const a = document.createElement('a'); a.href = url; a.download = (el('id').value || 'оформление') + extension; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); }
  el('export').onclick = run(() => download(JSON.stringify(documentValue(),null,2), '.json'));
  el('bundle').onclick = run(async () => download(JSON.stringify(await p.api('/bundle', { document: documentValue() }), null, 2), '.bundle.json'));
  el('import').onchange = run(async () => {
    const file = el('import').files[0]; if (!file) return;
    try {
      if (!mayDiscard()) return;
      const data = JSON.parse(await file.text());
      const doc = data.document ? await p.api('/import', data) : await p.api('/validate', data);
      savedId = ''; resetHistory(); el('id').value = file.name.replace(/(?:\.bundle)?\.json$/i, ''); selected = 0; write(doc);resetHistory();sync();
      notice('Оформление открыто. Сохраните его в своей библиотеке.');
    } finally { el('import').value = ''; }
  });
  function tab(name) {
    el('toolbar').hidden=name!=='design';
    for (const id of ['design', 'data']) { const active = name === id; el(id).hidden = !active; el(id + '-tab').setAttribute('aria-selected', active); el(id + '-tab').tabIndex = active ? 0 : -1; }
  }
  for (const id of ['design', 'data']) { el(id + '-tab').onclick = () => tab(id); el(id + '-tab').onkeydown = event => { if (['ArrowLeft', 'ArrowRight'].includes(event.key)) { const next = id === 'design' ? 'data' : 'design'; tab(next); el(next + '-tab').focus(); } }; }
  let sourceDirty = false;
  el('data').addEventListener('input', event => { reloadDraftSaved=false; sourceDirty = true; el('source-save-state').textContent='Есть несохранённые изменения';if(event.target.closest('#native-header-fields,#native-query-fields')||['native-source-url','native-source-method','native-source-body'].includes(event.target.id)){inspectSerial++;inspectedFields=[];el('source-fields').hidden=true;el('source-result').hidden=true;} });
  function renderSources(){const root=el('source-list');root.replaceChildren();for(const id of Object.keys(config.sources)){const b=text('button',config.sourceNames[id]||id);b.translate=false;b.setAttribute('aria-pressed',String(id===sourceId));b.onclick=()=>{el('sources').value=id;el('sources').onchange();};root.append(b);}if(!root.children.length)root.append(text('p','Источников пока нет.','hint'));}
  function sourceContext(){el('source-context').hidden=!sourceReturn;el('source-context-title').textContent=sourceReturn?.title||'';el('source-save').textContent=sourceReturn?'Сохранить и использовать':'Сохранить источник';}
  async function returnFromSource(id){const context=sourceReturn;if(context){if(id)await context.use(id);sourceReturn=null;sourceTarget=null;sourceContext();window.TGNavigation.open(context.section||'plugin-native');if(!context.section){tab('design');p.el('#native-prop-type')?.focus();}}}
  el('source-back').onclick=()=>{if(!sourceDirty||confirm('Изменения источника не сохранены. Вернуться?')){sourceDirty=false;returnFromSource();}};
  function openSource(context){if(sourceDirty&&!confirm('Параметры другого источника не сохранены. Продолжить?'))return;sourceReturn=context;resetSource();sourceContext();tab('data');window.TGNavigation.open('plugin-native');el('source-url').focus();}
  function resetSource() { inspectSerial++;el('source-form').hidden=false;el('source-title').textContent='Новый источник';el('source-save-state').textContent='';el('source-fields').hidden=true;inspectedFields=[]; sourceId = ''; el('sources').value = ''; el('source-id').value = 'Новая метрика'; el('source').value = JSON.stringify({ url: '', method: 'GET', path: '', interval: 10000, format: '{value}' }); readSource(); el('source-result').hidden = true; sourceDirty = false; }
  el('sources').onchange = () => { const id = el('sources').value; if (sourceDirty && !confirm('Параметры источника не сохранены. Продолжить?')) { el('sources').value = sourceId; return; } if (!id) { resetSource(); return; } sourceTarget = null; sourceId = id; el('source-form').hidden=false;el('source-title').textContent='Настройка источника';el('source-fields').hidden=true;el('source-save-state').textContent='';renderSources(); el('source-id').value = config.sourceNames[id] || id; el('source').value = JSON.stringify(config.sources[id]); readSource(); sourceDirty = false; el('source-result').hidden = true; };
  el('source-new').onclick = () => { if (!sourceDirty || confirm('Параметры источника не сохранены. Создать новый?')) { if(!sourceReturn)sourceTarget=null;sourceContext();resetSource(); } };
  function pairs(name, target) {
    const root = el(target); root.replaceChildren();
    const object = JSON.parse(el('source-' + name).value || '{}');
    const rows = document.createElement('div'); root.append(rows);
    function update() { const value = {}; rows.querySelectorAll('.ne-pair').forEach(row => { const [key, val] = row.querySelectorAll('input'); if (key.value.trim()) value[key.value.trim()] = val.value; }); el('source-' + name).value = JSON.stringify(value); sourceDirty = true; }
    function add(key = '', value = '') {
      const row = document.createElement('div'); row.className = 'ne-pair';
      const keyInput = document.createElement('input'); keyInput.type = 'text'; keyInput.placeholder = name === 'headers' ? 'Например, Authorization' : 'Название параметра'; keyInput.setAttribute('aria-label', 'Название'); keyInput.value = key;
      const valueInput = document.createElement('input'); valueInput.type = name === 'headers' ? 'password' : 'text'; valueInput.placeholder = 'Значение'; valueInput.setAttribute('aria-label', 'Значение'); valueInput.value = value; valueInput.autocomplete = 'off';
      const remove = text('button', '×'); remove.title = 'Удалить параметр'; remove.setAttribute('aria-label', 'Удалить параметр'); remove.onclick = () => { row.remove(); update(); };
      row.append(keyInput, valueInput, remove); keyInput.oninput = valueInput.oninput = update; rows.append(row);
    }
    for (const [key,value] of Object.entries(object)) add(key, String(value));
    const button = text('button', name === 'headers' ? '＋ Добавить заголовок' : '＋ Добавить параметр'); button.className = 'ne-subtle'; button.onclick = () => add(); root.append(button);
  }
  function readSource() {
    inspectSerial++;
    const source = JSON.parse(el('source').value);
    for (const name of ['url', 'method', 'path', 'format']) el('source-' + name).value = source[name] ?? ({ method: 'GET', format: '{value}' }[name] || '');
    el('source-interval').value = (source.interval || 10000) / 1000;
    for (const name of ['headers', 'query']) el('source-' + name).value = JSON.stringify(source[name] || {}, null, 2);
    el('source-body').value = source.body == null ? '' : typeof source.body === 'string' ? source.body : JSON.stringify(source.body, null, 2);
    pairs('headers', 'header-fields'); pairs('query', 'query-fields');
  }
  function sourceValue() {
    const source = { url: el('source-url').value.trim(), method: el('source-method').value, path: el('source-path').value.trim(), interval: Math.max(1000, Number(el('source-interval').value) * 1000), format: el('source-format').value, headers: JSON.parse(el('source-headers').value || '{}'), query: JSON.parse(el('source-query').value || '{}') };
    if (!/^https?:\/\//.test(source.url)) throw Error('Укажите полный HTTP-адрес API.');
    const body = el('source-body').value; if (body) { try { source.body = JSON.parse(body); } catch { source.body = body; } }
    el('source').value = JSON.stringify(source, null, 2); return source;
  }
  el('source-read-json').onclick = run(readSource, 'Поля источника заполнены.');
  el('source-save').onclick = run(async () => { const name = el('source-id').value.trim(); if (!name) throw Error('Введите название источника.'); const id = sourceId || generatedId('metric'); const source=sourceValue();if(inspectedFields.length&&el('source-field-picker').value==='__none'&&!source.path)throw Error('Выберите значение из полученных данных.');await p.api('/test',{source});await p.api('/source', { id, name, source }); sourceId = id; const unchanged=JSON.stringify(source)===JSON.stringify(sourceValue());sourceDirty=!unchanged;el('source-save-state').textContent=unchanged?'Источник сохранён':'Есть несохранённые изменения';await refresh();if(!unchanged)return;
    if (sourceTarget != null && !sourceReturn) {
      const doc = documentValue(), item = doc.ItemList.find(item => item.TextId === sourceTarget);
      if (item?.type === 23 && config.resourceBase) { item.TextString = config.resourceBase.replace(/\/$/, '') + '/api/native/value?id=' + encodeURIComponent(id); externalSources.delete(item.TextId); write(doc); tab('design'); }
      sourceTarget = null;
    }
    if(sourceReturn)await returnFromSource(id);properties(); window.dispatchEvent(new CustomEvent('tg-sources-changed',{detail:{id}})); }, 'Источник сохранён.');
  function showSourceValue(){const field=inspectedFields.find(f=>f.path===el('source-path').value);if(!field)return;el('source-result').hidden=false;el('source-result').textContent='На экране: '+(el('source-format').value||'{value}').replaceAll('{value}',String(field.value??''));}
  el('source-field-picker').onchange=()=>{el('source-path').value=el('source-field-picker').value;sourceDirty=true;el('source-save-state').textContent='Есть несохранённые изменения';showSourceValue();};el('source-format').addEventListener('input',showSourceValue);
  el('source-test').onclick=run(async()=>{const request=++inspectSerial,source=sourceValue();let fields;try{({fields}=await p.api('/inspect-source',{source}));}catch(error){if(request!==inspectSerial)return false;throw error;}if(request!==inspectSerial)return false;inspectedFields=fields;el('source-fields').hidden=false;el('source-field-picker').replaceChildren(new Option('Выберите значение…','__none'),...fields.map(f=>new Option((f.path||'Ответ целиком')+' — '+String(f.value).slice(0,100),f.path)));el('source-field-picker').value=fields.some(f=>f.path===el('source-path').value)?el('source-path').value:'__none';if(fields.length===1){el('source-field-picker').value=fields[0].path;el('source-field-picker').onchange();}showSourceValue();if(!fields.length)throw Error('В ответе нет текстовых или числовых значений.');return true;},result=>result===false?'':'Данные получены. Выберите значение для экрана.');
  function inputField(parent, field, title, item, options, constraints = {}) {
    const label = text('label', title), input = document.createElement(options ? 'select' : 'input');
    input.id = 'native-prop-' + field;
    if (options) for (const [value, name] of options) input.add(new Option(name, value));
    else input.type = field === 'color' ? 'color' : field === 'TextString' ? 'text' : 'number';
    Object.assign(input, constraints); input.value = item[field] ?? (field === 'update_time' ? 10 : '');
    input.oninput = () => {
      const doc = documentValue(), current = doc.ItemList[selected]; current[field] = ['color', 'TextString'].includes(field) ? input.value : Number(input.value);
      if (field === 'type' && current.type === 23) { current.update_time ||= 10; if (!/^http:\/\//.test(current.TextString)) current.TextString = ''; }
      if (field === 'type' && current.type === 22 && /^http:\/\//.test(current.TextString)) current.TextString = 'Ваш текст';
      if (['x','y','TextWidth','Textheight'].includes(field)) {
        if (input.value === '') return;
        current.TextWidth = Math.max(1, Math.min(128, Math.round(current.TextWidth)));
        current.Textheight = Math.max(1, Math.min(128, Math.round(current.Textheight)));
        current.x = Math.max(0, Math.min(128 - current.TextWidth, Math.round(current.x)));
        current.y = Math.max(0, Math.min(128 - current.Textheight, Math.round(current.y)));
        input.value = current[field];
        for (const name of ['x','y','TextWidth','Textheight']) { const control = p.el('#native-prop-' + name); if (control) control.value = current[name]; }
      }
      write(doc); list(); if (['type','align'].includes(field)) properties();
    };
    label.append(input); parent.append(label); return input;
  }
  function properties() {
    const item = documentValue().ItemList[selected], root = el('properties'); root.replaceChildren(); el('remove').disabled = !item;
    if (!item) { root.append(text('p', 'Добавьте элемент, чтобы настроить текст, время или метрику.', 'hint')); return; }
    const content = document.createElement('fieldset'); content.append(text('legend', 'Содержимое')); root.append(content);
    inputField(content, 'type', 'Что показывать', item, [[22, types[21]], [5, types[4]], [6, types[5]], [12, types[11]], [23, types[22]], ...types.map((name, i) => [i + 1, name]).filter(([id]) => ![22,5,6,12,23].includes(id))]);
    if (item.type === 22) inputField(content, 'TextString', 'Текст', item);
    if (item.type === 23) {
      const label = text('label', 'Источник метрики'), select = document.createElement('select'); select.add(new Option('Выберите источник…', ''));
      for (const id of Object.keys(config.sources)) select.add(userOption(config.sourceNames[id] || id, id));
      select.add(new Option('Внешний URL с DispData', '_url')); select.add(new Option('＋ Настроить новый источник', '_new'));
      try { const url = new URL(item.TextString); select.value = url.pathname === '/api/native/value' && config.sources[url.searchParams.get('id')] ? url.searchParams.get('id') : '_url'; } catch { select.value = externalSources.has(item.TextId) || item.TextString ? '_url' : ''; }
      select.onchange = () => { if (select.value === '_new') { if (sourceDirty && !confirm('Параметры другого источника не сохранены. Продолжить?')) return; sourceTarget=item.TextId;openSource({title:'Источник для элемента «'+(item.TextString||'Метрика')+'» · '+el('id').value,use:async id=>{const doc=documentValue(),target=doc.ItemList.find(i=>i.TextId===item.TextId);if(!target)return;if(!config.resourceBase)throw Error('Укажите доступный часам адрес сервера в настройках.');target.TextString=config.resourceBase.replace(/\/$/,'')+'/api/native/value?id='+encodeURIComponent(id);externalSources.delete(item.TextId);write(doc);properties();}});return; } if (select.value && select.value !== '_url') { if (!config.resourceBase) { notice('Укажите доступный часам адрес сервера в настройках.', true); return; } const doc = documentValue(); doc.ItemList[selected].TextString = config.resourceBase.replace(/\/$/, '') + '/api/native/value?id=' + encodeURIComponent(select.value); write(doc); } else if (select.value === '_url') { const doc = documentValue(); doc.ItemList[selected].TextString = ''; externalSources.add(item.TextId); write(doc); } properties(); };
      label.append(select); content.append(label);
      if (select.value === '_url') inputField(content, 'TextString', 'HTTP-адрес с ответом DispData', item);
      const polling=document.createElement('details');polling.append(text('summary','Обновление значения на часах'));inputField(polling,'update_time','Запрашивать значение с сервера каждые, с',item,null,{min:1,max:86400});content.append(polling);
    }
    const style = document.createElement('fieldset'); style.append(text('legend', 'Внешний вид')); root.append(style);
    const fontLabel=text('label','Шрифт'),fontButton=text('button',fonts.find(f=>f.id===item.font)?TGNativeRender.label(fonts.find(f=>f.id===item.font)):'Шрифт № '+item.font);fontButton.id='native-font-choice';fontButton.className='ne-font-choice';fontButton.onclick=run(async()=>{const id=await TGNativeRender.choose(fonts,TGNativeRender.value(item,values),item.font);if(id!=null){const doc=documentValue();doc.ItemList[selected].font=id;write(doc);properties();}});fontLabel.append(fontButton);style.append(fontLabel);
    const grid = document.createElement('div'); grid.className = 'ne-grid'; style.append(grid);
    inputField(grid, 'color', 'Цвет', item); const mode=inputField(grid,'align','Расположение текста',item,[[4,'Слева'],[3,'По центру'],[5,'Справа'],[1,'Неподвижная строка'],[0,'Бегущая строка'],[2,'Многострочная прокрутка']]);for(const option of [...mode.options]){const groupName=Number(option.value)===0||Number(option.value)===2?'Прокрутка':'Неподвижный текст';let group=[...mode.children].find(n=>n.tagName==='OPTGROUP'&&n.label===groupName);if(!group){group=document.createElement('optgroup');group.label=groupName;mode.append(group);}group.append(option);}
    const layout = document.createElement('fieldset'); layout.append(text('legend', 'Расположение, пиксели')); const position = document.createElement('div'); position.className = 'ne-grid'; layout.append(position); root.append(layout);
    for (const [field, title] of [['x','По горизонтали'],['y','По вертикали'],['TextWidth','Ширина области'],['Textheight','Высота области']]) inputField(position, field, title, item, null, { min: field.startsWith('Text') ? 1 : 0, max:128 });
    const extra=document.createElement('div');root.append(extra);if([0,2].includes(item.align)){
    const directions = [[0,'Влево'],[1,'Вправо']];
    if (![0,1].includes(item.dir)) directions.push([item.dir, `Из импортированного JSON (${item.dir})`]);
    inputField(extra, 'dir', 'Направление движения', item, directions);
    inputField(extra,'speed','Скорость прокрутки',item,null,{min:0,max:100});}const technical=document.createElement('details');technical.append(text('summary','Технические параметры'));inputField(technical,'TextId','ID элемента',item,null,{min:2,max:39});root.append(technical);
  }
  function list() {
    const doc = documentValue(); el('element').replaceChildren(...doc.ItemList.map((item, index) => new Option(types[item.type - 1] || 'Элемент', index))); el('element').value = selected;
    el('element-list').replaceChildren(...doc.ItemList.map((item, index) => {
      const button = document.createElement('button'); button.setAttribute('aria-pressed', String(index === selected));
      const caption = text('small', item.type === 22 ? item.TextString || 'Без текста' : item.type === 23 ? 'Динамическое значение' : `Позиция ${item.x}, ${item.y}`); if (item.type === 22) caption.translate = false; button.append(text('strong', types[item.type - 1] || 'Элемент'), caption);
      button.onclick = () => { selected = index; list(); properties(); draw(); }; return button;
    }));
  }
  function sync() { const doc = documentValue(); if (!Array.isArray(doc.ItemList)) throw Error('В JSON отсутствует список элементов ItemList.'); selected = Math.min(selected, Math.max(0, doc.ItemList.length - 1)); el('screen').value = doc.LcdIndex; el('background').value = doc.BackgroudGif || ''; el('resources').value = doc.BackgroudGif || ''; list(); properties(); draw(); scheduleValues(); }
  function draw() {
    let doc; try { doc = documentValue(); } catch { return; }
    const canvas = el('canvas'), ctx = canvas.getContext('2d'); canvas.style.backgroundImage = doc.BackgroudGif ? `url(${JSON.stringify(doc.BackgroudGif)})` : ''; canvas.style.backgroundSize = '100% 100%';
    el('background-thumb').hidden = !doc.BackgroudGif; el('background-clear').hidden = !doc.BackgroudGif; if (doc.BackgroudGif) el('background-thumb').src = doc.BackgroudGif; else el('background-thumb').removeAttribute('src'); el('library').textContent=doc.BackgroudGif?'Заменить фон':'Выбрать фон';el('background-name').textContent = resourceList.find(resource => resource.url === doc.BackgroudGif)?.name || (doc.BackgroudGif ? 'Выбранный фон' : 'Без фона');
    ctx.clearRect(0, 0, 128, 128);
    const issues=TGNativeRender.draw(canvas,doc,values,performance.now(),draw);el('preview-state').textContent=issues.length?'Схема: '+issues.join('. '):'';
    const item=doc.ItemList?.[selected];if(item){ctx.strokeStyle='#63b4ff';ctx.lineWidth=.5;ctx.strokeRect(item.x+.25,item.y+.25,item.TextWidth-.5,item.Textheight-.5);}
    el('preview').hidden=!doc.ItemList?.some(i=>i.type===23&&/^http:\/\//.test(i.TextString));
    if(!animationFrame&&doc.ItemList?.some(i=>[0,2].includes(i.align)||i.type<=16))animationFrame=requestAnimationFrame(()=>{animationFrame=0;if(!p.el('#native-design').closest('section').classList.contains('navigation-hidden'))draw();});
  }

  function scheduleValues() {
    const items = documentValue().ItemList.filter(item => item.type === 23 && /^http:\/\//.test(item.TextString));
    const key = JSON.stringify(items.map(item => [item.TextId, item.TextString]));
    if (key === previewKey) return; previewKey = key; clearTimeout(previewTimer);
    if (!items.length) return;
    previewTimer = setTimeout(async () => { const request = ++previewSerial; try { const result = await p.api('/preview-values', { items }); if (request === previewSerial) { values = result; draw(); } } catch (error) { notice('Не удалось обновить предпросмотр метрик: ' + error.message, true); } }, 500);
  }
  el('preview').onclick = run(async () => { const request = ++previewSerial; const result = await p.api('/preview-values', {items:documentValue().ItemList}); if (request===previewSerial) { values=result; draw(); } }, 'Значения метрик обновлены в предпросмотре.');
  el('element').onchange = () => { selected=Number(el('element').value); list(); properties(); draw(); };
  el('sync').onclick = run(() => { sync(); dirty=true; el('save-state').textContent='Есть несохранённые изменения'; });
  el('screen').onchange = () => { const doc=documentValue(); doc.LcdIndex=Number(el('screen').value); write(doc); };
  el('background').oninput = () => { const doc=documentValue(); doc.BackgroudGif=el('background').value.trim(); write(doc); el('resources').value=doc.BackgroudGif; };
  el('library').onclick=run(async()=>{const asset=await TGContentPicker.pick({title:'Фон оформления'});if(!asset)return;if(!config.resourceBase)throw Error('Укажите доступный часам адрес сервера в настройках.');await window.TGNativeEditor.setBackground(config.resourceBase.replace(/\/$/,'')+asset.gifUrl);});
  el('background-clear').onclick = () => { el('background').value = ''; el('background').oninput(); };
  el('resources').onchange = () => { el('background').value=el('resources').value; el('background').oninput(); };
  async function resources() { const list=await p.api('/resources'); resourceList=list; const current=documentValue().BackgroudGif||''; el('resources').replaceChildren(new Option('Без фона',''),...list.map(resource=>userOption(resource.name,resource.url))); el('resources').value=current; draw(); }
  el('add').onclick=()=>{const dialog=document.createElement('dialog');dialog.className='content-picker';dialog.append(text('h2','Что добавить'));for(const [type,label]of [[22,'Текст'],[5,'Время'],[12,'Дата'],[23,'Значение источника']]){const b=text('button',label);b.onclick=()=>{const doc=documentValue(),id=TGNativeIds.next(doc.ItemList);if(id==null){notice('Можно добавить не более 38 элементов.',true);dialog.close();return;}const item={...initial().ItemList[0],TextId:id,type,y:Math.min(108,doc.ItemList.length*24)};if(type===23){item.TextString='';item.update_time=10;}doc.ItemList.push(item);selected=doc.ItemList.length-1;write(doc);sync();dialog.close();};dialog.append(b);}const close=text('button','Отмена');close.onclick=()=>dialog.close();dialog.append(close);document.body.append(dialog);dialog.showModal();dialog.onclose=()=>dialog.remove();};
  el('remove').onclick = () => { const doc=documentValue(); doc.ItemList.splice(selected,1); selected=Math.max(0,selected-1);write(doc);sync(); };
  el('gif').onchange = run(async () => {
    const file=el('gif').files[0]; if(!file)return; notice('Загружаю фон…');
    const response=await fetch('/api/gallery/upload?name='+encodeURIComponent(file.name),{method:'POST',body:file}); const asset=await response.json();if(!response.ok)throw Error(asset.error);if(asset.status!=='decoded')throw Error('Файл сохранён, но его формат не удалось прочитать. Выберите GIF или изображение.');
    if(!config.resourceBase)throw Error('В настройках не указан доступный часам адрес сервера.');
    const doc=documentValue();doc.BackgroudGif=config.resourceBase.replace(/\/$/,'')+asset.gifUrl;write(doc);await resources();sync();window.dispatchEvent(new CustomEvent('tg-media-changed', { detail: { origin: 'native' } }));el('gif').value='';
  },'Фон добавлен в библиотеку и выбран для оформления.');
  const point=event=>{const rect=el('canvas').getBoundingClientRect();return{x:(event.clientX-rect.left)*128/rect.width,y:(event.clientY-rect.top)*128/rect.height};};
  function move(x,y) {const doc=documentValue(),item=doc.ItemList[selected];if(!item)return;item.x=Math.max(0,Math.min(128-item.TextWidth,Math.round(x)));item.y=Math.max(0,Math.min(128-item.Textheight,Math.round(y)));write(doc);for(const field of ['x','y']){const input=p.el('#native-prop-'+field);if(input)input.value=item[field];}}
  el('canvas').onpointerdown=event=>{const pos=point(event),doc=documentValue();const index=doc.ItemList.findLastIndex(i=>pos.x>=i.x&&pos.x<=i.x+i.TextWidth&&pos.y>=i.y&&pos.y<=i.y+i.Textheight);if(index<0)return;selected=index;const item=doc.ItemList[index];drag={x:pos.x-item.x,y:pos.y-item.y};list();properties();draw();el('canvas').setPointerCapture(event.pointerId);el('canvas').focus();};
  el('canvas').onpointermove=event=>{if(drag){const pos=point(event);move(pos.x-drag.x,pos.y-drag.y);}};
  el('canvas').onpointerup=el('canvas').onpointercancel=()=>{drag=null;historyGroup='';};
  el('canvas').onkeydown=event=>{const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[event.key],item=documentValue().ItemList[selected];if(delta&&item){event.preventDefault();const step=event.shiftKey?8:1;move(item.x+delta[0]*step,item.y+delta[1]*step);}};
  window.addEventListener('tg-navigation-change',event=>{if(event.detail.id==='plugin-native')draw();});
  window.addEventListener('tg-resource-settings-changed',()=>Promise.all([refresh(),resources()]).catch(error=>notice(error.message,true)));
  window.addEventListener('beforeunload',event=>{if((dirty||sourceDirty)&&!reloadDraftSaved){event.preventDefault();event.returnValue='';}});
  window.addEventListener('tg-media-changed',event=>{ if(event.detail?.origin !== 'native') resources().catch(error=>notice(error.message,true)); });
  window.TGNativeEditor={openSource,preserveDraft:async()=>{const fields=Object.fromEntries([...el('data').querySelectorAll('input[id],select[id],textarea[id]')].map(input=>[input.id,input.value]));await p.api('/draft',{key:draftKey,draft:dirty||sourceDirty?{document:documentValue(),savedId,name:el('id').value,selected,sourceId,sourceDirty,sourceTarget,sourceContext:sourceReturn?{title:sourceReturn.title,section:sourceReturn.section}:null,fields}:null});reloadDraftSaved=true;},get background(){return documentValue().BackgroudGif;},create,openDocument:async(content,screen)=>{if(!mayDiscard())return false;await refresh();const doc=structuredClone(content.document);doc.LcdIndex=screen;savedId=content.compositionId&&config.compositions[content.compositionId]?content.compositionId:'';el('saved').value=savedId;el('id').value=content.name||config.names[savedId]||'Оформление экрана '+(screen+1);selected=0;resetHistory();write(doc,false);sync();dirty=false;updateToolbar();el('save-state').textContent='Версия, отправленная на экран';tab('design');notice('Изменения попадут на часы после «Сохранить и показать».');return true;},setBackground:async url=>{const doc=documentValue();doc.BackgroudGif=url;write(doc);await resources();sync();tab('design');}};
  let renderUnit;onEngineState(state=>{if(renderUnit!==state.unit){renderUnit=state.unit;draw();}});
  write(initial(),false);sync();readSource();updateToolbar();
  Promise.all([refresh(),resources()]).then(async()=>{const {draft}=await p.api('/draft?key='+encodeURIComponent(draftKey));if(draft){savedId=draft.savedId||'';el('id').value=draft.name;selected=draft.selected||0;sourceId=draft.sourceId||'';sourceTarget=draft.sourceTarget;write(draft.document);resetHistory();sync();el('saved').value=savedId;for(const [id,value]of Object.entries(draft.fields||{})){const input=document.getElementById(id);if(input)input.value=value;}pairs('headers','header-fields');pairs('query','query-fields');sourceDirty=!!draft.sourceDirty;if(sourceDirty||sourceId){el('source-form').hidden=false;tab('data');}if(draft.sourceContext){const context=draft.sourceContext;sourceReturn={...context,use:async id=>{if(context.section==='plugin-media-state'){window.dispatchEvent(new CustomEvent('tg-source-selected',{detail:{section:context.section,id}}));return;}const doc=documentValue(),target=doc.ItemList.find(i=>i.TextId===sourceTarget);if(target){if(!config.resourceBase)throw Error('Укажите доступный часам адрес сервера в настройках.');target.TextString=config.resourceBase.replace(/\/$/,'')+'/api/native/value?id='+encodeURIComponent(id);write(doc);properties();}}};sourceContext();}notice('Черновик восстановлен после изменения плагинов.');await p.api('/draft',{key:draftKey,draft:null});}properties();}).catch(error=>notice(error.message,true));
  p.api('/fonts').then(data=>{fonts=data.FontList||[];properties();draw();}).catch(error=>{el('save-state').title='Каталог шрифтов: '+error.message;el('font-choice')?.setAttribute('title',error.message);});
})();
