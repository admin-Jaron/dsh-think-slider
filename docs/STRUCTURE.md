# 项目结构与维护约定

本项目是单包 DSH 插件。宿主条目由 `lib/index.js` 提供；客户端工厂是 `lib/client.js`，由 `src/client/` 中按序排列的闭包片段通过 `scripts/build.mjs` 拼接。片段不是 ES module，跨片段共享同一工厂作用域。

| 路径 | 用途 |
| --- | --- |
| `package.json`、`cordis.patch.yml` | npm 发布清单和 DSH 插件入口 |
| `lib/contract.js` | 包身份和构建、宿主审计共用的产物标志 |
| `src/client/00–30` | 工厂入口、国际化、样式和设置模型 |
| `src/client/40–65` | 模型数据、视觉算法、目录访问和提交管道 |
| `src/client/70–97` | DOM 桥、粒子、滑杆、设置预览及插件接线 |
| `lib/client.js` | 已提交的生成产物，DSH 本地目录安装直接读取 |
| `test/` | 产物契约、React 渲染、提交、交互、粒子和 locale 生命周期测试 |
| `locale/` | 八语种插件元信息；界面优先使用 DSH 词典，插件文案及回退翻译在 `src/client/10-i18n.js` |
| `docs/` | 当前设计、视觉对照和验证清单 |

## 修改与验证

1. 修改 `src/client/`，不要只修改生成的 `lib/client.js`。
2. 运行 `npm run build` 更新产物，再运行 `npm test` 检查产物一致性并执行测试。提交时一起提交更新后的 `lib/client.js`。
3. 修改设置字段时同步预设、规范化、界面、翻译、文档和测试；旧设置迁移路径应保持可验证。
4. 界面锚点依赖宿主语义属性和已知文案；识别失败时不注入滑杆。更新锚点应对照实际宿主 DOM，避免猜测。
5. 样式和 DOM 资源必须随插件卸载清理；配置保存后应同步已打开的会话。

实机安装、外观和兼容性检查见 [VERIFY.md](VERIFY.md)。
