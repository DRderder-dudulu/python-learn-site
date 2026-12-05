const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),{JSDOM}=require('jsdom');
const root=path.resolve(__dirname,'..');
const pages=new Set();test.afterEach(()=>{for(const dom of pages)dom.window.close();pages.clear();});
function page(hash='#/',setup=()=>{}){
 const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
 const dom=new JSDOM(html.replace(/<script[\s\S]*?<\/script>/g,''),{url:'https://example.test/python-learn-site/'+hash,runScripts:'outside-only'}),w=dom.window;
 pages.add(dom);w.matchMedia=()=>({matches:true,addEventListener(){},removeEventListener(){}});
 w.scrollTo=()=>{};w.HTMLElement.prototype.scrollIntoView=()=>{};w.requestIdleCallback=()=>{};w.confirm=()=>true;
 vm.runInContext('const PyRunner={ensure:async()=>{}}',dom.getInternalVMContext());setup(w);
 for(const [,file] of html.matchAll(/src="(js\/[^"?]+)/g))if(file!=='js/pyrunner.js')vm.runInContext(fs.readFileSync(path.join(root,file),'utf8'),dom.getInternalVMContext());
 return {dom,w,doc:w.document,go:hash=>{w.location.hash=hash;w.render();}};
}
const tick=()=>new Promise(r=>setImmediate(r));
const search=(p,q)=>{p.doc.getElementById('qa-input').value=q;p.doc.getElementById('qa-send').click();};
test('search is the homepage and retains answer through learning and returning',async()=>{
 const p=page();assert.match(p.doc.querySelector('h1').textContent,/智能搜索/);search(p,'return 和 print 的区别');await tick();
 assert.match(p.doc.querySelector('#qa-log').textContent,/返回|调用/);assert.ok(p.doc.querySelector('#search-exercises a[href="#/exercise/1"]'));
 assert.ok(p.doc.querySelector('#search-sources a[href="#/course/4/4.1"]'));
 p.go('#/course/4/4.1');assert.ok(p.doc.querySelector('.search-return'));p.go('#/');assert.equal(p.doc.getElementById('qa-input').value,'return 和 print 的区别');assert.ok(p.doc.querySelector('#search-sources a'));p.dom.window.close();
});
test('learning center offers passwordless email login alongside the learning route',()=>{
 const p=page('#/learn');assert.ok(p.doc.querySelector('.layer-card'));const slot=p.doc.querySelector('#account-card');assert.match(slot.textContent,/登录邮件|邮箱登录/);assert.ok(slot.querySelector('input[type=email]'));assert.equal(slot.querySelector('input[type=password]'),null);p.dom.window.close();
});
test('restart starts blank while history restores the result, disabled storage does not break search',async()=>{
 const key='pyxst.search.history.v1:guest';const p=page();search(p,'列表和元组的区别');await tick();const stored=p.w.localStorage.getItem(key);p.dom.window.close();
 const restored=page('#/',w=>w.localStorage.setItem(key,stored));assert.equal(restored.doc.getElementById('qa-input').value,'');assert.equal(restored.doc.querySelector('#answer-heading'),null);restored.doc.getElementById('search-history-toggle').click();restored.doc.querySelector('.search-history-item').click();assert.equal(restored.doc.getElementById('qa-input').value,'列表和元组的区别');assert.ok(restored.doc.querySelector('#search-sources a'));restored.dom.window.close();
 const blocked=page('#/',w=>Object.defineProperty(w,'localStorage',{get(){throw Error('denied');}}));search(blocked,'return 和 print');await tick();assert.ok(blocked.doc.querySelector('#search-sources a'));assert.match(blocked.doc.querySelector('#search-persistence').textContent,/无法|不能/);blocked.dom.window.close();
});
test('cancel and navigation abort pending model request and keep useful local results',async()=>{
 let aborted=0;const p=page('#/',w=>{w.PYTHON_SITE_CONFIG={answerEndpoint:'https://api.test/api/answer'};w.fetch=(url,{signal})=>new Promise((resolve,reject)=>signal.addEventListener('abort',()=>{aborted++;reject(Error('aborted'));}));});
 search(p,'return 和 print');assert.equal(p.doc.getElementById('qa-send').disabled,true);p.doc.getElementById('search-cancel').click();await tick();assert.equal(aborted,1);assert.equal(p.doc.getElementById('qa-send').disabled,false);assert.ok(p.doc.querySelector('#search-sources a'));
 search(p,'列表');p.go('#/learn');await tick();assert.equal(aborted,2);assert.ok(p.doc.querySelector('.layer-card'));p.dom.window.close();
});
test('model supplement is separate and invented references or HTML never create links',async()=>{
 const p=page('#/',w=>{w.PYTHON_SITE_CONFIG={answerEndpoint:'https://api.test/api/answer'};w.fetch=async()=>({ok:true,json:async()=>({answer:'<img src=x onerror=alert(1)> [假链接](https://evil.test)',supplement:'模型已有知识补充',sourceIds:['course:999:999','https://evil.test']})});});
 search(p,'LangGraph checkpoint persistence');await tick();assert.match(p.doc.querySelector('#search-supplement').textContent,/补充/);assert.equal(p.doc.querySelector('#qa-log img'),null);assert.equal(p.doc.querySelector('a[href="https://evil.test"]'),null);assert.equal(p.doc.querySelector('#search-sources a'),null);p.dom.window.close();
});
test('an existing personal provider remains usable from the search homepage',async()=>{
 const p=page('#/',w=>{w.localStorage.setItem('pyxst.qa.llm',JSON.stringify({enabled:true,base:'https://provider.test/v1',model:'model',key:'private-key'}));w.fetch=async(url,options)=>{assert.equal(options.headers.Authorization,'Bearer private-key');return {ok:true,json:async()=>({choices:[{message:{content:JSON.stringify({supplement:'个人接口已回答',sourceIds:[]})}}]})};};});
 search(p,'LangGraph checkpoint persistence');await tick();assert.match(p.doc.querySelector('#search-supplement')?.textContent||'',/个人接口已回答/);assert.ok(!p.w.localStorage.getItem('pyxst.search.history.v1:guest').includes('private-key'));p.dom.window.close();
});
test('local comparisons answer the requested distinction and mutable default pitfall',async()=>{
 const p=page();
 for(const [question,expected,url] of [
  ['is 和 == 有什么区别？',/同一个对象/,'#/course/1/1.9'],
  ['list 和 tuple 的区别',/可增删改/,'#/course/3/3.2'],
  ['函数默认参数为什么不能用列表',/定义函数时|定义时/,'#/course/4/4.2']
 ]){search(p,question);await tick();assert.match(p.doc.querySelector('.answer-prose').textContent,expected);assert.ok(p.doc.querySelector('#search-sources a[href="'+url+'"]'));}
 p.dom.window.close();
});
test('finding practice never reveals a solution through overlapping course examples',async()=>{
 let calls=0;const p=page('#/',w=>{w.PYTHON_SITE_CONFIG={answerEndpoint:'https://api.test/api/answer'};w.fetch=()=>{calls++;return Promise.reject(Error('should not need AI'));};});
 search(p,'找几道装饰器练习');await tick();assert.equal(p.doc.querySelector('.answer-prose pre'),null);assert.ok(p.doc.querySelector('#search-exercises a[href="#/exercise/49"]'));assert.equal(calls,0);assert.ok(!p.doc.querySelector('#qa-log').textContent.includes('def loud('));p.dom.window.close();
});
test('empty submission explicitly cancels an existing request instead of hiding a live operation',async()=>{
 let aborted=false;const p=page('#/',w=>{w.PYTHON_SITE_CONFIG={answerEndpoint:'https://api.test/api/answer'};w.fetch=(url,{signal})=>new Promise((resolve,reject)=>signal.addEventListener('abort',()=>{aborted=true;reject(Error('cancelled'));}));});
 search(p,'return 和 print');p.doc.getElementById('qa-input').value='';p.doc.getElementById('qa-input').dispatchEvent(new p.w.KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true}));await tick();assert.equal(aborted,true);assert.equal(p.doc.getElementById('qa-send').disabled,false);p.dom.window.close();
});
