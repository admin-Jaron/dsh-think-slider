# ZCode 一比一复刻审计（dsh-think-slider vs zai-org/ZCode）

蓝本：ZCode 官方开源（MIT）。逐文件盘点其 HighSpeed / 推理档位的**每一项样式与交互**，
标注：✅ 已实现且参数一致 / 🔶 已实现（有偏差，注明）/ ➖ 无法落到 DSH（注明原因）。
参数未经注明处均为 ZCode 原值。

## 1. 菜单滑杆（composer-thought-slider.css + ComposerModelMenu.tsx）

| ZCode 项 | 参数 | 状态 |
|---|---|---|
| 胶囊轨道 | top 4px / 高 24px / 圆角 / bg fg 10% / 内描边 fg 10% | ✅ |
| 填充 | `var(--color-success)`；宽 `calc(14px + (100% - 28px) * p)`；120ms ease-out | 🔶 **用户设计偏移**：非(MAX+渐变)时填充 = `meterColorFor` 采样纯色，**思考档线性尺（与档位名文字/能量竖条三处同源）**，off 不参与（灰/无填充）；ZCode 是固定 success/blue 且无多纯色示例；MAX+渐变开的 `::before` 淡入保持原样；另加 background-color 200ms 过渡 |
| MAX 渐变（普通） | `linear-gradient(270deg in oklch shorter hue, blue → success)`，200ms 淡入 | ✅ |
| MAX 渐变（HS） | 填充变蓝；`linear-gradient(90deg in oklab, blue → purple)` | ✅（关「MAX 渐变」时同样回落采样纯色） |
| MAX 气泡 | 普通 12 颗（2.6–3.6s 原表）；HS 32 颗沿用普通表，预设 speed=3.2×，280px 参考轨道平均周期约 0.98s（ZCode HS 约 0.99s）；单颗 duration / delay 排列不同 | 🔶 平均速度近似，未复制 ZCode 的 HS 专属时序表 |
| 档位圆点 | size-1；filled 白 30%；hover scale 1.75；120ms | ✅ |
| 圆钮 | 28px 白、shadow-sm、top 2px、`left calc((100% - 28px) * p)`、120ms | ✅ |
| 原生 range 覆盖 | thumb 28px / margin-top 2px / 轨道 32px 全透明 | ✅ + 自接管指针（官方菜单行会取消原生拖拽，见 README） |
| 禁用态 | opacity 0.5；`:has(input:focus-visible)` 外环 | ✅ |
| 提交时机 | keyUp（Home/End/方向/PageUp/Down）/ pointerUp / change；悬停圆点坐标 ≤10px 且非触屏 | ✅ |
| 单档模型 | 只出标题不出滑杆 | ✅（连容器都不注入） |
| 关闭档语义 | NO_THOUGHT_LEVEL_VALUES 原表（disabled/false/no/none/nothink/no-think/no_think/off），大小写不敏感 | ✅ |
| ComposerEffortHeading | 标题行 label+value+快捷键 | ➖ 官方「推理等级」行已有同等内容，不重复造 |

## 2. Think 控件（ThoughtLevelCycleControl + ComposerThoughtIndicator）

| ZCode 项 | 参数 | 状态 |
|---|---|---|
| 能量竖条 | w-1 (4px)、h-4 (16px)、spring `300ms cubic-bezier(0.34,1.56,0.64,1)`、progress>0 时 min-h 1 (4px) | ✅（挂模型选框，用户指定移除脑图标） |
| 能量进度 | 只数「会思考」的档位：(idx+1)/thinking×100，关闭档=0 | ✅ |
| 脑图标 / "model HighSpeed" 标签 | — | ➖ 用户明示移除；HS 无模型名可标（DSH 无 HS 模型） |
| cycle/select 交互 | 点击循环 / 下拉列表 | 🔶 选框点击保留官方行为（开模型菜单）；切档由滑杆拖拽/键盘承担 |
| RollingToolbarLabel | 0.75em 滚入 200ms | ➖ 无自有文字面可滚（官方档位名不可包裹），放弃 |

## 3. HighSpeed stable（highspeed-activation.css）

