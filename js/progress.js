/* ===== 学习进度：localStorage 持久化（无需账号、无需后端） =====
 * 数据结构：
 * {
 *   sections: { "1-1": true },          // 已完成的课程小节
 *   quiz:     { "1": 3 },               // 每层测验最好成绩（答对题数）
 *   exercises:{ "3": "passed"|"failed" },// 习题状态
 *   errors:   { "2": true },            // 报错博物馆已答对
 *   wrong:    [3, 5],                   // 错题本（习题 id）
 *   projChecks: { "1": [0, 2] }         // 项目自测清单勾选
 * }
 */
const Progress = (() => {
  const KEY = "pyxst.progress.v1";
  const blank = () => ({ sections: {}, quiz: {}, exercises: {}, errors: {}, wrong: [], projChecks: {}, drafts: {} });
  let storageError = "";
  let cache = load();

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      return raw ? validate(Object.assign(blank(), JSON.parse(raw))) : blank();
    } catch {
      storageError = "无法读取本机存储。当前进度可能无法保存，请导出备份。";
      return blank();
    }
  }
  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(cache));
      storageError = "";
      notify();
      return true;
    } catch {
      storageError = "保存失败：本机存储被禁用或空间已满。进度和草稿暂存于本页，请立即导出备份。";
      notify();
      return false;
    }
  }

  function notify() {
    if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("progress-storage"));
  }
  function validate(input) {
    if (!input || typeof input !== "object" || Array.isArray(input)) throw new Error("备份格式不正确");
    const data = blank();
    const object = value => value && typeof value === "object" && !Array.isArray(value);
    for (const key of ["sections", "quiz", "exercises", "errors", "projChecks", "drafts"]) {
      const value = input[key];
      if (!object(value)) throw new Error("备份字段不正确：" + key);
      for (const [id, v] of Object.entries(value)) {
        if (["__proto__", "constructor", "prototype"].includes(id)) throw new Error("无效的备份键");
        const valid = key === "quiz" ? Number.isInteger(v) && v >= 0 && v <= 1000
          : key === "exercises" ? ["passed", "failed"].includes(v)
          : key === "drafts" ? typeof v === "string"
          : key === "projChecks" ? Array.isArray(v) && v.every(n => Number.isInteger(n) && n >= 0)
          : v === true;
        if (!valid) throw new Error("备份内容不正确：" + key);
        data[key][id] = v;
      }
    }
    if (!Array.isArray(input.wrong) || !input.wrong.every(n => Number.isInteger(n) && n > 0)) throw new Error("错题列表格式不正确");
    data.wrong = [...new Set(input.wrong)];
    return data;
  }
  function saveDraft(id, code) { cache.drafts[id] = code; return save(); }
  function getDraft(id) { return cache.drafts[id]; }
  function exportData() { return JSON.stringify({ format: "python-learn-site", version: 1, progress: cache }, null, 2); }
  function importData(text) {
    if (typeof text !== "string" || text.length > 20000000) throw new Error("备份文件过大或格式不正确");
    const input = JSON.parse(text);
    if (input.format !== "python-learn-site" || input.version !== 1) throw new Error("请选择本站导出的进度备份");
    const next = validate(Object.assign(blank(), input.progress));
    if (!input.progress || !input.progress.sections || !input.progress.exercises) throw new Error("备份缺少进度字段");
    cache = next;
    return save();
  }
  const preferences = {};
  function getPreference(key, fallback) {
    if (key in preferences) return preferences[key];
    try { return localStorage.getItem(key) || fallback; } catch { return fallback; }
  }
  function setPreference(key, value) {
    preferences[key] = value;
    try { localStorage.setItem(key, value); } catch {
      storageError = "无法保存浏览器偏好；当前设置仅在本页有效。"; notify();
    }
  }

  /* ---- 课程小节 ---- */
  function markSection(secId) { cache.sections[secId] = true; save(); }
  function toggleSection(secId) {
    if (cache.sections[secId]) delete cache.sections[secId];
    else cache.sections[secId] = true;
    save();
    return !!cache.sections[secId];
  }
  function isSectionDone(secId) { return !!cache.sections[secId]; }

  /* ---- 章节测验 ---- */
  function setQuizScore(layerId, score) {
    const k = String(layerId);
    if (!cache.quiz[k] || score > cache.quiz[k]) { cache.quiz[k] = score; save(); }
  }
  function getQuizScore(layerId) { return cache.quiz[String(layerId)] || 0; }

  /* ---- 习题 ---- */
  function markExercise(id, passed) {
    cache.exercises[String(id)] = passed ? "passed" : "failed";
    if (passed) {
      cache.wrong = cache.wrong.filter((x) => x !== id);   // 通过后移出错题本
    } else if (!cache.wrong.includes(id)) {
      cache.wrong.push(id);                                // 失败自动进错题本
    }
    save();
  }
  function exerciseState(id) { return cache.exercises[String(id)] || "todo"; }
  function wrongList() { return cache.wrong.slice(); }
  function removeWrong(id) { cache.wrong = cache.wrong.filter((x) => x !== id); save(); }

  /* ---- 报错博物馆 ---- */
  function markError(id) { cache.errors[String(id)] = true; save(); }
  function isErrorDone(id) { return !!cache.errors[String(id)]; }

  /* ---- 项目清单勾选 ---- */
  function toggleProjCheck(pid, idx) {
    const k = String(pid);
    cache.projChecks[k] = cache.projChecks[k] || [];
    const i = cache.projChecks[k].indexOf(idx);
    if (i >= 0) cache.projChecks[k].splice(i, 1);
    else cache.projChecks[k].push(idx);
    save();
    return cache.projChecks[k].includes(idx);
  }
  function projChecks(pid) { return cache.projChecks[String(pid)] || []; }

  /* ---- 统计与重置 ---- */
  function stats() {
    return {
      sections: Object.keys(cache.sections).length,
      quizPassed: Object.values(cache.quiz).filter((s) => s >= 2).length,
      exPassed: Object.values(cache.exercises).filter((s) => s === "passed").length,
      errors: Object.keys(cache.errors).length,
      wrong: cache.wrong.length,
    };
  }
  function reset() {
    if (confirm("确定清空所有学习进度吗？此操作不可恢复。")) {
      cache = blank();
      save();
      location.reload();
    }
  }

  return {
    markSection, toggleSection, isSectionDone, setQuizScore, getQuizScore,
    markExercise, exerciseState, wrongList, removeWrong,
    markError, isErrorDone, toggleProjCheck, projChecks,
    stats, reset, saveDraft, getDraft, exportData, importData, getPreference, setPreference,
    storageStatus: () => storageError,
  };
})();
