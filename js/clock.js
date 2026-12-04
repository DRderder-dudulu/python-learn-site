/* 时钟与专注 · 悬浮模块：右下角常显数码管时钟卡片，点击展开番茄钟 / 正计时 / 倒计时
   数码管为 SVG 七段方案（样式借鉴 imsyy/home · MIT License，与作者个人主页同款）。
   常驻全局（挂在 body，不随路由销毁）；计时状态存模块变量，切页面/收起展开均不丢。
   番茄钟/倒计时运行时：浏览器标题栏加前缀提醒；折叠卡片不显示剩余时间，点击展开查看。
   卡片与面板都可拖拽移动（位置记忆在本地），也可隐藏成右下角小圆点，点圆点唤回。 */
(function () {
  "use strict";

  /* ===== 七段数码管（SVG） ===== */
  var SEG_MAP = { "0": "abcdef", "1": "bc", "2": "abged", "3": "abgcd", "4": "fgbc", "5": "afgcd", "6": "afgedc", "7": "abc", "8": "abcdefg", "9": "abcdfg" };
  var SEG_POS = { a: [5, 0, "h"], b: [40, 5, "v"], c: [40, 45, "v"], d: [5, 80, "h"], e: [0, 45, "v"], f: [0, 5, "v"], g: [5, 40, "h"] };
  var SEG_H = "4,0 34,0 38,4 34,8 4,8 0,4";
  var SEG_V = "4,0 8,4 8,34 4,38 0,34 0,4";
  var COLON = '<svg viewBox="0 0 16 88" class="sc" aria-hidden="true"><circle cx="8" cy="26" r="5"/><circle cx="8" cy="62" r="5"/></svg>';
  var DOT = '<svg viewBox="0 0 16 88" class="sc" aria-hidden="true"><circle cx="8" cy="76" r="5"/></svg>';
  function pad2(n) { return (n < 10 ? "0" : "") + n; }
  function segDigit(d) {
    var on = SEG_MAP[d] || "", s = '<svg viewBox="0 0 48 88" class="sd" aria-hidden="true">';
    for (var k in SEG_POS) {
      var p = SEG_POS[k];
      s += '<polygon points="' + (p[2] === "h" ? SEG_H : SEG_V) + '" transform="translate(' + p[0] + "," + p[1] + ')"' + (on.indexOf(k) >= 0 ? ' class="on"' : "") + "/>";
    }
    return s + "</svg>";
  }
  /* "12:34" / "01:23.4" → 数码管 HTML 串（支持冒号与小数点） */
  function segText(str) {
    var s = "";
    for (var i = 0; i < str.length; i++) s += str[i] === ":" ? COLON : str[i] === "." ? DOT : segDigit(str[i]);
    return s;
  }

  var WK = ["星期日", "星期一", "星期二", "星期三", "星期四", "星期五", "星期六"];

  /* ===== 提示音（Web Audio，无外部文件，离线可用） ===== */
  var actx = null;
  function beep(times, freq) {
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      if (actx.state === "suspended") actx.resume();
      for (var i = 0; i < times; i++) {
        var o = actx.createOscillator(), g = actx.createGain();
        o.connect(g); g.connect(actx.destination);
        o.type = "sine"; o.frequency.value = freq;
        var t = actx.currentTime + i * 0.3;
        g.gain.setValueAtTime(0.001, t);
        g.gain.exponentialRampToValueAtTime(0.4, t + 0.03);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
        o.start(t); o.stop(t + 0.27);
      }
    } catch (e) { /* 无音频环境时静默跳过 */ }
  }

  /* ===== 状态（模块级变量：收起/切页面计时仍在走，按时间戳恢复） ===== */
  var S = {
    tab: "pomodoro",
    clockKey: "",
    pomo: { phase: "work", running: false, endAt: 0, remainMs: 25 * 60000, workMin: 25, breakMin: 5 },
    sw: { running: false, startAt: 0, accMs: 0, laps: [] },
    cd: { running: false, endAt: 0, remainMs: 10 * 60000, setMin: 10, done: false },
    pos: null, suppressClick: false,
  };

  function todayKey() { var d = new Date(); return "pyx.pomo." + d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate()); }
  var pomoCounts = Object.create(null);
  function pomoToday() {
    var key = todayKey(), saved = 0;
    try { saved = Number(localStorage.getItem(key)) || 0; } catch (e) {}
    return Math.max(Number.isFinite(saved) && saved >= 0 ? saved : 0, pomoCounts[key] || 0);
  }

  var timer = null, root = null, handle = null;

  /* ===== 番茄钟 ===== */
  function pomoPhaseMs(phase) { return (phase === "work" ? S.pomo.workMin : S.pomo.breakMin) * 60000; }
  function pomoRemain() { return S.pomo.running ? Math.max(0, S.pomo.endAt - Date.now()) : S.pomo.remainMs; }
  function pomoToggle() {
    var p = S.pomo;
    if (p.running) { p.remainMs = Math.max(0, p.endAt - Date.now()); p.running = false; }
    else {
      if (p.remainMs <= 0) p.remainMs = pomoPhaseMs(p.phase);
      p.endAt = Date.now() + p.remainMs; p.running = true;
    }
    paintPanel();
  }
  function pomoReset() {
    S.pomo.running = false; S.pomo.phase = "work"; S.pomo.remainMs = pomoPhaseMs("work");
    paintPanel();
  }
  /* 推进到下一阶段（工作→休息→工作）；work 完成时今日计数 +1 */
  function pomoAdvance() {
    var p = S.pomo;
    if (p.phase === "work") {
      var key = todayKey(), count = pomoToday() + 1;
      pomoCounts[key] = count;
      try { localStorage.setItem(key, String(count)); } catch (e) {}
      p.phase = "break"; beep(3, 660);
    } else { p.phase = "work"; beep(2, 880); }
    p.remainMs = pomoPhaseMs(p.phase);
    if (p.running) p.endAt = Date.now() + p.remainMs;
    flashPanel(); paintPanel();
  }

  /* ===== 正计时 ===== */
  function swMs() { return S.sw.accMs + (S.sw.running ? Date.now() - S.sw.startAt : 0); }
  function swToggle() {
    var w = S.sw;
    if (w.running) { w.accMs += Date.now() - w.startAt; w.running = false; }
    else { w.startAt = Date.now(); w.running = true; }
    paintPanel();
  }
  function swReset() { S.sw.running = false; S.sw.accMs = 0; S.sw.laps = []; paintPanel(); }
  function swLap() { S.sw.laps.unshift(swMs()); if (S.sw.laps.length > 10) S.sw.laps.pop(); paintPanel(); }

  /* ===== 倒计时 ===== */
  function cdRemain() { return S.cd.running ? Math.max(0, S.cd.endAt - Date.now()) : S.cd.remainMs; }
  function cdSet(min) {
    min = Math.max(1, Math.min(180, Math.round(min) || 1));
    S.cd.setMin = min; S.cd.remainMs = min * 60000; S.cd.running = false; S.cd.done = false;
    paintPanel();
  }
  function cdToggle() {
    var c = S.cd;
    if (c.done) { c.done = false; c.remainMs = c.setMin * 60000; }
    if (c.running) { c.remainMs = Math.max(0, c.endAt - Date.now()); c.running = false; }
    else {
      if (c.remainMs <= 0) c.remainMs = c.setMin * 60000;
      c.endAt = Date.now() + c.remainMs; c.running = true;
    }
    paintPanel();
  }
  function cdReset() { S.cd.running = false; S.cd.done = false; S.cd.remainMs = S.cd.setMin * 60000; paintPanel(); }

  /* ===== 格式化 ===== */
  /* 毫秒 → "mm:ss"（≥1 小时为 "hh:mm:ss"），番茄钟/倒计时用 */
  function fmtMs(ms) {
    var s = Math.ceil(ms / 1000);
    var h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), ss = s % 60;
    return h > 0 ? pad2(h) + ":" + pad2(m) + ":" + pad2(ss) : pad2(m) + ":" + pad2(ss);
  }
  /* 毫秒 → "mm:ss.d"，正计时用 */
  function fmtSw(ms) {
    var t = Math.floor(ms / 100), d = t % 10, s = Math.floor(t / 10);
    var h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), ss = s % 60;
    return h > 0 ? pad2(h) + ":" + pad2(m) + ":" + pad2(ss) : pad2(m) + ":" + pad2(ss) + "." + d;
  }

  /* ===== 渲染 ===== */
  function flashPanel() {
    var p = root && root.querySelector("#tmr-panel");
    if (!p) return;
    p.classList.remove("tmr-flash"); void p.offsetWidth; p.classList.add("tmr-flash");
  }

  function paintTabs() {
    if (!root) return;
    root.querySelectorAll(".tmr-tabs button").forEach(function (b) {
      b.classList.toggle("active", b.dataset.tab === S.tab);
    });
  }

  /* 面板骨架（按钮区重建）；tick 只更新 #tmr-big 数字，避免打断点击 */
  function paintPanel() {
    if (!root) return;
    var panel = root.querySelector("#tmr-panel");
    if (!panel) return;
    var html = "";
    if (S.tab === "pomodoro") {
      var p = S.pomo, stage = p.phase === "work" ? "🍅 专注中" : "☕ 休息中";
      html = '<div class="tmr-stage">' + stage + ' · 今日完成 <b>' + pomoToday() + "</b> 个番茄</div>" +
        '<div class="tmr-big" id="tmr-big"></div>' +
        '<div class="tmr-controls">' +
        '<button class="run-btn" id="tmr-toggle">' + (p.running ? "暂停" : "开始") + "</button>" +
        '<button id="tmr-reset">重置</button>' +
        '<button id="tmr-skip">跳过本段</button></div>' +
        '<div class="tmr-settings">专注 <input type="number" id="pomo-work" min="1" max="99" value="' + p.workMin + '"> 分钟 · 休息 <input type="number" id="pomo-break" min="1" max="30" value="' + p.breakMin + '"> 分钟</div>';
    } else if (S.tab === "stopwatch") {
      var lapsHtml = S.sw.laps.length
        ? '<ol class="tmr-laps">' + S.sw.laps.map(function (l) { return "<li>" + fmtSw(l) + "</li>"; }).join("") + "</ol>" : "";
      html = '<div class="tmr-stage">⏱ 正计时（秒表）</div>' +
        '<div class="tmr-big" id="tmr-big"></div>' +
        '<div class="tmr-controls">' +
        '<button class="run-btn" id="tmr-toggle">' + (S.sw.running ? "暂停" : "开始") + "</button>" +
        '<button id="tmr-lap"' + (S.sw.running ? "" : " disabled") + ">计次</button>" +
        '<button id="tmr-reset">重置</button></div>' + lapsHtml;
    } else {
      var c = S.cd;
      html = '<div class="tmr-stage">' + (c.done ? "⏰ 时间到！" : "⏳ 倒计时") + "</div>" +
        '<div class="tmr-big" id="tmr-big"></div>' +
        '<div class="tmr-controls">' +
        '<button class="run-btn" id="tmr-toggle">' + (c.done ? "再来一次" : c.running ? "暂停" : "开始") + "</button>" +
        '<button id="tmr-reset">重置</button></div>' +
        '<div class="tmr-settings">' +
        [1, 5, 10, 15, 25].map(function (m) {
          return '<button class="cd-preset' + (c.setMin === m && !c.running ? " active" : "") + '" data-min="' + m + '">' + m + " 分钟</button>";
        }).join("") +
        ' <input type="number" id="cd-min" min="1" max="180" value="' + c.setMin + '"> 分钟</div>';
    }
    panel.innerHTML = html;
    paintBig(true);

    var $ = function (id) { return panel.querySelector(id); };
    if (S.tab === "pomodoro") {
      $("#tmr-toggle").addEventListener("click", pomoToggle);
      $("#tmr-reset").addEventListener("click", pomoReset);
      $("#tmr-skip").addEventListener("click", pomoAdvance);
      $("#pomo-work").addEventListener("change", function (e) {
        S.pomo.workMin = Math.max(1, Math.min(99, Math.round(+e.target.value) || 25));
        if (!S.pomo.running && S.pomo.phase === "work") S.pomo.remainMs = pomoPhaseMs("work");
        paintPanel();
      });
      $("#pomo-break").addEventListener("change", function (e) {
        S.pomo.breakMin = Math.max(1, Math.min(30, Math.round(+e.target.value) || 5));
        if (!S.pomo.running && S.pomo.phase === "break") S.pomo.remainMs = pomoPhaseMs("break");
        paintPanel();
      });
    } else if (S.tab === "stopwatch") {
      $("#tmr-toggle").addEventListener("click", swToggle);
      $("#tmr-lap").addEventListener("click", swLap);
      $("#tmr-reset").addEventListener("click", swReset);
    } else {
      $("#tmr-toggle").addEventListener("click", cdToggle);
      $("#tmr-reset").addEventListener("click", cdReset);
      panel.querySelectorAll(".cd-preset").forEach(function (b) {
        b.addEventListener("click", function () { cdSet(+b.dataset.min); });
      });
      $("#cd-min").addEventListener("change", function (e) { cdSet(+e.target.value); });
    }
  }

  /* 只更新大数字（key 不变则跳过，避免无谓重绘） */
  var bigKey = "";
  function paintBig(force) {
    if (!root) return;
    var big = root.querySelector("#tmr-big");
    if (!big) return;
    var text = "";
    if (S.tab === "pomodoro") text = fmtMs(pomoRemain());
    else if (S.tab === "stopwatch") text = fmtSw(swMs());
    else text = fmtMs(cdRemain());
    if (force || text !== bigKey) { bigKey = text; big.innerHTML = segText(text); }
  }

  /* 折叠卡片不显示计时时间（点击展开才可见），仅保留「有计时在跑」的高亮提示 */
  function paintMiniHint() {
    if (!root) return;
    var mini = root.querySelector("#cw-mini");
    if (!mini) return;
    mini.classList.toggle("active-timer", !!(S.pomo.running || S.cd.running || S.cd.done));
  }

  /* 标题栏前缀（保留页面原标题）："24:30 🍅 | 01 · 打印、注释与变量 · Python 新手学堂" */
  var lastTitle = "", baseTitle = "";
  function paintTitle() {
    var prefix = "";
    if (S.pomo.running) prefix = fmtMs(pomoRemain()) + (S.pomo.phase === "work" ? " 🍅" : " ☕");
    else if (S.cd.running) prefix = fmtMs(cdRemain()) + " ⏳";
    else if (S.cd.done) prefix = "⏰ 时间到";
    if (document.title !== lastTitle) baseTitle = document.title; /* 页面切换后 render() 改了标题 */
    var next = prefix ? prefix + " | " + baseTitle : baseTitle;
    if (document.title !== next) document.title = next;
    lastTitle = next;
  }

  /* ===== 主 tick（100ms） ===== */
  function tick() {
    if (!root) return;
    /* 时钟（秒变才重建，折叠/展开两处同步） */
    var d = new Date();
    var key = pad2(d.getHours()) + pad2(d.getMinutes()) + pad2(d.getSeconds());
    if (key !== S.clockKey) {
      S.clockKey = key;
      var txt = key.slice(0, 2) + ":" + key.slice(2, 4) + ":" + key.slice(4, 6);
      var mini = root.querySelector("#cw-mini-clock");
      if (mini) mini.innerHTML = segText(txt);
      var tEl = root.querySelector("#clk-time");
      if (tEl) tEl.innerHTML = segText(txt);
      var dEl = root.querySelector("#clk-date");
      if (dEl) dEl.textContent = d.getFullYear() + " 年 " + pad2(d.getMonth() + 1) + " 月 " + pad2(d.getDate()) + " 日 " + WK[d.getDay()];
    }
    /* 番茄钟阶段推进（自动进入下一段并继续计时） */
    if (S.pomo.running && Date.now() >= S.pomo.endAt) pomoAdvance();
    /* 倒计时结束 */
    if (S.cd.running && Date.now() >= S.cd.endAt) {
      S.cd.running = false; S.cd.remainMs = 0; S.cd.done = true;
      beep(4, 880); flashPanel(); paintPanel();
    }
    paintBig(false);
    paintMiniHint();
    paintTitle();
  }

  /* ===== 展开 / 收起（记忆偏好） ===== */
  function setExpanded(on) {
    var mini = root.querySelector("#cw-mini"), full = root.querySelector("#cw-full");
    mini.hidden = on; full.hidden = !on;
    try { localStorage.setItem("pyx.clock.expanded", on ? "1" : "0"); } catch (e) {}
    if (on) { paintTabs(); paintPanel(); }
    if (on && S.pos) { applyPos(S.pos, false); } /* 展开后尺寸变化，重新夹回视口内 */
    if (!on && S.pos) applyPos(S.pos, false);
  }

  /* ===== 位置（可拖拽移动）与显隐（可隐藏） ===== */
  var POS_KEY = "pyx.clock.pos", HID_KEY = "pyx.clock.hidden", EDGE = 8;

  function loadPos() {
    try {
      var p = JSON.parse(localStorage.getItem(POS_KEY) || "");
      if (p && typeof p.x === "number" && typeof p.y === "number") return p;
    } catch (e) {}
    return null;
  }

  /* 确定性尺寸：mini 实测（隐藏时兜底 420×138）；面板 CSS 固定宽 324，高实测或兜底 */
  function currentSize() {
    var full = root.querySelector("#cw-full");
    if (full && !full.hidden) return { w: 324, h: full.offsetHeight || 480 };
    var mini = root.querySelector("#cw-mini");
    return { w: (mini && mini.offsetWidth) || 420, h: (mini && mini.offsetHeight) || 138 };
  }

  /* x/y = 卡片左上角相对视口的坐标；null 时交回 CSS 默认（右下角） */
  function applyPos(p, persist) {
    if (!root) return;
    if (!p) {
      root.style.left = root.style.top = root.style.right = root.style.bottom = "";
      S.pos = null;
      return;
    }
    var vw = document.documentElement.clientWidth, vh = document.documentElement.clientHeight;
    var sz = currentSize(), w = sz.w, h = sz.h;
    p = { x: Math.max(EDGE, Math.min(p.x, vw - w - EDGE)), y: Math.max(EDGE, Math.min(p.y, vh - h - EDGE)) };
    root.style.left = p.x + "px"; root.style.top = p.y + "px";
    root.style.right = "auto"; root.style.bottom = "auto";
    S.pos = p;
    if (persist) { try { localStorage.setItem(POS_KEY, JSON.stringify(p)); } catch (e) {} }
  }

  /* 拖动 el 即可移动整个 widget：按钮不触发；位移 >4px 判为拖拽并抑制随后的 click */
  function makeDraggable(el) {
    if (!el) return;
    el.addEventListener("pointerdown", function (e) {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      if (e.target.closest && e.target.closest("button")) return;
      var rect = root.getBoundingClientRect();
      var sx = e.clientX, sy = e.clientY, ox = rect.left, oy = rect.top, moved = false;
      try { el.setPointerCapture(e.pointerId); } catch (err) {}
      function move(ev) {
        var dx = ev.clientX - sx, dy = ev.clientY - sy;
        if (!moved && Math.abs(dx) + Math.abs(dy) < 5) return;
        moved = true;
        root.classList.add("cw-dragging");
        applyPos({ x: ox + dx, y: oy + dy }, false);
      }
      function up() {
        el.removeEventListener("pointermove", move);
        el.removeEventListener("pointerup", up);
        el.removeEventListener("pointercancel", up);
        try { el.releasePointerCapture(e.pointerId); } catch (err) {}
        root.classList.remove("cw-dragging");
        if (moved) {
          applyPos(S.pos, true);
          S.suppressClick = true;
          setTimeout(function () { S.suppressClick = false; }, 0);
        }
      }
      el.addEventListener("pointermove", move);
      el.addEventListener("pointerup", up);
      el.addEventListener("pointercancel", up);
    });
  }

  /* 隐藏：widget 收起，只留右下角小圆点；计时逻辑与标题前缀照常运行 */
  function setHidden(on) {
    if (root) root.style.display = on ? "none" : "";
    if (handle) handle.style.display = on ? "" : "none";
    try { localStorage.setItem(HID_KEY, on ? "1" : "0"); } catch (e) {}
  }

  /* ===== 初始化：挂 body，常驻全局 ===== */
  function mount() {
    if (document.getElementById("pyx-clock-widget")) return;
    root = document.createElement("div");
    root.id = "pyx-clock-widget";
    root.innerHTML =
      '<div class="cw-mini" id="cw-mini" role="button" tabindex="0" aria-label="时钟与专注工具，点击展开，可拖动移动" title="时钟与专注 · 点击展开 · 按住拖动移动">' +
        '<div class="cw-mini-clock" id="cw-mini-clock"></div>' +
      '</div>' +
      '<div class="cw-full" id="cw-full" role="dialog" aria-label="时钟与专注工具" hidden>' +
        '<div class="cw-full-head" title="按住标题栏拖动时钟"><span>⏱ 时钟与专注</span><span class="cw-head-btns">' +
          '<button id="cw-hide" aria-label="隐藏时钟" title="隐藏时钟（点右下角小圆点唤回）">–</button>' +
          '<button id="cw-collapse" aria-label="收起" title="收起">×</button></span></div>' +
        '<div class="clk-date" id="clk-date"></div>' +
        '<div class="clk-time" id="clk-time"></div>' +
        '<div class="tmr-tabs" role="tablist" aria-label="计时工具选择">' +
          '<button data-tab="pomodoro" role="tab">🍅 番茄钟</button>' +
          '<button data-tab="stopwatch" role="tab">⏱ 正计时</button>' +
          '<button data-tab="countdown" role="tab">⏳ 倒计时</button>' +
        '</div>' +
        '<div id="tmr-panel"></div>' +
      '</div>';
    document.body.appendChild(root);

    var mini = root.querySelector("#cw-mini");
    mini.addEventListener("click", function () { if (!S.suppressClick) setExpanded(true); });
    mini.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setExpanded(true); } });
    root.querySelector("#cw-collapse").addEventListener("click", function () { setExpanded(false); });
    root.querySelector("#cw-hide").addEventListener("click", function () { setHidden(true); });
    makeDraggable(mini);
    makeDraggable(root.querySelector(".cw-full-head")); /* 整行标题可拖动，按钮由 makeDraggable 排除；正文保留滚动。 */

    /* 隐藏态的唤回把手：右下角小圆点，仅在隐藏时出现 */
    handle = document.createElement("button");
    handle.id = "pyx-clock-handle";
    handle.type = "button";
    handle.setAttribute("aria-label", "唤回时钟与专注工具");
    handle.title = "唤回时钟与专注工具";
    handle.style.display = "none";
    handle.addEventListener("click", function () { setHidden(false); });
    document.body.appendChild(handle);

    S.pos = loadPos();
    applyPos(S.pos, false);
    var hidden = false;
    try { hidden = localStorage.getItem(HID_KEY) === "1"; } catch (e) {}
    setHidden(hidden);
    window.addEventListener("resize", function () { if (S.pos) applyPos(S.pos, false); });
    root.querySelectorAll(".tmr-tabs button").forEach(function (b) {
      b.addEventListener("click", function () { S.tab = b.dataset.tab; paintTabs(); paintPanel(); });
    });

    var expanded = false;
    try { expanded = localStorage.getItem("pyx.clock.expanded") === "1"; } catch (e) {}
    setExpanded(expanded);
    tick();
    timer = setInterval(tick, 100);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount);
  else mount();
})();
