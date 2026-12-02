const {test}=require('node:test'),assert=require('node:assert/strict');
const {createAnswerService,createApiServer}=require('../server/answer.cjs');
const {loadCatalog}=require('../server/catalog.cjs');
const catalog=loadCatalog();
const response=body=>new Response(JSON.stringify({choices:[{message:{content:JSON.stringify(body)}}]}));

test('provider receives canonical context, no exercise solutions, and validated citations return',async()=>{
 const offered=catalog.search('return 和 print 的区别').sources;
 const service=createAnswerService({catalog,apiKey:'server-secret',fetchImpl:async(url,opts)=>{
  assert.equal(opts.headers.Authorization,'Bearer server-secret');
  const payload=JSON.parse(opts.body);assert.equal(payload.response_format.type,'json_object');
  assert.ok(!opts.body.includes('def greet(name)'));
  return response({answer:'return 把值交给调用方。',supplement:'补充示例。',sourceIds:[offered[0].id,'course:999:999','https://fake.test',offered[0].id]});
 }});
 const r=await service.answer('return 和 print 的区别');assert.deepEqual(r.sourceIds,[offered[0].id]);assert.equal(r.supplement,'补充示例。');
});
test('uncovered question can use model knowledge without claiming site sources',async()=>{
 const service=createAnswerService({catalog,apiKey:'secret',fetchImpl:async()=>response({answer:'关于 LangGraph 的模型知识。',sourceIds:['cheat:4_1']})});
 const r=await service.answer('LangGraph checkpoint persistence');assert.equal(r.answer,'');assert.match(r.supplement,/LangGraph/);assert.deepEqual(r.sourceIds,[]);
});
test('missing configuration, malformed output and provider errors fail safely',async()=>{
 await assert.rejects(createAnswerService({catalog}).answer('列表'),/尚未配置/);
 for(const fetchImpl of [async()=>new Response('server-secret private data',{status:401}),async()=>new Response('{bad'),async()=>response({answer:'',supplement:''})]){
  await assert.rejects(createAnswerService({catalog,apiKey:'server-secret',fetchImpl}).answer('列表'),err=>!err.message.includes('server-secret'));
 }
});
test('upstream request timeout stops instead of leaving the client pending',async()=>{
 const service=createAnswerService({catalog,apiKey:'secret',timeoutMs:20,fetchImpl:async(url,{signal})=>new Promise((resolve,reject)=>signal.addEventListener('abort',()=>reject(signal.reason),{once:true}))});
 await assert.rejects(service.answer('列表'),/超时/);
});
test('real HTTP boundary validates origin, body, rate, size and never returns credentials',async t=>{
 const service=createAnswerService({catalog,apiKey:'secret',fetchImpl:async()=>response({supplement:'模型补充',sourceIds:[]})});
 const server=createApiServer({service,allowedOrigins:['https://site.test'],rateLimit:2});await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(()=>server.close());
 const url='http://127.0.0.1:'+server.address().port+'/api/answer';
 const post=(body,origin='https://site.test')=>fetch(url,{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify(body)});
 assert.equal((await post({question:'列表'},'https://evil.test')).status,403);
 assert.equal((await post({question:17})).status,400);
 assert.equal((await post({question:'x'.repeat(17000)})).status,413);
 const r=await post({question:'列表'});assert.equal(r.status,200);assert.equal(r.headers.get('Access-Control-Allow-Origin'),'https://site.test');assert.equal(r.headers.get('Cache-Control'),'no-store');assert.ok(!(await r.text()).includes('secret'));
 assert.equal((await post({question:'元组'})).status,200);assert.equal((await post({question:'文件'})).status,429);
});
test('malformed raw request target returns 400 and leaves the server alive',async t=>{
 const {spawn}=require('node:child_process'),net=require('node:net'),path=require('node:path');
 const child=spawn(process.execPath,['-e',"const {createApiServer}=require('./server/answer.cjs');const s=createApiServer({service:{configured:false}});s.listen(0,'127.0.0.1',()=>console.log(s.address().port));"],{cwd:path.resolve(__dirname,'..'),stdio:['ignore','pipe','pipe']});
 t.after(()=>child.kill());
 const port=await new Promise((resolve,reject)=>{child.stdout.once('data',b=>resolve(Number(b.toString().trim())));child.once('error',reject);child.once('exit',()=>reject(Error('API process exited before listening')));});
 const response=await new Promise((resolve,reject)=>{
  let result='';const socket=net.connect(port,'127.0.0.1',()=>socket.write('GET http:// HTTP/1.1\r\nHost: localhost\r\nConnection: close\r\n\r\n'));
  socket.setTimeout(3000,()=>socket.destroy());socket.on('data',b=>result+=b.toString());socket.on('close',()=>resolve(result));socket.on('error',reject);
 });
 assert.match(response,/^HTTP\/1\.1 400/);assert.equal((await fetch('http://127.0.0.1:'+port+'/healthz')).status,200);
});
