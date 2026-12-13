const fs=require('node:fs');
const {buildPackage}=require('../dashboard/theme-packages');
async function main([command,arg,...options]) {
  const commands=['installed','install','preview','delete'];
  if(!commands.includes(command) || (!arg && command!=='installed'))
    throw Error('npm run theme -- '+commands.join('|')+' <directory or id>');
  const method=command==='installed'?'GET':command==='delete'?'DELETE':'POST';
  const route=method==='DELETE'?encodeURIComponent(arg):command;
  const config=fs.existsSync('.env')?require('node:util').parseEnv(fs.readFileSync('.env','utf8')):{};
  const bind=process.env.TG_BIND_ADDRESS || config.TG_BIND_ADDRESS;
  const host=!bind || bind==='0.0.0.0'?'127.0.0.1':bind;
  const local=host==='127.0.0.1' || Object.values(require('node:os').networkInterfaces()).flat().some(item=>item.address===host);
  if(!local) throw Error('Run the CLI on the controller host');
  const port=Number(process.env.TG_THEME_PORT || process.env.PORT || 47802);
  const packet=command==='install';
  const body=packet?await buildPackage(arg):{id:arg};
  if(command==='preview') {
    body.widget=options[0] || 'uptime';
    body.mode=options[1] || 'active';
  }
  const response=await fetch('http://'+host+':'+port+'/api/themes/'+route,{
    method,headers:{'Content-Type':'application/json','X-TG-Package':'1'},
    body:method==='POST'?JSON.stringify(body):undefined,redirect:'error'
  });
  if(!response.ok) throw Error(response.status+' '+await response.text());
  if(command==='preview') {
    const file=options[2] || 'preview.gif';
    fs.writeFileSync(file,Buffer.from(await response.arrayBuffer()),{flag:'wx'});
    console.log(file);
  } else console.log(JSON.stringify(await response.json(),null,2));
}
main(process.argv.slice(2)).catch(error=>{
  console.error(error.cause?.message || error.message);
  process.exitCode=1;
});
