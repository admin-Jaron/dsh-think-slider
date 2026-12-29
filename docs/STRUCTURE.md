# 项目结构与维护约定

本项目是单包 DSH 插件。宿主条目由 `lib/index.js` 提供；客户端源码使用 ES 模块，由 `scripts/build.mjs` 通过 esbuild 打包为 `lib/client.js`。打包器生成 DSH 客户端工厂包装，模块和宿主依赖在工厂执行时初始化。

| 路径 | 用途 |
| --- | --- |
| `package.json`、`cordis.patch.yml` | npm 发布清单和 DSH 插件入口 |
| `lib/contract.js` | 包身份和构建、宿主审计共用的产物标志 |
| `src/client/entry.js`、`wiring.js` | 客户端入口、服务与插槽接线 |
| `src/client/settings.js`、`settings-store.js`、`validation.js` | 配置模型、持久化订阅和输入校验 |
| `src/client/model-data.js`、`directory.js`、`commit.js` | 模型数据、目录访问和提交管道 |
| `src/client/algorithms.js`、`think-runtime.js` | 视觉算法、共享视图状态和动效生命周期 |
| `src/client/slider-control.js`、`slider-visual.js`、`seat-indicator.js` | 可注入的滑杆交互、滑杆和指示条结构 |
| `src/client/bridge.js`、`session-hooks.js`、`components.js` | DSH DOM 桥、会话适配 hook（选主、目录快照、菜单桥、提交与草稿）和组件编排 |
| `src/client/settings-editor.js`、`settings-card.js`、`settings-row.js` | 独立设置编辑器、存储接线和统一表单行控件 |
| `src/client/preview.js` | 预览宿主和会话数据适配 |
| `src/client/preview-session.js`、`preview-host-styles.js`、`host-style-observer.js` | 预览中的只读会话数据、宿主控件、样式识别和共享监听 |
| `src/client/observable.js` | 外部状态订阅通用接缝 |
| `src/client/react-commit.js` | 已提交的交互与动效回调引用 |
| `src/client/prologue.js`、`i18n.js`、`styles.js`、`particles.js` | 共享常量、翻译、样式和粒子 |
| `lib/client.js` | 已提交的生成产物，DSH 本地目录安装直接读取 |
| `test/` | 离线测试：产物契约、加载、注入名双形态探测、渲染、设置与并发编辑、提交、交互、运行时、预览并发、样式观察、粒子、回归、locale 生命周期；`helpers.mjs` 为共享脚手架（含源码模块直加载），`browser.test.mjs` + `browser-fixture.js` 跑真实 Chromium DOM 交互 |
| `locale/` | 八语种插件元信息；官方概念使用 DSH 词典，插件专属文案及其翻译在 `src/client/i18n.js` |
| `docs/` | 当前设计、结构、配置说明和 ZCode 对照 |

## 双版本兼容层

两处分叉：注入名（`wiring.js` 的 `SESSION_SERVICE`，探测 cordis 的 `normalizeServiceName`）——0.4.x 冒号规范、0.3.x 回落点号；官方词典 ns（`i18n.js` 的 `nsCandidates`）——冒号优先、点号兜底。其余 API 面两版同名。

清理指引：官方移除点号规范化层后（见官方升级指南 cordis-associate-colon 条目，`.`→`:` 过渡兼容）删 `wiring.js` 点号分支；词典 ns 迁移的确认方法是查官方 master `packages/client/*/src/client/index.ts` 的 `NS` 常量是否改冒号（2026-12 查证仍点号），确认后把 `OFFICIAL_TERMS` 主表翻冒号、删 `nsCandidates` 点号候选。同步收缩 `test/compat.test.mjs` 与 `test/helpers.mjs` 的 cordis 桩（搜索 `dsh-compat(` 定位）。

## 修改与验证

会话与预览向 `useThinkSurface` 注入配置投影、档位显示计算、滑杆事件回调和宿主节点能力；核心管理相同的交互及动效。粒子使用最新的几何与外观回调；宿主节点替换时，适配器需要更新 `hostKey`，以迁移粒子并清理旧节点。`SliderControl` 渲染滑杆，指示条结构使用同一份模板。会话适配器负责连接官方目录和写入，预览适配器使用本地档位并保持只读。`SettingsEditor` 的设置值、保存、重置和预览组件均由外部传入；传入 `getSettings` 时，草稿按最新存储判定改动，本页的编辑不会因其他设置页刚保存而丢失。

DSH 模型按钮和输入框仍由宿主拥有，会话端通过 DOM 桥按输入框接入，预览端组装宿主外壳并引用可识别的官方样式；官方结构变化仍可能需要调整适配。以上接口是仓库内的模块接缝，不作为 npm 对外稳定 API。

1. 修改 `src/client/`，不要只修改生成的 `lib/client.js`。
2. 运行 `npm run build` 打包并更新产物，再运行 `npm test` 检查产物一致性并执行测试。提交时一起提交更新后的 `lib/client.js`。
   修改 DOM 桥、拖动或颜色时运行 `npm run test:browser`；可用 `CHROME_BIN` 指定浏览器。
3. 修改设置字段时同步预设、规范化、界面、翻译、文档和测试；旧设置迁移路径应保持可验证。
4. 界面锚点依赖宿主语义属性和官方词典中的档位文案；识别失败时不注入滑杆。更新锚点应对照实际宿主 DOM，避免猜测。
5. 样式和 DOM 资源必须随插件卸载清理；配置保存后应同步已打开的会话。

实机安装、外观和兼容性由作者在 DSH 桌面端试用确认，不另记清单。
