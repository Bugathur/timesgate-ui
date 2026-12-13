// Run from timesgate-ui with Chrome and puppeteer-core available. All HTTP responses are simulated.
const puppeteer=require('puppeteer-core');
const fs=require('node:fs'),assert=require('node:assert/strict');
process.env.TG_DASHBOARD_DATA_DIR=fs.mkdtempSync('/tmp/tg-browser-cal-');
require('../dashboard/ics').load=async url=>{
  const time=Date.now()+(url.includes('/work/')?3600000:1800000);
  return [{iCalUID:url.includes('/work/')?'work':'family',summary:url.includes('/work/')?'Call':'Lunch',
    start:{dateTime:new Date(time).toISOString()},end:{dateTime:new Date(time+1800000).toISOString()}}];
};
const widget=require('../dashboard')({id:'calendar',settings:{},update(){},log(){},isLive:()=>true});
const requests=[];
global.fetch=async (url,options)=>{
  if(String(url).includes('oauth2.googleapis.com/token')) return Response.json({refresh_token:'mockRefresh',access_token:'mockAccess',expires_in:3600});
  if(String(url).includes('/calendarList'))return Response.json({items:[{id:'one',summary:'Work',primary:true},{id:'two',summary:'Family'}]});
  return Response.json({items:[]});
};
(async()=>{
const browser=await puppeteer.launch({executablePath:process.env.CHROME_BIN || '/usr/bin/google-chrome',headless:true,args:['--disable-dev-shm-usage']});
try {
 const page=await browser.newPage();page.setDefaultTimeout(5000);
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.setRequestInterception(true);
 page.on('request',req=>req.respond({status:200,contentType:'text/html',body:'<div class="dashboard-panel"></div>'}));
 await page.goto('http://dashboard.test');
 await page.exposeFunction('callAPI',async(name,body)=>{
   const u=new URL('http://test/'+name);
   const route=(body?'POST':'GET')+' '+u.pathname;
   if(route!=='POST /complete')assert.ok(!JSON.stringify(body||{}).includes('browserCode'));
   requests.push(route);
   return widget.routes[route]({query:u.searchParams,body,local:true});
 });
 await page.evaluate(()=>window.TG={plugin:()=>({el:q=>document.querySelector(q),api:window.callAPI})});
 await page.addScriptTag({path:'public/dashboard.js'});
 await page.evaluate(()=>window.setupDashboardPlugin('calendar'));
 await page.waitForSelector('input[type=password]');
 const click=text=>page.evaluate(text=>[...document.querySelectorAll('button')].find(x=>x.textContent===text).click(),text);
 await page.evaluate(()=>{for(const e of document.querySelectorAll('label')){
   if(e.textContent==='OAuth Client ID')e.querySelector('input').value='mockClient';
   if(e.textContent==='Client Secret')e.querySelector('input').value='secret';
 }});
 await click('Добавить календарь');
 await click('Добавить календарь');
 await page.evaluate(()=>{
   document.querySelectorAll('.dash-subscription').forEach((row,i)=>{
     const name=i?'personal':'work';
     row.querySelector('[type=text]').value=name;
     row.querySelector('[type=password]').value='https://example.org/'+name+'/private.ics';
   });
 });
 await click('Сохранить');
 await page.waitForFunction(()=>document.querySelectorAll('.dash-subscription .hint').length===2);
 assert.equal(widget.routes['GET /status']({local:true}).title,'Lunch');
 assert.equal(await page.$$eval('.dash-subscription [type=password]',nodes=>nodes.every(n=>!n.value)),true);
 await click('Убрать');
 await click('Сохранить');
 await page.waitForFunction(()=>document.querySelectorAll('.dash-subscription .hint').length===1 && document.querySelector('.dash-subscription [type=text]').value==='personal');
 await page.waitForFunction(()=>document.querySelector('.dash-status').textContent==='Сохранено');
 await page.evaluate(()=>[...document.querySelectorAll('label')].find(e=>e.textContent==='Client Secret').querySelector('input').value='secret');
 await click('Подключить Google');
 await page.waitForSelector('a[target=_blank]');
 const url=new URL(await page.$eval('a[target=_blank]',e=>e.href));
 assert.equal(url.hostname,'accounts.google.com');
 const cb=url.searchParams.get('redirect_uri')+'?code=browserCode&state='+url.searchParams.get('state');
 await page.evaluate(cb=>document.querySelector('input[placeholder*="localhost"]').value=cb,cb);
 await click('Завершить подключение');
 await page.waitForFunction(()=>document.body.textContent.includes('Family'));
 await page.evaluate(()=>[...document.querySelectorAll('label')].find(e=>e.textContent==='Family').querySelector('input').click());
 await click('Сохранить');
 await page.waitForFunction(()=>document.body.textContent.includes('Сохранено'));
 assert.deepEqual(widget.routes['GET /config']({local:true}).selected,['one','two']);
 assert.equal(widget.routes['GET /config']({local:true}).ics.length,1);
 assert.deepEqual(errors,[]);
 assert.equal(requests.filter(route=>route==='POST /complete').length,1);
 console.log('Chrome remote flow passed',requests);
} finally {await browser.close();widget.stop();fs.rmSync(process.env.TG_DASHBOARD_DATA_DIR,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1;});
