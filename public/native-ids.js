// Compatibility for the native editor on the tested Times Gate 2: slots 0/1
// acknowledge commands but do not display text. Leave raw device APIs untouched.
((root, factory) => {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.TGNativeIds = factory();
})(globalThis, () => {
  const MIN = 2, MAX = 39;
  function next(items) {
    const used = new Set(items.map(item => item.TextId));
    for (let id = MIN; id <= MAX; id++) if (!used.has(id)) return id;
    return null;
  }
  function normalize(document) {
    const doc = structuredClone(document);
    if (!Array.isArray(doc?.ItemList)) return doc;
    const used = new Set();
    for (const item of doc.ItemList) {
      if (!Number.isInteger(item.TextId) || item.TextId < 0 || item.TextId > MAX || used.has(item.TextId)) throw Error('Некорректный или повторяющийся TextId.');
      used.add(item.TextId);
    }
    if (doc.ItemList.length > MAX - MIN + 1) throw Error('Для этого устройства доступно не более 38 элементов.');
    const blocked = doc.ItemList.filter(item => item.TextId < MIN);
    if (blocked.length && doc.NewFlag === 0) throw Error('Частичное обновление с TextId 0 или 1 неоднозначно. Импортируйте полное оформление с NewFlag: 1.');
    // Reserve all valid IDs before filling gaps, so [0,1,2] becomes [3,4,2].
    for (const item of blocked) { item.TextId = next(doc.ItemList); if (item.TextId == null) throw Error('Нет свободного TextId.'); }
    return doc;
  }
  return { MIN, MAX, next, normalize };
});
