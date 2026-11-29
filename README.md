# Python 新手学堂

面向中文初学者的 Python 课程与速查网站，使用静态文件，可部署到 GitHub Pages。

## 本地预览

在仓库目录运行 `python -m http.server 8000`，打开 `http://localhost:8000/`。
代码执行使用 Web Worker，请通过 HTTP/HTTPS 访问，不要双击 HTML 以 file:// 打开。

浏览器内运行 Python 3.12（Pyodide 0.26.4）。第一次加载需要下载约 15 MB 运行资源；同源运行资源会缓存，整站离线访问不作保证。SQLite 运行包已随站点提供。编辑器 CDN 不可用时回退为普通文本框。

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

这些自动检查不替代手机、屏幕阅读器与真实浏览器视觉验收。外部大模型调用需要自行配置兼容接口和密钥，本仓库测试不产生付费调用。
