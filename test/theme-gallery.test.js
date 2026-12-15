const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const dir=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'tg-gallery-'));
process.env.TG_DASHBOARD_DATA_DIR=dir;
test.after(()=>fs.rmSync(dir,{recursive:true,force:true}));

const {createCanvas}=require('@napi-rs/canvas');
const {themes,tile,motionFrame}=require('../dashboard/art');
const {rendererScript}=require('../dashboard/theme-gallery');
const {widgets,edit,preferences}=require('../dashboard/theme-settings');
const {advance,reconcile,choose}=require('../dashboard/rotation');
const names=Object.keys(themes);
const unit={id:'u1',name:'Test',assignments:widgets.slice()};
const other={...unit,id:'u2'};
const units=[unit,other];
const initial={theme:'Terminal',themeMinutes:5,randomScreens:true};
const change=(s,action,params={})=>edit(s,units,'u1',{action,revision:preferences(s,'u1').revision,...params});
const pixels=c=>Buffer.from(c.getContext('2d').getImageData(0,0,128,128).data);

test('browser renderer matches server pixels for every theme and widget, using the same Canvas backend',()=>{
  const context=vm.createContext({window:{}});
  vm.runInContext(rendererScript(),context);
  vm.runInContext(fs.readFileSync(path.join(__dirname,'../public/theme-demo.js'),'utf8'),context);
  const browser=context.window.TGRenderer;
  // Python scenes have a separate preview endpoint, not a browser Canvas implementation.
  assert.deepEqual(Object.keys(browser.v3),Object.keys(require('../dashboard/renderer').v3));
  const canvasNames=names.filter(name=>!Object.hasOwn(browser.v3,name));
  assert.deepEqual(Object.keys(browser.themes),canvasNames);
  const canvas=createCanvas(128,128);
  for (const mode of ['active','idle','error']) {
    const samples=context.themeDemo(mode);
    for (const id of widgets) for (const name of canvasNames) {
      const data=samples[id].slides?.[0] || samples[id];
      const {moving,period,delay}=browser.timing(id,name);
      const time=moving ? period*.375 : period*5/8;
      browser.drawFrame(canvas,id,data,name,time);
      const reference=moving?motionFrame(createCanvas(128,128),id,data,name,.375):tile(id,data,name,period?5:0);
      assert.ok(pixels(canvas).equals(pixels(reference)),[id,name,mode].join(' '));
    }
  }
});

test('one to five enabled themes fill every slot with maximum diversity across round boundaries',()=>{
  for (let count=1;count<=5;count++) {
    let state=change(initial,'disable',{names:names.slice(count)});
    for (let i=0;i<30;i++) {
      const previous=state.screenThemes;
      state=advance(state,themes,0,units);
      assert.deepEqual(new Set(state.screenThemes),new Set(names.slice(0,count)));
      if (previous && count>1) assert.ok(previous.every((n,i)=>state.screenThemes[i]!==n));
    }
  }
});

test('matching respects narrow pools, pins and unavoidable repeats',()=>{
  const pools=[['a','b','c'],['a','b'],['b'],['c','d'],['d','e']];
  assert.deepEqual(choose(pools,[],pools,[]),['c','a','b','d','e']);
  assert.deepEqual(choose(pools,[],pools,[null,'b','b',null,'e']),['a','b','b','c','e']);
});

test('pinning does not reshuffle neighbours, widget rules follow assignments, screen rules stay local',()=>{
  let state=advance(initial,themes,0,units);
  const before=state.screenThemes;
  state=reconcile(change(state,'pin',{theme:'Bento Shift',screen:1}),units);
  assert.deepEqual(state.unitRounds.u1.row,before.with(1,'Bento Shift'));
  assert.equal(state.unitRounds.u2,undefined);
  state=change(state,'rules',{theme:'Outrun',widgets:['calendar'],screens:[4]});
  const moved={...unit,assignments:['calendar','paseo','uptime','host-resources','github-activity']};
  const seen=new Set();
  for(let i=0;i<100;i++){
    state=advance(JSON.parse(JSON.stringify(state)),themes,100,[moved,other]);
    const row=state.unitRounds.u1.row;
    assert.equal(row[1],'Bento Shift');
    assert.notEqual(row[0],'Outrun');
    assert.notEqual(row[4],'Outrun');
    assert.ok(!state.unitRounds.u2.queues[2].includes('Outrun'));
    assert.ok(state.unitRounds.u2.queues[4].includes('Outrun'));
    assert.equal(new Set(row).size,5);
    seen.add(row[2]);
  }
  assert.ok(seen.has('Outrun'));
  assert.ok(seen.size>=names.length-2);
});

test('invalid edits and empty pools are rejected before mutating preferences',()=>{
  assert.throws(()=>change(initial,'disable',{names}));
  assert.throws(()=>change(initial,'onlyFavorites'));
  assert.throws(()=>change(initial,'favorite',{theme:'__proto__'}));
  const state=change(initial,'favorite',{theme:'Outrun'});
  const one=change(state,'onlyFavorites');
  assert.throws(()=>change(one,'rules',{theme:'Outrun',widgets:['uptime'],screens:[]}));
  assert.throws(()=>change(one,'rules',{theme:'Outrun',widgets:[],screens:[3]}));
  assert.equal(preferences(one,'u1').excluded.length,names.length-1);
  assert.equal(initial.themePreferences,undefined);
});

