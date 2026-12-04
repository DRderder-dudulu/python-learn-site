/* ===== 极简骨架：hash 路由 + 双模式（学习版 / 速查版） ===== */
const $app = document.getElementById("app");

const escapeHTML = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function viewMissing() {
  $app.innerHTML = `<h1>找不到这个页面</h1>
    <p>内容不存在或链接已失效。</p>
    <div class="card upd-hint"><p><b>刚听说有新功能？</b>你的浏览器可能还在用离线旧版本。<button id="vm-update" class="chip-btn">检查更新</button> <span id="vm-update-msg" class="muted"></span></p></div>
    <a href="#/">返回首页</a> ｜ <a href="#/cheatsheet">查找知识点</a>`;
  const btn = $app.querySelector("#vm-update"), msg = $app.querySelector("#vm-update-msg");
  if (btn) btn.addEventListener("click", async () => {
    btn.disabled = true; msg.textContent = "正在检查…";
    try {
      if (!("serviceWorker" in navigator)) { msg.textContent = "当前环境不支持离线缓存，直接刷新即可。"; return; }
      const reg = await navigator.serviceWorker.getRegistration();
      if (!reg) { msg.textContent = "尚未启用离线缓存，直接刷新即可。"; return; }
      await reg.update();
      if (reg.waiting && navigator.serviceWorker.controller) {
        const notice = document.getElementById("update-notice");
        if (notice) { notice.hidden = false; notice.scrollIntoView({ block: "start" }); }
        msg.textContent = "发现新版本！请点页面顶部的「应用更新」。";
      } else {
        msg.textContent = "已是最新版本。若页面仍不对，请关闭本站的全部标签页后重新打开。";
      }
    } catch (e) { msg.textContent = "检查失败：" + (e && e.message || e); }
    finally { btn.disabled = false; }
  });
}
function storageNotice() {
  const notice = document.getElementById("storage-notice");
  if (notice) { notice.textContent = Progress.storageStatus(); notice.hidden = !notice.textContent; }
}
window.addEventListener("progress-storage", storageNotice);
function draftEditor(ta, key, initial, extraKeys) {
  ta.value = Progress.getDraft(key) ?? initial;
  const cm = makeEditor(ta, extraKeys);
  const save = () => Progress.saveDraft(key, cm ? cm.getValue() : ta.value);
  if (cm) cm.on("change", save); else ta.addEventListener("input", save);
  return { cm, get: () => cm ? cm.getValue() : ta.value,
    set: value => { if (cm) cm.setValue(value); else ta.value = value; save(); } };
}
function sendToPlayground(code) {
  Progress.saveDraft("playground", code);
  location.hash = "#/playground";
}
function downloadBackup() {
  const blob = new Blob([Progress.exportData()], {type:"application/json"});
  const url = URL.createObjectURL(blob), a = document.createElement("a");
  a.href = url; a.download = "python-learning-backup.json"; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/* ---------- 模式切换（记忆在 localStorage） ---------- */
const Mode = {
  get: () => Progress.getPreference("pyxst.mode", "learn"),
  set(m) { Progress.setPreference("pyxst.mode", m); },
};

function renderModeSwitch() {
  const box = document.getElementById("mode-switch");
  if (!box) return;
  const m = Mode.get();
  box.innerHTML =
    `<button class="mode-btn ${m === "learn" ? "on" : ""}" aria-pressed="${m === "learn"}" data-m="learn">学习版</button>` +
    `<button class="mode-btn ${m === "cheat" ? "on" : ""}" aria-pressed="${m === "cheat"}" data-m="cheat">速查版</button>`;
  box.querySelectorAll(".mode-btn").forEach((b) =>
    b.addEventListener("click", () => {
      Mode.set(b.dataset.m);
      location.hash = b.dataset.m === "cheat" ? "#/cheatsheet" : "#/learn";
      render(); // 立即重渲染（hash 变化时 hashchange 也会触发，幂等）
    })
  );
}

/* ---------- 站点统一元信息：每页页脚自动展示 ---------- */
const SITE_META = {
  release: "v3.2.1",
  versions: "Python 3.8—3.14",
  checked: "2026-12",
  doc: "https://docs.python.org/zh-cn/3/",
};
/* 官方文档外链：统一渲染成胶囊卡片（替换裸 URL） */
function docChipHTML(url, label, small) {
  let host = "";
  try { host = new URL(url).hostname.replace(/^www\./, ""); } catch (e) {}
  const icon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>';
  return `<a class="doc-chip${small ? " doc-chip-sm" : ""}" href="${url}" target="_blank" rel="noopener">${icon}<span>${label || "官方文档"}</span>${host && !small ? `<span class="doc-chip-host">${host}</span>` : ""}<span class="doc-chip-arrow" aria-hidden="true">↗</span></a>`;
}
function metaFooterHTML() {
  return `<footer class="site-meta">站点版本：${SITE_META.release} ｜ 适用版本：${SITE_META.versions} ｜ 最后核对：${SITE_META.checked} ｜ 语言规则以 <a href="${SITE_META.doc}" target="_blank" rel="noopener">Python 官方文档</a> 为准</footer>`;
}

/* ---------- 代码高亮与编辑器（CodeMirror，VS Code 式分类型配色；CDN 不可用时退回纯文本框） ---------- */
/* 把 pre 里的 Python 源码渲染成带配色的静态高亮 */
function highlightInto(pre) {
  if (!window.CodeMirror || !CodeMirror.runMode) return;
  const code = pre.textContent;
  pre.textContent = "";
  pre.classList.add("cm-s-material-darker", "cm-static");
  CodeMirror.runMode(code, "python", pre);
}
/* 无 CodeMirror 时的回退：Tab 键输入 4 空格 */
function tabAsSpaces(ta) {
  let leave = false;
  ta.addEventListener("keydown", e => {
    if (e.key === "Escape") { leave = true; return; }
    if (e.key === "Tab" && (leave || e.shiftKey)) { leave = false; return; }
    leave = false;
    if (e.key === "Tab") {
      e.preventDefault(); const start = ta.selectionStart;
      ta.value = ta.value.slice(0, start) + "    " + ta.value.slice(ta.selectionEnd);
      ta.selectionStart = ta.selectionEnd = start + 4;
      ta.dispatchEvent(new Event("input", {bubbles:true}));
    }
  });
}
/* 把 textarea 升级为高亮编辑器；返回 CodeMirror 实例，失败时返回 null（退回纯文本框） */
function makeEditor(ta, extraKeys) {
  if (!window.CodeMirror) { tabAsSpaces(ta); return null; }
  let leave = false;
  const keys = {
    Esc: () => { leave = true; },
    Tab: (cm) => { if (leave) {
      leave = false;
      const wrapper = cm.getWrapperElement();
      const controls = Array.from(document.querySelectorAll('a[href],button,input,textarea,select,[tabindex="0"]')).filter(el => !el.disabled && !el.hidden && el.getClientRects().length);
      const next = controls.find(el => !wrapper.contains(el) && (wrapper.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING));
      if (next) next.focus();
      return;
    } if (cm.somethingSelected()) cm.indentSelection("add"); else cm.replaceSelection("    ", "end"); },
    "Shift-Tab": (cm) => cm.indentSelection("subtract"),
  };
  Object.assign(keys, extraKeys || {});
  return CodeMirror.fromTextArea(ta, {
    screenReaderLabel: ta.getAttribute("aria-label") || "Python 代码编辑器；按 Escape 后按 Tab 离开",
    mode: "python",
    theme: "material-darker",
    lineNumbers: true,
    indentUnit: 4,
    tabSize: 4,
    indentWithTabs: false,
    extraKeys: keys,
  });
}

/* ---------- 通用：可运行代码块 ---------- */
function codeBlockHTML(code) {
  return `<div class="runcode" data-code="${encodeURIComponent(code)}">
    <pre></pre>
    <button class="run-btn">▶ 运行</button>
    <button class="step-btn">逐条运行</button>
    <button class="edit-btn">编辑后运行</button>
    <button class="stop-btn" hidden>停止运行</button>
    <div class="output" role="status" aria-live="polite" aria-atomic="true"></div>
  </div>`;
}

function bindRunners(root) {
  root.querySelectorAll(".runcode").forEach(box => {
    const code = decodeURIComponent(box.dataset.code), pre = box.querySelector("pre");
    pre.textContent = code; highlightInto(pre);
    const run = box.querySelector(".run-btn"), step = box.querySelector(".step-btn"),
      stop = box.querySelector(".stop-btn"), out = box.querySelector(".output");
    box.querySelector(".edit-btn").addEventListener("click", () => sendToPlayground(code));
    stop.addEventListener("click", () => PyRunner.stop());
    async function execute(steps) {
      run.disabled = step.disabled = true; stop.hidden = false;
      out.className = "output show"; out.textContent = "准备中…";
      try {
        const r = await PyRunner[steps ? "runSteps" : "run"](code, text => { out.textContent = text; });
        out.textContent = [r.output, r.ok ? "" : r.error].filter(Boolean).join("\n") || "运行完成（没有输出）";
        out.classList.toggle("err", !r.ok);
      } catch (error) { out.textContent = error.message; out.classList.add("err"); }
      finally { run.disabled = step.disabled = false; stop.hidden = true; }
    }
    run.addEventListener("click", () => execute(false));
    step.addEventListener("click", () => execute(true));
  });
}

/* ---------- 视图 1：首页 ---------- */
function viewHome() {
  const cards = COURSE.map((l) => {
    const total = l.sections.length;
    // 进度键与课程页一致：layer.id + "-" + sec.id（修复此前用 s.id 导致首页永远显示 0 的 bug）
    const doneSecs = l.sections.filter((s) => Progress.isSectionDone(l.id + "-" + s.id)).length;
    const pct = Math.round((doneSecs / total) * 100);
    const state = doneSecs === 0 ? ["", "未开始"] : doneSecs === total ? ["done", "已完成"] : ["doing", "进行中"];
    return `<div class="card layer-card">
      <div class="layer-head"><h3><a href="#/course/${l.id}">${l.title}</a></h3>
        <span class="mins">约 ${l.minutes} 分钟 · ${total} 节</span>
        <span class="pill ${state[0]}">${state[1]}</span></div>
      <p class="muted">${l.goal}</p>
      <div class="progress"><i style="width:${pct}%"></i></div>
      <div class="progress-meta"><span>${doneSecs} / ${total} 节</span><span>自测最好成绩 ${Progress.getQuizScore(l.id)}/${l.quiz.length}</span></div>
      <p><a class="go-btn" href="#/course/${l.id}/${(l.sections.find(sec => !Progress.isSectionDone(l.id + "-" + sec.id)) || l.sections[0]).id}">${doneSecs === 0 ? "开始学习 →" : doneSecs === total ? "复习一遍 →" : "继续学习 →"}</a></p>
    </div>`;
  }).join("");
  $app.innerHTML = `
    <div class="card hero">
      <h1>学习中心</h1>
      <p><b>面向中文初学者的 Python 3.8—3.14 学习与速查网站。</b>示例代码均经本地 Python 实际运行验证。</p>
      <p class="muted">课程含 ${COURSE.length} 章、${COURSE.reduce((n,l)=>n+l.sections.length,0)} 小节，覆盖入门、面向对象、装饰器、异步与工程基础。示例在浏览器独立环境中运行，可停止；进度与草稿保存在本机浏览器，可在「我的进度」导出备份。</p>
    </div>
    <section id="account-card" class="card account-card" aria-labelledby="account-heading"></section>
    <h2>学习路线</h2><p class="muted">零基础先学第 1—6、8 层；再学习面向对象与进阶课程。编号沿用指南，第 10、15—17 层目前仅提供速查专题。</p>
    ${cards}
    <div class="card"><a href="#/cheatsheet">查看完整知识速查 →</a><p class="muted">课程与速查各有侧重；每章入口列出前置知识。</p></div>
    ${projectsHTML()}`;
}

/* ---------- 视图 2：课程页 ---------- */
function viewCourse(id, sectionId) {
  const layer = COURSE.find((l) => l.id === id);
  if (!layer || (sectionId && !layer.sections.some(sec => sec.id === sectionId))) return viewMissing();
  const index = COURSE.indexOf(layer);
  const nav = `<div class="chapter-nav">${index > 0 ? `<a href="#/course/${COURSE[index-1].id}">← 上一章</a>` : ""}<a href="#/learn">学习路线</a>${index < COURSE.length-1 ? `<a href="#/course/${COURSE[index+1].id}">下一章 →</a>` : ""}</div>`;
  let html = `<h1>${layer.title}</h1>
    <p class="muted">目标：${layer.goal} ｜ 前置：${layer.prereq} ｜ 约 ${layer.minutes} 分钟</p>`;
  html += nav + `<details class="card course-toc" open><summary>本章目录</summary><ol>${layer.sections.map(sec => `<li><a class="toc-item" href="#/course/${layer.id}/${sec.id}"><span class="toc-id">§${sec.id}</span><span class="toc-title">${sec.title}</span><span class="toc-arrow" aria-hidden="true">→</span></a></li>`).join("")}</ol></details><p class="muted">浏览器内运行 Python 3.12；文件保存在临时虚拟文件系统。顶层 asyncio.run 入口自动适配已有事件循环；input() 和本机文件请在本地环境使用。</p>`;
  layer.sections.forEach((sec) => {
    const done = Progress.isSectionDone(layer.id + "-" + sec.id);
    html += `<div class="card course-section" id="section-${sec.id}" tabindex="-1">
      <h3>§${sec.id} ${sec.title} ${done ? '<span class="sec-check">✅</span>' : ""}</h3>
      <p class="muted">${sec.ver ? `适用版本：${sec.ver} ｜ ` : ""}${docChipHTML(sec.doc, "官方文档", true)} ｜ 对应指南 §${sec.id}</p>
      ${(sec.what || sec.use) ? `<div class="use-box">${sec.what ? `<p>📘 <b>是什么：</b>${sec.what}</p>` : ""}${sec.use ? `<p>💡 <b>什么时候用：</b>${sec.use}</p>` : ""}</div>` : ""}
      <ul>${sec.points.map((p) => `<li>${p}</li>`).join("")}</ul>
      ${codeBlockHTML(sec.code)}
      ${sec.expect ? `<p class="muted">预期输出：</p><pre class="expect"></pre>` : ""}
      ${sec.note ? `<p class="muted">${sec.note}</p>` : ""}
      <button class="sec-done-btn${done ? " done" : ""}" data-sec="${layer.id}-${sec.id}">${done ? "✅ 已学会（点击撤销）" : "我学会了"}</button>
    </div>`;
  });
  html += `<div class="card"><h3>本章自测（答对 ≥2 题算通过）</h3><div id="quiz"></div></div>
    <p><a href="#/exercises/${layer.id}">→ 做本章配套练习</a></p>${nav}`;
  if (layer.id === COURSE[COURSE.length - 1].id) {
    html += `<p>🎓 这是当前课程路线的最后一章。全部学完后，<a href="#/learn">回学习中心做「项目实战」收尾</a>。</p>`;
  }
  $app.innerHTML = html;
  bindRunners($app);

  // 预期输出用 textContent 填入（避免 HTML 转义问题）
  const pres = $app.querySelectorAll("pre.expect");
  let ei = 0;
  layer.sections.forEach((sec) => {
    if (sec.expect && pres[ei]) {
      pres[ei].textContent = sec.expect;
      ei++;
    }
  });

  $app.querySelectorAll(".sec-done-btn").forEach((b) =>
    b.addEventListener("click", () => {
      const nowDone = Progress.toggleSection(b.dataset.sec);
      // 就地更新，不整页重渲染：保留滚动位置与代码编辑器里改过的内容，点击立刻有反馈
      b.classList.toggle("done", nowDone);
      b.textContent = nowDone ? "✅ 已学会（点击撤销）" : "我学会了";
      const h3 = b.closest(".card").querySelector("h3");
      const check = h3.querySelector(".sec-check");
      if (nowDone && !check) h3.insertAdjacentHTML("beforeend", ' <span class="sec-check">✅</span>');
      else if (!nowDone && check) check.remove();
    })
  );
  renderQuiz(layer);
  if (sectionId) document.getElementById("section-" + sectionId)?.scrollIntoView({block:"start"});
}

/* 章末自测：点选项即判对错，全部答完记最好成绩 */
function renderQuiz(layer) {
  const box = document.getElementById("quiz");
  box.innerHTML = layer.quiz.map((q, qi) => `
    <div class="quiz-q" data-qi="${qi}">
      <p><b>${qi + 1}. ${q.q}</b></p>
      ${q.options.map((op, oi) => `<button class="option" data-oi="${oi}">${op}</button>`).join("")}
      <p class="q-explain" role="status" aria-live="polite">${q.explain}</p>
    </div>`).join("") + `<p id="quiz-result" class="muted" role="status" aria-live="polite"></p>`;

  box.insertAdjacentHTML("beforeend", '<button id="quiz-retry">重新自测</button>');
  box.querySelector("#quiz-retry").addEventListener("click", () => renderQuiz(layer));
  const answered = new Set();
  let score = 0;
  box.querySelectorAll(".quiz-q").forEach((qEl) => {
    const q = layer.quiz[+qEl.dataset.qi];
    qEl.querySelectorAll(".option").forEach((btn) => {
      btn.addEventListener("click", () => {
        qEl.querySelectorAll(".option").forEach((b) => {
          b.disabled = true;
          if (+b.dataset.oi === q.answer) { b.classList.add("correct"); b.textContent += " ✓ 正确答案"; }
        });
        if (+btn.dataset.oi === q.answer) score++;
        else { btn.classList.add("wrong"); btn.textContent += " ✗ 你的选择"; }
        qEl.querySelector(".q-explain").classList.add("show");
        answered.add(+qEl.dataset.qi);
        if (answered.size === layer.quiz.length) {
          Progress.setQuizScore(layer.id, score);
          document.getElementById("quiz-result").textContent =
            `得分 ${score}/${layer.quiz.length}` + (score >= 2 ? "，本章通过 ✅" : "，建议复习后重试");
        }
      });
    });
  });
}

/* ---------- 视图 3：习题列表（按课程分层分组） ---------- */
function viewExercises(layerId) {
  if (layerId !== undefined && !COURSE.some(l => l.id === layerId)) return viewMissing();
  const stateMap = { todo: ["未做", "badge"], passed: ["已通过", "badge ok"], failed: ["待订正", "badge err"] };
  const groups = [];
  EXERCISES.filter(ex => !layerId || ex.layer === layerId).forEach((ex) => {
    let g = groups.find((x) => x.layerId === ex.layer);
    if (!g) {
      const layer = COURSE.find((l) => l.id === ex.layer);
      g = { layerId: ex.layer, title: layer ? layer.title : `第 ${ex.layer} 层`, items: [] };
      groups.push(g);
    }
    g.items.push(ex);
  });
  $app.innerHTML = `<h1>分层习题</h1>
    <p class="muted">★ 入门 / ★★ 基础 / ★★★ 进阶，共 ${EXERCISES.length} 题，覆盖全部已上线课程章节；不同章节题量不同。判题在你浏览器里真实执行 Python 完成；部分题目改编自 zhiwehu/Python-programming-exercises 与 TheAlgorithms/Python。</p>` +
    (layerId ? `<p><a href="#/exercises">查看全部习题</a> ｜ <a href="#/course/${layerId}">返回本章课程</a></p>` : "") +
    groups.map((g) => {
      const done = g.items.filter((ex) => Progress.exerciseState(ex.id) === "passed").length;
      return `<h2 class="cs-group">${g.title}（已通过 ${done}/${g.items.length}）</h2>` +
        g.items.map((ex) => {
          const st = Progress.exerciseState(ex.id);
          const [txt, cls] = stateMap[st];
          return `<div class="card">
      <h3><a href="#/exercise/${ex.id}">${ex.title}</a>
        <span class="stars">${"★".repeat(ex.diff)}${"☆".repeat(3 - ex.diff)}</span></h3>
      <p class="muted">${ex.brief}</p>
      <p><span class="${cls}">${txt}</span> <span class="badge">${ex.point}</span>
        <a class="go-btn" href="#/exercise/${ex.id}">${st === "passed" ? "再做一遍 →" : "开始做题 →"}</a></p>
    </div>`;
        }).join("");
    }).join("");
}

/* ---------- 视图 4：做题页 ---------- */
function viewExercise(id) {
  const ex = EXERCISES.find((e) => e.id === id);
  if (!ex) return viewMissing();
  $app.innerHTML = `
    <h1>${ex.title} <span class="stars">${"★".repeat(ex.diff)}</span></h1>
    <p>${ex.brief}</p>
    <p class="muted">知识点：${ex.point} ｜ <a href="#/exercises">← 返回习题列表</a></p>
    <p class="muted">草稿自动保存。Tab 缩进；按 Escape 后按 Tab 离开编辑器。${ex.layer < 4 ? '题目已提供函数模板：参数是输入，return 交回答案；只需修改缩进的函数体。<a href="#/course/4/4.1">函数入门说明</a>' : ""}</p>
    <label for="editor">你的 Python 代码</label><textarea id="editor" class="editor" aria-label="习题 Python 代码"></textarea>
    <p>
      <button id="judge-btn">▶ 运行判题</button><button id="judge-stop" hidden>停止运行</button>
      <button id="hint-btn">💡 提示（<span id="hint-no">0</span>/${ex.hints.length}）</button>
      <button id="sol-btn">查看解析</button>
    </p>
    <div id="judge-out" role="status" aria-live="polite" aria-atomic="true"></div>
    <div id="hints"></div>
    <div id="solution" style="display:none" class="solution-box">
      <b>参考实现：</b><pre id="sol-code"></pre>
      <b>${ex.wrongTitle}</b><p>${ex.wrongWhy}</p>
    </div>`;

  const editor = document.getElementById("editor");
  const draft = draftEditor(editor, "exercise-" + ex.id, ex.starter);
  const getCode = draft.get;
  const solPre = document.getElementById("sol-code");
  solPre.textContent = ex.solution;
  highlightInto(solPre);

  let hintNo = 0;
  document.getElementById("hint-btn").addEventListener("click", () => {
    if (hintNo >= ex.hints.length) return;
    const div = document.createElement("div");
    div.className = "hint-box";
    div.textContent = `提示 ${hintNo + 1}：${ex.hints[hintNo]}`;
    document.getElementById("hints").appendChild(div);
    hintNo++;
    document.getElementById("hint-no").textContent = hintNo;
  });
  document.getElementById("sol-btn").addEventListener("click", () => {
    const s = document.getElementById("solution");
    s.style.display = s.style.display === "none" ? "block" : "none";
  });

  const judgeStop = document.getElementById("judge-stop");
  judgeStop.addEventListener("click", () => PyRunner.stop());
  document.getElementById("judge-btn").addEventListener("click", async e => {
    const btn = e.currentTarget, out = document.getElementById("judge-out");
    btn.disabled = true; btn.textContent = "判题中…"; judgeStop.hidden = false;
    out.textContent = "正在运行你的代码…";
    try {
      const r = await PyRunner.judge(getCode(), ex.tests, text => { out.textContent = text; });
      if (!r.ok) {
        Progress.markExercise(ex.id, false);
        out.textContent = "代码运行出错：\n" + r.error; return;
      }
      const allPass = r.results.length > 0 && r.results.every(x => x.pass);
      Progress.markExercise(ex.id, allPass);
      out.innerHTML = `<ul class="case-list">${r.results.map(x => `<li class="${x.pass ? "pass" : "fail"}">${x.pass ? "✓" : "✗"} ${escapeHTML(x.name)}${x.msg ? " — " + escapeHTML(x.msg) : ""}</li>`).join("")}</ul>` +
        `<div class="banner ${allPass ? "ok" : "err"}">${allPass ? "全部用例通过 🎉 已记录进度，已从错题本移除" : "还有用例未通过，已加入「我的进度」中的错题本"}</div>`;
      if (r.output) { const pre = document.createElement("pre"); pre.textContent = r.output; out.prepend(pre); }
    } catch (error) { out.textContent = "运行未完成：" + error.message + "；草稿已保留，可重试。"; }
    finally { btn.disabled = false; btn.textContent = "▶ 运行判题"; judgeStop.hidden = true; }
  });
}

/* ---------- 视图 5：在线运行场（分条控制台） ---------- */
function viewPlayground() {
  $app.innerHTML = `<h1>在线运行场</h1>
    <p class="muted">本条模式保留变量，整段模式使用独立环境。Python 3.12；顶层 asyncio.run 自动适配已有事件循环。文件位于临时虚拟文件系统，input() 与本机文件请在本地使用。运行超过 15 秒自动停止。</p>
    <div id="repl-history" class="card" role="log" aria-live="polite"><span class="muted">在下面输入代码开始运行。</span></div>
    <label for="pg-editor">Python 代码（草稿自动保存）</label>
    <textarea id="pg-editor" class="editor" aria-label="运行场 Python 代码"></textarea>
    <p class="muted">Ctrl+Enter 运行本条；Tab 缩进，Escape 后按 Tab 离开编辑器。运行失败时保留代码。</p>
    <p><button id="pg-run">▶ 运行本条</button> <button id="pg-whole">整段运行</button>
    <button id="pg-stop" hidden>停止运行</button> <button id="pg-clear">清空会话</button></p>`;
  const ed = document.getElementById("pg-editor"), hist = document.getElementById("repl-history");
  const draft = draftEditor(ed, "playground", "x = 10", {"Ctrl-Enter": () => runOne(false), "Cmd-Enter": () => runOne(false)});
  if (!draft.cm) ed.addEventListener("keydown", e => { if ((e.ctrlKey || e.metaKey) && e.key === "Enter") { e.preventDefault(); runOne(false); } });
  const run = document.getElementById("pg-run"), whole = document.getElementById("pg-whole"),
    stop = document.getElementById("pg-stop"), clear = document.getElementById("pg-clear");
  let running = false;
  async function runOne(full) {
    if (running || !draft.get().trim()) return;
    running = true; run.disabled = whole.disabled = clear.disabled = true; stop.hidden = false;
    if (hist.firstElementChild?.tagName === "SPAN") hist.innerHTML = "";
    const entry = document.createElement("div");
    entry.innerHTML = '<pre></pre><div class="output show" role="status" aria-live="polite"></div>';
    entry.querySelector("pre").textContent = ">>> " + draft.get(); hist.append(entry);
    const out = entry.querySelector(".output");
    try {
      const r = await PyRunner[full ? "run" : "runStmt"](draft.get(), text => { out.textContent = text; });
      out.textContent = [r.output, r.ok ? r.result : r.error].filter(Boolean).join("\n") || "运行完成（没有输出）";
      out.classList.toggle("err", !r.ok);
    } catch (error) { out.textContent = error.message; out.classList.add("err"); }
    finally { running = false; run.disabled = whole.disabled = clear.disabled = false; stop.hidden = true; }
  }
  run.addEventListener("click", () => runOne(false)); whole.addEventListener("click", () => runOne(true));
  stop.addEventListener("click", () => PyRunner.stop());
  clear.addEventListener("click", async () => {
    try { await PyRunner.clearSession(); hist.textContent = "会话已清空；编辑器草稿保留。"; }
    catch (error) { hist.textContent = error.message; }
  });
}

/* ---------- 视图 6：报错博物馆（按课程分层分组，覆盖每一节） ---------- */
function viewErrors(errorId) {
  if(errorId !== undefined && !ERRORS.some(error=>error.id===errorId))return viewMissing();
  const groups = [];
  ERRORS.forEach((er) => {
    const layerId = er.sec.split(".")[0];
    let g = groups.find((x) => x.layerId === layerId);
    if (!g) {
      const layer = COURSE.find((l) => String(l.id) === layerId);
      g = { layerId, title: layer ? layer.title : "其他", items: [] };
      groups.push(g);
    }
    g.items.push(er);
  });
  $app.innerHTML = `<h1>报错博物馆</h1>
    <p class="muted">看 traceback 猜原因，点击选项立即揭晓。覆盖全部已上线课程小节，共 ${ERRORS.length} 条；答错后可复习对应小节。</p>` +
    groups.map((g) => {
      const done = g.items.filter((er) => Progress.isErrorDone(er.id)).length;
      return `<h2 class="cs-group">${g.title}（${done}/${g.items.length}）</h2>` +
        g.items.map((er) => `
    <div class="card" data-eid="${er.id}" id="error-${er.id}" tabindex="-1">
      <h3><span class="badge">§${er.sec}</span> ${er.title} ${Progress.isErrorDone(er.id) ? "✅" : ""}</h3>
      <pre></pre>
      ${er.options.map((op, oi) => `<button class="option" data-oi="${oi}">${op}</button>`).join("")}
      <div class="q-explain" role="status" aria-live="polite">
        <p>${er.explain}</p><p><a href="#/course/${er.sec.split(".")[0]}/${er.sec}">复习对应课程 →</a></p><b>正确写法：</b><pre class="fix"></pre>
      </div>
    </div>`).join("");
    }).join("");

  $app.querySelectorAll(".card[data-eid]").forEach((card) => {
    const er = ERRORS.find((x) => x.id === +card.dataset.eid);
    card.querySelector("pre").textContent = er.traceback;
    card.querySelector(".fix").textContent = er.fix;
    card.querySelectorAll(".option").forEach((btn) => {
      btn.addEventListener("click", () => {
        card.querySelectorAll(".option").forEach((b) => {
          b.disabled = true;
          if (+b.dataset.oi === er.answer) { b.classList.add("correct"); b.textContent += " ✓ 正确答案"; }
        });
        if (+btn.dataset.oi === er.answer) {
          Progress.markError(er.id);
          card.querySelector("h3").innerHTML += " ✅";
        } else {
          btn.classList.add("wrong"); btn.textContent += " ✗ 你的选择";
        }
        card.querySelector(".q-explain").classList.add("show");
      });
    });
  });
}

/* ---------- 项目实战：个人学习的最后一个环节（嵌在首页学习路线末尾） ---------- */
function projectsHTML() {
  return `<h2>最后一步：项目实战</h2>
    <p class="muted">六个递进项目，从标准库练习走向完整应用（对应指南第 20 层应用板块）。第三方库选型按四要素：<b>适用场景 / 入门门槛 / 维护状态 / 官方文档</b>（不以下载量为依据，2026-09 核对）。</p>` +
    PROJECTS.map((p) => `
    <div class="card">
      <h3><a href="#/project/${p.id}">${p.id}. ${p.title}</a></h3>
      <p>${p.brief}</p>
      <ul class="muted">
        <li>适用场景：${p.scene}</li>
        <li>入门门槛：${p.level}</li>
        <li>维护状态：${p.maintenance}</li>
        <li class="lib-doc">${docChipHTML(p.doc, "官方文档")}</li>
      </ul>
      <span class="badge">${p.unlock}</span> <span class="badge">涉及：${p.skills}</span><p><a class="go-btn" href="#/project/${p.id}">开始项目 →</a></p>
    </div>`).join("");
}

function viewProject(id) {
  const project = PROJECTS.find(p => p.id === id), detail = PROJECT_DETAILS.find(p => p.id === id);
  if (!project || !detail) return viewMissing();
  $app.innerHTML = `<h1>${project.title}</h1><p>${project.brief}</p><p><a href="#/">← 返回学习路线</a></p>
    <div class="card"><h2>完成步骤</h2><ol>${detail.steps.map(step => `<li>${escapeHTML(step)}</li>`).join("")}</ol>
    <p>运行位置：本地 Python 环境。${id >= 3 ? "本项目需要安装对应第三方库。" : "本项目只使用标准库。"}</p><pre class="project-command"></pre></div>
    <div class="card"><h2>项目文件</h2><p><a href="assets/projects/project-${id}-starter.py" download>下载起始代码</a> ｜ <a href="assets/projects/project-${id}.py" download>下载参考实现</a>
    ${id === 2 ? ' ｜ <a href="assets/projects/scores.csv" download>下载成绩 CSV</a>' : ""}
    ${id === 4 ? ' ｜ <a href="assets/projects/weather-fixture.json" download>下载示例天气 JSON</a>' : ""}</p>
    <label for="project-editor">你的代码（草稿自动保存，可复制到本地）</label><textarea id="project-editor" class="editor" aria-label="项目 Python 代码"></textarea>
    <p class="muted">Tab 缩进；Escape 后按 Tab 离开编辑器。</p></div>
    <div class="card"><h2>验收清单</h2><p>完成本地测试后勾选，清单与学习进度一同保存。</p>${detail.checks.map((text, index) => `<label class="project-check"><input type="checkbox" data-index="${index}" ${Progress.projChecks(id).includes(index) ? "checked" : ""}>${escapeHTML(text)}</label>`).join("")}</div>
    <details class="card"><summary>查看参考实现</summary><pre class="project-solution"></pre></details>`;
  $app.querySelector(".project-command").textContent = detail.command;
  $app.querySelector(".project-solution").textContent = detail.solution;
  draftEditor(document.getElementById("project-editor"), "project-" + id, detail.starter);
  $app.querySelectorAll(".project-check input").forEach(input => input.addEventListener("change", () => Progress.toggleProjCheck(id, +input.dataset.index)));
}

/* ---------- 视图 8：我的进度 ---------- */
function viewMe() {
  const s = Progress.stats();
  const totalSecs = COURSE.reduce((n, l) => n + l.sections.length, 0);
  const wrong = Progress.wrongList();
  const wrongHtml = wrong.length
    ? wrong.map((id) => {
        const ex = EXERCISES.find((e) => e.id === id);
        return ex ? `<li><a href="#/exercise/${id}">${ex.title}</a> <button class="rm-wrong" data-id="${id}">移出</button></li>` : "";
      }).join("")
    : "<li class='muted'>错题本是空的，继续保持 🎉</li>";
  $app.innerHTML = `
    <h1>我的进度</h1>
    <div class="card">
      <p>课程小节完成：<b>${s.sections}</b> / ${totalSecs}</p>
      <p>习题通过：<b>${s.exPassed}</b> / ${EXERCISES.length}</p>
      <p>报错博物馆答对：<b>${s.errors}</b> / ${ERRORS.length}</p>
      <p>待订正错题：<b>${s.wrong}</b></p>
    </div>
    <div class="card"><h3>错题本</h3><ul>${wrongHtml}</ul></div>
    <div class="card"><h3>备份与恢复</h3><p>进度和草稿仅保存在当前浏览器。更换设备或清理浏览器前请导出；备份不包含问答密钥。</p>
    <button id="export-progress">导出进度与草稿</button>
    <label class="file-label">导入备份 <input id="import-progress" type="file" accept=".json,application/json"></label>
    <p id="backup-status" role="status" aria-live="polite"></p></div>
    <p><button id="reset-btn">清空全部进度与草稿</button></p>`;
  $app.querySelectorAll(".rm-wrong").forEach((b) =>
    b.addEventListener("click", () => { Progress.removeWrong(+b.dataset.id); viewMe(); })
  );
  document.getElementById("export-progress").addEventListener("click", downloadBackup);
  document.getElementById("import-progress").addEventListener("change", async e => {
    const file = e.target.files[0], out = document.getElementById("backup-status");
    if (!file) return;
    try {
      if (file.size > 20000000) throw new Error("文件超过 20 MB");
      const text = await file.text();
      if (!confirm("导入将替换当前进度和草稿，建议先导出备份。继续吗？")) return;
      const saved = Progress.importData(text); viewMe();
      document.getElementById("backup-status").textContent = saved ? "备份已恢复。" : "已载入本页，但无法写入浏览器存储，请导出备份。";
    } catch (error) { out.textContent = "导入失败：" + error.message; }
  });
  document.getElementById("reset-btn").addEventListener("click", () => Progress.reset());
}

/* ---------- 视图 9：速查目录（速查版首页，21 层折叠分组：先看大层，点击展开小层） ---------- */
function viewCheatsheet() {
  const groupHTML = (g, note) => `
    <details class="cs-group" data-useropen="0">
      <summary><span class="cs-stage">${g.stage}</span><span class="cs-layer">${g.layer}</span><span class="cs-count">${g.topics.length} 条</span><span class="cs-caret">›</span></summary>
      ${note || ""}
      <div class="grid grid-2">` +
      g.topics.map((t) => `
        <div class="card topic-card" data-tid="${t.id}">
          <h3><a href="#/cheatsheet/${t.id}">${t.title}</a></h3>
          <p class="muted">${t.desc}</p>
          <p><a class="go-btn" href="#/cheatsheet/${t.id}">查看 →</a></p>
        </div>`).join("") + `</div>
    </details>`;
  let html = `
    <h1>知识速查</h1>
    <p class="muted">核心语法 ${CHEATSHEET.length} 条，1:1 覆盖指南第 1—20 层全部小节与附录（【一】第一遍 【二】第二阶段 【三】进阶 【附】附录）｜ 第三方库 ${LIB_LAYER.topics.length} 条单独维护，见本页末节。点击大层展开小层。</p>
    <p><label for="cs-filter">搜索知识点</label><input id="cs-filter" class="filter-input" placeholder="全文检索：标题 / 正文 / 代码逐字命中，空格分隔多词（如：字典 切片）…"></p><p id="cs-status" role="status" aria-live="polite"></p>`;
  CHEATSHEET_GROUPS.forEach((g) => { html += groupHTML(g); });
  html += groupHTML(LIB_LAYER, `<p class="muted cs-note">库生态变化快，本节与核心语法分开核对：最后核对 ${LIB_META.checked} ｜ 选库按四要素——适用场景 / 入门门槛 / 维护状态 / 官方文档，不以下载量为依据 ｜ <a href="${LIB_META.doc}" target="_blank" rel="noopener">PyPI ↗</a></p>`);
  $app.innerHTML = html;
  const groups = Array.from($app.querySelectorAll("details.cs-group"));
  // 全文检索索引：层名 + 标题 + 摘要 + 正文（去 HTML 标签）+ 示例代码，逐字可命中
  const stripTags = (s) => (s || "").replace(/<[^>]*>/g, " ");
  const searchIndex = new Map();
  CHEATSHEET_GROUPS.concat([LIB_LAYER]).forEach((g) =>
    g.topics.forEach((t) => searchIndex.set(t.id,
      (g.layer + " " + t.title + " " + t.desc + " " + stripTags(t.html) + " " + (t.code || "")).toLowerCase())));
  let filtering = false;
  groups.forEach((d) => d.addEventListener("toggle", () => {
    if (!filtering) d.dataset.useropen = d.open ? "1" : "0";
  }));
  document.getElementById("cs-filter").addEventListener("input", (e) => {
    const kw = e.target.value.trim().toLowerCase();
    const kws = kw.split(/\s+/).filter(Boolean);             // 空格分隔多词，AND 匹配
    if (kw && !filtering) { filtering = true; groups.forEach((d) => (d.open = true)); }          // 筛选时自动展开全部大层
    if (!kw && filtering) { filtering = false; groups.forEach((d) => (d.open = d.dataset.useropen === "1")); } // 清空后恢复手动开合状态
    let matches = 0;
    groups.forEach((d) => {
      let visible = 0;
      const cards = d.querySelectorAll(".topic-card");
      cards.forEach((c) => {
        const text = searchIndex.get(c.dataset.tid) || "";
        const show = kws.length === 0 || kws.every((k) => text.includes(k));
        c.style.display = show ? "" : "none";
        if (show) visible++;
      });
      matches += visible;
      const countEl = d.querySelector(".cs-count");
      if (countEl) countEl.textContent = kw ? `${visible}/${cards.length} 条` : `${cards.length} 条`;
      d.style.display = !kw || visible > 0 ? "" : "none";   // 无命中的大层整组隐藏
    });
    document.getElementById("cs-status").textContent = kw ? (matches ? `找到 ${matches} 个专题` : "没有找到相关专题，请更换关键词或清空搜索。") : "";
  });
}

/* ---------- 视图 10：速查主题详情 ---------- */
function viewCheatTopic(id) {
  const t = CHEATSHEET_ALL.find((x) => x.id === id);
  if (!t) return viewMissing();
  const idx = CHEATSHEET_ALL.indexOf(t);
  const prev = CHEATSHEET_ALL[idx - 1];
  const next = CHEATSHEET_ALL[idx + 1];
  $app.innerHTML = `
    <h1>${t.title}</h1>
    <p class="muted"><a href="#/cheatsheet">← 返回速查目录</a>${t.doc ? ` ｜ ${docChipHTML(t.doc, "官方文档", true)}` : ""}</p>
    <div class="card">${t.html}</div>
    ${t.code ? `<div class="card"><h3>示例（可运行 / 逐条运行）</h3>${codeBlockHTML(t.code)}</div>` : ""}
    <p>
      ${prev ? `<a href="#/cheatsheet/${prev.id}">← ${prev.title}</a>` : ""}
      ${next ? `<a style="float:right" href="#/cheatsheet/${next.id}">${next.title} →</a>` : ""}
    </p>`;
  bindRunners($app);
}

/* ---------- 视图 10：问答（本地检索 + 可选大模型） ---------- */
function qaEntryHtml(h) {
  const e = h.entry;
  if (e.kind === "cheat") {
    return `<h3>📖 ${e.title} <span class="muted">· 速查专题</span></h3>
      <div class="qa-body">${e.html}</div>
      ${e.code ? codeBlockHTML(e.code) : ""}
      <p><a class="go-btn" href="${e.url}">打开专题 →</a></p>`;
  }
  return `<h3>📗 ${e.title} <span class="muted">· ${e.desc}</span></h3>
    <ul>${e.points.map((p) => `<li>${p}</li>`).join("")}</ul>
    ${e.code ? codeBlockHTML(e.code) : ""}
    <p><a class="go-btn" href="${e.url}">打开课程 →</a></p>`;
}

function qaLocalAnswer(q) {
  const direct = QA.directAnswer(q);
  if (direct) return direct;
  const hits = QA.retrieve(q, 3);
  if (!hits.length || hits[0].score < QA.MAYBE) {
    return `<p>🤔 这个问题里我没识别出 Python 相关的知识点——我只回答 Python 学习问题。试试这样问：</p>
      <ul><li>「round(2.5) 为什么是 2」</li><li>「is 和 == 有什么区别」</li><li>「怎么读取文件」</li><li>「什么是装饰器」</li></ul>`;
  }
  const unsure = hits[0].score < QA.CONFIDENT ? `<p class="muted">我不太确定，最相关的是这些：</p>` : "";
  const more = hits.slice(1).filter((h) => h.score >= QA.MAYBE)
    .map((h) => `<a href="${h.entry.url}">${h.entry.title}</a>`).join(" ｜ ");
  return unsure + qaEntryHtml(hits[0]) + (more ? `<p class="muted">相关推荐：${more}</p>` : "");
}

function viewQA() {
  const s=QA.llmSettings();
  $app.innerHTML=`<h1>个人接口设置</h1><p><a href="#/">返回智能搜索</a></p>
    <p class="muted">这是可选的个人设置。普通访客可以直接使用站内搜索；站长连接公开 AI 服务后，访客无需填写密钥。</p>
    <div class="card qa-settings" id="qa-settings"><h2>使用自己的模型接口</h2>
    <p class="muted">此处的设置只保存在当前浏览器。启用后，你的问题和相关站内资料由浏览器直接发送给所选服务商，需服务商支持跨域请求。</p>
    <p><button id="qa-set-preset" type="button">填入 DeepSeek 预设</button></p>
    <p><label>接口地址 <input id="qa-set-base" type="url" value="${escapeHTML(s.base)}" placeholder="https://api.deepseek.com/v1"></label></p>
    <p><label>模型名称 <input id="qa-set-model" value="${escapeHTML(s.model)}"></label></p>
    <p><label>API Key <input id="qa-set-key" type="password" autocomplete="off" value="${escapeHTML(s.key)}"></label></p>
    <p><label><input id="qa-set-enabled" type="checkbox" ${s.enabled?'checked':''}> 使用此个人接口进行 AI 补充</label></p>
    <button id="qa-set-save" class="run-btn">保存设置</button> <button id="qa-set-clear">清除个人接口</button>
    <p id="qa-set-msg" role="status" aria-live="polite"></p></div>`;
  $app.querySelector('#qa-set-preset').addEventListener('click',()=>{
    $app.querySelector('#qa-set-base').value='https://api.deepseek.com/v1';
    $app.querySelector('#qa-set-model').value='deepseek-chat';$app.querySelector('#qa-set-key').focus();
  });
  $app.querySelector('#qa-set-save').addEventListener('click',()=>{
    const settings={enabled:$app.querySelector('#qa-set-enabled').checked,base:$app.querySelector('#qa-set-base').value.trim(),model:$app.querySelector('#qa-set-model').value.trim(),key:$app.querySelector('#qa-set-key').value.trim()};
    const message=$app.querySelector('#qa-set-msg');
    try{if(new URL(settings.base).protocol!=='https:')throw Error();}catch{message.textContent='请输入有效的 HTTPS 接口地址。';return;}
    if(settings.enabled&&(!settings.key||!settings.model)){message.textContent='启用个人接口需要模型名称和 API Key。';return;}
    message.textContent=QA.saveLlm(settings)?'已保存，返回智能搜索即可使用。':'此浏览器无法保存设置，请检查存储权限。';
  });
  $app.querySelector('#qa-set-clear').addEventListener('click',()=>{
    if(QA.saveLlm({enabled:false,base:'https://api.deepseek.com/v1',model:'deepseek-chat',key:''})){viewQA();$app.querySelector('#qa-set-msg').textContent='个人接口设置已清除。';}
    else $app.querySelector('#qa-set-msg').textContent='无法清除设置，请检查浏览器存储权限。';
  });
}

/* ---------- 视图：意见箱与管理端（Supabase 后端；BACKEND 未配置时自动降级） ---------- */
const escT = (v) => String(v ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const fmtT = (s) => new Date(s).toLocaleString("zh-CN");
let feedbackLastSubmit = 0, feedbackBusy = false, feedbackView = null;

function viewFeedback() {
  if (!BACKEND.ready()) {
    $app.innerHTML = `<h1>📮 意见箱</h1><p class="muted">留言功能暂未开放（后端未配置）。</p>`;
    return;
  }
  $app.innerHTML = `
    <h1>📮 意见箱</h1>
    <p class="muted">留言公开可见，站长会在管理端回复。同一 IP 10 秒内只能投一条，最长 1000 字。｜ <a href="#/admin">🔐 管理入口</a></p>
    <div class="card">
      <textarea id="fb-text" rows="3" maxlength="1000" style="width:100%" placeholder="学习体验、发现的问题、建议…"></textarea>
      <p><button id="fb-send" class="run-btn">提交</button> <span id="fb-msg" class="muted" role="status" aria-live="polite"></span></p>
    </div>
    <div id="fb-list" class="grid"><p class="muted">加载中…</p></div>`;
  const msgEl = $app.querySelector("#fb-msg");
  const view = { msg: msgEl, input: $app.querySelector("#fb-text"), button: $app.querySelector("#fb-send"), list: $app.querySelector("#fb-list") };
  feedbackView = view;
  view.button.disabled = feedbackBusy;
  if (feedbackBusy) msgEl.textContent = "正在完成上一条提交，请稍候。";
  let listRequest = 0;
  const loadList = () => {
    const box = view.list;
    if (!box.isConnected) return;
    const requestId = ++listRequest;
    BACKEND.fbList().then((rows) => {
      if (!box.isConnected || requestId !== listRequest) return;
      if (!rows || !rows.length) { box.innerHTML = `<p class="muted">还没有留言，来抢沙发。</p>`; return; }
      box.innerHTML = rows.map((r) => `<div class="card">
        <p>${escT(r.text).replace(/\n/g, "<br>")}</p>
        ${r.reply ? `<p class="fb-reply"><b>站长回复：</b>${escT(r.reply)}</p>` : ""}
        <p class="muted">${fmtT(r.created_at)}</p>
      </div>`).join("");
    }).catch(() => { if (box.isConnected && requestId === listRequest) box.innerHTML = `<p class="muted">加载失败，稍后刷新试试。</p>`; });
  };
  view.load = loadList;
  loadList();
  $app.querySelector("#fb-send").addEventListener("click", async () => {
    if (feedbackBusy) return;
    const t = view.input.value.trim();
    if (!t) { msgEl.textContent = "先写点什么。"; return; }
    if (t.length > 1000) { msgEl.textContent = "留言最多 1000 字，请缩短后提交。"; return; }
    let last = feedbackLastSubmit;
    try { last = Math.max(last, Number(localStorage.getItem("pyx.fb.last")) || 0); } catch (e) {}
    if (Date.now() - last < 10000) { msgEl.textContent = "提交太频繁，请等 10 秒后再试。"; return; }
    feedbackBusy = true;
    view.button.disabled = true;
    msgEl.textContent = "提交中…";
    try {
      await BACKEND.fbSubmit(t);
      feedbackLastSubmit = Date.now();
      try { localStorage.setItem("pyx.fb.last", String(feedbackLastSubmit)); } catch (e) {}
      const active = feedbackView;
      if (active?.msg.isConnected) {
        if (active === view) active.input.value = "";
        active.msg.textContent = active === view ? "✅ 已收到，谢谢！" : "上一条留言已收到，谢谢！";
        active.load();
      }
    } catch (e) {
      if (feedbackView?.msg.isConnected) feedbackView.msg.textContent = e.status === 429 || String(e.message).includes("rate_limited") ? "提交太频繁，请等 10 秒后再试。" : "未能确认提交结果，请先查看留言列表再重试。";
    } finally {
      feedbackBusy = false;
      if (feedbackView?.button.isConnected) feedbackView.button.disabled = false;
    }
  });
}

function viewAdmin() {
  if (!BACKEND.ready()) {
    $app.innerHTML = `<h1>🔐 管理端</h1><p class="muted">后端未配置。</p>`;
    return;
  }
  const pass = BACKEND.getPass();
  if (!pass) {
    $app.innerHTML = `<h1>🔐 管理端</h1>
      <div class="card" style="max-width:420px">
        <p class="muted">输入管理密码（区分大小写；只存本次会话，关标签页即退出）。</p>
        <p><input id="adm-pass" type="password" placeholder="管理密码" style="width:70%"> <button id="adm-login" class="run-btn">进入</button></p>
        <p id="adm-msg" class="muted"></p>
      </div>`;
    const go = async () => {
      const p = $app.querySelector("#adm-pass").value;
      if (!p) return;
      $app.querySelector("#adm-msg").textContent = "验证中…";
      try {
        const { status, data } = await BACKEND.admin("verify", {}, p);
        if (data.ok) { BACKEND.setPass(p); viewAdmin(); }
        else $app.querySelector("#adm-msg").textContent = status === 401 ? "❌ 密码不对。" : "⚠️ " + escT(data.error || ("HTTP " + status));
      } catch (e) { $app.querySelector("#adm-msg").textContent = "无法连接服务器：" + escT(e && e.message || e); }
    };
    $app.querySelector("#adm-login").addEventListener("click", go);
    $app.querySelector("#adm-pass").addEventListener("keydown", (e) => { if (e.key === "Enter") go(); });
    return;
  }
  $app.innerHTML = `
    <h1>🔐 管理端 <span class="muted">｜ <a href="javascript:void 0" id="adm-logout">退出</a></span></h1>
    <p class="adm-tabs">
      <button class="qa-chip" data-tab="fb">💬 留言</button>
      <button class="qa-chip" data-tab="qa">❓ 提问记录</button>
      <button class="qa-chip" data-tab="kb">📚 知识库</button>
      <button class="qa-chip" data-tab="llm">⚙️ LLM 配置</button>
    </p>
    <div id="adm-body"><p class="muted">加载中…</p></div>`;
  const body = $app.querySelector("#adm-body");
  const call = (action, extra) => BACKEND.admin(action, extra, BACKEND.getPass()).then(({ status, data }) => {
    if (status === 401) { BACKEND.setPass(""); viewAdmin(); throw new Error("unauthorized"); }
    if (!data.ok) throw new Error(data.error || ("HTTP " + status));
    return data;
  });
  $app.querySelector("#adm-logout").addEventListener("click", () => { BACKEND.setPass(""); viewAdmin(); });
  const tabs = { fb: renderAdmFb, qa: renderAdmQa, kb: renderAdmKb, llm: renderAdmLlm };
  $app.querySelectorAll(".adm-tabs button").forEach((b) =>
    b.addEventListener("click", () => tabs[b.dataset.tab](body, call).catch((e) => { body.innerHTML = `<p class="muted">加载失败：${escT(e.message)}</p>`; })));
  renderAdmFb(body, call).catch((e) => { body.innerHTML = `<p class="muted">加载失败：${escT(e.message)}</p>`; });
}

async function renderAdmFb(body, call) {
  body.innerHTML = `<p class="muted">加载中…</p>`;
  const { rows } = await call("fb_all");
  body.innerHTML = rows && rows.length ? rows.map((r) => `<div class="card">
    <p>${escT(r.text).replace(/\n/g, "<br>")}</p>
    ${r.reply ? `<p class="fb-reply"><b>已回复：</b>${escT(r.reply)}</p>` : ""}
    <p class="muted">#${r.id} · ${fmtT(r.created_at)} · ${escT((r.device || "").slice(0, 40))}</p>
    <p><input type="text" id="fb-rp-${r.id}" placeholder="回复内容（清空后保存 = 删除回复）" style="width:55%" value="${escT(r.reply || "")}">
    <button class="run-btn" data-rp="${r.id}">存回复</button>
    <button class="chip-btn" data-del="${r.id}">删除</button></p>
  </div>`).join("") : `<p class="muted">暂无留言。</p>`;
  body.querySelectorAll("[data-rp]").forEach((b) => b.addEventListener("click", async () => {
    const id = +b.dataset.rp;
    await call("fb_reply", { id, text: body.querySelector("#fb-rp-" + id).value });
    renderAdmFb(body, call);
  }));
  body.querySelectorAll("[data-del]").forEach((b) => b.addEventListener("click", async () => {
    if (!confirm("删除这条留言？")) return;
    await call("fb_delete", { id: +b.dataset.del });
    renderAdmFb(body, call);
  }));
}

async function renderAdmQa(body, call) {
  body.innerHTML = `<p class="muted">加载中…</p>`;
  const { rows } = await call("qa_recent");
  body.innerHTML = rows && rows.length
    ? `<p class="muted">最近 ${rows.length} 条提问（local=本地回答 / llm=AI 回答 / refuse=未识别）：</p>` +
      rows.map((r) => `<p class="adm-qa-row"><span class="muted">${fmtT(r.created_at)}</span> <b>${r.source}</b>　${escT(r.question)}</p>`).join("")
    : `<p class="muted">暂无记录。</p>`;
}

async function renderAdmKb(body, call) {
  body.innerHTML = `<p class="muted">加载中…</p>`;
  const items = await BACKEND.kbList().catch(() => null);
  body.innerHTML = `
    <div class="card">
      <h3>新增 / 编辑知识条目</h3>
      <input type="hidden" id="kb-id">
      <p><input id="kb-title" type="text" placeholder="标题（如：pip 换国内源）" style="width:36%">
         <input id="kb-cat" type="text" placeholder="分类（如：环境）" style="width:18%">
         <select id="kb-kind"><option value="fact">fact 事实</option><option value="note" selected>note 笔记</option><option value="opinion">opinion 观点</option><option value="boundary">boundary 边界</option></select></p>
      <p><input id="kb-tags" type="text" placeholder="标签，空格分隔（如：pip 镜像 安装）" style="width:60%"></p>
      <p><textarea id="kb-body" rows="4" style="width:100%" placeholder="内容（并入问答检索与大模型上下文，≤2000 字）"></textarea></p>
      <p><button id="kb-save" class="run-btn">保存条目</button> <span id="kb-msg" class="muted"></span></p>
    </div>
    ${(items || []).map((it) => `<div class="card">
      <p><b>${escT(it.title)}</b> <span class="muted">${escT(it.cat || "")} · ${it.kind} · ${(it.tags || []).join(" ")}</span></p>
      <p class="muted">${escT(it.body.slice(0, 120))}${it.body.length > 120 ? "…" : ""}</p>
      <p><button class="chip-btn" data-edit="${it.id}">编辑</button> <button class="chip-btn" data-del="${it.id}">删除</button></p>
    </div>`).join("") || `<p class="muted">暂无条目。</p>`}`;
  const msg = body.querySelector("#kb-msg");
  body.querySelector("#kb-save").addEventListener("click", async () => {
    const item = {
      id: body.querySelector("#kb-id").value || undefined,
      title: body.querySelector("#kb-title").value,
      cat: body.querySelector("#kb-cat").value,
      kind: body.querySelector("#kb-kind").value,
      tags: body.querySelector("#kb-tags").value.split(/\s+/).filter(Boolean),
      body: body.querySelector("#kb-body").value,
    };
    if (!item.title.trim() || !item.body.trim()) { msg.textContent = "标题和内容都要填。"; return; }
    await call("kb_upsert", { item });
    msg.textContent = "✅ 已保存（问答页下次打开即生效）";
    renderAdmKb(body, call);
  });
  body.querySelectorAll("[data-edit]").forEach((b) => b.addEventListener("click", () => {
    const it = (items || []).find((x) => x.id === b.dataset.edit);
    if (!it) return;
    body.querySelector("#kb-id").value = it.id;
    body.querySelector("#kb-title").value = it.title;
    body.querySelector("#kb-cat").value = it.cat || "";
    body.querySelector("#kb-kind").value = it.kind || "note";
    body.querySelector("#kb-tags").value = (it.tags || []).join(" ");
    body.querySelector("#kb-body").value = it.body;
    window.scrollTo(0, 0);
  }));
  body.querySelectorAll("[data-del]").forEach((b) => b.addEventListener("click", async () => {
    if (!confirm("删除这条知识条目？")) return;
    await call("kb_delete", { id: b.dataset.del });
    renderAdmKb(body, call);
  }));
}

async function renderAdmLlm(body, call) {
  body.innerHTML = `<p class="muted">加载中…</p>`;
  const { config } = await call("config_get");
  body.innerHTML = `<div class="card" style="max-width:560px">
    <h3>⚙️ 站内 AI 配置</h3>
    <p class="muted">key 存后端数据库、只有后端函数能读——浏览器和代码库都接触不到。改完即时生效（智能搜索的 AI 补充接入在下一版启用，配置先行）。</p>
    <p><label><input id="llm-enabled" type="checkbox" ${config.llm_enabled ? "checked" : ""}> 启用站内 AI（访客免 key 使用）</label></p>
    <p><label>接口地址 <input id="llm-base" type="text" value="${escT(config.llm_base)}" style="width:70%"></label></p>
    <p><label>模型　　<input id="llm-model" type="text" value="${escT(config.llm_model)}"></label>
       <span class="muted">deepseek-chat 日常；deepseek-reasoner 推理</span></p>
    <p><label>API Key <input id="llm-key" type="password" placeholder="${config.llm_key_set ? "已设置（" + escT(config.llm_key_tail) + "），留空保持不变" : "未设置"}" style="width:70%"></label></p>
    <p><label>限流　　每 IP 每小时 <input id="llm-perhour" type="text" value="${escT(config.llm_per_hour)}" style="width:70px"> 次</label></p>
    <p><button id="llm-save" class="run-btn">保存配置</button> <span id="llm-msg" class="muted"></span></p>
  </div>`;
  body.querySelector("#llm-save").addEventListener("click", async () => {
    const r = await call("config_set", {
      enabled: body.querySelector("#llm-enabled").checked,
      model: body.querySelector("#llm-model").value,
      base: body.querySelector("#llm-base").value,
      key: body.querySelector("#llm-key").value,
      per_hour: body.querySelector("#llm-perhour").value,
    });
    body.querySelector("#llm-msg").textContent = "✅ 已保存（" + (r.written || []).join("、") + "）";
    body.querySelector("#llm-key").value = "";
  });
}

/* ---------- 学习账号卡（学习中心页，邮箱验证码登录 + 云同步状态） ---------- */
let __acctSubscribed = false;
let __accountLogin = { pending: false, error: "" };
function syncStatusText(st) {
  if (st && st.state === "syncing") return "☁️ " + (st.message || "正在同步…");
  if (st && st.state === "fail") return "⚠️ " + (st.message || "同步失败，有改动时会自动重试");
  const at = SYNC.lastSyncAt();
  if (at) return "☁️ 进度已同步 · 上次 " + new Date(at).toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" });
  return "已登录，进度将在有改动时自动同步";
}
function mountAccountCard() {
  const host = document.getElementById("account-card");
  if (!host || typeof AUTH === "undefined" || !AUTH.ready()) return;
  const draw = () => {
    const u = AUTH.user();
    host.setAttribute("aria-busy", String(__accountLogin.pending));
    if (__accountLogin.pending) {
      host.innerHTML = `<div role="status" aria-live="polite"><h2 id="account-heading">正在登录…</h2><p class="muted">正在验证邮件中的登录链接，请稍候。学习进度会继续保留在本机。</p></div>`;
      return;
    }
    if (!u) {
      host.innerHTML = `<div>
          <h2 id="account-heading">学习账号 · 进度云同步</h2>
          <p class="muted">邮箱登录，无需密码。点击邮件中的登录链接即可；如邮件提供六位验证码，也可在此输入。登录后进度自动备份到云端，不登录则保存在本机浏览器。</p>
        </div>
        <form id="acct-form" class="account-form">
          <label class="sr-only" for="acct-email">邮箱</label>
          <input id="acct-email" type="email" required autocomplete="email" placeholder="你的邮箱，如 you@example.com">
          <button type="submit" class="entry-btn entry-primary">发送登录邮件</button>
        </form>
        <form id="acct-code-form" class="account-form" hidden>
          <label class="sr-only" for="acct-code">验证码</label>
          <input id="acct-code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" pattern="\\d{6}" placeholder="如邮件提供，可输入六位验证码">
          <button type="submit" class="entry-btn entry-primary">登录并同步</button>
        </form>
        <p class="muted account-msg" id="acct-msg" role="status"></p>`;
      const form = host.querySelector("#acct-form"), codeForm = host.querySelector("#acct-code-form"), msg = host.querySelector("#acct-msg");
      let email = "", cooldown = 0, cdTimer = null;
      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (cooldown > 0) return;
        const btn = form.querySelector("button");
        email = host.querySelector("#acct-email").value.trim();
        btn.disabled = true; msg.textContent = "正在发送…";
        try {
          await AUTH.sendCode(email);
          msg.textContent = "登录邮件已发往 " + email + "。请点击邮件中的登录链接；如邮件内有六位验证码，也可在下方输入。未收到时可检查垃圾邮件文件夹。";
          codeForm.hidden = false;
          host.querySelector("#acct-code").focus();
          cooldown = 60;
          btn.textContent = "重新发送（60s）";
          cdTimer = setInterval(() => {
            cooldown--;
            if (cooldown <= 0) { clearInterval(cdTimer); btn.disabled = false; btn.textContent = "重新发送登录邮件"; }
            else btn.textContent = "重新发送（" + cooldown + "s）";
          }, 1000);
        } catch (err) { msg.textContent = "⚠️ " + err.message; btn.disabled = false; }
      });
      codeForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const btn = codeForm.querySelector("button");
        btn.disabled = true; msg.textContent = "正在登录…";
        try {
          await AUTH.verifyCode(email, host.querySelector("#acct-code").value);
          clearInterval(cdTimer);
        } catch (err) { msg.textContent = "⚠️ " + err.message; btn.disabled = false; }
      });
    } else {
      host.innerHTML = `<div>
          <h2 id="account-heading">学习账号 · ${escapeHTML(u.email)}</h2>
          <p class="muted" id="acct-sync-status" role="status">${syncStatusText(SYNC.status())}</p>
        </div>
        <div class="account-actions">
          <button type="button" id="acct-sync" class="entry-btn entry-ghost">立即同步</button>
          <button type="button" id="acct-logout" class="entry-btn entry-ghost">退出登录</button>
        </div>`;
      host.querySelector("#acct-sync").addEventListener("click", async (e) => {
        e.target.disabled = true;
        try { await SYNC.syncNow(); } finally { if (e.target.isConnected) e.target.disabled = false; }
      });
      host.querySelector("#acct-logout").addEventListener("click", async () => {
        if (confirm("退出登录？本机上的进度会保留，但不会再自动云同步。")) await AUTH.signOut();
      });
    }
    if (__accountLogin.error) host.insertAdjacentHTML("afterbegin", `<p class="banner err" role="alert">${escapeHTML(__accountLogin.error)}</p>`);
  };
  draw();
  if (!__acctSubscribed) {
    __acctSubscribed = true;
    AUTH.onChange((u) => { if (u && !__accountLogin.pending) __accountLogin.error = ""; if (document.getElementById("account-card")) mountAccountCard(); });
    SYNC.onStatus((st) => { const el = document.getElementById("acct-sync-status"); if (el) el.textContent = syncStatusText(st); });
  }
}

