const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const dir=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'tg-ics-'));
process.env.TG_DASHBOARD_DATA_DIR=dir;
test.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
const ics=require('../dashboard/ics');
const {parse,lookup}=require('../dashboard/ics-worker');
const {calendar,configure,mergeEvents}=require('../dashboard/calendar');
const start=Date.parse('2026-12-12T09:00Z');
const feed=(name)=>({name,enabled:true,url:'https://example.org/private-'+name+'/basic.ics'});
const file=(...events)=>['BEGIN:VCALENDAR','VERSION:2.0',...events.flatMap(e=>['BEGIN:VEVENT',e,'END:VEVENT']),'END:VCALENDAR'].join('\r\n');
const meeting=(uid,time,title)=>'UID:'+uid+'\nDTSTART:20261212T'+time+'00Z\nDURATION:PT30M\nSUMMARY:'+title;
const work=file(meeting('sync','1200','Sync'),meeting('report','1300','Report'));
const personal=file(meeting('sync','1200','Sync'),meeting('earlier','1000','Call'));

test('ICS combines calendars by time, counts a shared invitation once and keeps unrelated simultaneous meetings',async t=>{
  const coincident=parse(file(meeting('one','1200','Call'),meeting('two','1200','Call')),start);
  assert.equal(mergeEvents(coincident,'UTC').length,2);
  let now=start,offline=false,calls=0;
  t.mock.method(Date,'now',()=>now);
  const settings={zone:'Europe/Moscow',critical:5,warn:15};
  configure(settings,{ics:[feed('work'),feed('personal'),{...feed('disabled'),enabled:false}]});
  const cal=calendar(settings,()=>{},()=>{},async url=>{
    calls++;
    if(offline && url.includes('personal')) throw Error(url);
    return parse(url.includes('work')?work:personal,now);
  });
  await cal.poll();
  const view=cal.view(now);
  assert.equal(view.title,'Call');
  assert.equal(view.minutes,60);
  assert.deepEqual(view.next,{time:'15:00',name:'Sync'});
  assert.equal(view.count,2);
  assert.equal(calls,2);
  now+=179999;await cal.poll();assert.equal(calls,2);
  offline=true;
  now++;await cal.poll();assert.equal(calls,4);
  assert.equal(cal.view(now).title,'Call');
  assert.equal(cal.view(now).stale,true);
  assert.doesNotMatch(JSON.stringify(cal.info()),/private-|example.org/);
  now+=600001;await cal.poll();
  assert.equal(cal.view(now).title,'Sync');
  assert.equal(cal.view(now).next.name,'Report');
  assert.equal(cal.view(now).count,1);
  settings.ics=ics.edit(settings.ics,cal.info().ics.slice(0,1));
  cal.reset();await cal.poll(true);
  assert.equal(cal.view(now).stale,false);
});

test('ICS expands exceptions, moved, cancelled and ongoing instances and preserves date-only days',()=>{
  const text=file(
    'UID:a\nDTSTART;TZID=Europe/Moscow:20261212T114500\nDTEND;TZID=Europe/Moscow:20261212T124500\nRRULE:FREQ=DAILY;COUNT=4\nEXDATE;TZID=Europe/Moscow:20261213T114500\nSUMMARY:Daily',
    'UID:a\nRECURRENCE-ID;TZID=Europe/Moscow:20261214T114500\nDTSTART;TZID=Europe/Moscow:20261214T134500\nDTEND;TZID=Europe/Moscow:20261214T144500\nSUMMARY:Moved',
    'UID:a\nRECURRENCE-ID;TZID=Europe/Moscow:20261215T114500\nDTSTART;TZID=Europe/Moscow:20261215T114500\nDTEND;TZID=Europe/Moscow:20261215T124500\nSTATUS:CANCELLED',
    'UID:b\nDTSTART;VALUE=DATE:20261212\nDTEND;VALUE=DATE:20261213\nSUMMARY:Day',
    meeting('cancel','1330','Cancelled')+'\nSTATUS:CANCELLED');
  const list=parse(text,start);
  assert.deepEqual(list.map(i=>i.summary).sort(),['Daily','Day','Moved']);
  assert.equal(list.find(i=>i.summary==='Moved').start.dateTime,'2026-12-14T10:45:00.000Z');
  assert.equal(list.find(i=>i.summary==='Day').start.date,'2026-12-12');
  assert.throws(()=>parse('<html>login</html>',start));
});

test('ICS config masks links, retains saved URLs on rename, rejects duplicates, removes secrets on delete',async t=>{
  t.mock.method(ics,'load',async()=>parse(work,start));
  const plugin=require('../dashboard')({id:'calendar',settings:{},update(){},log(){},isLive:()=>true});
  t.after(()=>plugin.stop());
  const post=rows=>plugin.routes['POST /config']({local:true,body:{ics:rows}});
  const config=await post([feed('work')]);
  assert.ok(config.ics[0].updatedAt);
  assert.doesNotMatch(JSON.stringify(config),/private-|example.org/);
  assert.doesNotMatch(JSON.stringify(plugin.routes['GET /config']({local:true})),/private-|example.org/);
  const saved=path.join(dir,'calendar.json');
  assert.equal(fs.statSync(saved).mode & 0o777,0o600);
  await post([{...config.ics[0],name:'renamed',url:''}]);
  assert.equal(JSON.parse(fs.readFileSync(saved)).ics[0].url,feed('work').url);
  assert.throws(()=>post([feed('work'),feed('work')]));
  await post([]);
  assert.deepEqual(JSON.parse(fs.readFileSync(saved)).ics,[]);
});
test('ICS only loads HTTPS feeds on public addresses',async t=>{
  assert.equal(ics.address('webcal://example.org/test.ics'),'https://example.org/test.ics');
  for(const url of ['http://example.org/test','https://127.0.0.1/','https://[::1]/','file:///tmp/test','https://a:b@example.org/'])assert.throws(()=>ics.address(url));
  t.mock.method(require('node:dns'),'lookup',(h,o,cb)=>cb(null,[{address:'192.168.1.1',family:4},{address:'::1',family:6}]));
  await assert.rejects(require('node:util').promisify(lookup)('example.org',{all:true}));
});
