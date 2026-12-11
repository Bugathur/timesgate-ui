// Plugins on the page: TG, the API a plugin's panel script uses (see PLUGINS.md), the loader that
// adds each enabled plugin's panel, and the Plugins section (install / turn on-off / remove).
// Relies on globals from index.html ($, log, engineCall, onEngineState, lastContent, micPanel) and anim.js (playTiles).

const TG = (() => {
  const reg = {};
  let engineState = null;

  function plugin(id) {
    if (reg[id]) return reg[id];
    const listeners = [];
    const section = () => document.getElementById('plugin-' + id);
    const q = sel => section()?.querySelector(sel);
    const p = reg[id] = {
      id,
      // An element inside this plugin's panel (CSS selector).
      el: q,
      // Call this plugin's server routes: GET without a body, POST with one. Resolves to the JSON reply.
      // The selected Times Gate goes along as the X-TG-Unit header (ctx.unit in the route).
      async api(path, body) {
        const headers = unitId ? { 'X-TG-Unit': unitId } : {};
        const r = await fetch(`/api/${id}/${String(path).replace(/^\/+/, '')}`, body === undefined ? { headers } :
          { method: 'POST', headers: { ...headers, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
        const d = r.status === 204 ? {} : await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(d.error || `Server error ${r.status}`);
        return d;
      },
      // fn(state) runs now (if known) and whenever the plugin's server state() changes.
      onState(fn) {
        listeners.push(fn);
        if (engineState?.plugins?.[id]) try { fn(engineState.plugins[id], engineState); } catch {}
      },
      // Set by the panel script: async () => ({ speed, parts }) for the on-page tiles.
      preview: null,
      async runPreview() {
        if (!p.preview) return;
        const r = await p.preview();
        if (r) {
          const jobs = r.parts.flatMap(part => part.jobs), container = q('.pl-preview-canvases');
          if (container && !section().classList.contains('navigation-hidden')) {
            container.hidden = false; container.replaceChildren();
            const targets = Array.from({ length: 5 }, (_, i) => {
              const canvas = makeCanvas(128, 128);
              if (jobs.some(job => job.screen === i)) { const figure = document.createElement('figure'); figure.append(canvas); const caption = document.createElement('figcaption'); caption.textContent = 'Экран ' + (i + 1); figure.append(caption); container.append(figure); }
              return canvas;
            });
            playTiles(jobs, r.speed, targets);
          } else playTiles(jobs, r.speed);
        }
      },
      async show() {
        if(![...p.el('.pl-controls').querySelectorAll('.pl-screen:checked')].length)throw Error('Выберите экран для плагина.');
        if(p.prepare)await p.prepare();
        p.runPreview().catch(() => {});
        try {
          await engineCall('send', { what: id, screens: [...p.el('.pl-controls').querySelectorAll('.pl-screen:checked')].map(e => Number(e.value)) });
          lastContent = { type: 'plugin', id };
          if (!p.isLive()) p.info(`Sent ${new Date().toLocaleTimeString('ru-RU')}.`);
        } catch (e) { p.info('Could not update the device — see log.'); throw e; }
      },
      isLive: () => engineState?.assignments?.some((v, i) => v === id && engineState.automatic?.[i]) || engineState?.feed === id,
      async setLive(on) {
        if (!on && !engineState?.assignments?.includes(id) && !p.isLive()) return;
        if (on && ![...p.el('.pl-controls').querySelectorAll('.pl-screen:checked')].length) throw new Error('Выберите хотя бы один экран.');
        if(on&&p.prepare)await p.prepare();
        const screens = [...p.el('.pl-controls').querySelectorAll('.pl-screen:checked')].map(e => Number(e.value));
        await engineCall('options', { assignment: { plugin: on ? id : null, replace: !!on, screens: on ? screens : engineState.assignments.flatMap((v, i) => v === id ? [i] : []) } });
        if (on) p.runPreview().catch(() => {});
        p.info(on && screens.length ? 'Назначено на экраны ' + screens.map(i => i + 1).join(', ') + '. Обновление работает и при закрытом браузере.' : 'Плагин снят с экранов.');
      },
      // The status text next to the Show buttons.
      info(text) { const s = q('.pl-info'); if (s) s.textContent = window.TGI18n?.t(text) || text; },
      // Show or hide the Preview / Show / Keep updated buttons (e.g. until the plugin is set up).
      controls(visible) { const c = q('.pl-controls'); if (c) c.hidden = !visible; },
      _state(s) {
        const assigned = s.assignments?.some(v => v === id);
        const stop = q('.pl-stop'); if (stop) stop.hidden = !assigned;
        if (p._assignmentUnit !== s.unit && s.assignments) { q('.pl-controls')?.querySelectorAll('.pl-screen').forEach(input => { input.checked = assigned ? s.assignments[Number(input.value)] === id : Number(input.value) === ([...selected][0] ?? 0); }); p._assignmentUnit = s.unit; q('.pl-screen-picker')?.dispatchEvent(new Event('change')); }
        const renderGap = q('.pl-render-gap'); if (renderGap && document.activeElement !== renderGap) renderGap.value = (s.timings?.[id]?.renderEveryMs || 0) / 1000;
        const gap = q('.pl-send-gap'); if (gap && document.activeElement !== gap) gap.value = (s.timings?.[id]?.sendEveryMs || 10000) / 1000;
        const cb = q('.pl-live'); if (cb) cb.checked = s.assignments?.some((v, i) => v === id && s.automatic?.[i]) || s.feed === id;
        if (s.plugins?.[id]) listeners.forEach(fn => { try { fn(s.plugins[id], s); } catch (e) { console.error(e); } });
      },
    };
    return p;
  }
  onEngineState(s => { engineState = s; Object.values(reg).forEach(p => p._state(s)); });

  // Marks and a comment on a play in the listening log (a record that skips, a wrong match…).
  // play: { id, title, artist, tags: 'Skips,Crackles' or null, note }. Opens a small dialog; resolves
  // to the saved play, or null if it was closed without saving.
  const NOTE_TAGS = ['Skips', 'Crackles', 'Poor quality', 'Needs cleaning', 'Wrong song', 'Wrong album', 'Wrong Discogs entry'];
  function editNote(play) {
    return new Promise(resolve => {
      const dlg = document.createElement('dialog');
      dlg.className = 'note-dlg';
      dlg.innerHTML = '<h2>Note on this track</h2><p class="hint" style="margin-top:0"></p><div class="chips"></div>' +
        '<input type="text" maxlength="300" placeholder="Comment (optional), e.g. jumps in the chorus" aria-label="Comment">' +
        '<div class="row" style="margin-bottom:0"><button class="primary">Save</button><button class="nd-clear">Clear</button><button class="nd-cancel">Cancel</button><span class="hint" style="margin:0"></span></div>';
      dlg.querySelector('p').textContent = `${play.title} — ${play.artist}`;
      const have = new Set(String(play.tags || '').split(',').filter(Boolean)), chips = dlg.querySelector('.chips');
      for (const tag of [...new Set([...NOTE_TAGS, ...have])]) {
        const b = document.createElement('button');
        b.textContent = tag; b.setAttribute('aria-pressed', have.has(tag)); b.classList.toggle('on', have.has(tag));
        b.onclick = () => { have.has(tag) ? have.delete(tag) : have.add(tag); b.classList.toggle('on', have.has(tag)); b.setAttribute('aria-pressed', have.has(tag)); };
        chips.append(b);
      }
      const text = dlg.querySelector('input'), info = dlg.querySelector('.row .hint');
      text.value = play.note || '';
      let result = null;
      const save = async (tags, note) => {
        try {
          const r = await fetch('/api/listening/note', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: play.id, tags, note }) });
          const d = await r.json().catch(() => ({}));
          if (!r.ok) throw new Error(d.error || `Server error ${r.status}`);
          result = d; dlg.close();
        } catch (e) { info.textContent = e.message; }
      };
      dlg.querySelector('.primary').onclick = () => save([...have], text.value);
      text.onkeydown = e => { if (e.key === 'Enter') save([...have], text.value); };
      dlg.querySelector('.nd-clear').onclick = () => save([], '');
      dlg.querySelector('.nd-cancel').onclick = () => dlg.close();
      dlg.onclose = () => { dlg.remove(); resolve(result); };
      document.body.append(dlg);
      dlg.showModal();
    });
  }
  // A play's marks and comment as one line: "Skips · Crackles — jumps in the chorus" ('' if none).
  const noteText = play => [String(play.tags || '').split(',').filter(Boolean).join(' · '), play.note].filter(Boolean).join(' — ');
  // A star button that makes a song a favourite (or not). song: { title, artist, fav }; after(song) runs once it's saved.
  function favButton(song, after) {
    const b = document.createElement('button');
    b.className = 'fav-btn';
    const show = () => {
      b.textContent = song.fav ? '★' : '☆'; b.classList.toggle('on', !!song.fav); b.setAttribute('aria-pressed', !!song.fav);
      b.title = song.fav ? 'A favourite (click to remove)' : 'Add to favourites'; b.setAttribute('aria-label', 'Favourite');
    };
    b.onclick = async () => {
      try {
        const r = await fetch('/api/listening/favourite', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ title: song.title, artist: song.artist, on: !song.fav }) });
        const d = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(d.error || `Server error ${r.status}`);
        song.fav = d.favourite; show();
        if (after) after(song);
      } catch (e) { log('Favourites: ' + e.message, 'e'); }
    };
    show();
    return b;
  }
  return { plugin, editNote, noteText, favButton, get state() { return engineState; } };
})();

