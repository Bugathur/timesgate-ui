// Keeps the Times Gates updated without the web page open. The page is just a remote control:
// what it switches on here (a plugin kept updated on the screens, the timer's "time's up" flash,
// the light show, rainbow alerts) runs in this server, and is saved to engine.json so it carries
// on after a restart. What goes on the screens comes from plugins (plugin-host.js), drawn with
// @napi-rs/canvas using the same code the page uses for its previews.
//
// Several Times Gates ("units") can be controlled. Each unit has its own state: what's on its
// screens, its picture ids, timer, score, brightness, lights. Every command to a device, from the
// page, a plugin or here, goes through that unit's send().

const transport = require('./device-transport');
const fs = require('fs');
const path = require('path');
const { createCanvas } = require('@napi-rs/canvas');
globalThis.makeCanvas = (w, h) => createCanvas(w, h);
const { timerDoneFrames, blankFrame, TM_SPEED } = require('./public/render/timer-render.js');

const STATE_FILE = process.env.TG_STATE_FILE || path.join(__dirname, 'engine.json');
const previewStore = require('./screen-previews').createPreviewStore(path.join(process.env.TG_MEDIA_UPLOAD_DIR || path.join(__dirname,'uploads'), 'screen-previews'));
const log = (...a) => console.log(new Date().toLocaleTimeString(), ...a);
let host = null;  // plugin-host.js
let monitoring = false;

// Commands that change what the screens show.
const SCREEN_CMD = /^(Draw\/|Device\/PlayGif$|Tools\/Set(Timer|StopWatch|ScoreBoard)$|Channel\/(Set5LcdChannelType|Set5LcdWholeClockId|SetClockSelectId|SetEqPosition)$)/;
function fragmentedAnimation(p) { return p.Command === 'Draw/SendHttpGif' && p.PicNum > 1 || p.Command === 'Draw/CommandList' && p.CommandList.some(fragmentedAnimation); }
function targetScreens(p) {
  if(p[require('./pixel-upload').attachment])return require('./screen-previews').targets(p);
  if (Array.isArray(p.LcdArray)) return p.LcdArray.flatMap((on, i) => on ? [i] : []);
  if (Number.isInteger(p.LcdIndex)) return [p.LcdIndex];
  if (p.Command === 'Draw/CommandList') return [...new Set(p.CommandList.flatMap(targetScreens))];
  return [0, 1, 2, 3, 4];
}
const isOk = r => !r.error && (r.ReturnCode === undefined || r.ReturnCode === 0) && (r.error_code === 0 || r.error_code === undefined || r.error_code === 'DeviceToken is err');
const EDGE_OFF = { Command: 'Channel/SetRGBInfo', SelectLightIndex: 1, Brightness: 100, OnOff: 0, Color: '#ff5500', ColorCycle: 0,
  LightList: [{ SelectEffect: 0 }, { SelectEffect: 0 }, { SelectEffect: 0 }] };

function tileJpeg(src, x = 0) {
  const t = createCanvas(128, 128);
  t.getContext('2d').drawImage(src, x, 0, 128, 128, 0, 0, 128, 128);
  return t.toDataURL('image/jpeg', 0.95).split(',')[1];
}
function hsv(h, s, v) {
  h = (h - Math.floor(h)) * 6;
  const i = Math.floor(h), f = h - i, p = v * (1 - s), q = v * (1 - s * f), u = v * (1 - s * (1 - f));
  return [[v, u, p], [q, v, p], [p, v, u], [p, q, v], [u, p, v], [v, p, q]][i % 6].map(c => c * 255 | 0);
}
const hex = rgb => '#' + rgb.map(c => c.toString(16).padStart(2, '0')).join('');

function gifCommand(screen, url) {
  return { Command: 'Device/PlayGif', LcdArray: [0,1,2,3,4].map(i => Number(i === screen)), FileName: [url] };
}

// ---------- one Times Gate ----------
class Unit {
  constructor(data) {
    Object.assign(this, {
      id: 'u1', name: 'Times Gate',
      ip: null, hardware: 400, token: null, deviceId: null,  // learned from the page's commands / discovery
      alerts: true,        // gets rainbow alerts from plugins (e.g. Claude needs you)
      feed: null,          // id of the plugin kept updated on its screens
      edge: null,          // the page's last edge-light command, to put back after a rainbow alert
      noise: false,        // noise meter on?
      lightShow: null, lastShow: null,  // { bpm, mode, color }
      timer: null,         // { label, endsAt } while a labelled countdown runs
      score: { red: 0, blue: 0 }, brightness: 80, screenOn: true,
    }, data);
    this.assignments = this.assignments || Array(5).fill(this.feed);
    this.automatic ||= this.assignments.map(Boolean);
    this.screenContent ||= this.assignments.map(plugin => plugin ? { type: 'plugin', plugin } : { type: 'unchanged' });
    this.timings ||= {};
    this.screenPreviews ||= {};
    // Older files don't distinguish an explicit stop from a transport fault.
    // Preserve ambiguous stops until the operator explicitly resumes once.
    this.manualPause = !!(this.manualPause ?? this.outputPaused);
    delete this.outputPaused;
    if (this.manualPause && this.ip) transport.pause(this.ip);
    // Not saved: counters, timers and what's on the screens right now.
    Object.defineProperty(this, 'rt', { enumerable: false, value: {
      pages: {}, picId: null, picReset: null, sent: {}, screenThemes: {}, urgent: {}, overlay: null, running: null, pending: new Map(), generation: 0, lastSent: {}, lastRendered: {}, renderTimers: new Map(), deferred: new Map(), edgeTimer: null,
      tmEnd: null, tmRepeat: null, tmShown: false, showTimer: null, showBusy: false, showBeat: 0,
    } });
  }
  get label() { return this.name || this.id; }