| ZCode 项 | 参数 | 状态 |
|---|---|---|
| 主题 token | accent `#9e77ed`/dark `#b392ff`；glow 01/04/15/26；sweep-highlight `#b392ff`/dark `#f0e9ff`；border `#6041ff` | ✅ |
| composer surface stable | border `#6041ff` + glow 4 层（3/4/6.8/12px）+ surface `#ffffff`/dark `#151515` + 1040ms `(0.45,0,0.55,1)`；hover/focus-within 不掉紫边 | ✅（`hsComposerGlow`，data 属性驱动） |
| stable 延迟 | stable 由扩散 finish（0.84）触发，不提前 | ✅ 描边延迟 `0.84×1400≈1176ms` 后挂 |
| 粒子层淡入淡出 | 444ms `(0.45,0,0.55,1)` | ✅ |
| 扩散画布淡出 | 520ms + 24ms delay；`image-rendering: pixelated / crisp-edges` | ✅ |
| 文字扫光 | accent 底色 + 96px 窗口渐变 + 800ms `(0.23,1,0.32,1)` 一次性 | ✅（data 属性驱动，不碰官方 class） |
| 模型标识翻页入场 | `rotateX(-55deg)+translateY(75%)+opacity 0` → 0，400ms `(0.55,0,0.45,1)`；仅新命中播一次 | ❌ 已按用户要求移除（2026-12-03） |
| restore 纪律 | 切回/恢复/重挂载一律不重播激活动效 | ✅（prevHs 单沿，null 不算沿） |
| inline countdown | 420ms 入场 | ➖ DSH 无 HS 配额倒计时，无数据源 |
| reduced-motion | 粒子/扩散/扫光全静止；粒子画一帧 progress 0.48、opacity×0.72 稳态 | 🔶 本插件粒子直接不启动（无静帧；调用方统一把关，引擎纯绘制） |

## 4. 粒子（floating-particles.tsx）——原表全量

96 颗；半径 1px、高亮 1.5px + shadowBlur 7（仅下标 1,22,42,56,57,74,90）；sprite 24px 离屏（dpr ≤2）；
sin-hash seededUnit；startTop 94–100%、startLeft 0–100%、升浮 72–136px、横漂 ±18px、摆动 ±8px、
周期 6.4–11.2s、相位 0–2.6s；不透明度高亮 0.82–0.98 / 普通 0.4–0.72；位置/透明度/缩放全部走
五关键点通道插值（times 0/0.12/0.38/0.7/1）；30fps 上限。**全部 ✅**。
颜色 token：light `rgb(116 83 176 / 76%)` 系、dark `rgb(179 146 255 / 76%)` 系。**✅**

## 5. 扩散波（已按用户要求移除，2026-12-02）

> 逐行对照曾完成并上线过；应用户明确要求，**整段激活动画实现已从插件删除**
>（含 hsWave / maxWave 开关与预览重播按钮）。下表保留作为历史账目——
> 若日后要恢复，按此表重接即可。

官方逐行 → 插件实现（以官方源码为唯一基准，demo 仅作视觉参照；本轮发现插件此前弱化成
细亮带，已重写为官方全场不透明马赛克）：

