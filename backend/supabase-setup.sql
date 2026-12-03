-- ============================================================
-- Python 学习站 · 后端建库脚本（意见箱 + 提问记录 + 云知识库 + 站点配置）
-- 用法：在 Supabase 左侧 SQL Editor 新建查询，把本文件【全部内容】
--       粘贴进去（先清空编辑器原有内容），点 Run。
-- 说明：所有语句均可重复执行，跑多次不会出错。
-- 密钥纪律：anon key 可入前端；service_role 只进 Edge Function 环境变量。
-- ============================================================

-- ---------- 1) 意见箱 feedback ----------
create table if not exists public.feedback (
  id bigint generated always as identity primary key,
  text text not null,
  device text not null default '',
  reply text not null default '',
  replied_at timestamptz,
  created_at timestamptz not null default now()
);
alter table public.feedback drop constraint if exists feedback_text_len;
alter table public.feedback add constraint feedback_text_len
  check (char_length(text) between 1 and 1000);

-- RLS：匿名可投可读，禁改禁删（回复只能由 service_role 经函数写入）
alter table public.feedback enable row level security;
drop policy if exists feedback_insert on public.feedback;
create policy feedback_insert on public.feedback for insert to anon with check (true);
drop policy if exists feedback_select on public.feedback;
create policy feedback_select on public.feedback for select to anon using (true);

-- 限流记录表 + 触发器（同一 IP 10 秒内只能投一条）
create table if not exists public.feedback_ratelimit (
  ip text primary key,
  last_at timestamptz not null default now()
);
create or replace function public.feedback_rate_limit()
returns trigger language plpgsql security definer set search_path = public as $fb_rl$
declare
  client_ip text;
  last_t timestamptz;
begin
  begin
    client_ip := coalesce(current_setting('request.headers', true), '{}')::json ->> 'x-forwarded-for';
  exception when others then client_ip := null;
  end;
  client_ip := coalesce(nullif(split_part(coalesce(client_ip, ''), ',', 1), ''), 'unknown');

  select last_at into last_t from public.feedback_ratelimit where ip = client_ip;
  if last_t is not null and now() - last_t < interval '10 seconds' then
    raise exception 'rate_limited';
  end if;

  insert into public.feedback_ratelimit (ip, last_at) values (client_ip, now())
  on conflict (ip) do update set last_at = now();
  return new;
end;
$fb_rl$;
drop trigger if exists feedback_rate_limit_trg on public.feedback;
create trigger feedback_rate_limit_trg
  before insert on public.feedback
  for each row execute function public.feedback_rate_limit();

-- ---------- 2) 提问记录 qa_logs（匿名只能插，读仅 service_role） ----------
create table if not exists public.qa_logs (
  id bigint generated always as identity primary key,
  question text not null,
  source text not null default 'local',   -- local | llm | refuse
  ip text not null default '',
  created_at timestamptz not null default now()
);
alter table public.qa_logs drop constraint if exists qa_logs_question_len;
alter table public.qa_logs add constraint qa_logs_question_len
  check (char_length(question) between 1 and 500);

alter table public.qa_logs enable row level security;
drop policy if exists qa_logs_insert on public.qa_logs;
create policy qa_logs_insert on public.qa_logs for insert to anon with check (true);
-- 注意：不建 select 策略 → 匿名读不到提问记录（管理员经函数读）

create index if not exists qa_logs_created_idx on public.qa_logs (created_at desc);
create index if not exists qa_logs_ip_idx on public.qa_logs (ip, created_at desc);

-- ---------- 3) 云知识库 kb_items（匿名只读，写仅 service_role） ----------
create table if not exists public.kb_items (
  id text primary key,
  title text not null,
  cat text not null default '',
  tags text[] not null default '{}',
  kind text not null default 'note',      -- fact | note | opinion | boundary
  body text not null,
  ts bigint not null default 0
);
alter table public.kb_items enable row level security;
drop policy if exists kb_select on public.kb_items;
create policy kb_select on public.kb_items for select to anon using (true);
-- 注意：不建 insert/update/delete 策略 → 只有 service_role 能写

-- ---------- 4) 站点配置 site_config（匿名完全不可见，仅 service_role） ----------
create table if not exists public.site_config (
  key text primary key,
  value text not null default ''
);
alter table public.site_config enable row level security;
-- 注意：不建任何策略 → anon/auth 一律不可读写，只有 service_role 经函数访问

-- 初始配置（可重复执行：不存在才插入）
insert into public.site_config (key, value) values
  ('llm_enabled', 'false'),
  ('llm_model', 'deepseek-chat'),
  ('llm_base', 'https://api.deepseek.com/v1'),
  ('llm_key', ''),
  ('llm_per_hour', '10')
on conflict (key) do nothing;

-- ---------- 5) 表级 GRANT（RLS 之外的第二道门：不给的角色连门都没有） ----------
-- 新版 Supabase 项目对 SQL Editor 建的表不自动放权，必须显式 GRANT。
-- 原则：anon 只拿最小集；service_role 全量（供 Edge Function 用）。
grant usage on schema public to anon, service_role;

grant select, insert on public.feedback to anon;            -- 匿名可投可读（RLS 再禁改删）
grant select on public.kb_items to anon;                    -- 匿名只读知识库
grant insert on public.qa_logs to anon;                     -- 匿名只能插提问记录
-- 注意：site_config 不给 anon 任何权限（连 select 都不给）

grant select, insert, update, delete on public.feedback to service_role;
grant select, insert on public.qa_logs to service_role;
grant select, insert, update, delete on public.kb_items to service_role;
grant select, insert, update, delete on public.site_config to service_role;

-- ---------- 完 ----------
-- 验证清单（建好后可在 SQL Editor 逐条跑）：
--   select count(*) from public.feedback;      -- 应能查（匿名可读）
--   select count(*) from public.qa_logs;       -- 用 anon 查应报权限错（正常！）
--   select count(*) from public.kb_items;      -- 应能查（0 行）
--   select * from public.site_config;          -- 用 anon 查应报权限错（正常！）
