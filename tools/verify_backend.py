#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Python 学习站 · 后端验收脚本（按工作流：Python urllib，不用 curl）

用法：
  python tools/verify_backend.py --url https://<ref>.supabase.co --anon sb_publishable_xxx --pass 管理密码
可选：
  --live-llm   额外实测一次真实 AI 问答（需管理端已启用并配置好 key）

验收项：RLS 越权拒绝 / 意见箱限流 / 函数 CORS 预检 / 密码闸门 /
        管理全动作 / 知识库增删 / 配置读写 / （可选）LLM 中转
"""
import argparse, json, sys, urllib.request, urllib.error

def http(method, url, headers=None, body=None, timeout=30):
    req = urllib.request.Request(url, method=method)
    for k, v in (headers or {}).items():
        req.add_header(k, v)
    data = json.dumps(body).encode("utf-8") if body is not None else None
    try:
        with urllib.request.urlopen(req, data=data, timeout=timeout) as r:
            return r.status, dict(r.headers), r.read().decode("utf-8", "replace")
    except urllib.error.HTTPError as e:
        return e.code, dict(e.headers), e.read().decode("utf-8", "replace")

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--url", required=True)
    ap.add_argument("--anon", required=True)
    ap.add_argument("--pass", dest="pwd", required=True)
    ap.add_argument("--live-llm", action="store_true")
    a = ap.parse_args()
    base = a.url.rstrip("/")
    REST = base + "/rest/v1/"
    FN = base + "/functions/v1/pyx-admin"
    AH = {"apikey": a.anon, "Authorization": "Bearer " + a.anon, "Content-Type": "application/json"}
    fails = []
    def check(name, cond, detail=""):
        print(("  PASS " if cond else "  FAIL ") + name + (("  | " + str(detail)[:140]) if (detail and not cond) else ""))
        if not cond:
            fails.append(name)

    print("== 1) RLS：匿名越权应被拒/不可见 ==")
    s, _, t = http("GET", REST + "site_config?select=key", AH)
    check("site_config 匿名不可见（拒绝或空行）", s >= 400 or (s == 200 and json.loads(t or "[]") == []), f"status={s} body={t[:80]}")
    s, _, t = http("POST", REST + "site_config", AH, {"key": "hack", "value": "1"})
    check("site_config 匿名写入被拒", s >= 400, f"status={s}")
    s, _, t = http("GET", REST + "qa_logs?select=id&limit=5", AH)
    check("qa_logs 匿名不可见（拒绝或空行）", s >= 400 or (s == 200 and json.loads(t or "[]") == []), f"status={s}")

    print("== 2) 意见箱：匿名可投 + 10 秒限流 ==")
    s1, _, t1 = http("POST", REST + "feedback", AH, {"text": "[verify] 后端验收测试留言", "device": "verify_backend.py"})
    check("feedback 匿名插入", s1 in (200, 201), f"status={s1} {t1[:100]}")
    s2, _, t2 = http("POST", REST + "feedback", AH, {"text": "[verify] 应立即被限流的第二条", "device": "verify_backend.py"})
    check("10 秒内第二条被限流", s2 >= 400 and "rate_limited" in t2, f"status={s2} {t2[:100]}")

    print("== 3) 函数：CORS 预检 + 密码闸门 ==")
    s, h, _ = http("OPTIONS", FN, {"Origin": "https://drderder-dudulu.github.io",
                                   "Access-Control-Request-Method": "POST",
                                   "Access-Control-Request-Headers": "content-type,x-vid"})
    ah = {k.lower(): v for k, v in h.items()}
    check("OPTIONS 预检 200", s == 200, f"status={s}")
    check("Allow-Headers 覆盖 content-type 与 x-vid",
          "content-type" in ah.get("access-control-allow-headers", "") and "x-vid" in ah.get("access-control-allow-headers", ""),
          ah.get("access-control-allow-headers", ""))
    s, _, t = http("POST", FN, {"Content-Type": "application/json"}, {"action": "verify", "pass": "wrong-pass-probe"})
    check("错误密码 401", s == 401, f"status={s}")
    s, _, t = http("POST", FN, {"Content-Type": "application/json"}, {"action": "verify", "pass": a.pwd})
    check("正确密码通过", s == 200 and json.loads(t).get("ok") is True, f"status={s} {t[:80]}")

    print("== 4) 管理动作：留言 / 配置 / 知识库 ==")
    _, _, t = http("POST", FN, {"Content-Type": "application/json"}, {"action": "fb_all", "pass": a.pwd})
    rows = json.loads(t).get("rows") or []
    test_rows = [r for r in rows if str(r.get("text", "")).startswith("[verify]")]
    check("fb_all 能看到测试留言", len(test_rows) >= 1, f"rows={len(rows)}")
    if test_rows:
        fid = test_rows[0]["id"]
        _, _, t = http("POST", FN, {"Content-Type": "application/json"}, {"action": "fb_reply", "pass": a.pwd, "id": fid, "text": "[verify] 回复测试"})
        check("fb_reply", json.loads(t).get("ok") is True, t[:80])
        _, _, t = http("POST", FN, {"Content-Type": "application/json"}, {"action": "fb_delete", "pass": a.pwd, "id": fid})
        check("fb_delete 清理测试留言", json.loads(t).get("ok") is True, t[:80])

    _, _, t = http("POST", FN, {"Content-Type": "application/json"}, {"action": "config_get", "pass": a.pwd})
    cfg = json.loads(t).get("config") or {}
    check("config_get 字段齐全（key 只回掩码）",
          "llm_enabled" in cfg and "llm_model" in cfg and "llm_key_tail" in cfg and "llm_key" not in cfg,
          t[:120])
    _, _, t = http("POST", FN, {"Content-Type": "application/json"}, {"action": "config_set", "pass": a.pwd, "per_hour": "10"})
    check("config_set per_hour", json.loads(t).get("ok") is True, t[:80])

    kb_body = {"action": "kb_upsert", "pass": a.pwd, "item": {"title": "[verify] 验收测试条目", "cat": "测试", "kind": "note", "tags": ["verify"], "body": "这是一条验收测试知识条目，测完即删。"}}
    _, _, t = http("POST", FN, {"Content-Type": "application/json"}, kb_body)
    kb_row = json.loads(t).get("row") or {}
    kb_id = kb_row.get("id")
    check("kb_upsert", bool(kb_id), t[:100])
    if kb_id:
        s, _, t = http("GET", REST + "kb_items?select=id&id=eq." + kb_id, AH)
        check("kb 匿名可读（并入检索前提）", s == 200 and len(json.loads(t or "[]")) == 1, f"status={s}")
        _, _, t = http("POST", FN, {"Content-Type": "application/json"}, {"action": "kb_delete", "pass": a.pwd, "id": kb_id})
        check("kb_delete 清理测试条目", json.loads(t).get("ok") is True, t[:80])

    print("== 5) 提问记录（管理端可见） ==")
    _, _, t = http("POST", FN, {"Content-Type": "application/json"}, {"action": "qa_recent", "pass": a.pwd})
    check("qa_recent 返回列表", isinstance(json.loads(t).get("rows"), list), t[:80])

    if a.live_llm:
        print("== 6) LLM 中转实测（真实调用） ==")
        ctx = [{"title": "测试资料", "kind": "kb", "body": "round(2.5) 在 Python 中等于 2（银行家舍入）。"}]
        _, _, t = http("POST", FN, {"Content-Type": "application/json"},
                       {"action": "llm_ask", "question": "round(2.5) 为什么是 2？", "ctx": ctx}, timeout=60)
        d = json.loads(t)
        check("llm_ask 返回答案", d.get("ok") is True and bool(d.get("answer")), t[:160])

    print()
    if fails:
        print("验收失败 %d 项：%s" % (len(fails), "、".join(fails)))
        sys.exit(1)
    print("后端验收全部通过 ✅")

if __name__ == "__main__":
    main()
