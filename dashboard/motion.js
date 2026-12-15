const {calendarDuration} = require('./duration');
const kinetic = require('./kinetic');
const { PI, sin, cos, floor, round, sqrt, abs, pow, min, max } = Math,
  T = 2 * PI;
const names = [
  'Orbital',
  'Night Shift',
  'Lava Lab',
  'Sonar',
  'Outrun',
  'Deep Sea',
  'Matrix Rain',
  'Pocket Garden',
  'Sakura',
  'Warhammer Gothic',
];
module.exports = { supports: (theme) => names.includes(theme) || Object.hasOwn(kinetic.palettes,theme), draw };
function draw(g, id, data, theme, colors, t, layer) {
  if (Object.hasOwn(kinetic.palettes,theme)) return kinetic.draw(g,id,data,theme,t);
  const [bg, ink, muted, track, blue, green, red, gold, pink] = colors,
    a = t * T;
  let seed = 827665 + names.indexOf(theme);
  const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const scenes = {
    Orbital: orbital,
    'Night Shift': night,
    'Lava Lab': lava,
    Sonar: sonar,
    Outrun: outrun,
    'Deep Sea': sea,
    'Matrix Rain': matrix,
    'Pocket Garden': garden,
    Sakura: sakura,
    'Warhammer Gothic': gothic,
  };
  if (!layer) rect(0, 0, 128, 128, bg);
  const complete = scenes[theme]();
  if (!complete)
    rect(0, 0, 128, 128, bg + (theme === 'Outrun' || theme === 'Warhammer Gothic' ? 'bd' : '99'));
  else if (data.stale) text('!', 119, 10, 13, gold);
  return complete;
  function period() {
    return data.week ? '7 ДНЕЙ' : 'СЕГОДНЯ';
  }
  function stat(i, x, y, dy, c, size) {
    const e = data.entry,
      v = i ? e.merged : e.created,
      d = v - (i ? e.previousMerged : e.previousCreated);
    text(v, x, y, size, c, 42);
    text((d > 0 ? '+' : '') + d, x, dy, 11, d > 0 ? green : d < 0 ? gold : muted, 42);
  }
  function metric(key, v) {
    return v === null ? '—' : v + (key.endsWith('TEMP') ? '°' : '%');
  }

  function rect(x, y, w, h, c) {
    g.fillStyle = c;
    g.fillRect(round(x), round(y), round(w), round(h));
  }
  function grad(y, h, stops) {
    const p = g.createLinearGradient(0, y, 0, y + h);
    stops.forEach((s, i) => p.addColorStop(i / (stops.length - 1), s));
    return p;
  }
  function glow(x, y, r, c) {
    const p = g.createRadialGradient(x, y, 0, x, y, r);
    p.addColorStop(0, c);
    p.addColorStop(1, c.slice(0, 7) + '00');
    rect(x - r, y - r, 2 * r, 2 * r, p);
  }
  function disk(x, y, r, c, w = 0, start = 0, end = T) {
    g.beginPath();
    g.arc(x, y, r, start, end);
    if (w) {
      g.lineWidth = w;
      g.strokeStyle = c;
      g.stroke();
    } else {
      g.fillStyle = c;
      g.fill();
    }
  }
  function line(x, y, X, Y, c, w = 1) {
    g.strokeStyle = c;
    g.lineWidth = w;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(X, Y);
    g.stroke();
  }
  function text(v, x, y, s, c = ink, w = 124, font = 'Sans', align = 'center') {
    g.font = 'bold ' + s + 'px "DejaVu ' + font + '"';
    g.textAlign = align;
    g.textBaseline = 'middle';
    g.fillStyle = c;
    g.fillText(String(v), x, y, w);
  }
  function sprite(x, y, rows, colors, flip = false, scale = 1) {
    rows.forEach((row, j) =>
      [...row].forEach((v, i) => {
        if (colors[v])
          rect(x + (flip ? row.length - 1 - i : i) * scale, y + j * scale, scale, scale, colors[v]);
      }),
    );
  }
  function plus(x, y, c, size = 1) {
    rect(x - size, y, 2 * size + 1, 1, c);
    rect(x, y - size, 1, 2 * size + 1, c);
  }
  function stars(n, h = 128, speed = 0) {
    for (let i = 0; i < n; i++) {
      const layer = i % 3,
        x = (rnd() * 128 + 128 * layer * t * speed) % 128,
        y = rnd() * h;
      const p = 0.5 + 0.5 * cos(rnd() * T + (1 + (i % 3)) * a);
      g.globalAlpha = 0.18 + 0.69 * p;
      if (i % 13 === 0 && p > 0.8) plus(x, y, ink);
      else rect(x, y, 1, 1, layer === 2 ? ink : muted);
    }
    g.globalAlpha = 1;
  }
  function orbital() {
    rect(0, 0, 128, 128, grad(0, 128, ['#0d0b32', bg, '#060a21']));
    glow(10, 21, 60, '#4e38a695');
    glow(116, 109, 66, '#0060a877');
    for (let i = 0; i < 116; i++) {
      const b = rnd() * T,
        depth = i % 3,
        r = 6 + 89 * pow((rnd() + t * (depth + 1)) % 1, 2);
      const x = 64 + cos(b) * r,
        y = 63 + sin(b) * r;
      g.globalAlpha = (0.28 + (0.65 * r) / 96) * min(1, (r - 6) / 26);
      line(
        x,
        y,
        x + cos(b) * (r / 35 + 0.35),
        y + sin(b) * (r / 35 + 0.35),
        [muted, pink, blue][depth],
        depth === 2 ? 1.5 : 1,
      );
    }
    g.globalAlpha = 1;
    stars(29);
    const meteor = ((t + 0.12) % 1) * 4.5;
    for (let j = 25; j >= 0; j--) {
      g.globalAlpha = 1 - j / 26;
      rect(150 - 205 * meteor + j, 5 + 46 * meteor - j * 0.23, 2, 1, ink);
    }
    g.globalAlpha = 1;
    if (!data.clock) return false;
    disk(64, 63, 46, '#070d24');
    disk(64, 63, 46, '#433e86', 1.3);
    for (let i = 0; i < 60; i++) {
      const b = (i * T) / 60,
        r = i % 5 ? 42 : 40;
      line(
        64 + r * cos(b),
        63 + r * sin(b),
        64 + 43 * cos(b),
        63 + 43 * sin(b),
        i % 5 ? '#424979' : blue,
        i % 5 ? 1 : 2,
      );
    }
    disk(64, 63, 46, blue, 2, -PI / 2, -PI / 2 + (T * Number(data.clock.split(':')[1])) / 60);
    for (let k = 0; k < 2; k++) {
      const b = k ? -a * 2 + 0.4 : a + 3,
        r = k ? 54 : 46,
        x = 64 + r * cos(b),
        y = 63 + r * sin(b),
        c = k ? pink : blue;
      disk(64, 63, r, k ? '#b381ff42' : '#a6eeff67', 1, b - 1, b);
      glow(x, y, 10, c + '8e');
      disk(x, y, k ? 2.5 : 4, c);
      disk(x - 1, y - 1, 1.5, ink);
    }
    text(data.date.toUpperCase(), 64, 42, 10, pink, 62);
    text(data.clock, 64, 63, 25, ink, 79);
    text(data.title, 64, 84, 9, blue, 68);
    if (data.subtitle) text(data.subtitle, 64, 120, 9, ink, 118);
    return true;
  }
  function night() {
    rect(0, 0, 128, 128, grad(0, 115, ['#080d2c', '#241c59', '#914476', '#f79161']));
    stars(48, 65);
    rect(0, 4, 128, 34, '#080d2c66');
    glow(109, 16, 24, '#ffb35557');
    disk(109, 16, 9, gold);
    disk(105, 13, 8, '#111038');
    const x = ((t * 166 + 8) % 166) - 20;
    sprite(x, 19, ['....b.....', '....bb..b.', 'bbbbbbbbbb', '....bb....', '....b.....'], { b: '#91a3dd' });
    rect(x + 9, 21, 1, 1, '#ffbb81');
    for (let i = 0; i < 17; i++) {
      const h = 10 + rnd() * 32;
      rect(i * 8, 111 - h, 8, h, '#342955');
      for (let j = 0; j < h - 4; j += 4) rect(i * 8 + 1, 109 - j, 5, 1, rnd() > 0.5 ? '#925581' : '#402959');
    }
    if (data.entry) {
      rect(30, 4, 68, 14, '#110f36');
      text(period(), 64, 11, 11, ink);
      for (let i = 0; i < 2; i++) {
        const X = 33 + 62 * i,
          c = i ? pink : blue,
          y =
            56 -
            round(
              (9 * (i ? data.entry.merged : data.entry.created)) /
                max(1, data.entry.created, data.entry.merged),
            );
        rect(X - 30, 25, 60, 13, '#160f3adc');
        text(i ? 'ВЛИТО' : 'СОЗДАНО', X, 31, 10, c, 57);
        rect(X - 23, y, 46, 111 - y, '#0e1336');
        rect(X - 18, y - 4, 36, 4, track);
        rect(X + 10, y - 9, 1, 6, muted);
        glow(X + 10, y - 9, 4, '#ff634a88');
        rect(X + 10, y - 9, 2, 1, red);
        for (let j = 0; j < 10; j++)
          for (let k = 0; k < 8; k++) {
            const Y = 106 - j * 6;
            if (Y < y + 2) break;
            const on = cos(a + rnd() * T) > -0.22;
            rect(X - 19 + k * 5, Y, 3, 3, on ? (k % 4 === 0 && j % 3 === 0 ? gold : c) : '#302655');
          }
        rect(X - 21, 59, 42, 35, bg);
        stat(i, X, 71, 87, c, 22);
      }
    }
    rect(0, 111, 128, 17, '#070b1f');
    for (let i = 0; i < 12; i++) rect(i * 12, 119, 6, 1, '#394064');
    for (let i = 0; i < 4; i++) {
      const X = (i % 2 ? 1 - t : t) * (i < 2 ? 154 : 308) + i * 39;
      sprite(
        (X % 154) - 12,
        i % 2 ? 121 : 112,
        ['...aaaa...', '..abbaaa..', '.aaaaaaaa.', 'raaaaaaaww', '..k....k..'],
        { a: [pink, '#ded4ff', gold, blue][i], b: bg, r: red, w: ink, k: '#535980' },
        !!(i % 2),
      );
    }
    return !!data.entry;
  }
  function lava() {
    rect(0, 0, 128, 128, grad(0, 128, ['#1d1036', '#2d1143', '#170825']));
    if (!data.metrics) {
      for (let i = 0; i < 32; i++)
        disk(
          rnd() * 128,
          128 - 128 * ((rnd() + t * (1 + (i % 3))) % 1),
          1 + 3 * rnd(),
          i % 2 ? pink : blue,
          1,
        );
      return false;
    }
    text(data.name, 64, 11, 12, ink, 62);
    rect(6, 10, 26, 1, track);
    rect(96, 10, 26, 1, track);
    data.metrics.forEach(([key, v], i) => {
      const x = 16 + i * 24,
        c = v === null ? muted : v >= 90 ? red : [blue, green, gold, pink, ink][i],
        s = 102 - (64 * min(100, max(0, v))) / 100;
      text(key, x, 26, 8, muted, 21);
      glow(x, 92, 19, c + '47');
      rect(x - 10, 32, 20, 3, '#8961ac');
      rect(x - 9, 33, 18, 1, ink);
      g.save();
      g.beginPath();
      g.roundRect(x - 9, 36, 18, 68, [1, 1, 9, 9]);
      g.clip();
      rect(x - 9, 36, 18, 68, '#482266');
      if (v > 0) {
        for (let j = -9; j <= 9; j++) {
          const y = round(s + 1.5 * sin(j * 0.33 + i + a * 3));
          rect(x + j, y, 1, 70, c);
          rect(x + j, y, 1, 2, ink);
        }
        for (let k = 0; k < 2 + floor(min(100, v) * 0.14); k++) {
          const p = (rnd() + t * (2 + floor(rnd() * 3) + floor(v / 30))) % 1;
          const X = x + (rnd() - 0.5) * 10 + sin(p * 10 + i) * 1.5,
            Y = 101 - (101 - s) * p;
          disk(X, Y, 1.1 + (k % 2) * 0.5, k % 2 ? '#ffffffb0' : '#28124499', 0.9);
        }
      }
      for (let j = 0; j < 10; j++) rect(x - 9, 38 + 6 * j, 3, 1, '#170826ad');
      rect(x + 5, 37, 2, 59, '#ffffff4d');
      g.restore();
      if (v > 0)
        for (let j = 0; j < 3; j++) {
          const p = (t * 4 + j * 0.34 + i * 0.29) % 1;
          g.globalAlpha = (1 - p) * 0.85;
          rect(x - 5 + j * 5, s - 1 - p * min(s - 35, 12), 2, 2, c);
        }
      g.globalAlpha = 1;
      text(metric(key, v), x, 117, 10, c, 21);
    });
    return true;
  }
  function sonar() {
    rect(0, 0, 128, 128, bg);
    const cx = 64,
      cy = 56,
      R = 51,
      b = a * 2 - PI / 2;
    glow(cx, cy, 57, '#0a594b99');
    for (let i = 1; i <= 4; i++) disk(cx, cy, 12 * i, '#1c5a51', 1);
    for (let i = 0; i < 8; i++)
      line(cx, cy, cx + cos((i * PI) / 4) * R, cy + sin((i * PI) / 4) * R, '#185148');
    for (let i = 0; i < 60; i++) {
      const q = (i * T) / 60;
      line(
        cx + cos(q) * 51,
        cy + sin(q) * 51,
        cx + cos(q) * (i % 5 ? 53 : 55),
        cy + sin(q) * (i % 5 ? 53 : 55),
        i % 5 ? track : muted,
      );
    }
    for (let i = 0; i < 44; i++) {
      g.globalAlpha = 0.43 * (1 - i / 44);
      const q = b - i * 0.033;
      g.beginPath();
      g.moveTo(cx, cy);
      g.arc(cx, cy, 50, q - 0.04, q);
      g.fillStyle = green;
      g.fill();
    }
    g.globalAlpha = 1;
    line(cx, cy, cx + cos(b) * 50, cy + sin(b) * 50, green, 1.6);
    if (id !== 'paseo') return false;
    const totals = [0, 0, 0, 0],
      colors = [blue, gold, pink, red];
    data.rows.forEach(({ agents, name, status }, n) => {
      const total = agents?.reduce((a, b) => a + b, 0);
      const x = [29, 99, 64][n],
        y = [65, 65, 91][n];
      rect(x - 20, y - 6, 40, 12, bg);
      text(name + ' ' + (total ?? '–'), x, y, 9, agents ? ink : red, 39);
      if (!agents) {
        text(status || 'OFF', x, y + 11, 8, muted, 40);
        return;
      }
      // Preserve the per-host breakdown even when the dots would overlap.
      const capacity = n === 2 ? 3 : 9;
      let k = 0;
      agents.forEach((count, i) => {
        totals[i] += count;
        if (total > capacity) {
          const y = n === 2 ? 79 : 49;
          rect(x - 23 + i * 12, y - 5, 12, 10, bg);
          text(count, x - 17 + i * 12, y, 9, colors[i], 11);
          return;
        }
        for (let j = 0; j < count; j++, k++) {
          const x = [33, 95, 64][n] + ((k % 3) - 1) * 9,
            y = [50, 50, 78][n] - floor(k / 3) * 8;
          const p = ((b - Math.atan2(y - cy, x - cx)) / T + 5) % 1,
            c = colors[i];
          glow(x, y, 7, c + '77');
          disk(x, y, 2.4, c);
          if (p < 0.25) {
            g.globalAlpha = 1 - p * 4;
            disk(x, y, 3 + p * 36, c, 1);
            g.globalAlpha = 1;
          }
        }
      });
    });
    disk(cx, cy, 14, bg);
    disk(cx, cy, 14, green, 1);
    text(
      totals.reduce((a, b) => a + b, 0),
      cx,
      cy,
      14,
      ink,
      25,
    );
    rect(0, 111, 128, 17, '#062b31');
    for (const [i, c] of [blue, gold, pink, red].entries()) {
      text(['▶', '?', '●', '!'][i], 9 + 32 * i, 119, 11, c);
      text(totals[i], 22 + 32 * i, 119, 12, ink, 19);
    }
    return true;
  }
  function outrun() {
    if (layer === 'text') { labels(); return true; }
    if (layer === 'car') { car(); return true; }
    rect(0, 0, 128, 128, grad(0, 86, ['#190d40', '#802678', '#ff537d']));
    if (layer === 'sky') { road(); return true; }
    if (layer === 'sun') g.clearRect(0,0,128,128);
    else stars(45,34);
    glow(64, 52, 55, '#ff5a5780');
    for (let j = 0; j < 59; j++) {
      const w = sqrt(max(0, 29 ** 2 - (j - 29) ** 2));
      if (j < 26 || j % 6 < 4)
        rect(
          64 - w,
          j + 9,
          2 * w,
          1,
          j < 12 ? '#fff272' : j < 24 ? '#ffbc42' : j < 40 ? '#ff7742' : '#ff396b',
        );
    }
    if (layer === 'sun') return true;
    for (let l = 0; l < 2; l++)
      for (let x = 0; x < 128; x++) {
        const z = T * (x / 128 + t * (1 + l)),
          h = (8 + sin(3 * z) * 4 + cos(6 * z) * 3 + sin(z * 14) * 2) * (0.3 + abs(x - 64) / 54);
        const y = round(84 - h - l * 3);
        rect(x, y, 1, 26, l ? '#251442' : '#682375');
        rect(x, y, 1, 1, l ? '#b74eba' : '#ed77c1');
      }
    road();
    function road() {
      rect(0, 84, 128, 44, '#170f39');
      for (let i = -11; i < 12; i++) line(64 + i * 6, 84, 64 + i * 32, 128, '#933290', 1);
    }
    for (let i = 0; i < 8; i++) {
      const p = (t * 2 + i / 8) % 1;
      rect(0, 84 + pow(p, 2) * 45, 128, p > 0.8 ? 2 : 1, p > 0.8 ? pink : '#b436a3');
    }
    rect(0, 83, 128, 2, blue);
    labels();
    car();
    return !!data.clock;
  }
  function labels() {
    if (data.clock) {
      rect(7, 33, 114, 31, '#1b0d38ee');
      text(data.clock, 64, 51, 32, '#c3227b', 108);
      text(data.clock, 64, 49, 32, '#fff6ce', 108);
      rect(25, 65, 78, 14, '#1c103c');
      text(data.date.toUpperCase(), 64, 72, 10, blue, 76);
      rect(6, 4, 116, 24, bg + 'ed');
      text(data.title, 64, 11, 10, ink, 112);
      if (data.subtitle) text(data.subtitle, 64, 22, 9, blue, 112);
    }
  }
  function car() {
    const dx = round(64 + sin(a) * 9);
    glow(dx, 112, 21, '#ff278d8f');
    sprite(
      dx - 20,
      99,
      [
        '......pppppppppp....',
        '.....pbbbbbbbbbbp...',
        '...pppccccccccccpp..',
        '..pbbbbbbbbbbbbbbbp.',
        '.pprrrrbbwwbbrrrrpp.',
        '.pbbbbbbbbbbbbbbbbp.',
        '..kkkk........kkkk..',
      ],
      { p: pink, c: blue, b: '#190c36', r: '#ff234d', w: ink, k: '#050823' },
      false,
      2,
    );
  }
  function sea() {
    rect(0, 0, 128, 128, grad(0, 128, ['#09638a', '#003a56', '#041832']));
    for (let j = 0; j < 4; j++) {
      const x = j * 44 + sin(a + j) * 12;
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x + 14, 0);
      g.lineTo(x - 25 + sin(a * 2) * 8, 105);
      g.lineTo(x - 56, 105);
      g.fillStyle = grad(0, 110, ['#72fbff30', '#50d6ff00']);
      g.fill();
    }
    for (let x = 0; x < 128; x++) rect(x, 3 + sin(x * 0.14 + a * 3) * 1.5, 1, 1, '#73f4e3');
    for (let i = 0; i < 19; i++) {
      const y = 114 - ((t * (1 + (i % 2)) + rnd()) % 1) * 112,
        x = rnd() * 128 + 3 * sin(y / 12 + i);
      disk(x, y, 1 + rnd() * 1.7, '#66ddf294', 0.8);
    }
    for (let j = 0; j < 11; j++) {
      const x = j * 13,
        h = 8 + rnd() * 18;
      for (let y = 0; y < h; y++)
        rect(x + (sin(a * 2 + y / 7 + j) * y) / 7, 128 - y, 3, 1, j % 2 ? '#127472' : '#168987');
    }
    for (let j = 0; j < 3; j++) {
      const x = 158 * (((j === 1 ? 1 - t : t) + 0.31 * j) % 1) - 16,
        y = round((j === 0 ? 28 : j === 1 ? 98 : 109) + sin(a * 3 + j) * 3);
      const color = [gold, '#ff9b67', pink][j];
      sprite(
        x,
        y,
        [
          '......cc....',
          'c...cccccc..',
          'cc.ccwwcakc.',
          '.ccccwwccccc',
          'cc.ccwwcccc.',
          'c....cccc...',
          '......cc....',
        ],
        { c: color, w: ink, k: bg, a: ink },
        j === 1,
      );
    }
    const x = 131 - ((t + 0.1) % 1) * 154,
      y = 98 + sin(a * 4) * 3;
    for (let j = 0; j < 4; j++)
      for (let k = 0; k < 8; k++) rect(x + j * 3 + sin(k * 0.8 + a * 5), y + k, 1, 1, '#ab9bff');
    sprite(
      x - 1,
      y - 7,
      [
        '....hhh....',
        '..haaaahh..',
        '.haahaaaha.',
        '.aaaaahaaa.',
        'aaaaaaaaaaa',
        'ahhaahhaaha',
        'aa.aaa.aaaa',
      ],
      { a: '#b192ed', h: '#ffe0f5' },
    );
    if (!data.entry) return false;
    text(period(), 64, 16, 12, ink);
    for (let i = 0; i < 2; i++) {
      const X = 33 + 62 * i;
      rect(X - 29, 40, 58, 47, '#041d36ce');
      rect(X - 19, 40, 38, 1, i ? pink : blue);
      text(i ? 'ВЛИТО' : 'СОЗДАНО', X, 49, 10, ink, 56);
      stat(i, X, 65, 80, i ? pink : blue, 21);
    }
    return true;
  }
  function matrix() {
    if(!layer) for (let i = 0; i < 21; i++) {
      const offset = rnd(),
        x = i * 6 + 1,
        n = 6 + floor(rnd() * 10),
        y = round(128 * ((t * (1 + (i % 3)) + offset) % 1));
      for (let j = 0; j < n; j++) {
        const v = (i * 757 + j * 128363 + floor((t * 4 + i) % 4) * 247) % 32768;
        const c = j === 0 ? '#99ffb5' : j === 1 ? '#12e86d' : j < n / 2 ? '#00a84d' : '#095334';
        for (let b = 0; b < 15; b++)
          if ((v * 37) & (1 << b)) rect(x + (b % 3), (y + 128 - j * 7 + floor(b / 3)) % 128, 1, 1, c);
      }
    }
    if (id !== 'uptime') return false;
    const colors = { up: green, warn: gold, down: red, unknown: muted };
    data.rows.forEach(({ name, history, state }, i) => {
      const y = 3 + i * 25,
        c = colors[state];
      rect(10, y, 108, 22, '#00130a');
      rect(10, y, 2, 22, c);
      text(name, 15, y + 8, 12, ink, 75, 'Sans Mono', 'left');
      text({ up: 'OK', warn: '!', down: '×', unknown: '–' }[state], 103, y + 10, 12, c);
      for (let j = 0; j < 14; j++)
        rect(15 + j * 5, y + 16, 4, 3, colors[history[history.length - 14 + j]] || track);
    });
    return true;
  }
  function garden() {
    rect(0, 0, 128, 128, grad(0, 112, ['#0d2038', '#205260', '#388665']));
    glow(103, 21, 24, '#fece6c38');
    disk(103, 21, 9, '#ffe2a1');
    for (let i = 0; i < 4; i++) {
      const x = round(((i * 46 + 160 * t) % 160) - 21);
      for (let j = 0; j < 3; j++)
        rect(x + j * 6, 20 + (i % 2) * 4 - (j === 1 ? 3 : 0), 8, j === 1 ? 6 : 3, '#b4d7ba88');
    }
    for (let x = 0; x < 128; x++) {
      const y = 86 + 9 * sin(x / 19) + 4 * cos(x / 12);
      rect(x, y, 1, 45, '#215744');
      rect(x, 100 + 5 * sin(x * 0.13), 1, 22, '#154735');
    }
    for (let i = 0; i < 22; i++) {
      const x = rnd() * 128 + 3 * cos(a * 2 + i),
        y = 42 + rnd() * 64 + sin(a + i) * 3;
      g.globalAlpha = 0.5 + 0.48 * sin(a * 3 + i * 2);
      glow(x, y, 4, '#ffda7188');
      rect(x, y, 1, 1, gold);
    }
    g.globalAlpha = 1;
    if (!data.metrics) return false;
    text(data.name, 64, 10, 12);
    data.metrics.forEach(([key, v], i) => {
      const x = 16 + i * 24,
        h = 9 + min(100, max(0, v)) * 0.49,
        c = v === null ? muted : v >= 90 ? red : [blue, '#ffe67f', green, pink, '#fff5cf'][i];
      const offset = (k) => round(sin(a * 3 + i * 0.7) * 3 * (k / h) ** 2);
      for (let j = 0; j < h; j++) rect(x - 1 + offset(j), 106 - j, 3, 1, '#6ada6e');
      sprite(
        x - 7,
        103 - h * 0.5,
        ['ll..........ll', '.ggg......ggg.', '..ggg....ggg..', '...ggg..ggg...', '....gg..gg....'],
        { l: green, g: '#6adc73' },
      );
      sprite(
        x + offset(h) - 7,
        100 - h,
        [
          '.....ccc.....',
          '....ccccc....',
          '.ccc.ccc.ccc.',
          'ccccccccccccc',
          'cccccyyyccccc',
          '.cccyyyyyccc.',
          '..cccyyyccc..',
          '.ccccccccccc.',
          '.ccc.ccc.ccc.',
          '.....ccc.....',
        ],
        { c, y: '#ffae28' },
      );
      text(key, x, 34, 8, ink, 21);
    });
    const x = round(60 + 49 * cos(a)),
      y = round(46 + 3 * sin(a * 2) + sin(a * 7) * 2);
    sprite(
      x,
      y - 5,
      [sin(a * 13) > 0 ? 'w.w....' : '.ww....', '.www...', 'yykyy..', 'kykyykk', '.yyy...'],
      { w: ink, y: gold, k: '#33253c' },
      sin(a) > 0,
    );
    rect(0, 107, 128, 21, bg);
    for (let i = 0; i < 64; i++) rect(i * 2, 106 - (i % 3), 2, 2 + (i % 3), i % 2 ? green : '#37aa65');
    data.metrics.forEach(([key, v], i) =>
      text(metric(key, v), 16 + 24 * i, 118, 10, v >= 90 ? red : ink, 21),
    );
    const sx = 150 * t - 15;
    sprite(sx, 99, ['.......g.g', '..ooo..ggg', '.oddoo.gg.', '.odooo.gg.', '.oooogggg.', 'ggggggggg.'], {
      o: '#ed9073',
      d: '#773345',
      g: '#fcec9a',
    });
    return true;
  }
  function sakura() {
    rect(0, 0, 128, 128, grad(0, 128, ['#ffdce6', '#fff5eb', '#f6b6cd']));
    disk(102, 40, 15, '#ffbdc7');
    for (let i = 0; i < 2; i++)
      for (let x = 0; x < 128; x++) {
        const h = 7 + i * 10 + 12 * cos(x / 26 + i * 2) + 5 * sin(x * 0.17);
        rect(x, 125 - h, 1, 44, i ? '#eda7ba' : '#b97998');
      }
    for (let j = 0; j < 35; j++) {
      const p = (rnd() + t * (1 + (j % 2))) % 1,
        x = rnd() * 138 - 5 + 11 * sin(p * T + j) + 6 * sin(a * 2),
        y = 138 * p - 5;
      const col = ['#f18bb1', '#ffbad4', '#ffffff'][j % 3];
      sprite(
        x,
        y,
        sin(a * 5 + j) > 0.1 ? ['.xx', 'xxx', 'xx.'] : ['x', 'x', 'x'],
        { x: col },
        cos(a * 3 + j) > 0,
      );
    }
    for (let i = 0; i < 3; i++) {
      const s = 1 + i * 2;
      line(127, 0, 76 + s * 4, 5 + s * 2, '#763850', 4 - i);
      for (let j = 0; j < 5; j++) {
        const x = 77 + j * 11 + sin(a + i) * 1.4,
          y = 5 + sin(x) * 4 + i * 4;
        sprite(x, y, ['..cc..', '.hccc.', 'cccycc', '.cccc.', 'c..cc.'], {
          c: j % 2 ? '#de618a' : '#f496ba',
          h: ink,
          y: '#ffd474',
        });
      }
    }
    if (id === 'calendar' && !data.clock) {
      rect(8, 21, 112, 78, '#fff7f1f5');
      rect(20, 22, 88, 1, '#e990ad');
      text(data.live ? 'ОСТАЛОСЬ' : 'ДО ВСТРЕЧИ', 64, 33, 10, muted, 100, 'Serif');
      text(
        calendarDuration(data.minutes),
        64,
        52,
        24,
        data.urgent ? red : data.warning ? gold : '#a22352',
        98,
        'Serif',
      );
      text(data.range, 64, 71, 12, ink);
      text(data.title, 64, 87, 12, ink, 105, 'Serif');
      rect(20, 95, 88, 2, '#eed0cf');
      rect(20, 95, 0.88 * data.progress, 2, '#d64979');
      rect(3, 116, 122, 12, bg);
      text(
        data.next ? data.next.time + ' ' + data.next.name + ' · ' + data.count : 'На сегодня всё',
        64,
        122,
        9,
        ink,
        118,
      );
    }
    const x = 63 + 45 * cos(a),
      y = 109 + 6 * sin(3 * a);
    sprite(
      x - 4,
      y - 4,
      sin(a * 12) > 0.1
        ? ['aa.....aa', 'aba...aba', 'aaba.abaa', '...aka...', '..bakab..', '..aa.aa..']
        : ['..a...a..', '..ba.ab..', '...aka...', '...aka...', '...a.a...'],
      { a: '#903767', b: '#fff2d6', k: ink },
    );
    return id === 'calendar' && !data.clock;
  }
  function gothic() {
    rect(0, 0, 128, 128, grad(0, 128, ['#100b11', '#321213', '#150b0d']));
    for (let i = 0; i < 9; i++) {
      const x = i * 16;
      line(x, 109, x, 36, '#5f2524', 1);
      line(x, 36, x + 8, 19, '#5f2524', 1);
      line(x + 8, 19, x + 16, 36, '#5f2524', 1);
    }
    for (let i = 0; i < 48; i++) {
      const p = (rnd() + t * (1 + (i % 2))) % 1,
        x = rnd() * 128 + sin(p * 11 + i) * 7,
        y = 125 - p * 117;
      g.globalAlpha = sin(p * PI) * 0.88;
      rect(x, y, 1, i % 3 ? 1 : 2, i % 2 ? '#ff602b' : gold);
    }
    g.globalAlpha = 1;
    for (const x of [3, 124]) {
      rect(x - 2, 1, 5, 126, '#713329');
      rect(x, 0, 1, 128, '#d09052');
      for (const y of [5, 51, 121]) plus(x, y, gold, 2);
      rect(x, 118 - 113 * ((t * 2) % 1), 1, 7, ink);
    }
    for (const x of [13, 114]) {
      const f = sin(7 * a + x) + sin(11 * a + x);
      glow(x, 92, 25 + f * 2, '#ff702578');
      rect(x - 3, 99, 7, 23, '#bc8658');
      rect(x - 2, 100, 2, 21, '#ffe2a4');
      for (let j = 0; j < 12; j++) {
        const w = round(4 * sin(pow(j / 12, 0.64) * PI));
        rect(x - w + sin(j * 0.32 + a * 6) * j * 0.23, 98 - j * (1 + 0.1 * f), 1 + w * 2, 2, '#fa6023');
        if (j < 7) rect(x - w * 0.5, 97 - j, 1 + w, 2, '#ffdd65');
      }
    }
    for (const y of [3, 124]) rect(4, y, 120, 1, gold);
    for (let i = 0; i < 2; i++)
      for (let j = 0; j < 4; j++) {
        const w = 23 - j * 4;
        rect(i ? 70 : 58 - w, 10 + j * 3, w, 2, gold);
      }
    sprite(
      58,
      8,
      [
        'ggggggggggg',
        'gbbbbbbbbbg',
        'gbbbbgbbbbg',
        'gbbgggggbbg',
        'gbbbbgbbbbg',
        '.gbbbgbbbg.',
        '..gbbbbbg..',
        '...ggggg...',
        '.....g.....',
      ],
      { g: gold, b: '#981b2d' },
    );
    if (id !== 'paseo') return false;
    rect(29, 23, 70, 15, '#1a0c11');
    text('PASEO', 64, 31, 14, gold, 90, 'Serif');
    for (const [i, { name, agents, status }] of data.rows.entries()) {
      const y = 47 + 26 * i,
        total = agents?.reduce((a, b) => a + b, 0);
      rect(23, y - 8, 82, 22, '#210c0eea');
      rect(23, y - 8, 82, 1, '#9b6436');
      text(name, 29, y, 11, ink, 53, 'Serif', 'left');
      text(total ?? '–', 94, y, 13, gold, 18, 'Serif');
      if (!total) text(agents ? 'СВОБОДНО' : status || 'OFF', 64, y + 9, 8, muted, 74);
      let k = 0;
      agents?.forEach((count, j) => {
        const c = [blue, gold, green, red][j];
        if (total > 6) {
          text(count, 36 + j * 19, y + 9, 9, c, 18);
          return;
        }
        for (let n = 0; n < count; n++, k++) {
          const x = 29 + k * 12;
          rect(x, y + 6, 10, 4, c);
          rect(x + 2, y + 10, 6, 1, c);
          rect(x + round(4 + 4 * cos(a * 3 + k)), y + 6, 2, 2, ink);
        }
      });
    }
    plus(64, 118, gold, 2);
    return true;
  }
}
