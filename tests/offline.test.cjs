const {test}=require('node:test');const assert=require('node:assert/strict');const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
function harness(){
 const root=path.resolve(__dirname,'..'),events={},stores=new Map(),scope='https://example.test/python-learn-site/';
 let offline=false, replacementHTML, openClients=[];
 const fetcher=async req=>{if(offline)throw Error('offline');const url=new URL(typeof req==='string'?req:req.url);if(replacementHTML && url.pathname.endsWith("/"))return new Response(replacementHTML);const relative=decodeURIComponent(url.pathname.slice('/python-learn-site/'.length))||'index.html';try{return new Response(fs.readFileSync(path.join(root,relative)))}catch{return new Response('missing',{status:404})}};
 const caches={keys:async()=>[...stores.keys()],delete:async key=>stores.delete(key),open:async key=>{if(!stores.has(key))stores.set(key,new Map());const store=stores.get(key),id=r=>typeof r==='string'?r:r.url||r.href;return {match:async r=>store.get(id(r))?.clone(),put:async(r,v)=>store.set(id(r),v.clone()),addAll:async requests=>{const responses=await Promise.all(requests.map(fetcher));if(responses.some(r=>!r.ok))throw Error('install failed');requests.forEach((r,i)=>store.set(id(r),responses[i]));}}}};
 const self={registration:{scope},clients:{claim:async()=>{},matchAll:async()=>openClients},skipWaiting:async()=>{},addEventListener:(name,handler)=>events[name]=handler};
 const context=vm.createContext({self,caches,fetch:fetcher,Request,Response,URL,AbortController,setTimeout,clearTimeout});context.importScripts=()=>vm.runInContext(fs.readFileSync(path.join(root,'offline-manifest.js'),'utf8'),context);
 vm.runInContext(fs.readFileSync(path.join(root,'sw.js'),'utf8'),context);
 const wait=async name=>{let pending;events[name]({waitUntil:p=>pending=p});await pending};
 const get=async (route,mode="navigate")=>{let pending;events.fetch({request:{url:scope+route,method:'GET',mode},respondWith:p=>pending=p});return pending};
 return {wait,get,stores,scope,offline:()=>offline=true,events,newHTML:value=>replacementHTML=value,clients:value=>openClients=value};
}
test('offline install caches the whole site under the GitHub project scope',async()=>{const h=harness();await h.wait('install');h.offline();const r=await h.get('');assert.equal(r.status,200);assert.match(await r.text(),/Python 新手学堂/);const stored=[...h.stores.values()][0];assert.ok([...stored.keys()].some(url=>url.endsWith('pyodide.asm.wasm')));assert.ok([...stored.keys()].some(url=>url.includes('codemirror.js')));});
test('offline ready is sent only after successful resource preparation',async()=>{const h=harness();h.offline();await assert.rejects(h.wait('install'));let reply=false,pending;h.events.message({data:{type:'CHECK_OFFLINE'},source:{postMessage:()=>reply=true},waitUntil:p=>pending=p});await pending;assert.equal(reply,false);});
test('activation removes only old caches belonging to this project',async()=>{const h=harness();h.stores.set('python-learn-site:/other-site/:old',new Map());h.stores.set('python-learn-site:/python-learn-site/:old',new Map());await h.wait('install');await h.wait('activate');assert.equal(h.stores.has('python-learn-site:/other-site/:old'),true);assert.equal(h.stores.has('python-learn-site:/python-learn-site/:old'),false);});
test('offline manifest only contains files present in the published source',()=>{
 const {execFileSync}=require('node:child_process');const root=path.resolve(__dirname,'..');
 const published=new Set(execFileSync('git',['ls-files','-z','--cached','--others','--exclude-standard','--','index.html','sw.js','js','css','libs','assets'],{cwd:root,encoding:'utf8'}).split('\0').filter(Boolean));
 const context=vm.createContext({self:{}});vm.runInContext(fs.readFileSync(path.join(root,'offline-manifest.js'),'utf8'),context);
 for(const resource of context.self.OFFLINE_FILES){const pathname=resource.split('?')[0];assert.ok(published.has(pathname==='./'?'index.html':pathname),resource+' is absent from deployable source');}
});
test('offline manifest contains the exact versioned Worker and engine requested by the runner',()=>{
 const root=path.resolve(__dirname,'..'),context=vm.createContext({self:{}});
 vm.runInContext(fs.readFileSync(path.join(root,'offline-manifest.js'),'utf8'),context);
 const runner=fs.readFileSync(path.join(root,'js/pyrunner.js'),'utf8'),worker=fs.readFileSync(path.join(root,'js/pyworker.js'),'utf8');
 const workerURL=runner.match(/new URL\('([^']*pyworker\.js[^']*)'/)[1];
 const engineURL=worker.match(/importScripts\('([^']*pyengine\.js[^']*)'/)[1];
 assert.ok(context.self.OFFLINE_FILES.includes('js/'+workerURL),workerURL);
 assert.ok(context.self.OFFLINE_FILES.includes('js/'+engineURL),engineURL);
});

test('an active offline release never mixes freshly deployed HTML with an old cache',async()=>{
 const h=harness();await h.wait('install');h.newHTML('<h1>future release</h1>');const response=await h.get('');assert.match(await response.text(),/Python 新手学堂/);
});
test('upgrading with an existing tab keeps its older Worker URL available offline',async()=>{
 const h=harness();const old=new Map([[h.scope+'js/pyworker.js?v=old',new Response('old worker')]]);h.stores.set('python-learn-site:/python-learn-site/:old',old);h.clients([{url:h.scope+'#/playground',postMessage:()=>{}}]);await h.wait('install');await h.wait('activate');assert.equal(h.stores.has('python-learn-site:/python-learn-site/:old'),true);h.offline();const response=await h.get('js/pyworker.js?v=old','cors');assert.equal(await response.text(),'old worker');
});
