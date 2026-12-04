const {test,expect,chromium}=require('@playwright/test');
const {isolateBackend}=require('./helpers/backend-isolation.cjs');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
function removeFixture(dir,prefix){if(path.dirname(path.resolve(dir))!==path.resolve(os.tmpdir())||!path.basename(dir).startsWith(prefix))throw new Error('Unexpected test cleanup path');fs.rmSync(dir,{recursive:true,force:true});}
const BASE='http://127.0.0.1:8766/python-learn-site/';
const RELEASE='v'+require('../package.json').version;
test.beforeAll(async({browser})=>console.log('Chromium version:',browser.version()));
const GOOD='def greet(name):\n    return f"你好，{name}！"\n';
async function edit(page,code){await page.locator('.CodeMirror').click();await page.keyboard.press('ControlOrMeta+a');await page.keyboard.insertText(code);}
async function navigate(page,route){await isolateBackend(page.context());await page.goto(BASE+route);await expect(page.locator('#app')).not.toBeEmpty();}
async function ready(page){await expect(page.locator('#network-status')).toContainText('离线资源已准备',{timeout:60000});}
async function noOverflow(page){const result=await page.evaluate(()=>({scroll:document.documentElement.scrollWidth,width:innerWidth}));expect(result.scroll,JSON.stringify(result)).toBeLessThanOrEqual(result.width+1);}

test('desktop: course → example/steps → quiz → wrong answer → correction → progress',async({page})=>{
 const errors=[];page.on('pageerror',error=>errors.push(error.message));await navigate(page,'#/learn');
 await page.locator('.layer-card .go-btn').first().click();await expect(page.locator('h1')).toContainText('第一层');
 const first=page.locator('.runcode').first();await first.locator('.run-btn').click();await expect(first.locator('.output')).toContainText('5',{timeout:60000});
 await first.locator('.step-btn').click();await expect(first.locator('.output')).toContainText('>>>');await expect(first.locator('.step-btn')).toBeEnabled();
 await page.locator('.sec-done-btn').first().click();for(const q of await page.locator('.quiz-q').all())await q.locator('.option').first().click();await expect(page.locator('#quiz-result')).toContainText('3/3');
 await page.locator('a[href="#/exercises/1"]').click();await page.locator('a.go-btn[href="#/exercise/1"]').click();await page.locator('#judge-btn').click();await expect(page.locator('#judge-out')).toContainText('错题本');
 await page.locator('#hint-btn').click();await expect(page.locator('#hints')).toContainText('提示 1');await page.locator('#sol-btn').click();await expect(page.locator('#solution')).toBeVisible();
 await edit(page,GOOD);await page.locator('#judge-btn').click();await expect(page.locator('#judge-out')).toContainText('全部用例通过');
 await page.locator('.nav-link[data-page="me"]').click();await expect(page.locator('#app')).toContainText('习题通过：1 / 67');await expect(page.locator('#app')).toContainText('错题本是空的');
 expect(errors).toEqual([]);await page.screenshot({path:'test-results/desktop-progress.png',fullPage:true});
});

test('editor, playground stop/retry, project downloads and local Q&A use real UI',async({page})=>{
 await navigate(page,'#/course/2');const box=page.locator('.runcode').first();await box.locator('.step-btn').click();await expect(box.locator('.step-btn')).toBeEnabled({timeout:60000});await expect(box.locator('.output')).not.toContainText('SyntaxError');
 await box.locator('.edit-btn').click();await expect(page.locator('h1')).toHaveText('在线运行场');
 await edit(page,'while True:\n    pass');await page.locator('#pg-whole').click();await expect(page.locator('#pg-stop')).toBeVisible();await page.locator('#pg-stop').click();await expect(page.locator('#repl-history')).toContainText('停止');
 await edit(page,'print(123)');await page.locator('#pg-whole').click();await expect(page.locator('#repl-history .output').last()).toHaveText('123',{timeout:60000});
 await page.locator('.CodeMirror').click();await page.keyboard.press('Escape');await page.keyboard.press('Tab');await expect(page.locator('#pg-run')).toBeFocused();
 await navigate(page,'#/project/2');const downloaded=page.waitForEvent('download');await page.locator('a[download][href$="scores.csv"]').click();const download=await downloaded;expect(fs.readFileSync(await download.path(),'utf8')).toContain('小明,80,90');await page.locator('.project-check input').first().check();await page.reload();await expect(page.locator('.project-check input').first()).toBeChecked();
 await page.locator('.nav-link[data-page="qa"]').click();await page.locator('#qa-input').fill('列表和元组有什么区别');await page.locator('#qa-send').click();await expect(page.locator('#qa-log')).toContainText('可增删改');
});

