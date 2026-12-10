(() => {
  const p = TG.plugin('native'), el = id => p.el('#native-' + id);
  let config = {};
  const documentValue = () => JSON.parse(el('json').value);
  const run = fn => async () => { try { const result = await fn(); el('result').textContent = JSON.stringify(result ?? { ok: true }, null, 2); } catch (e) { el('result').textContent = e.message; } };
  async function refresh() {
    config = await p.api('/config');
    el('sources').replaceChildren(...Object.keys(config.sources).map(id => { const o = document.createElement('option'); o.value = o.textContent = id; return o; }));
    el('saved').replaceChildren(...Object.keys(config.compositions).map(id => { const o = document.createElement('option'); o.value = o.textContent = id; return o; }));
  }
  el('json').value = JSON.stringify({ Command: 'Draw/SendHttpItemList', LcdIndex: 0, NewFlag: 1, BackgroudGif: '', ItemList: [{ TextId: 0, type: 22, x: 0, y: 10, font: 4, TextWidth: 128, Textheight: 16, dir: 0, speed: 100, align: 3, color: '#ffffff', TextString: 'Hello' }] }, null, 2);
  el('load').onclick = run(() => { el('id').value = el('saved').value; el('json').value = JSON.stringify(config.compositions[el('saved').value], null, 2); sync(); });
  el('save').onclick = run(async () => { await p.api('/save', { id: el('id').value, document: documentValue() }); await refresh(); });
  el('delete').onclick = run(async () => { await p.api('/delete', { id: el('id').value }); await refresh(); });
  el('apply').onclick = run(() => p.api('/apply', { id: el('id').value, document: documentValue() }));
  el('export').onclick = run(() => { const url = URL.createObjectURL(new Blob([el('json').value], { type: 'application/json' })); const a = document.createElement('a'); a.href = url; a.download = el('id').value + '.json'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); });
  el('import').onchange = run(async () => { const data = JSON.parse(await el('import').files[0].text()); el('json').value = JSON.stringify(data.document ? await p.api('/import', data) : data, null, 2); sync(); });
  el('bundle').onclick = run(async () => { const data = await p.api('/bundle', { document: documentValue() }); const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })); const a = document.createElement('a'); a.href = url; a.download = el('id').value + '.bundle.json'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); });
  let previewSerial = 0;
  el('preview').onclick = run(async () => {
    const request = ++previewSerial, doc = documentValue(), canvas = el('canvas'), ctx = canvas.getContext('2d');
    canvas.style.backgroundImage = doc.BackgroudGif ? `url(${JSON.stringify(doc.BackgroudGif)})` : '';
    canvas.style.backgroundSize = '100% 100%';
    const values = doc.ItemList.some(item => item.type === 23) ? await p.api('/preview-values', { items: doc.ItemList }) : {};
    if (request !== previewSerial) return;
    ctx.clearRect(0, 0, 128, 128);
    const now = new Date(), pad = value => String(value).padStart(2, '0');
    const clock = { 1: pad(now.getSeconds()), 2: pad(now.getMinutes()), 3: pad(now.getHours()), 4: now.getHours() < 12 ? 'AM' : 'PM', 5: `${pad(now.getHours())}:${pad(now.getMinutes())}`, 6: now.toLocaleTimeString(), 7: String(now.getFullYear()), 8: String(now.getDate()), 9: String(now.getMonth()+1), 10: `${now.getMonth()+1}/${now.getFullYear()}`, 12: now.toLocaleDateString(), 13: now.toLocaleDateString('en',{weekday:'short'}).slice(0,2), 14: now.toLocaleDateString('en',{weekday:'short'}), 15: now.toLocaleDateString('en',{weekday:'long'}), 16: now.toLocaleDateString('en',{month:'short'}) };
    doc.ItemList.forEach((item, index) => {
      const font = fonts.find(font => font.id === item.font), size = Math.min(item.Textheight, Number(font?.high) || 14);
      ctx.save(); ctx.beginPath(); ctx.rect(item.x, item.y, item.TextWidth, item.Textheight); ctx.clip(); ctx.fillStyle = item.color; ctx.font = `${size}px sans-serif`;
      ctx.textAlign = item.align === 3 ? 'center' : item.align === 5 ? 'right' : 'left';
      const x = item.x + (ctx.textAlign === 'center' ? item.TextWidth/2 : ctx.textAlign === 'right' ? item.TextWidth : 0);
      ctx.fillText(item.type === 23 ? values[item.TextId] || '[HTTP]' : item.type === 22 ? item.TextString : clock[item.type] || `[${elementTypes[item.type-1]}]`, x, item.y + size); ctx.restore();
      if (index === Number(el('element').value)) { ctx.strokeStyle = '#55ccff'; ctx.lineWidth = 0.5; ctx.strokeRect(item.x + 0.25, item.y + 0.25, item.TextWidth - 0.5, item.Textheight - 0.5); }
    });
  });

  el('source-save').onclick = run(async () => { await p.api('/source', { id: el('source-id').value, source: sourceValue() }); await refresh(); properties(); });
  el('source-load').onclick = run(() => { const id = el('sources').value; el('source-id').value = id; el('source').value = JSON.stringify(config.sources[id], null, 2); readSource(); });
  el('source-test').onclick = run(() => p.api('/test', { id: el('source-id').value, source: sourceValue() }));
  function readSource() {
    const source = JSON.parse(el('source').value);
    for (const name of ['url', 'method', 'path', 'interval', 'format']) el('source-' + name).value = source[name] ?? ({ method: 'GET', interval: 10000, format: '{value}' }[name] || '');
    for (const name of ['headers', 'query']) el('source-' + name).value = JSON.stringify(source[name] || {}, null, 2);
    el('source-body').value = source.body == null ? '' : typeof source.body === 'string' ? source.body : JSON.stringify(source.body, null, 2);
  }
  function sourceValue() {
    const source = { url: el('source-url').value, method: el('source-method').value, path: el('source-path').value,
      interval: Number(el('source-interval').value), format: el('source-format').value,
      headers: JSON.parse(el('source-headers').value || '{}'), query: JSON.parse(el('source-query').value || '{}') };
    const body = el('source-body').value; if (body) { try { source.body = JSON.parse(body); } catch { source.body = body; } }
    el('source').value = JSON.stringify(source, null, 2); return source;
  }
  el('source-read-json').onclick = run(readSource);
  readSource();
  let fonts = [];
  const elementTypes = ['Seconds', 'Minutes', 'Hours', 'AM/PM', 'Time HH:MM', 'Time HH:MM:SS', 'Year', 'Day', 'Month', 'Month/year', 'Month and day', 'Full date', 'Weekday (2 letters)', 'Weekday (3 letters)', 'Full weekday', 'Month name', 'Temperature', 'High temperature', 'Low temperature', 'Weather', 'Noise', 'Static text', 'HTTP text'];
  const fields = ['TextId', 'type', 'x', 'y', 'font', 'TextWidth', 'Textheight', 'dir', 'speed', 'align', 'color', 'TextString', 'update_time'];
  function write(doc) { el('json').value = JSON.stringify(doc, null, 2); }
  function properties() {
    const doc = documentValue(), index = Number(el('element').value), item = doc.ItemList[index];
    el('properties').replaceChildren();
    if (!item) return;
    for (const field of fields) {
      const label = document.createElement('label'); label.textContent = field + ' ';
      const input = document.createElement(field === 'type' || field === 'font' && fonts.length ? 'select' : 'input');
      if (field === 'type') elementTypes.forEach((name, i) => { const option = document.createElement('option'); option.value = i + 1; option.textContent = `${i + 1}: ${name}`; input.append(option); });
      else if (input.tagName === 'SELECT') for (const font of fonts) { const opt = document.createElement('option'); opt.value = font.id; opt.textContent = `${font.id}: ${font.name} (${font.width}×${font.high})`; input.append(opt); }
      else input.type = field === 'color' ? 'color' : field === 'TextString' ? 'text' : 'number';
      input.value = item[field] ?? (field === 'update_time' ? 10 : ''); input.style.width = field === 'TextString' ? '300px' : '110px';
      input.onchange = () => { const current = documentValue(); current.ItemList[index][field] = ['color', 'TextString'].includes(field) ? input.value : Number(input.value); write(current); if (field === 'type' || field === 'font') properties(); };
      if (field === 'TextString' && item.type === 23) {
        const select = document.createElement('select'), placeholder = document.createElement('option'); placeholder.textContent = 'Shared HTTP source…'; placeholder.value = ''; select.append(placeholder);
        for (const id of Object.keys(config.sources || {})) { const option = document.createElement('option'); option.value = id; option.textContent = id; select.append(option); }
        select.onchange = () => { if (!select.value) return; if (!config.resourceBase) throw new Error('Configure resource base URL'); input.value = config.resourceBase + '/api/native/value?id=' + encodeURIComponent(select.value); input.onchange(); };
        label.append(select);
      }
      label.append(input);
      if (field === 'font') { const font = fonts.find(f => f.id === Number(item.font)); if (font?.fontUrl?.startsWith('group1/')) { const link = document.createElement('a'); link.href = 'https://f.divoom-gz.com/' + font.fontUrl; link.textContent = ' firmware font file'; link.target = '_blank'; link.rel = 'noopener'; label.append(link); } }
      el('properties').append(label);
    }
  }
  function sync() {
    const doc = documentValue(); el('screen').value = doc.LcdIndex; el('background').value = doc.BackgroudGif || '';
    el('element').replaceChildren(...doc.ItemList.map((item, index) => { const o = document.createElement('option'); o.value = index; o.textContent = `TextId ${item.TextId} (type ${item.type})`; return o; })); properties();
  }
  el('element').onchange = properties;
  el('sync').onclick = run(sync);
  el('screen').onchange = run(() => { const doc = documentValue(); doc.LcdIndex = Number(el('screen').value); write(doc); });
  el('resources').onchange = run(() => { if (!el('resources').value) return; el('background').value = el('resources').value; el('background').onchange(); });
  p.api('/resources').then(resources => { for (const resource of resources) { const option = document.createElement('option'); option.value = resource.url; option.textContent = resource.name; el('resources').append(option); } }).catch(() => {});
  el('background').onchange = run(() => { const doc = documentValue(); doc.BackgroudGif = el('background').value; write(doc); });
  el('add').onclick = run(() => { const doc = documentValue(); const used = new Set(doc.ItemList.map(i => i.TextId)); const id = Array.from({ length: 40 }, (_, i) => i).find(i => !used.has(i)); if (id == null) throw new Error('40 elements maximum'); doc.ItemList.push({ TextId: id, type: 22, x: 0, y: 0, font: 4, TextWidth: 128, Textheight: 16, dir: 0, speed: 100, align: 3, color: '#ffffff', TextString: 'Text' }); write(doc); sync(); });
  el('remove').onclick = run(() => { const doc = documentValue(); doc.ItemList.splice(Number(el('element').value), 1); write(doc); sync(); });
  el('gif').onchange = run(async () => { const response = await fetch('/api/upload', { method: 'POST', body: el('gif').files[0] }); const result = await response.json(); if (!response.ok) throw new Error(result.error); const doc = documentValue(); doc.BackgroudGif = result.url; write(doc); sync(); });
  // Drag the chosen text region in the approximate preview.
  let dragging = false;
  const place = event => { const doc = documentValue(), item = doc.ItemList[Number(el('element').value)]; if (!item) return; const rect = el('canvas').getBoundingClientRect(); item.x = Math.max(0, Math.min(128 - item.TextWidth, Math.round((event.clientX - rect.left) * 128 / rect.width))); item.y = Math.max(0, Math.min(128 - item.Textheight, Math.round((event.clientY - rect.top) * 128 / rect.height))); write(doc); properties(); el('preview').click(); };
  el('canvas').style.touchAction = 'none';
  el('canvas').onpointerdown = event => { dragging = true; el('canvas').setPointerCapture(event.pointerId); place(event); };
  el('canvas').onpointermove = event => { if (dragging) place(event); };
  el('canvas').onpointerup = el('canvas').onpointercancel = () => { dragging = false; };

  p.api('/fonts').then(data => { fonts = data.FontList || []; properties(); }).catch(() => {});
  sync();
  refresh().catch(e => { el('result').textContent = e.message; });
})();
