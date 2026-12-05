const test=require('node:test'),assert=require('node:assert/strict');
const {create,flush,json,session}=require('./helpers/account-runtime.cjs');
test('account entry and feedback live at the global top right on the search homepage',async t=>{
 const p=create(t,{app:true,savedSession:null,hash:'#/'});await flush();assert.ok(p.doc.querySelector('nav .nav-tools #account-toggle'));assert.ok(p.doc.querySelector('#account-panel[hidden]'));assert.equal(p.doc.querySelector('#app #account-card'),null);assert.equal(p.doc.querySelector('nav .nav-link[href="#/feedback"]'),null);p.doc.getElementById('account-toggle').click();assert.equal(p.doc.getElementById('account-panel').hidden,false);assert.equal(p.doc.getElementById('account-feedback').getAttribute('href'),'#/feedback');
});
test('Escape and outside click close the panel, with focus returned on Escape',async t=>{
 const p=create(t,{app:true,savedSession:null});await flush();const button=p.doc.getElementById('account-toggle');button.click();p.doc.getElementById('acct-email').focus();p.doc.dispatchEvent(new p.w.KeyboardEvent('keydown',{key:'Escape',bubbles:true}));assert.equal(p.doc.getElementById('account-panel').hidden,true);assert.equal(p.doc.activeElement,button);button.click();p.doc.getElementById('app').dispatchEvent(new p.w.Event('pointerdown',{bubbles:true}));assert.equal(p.doc.getElementById('account-panel').hidden,true);
});

test('transient blur before the next account control receives focus keeps registration usable',async t=>{
 const p=create(t,{app:true,savedSession:null});await flush();p.doc.getElementById('account-toggle').click();
 // Native focus transitions can expose body between focusout and the next focus event.
 p.doc.getElementById('acct-email').blur();await flush();
 assert.equal(p.doc.getElementById('account-panel').hidden,false);
 const register=p.doc.getElementById('acct-register');register.focus();register.click();
 assert.match(p.doc.getElementById('account-heading').textContent,/注册/);
 p.doc.querySelector('.nav-link[data-page=home]').focus();await flush();
 assert.equal(p.doc.getElementById('account-panel').hidden,true);
});

test('disabling a focused mail button preserves the pending panel and subsequent code input',async t=>{
 let release;const held=new Promise(resolve=>release=resolve);
 const p=create(t,{app:true,savedSession:null,fetchImpl:r=>r.url.includes('/auth/v1/otp')?held:undefined});await flush();
 p.doc.getElementById('account-toggle').click();p.doc.getElementById('acct-email').value='learner@example.test';
 const button=p.doc.querySelector('#acct-form button');button.focus();button.click();button.blur();await flush();
 assert.equal(button.disabled,true);assert.equal(p.doc.getElementById('account-panel').hidden,false);assert.match(p.doc.getElementById('acct-msg').textContent,/正在发送/);
 release(json({}));await flush();assert.equal(p.doc.getElementById('account-panel').hidden,false);assert.equal(p.doc.activeElement.id,'acct-code');assert.match(p.doc.getElementById('acct-msg').textContent,/登录链接/);
});
test('login and registration use existing email flow and keep draft across routes',async t=>{
 const p=create(t,{app:true,savedSession:null});await flush();p.doc.getElementById('account-toggle').click();p.doc.getElementById('acct-register').click();assert.match(p.doc.getElementById('account-card').textContent,/首次|创建/);const input=p.doc.getElementById('acct-email');input.value='draft@example.test';p.w.location.hash='#/playground';p.eval('render()');p.doc.getElementById('account-toggle').click();assert.equal(p.doc.getElementById('acct-email').value,'draft@example.test');assert.equal(p.doc.querySelector('#account-panel input[type=password]'),null);
});
test('signed-in menu checks in once, shows learning days and updates immediately',async t=>{
 const p=create(t,{app:true});await flush();p.doc.getElementById('account-toggle').click();const button=p.doc.getElementById('acct-checkin');assert.ok(button);button.click();assert.match(p.doc.getElementById('acct-checkin').textContent,/已签到/);assert.equal(p.doc.getElementById('acct-checkin').disabled,true);assert.equal(p.doc.getElementById('acct-total-days').textContent,'1');assert.equal(p.doc.getElementById('acct-streak-days').textContent,'1');assert.equal(p.eval('CheckIns.stats().total'),1);
});
test('check-in dates merge into cloud on login and preserve other device dates on autosave',async t=>{
 let cloud={studyCheckIns:{dates:['2020-01-01']}};
 const p=create(t,{fetchImpl:r=>{if(!r.url.includes('/rest/v1/user_progress'))return;if(r.method==='GET')return json([{data:cloud,updated_at:"2026-01-01T00:00:00.000Z"}]);cloud=JSON.parse(r.body).data;return json([{data:cloud}]);}});
 p.eval('SYNC.init()');await p.eval('SYNC.syncNow()');p.eval('CheckIns.checkIn()');await p.advance(2500);assert.equal(cloud.studyCheckIns.dates.length,2);
 cloud.studyCheckIns.dates.push('2020-01-02');p.eval('Progress.markSection("1-1.1")');await p.advance(2500);assert.equal(cloud.studyCheckIns.dates.length,3);assert.equal(p.eval('CheckIns.stats().total'),3);
});
test('a signed-out request cannot import check-in dates into the next account',async t=>{
 let finish;const held=new Promise(resolve=>finish=resolve);
 const p=create(t,{fetchImpl:r=>r.url.includes('/rest/v1/user_progress')&&r.method==='GET'?held:undefined});
 p.eval('SYNC.init()');const task=p.eval('SYNC.syncNow()');await flush();await p.eval('AUTH.signOut()');finish(json([{data:{studyCheckIns:{dates:['2020-01-01']}}}]));await task;assert.equal(p.eval('CheckIns.snapshot("user-a").dates.length'),0);
});
test('returning to the header retains mail cooldown and does not send on repeated submit',async t=>{
 const p=create(t,{app:true,savedSession:null});await flush();p.doc.getElementById('account-toggle').click();p.doc.getElementById('acct-email').value='learner@example.test';p.doc.getElementById('acct-form').dispatchEvent(new p.w.Event('submit',{bubbles:true,cancelable:true}));await flush();
 p.w.location.hash='#/playground';p.eval('render()');p.doc.getElementById('account-toggle').click();assert.equal(p.doc.querySelector('#acct-form button').disabled,true);p.doc.getElementById('acct-form').dispatchEvent(new p.w.Event('submit',{bubbles:true,cancelable:true}));await flush();assert.equal(p.calls.filter(r=>r.url.includes('/auth/v1/otp')).length,1);
});
test('an older stored session without an email never breaks the homepage or header',async t=>{
 const p=create(t,{app:true,hash:'#/',savedSession:{...session,email:undefined}});await flush();assert.ok(p.doc.querySelector('.search-composer'));assert.match(p.doc.getElementById('account-heading').textContent,/学习账号/);assert.ok(p.doc.getElementById('acct-checkin'));
});
