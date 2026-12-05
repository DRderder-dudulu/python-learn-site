const {test,expect}=require('@playwright/test');
const BASE='http://127.0.0.1:8766/python-learn-site/';
const session={access_token:'test-access',refresh_token:'test-refresh',user_id:'test-user',email:'learner@example.test',expires_at:4102444800};
async function backend(context,handle=()=>undefined){
 await context.route('https://bbcywajpkwpegwoksofm.supabase.co/**',async route=>{
  if(await handle(route))return;
  const request=route.request();
  if(request.url().includes('/rest/v1/user_progress')&&request.method()!=='GET'){await route.fulfill({contentType:'application/json',body:JSON.stringify([request.postDataJSON()])});return;}
  await route.fulfill({contentType:'application/json',body:request.method()==='GET'?'[]':JSON.stringify({ok:false,error:'llm_disabled'})});
 });
}
test('logout updates every open tab and prevents later autosave under the old account',async({browser})=>{
 const context=await browser.newContext();let posts=0;
 try{await backend(context,async route=>{if(route.request().url().includes('/user_progress')&&route.request().method()!=='GET')posts++;return false;});const a=await context.newPage();await a.goto(BASE+'#/learn');await a.evaluate(s=>localStorage.setItem('pyx.auth.v1',JSON.stringify(s)),session);await a.reload();const b=await context.newPage();await b.goto(BASE+'#/learn');await b.locator('#account-toggle').click();await expect(b.locator('#account-heading')).toContainText(session.email);a.once('dialog',d=>d.accept());await a.locator('#account-toggle').click();await a.locator('#acct-logout').click();await expect(b.locator('#acct-form')).toBeVisible();await b.locator('.layer-card .go-btn').first().click();const before=posts;await b.locator('.sec-done-btn').first().click();await b.waitForTimeout(2800);expect(posts).toBe(before);}
 finally{await context.close();}
});
test('clock works without browser storage and can finish a focus interval',async({browser})=>{
 const context=await browser.newContext(),page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 try{await backend(context);await page.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new DOMException('Storage denied','SecurityError');}}));await page.clock.install();await page.goto(BASE+'#/learn');await page.locator('#cw-mini').click();await expect(page.locator('#tmr-panel')).toContainText('今日完成');await page.locator('#pomo-work').fill('1');await page.locator('#pomo-work').dispatchEvent('change');await page.locator('#tmr-toggle').click();await page.clock.fastForward(60000);await expect(page.locator('.tmr-stage')).toContainText('休息中');await expect(page.locator('.tmr-stage')).toContainText('1');expect(errors).toEqual([]);}
 finally{await context.close();}
});
test('touch clock stays compact and its open panel can scroll with a finger',async({browser})=>{
 const context=await browser.newContext({viewport:{width:320,height:480},isMobile:true,hasTouch:true}),page=await context.newPage();
 try{await backend(context);await page.goto(BASE+'#/exercise/1');const mini=page.locator('#cw-mini'),box=await mini.boundingBox();expect(box.width).toBeLessThanOrEqual(160);expect(box.height).toBeGreaterThanOrEqual(44);expect(box.height).toBeLessThanOrEqual(70);
  const cdp=await context.newCDPSession(page),dragX=box.x+box.width/2,dragY=box.y+box.height/2;
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:dragX,y:dragY,id:1}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:dragX,y:dragY-30,id:1}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  const moved=await mini.boundingBox();expect(Math.abs(moved.x-box.x)).toBeLessThanOrEqual(3);expect(moved.y).toBeLessThan(box.y-20);
  await page.reload();const restored=await mini.boundingBox();expect(Math.abs(restored.x-moved.x)).toBeLessThanOrEqual(3);expect(Math.abs(restored.y-moved.y)).toBeLessThanOrEqual(3);await mini.tap();await expect(page.locator('#cw-full')).toBeVisible();
  for(const id of ['cw-hide','cw-collapse']){const size=await page.locator('#'+id).boundingBox();expect(size.width).toBeGreaterThanOrEqual(44);expect(size.height).toBeGreaterThanOrEqual(44);}
  const panel=page.locator('#cw-full'),rect=await panel.boundingBox();expect(await panel.evaluate(el=>el.scrollHeight>el.clientHeight)).toBe(true);
  const x=rect.x+rect.width/2,y=rect.y+rect.height-40;
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]});
  for(let i=1;i<=12;i++){await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y-i*12,id:1}]});await page.waitForTimeout(20);}
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await expect.poll(()=>panel.evaluate(el=>el.scrollTop)).toBeGreaterThan(0);await cdp.detach();
 }finally{await context.close();}
});
for(const touch of [false,true])test(`expanded clock drags from the whole title bar with ${touch?'touch':'mouse'}`,async({browser})=>{
 const context=await browser.newContext(touch?{viewport:{width:320,height:480},isMobile:true,hasTouch:true}:{}),page=await context.newPage();
 try{await backend(context);await page.goto(BASE+'#/learn');await page.locator('#cw-mini').click();const panel=page.locator('#cw-full');await expect(panel).toBeVisible();
  const before=await panel.boundingBox(),title=await page.locator('.cw-full-head > span').first().boundingBox(),buttons=await page.locator('.cw-head-btns').boundingBox(),head=await page.locator('.cw-full-head').boundingBox(),x=(title.x+title.width+buttons.x)/2,y=head.y+head.height/2;
  if(touch){const cdp=await context.newCDPSession(page);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y-45,id:1}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();}
  else{await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x,y-45,{steps:6});await page.mouse.up();}
  const moved=await panel.boundingBox();expect(before.y-moved.y).toBeGreaterThanOrEqual(30);expect(Math.abs(before.x-moved.x)).toBeLessThanOrEqual(3);
  await page.reload();await expect(panel).toBeVisible();const restored=await panel.boundingBox();expect(Math.abs(restored.x-moved.x)).toBeLessThanOrEqual(3);expect(Math.abs(restored.y-moved.y)).toBeLessThanOrEqual(3);
  await page.locator('#cw-collapse').click();await expect(page.locator('#cw-mini')).toBeVisible();await page.locator('#cw-mini').click();await page.locator('#cw-hide').click();await expect(page.locator('#pyx-clock-handle')).toBeVisible();await page.locator('#pyx-clock-handle').click();await expect(panel).toBeVisible();
 }finally{await context.close();}
});
test('leaving feedback before its response arrives does not change the next page or throw',async({page,context})=>{
 let release;const errors=[];page.on('pageerror',e=>errors.push(e.message));await backend(context,async route=>{if(route.request().url().includes('/feedback?')){await new Promise(r=>release=r);await route.fulfill({contentType:'application/json',body:'[]'});return true;}return false;});
 await page.goto(BASE+'#/feedback');await page.locator('.nav-link[data-page="home"]').click();await expect(page.locator('.layer-card').first()).toBeVisible();release();await page.waitForTimeout(150);await expect(page.locator('h1')).toHaveText('学习中心');expect(errors).toEqual([]);
});
test('feedback does not send duplicates and succeeds when cooldown storage is blocked',async({page,context})=>{
 let finish,posts=0;await backend(context,async route=>{if(route.request().url().includes('/feedback')&&route.request().method()!=='GET'){posts++;await new Promise(r=>finish=r);await route.fulfill({status:201,contentType:'application/json',body:'[]'});return true;}return false;});
 await page.addInitScript(()=>{const set=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k==='pyx.fb.last')throw Error('denied');return set.call(this,k,v);};});
 await page.goto(BASE+'#/feedback');await page.locator('#fb-text').fill('test feedback');await page.locator('#fb-send').dblclick();await expect(page.locator('#fb-send')).toBeDisabled();expect(posts).toBe(1);finish();await expect(page.locator('#fb-msg')).toContainText('已收到');await page.locator('#fb-text').fill('second');await page.locator('#fb-send').click();await expect(page.locator('#fb-msg')).toContainText('10 秒');expect(posts).toBe(1);
});
test('search uses the Supabase bridge without inventing legacy response citations',async({page,context})=>{
 let requestBody;await backend(context,async route=>{if(route.request().url().includes('/functions/v1/pyx-admin')){requestBody=route.request().postDataJSON();await route.fulfill({contentType:'application/json',body:JSON.stringify({ok:true,answer:'测试服务解释 return 与 print。'})});return true;}return false;});
 await page.goto(BASE);await page.locator('#qa-input').fill('return 和 print 的区别');await page.locator('#qa-send').click();await expect(page.locator('#search-supplement')).toContainText('引用未核验');await expect(page.locator('#search-sources a[href="#/course/4/4.1"]')).toBeVisible();await expect(page.locator('#search-sources h3')).toContainText('站内解释');await expect(page.locator('#search-related a')).not.toHaveCount(0);expect(requestBody.action).toBe('llm_ask');expect(requestBody.ctx.some(d=>d.id==='course:4:4.1')).toBe(true);
});
test('return to search scrolls and focuses the saved answer',async({page,context})=>{
 await backend(context);await page.goto(BASE);await page.locator('#qa-input').fill('return 和 print 的区别');await page.locator('#qa-send').click();await page.locator('#search-sources a[href="#/course/4/4.1"]').click();await page.locator('.search-return a').click();await expect(page.locator('#answer-heading')).toBeFocused();const box=await page.locator('#answer-heading').boundingBox();expect(box.y).toBeGreaterThanOrEqual(0);expect(box.y).toBeLessThan(800);
});
