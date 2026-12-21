# 项目结构与维护约定

本项目是单包 DSH 插件。宿主条目由 `lib/index.js` 提供；客户端源码使用 ES 模块，由 `scripts/build.mjs` 通过 esbuild 打包为 `lib/client.js`。打包器生成 DSH 客户端工厂包装，模块和宿主依赖在工厂执行时初始化。

| 路径 | 用途 |
| --- | --- |
| `package.json`、`cordis.patch.yml` | npm 发布清单和 DSH 插件入口 |
| `lib/contract.js` | 包身份和构建、宿主审计共用的产物标志 |
| `src/client/entry.js`、`wiring.js` | 客户端入口、服务与插槽接线 |
| `src/client/settings.js`、`validation.js` | 配置模型、规范化和输入校验 |
| `src/client/model-data.js`、`directory.js`、`commit.js` | 模型数据、目录访问和提交管道 |
| `src/client/algorithms.js`、`bridge.js` | 视觉算法和宿主 DOM 桥 |
| `src/client/components.js`、`preview-card.js`、`slider-visual.js` | 会话、设置预览及滑杆组件 |
| `src/client/preview-session.js`、`preview-host-styles.js` | 预览中的只读会话数据、宿主控件及样式识别 |
| `src/client/prologue.js`、`i18n.js`、`styles.js`、`particles.js` | 共享常量、翻译、样式和粒子 |
| `lib/client.js` | 已提交的生成产物，DSH 本地目录安装直接读取 |
| `test/` | 产物契约、React 渲染、提交、交互、粒子和 locale 生命周期测试，以及真实 Chromium DOM 交互测试 |
| `locale/` | 八语种插件元信息；官方概念使用 DSH 词典，插件专属文案及其翻译在 `src/client/i18n.js` |
| `docs/` | 当前设计、视觉对照和验证清单 |

## 修改与验证

1. 修改 `src/client/`，不要只修改生成的 `lib/client.js`。
2. 运行 `npm run build` 打包并更新产物，再运行 `npm test` 检查产物一致性并执行测试。提交时一起提交更新后的 `lib/client.js`。
   修改 DOM 桥、拖动或颜色时运行 `npm run test:browser`；可用 `CHROME_BIN` 指定浏览器。
3. 修改设置字段时同步预设、规范化、界面、翻译、文档和测试；旧设置迁移路径应保持可验证。
4. 界面锚点依赖宿主语义属性和已知文案；识别失败时不注入滑杆。更新锚点应对照实际宿主 DOM，避免猜测。
5. 样式和 DOM 资源必须随插件卸载清理；配置保存后应同步已打开的会话。

实机安装、外观和兼容性检查见 [VERIFY.md](VERIFY.md)。
