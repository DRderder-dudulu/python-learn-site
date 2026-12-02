// Adapt browser transport and local asset URLs to Node worker_threads. The
// production Worker and execution engine are evaluated without replacing them.
const { parentPort } = require('node:worker_threads');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const ROOT = path.resolve(__dirname, '..');
globalThis.self = globalThis;
self.location = { href: 'https://example.test/python-learn-site/js/pyworker.js' };
self.postMessage = data => parentPort.postMessage(data);
globalThis.importScripts = url => {
  if (url.includes('pyodide.js')) {
    require(path.join(ROOT, 'libs/pyodide/pyodide.js'));
    const original = globalThis.loadPyodide;
    globalThis.loadPyodide = () => original({ indexURL: path.join(ROOT, 'libs/pyodide/') });
  } else vm.runInThisContext(fs.readFileSync(path.join(ROOT, 'js', url.split('?')[0]), 'utf8'));
};
vm.runInThisContext(fs.readFileSync(path.join(ROOT, 'js/pyworker.js'), 'utf8'));
parentPort.on('message', data => self.onmessage({ data }));
