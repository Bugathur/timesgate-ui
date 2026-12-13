const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const {prepare,defaults}=require('../dashboard/theme-packages');
const {registry}=require('../dashboard/theme-registry');
const {themes,artwork}=require('../dashboard/art');
const {rendererScript}=require('../dashboard/theme-gallery');
const {advance}=require('../dashboard/rotation');
const demo=require('../public/theme-demo');
const dir=process.env.TG_THEME_DIR=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'tg-packages-'));
test.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
const packet={manifest:{...defaults[0].manifest,name:'Test Orb',id:'test-orb',layout:'default'},
  source:'dot(w/2, sin(q)*r/3, r/2, color);'};

test('no property access, dynamic code, shadowing the drawing API or unbounded loops',()=>{
  for(const source of ['process.exit()', 'eval("x")','const draw=5;', 'while(true){}',
    'times(64,i=>times(64,j=>dot(i,j,1,W)))','dot(1,2,3,this.x)'])
    assert.throws(()=>prepare({...packet,source}));
});

test('one-step install, browser preview, atomic update and deletion',async()=>{
  const changes=[];
  const manager=registry({},()=>true,n=>{changes.push(n);require("../dashboard/art").invalidate(n);});
  const call=(path,body,method='POST')=>manager.request({local:true,method,path,body});
  const name=packet.manifest.name,id=packet.manifest.id;
  assert.deepEqual(await call('/install',packet),{ok:true,id,name});
  assert.ok(themes[name]);
  const browser={window:{}};
  vm.runInNewContext(rendererScript(),browser);
  browser.window.TGRenderer.syncPackages(JSON.parse(JSON.stringify(manager.catalog().packages)));
  assert.equal(browser.window.TGRenderer.timing('uptime',name).period,5000);
  assert.equal((await call('/preview',{id,widget:'uptime',mode:'error'})).toString('ascii',0,3),'GIF');
  assert.ok(advance({themeMinutes:1},themes,0).round.deck.includes(name));
  const render=artwork('uptime'), picture=()=>render(demo('active').uptime,name,true);
  const old=picture();
  await assert.rejects(call('/install',{...packet,source:'dot(1,2,0/0,W);'}));
  assert.equal(picture(),old);
  await call('/install',{...packet,source:'rect(0,0,w,r,W);'});
  assert.notEqual(picture().key,old.key);
  assert.notDeepEqual(old.gif,picture().gif);
  assert.equal(changes.length,2);
  assert.ok(fs.existsSync(path.join(dir,'registry.json')));
  await call('/'+id,null,'DELETE');
  assert.ok(!themes[name]);
});

test('full canvas has only scalar access to the displayed sample',()=>{
  const {compile}=require('../dashboard/theme-program');
  const program=compile(prepare({...packet,manifest:{...packet.manifest,full:['uptime']},
    source:"tx(sample('rows',0,'name'),64,64,16,W,100);"}).tree);
  const output=[];
  program({data:demo('active').uptime,W:'#ffffff',draw:{tx:value=>output.push(value)}});
  assert.deepEqual(output,['Portal']);
});
