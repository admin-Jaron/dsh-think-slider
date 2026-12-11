# DSH 插件统一项目结构规范

> 定稿：2026-12-04，以 zsh-high-speed v0.2.0 为母版
> 适用：所有以独立 bundle 分发的 DeepSeek Harness（DSH）插件项目。
> 母版即规范：本规范的每一条都能在 `zsh-high-speed/`（工作区内）或本项目中找到实证。

[English](../README.en.md) | 中文

## 1. 母版与取舍

| 来源 | 采纳 | 说明 |
| --- | --- | --- |
| **zsh-high-speed v0.2.0**（母版） | 全部结构：`lib/` 双半区、`test/` 两层测试、`locale/` 八语种、`docs/AUDIT+CONFIG-DESIGN`、`package.json` 全字段、`.gitignore` + `pnpm-lock.yaml` | 实机验证过的安装与测试形状（本项目测试全绿） |
| DSH 官方插件栈调研（0.2.2-rc.5） | 安装契约（`dsh.bundle.patch` / `dsh.client` / 行名=包名 / ModuleLoader 单文件工厂）、locale meta 规范、图标与详情图规范 | 硬性兼容要求 |
| ZCode 仓库工程约定 | 双语 README、设计文档分层（AUDIT 账目 / CONFIG-DESIGN 蓝图）、版本锚定、fail-open 纪律 | 工程实践 |
| **本规范新增** | `src/client/` 有序模块拆分 + `scripts/build.mjs` 零依赖构建 | 解决母版 3442 行单文件不可维护的问题；产物与手写单文件字节等价 |

**总原则：安装契约服从 DSH，运行形状服从母版，可维护性靠有序拆分。**

## 2. 标准目录结构

```
<plugin-project>/                 # 项目根 = bundle 包根（单包插件）
├── package.json                  # ① npm 清单 + dsh.bundle.patch + dsh.client + scripts
├── cordis.patch.yml              # ② Loader 行（id 与 name 都 = 包名）
├── pnpm-lock.yaml                # ③ 依赖锁定（仅测试用 react 三件套）
├── .gitignore                    #    node_modules/ + *.log
├── scripts/
│   └── build.mjs                 # ④ 零依赖构建：src/client 有序模块 → lib/client.js
├── src/
│   └── client/                   # ⑤ 客户端源码（同一工厂闭包的有序片段，非 ES module）
│       ├── 00-prologue.js        #    ModuleLoader.load 开厂 + 常量
│       ├── 10-i18n.js            #    八语种词典（中文即源键）
│       ├── 20-styles.js          #    CSS 文本 + installStyles
│       ├── 30-settings.js        #    localStorage 设置 schema
│       ├── 40-model-data.js      #    目录快照纯函数
│       ├── 50-algorithms.js      #    配色采样/主题/触发引擎纯函数
│       ├── 60-directory.js       #    官方目录访问（永不抛错）
│       ├── 65-commit.js          #    会话提交、超时与过期结果隔离
│       ├── 70-bridge.js          #    DOM 桥（fail-open 锚点 + 共存让位）
│       ├── 80-particles.js       #    漂浮粒子
│       ├── 90-slider-visual.js   #    滑杆可视层（菜单与预览共用）
│       ├── 95-components.js      #    hooks + 面板组件
│       ├── 96-preview-card.js    #    详情页预览 + 设置卡片
│       └── 97-wiring.js          #    apply(ctx) + exports + 测试接缝 + 收尾
├── lib/                          # ⑥ 发布产物（构建生成，但随仓库提交）
│   ├── index.js                  #    Host 半区（手写，见 §5）
│   ├── contract.js               #    包身份 + 产物契约标志（build / 审计 / 测试共用）
│   └── client.js                 #    Client 半区（build.mjs 生成）
├── test/
│   ├── bundle.test.mjs           # ⑦ 离线断言：包形状 + 产物真求值
│   ├── render.test.mjs           # ⑧ 真 React 渲染冒烟（react-test-renderer）
│   ├── interaction.test.mjs      #    拖动交互（草稿预览、指针接管、独立开关）
│   ├── commit.test.mjs           #    提交与重试的异步行为
│   ├── particles.test.mjs        #    漂浮粒子（画布桩件：调色板切换、宿主隔离计数、清理）
│   └── helpers.mjs               #    共享断言脚手架 + 产物求值加载链 + 假 DOM 桩
├── locale/                       # ⑨ 八语种 meta（zh/en/ja/es/fr/de/ru/pt）
├── icon.svg                      # ⑩ 插件图标（原创，36×36 viewBox）
├── docs/
│   ├── STRUCTURE.md              # ⑪ 本规范
│   ├── DESIGN.md                 #    技术设计（架构、数据路径、触发语义、验收）
│   ├── AUDIT.md                  #    复刻审计账目（逐项参数对照）
│   ├── CONFIG-DESIGN.md          #    配置蓝图（schema、迁移、分期、红线）
│   └── VERIFY.md                 #    分层验证清单
├── README.md / README.en.md      # ⑬ 双语 README
└── LICENSE                       # ⑭ MIT
```