for(const width of [320,360,390,768,844])test(`mobile layout and touch at ${width}px`,async({browser})=>{
 const context=await browser.newContext({viewport:{width,height:width>=768?390:844},isMobile:true,hasTouch:true,deviceScaleFactor:2});const page=await context.newPage();
 try{for(const route of ['#/','#/learn','#/ai-settings','#/course/1','#/exercise/1','#/cheatsheet','#/cheatsheet/1_9','#/me','#/qa','#/errors','#/project/2']){await navigate(page,route);await noOverflow(page);}
 await navigate(page,'#/learn');for(const control of await page.locator('.nav-link:visible,.mode-btn').all()){const box=await control.boundingBox();expect(box.height).toBeGreaterThanOrEqual(44);}
 await page.locator('.layer-card .go-btn').first().tap();await expect(page.locator('h1')).toContainText('第一层');await page.locator('.sec-done-btn').first().tap();await expect(page.locator('.sec-done-btn').first()).toContainText('已学会');
 await page.locator('.nav-link[data-page="exercises"]').tap();await page.locator('a.go-btn[href="#/exercise/1"]').tap();await edit(page,GOOD);await page.locator('#judge-btn').tap();await expect(page.locator('#judge-out')).toContainText('全部用例通过',{timeout:60000});
 if(width===390)await page.screenshot({path:'test-results/mobile-exercise.png',fullPage:true});
 }finally{await context.close();}
});

test('native Chromium page zoom at 200% and 400% preserves layout and controls',async()=>{
 const profile=fs.mkdtempSync(path.join(os.tmpdir(),'python-site-zoom-'));const context=await chromium.launchPersistentContext(profile,{headless:true,channel:'chromium',viewport:{width:1280,height:800}});
 try{const settings=await context.newPage(),page=await context.newPage();await settings.goto('chrome://settings/appearance');
 for(const scale of [2,4]){await settings.locator('#zoomLevel').selectOption(String(scale));for(const route of ['#/','#/learn','#/ai-settings','#/course/1','#/exercise/1','#/me','#/cheatsheet']){await navigate(page,route);await expect.poll(()=>page.evaluate(()=>devicePixelRatio)).toBe(scale);expect(await page.evaluate(()=>innerWidth)).toBe(1280/scale);await noOverflow(page);if(route==='#/'){await page.locator('#qa-input').fill('return 和 print 的区别');await page.locator('#qa-send').click();await expect(page.locator('#search-exercises a[href="#/exercise/1"]')).toBeVisible();await noOverflow(page);}}}
 await navigate(page,'#/exercise/1');await edit(page,GOOD);await page.locator('#judge-btn').click();await expect(page.locator('#judge-out')).toContainText('全部用例通过',{timeout:60000});await page.bringToFront();await page.locator('#judge-out').scrollIntoViewIfNeeded();await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));const capture=await (await context.newCDPSession(page)).send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false});fs.writeFileSync('test-results/zoom-400.png',Buffer.from(capture.data,'base64'));console.log('Zoom screenshot bytes',Buffer.from(capture.data,'base64').length);
 }finally{await context.close();removeFixture(profile,'python-site-zoom-');}
});

test('browser process restart preserves progress, quiz, wrong list, drafts and project checklist; offline restart works',async()=>{
 const profile=fs.mkdtempSync(path.join(os.tmpdir(),'python-site-profile-'));let context;
 try{context=await chromium.launchPersistentContext(profile,{headless:true,viewport:{width:1280,height:800}});let page=await context.newPage();await navigate(page,'#/course/1');await ready(page);await page.locator('.sec-done-btn').first().click();for(const q of await page.locator('.quiz-q').all())await q.locator('.option').first().click();
 await navigate(page,'#/exercise/1');await edit(page,'def greet(name):\n    return "draft"');await page.locator('#judge-btn').click();await expect(page.locator('#judge-out')).toContainText('错题本',{timeout:60000});
 await navigate(page,'#/project/2');await edit(page,'# project draft survives restart');await page.locator('.project-check input').first().check();await navigate(page,'#/errors');await page.locator('[data-eid="1"] .option').first().click();await navigate(page,'#/playground');await edit(page,'print("saved across process restart")');await page.locator('.mode-btn[data-m="cheat"]').click();
 const before=await page.evaluate(()=>localStorage.getItem('pyxst.progress.v1'));await context.close();context=null;
 context=await chromium.launchPersistentContext(profile,{headless:true,viewport:{width:1280,height:800}});await context.setOffline(true);page=await context.newPage();await navigate(page,'#/exercise/1');await expect(page.locator('#network-status')).toContainText('当前离线');expect(await page.evaluate(()=>localStorage.getItem('pyxst.progress.v1'))).toBe(before);await expect(page.locator('.mode-btn[data-m="cheat"]')).toHaveAttribute('aria-pressed','true');
 await expect(page.locator('.CodeMirror')).toContainText('draft');await edit(page,GOOD);await page.locator('#judge-btn').click();await expect(page.locator('#judge-out')).toContainText('全部用例通过',{timeout:60000});
 await navigate(page,'#/playground');await expect(page.locator('.CodeMirror')).toContainText('saved across process restart');await page.locator('#pg-whole').click();await expect(page.locator('#repl-history .output').last()).toHaveText('saved across process restart');
 await page.screenshot({path:'test-results/offline-restart.png',fullPage:true});await navigate(page,'#/project/2');await expect(page.locator('.project-check input').first()).toBeChecked();await expect(page.locator('.CodeMirror')).toContainText('project draft survives restart');
 }finally{await context?.close();removeFixture(profile,'python-site-profile-');}
});

