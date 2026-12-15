# CONFIG-DESIGN.md — 主题配置化设计蓝图

> 状态：**主题模型已实施——定位为纯配置插件**：内置预设
> （Default / HighSpeed）+ 单一可调主题（effort / maxGradient / bubbles /
> meter / seat / composer 六段），渲染层经 themeToFlat 投影消费——扁平形状是
> 渲染层的派生视图，主题才是事实源。
> **已按需求移除**：自动切换（autoHs / isGlmHighspeedModel / data-hs /
> 与触发引擎（resolveActiveTheme / triggerMatches / validateTheme /
> migrateLegacySettings，连同其测试）；多配置（用户主题名录 / 导入导出）不做。
> 预设载入气泡节奏，节奏可独立设置；HighSpeed 使用官方公式，默认速度 1×。
> 「恢复默认」总是采用当前版本预设值，不迁移或覆盖已保存主题。
> 本文 §0–§8 中关于触发规则、锁存、userThemes 的章节为**已退役的设计史**，
> 仅供溯源；§1 宿主数据源调研结论仍有效。ZCode 原值基线见 `AUDIT.md`。

## 0. 核心模型（v2 定稿：主题 + 触发，无"HS 模式"概念）

- **主题（theme）**：纯视觉包。内置 `default`（绿→蓝，ZCode 观感）与 `highspeed`（蓝→紫，ZCode HS）——**highSpeed 只是其中一个主题**，不是模式。
- **激活主题（activeThemeId）**：用户手动选的当前主题。
- **触发规则（trigger）**：条件成立 → 切到绑定的主题；条件不再成立 → 按 `exit` 策略处理：
  - `revert`（切回）：非触发态自动回到激活主题（无状态，实时求值）——**今天的 HS 行为 = 这条规则的实例**
  - `keep`（保持）：触发后**锁存**该主题，条件消失也不切回；直到用户手动换主题、或另一条规则命中、或规则被禁用/删除
- 官方未来出新模式（如某种 EffortX 模型）→ 用户新建规则：模型名匹配 `/effortx/i` → 绑定任意主题 → 选保持或切回。**无需发版。**

## 1. 宿主数据源调研结论（源码查证，当前安装）

### 1.1 档位清单：没有全局表，是"每模型的适配器元数据"

- 类型：`ReasoningEffortId`（`@deepseek-ai/dsh-llm`，brandString，无校验）。
- 清单本体：`reasoning.efforts[] = { id, name, description? }` + `reasoning.defaultEffort`——provider 适配器按模型给出，Host 校验后随共享模型目录下发（`dsh-client-ui-model-selection/src/client/catalog.ts`）。
- 官方选框（`ModelSelect.tsx`）档位行 = `provider-default` 兜底行（`defaultEffort === undefined` 时插入，文案 "Default"）+ `efforts[]`。「7 档含 off」因模型而异，不是常量。
- **结论：插件会话滑杆已在读官方同源数据（`modelDirectories.directoryFor(sessionId).store`），保持；预览（无 session）用合成档位（§4）。**

### 1.2 模型名与兜底文案（`ModelSelect.tsx` + `locales.ts`）

- 模型名：`state.current`（共享目录快照，插件已消费同一快照）。
- 官方兜底：`trigger.fallback` = **「请选择模型」**；`trigger.loading` = 「正在加载模型…」；无档位选择显示 `effort.providerDefault` = **「Default」**；触发器 = `${modelLabel} · ${effortLabel}`。
- 插件采用：详情页预览席位模型名改用「请选择模型」（演示未配置态）；会话侧名字本就来自官方按钮（桥只读取）。

## 2. 主题 schema

```jsonc
theme = {
  id: "builtin:default" | "builtin:highspeed" | "user:<ts>",
  name: string,
  effort: { from: "#22c55e", to: "#4d93f8", oklch: true },      // 采样区间 + 插值空间（思考档线性尺）
  maxGradient: {
    threshold: 100,                        // 0~100：填充宽度过阈值 → ::before 渐变淡入（100=仅顶格，0=恒渐变）
    from: "#22c55e", to: "#4d93f8",        // 缺省 = effort 对，可独立配
    oklch: true
  },
  particles: { enabled: true,
    colorLight: "rgb(116 83 176 / 76%)",  colorDark: "rgb(179 146 255 / 76%)",
    highlightLight: "rgb(116 83 176 / 100%)", highlightDark: "rgb(179 146 255 / 100%)",
    glowLight: "rgb(116 83 176 / 38%)",   glowDark: "rgb(179 146 255 / 68%)" },
  border:  { enabled: true, light: "#6041ff", dark: "#b392ff" },   // 描边（选框按钮 + composer）
  glow:    { enabled: true, light: "#6041ff", dark: "#a888f2" },   // 辉光基础色（四层 alpha 1/4/15/26% 派生）
  surface: { light: "#ffffff", dark: "#151515" },
  meter:   { mode: "follow", from: "#22c55e", to: "#4d93f8" },   // 竖条配色：follow=跟随胶囊采样区间 / custom=独立 from,to
  bubbles: { speed: 1, count: 12 }       // speed 0.2~4×，step 0.1×；count 覆盖默认（普通 12 / HS 32，上限 48）
}

settings 扩展 = {
  ...保留结构开关: seatThink, menuSlider, stops, bubbles,
  activeThemeId: "builtin:default",          // 用户手动选的基础主题
  userThemes: theme[],                       // 自定义（上限 20，可导入导出）
  triggers: [                                // 有序，先命中先生效
    { id, enabled: true,
      condition: { type: "modelName", pattern: "highspeed|flashx" },   // v1 唯一条件类型：模型名正则（大小写不敏感）
      themeId: "builtin:highspeed",
      exit: "revert" }                       // "revert" 切回 | "keep" 保持
  ],
  latch: { ruleId, themeId } | null          // keep 规则的锁存状态（持久化）
}
```

