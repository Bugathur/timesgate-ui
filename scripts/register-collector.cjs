// Run locally in the collector directory. All communication with the controller uses REST.
const fs = require('node:fs');
const {isIPv4} = require('node:net');
const {setTimeout: wait} = require('node:timers/promises');

function privateIP(ip) {
  return isIPv4(ip) && /^(10\.|192\.168\.|172\.(1[6-9]|2[0-9]|3[01])\.|100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.)/.test(ip);
}
async function register(id, ip, token, controller, request=fetch) {
  if (!/^[\w.-]{1,63}$/.test(id) || !privateIP(ip) || !privateIP(controller) || ip===controller)
    throw Error('Укажите ID хоста и частные IPv4 collector и контроллера');
  const base='http://'+controller+':47802/api/paseo';
  if (!/^[\w.~+/=-]{32,256}$/.test(token)) throw Error('Неверный формат ключа');
  const url = 'http://'+ip+':47810';
  async function json(endpoint,options={}) {
    const response=await request(endpoint,{...options,signal:AbortSignal.timeout(6000),redirect:'error'});
    if (!response.ok) throw Error('HTTP '+response.status+' при обращении к '+endpoint);
    return response.json();
  }
  const status=await json(url+'/api/v1/status',{headers:{authorization:'Bearer '+token}});
  const disk=status.resources?.disks?.find(d=>d.mount==='/');
  if(status.version!==1 || status.host?.id!==id || !status.paseo?.available ||
     !status.resources?.available || !Number.isFinite(disk?.usagePercent))
    throw Error('Проверьте host.id, Paseo и данные о заполнении корневого раздела');
  const config=base+'/config';
  const existing=(await json(config)).hosts.find(h=>h.id===id);
  if (!existing || (existing.url && existing.url!==url)) throw Error('Проверьте адрес хоста в настройках контроллера');
  await json(config,{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({hosts:[{id,url,token}]})});
  for(let i=0;i<8;i++){
    const row=(await json(base+'/status')).rows.find(r=>r.name===id.toUpperCase());
    if(row?.agents) return {host:id,agents:row.agents,usagePercent:disk.usagePercent};
    await wait(1500);
  }
  throw Error('Адрес сохранён, но счётчики ещё не получены');
}
module.exports={register};
if(require.main===module || process.argv[1]==='-'){
  const [, , id, ip, controller] = process.argv;
  register(id,ip,fs.readFileSync('credentials/api-token','utf8').trim(),controller)
    .then(data=>console.log(JSON.stringify(data))).catch(e=>{console.error(e.message);process.exitCode=1;});
}