test('cold weak connection remains usable; blocked runtime gives recoverable failure',async({browser})=>{
 const context=await browser.newContext({serviceWorkers:'block'}),page=await context.newPage();const session=await context.newCDPSession(page);
 try{await session.send('Network.enable');await session.send('Network.emulateNetworkConditions',{offline:false,latency:300,downloadThroughput:256*1024,uploadThroughput:128*1024,connectionType:'cellular3g'});
 const start=Date.now();await navigate(page,'#/exercise/1');console.log('Cold weak network DOM ready ms',Date.now()-start);await edit(page,GOOD);await page.locator('#judge-btn').click();await expect(page.locator('#judge-out')).toContainText('加载',{timeout:15000});await expect(page.locator('#judge-out')).toContainText('全部用例通过',{timeout:60000});
 }finally{await context.close();}
 const failed=await browser.newContext({serviceWorkers:'block'}),p=await failed.newPage();
 try{await failed.route('**/libs/pyodide/**',route=>route.abort());await failed.route('https://cdn.jsdelivr.net/pyodide/**',route=>route.abort());await navigate(p,'#/exercise/1');await edit(p,GOOD);await p.locator('#judge-btn').click();await expect(p.locator('#judge-out')).toContainText('未完成');await expect(p.locator('#judge-btn')).toBeEnabled();await expect(p.locator('.CodeMirror')).toContainText('你好');await failed.unrouteAll();await p.locator('#judge-btn').click();await expect(p.locator('#judge-out')).toContainText('全部用例通过',{timeout:60000});
 }finally{await failed.close();}
});

test('complete offline cache can browse unseen routes, execute async and SQLite, and download materials',async({page,context})=>{
 await navigate(page,'#/');await ready(page);await context.setOffline(true);await page.reload();await expect(page.locator('#network-status')).toContainText('当前离线');
 for(const route of ['#/course/14','#/cheatsheet/12_2','#/errors','#/project/2']){await navigate(page,route);await expect(page.locator('h1')).toBeVisible();}
 await navigate(page,'#/course/14');await page.locator('.runcode .run-btn').first().click();await expect(page.locator('.runcode .output').first()).toContainText('丙 结束',{timeout:60000});
 await navigate(page,'#/course/20');const sqlite=page.locator('[id="section-20.3"] .runcode');await sqlite.locator('.run-btn').click();await expect(sqlite.locator('.run-btn')).toBeEnabled({timeout:60000});await expect(sqlite.locator('.output')).not.toHaveClass(/err/);
 await navigate(page,'#/project/2');const pending=page.waitForEvent('download');await page.locator('a[href$="scores.csv"]').click();expect((await pending).suggestedFilename()).toBe('scores.csv');
});

test('mobile compositor zoom renders at 2x and 4x',async({browser})=>{
 const c=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2});
 try{const p=await c.newPage();await navigate(p,'#/exercise/1');const session=await c.newCDPSession(p);
 for(const scale of [2,4]){await session.send('Emulation.setPageScaleFactor',{pageScaleFactor:scale});expect(await p.evaluate(()=>visualViewport.scale)).toBeCloseTo(scale);await expect(p.locator('#judge-btn')).toBeVisible();}
 await p.screenshot({path:'test-results/pinch-400.png'});
 }finally{await c.close();}
});
const curriculum=JSON.parse(require('node:child_process').execFileSync(process.execPath,['tools/export-data.cjs'],{cwd:path.resolve(__dirname,'..'),encoding:'utf8'}));
test('all 93 course examples complete through the actual browser Run buttons',async({page})=>{
 test.setTimeout(180000);
 for(const chapter of curriculum.course){await navigate(page,'#/course/'+chapter.id);await expect(page.locator('h1')).toContainText(chapter.title);for(const section of chapter.sections){const box=page.locator('[id="section-'+section.id+'"] .runcode');await box.locator('.run-btn').click();await expect(box.locator('.run-btn')).toBeEnabled({timeout:60000});await expect(box.locator('.output'),section.id).not.toHaveClass(/\berr\b/);}}
});
test('all 67 reference submissions pass through the actual browser editor and judge',async({page})=>{
 test.setTimeout(180000);
 for(const exercise of curriculum.exercises){await navigate(page,'#/exercise/'+exercise.id);await expect(page.locator('h1')).toContainText(exercise.title);await edit(page,exercise.solution);await page.locator('#judge-btn').click();await expect(page.locator('#judge-out'),exercise.title).toContainText('全部用例通过',{timeout:60000});}
});

