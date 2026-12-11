// Divoom clock cards. Artwork is decoded by the existing servoom media adapter.
(() => {
  const api = (path, body) => TG.plugin('gallery').api(path, body);
  const box = $('faces'), status = $('clock-face-status');
  let page = 1, pageSize = 0, serial = 0, observer, queue = [], running = 0, finished = 0, failed = 0;
  const node = (tag, value, cls) => { const element = document.createElement(tag); element.textContent = value; if (cls) element.className = cls; return element; };
  const message = (value, error = false) => { status.textContent = value; status.classList.toggle('clock-error', error); };
  const download = (value, filename) => { const url = URL.createObjectURL(new Blob([JSON.stringify(value, null, 2)], { type: 'application/json' })); const a = document.createElement('a'); a.href = url; a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); };
  let dialog;
  function enlarge(asset, name) {
    if (!dialog) { dialog = document.createElement('dialog'); dialog.className = 'clock-preview-dialog'; dialog.innerHTML = '<div class="row"><strong></strong><button class="grow-close" aria-label="Закрыть">Закрыть</button></div><img alt="">'; dialog.querySelector('button').onclick = () => dialog.close(); dialog.onclick = event => { if (event.target === dialog) dialog.close(); }; document.body.append(dialog); }
    dialog.querySelector('strong').textContent = name; dialog.querySelector('strong').translate = false; const image = dialog.querySelector('img'); image.src = asset.previewUrl; image.alt = name; image.translate = false; dialog.showModal();
  }
  function pump() {
    while (running < 2 && queue.length) {
      const work = queue.shift(); if (work.request !== serial) continue;
      running++;
      work.run().then(ok => { if (work.request === serial) { if (ok) finished++; else failed++; } }).catch(error => { work.fail(error); if (work.request === serial) failed++; }).finally(() => { running--; if (work.request === serial) $('clock-preview-progress').textContent = `Превью готово: ${finished} из ${box.querySelectorAll('.clock-face-card').length}${failed ? ' · не удалось загрузить: ' + failed : ''}`; pump(); });
    }
  }
  function card(item, source, request) {
    const whole = source === 'whole', article = node('article', '', 'clock-face-card'); article.dataset.clockId = item.id;
    const preview = node('button', 'Загружаю превью…', 'clock-face-preview'); preview.disabled = true; preview.setAttribute('aria-label', 'Увеличить превью циферблата ' + item.name);
    const title = node('strong', item.name, 'clock-face-title'); title.translate = false; title.title = item.name;
    const meta = node('p', `ID ${item.id} · ${whole ? 'На пять экранов' : 'На один экран'}`, 'clock-face-meta');
    const install = node('button', whole ? 'Показать на всех пяти…' : 'Показать на экране…', 'primary clock-face-install');
    install.onclick = async () => { install.disabled = true; try { $('clockId').value = item.id; const reply = await applyFace(item.id); if(!reply)return; message('Команда установки отправлена: ' + item.name); } catch (error) { message(window.TGI18n.t(error.message), true); } finally { install.disabled = false; } };
    const more = document.createElement('details'); more.className = 'clock-face-more'; more.append(node('summary', 'Графика и описание'));
    const importButton = node('button', 'В библиотеку'); importButton.disabled = true; more.append(importButton);
    const documentButton = node('button', 'Скачать описание Divoom'); more.append(documentButton);
    documentButton.onclick = async () => { documentButton.disabled = true; try { download(await api('/clock-document?clockId=' + item.id), `divoom-clock-${item.id}.json`); } catch (error) { message(window.TGI18n.t(error.message), true); } finally { documentButton.disabled = false; } };
    article.append(preview, title, meta, install, more);
    async function render() {
      let result;
      try { result = await api('/clock-preview?clockId=' + item.id); }
      catch (error) {
        const fallback = clockResources.get(item.id);
        if (!fallback) throw error;
        result = { field: 'ClockImagePixelId', fileId: fallback, asset: await api('/preview?fileId=' + encodeURIComponent(fallback)) };
      }
      if (request !== serial || !article.isConnected) return;
      const asset = result.asset;
      if (!asset || asset.status !== 'decoded') { preview.textContent = result.message || 'Не удалось прочитать графический файл.'; return false; }
      const image = document.createElement('img'); image.src = asset.previewUrl; image.alt = item.name; image.translate = false; image.onload = () => { if (request === serial) { preview.disabled = false; preview.onclick = () => enlarge(asset, item.name); } }; image.onerror = () => { preview.textContent = 'Не удалось загрузить изображение.'; }; preview.replaceChildren(image);
      importButton.disabled = false;
      const note = node('p', `Превью Divoom · ${asset.width}×${asset.height}${asset.frames > 1 ? ' · анимация' : ''}`, 'hint');
      more.append(note);
      importButton.onclick = async () => { importButton.disabled = true; try { const imported = await api('/import', { metadata: { FileId: result.fileId, FileName: item.name, ClockId: item.id, source: 'clock-preview', previewField: result.field } }); if (imported.status !== 'decoded') throw Error('Оригинал сохранён, но файл не удалось декодировать.'); importButton.textContent = '✓ В библиотеке'; window.dispatchEvent(new Event('tg-media-changed')); message('Графика добавлена в библиотеку: ' + item.name); } catch (error) { message(window.TGI18n.t(error.message), true); importButton.disabled = false; } };
      return true;
    }
    article._preview = { request, run: render, fail: error => { if (request === serial) { preview.textContent = 'Не удалось загрузить превью.'; preview.title = window.TGI18n.t(error.message); } } };
    return article;
  }
  $('faceSource').onchange = () => { page = 1; pageSize = 0; $('loadFaces').onclick(); };
  $('loadFaces').onclick = async () => {
    const request = ++serial, source = $('faceSource').value; finished = 0; failed = 0; $('clock-preview-progress').textContent = ''; queue = []; observer?.disconnect(); box.replaceChildren(); message('Загружаю каталог циферблатов…');
    $('loadFaces').disabled = true;
    try {
      let items, result;
      if (source === 'assigned') { await loadPresets(); items = [...clockResources.entries()].map(([id]) => ({ id, name: 'Циферблат ' + id })); }
      else if (source === 'whole') { result = await cloud('Channel/Get5LcdClockListForCommon', { DeviceId: deviceId || undefined, Page: page }); items = (result.ClockList || []).map(item => ({ id: item.ClockId, name: item.ClockName })); }
      else { result = await cloud('Channel/GetDialList', { DialType: source.slice(5), DeviceType: 'LCD', Page: page }); items = (result.DialList || []).map(item => ({ id: item.ClockId, name: item.Name })); }
      if (request !== serial) return;
      if (result?.ReturnCode && result.ReturnCode !== 0) throw Error(result.ReturnMessage || 'Divoom не вернул каталог.');
      if (!items.length) { message('В этой категории больше нет циферблатов.'); if (page > 1) { const back = node('button', '← Предыдущая страница'); back.onclick = () => { page--; $('loadFaces').onclick(); }; box.append(back); } return; }
      message(`Найдено: ${items.length}. Превью загружаются автоматически.`);
      if (page === 1) pageSize = items.length;
      const cards = items.map(item => card(item, source, request)); box.append(...cards);
      observer = new IntersectionObserver(entries => { for (const entry of entries) if (entry.isIntersecting) { observer.unobserve(entry.target); queue.push(entry.target._preview); } pump(); }, { rootMargin: '240px' }); cards.forEach(element => observer.observe(element));
      const pagination = node('div', '', 'clock-face-pagination');
      if (page > 1) { const prev = node('button', '← Назад'); prev.onclick = () => { page--; $('loadFaces').click(); }; pagination.append(prev); }
      pagination.append(node('span', 'Страница ' + page));
      if (Number.isFinite(Number(result?.TotalNum)) && Number(result.TotalNum) > 0 ? page * pageSize < Number(result.TotalNum) : items.length >= 30) { const next = node('button', 'Далее →'); next.onclick = () => { page++; $('loadFaces').click(); }; pagination.append(next); }
      box.append(pagination);
    } catch (error) { if (request === serial) message('Не удалось загрузить каталог: ' + window.TGI18n.t(error.message), true); }
    finally { if (request === serial) $('loadFaces').disabled = false; }
  };
})();
window.TGClockFaces={openForScreen:async screen=>{TGScreenActions.focus(screen);let option=[...$('faceSource').options].find(o=>o.value.startsWith('type:'));if(!option){const t=await cloud('Channel/GetDialType',null,'GET');for(const name of [...new Set(t.DialTypeList||[])])if(![...$('faceSource').options].some(o=>o.value==='type:'+name))$('faceSource').add(new Option('Один экран: '+(window.TGI18n?.t(name)||name),'type:'+name));option=[...$('faceSource').options].find(o=>o.value.startsWith('type:'));}if(option)$('faceSource').value=option.value;TGNavigation.open('clock-faces');if(!$('loadFaces').disabled)$('faceSource').onchange();}};
window.addEventListener('tg-navigation-change',event=>{if(event.detail.id==='clock-faces'&&!$('faces').querySelector('.clock-face-card'))$('loadFaces').click();});
