const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dashboard-'));
process.env.TG_DASHBOARD_DATA_DIR = dir;
fs.copyFileSync(require.resolve('../docs/monitoring.example.json'),path.join(dir,'monitoring.json'));
process.env.TG_MEDIA_DATA_DIR = dir;
process.env.TG_RESOURCE_BASE_URL = 'http://example.test';
test.after(() => fs.rmSync(dir, {recursive:true,force:true}));
const { classify, editHosts, collector } = require('../dashboard/collector');
const { uptime, result } = require('../dashboard/uptime');
const { windows, counts, queries } = require('../dashboard/github');
const { agenda, mergeEvents, pages, calendar } = require('../dashboard/calendar');
const { artwork, themes } = require('../dashboard/art');

test('uptime distinguishes brief failures, persistent outage, recovery, slow replies and stale snapshots',async()=>{
  const history=[];
  for(const [code,ms,state] of [[200,6,'up'],['TLS',5,'warn'],[503,10,'down'],[200,45,'warn'],[200,1500,'warn'],[204,5,'up']]){
    const item = result(history,code,ms,Date.now(),1500);
    assert.equal(item.state,state);
    history.push(item);
  }
  const opts={timeout:2,slowMs:1500,interval:60,stale:90};
  const seen=[];
  const source=uptime(opts,async url=>{seen.push(url);return Response.json({state:'RUNNING'});});
  await source.poll();
  assert.deepEqual(seen,['https://portal.example.test','https://store.example.test','https://support.example.test','https://blog.example.test','https://jira.example.test/status']);
  assert.deepEqual(source.view(Date.now()).rows.map(r=>r.name),['Portal','Store','Support','Blog','Jira']);
  assert.ok(source.view(Date.now()).rows.every(r=>r.state==='up'));
  assert.ok(!!uptime(opts).view(Date.now()+91000).rows.every(r=>r.state==='unknown'&&r.history.length===1));
});
test('collector shares requests, preserves unread only and separates missing data from zero', async()=>{
  const host={id:'node1',url:'http://localhost:47810',token:'abc',gpu:0,metrics:[]};
  const config={hosts:[host]};
  let calls=0;
  const now=Date.now(), updatedAt=new Date(now).toISOString();
  const data={version:1,host:{id:'node1'},paseo:{available:true,updatedAt,agents:{running:0,question:0,unread:4,error:0,done:90}},
    resources:{available:true,updatedAt,cpu:{usagePercent:13.6},memory:{usagePercent:38},gpus:[],disks:[{mount:'/',usagePercent:21}]}};
  const shared=collector(config,async (url,opts)=>{
    calls++;
    assert.equal(url,'http://localhost:47810/api/v1/status');
    assert.equal(opts.headers.Authorization,'Bearer abc');
    return data;
  });
  await Promise.all([shared.poll(),shared.poll()]);
  assert.equal(calls,1);
  assert.deepEqual(shared.rows(Date.now())[0].agents,[0,0,4,0]);
  assert.deepEqual(shared.rows(Date.now())[0].metrics,[['CPU',14],['RAM',38],['SWAP',null],['TEMP',null],['DISK',21]]);
  const r=classify(host,{at:now,data:{...data,paseo:{available:false,agents:null}}},now);
  assert.equal(r.agents,null);
  assert.ok(r.metrics);
  assert.equal(shared.rows(now+20000)[0].status,'OFFLINE');
  assert.equal(editHosts(config,[{id:'node1',url:'https://new.test'}])[0].token,'');
});
test('GitHub uses local days and rolling 168-hour weeks across DST',()=>{
  const ranges=windows(Date.parse('2026-03-09T10:00:15Z'),'America/New_York');
  assert.equal(ranges.day,'2026-03-09T04:00:00Z..2026-03-09T10:00:15Z');
  assert.equal(ranges.week,'2026-03-02T10:00:16Z..2026-03-09T10:00:15Z');
  assert.equal(ranges.previousDay,'2026-03-08T05:00:00Z..2026-03-08T10:00:15Z');
  assert.equal(ranges.previousWeek,'2026-02-23T10:00:16Z..2026-03-02T10:00:15Z');
  assert.equal(windows(Date.parse('2026-03-09T10:00:15Z'),'America/New_York',true).previousDay,
    '2026-03-08T05:00:00Z..2026-03-09T03:59:59Z');
});
test('GitHub weeks slide across local Monday midnight regardless of full-day comparison',()=>{
  const monday=Date.parse('2026-12-14T00:00:00.500+03:00');
  for(const full of [false,true]) {
    const before=windows(monday-1000,'Europe/Moscow',full);
    const after=windows(monday,'Europe/Moscow',full);
    assert.equal(before.week,'2026-12-06T21:00:00Z..2026-12-13T20:59:59Z');
    assert.equal(after.week,'2026-12-06T21:00:01Z..2026-12-13T21:00:00Z');
    assert.equal(after.previousWeek,'2026-11-29T21:00:01Z..2026-12-06T21:00:00Z');
  }
});
test('GitHub filters, totals and incomplete results',async()=>{
  const opts={scope:'owner',owners:'me acme',by:'me',merge:'merger',token:'secret'};
  assert.deepEqual(queries(opts,'merged','range'),[
    'is:pr user:me merged-by:@me is:merged merged:range',
    'is:pr user:acme merged-by:@me is:merged merged:range'
  ]);
  const filters=[];
  const totals=await counts(opts,async (url,{headers})=>{
    assert.equal(headers.Authorization,'Bearer secret');
    if (url.includes('/users/')) return {type:url.endsWith('/acme')?'Organization':'User'};
    filters.push(new URL(url).searchParams.get('q'));
    return {incomplete_results:false,total_count:2};
  });
  assert.equal(totals.week.previousMerged,4);
  assert.ok(filters.some(q=>q.includes('org:acme')));
  assert.ok(filters.some(q=>q.includes('user:me')));
  await assert.rejects(counts(opts,async()=>({total_count:1,incomplete_results:true})),/Неполный/);
});
test('Google pagination, duplicate recurrence, cancellation, all-day and overlap',async()=>{
  const opts={zone:'UTC',allDay:true,warn:15,critical:5};
  const event=(id,hour)=>({iCalUID:id,summary:id,start:{dateTime:'2026-12-12T'+hour+':00:00Z'},end:{dateTime:'2026-12-12T'+hour+':30:00Z'}});
  const all=await pages('https://example.test',{},'x',async url => url.includes('pageToken=more')
    ? {items:[event('a',12),event('a',13),{...event('b',14),status:'cancelled'},{...event('c',15),attendees:[{self:true,responseStatus:'declined'}]}]}
    : {items:[event('a',12),{summary:'День рождения',start:{date:'2026-12-12'},end:{date:'2026-12-13'}}],nextPageToken:'more'});
  const events=mergeEvents(all,'UTC');
  assert.equal(events.length,3);
  assert.equal(agenda(events,opts,Date.parse('2026-12-12T11:57Z')).urgent,true);
  const started=agenda(events,opts,Date.parse('2026-12-12T12:15Z'));
  assert.equal(started.minutes,15);
  assert.equal(started.next.time,'13:00');
  assert.equal(agenda(events,opts,Date.parse('2026-12-12T16:00Z')).title,'День рождения');
});
test('OAuth restricts setup, requires fresh state and stores only refresh token',async t=>{
  const settings={clientId:'client',clientSecret:'secret',redirectUri:'http://localhost:47802/api/calendar/callback',zone:'UTC'};
  const cal=calendar(settings,()=>{},()=>{});
  const login=cal.routes['POST /connect'];
  assert.throws(()=>login({local:false}),/локальной/);
  const url=new URL(login({local:true}).url);
  assert.ok(url.searchParams.get('scope').includes('calendar.events.readonly'));
  assert.ok(!url.href.includes('secret'));
  const query=new URLSearchParams({state:'mismatch',code:'123'});
  const cb=cal.routes['GET /callback'];
  await assert.rejects(cb({query}),/вход/);
  query.set('state',url.searchParams.get('state'));
  t.mock.method(global,'fetch',async()=>Response.json({refresh_token:'refresh',access_token:'access',expires_in:3600}));
  await cb({query,res:{writeHead(){},end(){}}});
  assert.equal(settings.refreshToken,'refresh');
  assert.ok(!JSON.stringify(settings).includes('access'));
  await assert.rejects(cb({query}),/вход/);
});
test('all dashboard tiles render 128px across the catalogue, no leaked settings or assignment mutation',async()=>{
  for (const id of ['uptime','paseo','calendar','host-resources','github-activity']) {
    const widget=require('../plugins/'+id+'/server')({id,settings:{token:'never-expose',clientSecret:'dont-expose'},isLive:()=>true,update(){},log(){}});
    const config=widget.routes['GET /config']({local:true});
    assert.deepEqual(config.themes,Object.keys(themes));
    assert.doesNotMatch(JSON.stringify(config),/never-expose|dont-expose/);
    const render=widget.render();
    render.parts[0].jobs[0]={screen:4};
    assert.equal(widget.render().parts[0].jobs[0].screen,0);
    for(const theme of Object.keys(themes)){
      let bytes;
      await widget.routes['GET /preview.gif']({query:new URLSearchParams({theme}),res:{writeHead(){},end(b){bytes=b;}}});
      assert.equal(bytes.subarray(0,3).toString(),'GIF');
      assert.equal(bytes.readUInt16LE(6),128);
      assert.equal(bytes.readUInt16LE(8),128);
    }
    widget.stop();
  }
});
test('animated job refers to a cached, immutable GIF keyed by visual data',()=>{
  const render=artwork('paseo');
  const data={rows:[{name:'NODE1',agents:[1,0,4,0]}]};
  const first=render(data,'Midnight',true,'http://example.test');
  assert.ok(first.result.parts[0].jobs[0].gifUrl.endsWith(first.key));
  assert.equal(render(data,'Midnight',true,'http://example.test').key,first.key);
  data.rows[0].agents[0]=0;
  assert.notEqual(render(data,'Midnight',true,'http://example.test').key,first.key);
  assert.deepEqual(render.find(first.key).gif,first.gif);
});
test('calendar clock keeps its colon throughout the animation in every theme',()=>{
  const { tile } = require('../dashboard/art');
  const data = { clock:'14:08', date:'сб, 12 дек.', title:'Google Calendar' };
  for (const theme of Object.keys(themes)) {
    const clock = phase => tile('calendar',data,theme,phase)
      .getContext('2d').getImageData(10,30,108,42).data;
    const first = clock(0);
    for(let i=1;i<8;i++) assert.deepEqual(clock(i),first,theme);
  }
  const item = artwork('calendar')(data,'Midnight',true,'http://example.test');
  assert.equal(item.result.parts[0].jobs[0].gifUrl,undefined);
});
test('uptime sends just JPEG, advances through recovery then stops changing after 14 green checks',async()=>{
  let code=503;
  const src=uptime({timeout:2,slowMs:1000,interval:60,stale:90},async()=>Response.json({state:'RUNNING'},{status:code}));
  const render=artwork('uptime');
  const keys=[];
  for(let i=0;i<20;i++){
    await src.poll(true);
    const item=render(src.view(Date.now()),'Retro Arcade',true,'http://example.test');
    assert.equal(item.result.parts[0].jobs[0].gifUrl,undefined);
    keys.push(item.key);
    code=200;
  }
  assert.notEqual(keys[15],keys[16]);
  assert.equal(keys[16],keys[19]);
});
function delays(gif) {
  // GIF graphic control extension stores delays in hundredths of a second.
  const times=[];
  for(let i=0;(i=gif.indexOf(Buffer.from([33,249,4]),i))>=0;i+=8) {
    if(gif[i+7]===0 && gif[i+8]===44)times.push(gif.readUInt16LE(i+4)*10);
  }
  return times;
}
test('both PR periods play from a single GIF, independent of the current time and snapshot timestamp',async()=>{
  const entry={created:1,merged:2,previousCreated:3,previousMerged:4};
  const source=require('../dashboard/github').github({rotation:20});
  const render=artwork('github-activity');
  const file=path.join(dir,'github-counts.json');
  const now=Date.now();
  async function picture(at){
    fs.writeFileSync(file,JSON.stringify({updatedAt:new Date(at).toISOString(),day:entry,week:{...entry,merged:25}}));
    await source.poll();
    return render(source.cycle(at),'Midnight',false,'http://example.test');
  }
  const first=await picture(now);
  assert.deepEqual(delays(first.gif),[20000,20000]);
  assert.equal(first.key,(await picture(now+21000)).key);
  entry.created++;
  assert.notEqual(first.key,(await picture(now+22000)).key);
});
test('three hosts loop for 45 seconds, DISK shows usage and Paseo ignores metric changes',async t=>{
  const shared=require('../dashboard/collector').hosts({});
  for(const h of shared){h.url='http://'+h.id;h.token='mock';}
  fs.writeFileSync(path.join(dir,'dashboard.json'),JSON.stringify({hosts:shared}));
  delete require.cache[require.resolve('../dashboard')];
  const create=require('../dashboard');
  const make=id=>create({id,settings:{},update(){},log(){},isLive:()=>true});
  const resource=make('host-resources'),paseo=make('paseo');
  let used=8,running=2,slow;
  t.mock.method(global,'fetch',async url=>{
    if(slow) await slow;
    const updatedAt=new Date().toISOString();
    return Response.json({version:1,host:{id:new URL(url).hostname},
      paseo:{available:true,updatedAt,agents:{running,unread:2,question:0,error:0}},
      resources:{available:true,updatedAt,disks:[{mount:'/',usagePercent:used,freePercent:100-used}],gpus:[]}});
  });
  const refresh=async()=>resource.routes['POST /refresh']({local:true});
  await refresh();
  const part=resource.render().parts[0],job=part.jobs[0];
  const key=paseo.render().parts[0].key;
  assert.equal(job.cycleMs,45000);
  assert.ok(job.gifUrl);
  const values=resource.routes['GET /status']({local:true}).metrics;
  assert.equal(values.length,5);assert.deepEqual(values[4],['DISK',8]);
  let gif;
  resource.routes['GET /preview.gif']({query:new URLSearchParams(),res:{writeHead(){},end(data){gif=data;}}});
  assert.deepEqual(delays(gif),[15000,15000,15000]);
  used=45;await refresh();
  assert.equal(paseo.render().parts[0].key,key);
  assert.notEqual(resource.render().parts[0].key,part.key);
  running=0;await refresh();
  assert.notEqual(paseo.render().parts[0].key,key);
  const latest=resource.render().parts[0].key;
  let release;
  slow = new Promise(resolve=>{release=resolve;});
  const pending=refresh();
  const restore=resource.render();
  assert.equal(restore.parts[0].key,latest,'return from gallery must not await the next poll');
  release();
  await pending;
  paseo.stop();resource.stop();
});

