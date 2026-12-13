const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const dir=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'tg-themes-'));
process.env.TG_DASHBOARD_DATA_DIR=dir;
process.env.TG_MEDIA_DATA_DIR=dir;
process.env.TG_MEDIA_UPLOAD_DIR=dir;
process.env.TG_STATE_FILE=path.join(dir,'engine.json');
const {advance}=require('../dashboard/rotation');
const {dominant,edgeColors}=require('../dashboard/edge');
const {themes}=require('../dashboard/art');
const colors=edgeColors(themes);
const file=path.join(dir,'dashboard.json');
test.after(()=>fs.rmSync(dir,{recursive:true,force:true}));

test('each screen sees all themes per round with no collisions or boundary repeats',()=>{
  let state={theme:'Terminal',themeMinutes:5};
  for(let round=0;round<10;round++){
    const seen=Array.from({length:5},()=>new Set());
    for(let i=0;i<Object.keys(themes).length;i++){
      const prior=state.screenThemes || Array(5).fill(state.theme);
      state=advance(state,themes,1000);
      assert.equal(new Set(state.screenThemes).size,5);
      assert.equal(state.nextThemeAt,301000);
      state.screenThemes.forEach((name,k)=>{
        assert.notEqual(name,prior[k]);
        seen[k].add(name);
      });
    }
    for(const set of seen)assert.deepEqual(set,new Set(Object.keys(themes)));
  }
});
test('dominant edge uses an actual accent in the largest colour cluster',()=>{
  const cluster=['#11ff33','#22dd44','#44ee11'];
  assert.ok(cluster.includes(dominant(['#ff4400',...cluster,'#2266ff'])));
});
function create(id,update=()=>{},theme=''){
  return require('../dashboard')({id,settings:{theme},update,isLive:()=>true,log(){}});
}
function reload(){delete require.cache[require.resolve('../dashboard')];}
test('single timer replaces midnight, survives restart and restores daily and pinned settings',t=>{
  const now=new Date(2026,1,1,23,59,50).getTime();
  t.mock.timers.enable({apis:['Date','setTimeout'],now});
  fs.writeFileSync(file,JSON.stringify({theme:'Terminal'}));
  reload();
  let calls=0;
  let widget=create('calendar',()=>calls++,'Sakura');
  const sites=create('uptime',()=>calls++);
  const post=body=>widget.routes['POST /config']({body,local:true});
  const config=()=>widget.routes['GET /config']({local:true});
  for(const themeMinutes of [0,1.5,1441,'5'])assert.throws(()=>post({randomScreens:true,themeMinutes}));
  const first=post({randomScreens:true,themeMinutes:2,dailyTheme:true});
  assert.equal(first.nextThemeAt,now+120000);
  assert.equal(first.edgeColor,dominant(first.screenThemes.map(n=>colors[n])));
  calls=0;
  t.mock.timers.tick(10000);
  assert.equal(calls,0);
  assert.equal(config().globalTheme,'Terminal');
  t.mock.timers.tick(110000);
  assert.equal(calls,2);
  const second=config();
  assert.ok(second.screenThemes.every((n,i)=>n!==first.screenThemes[i]));
  const changed=post({themeMinutes:5});
  assert.deepEqual(changed.screenThemes,second.screenThemes);
  assert.equal(changed.nextThemeAt,Date.now()+300000);
  sites.stop();widget.stop();
  reload();widget=create('calendar',()=>calls++,'Sakura');
  assert.deepEqual(config().screenThemes,changed.screenThemes);
  t.mock.timers.tick(299999);
  assert.deepEqual(config().screenThemes,changed.screenThemes);
  t.mock.timers.tick(1);
  assert.notDeepEqual(config().screenThemes,changed.screenThemes);
  widget.stop();
  t.mock.timers.tick(1800000);
  reload();widget=create('calendar',()=>calls++,'Sakura');
  assert.equal(config().nextThemeAt,Date.now()+300000);
  const restored=post({randomScreens:false});
  assert.equal(restored.globalTheme,'Terminal');
  assert.equal(restored.dailyTheme,true);
  assert.equal(restored.nextThemeAt,null);
  assert.equal(widget.render().parts[0].jobs[0].theme,'Sakura');
  t.mock.timers.tick(86400000);
  assert.notEqual(config().globalTheme,'Terminal');
  widget.stop();
});

