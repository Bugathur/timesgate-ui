/* Navigation only changes visibility: plugin lifecycles remain on the server. */
(() => {
  const groups = ['Экраны', 'Темы', 'Контент', 'Плагины', 'Устройство', 'Настройки'];
  const header = document.querySelector('header');
  const connection = header.querySelector('.row');
  const device = document.createElement('section');
  device.id = 'device-connection'; device.className = 'wide';
  device.innerHTML = '<h2>Подключение устройства</h2>'; device.dataset.navigationGroup = 'Устройство';
  device.append(connection); document.querySelector('main').prepend(device); device.append(document.querySelector('#found'));
  const transport = document.createElement('section'); transport.id = 'device-output'; transport.dataset.navigationGroup = 'Устройство';
  transport.innerHTML = '<h2>Отправка на устройство</h2><p class="hint">Пауза временно останавливает передачу команд и автоматических обновлений. Изображения на часах остаются. После возобновления передаётся актуальное состояние.</p>';
  transport.append(document.querySelector('#transport-controls')); device.after(transport);
  const warning = document.createElement('div'); warning.className = 'transport-warning'; warning.hidden = true; warning.setAttribute('role', 'status');
  warning.append(document.createTextNode('Отправка на устройство приостановлена. '));
  const openTransport = document.createElement('button'); openTransport.textContent = 'Открыть управление отправкой'; openTransport.onclick = () => show('device-output'); warning.append(openTransport); header.after(warning);
  const labels = { online:'Часы на связи', offline:'Нет связи с часами', connecting:'Проверяем связь',
    restoring:'Обновляем экраны', disabled:'Обмен отключён на сервере', paused:'Отправка остановлена вручную' };
  const stamp = time => new Date(time).toLocaleString('ru-RU');
  onEngineState(s => {
    const t = s.transport, output = document.querySelector('#transport-state');
    warning.hidden = !s.deviceKnown || !t?.paused;
    if (!s.deviceKnown || !t) { output.textContent = 'Укажите адрес часов'; return; }
    const title = labels[t.state] || 'Нет данных';
    const retry = t.nextRetryAt ? `Повторная проверка №${t.failures} через ${Math.max(0, Math.ceil((t.nextRetryAt-Date.now())/1000))} с` : '';
    warning.firstChild.textContent = `${title}. ${retry} `;
    const lines = [title, retry];
    if (s.screenOn && t.total) lines.push(`Автоматические экраны: ${t.synced}/${t.total}`);
    if (t.lastSuccessAt) lines.push(`Последний обмен: ${stamp(t.lastSuccessAt)}`);
    if (t.lastErrorAt) lines.push(`Последняя ошибка: ${stamp(t.lastErrorAt)} · ${t.lastCommand}: ${t.lastError}`);
    if (t.recoveries) lines.push(`Восстановлений: ${t.recoveries} · Последний перерыв: ${Math.round(t.lastOutageMs/1000)} с`);
    output.textContent = lines.filter(Boolean).join('\n');
    const unit = s.units?.find(item => item.id === s.unit);
    if (unit?.ip === document.querySelector('#ip').value.trim()) {
      setStatus(t.state === 'online' ? 'ok' : t.state === 'offline' ? 'err' : '', title);
    }
  });
  const nav = document.createElement('nav'); nav.className = 'navigation'; nav.setAttribute('aria-label', 'Разделы приложения');
  const tabs = document.createElement('div'); tabs.className = 'navigation-tabs';
  const select = document.createElement('select'); select.setAttribute('aria-label', 'Раздел');
  const links = document.createElement('div'); links.className = 'navigation-links'; links.setAttribute('aria-label', 'Разделы текущей группы');
  const primary = document.createElement('div'); primary.className = 'navigation-primary';
  tabs.setAttribute('aria-label', 'Основные разделы');
  primary.append(header.querySelector('h1'), tabs);
  const unitContext = document.createElement('div'); unitContext.className = 'navigation-unit';
  const unitLabel = document.createElement('span');
  const unitSettings = document.createElement('button'); unitSettings.className = 'navigation-connection'; unitSettings.title = 'Открыть настройки подключения'; unitSettings.onclick = () => show('device-connection');
  const connectionDot = document.createElement('span'); connectionDot.setAttribute('aria-hidden','true');
  const connectionText = document.createElement('span'); connectionText.setAttribute('role','status'); unitSettings.append(connectionDot,connectionText);
  const syncConnection = () => { const label=document.querySelector('#statusText').textContent; const state=document.querySelector('#dot').className; if(connectionText.textContent!==label)connectionText.textContent=label; connectionDot.className=state; unitSettings.setAttribute('aria-label',label+'. Открыть настройки подключения'); };
  new MutationObserver(syncConnection).observe(document.querySelector('#statusText').parentElement,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['class']});syncConnection();
  unitContext.append(unitLabel, document.querySelector('#unitSel'), unitSettings); primary.append(unitContext);
  onEngineState(state => { const unit = state.units?.find(unit => unit.id === state.unit); unitLabel.textContent = unit?.name || 'Устройство не добавлено'; });
  const secondary = document.createElement('div'); secondary.className = 'navigation-secondary';
  secondary.setAttribute('role', 'group'); secondary.setAttribute('aria-label', 'Подразделы выбранного раздела');
  secondary.append(links, select);
  nav.append(primary, secondary); header.append(nav);
  let requested = /^#[\w-]+$/.test(location.hash) ? location.hash.slice(1) : localStorage.getItem('tg-navigation') || '';
  let sections = [], active = requested, group = groups[0];
  function category(sec) {
    if (sec.dataset.navigationGroup) return sec.dataset.navigationGroup;
    const title = window.TGI18n.originalText(sec.querySelector('h2')).trim();
    if (['plugin-gallery', 'plugin-native'].includes(sec.id)) return 'Контент';
    if (sec.id.startsWith('plugin-')) return 'Плагины';
    if (['Screens', 'Scenes'].includes(title)) return 'Экраны';
    if (['Clock faces', 'Picture', 'Animated GIF', 'Text', 'Text banner', 'Панорамное изображение'].includes(title)) return 'Контент';
    if (['Display', 'Effects', 'Visualizer', 'Microphone', 'Tools', 'Подключение устройства'].includes(title)) return 'Устройство';
    return 'Настройки';
  }
  function resolve(id) {
    if (sections.some(section => section.id === id)) return id;
    const legacy = /^view-(.+)-\d+$/.exec(id || '');
    const target = legacy?.[1] === 'text' ? 'legacy-text' : legacy?.[1];
    return target && sections.some(section => section.id === target) ? target : id;
  }
  const positions=new Map();let rendered='';
  function show(id, persist = true, fromHistory=false) {
    id = resolve(id);
    const sec = sections.find(s => s.id === id); if (!sec) return;
    const previous=active;if(previous!==id)positions.set(previous,window.scrollY);
    active = id; group = category(sec);
    sections.forEach(s => s.classList.toggle('navigation-hidden', s !== sec));
    if (persist) { requested = ''; localStorage.setItem('tg-navigation', id); }
    if(persist&&!fromHistory&&location.hash!=='#'+id)history.pushState(null,'','#'+id);
    refresh();
    if(previous!==id){window.dispatchEvent(new CustomEvent('tg-navigation-change',{detail:{id,previous}}));if(fromHistory)requestAnimationFrame(()=>window.scrollTo(0,positions.get(id)||0));}
  }
  function refresh() {
    const signature=JSON.stringify([group,active,sections.map(s=>[s.id,s.querySelector('h2')?.textContent])]);if(signature===rendered)return;rendered=signature;
    tabs.replaceChildren();
    for (const name of groups) {
      const button = document.createElement('button'); button.textContent = name;
      button.className = name === group ? 'primary' : ''; button.setAttribute('aria-pressed', String(name === group));
      button.onclick = () => { show(name === 'Плагины' ? 'plugins' : sections.find(s => category(s) === name)?.id); };
      tabs.append(button);
    }
    const direct = group === 'Контент' || group === 'Экраны';
    links.replaceChildren(); links.hidden = !direct; select.hidden = direct;
    const names = { 'plugin-gallery': 'Библиотека и каталог', 'plugin-native': 'Редактор оформлений', 'clock-faces': 'Циферблаты', 'text-banner': 'Баннер', picture: 'Панорама', effects:'Эффекты',visualizer:'Визуализатор часов' };
    if (direct) for (const section of sections.filter(section => category(section) === group && !section.dataset.compatibility)) {
      const button = document.createElement('button'); button.textContent = names[section.id] || section.querySelector('h2').textContent;
      button.dataset.section = section.id; button.classList.toggle('on', section.id === active); button.setAttribute('aria-current', section.id === active ? 'page' : 'false');
      button.onclick = () => { show(section.id); }; links.append(button);
    }
    if (group === 'Контент') {
      const compatibility = document.createElement('select'); compatibility.className = 'navigation-compatibility'; compatibility.setAttribute('aria-label', 'Совместимость'); compatibility.add(new Option('Совместимость…', ''));
      for (const section of sections.filter(section => section.dataset.compatibility)) compatibility.add(new Option(section.querySelector('h2').textContent.trim(), section.id));
      compatibility.value = sections.find(section => section.id === active)?.dataset.compatibility ? active : '';
      compatibility.onchange = () => { if (compatibility.value) show(compatibility.value); }; links.append(compatibility);
    }
    const matches = sections.filter(section => category(section) === group);
    select.replaceChildren(...matches.map(section => new Option(section.querySelector('h2').textContent.trim(), section.id)));
    select.value = active;
    secondary.hidden = matches.length < 2;
  }
  function scan() {
    sections = [...document.querySelectorAll('main section')].filter(s => s.parentElement.matches('main, #pluginPanels'));
    sections.forEach((s, i) => { if (!s.id) s.id = 'view-' + window.TGI18n.originalText(s.querySelector('h2')).trim().toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-' + i; });
    active = resolve(active); requested = resolve(requested);
    const restored = sections.find(s => s.id === requested);
    if (restored) { active = restored.id; requested = ''; }
    show(sections.some(s => s.id === active) ? active : sections.find(s => s.id === 'screens')?.id, false);
  }
  select.onchange = () => { if (select.value) { const id = select.value; show(id); } };
  window.TGNavigation = { openGroup: name => { const section = name === 'Плагины' ? sections.find(section => section.id === 'plugins') : sections.find(section => category(section) === name); if(section)show(section.id); }, open: id => { scan(); show(id); window.scrollTo({ top: 0, behavior: 'smooth' }); } };
  new MutationObserver(scan).observe(document.querySelector('#pluginPanels'), { childList: true });
  window.addEventListener('hashchange', () => { if (/^#[\w-]+$/.test(location.hash)) { requested='';show(location.hash.slice(1),true,true); } });
  window.addEventListener('tg-language-ready', refresh);
  window.addEventListener('tg-navigation-updated', scan);
  scan();
})();
