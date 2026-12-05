const {test,expect}=require('@playwright/test');
const {isolateBackend}=require('./helpers/backend-isolation.cjs');
const BASE='http://127.0.0.1:8766/python-learn-site/';
async function ask(page,question){await page.locator('#qa-input').fill(question);await page.locator('#qa-send').click();await expect(page.locator('#answer-heading')).toHaveText(question);}
test('specific functions and comparisons have useful local explanations and real detail jumps',async({page,context})=>{
 await isolateBackend(context);await page.goto(BASE);await page.evaluate(()=>window.PYTHON_SITE_CONFIG.supabaseAI=false);
 await ask(page,'vars函数有什么用');await expect(page.locator('.search-answer>.answer-prose')).toContainText('__dict__');await expect(page.locator('.search-answer>.answer-prose')).toContainText('locals');await page.locator('#search-sources a[href="#/cheatsheet/10_3"]').click();await expect(page.locator('h1')).toContainText('vars()');await page.locator('.search-return a').click();await expect(page.locator('#answer-heading')).toBeFocused();
 await ask(page,'几个error的区别');await expect(page.locator('.answer-prose')).toContainText('TypeError');await expect(page.locator('.answer-prose')).toContainText('ValueError');await expect(page.locator('.answer-prose')).not.toContainText('struct.unpack');await page.locator('.search-answer').screenshot({path:'test-results/search-error-comparison.png'});
 await ask(page,'列表和字典的区别');await expect(page.locator('#search-sources a[href="#/course/3/3.1"]')).toBeVisible();await expect(page.locator('#search-sources a[href="#/course/3/3.3"]')).toBeVisible();await page.locator('.search-answer').screenshot({path:'test-results/search-comparison.png'});
});
test('AI explains failure and retries once by user action without removing local knowledge',async({page,context})=>{
 await isolateBackend(context);let calls=0;
 await context.route('https://bbcywajpkwpegwoksofm.supabase.co/functions/v1/pyx-admin',route=>route.fulfill({contentType:'application/json',body:JSON.stringify(++calls===1?{ok:false,error:'upstream_402',detail:'not-for-user'}:{ok:true,answer:'AI 对 vars 的补充说明'})}));
 await page.goto(BASE);await ask(page,'vars函数用途');await expect(page.locator('#search-status')).toContainText('额度');await expect(page.locator('#search-status')).not.toContainText('not-for-user');await expect(page.locator('.search-answer>.answer-prose')).toContainText('__dict__');await page.locator('#search-retry').click();await expect(page.locator('#search-supplement')).toContainText('引用未核验');await expect(page.locator('.search-answer>.answer-prose')).toContainText('__dict__');expect(calls).toBe(2);
 await page.locator('.search-answer').screenshot({path:'test-results/search-vars-detail.png'});
});
test('the loading code window shows at most one line across complete animation cycles',async({browser})=>{
 const context=await browser.newContext({viewport:{width:320,height:844},serviceWorkers:'block'}),page=await context.newPage();let release;
 try{
  await isolateBackend(context);await page.route('**/js/app.js?*',async route=>{await new Promise(resolve=>release=resolve);await route.continue();});const navigation=page.goto(BASE);await expect(page.locator('.site-loader')).toBeVisible();await expect.poll(()=>Boolean(release)).toBe(true);
  const sample=await page.evaluate(async()=>{
   const lines=[...document.querySelectorAll('.sl-line')],animations=lines.map(el=>el.getAnimations().find(a=>a.animationName==='sl-line'));
   if(animations.some(a=>!a))throw Error('Missing line animation');animations.forEach(a=>a.pause());await Promise.all(animations.map(a=>a.ready));let max=0;const seen=new Set();
   for(let ms=0;ms<=10000;ms+=50){animations.forEach(a=>a.currentTime=ms);const visible=lines.map((el,i)=>Number(getComputedStyle(el).opacity)>.01?i:-1).filter(i=>i>=0);max=Math.max(max,visible.length);visible.forEach(i=>seen.add(i));}
   animations.forEach(a=>a.currentTime=500);return {max,seen:seen.size,fits:document.documentElement.scrollWidth<=innerWidth+1};
  });expect(sample).toEqual({max:1,seen:5,fits:true});await page.screenshot({path:'test-results/loader-single-line-320.png'});
  await page.emulateMedia({reducedMotion:'reduce'});await expect(page.locator('.sl-line').first()).toHaveCSS('opacity','1');for(const line of (await page.locator('.sl-line').all()).slice(1))await expect(line).toHaveCSS('opacity','0');release();await navigation;
 }finally{release?.();await context.close();}
});
