const {calendarDuration} = require('./duration');
// The same colour roles as art.js. Each layout owns the geometry of its panels.
const colors = {
  Orbital: '080d21 f8faff b2bcde 283259 55dcff 54efae ff5569 ffd358 c694ff',
  'Hive Mind': '191222 fff8df eabc86 453149 6fdaff 8fee70 ff5666 ffb632 e198ff',
  'Night Shift': '0e1030 fff3ca bbaef5 37326a 49c9ff 48ffc1 ff5676 ffcb59 f18ae2',
  Sonar: '001b21 ebfff3 7fc1ba 124549 48ddff 61ff98 ff655a ffd158 d7a2ff',
  'Pocket Garden': '102f32 fffbcf b5deb0 26554b 5fdfff 83ed70 ff6161 ffcc43 f5a0e2',
  'Pit Lane': '12151c ffffff c2cad8 343846 5dbfff 65f983 ff4545 eaff32 ff95cb',
  'Lava Lab': '210e39 fff5ff d9bafa 49235e 52dfff 51ffb2 ff535f ffce41 ff85de',
};
const palettes = Object.fromEntries(
  Object.entries(colors).map(([name, s]) => [name, s.split(' ').map((c) => '#' + c)]),
);
function draw(g, id, data, theme, phase = 0, background = false) {
  const [bg, ink, muted, track, blue, green, red, gold, pink] = palettes[theme];
  const orbit = theme === 'Orbital',
    hive = theme === 'Hive Mind',
    city = theme === 'Night Shift',
    sonar = theme === 'Sonar',
    garden = theme === 'Pocket Garden',
    race = theme === 'Pit Lane';
  const pi = Math.PI;
  function rect(x, y, w, h, c) {
    g.fillStyle = c;
    g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }
  function path(points, c, w = 0) {
    g.beginPath();
    for (const [x, y] of points) g.lineTo(x, y);
    if (w) {
      g.lineWidth = w;
      g.strokeStyle = c;
      g.stroke();
    } else {
      g.fillStyle = c;
      g.fill();
    }
  }
  function arc(x, y, r, c, width = 0, start = 0, end = 2 * pi) {
    g.beginPath();
    g.arc(x, y, r, start, end);
    if (width) {
      g.strokeStyle = c;
      g.lineWidth = width;
      g.stroke();
    } else {
      g.fillStyle = c;
      g.fill();
    }
  }
  function label(value, x, y, size, c = ink, width = 120, align = 'center') {
    let s = String(value ?? '').replace(/\s+/g, " ").slice(0, 100);
    const family = sonar ? 'DejaVu Sans Mono' : 'DejaVu Sans';
    g.font = (race ? 'italic ' : '') + 'bold ' + size + 'px "' + family + '"';
    g.textAlign = align;
    g.textBaseline = 'middle';
    g.fillStyle = c;
    if (g.measureText(s).width > width * 1.65 && !(id === 'calendar' && s === calendarDuration(data.minutes))) {
      while (s.length > 1 && g.measureText(s + '…').width > width) s = s.slice(0, -1);
      s += '…';
    }
    g.fillText(s, x, y, width);
  }
  function hex(x, y, r, c) {
    path(
      Array.from({ length: 6 }, (_, i) => [x + r * Math.sin((pi * i) / 3), y - r * Math.cos((pi * i) / 3)]),
      c,
    );
  }
  function flower(x, y, c, r = 4) {
    rect(x - 1, y, 3, 111 - y, green);
    rect(x + 1, y + 12, 6, 3, green);
    rect(x + 5, y + 9, 4, 4, green);
    for (const [a, b] of [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
    ])
      rect(x + a * r - r / 2, y + b * r - r / 2, r, r, c);
    rect(x - r / 2, y - r / 2, r, r, gold);
  }
  function skyline(x, w, top, c) {
    rect(x, top, w, 111 - top, track);
    rect(x + 3, top - 3, w - 6, 3, track);
    rect(x + w - 5, top - 8, 1, 6, c);
    for (let y = 107; y >= top + 3; y -= 5)
      for (let k = 2; k < w - 2; k += 5) rect(x + k, y, 3, 3, (y + k) % 7 < 5 ? c : bg);
  }
  function tank(x, y, w, h, f, c) {
    const surface = y + h - h * f;
    g.save();
    g.beginPath();
    g.roundRect(x, y, w, h, w * 0.35);
    g.clip();
    rect(x, y, w, h, track);
    rect(x, surface, w, h * f, c);
    if (f > 0) for (let k = 0; k < w; k++) rect(x + k, surface + Math.sin((k * 7) / w) * 2, 1, 3, ink);
    if (f > 0.4) arc(x + w * 0.65, y + h * 0.81, 2, ink);
    g.restore();
  }
  function checker(x, y, n) {
    for (let i = 0; i < n; i++) rect(x + 4 * i, y + (i % 2) * 4, 4, 4, ink);
  }
  if (!background) rect(0, 0, 128, 128, bg);
  if (!background && (city || orbit)) {
    for (let i = 0; i < 42; i++) rect((i * 43) % 127, (i * i * 3) % 103, 1, 1, muted);
    if (city && id !== 'paseo') {
      arc(112, 11, 8, gold);
      arc(109, 8, 7, bg);
    }
  }
  if (garden) {
    rect(0, 110, 128, 18, track);
    for (let i = 0; i < 128; i += 4) rect(i, 106 + (i % 3), 2, 5, green);
  }
  if (race) checker(89, 5, 9);
  function heading(s) {
    if (race)
      path(
        [
          [0, 0],
          [90, 0],
          [80, 18],
          [0, 18],
        ],
        gold,
      );
    label(
      s,
      race || city ? 41 : 64,
      10,
      11,
      race ? bg : hive ? gold : ink,
      race || city ? 78 : 104,
    );
  }
  function stale() {
    if (data.stale) {
      arc(120, 9, 7, gold);
      label('!', 120, 9, 11, bg);
    }
  }
  const sites = id === 'uptime';
  if (sites || id === 'host-resources') {
    const states = { up: green, warn: gold, down: red, unknown: muted };
    const rows = sites
      ? data.rows.map((r) => ({
          name: r.name,
          value: { up: 'OK', down: '×', warn: '!', unknown: '?' }[r.state],
          c: states[r.state],
          hist: Array.from({ length: 14 }, (_, j) => states[r.history[j + r.history.length - 14]] || track),
        }))
      : data.metrics?.map(([name, v], i) => ({
          name,
          value: v === null ? '—' : v + (name.endsWith('TEMP') ? '°' : '%'),
          c: v === null ? muted : v >= 90 ? red : [blue, green, gold, pink, ink][i],
          f: Math.max(0, Math.min(1, v / 100)),
        }));
    const title = sites ? 'UPTIME' : data.name;
    if (!rows) {
      heading(title);
      label(data.status || 'Нет данных', 64, 63, 12, muted);
      return;
    }
    // Fourteen individual checks, oldest first. A metric uses the same path continuously.
    function meter(row, point, count = 56, w = 3) {
      if (!sites) {
        const points = Array.from({ length: count + 1 }, (_, j) => point(j / count));
        path(points, track, w);
        if (row.f > 0) path([...points.slice(0, Math.ceil(count * row.f)), point(row.f)], row.c, w);
        return;
      }
      for (let j = 0; j < count; j++) {
        const a = point(j / count),
          b = point((j + 0.78) / count);
        path([a, b], row.hist[j], w);
      }
    }
    function strip(r, x, y, w, h) {
      if (sites) meter(r, (t) => [x + t * w, y], 14, h);
      else {
        rect(x, y - h / 2, w, h, track);
        rect(x, y - h / 2, w * r.f, h, r.c);
      }
    }
    if (!orbit && !hive && !sonar) heading(title);
    if (orbit || hive) {
      label(title, 64, hive ? 9 : 60, 9, hive ? gold : ink, 39);
      rows.forEach((r, i) => {
        const [x, y] = hive
          ? [
              [26, 27],
              [102, 27],
              [64, 62],
              [26, 99],
              [102, 99],
            ][i]
          : [
              [64, 23],
              [104, 53],
              [88, 103],
              [40, 103],
              [24, 53],
            ][i];
        if (hive) {
          hex(x, y, 28, r.c);
          hex(x, y, 26, track);
          label(r.name, x, y - 9, 10, ink, 42);
          label(r.value, x, y + 2, 13, r.c, 40);
          if (sites)
            r.hist.forEach((c, j) => rect(x - 13 + 4 * (j % 7), y + 9 + 4 * Math.floor(j / 7), 3, 3, c));
          else {
            rect(x - 16, y + 9, 32, 6, bg);
            rect(x - 15, y + 10, 30 * r.f, 4, r.c);
          }
        } else {
          arc(x, y, 20, bg);
          meter(r, (t) => [x + 20 * Math.sin(t * 2 * pi), y - 20 * Math.cos(t * 2 * pi)], sites ? 14 : 84, 4);
          label(r.name, x, y - 6, 9, ink, 32);
          label(r.value, x, y + 6, 12, r.c, 32);
        }
      });
    } else if (sonar) {
      for (let i = 1; i <= 5; i++) arc(64, 58, i * 10, track, 1);
      path(
        [
          [64, 5],
          [64, 109],
        ],
        track,
        1,
      );
      path(
        [
          [10, 58],
          [118, 58],
        ],
        track,
        1,
      );
      rows.forEach((r, i) => {
        const radius = 50 - i * 9;
        meter(
          r,
          (t) => [64 + radius * Math.sin(t * pi * 1.48), 58 - radius * Math.cos(t * pi * 1.48)],
          sites ? 14 : 100,
          5,
        );
        rect(0, 3 + i * 10, 63, 10, bg);
        label(r.name, 20, 8 + i * 10, 9, ink, 38);
        label(r.value, 51, 8 + i * 10, 9, r.c, 21);
      });
      label(title, 64, 118, 12, green);
    } else if (city || garden || (!sites && theme === 'Lava Lab')) {
      rows.forEach((r, i) => {
        const x = 16 + i * 24,
          top = sites ? 34 : 94 - 54 * r.f;
        g.save();
        g.translate(x, sites ? 43 : 31);
        if (sites) g.rotate(-pi / 2);
        label(r.name, 0, 0, sites ? 10 : 8, ink, sites ? 45 : 22);
        g.restore();
        if (sites) {
          if (garden) flower(x, 73, r.c, 5);
          if (city) {
            rect(x - 10, 74, 20, 37, track);
            rect(x - 6, 70, 12, 4, r.c);
            rect(x + 3, 65, 1, 6, r.c);
          }
          for (let j = 0; j < 14; j++)
            rect(x - 8 + (j % 2) * 10, 104 - 4 * Math.floor(j / 2), 6, 3, r.hist[j]);
          label(r.value, x, 119, 10, r.c, 22);
        } else {
          if (city && r.f > 0) skyline(x - 9, 18, top + 9, r.c);
          else if (garden && r.value !== '—') flower(x, top + 3, r.c, 6);
          else if (!garden && !city) tank(x - 9, 40, 18, 69, r.f, r.c);
          label(r.value, x, 119, 10, r.c, 23);
        }
      });
    } else
      rows.forEach((r, i) => {
        const y = 30 + 21 * i;
        if (race) {
          path(
            [
              [0, y - 9],
              [61, y - 9],
              [53, y + 8],
              [0, y + 8],
            ],
            track,
          );
          label(r.name, 28, y, 11, ink, 49);
          label(r.value, 109, y, 13, r.c, 36);
          if (sites) r.hist.forEach((c, j) => rect(63 + (j % 7) * 4, y - 6 + 7 * Math.floor(j / 7), 3, 5, c));
          else strip(r, 62, y, 29, 12);
        } else {
          arc(13, y, 9, r.c);
          label(r.value, 13, y, 10, bg, 18);
          label(r.name, 52, y, 11, ink, 54);
          r.hist.forEach((c, j) => arc(83 + (j % 7) * 6, y - 4 + 8 * Math.floor(j / 7), 2.6, c));
        }
      });
    return;
  }
  if (id === 'paseo') {
    const status = [blue, gold, green, red],
      pulse = phase > 3;
    const hosts = data.rows.map((r) => ({
      ...r,
      total: r.agents?.reduce((a, b) => a + b, 0),
      empty: !r.agents ? r.status || 'PASEO OFF' : 'СВОБОДНО',
    }));
    function ring(r, x, y, radius) {
      arc(x, y, radius, track, 5);
      let a = -pi / 2;
      if (r.total)
        r.agents.forEach((v, j) => {
          const b = a + (2 * pi * v) / r.total;
          if (v) arc(x, y, radius, status[j], j === 0 && pulse ? 7 : 5, a, b);
          a = b;
        });
      label(r.total ?? '—', x, y, 15, ink, radius * 1.6);
    }
    function counts(r, x, y, step, size) {
      if (!r.total) return label(r.empty, x + step * 1.5, y, 9, muted, step * 4);
      r.agents.forEach((v, j) => label(v, x + j * step, y, size, v ? status[j] : muted, step - 1));
    }
    if (orbit || hive) {
      hosts.forEach((r, i) => {
        const x = [64, 33, 95][i],
          y = i ? 85 : 24;
        if (hive) {
          hex(x, y, 20, gold);
          hex(x, y, 18, track);
          label(r.total ?? '—', x, y, 19, ink, 35);
        } else ring(r, x, y, 18);
        label(r.name, x, y + 25, 10, ink, 58);
        counts(r, x - 21, y + 36, 14, 10);
      });
    } else if (race) {
      heading('PASEO');
      const x0 = 51;
      ['▶', '?', '●', '!'].forEach((s, j) => label(s, x0 + j * 20, 30, 13, status[j]));
      hosts.forEach((r, i) => {
        const y = 51 + i * 29;
        path(
          [
            [0, y - 12],
            [44, y - 12],
            [35, y + 11],
            [0, y + 11],
          ],
          gold,
        );
        label(r.name, 21, y - 5, 10, bg, 38);
        label(r.total ?? '—', 20, y + 6, 10, bg, 30);
        counts(r, x0, y, 20, 16);
      });
    } else if (sonar) {
      hosts.forEach((r, i) => {
        const y = 22 + 41 * i,
          x = 23;
        ring(r, x, y, 17);
        label(r.name, x + 44, y - 9, 11, ink, 62);
        counts(r, x + 23, y + 7, 15, 13);
      });
    } else {
      hosts.forEach((r, i) => {
        const x = 23 + i * 41;
        label(r.name, x, 9, 10, ink, 39);
        label(r.total ?? '—', x, 25, 17, ink, 38);
        if (!r.total) {
          g.save();
          g.translate(x, 77);
          g.rotate(-pi / 2);
          label(r.empty, 0, 0, 10, muted, 79);
          g.restore();
          return;
        }
        r.agents.forEach((v, j) => {
          const y = 42 + 19 * j,
            c = v ? status[j] : track;
          if (garden) {
            flower(x - 10, y, c, j === 0 && pulse ? 5 : 4);
          } else if (city) {
            rect(x - 17, y - 8, 34, 17, track);
            for (let n = 0; n < 6; n++) rect(x - 14 + (n % 2) * 5, y - 6 + Math.floor(n / 2) * 5, 3, 3, c);
          } else arc(x - 10, y, Math.min(8, 3 + v), c);
          label(v, x + 6, y, 14, v ? status[j] : muted, 20);
        });
      });
    }
    return;
  }
  if (id === 'github-activity') {
    heading(data.week ? '7 ДНЕЙ' : 'СЕГОДНЯ');
    stale();
    if (!data.entry) {
      label('GitHub', 64, 55, 20);
      label(data.message, 64, 80, 11, muted);
      return;
    }
    const { created, merged, previousCreated, previousMerged } = data.entry;
    const scale = Math.max(1, created, merged, previousCreated, previousMerged);
    for (let i = 0; i < 2; i++) {
      const v = i ? merged : created,
        prev = i ? previousMerged : previousCreated,
        f = v / scale,
        d = v - prev;
      const x = 33 + 62 * i,
        c = i ? pink : blue,
        title = i ? 'ВЛИТО' : 'СОЗДАНО',
        change = d > 0 ? '+' + d : d < 0 ? String(d) : '= 0',
        dc = d > 0 ? green : d < 0 ? gold : muted;
      if (orbit || hive || sonar) {
        const cx = sonar ? 34 + i * 60 : x,
          y = sonar ? 59 + 22 * i : 66;
        if (hive) {
          hex(cx, y, 33, c);
          hex(cx, y, 30, track);
        } else {
          const r = 26;
          arc(cx, y, r, bg);
          arc(cx, y, r, track, 4);
          if (f) arc(cx, y, r, c, 4, -pi / 2, -pi / 2 + 2 * pi * f);
          if (sonar) arc(cx, y, 21, track, 1);
        }
        label(v, cx, y, 23, c, 43);
        label(title, cx, y - (sonar ? 33 : 36), 10, ink, 59);
        label(change, cx, y + (sonar ? 34 : 36), 14, dc, 54);
      } else if (race) {
        const y = 46 + i * 52;
        path(
          [
            [0, y - 23],
            [79, y - 23],
            [57, y + 22],
            [0, y + 22],
          ],
          c,
        );
        label(v, 33, y, 32, bg, 59);
        label(title, 99, y - 11, 10, ink, 52);
        label(change, 96, y + 7, 18, dc, 54);
      } else {
        label(title, x, 29, 10, ink, 58);
        if (city) skyline(x - 24, 48, 87 - 42 * f, c);
        if (garden) flower(x, 86 - f * 33, c, 11);
        if (!city && !garden) tank(x - 24, 39, 48, 68, f, c);
        rect(x - 23, 65, 46, 26, bg);
        label(v, x, 78, 22, c, 45);
        label(change, x, 119, 13, dc, 55);
      }
    }
    return;
  }
  // A shared footer keeps the next appointment and the daily count visible.
  const clock = !!data.clock,
    accent = clock ? blue : data.live ? pink : data.urgent ? red : data.warning ? gold : blue;
  const top = clock ? data.date.toUpperCase() : data.live ? 'ОСТАЛОСЬ' : 'ДО ВСТРЕЧИ';
  const main = clock ? data.clock : calendarDuration(data.minutes);
  const progress = clock ? Number(data.clock.split(':')[1]) / 60 : data.progress / 100;
  const info = clock ? data.subtitle : data.range;
  if (orbit || sonar) {
    const y = clock ? 51 : 43,
      r = clock ? 46 : 39;
    if (sonar) {
      for (let k = 1; k < 4; k++) arc(64, y, k * 11, track, 1);
      for (let i = 0; i < 12; i++)
        arc(64 + (r + 5) * Math.sin((i * pi) / 6), y + (r + 5) * Math.cos((i * pi) / 6), 1, green);
    }
    arc(64, y, r, track, 4);
    if (progress) arc(64, y, r, accent, 4, -pi / 2, 2 * pi * progress - pi / 2);
    label(top, 64, y - 19, 9, muted, 62);
    label(main, 64, y, clock ? 25 : 18, ink, 2 * r - 11);
    label(info, 64, y + 20, 10, accent, 2 * r - 18);
    label(data.title, 64, clock ? 113 : 95, 12);
  } else if (hive) {
    hex(64, 52, 58, gold);
    hex(64, 52, 55, track);
    label(top, 64, 24, 10, gold, 86);
    label(main, 64, 49, clock ? 29 : 22, ink, 94);
    label(info, 64, 72, 12, gold, 89);
    rect(0, 83, 128, 20, bg);
    label(data.title, 64, 93, 13);
  } else if (race) {
    heading(top);
    label(main, 60, 45, clock ? 36 : 30, ink, 114);
    path(
      [
        [0, 68],
        [128, 57],
        [128, 78],
        [0, 89],
      ],
      accent,
    );
    g.save();
    g.translate(64, 73);
    g.rotate(-0.085);
    label(data.title, 0, 0, 14, bg);
    g.restore();
    label(info, 64, 96, 11);
  } else {
    if (city || garden) heading(top);
    if (garden)
      for (let i = 0; i < 6; i++) flower(10 + 21 * i, 95 + (i % 2) * 2, [gold, pink, blue][i % 3], 6);
    else if (city) for (let i = 0; i < 8; i++) skyline(i * 16, 15, 88 + ((i * 13) % 12), i % 2 ? gold : pink);
    else tank(4, 21, 120, clock ? 59 : 48, progress, accent);
    if (!city && !garden) rect(8, 29, 112, 31, bg);
    label(main, 64, city || garden ? 39 : 45, clock ? 32 : 25, ink, 110);
    label(info, 64, city || garden ? 61 : 92, 12, muted);
    if (city || garden) {
      rect(0, 71, 128, 15, bg);
      label(data.title, 64, 78, 12);
    } else {
      label(top, 64, 11, 11, ink, 106);
      label(data.title, 64, clock ? 114 : 79, 11, ink, 116);
    }
  }
  if (!clock) {
    if (city || garden || hive) rect(0, 103, 128, 25, bg);
    if (!orbit && !sonar) {
      rect(4, 104, 120, 3, track);
      rect(4, 104, 120 * progress, 3, accent);
    }
    const c = ink;
    if (data.next) {
      label(data.next.time, 20, 116, 10, c, 36);
      label(data.next.name, 70, 116, 10, c, 61);
      label('+' + data.count, 114, 116, 10, c, 24);
    } else label(data.count ? 'Ещё ' + data.count + ' сегодня' : 'На сегодня всё', 64, 116, 10, c);
  }
  stale();
}
module.exports = { draw, palettes };