功能长大后拆多包：项目根变 bundle 包（patch 的行指向各功能包名，同
`dsh-experimental-cot-translation-bundle` 的做法），功能包各带自己的 `src/ + lib/ + test/`，
本规范逐包适用。

## 3. 逐项契约

### 3.1 `package.json`

必字段（母版形状）：

```jsonc
{
  "name": "dsh-<语义名>",            // 行名/id/ModuleLoader id/LOCALE_NS 四处同值
  "version": "<发布版本>",
  "type": "module", "main": "./lib/index.js",
  "exports": { ".": "./lib/index.js", "./client": "./lib/client.js",
               "./locale/*.json": "./locale/*.json", "./icon": "./icon.svg",
               "./package.json": "./package.json" },
  "files": ["lib/index.js", "lib/client.js", "lib/contract.js", "cordis.patch.yml", "locale",
            "icon.svg", "test", "README.md", "LICENSE"],
  "scripts": { "build": "node scripts/build.mjs",
               "test": "node scripts/build.mjs && node test/bundle.test.mjs && node test/render.test.mjs && node test/commit.test.mjs && node test/interaction.test.mjs && node test/particles.test.mjs" },
  "engines": { "node": ">=22" },
  "dsh": {
    "displayName": "<包名>",
    "bundle": { "patch": "./cordis.patch.yml" },
    "client": { "platform": "web", "inject": ["@deepseek-ai/dsh-client-locale"], "immediately": true }
  },
  "devDependencies": { "react": "^18.3.1", "react-dom": "^18.3.1", "react-test-renderer": "18.3.1" }
}
```

- 私有项目加 `"private": true`，发布前移除。
- **无运行时依赖**：React 从宿主模块表 `require("react")` 取；不引第二份 React、不走 CDN。
- `dsh.client.inject` 只声明浏览器半区等待的**包**；运行时服务等待写在产物的 `exports.inject`。

### 3.2 `cordis.patch.yml`

```yaml
- insert:
    - id: <包名>
      name: <包名>
```

- **行 `name` 必须精确等于包名**——`dsh-client-modules` 只把浏览器半侧挂到说明符恰为包名的行上。
- 行级配置才加 `config: {}`（本插件族目前均为纯客户端插件，无行配置）。

### 3.3 源码拆分与构建（本规范 v2 的核心）

- `src/client/` 模块 = **同一工厂闭包的有序片段**，不是 ES module：禁止 `import`/`export`，
  跨模块引用靠函数提升与声明顺序（与单文件时语义完全一致）。
- 文件名 `<两位序号>-<语义名>.js`，序号即拼接顺序；首模块（`00-`/`01-`）必须开
  `window.__ModuleLoader__.load({`，末模块（`9x-`）必须含 `return module.exports` 与收尾 `});`。
- `scripts/build.mjs`（零依赖）：按序拼接 → `new Function` 解析校验 → 身份标志校验 →
  写 `lib/client.js`（幂等，内容不变时报「已是最新」）。
- **`lib/` 是生成物但随仓库提交**：DSH 本地目录安装直接读文件，不依赖构建；
  `npm test` 先跑 build 再依次跑 bundle/render/commit/interaction/particles 五套产物测试，保证提交的产物永远不落后于 src。
- 模块边界跟分区 banner（`/* ════ 分区名 ════ */`）对齐；跨模块只有函数提升与
  声明顺序两种引用形态，禁止任何模块求值期调用后置模块的顶层初始化。