  watchDevice(startup = false) {
    if (!monitoring || !this.ip) return;
    if (this.manualPause) transport.pause(this.ip);
    transport.watch(this.ip, this, startup);
    clearInterval(this.rt.refreshTimer);
    // A quick reboot can fit between two successful requests. Bound the age
    // of unchanged dashboard frames without replaying manual assignments.
    this.rt.refreshTimer = setInterval(() => {
      const rt = this.rt;
      if (!this.screenOn || rt.running || rt.overlay || transport.status(this.ip).state !== 'online') return;
      const stale = new Set(this.assignments.filter((id,i) => id && this.automatic[i] &&
        Date.now() - (rt.delivered?.[i] || 0) >= 900000));
      for (const id of stale) {
        this.assignments.forEach((owner,i) => { if (owner === id && this.automatic[i]) delete rt.sent[i]; });
        this.update(id);
      }
    }, 60000).unref();
  }
  invalidateOutput() {
    const rt = this.rt;
    rt.generation++;
    rt.pending.clear();
    this.endOverlay(false);
    for (const timer of rt.deferred.values()) clearTimeout(timer);
    rt.deferred.clear();
    rt.sent = {}; rt.lastRendered = {}; rt.lastSent = {}; rt.delivered = {};
    delete rt.themeEdge;
  }
  async restoreOutput() {
    this.invalidateOutput();
    if (!this.screenOn) {
      await this.rawSend({Command:'Channel/OnOffScreen', OnOff:0}, () => !this.screenOn);
      return;
    }
    const active = new Set(this.assignments.filter((id,i) => id && this.automatic[i]));
    await Promise.all([...active].filter(id => host.hasFeed(id)).map(id => this.update(id)));
  }

  // ----- device -----
  async rawSend(payload, valid) {
    if (!this.ip) throw new Error(`${this.label}: not connected yet — open the page and Connect once.`);
    const affected = [...new Set(require('./screen-previews').flatten(payload).filter(p => SCREEN_CMD.test(p.Command)).flatMap(targetScreens))];
    this.rt.sending ||= {}; this.rt.sendErrors ||= {};
    for (const screen of affected) { this.rt.sending[screen] = (this.rt.sending[screen] || 0) + 1; delete this.rt.sendErrors[screen]; }
    try { const reply = await transport.send(this.ip, this.hardware, payload, this.token, valid);
      if (!reply.cancelled) {
        const acceptedAt=Date.now();
        this.rt.previewTail=(this.rt.previewTail || Promise.resolve()).then(async()=>{
          const captured=await previewStore.capture(this.id,payload);
          for(const [screen,item]of Object.entries(captured)){
            if(item.kind==='native'&&item.document.NewFlag===0){
              const previous=this.screenPreviews[screen]?.document;
              if(previous){const items=new Map(previous.ItemList.map(i=>[i.TextId,i]));for(const next of item.document.ItemList)items.set(next.TextId,next);item.document={...previous,...item.document,ItemList:[...items.values()]};}
            }
            item.updatedAt=acceptedAt;this.screenPreviews[screen]=item;
          }
        }).catch(error=>log('Preview:',error.message));
        await this.rt.previewTail;
        if (reply.DeviceId && this.deviceId !== reply.DeviceId) this.deviceId = reply.DeviceId;
        save();
      }
      return reply; }
    catch (error) { for(const screen of affected)this.rt.sendErrors[screen]=error.message; throw error; }
    finally { for(const screen of affected)this.rt.sending[screen]--; }
  }
  // fromPage: a command the page (or a button) sent — other content replacing what's kept updated.
  async send(payload, fromPage = false, valid) {
    if (fragmentedAnimation(payload)) throw new Error('Multi-frame uploads must use render() or /api/device/upload as one operation');
    // The noise meter misbehaves if other content takes over the screens while it's on.
    if (this.noise && SCREEN_CMD.test(payload.Command)) {
      this.noise = false; save();
      await this.rawSend({ Command: 'Tools/SetNoiseStatus', NoiseStatus: 0 }).catch(() => {});
    }
    if (fromPage) this.observe(payload);
    const result = await this.rawSend(payload, valid);
    if (fromPage && payload.Command === 'Channel/OnOffScreen' && payload.OnOff === 1 && !result.cancelled) await this.restoreOutput();
    return result;
  }
  observe(p) {
    if (p.Command === 'Draw/CommandList') { p.CommandList.forEach(command => this.observe(command)); return; }
    const c = p.Command, rt = this.rt;
    if (c === 'Tools/SetNoiseStatus') { this.noise = p.NoiseStatus === 1; save(); }
    if (c === 'Tools/SetScoreBoard') { this.score = { red: Number(p.RedScore) || 0, blue: Number(p.BlueScore) || 0 }; save(); }
    if (c === 'Channel/SetBrightness') { this.brightness = Number(p.Brightness); save(); }
    if (c === 'Channel/OnOffScreen') { this.screenOn = p.OnOff === 1; save(); }
    if (c === 'Channel/SetRGBInfo') {
      rt.lightRevision = (rt.lightRevision || 0) + 1;
      this.stopLightShow();
      host.pageCommand(p, this.id);
      if (p.SelectLightIndex === 1) { const { LocalToken, ...edge } = p; this.edge = edge; save(); this.cancelEdgeAlert(); }
    }
    if (SCREEN_CMD.test(c)) {
      this.assign(null, targetScreens(p));
      this.stopTimerRepeat();
      if (c !== 'Tools/SetTimer') rt.tmShown = false;
      for (const screen of targetScreens(p)) this.screenContent[screen] = { type: c === 'Draw/SendHttpItemList' ? 'native' : c === 'Device/PlayGif' ? 'gif' : c.includes('Clock') ? 'clock' : 'image', command: c, clockId: p.ClockId };
      save();
    }
  }

