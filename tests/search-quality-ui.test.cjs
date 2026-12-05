const test=require('node:test'),assert=require('node:assert/strict');
const {create,flush,json}=require('./helpers/account-runtime.cjs');
function submit(p,q){p.doc.getElementById('qa-input').value=q;p.doc.getElementById('qa-send').click();}
test('offline local answers explain vars and compare errors through real detail links',async t=>{
 const p=create(t,{app:true,hash:'#/',savedSession:null});p.w.PYTHON_SITE_CONFIG.supabaseAI=false;
 submit(p,'vars函数有什么用');await flush();assert.match(p.doc.querySelector('.search-answer>.answer-prose').textContent,/__dict__/);assert.ok(p.doc.querySelector('#search-sources a[href="#/cheatsheet/10_3"]'));
 submit(p,'几个error的区别');await flush();assert.match(p.doc.querySelector('.answer-prose').textContent,/你没有指定具体类型/);assert.ok(!p.doc.querySelector('.answer-prose').textContent.includes('struct.unpack'));
 submit(p,'列表和字典的区别');await flush();assert.ok(p.doc.querySelector('#search-sources a[href="#/course/3/3.1"]'));assert.ok(p.doc.querySelector('#search-sources a[href="#/course/3/3.3"]'));
});
for(const [code,status,expected] of [['upstream_401',200,/鉴权|密钥/],['upstream_402',200,/余额|额度/],['upstream_429',200,/限流|繁忙/],['upstream_503',200,/上游|暂不可用/],['rate_limited',429,/次数|限流|较多/],['disabled',200,/尚未启用/]])test(`AI ${code} has a specific safe reason and a manual retry`,async t=>{
 let calls=0;const p=create(t,{app:true,hash:'#/',savedSession:null,fetchImpl:r=>r.url.includes('/functions/v1/pyx-admin')?(calls++,json({ok:false,error:code,detail:'never-display-secret-token'},status)):undefined});
 submit(p,'vars函数有什么用');await flush();assert.match(p.doc.getElementById('search-status').textContent,expected);assert.ok(!p.doc.getElementById('search-status').textContent.includes('never-display-secret-token'));assert.equal(p.doc.getElementById('search-retry').hidden,false);assert.match(p.doc.querySelector('.answer-prose').textContent,/__dict__/);p.doc.getElementById('search-retry').click();await flush();assert.equal(calls,2);
});
test('a slow model has one bounded wait and a recoverable timeout',async t=>{
 const p=create(t,{app:true,hash:'#/',savedSession:null,fetchImpl:r=>r.url.includes('/functions/v1/pyx-admin')?new Response(new ReadableStream({start(){}})):undefined});submit(p,'vars函数用途');await flush();await p.advance(30000);assert.equal(p.doc.getElementById('qa-send').disabled,true);await p.advance(15000);assert.equal(p.doc.getElementById('qa-send').disabled,false);assert.match(p.doc.getElementById('search-status').textContent,/超时/);assert.equal(p.doc.getElementById('search-retry').hidden,false);
});
test('an unverified AI supplement never removes the useful local explanation',async t=>{
 const p=create(t,{app:true,hash:'#/',savedSession:null,fetchImpl:r=>r.url.includes('/functions/v1/pyx-admin')?json({ok:true,answer:'这是模型补充内容'}):undefined});submit(p,'vars函数用途');await flush();assert.match(p.doc.querySelector('.search-answer>.answer-prose')?.textContent||'',/__dict__/);assert.match(p.doc.querySelector('#search-supplement').textContent,/引用未核验/);assert.ok(p.doc.querySelector('#search-sources a[href="#/cheatsheet/10_3"]'));
});