/* ---------- 路由 ---------- */
function render() {
  renderModeSwitch();
  const parts = (location.hash || "#/").split("/");
  const page = __accountLogin.pending ? "learn" : parts[1] || "";
  const arg = parts[2];
  window.scrollTo(0, 0);
  if (location.hash === "#main-content") { document.getElementById("main-content").focus(); return; }
  SearchUI.dispose();
  const mode = Mode.get();
  document.querySelectorAll(".nav-link").forEach((a) => {
    const dm = a.dataset.mode || "all";
    a.style.display = dm === "all" || dm === mode ? "" : "none";
    a.classList.toggle(
      "active",
      a.dataset.page === (page === "learn" ? "home" : !page || page === "qa" ? "qa" : page)
    );
    if (a.classList.contains("active")) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
  });
  if (page === "course") viewCourse(+(arg || 1), parts[3]);
  else if (page === "exercises") viewExercises(arg ? +arg : undefined);
  else if (page === "exercise") viewExercise(+(arg || 1));
  else if (page === "project") viewProject(+arg);
  else if (page === "playground") viewPlayground();
  else if (page === "errors") viewErrors(arg ? +arg : undefined);
  else if (page === "me") viewMe();
  else if (page === "feedback") viewFeedback();
  else if (page === "admin") viewAdmin();
  else if (!page || page === "qa") SearchUI.mount($app, { focusAnswer: page === "qa" });
  else if (page === "learn") viewHome();
  else if (page === "ai-settings") viewQA();
  else if (page === "cheatsheet") { if (arg) viewCheatTopic(arg); else viewCheatsheet(); }
  else if (page) viewMissing();
  if(page && !["qa","ai-settings"].includes(page))$app.insertAdjacentHTML("afterbegin",SearchUI.returnLink());
  $app.insertAdjacentHTML("beforeend", metaFooterHTML());
  document.title = ($app.querySelector("h1,h2")?.textContent || "首页") + " · Python 新手学堂";
  $app.querySelectorAll("h1").forEach(h => h.setAttribute("tabindex", "-1"));
  if (page === "course" && parts[3]) document.getElementById("section-" + parts[3])?.focus({preventScroll:true, focusVisible:false});
  else if (page === "errors" && arg) { const target=document.getElementById("error-"+arg);target?.focus({preventScroll:true, focusVisible:false});target?.scrollIntoView({block:"start"}); }
  else if (page !== "qa") $app.querySelector("h1")?.focus({preventScroll:true, focusVisible:false});
  if (page === "learn") mountAccountCard();
  storageNotice();
}
/* 页面切换动画：旧页隐去 -> 渲染新页 -> 浮现 */
let __pageAnimBusy = false;
function renderAnimated() {
  if (__pageAnimBusy || window.matchMedia("(prefers-reduced-motion: reduce)").matches) { render(); return; }
  __pageAnimBusy = true;
  $app.classList.add("page-exit");
  setTimeout(() => {
    render();
    $app.classList.remove("page-exit");
    $app.classList.add("page-enter");
    setTimeout(() => { $app.classList.remove("page-enter"); __pageAnimBusy = false; }, 280);
  }, 160);
}
window.addEventListener("hashchange", renderAnimated);
(async () => {
  if (typeof AUTH !== "undefined" && AUTH.ready && AUTH.ready() && AUTH.hasRedirect()) {
    __accountLogin = { pending: true, error: "" };
    render();
    try { await AUTH.handleRedirect(); }
    catch (e) { __accountLogin.error = e.message || "登录链接处理失败，请重新发送登录邮件"; }
    finally { __accountLogin.pending = false; }
  }
  render();
  if (typeof AUTH !== "undefined" && AUTH.ready && AUTH.ready() && typeof SYNC !== "undefined") SYNC.init();
})();

