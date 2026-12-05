const {test}=require('node:test'),assert=require('node:assert/strict');
const {create,session,json,flush}=require('./helpers/account-runtime.cjs');
function storageEvent(p,key){p.w.dispatchEvent(new p.w.StorageEvent('storage',{key,storageArea:p.w.localStorage}));}
function search(p,q){p.doc.getElementById('qa-input').value=q;p.doc.getElementById('qa-send').click();}

test('logout in another tab clears the cached user and stops cloud requests',async t=>{
 const p=create(t);p.eval('SYNC.init()');await flush();const before=p.calls.length;
 p.w.localStorage.removeItem('pyx.auth.v1');storageEvent(p,'pyx.auth.v1');await flush();assert.equal(p.eval('AUTH.user()'),null);
 p.eval('Progress.markSection("1-1.1")');await p.advance(60000);assert.equal(p.calls.length,before);
});
test('another tab login updates the cached identity without writing an echo to storage',async t=>{
 const p=create(t,{savedSession:null});const next={...session,user_id:'user-b',email:'other@example.test'};p.w.localStorage.setItem('pyx.auth.v1',JSON.stringify(next));
 const original=p.w.localStorage.setItem;let writes=0;p.w.Storage.prototype.setItem=function(...args){writes++;return original.apply(this,args);};storageEvent(p,'pyx.auth.v1');await flush();
 assert.equal(p.eval('AUTH.user()?.userId'),'user-b');assert.equal(writes,0);
});
test('another tab token renewal lets the pending sync continue with the newer same-user token',async t=>{
 let finish;const refreshed=new Promise(resolve=>finish=resolve);
 const p=create(t,{savedSession:{...session,expires_at:1},fetchImpl:r=>r.url.includes('/auth/v1/token')?refreshed:undefined});p.eval('SYNC.init()');await flush();
 p.w.localStorage.setItem('pyx.auth.v1',JSON.stringify({...session,access_token:'other-tab-current-token'}));storageEvent(p,'pyx.auth.v1');finish(json({...session,access_token:'old-request-result',user:{id:session.user_id,email:session.email}}));await flush();
 assert.equal(p.eval('SYNC.status().state'),'ok');const reads=p.calls.filter(r=>r.url.includes('/user_progress')&&r.method==='GET');assert.equal(reads.length,1);assert.equal(reads[0].headers.Authorization,'Bearer other-tab-current-token');
});
test('feedback double click sends once and blocks further submissions for ten seconds',async t=>{
 let resolve,posts=0;const response=new Promise(r=>resolve=r);
 const p=create(t,{app:true,hash:'#/feedback',savedSession:null,fetchImpl:r=>{if(r.url.includes('/rest/v1/feedback')){if(r.method==='POST'){posts++;return response;}return json([]);}}});await flush();
 p.doc.getElementById('fb-text').value='test feedback';p.doc.getElementById('fb-send').click();p.doc.getElementById('fb-send').click();await flush();assert.equal(posts,1);assert.equal(p.doc.getElementById('fb-send').disabled,true);
 resolve(json([]));await flush();p.doc.getElementById('fb-text').value='second';p.doc.getElementById('fb-send').click();await flush();assert.equal(posts,1);assert.match(p.doc.getElementById('fb-msg').textContent,/10 秒/);
});
test('a successful feedback post remains successful when cooldown storage cannot be saved',async t=>{
 const p=create(t,{app:true,hash:'#/feedback',savedSession:null,fetchImpl:r=>r.url.includes('/rest/v1/feedback')?json([]):undefined});await flush();const original=p.w.Storage.prototype.setItem;p.w.Storage.prototype.setItem=function(key,value){if(key==='pyx.fb.last')throw Error('denied');return original.call(this,key,value);};
 p.doc.getElementById('fb-text').value='test feedback';p.doc.getElementById('fb-send').click();await flush();assert.match(p.doc.getElementById('fb-msg').textContent,/已收到/);assert.equal(p.doc.getElementById('fb-text').value,'');
});
test('an older feedback response cannot replace the fresh list after submitting',async t=>{
 let finish,reads=0;const oldList=new Promise(resolve=>finish=resolve);
 const p=create(t,{app:true,hash:'#/feedback',savedSession:null,fetchImpl:r=>{if(r.url.includes('/rest/v1/feedback'))return r.method==='POST'?json([]):++reads===1?oldList:json([{text:'fresh feedback',created_at:'2026-12-04T00:00:00Z'}]);}});
 await flush();p.doc.getElementById('fb-text').value='fresh feedback';p.doc.getElementById('fb-send').click();await flush();assert.match(p.doc.getElementById('fb-list').textContent,/fresh feedback/);finish(json([]));await flush();assert.match(p.doc.getElementById('fb-list').textContent,/fresh feedback/);
});
test('PostgREST rate_limited errors retain a readable cooldown message',async t=>{
 const p=create(t,{app:true,hash:'#/feedback',savedSession:null,fetchImpl:r=>r.url.includes('/rest/v1/feedback')?(r.method==='POST'?json({code:'P0001',message:'rate_limited'},400):json([])):undefined});await flush();p.doc.getElementById('fb-text').value='test feedback';p.doc.getElementById('fb-send').click();await flush();assert.match(p.doc.getElementById('fb-msg').textContent,/10 秒/);
});
test('invalid error IDs show a missing page',async t=>{
 const p=create(t,{app:true,hash:'#/errors/not-a-number',savedSession:null});await flush();assert.match(p.doc.querySelector('h1').textContent,/找不到|不存在/);
});
test('returning from content restores focus to the saved search answer',async t=>{
 const p=create(t,{app:true,hash:'#/',savedSession:null});p.w.PYTHON_SITE_CONFIG.supabaseAI=false;search(p,'return 和 print 的区别');await flush();p.w.location.hash='#/course/4/4.1';p.w.render();
 p.w.location.hash=p.doc.querySelector('.search-return a').getAttribute('href');p.w.render();await flush();assert.equal(p.doc.activeElement.id,'answer-heading');
});
test('homepage calls configured Supabase AI and marks legacy text as unverified',async t=>{
 let calls=0;const p=create(t,{app:true,hash:'#/',savedSession:null,fetchImpl:r=>{if(r.url.includes('/functions/v1/pyx-admin')){calls++;const body=JSON.parse(r.body);assert.equal(body.action,'llm_ask');assert.ok(body.ctx.some(d=>d.id==='course:4:4.1'));return json({ok:true,answer:'模型解释 return 与 print'});}}});
 search(p,'return 和 print 的区别');await flush();assert.equal(calls,1);assert.match(p.doc.getElementById('search-supplement')?.textContent||'',/引用未核验/);assert.match(p.doc.getElementById('qa-log').textContent,/模型解释/);assert.ok(p.doc.querySelector('#search-sources a[href="#/course/4/4.1"]'));assert.match(p.doc.querySelector('#search-sources h3').textContent,/站内解释/);
});
test('Supabase structured answer keeps only canonical citations',async t=>{
 const p=create(t,{app:true,hash:'#/',savedSession:null,fetchImpl:r=>r.url.includes('/functions/v1/pyx-admin')?json({ok:true,answer:JSON.stringify({answer:'函数返回结果。',supplement:'',sourceIds:['course:4:4.1','https://invented.test']})}):undefined});
 search(p,'return 和 print 的区别');await flush();assert.match(p.doc.querySelector('.answer-prose').textContent,/函数返回结果/);assert.ok(p.doc.querySelector('#search-sources a[href="#/course/4/4.1"]'));assert.equal(p.doc.querySelector('a[href="https://invented.test"]'),null);
});
test('disabled Supabase AI retains local results and reports disabled state',async t=>{
 const p=create(t,{app:true,hash:'#/',savedSession:null,fetchImpl:r=>r.url.includes('/functions/v1/pyx-admin')?json({ok:false,error:'llm_disabled'},503):undefined});
 search(p,'return 和 print 的区别');await flush();assert.match(p.doc.getElementById('search-status').textContent,/尚未启用/);assert.ok(p.doc.querySelector('#search-sources a'));assert.equal(p.doc.getElementById('qa-send').disabled,false);
});
test('the existing Edge Function disabled response is recognized',async t=>{
 const p=create(t,{app:true,hash:'#/',savedSession:null,fetchImpl:r=>r.url.includes('/functions/v1/pyx-admin')?json({ok:false,error:'disabled'}):undefined});search(p,'return 和 print 的区别');await flush();assert.match(p.doc.getElementById('search-status').textContent,/尚未启用/);
});
test('Supabase response body timeout restores the local answer and search controls',async t=>{
 const p=create(t,{app:true,hash:'#/',savedSession:null,fetchImpl:r=>r.url.includes('/functions/v1/pyx-admin')?new Response(new ReadableStream({start(){}})):undefined});search(p,'return 和 print 的区别');await flush();await p.advance(45000);assert.equal(p.doc.getElementById('qa-send').disabled,false);assert.match(p.doc.getElementById('search-status').textContent,/超时/);assert.ok(p.doc.querySelector('#search-sources a'));
});
test('cancelling Supabase AI reaches the fetch signal',async t=>{
 let aborted=false;const p=create(t,{app:true,hash:'#/',savedSession:null,fetchImpl:r=>{if(r.url.includes('/functions/v1/pyx-admin'))return new Promise((resolve,reject)=>r.signal?.addEventListener('abort',()=>{aborted=true;reject(Error('aborted'));}));}});
 search(p,'return 和 print 的区别');await flush();p.doc.getElementById('search-cancel').click();await flush();assert.equal(aborted,true);assert.equal(p.doc.getElementById('qa-send').disabled,false);
});
test('questions beyond the legacy Supabase limit are kept locally without silent truncation',async t=>{
 let calls=0;const p=create(t,{app:true,hash:'#/',savedSession:null,fetchImpl:r=>{if(r.url.includes('/functions/v1/pyx-admin'))calls++;}});const q='列表 '.repeat(180);search(p,q);await flush();assert.equal(calls,0);assert.match(p.doc.getElementById('search-status').textContent,/500/);assert.equal(p.doc.getElementById('qa-input').value,q.trim());
});
