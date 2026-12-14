const assert=require('node:assert/strict');
const {adapt,pages}=require('./data.cjs');
const demo=require('../public/theme-demo');
const f=require('./fixtures.cjs')();
for (const sample of Object.values(f)) {
  assert.equal(sample.length,5);
  for(const row of sample[0].rows) assert.equal(row.history.length,14);
  for(const row of sample[1].rows) assert.equal(row.agents.length,4);
  for(const field of sample[3].fields){
    assert.equal(field.present,field.value!==null);
    assert.equal(field.critical,field.value>=90);
    assert.equal(field.unit,['TEMP','GTEMP'].includes(field.key)?'°':'%');
  }
}
assert.deepEqual(f.swap[1].rows.slice().reverse(),f.active[1].rows);
assert.equal(f.short[0].rows[0].history.at(-1),'up');
assert.equal(f.short[0].rows[1].samples,0);
for (const [prefix,state] of Object.entries({alarm:'error',both:'both',rest:'rest',ask:'ask',quiet:'idle',lost:'offline',triple:'error'}))
  for(let i=0;i<3;i++)assert.equal(f[prefix+i][1].rows[i].state,state);
assert.equal(f.off[1].off,true);
assert.equal(f.offline[1].off,false);
assert.equal(f.offline[1].rows[1].connected,false);
assert.equal(f.m1008[2].duration,'16ч 48м');
assert.equal(f.m60[2].duration,'1 ч');
assert.equal(f.m45[2].duration,'45 мин');
assert.equal(f.end[2].state,'end');
assert.equal(f.start[2].state,'start');
assert.equal(f.error[3].fields[1].value,0);
assert.equal(f.error[3].fields[2].value,null);
assert.equal(f.noapi[4].created,null);
assert.equal(f.zero[4].created,0);
assert.equal(f.equal[4].mergedTrend,0);
assert.equal(f.created[4].merged,f.active[4].merged);
assert.equal(f.merged[4].created,f.active[4].created);
for (const [w,index,seconds] of [['host-resources',3,45],['github-activity',4,40]]) {
  const view=demo('active')[w], slides=pages(w,view);
  assert.equal(slides.length*view.seconds,seconds);
  assert.deepEqual(slides.map((s,i)=>f[['active','week','third'][i]][index]),slides);
  assert.deepEqual(adapt(w,view.slides[0]),slides[0]);
}
console.log('OK',Object.keys(f).length);
