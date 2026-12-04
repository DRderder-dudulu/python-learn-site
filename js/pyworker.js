importScripts('pyengine.js?v=3.2.1');
const engine = createPythonEngine(async status => {
  const local = new URL('../libs/pyodide/', self.location.href).href;
  const cdn = 'https://cdn.jsdelivr.net/pyodide/v0.26.4/full/';
  for (const base of [local, cdn]) {
    try {
      status?.(base === local ? '正在加载 Python 环境，首次可能需要一些时间…' : '正在从备用地址加载 Python 环境…');
      importScripts(base + 'pyodide.js');
      return await loadPyodide({ indexURL: base });
    } catch (error) { if (base === cdn) throw error; }
  }
});
self.onmessage = async ({ data: { id, method, args } }) => {
  try {
    if (!Object.hasOwn(engine, method)) throw new Error('不支持的运行操作');
    const status = text => self.postMessage({ id, status: text });
    const result = await engine[method](...args, status);
    self.postMessage({ id, result });
  } catch (error) { self.postMessage({ id, error: error.message || String(error) }); }
};
