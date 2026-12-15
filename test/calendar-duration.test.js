const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const {createCanvas}=require('@napi-rs/canvas');
const {calendarDuration}=require('../dashboard/duration');
const {prepare,readPackage}=require('../dashboard/theme-packages');
const {rendererScript}=require('../dashboard/theme-gallery');
const renderer=require('../dashboard/renderer');
const demo=require('../public/theme-demo');

test('calendar duration boundaries',()=>{
  for(const [minutes,expected] of [[0,'0 мин'],[59,'59 мин'],[60,'1 ч'],[61,'1ч 1м'],
    [120,'2 ч'],[1008,'16ч 48м'],[1440,'24 ч'],[null,'—']]){
    assert.equal(calendarDuration(minutes),expected);
  }
});

test('server and gallery show untruncated hours for both countdowns',()=>{
  const root=path.join(__dirname,'../themes');
  const source=Buffer.alloc(require('../hybrid/player').byteLength).toString('base64');
  const packages=fs.readdirSync(root).map(n=>path.join(root,n))
    .filter(dir=>fs.existsSync(path.join(dir,'manifest.json')))
    .map(dir=>{
      const manifest=JSON.parse(fs.readFileSync(path.join(dir,'manifest.json')));
      return prepare(manifest.apiVersion===2?{manifest,source:manifest.canvas?'':source}:readPackage(dir));
    });
  const context={window:{},document:{createElement:()=>createCanvas(512,512)}};
  vm.runInNewContext(rendererScript(),context);
  for(const r of [renderer,context.window.TGRenderer]){
    // Include offscreen glyph masks in the assertion, preserving actual rasterization.
    const proto=Object.getPrototypeOf(createCanvas(1,1).getContext('2d'));
    const original=proto.fillText,text=[];
    proto.fillText=function(s,...args){text.push(String(s));return original.call(this,s,...args)};
    try{
    r.syncPackages(packages);
    for(const name of Object.keys(r.themes))for(const live of [false,true]){
      const canvas=createCanvas(128,128);
      text.length=0;
        const data={...demo('idle').calendar,live,minutes:1008};
        if(Object.hasOwn(r.v3,name)){
          const [page]=require('../v3/data.cjs').pages('calendar',data);
          assert.equal(page.duration,'16ч 48м');
          continue;
        }
      r.drawFrame(canvas,'calendar',data,name,1400);
      if(name==='Sampler'){
        // Digits are embroidered paths. Vary one field at a time, keeping
        // the string width, progress and animation phase fixed.
        assert.ok(text.includes('ч') && text.includes('м'));
        const pixels=x=>canvas.getContext('2d').getImageData(x,46,38,26).data;
        const hours=pixels(10),minutes=pixels(64);
        r.drawFrame(canvas,'calendar',{...data,minutes:948},name,1400);
        assert.notDeepEqual(pixels(10),hours);
        assert.deepEqual(pixels(64),minutes);
        r.drawFrame(canvas,'calendar',{...data,minutes:1009},name,1400);
        assert.deepEqual(pixels(10),hours);
        assert.notDeepEqual(pixels(64),minutes);
      }else assert.ok(text.includes('16ч 48м'),name+' '+text.join(' / '));
      assert.ok(!text.some(s=>s.includes('1008')),name);
      assert.equal(data.minutes,1008);
    }
    }finally{proto.fillText=original}
  }
});
