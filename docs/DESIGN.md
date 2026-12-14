# dsh-think-slider 技术设计

> 状态：已实现，全量离线测试全绿（项数以 `npm test` 输出为准，不写入文档）。
> 结构遵循 [STRUCTURE.md](STRUCTURE.md)；配置模型见 [CONFIG-DESIGN.md](CONFIG-DESIGN.md)；
> ZCode 视觉逐项对照见 [AUDIT.md](AUDIT.md)。

## 1. 功能定位

**纯配置插件**：推理档位 UI 三件套 + 用户可自行调整的全部样式。

1. **菜单滑杆**——模型菜单「推理等级」行下的胶囊轨道（拖动离散切档、松手提交、
   10s 超时回滚、指针自接管）；
2. **模型选框 Think 样式**——能量竖条 + 档位名采样色换色；
3. **聊天框氛围**——描边 + 四层辉光 + 漂浮粒子；
4. **主题模型配置**——预设二选一（ZCode / HighSpeed）+ 单一可调主题，
   详情页卡片实时预览、草稿/保存。无自动切换（自动 HighSpeed 已按需求移除）。

## 2. 架构

```
┌─ Host 半区 lib/index.js ── 空逻辑 + 静态审计客户端产物（三条纪律见 STRUCTURE §3.4）
│
└─ Client 半区 lib/client.js（src/client/ 有序模块拼接构建）
   ├─ 挂载点：conversation.input.right slot（每会话立足点，渲染不可见锚点）
   ├─ DOM 桥（70-bridge）：fail-open 语义锚点定位官方「推理等级」行 → 注入滑杆容器
   ├─ 数据（60-directory + 40-model-data）：directoryFor(sessionId).store 读快照，
   │   useSyncExternalStore 订阅，退避重试（上限间隔 3s）；directory.select() 写
   ├─ 提交（65-commit）：松手才提交 · 10s 超时释放与回滚 · 单飞 + 排队最新值
   │   切会话卸载旧管道，切模型隔离提交与排队状态，迟到结果不再修改新模型状态
   │
   ├─ ★ 主题模型（30-settings，v3）：
   │     settings = { 结构开关×6, activeThemeId, theme }
   │     theme 六段：effort / maxGradient / bubbles / meter / seat / composer
   │     PRESET_THEMES：preset:zcode（绿→蓝无氛围 12 颗）/ preset:highspeed（蓝→紫全套 32 颗）
   │     normalizeTheme 逐字段收口；flatToTheme 迁移 v2 扁平键；LEGACY_KEY_MAP 兼容 v1 键名
   │
   ├─ ★ 生效视觉（effectiveVisual，纯投影）：
   │     恒为用户主题的扁平投影（无模型判定、无触发参数）；
   │     WeakMap 按设置对象缓存（面板/卡片互不逐出，引用稳定）
   │     输出 = switchView(开关) ⊕ themeToFlat(主题) 的扁平视觉视图
   │
   └─ 渲染消费（已验证管线不改）：95-components / 90-slider-visual / 96-preview-card /
         applyThemeVars 全部消费扁平视图——主题是唯一事实源，扁平只是渲染接缝的投影
```

**设计要点**：主题模型落在存储与编辑层（卡片编辑 theme 字段），渲染层通过
`themeToFlat` 投影继续消费扁平形状——已测试的渲染管线零改动，新增的只有
「主题 → 投影」一层纯函数（测试断言 `themeToFlat(HighSpeed 预设)` 与
`visualDefaults()` 逐值相等）。

## 3. 关键机制

- **单实例守卫**：插件可能被加载两份（HMR 边界），`__dtsLivePanels` 全局表 +
  effect 期 token 选举（cleanup 末尾幸存者 recheck）保证同一时刻只有一份 UI 渲染。
- **共存让位**：目标行已有 `.ces-inline` / `.sse-inline` 或任何不属于本插件的
  `[role="slider"]`（含 `.zshs-inline`）就让位——通用守卫使互让对称成立；
  视觉装饰不互让，同类插件建议只开一个。
