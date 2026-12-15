const { check, number, request, read, day, time } = require('./common');

// Civil dates are converted to UTC individually so DST does not shift midnight.
function windows(nowMs = Date.now(), zone = 'Europe/Moscow', full = false) {
  const local = Date.parse(day(nowMs, zone) + 'T' + time(nowMs, zone) + ':00Z') + Math.floor(nowMs / 1000) % 60 * 1000;
  const midnight = Date.parse(day(nowMs, zone));
  const weekMs = 7 * 86400000;
  function utc(wall) {
    let ms = wall;
    for (let i = 0; i < 3; i++) {
      const shown = Date.parse(day(ms, zone) + 'T' + time(ms, zone) + ':00Z');
      const diff = (Math.floor(wall / 60000) * 60000 - shown);
      if (!diff) break;
      ms += diff;
    }
    return ms;
  }
  const stamp = ms => new Date(ms).toISOString().slice(0,19) + 'Z';
  const range = (start, end) => stamp(utc(start)) + '..' + stamp(end);
  // GitHub includes both endpoints. Count exactly 168 hours through the current second.
  const week = end => stamp(end - weekMs + 1000) + '..' + stamp(end);
  return {
    day: range(midnight, nowMs),
    previousDay: range(midnight - 86400000, full ? utc(midnight) - 1000 : utc(local - 86400000)),
    week: week(nowMs),
    previousWeek: week(nowMs - weekMs)
  };
}
function configure(s, body) {
  if (body.removeToken) delete s.token;
  else if (body.token?.trim()) s.token = body.token.trim();
  for (const [k, choices] of Object.entries({ scope: ['all','owner','repo'], by: ['me','all','users'], merge: ['author','merger','all'] })) {
    if (k in body) { check(choices.includes(body[k]), 'Неверный фильтр GitHub'); s[k] = body[k]; }
  }
  if ('rotation' in body) s.rotation = number(body.rotation, 5, 600);
  if ('full' in body) s.full = !!body.full;
  for (const key of ['owners','repos','authors']) {
    if (key in body) s[key] = [...new Set(String(body[key]).toLowerCase().split(/[\s,]+/).filter(Boolean))].join(' ');
    const pattern = key === 'repos' ? /^[a-z0-9-]+\/[a-z0-9_.-]+$/ : /^[a-z0-9-]+(?:\[bot\])?$/;
    check(!s[key] || s[key].split(' ').every(v => pattern.test(v)), 'Проверьте имена GitHub');
  }
  check(s.scope !== 'owner' || s.owners, 'Укажите владельцев');
  check(s.scope !== 'repo' || s.repos, 'Укажите репозитории в формате владелец/репозиторий');
  check(s.by !== 'users' || s.authors, 'Укажите авторов');
  check(s.scope !== 'all' || (s.by !== 'all' && s.merge !== 'all'), 'Для общей статистики ограничьте выборку владельцами или репозиториями');
}
function queries(settings, metric, range) {
  const { scope, owners, repos, by, authors, merge } = settings;
  const targets = scope === 'all' ? [''] : scope === 'owner' ? owners.split(' ').map(owner => (settings.organizations?.has(owner) ? 'org:' : 'user:') + owner) : repos.split(' ').map(repo => 'repo:' + repo);
  const merged = metric === 'merged';
  const people = merged && merge === 'all' ? [''] : by === 'all' ? [''] : by === 'me' ? ['@me'] : authors.split(' ');
  return targets.flatMap(target => people.map(person => [
    'is:pr', target, person && (merged && merge === 'merger' ? 'merged-by:' : 'author:') + person,
    merged && 'is:merged', metric + ':' + range
  ].filter(Boolean).join(' ')));
}
async function counts(settings, get = request, now = Date.now(), pace = () => Promise.resolve()) {
  const ranges = windows(now,settings.zone,settings.full);
  const headers = { Authorization: 'Bearer ' + settings.token, Accept: 'application/vnd.github+json', 'User-Agent': 'TimesGate' };
  if (settings.scope === 'owner') {
    // GitHub has distinct qualifiers for personal and organization repositories.
    const organizations = new Set();
    for (const owner of settings.owners.split(' ')) {
      const account = await get('https://api.github.com/users/' + encodeURIComponent(owner), { headers });
      if (account.type === 'Organization') organizations.add(owner);
    }
    settings = { ...settings, organizations };
  }
  const results = { day: {}, week: {} };
  const memo = new Map();
  for (const period of ['day','week']) for (const prefix of ['', 'previous']) for (const metric of ['created','merged']) {
    const title = s => s[0].toUpperCase()+s.slice(1);
    const range = ranges[prefix ? prefix + title(period) : period];
    let sum = 0;
    for (const q of queries(settings, metric, range)) {
      if (!memo.has(q)) {
        await pace();
        const data = await get('https://api.github.com/search/issues?' + new URLSearchParams({ q, per_page: '1' }),
          { headers });
        if (data.incomplete_results !== false || !Number.isSafeInteger(data.total_count)) throw Error('Неполный ответ GitHub');
        memo.set(q, data.total_count);
      }
      sum += memo.get(q);
    }
    results[period][prefix ? prefix + title(metric) : metric] = sum;
  }
  return { updatedAt: new Date(now).toISOString(), ...results };
}
function github(settings) {
  let snapshot, attempted = 0, error, lastRequest = 0, epoch = 0;
  function reset() { epoch++; snapshot = null; attempted = 0; error = ''; }
  async function poll(force) {
    const now = Date.now();
    if (!settings.token) {
      try { snapshot = read('github-counts',null); error = ''; }
      catch { error = 'Ошибка чтения сводки'; }
      return;
    }
    if (!force && now - attempted < 300000) return;
    const run = epoch;
    attempted = now;
    try {
      const latest = await counts({ ...settings }, request, now, async () => {
        const wait = lastRequest + 2100 - Date.now();
        if (wait > 0) await new Promise(resolve => setTimeout(resolve, wait));
        if (epoch !== run) throw Error('Отменено');
        lastRequest = Date.now();
      });
      if (epoch === run) { snapshot = latest; error = ''; }
    } catch (e) { if (epoch === run) error = e.message; }
  }
  function view(now, week = !!(Math.floor(now / (settings.rotation * 1000)) % 2)) {
    const entry = snapshot?.[week ? 'week' : 'day'];
    const fresh = now - Date.parse(snapshot?.updatedAt) < 2700000;
    if (!entry || !['created','merged','previousCreated','previousMerged'].every(k => Number.isSafeInteger(entry[k]) && entry[k] >= 0))
      return { week, message: error ? 'ОШИБКА API' : settings.token ? 'ОБНОВЛЕНИЕ' : 'НЕТ ДАННЫХ' };
    return { week, entry, stale: !fresh || !!error };
  }
  function cycle(now) {
    const slides = [view(now,false),view(now,true)];
    return slides.some(s=>s.entry) ? {slides, seconds:settings.rotation} : slides[0];
  }
  return { poll, view, cycle, reset, info: () => ({ error, external: !settings.token && !!snapshot, updatedAt: snapshot?.updatedAt }) };
}
module.exports = { windows, github, configure, queries, counts };