  // Draw/SendHttpGif ids must strictly increase; shared with the page (POST /api/picid).
  async nextPicId() {
    const rt = this.rt;
    if (rt.picId === null) {
      rt.picReset = rt.picReset || this.rawSend({ Command: 'Draw/ResetHttpGifId' }).then(reply => { if (reply.cancelled) throw new Error('Picture ID reset cancelled'); rt.picId = 0; }).finally(() => { rt.picReset = null; });
      await rt.picReset;
    }
    return ++rt.picId;
  }
  resetPicId() { this.rt.picId = null; }

  // Temporary gallery content never owns a slot. The next live render restores
  // the latest data even if its key hasn't changed since the overlay began.
  endOverlay(restore = true) {
    const active = this.rt.overlay;
    if (!active) return;
    clearTimeout(active.timer);
    this.rt.overlay = null;
    const { screen, owner } = active;
    delete this.rt.sent[screen];
    if (restore && this.assignments[screen] === owner && this.automatic[screen]) {
      for (const key of ['send:'+owner,'render:'+owner]) {
        clearTimeout(this.rt.deferred.get(key));
        this.rt.deferred.delete(key);
      }
      delete this.rt.lastSent[owner];
      delete this.rt.lastRendered[owner];
      return this.update(owner);
    }
  }
  async showOverlay(screen, url, ms) {
    const rt = this.rt, owner = this.assignments[screen];
    if (this.hardware !== 402 || !this.screenOn || !owner || !this.automatic[screen] ||
        rt.urgent[screen] || rt.overlay || !(screen in rt.sent) || transport.status(this.ip).paused) return false;
    const active = rt.overlay = { screen, owner };
    const valid = () => rt.overlay === active && this.assignments[screen] === owner &&
      this.automatic[screen] && !rt.urgent[screen];
    try {
      const result = await this.rawSend(gifCommand(screen, url), valid);
      if (result.cancelled || !valid()) return false;
      active.timer = setTimeout(() => this.endOverlay(), ms);
      return true;
    } finally {
      if (!active.timer && rt.overlay === active) this.endOverlay(false);
    }
  }

  // Upload per-screen frame loops. jobs: [{ screen, frames: [canvas], x?, speed? }] (a job's own speed
  // overrides the shared one). One lane operation holds all frames until completion or cancellation.
  async sendScreens(jobs, speed, valid = () => true) {
    if(this.hardware===402 && jobs.some(j=>j.jpeg)){
      for(const j of jobs.filter(j=>j.jpeg)){
        if(!valid())return false;
        const clip=await j.jpeg();
        if(!valid())return false;
        if(clip.still){
          if(!await this.sendScreens([{screen:j.screen,frames:[clip.still]}],100,valid))return false;
        }else{
          const command=require('./pixel-upload').pixelCommand(this.deviceId,j.screen,clip);
          if((await this.send(command,false,valid)).cancelled)return false;
        }
      }
      jobs=jobs.filter(j=>!j.jpeg);
      if(!jobs.length)return true;
    }
    if (this.hardware === 402 && jobs.some(j => j.gifUrl)) {
      for (const j of jobs.filter(j => j.gifUrl)) {
        if (j.prepare) await j.prepare();
        if (!valid() || (await this.send(gifCommand(j.screen, j.gifUrl), false, valid)).cancelled) return false;
      }
      jobs = jobs.filter(j => !j.gifUrl);
      if (!jobs.length) return true;
    }
    if (jobs.some(j => !Array.isArray(j.frames) || !j.frames.length || j.frames.length > 40)) throw new Error('Animations require 1–40 frames');
    if (this.noise) { this.noise = false; save(); await this.rawSend({ Command: 'Tools/SetNoiseStatus', NoiseStatus: 0 }); }
    const ids = {};
    for (const j of jobs) ids[j.screen] = await this.nextPicId();
    const packet = (j, f) => ({ Command: 'Draw/SendHttpGif', LcdArray: [0, 1, 2, 3, 4].map(i => i === j.screen ? 1 : 0),
      PicNum: j.frames.length, PicWidth: 128, PicOffset: f, PicID: ids[j.screen], PicSpeed: j.speed || speed, PicData: tileJpeg(j.frames[f], j.x) });
    const N = Math.max(...jobs.map(j => j.frames.length));
    const commands = [];
    for (let f = 0; f < N; f++) {
      for (const j of jobs.filter(j => f < j.frames.length)) commands.push(packet(j, f));
    }
    if (!valid()) return false;
    const result = await this.rawSend(commands, valid);
    return !result.cancelled;
  }