// ---------- loading panels ----------
function loadScript(src) {
  return new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = src; s.onload = res; s.onerror = () => rej(new Error('Could not load ' + src));
    document.body.append(s);
  });
}

function buildSection(pl, html) {
  const sec = document.createElement('section');
  sec.className = 'wide'; sec.id = 'plugin-' + pl.id;
  sec.innerHTML = '<h2></h2>' + html;
  sec.querySelector('h2').textContent = pl.name;
  sec.querySelectorAll('[data-tg-mic]').forEach(micPanel);   // the microphone controls, for plugins that listen
  if (pl.feed) {
    const row = document.createElement('div');
    row.className = 'row pl-controls'; row.style.marginTop = '10px';
    row.innerHTML = '<fieldset class="pl-screen-picker"><legend>Экраны для плагина</legend></fieldset>' +
      '<div class="pl-actions"><button class="pl-assign primary">Назначить и обновлять</button><button class="pl-preview">Предпросмотр</button><button class="pl-stop" hidden>Снять со всех назначенных экранов</button></div>' +
      '<p class="hint pl-info" role="status"></p><div class="pl-preview-canvases" hidden></div>' +
      '<details class="pl-advanced"><summary>Дополнительные настройки</summary><div class="row"><button class="pl-show">Показать один раз</button><label><input type="checkbox" class="pl-live"> <span></span></label></div><div class="row pl-timing"></div></details>';
    for (let i = 0; i < 5; i++) {
      const label = document.createElement('label');
      label.innerHTML = `<input type="checkbox" class="pl-screen" value="${i}" ${i === ([...selected][0] ?? 0) ? 'checked' : ''}><span>${i + 1}</span>`;
      row.querySelector('.pl-screen-picker').append(label);
    }
    const updateTarget=()=>{const screens=[...row.querySelectorAll('.pl-screen:checked')].map(e=>Number(e.value)+1);row.querySelector('.pl-assign').textContent=screens.length?'Назначить и обновлять · '+screens.join(', '):'Выберите экран';};
    row.querySelector('.pl-screen-picker').onchange=updateTarget;updateTarget();
    window.addEventListener('tg-plugin-target',event=>{row.querySelectorAll('.pl-screen').forEach(input=>input.checked=Number(input.value)===event.detail.screen);updateTarget();});
    const timing = document.createElement('label');
    timing.innerHTML = 'Отправлять не чаще, с <input class="pl-send-gap" type="number" min="1" value="10" style="width:80px">';
    timing.querySelector('input').onchange = e => engineCall('options', { timing: { plugin: pl.id, sendEveryMs: Number(e.target.value) * 1000 } }).catch(error => TG.plugin(pl.id).info(error.message));
    row.querySelector('.pl-timing').append(timing);
    const rendering = document.createElement('label'); rendering.innerHTML = 'Перерисовывать каждые, с (0 — при обновлении данных) <input class="pl-render-gap" type="number" min="0" value="0" style="width:80px">';
    rendering.querySelector('input').onchange = e => engineCall('options', { timing: { plugin: pl.id, renderEveryMs: Number(e.target.value) * 1000 } }).catch(error => TG.plugin(pl.id).info(error.message)); row.querySelector('.pl-timing').append(rendering);
    row.querySelector('.pl-live + span').textContent = pl.liveLabel || 'Автоматическое обновление';
    row.querySelector('.pl-live').closest('label').title = 'Обновляется на сервере, в том числе при закрытом браузере';
    const slot = sec.querySelector('[data-tg-controls]');
    slot ? slot.replaceWith(row) : sec.append(row);
    const p = TG.plugin(pl.id);
    row.querySelector('.pl-preview').onclick = () => p.runPreview().catch(e => log(`${pl.name}: ${e.message}`, 'e'));
    row.querySelector('.pl-show').onclick = async e => {
      e.target.disabled = true;
      await p.show().catch(() => {});
      e.target.disabled = false;
    };
    row.querySelector('.pl-assign').onclick = async event => { event.currentTarget.disabled = true; try { await p.setLive(true); } catch (error) { p.info(error.message); } finally { row.querySelector('.pl-assign').disabled = false; } };
    row.querySelector('.pl-stop').onclick = () => p.setLive(false).catch(error => p.info(error.message));
    row.querySelector('.pl-live').onchange = e => p.setLive(e.target.checked).catch(() => {});
  }
  $('pluginPanels').append(sec);
}

