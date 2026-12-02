const { test } = require('node:test');
const assert = require('node:assert/strict');
const { Worker } = require('node:worker_threads');
const vm = require('node:vm'), fs = require('node:fs'), path = require('node:path');
function facade() {
  class BrowserWorker {
    constructor() {
      this.node = new Worker(path.join(__dirname, 'node-worker.cjs'));
      this.node.on('message', data => this.onmessage?.({ data }));
      this.node.on('error', error => this.onerror?.(error));
    }
    postMessage(data) { this.node.postMessage(data); }
    terminate() { this.node.terminate(); }
  }
  const c = vm.createContext({ URL, Worker: BrowserWorker,
    document: { currentScript: { src: 'https://example.test/python-learn-site/js/pyrunner.js' } },
    setTimeout: (fn, ms) => setTimeout(fn, ms === 15000 ? 250 : ms), clearTimeout });
  vm.runInContext(fs.readFileSync(path.join(__dirname, '../js/pyrunner.js'), 'utf8'), c);
  return vm.runInContext('PyRunner', c);
}
test('browser facade sends judge and step operations through the actual Worker', async () => {
  const runner = facade();
  try {
    const r = await runner.judge('def f(x):\n    return x+1', [{name:'addition',expr:'assert f(2)==3'}]);
    assert.equal(r.results[0].pass, true);
    const steps = await runner.runSteps('x=1\nif x:\n    print("yes")\nelse:\n    print("no")');
    assert.equal(steps.ok, true); assert.match(steps.output, /yes/);
  } finally { runner.stop(); }
});
test('a real infinite Python loop times out and a new runtime can execute afterwards', async () => {
  const runner = facade();
  try {
    await runner.ensure();
    await assert.rejects(runner.run('while True:\n    pass'), /15 秒/);
    assert.equal((await runner.run('print(7)')).output, '7');
  } finally { runner.stop(); }
});
test('manual stop rejects in-flight work and preserves ability to retry', async () => {
  const runner = facade();
  try {
    await runner.ensure();
    const job = runner.run('while True:\n    pass');
    const rejected = assert.rejects(job, /停止/);
    await new Promise(resolve => setImmediate(resolve));
    runner.stop(); await rejected;
    assert.equal((await runner.run('print(9)')).output, '9');
  } finally { runner.stop(); }
});
test('a learner joining background warmup receives the current loading status',async()=>{
 const runner=facade();try{const warmup=runner.ensure();const messages=[];await runner.ensure(message=>messages.push(message));await warmup;assert.ok(messages.some(message=>message.includes('加载 Python')));}finally{runner.stop();}
});