- **样式认领**：`<style>` 带标记，加载器在 HMR 卸载时认领清理；主题变量覆盖层
  **原地更新 textContent**（每 render 重建 style 标签是已踩过的坑）。
- **拖动交互**：圆钮、填充、模型按钮能量条和文字颜色、菜单及模型按钮的档位文字与无障碍读数跟随同一草稿；
  能量条与文字换色的开关独立生效；
  草稿只改已识别的显示文字，拖动期间不写宿主；松手前先恢复宿主文字，再提交最终坐标，
  系统取消、指针捕获丢失或模型切换时回滚显示；捕获失败时用窗口监听兜底并在结束时清理。
- **粒子层资源**：亮暗主题变化时重建粒子色板；多个画布短暂重叠时共享宿主隔离样式，最后一层清理后还原。
- **目录生命周期**：渲染时仅读取快照，订阅、目录载入和重试在组件提交后启动，卸载时退订。
- **抗瞬时为空**：宿主刷新目录时瞬时丢 `efforts`，同模型用缓存档位兜底。
- **引用稳定**：effectiveVisual 以 WeakMap 按设置对象缓存投影，effect 依赖
  vc 整体对象时不因无关重渲染抖动。
- **气泡**：数量/速度来自主题（`bubblesFor(cfg)` 单一参数），模板循环复用
  ZCode 原表；速度倍率范围为 `0.2×~4×`、步进 `0.1×`，渲染使用的是 `animationDuration`，速度倍率先生成参考距离下的播放时长，
  再按实际填充层（气泡动画层）的总移动距离同比例调整时长和错峰延迟，设置页预览与会话菜单保持相同的实际流动速度。
- **设置页**：预设、滑杆、颜色、模型选框和聊天框按功能分组；开关、按钮和预览菜单容器调用 DSH 官方基元，布局及其余控件使用官方主题令牌。预览滑杆、席位视觉数据和粒子引擎与会话共用；宿主的模型选框未通过公开客户端入口导出，因此预览中的模型按钮仍是简化结构。

## 4. 边界情况

| 情况 | 行为 |
| --- | --- |
| 当前模型无 `reasoning` 元数据 / 只有一个可选项 | 不注入滑杆容器 |
| 当前档位为 null（模型默认） | 不增加 Default 档位；按 Off 样式展示，不推断真实强度、不写入 Off |
| 官方菜单行认不出（语言表外/结构变化） | fail-open，不注入 |
| 会话目录不可用 | 退避重试（60→3000ms，之后每 3s 重试），滑杆不出现 |
| 提交超时（10s 宿主未回报） | 回滚显示、提示并恢复操作；迟到结果不覆盖后续状态 |
| 存储里的坏主题数据 | normalizeTheme 逐字段回落默认（HighSpeed 预设） |
| v2 扁平 / v1 旧键名存储 | flatToTheme + LEGACY_KEY_MAP 自动迁移 |
| reduced-motion | 气泡/滚动/弹性全部静止 |

## 5. 验收用例

1. 打开模型菜单 →「推理等级」行下出现胶囊滑杆，档位与官方行一致。
2. 拖动松手 → 触发按钮档位名更新（宿主真实回报驱动）；拖动中无请求。
3. 切模型 → 档位集合跟随；无元数据模型不出现滑杆。
4. 详情页：选 ZCode 预设 → 预览即时变绿→蓝无氛围；改颜色区间/气泡数 → 即时可见；
   保存后会话立即跟随；恢复默认回 HighSpeed 预设。
5. 与其他推理滑条插件同时启用 → 滑杆行互让不打架。
6. 关闭插件行 → 注入的 DOM、样式、监听全部清理。
7. 浅/深主题、reduced-motion、中英文界面各过一遍。

## 6. 路线图

- [x] 主题模型 v3：预设 + 单一可调主题 + v1/v2 迁移 + 投影渲染（纯配置）
- [x] 自动 HighSpeed 触发已按需求移除（含 isGlmHighspeedModel、data-hs、
      HS 专属逐颗气泡时序表（HS 预设用 3.2× 共享表近似平均速度）、触发引擎与相关测试）
