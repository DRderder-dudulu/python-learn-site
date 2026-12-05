/* A single account surface survives route changes, including mail drafts and cooldowns. */
const AccountMenu = (() => {
  let initialized = false, state = { pending: false, error: "" }, drawn = "", intent = "login";
  let emailDraft = "", sentEmail = "", message = "", resendAt = 0, sending = false, cooldownTimer;
  let studyKey = "";
  let identityId = null, visitorGeneration = 0;
  const $ = id => document.getElementById(id);
  const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const icon = (name) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${{
    user:'<circle cx="12" cy="8" r="3.5"/><path d="M5 21v-2a7 7 0 0 1 14 0v2"/>',
    calendar:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 11h18m-13 5 3 3 5-5"/>',
    cloud:'<path d="M7 18a5 5 0 1 1 1-10 6 6 0 0 1 11 2 4 4 0 0 1-1 8M12 12v9m-3-3 3 3 3-3"/>',
    logout:'<path d="M9 4H4v16h5m6-12 4 4-4 4m-7-4h11"/>'
  }[name]}</svg>`;
  function open(focus = true) {
    $("account-panel").hidden = false;
    $("account-toggle").setAttribute("aria-expanded", "true");
    updateStudy();
    if (focus) ($("acct-email") || document.querySelector('#acct-checkin:not(:disabled)') || $("account-feedback")).focus();
  }
  function close(focus = false) {
    $("account-panel").hidden = true;
    $("account-toggle").setAttribute("aria-expanded", "false");
    if (focus) $("account-toggle").focus();
  }
  function syncText() {
    const status = SYNC.status();
    if (status.state === "syncing") return status.message || "正在同步…";
    if (status.state === "fail") return status.message || "同步未完成，记录保留在本机";
    const at = SYNC.lastSyncAt();
    return at ? "进度已同步 · 上次 " + new Date(at).toLocaleTimeString("zh-CN", {hour:"2-digit",minute:"2-digit"}) : "已登录，进度与签到将自动同步";
  }
  function updateSync() {
    if ($("acct-sync-status")) $("acct-sync-status").textContent = syncText();
    if ($("acct-sync")) $("acct-sync").disabled = SYNC.status().state === "syncing";
  }
  function updateStudy() {
    const host = $("acct-study");
    if (!host || !AUTH.user()) return;
    const s = CheckIns.stats(), key = JSON.stringify(s);
    if (studyKey === key) return;
    studyKey = key;
    const hadFocus = $("acct-checkin") === document.activeElement;
    host.innerHTML = `<div class="study-stats"><div><strong><b id="acct-total-days">${s.total}</b><small>天</small></strong><span>累计学习</span></div><div><strong><b id="acct-streak-days">${s.streak}</b><small>天</small></strong><span>连续签到</span></div></div>
      <div class="study-week" role="group" aria-label="最近七天签到">${s.week.map(day => `<span class="study-day${day.checked ? " checked" : ""}${day.today ? " today" : ""}" aria-label="${day.date}${day.checked ? " 已签到" : " 未签到"}"><span aria-hidden="true">${day.checked ? "✓" : "·"}</span><small aria-hidden="true">${day.date.slice(5).replace("-","/")}</small></span>`).join("")}</div>
      <button id="acct-checkin" class="checkin-btn" type="button" ${s.today ? "disabled" : ""}>${icon("calendar")}${s.today ? "今日已签到" : "今日签到"}</button>
      <p id="acct-study-status" class="study-caption" role="status" tabindex="-1">${s.today ? "今天的努力，已经记下了。" : "每天签到，留下一点进步。"}${s.first ? `<br>从 ${s.first.replaceAll("-",".")} 开始 · 按签到日期累计` : ""}</p>
      ${s.storageWarning ? `<p class="banner err" role="alert">${esc(s.storageWarning)}</p>` : ""}`;
    $("acct-checkin").addEventListener("click", () => { CheckIns.checkIn(); updateStudy(); });
    if (hadFocus) ($("acct-checkin").disabled ? $("acct-study-status") : $("acct-checkin")).focus({preventScroll:true});
  }
  function updateIntent() {
    const registering = intent === "register";
    $("account-heading").textContent = registering ? "注册学习账号" : "登录学习账号";
    for (const name of ["login", "register"]) $("acct-"+name).setAttribute("aria-pressed", String(intent === name));
    $("acct-intro").textContent = registering ? "用邮箱开启学习记录。首次验证会创建账号，已有账号可直接登录。" : "邮箱登录，无需密码。首次验证会自动创建账号，学习进度随账号保存。";
    updateCooldown();
  }
  function updateCooldown() {
    const button = document.querySelector("#acct-form button");
    if (!button) return;
    const seconds = Math.max(0, Math.ceil((resendAt - Date.now()) / 1000));
    button.disabled = sending || seconds > 0;
    button.textContent = sending ? "正在发送…" : seconds ? `重新发送（${seconds}s）` : sentEmail ? "重新发送登录邮件" : intent === "register" ? "发送注册邮件" : "发送登录邮件";
    if (!seconds && !sending) { clearInterval(cooldownTimer); cooldownTimer = null; }
  }
  function guestHTML() {
    return `<div class="account-welcome">${icon("user")}<h2 id="account-heading">登录学习账号</h2><p id="acct-intro"></p></div>
      <div class="account-intents" aria-label="账号操作"><button id="acct-login" type="button" aria-pressed="true">登录</button><button id="acct-register" type="button" aria-pressed="false">注册</button></div>
      <form id="acct-form" class="account-form"><label for="acct-email">邮箱地址</label><input id="acct-email" type="email" required autocomplete="email" placeholder="you@example.com"><button type="submit" class="entry-btn entry-primary">发送登录邮件</button></form>
      <p class="account-mail-hint">点击邮件中的登录链接即可；如邮件提供六位验证码，也可在此输入。不登录也能继续在本机学习。</p>
      <form id="acct-code-form" class="account-form" ${sentEmail ? "" : "hidden"}><label for="acct-code">邮件中的六位验证码（如有）</label><input id="acct-code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" pattern="\\d{6}" placeholder="六位验证码"><button type="submit" class="entry-btn entry-ghost">登录并同步</button></form>
      <p class="account-msg" id="acct-msg" role="status"></p>`;
  }
  function bindGuest() {
    $("acct-email").value = emailDraft;
    $("acct-msg").textContent = message;
    $("acct-email").addEventListener("input", e => { emailDraft = e.target.value; });
    for (const name of ["login", "register"]) $("acct-"+name).addEventListener("click", () => { intent = name; updateIntent(); });
    updateIntent();
    if (resendAt > Date.now() && !cooldownTimer) cooldownTimer = setInterval(updateCooldown, 1000);
    $("acct-form").addEventListener("submit", async event => {
      event.preventDefault();
      if (sending || resendAt > Date.now()) return;
      const form = event.currentTarget, msg = $("acct-msg");
      const generation = visitorGeneration;
      emailDraft = $("acct-email").value.trim();
      sending = true; message = "正在发送…"; msg.textContent = message; updateCooldown();
      try {
        const email = await AUTH.sendCode(emailDraft);
        if (generation !== visitorGeneration || AUTH.user()) return;
        sentEmail = email;
        resendAt = Date.now() + 60000;
        message = `登录邮件已发往 ${sentEmail}。请点击登录链接；如有六位验证码，也可在下方输入。未收到时请检查垃圾邮件。`;
        if (form.isConnected && !AUTH.user()) { $("acct-code-form").hidden = false; msg.textContent = message; $("acct-code").focus(); }
        clearInterval(cooldownTimer); cooldownTimer = setInterval(updateCooldown, 1000);
      } catch (error) { if (generation === visitorGeneration) { message = "⚠️ " + error.message; if (form.isConnected) msg.textContent = message; } }
      finally { if (generation === visitorGeneration) { sending = false; updateCooldown(); } }
    });
    $("acct-code-form").addEventListener("submit", async event => {
      event.preventDefault();
      const form = event.currentTarget, button = form.querySelector("button"), msg = $("acct-msg");
      if (button.disabled) return;
      button.disabled = true; msg.textContent = "正在登录…";
      try { await AUTH.verifyCode(sentEmail, $("acct-code").value); clearInterval(cooldownTimer); }
      catch (error) { if (form.isConnected) { msg.textContent = "⚠️ " + error.message; button.disabled = false; } }
    });
  }
  function draw() {
    const user = AUTH.user(), host = $("account-card");
    const nextId = user?.userId || null;
    if (nextId !== identityId) {
      identityId = nextId; visitorGeneration++;
      emailDraft = sentEmail = message = ""; intent = "login"; resendAt = 0; sending = false;
      clearInterval(cooldownTimer); cooldownTimer = null;
    }
    const email = typeof user?.email === "string" ? user.email : "";
    const identity = email || "已登录的学习者";
    const avatar = $("account-toggle").querySelector(".account-avatar");
    const initials = user ? Array.from(email.split("@")[0] || "学").slice(0,2).join("").toUpperCase() : "";
    avatar.innerHTML = user ? esc(initials) : icon("user");
    $("account-toggle").setAttribute("aria-label", state.pending ? "正在登录学习账号" : user ? `学习账号：${identity}` : "登录或注册");
    $("account-toggle").classList.toggle("signed-in", !!user);
    const key = JSON.stringify([!!state.pending, state.error, user?.userId || "", user?.email || ""]);
    if (drawn !== key) {
      const restoreFocus = $("account-panel").contains(document.activeElement);
      drawn = key; studyKey = ""; clearInterval(cooldownTimer); cooldownTimer = null;
      $("account-session-actions").innerHTML = "";
      host.setAttribute("aria-busy", String(!!state.pending));
      if (state.pending) host.innerHTML = '<div class="account-welcome" role="status"><h2 id="account-heading">正在登录…</h2><p>正在验证邮件中的登录链接，请稍候。本机学习进度会保留。</p></div>';
      else if (!user) { host.innerHTML = guestHTML(); bindGuest(); }
      else {
        host.innerHTML = `<div class="account-identity"><span class="account-avatar" aria-hidden="true">${esc(initials)}</span><div><h2 id="account-heading">学习账号 · ${esc(identity)}</h2><p>每一点进步，都值得留下。</p></div></div><section id="acct-study" aria-label="学习签到"></section>
          <div class="account-sync"><p id="acct-sync-status" role="status"></p><button id="acct-sync" type="button">${icon("cloud")}立即同步</button></div>`;
        $("account-session-actions").innerHTML = `<button id="acct-logout" class="account-logout" type="button">${icon("logout")}退出登录</button>`;
        $("acct-sync").addEventListener("click", () => SYNC.syncNow());
        $("acct-logout").addEventListener("click", () => { if (confirm("退出登录？本机上的进度会保留，但不会再自动云同步。")) AUTH.signOut(); });
      }
      if (state.error) host.insertAdjacentHTML("afterbegin", `<p class="banner err" role="alert">${esc(state.error)}</p>`);
      if (restoreFocus && !state.pending && !$("account-panel").hidden) {
        updateStudy();
        ($("acct-email") || document.querySelector('#acct-checkin:not(:disabled)') || $("account-feedback")).focus({preventScroll:true});
      }
    }
    updateStudy(); updateSync();
    if (state.pending || state.error) open(false);
  }
  function mount(loginState) {
    if (!$("account-menu") || typeof AUTH === "undefined" || !AUTH.ready()) return;
    state = loginState;
    if (!initialized) {
      initialized = true; $("account-toggle").disabled = false;
      $("account-toggle").addEventListener("click", () => $("account-panel").hidden ? open() : close());
      $("account-close").addEventListener("click", () => close(true));
      document.addEventListener("pointerdown", event => { if (!$("account-menu").contains(event.target)) close(); });
      document.addEventListener("keydown", event => { if (event.key === "Escape" && !$("account-panel").hidden) { event.preventDefault(); close(true); } });
      // Native blur can temporarily expose body before the next control is focused.
      // Only a known destination outside this surface means the user left it.
      $("account-menu").addEventListener("focusout", event => {
        if (event.relatedTarget && !$("account-menu").contains(event.relatedTarget)) close();
      });
      $("account-panel").addEventListener("click", event => { if (event.target.closest("a[href]")) close(); });
      window.addEventListener("hashchange", () => close());
      window.addEventListener("checkin-change", updateStudy);
      document.addEventListener("visibilitychange", updateStudy);
      setInterval(() => { if (!$("account-panel").hidden) updateStudy(); }, 60000);
      AUTH.onChange(user => { if (user && !state.pending) state.error = ""; draw(); });
      SYNC.onStatus(updateSync);
    }
    draw();
  }
  return { mount };
})();