  // ----- feeds: a plugin's screens kept up to date -----
  // A plugin's render() returns { speed, parts: [{ key, jobs: [{ screen, frames, x? }] }] } — see PLUGINS.md.
  // Updates run one at a time; requests that arrive meanwhile are merged into one more pass.
  // onError gets the error if this request's pass fails (the returned promise never rejects).
  update(what = this.feed, once = false, onError = null, screens = null) {
    const rt = this.rt;
    // Rotation may notify us while plugins are still loading. init() schedules
    // the initial render of every active assignment once the host is ready.
    if (!host || !what || (!this.screenOn && !once) || transport.status(this.ip).paused) return Promise.resolve();
    const renderEvery = this.timings[what]?.renderEveryMs || 0;
    const wait = (rt.lastRendered[what] || 0) + renderEvery - Date.now();
    if (!once && wait > 0) {
      const key = 'render:' + what;
      if (!rt.deferred.has(key)) rt.deferred.set(key, setTimeout(() => { rt.deferred.delete(key); this.update(what); }, wait));
      return Promise.resolve();
    }
    // A one-shot theme change must not wake other manual assignments of
    // the same plugin. Keep it separate from coalesced automatic updates.
    const pendingKey = screens ? what + ':' + screens.join(',') : what;
    rt.pending.set(pendingKey, { what, once, onError, screens });
    // Publish the running promise before draining even an empty or synchronously
    // failing pass. Otherwise its return value can overwrite the reset to null.
    if (!rt.running) rt.running = Promise.resolve().then(async () => {
      let edge;
      while (rt.pending.size) {
        const [key, job] = rt.pending.entries().next().value; rt.pending.delete(key);
        const id=job.what;
        const selected=i=>!job.screens || job.screens.includes(i);
        if (!this.assignments.some((owner, i) => owner === id && selected(i) && (job.once || this.automatic[i]))) continue;
        const generation = rt.generation;
        const valid = () => rt.generation === generation && this.assignments.includes(id) && (this.screenOn || job.once);
        try {
          const jpeg31=this.hardware===402 && !!this.deviceId && process.env.TG_DASHBOARD_JPEG31==='1';
          const slots = this.assignments.flatMap((owner,screen) => {
            if(owner!==id || !selected(screen))return [];
            const slot={screen,previous:rt.screenThemes[screen]};
            if(jpeg31){
              const page=rt.pages[screen];
              slot.jpeg31=true;
              slot.pageIndex=page?.id===id?page.next:0;
            }
            return [slot];
          });
          const { speed, parts, edgeColor } = await host.render(id, this.id, slots);
          rt.lastRendered[id] = Date.now();
          // A one-tile plugin can occupy any slot; fixed multi-screen layouts retain their indices.
          const allJobs = parts.flatMap(p => p.jobs);
          if (!job.screens && allJobs.length === 1 && allJobs[0].screen === 0) {
            parts[0].jobs = this.assignments.flatMap((owner, screen) => owner === id ? [{ ...allJobs[0], screen }] : []);
          }
          if (!valid()) continue;
          for (const { jobs } of parts) for (const j of jobs) {
            if (!selected(j.screen) || this.assignments[j.screen] !== id) continue;
            rt.urgent[j.screen] = !!j.urgent;
            if (rt.overlay?.screen === j.screen && (j.urgent || job.once)) {
              this.endOverlay(false);
              delete rt.lastSent[id];
            }
          }
          const changed = parts.flatMap(p => p.jobs.filter(j => selected(j.screen) && rt.overlay?.screen !== j.screen && this.assignments[j.screen] === id && (job.once || this.automatic[j.screen]) && rt.sent[j.screen] !== p.key)
            .map(j => ({ ...j, key: p.key })));
          // Keep the existing loop running if a new one would be interrupted by the gallery.
          // Initial loads, restores and urgent or manual requests must always pass.
          if (!job.once && changed.length===1 && changed[0].cycleMs && !changed[0].urgent &&
              rt.nextOverlay?.screen===changed[0].screen && changed[0].screen in rt.sent) {
            const until = rt.nextOverlay.at-Date.now();
            if (until>=-1000 && until<changed[0].cycleMs) continue;
          }
          // Let each resource page play before replacing the entire loop.
          const minimum = Math.max(this.timings[id]?.sendEveryMs || 10000, ...changed.map(j=>j.cycleMs || j.pageMs || 0));
          const sendWait = (rt.lastSent[id] || 0) + minimum - Date.now();
          if (changed.length && !job.once && sendWait > 0) {
            const key = 'send:' + id;
            if (!rt.deferred.has(key)) rt.deferred.set(key, setTimeout(() => { rt.deferred.delete(key); this.update(id); }, sendWait));
            continue;
          }
          const themes = changed.filter(j => j.theme && j.theme !== rt.screenThemes[j.screen])
            .map(j => ({screen:j.screen,from:rt.screenThemes[j.screen],to:j.theme}));
          const transition = themes.length && !job.once && require('./device-log').begin(this.ip,'theme',{plugin:id,themes});
          let delivered = false;
          try { delivered = changed.length && await this.sendScreens(changed, speed, valid) && valid(); }
          finally { if (transition) transition({delivered}); }
          if (delivered) {
            changed.forEach(j => {
              rt.sent[j.screen] = j.key;
              if(j.jpeg)rt.pages[j.screen]={id,next:(j.pageIndex+1)%j.pageCount};
              (rt.delivered ||= {})[j.screen] = Date.now();
              if (j.theme) rt.screenThemes[j.screen]=j.theme;
            });
            rt.lastSent[id] = Date.now();
            const pageKey='page:'+id;
            clearTimeout(rt.deferred.get(pageKey));
            rt.deferred.delete(pageKey);
            if(changed.some(j=>j.pageMs && this.automatic[j.screen])){
              rt.deferred.set(pageKey,setTimeout(()=>{
                rt.deferred.delete(pageKey);
                this.update(id);
              },minimum).unref());
            }
          }
          if (edgeColor !== undefined && valid()) edge = { color:edgeColor, valid, revision:rt.lightRevision };
        } catch (e) {
          log(`${this.label}: updating ${id} failed:`, e.message);
          if (transport.status(this.ip).paused) rt.pending.clear();
          if (job.onError) job.onError(e);
        }
        // Drain screens before attempting optional lighting. An RGB fault
        // must not repeatedly interrupt every subsequent restoration.
        if (!rt.pending.size && edge && edge.valid() && edge.revision === rt.lightRevision &&
            !transport.status(this.ip).paused && !(rt.edgeRetryAt > Date.now())) {
          try { await this.syncThemeEdge(edge.color, edge.valid); }
          catch (error) {
            rt.edgeRetryAt = Date.now() + 300000;
            log(this.label, 'Theme lighting deferred:', error.message);
          }
          edge = null;
        }
      }
      rt.running = null;
    });
    return rt.running;
  }
  syncRenderTimers() {
    const active = new Set(this.assignments.filter((id, i) => id && this.automatic[i]));
    for (const timer of this.rt.renderTimers.values()) clearInterval(timer);
    this.rt.renderTimers.clear();
    for (const id of active) {
      const every = this.timings[id]?.renderEveryMs;
      if (every) this.rt.renderTimers.set(id, setInterval(() => this.update(id), every));
    }
  }
  assign(id, screens = [0, 1, 2, 3, 4], automatic = true, replace = false) {
    if (!Array.isArray(screens) || screens.some(screen => !Number.isInteger(screen) || screen < 0 || screen > 4)) throw new Error('Invalid screen selection');
    const old = new Set(this.assignments.filter(Boolean));
    const active = this.rt.overlay;
    if (active && (screens.includes(active.screen) || (replace && active.owner === id))) this.endOverlay(false);
    if (replace && id) for (let screen = 0; screen < 5; screen++) {
      if (this.assignments[screen] === id && !screens.includes(screen)) {
        this.assignments[screen] = null; this.automatic[screen] = false;
        this.screenContent[screen] = { type: 'unchanged' }; delete this.rt.sent[screen]; delete this.rt.screenThemes[screen];
      }
    }
    for (const screen of screens) {
      if (this.assignments[screen] !== id) {
        delete this.rt.screenThemes[screen];
        delete this.rt.pages[screen];
      }
      this.assignments[screen] = id || null;
      this.automatic[screen] = !!id && automatic;
      this.screenContent[screen] = id ? { type: 'plugin', plugin: id } : { type: 'unchanged' };
      delete this.rt.sent[screen];
    }
    this.rt.generation++;
    this.syncRenderTimers();
    this.feed = this.automatic.every(Boolean) && this.assignments.every(x => x === this.assignments[0]) ? this.assignments[0] : null;
    save();
    for (const prior of old) host.live(prior, liveUnits(prior).length > 0);
    for (const current of new Set(this.assignments.filter((id, i) => id && this.automatic[i]))) { host.live(current, true); this.update(current); }
  }
  rememberContent(screens, content) { for (const screen of screens) { this.screenContent[screen] = structuredClone(content); if(content.document)this.screenPreviews[screen]={kind:'native',document:structuredClone(content.document),updatedAt:Date.now()}; } save(); }
  setFeed(feed) { this.assign(feed); }
  async sendOnce(what, screens) {
    if (!host.hasFeed(what)) throw new Error(`Nothing called "${what}" to show`);
    this.assign(what, screens, false);
    this.stopTimerRepeat(); this.rt.tmShown = false;
    let err = null;
    await this.update(what, true, e => { err = e; });
    if (err) throw err;
  }

