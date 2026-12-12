const {test}=require('node:test');
const assert=require('node:assert/strict');
const {register}=require('../scripts/register-collector.cjs');
test('register only a verified remote host, never disclose its key or follow redirects',async()=>{
  const token='x'.repeat(64), ip='192.168.10.11';
  let saved, current='', host='node2';
  async function request(url,options) {
    assert.equal(options.redirect,'error');
    if(url.endsWith('/api/v1/status')){
      assert.equal(options.headers.authorization,'Bearer '+token);
      return Response.json({version:1,host:{id:host},paseo:{available:true},resources:{available:true,disks:[{mount:'/',usagePercent:0}]}});
    }
    assert.ok(['http://192.168.10.2:47802/api/paseo/config','http://192.168.10.2:47802/api/paseo/status'].includes(url));
    if(options.method==='POST') {saved=JSON.parse(options.body);return Response.json({});}
    if(url.endsWith('/config'))return Response.json({hosts:[{id:'node2',url:current}]});
    return Response.json({rows:[{name:'NODE2',agents:[1,0,2,0]}]});
  }
  const run=address=>register('node2',address,token,'192.168.10.2',request);
  await assert.rejects(run('8.8.8.8'));
  await assert.rejects(register('node2',ip,token,'8.8.8.8',request));
  await assert.rejects(register('node2',ip,token,ip,request));
  host='node3';await assert.rejects(run(ip));
  host='node2';current='http://other';await assert.rejects(run(ip));
  assert.equal(saved,undefined);
  current='';const result=await run(ip);
  assert.deepEqual(saved,{hosts:[{id:'node2',url:'http://'+ip+':47810',token}]});
  assert.equal(JSON.stringify(result).includes(token),false);
});

test('registration reads the local token when run from stdin',()=>{
  const fs=require('node:fs');
  const vm=require('node:vm');
  const source=fs.readFileSync(require.resolve('../scripts/register-collector.cjs'),'utf8').trim();
  for(const id of ['node2','node3']){
    const script=source;
    let read=false;
    const stop=new Error('read local token');
    assert.throws(()=>vm.runInNewContext(script,{
      module:{},process:{argv:['node','-',id,'192.168.10.11','192.168.10.2']},
      require:name=>name==='node:fs'?{readFileSync(path){
        assert.equal(path,'credentials/api-token');read=true;throw stop;
      }}:require(name)
    }),e=>e===stop);
    assert.ok(read);
  }
});
