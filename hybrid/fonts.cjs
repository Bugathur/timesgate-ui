const fs=require('node:fs');
const path=require('node:path');
const list=['oswald','comfortaa','exo-2'].flatMap(family=>['latin','cyrillic'].map(subset=>{
  const weight=family==='oswald'?'600':'700';
  const file=path.join(__dirname,'fonts',family+'-'+subset+'-'+weight+'-normal.woff2');
  return {family,weight,file,range:subset==='latin'?'U+0000-00FF,U+2000-206F,U+2212':'U+0400-04FF'};
}));
let ready=false;
function register(){
  if(ready)return;
  const {GlobalFonts}=require('@napi-rs/canvas');
  for(const {file,family} of list)if(!GlobalFonts.registerFromPath(file,file.includes('-cyrillic-')?family+'Cyr':family))throw Error('Missing font '+family);
  ready=true;
}
function browser(){
  return list.map(({file,...face})=>({...face,src:fs.readFileSync(file).toString('base64')}));
}
module.exports={register,browser};
