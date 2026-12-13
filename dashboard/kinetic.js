const { sin, cos, PI, abs, round, max, min } = Math,
  T = 2 * PI;
const W = '#fff9e6',
  K = '#101323',
  red = '#ff5265',
  gold = '#ffd454',
  mint = '#55efad',
  blue = '#60dafa',
  grey = '#98a3b6';
const schemes = {
  'Koi Patrol': '13213b ff7655 ffc650 35598a caedff',
  'Bento Shift': '261932 ff9b43 ffeab2 b779f5 503250',
  Breach: '092946 29cbc9 88e6ff 116292 ffbe68',
  Bellows: '200f1c ffb132 e85533 813539 fff0cd',
  Southpaw: '161535 ff715d 67d6ff 544298 ffe6b1',
  Foghorn: '0c2132 ffd357 fffff3 296780 e45140',
  'Lift Off': '191334 ff875a 89e4ff 4b3985 ffeaaa',
  Regalia: '091e23 10c6a5 d6f95b 12605f fff2cc',
  Slipware: 'f2dcb2 c45836 193f52 f7ba53 873b24',
  Bascules: '0a2439 ffbf49 59e2ce 27516e fa7458',
  'Snap Choir': '251638 98da34 f9d84e 993d74 623660',
  'Spin Cycle': '101444 42cbff ff9bdb 5246bc e0fbff',
  'Last Grain': '281528 ffbe52 f78743 7d3e51 fff0cd',
  Newton: '10152a 83eaff b897ff 343f64 ffe779',
  'Maki Express': '290f21 ff8567 8ed695 85364b ffe5aa',
  'Silk Drop': '151d44 ff8972 ffe9bb 38508c 72dcfa',
  'String Theory': '1e122b f4a555 93d1ff 583378 ffd8a3',
  'Alpine Post': 'ffdb92 d83b2c 133450 5487a1 fff8ec',
  Votive: '201121 ff9e44 ffe599 863044 dc5c50',
  'Paper Twins': '1b1740 ffa594 89efea 7758b2 ffe8b8',
};
const palettes = Object.fromEntries(
  Object.entries(schemes).map(([name, s]) => [name, s.split(' ').map((c) => '#' + c)]),
);
const keys = Object.keys(palettes);
const widgets = ['uptime', 'paseo', 'calendar', 'host-resources', 'github-activity'];
module.exports = { palettes, draw };
function draw(g, id, data, theme, t) {
  t %= 1;
  const index = keys.indexOf(theme),
    widget = widgets.indexOf(id);
  const [B, C, D, E, F] = palettes[theme],
    light = theme === 'Slipware' || theme === 'Alpine Post';
  const ink = light ? D : W,
    accent = light ? D : C;
  const siteColors = light
    ? { up: '#007046', down: '#b8163b', warn: '#a06000', unknown: '#646778' }
    : { up: mint, down: red, warn: gold, unknown: grey };
  const sites = id === 'uptime' ? data.rows : [];
  const nodes = id === 'paseo' ? data.rows : [];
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
  const a = T * t + (widget === index % 5 ? 0 : pressure * 0.7);
  let artOnly = false;
  const paint = [
    koipatrol,
    bentoshift,
    breach,
    bellows,
    southpaw,
    foghorn,
    liftoff,
    regalia,
    slipware,
    bascules,
    snapchoir,
    spincycle,
    lastgrain,
    newton,
    makiexpress,
    silkdrop,
    stringtheory,
    alpinepost,
    votive,
    papertwins,
  ][index];
  g.save();
  g.lineJoin = g.lineCap = 'round';
  rect(0, 0, 128, 128, B);
  // Keep each scene's native composition where its full data fits.
  const native =
    widget === index % 5 &&
    (widget === 0
      ? sites.length === 5
      : widget === 1
        ? nodes.length === 3
        : widget === 2
          ? false
          : widget === 3
            ? !!data.metrics
            : !!data.entry);
  if (native || (widget === 1 && theme === 'Bento Shift')) paint();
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
    g.font = 'bold ' + size + 'px "DejaVu ' + font + '"';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = c;
    let v = String(str ?? '');
    if (v.length > 5 && g.measureText(v).width > width * 1.35 && !/^[+–−-]?\d+$/.test(v)) {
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
  function koipatrol() {
    const y = (x) => 23 + (5 + min(4, status.filter((s) => s === red).length * 2)) * sin(2 * a - x / 18);
    times(4, (i) => rect(((i * 37 + 150 * t) % 150) - 12, 5 + i * 11, 18, 2, E));
    for (let x = 112; x >= 14; x--) {
      const h = x < 35 ? 13 : 14 - (x - 35) * 0.12 + (x > 93 ? (x - 93) * 0.4 : 0);
      rect(x, y(x) - h, 2, h * 2, x < 40 ? C : x > 94 ? D : [C, C, W, E][Math.floor((x - 40) / 9) % 4]);
    }
    oval(15, y(15), 5, 13, W);
    oval(14, y(15), 3, 10, B);
    dot(29, y(29) - 3, 7, W);
    dot(28, y(29) - 3, 4, K);
    poly(C, 46, y(46), 61, y(46) + 14, 65, y(46) + 5);
    if (artOnly) return;
    times(5, (i) => {
      let y = 53 + i * 16.5;
      tx(names[i], 17, y, 12, W, 31);
      history[i].forEach((c, j) => rect(36 + j * 5.5, y - 4, 4, 9, c));
      dot(120, y, 6, status[i]);
    });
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
  function southpaw() {
    period(10);
    times(3, (i) => rect(0, 28 + i * 15, 128, 3, E));
    for (let i = 0; i < 2; i++) {
      const s = i ? -1 : 1,
        c = i ? D : C,
        p = (1 + cos(2 * a)) / 2;
      at(
        64 + 8 * max(-1, min(1, (pr[0] - pr[1]) / 11)) * p - s * (22 + 28 * (1 - p)),
        42 + 4 * sin(2 * a + i),
        s * (1 - p) * -0.35,
        () => {
          g.scale(s, 1);
          rect(-47, -11, 33, 23, F);
          rect(-27, -15, 14, 30, c);
          rect(-20, -14, 5, 28, W);
          oval(1, -2, 21, 19, c);
          oval(-6, 10, 14, 10, c);
          path(B, 2, -11, 4, 0, 3, 5, 8);
          path(W, 4, 1, -14, 8, -12, 13, -8);
        },
      );
      gh(i, 32 + 64 * i, 98, 30);
    }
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
  function snapchoir() {
    rows((i, y) => {
      const x = i % 2 && !artOnly ? 127 : 1,
        s = i % 2 && !artOnly ? -1 : 1,
        c = i % 2 ? D : C;
      at(x, y, 0, () => {
        g.scale(s, 1);
        const p =
          (0.5 + 0.5 * sin(a * (status[i] === red ? 3 : 2) + i)) * (status[i] === red ? 0.35 : 0.26);
        at(0, 3, -p, () => {
          rect(0, -6, 40, 7, c);
          dot(39, -3, 4, c);
          dot(11, -7, 6, c);
          dot(12, -7, 4, W);
          dot(13, -7, 2, K);
          dot(38, -4, 1, K);
          times(4, (j) => poly(W, 17 + 6 * j, 0, 22 + 6 * j, 0, 19 + 6 * j, 4));
        });
        rect(0, 5, 41, 5, c);
        rect(9, 4, 30, 2, red);
      });
      const l = i % 2 ? 4 : 48;
      tx(names[i], l + 21, y - 4, 13, W, 39);
      oval(l + 66, y - 4, 8, 6, status[i]);
      history[i].forEach((c, j) =>
        poly(c, l + j * 5.5, y + 4, l + 5 + j * 5.5, y + 4, l + 2 + j * 5.5, y + 11),
      );
    });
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
  function lastgrain() {
    const p = pressure;
    at(24, 44, 0.3 * sin(a), () => {
      g.translate(-24, -44);
      g.translate(4, 0);
      g.translate(24, 44);
      g.scale(0.83, 0.94);
      g.translate(-24, -44);
      poly(E, 4, 10, 45, 10, 28, 44, 45, 79, 4, 79, 21, 44);
      poly(C, 12, 22, 37, 22, 25, 44);
      times(30, (j) => rect(23 + (j / 3) * sin(2 * a - j * 0.28), 43 + j, 4, 1, j % 6 < 3 ? F : C));
      poly(D, 6, 77, 24 + 11 * sin(2 * a), 76 - 29 * p, 43, 77);
      path(C, 4, 3, 8, 46, 8);
      path(C, 4, 3, 80, 46, 80);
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
  function silkdrop() {
    lanes((i, x) => {
      const y = 30 + 6 * sin(a * 2 + i) + (status[i] === red ? 6 : 0),
        c = status[i];
      tx(names[i], x, 8, 11, D, 24, 'Sans Mono');
      path(E, 2, x, y, x, 64);
      at(x, y, 0.23 * sin(2 * a + i + 1), () => {
        path(D, 1, -11, 0, 0, 15, 11, 0);
        oval(0, 0, 12, 10, c);
        rect(-12, 1, 24, 10, B);
        path(D, 1, -11, 0, 0, 15, 11, 0);
        oval(0, 0, 5, 10, D);
        rect(-5, 1, 10, 9, B);
        dot(0, 15, 4, c);
      });
      history[i].forEach((v, j) => rect(x - 8, 65 + j * 4, 16, 3, v));
      rect(x - 10, 121, 20, 5, c);
    });
  }
  function stringtheory() {
    times(3, (i) => {
      const x = 21 + 43 * i,
        z = 2 * a + i;
      const { mode, running, color } = activity(i);
      const rest = mode === 'rest',
        ask = mode === 'ask',
        error = mode === 'error';
      const y = rest ? 48 + 2 * sin(z) : 40 + 4 * sin(z);
      rect(x - 20, 0, 40, 65, E);
      rect(x - 19, 0, 38, 64, B);
      tx(hosts[i], x, 75, 12, F, 38, 'Sans Mono');
      columnCounts(i, x, 95, 22);
      if (mode === 'offline') {
        for (const s of [-1, 1]) path(grey, 1, x + s * 12, 0, x + s * 12 + 4 * sin(z), 30);
        return;
      }
      for (const s of [-1, 1]) {
        const wave = sin(a * (3 + min(3, running)) + i + s);
        const h = rest
          ? y + 8
          : error
            ? y - 11 + 5 * wave
            : ask && s === 1
              ? y - 21 + 9 * wave
              : y + 3 + 10 * wave;
        path(F, 1, x + s * 16, 0, x + s * 16, h);
        path(C, 5, x, y + 3, x + s * 11, y + 9, x + s * 16, h);
        dot(x + s * 16, h, 4, color);
      }
      path(F, 1, x, 0, x, y);
      rect(x - 8, y, 16, 13, color);
      dot(x, y + 5, 3, K);
      at(x, y - 8, rest ? 0.28 + 0.12 * sin(z) : 0.18 * sin(z), () => {
        rect(-12, -11, 24, 20, color);
        rect(-10, -8, 20, 11, K);
        if (ask || error) tx(ask ? '?' : '!', 0, -2, 13, color);
        else for (const s of [-1, 1]) rect(s * 5 - 2, rest ? -2 : -5, 4, rest ? 2 : 6, W);
        rect(-5, 5, 10, 2, K);
      });
      if (rest) tx('Z', x + 6, 15 + 4 * sin(z), 14, D);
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
    const [x, y, w, h] = [
      [0, 0, 128, 45],
      [0, 0, 44, 128],
      [0, 0, 128, 71],
      [40, 18, 60, 110],
      [0, 17, 128, 51],
      [0, 0, 45, 128],
      [0, 14, 128, 54],
      [0, 12, 128, 83],
      [0, 4, 65, 123],
      [0, 15, 128, 57],
      [0, 0, 45, 128],
      [1, 1, 42, 41],
      [0, 3, 56, 81],
      [0, 16, 128, 73],
      [0, 39, 128, 50],
      [0, 14, 128, 50],
      [0, 0, 128, 66],
      [0, 51, 128, 77],
      [0, 14, 128, 81],
      [64, 17, 64, 50],
    ][index];
    const portrait = w <= h || index === 19 || index === 11,
      reverse = [4, 6, 9, 13, 16, 17, 18].includes(index);
    const face = [2, 7, 8, 12, 18, 19].includes(index) ? 'Serif' : index % 3 ? 'Sans' : 'Sans Mono';
    function picture(left, top, width, height) {
      g.save();
      g.beginPath();
      g.rect(left, top, width, height);
      g.clip();
      const copies = index === 11 || index === 19 ? max(1, round(height / width)) : 1;
      for (let i = 0; i < copies; i++) {
        g.save();
        g.translate(left, top + (height * i) / copies);
        const kx = width / w,
          ky = height / h / copies;
        if (portrait && ky < kx * 0.78 && [1, 10, 11, 19].includes(index)) {
          const dh = (h * ky) / kx;
          g.scale(kx, kx);
          g.translate(-x, -y - (index === 1 || index === 10 ? 0 : (h - dh) / 2));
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
        tx(data.minutes, cx, 31, 31, ink, 123 - side, face);
        tx('МИН', cx, 50, 10, alert);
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