内置不可删改：`builtin:default` / `builtin:highspeed`（参数 = AUDIT 原值），可复制起点。内置触发规则（迁移产物，可编辑可禁用）：
`{ condition: modelName /highspeed|flashx/i, themeId: builtin:highspeed, exit: "revert" }`——**语义与主题模型化之前的 HS 完全等价**。

## 3. 激活主题求值（每次 store/settings 变化时，纯函数）

```
1. 规则扫描（数组序）：第一条 enabled 且条件命中的规则 → effective = rule.themeId
   · exit=revert：条件消失自然落回（无状态）
   · exit=keep ：命中时写 latch { ruleId, themeId }
2. 无规则命中时：latch 存在且其规则仍 enabled → effective = latch.themeId
   （latch 规则被禁用/删除/手动换主题 → 清 latch）
3. 兜底：effective = activeThemeId
4. 手动换主题（卡片选择器）= 写 activeThemeId + 清 latch
```

HS 等价性验证：模型名含 highspeed/flashx → 规则命中 → highspeed 主题（紫）；不含 → 无规则命中、无 latch → default（绿蓝）= 现状逐位一致；`exit: "keep"` 则是新增能力（触发后即使换回普通模型也保持紫，直到手动换）。

## 4. 生效链（组件零改动的关键）

1. `applyThemeVars(vc)`（主题经 themeToFlat 投影后下发）：把
   `--dts-success / --dts-blue / --dts-max-grad / --dts-seat-border / --dts-composer-border`
   写入**变量覆盖层 `<style id="dts-theme-vars">`**（**原地更新 textContent**——HMR 教训）；暗色分支用 `body[data-ds-dark-theme]` 同层选择器（预览舞台则按 `data-dts-appearance` 局部选择，见 20-styles）。四层辉光不设变量——在使用元素上以 color-mix 从描边色按 1/4/15/26% 现场派生（fourLayerGlow）。
2. JS 消费方改读主题：`seatThinkColors` 色对、`gradientCss` 渐变串（含插值空间 oklch/oklab/sRGB）、`particlePaletteFrom`、气泡 count/speed——签名不变，来源换主题。
3. 阈值：`data-max` 判定与竖条渐变开关都走 50-algorithms 的 `sliderGradientOn(vc, display)` = 全档线性滑杆位置 `sliderPct >= sliderGradientThreshold`（同一把比较尺，单一归属；气泡出现位置另走 `sliderBubblesOn`，位置尺同、阈值字段不同）。
4. 广播：writeSettings → SETTINGS_EVENT → useSettings（useSyncExternalStore）→ 全组件即时刷新（链路已有）。

## 5. 详情页预览改动

- 档位数：按钮组 → **± 步进器**，1~6 档（含 off）；合成档名 `off, Low, Medium, High, Max, Ultra, Extreme`（注明：真实档位来自模型适配器元数据，§1.1）。
- 席位模型名：`GLM-5.3-Flash` → 官方兜底文案「请选择模型」。
- 新控件：当前主题选择器、触发规则列表（模型名 pattern 输入 + 主题下拉 + 保持/切回 + 启用 + 增删/排序）、复制主题、颜色对编辑（hex 输入）、阈值滑杆、气泡速度/数量滑杆、粒子/描边/辉光开关。

## 6. 迁移（旧 settings → 主题 + 触发）

| 旧键 | 迁移 |
|---|---|
| 无 themes/triggers | 生成 `builtin:default` + `builtin:highspeed` + 内置 HS 触发规则（modelName 匹配，revert） |
| `highSpeed: true`（手动开） | `activeThemeId = builtin:highspeed`（一次性），键退役 |
| `maxGradient: true/false` | 两内置主题 `threshold = 100 / 0` |
| `hsParticles/hsSeatGlow/hsComposerGlow: false` | 主题内 `particles.enabled / border.enabled+glow.enabled = false` |
| `seatThink/menuSlider/stops/bubbles` | 原样保留（结构开关） |

退役键：`highSpeed`、`maxGradient`、`hsParticles`、`hsSeatGlow`、`hsComposerGlow`（读侧兼容一版后删除）。`isGlmHighspeedModel` 的匹配表收敛进内置触发规则的 pattern。

## 7. 分期

| 期 | 内容 | 验收 |
|---|---|---|
| T1 | schema + 迁移 + 内置主题/规则 + 触发求值引擎 + 变量覆盖层 + JS 消费方改读主题 | 行为与主题模型化之前完全一致（纯重构，含 HS 自动命中） |
| T2 | 卡片 UI：主题选择器、触发规则列表（含保持/切回）、复制主题、颜色对编辑、阈值滑杆、气泡速度/数量、± 档位步进器、预览模型名换官方兜底文案 | 每个控件改动立即可见（既有验收标准） |
| T3 | 导入导出 JSON、用户主题管理（重命名/删除） | 导入坏数据整体回落内置 |

## 8. 红线

- `builtin:*` 参数 = AUDIT 原值；触发规则可改，内置主题本体不可改写。
- 变量覆盖层必须原地 textContent；禁止每 render 重建 style 标签。
- 采样尺不回退：思考档线性、胶囊/竖条/文字三处同源（主题模型化之前语义）。
- 触发条件 v1 只实现 modelName 正则；schema 留 `type` 字段供未来条件类型（provider/模型 id/……）扩展，不开放自由 JS。
