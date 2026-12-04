/* Python 学习站 · 学习账号（邮箱验证码登录，Supabase Auth Email OTP）
 * 免密码：输入邮箱 → 收 6 位验证码 → 验证即注册并登录。
 * 会话存 localStorage（pyx.auth.v1），access_token 到期前自动用 refresh_token 续期。
 * 所有接口都是 Supabase Auth 公开 REST，无需改 Edge Function。 */
const AUTH = (() => {
  const SUPABASE_URL = "https://bbcywajpkwpegwoksofm.supabase.co";
  const SUPABASE_ANON_KEY = "sb_publishable_g1dD4JbO8i-hOqEP7Tatrg_H1FloyTc"; // 与 backend.js 保持一致
  const SKEY = "pyx.auth.v1";
  const REFRESH_AHEAD = 300; // 到期前 5 分钟续期

  const ready = () => !!(SUPABASE_URL && SUPABASE_ANON_KEY);
  const api = (path) => SUPABASE_URL + "/auth/v1" + path;

  /* ---- 会话读写 ---- */
  function readSession() {
    try {
      const s = JSON.parse(localStorage.getItem(SKEY) || "null");
      if (s && s.access_token && s.refresh_token && s.user_id) return s;
    } catch (e) { /* 忽略 */ }
    return null;
  }
  function writeSession(s) {
    try {
      if (s) localStorage.setItem(SKEY, JSON.stringify(s));
      else localStorage.removeItem(SKEY);
    } catch (e) { /* 存储被禁用时仅本次会话有效 */ }
    session = s;
    listeners.forEach((cb) => { try { cb(user()); } catch (e) { /* 忽略 */ } });
  }

  let session = readSession();
  const listeners = [];
  let refreshing = null; // 并发去重

  const user = () => (session ? { email: session.email, userId: session.user_id } : null);
  const onChange = (cb) => { listeners.push(cb); };

  /* ---- 底层请求 ---- */
  async function post(path, body, token) {
    const headers = { "Content-Type": "application/json", apikey: SUPABASE_ANON_KEY };
    if (token) headers.Authorization = "Bearer " + token;
    let r;
    try {
      r = await fetch(api(path), { method: "POST", headers, body: JSON.stringify(body) });
    } catch (e) {
      throw new Error("网络不通，请检查网络后重试");
    }
    const data = await r.json().catch(() => ({}));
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
    await post("/otp", { email, options: { shouldCreateUser: true } });
    return email;
  }

  /* ---- 验证码登录 ---- */
  async function verifyCode(email, code) {
    email = String(email || "").trim().toLowerCase();
    code = String(code || "").trim();
    if (!/^\d{6}$/.test(code)) throw new Error("验证码是邮件里的 6 位数字");
    const data = await post("/verify", { type: "email", email, token: code });
    writeSession(toSession(data));
    return user();
  }

  /* ---- 取有效会话（到期自动续期） ---- */
  async function getSession() {
    if (!session) return null;
    const now = Math.floor(Date.now() / 1000);
    if (session.expires_at - now > REFRESH_AHEAD) return session;
    if (refreshing) return refreshing;
    refreshing = (async () => {
      try {
        const r = await fetch(api("/token?grant_type=refresh_token"), {
          method: "POST",
          headers: { "Content-Type": "application/json", apikey: SUPABASE_ANON_KEY },
          body: JSON.stringify({ refresh_token: session.refresh_token }),
        });
        const data = await r.json().catch(() => ({}));
        if (!r.ok || !data.access_token) { writeSession(null); return null; } // 续期失败当作已登出
        const next = toSession(data);
        if (!next.email) next.email = session.email;
        writeSession(next);
        return next;
      } catch (e) {
        return session; // 网络抖动：沿用旧会话，下次再续
      } finally {
        refreshing = null;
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
  async function handleRedirect() {
    const hashParams = new URLSearchParams(location.hash.replace(/^#/, ""));
    const queryParams = new URLSearchParams(location.search);
    const clean = () => history.replaceState(null, "", location.pathname + "#/");
    const errText = hashParams.get("error_description") || queryParams.get("error_description");
    if (hashParams.get("error") || queryParams.get("error")) {
      clean();
      throw new Error(/expired/i.test(errText || "") ? "邮件链接已过期，请重新发送登录邮件" : ("登录链接无效：" + (errText || "未知原因")));
    }
    if (hashParams.get("access_token")) {
      const token = hashParams.get("access_token");
      const r = await fetch(api("/user"), { headers: { apikey: SUPABASE_ANON_KEY, Authorization: "Bearer " + token } });
      const u = await r.json().catch(() => ({}));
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
    const data = await post("/verify", { type: "email", token_hash: String(tokenHash || "").trim() });
    writeSession(toSession(data));
    return user();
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

  return { ready, user, onChange, sendCode, verifyCode, getSession, authHeaders, signOut, handleRedirect, signInWithTokenHash, SUPABASE_URL };
})();
