const fs = require('node:fs');
const path = require('node:path');
const { check, local } = require('./common');
const { widgets, preferences, edit } = require('./theme-settings');
const { themes } = require('./renderer');
const rotation = require('./rotation');

// Only these pure drawing modules can be served to a browser. Wrap their
// CommonJS scopes once, in dependency order, without eval or Node polyfills.
let bundle;
function rendererScript() {
  if (!bundle) {
    const modules = ['duration','timeline','../hybrid/engine','../hybrid/type','../hybrid/cirrus/field','../hybrid/cirrus-live',
      '../hybrid/sunbreak/cast','../hybrid/sunbreak/scene',
      ...require('../hybrid/player').canvasStyles.map(id=>'../hybrid/fantasy/'+id),
      ...require('../hybrid/player').studioStyles.map(id=>'../hybrid/'+id+'/scene'),'../hybrid/player',
      'theme-program','kinetic','styles','layouts','motion','renderer'].map(name=>{
      const source=fs.readFileSync(path.join(__dirname,name+'.js'),'utf8');
      const key=name.startsWith('../')?name:'./'+name;
      const base=JSON.stringify(path.posix.dirname(key)+'/');
      return '(function(module,require){\n'+source+'\nmodules["'+key+'"]=module.exports;\n})({exports:{}},id=>modules[id==="../sunbreak/cast"?"../hybrid/sunbreak/cast":id.startsWith("./")?'+base+'+id.slice(2):id.replace(/^(?:\\.\\.\\/)+dashboard\\//,"./")]);';
    });
    bundle='(()=>{const modules={"./theme-packages":'+JSON.stringify({seeds:require('./theme-packages').seeds})+'};\n'+modules.join('\n')+'\nwindow.TGRenderer=modules["./renderer"];Object.assign(window.TGRenderer.v3,'+JSON.stringify(require('./renderer').v3)+');window.TGRenderer.fonts='+JSON.stringify(require('../hybrid/fonts.cjs').browser())+';})();';
  }
  return bundle;
}

function gallery(shared, active, colors, save) {
  return function request(ctx, units) {
    local(ctx);
    const unit=ctx.unit || units[0]?.id;
    check(!unit || units.some(u=>u.id===unit),'Устройство не найдено',404);
    const key=ctx.method+' '+ctx.path;
    if (key==='GET /data') {
      const now=Date.now();
      return Object.fromEntries(widgets.map(id=>[id,active.get(id)?.sample(now) || null]));
    }
    if (key==='GET /') return {widgets, colors};
    if (key==='PATCH /settings' || key==='POST /apply') {
      const action=ctx.body?.action;
      check(['apply','clear','pin'].includes(action)===(key==='POST /apply'),'Неверное действие');
      let next=edit(shared,units,unit,ctx.body);
      const affectsRotation=!['favorite','favoriteMany'].includes(action);
      if (next.randomScreens && affectsRotation) {
        if (JSON.stringify(next.themePreferences.excluded)!==JSON.stringify(shared.themePreferences?.excluded)) {
          // Rebuild the common deck without moving the next scheduled switch.
          const {round,screenThemes}=rotation.advance(next,themes,Date.now());
          Object.assign(next,{round,screenThemes});
        }
        next=rotation.reconcile(next,units);
      }
      save(next,key==='POST /apply' || (next.randomScreens && affectsRotation));
    } else check(key==='GET /settings','Маршрут не найден',404);
    return preferences(shared,unit);
  };
}
module.exports={gallery,rendererScript};
