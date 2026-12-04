const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { JSDOM } = require('jsdom');
const ROOT = path.resolve(__dirname, '..');
const pages = new Set();
test.afterEach(() => { for (const dom of pages) dom.window.close(); pages.clear(); });
function page(hash = '#/', setup = () => {}) {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const dom = new JSDOM(html.replace(/<script[\s\S]*?<\/script>/g, ''), { url: 'https://example.test/python-learn-site/' + hash, runScripts: 'outside-only' });
  const w = dom.window;
  pages.add(dom);
  w.matchMedia = () => ({ matches: true, addEventListener() {}, removeEventListener() {} });
  w.scrollTo = () => {}; w.HTMLElement.prototype.scrollIntoView = () => {};
  w.requestIdleCallback = () => {}; w.confirm = () => true;
  vm.runInContext('const PyRunner = {ensure:async()=>{},stop:()=>{},run:async()=>({ok:true,output:"5"}),runSteps:async()=>({ok:true,output:"5"}),clearSession:async()=>{},runStmt:async()=>({ok:true,output:"",result:""}),judge:async()=>({ok:true,results:[{pass:true,name:"case"}]})};', dom.getInternalVMContext());
  setup(w);
  for (const [, file] of html.matchAll(/src="(js\/[^"?]+)/g)) {
    if (file !== 'js/pyrunner.js') vm.runInContext(fs.readFileSync(path.join(ROOT, file), 'utf8'), dom.getInternalVMContext());
  }
  const go = route => { w.location.hash = route; w.render(); };
  return { dom, w, doc: w.document, go };
}
const tick = () => new Promise(resolve => setImmediate(resolve));
test('exercise drafts survive navigation and restore the exact text', () => {
  const { dom, w, doc, go } = page('#/exercise/1');
  const editor = doc.getElementById('editor');
  editor.value = 'def greet(name):\n    return "draft"\n'; editor.dispatchEvent(new w.Event('input'));
  go('#/'); go('#/exercise/1');
  assert.equal(doc.getElementById('editor').value, 'def greet(name):\n    return "draft"\n'); dom.window.close();
});
test('judge infrastructure failures restore the button without marking an answer wrong', async () => {
  const { dom, w, doc } = page('#/exercise/1');
  w.eval('PyRunner.judge = async () => {throw new Error("网络失败 <img src=x>")};');
  doc.getElementById('judge-btn').click(); await tick();
  assert.equal(doc.getElementById('judge-btn').disabled, false);
  assert.match(doc.getElementById('judge-out').textContent, /网络失败/);
  assert.equal(doc.querySelector('#judge-out img'), null);
  assert.equal(w.eval('Progress.exerciseState(1)'), 'todo'); dom.window.close();
});
test('continue learning links to the first unfinished section and supports section deep links', () => {
  const { dom, w, doc, go } = page('#/learn');
  w.eval('Progress.markSection("1-1.1")'); w.render();
  assert.equal(doc.querySelector('.layer-card .go-btn').getAttribute('href'), '#/course/1/1.2');
  go('#/course/1/1.2'); assert.ok(doc.getElementById('section-1.2'));
  assert.ok([...doc.querySelectorAll('a')].some(a => a.getAttribute('href') === '#/exercises/1')); dom.window.close();
});
test('invalid content IDs show an explicit missing page', () => {
  const { dom, doc, go } = page('#/course/999');
  assert.match(doc.querySelector('h1').textContent, /不存在|找不到/);
  go('#/exercise/999'); assert.match(doc.querySelector('h1').textContent, /不存在|找不到/);
  go('#/cheatsheet/missing'); assert.match(doc.querySelector('h1').textContent, /不存在|找不到/); dom.window.close();
});
test('course exercise links filter the list and search announces empty results', () => {
  const { dom, w, doc, go } = page('#/exercises/2');
  assert.equal(doc.querySelector('a[href="#/exercise/1"]'), null);
  assert.ok(doc.querySelector('a[href^="#/exercise/"]'));
  go('#/cheatsheet'); const input = doc.getElementById('cs-filter');
  input.value = 'xyz_no_topic_998877'; input.dispatchEvent(new w.Event('input'));
  assert.match(doc.getElementById('cs-status').textContent, /没有|未找到/); dom.window.close();
});
test('fallback editor allows keyboard users to leave with Escape then Tab', () => {
  const { dom, w, doc } = page('#/exercise/1'); const ed = doc.getElementById('editor');
  ed.dispatchEvent(new w.KeyboardEvent('keydown', {key:'Escape', bubbles:true}));
  const event = new w.KeyboardEvent('keydown', {key:'Tab', bubbles:true, cancelable:true});
  ed.dispatchEvent(event); assert.equal(event.defaultPrevented, false); dom.window.close();
});
test('progress backup validates data before replacing current progress', () => {
  const { dom, w } = page();
  w.eval('Progress.markSection("1-1.1"); Progress.saveDraft("exercise-1", "hello")');
  const backup = w.eval('Progress.exportData()');
  assert.throws(() => w.eval('Progress.importData("{\\"sections\\":null}")'));
  assert.equal(w.eval('Progress.isSectionDone("1-1.1")'), true);
  w.eval('Progress.toggleSection("1-1.1")'); w.eval('Progress.importData(' + JSON.stringify(backup) + ')');
  assert.equal(w.eval('Progress.isSectionDone("1-1.1")'), true);
  assert.equal(w.eval('Progress.getDraft("exercise-1")'), 'hello'); dom.window.close();
});
test('projects have a real learning page and persistent acceptance checklist', () => {
  const { dom, w, doc, go } = page('#/project/2');
  assert.match(doc.querySelector('h1').textContent, /成绩分析器/);
  assert.ok(doc.querySelector('a[download]'));
  const check = doc.querySelector('.project-check input'); check.click();
  go('#/'); go('#/project/2');
  assert.equal(doc.querySelector('.project-check input').checked, true); dom.window.close();
});
test('storage denial leaves navigation usable and shows a backup warning', () => {
  const { dom, w, doc } = page('#/learn', w => {
    w.Storage.prototype.setItem = () => { throw new Error('denied'); };
  });
  w.eval('Progress.markSection("1-1.1")');
  assert.equal(doc.getElementById('storage-notice').hidden, false);
  assert.match(doc.getElementById('storage-notice').textContent, /保存失败/);
  assert.ok(doc.querySelector('.layer-card')); dom.window.close();
});
test('old progress survives migration and drafts survive a full page reload', () => {
  const old = {sections:{'1-1.1':true},quiz:{'1':2},exercises:{'1':'passed'},errors:{},wrong:[],projChecks:{}};
  const first = page('#/exercise/1', w => w.localStorage.setItem('pyxst.progress.v1', JSON.stringify(old)));
  const ed = first.doc.getElementById('editor'); ed.value = 'print("saved")'; ed.dispatchEvent(new first.w.Event('input'));
  const stored = first.w.localStorage.getItem('pyxst.progress.v1'); first.dom.window.close();
  const second = page('#/exercise/1', w => w.localStorage.setItem('pyxst.progress.v1', stored));
  assert.equal(second.doc.getElementById('editor').value, 'print("saved")');
  assert.equal(second.w.eval('Progress.isSectionDone("1-1.1")'), true);
  assert.equal(second.w.eval('Progress.exerciseState(1)'), 'passed'); second.dom.window.close();
});
test('long drafts never make previously saved progress disappear on reload or import', () => {
  const first = page();
  first.w.eval('Progress.markSection("1-1.1"); Progress.saveDraft("playground", "x".repeat(2100000))');
  const stored = first.w.localStorage.getItem('pyxst.progress.v1');
  const backup = first.w.eval('Progress.exportData()'); first.dom.window.close();
  const second = page('#/', w => w.localStorage.setItem('pyxst.progress.v1', stored));
  assert.equal(second.w.eval('Progress.isSectionDone("1-1.1")'), true);
  assert.equal(second.w.eval('Progress.getDraft("playground").length'), 2100000);
  second.w.eval('Progress.importData(' + JSON.stringify(backup) + ')');
  assert.equal(second.w.eval('Progress.getDraft("playground").length'), 2100000); second.dom.window.close();
});
test('wrong submissions enter the notebook and passing again removes them', async () => {
  const { dom, w, doc } = page('#/exercise/1');
  w.eval('PyRunner.judge=async()=>({ok:true,results:[{pass:false,name:"边界",msg:"wrong"}]})');
  doc.getElementById('judge-btn').click(); await tick();
  assert.equal(w.eval('Progress.wrongList().includes(1)'), true);
  w.eval('PyRunner.judge=async()=>({ok:true,results:[{pass:true,name:"边界"}]})');
  doc.getElementById('judge-btn').click(); await tick();
  assert.equal(w.eval('Progress.wrongList().includes(1)'), false);
  assert.equal(w.eval('Progress.exerciseState(1)'), 'passed'); dom.window.close();
});
test('quiz answers have textual feedback and retry preserves best score', () => {
  const { dom, w, doc } = page('#/course/1');
  const answers = w.eval('COURSE[0].quiz.map(q=>q.answer)');
  answers.forEach((answer, index) => doc.querySelectorAll('.quiz-q')[index].querySelectorAll('.option')[answer].click());
  assert.equal(w.eval('Progress.getQuizScore(1)'), 3);
  assert.match(doc.querySelector('.option.correct').textContent, /正确答案/);
  doc.getElementById('quiz-retry').click();
  assert.equal(doc.querySelector('.option').disabled, false);
  assert.equal(w.eval('Progress.getQuizScore(1)'), 3); dom.window.close();
});
test('comparison questions receive a direct answer and section links', async () => {
  const { dom, w, doc } = page('#/qa');
  const input = doc.getElementById('qa-input'); input.value = '列表和元组有什么区别';
  doc.getElementById('qa-send').click(); await tick();
  assert.match(doc.getElementById('qa-log').textContent, /可增删改/);
  assert.ok(doc.querySelector('a[href="#/course/3/3.2"]')); dom.window.close();
});
