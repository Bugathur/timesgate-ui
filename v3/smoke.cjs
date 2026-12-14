const {v3}=require('../dashboard/renderer');
const {artwork}=require('../dashboard/art');
const {widgets}=require('./data.cjs');
const demo=require('../public/theme-demo')('active');
const assert=require('node:assert/strict');
async function test(){
 assert.equal(Object.keys(v3).length,9);
 const jobs=[];
 for(const name of Object.keys(v3))for(const id of widgets){
   const paint=artwork(id);
   const item=paint(demo[id],name,true,'http://local');
   const job=item.result.parts[0].jobs[0];
   assert.ok(job.gifUrl.endsWith(item.key));
   jobs.push(async()=>{
     await job.prepare();
     const gif=await paint.find(item.key).prepare();
     assert.equal(gif.toString('ascii',0,3),'GIF');
     assert.ok(gif.length>1024);
     assert.equal(gif.readUInt16LE(6),128);
     assert.equal(gif.readUInt16LE(8),128);
     console.log(name,id,gif.length);
   });
 }
 await Promise.all([0,1].map(async()=>{while(jobs.length)await jobs.shift()()}));
}
test().catch(err=>{console.error(err);process.exitCode=1});
