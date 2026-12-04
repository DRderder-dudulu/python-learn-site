# 登录邮件与后续接通步骤

状态：2026-12-04，已定位并修正 QQ SMTP 的发件人地址不匹配问题。用户确认保存后，直接认证接口发信返回 HTTP 200；用户随后确认收到邮件、完成登录并显示“已同步”。本次最后验收未控制浏览器，未读取 SMTP 授权码或登录令牌。记录及证据边界见 [SMTP 验收跟进](verification/smtp-2026-12-04.md)。

## 需要先准备的信息

1. 有权使用的发信邮箱。使用自有域名时，需要能管理其 DNS；使用已有邮箱服务时，按该服务的 SMTP 开通要求办理。
2. 支持 SMTP 的邮件服务账号。自有域名发信按服务商要求验证域名并添加 SPF / DKIM 记录；记录内容以服务商控制台为准。
3. SMTP 主机、端口、用户名、密码和发件人名称。凭据只填写到服务商与 Supabase 控制台，不放进聊天、前端代码、Git 或交付包。

本项目暂不替用户开通邮件服务或选择付费方案。已有邮件服务时可继续使用其 SMTP 能力。

## 当前 QQ 邮箱配置的核对

直接打开本项目的 [SMTP 设置](https://supabase.com/dashboard/project/bbcywajpkwpegwoksofm/auth/smtp)，端口字段名是 `Port` / `Port number`。该入口来自 [Supabase 官方 SMTP 文档](https://supabase.com/docs/guides/auth/auth-smtp)。

已从后台可见字段核对主机 `smtp.qq.com` 和端口 `465`。实际发件人原为示例地址，与 SMTP 用户名不同，已改为用户指定的同一邮箱并由用户确认保存。QQ 邮箱需要使用生成的授权码，不能用任意填写的密码或 QQ 登录密码替代。腾讯的 [Email 连接器官方文档](https://cloud.tencent.com/document/product/1270/55456)也说明了 QQ 邮箱授权码的要求。

授权码只在 QQ 邮箱生成，并由用户填入 Supabase 的 Password 字段和保存，不发送到聊天或写入项目。排查时没有读取或替换隐藏的授权码。后台的 Sender email address 必须填写实际发件邮箱，不能保留示例地址。

此前北京时间 22:03:36 的失败请求 `01a2415e-189b-7a06-9b87-778b4993a830`，Auth 日志的真实错误为 `501 "Mail from address must be same as authorization user."`。修正后，22:34:45 发起的第三次请求返回 200，请求编号 `01a2417a-9c13-7387-9ca9-b73b2703d383`。今后如再出现公开的 `Error sending magic link email`，应先查看 [Auth 日志](https://supabase.com/dashboard/project/bbcywajpkwpegwoksofm/logs/auth-logs)中的详细错误，方法见 [Supabase 排查说明](https://supabase.com/kb/troubleshooting/resolving-500-status-authentication-errors-7bU5U8)。

## 在 Supabase 中连接

1. 打开项目 `bbcywajpkwpegwoksofm` 的 Authentication 设置，启用自定义 SMTP。
2. 填写发信地址、名称、SMTP 主机、端口、用户名、密码；端口及加密方式按所选服务商提供的配置填写。
3. 检查邮件发送限额，按实际人数设置；接通 SMTP 后仍应检查 Supabase 与邮件服务商两侧限额。
4. Site URL 使用 `https://drderder-dudulu.github.io/python-learn-site/`。Redirect URLs 保留该地址；真实本地邮件测试还需允许实际预览地址。当前测试请求显式指定 `http://127.0.0.1:8140/`，用户已确认邮件登录成功，最终地址栏 URL 未另行记录。自动回归采用隔离的模拟服务，不需要更改云端白名单。

本地补丁现在发送当前站点目录作为 `redirect_to`，保留本地端口及 GitHub Pages 项目路径，移除查询参数与片段；原始 REST 请求使用 `create_user:true`。这样不依赖默认回跳设置，也不把当前地址的查询凭据带入新邮件。

Supabase 当前内置发信仅面向获准地址、限制严格，不适合作为公开站点的生产发信服务；配置字段与当前限制见 [官方 SMTP 说明](https://supabase.com/docs/guides/auth/auth-smtp)。原交接中“每小时 2–4 封”的记录属于当时实测，不应当作固定配额。

## 邮件模板

本地补丁兼容邮件登录链接和可选六位验证码。可在 Magic Link 和确认注册邮件模板中使用 [准备好的模板](../backend/login-email-template.html)，保留 `{{ .ConfirmationURL }}`，需要验证码时加入 `{{ .Token }}`。

两者均为 Supabase 模板变量，保存到控制台后由服务端生成真实内容。参见 [官方模板变量](https://supabase.com/docs/guides/auth/auth-email-templates)。有效期以项目配置和实际邮件提示为准，不能把某次测试的十分钟视为平台固定值；[官方无密码登录说明](https://supabase.com/docs/guides/auth/auth-email-passwordless)也说明了有效期及重发间隔的配置。

## 准备好之后如何验收

先明确允许发送测试邮件的收件地址，然后验证：发送邮件、点击链接、页面“正在登录”、进入学习中心、同步进度、换一个浏览器恢复进度。另测可选验证码、已使用/过期链接和发送限额提示。

本地补丁已覆盖这些页面与同步流程的模拟服务测试。本次真实发信的接口结果已确认，收信、登录及同步提示由用户实际操作确认；没有通过接口独立读取云进度，也未进行其他收件域名、跨设备、发信压力或送达率验收。

## 公开 AI 的本地接入与后续验收

第一轮账号补丁核对时发现：首页未调用已有的 `BACKEND.llmAsk`。修订 2 已完成这条本地接线，默认使用现有 Supabase `llm_ask`；已启用的个人接口和显式 `answerEndpoint` 保持优先。需要关闭默认中转时可在公开配置中设置 `supabaseAI:false`。

当前服务端最多处理 500 字、返回普通文本。前端保留长问题并提示缩短；普通文本显示“引用未核验”，下方相关资料与习题仍可跳转。结构化回答只接受本次检索的真实引用 ID。关闭、限流、取消和网络失败已用模拟服务验证，未配置新 key、启用云端模型或进行真实模型调用。

后续在管理端配置新的有效 key 和模型、启用服务后，验证普通访客搜索、站内未覆盖问题、相关课程与习题跳转、500 字边界、限流及关闭回退。若要把模型回答精确关联到实际依据，需升级服务端结构化输出与来源校验，再单独部署和验收；不能把普通文本中的“资料 1”直接当作已核验引用。真实验收还应检查控制台日志与费用，确认没有泄露模型密钥。

## 旧凭据轮换

交接记载有旧个人访问令牌、旧模型 key 和管理密码曾暴露。分别在 Supabase 访问令牌、模型服务控制台吊销旧值；项目管理密码通过 Edge Function 的 `PYX_ADMIN_PASS` Secret 更换，再退出后台并以新密码登录。本轮未操作这些控制台，也未把旧值写入 Git 跟踪文件或补丁包。
