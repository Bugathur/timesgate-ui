const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const dir=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'rotation-'));
process.env.TG_MEDIA_DATA_DIR=dir;
process.env.TG_MEDIA_UPLOAD_DIR=dir;
process.env.TG_STATE_FILE=path.join(dir,'engine.json');
fs.mkdirSync(path.join(dir,'library'));
const {createSync,pick,defaults}=require('../gallery-sync');
const transport=require('../device-transport');
const sent=[];
transport.send=async(ip,hw,cmd,token,valid)=>{ if(valid&&!valid())return {cancelled:true};sent.push(cmd);return {ReturnCode:0}; };
const engine=require('../engine');
let key='v1',urgent=false;
engine.init({states:()=>({}),live(){},hasFeed:()=>true,render:async id=>({parts:[{key,jobs:[{screen:0,urgent,cycleMs:id==='host-resources'?45000:0,gifUrl:'http://local/'+key}]}]})});
test('rotation preserves slot ownership, restores latest, yields to alerts and manual replacement',async t=>{
  const u=engine.addUnit({ip:'127.0.0.3',hardware:402});
  t.after(()=>u.shutdown());
  u.assign('paseo',[2]);await u.rt.running;
  assert.equal(sent[0].FileName[0],'http://local/v1');
  assert.equal(await u.showOverlay(2,'http://local/art',5000),true);
  assert.deepEqual(sent[1].LcdArray,[0,0,1,0,0]);
  assert.equal(u.assignments[2],'paseo');
  key='v2';await u.update('paseo');assert.equal(sent.length,2);
  await u.endOverlay();assert.equal(sent.at(-1).FileName[0],'http://local/v2');
  await u.showOverlay(2,'http://local/art',5000);
  urgent=true;await u.update('paseo');assert.equal(sent.at(-1).FileName[0],'http://local/v2');
  assert.equal(await u.showOverlay(2,'http://local/art',5000),false);
  urgent=false;await u.update('paseo');
  await u.showOverlay(2,'http://local/art',5000);
  u.assign(null,[2]);assert.equal(u.rt.overlay,null);
});
test('resume a partial page and skip repeats, hidden or disabled categories',async()=>{
  const files=new Set();
  const api={bridge:async()=>[{id:1},{id:20}],accountState:()=>({connected:false}),diskUsage:async()=>0,
    known:id=>files.has(id),browse:async()=>({items:[{FileId:'a'},{FileId:'b'}],next:3}),
    remote:async item=>{files.add(item.FileId);return {id:item.FileId,status:'decoded',frames:2};}};
  const sync=createSync({},api,engine);
  sync.configure({action:'start'});await sync.step();
  sync.configure({action:'pause'});await sync.step();assert.equal(files.size,1);
  const resumed=createSync({},api,engine);resumed.configure({action:'start'});
  await resumed.step();assert.equal(files.size,2);
  await resumed.step();assert.equal(resumed.status().remaining,11);
  for(let i=0;i<30;i++)await resumed.step();
  assert.equal(resumed.status().running,false);
  assert.equal(resumed.status().stats.downloaded,2);
  const candidates=['a','b','c'].map(id=>({id,status:'decoded',frames:2}));
  assert.equal(pick(candidates,{...defaults,blocked:['b']},['a']).id,'c');
  assert.equal(pick(candidates,{...defaults,favoritesOnly:true},[]),undefined);
});
test('bulk import index survives reload, renames and deletion',async t=>{
  const python=process.env.TG_SERVOOM_PYTHON||'/opt/servoom/bin/python';
  if(!fs.existsSync(python))return t.skip('No decoder');
  const media=require('../media-library');
  const old=global.fetch;
  t.after(()=>{global.fetch=old;});
  const gif=require('node:child_process').execFileSync(python,['-c',"from PIL import Image; import sys; Image.new('RGB',(16,16),'red').save(sys.stdout.buffer,format='GIF',save_all=True,append_images=[Image.new('RGB',(16,16),'green')],duration=120)"]);
  global.fetch=async()=>new Response(gif);
  process.env.TG_RESOURCE_BASE_URL='http://test';
  const a=await media.remote({FileId:'group1/abc',FileName:'a'},'sync');
  assert.equal(a.frames,2);
  assert.match(await media.playbackUrl(a.id),/square.gif$/);
  media.rename(a.id,'updated');
  delete require.cache[require.resolve('../media-library')];
  const loaded=require('../media-library');
  assert.equal(loaded.get(a.id).name,'updated');assert.equal(loaded.known('group1/abc'),true);
  loaded.remove(a.id);assert.equal(loaded.known('group1/abc'),false);
});
test.after(()=>fs.rmSync(dir,{recursive:true,force:true}));

