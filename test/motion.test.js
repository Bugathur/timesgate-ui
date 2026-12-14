const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createCanvas } = require('@napi-rs/canvas');
const { artwork, themes, motionFrame } = require('../dashboard/art');
const { supports } = require('../dashboard/motion');

const base = 'http://example.test';
const entry = { created: 11, previousCreated: 13, merged: 4, previousMerged: 1 };
const examples = {
  uptime: { rows: [{ name: 'Portal', history: ['warn', 'up'], state: 'up' }] },
  paseo: {
    rows: [
      { name: 'A', agents: [20, 1, 2, 1] },
      { name: 'B', agents: null, status: 'OFF' },
      { name: 'C', agents: [0, 0, 0, 0] },
    ],
    urgent: true,
  },
  calendar: { clock: '20:45', date: 'ср, 16 дек.', title: 'Встреч нет' },
  'host-resources': {
    name: 'A',
    metrics: [
      ['CPU', 0],
      ['RAM', 45],
      ['GPU', null],
      ['GTEMP', 72],
      ['DISK', 92],
    ],
    index: 0,
    length: 3,
  },
  'github-activity': { week: true, entry },
};
function pixels(theme, id, t, data = examples[id]) {
  return Buffer.from(
    motionFrame(createCanvas(128, 128), id, data, theme, t).getContext('2d').getImageData(0, 0, 128, 128)
      .data,
  );
}
test('all motion themes animate every panel and return to the same starting frame', () => {
  const names = Object.keys(themes).filter(supports);
  assert.ok(names.length >= 24);
  for (const name of names)
    for (const id of Object.keys(examples)) {
      const first = pixels(name, id, 0);
      assert.ok(!first.equals(pixels(name, id, 0.36)), name + ' ' + id);
      assert.ok(first.equals(pixels(name, id, 0)));
    }
});
test('motion preserves actual status, calendar details, PR comparisons and resource values', () => {
  for (const [name, id, patch] of [
    ['Matrix Rain', 'uptime', { rows: [{ ...examples.uptime.rows[0], history: ['up', 'up'] }] }],
    ['Sonar', 'paseo', { rows: [{ name: 'A', agents: [19, 2, 2, 1] }] }],
    ['Warhammer Gothic', 'paseo', { rows: [{ name: 'B', agents: [1, 0, 0, 0] }] }],
    ['Orbital', 'calendar', { clock: '20:01' }],
    ['Outrun', 'calendar', { date: 'пт, 18 дек.' }],
    [
      'Lava Lab',
      'host-resources',
      { metrics: examples['host-resources'].metrics.map(([k, v]) => [k, k === 'DISK' ? 89 : v]) },
    ],
    ['Pocket Garden', 'host-resources', { name: 'B' }],
    ['Deep Sea', 'github-activity', { week: false }],
    ['Night Shift', 'github-activity', { entry: { ...entry, previousMerged: 9 } }],
  ])
    assert.ok(!pixels(name, id, 0).equals(pixels(name, id, 0, { ...examples[id], ...patch })), name);
  const event = { minutes: 14, range: '14:30 – 15:00', progress: 77, title: 'Совещание', count: 0 };
  assert.ok(
    !pixels('Sakura', 'calendar', 0, event).equals(
      pixels('Sakura', 'calendar', 0, { ...event, live: true }),
    ),
  );
});
function delays(gif) {
  const times = [];
  for (let i = 0; (i = gif.indexOf(Buffer.from([33, 249, 4]), i)) >= 0; i += 8)
    if (gif[i + 7] === 0 && gif[i + 8] === 44) times.push(gif.readUInt16LE(i + 4) * 10);
  return times;
}
test('one cached URL, exact page intervals, unchanged urgent flags and static fallback', async () => {
  for (const [id, theme, n, seconds] of [
    ['host-resources', 'Lava Lab', 3, 15],
    ['github-activity', 'Night Shift', 2, 20],
    ['paseo', 'Sonar', 1, 12],
    ['uptime', 'Matrix Rain', 1, 12],
  ]) {
    const paint = artwork(id);
    const data =
      n === 1
        ? examples[id]
        : {
            seconds,
            slides: Array.from({ length: n }, (_, i) => ({
              ...examples[id],
              index: i,
              name: 'Node ' + i,
              week: !!i,
            })),
          };
    const item = paint(data, theme, true, base);
    const job = item.result.parts[0].jobs[0];
    assert.equal(job.frames.length, 1);
    assert.equal(job.urgent, !!data.urgent);
    if (id === 'host-resources') assert.equal(job.cycleMs, 45000);
    assert.ok(job.gifUrl.endsWith(item.key));
    await job.prepare();
    assert.equal(paint(structuredClone(data), theme, true, base), item);
    const times = delays(item.gif);
    assert.equal(times.length / (n * seconds),33,theme);
    const per = times.length / n;
    for (let i = 0; i < n; i++)
      assert.equal(
        times.slice(i * per, (i + 1) * per).reduce((a, b) => a + b),
        seconds * 1000,
      );
    const off = paint(data, theme, false, base);
    assert.notEqual(off.key, item.key);
    if (n === 1) assert.equal(off.result.parts[0].jobs[0].gifUrl, undefined);
    else assert.deepEqual(delays(off.gif), Array(n).fill(seconds * 1000));
  }
});

