const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const fixture=require('./fixtures/native-font-matrices.json');
const expected={
  2:{
    'В':['................','................','................','####............','#...#...........','#...#...........','####............','#...#...........','#...#...........','#...#...........','####............','................','................','................','................','................'],
    A:['................','................','................','..##............','..##............','.#..#...........','.#..#...........','.#..#...........','######..........','#....#..........','#....#..........','................','................','................','................','................'],
  },
  4:{
    'В':['..............','..............','..............','#####.........','#....#........','#....#........','#....#........','#####.........','#....#........','#....#........','#....#........','#####.........','..............','..............'],
    A:['..............','..............','..............','...#..........','..#.#.........','..#.#.........','..#.#.........','.#...#........','.#...#........','.#####........','#.....#.......','#.....#.......','..............','..............'],
  },
};
function fonts(t){
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'tg-fonts-'));
  t.after(()=>{fs.rmSync(dir,{recursive:true,force:true});delete process.env.TG_MEDIA_DATA_DIR;});
  process.env.TG_MEDIA_DATA_DIR=dir;delete require.cache[require.resolve('../native-fonts')];
  const {createFontCatalog}=require('../native-fonts');let catalogs=0,files=0;
  const api=createFontCatalog({fetcher:async url=>{
    if(url.includes('GetTimeDialFontList')){catalogs++;return new Response(JSON.stringify({ReturnCode:0,FontList:fixture.fonts.map(f=>f.font)}));}
    files++;const item=fixture.fonts.find(f=>url.endsWith(f.font.fontUrl));assert.ok(item);
    const bytes=Buffer.alloc(256+65536*32);
    for(const [char,hex]of Object.entries(item.columns))Buffer.from(hex,'hex').copy(bytes,256+char.codePointAt(0)*32);
    return new Response(bytes);
  }});
  return {api,stats:()=>({catalogs,files}),unit:{deviceId:42,hardware:402}};
}
test('original font 2/4 glyphs are upright, with independent Cyrillic and Latin shape references',async t=>{
  const {api,unit,stats}=fonts(t);
  for(const id of [2,4]){
    const result=await api.glyphs(unit,id,'ВA IW X');assert.deepEqual(result.missing,['X']);
    for(const char of ['В','A']){const mask=Buffer.from(result.glyphs[char],'base64');const rows=Array.from({length:result.h},(_,y)=>Array.from(mask.subarray(y*result.w,(y+1)*result.w),v=>v?'#':'.').join(''));assert.deepEqual(rows,expected[id][char],`font ${id} ${char} must face upright`);}
    assert.ok(result.advances.I<result.advances.W,'proportional letters must not use a full matrix cell');
    assert.ok(result.advances[' ']>1);assert.ok(result.advances[' ']<result.w);
    await api.glyphs(unit,id,'В');
  }
  assert.deepEqual(stats(),{catalogs:1,files:2},'reuse original cached files for later previews');
});
