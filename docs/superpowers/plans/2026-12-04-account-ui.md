# 账号菜单与轻盈视觉 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** 完成全站右上角账号菜单、真实签到与轻盈视觉改版。
**Architecture:** 独立 CheckIns 管理按账号隔离的日期；AccountMenu 管理全站面板，复用 AUTH / SYNC；CSS 美化不引入依赖。
**Tech Stack:** 现有 HTML / CSS / JavaScript、Supabase REST、Node + JSDOM。
**Spec:** `docs/superpowers/specs/2026-12-04-account-ui-design.md`

## Global Constraints

- 保留课程、速查、习题、报错与项目数据，兼容原学习进度与备份。
- 不控制本地浏览器，不产生真实发信、留言、模型或云进度写入。
- 签到只认手动点击的当地自然日，按账号隔离，云端复用现有 JSON 字段。
- 此轮不推送；交付本地候选与准确验证记录。

## Review Focus

- 用户切换和退出时旧云响应不能写入新账号，签到记录不串号。
- 闰日、午夜、未来/非法日期、连续天数中断均按日历计算。
- 云合并不能删除已有签到，日常保存不能覆盖另一设备日期。
- 菜单关闭/切页时登录表单草稿与发送冷却保留；异步回复不操作旧 DOM。
- 320 像素及横屏菜单可滚动、焦点可见，减少动态效果禁用装饰动画。

## Task 1：签到数据与同步

Files: 新建 `js/checkins.js`、`tests/checkins.test.cjs`；修改 `js/sync.js`、账号测试 helper。
Interfaces: `CheckIns.snapshot(userId)` 返回 `{dates}`；`CheckIns.merge(userId, record)` 合并校验日期；`CheckIns.checkIn()` 要求当前账号并返回结果；`CheckIns.stats()` 返回 total / streak / today / first / dates / storageWarning。

- [x] 先写并运行失败用例：每日幂等、重载、账号隔离、闰日/连续统计、非法与未来日期、存储失败、云合并。
- [x] 实现按账号持久化及 `checkin-change` 通知；签到自动保存走现有同步队列。
- [x] 同步上传前先合并云端签到，避免另一设备日期被普通进度保存覆盖；保持现有课程取消勾选语义。
- [x] 运行专项测试与旧账号回归，通过后记入验收记录。

## Task 2：全站头像菜单

Files: 新建 `js/account-menu.js`、`css/account-menu.css`、`tests/account-menu.test.cjs`；修改 `index.html`、`js/app.js`、现有账号/搜索浏览器用例。
Interfaces: `AccountMenu.mount(loginState)` 在路由渲染后刷新身份，保持访客表单与冷却；使用 Task 1 的签到接口。

- [x] 先验证缺失的新入口与菜单键盘行为、登录/注册、跨页表单、签到显示用例失败。
- [x] 移动现有邮箱表单与同步操作，移除学习中心卡片及导航反馈入口，添加面板内反馈链接。
- [x] 补充签到、账号切换、日历与错误提示，保留邮件回调过渡。
- [x] 回归 Node 页面测试，更新浏览器用例为点击头像后操作。

## Task 3：搜索光边与背景

Files: `css/style.css`、`css/search.css`、新菜单 CSS。

- [x] 使用静态淡色光晕与细纹理；渐变光边只装饰搜索框，不挡输入和按钮。
- [x] 增加窄屏布局、聚焦样式、滚动约束和减少动态效果规则。
- [x] 补充远程可执行的 320/390 手机菜单、键盘关闭、减少动态效果浏览器用例，不在本地执行。

## Task 4：交付与复核

- [x] 统一候选版本 3.3.0 与离线清单，运行 Node、语法、内容、QA、清单检查。
- [x] 新审查者只读检查最终组合，处理实质发现；更新 README、变更记录、验证与根目录选择记录。
- [x] 准备候选包和本地预览地址；不声称未运行的浏览器/线上验收通过。

执行记录：116项Node、Python内容、15例QA及语法检查通过；最终独立复核60项通过。候选文件与包完成前标记由交付脚本复核。44项浏览器用例只收集，未运行；当前保留本地候选不推送。
