const test=require('node:test'),assert=require('node:assert/strict');
const {create,flush,json,session}=require('./helpers/account-runtime.cjs');
function store({empty=false,barrier=false}={}){
 let row=empty?null:{data:{},updated_at:'2026-01-01T00:00:00.000Z'},waiting=[],reads=0;
 return {get:()=>structuredClone(row),change:data=>{row={data,updated_at:'2026-02-01T00:00:00.000Z'};},handle:async r=>{
  const url=new URL(r.url);if(!url.pathname.includes('/user_progress'))return;
  if(r.method==='GET'){
   const snapshot=structuredClone(row);
   if(barrier&&++reads<=2){await new Promise(resolve=>{waiting.push(resolve);if(waiting.length===2)waiting.forEach(f=>f());});}
   return json(snapshot?[snapshot]:[]);
  }
  const body=JSON.parse(r.body);
  if(r.method==='PATCH'){
   if(!row||url.searchParams.get('updated_at')!=='eq.'+row.updated_at)return json([]);
   row={...row,...body};return json([row]);
  }
  if(row&&!String(r.headers.Prefer).includes('merge-duplicates'))return json({code:'23505'},409);
  row=body;return json([row],201);
 }};
}
for(const empty of [false,true])test(`two clients retain both check-in dates during concurrent ${empty?'first insert':'update'}`,async t=>{
 const cloud=store({empty,barrier:true}),a=create(t,{fetchImpl:cloud.handle}),b=create(t,{fetchImpl:cloud.handle});
 a.eval('CheckIns.merge("user-a",{dates:["2020-01-01"]})');b.eval('CheckIns.merge("user-a",{dates:["2020-01-02"]})');
 const results=await Promise.all([a.eval('SYNC.syncNow()'),b.eval('SYNC.syncNow()')]);assert.ok(results.every(x=>x.ok));assert.deepEqual(cloud.get().data.studyCheckIns.dates,['2020-01-01','2020-01-02']);
});
test('a check-in-only save preserves a newer cloud course result',async t=>{
 const cloud=store(),p=create(t,{fetchImpl:cloud.handle});p.eval('SYNC.init()');await p.eval('SYNC.syncNow()');
 cloud.change({...cloud.get().data,sections:{'9-9.1':true}});p.eval('CheckIns.checkIn()');await p.advance(2500);assert.equal(cloud.get().data.sections['9-9.1'],true);
});
test('a pending OTP response cannot replace a session selected in another tab',async t=>{
 let finish;const held=new Promise(resolve=>finish=resolve);const p=create(t,{savedSession:null,fetchImpl:r=>r.url.includes('/auth/v1/verify')?held:undefined});
 const attempt=p.eval('AUTH.verifyCode("first@example.test","123456")').catch(e=>e);await flush();
 const other={...session,user_id:'other-user',email:'other@example.test'};p.w.localStorage.setItem('pyx.auth.v1',JSON.stringify(other));p.w.dispatchEvent(new p.w.StorageEvent('storage',{key:'pyx.auth.v1'}));
 finish(json({...session,user:{id:session.user_id,email:session.email}}));await attempt;assert.equal(p.eval('AUTH.user().userId'),'other-user');
});
test('logging out clears the previous visitor email, code step and resend cooldown',async t=>{
 const p=create(t,{app:true,savedSession:null});await flush();p.doc.getElementById('account-toggle').click();p.doc.getElementById('acct-email').value='previous@example.test';p.doc.getElementById('acct-form').dispatchEvent(new p.w.Event('submit',{bubbles:true,cancelable:true}));await flush();
 await p.eval('AUTH.verifyCode("previous@example.test","123456")');await p.eval('AUTH.signOut()');assert.equal(p.doc.getElementById('acct-email').value,'');assert.equal(p.doc.getElementById('acct-code-form').hidden,true);assert.equal(p.doc.getElementById('acct-msg').textContent,'');assert.equal(p.doc.querySelector('#acct-form button').disabled,false);
});
test('a shared login written before its storage event wins over an old OTP response',async t=>{
 let finish;const held=new Promise(resolve=>finish=resolve),p=create(t,{savedSession:null,fetchImpl:r=>r.url.includes('/auth/v1/verify')?held:undefined});
 const attempt=p.eval('AUTH.verifyCode("first@example.test","123456")').catch(e=>e);await flush();const other={...session,user_id:'other-user',email:'other@example.test'};p.w.localStorage.setItem('pyx.auth.v1',JSON.stringify(other));
 finish(json({...session,user:{id:session.user_id,email:session.email}}));await attempt;p.w.dispatchEvent(new p.w.StorageEvent('storage',{key:'pyx.auth.v1'}));assert.equal(p.eval('AUTH.user().userId'),'other-user');assert.equal(JSON.parse(p.w.localStorage.getItem('pyx.auth.v1')).user_id,'other-user');
});
test('an old refresh cannot overwrite a shared login whose storage notification is delayed',async t=>{
 let finish;const held=new Promise(resolve=>finish=resolve),p=create(t,{savedSession:{...session,expires_at:1},fetchImpl:r=>r.url.includes('/auth/v1/token')?held:undefined});
 const attempt=p.eval('AUTH.getSession()');await flush();p.w.localStorage.setItem('pyx.auth.v1',JSON.stringify({...session,user_id:'other-user',email:'other@example.test'}));finish(json({...session,user:{id:session.user_id,email:session.email}}));await attempt;assert.equal(p.eval('AUTH.user().userId'),'other-user');
});
test('refresh adopts an already-shared account before sending a request for the stale user',async t=>{
 const p=create(t,{savedSession:{...session,expires_at:1}});p.w.localStorage.setItem('pyx.auth.v1',JSON.stringify({...session,user_id:'other-user',email:'other@example.test'}));await p.eval('AUTH.getSession()');assert.equal(p.eval('AUTH.user().userId'),'other-user');assert.equal(p.calls.filter(r=>r.url.includes('/auth/v1/token')).length,0);
});
test('readable but unwritable storage keeps a new in-memory login',async t=>{
 const p=create(t,{savedSession:null});p.w.Storage.prototype.setItem=function(){throw Error('read-only');};await p.eval('AUTH.verifyCode("learner@example.test","123456")');assert.equal(p.eval('AUTH.user().userId'),'user-a');assert.equal((await p.eval('AUTH.getSession()')).user_id,'user-a');
});
