const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
function setup({store=new Map(),day='2026-12-04',deny=false}={}){
 let user={userId:'alice'},now=new Date(day+'T12:00:00').getTime();const events=[];
 class Clock extends Date{constructor(...args){super(...(args.length?args:[now]));}static now(){return now;}}
 const context=vm.createContext({Date:Clock,JSON,Map,Set,AUTH:{user:()=>user},CustomEvent:class{constructor(type){this.type=type;}},window:{dispatchEvent:e=>events.push(e.type),addEventListener:()=>{}},localStorage:{getItem:k=>{if(deny)throw Error('denied');return store.get(k)||null;},setItem:(k,v)=>{if(deny)throw Error('denied');store.set(k,v);}}});
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../js/checkins.js'),'utf8'),context);
 return {run:s=>vm.runInContext(s,context),plain:s=>JSON.parse(JSON.stringify(vm.runInContext(s,context))),store,events,user:u=>user=u,day:d=>now=new Date(d+'T12:00:00').getTime()};
}
test('a signed-in learner checks in once per local calendar day and survives reload',()=>{
 const p=setup();assert.equal(p.run('CheckIns.checkIn().added'),true);assert.equal(p.run('CheckIns.checkIn().added'),false);assert.equal(p.run('CheckIns.stats().total'),1);assert.equal(p.run('CheckIns.stats().today'),true);assert.equal(setup({store:p.store}).run('CheckIns.stats().total'),1);
});
test('check-ins are isolated by account and guests cannot check in',()=>{
 const p=setup();p.run('CheckIns.checkIn()');p.user({userId:'bob'});assert.equal(p.run('CheckIns.stats().total'),0);p.run('CheckIns.checkIn()');p.user(null);assert.equal(p.run('CheckIns.checkIn().ok'),false);p.user({userId:'alice'});assert.equal(p.run('CheckIns.stats().total'),1);
});
test('consecutive days follow calendar dates over leap day and a missed day',()=>{
 const p=setup({day:'2024-03-01'});p.run('CheckIns.merge("alice",{dates:["2024-02-28","2024-02-29"]})');assert.equal(p.run('CheckIns.stats().streak'),2);p.run('CheckIns.checkIn()');assert.equal(p.run('CheckIns.stats().streak'),3);p.day('2024-03-03');assert.equal(p.run('CheckIns.stats().streak'),0);p.run('CheckIns.checkIn()');assert.equal(p.run('CheckIns.stats().streak'),1);assert.equal(p.run('CheckIns.stats().total'),4);
});
test('merging deduplicates dates, ignores malformed dates and never credits future days',()=>{
 const p=setup();p.run('CheckIns.merge("alice",{dates:["2026-12-03","2026-12-03","2026-02-30","2026-13-01","bad","2026-12-05"]})');assert.equal(p.run('CheckIns.stats().total'),1);assert.equal(p.run('CheckIns.stats().first'),'2026-12-03');p.run('CheckIns.checkIn()');assert.equal(p.run('CheckIns.stats().total'),2);assert.equal(p.run('CheckIns.stats().streak'),2);
});
test('cloud and another tab dates union without erasing this account local dates',()=>{
 const p=setup();p.run('CheckIns.checkIn()');p.run('CheckIns.merge("alice",{dates:["2026-12-02"]})');const other=setup({store:p.store,day:'2026-12-03'});other.run('CheckIns.checkIn()');assert.equal(p.run('CheckIns.stats().total'),3);assert.equal(p.run('CheckIns.stats().streak'),3);assert.equal(p.run('CheckIns.snapshot("bob").dates.length'),0);
});
test('blocked storage keeps the current page check-in and shows a save warning',()=>{
 const p=setup({deny:true});assert.equal(p.run('CheckIns.checkIn().ok'),true);assert.equal(p.run('CheckIns.stats().total'),1);assert.match(p.run('CheckIns.stats().storageWarning'),/本页|保存/);assert.equal(p.run('CheckIns.checkIn().added'),false);
});
