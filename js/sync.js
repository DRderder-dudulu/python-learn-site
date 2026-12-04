/* Python 学习站 · 进度云同步（依赖 AUTH + Progress + BACKEND）
 * 策略：本地为主、字段级合并，绝不丢进度——
 *   sections/errors 并集；quiz 逐层取高分；exercises 通过优先；
 *   错题本并集后剔除已通过；项目勾选并集；代码草稿本地优先、云端补缺。
 * 登录后自动合并一轮；此后本机每次保存进度，防抖 2.5s 推送云端。 */
const SYNC = (() => {
  const TABLE = () => AUTH.SUPABASE_URL + "/rest/v1/user_progress";
  const LAST_KEY = "pyx.sync.last";
  const PUSH_DELAY = 2500;
  const RETRY_DELAY = 2000;
  const REQUEST_TIMEOUT = 15000;

  let timer = null;
  let job = null;
  let initialized = false;
  let applyingCloud = false;
  let revision = 0;
  let progressRevision = 0, uploadedProgressRevision = 0;
  let epoch = 0;
  let knownUserId = null;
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

  const current = task => task.epoch === epoch && AUTH.user()?.userId === task.userId;
  async function request(task, url, options, readJSON = false) {
    const controller = new AbortController();task.controller = controller;
    let abort;
    const cancelled = new Promise((resolve, reject) => { abort = () => reject(new Error("同步请求已中止")); controller.signal.addEventListener("abort", abort, { once: true }); });
    const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT);
    try {
      return await Promise.race([cancelled, (async () => {
        const response = await fetch(url, Object.assign({}, options, { signal: controller.signal }));
        checkResponse(response);
        return readJSON ? await response.json() : response;
      })()]);
    } catch (error) {
      if (typeof error.retryable === "boolean") throw error;
      throw Object.assign(new Error("同步网络请求失败"), { retryable: true });
    } finally { clearTimeout(timeout); controller.signal.removeEventListener("abort", abort); if (task.controller === controller) task.controller = null; }
  }
  function checkResponse(response) {
    if (!response.ok) throw Object.assign(new Error("同步请求失败"), { retryable: [408, 429].includes(response.status) || response.status >= 500, conflict: response.status === 409 });
  }
  function waitToRetry(task) {
    return new Promise(resolve => {
      const retryTimer = setTimeout(() => { task.cancelWait = null; resolve(true); }, RETRY_DELAY);
      task.cancelWait = () => { clearTimeout(retryTimer); task.cancelWait = null; resolve(false); };
    });
  }
  /* Retry the same operation once. Autosave uploads preserve explicit local removals. */
  async function run(task) {
    for (let attempt = 0; attempt < 2; attempt++) {
      if (!current(task)) return { ok: false, cancelled: true };
      try {
        emit("syncing", attempt ? "正在重试同步…" : "正在合并云端进度…");
        const headers = await AUTH.authHeaders();
        if (!headers || !current(task)) return { ok: false, cancelled: true };
        const hasCheckIns = typeof CheckIns !== "undefined";
        // Conditional writes prevent two devices from replacing the same cloud snapshot.
        for (let conflictAttempt = 0; conflictAttempt < 3; conflictAttempt++) {
          const rows = await request(task, TABLE() + "?user_id=eq." + encodeURIComponent(task.userId) + "&select=data,updated_at", { headers }, true);
          if (!current(task)) return { ok: false, cancelled: true };
          const row = rows && rows[0];
          if (row?.data && typeof row.data === "object") {
            const local = JSON.parse(Progress.exportData()).progress;
            applyingCloud = true;
            try {
              if (task.mode === "merge") Progress.importData(JSON.stringify({ format: "python-learn-site", version: 1, progress: merge(local, row.data) }));
              if (hasCheckIns) CheckIns.merge(task.userId, row.data.studyCheckIns);
            }
            finally { applyingCloud = false; }
          }
          const localProgressRevision = progressRevision;
          const hasProgressChanges = task.mode === "merge" || progressRevision > uploadedProgressRevision;
          const data = hasProgressChanges || !row ? JSON.parse(Progress.exportData()).progress : JSON.parse(JSON.stringify(row.data || {}));
          if (hasCheckIns) data.studyCheckIns = CheckIns.snapshot(task.userId);
          task.uploadRevision = revision;
          const previous = row?.updated_at;
          if (row && !Number.isFinite(Date.parse(previous))) throw Object.assign(new Error("云进度版本无效"), { retryable: false });
          const updatedAt = new Date(Math.max(Date.now(), row ? Date.parse(previous) + 1 : 0)).toISOString();
          const target = row ? TABLE() + "?user_id=eq." + encodeURIComponent(task.userId) + "&updated_at=eq." + encodeURIComponent(previous) : TABLE();
          let saved;
          try {
            saved = await request(task, target, {
              method: row ? "PATCH" : "POST", headers: Object.assign({}, headers, { Prefer: "return=representation" }),
              body: JSON.stringify({ user_id: task.userId, data, updated_at: updatedAt }),
            }, true);
          } catch (error) { if (!error.conflict || conflictAttempt === 2) throw error; continue; }
          if (!Array.isArray(saved) || saved.length !== 1) {
            if (Array.isArray(saved) && saved.length === 0 && conflictAttempt < 2) continue;
            throw Object.assign(new Error("云进度发生变化，请重新同步"), { retryable: false });
          }
          if (!current(task)) return { ok: false, cancelled: true };
          if (hasProgressChanges) uploadedProgressRevision = localProgressRevision;
          emit("ok", "已同步");
          return { ok: true };
        }
      } catch (error) {
        if (!current(task)) return { ok: false, cancelled: true };
        if (attempt === 0 && error.retryable) {
          emit("syncing", "同步暂未成功，2 秒后重试一次…");
          if (await waitToRetry(task)) continue;
          return { ok: false, cancelled: true };
        }
        emit("fail", "同步未完成，进度保留在本机；可点「立即同步」重试");
        return { ok: false };
      }
    }
  }
  function start(mode) {
    clearTimeout(timer); timer = null;
    const u = AUTH.user();
    if (!u) return Promise.resolve({ ok: false });
    if (job && current(job)) return mode === "merge" && job.mode === "push" ? job.promise.then(() => start(mode)) : job.promise;
    const task = { userId: u.userId, epoch, mode, startedRevision: revision, uploadRevision: revision, controller: null, cancelWait: null, promise: null };
    job = task;
    task.promise = Promise.resolve().then(() => run(task)).finally(() => {
      if (job === task) job = null;
      if (current(task) && revision > Math.max(task.startedRevision, task.uploadRevision)) schedule();
    });
    return task.promise;
  }
  function syncNow() { return start("merge"); }
  function schedule(delay) {
    if (!AUTH.user()) return;
    clearTimeout(timer);
    timer = setTimeout(() => { timer = null; start("push"); }, delay === undefined ? PUSH_DELAY : delay);
  }

  /* ---- 接线：登录态变化 + 本地每次保存 ---- */
  function init() {
    if (initialized) return;
    initialized = true;
    knownUserId = AUTH.user()?.userId || null;
    AUTH.onChange((u) => {
      const nextId = u?.userId || null;
      if (nextId === knownUserId) return; // Renewing a token is not a new login.
      knownUserId = nextId; epoch++;
      clearTimeout(timer); timer = null;
      if (job) { job.controller?.abort(); job.cancelWait?.(); }
      if (u) syncNow(); else emit("idle", "");
    });
    window.addEventListener("progress-storage", () => { if (!applyingCloud) { revision++; progressRevision++; schedule(); } });
    window.addEventListener("checkin-change", event => {
      if (!applyingCloud && event.detail?.reason !== "cloud" && event.detail?.userId === AUTH.user()?.userId) { revision++; schedule(); }
    });
    if (AUTH.user()) syncNow(); // 页面打开时已登录：后台静默拉一轮
  }

  return { init, syncNow, schedule, onStatus, lastSyncAt, status: () => lastStatus };
})();
