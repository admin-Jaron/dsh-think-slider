# dsh-think-slider

[English](README.en.md) | 中文

DeepSeek Harness（DSH）的**推理档位 UI 插件**：模型菜单里的档位滑杆、模型选框的
Think 能量竖条、聊天框氛围——整套样式可以**自己在插件详情页调整**（两套预设起步：
ZCode 观感 / HighSpeed 观感，逐项改颜色区间、渐变、气泡、描边、辉光、粒子，
实时预览，草稿/保存）。纯配置插件：不保存多份主题，无自动切换。

## 功能

1. **档位滑杆**——模型菜单「推理等级」行下的胶囊轨道：白色圆钮、档位圆点（悬停放大，
   可关）、档位动效（当前为气泡，数量/速度/出现位置可配）。拖动离散切档、**松手才提交**、提交后 10 秒未回报自动回滚；
   拖动时菜单和模型按钮上的档位文字、能量条与文字颜色跟随预览；能量条与文字换色开关互相独立。
   拖动由插件接管指针，不打扰官方菜单行为。
   模型默认状态（档位为空）按 Off 样式显示，
   不增加 Default 档，也不会自动写入 Off；实际默认强度由模型决定。
2. **模型选框 Think 样式**——档位名左侧能量竖条（弹性回填，只数「会思考」的档位）
   + 档位文字可跟随档位颜色或使用固定颜色（独立开关）。
3. **输入框氛围**——描边 + 四层辉光 + 96 颗漂浮粒子（HighSpeed 风格观感，可整体关掉）；选框和输入框是两套独立配置。
4. **样式自定义**——插件详情页设置卡片（纯配置插件，所见即所调）：
   - 主题预设二选一起步：**ZCode**（绿→蓝、无氛围、12 颗气泡）/ **HighSpeed**
     （蓝→紫、全套氛围、32 颗气泡）；
   - 主题逐项可调：颜色区间、渐变色彩空间（OKLab/OKLCH/sRGB）、顶格渐变
     （阈值/色对）、档位动效（数量/速度/出现位置）、竖条配色（跟随档位/固定/渐变）、档位文字配色（跟随档位/固定）、
     选框与输入框的描边（亮/暗双色）与辉光、粒子（亮/暗双色）；
   - 实时预览 + 草稿/保存/恢复默认，改动即时可见。

## 配置存储

配置保存在 DSH 应用的 localStorage（键 `dsh-think-slider.settings`，版本化，旧版键名
自动迁移）。卸载/禁用不会清除该键；重装沿用旧配置。想物理清除：DevTools →
Application → Local Storage → 删该键。

## 共存

目标行里已有其他推理滑条插件（`.ces-inline` / `.sse-inline` / `.zshs-inline`）时本插件
**主动让位**，可同时启用不打架（滑杆行互让；视觉装饰不互让，同类插件建议只开一个）。
`prefers-reduced-motion: reduce` 下气泡/滚动/弹性全部静止。

## 安装与使用

已发布 npm（包名 `dsh-think-slider`），两种装法任选：

```sh
# 命令行（以 web profile 为例，其他 profile 换名）
dsh plugin --profile web add dsh-think-slider
```

或桌面端：**插件 → 添加插件 → 安装第三方插件**，输入包名 `dsh-think-slider`；
本地开发则选择本目录。装完**新开会话**，打开输入区的模型菜单即可看到「推理等级」
行下的滑杆；样式调整在该插件的详情页。

## 开发

```bash
pnpm install    # 仅测试用 react 三件套
npm test        # 构建 src/client → lib/client.js，然后全部离线断言 + 真 React 渲染冒烟
npm run build   # 仅构建（零依赖、幂等）
```

客户端产物契约：`lib/client.js` 为单文件 `window.__ModuleLoader__.load` 工厂；源码按
`src/client/` 有序模块拆分（同一工厂闭包的片段），`scripts/build.mjs` 按序拼接生成，
测试直接对产物真求值。目录职责、命名规范与拆分约定见 `docs/STRUCTURE.md`；
技术设计见 `docs/DESIGN.md`；配置模型与分期见 `docs/CONFIG-DESIGN.md`；
ZCode 视觉复刻的逐项参数对照见 `docs/AUDIT.md`；验证状态见 `docs/VERIFY.md`。

## 许可

MIT，见 [LICENSE](LICENSE)。
