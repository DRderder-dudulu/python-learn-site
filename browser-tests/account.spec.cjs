const {test,expect,chromium}=require('@playwright/test');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const BASE='http://127.0.0.1:8766/python-learn-site/';
const session={access_token:'browser-test-access',refresh_token:'browser-test-refresh',user_id:'browser-user',email:'learner@example.test',expires_at:4102444800};
async function mock(context,{cloud=null,userStatus=200,failReads=0,holdUser=false}={}){
 const calls=[];let release=null,reads=0,currentCloud=cloud,cloudVersion="2026-01-01T00:00:00.000Z";
 await context.route('https://bbcywajpkwpegwoksofm.supabase.co/**',async route=>{
  const request=route.request(),url=new URL(request.url()),method=request.method();
  calls.push({path:url.pathname,method,body:request.postDataJSON()});
  let status=200,body={};
  if(url.pathname==='/auth/v1/user'){
   if(holdUser)await new Promise(resolve=>release=resolve);
   status=userStatus;body=status===200?{id:session.user_id,email:session.email}:{message:'invalid'};
  }else if(url.pathname==='/auth/v1/verify'||url.pathname==='/auth/v1/token')body={...session,user:{id:session.user_id,email:session.email}};
  else if(url.pathname==='/rest/v1/user_progress'){
   if(method==='GET'){status=++reads<=failReads?503:200;body=status===200?(currentCloud?[{data:currentCloud,updated_at:cloudVersion}]:[]):{};}
   else {currentCloud=request.postDataJSON().data;cloudVersion=request.postDataJSON().updated_at;body=[{data:currentCloud,updated_at:cloudVersion}];}
  }
  await route.fulfill({status,contentType:'application/json',body:JSON.stringify(body)}).catch(()=>{});
 });
 return {calls,release:()=>release?.(),cloud:()=>currentCloud};
}
async function seed(context){await context.addInitScript(s=>{if(!sessionStorage.getItem('test-session-seeded')){localStorage.setItem('pyx.auth.v1',JSON.stringify(s));sessionStorage.setItem('test-session-seeded','1');}},session);}