### 3.4 Host 半区 `lib/index.js`（三条纪律）

1. `apply()` **绝不抛错**——同步抛错会让 fiber 失败，启动审计把它报成加载失败；
2. **不声明任何宿主服务**——声明了未被 provide 的服务会让 fiber 停在 PENDING；
3. 只在客户端产物缺失/变形时**告警一次**（静态核对 id / ModuleLoader / 目标插槽 /
   CSS 前缀标志），加载成功不打日志。

纯客户端插件保留这个空 Host 行的唯一理由：让包成为 cordis 树上的一行，客户端 bundle
靠这行被扫进启动图。

### 3.5 Client 半区纪律

- 工厂零副作用；所有资源（样式、订阅、定时器、DOM 桥）在 `apply(ctx)` 内注册并经
  `ctx.effect` 释放；样式带认领标记，HMR 卸载一并清理。
- **fail-open 锚点**：DOM 注入只认语义属性（`aria-haspopup` / `role=menuitem` /
  `[data-composer-card]`），认不出就不注入，绝不猜。
- **共存让位**：目标行已有别的滑条（`.ces-inline` / `.sse-inline` / 任何不属于本插件
  `[role=slider]`）就让位；通用守卫使互让对称成立（对方的滑杆不在本插件容器内 → 让位）。
- 指针交互自接管（`preventDefault` + `setPointerCapture`）——官方行会吞原生 range 拖拽。
- `prefers-reduced-motion: reduce` 下动效全部静止。
- i18n：词典注册进 DSH locale 服务（`ctx.locale.register(LOCALE_NS, DICTS)`），中文即源键，
  缺键回落中文原文；不硬编码界面字符串。

### 3.6 数据路径（官方公开面）

- 读：`ctx.modelDirectories.directoryFor(sessionId).store`（`getSnapshot` + `subscribe`），
  经 `useSyncExternalStore` 订阅；目录访问包一层**永不抛错**的适配器（退避重试 60→3000ms，之后每 3s 重试）。
- 写：`directory.select({ provider, model, reasoningEffort })`（完整三元组）。
- 提交管道：**松手才提交**；提交后限时（10s）等宿主真实回报，超时回滚显示并提示；
  单飞 + 排队最新值（新提交取消旧等待）。
- 档位数据 = 适配器元数据 `reasoning.efforts[]`，随模型而异，不是常量；瞬时为空用缓存兜底。当前档位为 null 时按 Off 样式展示，不增加默认档，也不推断模型的真实强度。

### 3.7 `locale/*.json`

- 八语种（zh/en/ja/es/fr/de/ru/pt），各含 `meta.title` + `meta.description`
  （功能与用法写进 description）。
- 不声明 `meta.detail`：详情页文档回退 README（本插件族约定——README 即项目定义）。
- 运行时 UI 文案不在这里（在 `10-i18n.js` 词典里，见 §3.5）。

### 3.8 测试两层

| 层 | 文件 | 守什么 |
| --- | --- | --- |
| 离线断言 | `test/bundle.test.mjs` | 包形状（清单/patch/locale/icon 齐全）+ 从 `lib/client.js` **原样求值**抽取 CSS/词典/schema/纯函数断言硬不变量 + 桩件冒烟（挂载→加高→还原→席能量条） |
| 渲染冒烟 | `test/render.test.mjs` | 用真 React `renderToString` / `react-test-renderer.act` 真跑组件——抓渲染期 ReferenceError、hook 误用、卸载毒化（纯函数测试抓不到的那类） |
| 交互行为 | `test/interaction.test.mjs` | 拖动草稿预览/指针接管/窗口回退/模型切换隔离（真 React 事件流） |
| 提交管道 | `test/commit.test.mjs` | 提交控制器：超时回滚、排队最新值、模型切换互不干扰、目录退避 |
| 粒子 | `test/particles.test.mjs` | 漂浮粒子：亮暗调色板重建、宿主隔离计数、停止清理 |

- 测试跑的是**发布产物本身**（`new Function("require","window", BUNDLE)` 真求值），不是复制品。
- 每组断言用一次全新工厂求值（模块级状态隔离，如单实例守卫、设置缓存）。

### 3.9 图标

