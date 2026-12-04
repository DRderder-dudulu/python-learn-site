const {test,expect}=require('@playwright/test');
const {isolateBackend}=require('./helpers/backend-isolation.cjs');
const BASE='http://127.0.0.1:8766/python-learn-site/';
const session={access_token:'ui-test-access',refresh_token:'ui-test-refresh',user_id:'ui-user',email:'learner@example.test',expires_at:4102444800};
test.beforeEach(async({context})=>isolateBackend(context));
async function signedIn(page){await page.evaluate(s=>localStorage.setItem('pyx.auth.v1',JSON.stringify(s)),session);await page.reload();}

test('global profile opens by keyboard, preserves registration draft and links to feedback',async({page})=>{
 await page.goto(BASE);await expect(page.locator('.nav-links .nav-link').first()).toHaveText('智能搜索');await expect(page.locator('.nav-links .nav-link').nth(1)).toHaveText('学习中心');const toggle=page.locator('#account-toggle');await toggle.focus();await page.keyboard.press('Enter');await expect(page.locator('#acct-email')).toBeFocused();await page.locator('#acct-register').click();await page.locator('#acct-email').fill('draft@example.test');
 await page.screenshot({path:'test-results/account-menu-desktop.png'});await page.keyboard.press('Escape');await expect(toggle).toBeFocused();await expect(page.locator('#account-panel')).toBeHidden();
 await page.locator('.nav-link[data-page=home]').click();await expect(page.locator('h1')).toHaveText('学习中心');await toggle.click();await expect(page.locator('#acct-email')).toHaveValue('draft@example.test');await expect(page.locator('#app #account-card')).toHaveCount(0);await page.locator('#account-feedback').click();await expect(page.locator('#fb-text')).toBeVisible();await expect(page.locator('#account-panel')).toBeHidden();
});
for(const width of [320,390])test(`touch profile and check-in fit ${width}px and recover after reload`,async({browser})=>{
 const context=await browser.newContext({viewport:{width,height:844},isMobile:true,hasTouch:true}),page=await context.newPage();
 try{
  await isolateBackend(context);await page.goto(BASE);await page.locator('#account-toggle').tap();await expect(page.locator('#acct-email')).toBeVisible();let box=await page.locator('#account-panel').boundingBox();expect(box.x).toBeGreaterThanOrEqual(0);expect(box.x+box.width).toBeLessThanOrEqual(width);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
  await signedIn(page);await page.locator('#account-toggle').tap();await page.locator('#acct-checkin').tap();await expect(page.locator('#acct-checkin')).toBeDisabled();await expect(page.locator('#acct-total-days')).toHaveText('1');await expect(page.locator('#acct-streak-days')).toHaveText('1');
  await page.screenshot({path:`test-results/account-checkin-mobile-${width}.png`});await page.reload();await page.locator('#account-toggle').tap();await expect(page.locator('#acct-checkin')).toBeDisabled();await expect(page.locator('#acct-total-days')).toHaveText('1');box=await page.locator('#account-panel').boundingBox();expect(box.x).toBeGreaterThanOrEqual(0);expect(box.x+box.width).toBeLessThanOrEqual(width);
 }finally{await context.close();}
});
test('short landscape profile scrolls within the viewport',async({browser})=>{
 const context=await browser.newContext({viewport:{width:844,height:390},isMobile:true,hasTouch:true}),page=await context.newPage();
 try{await isolateBackend(context);await page.goto(BASE);await signedIn(page);await page.locator('#account-toggle').tap();const panel=page.locator('#account-panel'),box=await panel.boundingBox();expect(box.y+box.height).toBeLessThanOrEqual(390);expect(await panel.evaluate(el=>getComputedStyle(el).overflowY)).toBe('auto');await page.locator('#account-feedback').scrollIntoViewIfNeeded();await page.locator('#account-feedback').tap();await expect(page.locator('#fb-text')).toBeVisible();}
 finally{await context.close();}
});
test('search glow respects reduced motion and decorations never capture input',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});await page.goto(BASE);await expect(page.locator('.search-composer')).toHaveCSS('animation-name','none');expect(await page.evaluate(()=>getComputedStyle(document.body,'::before').pointerEvents)).toBe('none');await page.locator('#qa-input').fill('列表和元组的区别');await page.screenshot({path:'test-results/account-ui-search.png'});
});
