// pyx-admin - Python 学习站后端函数（公开 AI 中转 + 管理员网关）
// 公开动作（无需密码）:
//   llm_ask   {question, ctx:[{title,kind,body,code?}]}  AI 问答中转（读 site_config 的 key/模型，
//                                                        per-IP 每小时限流，写 qa_logs）
// 管理动作（body.pass === Deno.env.PYX_ADMIN_PASS）:
//   verify            {}                       登录闸门
//   fb_all            {}                       全部意见箱留言
//   fb_reply          {id, text}               回复/清除回复
//   fb_delete         {id}                     删除留言
//   qa_recent         {}                       最近 200 条提问记录
//   kb_upsert         {item}                   新增/更新知识库条目 {id?,title,cat,tags,kind,body}
//   kb_delete         {id}                     删除知识库条目（text id）
//   config_get        {}                       读 LLM 配置（key 只回后 4 位）
//   config_set        {enabled,model,base,key,per_hour}  写配置（key 留空 = 保持不变）
// 零导入：fetch 直连 PostgREST（带外部导入经 Management API 部署会 BOOT_ERROR）。

const cors: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-vid",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const SB_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SKEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";

async function pg(method: string, path: string, body?: unknown, prefer?: string): Promise<any> {
  const r = await fetch(SB_URL + "/rest/v1/" + path, {
    method,
    headers: {
      apikey: SKEY,
      Authorization: "Bearer " + SKEY,
      "Content-Type": "application/json",
      Prefer: prefer ?? "return=representation",
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const t = await r.text();
  if (!r.ok) throw new Error("pg " + r.status + ": " + t.slice(0, 300));
  return t ? JSON.parse(t) : null;
}

async function getConfig(): Promise<Record<string, string>> {
  const rows = await pg("GET", "site_config?select=key,value");
  const m: Record<string, string> = {};
  for (const r of rows || []) m[r.key] = r.value;
  return m;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });

  const reply = (obj: unknown, status = 200): Response =>
    new Response(JSON.stringify(obj), {
      status,
      headers: { ...cors, "Content-Type": "application/json" },
    });

  try {
    const body = await req.json();
    const { action, id, text, pass, item, question, ctx } = body || {};
    const ip = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "unknown";

    // ============ 公开动作：AI 问答中转 ============
    if (action === "llm_ask" && typeof question === "string" && question.trim()) {
      if (!SB_URL || !SKEY) return reply({ ok: false, error: "env_missing" }, 500);
      const cfg = await getConfig();
      if (cfg.llm_enabled !== "true" || !cfg.llm_key) {
        return reply({ ok: false, error: "disabled" }, 200);
      }
      // per-IP 每小时限流（只计 llm 成功的次数）
      const perHour = Math.max(1, parseInt(cfg.llm_per_hour || "10", 10) || 10);
      const since = new Date(Date.now() - 3600_000).toISOString();
      const used = await pg("GET",
        `qa_logs?select=id&ip=eq.${encodeURIComponent(ip)}&source=eq.llm&created_at=gte.${since}&limit=100`);
      if ((used || []).length >= perHour) {
        return reply({ ok: false, error: "rate_limited", per_hour: perHour }, 429);
      }
      // 组上下文（服务端二次截断，防超大请求）
      const ctxText = (Array.isArray(ctx) ? ctx : []).slice(0, 5).map((h: any, i: number) =>
        `【资料${i + 1} · ${h.kind === "cheat" ? "速查" : h.kind === "kb" ? "知识库" : "课程"}】${String(h.title || "").slice(0, 120)}\n${String(h.body || "").slice(0, 900)}` +
        (h.code ? `\n示例代码：\n${String(h.code).slice(0, 500)}` : "")
      ).join("\n\n");
      const sys = "你是 Python 新手助教，面向零基础学员。只用简体中文回答，语气温和、直接。" +
        "优先依据给定资料作答；资料未覆盖时可用可靠常识补充并注明「资料外补充」；" +
        "与 Python 无关的问题礼貌拒绝并引导回 Python。回答控制在 300 字以内，需要示例时给出简短 Python 代码块。" +
        "回答末尾另起一行，用「参考：资料1、资料3」的格式列出实际依据的资料编号；没用到资料则不列。";
      const base = (cfg.llm_base || "https://api.deepseek.com/v1").replace(/\/+$/, "");
      const q = question.trim().slice(0, 500);
      const r = await fetch(base + "/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + cfg.llm_key,
        },
        body: JSON.stringify({
          model: cfg.llm_model || "deepseek-chat",
          messages: [
            { role: "system", content: sys },
            { role: "user", content: `站内资料：\n${ctxText || "（未检索到相关资料）"}\n\n学员问题：${q}` },
          ],
          temperature: 0.3,
          max_tokens: 900,
        }),
      });
      const data = await r.json().catch(() => null);
      const answer = data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
      if (!r.ok || !answer) {
        return reply({ ok: false, error: "upstream_" + r.status, detail: data && data.error && data.error.message }, 200);
      }
      // 记录提问（成功才计限流额度）
      await pg("POST", "qa_logs", { question: q, source: "llm", ip });
      return reply({ ok: true, answer, model: cfg.llm_model || "deepseek-chat" });
    }

    // ============ 以下均为管理动作：先验密码 ============
    const want = Deno.env.get("PYX_ADMIN_PASS") ?? "";
    if (!want || pass !== want) return reply({ ok: false, error: "unauthorized" }, 401);

    if (action === "verify") return reply({ ok: true });
    if (!SB_URL || !SKEY) return reply({ ok: false, error: "env_missing" }, 500);

    // ---- 意见箱：全部留言 ----
    if (action === "fb_all") {
      const rows = await pg("GET",
        "feedback?select=id,text,device,reply,replied_at,created_at&order=created_at.desc&limit=300");
      return reply({ ok: true, rows });
    }

    // ---- 意见箱：回复/清除回复 ----
    if (action === "fb_reply" && typeof id === "number" && id > 0 && typeof text === "string") {
      const t = text.trim().slice(0, 1000);
      await pg("PATCH", "feedback?id=eq." + id,
        t ? { reply: t, replied_at: new Date().toISOString() } : { reply: "", replied_at: null });
      return reply({ ok: true, cleared: !t });
    }

    // ---- 意见箱：删除 ----
    if (action === "fb_delete" && typeof id === "number" && id > 0) {
      await pg("DELETE", "feedback?id=eq." + id);
      return reply({ ok: true });
    }

    // ---- 提问记录：最近 200 条 ----
    if (action === "qa_recent") {
      const rows = await pg("GET",
        "qa_logs?select=id,question,source,created_at&order=created_at.desc&limit=200");
      return reply({ ok: true, rows });
    }

    // ---- 知识库：新增/更新 ----
    if (action === "kb_upsert" && item && typeof item === "object") {
      const title = String(item.title ?? "").trim().slice(0, 80);
      const bodyText = String(item.body ?? "").trim().slice(0, 2000);
      if (!title || !bodyText) return reply({ ok: false, error: "title_body_required" }, 400);
      const row = {
        id: typeof item.id === "string" && item.id ? item.id.slice(0, 60) : "kb-" + Date.now().toString(36),
        title,
        cat: String(item.cat ?? "").trim().slice(0, 40),
        tags: Array.isArray(item.tags) ? item.tags.slice(0, 8).map((x: unknown) => String(x).slice(0, 30)) : [],
        kind: ["fact", "note", "opinion", "boundary"].includes(item.kind) ? item.kind : "note",
        body: bodyText,
        ts: Date.now(),
      };
      const rows = await pg("POST", "kb_items", row, "return=representation,resolution=merge-duplicates");
      return reply({ ok: true, row: rows?.[0] ?? row });
    }

    // ---- 知识库：删除 ----
    if (action === "kb_delete" && typeof id === "string" && id) {
      await pg("DELETE", "kb_items?id=eq." + encodeURIComponent(id));
      return reply({ ok: true });
    }

    // ---- LLM 配置：读（key 只回后 4 位） ----
    if (action === "config_get") {
      const cfg = await getConfig();
      const k = cfg.llm_key || "";
      return reply({
        ok: true,
        config: {
          llm_enabled: cfg.llm_enabled === "true",
          llm_model: cfg.llm_model || "deepseek-chat",
          llm_base: cfg.llm_base || "https://api.deepseek.com/v1",
          llm_per_hour: cfg.llm_per_hour || "10",
          llm_key_tail: k ? "…" + k.slice(-4) : "",
          llm_key_set: !!k,
        },
      });
    }

    // ---- LLM 配置：写（key 留空 = 保持不变） ----
    if (action === "config_set") {
      const b = body;
      const writes: { key: string; value: string }[] = [];
      if (typeof b.enabled === "boolean") writes.push({ key: "llm_enabled", value: String(b.enabled) });
      if (typeof b.model === "string" && b.model.trim()) writes.push({ key: "llm_model", value: b.model.trim().slice(0, 60) });
      if (typeof b.base === "string" && b.base.trim()) writes.push({ key: "llm_base", value: b.base.trim().slice(0, 200) });
      if (typeof b.key === "string" && b.key.trim()) writes.push({ key: "llm_key", value: b.key.trim().slice(0, 200) });
      if (typeof b.per_hour === "string" || typeof b.per_hour === "number") {
        const n = Math.max(1, Math.min(1000, parseInt(String(b.per_hour), 10) || 10));
        writes.push({ key: "llm_per_hour", value: String(n) });
      }
      for (const w of writes) {
        await pg("POST", "site_config", w, "return=minimal,resolution=merge-duplicates");
      }
      return reply({ ok: true, written: writes.map((w) => w.key) });
    }

    return reply({ ok: false, error: "bad_request" }, 400);
  } catch (e) {
    return reply({ ok: false, error: String(e) }, 500);
  }
});
