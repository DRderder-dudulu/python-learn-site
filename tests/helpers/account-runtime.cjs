const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {JSDOM}=require('jsdom');
const ROOT=path.resolve(__dirname,'../..');
const session={access_token:'test-access',refresh_token:'test-refresh',user_id:'user-a',email:'learner@example.test',expires_at:4102444800};
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json'}});
const flush=async()=>{for(let i=0;i<4;i++)await new Promise(resolve=>setImmediate(resolve));};
function create(t,{app=false,hash='#/learn',query='',url,savedSession=session,fetchImpl,appSource,initialStorage={}}={}){
 const html=app?fs.readFileSync(path.join(ROOT,'index.html'),'utf8'):'<div></div>';
 const dom=new JSDOM(html.replace(/<script[\s\S]*?<\/script>/g,''),{url:url||'https://example.test/python-learn-site/'+query+hash,runScripts:'outside-only'}),w=dom.window;
 t.after(()=>dom.window.close());
 let now=0,sequence=0;const timers=new Map();
 w.setTimeout=(cb,ms=0)=>{const id=++sequence;timers.set(id,{at:now+Number(ms),cb});return id;};w.clearTimeout=id=>timers.delete(id);
 w.setInterval=()=>++sequence;w.clearInterval=()=>{};
 w.scrollTo=()=>{};w.HTMLElement.prototype.scrollIntoView=()=>{};w.requestIdleCallback=()=>{};w.confirm=()=>true;
 w.matchMedia=()=>({matches:true,addEventListener:()=>{},removeEventListener:()=>{}});
 if(savedSession)w.localStorage.setItem('pyx.auth.v1',JSON.stringify(savedSession));
 for(const [key,value] of Object.entries(initialStorage))w.localStorage.setItem(key,value);
 const calls=[];
 w.fetch=async(url,options={})=>{
  const request={url:String(url),method:options.method||'GET',...options};calls.push(request);
  if(fetchImpl){const result=await fetchImpl(request);if(result!==undefined)return result;}
  if(request.url.includes('/rest/v1/user_progress'))return json(request.method==='GET'?[]:[JSON.parse(request.body)]);
  if(request.url.includes('/auth/v1/user'))return json({id:session.user_id,email:session.email});
  if(request.url.includes('/auth/v1/token')||request.url.includes('/auth/v1/verify'))return json({...session,user:{id:session.user_id,email:session.email}});
  return json({});
 };
 const context=dom.getInternalVMContext();
 if(app){
  vm.runInContext('const PyRunner={ensure:async()=>{}};',context);
  for(const [,file] of html.matchAll(/src="(js\/[^"?]+)/g)){
   if(['js/pyrunner.js','js/clock.js'].includes(file))continue;
   vm.runInContext(file==='js/app.js'&&appSource?appSource:fs.readFileSync(path.join(ROOT,file),'utf8'),context,{filename:file});
  }
 }else for(const file of ['js/progress.js','js/auth.js','js/checkins.js','js/sync.js'])vm.runInContext(fs.readFileSync(path.join(ROOT,file),'utf8'),context,{filename:file});
 return {w,doc:w.document,calls,eval:code=>vm.runInContext(code,context),advance:async ms=>{
  const target=now+ms;await flush();let count=0;
  for(;;){const next=[...timers].filter(([,v])=>v.at<=target).sort((a,b)=>a[1].at-b[1].at)[0];if(!next)break;if(++count>100)throw Error('Unbounded timer loop');timers.delete(next[0]);now=next[1].at;next[1].cb();await flush();}
  now=target;await flush();
 }};
}
module.exports={create,session,json,flush,ROOT};
