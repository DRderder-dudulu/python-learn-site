/* Shared execution core, used by the browser Worker and real-runtime tests. */
function createPythonEngine(loadRuntime) {
  let runtime, loading, repl;
  const helperCode = String.raw`
async def __site_asyncio_run(coro):
    import asyncio
    before = asyncio.all_tasks()
    try:
        return await coro
    finally:
        # Match asyncio.run's task cleanup without closing the browser loop.
        spawned = asyncio.all_tasks() - before
        for task in spawned:
            task.cancel()
        if spawned:
            await asyncio.gather(*spawned, return_exceptions=True)

def __site_split(source):
    import ast
    tree = ast.parse(source)
    lines = source.splitlines(keepends=True)
    chunks, start = [], 0
    for node in tree.body:
        chunks.append(''.join(lines[start:node.end_lineno]))
        start = node.end_lineno
    if start < len(lines) and chunks:
        chunks[-1] += ''.join(lines[start:])
    return chunks

def __site_browser_code(source):
    import ast
    tree = ast.parse(source)
    class BrowserEntry(ast.NodeTransformer):
        changed = False
        def visit_FunctionDef(self, node): return node
        def visit_AsyncFunctionDef(self, node): return node
        def visit_ClassDef(self, node): return node
        def visit_Lambda(self, node): return node
        def visit_Call(self, node):
            node = self.generic_visit(node)
            if (isinstance(node.func, ast.Attribute)
                and isinstance(node.func.value, ast.Name)
                and node.func.value.id == 'asyncio' and node.func.attr == 'run'
                and len(node.args) == 1 and not node.keywords):
                self.changed = True
                call = ast.Call(func=ast.Name(id='__site_asyncio_run', ctx=ast.Load()), args=node.args, keywords=[])
                return ast.copy_location(ast.Await(value=call), node)
            return node
    adapter = BrowserEntry()
    tree = adapter.visit(tree)
    return ast.unparse(ast.fix_missing_locations(tree)) if adapter.changed else source
`;
  async function ensure(onStatus) {
    if (runtime) return { version: runtime.version };
    if (!loading) loading = (async () => {
      const p = await loadRuntime(onStatus);
      p.runPython(helperCode);
      runtime = p;
      return { version: runtime.version };
    })().catch(e => { loading = null; runtime = null; throw e; });
    return loading;
  }
  const destroy = proxy => { if (proxy && typeof proxy.destroy === 'function') proxy.destroy(); };
  function namespace() {
    const ns = runtime.runPython("dict(__name__='__main__')");
    const entry = runtime.globals.get('__site_asyncio_run');
    try { ns.set('__site_asyncio_run', entry); } finally { destroy(entry); }
    return ns;
  }
  function transform(code) {
    const fn = runtime.globals.get('__site_browser_code');
    try { return fn(code); } finally { destroy(fn); }
  }
  async function execute(code, globals, echo = false, onStatus) {
    const out = [];
    let value, remaining = 100000, truncated = false;
    const collect = text => {
      if (remaining > 0) {
        const part = text.slice(0, remaining); out.push(part); remaining -= part.length + 1;
        if (part.length === text.length) return;
      }
      if (!truncated) { out.push('…输出已截断（最多显示 100000 字符）'); truncated = true; }
    };
    runtime.setStdout({ batched: collect });
    runtime.setStderr({ batched: collect });
    try {
      await runtime.loadPackagesFromImports(code, { messageCallback: message => onStatus?.(message) });
      value = await runtime.runPythonAsync(transform(code), { globals });
      let result = '';
      if (echo && value !== undefined) {
        const repr = runtime.globals.get('repr');
        try { result = String(repr(value)); } finally { destroy(repr); }
      }
      return { ok: true, output: out.join('\n'), result };
    } catch (e) {
      const message = e.message || String(e);
      const start = message.indexOf('Traceback (most recent call last)');
      return { ok: false, output: out.join('\n'), error: start >= 0 ? message.slice(start) : message };
    } finally { destroy(value); }
  }
  async function run(code, onStatus) {
    await ensure(onStatus);
    const ns = namespace();
    try { return await execute(code, ns, false, onStatus); } finally { destroy(ns); }
  }
  async function runStmt(code, onStatus) {
    await ensure(onStatus);
    if (!repl) repl = namespace();
    return execute(code, repl, true, onStatus);
  }
  async function clearSession() { destroy(repl); repl = null; }
  async function splitStatements(code) {
    await ensure();
    const fn = runtime.globals.get('__site_split');
    let proxy;
    try { proxy = fn(code); return proxy.toJs(); } finally { destroy(proxy); destroy(fn); }
  }
  async function runSteps(code, onStatus) {
    await ensure(onStatus);
    const chunks = await splitStatements(code), ns = namespace();
    let output = '';
    try {
      for (const chunk of chunks) {
        output += '>>> ' + chunk.trimEnd() + '\n';
        const r = await execute(chunk, ns, true, onStatus);
        output += [r.output, r.ok ? r.result : r.error].filter(Boolean).join('\n') + '\n\n';
        onStatus?.(output);
        if (!r.ok) return { ok: false, output, error: '' };
      }
      return { ok: true, output };
    } finally { destroy(ns); }
  }
  async function judge(code, tests, onStatus) {
    await ensure(onStatus);
    const ns = namespace();
    try {
      const r = await execute(code, ns, false, onStatus);
      if (!r.ok) return { ...r, results: [] };
      const results = [];
      for (const test of tests) {
        const result = await execute(test.expr, ns);
        results.push({ pass: result.ok, name: test.name, msg: result.error || '' });
      }
      return { ok: true, output: r.output, results };
    } finally { destroy(ns); }
  }
  return { ensure, run, runStmt, clearSession, splitStatements, runSteps, judge };
}
if (typeof module !== 'undefined') module.exports = createPythonEngine;
