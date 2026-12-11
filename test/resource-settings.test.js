const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
test('device resource address persists and rejects addresses that point back to the clocks themselves',t=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'timesgate-resource-base-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  process.env.TG_MEDIA_DATA_DIR=dir;process.env.TG_RESOURCE_BASE_URL='http://192.168.1.75:47802';
  const settings=require('../resource-settings');assert.equal(settings.get(),process.env.TG_RESOURCE_BASE_URL);
  for(const base of ['http://localhost:47802','http://127.0.0.1','http://[::1]','file:///tmp','http://user:secret@192.168.1.75','http://192.168.1.75/uploads'])assert.throws(()=>settings.set(base));
  assert.equal(settings.set('http://192.168.1.80:47802/'),'http://192.168.1.80:47802');
  delete require.cache[require.resolve('../resource-settings')];assert.equal(require('../resource-settings').get(),'http://192.168.1.80:47802');
  assert.equal(fs.statSync(path.join(dir,'resource-settings.json')).mode&0o777,0o600);
});