  // The edge is shared by all five screens. Only a change of the global
  // accent takes ownership again after the user manually selects a light.
  async syncThemeEdge(color, valid) {
    const rt = this.rt;
    if (!color) { delete rt.themeEdge; return; }
    if (!/^#[a-f0-9]{6}$/i.test(color) || rt.themeEdge === color) return;
    const revision = rt.lightRevision;
    const current = () => valid() && this.screenOn && !rt.edgeTimer && !this.lightShow &&
      revision === rt.lightRevision;
    if (!current()) return;
    const info = await this.rawSend({Command:'Channel/GetRGBInfo'}, current);
    if (info.cancelled || !current()) return;
    const list = info.LightList?.map(zone => ({...zone}));
    if (!list?.[1] || !Number.isFinite(info.Brightness)) {
      log(this.label, 'Missing RGB settings, leaving lights unchanged');
      rt.themeEdge = color;
      return;
    }
    const solid = { SelectEffect:4, Color:color, ColorCycle:0 };
    const command = {
      Command:'Channel/SetRGBInfo', SelectLightIndex:1, OnOff:1,
      Brightness:info.Brightness, KeyOnOff:info.KeyOnOff, Color:color, ColorCycle:0,
      LightList:list,
    };
    // Firmware 402 reports only the effect per zone, and the selected
    // zone's colour and cycle at the top level.
    const edge = info.SelectLightIndex === 1 ? info : list[1];
    const alreadySet = info.OnOff === 1 && list[1].SelectEffect === 4 &&
      edge.Color?.toLowerCase() === color.toLowerCase() && edge.ColorCycle === 0;
    list[1] = solid;
    if (!alreadySet) {
      const reply = await this.rawSend(command, current);
      if (reply.cancelled || !current()) return;
    }
    rt.themeEdge = color;
    this.edge = command;
    save();
  }

  // ----- alerts -----
  // (No beep: the Times Gate accepts Device/PlayBuzzer but has no buzzer, so it's silent.)
  // Rainbow edge light for a while (2 minutes by default), then back to what the page last set.
  // Another alert restarts the wait.
  edgeAlert(ms = 2 * 60 * 1000) {
    const rt = this.rt;
    clearTimeout(rt.edgeTimer);
    rt.edgeTimer = setTimeout(() => { rt.edgeTimer = null; this.send(this.edge || EDGE_OFF).catch(() => {}); }, ms);
    const color = (this.edge && this.edge.Color) || '#ff5500';
    this.send({ Command: 'Channel/SetRGBInfo', SelectLightIndex: 1, Brightness: 100, OnOff: 1, Color: color, ColorCycle: 1,
      LightList: [{ SelectEffect: 0 }, { SelectEffect: 10, Color: color, ColorCycle: 1 }, { SelectEffect: 0 }] }).catch(() => {});
  }
  // A solid colour on the edge light for a moment (e.g. "this one" when the button box switches to
  // this unit), then back to what the page last set.
  edgeFlash(ms = 2500, color = '#00d0ff') {
    const rt = this.rt;
    clearTimeout(rt.edgeTimer);
    rt.edgeTimer = setTimeout(() => { rt.edgeTimer = null; this.send(this.edge || EDGE_OFF).catch(() => {}); }, ms);
    this.send({ Command: 'Channel/SetRGBInfo', SelectLightIndex: 1, Brightness: 100, OnOff: 1, Color: color, ColorCycle: 0,
      LightList: [{ SelectEffect: 0 }, { SelectEffect: 4, Color: color, ColorCycle: 0 }, { SelectEffect: 0 }] }).catch(() => {});
  }
  cancelEdgeAlert() { clearTimeout(this.rt.edgeTimer); this.rt.edgeTimer = null; }

  // ----- countdown timer label -----
  // The device runs the countdown; when time is up, screen 2 flashes the label. The device's alarm
  // then shows "End", so the flash is re-sent every 15 s for 3 minutes (other content stops that).
  timerStart(ms, label) {
    this.timerCancel();
    label = String(label || '').trim().slice(0, 40);
    this.timer = label && ms > 0 ? { label, endsAt: Date.now() + ms } : null;
    save();
    if (this.timer) this.scheduleTimer();
  }
  scheduleTimer() {
    const t = this.timer;
    this.rt.tmEnd = setTimeout(() => this.timerDone(t.label), Math.max(0, t.endsAt - Date.now()));
  }
  timerDone(label) {
    const rt = this.rt;
    rt.tmEnd = null; this.timer = null; save();
    this.assign(null, [1]);
    const frames = timerDoneFrames(label), until = Date.now() + 3 * 60 * 1000;
    let busy = false;
    const show = async () => { if (busy) return; busy = true; rt.tmShown = true; const generation = rt.generation; try { await this.sendScreens([{ screen: 1, frames }], TM_SPEED, () => rt.generation === generation); } catch (e) { this.stopTimerRepeat(); log(`${this.label}: timer flash failed:`, e.message); } finally { busy = false; } };
    log(`${this.label}: timer "${label}" is done.`);
    show();
    rt.tmRepeat = setInterval(() => Date.now() > until ? this.stopTimerRepeat() : show(), 15000);
  }
  stopTimerRepeat() { clearInterval(this.rt.tmRepeat); this.rt.tmRepeat = null; }
  timerCancel() { clearTimeout(this.rt.tmEnd); this.rt.tmEnd = null; this.stopTimerRepeat(); }
  async timerStop() {
    this.timerCancel();
    this.timer = null; save();
    if (this.rt.tmShown) { this.rt.tmShown = false; await this.sendScreens([{ screen: 1, frames: [blankFrame()] }], 1000); }
  }

  // ----- light show (backlight to a beat) -----
  showColour() {
    const o = this.lightShow, n = ++this.rt.showBeat;
    if (o.mode === 'rainbow') return hsv(n / 12, 1, 1);
    if (o.mode === 'pulse') {
      const rgb = [1, 3, 5].map(i => parseInt(o.color.slice(i, i + 2), 16));
      return n % 2 ? rgb : rgb.map(c => 255 - c);
    }
    return hsv(Math.random(), 1, 1);
  }
  async showStep() {
    const rt = this.rt;
    if (rt.showBusy || !this.lightShow) return;  // never queue requests up if the device is slow
    rt.showBusy = true;
    const colour = hex(this.showColour());
    await this.send({ Command: 'Channel/SetRGBInfo', SelectLightIndex: 2, Brightness: 100, OnOff: 1, Color: colour, ColorCycle: 0,
      LightList: [{ SelectEffect: 0 }, { SelectEffect: 3 }, { SelectEffect: 5, Color: colour, ColorCycle: 0 }] }).catch(() => {});
    rt.showBusy = false;
  }
  startLightShow(o) {
    clearInterval(this.rt.showTimer);
    if (host) host.pageCommand({ Command: 'Engine/LightShow' }, this.id);
    const bpm = Math.max(30, Math.min(240, Number(o.bpm) || 120));
    this.lightShow = this.lastShow = { bpm, mode: String(o.mode || 'random'), color: /^#[0-9a-f]{6}$/i.test(o.color) ? o.color : '#ff5500' };
    save();
    this.showStep();
    this.rt.showTimer = setInterval(() => this.showStep(), 60000 / bpm);
  }
  stopLightShow() {
    clearInterval(this.rt.showTimer); this.rt.showTimer = null;
    if (this.lightShow) { this.lightShow = null; save(); }
  }

  // Stop everything running for this unit (it's being removed).
  shutdown() {
    clearInterval(this.rt.refreshTimer);
    if (this.ip) transport.unwatch(this.ip, this);
    this.endOverlay(false);
    this.rt.generation++; this.rt.pending.clear();
    for (const timer of this.rt.deferred.values()) clearTimeout(timer);
    this.rt.deferred.clear();
    for (const timer of this.rt.renderTimers.values()) clearInterval(timer);
    this.rt.renderTimers.clear();
    this.timerCancel(); this.cancelEdgeAlert(); this.stopLightShow();
    if (this.feed) { const f = this.feed; this.feed = null; host.live(f, liveUnits(f).length > 0); }
  }

  summary() {
    const { id, name, ip, hardware, deviceId, alerts, feed } = this;
    return { id, name, ip, hardware, deviceId, alerts, feed, assignments: this.assignments.slice() };
  }
}

// ---------- the units ----------
let units = [];
const save = () => { fs.writeFileSync(STATE_FILE + '.tmp', JSON.stringify({ units }, null, 2)); fs.renameSync(STATE_FILE + '.tmp', STATE_FILE); };

(function load() {
  let saved = {};
  try { saved = JSON.parse(fs.readFileSync(STATE_FILE, 'utf8')); } catch {}
  if (Array.isArray(saved.units)) units = saved.units.map(u => new Unit(u));
  else if (saved.device || saved.feed) {
    // engine.json from before there were several units: it becomes unit 1.
    const { device, place, beep, rainbow, ...rest } = saved;
    units = [new Unit({ ...rest, id: 'u1', name: 'Times Gate', ...(device || {}) })];
  }
})();

const findUnit = id => units.find(u => u.id === id);
// A unit by id; without an id, the first one (so a single Times Gate needs no ids anywhere).
function unit(id) {
  const u = id ? findUnit(id) : units[0];
  if (!u) throw Object.assign(new Error(id ? `No Times Gate "${id}"` : 'No Times Gate set up yet: open the page and Connect.'), { status: 404 });
  return u;
}
// 'all' (or an array) → every unit / those; one id → that unit; nothing → the first.
function unitsFor(sel) {
  if (sel === 'all') return units.slice();
  if (Array.isArray(sel)) return sel.map(unit);
  return [unit(sel)];
}
const liveUnits = pluginId => units.filter(u => u.assignments.some((id, i) => id === pluginId && u.automatic[i]));

function addUnit({ name, ip, hardware, deviceId } = {}) {
  const same = units.find(u => (deviceId && u.deviceId === Number(deviceId)) || (ip && u.ip === ip));
  if (same) return same;
  const n = Math.max(0, ...units.map(u => Number(u.id.slice(1)) || 0)) + 1;
  const u = new Unit({ id: 'u' + n, name: String(name || `Times Gate ${n}`).slice(0, 30), ip: ip || null,
    hardware: Number(hardware) || 400, deviceId: Number(deviceId) || null });
  units.push(u); save();
  u.watchDevice();
  log(`Added ${u.label} (${u.id})${ip ? ' at ' + ip : ''}.`);
  return u;
}
function updateUnit(id, o) {
  const u = unit(id);
  if (typeof o.name === 'string' && o.name.trim()) u.name = o.name.trim().slice(0, 30);
  if (typeof o.alerts === 'boolean') u.alerts = o.alerts;
  if (Number.isFinite(Number(o.deviceId)) && o.deviceId) u.deviceId = Number(o.deviceId);
  save();
  return u;
}
function removeUnit(id) {
  const u = unit(id);
  u.shutdown();
  units = units.filter(x => x !== u); save();
  log(`Removed ${u.label}.`);
}

// The page's commands tell us each unit's address. Without a unit id (an older page) the unit is
// found by IP, or created.
function learnDevice(unitId, ip, hardware, token) {
  let u = unitId ? findUnit(unitId) : units.find(x => x.ip === ip) || (units.length === 1 && !units[0].ip ? units[0] : null);
  if (!u) u = addUnit({ ip, hardware });
  const d = { ip, hardware: Number(hardware) || 400, token: Number.isFinite(token) ? token : null };
  if (u.ip !== d.ip || u.hardware !== d.hardware || u.token !== d.token) {
    const moved = u.ip !== d.ip;
    if (moved && u.ip) { transport.unwatch(u.ip, u); u.invalidateOutput(); }
    Object.assign(u, d); save();
    if (moved) u.watchDevice();
  }
  return u;
}

// A plugin calls this (tg.update) when its data changes: redraw every unit showing it.
function feedChanged(pluginId) { liveUnits(pluginId).forEach(u => u.update(pluginId)); }
// A plugin is turned off or removed.
function stopFeedEverywhere(pluginId) { liveUnits(pluginId).forEach(u => u.assign(null, u.assignments.flatMap((id, i) => id === pluginId ? [i] : []))); }

// Plugin alerts go to every unit with alerts on (or the one given).
const alertUnits = sel => sel ? unitsFor(sel) : units.filter(u => u.alerts);
const edgeAlert = (ms, sel) => alertUnits(sel).forEach(u => u.edgeAlert(ms));
// Any command from a plugin: to the given unit(s), or all of them. Resolves to the first reply.
function pluginCommand(payload, u, owner) {
  if (!owner || !SCREEN_CMD.test(payload.Command) || payload.Command === 'Draw/ResetHttpGifId') return payload;
  if (payload.Command === 'Draw/CommandList') {
    const commands = payload.CommandList.map(p => pluginCommand(p, u, owner)).filter(Boolean);
    return commands.length ? { ...payload, CommandList: commands } : null;
  }
  const allowed = u.assignments.flatMap((id, i) => id === owner ? [i] : []);
  if (Array.isArray(payload.LcdArray)) {
    const mask = payload.LcdArray.map((on, i) => on && allowed.includes(i) ? 1 : 0);
    return mask.some(Boolean) ? { ...payload, LcdArray: mask } : null;
  }
  if (Number.isInteger(payload.LcdIndex)) return allowed.includes(payload.LcdIndex) ? payload : null;
  if (allowed.length !== 5) throw new Error('Global display command requires all five screen assignments');
  return payload;
}
async function sendTo(payload, sel, owner) {
  const replies = await Promise.all(unitsFor(sel || 'all').map(async u => {
    const command = pluginCommand(payload, u, owner);
    const generation = u.rt.generation;
    return command ? u.send(command, false, owner ? () => u.rt.generation === generation : undefined).catch(e => ({ error: e.message })) : { skipped: true };
  }));
  return replies[0];
}
const stopLightShow = sel => unitsFor(sel || 'all').forEach(u => u.stopLightShow());

// ---------- built-in actions (for buttons; listed with the plugins' actions) ----------
// Each sends what the page would, through observe(), so everything stays in step.
const pageSend = (u, p) => u.send(p, true);
const score = (u, red, blue) => pageSend(u, { Command: 'Tools/SetScoreBoard', RedScore: Math.max(0, Math.min(999, red)), BlueScore: Math.max(0, Math.min(999, blue)) });
const bright = (u, v) => pageSend(u, { Command: 'Channel/SetBrightness', Brightness: Math.max(0, Math.min(100, v)) });
async function timer(u, minutes) {
  await pageSend(u, { Command: 'Tools/SetTimer', Minute: minutes, Second: 0, Status: 1 });
  u.timerStart(minutes * 60000, '');
}
function cycleFeed(u, dir) {
  const feeds = host.feedIds();
  if (!feeds.length) return;
  const i = feeds.indexOf(u.feed);
  const next = i < 0 ? (dir > 0 ? 0 : feeds.length - 1) : (i + dir + feeds.length) % feeds.length;
  u.setFeed(feeds[next]);
}
const CORE_ACTIONS = {
  'core.next':        ['Screens: next feature', u => cycleFeed(u, 1)],
  'core.prev':        ['Screens: previous feature', u => cycleFeed(u, -1)],
  'core.brightUp':    ['Brightness up', u => bright(u, u.brightness + 10)],
  'core.brightDown':  ['Brightness down', u => bright(u, u.brightness - 10)],
  'core.screen':      ['Screen on/off', u => pageSend(u, { Command: 'Channel/OnOffScreen', OnOff: u.screenOn ? 0 : 1 })],
  'core.redUp':       ['Score: Red +1', u => score(u, u.score.red + 1, u.score.blue)],
  'core.redDown':     ['Score: Red −1', u => score(u, u.score.red - 1, u.score.blue)],
  'core.blueUp':      ['Score: Blue +1', u => score(u, u.score.red, u.score.blue + 1)],
  'core.blueDown':    ['Score: Blue −1', u => score(u, u.score.red, u.score.blue - 1)],
  'core.scoreReset':  ['Score: reset', u => score(u, 0, 0)],
  'core.timer1':      ['Timer: 1 minute', u => timer(u, 1)],
  'core.timer5':      ['Timer: 5 minutes', u => timer(u, 5)],
  'core.timer10':     ['Timer: 10 minutes', u => timer(u, 10)],
  'core.timer25':     ['Timer: 25 minutes', u => timer(u, 25)],
  'core.timerStop':   ['Timer: stop', async u => { await pageSend(u, { Command: 'Tools/SetTimer', Minute: 0, Second: 0, Status: 0 }); await u.timerStop(); }],
  'core.lightShow':   ['Light show on/off', u => u.lightShow ? u.stopLightShow() : u.startLightShow(u.lastShow || { bpm: 120, mode: 'random' })],
};
const coreActions = () => Object.entries(CORE_ACTIONS).map(([id, [label]]) => ({ id, plugin: 'core', label }));
// sel: a unit id, 'all', or nothing (the first unit).
function runCoreAction(id, sel) {
  const a = CORE_ACTIONS[id];
  if (!a) throw Object.assign(new Error(`No action "${id}"`), { status: 404 });
  return Promise.all(unitsFor(sel).map(u => a[1](u)));
}

// ---------- page API ----------
function state(unitId) {
  const u = unitId ? findUnit(unitId) || units[0] : units[0];
  const base = { units: units.map(x => x.summary()), plugins: host ? host.states(u && u.id) : {} };
  if (!u) return { ...base, unit: null, deviceKnown: false };
  const { feed, noise, lightShow, timer, score, brightness, screenOn } = u;
  const connection = transport.status(u.ip);
  connection.total = u.assignments.filter((id,i) => id && u.automatic[i]).length;
  connection.synced = u.assignments.filter((id,i) => id && u.automatic[i] && i in u.rt.sent && !u.rt.sendErrors?.[i]).length;
  return { ...base, assignments: u.assignments, automatic: u.automatic, screenContent: u.screenContent, screenPreviews:u.screenPreviews, sending:u.rt.sending || {}, sendErrors:u.rt.sendErrors || {}, timings: u.timings, transport: connection, screenThemes:u.rt.screenThemes, unit: u.id, deviceKnown: !!u.ip, feed, noise, lightShow, timer, score, brightness, screenOn };
}
function setOptions(unitId, o) {
  const u = unit(unitId);
  if (o.pauseTransport) { transport.pause(u.ip); u.manualPause = true; save(); u.invalidateOutput(); }
  if (o.resumeTransport) { u.manualPause = false; save(); transport.resume(u.ip); }
  if (o.timing) { const prior = u.timings[o.timing.plugin] || {}; u.timings[o.timing.plugin] = { sendEveryMs: Math.max(1000, Number(o.timing.sendEveryMs ?? prior.sendEveryMs) || 10000), renderEveryMs: Number(o.timing.renderEveryMs ?? prior.renderEveryMs) > 0 ? Math.max(1000, Number(o.timing.renderEveryMs ?? prior.renderEveryMs)) : 0 }; u.syncRenderTimers(); save(); }
  if (o.assignment) {
    const { plugin, screens } = o.assignment;
    if (plugin && !host.hasFeed(plugin)) throw new Error('Unknown plugin');
    u.assign(plugin, screens, true, !!o.assignment.replace);
  }
  if ('feed' in o && o.feed !== u.feed) u.setFeed(o.feed && host.hasFeed(o.feed) ? o.feed : null);
}

function init(pluginHost, { monitor = false } = {}) {
  host = pluginHost;
  monitoring = monitor;
  // Carry on with whatever was running before the restart.
  for (const u of units) {
    u.watchDevice(true);
    u.syncRenderTimers();
    if (u.timer && u.timer.endsAt > Date.now()) u.scheduleTimer();
    else if (u.timer) { u.timer = null; save(); }
    if (u.lightShow) u.startLightShow(u.lightShow);
    for (const id of new Set(u.assignments.filter((id, i) => id && u.automatic[i]))) {
      if (monitoring) { if (host.hasFeed(id)) host.live(id, true); }
      else setTimeout(() => { if (host.hasFeed(id)) { host.live(id, true); u.update(id); } }, 3000);
    }
  }
}

module.exports = {
  init, unit, units: () => units.map(u => u.summary()), addUnit, updateUnit, removeUnit, learnDevice,
  state, setOptions, feedChanged, stopFeedEverywhere, liveUnits: id => liveUnits(id).map(u => u.id),
  edgeAlert, sendTo, stopLightShow, coreActions, runCoreAction,
};