test('kinetic panels keep data, readable clock region and motion with missing samples', () => {
  const panels = Object.keys(require('../dashboard/kinetic').palettes);
  assert.ok(panels.length >= 14);
  for (const theme of panels) {
    const cases = {
      uptime: {
        rows: ['up', 'warn', 'down', 'unknown', 'up'].map((state, i) => ({
          name: 'ALPHA' + i,
          state,
          history: Array(14).fill(state),
        })),
      },
      paseo: {
        rows: [
          { name: 'Orion', agents: [105, 7, 32, 1] },
          { name: 'Mars', agents: [0, 0, 0, 0] },
          { name: 'Titan', agents: [2, 0, 0, 0] },
        ],
      },
      calendar: { clock: '13:47', date: 'сб, 12 дек.', title: 'Обзор', subtitle: '13 дек · 14:30' },
      'host-resources': {
        name: 'Orion',
        metrics: [
          ['CPU', 100],
          ['RAM', 95],
          ['GPU', null],
          ['GTEMP', 72],
          ['DISK', 92],
        ],
      },
      'github-activity': {
        week: true,
        entry: { created: 1234, previousCreated: 1234, merged: 56, previousMerged: 123 },
        stale: true,
      },
    };
    for (const [id, d] of Object.entries(cases)) {
      const a = pixels(theme, id, 0, d),
        b = pixels(theme, id, 0.31, d);
      assert.notDeepEqual(a, b, theme + ' ' + id);
      assert.deepEqual(a, pixels(theme, id, 1, d), theme + ' seam ' + id);
      assert.notDeepEqual(a, pixels(theme, id, 0), theme + ' data ' + id);
      if (id === 'calendar') {
        const stable = (y) =>
          a.subarray(512 * y, 512 * (y + 34)).equals(b.subarray(512 * y, 512 * (y + 34)));
        assert.ok([2, 10, 55, 80].some(stable), theme);
      }
    }
    for (const [id, d] of Object.entries({
      'host-resources': { name: 'B', status: 'OFFLINE' },
      'github-activity': { message: 'НЕТ ДАННЫХ' },
      calendar: {
        minutes: 3,
        urgent: true,
        range: '12:00 – 13:00',
        progress: 95,
        title: 'Обзор',
        count: 1,
        next: { name: 'Обед', time: '13:30' },
      },
      paseo: {
        rows: [
          { name: 'A', agents: null, status: 'OFFLINE' },
          { name: 'B', agents: null },
          { name: 'C', agents: [0, 0, 0, 0] },
        ],
      },
    }))
      assert.notDeepEqual(
        pixels(theme, id, 0, d),
        pixels(theme, id, 0.37, d),
        theme + ' unavailable ' + id,
      );
  }
});

test('one and three hosts use the same phase clock, independent of page length', () => {
  const { lazyGif } = require('../dashboard/motion-gif');
  for (const seconds of [12, 15, 20, 60]) {
    for (const n of [1, 3]) {
      const seen = Array.from({ length: n }, () => new Set());
      const gif = lazyGif(
        seen.map((_, i) => i),
        (canvas, slide, t) => {
          seen[slide].add(t);
          const g = canvas.getContext('2d');
          g.fillStyle = 'black';
          g.fillRect(0, 0, 128, 128);
          g.fillStyle = 'white';
          g.fillRect(100 * t, 10 * slide, 18, 18);
        },
        seconds * 1000,
        5000,
      ).read();
      const delaysMs = delays(gif);
      assert.equal(delaysMs.length, n * seconds * 33);
      assert.equal(delaysMs.reduce((a,b)=>a+b),n*seconds*1000);
      assert.ok(delaysMs.every((v) => v === 30 || v === 40));
      for (const phases of seen) for (let k = 0; k < 165; k++) assert.ok(phases.has(k / 165));
    }
  }
});

