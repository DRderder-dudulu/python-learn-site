const test=require('node:test'),assert=require('node:assert/strict');
const {create,flush,json}=require('./helpers/account-runtime.cjs');
const KEY='pyxst.search.history.v1:guest';
function page(t,options={}){const p=create(t,{app:true,hash:'#/',savedSession:null,...options});p.eval('window.PYTHON_SITE_CONFIG.supabaseAI=false');return p;}
function ask(p,q){p.doc.getElementById('qa-input').value=q;p.doc.getElementById('qa-send').click();}
function open(p){const button=p.doc.getElementById('search-history-toggle');assert.ok(button,'搜索历史入口应存在');button.click();}
const rows=p=>[...p.doc.querySelectorAll('.search-history-item')];

test('refresh clears input and current answer while history remains searchable and restores without AI',async t=>{
 const p=page(t);ask(p,'vars函数用途');ask(p,'列表和元组的区别');await flush();
 const restored=page(t,{initialStorage:{[KEY]:p.w.localStorage.getItem(KEY)}});await flush();
 assert.equal(restored.doc.getElementById('qa-input').value,'');assert.equal(restored.doc.querySelector('#answer-heading'),null);
 open(restored);assert.equal(rows(restored).length,2);const filter=restored.doc.getElementById('search-history-filter');filter.value='vars';filter.dispatchEvent(new restored.w.Event('input'));
 assert.equal(rows(restored).length,1);rows(restored)[0].click();await flush();assert.equal(restored.doc.getElementById('qa-input').value,'vars函数用途');assert.match(restored.doc.querySelector('.answer-prose').textContent,/__dict__/);assert.equal(restored.calls.filter(c=>c.url.includes('/functions/v1/pyx-admin')).length,0);
});

test('history keeps the latest thirty distinct submissions and ignores unsent drafts',async t=>{
 const p=page(t);for(let i=0;i<=30;i++)ask(p,'列表知识 '+i);ask(p,'列表知识 29');await flush();
 const input=p.doc.getElementById('qa-input');input.value='未提交的草稿';input.dispatchEvent(new p.w.Event('input'));open(p);
 assert.equal(rows(p).length,30);assert.match(rows(p)[0].textContent,/列表知识 29/);assert.ok(!rows(p).some(r=>r.textContent.includes('未提交')));assert.ok(!rows(p).some(r=>r.querySelector('.search-history-question').textContent==='列表知识 0'));
});

test('account changes isolate history and clear the previous identity current answer',async t=>{
 const p=page(t);ask(p,'访客的列表问题');await flush();await p.eval('AUTH.verifyCode("learner@example.test","123456")');await flush();
 assert.equal(p.doc.getElementById('qa-input').value,'');assert.equal(p.doc.querySelector('#answer-heading'),null);open(p);assert.equal(rows(p).length,0);
 ask(p,'账号的字典问题');await flush();await p.eval('AUTH.signOut()');await flush();assert.equal(p.doc.getElementById('qa-input').value,'');open(p);assert.equal(rows(p).length,1);assert.match(rows(p)[0].textContent,/访客/);assert.doesNotMatch(rows(p)[0].textContent,/账号/);
});

test('clearing history aborts a pending model and its late result cannot recreate records',async t=>{
 let resolve;const held=new Promise(r=>resolve=r);const p=page(t,{fetchImpl:r=>r.url.includes('/functions/v1/pyx-admin')?held:undefined});p.eval('window.PYTHON_SITE_CONFIG.supabaseAI=true');
 ask(p,'vars用途');await flush();p.doc.getElementById('search-clear').click();resolve(json({ok:true,answer:'不应出现的旧回答'}));await flush();
 assert.equal(p.doc.getElementById('qa-input').value,'');assert.equal(p.doc.querySelector('#answer-heading'),null);open(p);assert.equal(rows(p).length,0);assert.doesNotMatch(p.doc.getElementById('qa-log').textContent,/旧回答/);
});

test('malformed and disabled storage leave search and in-memory history usable',async t=>{
 const p=page(t,{initialStorage:{[KEY]:'{invalid'}});ask(p,'vars用途');await flush();assert.match(p.doc.getElementById('qa-log').textContent,/__dict__/);
 Object.defineProperty(p.w,'localStorage',{get(){throw Error('denied');}});ask(p,'列表和元组的区别');open(p);assert.ok(rows(p).length>=1);assert.match(p.doc.getElementById('search-persistence').textContent,/无法|不能/);
});

test('saved AI supplements restore safely without requesting the model again',async t=>{
 let calls=0;const p=page(t,{fetchImpl:r=>{if(r.url.includes('/functions/v1/pyx-admin')){calls++;return json({ok:true,answer:'本次模型补充'});}}});p.eval('window.PYTHON_SITE_CONFIG.supabaseAI=true');ask(p,'vars用途');await flush();assert.equal(calls,1);
 const restored=page(t,{initialStorage:{[KEY]:p.w.localStorage.getItem(KEY)}});open(restored);rows(restored)[0].click();await flush();assert.match(restored.doc.getElementById('search-supplement').textContent,/本次模型补充/);assert.match(restored.doc.querySelector('.answer-prose').textContent,/__dict__/);assert.equal(restored.calls.filter(c=>c.url.includes('/functions/v1/pyx-admin')).length,0);
});

test('old unattributed snapshots do not repopulate the refreshed form or account history',async t=>{
 const p=page(t,{initialStorage:{'pyxst.search.v1':JSON.stringify({draft:'旧草稿',question:'旧问题',model:null})}});await flush();assert.equal(p.doc.getElementById('qa-input').value,'');assert.equal(p.doc.querySelector('#answer-heading'),null);open(p);assert.equal(rows(p).length,0);
});

test('large saved answers stay bounded while preserving the most recent question',async t=>{
 const p=page(t);p.eval(`var budget=SearchHistory.create({owner:'budget'});for(let i=0;i<30;i++){var id=budget.record('条目 '+i);budget.update(id,{answer:'甲'.repeat(12000),supplement:'乙'.repeat(12000),sourceIds:[]});}`);
 const raw=p.w.localStorage.getItem('pyxst.search.history.v1:budget');assert.ok(raw.length<=450000);const saved=p.eval('budget.list()');assert.ok(saved.length<30);assert.equal(saved[0].question,'条目 29');
});

test('invalid timestamps are ignored and saved question or answer HTML never executes',async t=>{
 const bad='<img src=x onerror=alert(1)>',at=Date.now();const p=page(t,{initialStorage:{[KEY]:JSON.stringify({entries:[{id:'bad-date',question:'损坏的日期',at:1e100},{id:'safe-row',question:bad,at,model:{supplement:bad,sourceIds:[],unverified:true}}]})}});open(p);assert.equal(rows(p).length,1);assert.equal(p.doc.querySelector('#search-history img'),null);rows(p)[0].click();assert.equal(p.doc.querySelector('#qa-log img'),null);assert.match(p.doc.getElementById('qa-log').textContent,/img src=x/);
});
