/* Navigation only changes visibility: plugin lifecycles remain on the server. */
(() => {
  const groups = ['Экраны', 'Контент', 'Плагины', 'Устройство', 'Настройки'];
  const header = document.querySelector('header');
  const connection = header.querySelector('.row');
  const device = document.createElement('section');
  device.id = 'device-connection'; device.className = 'wide';
  device.innerHTML = '<h2>Подключение устройства</h2>';
  device.append(connection); document.querySelector('main').prepend(device);
  const controls = document.querySelector('#assignment-status').nextElementSibling;
  const status = document.createElement('div'); status.className = 'navigation-status';
  const screenStatus = document.createElement('details'); screenStatus.className = 'navigation-screen-status';
  const screenSummary = document.createElement('summary'); screenSummary.textContent = 'Состояние экранов'; screenStatus.append(screenSummary, document.querySelector('#assignment-status'));
  const narrow = matchMedia('(max-width:700px)'); const compactStatus = () => { screenStatus.open = !narrow.matches; }; compactStatus(); narrow.addEventListener('change', compactStatus);
  status.append(screenStatus, controls); header.append(status);
  const nav = document.createElement('nav'); nav.className = 'navigation'; nav.setAttribute('aria-label', 'Разделы приложения');
  const tabs = document.createElement('div'); tabs.className = 'navigation-tabs';
  const select = document.createElement('select'); select.setAttribute('aria-label', 'Раздел');
  const search = document.createElement('input'); search.type = 'search'; search.placeholder = 'Найти раздел или плагин…'; search.setAttribute('aria-label', search.placeholder);
  const screenPicker = document.createElement('div'); screenPicker.className = 'navigation-screens'; screenPicker.textContent = 'Целевые экраны: ';
  for (let i = 0; i < 5; i++) { const button = document.createElement('button'); button.textContent = i + 1; button.onclick = () => document.querySelector('#gate').children[i].click(); screenPicker.append(button); }
  const syncScreens = () => screenPicker.querySelectorAll('button').forEach((b, i) => { const checked = document.querySelector('#gate').children[i]?.classList.contains('sel'); b.classList.toggle('primary', checked); b.setAttribute('aria-pressed', String(checked)); });
  new MutationObserver(syncScreens).observe(document.querySelector('#gate'), { subtree: true, attributes: true, attributeFilter: ['class'] }); syncScreens();
  const links = document.createElement('div'); links.className = 'navigation-links'; links.setAttribute('aria-label', 'Разделы текущей группы');
  const primary = document.createElement('div'); primary.className = 'navigation-primary';
  tabs.setAttribute('aria-label', 'Основные разделы');
  primary.append(header.querySelector('h1'), tabs, search);
  const secondary = document.createElement('div'); secondary.className = 'navigation-secondary';
  secondary.setAttribute('role', 'group'); secondary.setAttribute('aria-label', 'Подразделы выбранного раздела');
  secondary.append(links, select, screenPicker);
  nav.append(primary, secondary); header.insertBefore(nav, status);
  const breadcrumb = document.createElement('p'); breadcrumb.className = 'navigation-caption'; secondary.append(breadcrumb);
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
  function show(id, persist = true) {
    id = resolve(id);
    const sec = sections.find(s => s.id === id); if (!sec) return;
    active = id; group = category(sec); screenPicker.hidden = id === 'plugin-native';
    sections.forEach(s => s.classList.toggle('navigation-hidden', s !== sec));
    if (persist) { requested = ''; localStorage.setItem('tg-navigation', id); }
    refresh();
  }
  function refresh() {
    tabs.replaceChildren();
    for (const name of groups) {
      const button = document.createElement('button'); button.textContent = name;
      button.className = name === group ? 'primary' : ''; button.setAttribute('aria-pressed', String(name === group));
      button.onclick = () => { search.value = ''; show(sections.find(s => category(s) === name)?.id); };
      tabs.append(button);
    }
    const direct = group === 'Контент' || group === 'Экраны';
    links.replaceChildren(); links.hidden = !direct; select.hidden = direct && !search.value.trim();
    const names = { 'plugin-gallery': 'Библиотека и каталог', 'plugin-native': 'Редактор оформлений', 'clock-faces': 'Циферблаты', 'text-banner': 'Баннер', picture: 'Панорама' };
    if (direct) for (const section of sections.filter(section => category(section) === group)) {
      const button = document.createElement('button'); button.textContent = names[section.id] || section.querySelector('h2').textContent;
      button.dataset.section = section.id; button.classList.toggle('on', section.id === active); button.setAttribute('aria-current', section.id === active ? 'page' : 'false');
      button.onclick = () => { search.value = ''; show(section.id); }; links.append(button);
    }
    const query = search.value.trim().toLocaleLowerCase();
    const matches = sections.filter(s => query ? (s.querySelector('h2')?.textContent + ' ' + category(s)).toLocaleLowerCase().includes(query) : category(s) === group);
    select.replaceChildren();
    if (query) { const option = new Option('Результаты поиска — выберите раздел', ''); select.add(option); }
    for (const sec of matches) select.add(new Option((query ? category(sec) + ' / ' : '') + sec.querySelector('h2').textContent.trim(), sec.id));
    select.value = matches.some(s => s.id === active) ? active : '';
    breadcrumb.textContent = query ? `Найдено: ${matches.length}` : `${group} / ${sections.find(s => s.id === active)?.querySelector('h2')?.textContent || ''}`;
  }
  function scan() {
    sections = [...document.querySelectorAll('main section')].filter(s => s.parentElement.matches('main, #pluginPanels'));
    sections.forEach((s, i) => { if (!s.id) s.id = 'view-' + window.TGI18n.originalText(s.querySelector('h2')).trim().toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-' + i; });
    active = resolve(active); requested = resolve(requested);
    const restored = sections.find(s => s.id === requested);
    if (restored) { active = restored.id; requested = ''; }
    show(sections.some(s => s.id === active) ? active : sections.find(s => s.id === 'screens')?.id, false);
  }
  select.onchange = () => { if (select.value) { const id = select.value; search.value = ''; show(id); } };
  search.oninput = refresh;
  window.TGNavigation = { open: id => { search.value = ''; scan(); show(id); window.scrollTo({ top: 0, behavior: 'smooth' }); } };
  new MutationObserver(scan).observe(document.querySelector('#pluginPanels'), { childList: true });
  window.addEventListener('hashchange', () => { if (/^#[\w-]+$/.test(location.hash)) { requested = location.hash.slice(1); scan(); } });
  window.addEventListener('tg-language-ready', refresh);
  window.addEventListener('tg-navigation-updated', scan);
  scan();
})();
