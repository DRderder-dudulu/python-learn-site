/* Python 学习站 · 学习账号（邮箱验证码登录，Supabase Auth Email OTP）
 * 免密码：输入邮箱 → 点击邮件链接（或使用邮件提供的六位码）→ 验证即注册并登录。
 * 会话存 localStorage（pyx.auth.v1），access_token 到期前自动用 refresh_token 续期。
 * 所有接口都是 Supabase Auth 公开 REST，无需改 Edge Function。 */
const AUTH = (() => {
  const SUPABASE_URL = "https://bbcywajpkwpegwoksofm.supabase.co";
  const SUPABASE_ANON_KEY = "sb_publishable_g1dD4JbO8i-hOqEP7Tatrg_H1FloyTc"; // 与 backend.js 保持一致
  const SKEY = "pyx.auth.v1";
  const REFRESH_AHEAD = 300; // 到期前 5 分钟续期
  const REQUEST_TIMEOUT = 15000;

  const ready = () => !!(SUPABASE_URL && SUPABASE_ANON_KEY);
  const api = (path) => SUPABASE_URL + "/auth/v1" + path;
  async function request(url, options = {}) {
    const controller = new AbortController();
    let abort;
    const cancelled = new Promise((resolve, reject) => { abort = () => reject(new Error("验证等待超时")); controller.signal.addEventListener("abort", abort, { once: true }); });
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT);
    try {
      return await Promise.race([cancelled, (async () => {
        const response = await fetch(url, Object.assign({}, options, { signal: controller.signal }));
        const data = await response.json();
        return { ok: response.ok, status: response.status, data };
      })()]);
    }
    catch (error) { throw new Error(controller.signal.aborted ? "验证等待超时，请检查网络后重试" : "网络不通，请检查网络后重试"); }
    finally { clearTimeout(timer); controller.signal.removeEventListener("abort", abort); }
  }

  /* ---- 会话读写 ---- */
  function parseSession(raw) {
    try {
      const s = JSON.parse(raw || "null");
      if (s && s.access_token && s.refresh_token && s.user_id) return s;
    } catch (e) { /* 忽略 */ }
    return null;
  }
  function sharedState() {
    try { return { readable: true, raw: localStorage.getItem(SKEY) }; }
    catch { return { readable: false }; }
  }
  function observeSharedSession() {
    const next = sharedState();
    if (next.readable && (!observedShared.readable || observedShared.raw !== next.raw)) {
      observedShared = next;
      const updated = parseSession(next.raw);
      if (JSON.stringify(updated) !== JSON.stringify(session)) applySession(updated);
      return true;
    }
    return false;
  }
  function writeSession(s) {
    try {
      const raw = s ? JSON.stringify(s) : null;
      if (s) localStorage.setItem(SKEY, raw);
      else localStorage.removeItem(SKEY);
      observedShared = { readable: true, raw };
    } catch (e) { /* 存储被禁用时仅本次会话有效 */ }
    applySession(s);
  }
  function applySession(s) {
    sessionRevision++;
    session = s;
    listeners.forEach((cb) => { try { cb(user()); } catch (e) { /* 忽略 */ } });
  }

  let observedShared = sharedState();
  let session = parseSession(observedShared.raw);
  let sessionRevision = 0, verificationAttempt = 0;
  const listeners = [];
  let refreshing = null; // 并发去重
  let refreshingFor = null;

  const user = () => { observeSharedSession(); return session ? { email: session.email, userId: session.user_id } : null; };
  const onChange = (cb) => { listeners.push(cb); };
  window.addEventListener("storage", event => {
    if (event.key !== SKEY && event.key !== null) return;
    try { if (event.storageArea && event.storageArea !== localStorage) return; } catch { return; }
    observeSharedSession();
  });

  /* ---- 底层请求 ---- */
  async function post(path, body, token) {
    const headers = { "Content-Type": "application/json", apikey: SUPABASE_ANON_KEY };
    if (token) headers.Authorization = "Bearer " + token;
    let r;
    try {
      r = await request(api(path), { method: "POST", headers, body: JSON.stringify(body) });
    } catch (e) {
      throw new Error("网络不通，请检查网络后重试");
    }
    const data = r.data;
    if (!r.ok) {
      const raw = data.error_description || data.msg || data.message || "";
      let msg = "操作失败（" + r.status + "）";
      if (/invalid.*(otp|token)|expired/i.test(raw)) msg = "验证码不对或已过期，请重新核对（10 分钟内有效）";
      else if (/rate.?limit|too many|security/i.test(raw)) msg = "发送太频繁，请过几分钟再试";
      else if (/email/i.test(raw) && /invalid/i.test(raw)) msg = "邮箱地址看起来不对，请检查";
      else if (raw) msg = raw;
      const err = new Error(msg);
      err.status = r.status;
      throw err;
    }
    return data;
  }

  function toSession(data) {
    return {
      access_token: data.access_token,
      refresh_token: data.refresh_token,
      expires_at: Number(data.expires_at) || Math.floor(Date.now() / 1000) + (Number(data.expires_in) || 3600),
      email: (data.user && data.user.email) || "",
      user_id: data.user && data.user.id,
    };
  }

  /* ---- 发验证码（不存在则自动注册） ---- */
  async function sendCode(email) {
    email = String(email || "").trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("请输入正确的邮箱地址");
    const redirectTo = new URL("./", location.href).href;
    await post("/otp?redirect_to=" + encodeURIComponent(redirectTo), { email, create_user: true });
    return email;
  }

  /* ---- 验证码登录 ---- */
  async function verifyCode(email, code) {
    email = String(email || "").trim().toLowerCase();
    code = String(code || "").trim();
    if (!/^\d{6}$/.test(code)) throw new Error("验证码是邮件里的 6 位数字");
    return verifyCurrent({ type: "email", email, token: code });
  }
  const startVerification = () => {
    if (observeSharedSession()) throw new Error("登录状态已改变，请在当前账号菜单重新操作");
    return { revision: sessionRevision, attempt: ++verificationAttempt };
  };
  function verifyUnchanged(guard) {
    observeSharedSession();
    if (guard.revision !== sessionRevision || guard.attempt !== verificationAttempt) throw new Error("登录状态已改变，请在当前账号菜单重新操作");
  }
  async function verifyCurrent(body) {
    const guard = startVerification();
    const data = await post("/verify", body);
    verifyUnchanged(guard);
    writeSession(toSession(data));
    return user();
  }

  /* ---- 取有效会话（到期自动续期） ---- */
  async function getSession() {
    observeSharedSession();
    if (!session) return null;
    const now = Math.floor(Date.now() / 1000);
    if (session.expires_at - now > REFRESH_AHEAD) return session;
    if (refreshing && refreshingFor === session) return refreshing;
    const previous = session;
    refreshingFor = previous;
    refreshing = (async () => {
      try {
        const r = await request(api("/token?grant_type=refresh_token"), {
          method: "POST",
          headers: { "Content-Type": "application/json", apikey: SUPABASE_ANON_KEY },
          body: JSON.stringify({ refresh_token: previous.refresh_token }),
        });
        const data = r.data;
        observeSharedSession();
        if (session !== previous) return session?.user_id === previous.user_id ? getSession() : null;
        if ([408, 429].includes(r.status) || r.status >= 500) throw Object.assign(new Error("登录服务暂不可用，请稍后重试"), { retryable: true });
        if (!r.ok || !data.access_token) { writeSession(null); return null; }
        const next = toSession(data);
        if (!next.email) next.email = previous.email;
        writeSession(next);
        return next;
      } catch (e) {
        observeSharedSession();
        if (session !== previous) return session?.user_id === previous.user_id ? getSession() : null;
        throw Object.assign(e, { retryable: true }); // Keep the session on temporary failures.
      } finally {
        if (refreshingFor === previous) { refreshing = null; refreshingFor = null; }
      }
    })();
    return refreshing;
  }

  /* ---- 带用户身份的请求头（进度同步用） ---- */
  async function authHeaders() {
    const s = await getSession();
    if (!s) return null;
    return {
      "Content-Type": "application/json",
      apikey: SUPABASE_ANON_KEY,
      Authorization: "Bearer " + s.access_token,
    };
  }

  /* ---- 邮件 Magic Link 登录：Supabase 默认邮件只给链接不给 6 位码，
   * 点击后跳到本站并带令牌，这里解析建会话。支持两种形态：
   *   #access_token=...&refresh_token=...（implicit）  与  ?token_hash=...&type=...（PKCE） ---- */
  function hasRedirect() {
    const hash = new URLSearchParams(location.hash.replace(/^#/, ""));
    const query = new URLSearchParams(location.search);
    return ["access_token", "token_hash", "error"].some(key => hash.has(key) || query.has(key));
  }
  async function handleRedirect() {
    const hashParams = new URLSearchParams(location.hash.replace(/^#/, ""));
    const queryParams = new URLSearchParams(location.search);
    const clean = () => history.replaceState(null, "", location.pathname + "#/learn");
    // Capture first, then remove one-time credentials even if verification fails.
    if (hasRedirect()) clean();
    const errText = hashParams.get("error_description") || queryParams.get("error_description");
    if (hashParams.get("error") || queryParams.get("error")) {
      clean();
      throw new Error(/expired/i.test(errText || "") ? "邮件链接已过期，请重新发送登录邮件" : ("登录链接无效：" + (errText || "未知原因")));
    }
    if (hashParams.get("access_token")) {
      const guard = startVerification();
      const token = hashParams.get("access_token");
      const r = await request(api("/user"), { headers: { apikey: SUPABASE_ANON_KEY, Authorization: "Bearer " + token } });
      const u = r.data;
      verifyUnchanged(guard);
      if (!r.ok || !u.id) { clean(); throw new Error("登录链接已失效，请重新发送"); }
      writeSession({
        access_token: token,
        refresh_token: hashParams.get("refresh_token") || "",
        expires_at: Math.floor(Date.now() / 1000) + (Number(hashParams.get("expires_in")) || 3600),
        email: u.email || "",
        user_id: u.id,
      });
      clean();
      return user();
    }
    const tokenHash = queryParams.get("token_hash") || hashParams.get("token_hash");
    if (tokenHash) {
      await signInWithTokenHash(tokenHash);
      clean();
      return user();
    }
    return null;
  }

  /* ---- 用邮件链接里的 token_hash 直接登录（把链接发给我/脚本代验时用） ---- */
  async function signInWithTokenHash(tokenHash) {
    return verifyCurrent({ type: "email", token_hash: String(tokenHash || "").trim() });
  }

  /* ---- 用邮件登录链接直接登录：解析链接里的 token + redirect_to 邮箱。
   * 邮件令牌 10 分钟左右过期，过期后重新发一封即可。 ---- */
  async function verifyLink(link, fallbackEmail) {
    let u;
    try { u = new URL(String(link || "").trim()); } catch (e) { throw new Error("把邮件按钮的完整链接复制过来即可"); }
    if (u.hostname.indexOf(".supabase.co") < 0 || u.pathname.indexOf("/verify") < 0) throw new Error("这不是 Supabase 的邮件登录链接");
    const q = u.searchParams;
    const token = q.get("token");
    let email = q.get("redirect_to") ? new URL(q.get("redirect_to")).searchParams.get("email") : null;
    if (!email && fallbackEmail) email = String(fallbackEmail).trim().toLowerCase();
    if (!token) throw new Error("链接里没有 token 参数");
    const type = q.get("type") || "email";
    const body = { type, token };
    if (email) body.email = email; // signup/magiclink 场景服务器要求带收件邮箱
    const data = await post("/verify", body);
    writeSession(toSession(data));
    return user();
  }

  /* ---- 退出 ---- */
  async function signOut() {
    const s = session;
    writeSession(null);
    if (s) {
      try {
        await fetch(api("/logout"), {
          method: "POST",
          headers: { apikey: SUPABASE_ANON_KEY, Authorization: "Bearer " + s.access_token },
        });
      } catch (e) { /* 本地已登出即可，远端失败无妨 */ }
    }
  }

  return { ready, user, onChange, sendCode, verifyCode, getSession, authHeaders, signOut, hasRedirect, handleRedirect, signInWithTokenHash, SUPABASE_URL };
})();
