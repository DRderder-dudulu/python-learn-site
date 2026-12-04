// Non-account suites never contact production Supabase, even if public AI is enabled.
const isolated=new WeakSet();
async function isolateBackend(context){
 if(isolated.has(context))return;
 await context.route('https://bbcywajpkwpegwoksofm.supabase.co/**',route=>route.fulfill({
  status:route.request().url().includes('/functions/v1/')?503:200,
  contentType:'application/json',
  body:route.request().url().includes('/functions/v1/')?JSON.stringify({ok:false,error:'llm_disabled'}):route.request().method()==='GET'?'[]':'{}'
 }));
 isolated.add(context);
}
module.exports={isolateBackend};
