const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const {createCanvas}=require('@napi-rs/canvas');
const fixture=require('./fixtures/native-font-matrices.json');
function renderer(){
  const context={window:{TG:{state:{unit:'mock'}}},document:{createElement:()=>createCanvas(1,1)},atob,Uint8Array,URLSearchParams,fetch:async(url)=>{
    const q=new URL(url,'http://mock').searchParams,id=Number(q.get('id'));
    // Decode via the actual server route helper, not a second renderer implementation.
    return new Response(JSON.stringify(await renderer.glyphs(id,q.get('text'))));
  }};
  vm.createContext(context);vm.runInContext(fs.readFileSync(require.resolve('../public/native-render.js'),'utf8'),context);return context.window.TGNativeRender;
}
function bounds(canvas){const data=canvas.getContext('2d').getImageData(0,0,128,128).data;let minX=128,minY=128,maxX=-1,maxY=-1;for(let y=0;y<128;y++)for(let x=0;x<128;x++)if(data[(y*128+x)*4+3]){minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);}return {minX,maxX,minY,maxY};}
test('real glyphs center without artificial clipping; screen and editor share measured advances',async t=>{
  const dir=fs.mkdtempSync(require('node:path').join(require('node:os').tmpdir(),'tg-render-'));t.after(()=>{fs.rmSync(dir,{recursive:true,force:true});delete process.env.TG_MEDIA_DATA_DIR;});process.env.TG_MEDIA_DATA_DIR=dir;delete require.cache[require.resolve('../native-fonts')];
  const api=require('../native-fonts').createFontCatalog({fetcher:async url=>{if(url.includes('GetTimeDialFontList'))return new Response(JSON.stringify({ReturnCode:0,FontList:fixture.fonts.map(f=>f.font)}));const font=fixture.fonts.find(f=>url.endsWith(f.font.fontUrl));const bytes=Buffer.alloc(256+65536*32);for(const [char,hex]of Object.entries(font.columns))Buffer.from(hex,'hex').copy(bytes,256+char.codePointAt(0)*32);return new Response(bytes);}});
  renderer.glyphs=(id,text)=>api.glyphs({deviceId:43,hardware:402},id,text);
  const draw=renderer();
  for(const id of [2,4])for(const text of ['Ваш текст','Бла бла','TEST 123']){
    const font=await draw.glyphs(id,text),width=draw.measure(font,text);assert.ok(width<128,`${text} font ${id} should fit 128px`);
    const canvas=createCanvas(128,128),item={TextId:2,type:22,TextString:text,font:id,x:0,y:87,TextWidth:128,Textheight:20,align:3,color:'#ffffff'};
    assert.deepEqual([...draw.draw(canvas,{ItemList:[item]})],[]);const box=bounds(canvas);assert.ok(box.maxY-box.minY>=7,'upright letters are taller than the broken sideways strokes');assert.ok(box.minX>0&&box.maxX<127,'whole text remains inside the screen');assert.ok(Math.abs((box.minX+box.maxX)/2-63.5)<=1,'ink is centered');assert.ok(box.minY>=87&&box.maxY<107,'preserve the configured text area');
    const left=createCanvas(128,128),right=createCanvas(128,128);draw.draw(left,{ItemList:[{...item,align:4}]});draw.draw(right,{ItemList:[{...item,align:5}]});assert.equal(bounds(left).minX,0);assert.equal(bounds(right).maxX,127);
  }
  for(const id of [2,4]){
    const text='IWIWIWIW';await draw.glyphs(id,text);
    const canvas=createCanvas(128,128),item={TextId:2,type:22,TextString:text,font:id,x:0,y:0,TextWidth:30,Textheight:120,align:2,speed:20,color:'#ffffff'};
    draw.draw(canvas,{ItemList:[item]});const wrapped=bounds(canvas);assert.ok(wrapped.maxX<30);assert.ok(wrapped.maxY>16,'proportional text wraps into multiple lines');
    const moving='Ваш текст';await draw.glyphs(id,moving);
    for(const dir of [0,1]){
      const a=createCanvas(128,128),b=createCanvas(128,128),scroll={...item,TextString:moving,align:0,TextWidth:128,Textheight:20,speed:100,dir};
      draw.draw(a,{ItemList:[scroll]}, {},2000);draw.draw(b,{ItemList:[scroll]}, {},2200);
      assert.equal(bounds(b).minX-bounds(a).minX,dir===0?-10:10,'scroll keeps the selected direction and proportional spacing');
    }
  }
});