test('legacy custom layouts reserve the fifth slot for DISK',()=>{
  const config={hosts:[{id:'node1',metrics:['CPU','RAM','DISK','TEMP']}]};
  assert.deepEqual(editHosts(config,[])[0].metrics,['CPU','RAM','GPU','TEMP']);
  assert.throws(()=>editHosts(config,config.hosts));
});

test('Jira restarting with HTTP 200 counts as a failure, with no early retries',async t=>{
  let now=Date.now()+120000, calls=0;
  t.mock.method(Date,'now',()=>now);
  const src=uptime({timeout:8,slowMs:1500,interval:60,stale:90},async()=>{
    calls++;
    return Response.json({state:'STARTING'});
  });
  await src.poll();
  assert.equal(src.view(now).rows[4].state,'warn');
  now+=59999;
  await src.poll();
  assert.equal(calls,5);
  now++;
  await src.poll();
  assert.equal(calls,10);
  assert.equal(src.view(now).rows[4].state,'down');
});

test('one shared midnight change, manual overrides, restart and missed midnight',t=>{
  const before = new Date(2026,11,31,23,59,59).getTime();
  t.mock.timers.enable({apis:['Date','setTimeout'],now:before});
  const file=path.join(dir,'dashboard.json');
  fs.writeFileSync(file,JSON.stringify({theme:'Retro Arcade'}));
  const load=()=>{
    delete require.cache[require.resolve('../dashboard')];
    return require('../dashboard');
  };
  let create=load();
  const updates=[];
  const make=(id,theme='')=>create({id,settings:{theme},update(){updates.push(id);},isLive:()=>true,log(){}});
  let sites=make('uptime');
  const agents=make('paseo'), cal=make('calendar','Sakura');
  const change=body=>sites.routes['POST /config']({body,local:true});
  assert.equal(change({dailyTheme:true}).globalTheme,'Retro Arcade');
  updates.length=0;
  t.mock.timers.tick(999);
  assert.deepEqual(updates,[]);
  t.mock.timers.tick(1);
  const chosen=sites.state().theme;
  assert.notEqual(chosen,'Retro Arcade');
  assert.equal(agents.state().theme,chosen);
  assert.equal(cal.state().theme,'Sakura');
  assert.deepEqual(updates,['uptime','paseo','calendar']);
  const colors=sites.routes['GET /config']({local:true}).edgeColors;
  assert.deepEqual(Object.keys(colors),Object.keys(themes));
  for(const color of Object.values(colors)) assert.match(color,/^#[0-9a-f]{6}$/i);
  assert.equal(cal.render().edgeColor,colors[chosen]);
  change({themeEdge:false});
  assert.equal(sites.render().edgeColor,null);
  change({themeEdge:true});
  assert.equal(JSON.parse(fs.readFileSync(file)).theme,chosen);
  agents.stop();cal.stop();sites.stop();
  create=load();sites=make('uptime');
  assert.equal(sites.state().theme,chosen);
  change({globalTheme:'Blueprint'});
  sites.stop();
  t.mock.timers.tick(86400000);
  create=load();sites=make('uptime');
  const afterRestart=sites.state().theme;
  assert.notEqual(afterRestart,'Blueprint');
  change({dailyTheme:false});
  t.mock.timers.tick(86400000);
  assert.equal(sites.state().theme,afterRestart);
  sites.stop();
});

test('remote calendar login accepts only a matching single-use loopback redirect with PKCE',async t=>{
  const settings={clientId:'client',clientSecret:'secret',redirectUri:'http://localhost:47802/api/calendar/callback',zone:'UTC'};
  const cal=calendar(settings,()=>{},()=>{});
  const start=()=>new URL(cal.routes['POST /connect']({local:true}).url);
  const finish=(callback,local=true)=>cal.routes['POST /complete']({local,body:{callback}});
  const url=start();
  const address=settings.redirectUri+'?code=x%2Fy&state='+url.searchParams.get('state');
  let calls=0;
  t.mock.method(global,'fetch',async(endpoint,options)=>{
    calls++;
    assert.equal(endpoint,'https://oauth2.googleapis.com/token');
    assert.equal(options.body.get('code'),'x/y');
    assert.equal(options.body.get('redirect_uri'),settings.redirectUri);
    const challenge=require('node:crypto').createHash('sha256').update(options.body.get('code_verifier')).digest('base64url');
    assert.equal(challenge,url.searchParams.get('code_challenge'));
    return Response.json({refresh_token:'refresh',access_token:'access',expires_in:3600});
  });
  await assert.rejects(finish(address,false));
  for (const bad of [address.replace('localhost','other.test'),address.replace('47802','80'),address+'&code=again',
    address+'&state=dup',address.replace('state=','state=bad'),address.replace('code=','error=')]) {
    await assert.rejects(finish(bad));
  }
  assert.equal(calls,0);
  assert.deepEqual(await finish(address),{ok:true});
  assert.equal(settings.refreshToken,'refresh');
  assert.ok(!JSON.stringify(settings).includes('x/y'));
  await assert.rejects(finish(address));
  const expired=settings.redirectUri+'?code=c&state='+start().searchParams.get('state');
  const later=Date.now()+600001;
  t.mock.method(Date,'now',()=>later);
  await assert.rejects(finish(expired));
  assert.equal(calls,1);
});

test('alternate layouts preserve history, agent status, disk usage, meeting and PR comparisons',()=>{
  const { tile } = require('../dashboard/art');
  const names = Object.keys(require('../dashboard/layouts').palettes);
  assert.ok(names.length>=7);
  for(const name of names){
    function compare(id,first,second){
      const pixels = data => tile(id,data,name,0).getContext('2d').getImageData(0,0,128,128).data;
      assert.ok(!Buffer.from(pixels(first)).equals(Buffer.from(pixels(second))),name+' '+id);
    }
    const sites = state => ({rows:[{name:'Portal',state:'up',history:[state,...Array(13).fill('up')]}]});
    compare('uptime',sites('down'),sites('up'));
    const host = agents => ({rows:[{name:'NODE1',agents}]});
    compare('paseo',host([1,0,0,0]),host([0,1,0,0]));
    compare('paseo',host(null),host([0,0,0,0]));
    const usage = v => ({name:'NODE2',metrics:[['CPU',0],['RAM',50],['SWAP',null],['GTEMP',100],['DISK',v]]});
    compare('host-resources',usage(89),usage(90));
    const meeting = {minutes:18,range:'12:00 – 13:00',title:'Планирование',progress:70,count:0};
    compare('calendar',meeting,{...meeting,live:true});
    const entry = {created:12,merged:9,previousCreated:10,previousMerged:7};
    compare('github-activity',{week:true,entry},{week:false,entry});
    compare('github-activity',{entry},{entry:{...entry,previousMerged:11}});
  }
});
