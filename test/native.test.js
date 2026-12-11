const { test } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const plugin = require('../plugins/native/server');
test('HTTP sources share polling/cache, extract and format without disclosing secrets', async t => {
  let requests = 0;
  const server = http.createServer((req, res) => {
    requests++; assert.equal(req.headers.authorization, 'Bearer server-secret');
    setTimeout(() => res.end(JSON.stringify({ metrics: { cpu: 64, gpu: 27 } })), 30);
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => server.close());
  let poll;
  const tg = { settings: {}, save() {}, every(ms, callback) { assert.equal(ms, 1000); poll = callback; } }, impl = plugin(tg);
  impl.routes['POST /source']({ local: true, body: { id: 'cpu', name: 'Процессор сервера', source: { url: `http://127.0.0.1:${server.address().port}`, headers: { Authorization: 'Bearer server-secret' }, path: 'metrics.cpu', interval: 1000, format: '{value}%' } } });
  assert.equal(impl.routes['GET /config']({ local: true }).sourceNames.cpu, 'Процессор сервера');
  const ctx = { query: new URLSearchParams('id=cpu') };
  const replies = await Promise.all([impl.routes['GET /value'](ctx), impl.routes['GET /value'](ctx)]);
  assert.deepEqual(replies, [{ DispData: '64%' }, { DispData: '64%' }]);
  assert.equal(requests, 1);
  assert.deepEqual(await impl.routes['GET /value'](ctx), { DispData: '64%' });
  assert.equal(requests, 1);
  impl.routes['POST /source']({ local: true, body: { id: 'gpu', source: { ...tg.settings.sources.cpu, path: 'metrics.gpu' } } });
  assert.deepEqual(await impl.routes['GET /value']({ query: new URLSearchParams('id=gpu') }), { DispData: '27%' });
  assert.equal(requests, 1, 'different fields share the same upstream response');
  await new Promise(resolve => setTimeout(resolve, 1050));
  poll(); // The server timer acquires both sources with no browser or device activity.
  const refreshed = await Promise.all(['cpu', 'gpu'].map(id => impl.routes['GET /value']({ query: new URLSearchParams({ id }) })));
  assert.deepEqual(refreshed, [{ DispData: '64%' }, { DispData: '27%' }]);
  assert.equal(requests, 2, 'independent polling still shares one upstream request');
  assert.throws(() => impl.routes['GET /config']({ local: false }), /Trusted/);
});
test('editor recovery drafts survive plugin reinitialization without appearing in general configuration', () => {
  const tg={settings:{},save(){}};
  const first=plugin(tg),key='browser-one';
  const document={Command:'Draw/SendHttpItemList',LcdIndex:2,NewFlag:1,BackgroudGif:'http://192.168.1.75/bg.gif',ItemList:[]};
  const draft={document,name:'Не потерять',sourceDirty:true,fields:{'native-source-headers':'{"Authorization":"server-secret"}'}};
  first.routes['POST /draft']({local:true,body:{key,draft}});
  const restarted=plugin(tg);
  assert.deepEqual(restarted.routes['GET /draft']({local:true,query:new URLSearchParams({key})}).draft,draft);
  assert.equal(restarted.routes['GET /draft']({local:true,query:new URLSearchParams({key:'browser-two'})}).draft,null);
  assert.equal(restarted.routes['GET /config']({local:true}).drafts,undefined);
  assert.throws(()=>restarted.routes['GET /draft']({local:false,query:new URLSearchParams({key})}),/Trusted/);
  restarted.routes['POST /draft']({local:true,body:{key,draft:null}});
  assert.equal(restarted.routes['GET /draft']({local:true,query:new URLSearchParams({key})}).draft,null);
});
test('source inspection exposes selectable scalar fields before a path is known',async t=>{const server=http.createServer((req,res)=>res.end(JSON.stringify({metrics:{cpu:64,gpu:27},labels:['ready'],empty:null})));await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(()=>server.close());const tg={settings:{},save(){}};const api=plugin(tg).routes;const result=await api['POST /inspect-source']({local:true,body:{source:{url:`http://127.0.0.1:${server.address().port}`,headers:{Authorization:'secret'}}}});assert.deepEqual(result.fields,[{path:'metrics.cpu',value:64},{path:'metrics.gpu',value:27},{path:'labels.0',value:'ready'}]);assert.deepEqual(tg.settings.sources,{});assert.equal(JSON.stringify(result).includes('secret'),false);});
