const test=require('node:test');
const assert=require('node:assert/strict');
const {loadImage}=require('@napi-rs/canvas');
const {encode,page,renderJob}=require('../dashboard/jpeg');
const {pixelCommand}=require('../pixel-upload');
const demo=require('../public/theme-demo')('active');

test('one queued upload carries a complete JPEG loop and a single LCD mask',async t=>{
  const clip=await encode('calendar','Newton',demo.calendar);
  const transport=require('../device-transport');
  const calls=t.mock.method(global,'fetch',async(url,options)=>{
    assert.equal(url,'http://127.0.0.2:9000/upload');
    const form=await new Response(options.body,{headers:options.headers}).formData();
    const json=JSON.parse(form.get('json'));
    assert.equal(json.LocalToken,456);
    assert.deepEqual(json.LcdIndex,[0,0,1,0,0]);
    const bytes=Buffer.from(await form.get(json.FileName).arrayBuffer());
    assert.ok(bytes.length<=614400);
    assert.equal(bytes[0],31);
    assert.ok(bytes[1]<=125 && bytes[1]>1);
    assert.ok(Math.abs(bytes.readUInt16BE(2)*bytes[1]-5000)<80);
    assert.deepEqual([...bytes.subarray(4,6)],[8,8]);
    let offset=6;
    for(let i=0;i<bytes[1];i++){
      const length=bytes.readUInt32BE(offset);offset+=4;
      const image=await loadImage(bytes.subarray(offset,offset+length));
      assert.deepEqual([image.width,image.height],[128,128]);offset+=length;
    }
    assert.equal(offset,bytes.length);
    return Response.json({ReturnCode:0});
  });
  await transport.send('127.0.0.2',402,pixelCommand(123,2,clip),456);
  assert.equal(calls.mock.callCount(),1);
});

test('individual page keys ignore changes on other servers; repeated clips keep the same key',()=>{
  const data=structuredClone(demo['host-resources']);
  const key=i=>renderJob('host-resources','Newton',page(data,i),true,'v').key;
  const first=key(0),second=key(1);
  assert.notEqual(first,second);
  data.slides[1].name='changed';
  assert.notEqual(key(1),second);
  assert.equal(key(data.slides.length),first);
});

test('static, 12-second and Python dashboard scenes use the intended backend',async()=>{
  assert.ok((await encode('uptime','Midnight',demo.uptime)).still);
  const slow=await encode('calendar','Sonar',demo.calendar);
  assert.ok(Math.abs(slow.delay*slow.frames-12000)<80);
  if(process.env.TG_V3_PYTHON){
    const clip=await encode('calendar','Synod',demo.calendar);
    assert.equal(clip.file[0],31);
    assert.ok(clip.file.length<=614400);
  }
});

test('only an accepted upload advances the assigned screen to its next page',async t=>{
  const fs=require('node:fs'),path=require('node:path');
  const root=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'tg-pages-'));
  process.env.TG_STATE_FILE=path.join(root,'engine.json');
  process.env.TG_MEDIA_UPLOAD_DIR=root;
  process.env.TG_DASHBOARD_JPEG31='1';
  const engine=require('../engine'),transport=require('../device-transport');
  const pages=[];
  const clip=await encode('calendar','Newton',demo.calendar);
  engine.init({states:()=>({}),live(){},hasFeed:()=>true,render(id,unit,[slot]){
    assert.equal(slot.jpeg31,true);
    pages.push(slot.pageIndex);
    return {parts:[{key:String(slot.pageIndex),jobs:[{screen:slot.screen,pageCount:3,
      pageIndex:slot.pageIndex,pageMs:10000,jpeg:async()=>clip}]}]};
  }});
  const u=engine.addUnit({ip:'127.0.0.3',hardware:402,deviceId:123});
  t.after(()=>{u.shutdown();fs.rmSync(root,{recursive:true,force:true});});
  let cancel=true;
  t.mock.method(transport,'send',async(ip,hw,payload)=>{
    assert.deepEqual(payload.LcdIndex,[0,0,0,1,0]);
    return {cancelled:cancel};
  });
  u.assign('host-resources',[3]);await u.rt.running;
  cancel=false;
  await u.update('host-resources');
  for(let i=0;i<3;i++){
    u.rt.lastSent['host-resources']=Date.now()-11000;
    await u.update('host-resources');
  }
  assert.deepEqual(pages,[0,0,1,2,0]);
  assert.deepEqual(Object.keys(u.screenPreviews),['3']);
});
