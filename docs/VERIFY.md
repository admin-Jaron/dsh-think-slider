# dsh-think-slider 验证清单

> 分层验证。当前状态：L0/L1 离线全绿；L2–L5 待实机执行。
> 每次跑完在下方记录日期与结论。

## L0 静态（已绿 ✅ 2026-12-04）

- [x] `node scripts/build.mjs`：模块拼接、语法可解析、身份标志齐全
- [x] `node --check lib/index.js` / `node --check lib/client.js`
- [x] 八语种 locale JSON 可解析（meta.title + meta.description，无 meta.detail）
- [x] `cordis.patch.yml` 行 name = 包名；`package.json` `files` 涵盖全部发布文件
- [x] 图标 XML 合法，Chrome 栅格化像素分布符合设计色（渐变蓝紫在场）

## L1 测试（已绿 ✅ 2026-12-15）

- [x] `npm test` = build + bundle / render / commit / interaction / particles / locale-lifecycle 测试全绿（项数以运行输出为准，不写入文档）
- [x] 主题模型断言：themeToFlat(HighSpeed 预设) 与 visualDefaults 逐值相等；
      v2 扁平键迁移；坏值收口；effectiveVisual 纯投影与 memo 引用稳定
- [x] 异步行为：提交超时、模型切换与迟到结果、默认状态显示、排队与目录延迟就绪
- [x] 拖动交互：React 事件测试覆盖菜单与按钮读数、能量条及文字换色独立开关、宿主更新、拖动中切换模型、草稿显示、批量事件、取消、捕获失败及卸载清理；DOM 和 portal 使用桩件
- [x] 粒子层：亮暗主题切换、快速启停、画布失败及宿主样式恢复（使用画布桩件）
- [x] 目录生命周期：空会话渲染、就绪后订阅、渲染期无资源副作用、卸载退订
- [x] 渲染冒烟：设置卡片（预设选择器 + 全部开关 + 联动折叠 + 实时预览）
      与面板（锚点 / 桥 / 卸载清理）真 React 跑通

## L2 安装（待实机）

- [ ] DSH「插件 → 添加插件 → 安装第三方插件」选本目录；结果 `application: applied`
- [ ] 插件列表出现「推理档位滑块」行；重启 DSH 后仍在

## L3 元信息（待实机，中英两语言）

- [ ] 卡片：标题、描述、图标正确，无占位回退、无元数据诊断
- [ ] 详情页：回退 README 显示（预期行为，无 meta.detail）
- [ ] 浅/深主题下图标可读

## L4 行为（待实机，DESIGN.md §5）

- [ ] 打开模型菜单 →「推理等级」行下出现胶囊滑杆，档位与官方行一致
- [ ] 拖动松手提交 → 触发按钮档位名更新；拖动过程中无网络请求
- [ ] 详情页：选「默认」预设 → 预览变绿→蓝无氛围；改采样色/气泡数即时可见；
      保存后会话跟随；「恢复默认」回 HighSpeed 预设
- [ ] 关闭插件行 → DOM/样式/监听全部清理

## L5 环境（待实机）

- [ ] 浅/深主题、运行中切换 reduced-motion
- [ ] 与 dsh-slider-effort（.sse-inline）/ dsh-codex-effort-slider（.ces-inline）/
      zsh-high-speed（.zshs-inline）同时启用 → 滑杆行互让
- [ ] 中文/英文界面各过一遍 L3/L4

## 记录

| 日期 | 层 | 结论 |
| --- | --- | --- |
| 2026-12-04 | L0+L1 | 全绿（自动 HighSpeed 移除 + 文案规范化后） |
| 2026-12-08 | L0+L1 | 全绿（新增行锚点失联告警 + 发布面出处扫描） |
| 2026-12-04 | 主题模型 | v2 扁平配置 → 主题模型（预设 + 单一可调主题）落地，旧数据自动迁移 |
| 2026-12-04 | L2–L5 | 未执行——需 DSH 桌面端实机安装后人工核验 |
| 2026-12-15 | L1 | 全绿；动态切换减少动态效果使用 DOM 与媒体查询桩验证，未做桌面端实机验证 |
