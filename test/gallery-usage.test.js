const {test}=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');const path=require('node:path');const os=require('node:os');
test('gallery deletion checks persisted compositions even when the editor plugin is disabled',t=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'timesgate-media-usage-'));t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));process.env.TG_MEDIA_DATA_DIR=dir;
  const id='a'.repeat(64),mediaPath=require.resolve('../media-library'),enginePath=require.resolve('../engine'),hostPath=require.resolve('../plugin-host');
  const originals=[require.cache[mediaPath],require.cache[enginePath],require.cache[hostPath]];let removed=0;const screenContent=[];
  require.cache[mediaPath]={exports:{get:value=>{assert.equal(value,id);return{id};},remove:()=>removed++,cloud(){},remote(){}}};
  const nativeFile=path.join(dir,'host-data','native.json');fs.mkdirSync(path.dirname(nativeFile));
  require.cache[hostPath]={exports:{settingsFile:plugin=>{assert.equal(plugin,'native');return nativeFile;}}};
  require.cache[enginePath]={exports:{units:()=>[{id:'u1',name:'Часы'}],unit:()=>({screenContent})}};
  t.after(()=>{for(const [i,p]of[mediaPath,enginePath,hostPath].entries()){if(originals[i])require.cache[p]=originals[i];else delete require.cache[p];}});
  const routes=require('../plugins/gallery/server')({}).routes;
  const read=()=>routes['GET /usage']({local:true,query:new URLSearchParams({id})});const remove=()=>routes['POST /delete']({local:true,body:{id}});
  assert.deepEqual(read(),{uses:[]});remove();assert.equal(removed,1);
  fs.writeFileSync(nativeFile,JSON.stringify({names:{panel:'Радар'},compositions:{panel:{BackgroudGif:'http://192.168.1.75:47802/uploads/library/'+id+'/image.gif'}}}));
  assert.match(read().uses[0],/Радар/);assert.throws(remove,error=>error.status===409);assert.equal(removed,1);
  fs.writeFileSync(nativeFile,JSON.stringify({drafts:{browser:{name:'Черновик',document:{BackgroudGif:'http://192.168.1.75/uploads/library/'+id+'/image.gif'}}}}));assert.match(read().uses[0],/черновик/);assert.throws(remove,error=>error.status===409);
  fs.writeFileSync(nativeFile,'{}');screenContent[3]={type:'image',assetId:id};assert.match(read().uses[0],/экран 4/);assert.throws(remove,error=>error.status===409);
});
