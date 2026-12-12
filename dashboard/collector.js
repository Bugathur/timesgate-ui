const { request, check, number } = require('./common');
const defaults = ['node1', 'node2', 'node3'];
const metricNames = ['CPU', 'RAM', 'GPU', 'VRAM', 'TEMP', 'GTEMP', 'SWAP'];

function hosts(config) {
  // Existing deployments already store the collector IDs in dashboard.json.
  const ids = [...new Set([...(config.hosts || []).map(h => h.id), ...defaults])].slice(0,3);
  return ids.map(id => {
    const host = { id, url: '', token: '', gpu: 0, metrics: [], ...config.hosts?.find(h => h.id === id) };
    // Older layouts could include DISK in one of the four custom slots.
    if (host.metrics.includes('DISK')) {
      const replacement = metricNames.find(k => !host.metrics.includes(k));
      host.metrics = host.metrics.map(k => k === 'DISK' ? replacement : k);
    }
    return host;
  });
}
function editHosts(config, patch) {
  check(Array.isArray(patch), 'Укажите настройки хостов');
  return hosts(config).map(h => {
    const item = patch.find(i => i.id === h.id);
    if (!item) return h;
    if (item.url !== undefined) {
      let url;
      if (item.url) {
        try { url = new URL(item.url); } catch {}
        check(url && ['http:', 'https:'].includes(url.protocol) && !url.username && !url.password &&
          !url.search && !url.hash && url.pathname === '/', 'Нужен адрес collector без пути и параметров');
      }
      const origin = url?.origin || '';
      // Never forward a saved bearer token to a different machine.
      if (origin !== h.url) h.token = '';
      h.url = origin;
    }
    if (item.token) h.token = String(item.token).trim();
    if (item.gpu !== undefined) h.gpu = number(item.gpu, 0, 64);
    if (item.metrics !== undefined) {
      check(Array.isArray(item.metrics) && [0,4].includes(item.metrics.length) &&
        new Set(item.metrics).size === item.metrics.length && item.metrics.every(k => metricNames.includes(k)), 'Выберите четыре показателя или автоматический режим');
      h.metrics = item.metrics;
    }
    return h;
  });
}
function active(s, age, now) {
  const delta = now - Date.parse(s?.updatedAt);
  return s?.available && delta > -30000 && delta < age;
}
function classify(host, snap, now) {
  const name = host.id.toUpperCase();
  if (!host.url || !host.token) return { name, status: 'НЕ НАСТРОЕН' };
  if (!snap || now - snap.at > 15000) return { name, status: 'OFFLINE' };
  const { paseo, resources: r } = snap.data;
  const keys = ['running', 'question', 'unread', 'error'];
  const nums = keys.map(k => paseo?.agents?.[k]);
  const agents = active(paseo, 95000, now) && nums.every(x => Number.isSafeInteger(x) && x >= 0) ? nums : null;
  let metrics = null;
  if (active(r, 30000, now)) {
    const gpu = r.gpus?.find(g => g.index === host.gpu);
    const disk = r.disks?.find(d => d.mount === '/') ?? r.disks?.[0];
    const m = { CPU: r.cpu?.usagePercent, RAM: r.memory?.usagePercent, GPU: gpu?.usagePercent,
      VRAM: gpu?.memory?.usagePercent, TEMP: r.cpu?.temperatureC, GTEMP: gpu?.temperatureC,
      SWAP: r.swap?.usagePercent, DISK: disk?.usagePercent };
    const selected = host.metrics.length ? host.metrics : gpu ? ['CPU','RAM','GPU','VRAM'] : ['CPU','RAM','SWAP','TEMP'];
    metrics = [...selected,'DISK'].map(k => [k, Number.isFinite(m[k]) ? Math.round(m[k]) : null]);
  }
  return { name, agents, metrics };
}
// Both plugins read the same in-flight requests and last good snapshots.
function collector(config, get = request) {
  const cache = new Map(), pending = new Map();
  async function poll(force = false) {
    await Promise.all(hosts(config).map(async host => {
      const id = host.id;
      if (!host.url || !host.token) { cache.delete(id); return; }
      if (pending.has(id)) return pending.get(id);
      if (!force && Date.now() - (cache.get(id)?.start || 0) < 4500) return;
      const start = Date.now();
      const task = (async () => {
        try {
          const data = await get(host.url + '/api/v1/status', {
            headers: { Authorization: 'Bearer ' + host.token }, signal: AbortSignal.timeout(4000)
          });
          if (data.version !== 1 || data.host?.id !== id) throw Error('Несовместимый ответ collector');
          cache.set(id, { start, at: Date.now(), data });
        } catch { cache.set(id, { start, ...copyPrevious(cache.get(id)) }); }
      })();
      pending.set(id, task);
      try { await task; } finally { pending.delete(id); }
    }));
  }
  function copyPrevious(prev) { return prev?.data ? { at: prev.at, data: prev.data } : { at: 0 }; }
  function rows(now) { return hosts(config).map(h => classify(h, cache.get(h.id), now)); }
  return { poll, rows, reset() { cache.clear(); } };
}
module.exports = { hosts, editHosts, classify, collector, metricNames };