test('Bento Shift separates sleeping, writing, asking, mixed work, errors and unavailable hosts', () => {
  function cat(name, agents, t = 0, region = [0, 0, 54, 41]) {
    const rows = [
      { name, agents },
      { name: 'B', agents: [1, 0, 0, 0] },
      { name: 'C', agents: [0, 1, 0, 0] },
    ];
    const c = motionFrame(createCanvas(128, 128), 'paseo', { rows }, 'Bento Shift', t);
    return Buffer.from(c.getContext('2d').getImageData(...region).data);
  }
  const poses = [[0, 0, 0, 0], [1, 0, 0, 0], [0, 2, 0, 0], [2, 1, 0, 0], [0, 0, 0, 1], null];
  const frames = poses.map((state) => cat('GIGA', state));
  assert.equal(new Set(frames.map((f) => f.toString('base64'))).size, poses.length);
  assert.deepEqual(frames[0], cat('GIGA', [0, 0, 5, 0]));
  assert.deepEqual(frames[3], cat('GIGA', [2, 1, 0, 3]));
  for (const [i, state] of poses.entries()) {
    assert.deepEqual(frames[i], cat('GIGA', state, 1));
    assert.deepEqual(cat('GIGA', state, 0, [54, 0, 74, 128]), cat('GIGA', state, 0.38, [54, 0, 74, 128]));
    assert.deepEqual(cat('GIGA', state, 0, [0, 43, 128, 85]), cat('GIGA', poses[0], 0, [0, 43, 128, 85]));
    assert.notDeepEqual(frames[i], cat('GIGA', state, 0.32));
  }
  const area = (buf) => {
    let n = 0;
    for (let i = 0; i < buf.length; i += 4)
      if (buf[i] !== 38 || buf[i + 1] !== 25 || buf[i + 2] !== 50) n++;
    return n;
  };
  assert.deepEqual(cat('home', poses[1]), cat('HOME', poses[1]));
  for (const name of ['GIGA', 'DEBIAN'])
    assert.ok(area(cat('home', poses[1])) < area(cat(name, poses[1])) * 0.7);
});

test('each Paseo scene keeps three hosts visible during an outage and animates at rest', () => {
  for (const theme of ['Bento Shift', 'Lift Off', 'Spin Cycle']) {
    const rows = ['GIGA', 'DEBIAN', 'HOME'].map((name) => ({ name, agents: [0, 0, 0, 0] }));
    const first = pixels(theme, 'paseo', 0, { rows });
    assert.notDeepEqual(first, pixels(theme, 'paseo', 0.36, { rows }), theme);
    rows[1] = { name: 'DEBIAN', status: 'OFFLINE' };
    assert.notDeepEqual(first, pixels(theme, 'paseo', 0, { rows }), theme);
    rows[1] = { name: 'DEBIAN', agents: null };
    const item = artwork('paseo')({ rows }, theme, true, base);
    assert.equal(delays(item.gif).length,165);
    assert.equal(delays(item.gif).reduce((a,b)=>a+b),5000);
  }
});

test('illustrated themes retain individual samples and distinguish unavailable data from zero', () => {
  for (const theme of ['Serpentarium', 'Origami Core', 'Gravity', 'Parliament']) {
    const site = history => pixels(theme, 'uptime', 0, { rows: [{ name: 'API', state: 'up', history }] });
    const good = Array(14).fill('up');
    for (let i = 0; i < 14; i++) assert.notDeepEqual(site(good), site(good.with(i, 'down')), theme);
    assert.deepEqual(site(['warn']), site([...Array(13), 'warn']));
    const resource = v => pixels(theme, 'host-resources', 0, { name: 'Atlas', metrics: [['CPU', v]] });
    assert.notDeepEqual(resource(null), resource(0));
    const host = q => pixels(theme, 'paseo', 0, { rows: [{ name: 'Delta', agents: [107, q, 123, 1] }] });
    assert.notDeepEqual(host(0), host(1));
    const github = v => pixels(theme, 'github-activity', 0, { entry: { ...entry, previousMerged: v } });
    assert.notDeepEqual(github(3), github(4));
    assert.notDeepEqual(github(4), github(5));
  }
});