/* Python 环境预热：页面打开后利用浏览器空闲时间后台加载 Pyodide，首次点「运行」基本零等待 */
if ("requestIdleCallback" in window) {
  requestIdleCallback(() => PyRunner.ensure().catch(() => {}), { timeout: 5000 });
} else {
  setTimeout(() => PyRunner.ensure().catch(() => {}), 2000);
}

/* Offline readiness is shown only after the complete same-origin cache installs. */
let offlineReady = false;
function showNetworkStatus(message) {
  const element = document.getElementById("network-status");
  if (!element) return;
  element.textContent = message || (offlineReady ? (navigator.onLine ? "离线资源已准备，可断网学习；进度仍保存在本机。" : "当前离线：课程、练习和 Python 可用；外部链接与大模型需联网。") : "正在准备离线资源，首次约需下载 17 MB；完成前请保持联网。");
}
window.addEventListener("online", () => showNetworkStatus());
window.addEventListener("offline", () => showNetworkStatus(offlineReady ? "当前离线：课程、练习和 Python 可用；外部链接与大模型需联网。" : "当前离线，资源尚未准备完整；请恢复网络后刷新重试。"));
if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol)) {
  navigator.serviceWorker.addEventListener("message", event => {
    if (event.data?.type === "OFFLINE_READY") { offlineReady = true; showNetworkStatus(); }
  });
  let applyingUpdate = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => { if (applyingUpdate) location.reload(); });
  navigator.serviceWorker.register("sw.js", {updateViaCache:"none"}).then(registration => {
    const showUpdate = () => {
      const notice = document.getElementById("update-notice");
      if (!(notice && registration.waiting && navigator.serviceWorker.controller)) return;
      notice.hidden = false;
      /* 版本号对比：带时间戳的请求不命中 SW 缓存，可拿到线上最新 app.js */
      const label = notice.querySelector(".upd-ver");
      if (label && !label.textContent) {
        fetch("js/app.js?u=" + Date.now()).then((r) => r.text()).then((t) => {
          const m = t.match(/release:\s*"v([\d.]+)"/);
          if (m) label.textContent = "（v" + (SITE_META.release || "").replace(/^v/, "") + " → v" + m[1] + "）";
        }).catch(() => {});
      }
    };
    const apply = document.getElementById("apply-update");
    if (apply) apply.onclick = () => {
      if (!registration.waiting) return;
      applyingUpdate = true; apply.disabled = true;
      registration.waiting.postMessage({type:"APPLY_UPDATE"});
    };
    showUpdate();
    if (registration.active) registration.active.postMessage({type:"CHECK_OFFLINE"});
    const watch = worker => worker?.addEventListener("statechange", () => {
      if (worker.state === "installed") showUpdate();
      if (worker.state === "activated") worker.postMessage({type:"CHECK_OFFLINE"});
      if (worker.state === "redundant" && !offlineReady) showNetworkStatus("离线资源准备失败；请保持联网并刷新重试。课程仍可在线使用。");
    });
    watch(registration.installing);
    registration.addEventListener("updatefound", () => watch(registration.installing));
  }).catch(() => showNetworkStatus("无法准备离线资源，请保持联网使用。"));
} else showNetworkStatus("当前环境不支持离线缓存，请通过 HTTP/HTTPS 访问。" );
