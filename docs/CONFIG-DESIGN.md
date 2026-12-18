# 设置模型

设置存储在 localStorage 的 `dsh-think-slider.settings`，由 `src/client/30-settings.js` 管理。设置卡片编辑草稿，保存后广播变更；放弃只清除草稿，恢复默认立即写入默认配置并广播。

## 结构

- `v`：存储版本，目前为 3。
- 七个结构开关：`seatThink`、`seatTextColor`、`menuTextColor`、`sliderOn`、`sliderStops`、`sliderStopsHoverGrow`、`sliderBubbles`。
- `activeThemeId`：最近选中的样式预设，内部值为 `preset:zcode` 或 `preset:highspeed`。
- `theme`：当前可编辑样式，包含 `effort`、`maxGradient`、`bubbles`、`meter`、`text`、`menuText`、`seat` 和 `composer` 八段。`effort` 的 `from` / `to` 用于浅色，`fromDark` / `toDark` 用于深色；旧配置缺少深色字段时沿用已有颜色。

“默认”预设的基础色为浅色 `#1e8a3e`、深色 `#46bf72`，动效为绿到蓝；“高速”预设的基础色为蓝色，动效为蓝到紫。蓝色 `#2b7fff` 和紫色 `#ad46ff` 是 ZCode Tailwind 4 色值转换到 sRGB 十六进制的近似值。默认与高速分别使用 12、32 颗气泡；插件出厂使用高速预设。两个预设都关闭模型选框描边与辉光，并开启推理等级文字换色、跟随档位颜色。选择预设会替换整份样式并开启推理等级文字换色；保存后才应用到会话，模型变化不会自动切换预设。

`bubbles.rhythm` 独立选择平缓或活跃；选择预设时分别载入 `default` 或 `highspeed`。速度范围为 0.2–4×，步进 0.1×。动画周期和错峰以 280px 填充层为基准，并随实际填充层宽度缩放，保持不同宽度下的流速。

## 规范化与迁移

`THEME_FIELDS` 定义每个主题字段、渲染投影键和校验类型。`normalizeTheme` 校验字段并回落到插件默认主题；百分比、气泡数量和速度会限制在支持的范围内。`flatToTheme` 将旧版扁平视觉字段迁入主题，`LEGACY_KEY_MAP` 负责更早的字段别名。明确保存的主题优先于旧版扁平字段。旧主题缺少气泡流动方式时，根据保存的预设补全；缺少推理等级文字开关时使用开启这一新默认值。旧颜色复制为亮暗两套；旧描边色复制为对应辉光色。原有渐变位置不再生效，动效配色统一跟随动效出现位置；保存后使用当前配置格式。

旧配置迁移代码仍有测试覆盖，不应仅因界面不再显示旧字段而删除。新增字段时应同步更新字段表、预设、设置界面、翻译和相关测试。

## 渲染链路

`themeToFlat` 将主题投影到渲染层使用的字段；`effectiveVisual` 合并结构开关，并按设置对象缓存投影。设置卡片使用草稿生成预览；会话订阅已保存设置。基础配色与自定义动效配色分别支持固定色或渐变；只有滑杆和动效开启、达到动效出现位置且系统允许动态效果时才使用自定义动效配色。CSS 变量覆盖层原地更新，选框文字、竖条、滑杆和粒子分别消费投影。固定色文字和独立竖条配色不受动效配色影响。

真实档位来自 `modelDirectories.directoryFor(sessionId).store` 的模型元数据。预览使用合成档位，与真实模型的档位数量无关。目录及交互机制见 [DESIGN.md](DESIGN.md)，视觉参数对照见 [AUDIT.md](AUDIT.md)。
