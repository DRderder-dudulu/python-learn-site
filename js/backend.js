/* Python 学习站 · 后端客户端（Supabase）
 * 部署时填入两个常量即可启用：意见箱 / 云知识库 / 站内 AI / 管理端。
 * SUPABASE_ANON_KEY 是 publishable anon key（sb_publishable_...），可公开：
 * 所有越权操作都被数据库 RLS 拦截，管理操作由 Edge Function 校验密码。
 * 未配置时 ready() = false，各页面自动降级为纯前端行为。 */
const BACKEND = (() => {
  const SUPABASE_URL = "https://bbcywajpkwpegwoksofm.supabase.co";
  const SUPABASE_ANON_KEY = "sb_publishable_g1dD4JbO8i-hOqEP7Tatrg_H1FloyTc";
  const FN = () => SUPABASE_URL + "/functions/v1/pyx-admin";
  const ready = () => !!(SUPABASE_URL && SUPABASE_ANON_KEY);
  const H = () => ({
    "Content-Type": "application/json",
    apikey: SUPABASE_ANON_KEY,
    Authorization: "Bearer " + SUPABASE_ANON_KEY,
  });
  async function requestJSON(url, options, { signal, timeout = 15000 } = {}) {
    const controller = new AbortController();
    let abort, timedOut = false;
    const cancel = () => controller.abort();
    const cancelled = new Promise((resolve, reject) => {
      abort = () => reject(new Error("请求已取消"));
      controller.signal.addEventListener("abort", abort, { once: true });
    });
    const timer = setTimeout(() => { timedOut = true; cancel(); }, timeout);
    if (signal?.aborted) cancel(); else signal?.addEventListener("abort", cancel, { once: true });
    try {
      return await Promise.race([cancelled, (async () => {
        if (controller.signal.aborted) throw new Error("请求已取消");
        const response = await fetch(url, Object.assign({}, options, { signal: controller.signal }));
        const text = await response.text();
        if (text.length > 4000000) throw new Error("接口返回内容过长");
        return { status: response.status, ok: response.ok, data: text ? JSON.parse(text) : null };
      })()]);
    } catch (error) {
      throw Object.assign(new Error(timedOut ? "请求超时，请稍后重试" : signal?.aborted ? "请求已取消" : "服务连接失败，请稍后重试"), { code: timedOut ? "timeout" : signal?.aborted ? "cancelled" : error?.name === "SyntaxError" ? "invalid_response" : "network" });
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener("abort", cancel);
      controller.signal.removeEventListener("abort", abort);
    }
  }

  async function rest(path, method = "GET", body) {
    const r = await requestJSON(SUPABASE_URL + "/rest/v1/" + path, {
      method, headers: H(),
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (!r.ok) {
      const limited = r.status === 429 || String(r.data?.message || "").includes("rate_limited");
      throw Object.assign(new Error(limited ? "rate_limited" : "rest " + r.status), { status: r.status });
    }
    return r.data;
  }

  async function call(payload, options) {
    const r = await requestJSON(FN(), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }, options);
    return { status: r.status, data: r.data || {} };
  }

  /* ---- 意见箱（匿名直插直读，RLS 已禁改删） ---- */
  const fbSubmit = (text) =>
    rest("feedback", "POST", { text: String(text).slice(0, 1000), device: (navigator.userAgent || "").slice(0, 80) });
  const fbList = () =>
    rest("feedback?select=id,text,reply,replied_at,created_at&order=created_at.desc&limit=100");

  /* ---- 提问记录（fire & forget，失败静默，不影响问答主流程） ---- */
  function qaLog(question, source) {
    if (!ready()) return;
    rest("qa_logs", "POST", { question: String(question).slice(0, 500), source }).catch(() => {});
  }

  /* ---- 云知识库（匿名只读） ---- */
  const kbList = () => rest("kb_items?select=id,title,cat,tags,kind,body,ts&order=ts.desc&limit=500");

  /* ---- 站内 AI（函数中转，key 不出后端） ---- */
  const llmAsk = (question, ctx, { signal } = {}) => call({ action: "llm_ask", question, ctx }, { signal, timeout: 45000 });

  /* ---- 管理端（密码只存 sessionStorage，关标签页即失效） ---- */
  const admin = (action, extra, pass) => call(Object.assign({ action, pass }, extra || {}));
  function getPass() { try { return sessionStorage.getItem("pyx.admin.pass") || ""; } catch { return ""; } }
  function setPass(p) { try { sessionStorage.setItem("pyx.admin.pass", p); } catch { /* 忽略 */ } }

  return { ready, fbSubmit, fbList, qaLog, kbList, llmAsk, admin, getPass, setPass };
})();