| 官方 | 插件 |
|---|---|
| 静态场缓存：dist 超椭圆 / broad=fbm(0.21,0.24,seed12) 半格块 / detail=noise(0.22,0.24,seed91) / grain=(hash−0.5)×12 (seed47) | ✅ 同 |
| `front = mix(−0.12, 1.5, smoothstep(0,1,progress))` | ✅ 同 |
| `sd = front − dist + (broad−0.5)×0.34 + (detail−0.5)×0.08` | ✅ 同 |
| `revealed = smoothstep(−0.08, 0.16, sd)` | ✅ 同 |
| `waveBand = smoothstep(−0.16, 0.02, sd) × (1 − smoothstep(0.12, 0.42, sd))` | ✅ 同 |
| `colorAmount = clamp(waveBand × (0.7 + broad×0.45))` | ✅ 同 |
| `rgb = clamp(mix(surface, accent, colorAmount) + grain)`；`alpha = round(clamp(max(revealed, waveBand×0.92))×255)` | ✅ 同 |
| 颜色 token：surface `--color-highspeed-composer-surface`、accent `--color-highspeed-accent`（亮 #9e77ed/暗 #b392ff） | ✅ 按主题取同值 |
| delay 500ms 由 setTimeout 承担，**起表后 progress=(now−startTime)/1400** | ✅（曾多减一次 500ms，已修） |
| 0.84 shouldComplete → 停止循环 → CSS opacity 520ms+24ms → transitionend 卸载 | ✅（0.84 冻结+淡出，600ms 后拆；等价） |
| 0.80 shouldStartModelSwitch → 模型标签翻页（Canvas 同一时钟的一次性信号） | 🔶 翻页保留但提前到激活瞬间（无波时钟可跟；1620ms 延迟随波一起移除） |
| reducedMotion：完全跳过画布 | ✅ 组件侧跳过 |
| 马赛克像素来源：官方取它自己渲染层的像素 | 🔶 DOM 读不到 → 官方同公式下的 surface+accent 混色马赛克（唯一近似，README 注明）
## 6. HighSpeed 模型面（HighspeedModelIndicator / isGlmHighspeedModel / useHighspeedComposerEntrance）

- `isGlmHighspeedModel`（/glm/i + /highspeed|flashx/i，只看显示名）❌ 已移除（2026-12-04，
  纯配置插件定案）：模型自动判定、data-hs 标记与 HS 专属逐颗气泡时序表一并删除；HS 预设保留 3.2× 的共享表速度倍率，观感完全由主题决定。
- 雷电图标 + "X HighSpeed" 标签 ➖（同上，无模型可标）。
- activate/restore 锁定 ✅。

## 6+. 全仓扫描补充（第二轮，2026-12-02 全量 grep 后）

| ZCode 项 | 内容 | 状态 |
|---|---|---|
| lightning.svg | HS 正牌标记：16×16 闪电，stroke `#A888F2` 1.33 | ✅ 已挂模型选框（HS 时显示，闪电+竖条在档位名左侧） |
| V4ComposerToolbar 倒计时胶囊 | `highspeed-inline-countdown` h-7 w-[82px] + AlarmClock + 剩余时长（每秒 tick） | ➖ 依赖 HS 配额 expiresAt，DSH 无此数据 |
| highspeedOutputFooter / markHighspeedOutputFooterUnits | 会话 turn 组尾的"省时 footer" | ➖ 消息流内 + 依赖配额指标 |
| highspeedFooterExpiryClock / SavedTime | 到期时钟与省时统计 | ➖ 同上 |
| highspeedConversationRows | userInput 行的 highspeed 元数据/到期排序 | ➖ 会话协议层，插件不注入消息 |
| highspeed-share.css + ShareNoticeCard（634 行） | 分享卡片：noise 贴图、双主题 SVG 卡面、zai-logo | ➖ 分享导出物，非会话内 UI |
| GlobalNoticeSurface / SidebarBottomActivity | HS 分享全局通知/侧栏活动位 | ➖ 依赖配额事件，DSH 有自己的通知系统 |
| ModelConfigSelect 模型列表行 | 每行模型带 ComposerThoughtIndicator 竖条 | ➖ DSH 模型列表行无档位数据锚点，强行猜语义有误标风险 |
| styles.css `.highspeed-animated-gradient-text` | 流式思考/工具文字的紫色动态扫光（icon-purple + 22% mix） | ➖ 会话消息层 |
| Handoff 兜底 | transitionend 丢失时 1000ms 兜底推进 stable | ✅ 等价实现：扩散 520ms 淡出窗口 + 700ms 超时自拆 |

## 7. 会话层 HighSpeed（send/turnStore/conversationRows/footer/share/countdown）

➖ 全部不实现。这些是**消息流内**的效果，插件纪律是绝不注入会话消息（真宿主重渲染会
反复卸载/重建注入节点，无法稳定）；其中倒计时/footer/分享另依赖 HS 配额数据（DSH 无）。

## 8. DSH 插件兼容层（本插件自有，非 ZCode）

- 数据面：`directoryFor(sessionId)` 读 / `directory.select` 写 / `useSyncExternalStore` 订阅；
  松手才提交、10s 未回报回滚、单飞 + 排队最新值。