test('mail link exposes a real pending state then opens the signed-in learning center',async({page,context})=>{
 const api=await mock(context,{holdUser:true});
 await page.goto(BASE+'#access_token=test-link&refresh_token=test-refresh&expires_in=3600');
 await expect(page.locator('#account-card')).toContainText('正在登录');await expect(page.locator('#acct-form')).toHaveCount(0);expect(page.url()).not.toContain('test-link');
 await page.screenshot({path:'test-results/account-login-pending.png',fullPage:false});
 api.release();await expect(page.locator('#account-heading')).toContainText(session.email);await expect(page.locator('#acct-sync-status')).toContainText('进度已同步');expect(new URL(page.url()).hash).toBe('#/learn');
 await expect.poll(()=>api.calls.filter(x=>x.path==='/rest/v1/user_progress'&&x.method!=='GET').length).toBe(1);
});
test('expired link restores the email form and shows the error in the account card',async({page,context})=>{
 await mock(context,{userStatus:401});await page.goto(BASE+'#access_token=invalid-link&refresh_token=test-refresh');
 await expect(page.locator('#account-card [role=alert]')).toContainText('失效');await expect(page.locator('#acct-email')).toBeVisible();expect(page.url()).not.toContain('invalid-link');
 await page.locator('#acct-email').fill(session.email);await page.locator('#acct-form button').click();await page.locator('#acct-code').fill('123456');await page.locator('#acct-code-form button').click();await expect(page.locator('#account-heading')).toContainText(session.email);await expect(page.locator('#account-card [role=alert]')).toHaveCount(0);
});
test('login timeout is recoverable without retaining callback tokens',async({page,context})=>{
 const api=await mock(context,{holdUser:true});await page.clock.install();await page.goto(BASE+'#access_token=stalled-link&refresh_token=test-refresh');await expect(page.locator('#account-card')).toContainText('正在登录');
 await page.clock.fastForward(15000);await expect(page.locator('#account-card [role=alert]')).toContainText('超时');await expect(page.locator('#acct-form button')).toBeEnabled();expect(page.url()).not.toContain('stalled-link');api.release();
});
test('email and optional OTP flow synchronizes and autosave keeps an unchecked section removed',async({page,context})=>{
 const api=await mock(context);await page.goto(BASE+'#/learn');await page.locator('#account-toggle').click();await page.locator('#acct-email').fill(session.email);await page.locator('#acct-form button').click();await expect(page.locator('#acct-msg')).toContainText('登录链接');
 await page.locator('#acct-code').fill('123456');await page.locator('#acct-code-form button').click();await expect(page.locator('#account-heading')).toContainText(session.email);await expect(page.locator('#acct-sync-status')).toContainText('进度已同步');
 await page.locator('.layer-card .go-btn').first().click();await page.locator('.sec-done-btn').first().click();await expect.poll(()=>api.cloud()?.sections?.['1-1.1']).toBe(true);
 await page.locator('.sec-done-btn').first().click();await expect.poll(()=>api.cloud()?.sections?.['1-1.1']).toBeUndefined();await expect(page.locator('.sec-done-btn').first()).toContainText('我学会了');
});
test('transient sync failure retries once and logout stops a pending retry',async({page,context})=>{
 const api=await mock(context,{failReads:1});await seed(context);await page.clock.install();await page.goto(BASE+'#/learn');await expect(page.locator('#acct-sync-status')).toContainText('2 秒后重试');await page.clock.fastForward(2000);await expect(page.locator('#acct-sync-status')).toContainText('进度已同步');
 expect(api.calls.filter(x=>x.path==='/rest/v1/user_progress'&&x.method==='GET').length).toBe(2);
 const failing=await context.newPage();const before=api.calls.length;await context.unrouteAll();const api2=await mock(context,{failReads:99});await failing.clock.install();await failing.goto(BASE+'#/learn');await failing.locator('#account-toggle').click();await expect(failing.locator('#acct-sync-status')).toContainText('2 秒后重试');failing.once('dialog',dialog=>dialog.accept());await failing.locator('#acct-logout').click();await failing.clock.fastForward(60000);await expect(failing.locator('#acct-form')).toBeVisible();expect(api2.calls.filter(x=>x.path==='/rest/v1/user_progress').length).toBe(1);expect(before).toBeGreaterThan(0);
});
test('restored browser session merges cloud progress after a complete process restart',async()=>{
 const profile=fs.mkdtempSync(path.join(os.tmpdir(),'python-account-restart-'));let context;
 try{
  context=await chromium.launchPersistentContext(profile,{headless:true});await mock(context);let page=await context.newPage();await page.goto(BASE+'#/learn');await page.evaluate(s=>localStorage.setItem('pyx.auth.v1',JSON.stringify(s)),session);await context.close();
  context=await chromium.launchPersistentContext(profile,{headless:true});const api=await mock(context,{cloud:{sections:{'2-2.1':true},quiz:{2:3},exercises:{},errors:{},wrong:[],projChecks:{},drafts:{playground:'print("cloud restored")'}}});page=await context.newPage();await page.goto(BASE+'#/learn');await page.locator('#account-toggle').click();await expect(page.locator('#account-heading')).toContainText(session.email);await expect(page.locator('#acct-sync-status')).toContainText('进度已同步');
  const progress=await page.evaluate(()=>JSON.parse(localStorage.getItem('pyxst.progress.v1')));expect(progress.sections['2-2.1']).toBe(true);expect(progress.drafts.playground).toContain('cloud restored');expect(api.calls.filter(x=>x.path==='/rest/v1/user_progress'&&x.method!=='GET').length).toBe(1);
 }finally{await context?.close();if(path.dirname(path.resolve(profile))!==path.resolve(os.tmpdir())||!path.basename(profile).startsWith('python-account-restart-'))throw Error('Unexpected test profile');fs.rmSync(profile,{recursive:true,force:true});}
});
for(const width of [320,390])test(`account form fits a ${width}px touch viewport`,async({browser})=>{
 const context=await browser.newContext({viewport:{width,height:844},isMobile:true,hasTouch:true}),page=await context.newPage();
 try{await mock(context);await page.goto(BASE+'#/learn');await page.locator('#account-toggle').tap();await expect(page.locator('#acct-email')).toBeVisible();expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);expect((await page.locator('#acct-form button').boundingBox()).height).toBeGreaterThanOrEqual(44);await page.locator('#acct-email').tap();await page.locator('#acct-email').fill(session.email);await page.locator('#acct-form button').tap();await expect(page.locator('#acct-msg')).toContainText('登录链接');}
 finally{await context.close();}
});