test('three hosts: no interrupted cycle, random interval, one prompt restore, no duplicate send',async t=>{
  t.mock.timers.enable({apis:['Date','setTimeout'],now:Date.UTC(2026,11,12)});
  const u=engine.addUnit({ip:'127.0.0.5',hardware:402});
  t.after(()=>u.shutdown());
  const localEngine={units:()=>[{id:u.id}],unit:()=>u};
  const media={animations:()=>['a','b'].map(id=>({id,frames:3,status:'decoded'})),
    playbackUrl:async id=>'http://local/gallery-'+id};
  const sync=createSync({},media,localEngine);
  t.after(()=>sync.stop());
  const random=t.mock.method(Math,'random',()=>0);
  assert.deepEqual(defaults.screens,[0,1,2,3,4]);
  assert.equal(defaults.seconds,8);
  sync.configure({rotation:true,every:defaults.every,jitter:defaults.jitter,seconds:defaults.seconds,screens:[3]});
  assert.equal(sync.status().nextShow-Date.now(),180000);
  sent.length=0;urgent=false;key='node1-node2-node3';
  u.assign('host-resources',[3]);await u.rt.running;
  const advance=async ms=>{t.mock.timers.tick(ms);await u.rt.running;};
  await advance(140000);
  key='new';await u.update('host-resources');
  // A 45s loop started here would be interrupted after 40s.
  await advance(39999);await sync.rotate();
  assert.equal(sent.length,1);
  random.mock.mockImplementation(()=>0.99999);
  await advance(1);await sync.rotate();
  assert.equal(sync.status().nextShow-Date.now(),360000);
  assert.equal(sent.length,2);
  assert.match(sent.at(-1).FileName[0],/gallery-/);
  key='latest';await u.update('host-resources');
  await advance(7999);assert.equal(sent.length,2);
  await advance(1);assert.equal(sent.length,3);
  assert.equal(sent.at(-1).FileName[0],'http://local/latest');
  assert.ok(sent.every(cmd=>cmd.LcdArray.join()==='0,0,0,1,0'));
  key='other';await u.update('host-resources');
  await advance(44999);assert.equal(sent.length,3);
  await advance(1);assert.equal(sent.length,4);
  await advance(60000);await sync.rotate();assert.equal(sent.length,4);
  sync.configure({rotation:false});
  assert.equal(u.rt.nextOverlay,null);
});

test('multi-screen rotation reserves a random panel, visits each once and rechecks alerts',async t=>{
  t.mock.timers.enable({apis:['Date'],now:Date.UTC(2026,11,13)});
  t.mock.method(Math,'random',()=>0);
  const shown=[];
  const u={assignments:['uptime','paseo','calendar','host-resources','github-activity'],
    automatic:Array(5).fill(true),rt:{sent:Array(5).fill(true),urgent:{}},
    async showOverlay(i){shown.push(i);return true;}};
  const devices={units:()=>[{id:'test'}],unit:()=>u};
  const media={animations:()=>[{id:'demo',frames:2,status:'decoded'}],playbackUrl:async()=>'/demo'};
  let sync=createSync({},media,devices);
  t.after(()=>sync.stop());
  const screens=[0,1,2,3,4];
  sync.configure({rotation:true,every:180,jitter:0,screens});
  const advance=async()=>{t.mock.timers.tick(180000);await sync.rotate();};
  for(let n=0;n<10;n++){
    const plan=u.rt.nextOverlay;
    assert.equal(plan.at,sync.status().nextShow);
    await advance();
    assert.equal(shown[n],plan.screen);
    if(n===1){sync.stop();sync=createSync({},media,devices);}
  }
  for(const start of [0,5])assert.deepEqual(shown.slice(start,start+5).sort(),screens);
  assert.notEqual(shown[4],shown[5]);
  const reserved=u.rt.nextOverlay.screen;
  u.rt.urgent[reserved]=true;
  await advance();
  assert.notEqual(shown.at(-1),reserved);
  assert.ok(screens.includes(shown.at(-1)));
  u.automatic.fill(false);
  await advance();
  assert.equal(shown.length,11);
});