- 共存：目标行已有 `.ces-inline` / `.sse-inline` 即让位。
- i18n：locale 服务 register/bind，中文即源键，8 语种。
- fail-open 锚点（aria-haspopup / role=menuitem / data-composer-card），认不出不注入。
- 设置 = 6 结构开关 + **主题模型**（内置 ZCode/HighSpeed 预设 + 单一可调主题；渲染层 themeToFlat 投影）+ 详情页实时预览（吸顶、草稿/保存、联动显隐、亮暗外观切换）；快捷浮动面板已移除（右键/长按不再劫持）。
- ~~DSH 适配：推理 100% 触发扩散波~~ 已随扩散波移除。

## 9. 对 ZCode 的偏移与新增（用户设计决策）

| 项 | 现状 | 对 ZCode |
|---|---|---|
| HS 模式独立开关 | 退役（手动 HS 开关 + 激活动画/扩散波/翻页入场/扫光/脑图标按用户指示移除）；`isGlmHighspeedModel` 自动判定后亦移除（见 §10） | 🔶 配色默认取 HS 那套，不再有模式切换 |
| 配色可配置 | 采样区间/插值空间/渐变阈值/渐变色对（默认跟随采样区间）/竖条三态（跟随·纯色·渐变）/描边/粒子色全部开放 | 🔶 ZCode 为固定主题值 |
| 描边/辉光分体 | 选框与聊天框各一套描边（色可配）+ 独立辉光开关（色由各自描边色派生） | 🔶 ZCode 辉光绑定 HS 稳定态 |
| 气泡阈值 | 新增：填充宽度过阈值才出气泡（默认 100 = 仅 MAX，同 ZCode 顶格演出） | 🔶 新增配置 |
| 气泡流速归一 | 时长 × 实测轨道宽/280px（px/s 恒定，预览与会话菜单行观感一致） | 🔶 ZCode 为固定时长 |
| 非 HS 气泡吃配置 | count/speed 此前仅 HS 分支解析；现两分支都解析（默认值仍走原表，参数不变） | 🔶 配置面扩展 |
| 档位上限 | 档位数 = Off 以外档位数，1~6（Low~Extreme；ZCode「7 档含 off 因模型而异」） | 🔶 预览合成面定界 |
| 粒子调色板 | 修复：读扁平键 particleLight/Dark（曾误读主题嵌套键恒走兜底紫）+ 调色板变化重启画布 | ✅ 参数同原表 |

## 结论

ZCode HighSpeed/推理档位清单共 33 项：**30 项已按原参数实现**，2 项近似（滑杆提交管道适配
DSH 目录、扩散像素来源），1 项按用户指示移除（脑图标）；4 项 N/A（官方标题行、倒计时、
模型名标签、会话消息层），均有宿主侧硬边界。

## 10. 主题模型化（2026-12-04）

配置由「扁平键」改为「主题模型」（预设 + 单一可调主题），视觉参数原值不变；
自动 HighSpeed（autoHs / isGlmHighspeedModel / data-hs / HS 气泡节拍 / 触发引擎）
于同日按需求移除——纯配置插件，观感完全由用户主题决定。

| 项 | 现状 | 对 ZCode |
|---|---|---|
| 配置组织 | 主题对象六段（effort / maxGradient / bubbles / meter / seat / composer）+ 预设二选一（ZCode / HighSpeed）起步 | 🔶 ZCode 为固定主题值，本插件逐项开放 |
| HS 观感切换 | 已移除：观感完全由用户主题决定，无模型判定（纯配置插件定案） | 🔶 ZCode HS 绑定模型类型 |
| 多配置 | v1 不保存多份主题（无用户主题名录/导入导出/自定义触发规则；引擎已入库带测试，见 CONFIG-DESIGN 分期） | — 新增能力延后 |
| 渲染消费 | themeToFlat 把主题投影为扁平视觉视图（渲染管线与全部原值不变） | — 实现形态 |
| 旧数据迁移 | v2 扁平键 → 主题字段自动迁移；v1 旧键名经 LEGACY_KEY_MAP 收口 | — 实现形态 |
