const test=require('node:test'),assert=require('node:assert/strict');
const {create,flush,json,session}=require('./helpers/account-runtime.cjs');
const GUEST='pyxst.search.history.v1:guest',ACCOUNT='pyxst.search.history.v1:user%3Auser-a';
function page(t,options={}){const p=create(t,{app:true,hash:'#/',savedSession:session,...options});p.eval('window.PYTHON_SITE_CONFIG.supabaseAI=false');return p;}
function ask(p,q){p.doc.getElementById('qa-input').value=q;p.doc.getElementById('qa-send').click();}
function switchWithoutEvent(p){p.w.localStorage.removeItem('pyx.auth.v1');}

test('leaving search for a course does not retain a previous account question after logout',async t=>{
 const p=page(t);ask(p,'账号A的私有问题');p.w.location.hash='#/course/1';p.eval('render()');assert.match(p.doc.querySelector('.search-return').textContent,/私有问题/);await p.eval('AUTH.signOut()');await flush();assert.equal(p.doc.querySelector('.search-return'),null);
});

test('a delayed storage event cannot submit the previous identity draft',async t=>{
 const p=page(t);ask(p,'原账号问题');const before=p.w.localStorage.getItem(ACCOUNT);switchWithoutEvent(p);ask(p,'身份切换前的旧草稿');await flush();assert.equal(p.doc.getElementById('qa-input').value,'');assert.equal(p.w.localStorage.getItem(ACCOUNT),before);assert.equal(p.w.localStorage.getItem(GUEST),null);
});

test('a delayed storage event cannot restore a previous identity history row',async t=>{
 const p=page(t);ask(p,'原账号私有问题');p.doc.getElementById('search-history-toggle').click();const row=p.doc.querySelector('.search-history-item');switchWithoutEvent(p);row.click();assert.equal(p.doc.getElementById('qa-input').value,'');assert.equal(p.doc.querySelector('#answer-heading'),null);await flush();
});

test('a delayed storage event cannot clear the previous identity history',async t=>{
 const p=page(t);ask(p,'应保留的原账号问题');const before=p.w.localStorage.getItem(ACCOUNT);switchWithoutEvent(p);p.doc.getElementById('search-clear').click();await flush();assert.equal(p.w.localStorage.getItem(ACCOUNT),before);assert.equal(p.doc.getElementById('qa-input').value,'');
});

test('AI completion observes shared identity even before the storage event arrives',async t=>{
 for(const reply of [{ok:true,answer:'原账号晚到的模型答案'},{ok:false,error:'upstream_503'}]){
  let release;const held=new Promise(resolve=>release=resolve);const p=page(t,{fetchImpl:r=>r.url.includes('/functions/v1/pyx-admin')?held:undefined});p.eval('window.PYTHON_SITE_CONFIG.supabaseAI=true');ask(p,'vars用途');await flush();switchWithoutEvent(p);release(json(reply));await flush();assert.equal(p.doc.getElementById('qa-input').value,'');assert.equal(p.doc.querySelector('#answer-heading'),null);assert.doesNotMatch(p.w.localStorage.getItem(ACCOUNT),/晚到的模型答案/);
 }
});

test('returning from a course cannot overwrite another tab newer answer for the same question',async t=>{
 const p=page(t,{savedSession:null});ask(p,'vars用途');const saved=JSON.parse(p.w.localStorage.getItem(GUEST));saved.entries[0].id='newer-submission';saved.entries[0].model={answer:'',supplement:'另一标签的新回答',sourceIds:[],unverified:true};p.w.localStorage.setItem(GUEST,JSON.stringify(saved));p.w.location.hash='#/course/1';p.eval('render()');p.w.location.hash='#/';p.eval('render()');assert.match(p.w.localStorage.getItem(GUEST),/另一标签的新回答/);
});

test('each submission has its own identity so an older model cannot replace a newer same-question answer',async t=>{
 const p=page(t,{savedSession:null});p.eval(`var a=SearchHistory.create({owner:'same-question'}),b=SearchHistory.create({owner:'same-question'});var first=a.record('同一问题'),second=b.record('同一问题');b.update(second,{supplement:'新回答'});a.update(first,{supplement:'旧回答'});`);assert.equal(typeof p.eval('first'),'string');assert.notEqual(p.eval('first'),p.eval('second'));assert.equal(p.eval('a.list()[0].model.supplement'),'新回答');
});

for(const action of ['late_answer','new_submission'])test(`external clear survives a quota failure and ${action}`,async t=>{
 const p=page(t,{savedSession:null});p.eval(`var raw=null,blocked=false;var storage={getItem:()=>raw,setItem:(k,v)=>{if(blocked)throw Error('quota');raw=v;},removeItem:()=>{raw=null;}};var a=SearchHistory.create({owner:'quota',storage}),b=SearchHistory.create({owner:'quota',storage});a.record('旧问题一');a.record('旧问题二');var old=a.list()[0];blocked=true;a.record('未保存的问题');blocked=false;b.clear();`);
 if(action==='late_answer'){p.eval(`a.update(old.id||old.question,{supplement:'不应恢复的旧回答'});`);assert.equal(p.eval('a.list().length'),0);}
 else{p.eval(`a.record('明确的新提交');`);assert.equal(p.eval('a.list().length'),1);assert.equal(p.eval('a.list()[0].question'),'明确的新提交');}
});

test('background history updates preserve keyboard row focus and Escape handling',async t=>{
 let release;const held=new Promise(resolve=>release=resolve);const p=page(t,{savedSession:null,fetchImpl:r=>r.url.includes('/functions/v1/pyx-admin')?held:undefined});p.eval('window.PYTHON_SITE_CONFIG.supabaseAI=true');ask(p,'vars用途');await flush();p.doc.getElementById('search-history-toggle').click();p.doc.querySelector('.search-history-item').focus();release(json({ok:true,answer:'模型已完成'}));await flush();assert.ok(p.doc.activeElement.classList.contains('search-history-item'));p.doc.activeElement.dispatchEvent(new p.w.KeyboardEvent('keydown',{key:'Escape',bubbles:true}));assert.equal(p.doc.getElementById('search-history').hidden,true);assert.equal(p.doc.activeElement.id,'search-history-toggle');
});