test('gallery reads are local, contain display data only, and never request an update',()=>{
  const dashboard=require('../dashboard');
  let updates=0;
  const panels=widgets.map(id=>dashboard({id,settings:{token:'hidden-token',clientSecret:'hidden-secret'},
    units:()=>units,update:()=>updates++,log(){},isLive:()=>false}));
  try {
    const call=(method,path,body)=>dashboard.gallery({method,path,body,unit:'u1',local:true},units);
    assert.throws(()=>dashboard.gallery({method:'GET',path:'/data'},units),{status:403});
    assert.deepEqual(Object.keys(call('GET','/').colors),names);
    const data=call('GET','/data');
    assert.deepEqual(Object.keys(data),widgets);
    assert.doesNotMatch(JSON.stringify(data),/hidden-token|hidden-secret/);
    const prefs=call('GET','/settings');
    assert.equal(prefs.revision,0);
    assert.equal(fs.existsSync(path.join(dir,'dashboard.json')),false);
    call('PATCH','/settings',{action:'favorite',theme:'Outrun',revision:0});
    assert.equal(updates,0);
    assert.throws(()=>call('PATCH','/settings',{action:'exclude',theme:'Outrun',revision:0}),{status:409});
    call('POST','/apply',{action:'pin',screen:1,theme:'Bento Shift',revision:1});
    assert.equal(panels[1].render('u1',[{screen:1}]).parts[0].jobs[0].theme,'Bento Shift');
    assert.equal(panels[1].render('u2',[{screen:1}]).parts[0].jobs[0].theme,'Midnight');
    const stored=JSON.parse(fs.readFileSync(path.join(dir,'dashboard.json')));
    assert.deepEqual(stored.themePreferences.favorites,['Outrun']);
    assert.equal(stored.themePreferences.units.u1[1].pinned,'Bento Shift');
    const next=advance({...stored,randomScreens:true},themes,100,units);
    assert.equal(next.unitRounds.u1.row[1],'Bento Shift');
    const manual=change(next,'apply',{screen:'all',theme:'Outrun'});
    assert.ok(reconcile(manual,units).unitRounds.u1.row.every(n=>n==='Outrun'));
    assert.equal(advance(manual,themes,200,units).unitRounds.u1,undefined);
  } finally { panels.forEach(panel=>panel.stop()); }
});

test('a scoped one-shot update leaves the other manual assignment untouched',async t=>{
  process.env.TG_STATE_FILE=path.join(dir,'engine.json');
  process.env.TG_MEDIA_UPLOAD_DIR=dir;
  const engine=require('../engine');
  const sent=[];
  t.mock.method(require('../device-transport'),'send',async (_,__,command)=>{
    sent.push(command);
    return {ReturnCode:0};
  });
  engine.init({live(){},hasFeed:()=>true,render(id,unit,slots){
    return {parts:slots.map(({screen})=>({key:'new',jobs:[{screen,theme:'Outrun',gifUrl:'http://example.test/preview.gif'}]}))};
  }});
  const u=engine.addUnit({ip:'127.0.0.2',hardware:402});
  t.after(()=>u.shutdown());
  u.assign('calendar',[0,2],false);
  await u.update('calendar',true,null,[0]);
  assert.deepEqual(sent.map(p=>p.LcdArray),[[1,0,0,0,0]]);
  assert.deepEqual(u.assignments,['calendar',null,'calendar',null,null]);
  assert.deepEqual(u.automatic,Array(5).fill(false));
});

test('personal rotation survives restart and expires only temporary overrides on the next tick',t=>{
  const now=Date.now();
  t.mock.timers.enable({apis:['Date','setTimeout'],now});
  const file=path.join(dir,'dashboard.json');
  fs.writeFileSync(file,JSON.stringify({theme:'Terminal',themeMinutes:1}));
  function boot() {
    delete require.cache[require.resolve('../dashboard')];
    const dashboard=require('../dashboard');
    const plugin=dashboard({id:'calendar',settings:{theme:'Sakura'},units:()=>units,update(){},log(){}});
    const apply=(revision,action,theme,screen)=>dashboard.gallery({
      method:'POST',path:'/apply',unit:'u1',local:true,body:{revision,action,theme,screen}
    },units);
    return {plugin,apply,info:()=>plugin.state('u1').rotation};
  }
  const first=boot();
  first.apply(0,'pin','Bento Shift',1);
  first.plugin.routes['POST /config']({body:{randomScreens:true},local:true,unit:'u1'});
  first.apply(1,'apply','Bascules',4);
  const saved=first.info();
  first.plugin.stop();
  const second=boot();
  t.after(()=>second.plugin.stop());
  assert.deepEqual(second.info(),saved);
  t.mock.timers.tick(60000);
  assert.deepEqual(second.info().overrides,[null,'Bento Shift',null,null,null]);
  assert.equal(second.info().screenThemes[1],'Bento Shift');
  assert.equal(new Set(second.info().screenThemes).size,5);
  second.plugin.routes['POST /config']({body:{randomScreens:false},local:true,unit:'u1'});
  assert.equal(second.plugin.render('u1',[{screen:2}]).parts[0].jobs[0].theme,'Sakura');
});

