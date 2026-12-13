const {prepare}=require('./theme-packages');
const {artwork}=require('./art');
const {syncPackages}=require('./renderer');
const {scenes}=require('./kinetic');
const demo=require('../public/theme-demo');

process.once('message',({packet,preview})=>{
  try {
    const pkg=prepare(packet);
    syncPackages([pkg]);
    scenes[pkg.name].strict=true;
    if(preview) {
      const data=demo(preview.mode)[preview.widget];
      const gif=artwork(preview.widget)(data,pkg.name,true).gif;
      return process.send({gif:gif.toString('base64')});
    }
    for(const [widget,data] of Object.entries(demo('active'))) {
      artwork(widget)(data,pkg.name,true).gif;
    }
    process.send({ok:true});
  } catch(e) { process.send({error:e.message}); }
});
