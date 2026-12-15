# 设置模型

设置存储在 localStorage 的 `dsh-think-slider.settings`，由 `src/client/30-settings.js` 管理。设置卡片编辑草稿，保存后广播变更；放弃只清除草稿，恢复默认立即写入默认配置并广播。

## 结构

- `v`：存储版本，目前为 3。
- 七个结构开关：`seatThink`、`seatTextColor`、`menuTextColor`、`sliderOn`、`sliderStops`、`sliderStopsHoverGrow`、`sliderBubbles`。
- `activeThemeId`：最近选中的样式预设，内部值为 `preset:zcode` 或 `preset:highspeed`。
- `theme`：当前可编辑样式，包含 `effort`、`maxGradient`、`bubbles`、`meter`、`text`、`menuText`、`seat` 和 `composer` 八段。

“默认”预设使用绿到蓝、12 颗气泡；“高速”预设使用蓝到紫、32 颗气泡及描边、辉光、粒子。插件出厂使用高速预设。选择预设会替换整份样式，之后可以分别调整字段；模型变化不会自动切换预设。

`bubbles.rhythm` 独立选择平缓或活跃；选择预设时分别载入 `default` 或 `highspeed`。速度范围为 0.2–4×，步进 0.1×。动画周期和错峰以 280px 填充层为基准，并随实际填充层宽度缩放，保持不同宽度下的流速。

## 规范化与迁移

`THEME_FIELDS` 定义每个主题字段、渲染投影键和校验类型。`normalizeTheme` 校验字段并回落到插件默认主题；百分比、气泡数量和速度会限制在支持的范围内。`flatToTheme` 将旧版扁平视觉字段迁入主题，`LEGACY_KEY_MAP` 负责更早的字段别名。明确保存的主题优先于旧版扁平字段。旧主题缺少气泡流动方式时，根据保存的预设补全。

旧配置迁移代码仍有测试覆盖，不应仅因界面不再显示旧字段而删除。新增字段时应同步更新字段表、预设、设置界面、翻译和相关测试。

## 渲染链路

`themeToFlat` 将主题投影到渲染层使用的字段；`effectiveVisual` 合并结构开关，并按设置对象缓存投影。设置卡片使用草稿生成预览；会话订阅已保存设置。CSS 变量覆盖层原地更新，选框文字、竖条、滑杆和粒子分别消费投影。

真实档位来自 `modelDirectories.directoryFor(sessionId).store` 的模型元数据。预览使用合成档位，与真实模型的档位数量无关。目录及交互机制见 [DESIGN.md](DESIGN.md)，视觉参数对照见 [AUDIT.md](AUDIT.md)。