async function loadPlugins() {
  let d;
  try { d = await (await fetch('/api/plugins')).json(); } catch { return; }
  drawPluginList(d);
  for (const pl of d.plugins.filter(p => p.enabled && !p.error)) {
    try {
      const html = pl.panel ? await (await fetch(`/plugins/${pl.id}/${pl.panel}`)).text() : '';
      if (pl.panel || pl.feed) buildSection(pl, html);
      TG.plugin(pl.id);
      for (const s of pl.scripts) await loadScript(`/plugins/${pl.id}/${s}`);
      const preview=TG.plugin(pl.id).el('.pl-preview');if(preview)preview.hidden=typeof TG.plugin(pl.id).preview!=='function';
    } catch (e) { log(`Plugin ${pl.name}: ${e.message}`, 'e'); }
  }
  if (TG.state) applyEngineState(TG.state);
  // (again, now the panels above it have loaded, e.g. coming back from the docs to #plugins)
  const target = /^#[\w-]+$/.test(location.hash) && document.querySelector(location.hash);
  if (target) { window.TGNavigation?.open(target.closest('section')?.id || target.id); scrollTo(0, target.getBoundingClientRect().top + scrollY - document.querySelector('header').offsetHeight - 12); }
}

// ---------- the Plugins section ----------
async function pluginCall(path, body, zip) {
  const headers = { 'Content-Type': zip ? 'application/zip' : 'application/json' };
  if ($('plPin').value) headers['X-TG-PIN'] = $('plPin').value;
  const r = await fetch('/api/plugins/' + path, { method: 'POST', headers, body: zip || JSON.stringify(body) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error || `Server error ${r.status}`);
  return d;
}

function drawPluginList(d) {
  $('plPin').hidden = d.local || !d.pinSet;
  $('plPinSet').hidden = !d.local;
  $('plClearPin').disabled = !d.pinSet;
  const box = $('plList');
  box.innerHTML = '';
  if (!d.plugins.length) box.innerHTML = '<div class="hint" style="padding:10px">No plugins installed.</div>';
  for (const pl of d.plugins) {
    const row = document.createElement('div');
    row.className = 'plug';
    row.innerHTML = '<div class="grow"><b></b> <span class="hint"></span> <a class="hint" hidden>Read me</a><small></small></div>' +
      '<button class="pl-move" data-by="-1" title="Move up the page" aria-label="Move up">▲</button><button class="pl-move" data-by="1" title="Move down the page" aria-label="Move down">▼</button>' +
      '<label><input type="checkbox"> On</label><button class="danger">Remove</button>';
    row.querySelector('b').textContent = pl.name;
    row.querySelector('.hint').textContent = pl.version ? 'v' + pl.version : '';
    const readme = row.querySelector('a');
    if (pl.readme) { readme.hidden = false; readme.href = '/docs.html?plugin=' + encodeURIComponent(pl.id); }
    const small = row.querySelector('small');
    small.textContent = pl.description;
    if (pl.error) { small.textContent = 'Failed to load: ' + pl.error; small.className = 'err'; }
    if(pl.enabled && (pl.panel||pl.feed)){const open=document.createElement('button');open.textContent='Открыть';open.onclick=()=>window.TGNavigation.open('plugin-'+pl.id);row.append(open);}
    const more=document.createElement('details'),menu=document.createElement('summary');more.className='plugin-management-actions';menu.textContent='Действия';more.append(menu,...row.querySelectorAll('.pl-move,.danger'));row.append(more);
    const cb = row.querySelector('input');
    cb.checked = pl.enabled;
    cb.onchange = async () => {
      try { await window.TGNativeEditor?.preserveDraft(); await pluginCall('enable', { id: pl.id, on: cb.checked }); location.reload(); }
      catch (e) { log('Plugins: ' + e.message, 'e'); cb.checked = !cb.checked; }
    };
    // Move it up or down: the order of the cards on the page, and of "next / previous feature".
    const i = d.plugins.indexOf(pl);
    for (const b of row.querySelectorAll('.pl-move')) {
      const j = i + Number(b.dataset.by);
      b.disabled = j < 0 || j >= d.plugins.length;
      b.onclick = async () => {
        const ids = d.plugins.map(p => p.id);
        [ids[i], ids[j]] = [ids[j], ids[i]];
        try {
          const r = await pluginCall('order', { order: ids });
          drawPluginList(r);
          for (const p of r.plugins) { const sec = document.getElementById('plugin-' + p.id); if (sec) $('pluginPanels').append(sec); }
          $('plList').children[j]?.querySelector(`.pl-move[data-by="${b.dataset.by}"]:not(:disabled), .pl-move:not(:disabled)`)?.focus();
        } catch (e) { log('Plugins: ' + e.message, 'e'); }
      };
    }
    row.querySelector('.danger').onclick = async () => {
      if (!confirm(`Remove the ${pl.name} plugin? Its files are deleted (its saved settings are kept).`)) return;
      try { await window.TGNativeEditor?.preserveDraft(); await pluginCall('remove', { id: pl.id }); location.reload(); }
      catch (e) { log('Plugins: ' + e.message, 'e'); $('plInfo').textContent = e.message; }
    };
    box.append(row);
  }
}

$('plInstall').onclick = async () => {
  const file = $('plZip').files[0], url = $('plUrl').value.trim();
  if (!file && !url) return ($('plInfo').textContent = 'Choose a .zip file or paste a link first.');
  $('plInstall').disabled = true; $('plInfo').textContent = 'Installing…';
  try {
    const pl = file ? await pluginCall('install', null, file) : await pluginCall('install', { url });
    log(`Plugin ${pl.name} ${pl.version} installed.`, 'o');
    location.hash = 'plugin-' + pl.id;
    await window.TGNativeEditor?.preserveDraft(); location.reload();
  } catch (e) {
    $('plInfo').textContent = e.message; log('Plugins: ' + e.message, 'e');
  } finally { $('plInstall').disabled = false; }
};
$('plSavePin').onclick = async () => {
  try { drawPluginList(await pluginCall('pin', { pin: $('plNewPin').value.trim() })); $('plNewPin').value = ''; $('plInfo').textContent = 'PIN saved.'; }
  catch (e) { $('plInfo').textContent = e.message; }
};
$('plClearPin').onclick = async () => {
  try { drawPluginList(await pluginCall('pin', { pin: null })); $('plInfo').textContent = 'PIN removed: installing now only works from the computer running the controller, or one it trusts.'; }
  catch (e) { $('plInfo').textContent = e.message; }
};

loadPlugins();

// Content assignment is separate from plugin installation and administration.
window.TGChoosePlugin=async screen=>{
  const dialog=document.createElement('dialog');dialog.className='content-picker';const heading=document.createElement('h2');heading.textContent='Плагин для экрана '+(screen+1);const list=document.createElement('div');list.className='ne-saved-list';const close=document.createElement('button');close.textContent='Отмена';close.onclick=()=>dialog.close();dialog.append(heading,list,close);document.body.append(dialog);dialog.showModal();
  try{const response=await fetch('/api/plugins'),data=await response.json();for(const pl of data.plugins.filter(p=>p.feed&&p.enabled&&!p.error)){const button=document.createElement('button');button.textContent=pl.name;const description=document.createElement('small');description.textContent=window.TGI18n?.t(pl.description)||pl.description;button.append(document.createElement('br'),description);button.onclick=()=>{window.dispatchEvent(new CustomEvent('tg-plugin-target',{detail:{screen}}));TGNavigation.open('plugin-'+pl.id);dialog.close();};list.append(button);}if(!list.children.length)list.textContent='Нет включённых плагинов для экранов.';const manage=document.createElement('button');manage.textContent='Управление плагинами';manage.onclick=()=>{TGNavigation.open('plugins');dialog.close();};list.append(manage);}catch(error){list.textContent=error.message;}dialog.onclose=()=>dialog.remove();
};
