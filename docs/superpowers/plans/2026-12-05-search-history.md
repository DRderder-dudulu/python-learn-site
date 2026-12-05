# 搜索历史与导航优化实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 柔化导航底部，增加可查询和恢复的搜索历史，刷新后清空当前搜索。

**Architecture:** 沿用原生 HTML/CSS/JS。搜索历史单独管理本机存储，当前页面的输入和结果仅保存在内存；账号切换清空当前上下文。历史点击恢复已有回答，不自动调用 AI。

**Tech Stack:** Vanilla JavaScript、localStorage、Node/JSDOM、GitHub Actions Chromium。

**Spec:** 用户 2026-12-05 17:44 截图及三项明确要求；此前用户已授权自主选择和上线，无需再询问。

## Global Constraints

- 不启动或控制用户本地浏览器；远程 Chromium 验证，后端隔离，不发真实邮件或写真实进度。
- 历史按钮位于清空按钮旁，记录按本机账号区分，访客单独保存；本轮不增加云数据库。
- 最近 30 条有效提交，去重并按最近搜索排列；最多 450000 个 JSON 字符，写入失败保留内存结果并提示。
- 硬刷新、完整浏览器重启时输入及当前回答为空；站内课程往返保留上下文。旧版未归属账号的单条草稿不自动导入个人历史。
- 原课程内容保持；保持取消、超时、晚到响应隔离、安全渲染及离线能力。

## Approaches and decisions

选择本机账号隔离历史，可直接使用现有静态网站并离线查询；云端历史需要新增数据策略与同步范围，本轮不引入。导航去掉硬边线，以透明渐变与圆角下缘融入背景。历史用按钮展开的内联面板，支持关键词筛选、日期、键盘和触控，不遮住搜索输入。

## Review Focus

- 登录、退出或跨标签切换账号后不能显示上一账号的当前结果或历史。
- 清空或恢复历史会取消旧请求，晚到模型结果不能把已清空记录写回来。
- 历史损坏、存储被禁用、超大内容不阻断搜索，也不把无法持久保存说成已保存。
- 历史恢复不产生付费 AI 请求，原模型补充和合法来源仍可读。
- 刷新真实清空输入，包括未提交草稿；同页面课程返回不被误清空。

## Task 1: 完成三项 UI 与历史行为

**Files:** 新增 `js/search-history.js`、`tests/search-history.test.cjs`、`browser-tests/search-history.spec.cjs`；修改 `js/search.js`、`css/search.css`、`css/account-menu.css`、`index.html`、旧刷新测试、版本与离线清单、发布记录。

**Interfaces:** `SearchHistory.create({owner})` 返回 `list()`、`record(question):id`、`update(id,model)`、`clear()`、`available()` 和外部变更用的 `invalidate()`；SearchUI 保留公开 mount/dispose/returnLink。每次提交 ID 防止同题的旧回答覆盖新记录。

- [ ] 添加历史恢复、刷新、过滤、账号隔离、清空与晚到响应、容量和损坏存储测试，运行并确认缺少功能而失败。
- [ ] 实现历史存储与展开面板，取消旧请求后恢复；输入只保留本次页面内存。
- [ ] 柔化导航，更新浏览器重启测试为刷新空白、打开历史恢复，再继续离线课程往返。
- [ ] `npm test` 全套通过；新增远程 3 项浏览器用例，收集共 50 项，不在本地启动。
- [ ] 独立只读复核并处理重要问题；更新 v3.3.2、离线清单并提交。
- [ ] 推送后确认完整远程 CI、Pages、线上关键资源与离线清单，更新正式包和交接记录。

## Execution record

- 37a561c 基准，独立 worktree：`C:/Users/lenovo/.codex/worktrees/search-history-v3.3.2/python-learn-site`。
- 用户要求短回复；工作中开启 Caveman，完成修改报告时按此前偏好恢复普通语气。
- 独立复核发现并补齐课程返回栏的跨身份残留、延迟 storage 事件、同题旧回答回写、配额恢复后的清空失效和键盘焦点。10 项复现均先失败；针对性 28 项通过，最终全套 157 项在提交后执行。
