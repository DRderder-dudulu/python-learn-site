/* Python 学习站 · 进度云同步（依赖 AUTH + Progress + BACKEND）
 * 策略：本地为主、字段级合并，绝不丢进度——
 *   sections/errors 并集；quiz 逐层取高分；exercises 通过优先；
 *   错题本并集后剔除已通过；项目勾选并集；代码草稿本地优先、云端补缺。
 * 登录后自动合并一轮；此后本机每次保存进度，防抖 2.5s 推送云端。 */
const SYNC = (() => {
  const TABLE = () => AUTH.SUPABASE_URL + "/rest/v1/user_progress";
  const LAST_KEY = "pyx.sync.last";
  const PUSH_DELAY = 2500;

  let timer = null;
  let pushing = false;
  let pending = false;
  let lastStatus = { state: "idle", at: 0, message: "" };
  const listeners = [];

  function emit(state, message) {
    lastStatus = { state, at: Date.now(), message: message || "" };
    if (state === "ok") { try { localStorage.setItem(LAST_KEY, String(lastStatus.at)); } catch (e) { /* 忽略 */ } }
    listeners.forEach((cb) => { try { cb(lastStatus); } catch (e) { /* 忽略 */ } });
  }
  const onStatus = (cb) => { listeners.push(cb); cb(lastStatus); };
  const lastSyncAt = () => {
    try { return +(localStorage.getItem(LAST_KEY) || 0); } catch (e) { return 0; }
  };

  /* ---- 字段级合并 ---- */
  function merge(local, cloud) {
    const out = JSON.parse(JSON.stringify(local));
    for (const key of ["sections", "errors"]) {
      out[key] = Object.assign({}, cloud[key] || {}, local[key] || {});
    }
    out.quiz = Object.assign({}, cloud.quiz || {});
    for (const [k, v] of Object.entries(local.quiz || {})) out.quiz[k] = Math.max(out.quiz[k] || 0, v);
    out.exercises = Object.assign({}, cloud.exercises || {});
    for (const [k, v] of Object.entries(local.exercises || {})) {
      if (v === "passed" || !out.exercises[k]) out.exercises[k] = v;
    }
    const wrongSet = new Set([...(cloud.wrong || []), ...(local.wrong || [])]);
    out.wrong = [...wrongSet].filter((id) => out.exercises[String(id)] !== "passed");
    out.projChecks = Object.assign({}, cloud.projChecks || {});
    for (const [k, arr] of Object.entries(local.projChecks || {})) {
      out.projChecks[k] = [...new Set([...(out.projChecks[k] || []), ...arr])];
    }
    out.drafts = Object.assign({}, cloud.drafts || {}, local.drafts || {}); // 冲突取本地（当前设备最近编辑）
    return out;
  }

  /* ---- 拉取云端 ---- */
  async function pull(headers, userId) {
    const r = await fetch(TABLE() + "?user_id=eq." + encodeURIComponent(userId) + "&select=data,updated_at", { headers });
    if (!r.ok) throw new Error("pull " + r.status);
    const rows = await r.json();
    return rows && rows[0] ? rows[0] : null;
  }

  /* ---- 推送本地（整包 upsert） ---- */
  async function push() {
    if (pushing) { pending = true; return; }
    const headers = await AUTH.authHeaders();
    const u = AUTH.user();
    if (!headers || !u) return;
    pushing = true;
    emit("syncing", "正在同步…");
    try {
      const data = JSON.parse(Progress.exportData()).progress;
      const r = await fetch(TABLE(), {
        method: "POST",
        headers: Object.assign(headers, { Prefer: "resolution=merge-duplicates" }),
        body: JSON.stringify({ user_id: u.userId, data, updated_at: new Date().toISOString() }),
      });
      if (!r.ok) throw new Error("push " + r.status);
      emit("ok", "已同步");
    } catch (e) {
      emit("fail", "同步失败，有改动时会自动重试");
    } finally {
      pushing = false;
      if (pending) { pending = false; schedule(0); }
    }
  }

  function schedule(delay) {
    if (!AUTH.user()) return;
    clearTimeout(timer);
    timer = setTimeout(push, delay === undefined ? PUSH_DELAY : delay);
  }

  /* ---- 登录后：拉取 → 合并 → 写回本地 → 推回云端 ---- */
  async function syncNow() {
    const headers = await AUTH.authHeaders();
    const u = AUTH.user();
    if (!headers || !u) return { ok: false };
    emit("syncing", "正在合并云端进度…");
    try {
      const row = await pull(headers, u.userId);
      const local = JSON.parse(Progress.exportData()).progress;
      if (row && row.data && typeof row.data === "object") {
        const merged = merge(local, row.data);
        Progress.importData(JSON.stringify({ format: "python-learn-site", version: 1, progress: merged }));
      }
      await push();
      return { ok: true };
    } catch (e) {
      emit("fail", "同步失败，稍后会自动重试");
      return { ok: false };
    }
  }

  /* ---- 接线：登录态变化 + 本地每次保存 ---- */
  function init() {
    AUTH.onChange((u) => { if (u) syncNow(); else emit("idle", ""); });
    window.addEventListener("progress-storage", () => schedule());
    if (AUTH.user()) syncNow(); // 页面打开时已登录：后台静默拉一轮
  }

  return { init, syncNow, schedule, onStatus, lastSyncAt };
})();
