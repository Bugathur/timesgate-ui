const {calendarDuration} = require('./duration');
const { sin, cos, PI, abs, round, max, min } = Math,
  T = 2 * PI;
const W = '#fff9e6',
  K = '#101323',
  red = '#ff5265',
  gold = '#ffd454',
  mint = '#55efad',
  blue = '#60dafa',
  grey = '#98a3b6';
const scenes = {
  'Bento Shift': { colors: '261932 ff9b43 ffeab2 b779f5 503250', widget: 'paseo', bounds: [0, 0, 44, 128], face: 'Sans', cropTop: true },
  Breach: { colors: '092946 29cbc9 88e6ff 116292 ffbe68', widget: 'calendar', bounds: [0, 0, 128, 71], face: 'Serif' },
  Bellows: { colors: '200f1c ffb132 e85533 813539 fff0cd', widget: 'host-resources', bounds: [40, 18, 60, 110], face: 'Sans Mono' },
  Foghorn: { colors: '0c2132 ffd357 fffff3 296780 e45140', widget: 'uptime', bounds: [0, 0, 45, 128], face: 'Sans' },
  'Lift Off': { colors: '191334 ff875a 89e4ff 4b3985 ffeaaa', widget: 'paseo', bounds: [0, 14, 128, 54], face: 'Sans Mono', reverse: true },
  Regalia: { colors: '091e23 10c6a5 d6f95b 12605f fff2cc', widget: 'calendar', bounds: [0, 12, 128, 83], face: 'Serif' },
  Slipware: { colors: 'f2dcb2 c45836 193f52 f7ba53 873b24', widget: 'host-resources', bounds: [0, 4, 65, 123], face: 'Serif', light: true },
  Bascules: { colors: '0a2439 ffbf49 59e2ce 27516e fa7458', widget: 'github-activity', bounds: [0, 15, 128, 57], face: 'Sans Mono', reverse: true },
  'Spin Cycle': { colors: '101444 42cbff ff9bdb 5246bc e0fbff', widget: 'paseo', bounds: [1, 1, 42, 41], face: 'Sans', repeat: true },
  Newton: { colors: '10152a 83eaff b897ff 343f64 ffe779', widget: 'host-resources', bounds: [0, 16, 128, 73], face: 'Sans', reverse: true },
  'Maki Express': { colors: '290f21 ff8567 8ed695 85364b ffe5aa', widget: 'github-activity', bounds: [0, 39, 128, 50], face: 'Sans' },
  'Alpine Post': { colors: 'ffdb92 d83b2c 133450 5487a1 fff8ec', widget: 'calendar', bounds: [0, 51, 128, 77], face: 'Sans', reverse: true, light: true },
  Votive: { colors: '201121 ff9e44 ffe599 863044 dc5c50', widget: 'host-resources', bounds: [0, 14, 128, 81], face: 'Serif', reverse: true },
  'Paper Twins': { colors: '1b1740 ffa594 89efea 7758b2 ffe8b8', widget: 'github-activity', bounds: [64, 17, 64, 50], face: 'Serif', repeat: true },
};
const palettes = Object.fromEntries(
  Object.entries(scenes).map(([name, {colors}]) => [name, colors.split(' ').map((c) => '#' + c)]),
);
const widgets = ['uptime', 'paseo', 'calendar', 'host-resources', 'github-activity'];
const {compile}=require('./theme-program');
function register(pkg) {
  const {name,widget,layout,face,palette,tree}=pkg;
  if(pkg.digest || pkg.canvas){
    scenes[name]={pkg,palette,widget,illustrated:true,hybrid:require('../hybrid/player').player(pkg)};
    if(tree)Object.assign(scenes[name],{full:pkg.full,run:compile(tree),face,style:pkg.style});
    palettes[name]=palette;
    return;
  }
  scenes[name]={pkg,full:pkg.full,palette,widget,layout,face,illustrated:true,run:compile(tree),};
  palettes[name]=palette;
}
function remove(name) { delete scenes[name]; delete palettes[name]; }
for (const pkg of require('./theme-packages').seeds) register(pkg);
module.exports = { palettes, draw, register, remove, scenes };
function draw(g, id, data, theme, t, scene=scenes[theme]) {
  t %= 1;
  if(id==='calendar' && !data.clock) data={...data,duration:calendarDuration(data.minutes)};
  if(scene.hybrid && !scene.full?.includes(id))return scene.hybrid(g,id,data,t);
  if(scene.hybrid)data={...data,...require('../hybrid/engine').signals(id,data)};
  const {widget: primary, light} = scene,
    widget = widgets.indexOf(id);
  const [B, C, D, E, F] = scene.palette || palettes[theme];
  const ink = light ? D : W,
    accent = light ? D : C;
  const siteColors = light
    ? { up: '#007046', down: '#b8163b', warn: '#a06000', unknown: '#646778' }
    : { up: mint, down: red, warn: gold, unknown: grey };
  const sites = id === 'uptime' ? data.rows || [] : [];
  const nodes = id === 'paseo' ? data.rows || [] : [];
  const names = Array.from({ length: 5 }, (_, i) => sites[i]?.name || '');
  const status = names.map((_, i) => siteColors[sites[i]?.state] || grey);
  const history = names.map((_, i) =>
    Array.from({ length: 14 }, (_, j) => siteColors[sites[i]?.history?.at(j - 14)] || '#465062'),
  );
  const hosts = Array.from({ length: 3 }, (_, i) => nodes[i]?.name || '');
  const agents = hosts.map((_, i) => nodes[i]?.agents || [0, 0, 0, 0]);
  const { created = 0, merged = 0, previousCreated = 0, previousMerged = 0 } = data.entry || {};
  const pr = [created, merged],
    delta = [created - previousCreated, merged - previousMerged];
  const metrics = Array.from({ length: 5 }, (_, i) => data.metrics?.[i]?.[0] || '');
  const values = metrics.map((_, i) => data.metrics?.[i]?.[1] ?? null);

  const pressure = [
    status.filter((c) => c === siteColors.down || c === siteColors.warn).length / 5,
    min(1, agents.reduce((n, row) => n + row[0] + row[1], 0) / 12),
    data.progress / 100 || 0,
    values.reduce((n, v) => n + max(0, min(100, v || 0)), 0) / 500,
    created / max(1, created + merged),
  ][widget];
  const load = values.map((v, i) =>
    widget === 3 ? max(0, min(100, v || 0)) : 25 + pressure * 52 + 12 * sin(i),
  );
  if (widget !== 1) agents.forEach((row, i) => (row[0] = 1 + round(pressure * 2)));
  if (widget !== 4) {
    pr[0] = 10 + round(pressure * 12);
    pr[1] = 10;
  }
  const a = T * t + (id === primary ? 0 : pressure * 0.7);
  let artOnly = false;
  const paint = {
    'Bento Shift': bentoshift,
    Breach: breach,
    Bellows: bellows,
    Foghorn: foghorn,
    'Lift Off': liftoff,
    Regalia: regalia,
    Slipware: slipware,
    Bascules: bascules,
    'Spin Cycle': spincycle,
    Newton: newton,
    'Maki Express': makiexpress,
    'Alpine Post': alpinepost,
    Votive: votive,
    'Paper Twins': papertwins,
  }[theme];
  g.save();
  g.lineJoin = g.lineCap = 'round';
  if(scene.hybrid)scene.hybrid(g,id,data,t,true);
  else rect(0, 0, 128, 128, B);
  // Keep each scene's native composition where its full data fits.
  const native =
    id === primary &&
    (widget === 0
      ? sites.length === 5
      : widget === 1
        ? nodes.length === 3
        : widget === 2
          ? false
          : widget === 3
            ? !!data.metrics
            : !!data.entry);
  if (scene.full?.includes(id)) object(0,0,128,128,C,T*t,pressure);
  else if (scene.illustrated) illustrated();
  else if (native || (widget === 1 && theme === 'Bento Shift')) paint();
  else panel();
  g.restore();
  return true;
  function rect(x, y, w, h, c) {
    g.fillStyle = c;
    g.fillRect(round(x), round(y), round(w), round(h));
  }
  function oval(x, y, r, h, c) {
    g.fillStyle = c;
    g.beginPath();
    g.ellipse(x, y, r, h, 0, 0, T);
    g.fill();
  }
  function dot(x, y, r, c) {
    oval(x, y, r, r, c);
  }
  function path(c, w, ...p) {
    g.beginPath();
    for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
    if (w) {
      g.lineWidth = w;
      g.strokeStyle = c;
      g.stroke();
    } else {
      g.fillStyle = c;
      g.fill();
    }
  }
  function poly(c, ...p) {
    path(c, 0, ...p);
  }
  function tx(str, x, y, size, c = W, width = 124, font = 'Sans') {
    if (artOnly) return;
    if(scene.hybrid && !scene.face){
      const family={fjord:'oswald',pelagia:'comfortaa',umbra:'exo-2'}[scene.style];
      g.font=(family==='oswald'?'600 ':'700 ')+size+'px "'+family+'","'+family+'Cyr","DejaVu Sans"';
    }else g.font = 'bold ' + size + 'px "DejaVu ' + (scene.hybrid?scene.face:font) + '"';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = c;
    let v = String(str ?? '');
    if (v !== data.duration && v.length > 5 && g.measureText(v).width > width * 1.35 && !/^[+–−-]?\d+$/.test(v)) {
      while (v.length > 1 && g.measureText(v + '…').width > width * 1.25) v = v.slice(0, -1);
      v += '…';
    }
    g.fillText(v, x, y, width);
  }
  function at(x, y, r, fn) {
    g.save();
    g.translate(x, y);
    g.rotate(r);
    fn();
    g.restore();
  }
  function times(n, fn) {
    for (let i = 0; i < n; i++) fn(i);
  }
  function rows(fn) {
    times(5, (i) => fn(i, 13 + i * 25.5));
  }
  function lanes(fn) {
    times(5, (i) => fn(i, 14 + i * 25));
  }
  function counts(i, x, y, dx = 20, size = 16) {
    agents[i].forEach((v, j) =>
      tx(
        v,
        x + dx * j,
        y,
        size,
        (light ? ['#09538b', '#7c4700', '#00653f', '#a11432'] : [blue, gold, mint, red])[j],
        dx - 1,
      ),
    );
  }
  function pci(i) {
    return values[i] === null ? grey : load[i] >= 90 ? red : W;
  }
  function value(i) {
    return values[i] === null ? '—' : values[i] + (metrics[i].endsWith('TEMP') ? '°' : '');
  }
  function diff(i) {
    return (delta[i] > 0 ? '+' : delta[i] === 0 ? '=' : '') + delta[i];
  }
  function sign(i) {
    return delta[i] > 0 ? mint : delta[i] < 0 ? gold : grey;
  }
  function host() {
    return (data.name || '') + '  %';
  }
  function gh(i, x, y, s = 25) {
    tx(i ? 'ВЛИТО' : 'СОЗДАНО', x, y - 19, 10, W, 58);
    tx(pr[i], x, y, s, i ? D : C, 58);
    tx(diff(i), x, y + 20, 15, sign(i), 57);
  }
  function period(y) {
    if (artOnly) return;
    tx(data.week ? 'НЕДЕЛЯ' : 'СЕГОДНЯ', 64, y, 12);
    dot(110, y, 4, data.stale ? gold : mint);
  }
  // A question takes the pose even during a build. Independent counters keep
  // simultaneous errors and unread results visible.
  function activity(i) {
    const [running, questions, unread, errors] = agents[i];
    const off = widget === 1 && !nodes[i]?.agents;
    const mode = off ? 'offline' : questions ? 'ask' : running ? 'work' : errors ? 'error' : 'rest';
    return {
      mode,
      running,
      unread,
      offLabel: nodes[i]?.status || 'PASEO OFF',
      color: { offline: grey, ask: gold, error: red, work: blue, rest: mint }[mode],
    };
  }

  function object(x, y, w, h, color, q, level, sleep = false) {
    g.save();
    try {
      g.translate(x,y);
      scene.run({__proto__:null,data,w,r:h/2,color,q,level,sleep,W,K,B,C,D,E,F,gold,red,blue,grey,mint,t,pressure,id,
        draw:{rect,oval,dot,path,poly,tx,translate:(dx,dy)=>g.translate(dx,dy)}});
    } catch (error) {
      if (scene.strict) throw error;
      if(scene.full?.includes(id)) tx("!",64,64,28,red);
      else dot(w/2,0,3,color);
    } finally { g.restore(); }
  }
  function illustrated() {
    const face = scene.face;
    if (widget === 2) {
      if (!data.clock) return panel();
      const hour = Number(data.clock.split(':')[0]) || 0;
      tx(data.date, 64, 9, 12, C, 106);
      object(9, 35, 110, 36, data.stale ? grey : C, 2 * a, hour / 24);
      tx(data.clock, 64, 73, 36, W, 123, face);
      tx(data.title, 64, 99, 15, C);
      tx(data.subtitle, 64, 117, 13);
      if (data.stale) tx('!', 120, 9, 16, gold);
      return;
    }
    if (widget === 0) {
      if (!sites.length) return unavailable('НЕТ САЙТОВ');
      sites.slice(0, 5).forEach(({ name, state }, i) => {
        const y = ((i + 0.5) * 128) / min(5, sites.length),
          q = 2 * a - i * 1.6;
        tx(name, 17, y, 11, W, 32, face);
        if (scene.layout === 'snake') {
          const down = state === 'down';
          history[i].forEach((color, k) => {
            const dy = down ? k * 0.42 : 5 * sin(q - k * 0.52);
            oval(37 + 5.25 * k, y + dy, 2.25, 2 + k * 0.19, color);
          });
          const cy = y + (down ? 6 + sin(a) : 5 * sin(q - 7));
          oval(117, cy, 9, 7, status[i]);
          dot(119, cy - 2, 4, K);
          if (down) tx('×', 119, cy - 2, 10);
          else dot(120, cy - 2, 2, W);
          if (state === 'warn') tx('!', 110, cy - 6, 10, gold);
        } else {
          object(
            37,
            y,
            25,
            18,
            status[i],
            state === 'down' ? 0.15 * sin(a) : q,
            state === 'up' ? 1 : 0.2,
            state === 'down',
          );
          history[i].forEach((color, k) => rect(64 + k * 4.5, y - 4, 3, k === 13 ? 11 : 8, color));
        }
      });
      return;
    }
    if (widget === 1) {
      if (!nodes.length) return unavailable('PASEO OFF');
      nodes.slice(0, 3).forEach(({ name, agents: countsHere }, i) => {
        const state = activity(i),
          ask = state.mode === 'ask',
          rest = !state.running && !ask;
        const hash = Array.from(name || '').reduce((n, ch) => (31 * n + ch.charCodeAt(0)) >>> 0, 0);
        const q = a * min(5, max(ask ? 2 : 1, state.running)) + (hash % 17);
        const color =
          state.mode === 'offline'
            ? grey
            : ask
              ? gold
              : state.mode === 'error'
                ? red
                : [blue, C, E, mint][hash % 4];
        if (scene.layout === 'columns') {
          const x = 22 + 42 * i;
          tx(name, x, 9, 12, W, 40);
          object(x - 20, 50 + (rest ? 2 : 9) * sin(q), 40, 32, color, q, rest ? 0.1 : 1, rest);
          if (ask) tx('?', x, 23 + 2 * sin(3 * a), 16, gold);
          if (!countsHere) tx(state.offLabel, x, 101, 11, grey, 40);
          else
            countsHere.forEach((v, k) =>
              tx(v, x + (k % 2 ? 10 : -10), 90 + 23 * (k >> 1), 16, [blue, gold, mint, red][k], 19),
            );
        } else {
          const y = 22 + 42 * i;
          object(3, y, 41, 31, color, q, rest ? 0.1 : min(1, 0.4 + state.running * 0.2));
          tx(name, 82, y - 10, 13, W, ask ? 59 : 80);
          if (ask) tx('?', 117, y - 10 + 2 * sin(3 * a), 16, gold);
          if (countsHere) counts(i, 55, y + 9);
          else tx(state.offLabel, 86, y + 9, 12, grey, 80);
        }
      });
      return;
    }
    if (widget === 3) {
      tx(data.name, 64, 9, 14, C);
      if (!data.metrics) return unavailable(data.status);
      times(5, (i) => {
        const y = 27 + i * 22,
          level = load[i] / 100;
        tx(metrics[i], 16, y, 10, W, 31, face);
        const color = load[i] >= 90 ? red : [C, blue, D, gold, E][i];
        if (values[i] !== null) object(34, y, 13 + level * 37, 16, color, 2 * a - i, level);
        tx(
          value(i) + (values[i] !== null && !metrics[i].endsWith('TEMP') ? '%' : ''),
          106,
          y,
          17,
          pci(i),
          42,
          face,
        );
      });
      return;
    }
    if (!data.entry) return unavailable(data.message);
    if (scene.layout !== 'scales') period(9);
    else {
      tx(data.week ? 'НЕД.   PR   ПРОШЛ.' : 'СЕГ.   PR   ВЧЕРА', 60, 8, 10, gold, 108);
      dot(120, 8, 4, data.stale ? gold : mint);
    }
    times(2, (i) => {
      const y = 44 + i * 54;
      if (scene.layout !== 'scales') {
        tx(i ? 'Влито' : 'Создано', 32, y - 15, 12, W, 61);
        tx(pr[i], 17, y + 9, 25, W, 32);
        tx(diff(i), 49, y + 9, 16, sign(i), 30);
        object(67, y, 56, 36, C, a * (delta[i] > 0 ? 3 : 1), min(1, pr[i] / 10));
        return;
      }
      const tilt = Math.sign(delta[i]) * (6 - 5 * cos(a) * ((1 + cos(a)) / 2) ** 3) + sin(a) * 0.9;
      poly(E, 49, y + 19, 64, y - 6, 79, y + 19);
      path(gold, 3, 19, y + tilt, 109, y - tilt);
      dot(64, y, 5, gold);
      dot(64, y, 2, K);
      for (const s of [-1, 1]) {
        const x = 64 + s * 45,
          z = y - s * tilt;
        path(W, 1, x, z, x - 16, z + 12, x + 16, z + 12, x, z);
        poly(s < 0 ? sign(i) : E, x - 18, z + 10, x + 18, z + 10, x + 11, z + 17, x - 11, z + 17);
        tx(s < 0 ? pr[i] : i ? previousMerged : previousCreated, x, y - 15, 17, s < 0 ? W : E, 37);
      }
      tx(i ? 'MRG' : 'NEW', 64, y - 12, 10);
      tx(delta[i] > 0 ? '↑' : delta[i] < 0 ? '↓' : '=', 64, y + 12, 14);
    });
  }
  function unavailable(message) {
    object(14, 55, 100, 42, grey, a, 0.15, true);
    tx(message || 'НЕТ ДАННЫХ', 64, 98, 14, grey);
  }

  function office() {
    nodes.slice(0, 3).forEach(({ name }, i) => {
      const y = i * 43,
        host = name.toLowerCase(),
        state = activity(i);
      const kitten = host === 'home';
      const fur = host === 'giga' ? C : host === 'debian' ? D : kitten ? E : [C, D, E][i];
      const shadow = fur === C ? '#be5429' : fur === D ? '#d79c62' : '#784bbb';
      const { mode, running, unread, color, offLabel } = state;
      const ask = mode === 'ask',
        error = mode === 'error',
        sleep = mode === 'rest';
      const z = a + 0.91 * i;
      g.save();
      g.beginPath();
      g.rect(0, y, 54, 41);
      g.clip();
      g.translate(26, y + 39);
      if (kitten) g.scale(0.73, 0.73);
      if (mode === 'offline') {
        // Empty chair with a loose thread.
        rect(-12, -26, 24, 21, F);
        rect(-16, -7, 32, 5, shadow);
        path(E, 2, 11, -4, 18, -1, 24, -3 + 2 * sin(z));
        dot(8, -7, 7, E);
        path(F, 2, 4, -10, 11, -5, 7, -2);
      } else if (sleep) {
        const breath = sin(2 * z);
        oval(4, -11 + 2 * breath, 19, 12 - 2 * breath, fur);
        at(-8, -11 + breath, -0.13 + 0.05 * sin(z), () => face(true));
        // The tail curls over the paws. Its tip lifts before the ear twitches.
        const tip = -4 - 6 * (0.5 + 0.5 * cos(z)) ** 3;
        path(shadow, 8, 18, -11, 16, -5, 6, -3, -5, -4, -12, tip);
        path(W, 6, -9, (tip - 4) / 2, -13, tip);
        at(13, -31 + 2 * sin(z), 0.13 * sin(z), () => tx('Z', 0, 0, 13, D));
      } else {
        const stroke = z * (running > 3 ? 6 : 4),
          sweep = sin(2 * z);
        oval(-4, -9, 16, 10, shadow);
        const bob = ask ? sin(2 * z) : error ? 2 * cos(2 * z) : 2 * sin(stroke);
        at(
          ask ? -7 : -5,
          -19 + bob,
          ask ? 0.11 * sin(2 * z) : error ? 0.12 * sin(2 * z) : 0.15 * sweep,
          () => face(false),
        );
        if (error) {
          for (const s of [-1, 1]) {
            const h = -19 + 6 * sin(2 * z);
            path(shadow, 7, -5 + s * 10, -6, -5 + s * 14, h);
            dot(-5 + s * 14, h, 5, fur);
          }
        } else {
          if (running) {
            poly('#cbb9aa', -16, -9, 15, -9, 21, 0, -21, 0);
            poly(W, -15, -11, 15, -11, 20, -2, -20, -2);
            const dir = ask ? -1 : 1;
            const x = dir * (9 + 6 * sweep),
              tip = -6 + 2 * sin(stroke);
            path('#465075', 1.5, -12 * dir, -8, x, -8);
            path('#465075', 1.5, -13 * dir, -5, x - 2 * dir, -5);
            // Pivot at the graphite tip. Leave the opposite paw free to wave.
            const dx = dir * (8 + 2 * cos(stroke));
            path(K, 6, x, tip, x + dx, tip - 16);
            path(gold, 4, x + dx * 0.17, tip - 3, x + dx, tip - 16);
            path(red, 4, x + dx, tip - 16, x + dx * 1.16, tip - 19);
            oval(x + dx * 0.55, tip - 8, 6, 5, fur);
            if (!ask) oval(-16, -7, 5, 4, fur);
          } else oval(-14, -6, 6, 5, fur);
          if (ask) {
            const wave = sin(4 * z),
              px = 15 + 5 * wave,
              py = -22 + 7 * cos(4 * z);
            path(shadow, 8, 5, -6, 13, -11, px, py);
            dot(px, py, 6, fur);
            dot(px, py + 1, 3, '#ec6787');
            for (let j = -1; j <= 1; j++) dot(px + 3 * j, py - 3, 1.15, '#ec6787');
          }
        }
      }
      g.restore();
      rect(0, y + 40, 128, 2, F);
      tx(name, 81, y + 11, 14, D, 53);
      tx(
        { ask: '?', work: '▶', rest: unread ? '✓' : 'Z', error: '!', offline: '–' }[mode],
        117,
        y + 11,
        18,
        color,
        18,
      );
      if (mode === 'offline') tx(offLabel, 90, y + 29, 11, grey, 71);
      else counts(i, 62, y + 30, 18.5, 16);

      function face(closed) {
        for (const s of [-1, 1]) {
          const twitch = closed && s === 1 ? 5 * max(0, cos(2 * z)) ** 10 : 0;
          const h = error ? -9 : -16 + twitch;
          poly(fur, 15 * s, -1, 16 * s, h, 4 * s, -7);
          poly('#eb7f86', 12 * s, -5, 14 * s, h + 3, 8 * s, -7);
        }
        oval(0, 0, 17, 11, fur);
        for (let j = -1; j <= 1; j++) rect(j * 4 - 1, -10, 2, j ? 4 : 6, shadow);
        oval(0, 6, 9, 5, W);
        for (const s of [-1, 1]) {
          const x = s * 7;
          if (closed) path(B, 2, x - 3, 0, x, 2, x + 3, 0);
          else if (error) path(B, 2, x + s * 2, -3, x - s * 2, 0, x + s * 2, 3);
          else {
            const ey = ask ? 0 : 3,
              ex = x + (ask ? 0 : 2 * sin(2 * z));
            oval(ex, ey, ask ? 3.5 : 2.5, ask ? 4.5 : 3, B);
            dot(ex - 1, ey - 1, 1, W);
          }
          oval(s * 13, 4, 2, 1.4, '#e6727e');
        }
        poly(B, -2, 4, 2, 4, 0, 7);
        if (ask) oval(0, 8, 2, 1.6, B);
      }
    });
  }
  function bentoshift() {
    if (widget === 1) return office();
    times(3, (i) => {
      let y = 21 + 43 * i,
        z = sin(3 * a + i),
        h = agents[i][1] ? 7 : agents[i][0] ? 4 : 2,
        c = [C, D, E][i];
      rect(0, y + 19, 128, 3, F);
      at(22, y + 2 + h * z, 0.09 * cos(3 * a + i), () => {
        for (const s of [-1, 1]) {
          poly(c, s * 16, -3, s * 17, agents[i][3] ? -8 : -16, s * 5, -8);
          poly(B, s * 14, -6, s * 14, agents[i][3] ? -7 : -12, s * 9, -7);
        }
        oval(0, 0, 18, 12, c);
        for (const s of [-1, 1]) {
          oval(s * 7, -1, 2, agents[i][3] ? 1 : 3, B);
          rect(s * 12 - 2, 3, 4, 2, red);
        }
        poly(B, -3, 2, 3, 2, 0, 5);
      });
      oval(22, y + 16, 20, 4, D);
      for (let s of [-1, 1]) oval(22 + s * 11, y + 12 + s * z * h, 5, 4, c);
    });
  }
  function breach() {
    dot(96, 31 + 20 * pressure, 23, F);
    times(2, (i) => {
      rect(8 + 16 * i, 10 + i * 8, 24, 3, D);
      rect(14 + i * 16, 7 + i * 8, 11, 4, D);
    });
    const wave = (y, h, c, p) => times(128, (x) => rect(x, y + h * sin(x / 10 + p), 1, 74, c));
    wave(52, 5, E, a * 2);
    at(64 + 14 * sin(a), 48 - 16 * cos(a), 0.48 * sin(a) - 0.28, () => {
      path(K, 14, -18, 3, -41, -5, -49, -19);
      poly(K, -48, -15, -68, -26, -55, -28, -48, -24, -35, -34, -37, -22);
      oval(0, 0, 39, 20, K);
      oval(9, 6, 30, 13, D);
      oval(3, -4, 36, 14, K);
      dot(21, -4, 4, W);
      dot(22, -4, 2, K);
      at(-6, 6, 0.45 * cos(2 * a), () => oval(-9, 6, 17, 6, E));
    });
    wave(58, 5, D, -a * 2);
    wave(62, 5, C, -a * 2);
    wave(68, 4, B, -a * 2);
  }
  function bellows() {
    tx(host(), 64, 9, 12, F, 122, 'Serif');
    times(5, (i) => {
      const y = 29 + i * 22,
        x = 49 + load[i] * 0.33 + (5 + load[i] * 0.05) * sin(2 * a + i * 0.9);
      tx(metrics[i], 20, y, 12, F, 37, 'Sans Mono');
      tx(value(i), 112, y, 17, pci(i), 29);
      if(scene.labelsOnly)return;
      rect(43, y - 6, x - 43, 12, E);
      times(6, (j) => {
        let w = (x - 43) / 6,
          l = 43 + w * j;
        poly(
          j % 2 ? D : C,
          l,
          y - 6,
          l + w * 0.5,
          y - 10,
          l + w,
          y - 6,
          l + w,
          y + 6,
          l + w * 0.5,
          y + 9,
          l,
          y + 6,
        );
        path(E, 1, l, y - 6, l, y + 6);
      });
      rect(x, y - 9, 5, 18, load[i] >= 90 ? red : F);
      rect(41, y - 8, 3, 16, F);
    });
  }
  function foghorn() {
    const y = 34 + 62 * sin(a),
      r = status.includes(red) ? 27 : 13;
    poly('#926739', 22, 28, 69, y - r, 69, y + r);
    poly(C, 22, 28, 69, y - r * 0.55, 69, y + r * 0.55);
    dot(20, 29, 9, C);
    rect(15, 22, 11, 15, D);
    poly(F, 7, 21, 20, 10, 33, 21);
    poly(D, 14, 35, 26, 35, 37, 110, 4, 110);
    times(3, (i) =>
      poly(
        F,
        13 - i * 3,
        40 + i * 22,
        27 + i * 3,
        35 + i * 22,
        29 + i * 3,
        48 + i * 22,
        11 - i * 3,
        53 + i * 22,
      ),
    );
    rect(7, 34, 26, 4, K);
    times(3, (j) =>
      times(45, (x) => rect(x, 96 + j * 10 + 6 * cos(x / 8 + a * 2 + j), 1, 30, [E, blue, E][j])),
    );
    rows((i, y) => {
      rect(45, y - 12, 83, 25, B);
      rect(45, y - 11, 4, 22, abs(y - 34 - 62 * sin(a)) < 14 ? C : E);
      tx(names[i], 69, y - 5, 13, D, 41, 'Serif');
      rect(110, y - 10, 13, 11, status[i]);
      history[i].forEach((c, j) => rect(47 + j * 5.6, y + 4, 4, 6, c));
    });
  }
  function columnCounts(i, x, y, spacing) {
    const state = activity(i);
    if (state.mode === 'offline') {
      const label = state.offLabel.split(' ');
      tx(label[0], x, y + 5, 11, grey, 39);
      tx(label[1], x, y + 19, 10, grey, 39);
    } else
      agents[i].forEach((v, j) =>
        tx(v, x - 10 + 20 * (j % 2), y + spacing * (j >> 1), 18, [blue, gold, mint, red][j], 19),
      );
  }

  function liftoff() {
    times(3, (i) => {
      const x = 21 + 43 * i,
        z = a * 2 + i;
      const { mode, running, unread, color } = activity(i);
      const flight = mode === 'work',
        ask = mode === 'ask';
      const y = flight ? 40 - min(running, 4) + 3 * sin(z) : ask ? 42 + 5 * sin(z) : 49;
      rect(x - 20, 0, 40, 128, i === 1 ? E : B);
      tx(hosts[i], x, 9, 12, F, 38, 'Sans Mono');
      if (mode === 'rest' || mode === 'error') {
        // A venting launch pad stays alive even when all crews are idle.
        for (const s of [-1, 1])
          oval(x + s * (11 + 4 * cos(z)), 58 + 3 * sin(z), 5, 4, mode === 'error' ? red : D);
      }
      if (mode !== 'offline')
        at(x, y, ask ? 0.18 * sin(z) : 0, () => {
          if (flight) {
            const h = 21 + 4 * sin(3 * z) + min(3, running);
            poly(C, -8, 10, 0, h, 8, 10);
            poly(gold, -4, 10, 0, h - 4, 4, 10);
          }
          poly(mode === 'error' ? red : C, -16, 16, -14, 5, 0, -6, 14, 5, 16, 16, 0, 10);
          poly(F, -9, 10, -9, -5, 0, -17, 9, -5, 9, 10);
          poly(C, -8, -6, 0, -17, 8, -6);
          dot(0, 0, 8, B);
          if (ask || mode === 'error') tx(ask ? '?' : '!', 0, 0, 15, color);
          else dot(0, 0, 5, flight ? D : unread ? mint : E);
        });
      else path(grey, 5, x, 61, x + 4 * sin(z), 27);
      rect(x - 17, 65, 34, 3, color);
      columnCounts(i, x, 82, 27);
    });
  }
  function regalia() {
    for (let i = -5; i <= 5; i++) {
      const p = 0.5 + 0.5 * cos(a);
      at(64, 85, i * (0.11 + 0.17 * p), () => {
        const h = 46 + 7 * p + 3 * cos(i * 0.9 + a * 2);
        path(E, 3, 0, 0, 0, -h);
        oval(0, 10 - h, 8, 21, i % 2 ? E : C);
        oval(0, 4 - h, 6, 9, abs(i) < min(6, 1 + (data.count || 0)) ? gold : D);
        oval(0, 5 - h, 4, 6, B);
        dot(0, 3 - h, 2, blue);
      });
    }
    at(64, 79, 0.14 * sin(2 * a), () => {
      oval(0, 1, 13, 14, B);
      oval(0, 1, 10, 12, blue);
      path(blue, 10, 0, -4, -20);
      poly(gold, 1, -24, 14, -19, 1, -16);
      dot(-3, -21, 8, blue);
      dot(-1, -23, 2, K);
      times(3, (j) => path(F, 2, -4, -27, -10 + 5 * j, -34));
    });
  }
  function slipware() {
    tx(host(), 94, 9, 12, D, 65, 'Serif');
    oval(32, 119, 32, 7, D);
    oval(32, 116, 29, 5, F);
    const r = [20, ...load.map((v) => 10 + v * 0.19), 15];
    times(104, (j) => {
      const u = j / 20 + 0.4,
        i = Math.floor(u),
        w = r[i] + (r[i + 1] - r[i]) * (0.5 - 0.5 * cos(PI * (u - i))) + 2 * sin(a * 2 + j * 0.08),
        y = j + 12;
      rect(32 - w, y, 2 * w, 1, C);
      rect(32 - w, y, w * 0.27, 1, F);
      times(2, (l) => {
        let b = a * 2 + l * PI + j * 0.08;
        if (cos(b) > 0) rect(32 + w * 0.78 * sin(b) - 3, y, 6, 1, E);
      });
    });
    times(5, (i) => {
      let y = 27 + i * 20;
      for (let x = -28; x <= 28; x++) {
        let k = y + 3 * sin(a * 2 + x / 7);
        if (abs(x) < r[i + 1] - 2) rect(32 + x, k, 1, 5, load[i] >= 90 ? '#b21832' : D);
      }
      tx(metrics[i], 79, y, 11, D, 31, 'Serif');
      tx(value(i), 113, y, 17, load[i] >= 90 ? '#ae1530' : D, 30);
    });
    oval(32, 12, 22, 6, C);
    oval(32, 12, 18, 3, F);
  }
  function bascules() {
    period(9);
    dot(65, 36, 16, F);
    times(2, (i) => {
      at(
        i ? 128 : 0,
        53,
        (i ? 1 : -1) * (0.06 + 0.047 * min(11, abs(pr[0] - pr[1]))) * (0.5 + 0.5 * cos(a)),
        () => {
          g.scale(i ? -1 : 1, 1);
          rect(0, -4, 63, 8, i ? D : C);
          times(4, (j) => path(i ? D : C, 3, j * 15, -4, 7 + j * 15, -14, 15 + j * 15, -4));
        },
      );
    });
    at(64 + 174 * (t - 0.5), 60 + 2 * sin(3 * a), 0, () => {
      rect(-7, -12, 14, 8, W);
      rect(-5, -17, 5, 5, F);
      poly(F, -17, -5, 18, -5, 12, 3, -12, 3);
    });
    times(128, (x) => rect(x, 64 + 2 * sin(2 * a + x / 6), 1, 6, E));
    times(2, (i) => gh(i, 32 + 64 * i, 98, 28));
  }
  function spincycle() {
    times(3, (i) => {
      const y = 21 + 43 * i,
        x = i === 1 ? 106 : 22,
        u = i === 1 ? 4 : 47,
        z = a + i;
      const { mode, running, unread, color, offLabel } = activity(i);
      rect(u, y - 18, 77, 36, E);
      tx(hosts[i], u + 26, y - 9, 14, F, 50);
      dot(u + 65, y - 9, 5, color);
      if (mode === 'offline') tx(offLabel, u + 38, y + 8, 11, F, 74);
      else counts(i, u + 10, y + 8, 19, 16);
      dot(x, y, 20, F);
      dot(x, y, 17, B);
      if (mode === 'rest') {
        // Folded laundry and a lid opening on its hinge.
        times(3, (j) => rect(x - 11 + j, y + 7 - j * 5, 22 - 2 * j, 4, [C, D, unread ? mint : F][j]));
        oval(x, y - 8, 12, 2 + 1.6 * cos(2 * z), D);
        return;
      }
      if (mode === 'offline') {
        path(grey, 4, x - 10, y + 10 + 3 * sin(z), x + 10, y - 10 - 3 * sin(z));
        return;
      }
      at(
        x,
        y,
        mode === 'work'
          ? a * (2 + min(running, 3)) + i
          : mode === 'ask'
            ? 0.85 * cos(2 * z)
            : 0.2 * sin(2 * z),
        () => {
          times(3, (j) =>
            at(0, 0, (j * T) / 3, () => {
              oval(0, -9, 9, 6, [C, D, mint][j]);
              oval(3, -10, 4, 2, W);
            }),
          );
        },
      );
      const alert = mode !== 'work';
      dot(x, y, alert ? 10 : 4, alert ? B : E);
      if (alert) tx(mode === 'ask' ? '?' : '!', x, y, 18, color);
    });
  }
  function newton() {
    tx(host(), 64, 9, 13, F, 117, 'Sans Mono');
    lanes((i, x) => {
      const v = load[i],
        c = v >= 90 ? red : [C, D, F, mint][i],
        r = 4 + v * 0.04;
      const u = sin(2 * a + i * 0.25) * (0.21 + 0.001 * v),
        h = 19 + v * 0.45;
      dot(22 + i * 19.5, 22, 3, c);
      at(22 + i * 19.5, 22, u, () => {
        path(c, 2, 0, 0, 0, h);
        dot(0, h, r, c);
        dot(-2, h - 3, 2, W);
      });
      tx(value(i), x, 98, 17, c, 23);
      tx(metrics[i], x, 117, 10, W, 22);
    });
  }
  function makiexpress() {
    period(10);
    times(2, (i) => {
      let y = 28 + 84 * i;
      tx(i ? 'ВЛИТО' : 'СОЗДАНО', 32, y, 13, i ? D : C, 60);
      tx(pr[i], 80, y, 25, W, 35);
      tx(diff(i), 112, y, 17, sign(i), 27);
    });
    rect(0, 75, 128, 12, E);
    times(9, (i) => dot(i * 16 + 16 * ((t * 9) % 1), 81, 4, F));
    times(4, (i) => {
      const x = ((i * 48 + t * 192) % 192) - 26,
        y = 67 + 2 * cos(4 * a + (i * PI) / 2);
      oval(x, y + 3, 23, 6, F);
      oval(x, y, 21, 5, E);
      if (i < round((4 * pr[0]) / max(1, pr[0] + pr[1]))) {
        oval(x, y - 7, 16, 9, W);
        at(x, y - 13, 0.16 * sin(4 * a), () => {
          oval(0, 0, 19, 7, C);
          times(3, (j) => path(F, 2, -11 + j * 8, 4, -6 + j * 8, -4));
        });
      } else {
        rect(x - 13, y - 17, 26, 17, K);
        oval(x, y - 17, 13, 8, K);
        oval(x, y - 17, 10, 6, W);
        oval(x, y - 17, 6, 4, D);
        rect(x - 10, y - 9, 3, 7, E);
      }
    });
  }
  function alpinepost() {
    dot(88, 74, 19, F);
    times(4, (i) => {
      let x = i * 41,
        y = 58 + 18 * (i % 2);
      poly(E, x - 48, 123, x, y, x + 42, 123);
      poly(F, x - 17, y + 23, x, y, x + 16, y + 25, x + 2, y + 15, x - 5, y + 22);
    });
    path(D, 2, -1, 85, 129, 53);
    const x = 64 + (47 - pressure * 14) * sin(a),
      y = 69 - (x - 64) * 0.25;
    at(x, y, 0.15 * sin(a + 0.7), () => {
      dot(0, 0, 4, D);
      path(D, 3, 0, 0, 0, 9);
      rect(-18, 8, 36, 26, C);
      rect(-12, 27, 24, 2, F);
      rect(-20, 8, 40, 4, D);
      rect(-16, 13, 32, 12, D);
      times(3, (i) => rect(-14 + 10 * i, 14, 8, 9, F));
      rect(-16, 32, 32, 4, D);
    });
    times(5, (i) => {
      let x = [4, 18, 29, 111, 125][i],
        y = 84 + (i % 3) * 12;
      poly(D, x - 16, 128, x, y, x + 16, 128);
    });
  }
  function votive() {
    tx(host(), 64, 9, 13, D, 116, 'Serif');
    lanes((i, x) => {
      const v = load[i],
        y = 89 - v * 0.39,
        b = sin(2 * a + i * 0.6) * 8,
        h = 22 + 6 * sin(3 * a + i),
        c = v >= 90 ? red : C;
      oval(x, 91, 11, 2, E);
      rect(x - 8, y, 16, 92 - y, E);
      rect(x - 8, y, 11, 92 - y, c);
      rect(x - 6, y, 3, 92 - y, D);
      oval(x, y, 8, 3, W);
      path(K, 2, x, y, x, y - 6);
      oval(x + 4, y + 4, 2, 6, D);
      g.fillStyle = c;
      g.beginPath();
      g.moveTo(x, y - 5);
      g.bezierCurveTo(x - 17, y - 9, x + b, y - 19, x + b, y - h - 5);
      g.bezierCurveTo(x + b, y - 16, x + 18, y - 11, x, y - 5);
      g.fill();
      oval(x, y - 11, 4, 6, W);
      tx(value(i), x, 103, 16, pci(i), 21, 'Serif');
      tx(metrics[i], x, 120, 10, D, 22);
    });
  }
  function papertwins() {
    period(10);
    times(2, (i) => {
      const c = i ? D : C,
        y = 41 + 55 * i;
      tx(i ? 'ВЛИТО' : 'СОЗДАНО', i ? 94 : 33, y - 16, 11, W, 61, 'Serif');
      tx(pr[i], i ? 83 : 20, y + 6, 25, c, 38, 'Serif');
      tx(diff(i), i ? 112 : 50, y + 7, 15, sign(i), 26);
      at(i ? 31 : 95, y + 4 * sin(2 * a + i) - Math.sign(delta[i]) * 2, 0, () => {
        const r = 0.8 + min(pr[i], 28) / 140;
        g.scale(i ? -r : r, r);
        let h = 18 * cos(2 * a + i);
        poly(E, -6, 5, -12, -h, 11, 1);
        poly(c, -31, -4, -20, -10, -7, 4, 29, -5, 9, 10, -8, 8, -20, -6);
        poly(F, -20, -10, -12, 7, -6, 5);
        poly(c, -8, 4, 19, -h, 12, 7);
        poly(W, -8, 4, 19, -h, 1, 6);
      });
    });
    path(E, 1, 5, 68, 123, 68);
  }
  // Artwork bounds exclude the native captions. Portrait scenes use the side
  // of the panel, landscape scenes share a strip above or below the readout.
  function panel() {
    const {bounds:[x,y,w,h] = [0,0,128,64], face, reverse, repeat, cropTop} = scene;
    const portrait = w <= h || repeat;
    function picture(left, top, width, height) {
      if (scene.illustrated) {
        object(left + 4, top + height / 2, width - 8, height - 14, data.stale ? grey : C, 2 * a, pressure);
        return;
      }
      g.save();
      g.beginPath();
      g.rect(left, top, width, height);
      g.clip();
      const copies = repeat ? max(1, round(height / width)) : 1;
      for (let i = 0; i < copies; i++) {
        g.save();
        g.translate(left, top + (height * i) / copies);
        const kx = width / w,
          ky = height / h / copies;
        if (portrait && ky < kx * 0.78 && (cropTop || repeat)) {
          const dh = (h * ky) / kx;
          g.scale(kx, kx);
          g.translate(-x, -y - (cropTop ? 0 : (h - dh) / 2));
        } else {
          g.scale(kx, ky);
          g.translate(-x, -y);
        }
        artOnly = true;
        paint();
        artOnly = false;
        g.restore();
      }
      g.restore();
    }
    if (widget === 2) {
      if (data.clock) {
        const below = reverse,
          space = data.subtitle ? 54 : 64;
        const offset = below ? 0 : space;
        if (portrait) {
          const l = below ? 0 : 56;
          picture(0, l, 46, 72);
          tx(data.date, 87, l + 14, 12, ink, 77, face);
          tx(data.title, 87, l + 35, 13, accent, 78);
          tx(data.subtitle, 87, l + 53, 11, ink, 78);
          tx(data.clock, 64, below ? 99 : 28, 38, ink, 122, face);
        } else {
          picture(0, below ? 128 - space : 0, 128, space);
          tx(data.clock, 64, offset + 20, 37, ink, 123, face);
          tx(data.date, 64, offset + 41, 11, ink, 122);
          tx(data.title, 64, offset + 54, 12, accent, 120);
          if (data.subtitle) tx(data.subtitle, 64, offset + 67, 11, ink, 121);
        }
      } else {
        const alert = data.live
          ? light
            ? D
            : mint
          : data.urgent
            ? light
              ? '#a11c21'
              : red
            : data.warning
              ? light
                ? D
                : gold
              : accent;
        const side = portrait ? 50 : 63;
        picture(0, 0, side, 56);
        const cx = (128 + side) / 2;
        tx(data.live ? 'ОСТАЛОСЬ' : 'ДО ВСТРЕЧИ', cx, 9, 11, alert, 124 - side);
        tx(data.duration, cx, 36, data.minutes >= 60 ? 18 : 21, ink, 123 - side, face);
        rect(4, 58, 120, 4, light ? '#c1986d' : '#485064');
        rect(4, 58, 120 * pressure, 4, alert);
        tx(data.title, 64, 73, 14, ink, 120, face);
        tx(data.range, 64, 90, 13, accent, 119);
        tx(data.next ? data.next.time + ' ' + data.next.name : '', 64, 106, 11, ink, 122);
        tx(data.count ? 'Ещё ' + data.count + ' сегодня' : 'На сегодня всё', 64, 120, 10, ink);
      }
      if (data.stale) {
        dot(6, 7, 6, gold);
        tx('!', 6, 7, 10, K);
      }
      return;
    }
    const strip = [46, 47, 0, 52, 55][widget];
    const left = portrait ? 46 : 0,
      top = portrait || reverse ? 0 : strip,
      width = 128 - left,
      height = portrait ? 128 : 128 - strip;
    picture(0, portrait || !reverse ? 0 : height, portrait ? left : 128, portrait ? 128 : strip);

    function label(v, u, y, size, c = ink, span = 1) {
      tx(v, left + u * width, top + y, size, c, span * width - 3, face);
    }
    if (widget === 0) {
      if (!sites.length) label('НЕТ САЙТОВ', 0.5, height / 2, 12);
      sites.forEach((s, i) => {
        const step = height / sites.length,
          cy = (i + 0.5) * step;
        if (portrait) {
          label(s.name, 0.39, cy - 5, 13, ink, 0.74);
          dot(117, top + cy - 5, 5, status[i]);
          history[i].forEach((v, j) => rect(48 + j * 5.6, cy + 4, 4, 6, v));
        } else {
          label(s.name, 0.19, cy, 12, ink, 0.37);
          history[i].forEach((v, j) => rect(49 + j * 4.6, top + cy - 4, 3.5, 9, v));
          dot(120, top + cy, 6, status[i]);
        }
      });
    } else if (widget === 1) {
      nodes.forEach((n, i) => {
        const cy = ((i + 0.5) * height) / 3;
        if (portrait) {
          label(n.name, 0.5, cy - 10, 13, ink, 0.95);
          if (n.agents) counts(i, 57, cy + 9, 20, 16);
          else label(n.status || 'PASEO OFF', 0.5, cy + 8, 11, accent);
        } else {
          label(n.name, 0.18, cy, 13, ink, 0.34);
          if (n.agents) counts(i, 56, top + cy, 20, 16);
          else label(n.status || 'PASEO OFF', 0.67, cy, 12, accent, 0.62);
        }
      });
    } else if (widget === 3) {
      label(host(), 0.5, 10, 14, ink, 0.92);
      if (!data.metrics) {
        label(data.status || 'НЕТ ДАННЫХ', 0.5, height * 0.6, 12);
        return;
      }
      metrics.forEach((key, i) => {
        const c = load[i] >= 90 ? (light ? '#a11432' : red) : ink;
        if (portrait) {
          const cy = 30 + 21 * i;
          label(key, 0.26, cy, 11, ink, 0.52);
          label(value(i), 0.76, cy, 16, c, 0.46);
          rect(left + 2, cy + 9, (76 * load[i]) / 100, 2, c);
        } else {
          label(key, (i + 0.5) / 5, 32, 10, ink, 0.2);
          label(value(i), (i + 0.5) / 5, 51, 16, c, 0.2);
          rect(3 + i * 25, top + 66, (21 * load[i]) / 100, 4, c);
        }
      });
    } else {
      label(data.week ? 'НЕДЕЛЯ' : 'СЕГОДНЯ', 0.44, 9, 12, ink, 0.8);
      dot(left + 0.9 * width, top + 9, 4, data.stale || !data.entry ? gold : mint);
      if (!data.entry) {
        label(data.message || 'НЕТ ДАННЫХ', 0.5, height * 0.6, 12);
        return;
      }
      times(2, (i) => {
        const cx = portrait ? 0.5 : 0.25 + 0.5 * i,
          cy = portrait ? 28 + 54 * i : 25;
        label(i ? 'ВЛИТО' : 'СОЗДАНО', cx, cy, 11, ink, portrait ? 0.91 : 0.49);
        label(pr[i], cx, cy + 19, 24, ink, portrait ? 0.91 : 0.49);
        label(diff(i), cx, cy + 39, 14, light ? D : sign(i), portrait ? 0.91 : 0.49);
      });
    }
  }
}
