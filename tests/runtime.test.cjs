const { test, before } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const ROOT = path.resolve(__dirname, '..');
let runner, data, p;
before(async () => {
  require('../libs/pyodide/pyodide.js');
  p = await globalThis.loadPyodide({ indexURL: path.join(ROOT, 'libs/pyodide/') });
  const engineFile = path.join(ROOT, 'js/pyengine.js');
  if (fs.existsSync(engineFile)) {
    runner = require(engineFile)(async () => p);
  } else {
    const context = vm.createContext({ document: { createElement: () => ({}), head: { appendChild: s => s.onload() } }, globalThis: { loadPyodide: async () => p } });
    vm.runInContext(fs.readFileSync(path.join(ROOT, 'js/pyrunner.js'), 'utf8'), context);
    runner = vm.runInContext('PyRunner', context);
  }
  const context = vm.createContext({});
  const files = [...fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').matchAll(/src="(js\/[^"?]+)/g)].map(m => m[1]);
  for (const f of files.filter(f => /data-|course-|cheat-/.test(f))) vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), context);
  data = vm.runInContext('({COURSE,EXERCISES,CHEATSHEET_ALL,ERRORS})', context);
});
test('correct and incorrect submissions return results instead of throwing', async () => {
  const tests = [{ name: 'greet', expr: 'assert greet("小明") == "你好，小明！"' }];
  const good = await runner.judge('def greet(name):\n    return f"你好，{name}！"', tests);
  assert.equal(good.ok, true); assert.equal(good.results[0].pass, true);
  const bad = await runner.judge('def greet(name):\n    return None', tests);
  assert.equal(bad.results[0].pass, false);
});
test('every shipped reference answer passes through the real judge', async () => {
  for (const ex of data.EXERCISES) {
    const r = await runner.judge(ex.solution, ex.tests);
    assert.equal(r.ok, true, ex.title + ': ' + r.error);
    assert.ok(r.results.length > 0 && r.results.every(t => t.pass), ex.title);
  }
});
test('whole runs cannot leak names into the REPL or the next submission', async () => {
  await runner.run('audit_secret = 123');
  const next = await runner.run('print(audit_secret)');
  assert.equal(next.ok, false);
  assert.match(next.error, /NameError/);
  await runner.clearSession();
  await runner.runStmt('session_value = 7');
  assert.equal((await runner.runStmt('session_value + 1')).result, '8');
  assert.equal((await runner.run('print(session_value)')).ok, false);
  await runner.clearSession();
  assert.equal((await runner.runStmt('session_value')).ok, false);
});
test('AST splitting preserves strings, branches, decorators and multiline expressions', async () => {
  for (const layer of data.COURSE) for (const sec of layer.sections) {
    const parts = await runner.splitStatements(sec.code);
    for (const part of parts) {
      p.globals.set('__audit_source', part);
      assert.doesNotThrow(() => p.runPython('compile(__audit_source, "<split>", "exec")'), sec.id);
    }
  }
});
test('all 93 course examples run in the shipped browser Python engine', async () => {
  for (const layer of data.COURSE) for (const sec of layer.sections) {
    const r = await runner.run(sec.code);
    assert.equal(r.ok, true, sec.id + ': ' + r.error);
  }
});
test('stepping the complete course examples retains the same valid control flow', async () => {
  for (const layer of data.COURSE) for (const sec of layer.sections) {
    const r = await runner.runSteps(sec.code);
    assert.equal(r.ok, true, sec.id + ': ' + r.output);
  }
});
test('large printed output is bounded so it cannot fill page memory', async () => {
  const r = await runner.run('print("x" * 200000)');
  assert.equal(r.ok, true);
  assert.ok(r.output.length < 101000);
  assert.match(r.output, /截断/);
});
test('runnable reference topics execute and step through the real engine', async () => {
  for (const topic of data.CHEATSHEET_ALL.filter(topic => topic.code)) {
    const whole = await runner.run(topic.code);
    assert.equal(whole.ok, true, topic.id + ': ' + whole.error);
    const stepped = await runner.runSteps(topic.code);
    assert.equal(stepped.ok, true, topic.id + ': ' + stepped.output);
  }
});
test('async entry points clean up background tasks before the next run starts', async () => {
  const first = await runner.run('import asyncio\nasync def background():\n    for _ in range(5):\n        await asyncio.sleep(.02)\n        print("previous-run-output")\nasync def main():\n    asyncio.create_task(background())\nasyncio.run(main())');
  assert.equal(first.ok, true);
  const second = await runner.run('import asyncio\nawait asyncio.sleep(.15)\nprint("new-run-output")');
  assert.equal(second.output, 'new-run-output');
});
test('each course chapter has exercises and every section has an error diagnosis', () => {
  for (const layer of data.COURSE) {
    assert.ok(data.EXERCISES.some(ex => ex.layer === layer.id), layer.title);
    for (const sec of layer.sections) assert.ok(data.ERRORS.some(error => error.sec === sec.id), sec.id);
  }
});