test('one widget in five slots gets separate frames and one shared light; Gallery resumes the latest theme',async t=>{
  t.mock.timers.enable({apis:['Date','setTimeout'],now:Date.now()});
  const engine=require('../engine'),transport=require('../device-transport');
  const sent=[];
  transport.send=async(ip,hw,p)=>{
    sent.push(...[p].flat());
    return {Brightness:90,LightList:[{},{},{}]};
  };
  fs.writeFileSync(file,JSON.stringify({theme:'Terminal'}));
  reload();
  const widget=create('calendar',()=>engine.feedChanged('calendar'));
  engine.init({render:(id,unit,slots)=>widget.render(unit,slots),hasFeed:()=>true,live(){},states:()=>({})});
  const u=engine.addUnit({ip:'127.0.0.9',hardware:402});
  t.after(()=>{widget.stop();u.shutdown();});
  const start=widget.routes['POST /config']({body:{randomScreens:true,themeMinutes:1},local:true});
  u.assign('calendar');
  await u.rt.running;
  assert.deepEqual(Object.values(u.rt.screenThemes),start.screenThemes);
  const images=sent.filter(p=>p.Command==='Draw/SendHttpGif');
  assert.equal(new Set(images.map(p=>p.PicData)).size,5);
  assert.equal(sent.filter(p=>p.Command==='Channel/SetRGBInfo').length,1);
  await u.showOverlay(3,'http://example.test/clip.gif',65000);
  t.mock.timers.tick(60000);await u.rt.running;
  assert.equal(u.rt.screenThemes[3],start.screenThemes[3]);
  assert.notEqual(u.rt.screenThemes[1],start.screenThemes[1]);
  t.mock.timers.tick(5000);await u.rt.running;
  assert.deepEqual(Object.values(u.rt.screenThemes),widget.state().rotation.screenThemes);
  assert.deepEqual(u.assignments,Array(5).fill('calendar'));
});

test('urgent data remains current in its previous theme until recovery',async t=>{
  fs.writeFileSync(file,JSON.stringify({theme:'Terminal'}));
  fs.writeFileSync(path.join(dir,'monitoring.json'),JSON.stringify({sites:[{domain:'example.test',name:'Portal'}]}));
  reload();
  let status=503;
  t.mock.method(global,'fetch',async()=>new Response(null,{status}));
  const sites=create('uptime');
  t.after(()=>sites.stop());
  const config=sites.routes['POST /config']({body:{randomScreens:true},local:true});
  const refresh=()=>sites.routes['POST /refresh']({local:true});
  const job=()=>sites.render('u1',[{screen:0,previous:'Terminal'}]).parts[0].jobs[0];
  await refresh();
  assert.equal(job().urgent,true);
  assert.equal(job().theme,'Terminal');
  status=200;
  await refresh();await refresh();await refresh();
  assert.equal(job().urgent,false);
  assert.equal(job().theme,config.screenThemes[0]);
});

test('expanding a saved round introduces the new scenes without skipping any later',()=>{
  const keys=Object.keys(themes);
  const old=Object.fromEntries(keys.slice(0,25).map(k=>[k,themes[k]]));
  let state=advance({theme:'Terminal',themeMinutes:10},old,0);
  const seen=Array.from({length:5},()=>new Set());
  for(let n=0;n<keys.length;n++){
    state=advance(state,themes,n);
    if(!n)assert.deepEqual(state.screenThemes,keys.slice(25,30));
    state.screenThemes.forEach((name,i)=>seen[i].add(name));
  }
  seen.forEach(s=>assert.equal(s.size,keys.length));
});