test('progress backup downloads, resets and imports through real browser controls',async({page})=>{
 await navigate(page,'#/course/1');await page.locator('.sec-done-btn').first().click();await navigate(page,'#/exercise/1');await edit(page,GOOD);await page.locator('#judge-btn').click();await expect(page.locator('#judge-out')).toContainText('全部用例通过',{timeout:60000});
 await page.locator('.nav-link[data-page="me"]').click();const pending=page.waitForEvent('download');await page.locator('#export-progress').click();const backup=await pending,filename=await backup.path();const stored=JSON.parse(fs.readFileSync(filename,'utf8'));expect(stored.progress.sections['1-1.1']).toBe(true);
 page.on('dialog',dialog=>dialog.accept());await page.locator('#reset-btn').click();await expect(page.locator('#app')).toContainText('课程小节完成：0');await page.locator('#import-progress').setInputFiles(filename);await expect(page.locator('#backup-status')).toContainText('备份已恢复');await expect(page.locator('#app')).toContainText('习题通过：1');
 await page.locator('#import-progress').setInputFiles({name:'invalid.json',mimeType:'application/json',buffer:Buffer.from('{"sections":null}')});await expect(page.locator('#backup-status')).toContainText('导入失败');await expect(page.locator('#app')).toContainText('习题通过：1');
});

test('a downloaded upgrade switches consistently and existing tabs can restart Python offline',async({browser})=>{
 test.setTimeout(120000);
 const {createServer,publishedFiles}=require('../tools/serve-test.cjs');const source=path.resolve(__dirname,'..'),folder=fs.mkdtempSync(path.join(os.tmpdir(),'python-site-upgrade-'));const files=publishedFiles();
 for(const file of files){const target=path.join(folder,file);fs.mkdirSync(path.dirname(target),{recursive:true});fs.copyFileSync(path.join(source,file),target);}
 const server=createServer(folder,files);await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const base='http://127.0.0.1:'+server.address().port+'/python-learn-site/';const context=await browser.newContext();
 try{const old=await context.newPage();await old.goto(base+'#/playground');await ready(old);await edit(old,'print(11)');await old.locator('#pg-whole').click();await expect(old.locator('#repl-history .output').last()).toHaveText('11');
 for(const file of ['index.html','js/app.js','js/pyrunner.js','js/pyworker.js','offline-manifest.js']){const target=path.join(folder,file);fs.writeFileSync(target,fs.readFileSync(target,'utf8').replaceAll('?v='+RELEASE.slice(1),'?v=99.0').replace('release: "'+RELEASE+'"','release: "v99.0"').replace(/self.OFFLINE_VERSION="[^"\n]+"/,'self.OFFLINE_VERSION="upgrade-test"'));}
 await old.evaluate(async()=>{await (await navigator.serviceWorker.getRegistration()).update();});await expect(old.locator('#update-notice')).toBeVisible({timeout:60000});
 const updated=await context.newPage();await updated.goto(base+'#/playground');await expect(updated.locator('.site-meta')).toContainText(RELEASE);await expect(updated.locator('#apply-update')).toBeVisible();await updated.locator('#apply-update').click();await expect(updated.locator('.site-meta')).toContainText('v99.0');await ready(updated);
 await context.setOffline(true);const cdp=await context.newCDPSession(old);await cdp.send('Network.clearBrowserCache');await cdp.send('Network.setCacheDisabled',{cacheDisabled:true});
 await edit(old,'while True:\n    pass');await old.locator('#pg-whole').click();await old.locator('#pg-stop').click();await expect(old.locator('#pg-whole')).toBeEnabled();await edit(old,'print(22)');await old.locator('#pg-whole').click();await expect(old.locator('#repl-history .output').last()).toHaveText('22',{timeout:60000});
 await edit(updated,'print(33)');await updated.locator('#pg-whole').click();await expect(updated.locator('#repl-history .output').last()).toHaveText('33',{timeout:60000});
 }finally{await context.close();await new Promise(resolve=>server.close(resolve));removeFixture(folder,'python-site-upgrade-');}
});
