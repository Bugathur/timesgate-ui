const { read, write, number } = require('./common');
function result(history, code, ms, at, slowMs) {
  const success = code >= 200 && code < 300;
  const recent = history.slice(-2).filter(s => at - s.at < 90000);
  const state = success ? (ms >= slowMs || recent.some(s => !s.success) ? 'warn' : 'up')
    : recent.at(-1)?.success === false ? 'down' : 'warn';
  return { at, ms, code, state, success };
}
function uptime(settings, probe = fetch) {
  const targets = read('monitoring', {sites:[]}).sites.slice(0,5);
  const labels = Object.fromEntries(targets.map(site=>[site.domain,site.name]));
  const sites = Object.keys(labels);
  const jira = new Set(targets.filter(site=>site.jira).map(site=>site.domain));
  const saved = read('uptime-history', {});
  const history = Object.fromEntries(sites.map(site => [site, saved[site] || []]));
  const save = () => write('uptime-history', history);
  async function poll(force) {
    const now = Date.now();
    const due = sites.filter(site => {
      const last = history[site].at(-1);
      return force || !last || now - (last.start ?? last.at) >= settings.interval * 1000;
    });
    if (!due.length) return;
    await Promise.all(due.map(async site => {
      const start = Date.now();
      let code;
      try {
        const response = await probe('https://' + site + (jira.has(site) ? '/status' : ''), { signal: AbortSignal.timeout(settings.timeout * 1000) });
        code = response.status;
        if (jira.has(site) && response.ok) {
          const status = await response.json();
          if (status?.state !== 'RUNNING') code = 'JIRA_' + (status?.state || 'UNKNOWN');
        } else await response.body?.cancel();
      } catch (e) { code = e.cause?.code || e.name; }
      const at = Date.now();
      history[site].push({start, ...result(history[site], code, at - start, at, settings.slowMs)});
      history[site] = history[site].filter(item => item.at > at - 86400000);
    }));
    save();
  }
  function view(now) {
    const rows = sites.map(site => {
      const recent = history[site].slice(-14);
      const last = recent.at(-1);
      return { name: labels[site], history: recent.map(x => x.state),
        state: last && now - last.at < settings.stale * 1000 ? last.state : 'unknown' };
    });
    return { rows, urgent: rows.some(x => x.state === 'down' || x.state === 'warn') };
  }
  return { poll, view, history: () => history };
}
function configure(s, body) {
  for (const [k,min,max] of [['interval',10,300],['timeout',2,30],['slowMs',100,30000],['stale',30,900]]) {
    if (k in body) s[k] = number(body[k],min,max);
  }
  s.stale = Math.max(s.stale, s.interval + s.timeout + 5);
}
module.exports = { result, uptime, configure };
