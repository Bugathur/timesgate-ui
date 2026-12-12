const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const dir = fs.mkdtempSync(path.join(require('node:os').tmpdir(),'tg-edge-'));
process.env.TG_STATE_FILE = path.join(dir,'engine.json');
process.env.TG_MEDIA_UPLOAD_DIR = dir;
const transport = require('../device-transport');
const engine = require('../engine');
test.after(()=>fs.rmSync(dir,{recursive:true,force:true}));

test('one edge change per unit, preserving brightness, other zones, alerts and manual control',async t=>{
  const sent=[];
  const rgb={Brightness:90,KeyOnOff:0,LightList:[{SelectEffect:0},{SelectEffect:10},{SelectEffect:5,Color:'#999999'}]};
  transport.send=async (_,__,p,___,valid)=>{
    if(valid && !valid()) return {cancelled:true};
    sent.push(p);
    return p.Command==='Channel/GetRGBInfo'?rgb:{ReturnCode:0};
  };
  let color='#fc7edd';
  engine.init({hasFeed:()=>true,live(){},pageCommand(){},render:()=>({edgeColor:color,parts:[]})});
  const u=engine.addUnit({ip:'127.0.0.3',hardware:402});
  t.after(()=>u.shutdown());
  for(let i=0;i<5;i++)u.assign('widget'+i,[i]);
  await u.rt.running;
  await u.update('widget2');
  const sets=()=>sent.filter(p=>p.Command==='Channel/SetRGBInfo');
  assert.equal(sets().length,1);
  const p=sets()[0];
  assert.equal(p.Brightness,90);
  assert.equal(p.KeyOnOff,0);
  assert.equal(p.SelectLightIndex,1);
  assert.deepEqual(p.LightList[1],{SelectEffect:4,Color:color,ColorCycle:0});
  assert.deepEqual(p.LightList[2],rgb.LightList[2]);
  u.edgeFlash(10);
  await new Promise(resolve=>setTimeout(resolve,35));
  assert.deepEqual(sets().at(-1),p);
  const manual={...p,Color:'#012345'};
  await u.send(manual,true);
  await u.update('widget0');
  assert.equal(sets().at(-1).Color,manual.Color);
  color='#46ff55';
  u.lightShow={};
  await u.update('widget3');
  assert.equal(sets().at(-1).Color,manual.Color);
  u.lightShow=null;
  await u.update('widget3');
  assert.equal(sets().at(-1).Color,color);
  color=null;
  const before=sent.length;
  await u.update('widget0');
  assert.equal(sent.length,before);
});

test('402 readback skips an identical solid edge but never mistakes the backlight for it',async t=>{
  const u=engine.addUnit({ip:'127.0.0.4',hardware:402});
  t.after(()=>u.shutdown());
  let zone=1, writes=0;
  transport.send=async (_,__,p)=>{
    if(p.Command==='Channel/SetRGBInfo'){writes++;return {ReturnCode:0};}
    return {SelectLightIndex:zone,Color:'#FC7EDD',Brightness:90,ColorCycle:0,OnOff:1,
      LightList:[{SelectEffect:0},{SelectEffect:4},{SelectEffect:0}]};
  };
  await u.syncThemeEdge('#fc7edd',()=>true);
  assert.equal(writes,0);
  assert.equal(u.edge.Color,'#fc7edd');
  zone=2;
  await u.syncThemeEdge(null,()=>true);
  await u.syncThemeEdge('#fc7edd',()=>true);
  assert.equal(writes,1);
});
