/* Russian UI labels. API payloads, editable values and user content stay untouched. */
(() => {
  const originals = new WeakMap();
  const normalize = value => String(value).replace(/\s+/g, ' ').trim();
  let dictionary = {}, patterns = [];
  function t(value) {
    const source = normalize(value);
    if (Object.hasOwn(dictionary, source)) return dictionary[source];
    for (const { regex, translation } of patterns) {
      const match = regex.exec(source);
      if (match) return translation.replace(/\{(\d+)\}/g, (_, i) => match[Number(i) + 1] ?? '');
    }
    return value;
  }
  function originalText(element) {
    if (!element) return '';
    return [...element.childNodes].map(node => {
      const saved = originals.get(node);
      return saved && node.data === saved.translated ? saved.source : node.textContent;
    }).join('');
  }
  window.TGI18n = { t, originalText };
  for (const name of ['alert', 'confirm', 'prompt']) {
    const native = window[name].bind(window);
    window[name] = (message, ...args) => native(t(message), ...args);
  }
  const excluded = 'script,style,pre,code,textarea,[translate="no"],[data-user-content]';
  function translateText(node) {
    if (!node.parentElement || node.parentElement.closest(excluded)) return;
    const saved = originals.get(node);
    if (saved && node.data === saved.translated) return;
    const source = node.data, translated = t(source);
    if (translated !== source) {
      const value = source.match(/^\s*/)[0] + translated + source.match(/\s*$/)[0];
      originals.set(node, { source, translated: value }); node.data = value;
    }
  }
  function translate(root) {
    if (root.nodeType === Node.TEXT_NODE) { translateText(root); return; }
    if (root.nodeType !== Node.ELEMENT_NODE || root.closest(excluded)) return;
    for (const element of [root, ...root.querySelectorAll('[title],[placeholder],[aria-label],[alt]')]) {
      if (element.closest(excluded)) continue;
      for (const attr of ['title', 'placeholder', 'aria-label', 'alt']) {
        if (element.hasAttribute(attr)) { const value = element.getAttribute(attr), translated = t(value); if (translated !== value) element.setAttribute(attr, translated); }
      }
    }
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) translateText(walker.currentNode);
  }
  fetch('/locales/ru.json').then(r => { if (!r.ok) throw Error(r.status); return r.json(); }).then(data => {
    dictionary = data;
    patterns = Object.entries(data).filter(([s]) => /\{\d+\}/.test(s) && s.replace(/\{\d+\}/g, '').trim().length > 5)
      .sort((a, b) => b[0].replace(/\{\d+\}/g, '').length - a[0].replace(/\{\d+\}/g, '').length)
      .map(([source, translation]) => {
        const escaped = source.replace(/[.*+?^$()|[\]\\]/g, '\\$&').replace(/\{(\d+)\}/g, () => '(.*?)');
        // Placeholders normally appear in order; reorder substitutions for sparse templates.
        const order = [...source.matchAll(/\{(\d+)\}/g)].map(m => Number(m[1]));
        const mapped = translation.replace(/\{(\d+)\}/g, (_, n) => '{' + order.indexOf(Number(n)) + '}');
        return { regex: source === '{0} screen{1}' ? /^(\d+) screen(s?)$/ : new RegExp('^' + escaped + '$'), translation: mapped };
      });
    document.documentElement.lang = 'ru'; translate(document.documentElement);
    new MutationObserver(records => {
      for (const record of records) {
        if (record.type === 'characterData' || record.type === 'attributes') translate(record.target);
        else record.addedNodes.forEach(translate);
      }
    }).observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['title', 'placeholder', 'aria-label', 'alt'] });
    window.dispatchEvent(new Event('tg-language-ready'));
  }).catch(error => console.error('Не удалось загрузить перевод интерфейса:', error));
})();
