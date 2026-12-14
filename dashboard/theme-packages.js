const fs=require('node:fs');
const path=require('node:path');
const {parse}=require('acorn');
const {compile}=require('./theme-program');
const {check}=require('./common');
const widgets=['uptime','paseo','calendar','host-resources','github-activity'];

function drawing(source,full) {
  check(typeof source==='string' && source.length<=16384,'Invalid renderer.js');
  check(full===undefined || Array.isArray(full) && full.length<=5 && full.every(id=>widgets.includes(id)),'Invalid full widget list');
  const tree=parse(source,{ecmaVersion:2022});
  compile(tree);
  return tree;
}
function prepare({manifest:m,source}) {
  check([1,2].includes(m?.apiVersion) && typeof m.id==='string' && /^[a-z][a-z0-9-]{0,47}$/.test(m.id) &&
    typeof m.name==='string' && /^[\p{L}\d][\p{L}\d ._-]{0,47}$/u.test(m.name) && !(m.name in Object.prototype),'Invalid theme identity or API version');
  check(Array.isArray(m.palette) && m.palette.length===5 && m.palette.every(c=>typeof c==='string' && /^#[0-9a-f]{6}$/i.test(c)) &&
    widgets.includes(m.widget) && ['default','snake','scales','columns'].includes(m.layout ?? 'default') &&
    ['Sans','Serif','Sans Mono'].includes(m.face ?? 'Sans'),'Invalid palette, widget, layout or face');
  if(m.apiVersion===2){
    const {byteLength,validLength,studioStyles,canvasStyles}=require('../hybrid/player');
    if(m.canvas===true){
      check(canvasStyles.includes(m.style)&&source===''&&m.ui===undefined&&m.layers===undefined,'Invalid Canvas scene');
      require('../hybrid/fonts.cjs').register();
      return {id:m.id,name:m.name,version:m.version,palette:m.palette,widget:m.widget,style:m.style,canvas:true};
    }
    check(['fjord','pelagia','umbra','cirrus','sunbreak',...studioStyles].includes(m.style),'Invalid hybrid style');
    check(typeof source==='string' && source.length<=4*Math.ceil(byteLength/3),'Invalid hybrid size');
    const atlas=Buffer.from(source,'base64');
    check(validLength(atlas.length) && atlas.toString('base64')===source,'Invalid hybrid frames');
    const digest=require('node:crypto').createHash('sha256').update(atlas).digest('hex');
    require('../hybrid/fonts.cjs').register();
    const ui=m.ui===undefined?{}:{tree:drawing(m.ui,m.full),full:m.full??widgets,face:m.face};
    return {id:m.id,name:m.name,version:m.version,palette:m.palette,widget:m.widget,style:m.style,digest,atlas,...ui};
  }
  const tree=drawing(source,m.full);
  return {id:m.id,name:m.name,version:m.version,palette:m.palette,widget:m.widget,layout:m.layout,face:m.face,full:m.full,tree};
}
function readPackage(dir) {
  return {manifest:JSON.parse(fs.readFileSync(path.join(dir,'manifest.json'),'utf8')),
    source:fs.readFileSync(path.join(dir,'renderer.js'),'utf8')};
}
const root=path.join(__dirname,'../themes');
const defaults=['serpentarium','origami-core','gravity','parliament'].map(id=>readPackage(path.join(root,id)));
async function buildPackage(dir){
  const manifest=JSON.parse(fs.readFileSync(path.join(dir,'manifest.json'),'utf8'));
  if(manifest.apiVersion!==2)return readPackage(dir);
  if(manifest.canvas===true)return {manifest,source:''};
  const ui=path.join(dir,'renderer.js');
  if(fs.existsSync(ui)){
    manifest.ui=fs.readFileSync(ui,'utf8');
    drawing(manifest.ui,manifest.full);
  }
  const source=await require('../hybrid/bake.cjs').bake(dir,manifest);
  return {manifest,source};
}
module.exports={prepare,readPackage,buildPackage,defaults,seeds:defaults.map(prepare)};
