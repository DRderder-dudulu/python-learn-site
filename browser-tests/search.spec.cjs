const {test,expect,chromium}=require('@playwright/test');
const {isolateBackend}=require('./helpers/backend-isolation.cjs');
const http=require('node:http'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {loadCatalog}=require('../server/catalog.cjs');
const {createAnswerService,createApiServer}=require('../server/answer.cjs');
const BASE='http://127.0.0.1:8766/python-learn-site/';
let upstream,api,endpoint;
test.beforeEach(async({context})=>isolateBackend(context));
const listen=server=>new Promise(r=>server.listen(0,'127.0.0.1',r));
test.beforeAll(async()=>{
 upstream=http.createServer(async(req,res)=>{
  let body='';for await(const chunk of req)body+=chunk;
  const input=JSON.parse(JSON.parse(body).messages.at(-1).content),q=input.question;
  if(q.includes('服务失败')){res.writeHead(503);return res.end();}
  const reply=input.siteSources.length?{answer:'return 把计算结果交给调用方，print 将内容显示在屏幕。',supplement:'',sourceIds:[input.siteSources.find(s=>s.id==='course:4:4.1')?.id||input.siteSources[0].id]}:{answer:'',supplement:'这是站内未覆盖的 Python 相关工具知识补充。',sourceIds:[]};
  if(q.includes('伪造')){reply.sourceIds=['https://invented.test','course:999:999'];reply.answer='<img src=x onerror=alert(1)> [假链接](https://invented.test)';}
  const send=()=>{if(!res.destroyed){res.setHeader('Content-Type','application/json');res.end(JSON.stringify({choices:[{message:{content:JSON.stringify(reply)}}]}));}};
  const timer=setTimeout(send,q.includes('等待')?15000:700);res.on('close',()=>clearTimeout(timer));
 });await listen(upstream);
 const service=createAnswerService({catalog:loadCatalog(),apiKey:'test-only-token',apiBase:'http://127.0.0.1:'+upstream.address().port,model:'test-provider'});
 api=createApiServer({service,allowedOrigins:['http://127.0.0.1:8766'],rateLimit:1000,globalLimit:2000});await listen(api);endpoint='http://127.0.0.1:'+api.address().port+'/api/answer';
});
test.afterAll(async()=>{await Promise.all([new Promise(r=>api.close(r)),new Promise(r=>upstream.close(r))]);});
async function configure(page){await page.addInitScript(url=>{window.PYTHON_SITE_CONFIG={answerEndpoint:url};},endpoint);}
async function search(page,question){await page.locator('#qa-input').fill(question);await page.locator('#qa-send').click();}
async function ready(page){await expect(page.locator('#network-status')).toContainText('离线资源已准备',{timeout:60000});}

test('search → exact knowledge → exercise → run → return completes in a real browser',async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));await configure(page);await page.goto(BASE);
 await expect(page.locator('h1')).toHaveText('Python 智能搜索');await search(page,'return 和 print 有什么区别？');
 await expect(page.locator('#search-status .code-loader')).toBeVisible();await expect(page.locator('#search-status')).toContainText('回答已整理');
 await page.locator('#search-sources a[href="#/course/4/4.1"]').click();await expect(page.locator('[id="section-4.1"]')).toBeFocused();
 await page.locator('.search-return a').click();await expect(page.locator('#qa-input')).toHaveValue('return 和 print 有什么区别？');
 await page.locator('#search-exercises a[href="#/exercise/1"]').click();await expect(page.locator('h1')).toContainText('问候函数');await expect(page.locator('#solution')).not.toBeVisible();
 await page.locator('.search-return a').click();await page.locator('#search-clear').click();await search(page,'列表和元组的区别');await expect(page.locator('#search-status')).toContainText('回答已整理');
 await page.locator('#search-clear').click();await page.evaluate(()=>{window.PYTHON_SITE_CONFIG.answerEndpoint='';});await search(page,'return 和 print 的区别');await page.locator('.search-run').click();await expect(page.locator('h1')).toHaveText('在线运行场');
 await page.locator('#pg-whole').click();await expect(page.locator('#repl-history .output').last()).toHaveText('6',{timeout:60000});await page.locator('.search-return a').click();expect(errors).toEqual([]);
 await page.screenshot({path:'test-results/search-desktop.png',fullPage:true});
 await search(page,'找几道装饰器练习');await expect(page.locator('.answer-prose pre')).toHaveCount(0);await expect(page.locator('#search-exercises a[href="#/exercise/49"]')).toBeVisible();
 await search(page,'is 和 == 有什么区别？');await expect(page.locator('.answer-prose')).toContainText('同一个对象');
 await search(page,'lambda 用法');await expect(page.locator('#search-sources a')).not.toHaveCount(0);
});
test('server-backed supplement, cancellation and failure keep local search available',async({page})=>{
 await configure(page);await page.goto(BASE);await search(page,'LangGraph checkpoint persistence');await expect(page.locator('#search-supplement')).toContainText('站内未覆盖');await expect(page.locator('#search-sources a')).toHaveCount(0);await expect(page.locator('#search-exercises a')).toHaveCount(0);
 await search(page,'等待 return 和 print');await expect(page.locator('#search-status .code-loader')).toBeVisible();await page.locator('#search-cancel').click();await expect(page.locator('#qa-send')).toBeEnabled();await expect(page.locator('#search-sources a')).not.toHaveCount(0);
 await search(page,'等待 return 和 print');await page.locator('#qa-input').fill('');await page.locator('#qa-input').press('Enter');await expect(page.locator('#qa-send')).toBeEnabled();await expect(page.locator('#search-status')).toContainText('请输入');
 await search(page,'服务失败 return 和 print');await expect(page.locator('#search-status')).toContainText('暂时不可用');await expect(page.locator('#qa-send')).toBeEnabled();await expect(page.locator('#search-sources a')).not.toHaveCount(0);
 await search(page,'伪造 LangGraph checkpoint persistence');await expect(page.locator('#search-supplement')).toBeVisible();await expect(page.locator('#qa-log img')).toHaveCount(0);await expect(page.locator('a[href="https://invented.test"]')).toHaveCount(0);
});
test('matching loader appears before scripts finish and honors reduced motion',async({browser})=>{
 const context=await browser.newContext({reducedMotion:'reduce',serviceWorkers:'block'}),page=await context.newPage();let release;await isolateBackend(context);
 await page.clock.install();
 await page.route('**/js/app.js?*',async route=>{await new Promise(r=>release=r);await route.continue();});
 try{
  const navigation=page.goto(BASE);await expect(page.locator('.site-loader')).toBeVisible();expect(await page.locator('.site-loader .sl-brace').first().evaluate(el=>getComputedStyle(el).animationName)).toBe('none');
  await page.clock.fastForward(15000);await expect(page.locator('.site-loader')).toContainText('加载较慢');await expect(page.locator('.site-loader button')).toBeVisible();release();await navigation;
  await page.unrouteAll();await page.evaluate(url=>window.PYTHON_SITE_CONFIG.answerEndpoint=url,endpoint);await search(page,'等待 return 和 print');await expect(page.locator('#search-status .code-loader')).toBeVisible();expect(await page.locator('#search-status i').evaluate(el=>getComputedStyle(el).animationName)).toBe('none');await page.locator('#search-cancel').click();
 }finally{release?.();await context.close();}
});
for(const width of [320,390])test(`search cards and touch flow fit ${width}px`,async({browser})=>{
 const context=await browser.newContext({viewport:{width,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2}),page=await context.newPage();await isolateBackend(context);
 try{await page.goto(BASE);await page.locator('.qa-chip').first().tap();await expect(page.locator('#search-exercises a')).not.toHaveCount(0);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
  for(const element of await page.locator('#qa-send,.qa-chip,.search-run').all()){const b=await element.boundingBox();expect(b.height).toBeGreaterThanOrEqual(44);}
  await page.locator('#search-exercises a[href="#/exercise/1"]').tap();await expect(page.locator('h1')).toContainText('问候函数');await page.locator('.search-return a').tap();await expect(page.locator('#qa-input')).toHaveValue('return 和 print 有什么区别？');
  await page.screenshot({path:`test-results/search-mobile-${width}.png`,fullPage:true});
 }finally{await context.close();}
});
test('search history survives browser restart while current search starts blank and offline navigation remains usable',async()=>{
 const profile=fs.mkdtempSync(path.join(os.tmpdir(),'python-search-restart-'));let context;
 try{
  context=await chromium.launchPersistentContext(profile,{headless:true,viewport:{width:1280,height:800}});await isolateBackend(context);let page=await context.newPage();await page.goto(BASE);await search(page,'列表和元组的区别');await ready(page);await context.close();
  context=await chromium.launchPersistentContext(profile,{headless:true,viewport:{width:1280,height:800},offline:true});await isolateBackend(context);page=await context.newPage();await page.goto(BASE);await expect(page.locator('#qa-input')).toHaveValue('');await expect(page.locator('#answer-heading')).toHaveCount(0);await page.locator('#search-history-toggle').click();await page.locator('.search-history-item').first().click();await expect(page.locator('#qa-input')).toHaveValue('列表和元组的区别');await expect(page.locator('#qa-log')).toContainText('可增删改');
  await search(page,'return 和 print 的区别');await expect(page.locator('#search-status')).toContainText('当前离线');await page.locator('#search-sources a[href="#/course/4/4.1"]').click();await page.locator('.search-return a').click();await expect(page.locator('#qa-input')).toHaveValue('return 和 print 的区别');
  await page.locator('.nav-link[data-page="home"]').click();await expect(page.locator('h1')).toHaveText('学习中心');await page.locator('#account-toggle').click();await expect(page.locator('#account-card input[type=email]')).toBeVisible();await expect(page.locator('#account-card')).toContainText('发送登录邮件');await expect(page.locator('#account-card input[type=password]')).toHaveCount(0);
 }finally{await context?.close();if(path.dirname(path.resolve(profile))!==path.resolve(os.tmpdir())||!path.basename(profile).startsWith('python-search-restart-'))throw Error('Unexpected test profile');fs.rmSync(profile,{recursive:true,force:true});}
});