test('preview scheduler only paints visible canvases, reuses static frames and pauses',()=>{
  let observer, frame, time=0;
  const painted=[];
  const context=vm.createContext({
    performance:{now:()=>time},
    document:{hidden:false,addEventListener(){}},
    IntersectionObserver:class {
      constructor(fn) { observer=fn; }
      observe(){} disconnect(){} takeRecords(){}
    },
    requestAnimationFrame:fn=>{ frame=fn;return 1; },
    cancelAnimationFrame:()=>{frame=null;},
    setTimeout:fn=>{frame=fn;return 1;},clearTimeout(){}
  });
  vm.runInContext(fs.readFileSync(path.join(__dirname,'../public/theme-preview.js'),'utf8'),context);
  const player=context.themePreviews({
    timing:(id,name)=>({period:name==='static'?0:5000,moving:true,delay:1000/33}),
    drawFrame:(canvas,id,data,name)=>painted.push(name)
  });
  const targets=['static','motion','hidden'].map(theme=>({dataset:{id:'paseo',theme},isConnected:true,
    getContext:()=>({clearRect(){}})}));
  const draw=()=>{time+=200;const fn=frame;frame=null;fn?.(time);};
  player.run(true);
  player.observe({matches:()=>false,querySelectorAll:()=>targets});
  player.setData({paseo:{rows:[{}]}});
  observer(targets.map((target,i)=>({target,isIntersecting:i<2})));
  draw();draw();draw();
  assert.deepEqual(painted,['static','motion','motion','motion']);
  observer([{target:targets[1],isIntersecting:false}]);
  draw();draw();
  assert.equal(painted.length,4);
  player.pause(true);
  observer([{target:targets[1],isIntersecting:true}]);
  draw();draw();
  assert.equal(painted.length,4);
  player.run(false);
  assert.equal(frame,null);
});

test('retired scenes disappear from the catalogue, saved overrides and decks without rerolling neighbours',t=>{
  const removed=['Minimal','Neon Pulse','Metro Map','Daily Press','Departures','Koi Patrol',
    'Southpaw','Snap Choir','Last Grain','Silk Drop','String Theory'];
  for (const n of removed) assert.ok(!names.includes(n),n);
  const old=advance(initial,themes,Date.now(),units);
  old.theme='Neon Pulse';
  old.screenThemes=['Lava Lab','Last Grain','Newton','Regalia','Terminal'];
  old.round.deck.push(...removed);
  old.themePreferences={revision:8,favorites:['Bento Shift','Southpaw'],excluded:['Minimal','Outrun'],
    byWidget:{paseo:['Koi Patrol','Terminal']},units:{u1:[{pinned:'Sonar'},{manual:'Last Grain'},{excluded:['Silk Drop']},{pinned:'Snap Choir'},{}]}};
  old.unitRounds={u1:{row:old.screenThemes,fixed:[null,null,null,null,null],queues:widgets.map(()=>removed)}};
  const file=path.join(dir,'dashboard.json');
  fs.writeFileSync(file,JSON.stringify(old));
  delete require.cache[require.resolve('../dashboard')];
  const dashboard=require('../dashboard');
  const panel=dashboard({id:'calendar',settings:{theme:'Daily Press',animate:false},units:()=>units,update(){},log(){}});
  t.after(()=>panel.stop());
  const saved=JSON.parse(fs.readFileSync(file));
  assert.equal(saved.theme,'Midnight');
  assert.equal(saved.nextThemeAt,old.nextThemeAt);
  assert.deepEqual(saved.screenThemes.with(1,null),old.screenThemes.with(1,null));
  assert.deepEqual(saved.themePreferences.favorites,['Bento Shift']);
  assert.deepEqual(saved.themePreferences.byWidget.paseo,['Terminal']);
  assert.equal(saved.unitRounds.u1.row[0],'Sonar');
  assert.equal(new Set(saved.screenThemes).size,5);
  for (const n of removed) assert.ok(!JSON.stringify(saved).includes(n),n);
  assert.equal(panel.routes['GET /config']({local:true}).theme,'');
  assert.equal(panel.render('u1',[{screen:0}]).parts[0].jobs[0].theme,'Sonar');
  assert.equal(require('../dashboard/rotation').restore(saved,themes,units),saved);
});

test('removing the sole allowed theme leaves a valid replacement for every screen',()=>{
  const state={...initial,theme:'Minimal',screenThemes:Array(5).fill('Minimal'),
    themePreferences:{excluded:names,byWidget:{uptime:['Midnight']},units:{u1:[{}, {excluded:['Midnight']},{},{},{}]}}};
  const restored=require('../dashboard/rotation').restore(state,themes,units);
  assert.deepEqual(restored.screenThemes,Array(5).fill('Midnight'));
  assert.doesNotThrow(()=>change(restored,'favorite',{theme:'Midnight'}));
});
