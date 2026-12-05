/* User Python runs in a Worker, so infinite loops can be stopped safely. */
const PyRunner = (() => {
  const scriptURL = document.currentScript?.src || new URL('js/pyrunner.js', location.href).href;
  let worker, pending, ready, sequence = 0;
  let loading = false, lastLoadStatus = "";
  const loadListeners = new Set();
  function stop(reason = '运行已停止；运行场会话已重置，草稿仍保留。') {
    if (worker) worker.terminate();
    worker = null; ready = null; loading = false; lastLoadStatus = ""; loadListeners.clear();
    if (pending) {
      clearTimeout(pending.timer);
      pending.reject(new Error(reason)); pending = null;
    }
  }
  function rpc(method, args, onStatus, timeout = 15000) {
    if (pending) return Promise.reject(new Error('另一个程序正在运行，请等待或先停止它。'));
    if (!worker) {
      if (typeof Worker === 'undefined') return Promise.reject(new Error('当前浏览器不支持独立运行环境，请使用新版浏览器并通过 HTTP/HTTPS 打开网站。'));
      worker = new Worker(new URL('pyworker.js?v=3.3.1', scriptURL));
      worker.onmessage = ({ data }) => {
        if (!pending || data.id !== pending.id) return;
        if (data.status !== undefined) { pending.onStatus?.(data.status); return; }
        const job = pending; pending = null; clearTimeout(job.timer);
        if (data.error) job.reject(new Error(data.error)); else job.resolve(data.result);
      };
      worker.onerror = () => stop('Python 环境加载失败，请检查网络后重试。');
    }
    return new Promise((resolve, reject) => {
      const id = ++sequence;
      pending = { id, resolve, reject, onStatus,
        timer: setTimeout(() => stop(method === 'ensure' ? '环境加载超时，请检查网络后重试。' : '运行超过 15 秒，已自动停止；请检查循环或减少数据量。'), timeout) };
      worker.postMessage({ id, method, args });
    });
  }
  function ensure(onStatus) {
    if (!ready) {
      loading = true;
      const attempt = rpc('ensure', [], text => {
        lastLoadStatus = text;
        for (const listener of loadListeners) listener(text);
      }, 60000).catch(error => {
        if (ready === attempt) stop(error.message);
        throw error;
      }).finally(() => {
        if (ready === attempt) { loading = false; loadListeners.clear(); }
      });
      ready = attempt;
    }
    if (onStatus && loading) {
      loadListeners.add(onStatus);
      if (lastLoadStatus) onStatus(lastLoadStatus);
    }
    return ready;
  }
  async function call(method, args, onStatus) {
    await ensure(onStatus);
    return rpc(method, args, onStatus);
  }
  return {
    ensure, stop,
    run: (code, status) => call('run', [code], status),
    runStmt: (code, status) => call('runStmt', [code], status),
    runSteps: (code, status) => call('runSteps', [code], status),
    splitStatements: code => call('splitStatements', [code]),
    clearSession: () => call('clearSession', []),
    judge: (code, tests, status) => call('judge', [code, tests], status),
  };
})();
