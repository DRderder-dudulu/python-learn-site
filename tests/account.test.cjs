const {test}=require('node:test'),assert=require('node:assert/strict');
const {create,session,json,flush}=require('./helpers/account-runtime.cjs');
const isProgress=r=>r.url.includes('/rest/v1/user_progress');
const snapshot=p=>JSON.parse(p.eval('Progress.exportData()')).progress;

test('lexical AUTH initializes saved-session cloud sync without relying on window.AUTH',async t=>{
 const p=create(t,{app:true});await flush();assert.equal(p.w.AUTH,undefined);assert.equal(p.calls.filter(r=>isProgress(r)&&r.method==='GET').length,1);
 assert.match(p.doc.getElementById('account-card').textContent,/learner@example.test/);
});
test('email callback shows login in progress, then signs in and synchronizes automatically',async t=>{
 let finish;const userResponse=new Promise(resolve=>finish=resolve);
 const p=create(t,{app:true,savedSession:null,hash:'#access_token=test-link-access&refresh_token=test-link-refresh&expires_in=3600',fetchImpl:r=>r.url.includes('/auth/v1/user')?userResponse:undefined});
 await flush();assert.match(p.doc.getElementById('account-card')?.textContent||'',/正在登录/);assert.equal(p.doc.getElementById('acct-form'),null);
 finish(json({id:session.user_id,email:session.email}));await flush();
 assert.equal(p.w.location.hash,'#/learn');assert.match(p.doc.getElementById('account-heading').textContent,/learner@example.test/);assert.equal(p.calls.filter(r=>isProgress(r)&&r.method!=='GET').length,1);
 assert.ok(!p.w.location.href.includes('test-link-access'));
});
test('invalid login link shows a recoverable error and removes callback secrets',async t=>{
 const p=create(t,{app:true,savedSession:null,hash:'#access_token=invalid-test-token&refresh_token=test-refresh',fetchImpl:r=>r.url.includes('/auth/v1/user')?json({message:'invalid'},401):undefined});
 await flush();assert.match(p.doc.getElementById('account-card')?.textContent||'',/链接.*失效|链接.*无效/);assert.ok(p.doc.getElementById('acct-form'));assert.ok(!p.w.location.href.includes('invalid-test-token'));
});
test('successful login after an invalid link removes the stale callback error',async t=>{
 const p=create(t,{app:true,savedSession:null,hash:'#access_token=invalid-test-token&refresh_token=test-refresh',fetchImpl:r=>r.url.includes('/auth/v1/user')?json({},401):undefined});await flush();assert.ok(p.doc.querySelector('#account-card [role=alert]'));
 await p.eval('AUTH.verifyCode("learner@example.test","123456")');await flush();assert.equal(p.doc.querySelector('#account-card [role=alert]'),null);
});
test('network failure while processing a mail link also clears tokens and restores login controls',async t=>{
 const p=create(t,{app:true,savedSession:null,hash:'#access_token=network-test-token&refresh_token=test-refresh',fetchImpl:r=>{if(r.url.includes('/auth/v1/user'))throw Error('test network failure');}});
 await flush();assert.ok(!p.w.location.href.includes('network-test-token'));assert.ok(p.doc.getElementById('acct-form'));assert.match(p.doc.getElementById('account-card').textContent,/网络|重试/);
});
test('default email copy supports magic links without promising a six-digit code',async t=>{
 const p=create(t,{app:true,savedSession:null});await flush();assert.match(p.doc.getElementById('acct-form').textContent,/发送登录邮件/);assert.match(p.doc.getElementById('account-card').textContent,/登录链接/);
});
for(const [url,redirect] of [
 ['http://127.0.0.1:8140/index.html?source=test&token_hash=do-not-forward#/learn','http://127.0.0.1:8140/'],
 ['https://drderder-dudulu.github.io/python-learn-site/?source=test#/learn','https://drderder-dudulu.github.io/python-learn-site/']
])test(`login mail returns to the originating site directory: ${redirect}`,async t=>{
 const p=create(t,{url,savedSession:null});await p.eval('AUTH.sendCode("LEARNER@EXAMPLE.TEST")');const request=p.calls.find(r=>new URL(r.url).pathname==='/auth/v1/otp');assert.ok(request);
 assert.equal(new URL(request.url).searchParams.get('redirect_to'),redirect);assert.deepEqual(JSON.parse(request.body),{email:'learner@example.test',create_user:true});
});
test('sync retries a transient pull once, then merges cloud and local progress without a save loop',async t=>{
 let gets=0;const p=create(t,{fetchImpl:r=>{if(isProgress(r)&&r.method==='GET')return ++gets===1?json({},503):json([{updated_at:'2026-01-01T00:00:00.000Z',data:{sections:{'2-2.1':true},quiz:{2:3},exercises:{},errors:{},wrong:[],projChecks:{},drafts:{cloud:'cloud code'}}}]);}});
 p.eval('Progress.markSection("1-1.1"); SYNC.init()');const pending=p.eval('SYNC.syncNow()');await flush();
 assert.equal(gets,1);await p.advance(1999);assert.equal(gets,1);await p.advance(1);assert.equal((await pending).ok,true);assert.equal(gets,2);
 assert.equal(snapshot(p).sections['1-1.1'],true);assert.equal(snapshot(p).sections['2-2.1'],true);assert.equal(snapshot(p).drafts.cloud,'cloud code');
 await p.advance(60000);assert.equal(p.calls.filter(r=>isProgress(r)&&r.method!=='GET').length,1);
});
test('two failed uploads return failure, preserve local progress and stop automatic retries',async t=>{
 const p=create(t,{fetchImpl:r=>isProgress(r)&&r.method!=='GET'?json({},503):undefined});p.eval('Progress.markSection("1-1.1")');
 const pending=p.eval('SYNC.syncNow()');await flush();await p.advance(2000);assert.equal((await pending).ok,false);
 await p.advance(60000);assert.equal(p.calls.filter(r=>isProgress(r)&&r.method!=='GET').length,2);assert.equal(snapshot(p).sections['1-1.1'],true);
});
test('permission failure does not retry automatically or claim success',async t=>{
 const p=create(t,{fetchImpl:r=>isProgress(r)?json({},403):undefined});const result=await p.eval('SYNC.syncNow()');assert.equal(result.ok,false);await p.advance(60000);assert.equal(p.calls.filter(isProgress).length,1);
});
test('logging out cancels a pending retry',async t=>{
 const p=create(t,{fetchImpl:r=>isProgress(r)?json({},503):undefined});p.eval('SYNC.init()');const pending=p.eval('SYNC.syncNow()');await flush();await p.eval('AUTH.signOut()');await flush();await p.advance(60000);await pending;assert.equal(p.calls.filter(isProgress).length,1);
});
test('a response from a signed-out account cannot import its cloud progress',async t=>{
 let finish;const response=new Promise(resolve=>finish=resolve);
 const p=create(t,{fetchImpl:r=>isProgress(r)&&r.method==='GET'?response:undefined});p.eval('SYNC.init()');const pending=p.eval('SYNC.syncNow()');await flush();await p.eval('AUTH.signOut()');finish(json([{data:{sections:{'9-9.1':true}}}]));await pending;await flush();
 assert.equal(snapshot(p).sections['9-9.1'],undefined);assert.equal(p.calls.filter(r=>isProgress(r)&&r.method!=='GET').length,0);
});
test('changes made while an upload is pending are uploaded after it without concurrent requests',async t=>{
 let finish,posts=0;const response=new Promise(resolve=>finish=resolve);
 const p=create(t,{fetchImpl:r=>{if(isProgress(r)&&r.method!=='GET'&&++posts===1)return response;}});p.eval('SYNC.init()');await flush();
 p.eval('Progress.markSection("3-3.1")');await p.advance(2500);assert.equal(posts,1);finish(json([{}]));await flush();await p.advance(2500);
 assert.equal(posts,2);assert.equal(JSON.parse(p.calls.filter(r=>isProgress(r)&&r.method!=='GET').at(-1).body).data.sections['3-3.1'],true);
});
test('a late token refresh cannot sign the user back in after logout',async t=>{
 let finish;const refreshed=new Promise(resolve=>finish=resolve);
 const p=create(t,{savedSession:{...session,expires_at:1},fetchImpl:r=>r.url.includes('/auth/v1/token')?refreshed:undefined});
 const pending=p.eval('AUTH.getSession()');await flush();await p.eval('AUTH.signOut()');finish(json({...session,user:{id:session.user_id,email:session.email}}));await pending;assert.equal(p.eval('AUTH.user()'),null);
});
test('temporary token-refresh failure keeps the session and sync can retry once',async t=>{
 let refreshes=0;const p=create(t,{savedSession:{...session,expires_at:1},fetchImpl:r=>r.url.includes('/auth/v1/token')?(++refreshes===1?json({},503):json({...session,user:{id:session.user_id,email:session.email}})):undefined});
 p.eval('SYNC.init()');const pending=p.eval('SYNC.syncNow()');await flush();assert.equal(p.eval('AUTH.user()?.userId'),'user-a');await p.advance(2000);assert.equal((await pending).ok,true);assert.equal(refreshes,2);
});
test('ordinary autosave preserves explicit local unchecks and wrong-list removals',async t=>{
 let cloud=null;const p=create(t,{fetchImpl:r=>{if(!isProgress(r))return;if(r.method==='GET')return json(cloud?[{data:cloud,updated_at:"2026-01-01T00:00:00.000Z"}]:[]);cloud=JSON.parse(r.body).data;return json([{data:cloud}]);}});
 p.eval('Progress.markSection("1-1.1");Progress.toggleProjCheck(1,0);Progress.markExercise(1,false);SYNC.init()');await p.eval('SYNC.syncNow()');
 p.eval('Progress.toggleSection("1-1.1");Progress.toggleProjCheck(1,0);Progress.removeWrong(1)');await p.advance(2500);
 assert.equal(snapshot(p).sections['1-1.1'],undefined);assert.deepEqual(snapshot(p).projChecks['1'],[]);assert.deepEqual(snapshot(p).wrong,[]);assert.equal(cloud.sections['1-1.1'],undefined);assert.deepEqual(cloud.wrong,[]);
});
test('logging back into the same user starts a fresh sync even while the old refresh is pending',async t=>{
 let finish;const refresh=new Promise(resolve=>finish=resolve);
 const p=create(t,{savedSession:{...session,expires_at:1},fetchImpl:r=>r.url.includes('/auth/v1/token')?refresh:r.url.includes('/auth/v1/verify')?json({...session,access_token:'new-login',user:{id:session.user_id,email:session.email}}):undefined});
 p.eval('SYNC.init()');await flush();await p.eval('AUTH.signOut()');await p.eval('AUTH.signInWithTokenHash("test-hash")');await flush();
 assert.equal(p.calls.filter(r=>isProgress(r)&&r.method!=='GET').length,1);
 finish(json({...session,user:{id:session.user_id,email:session.email}}));await flush();assert.equal((await p.eval('AUTH.getSession()')).access_token,'new-login');
});
test('sync body timeout is bounded and receives only one automatic retry',async t=>{
 const p=create(t,{fetchImpl:r=>isProgress(r)?new Response(new ReadableStream({start(){}})):undefined});let outcome;p.eval('SYNC.syncNow()').then(value=>outcome=value);await flush();
 await p.advance(15000);await p.advance(2000);await p.advance(15000);assert.ok(outcome,'request must settle after the second timeout');assert.equal(outcome.ok,false);assert.equal(p.calls.filter(isProgress).length,2);
});
test('a stalled login response body restores login controls after the timeout',async t=>{
 const p=create(t,{app:true,savedSession:null,hash:'#access_token=test-link&refresh_token=test-refresh',fetchImpl:r=>r.url.includes('/auth/v1/user')?new Response(new ReadableStream({start(){}})):undefined});await flush();await p.advance(15000);
 assert.ok(p.doc.getElementById('acct-form'));assert.match(p.doc.getElementById('account-card').textContent,/超时|重试/);
});
test('a disconnected refresh response body keeps the account and can recover on retry',async t=>{
 let requests=0;const p=create(t,{savedSession:{...session,expires_at:1},fetchImpl:r=>r.url.includes('/auth/v1/token')?(++requests===1?new Response(new ReadableStream({start(c){c.error(Error('connection dropped'));}})):json({...session,user:{id:session.user_id,email:session.email}})):undefined});
 p.eval('SYNC.init()');const pending=p.eval('SYNC.syncNow()');await flush();assert.equal(p.eval('AUTH.user()?.userId'),'user-a');await p.advance(2000);assert.equal((await pending).ok,true);
});
