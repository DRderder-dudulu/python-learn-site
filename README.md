# Python 新手学堂

面向中文初学者的 Python 课程与速查网站，使用静态文件，可部署到 GitHub Pages。

## 本地预览

在仓库目录运行 `python -m http.server 8000`，打开 `http://localhost:8000/`。
代码执行使用 Web Worker，请通过 HTTP/HTTPS 访问，不要双击 HTML 以 file:// 打开。

浏览器内运行 Python 3.12（Pyodide 0.26.4）。首次联网会准备约 17 MB 的课程、编辑器和 Python 离线资源。页面明确显示「离线资源已准备」后，可以断网重开网站、学习、判题和下载项目素材。SQLite 与 CodeMirror 编辑器资源随站点提供，无需访问第三方 CDN；编辑器加载失败时回退为普通文本框。外部文档和大模型问答仍需联网。浏览器清理数据、隐私模式或存储回收可能移除缓存及本机进度，请定期导出备份。

新版资源下载完成后显示「应用更新」按钮；应用会刷新当前页面并保留草稿。其他已打开标签页仍可使用其缓存资源，避免执行中途被强制刷新。

## 学习与数据

- 课程整段执行和判题使用独立变量命名空间，运行场的本条模式单独保留变量；文件在同一个临时虚拟文件系统内，刷新运行环境后清空。
- 运行最多 15 秒，可手动停止；停止会重置运行场变量，不会删除草稿。
- 顶层 `asyncio.run(coro)` 在浏览器已有事件循环中适配为 `await coro`；本地 Python 仍使用原始代码。
- 进度、小节完成状态、练习/运行场/项目草稿、项目验收清单保存在当前浏览器。在「我的进度」中导出与导入备份；导入会替换当前数据，问答密钥不包含在备份中。
- 课程编号沿用指南，10、15—17 层目前仅有速查专题。53 道习题覆盖全部 16 个已上线课程章节，94 条报错训练覆盖全部 93 个课程小节。
- 六个项目在本地 Python 完成，项目页提供起始代码、参考实现和验收清单；第三方服务或库的运行条件见各项目步骤。

## 验证

需要 Node.js 24 与 Python 3.13。首次运行 `npm ci`，然后：

```text
npm test
python tools/verify_examples.py
python tools/verify_expects.py
python -m unittest discover -s tests -p "test_*.py"
```

JavaScript 测试实际加载仓库中的 Pyodide WASM，验证整段/逐条运行、判题、变量隔离、停止与超时；页面交互在 DOM 环境验证。Node Worker 测试只适配消息传输与资源路径，执行的是实际生产 Worker 与引擎。

浏览器验收使用独立 Chromium：

```text
npx playwright install chromium
npm run test:browser
```

测试通过实际点击、键盘输入、触控模拟和下载操作执行，并覆盖真实页面缩放、独立浏览器进程重启、弱网、完整离线与版本升级。测试站点使用与 GitHub Pages 相同的 `/python-learn-site/` 路径，只提供可发布文件。离线清单以 Git 可发布文件生成，排除本地缓存，并统一换行后计算版本。

外链检查：`node tools/inventory-links.cjs` 后执行 `python tools/check-links.py`。

验收记录与截图见 [docs/verification/acceptance.md](docs/verification/acceptance.md)。手机测试属于 Chromium 尺寸/触控模拟，未替代 Android/iOS 真机、系统键盘和屏幕阅读器验收。外部大模型调用需要自行配置兼容接口和密钥，本仓库测试不产生付费调用。
