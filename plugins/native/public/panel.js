(() => {
  const p = TG.plugin('native'), el = id => p.el('#native-' + id);
  let config = { sources: {}, compositions: {}, names: {}, sourceNames: {} }, fonts = [], selected = 0, savedId = '', sourceId = '', dirty = false, values = {}, previewTimer, previewSerial = 0, previewKey = '', resourceList = [], sourceTarget = null;
  const draftKey=sessionStorage.getItem('tg-editor-key')||(crypto.randomUUID?.()||'editor-'+[...crypto.getRandomValues(new Uint8Array(16))].map(n=>n.toString(16).padStart(2,'0')).join(''));sessionStorage.setItem('tg-editor-key',draftKey);
  let reloadDraftSaved=false;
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
    finally { if (button) button.disabled = false; }
  };
  function write(doc, changed = true) { el('json').value = JSON.stringify(TGNativeIds.normalize(doc), null, 2); if (changed) { reloadDraftSaved=false; notice(''); dirty = true; el('save-state').textContent = 'Есть несохранённые изменения'; } draw(); scheduleValues(); }
  async function refresh() {
    config = await p.api('/config'); config.names ||= {}; config.sourceNames ||= {};
    el('saved').replaceChildren(new Option('Выберите оформление…', ''), ...Object.keys(config.compositions).map(id => userOption(config.names[id] || id, id)));
    el('saved').value = savedId;
    el('sources').replaceChildren(new Option('Новый источник…', ''), ...Object.keys(config.sources).map(id => userOption(config.sourceNames[id] || id, id)));
    el('sources').value = sourceId;
  }
  function markSaved() { dirty = false; el('save-state').textContent = 'Сохранено'; }
  const generatedId = prefix => prefix + '-' + (crypto.randomUUID?.() || Date.now().toString(36));
  const mayDiscard = () => !dirty || confirm('Изменения не сохранены. Открыть другое оформление?');
  el('id').oninput = () => { reloadDraftSaved=false; dirty = true; el('save-state').textContent = 'Есть несохранённые изменения'; };
  el('saved').onchange = run(() => {
    const id = el('saved').value; if (!id) return;
    if (!mayDiscard()) { el('saved').value = savedId; return; }
    savedId = id; el('id').value = config.names[id] || id; selected = 0; write(config.compositions[id], false); sync(); markSaved(); notice('');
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
    await p.api('/delete', { id: savedId }); savedId = ''; await refresh(); el('save-state').textContent = 'Сохранённая копия удалена';
  });
  function create({ screen = window.TGScreenActions?.focused || 0, background = '' } = {}) {
    if (!mayDiscard()) return false; savedId = ''; el('saved').value = ''; el('id').value = 'Новое оформление'; selected = 0; const doc = initial(); doc.LcdIndex = screen; doc.BackgroudGif = background; write(doc); sync(); tab('design'); notice(''); return true;
  }
  el('new').onclick = () => create();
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
      savedId = ''; el('id').value = file.name.replace(/(?:\.bundle)?\.json$/i, ''); selected = 0; write(doc); sync();
      notice('Оформление открыто. Сохраните его в своей библиотеке.');
    } finally { el('import').value = ''; }
  });
  function tab(name) {
    for (const id of ['design', 'data']) { const active = name === id; el(id).hidden = !active; el(id + '-tab').setAttribute('aria-selected', active); el(id + '-tab').tabIndex = active ? 0 : -1; }
  }
  for (const id of ['design', 'data']) { el(id + '-tab').onclick = () => tab(id); el(id + '-tab').onkeydown = event => { if (['ArrowLeft', 'ArrowRight'].includes(event.key)) { const next = id === 'design' ? 'data' : 'design'; tab(next); el(next + '-tab').focus(); } }; }
  let sourceDirty = false;
  el('data').addEventListener('input', () => { reloadDraftSaved=false; sourceDirty = true; });
  function resetSource() { sourceId = ''; el('sources').value = ''; el('source-id').value = 'Новая метрика'; el('source').value = JSON.stringify({ url: '', method: 'GET', path: '', interval: 10000, format: '{value}' }); readSource(); el('source-result').hidden = true; sourceDirty = false; }
  el('sources').onchange = () => { const id = el('sources').value; if (sourceDirty && !confirm('Параметры источника не сохранены. Продолжить?')) { el('sources').value = sourceId; return; } if (!id) { resetSource(); return; } sourceTarget = null; sourceId = id; el('source-id').value = config.sourceNames[id] || id; el('source').value = JSON.stringify(config.sources[id]); readSource(); sourceDirty = false; el('source-result').hidden = true; };
  el('source-new').onclick = () => { if (!sourceDirty || confirm('Параметры источника не сохранены. Создать новый?')) { sourceTarget = null; resetSource(); } };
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
  el('source-save').onclick = run(async () => { const name = el('source-id').value.trim(); if (!name) throw Error('Введите название источника.'); const id = sourceId || generatedId('metric'); await p.api('/source', { id, name, source: sourceValue() }); sourceId = id; sourceDirty = false; await refresh();
    if (sourceTarget != null) {
      const doc = documentValue(), item = doc.ItemList.find(item => item.TextId === sourceTarget);
      if (item?.type === 23 && config.resourceBase) { item.TextString = config.resourceBase.replace(/\/$/, '') + '/api/native/value?id=' + encodeURIComponent(id); externalSources.delete(item.TextId); write(doc); tab('design'); }
      sourceTarget = null;
    }
    properties(); window.dispatchEvent(new Event('tg-sources-changed')); }, 'Источник сохранён.');
  el('source-test').onclick = run(async () => { const result = await p.api('/test', { source: sourceValue() }); el('source-result').hidden = false; el('source-result').textContent = 'Получено значение: ' + result.DispData; }, 'Подключение работает.');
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
      write(doc); list(); if (field === 'type') properties();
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
      select.onchange = () => { if (select.value === '_new') { if (sourceDirty && !confirm('Параметры другого источника не сохранены. Продолжить?')) return; sourceTarget = item.TextId; tab('data'); resetSource(); el('source-url').focus(); return; } if (select.value && select.value !== '_url') { if (!config.resourceBase) { notice('Укажите доступный часам адрес сервера в настройках.', true); return; } const doc = documentValue(); doc.ItemList[selected].TextString = config.resourceBase.replace(/\/$/, '') + '/api/native/value?id=' + encodeURIComponent(select.value); write(doc); } else if (select.value === '_url') { const doc = documentValue(); doc.ItemList[selected].TextString = ''; externalSources.add(item.TextId); write(doc); } properties(); };
      label.append(select); content.append(label);
      if (select.value === '_url') inputField(content, 'TextString', 'HTTP-адрес с ответом DispData', item);
      inputField(content, 'update_time', 'Обновление на часах, с', item, null, { min:1, max:86400 });
    }
    const style = document.createElement('fieldset'); style.append(text('legend', 'Внешний вид')); root.append(style);
    inputField(style, 'font', 'Шрифт Divoom', item, fonts.length ? fonts.map(font => [font.id, `${font.name} · ${font.high} пикс. (№${font.id})`]) : [[item.font, 'Шрифт №' + item.font]]);
    const grid = document.createElement('div'); grid.className = 'ne-grid'; style.append(grid);
    inputField(grid, 'color', 'Цвет', item); inputField(grid, 'align', 'Отображение текста', item, [[4,'Слева'],[3,'По центру'],[5,'Справа'],[1,'Неподвижная строка'],[0,'Бегущая строка'],[2,'Многострочная прокрутка']]);
    const layout = document.createElement('fieldset'); layout.append(text('legend', 'Расположение, пиксели')); const position = document.createElement('div'); position.className = 'ne-grid'; layout.append(position); root.append(layout);
    for (const [field, title] of [['x','По горизонтали'],['y','По вертикали'],['TextWidth','Ширина области'],['Textheight','Высота области']]) inputField(position, field, title, item, null, { min: field.startsWith('Text') ? 1 : 0, max:128 });
    const extra = document.createElement('details'); extra.append(text('summary', 'Движение текста и ID')); root.append(extra);
    const directions = [[0,'Влево'],[1,'Вправо']];
    if (![0,1].includes(item.dir)) directions.push([item.dir, `Из импортированного JSON (${item.dir})`]);
    inputField(extra, 'dir', 'Направление движения', item, directions);
    inputField(extra, 'speed', 'Скорость (0–100)', item, null, { min:0, max:100 }); inputField(extra, 'TextId', 'ID элемента (2–39)', item, null, { min:2, max:39 });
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
    el('background-thumb').hidden = !doc.BackgroudGif; el('background-clear').hidden = !doc.BackgroudGif; if (doc.BackgroudGif) el('background-thumb').src = doc.BackgroudGif; else el('background-thumb').removeAttribute('src'); el('background-name').textContent = resourceList.find(resource => resource.url === doc.BackgroudGif)?.name || (doc.BackgroudGif ? 'Фон по ссылке' : 'Без фона');
    ctx.clearRect(0, 0, 128, 128);
    const now = new Date(), pad = n => String(n).padStart(2, '0');
    const clock = { 1:pad(now.getSeconds()),2:pad(now.getMinutes()),3:pad(now.getHours()),4:now.getHours()<12?'AM':'PM',5:`${pad(now.getHours())}:${pad(now.getMinutes())}`,6:now.toLocaleTimeString('ru-RU'),7:String(now.getFullYear()),8:String(now.getDate()),9:String(now.getMonth()+1),10:`${now.getMonth()+1}/${now.getFullYear()}`,11:`${now.getDate()}.${now.getMonth()+1}`,12:now.toLocaleDateString('ru-RU'),13:now.toLocaleDateString('ru-RU',{weekday:'short'}),14:now.toLocaleDateString('ru-RU',{weekday:'short'}),15:now.toLocaleDateString('ru-RU',{weekday:'long'}),16:now.toLocaleDateString('ru-RU',{month:'long'}) };
    doc.ItemList?.forEach((item, index) => {
      const font = fonts.find(font => font.id === item.font), size = Math.min(item.Textheight, Number(font?.high) || 14);
      ctx.save(); ctx.beginPath(); ctx.rect(item.x,item.y,item.TextWidth,item.Textheight); ctx.clip(); ctx.fillStyle=item.color; ctx.font=`${size}px sans-serif`; ctx.textAlign=item.align===3?'center':item.align===5?'right':'left';
      const x=item.x+(ctx.textAlign==='center'?item.TextWidth/2:ctx.textAlign==='right'?item.TextWidth:0);
      ctx.fillText(item.type===23?values[item.TextId]||'Метрика':item.type===22?item.TextString:clock[item.type]||types[item.type-1], x,item.y+size); ctx.restore();
      if (index===selected) { ctx.strokeStyle='#63b4ff'; ctx.lineWidth=.5; ctx.strokeRect(item.x+.25,item.y+.25,item.TextWidth-.5,item.Textheight-.5); }
    });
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
  el('library').onclick = () => {if(!window.TGMediaLibrary){notice('Плагин библиотеки не включён. Включите его в управлении плагинами.',true);return;}window.TGMediaLibrary.pickBackground();};
  el('background-clear').onclick = () => { el('background').value = ''; el('background').oninput(); };
  el('resources').onchange = () => { el('background').value=el('resources').value; el('background').oninput(); };
  async function resources() { const list=await p.api('/resources'); resourceList=list; const current=documentValue().BackgroudGif||''; el('resources').replaceChildren(new Option('Без фона',''),...list.map(resource=>userOption(resource.name,resource.url))); el('resources').value=current; draw(); }
  el('add').onclick = () => { const doc=documentValue(), id=TGNativeIds.next(doc.ItemList); if(id==null){notice('Можно добавить не более 38 элементов.',true);return;} doc.ItemList.push({...initial().ItemList[0],TextId:id,y:Math.min(108,doc.ItemList.length*24)}); selected=doc.ItemList.length-1; write(doc);sync();p.el('#native-prop-type')?.focus(); };
  el('remove').onclick = () => { const doc=documentValue(); doc.ItemList.splice(selected,1); selected=Math.max(0,selected-1);write(doc);sync(); };
  el('gif').onchange = run(async () => {
    const file=el('gif').files[0]; if(!file)return; notice('Загружаю фон…');
    const response=await fetch('/api/gallery/upload?name='+encodeURIComponent(file.name),{method:'POST',body:file}); const asset=await response.json();if(!response.ok)throw Error(asset.error);if(asset.status!=='decoded')throw Error('Файл сохранён, но его формат не удалось прочитать. Выберите GIF или изображение.');
    if(!config.resourceBase)throw Error('В настройках не указан доступный часам адрес сервера.');
    const doc=documentValue();doc.BackgroudGif=config.resourceBase.replace(/\/$/,'')+asset.gifUrl;write(doc);await resources();sync();window.dispatchEvent(new CustomEvent('tg-media-changed', { detail: { origin: 'native' } }));el('gif').value='';
  },'Фон добавлен в библиотеку и выбран для оформления.');
  const point=event=>{const rect=el('canvas').getBoundingClientRect();return{x:(event.clientX-rect.left)*128/rect.width,y:(event.clientY-rect.top)*128/rect.height};};
  let drag=null;
  function move(x,y) {const doc=documentValue(),item=doc.ItemList[selected];if(!item)return;item.x=Math.max(0,Math.min(128-item.TextWidth,Math.round(x)));item.y=Math.max(0,Math.min(128-item.Textheight,Math.round(y)));write(doc);for(const field of ['x','y']){const input=p.el('#native-prop-'+field);if(input)input.value=item[field];}}
  el('canvas').onpointerdown=event=>{const pos=point(event),doc=documentValue();const index=doc.ItemList.findLastIndex(i=>pos.x>=i.x&&pos.x<=i.x+i.TextWidth&&pos.y>=i.y&&pos.y<=i.y+i.Textheight);if(index<0)return;selected=index;const item=doc.ItemList[index];drag={x:pos.x-item.x,y:pos.y-item.y};list();properties();draw();el('canvas').setPointerCapture(event.pointerId);el('canvas').focus();};
  el('canvas').onpointermove=event=>{if(drag){const pos=point(event);move(pos.x-drag.x,pos.y-drag.y);}};
  el('canvas').onpointerup=el('canvas').onpointercancel=()=>{drag=null;};
  el('canvas').onkeydown=event=>{const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[event.key],item=documentValue().ItemList[selected];if(delta&&item){event.preventDefault();const step=event.shiftKey?8:1;move(item.x+delta[0]*step,item.y+delta[1]*step);}};
  window.addEventListener('tg-resource-settings-changed',()=>Promise.all([refresh(),resources()]).catch(error=>notice(error.message,true)));
  window.addEventListener('beforeunload',event=>{if((dirty||sourceDirty)&&!reloadDraftSaved){event.preventDefault();event.returnValue='';}});
  window.addEventListener('tg-media-changed',event=>{ if(event.detail?.origin !== 'native') resources().catch(error=>notice(error.message,true)); });
  window.TGNativeEditor={preserveDraft:async()=>{const fields=Object.fromEntries([...el('data').querySelectorAll('input[id],select[id],textarea[id]')].map(input=>[input.id,input.value]));await p.api('/draft',{key:draftKey,draft:dirty||sourceDirty?{document:documentValue(),savedId,name:el('id').value,selected,sourceId,sourceDirty,sourceTarget,fields}:null});reloadDraftSaved=true;},get background(){return documentValue().BackgroudGif;},create,openDocument:async(content,screen)=>{if(!mayDiscard())return false;await refresh();const doc=structuredClone(content.document);doc.LcdIndex=screen;savedId=content.compositionId&&config.compositions[content.compositionId]?content.compositionId:'';el('saved').value=savedId;el('id').value=content.name||config.names[savedId]||'Оформление экрана '+(screen+1);selected=0;write(doc,false);sync();dirty=false;el('save-state').textContent='Версия, отправленная на экран';tab('design');notice('Изменения попадут на часы после «Сохранить и показать».');return true;},setBackground:async url=>{const doc=documentValue();doc.BackgroudGif=url;write(doc);await resources();sync();tab('design');}};
  write(initial(),false);sync();readSource();
  Promise.all([refresh(),resources()]).then(async()=>{const {draft}=await p.api('/draft?key='+encodeURIComponent(draftKey));if(draft){savedId=draft.savedId||'';el('id').value=draft.name;selected=draft.selected||0;sourceId=draft.sourceId||'';sourceTarget=draft.sourceTarget;write(draft.document);sync();el('saved').value=savedId;for(const [id,value]of Object.entries(draft.fields||{})){const input=document.getElementById(id);if(input)input.value=value;}pairs('headers','header-fields');pairs('query','query-fields');sourceDirty=!!draft.sourceDirty;notice('Черновик восстановлен после изменения плагинов.');await p.api('/draft',{key:draftKey,draft:null});}properties();}).catch(error=>notice(error.message,true));
  p.api('/fonts').then(data=>{fonts=data.FontList||[];properties();draw();}).catch(error=>{el('save-state').title='Каталог шрифтов: '+error.message;});
})();