- `icon.svg`：`viewBox="0 0 36 36"`，透明底真透明，自包含（无 `<text>`/`<style>`/脚本/外链），
  双主题可读，克制用色，与已装插件并列不违和。
- 详情页不配图（无 `meta.detail`）：插件管理器的详情区回退 README。

## 4. 命名规范

| 对象 | 规则 | 本项目 |
| --- | --- | --- |
| npm 包名 / Loader 行 / 模块 id / LOCALE_NS / ENTRY_ID | 同一字符串 `dsh-<kebab>` | `dsh-think-slider` |
| CSS 类与 `data-` 前缀 | `<短前缀>-`（每插件唯一） | `dts-`（`dts-slider` / `data-dts-part` …） |
| 模块级全局（测试隔离需要） | `__<短前缀><名>` | `__dtsLivePanels`（主实例选举） / `__dtsParticleHosts`（宿主元素上的隔离计数） |
| localStorage 配置键 | `<包名>.settings`（带版本号字段） | `dsh-think-slider.settings` |
| 生效标签 / effect 名 | `<短名>.<域>` | `think-slider.locale` |
| 用户可见标签（设置卡） | 分组标题提供对象语境，子项避免重复；无障碍名称保留完整上下文 | 「描边」内的「浅色 / 深色」，「气泡动效」内的「数量 / 速度 / 阈值」 |
| 文档语言后缀 | `.zh.md` / `.en.md` | `DETAIL.zh.md` |

**用户可见标签命名规则**（新增可调项必须遵守，否则配置面会乱）：

1. 开关/字段 = 完整功能名（名词式），不写成动词句：「能量竖条」而非「显示竖条」；
2. 已有清晰对象分组的颜色字段使用「浅色 / 深色」或「颜色 / 色对」；不在分组内的字段保留对象名称；
3. 已有清晰对象分组的数值字段使用「数量 / 速度 / 阈值」；无障碍名称保留对象名称；
4. 作用域受限的子项带上对象前缀消歧：「圆点悬停放大」（而非裸「悬停放大」）；
   动画/演出类开关统一「XX动效」（「气泡动效」），不绑定出现时机的英文档位词；
5. 分区标题（主题预设 / 菜单滑杆 / 颜色 / 模型选框 / 聊天框）= `SETTINGS_SCHEMA` 的 `group` 值，
   两处必须一致；
6. 标签改动 = 词典键改动（中文即源键）：改 `SETTINGS_SCHEMA.label` 与卡片 `t()` 引用时，
   同步重命名 `10-i18n.js` 七个翻译词典的键，测试断言跟随。

## 5. 版本与兼容锚定

- README 记录验证用的 DSH 版本（当前 `0.2.2-rc.5` Desktop）与 cordis `~4.1`。
- `package.json` **无运行时 peer 钉版**（纯客户端产物不 import 官方包；母版实测如此安装可用）。
- 升级 DSH 后重跑 `docs/VERIFY.md`，更新 README 的「验证于」行。

## 6. 分层验证

| 层 | 动作 | 通过标准 |
| --- | --- | --- |
| L0 静态 | `node scripts/build.mjs`；`node --check` 两个 lib 产物；八语种 JSON 解析；patch 行名=包名 | 语法/形状全过 |
| L1 测试 | `npm test` | 离线断言 + 渲染冒烟 + 交互/提交/粒子五套全绿 |
| L2 安装 | DSH「插件 → 添加插件」选本地目录；结果 `application: applied` | 行出现、无警告 |
| L3 元信息 | 插件列表与详情页核对 zh/en 标题、描述、图标；详情页回退 README 属预期 | 无诊断 |
| L4 行为 | 打开模型菜单 → 推理等级行下出现滑杆；拖动切档、松手提交、菜单触发按钮同步 | 符合 DESIGN.md 验收 |
| L5 环境 | 浅/深主题、`prefers-reduced-motion`、与 ces/sse/母版滑杆共存让位 | 优雅降级 |

## 7. 单包 → 多包拆分时机

出现下列信号之一时按「网页搜索与获取」栈分层拆包（能力缝隙 → provider → 工具 → 设置页）：
Host 服务需被其他插件实现/替换；出现第二宿主平面（CLI/headless 复用同一能力）；
设置页与主功能需独立启停。
