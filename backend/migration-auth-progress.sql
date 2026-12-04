-- ============================================================
-- 学习账号 · 进度云同步（v3.2 新增）
-- 在 Supabase Dashboard → SQL Editor 执行本文件（一次性）
-- 配合前端邮箱验证码登录（Supabase Auth Email OTP，已默认开启）
-- ============================================================

-- 1. 进度表：一行一个用户，整包 JSONB（结构与浏览器 localStorage 的 pyxst.progress.v1 相同）
create table if not exists public.user_progress (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  data       jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- 2. 行级安全：用户只能读/写自己那一行
alter table public.user_progress enable row level security;

-- 2.1 表级授权：RLS 只控制"能看哪些行"，底层表权限还需显式授予登录角色，
--     否则已登录用户访问会报 42501 permission denied（anon 角色不授权，未登录不可访问）
grant select, insert, update on public.user_progress to authenticated;

drop policy if exists "user_progress_select_own" on public.user_progress;
create policy "user_progress_select_own" on public.user_progress
  for select using (auth.uid() = user_id);

drop policy if exists "user_progress_insert_own" on public.user_progress;
create policy "user_progress_insert_own" on public.user_progress
  for insert with check (auth.uid() = user_id);

drop policy if exists "user_progress_update_own" on public.user_progress;
create policy "user_progress_update_own" on public.user_progress
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 3. updated_at 自动刷新（前端 upsert 时也会显式带，双保险）
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

drop trigger if exists user_progress_touch on public.user_progress;
create trigger user_progress_touch
  before update on public.user_progress
  for each row execute function public.touch_updated_at();

-- 验证：应返回 1 行（表已建）+ 3 条 policy
select tablename, policyname from pg_policies where tablename = 'user_progress';
