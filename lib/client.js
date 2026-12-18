/**
 * dsh-think-slider — 客户端半边
 *
 * 参考 ZCode 推理档位 UI，为 DSH 提供可配置样式：
 *   1. 菜单滑杆（composer-thought-slider）：胶囊轨道 + 白色圆钮 + 档位圆点 +
 *      气泡动效（顶格冒泡；数量/速度/阈值可配）+ oklch/oklab 渐变填充；
 *   2. 模型选框 Think 样式（ComposerThoughtIndicator）：能量竖条（300ms 弹性
 *      回填）+ 档位名采样色换色，挂在官方模型按钮上；
 *   3. 样式全部走主题模型：Default / HighSpeed 两套预设起步，详情页逐项可调；
 *      无模型自动切换（自动 HighSpeed 已按需求移除）。
 *
 * 锚点全用语义属性：button[aria-haspopup][aria-expanded][aria-controls]、
 * button[role=menuitem]、[data-composer-card]。认不出就不注入（fail-open）。
 * 数据路径：directoryFor(sessionId).store 读，directory.select({ provider, model,
 * reasoningEffort }) 写，useSyncExternalStore 订阅；提交管道为自有实现（松手才
 * 提交、超时回滚、单飞 + 排队最新值）。共存守卫：行里已有其他插件的滑杆或原生 range 控件
 * 就让位，不与 effort 滑块插件打架。
 */
window.__ModuleLoader__.load({
  id: "dsh-think-slider",
  factory: function (require) {
    var module = { exports: {} };
    var exports = module.exports;

    var React = require("react");
    var ReactDOM = require("react-dom");
    var UI = require("@deepseek-ai/dsh-client-ui-primitives");

    var PACKAGE_ID = "dsh-think-slider";
    /** 不可见锚点注册进 conversation.input.right：每会话拿 sessionId 与 ctx 的立足点。 */
    var SLOT_NAME = "conversation.input.right";
    /** 插槽条目 id 与词典命名空间都使用包名。 */
    var ENTRY_ID = PACKAGE_ID;
    var ENTRY_ORDER = 46;
    /** 「加高那一行的上下内距」，让滑杆折行到第二行并铺满整行宽度。 */
    var ROW_PADDING_BLOCK = "10px";
    /** 官方那一行的行标签（多语言形状锚点；认不出就不注入，绝不猜）。 */
    var EFFORT_ROW_LABELS = ["推理等级", "Effort", "強度", "推論の強さ", "Esfuerzo", "Effort de raisonnement", "Aufwand", "Усилие", "Интенсивность рассуждений", "Esforço"];
    /** 提交后等宿主真实回报的上限；超时回滚并提示，不假装已生效。 */
    var COMMIT_DEADLINE_MS = 10000;
    /** 目录解析失败时的退避重试序列（毫秒；之后保持末尾间隔）。 */
    var RETRY_DELAYS = [60, 240, 540, 960, 1500, 3000];
    /* ── 跨 JS/CSS 共享的视觉常量（定义在首模块，20-styles 拼接 CSS 与
       50-algorithms 的几何计算都引用这里——两侧天然同源，改一处全局生效）── */
    /** 滑杆 thumb 直径（20-styles 的 thumb/range-thumb 宽高与 50-algorithms 的行进区宽度同源）。 */
    var THUMB_W_PX = 28;
    /** 首尾档位圆心内缩（= thumb 半径；CSS stops 左右内缩与拖拽/悬停命中判定同源）。 */
    var STOP_INSET_PX = 14;
    /** 粒子层淡入淡出时长（ZCode 444ms；20-styles 的过渡与 80-particles 的拆画布延迟同源）。 */
    var PARTICLE_FADE_MS = 444;
    /** 氛围（描边/辉光）过渡时长（ZCode stable 态 1040ms；20-styles 里席位三态与 composer/预览共 7 处同源引用）。 */
    var AMBIENCE_MS = 1040;
    /** 氛围过渡的完整时序串（时长 + 缓动）：20-styles 共 7 处引用（描边过渡 ease / 辉光过渡
     *  cubic-bezier），调 easing 曲线只改这里（AMBIENCE_MS 仍是数值源）。 */
    var AMBIENCE_EASE = AMBIENCE_MS + "ms ease";
    var AMBIENCE_BEZIER = AMBIENCE_MS + "ms cubic-bezier(0.45,0,0.55,1)";
    /** 宿主暗色标记属性（body 上的布尔属性）：20-styles 的 CSS 暗块、50-algorithms 的
     *  暗选择器组合、80-particles/95-components 的暗色读取、96-preview 的官方 token
     *  收集五处同源——宿主改暗色机制（属性名/判定语义）只改这里。 */
    var HOST_DARK_ATTR = "data-ds-dark-theme";

    /* ════ i18n：词典注册进 DSH locale 服务，中文即源键 ════ */

    var LOCALE_NS = PACKAGE_ID;

    var DICT_EN = {
      "样式预设": "Style preset",
      "模型选框": "Model selector",
      "颜色": "Colors",
      "档位文字": "Effort text",
      "档位文字配色": "Text color mode",
      "档位文字颜色": "Text color",
      "颜色区间": "Color range",
      "渐变色彩空间": "Gradient color space",
      "渐变色对": "Gradient color pair",
      "竖条配色": "Meter colors",
      "悬浮粒子": "Floating particles",
      "描边": "Outline",
      "动效速度": "Effect speed",
      "高速": "High speed",
      "流动方式": "Flow style",
      "动效流动方式": "Effect flow style",
      "平缓": "Calm",
      "活跃": "Lively",
      "动效数量": "Effect count",
      "动效出现位置": "Effect start position",
      "输入框": "Composer",
      "辉光": "Glow",
      "自定义动效配色": "Custom effect colors",
      "动效配色": "Effect colors",
      "悬停放大": "Grow on hover",
      "档位圆点": "Level dots",
      "能量竖条": "Energy meter",
      "跟随档位": "Follow level",
      "档位动效": "Level effect",
      "固定": "Fixed",
      "渐变": "Gradient",
      "档位滑杆": "Level slider",
      "档位切换失败": "Level change failed",
      "档位切换超时，宿主未回报结果（已回滚显示）": "Level change timed out; display rolled back",
      "模型目录尚未就绪，无法写入档位": "Model directory not ready; level not written",
      "模型目录不可用，档位未写入": "Model directory unavailable; level not written",
      "档位数": "Levels",
      "数量": "Count",
      "速度": "Speed",
      "出现位置": "Start position",
      "配色": "Colors",
      "色对": "Color pair",
      "起始色": "Start color",
      "结束色": "End color",
    };

    var DICT_JA = {
      "样式预设": "スタイルプリセット",
      "模型选框": "モデルセレクター",
      "颜色": "カラー",
      "档位文字": "レベル文字",
      "档位文字配色": "文字色の設定",
      "档位文字颜色": "文字色",
      "颜色区间": "カラーレンジ",
      "渐变色彩空间": "グラデーション色空間",
      "渐变色对": "グラデーション色ペア",
      "竖条配色": "メーター色",
      "悬浮粒子": "浮遊粒子",
      "描边": "アウトライン",
      "动效速度": "エフェクト速度",
      "高速": "高速",
      "流动方式": "流れ方",
      "动效流动方式": "エフェクトの流れ方",
      "平缓": "穏やか",
      "活跃": "活発",
      "动效数量": "エフェクト数",
      "动效出现位置": "エフェクト開始位置",
      "输入框": "入力欄",
      "辉光": "グロー",
      "自定义动效配色": "エフェクトの色をカスタマイズ",
      "动效配色": "エフェクトの色",
      "悬停放大": "ホバーで拡大",
      "档位圆点": "レベルドット",
      "能量竖条": "エネルギーバー",
      "跟随档位": "レベルに連動",
      "档位动效": "レベルエフェクト",
      "固定": "固定",
      "渐变": "グラデーション",
      "档位滑杆": "レベルスライダー",
      "档位切换失败": "レベル切替に失敗しました",
      "档位切换超时，宿主未回报结果（已回滚显示）": "レベル切替がタイムアウトしました（表示をロールバック）",
      "模型目录尚未就绪，无法写入档位": "モデルディレクトリが未準備のため、レベルを書き込めません",
      "模型目录不可用，档位未写入": "モデルディレクトリが利用不可のため、レベルは未書き込み",
      "档位数": "レベル数",
      "数量": "数量",
      "速度": "速度",
      "出现位置": "開始位置",
      "配色": "配色",
      "色对": "色の組み合わせ",
      "起始色": "開始色",
      "结束色": "終了色",
    };

    var DICT_ES = {
      "样式预设": "Preajuste de estilo",
      "模型选框": "Selector de modelo",
      "颜色": "Colores",
      "档位文字": "Texto de nivel",
      "档位文字配色": "Modo de color del texto",
      "档位文字颜色": "Color del texto de nivel",
      "颜色区间": "Rango de color",
      "渐变色彩空间": "Espacio de color del degradado",
      "渐变色对": "Par de colores del degradado",
      "竖条配色": "Color del medidor",
      "悬浮粒子": "Partículas flotantes",
      "描边": "Contorno",
      "动效速度": "Velocidad del efecto",
      "高速": "Alta velocidad",
      "流动方式": "Estilo de flujo",
      "动效流动方式": "Estilo de flujo del efecto",
      "平缓": "Suave",
      "活跃": "Animado",
      "动效数量": "Cantidad de efectos",
      "动效出现位置": "Inicio del efecto",
      "输入框": "Cuadro de entrada",
      "辉光": "Resplandor",
      "自定义动效配色": "Colores personalizados del efecto",
      "动效配色": "Colores del efecto",
      "悬停放大": "Ampliar al pasar el cursor",
      "档位圆点": "Puntos de nivel",
      "能量竖条": "Medidor de energía",
      "跟随档位": "Según el nivel",
      "档位动效": "Efecto de nivel",
      "固定": "Fijo",
      "渐变": "Degradado",
      "档位滑杆": "Deslizador de nivel",
      "档位切换失败": "Error al cambiar de nivel",
      "档位切换超时，宿主未回报结果（已回滚显示）": "El cambio de nivel agotó el tiempo; se revirtió la vista",
      "模型目录尚未就绪，无法写入档位": "Directorio de modelos no listo; nivel no escrito",
      "模型目录不可用，档位未写入": "Directorio de modelos no disponible; nivel no escrito",
      "档位数": "Niveles",
      "数量": "Cantidad",
      "速度": "Velocidad",
      "出现位置": "Inicio",
      "配色": "Colores",
      "色对": "Par de colores",
      "起始色": "Color inicial",
      "结束色": "Color final",
    };

    var DICT_FR = {
      "样式预设": "Préréglage de style",
      "模型选框": "Sélecteur de modèle",
      "颜色": "Couleurs",
      "档位文字": "Texte de niveau",
      "档位文字配色": "Mode de couleur du texte",
      "档位文字颜色": "Couleur du texte de niveau",
      "颜色区间": "Plage de couleurs",
      "渐变色彩空间": "Espace colorimétrique du dégradé",
      "渐变色对": "Paire de couleurs du dégradé",
      "竖条配色": "Couleurs du compteur",
      "悬浮粒子": "Particules flottantes",
      "描边": "Contour",
      "动效速度": "Vitesse de l’effet",
      "高速": "Haute vitesse",
      "流动方式": "Style de mouvement",
      "动效流动方式": "Style de mouvement de l’effet",
      "平缓": "Doux",
      "活跃": "Animé",
      "动效数量": "Nombre d’effets",
      "动效出现位置": "Début de l’effet",
      "输入框": "Zone de saisie",
      "辉光": "Lueur",
      "自定义动效配色": "Couleurs personnalisées de l’effet",
      "动效配色": "Couleurs de l’effet",
      "悬停放大": "Agrandir au survol",
      "档位圆点": "Points de niveau",
      "能量竖条": "Jauge d'énergie",
      "跟随档位": "Selon le niveau",
      "档位动效": "Effet de niveau",
      "固定": "Fixe",
      "渐变": "Dégradé",
      "档位滑杆": "Curseur de niveau",
      "档位切换失败": "Échec du changement de niveau",
      "档位切换超时，宿主未回报结果（已回滚显示）": "Changement de niveau expiré ; affichage rétabli",
      "模型目录尚未就绪，无法写入档位": "Annuaire de modèles non prêt ; niveau non écrit",
      "模型目录不可用，档位未写入": "Annuaire de modèles indisponible ; niveau non écrit",
      "档位数": "Niveaux",
      "数量": "Nombre",
      "速度": "Vitesse",
      "出现位置": "Début",
      "配色": "Couleurs",
      "色对": "Paire de couleurs",
      "起始色": "Couleur de début",
      "结束色": "Couleur de fin",
    };

    var DICT_DE = {
      "样式预设": "Stilvorlage",
      "模型选框": "Modellauswahl",
      "颜色": "Farben",
      "档位文字": "Stufentext",
      "档位文字配色": "Textfarbmodus",
      "档位文字颜色": "Stufentext-Farbe",
      "颜色区间": "Farbbereich",
      "渐变色彩空间": "Farbraum des Verlaufs",
      "渐变色对": "Farbpaar des Verlaufs",
      "竖条配色": "Meter-Farben",
      "悬浮粒子": "Schwebende Partikel",
      "描边": "Umriss",
      "动效速度": "Effektgeschwindigkeit",
      "高速": "Hohe Geschwindigkeit",
      "流动方式": "Bewegungsstil",
      "动效流动方式": "Bewegungsstil des Effekts",
      "平缓": "Ruhig",
      "活跃": "Lebhaft",
      "动效数量": "Effektanzahl",
      "动效出现位置": "Effektbeginn",
      "输入框": "Eingabefeld",
      "辉光": "Glühen",
      "自定义动效配色": "Eigene Effektfarben",
      "动效配色": "Effektfarben",
      "悬停放大": "Beim Hover vergrößern",
      "档位圆点": "Stufenpunkte",
      "能量竖条": "Energieanzeige",
      "跟随档位": "Stufe folgen",
      "档位动效": "Stufeneffekt",
      "固定": "Fest",
      "渐变": "Farbverlauf",
      "档位滑杆": "Stufenregler",
      "档位切换失败": "Stufenwechsel fehlgeschlagen",
      "档位切换超时，宿主未回报结果（已回滚显示）": "Stufenwechsel-Timeout; Anzeige zurückgerollt",
      "模型目录尚未就绪，无法写入档位": "Modellverzeichnis nicht bereit; Stufe nicht geschrieben",
      "模型目录不可用，档位未写入": "Modellverzeichnis nicht verfügbar; Stufe nicht geschrieben",
      "档位数": "Stufen",
      "数量": "Anzahl",
      "速度": "Geschwindigkeit",
      "出现位置": "Beginn",
      "配色": "Farben",
      "色对": "Farbpaar",
      "起始色": "Startfarbe",
      "结束色": "Endfarbe",
    };

    var DICT_RU = {
      "样式预设": "Пресет стиля",
      "模型选框": "Выбор модели",
      "颜色": "Цвета",
      "档位文字": "Текст уровня",
      "档位文字配色": "Режим цвета текста",
      "档位文字颜色": "Цвет текста уровня",
      "颜色区间": "Цветовой диапазон",
      "渐变色彩空间": "Цветовое пространство градиента",
      "渐变色对": "Пара цветов градиента",
      "竖条配色": "Цвета индикатора",
      "悬浮粒子": "Парящие частицы",
      "描边": "Обводка",
      "动效速度": "Скорость эффекта",
      "高速": "Высокая скорость",
      "流动方式": "Стиль движения",
      "动效流动方式": "Стиль движения эффекта",
      "平缓": "Плавный",
      "活跃": "Активный",
      "动效数量": "Количество эффектов",
      "动效出现位置": "Начало эффекта",
      "输入框": "Поле ввода",
      "辉光": "Свечение",
      "自定义动效配色": "Свои цвета эффекта",
      "动效配色": "Цвета эффекта",
      "悬停放大": "Увеличение при наведении",
      "档位圆点": "Точки уровней",
      "能量竖条": "Шкала энергии",
      "跟随档位": "По уровню",
      "档位动效": "Эффект уровня",
      "固定": "Фиксированный",
      "渐变": "Градиент",
      "档位滑杆": "Ползунок уровня",
      "档位切换失败": "Не удалось сменить уровень",
      "档位切换超时，宿主未回报结果（已回滚显示）": "Истекло время смены уровня; показ откатен",
      "模型目录尚未就绪，无法写入档位": "Каталог моделей не готов; уровень не записан",
      "模型目录不可用，档位未写入": "Каталог моделей недоступен; уровень не записан",
      "档位数": "Уровней",
      "数量": "Количество",
      "速度": "Скорость",
      "出现位置": "Начало",
      "配色": "Цвета",
      "色对": "Пара цветов",
      "起始色": "Начальный цвет",
      "结束色": "Конечный цвет",
    };

    var DICT_PT = {
      "样式预设": "Predefinição de estilo",
      "模型选框": "Seletor de modelo",
      "颜色": "Cores",
      "档位文字": "Texto de nível",
      "档位文字配色": "Modo de cor do texto",
      "档位文字颜色": "Cor do texto de nível",
      "颜色区间": "Faixa de cor",
      "渐变色彩空间": "Espaço de cor do degradado",
      "渐变色对": "Par de cores do degradado",
      "竖条配色": "Cores do medidor",
      "悬浮粒子": "Partículas flutuantes",
      "描边": "Contorno",
      "动效速度": "Velocidade do efeito",
      "高速": "Alta velocidade",
      "流动方式": "Estilo de fluxo",
      "动效流动方式": "Estilo de fluxo do efeito",
      "平缓": "Suave",
      "活跃": "Animado",
      "动效数量": "Quantidade de efeitos",
      "动效出现位置": "Início do efeito",
      "输入框": "Campo de entrada",
      "辉光": "Brilho",
      "自定义动效配色": "Cores personalizadas do efeito",
      "动效配色": "Cores do efeito",
      "悬停放大": "Ampliar ao passar o cursor",
      "档位圆点": "Pontos de nível",
      "能量竖条": "Medidor de energia",
      "跟随档位": "Seguir nível",
      "档位动效": "Efeito de nível",
      "固定": "Fixo",
      "渐变": "Degradê",
      "档位滑杆": "Controle de nível",
      "档位切换失败": "Falha ao trocar de nível",
      "档位切换超时，宿主未回报结果（已回滚显示）": "Troca de nível expirou; exibição revertida",
      "模型目录尚未就绪，无法写入档位": "Diretório de modelos não pronto; nível não gravado",
      "模型目录不可用，档位未写入": "Diretório de modelos indisponível; nível não gravado",
      "档位数": "Níveis",
      "数量": "Quantidade",
      "速度": "Velocidade",
      "出现位置": "Início",
      "配色": "Cores",
      "色对": "Par de cores",
      "起始色": "Cor inicial",
      "结束色": "Cor final",
    };

    /** zh = 恒等映射（中文即源键），其余语种 = 恒等底表 + 各自翻译（缺键回落中文原文）。 */
    function identityDict(extra) {
      var out = {};
      for (var k in DICT_EN) {
        if (Object.prototype.hasOwnProperty.call(DICT_EN, k)) out[k] = k;
      }
      if (extra) {
        for (var k2 in extra) {
          if (Object.prototype.hasOwnProperty.call(extra, k2)) out[k2] = extra[k2];
        }
      }
      return out;
    }

    var DICTS = {
      zh: identityDict(null),
      en: DICT_EN,
      ja: identityDict(DICT_JA),
      es: identityDict(DICT_ES),
      fr: identityDict(DICT_FR),
      de: identityDict(DICT_DE),
      ru: identityDict(DICT_RU),
      pt: identityDict(DICT_PT),
    };

    // 优先使用 DSH 词典；插件有对应翻译时可作为回退，否则显示源词。
    var OFFICIAL_TERMS = {
      "保存": ["common", "save"],
      "预览": ["trajectory", "tab.preview"],
      "恢复默认": ["settings.agentLoop", "reset"],
      "放弃": ["schedule.manager", "rule.cancel"],
      "已保存": ["fileActions", "menu.saved"],
      "保存失败，请重试": ["settings", "developerTools.error"],
      "请选择模型": ["model", "trigger.fallback"],
      "思考档位": ["model", "menu.effort"],
      "默认档位": ["model", "effort.providerDefault"],
      "默认": ["settings.theme", "fontFamily.placeholder"],
      "外观": ["settings.theme", "appearance.title"],
      "浅色": ["settings.theme", "appearance.light"],
      "深色": ["settings.theme", "appearance.dark"],
      "跟随系统": ["settings.theme", "appearance.system"],
    };
    var localeService = null;
    var boundT = null;
    var langCache = null;
    function detectLang() {
      if (langCache !== null) return langCache;
      var code = "zh";
      try {
        var raw = "";
        if (typeof document !== "undefined" && document.documentElement) {
          raw = document.documentElement.getAttribute("lang") || "";
        }
        if (!raw && typeof navigator !== "undefined" && navigator.language) raw = navigator.language;
        if (/^en/i.test(raw)) code = "en";
      } catch (error) { /* 保持 zh */ }
      langCache = code;
      return code;
    }
    function interpolate(template, params) {
      return String(template == null ? "" : template).replace(/\{(\w+)\}/g, function (_, k) {
        return params && params[k] !== undefined ? String(params[k]) : "";
      });
    }
    function fallbackT(key, params) {
      var lang = detectLang();
      var dict = DICTS[lang];
      if (!dict || !Object.prototype.hasOwnProperty.call(dict, key)) dict = DICTS.en;
      var value = Object.prototype.hasOwnProperty.call(dict, key) ? dict[key] : key;
      return params ? interpolate(value, params) : value;
    }
    function t(key, params) {
      var term = OFFICIAL_TERMS[key];
      if (term && localeService && typeof localeService.bind === "function") {
        try {
          var official = localeService.bind(term[0])(term[1], params);
          if (typeof official === "string" && official.length > 0 && official !== term[1]) return official;
        } catch (error) { /* 官方词典不可用时使用本插件词典 */ }
      }
      if (boundT !== null) {
        try {
          var value = boundT(key, params);
          if (typeof value === "string" && value.length > 0) return value;
        } catch (error) { /* 服务异常走回退 */ }
      }
      return fallbackT(key, params);
    }

    /* ══════════════════════════ 样式（参考 ZCode 并适配 DSH）═════════════════════════ */

    /** 四层辉光串（3/4/6.8/12px × 1/4/15/26%）：席位与输入框（composer）同一派生，
     *  颜色由各自的辉光变量控制，透明度和扩散半径共用。 */
    function fourLayerGlow(glowVar) {
      return "0 0 3px color-mix(in srgb," + glowVar + " 1%,transparent)," +
        "0 0 4px color-mix(in srgb," + glowVar + " 4%,transparent)," +
        "0 0 6.8px color-mix(in srgb," + glowVar + " 15%,transparent)," +
        "0 0 12px color-mix(in srgb," + glowVar + " 26%,transparent)";
    }

    /** 输入框内层 24px、3% 泛光；外层辉光由 fourLayerGlow 生成。 */
    function innerGlow(glowVar) {
      return "inset 0 0 24px color-mix(in srgb," + glowVar + " 3%,transparent)";
    }

    /** 前景弱色（--dts-fg-*）的混色派生：:root/body 暗块与预览舞台规则三处同源，
     *  调亮/暗百分比只改这里的常量（此前 30% 在 body 块与预览内联两处手抄）。 */
    var FG_TINT_LIGHT_PCT = 26;
    var FG_TINT_DARK_PCT = 30;
    function fgTint(fallback, pct) {
      return "color-mix(in srgb,var(--dsw-alias-label-primary," + fallback + ") " + pct + "%,transparent)";
    }

    /** 席位宿主（会话官方按钮 + 详情页预览席位）与氛围宿主（会话输入框 + 预览舞台）
     *  的选择器收口：三态规则、辉光变量声明、reduced-motion 清单都从这两串派生——
     *  加一种组合态或换宿主元素只改这里。 */
    var SEAT_HOSTS = ":is(button,.dts-preview__seat)";
    var AMBIENCE_HOSTS = ":is([data-composer-card],.dts-preview__stage)";

    /** 预览舞台的变量作用域与暗色选择器：scopedThemeVarsCss 的预览调用（50-algorithms）
     *  与下面的舞台 fg 规则共用——data-dts-appearance 是组件↔CSS 的外观契约属性。 */
    var PREVIEW_STAGE_SCOPE = ".dts-preview__stage";
    var PREVIEW_DARK_SCOPE = ".dts-preview__stage[data-dts-appearance='dark']";

    var CSS = [
      /* 主题令牌：ZCode 的语义色映射到 DSH 的 token；HS 描边/辉光沿用 ZCode 紫。
         四层辉光在使用元素上从独立辉光色按 1/4/15/26% 派生；
         themeVarDecls 分别设置描边与辉光色，暗色和预览局部外观自动跟随。 */
      ":root{--dts-blue:var(--dsw-alias-state-business-primary,#4d93f8);--dts-success:var(--dsw-alias-state-success-primary,#22c55e);--dts-fg-10:" + fgTint("#0f1115", 10) + ";--dts-fg-26:" + fgTint("#0f1115", FG_TINT_LIGHT_PCT) + ";--dts-max-grad:linear-gradient(270deg in oklch shorter hue,#a855f7 0%,#4d93f8 100%);--dts-seat-border:#6041ff;--dts-composer-border:#6041ff}",
      "body[" + HOST_DARK_ATTR + "]{--dts-seat-border:#b392ff;--dts-composer-border:#b392ff;--dts-fg-26:" + fgTint("#e8e9ec", FG_TINT_DARK_PCT) + "}",
      // 在实际使用元素组合辉光：CSS 变量在声明元素计算，根节点组合会锁定亮色。
      SEAT_HOSTS + "[data-dts-seat-glow='1']{--dts-seat-glow-shadow:" + fourLayerGlow("var(--dts-seat-glow,#6041ff)") + "}",
      AMBIENCE_HOSTS + "[data-dts-glow='1']{--dts-z-glow-shadow:" + fourLayerGlow("var(--dts-composer-glow,#6041ff)") + "}",
      /* ── 模型选框：能量竖条以及可选的描边和辉光 ── */
      ".dts-seat{display:inline-flex;align-items:center;gap:4px}",
      /* 能量竖条：w-1 (4px) + 300ms 弹性回填（spring 过冲曲线来自 ThoughtLevelCycleControl） */
      ".dts-seat__meterFill[data-on='1']{min-height:4px}",
      /* 选框描边/辉光组合态：box-shadow 不叠加（后写的整条赢），用组合选择器显式枚举三种状态；
         会话（button）与详情页预览席位经 SEAT_HOSTS 同一组规则 */
      SEAT_HOSTS + "[data-dts-seat='1']:not([data-dts-seat-glow='1']){box-shadow:inset 0 0 0 1px var(--dts-seat-border,#6041ff);transition:box-shadow " + AMBIENCE_EASE + "}",
      SEAT_HOSTS + "[data-dts-seat-glow='1']:not([data-dts-seat='1']){box-shadow:var(--dts-seat-glow-shadow);transition:box-shadow " + AMBIENCE_EASE + "}",
      SEAT_HOSTS + "[data-dts-seat='1'][data-dts-seat-glow='1']{box-shadow:inset 0 0 0 1px var(--dts-seat-border,#6041ff),var(--dts-seat-glow-shadow);transition:box-shadow " + AMBIENCE_EASE + "}",
      /* ── 菜单滑杆（composer-thought-slider 一比一）── */
      ".dts-inline{box-sizing:border-box;flex-basis:100%;width:100%;min-width:0;padding:0 2px}",
      ".dts-slider{position:relative;height:32px;width:100%;border-radius:9999px}",
      ".dts-slider[data-disabled='true']{opacity:0.5}",
      ".dts-slider:has(input:focus-visible){outline:2px solid var(--dsw-focus-ring-color,var(--dts-blue));outline-offset:2px}",
      ".dts-slider__visual{position:absolute;inset:0;pointer-events:none}",
      ".dts-slider__track{position:absolute;left:0;right:0;top:4px;height:24px;border-radius:9999px;overflow:hidden;background:var(--dts-fg-10)}",
      ".dts-slider__border{position:absolute;inset:0;border-radius:inherit;border:1px solid var(--dts-fg-10)}",
      /* 基础渐变与动效配色分层，通过透明度切换，避免跨档时直接跳色。 */
      ".dts-slider__fill{position:absolute;top:0;bottom:0;left:0;border-radius:9999px;overflow:hidden;background:var(--dts-success);transition:width 120ms ease-out,background-color 200ms ease-out}",
      ".dts-slider__fill::before,.dts-slider__fill::after{content:\"\";position:absolute;inset:0;border-radius:inherit;opacity:0;transition:opacity 200ms ease-out}",
      ".dts-slider__fill::before{background:var(--dts-base-grad,linear-gradient(270deg in oklch shorter hue,#2b7fff 0%,#1e8a3e 100%))}",
      ".dts-slider__fill::after{background:var(--dts-max-grad,linear-gradient(270deg in oklab,#ad46ff 0%,#2b7fff 100%))}",
      ".dts-slider__fill[data-overlay='true']::before,.dts-slider__fill[data-max='true']::after{opacity:1}",
      ".dts-slider__bubbles{position:absolute;inset:0;z-index:1}",
      ".dts-slider__bubble{position:absolute;left:0;right:0;opacity:0;animation:dts-bubble-flow linear infinite}",
      ".dts-slider__bubbleDot{display:block;border-radius:9999px;background:#fff}",
      "@keyframes dts-bubble-flow{0%{transform:translateX(104%);opacity:0}15%,80%{opacity:0.4}100%{transform:translateX(-4%);opacity:0}}",
      ".dts-slider__stops{position:absolute;left:" + STOP_INSET_PX + "px;right:" + STOP_INSET_PX + "px;top:0;bottom:0;display:flex;align-items:center;justify-content:space-between}",
      ".dts-slider__stop{width:4px;height:4px;flex-shrink:0;border-radius:9999px;background:var(--dts-fg-26);transform:scale(1);transition:transform 120ms ease-out,opacity 120ms ease-out}",
      ".dts-slider__stop[data-filled='true']{background:#fff;opacity:0.3}",
      ".dts-slider__stop[data-hovered='true']{transform:scale(1.75);opacity:1}",
      ".dts-slider__thumb{position:absolute;top:2px;width:" + THUMB_W_PX + "px;height:" + THUMB_W_PX + "px;border-radius:9999px;background:#fff;box-shadow:0 1px 2px rgba(0,0,0,0.12),0 0 0 0.5px rgba(0,0,0,0.06);transition:left 120ms ease-out}",
      /* 原生 range 透明覆盖：轨道/滑钮尺寸与可视层一致，首尾档位与点击坐标才对齐。
         拖拽由插件自己接管指针（preventDefault + setPointerCapture）——官方菜单行
         会吃掉/取消原生拖拽的默认行为， NATIVE range 在里面拖不动（实测教训）。 */
      ".dts-range{position:absolute;inset:0;margin:0;height:32px;width:100%;cursor:pointer;appearance:none;-webkit-appearance:none;background:transparent;outline:none;touch-action:none;user-select:none;-webkit-user-select:none}",
      ".dts-range[aria-disabled='true']{cursor:default}",
      ".dts-range::-webkit-slider-runnable-track{height:32px;background:transparent}",
      ".dts-range::-webkit-slider-thumb{appearance:none;-webkit-appearance:none;width:" + THUMB_W_PX + "px;height:" + THUMB_W_PX + "px;margin-top:2px;border:0;border-radius:50%;background:transparent}",
      ".dts-range::-moz-range-track{height:32px;background:transparent}",
      ".dts-range::-moz-range-thumb{width:" + THUMB_W_PX + "px;height:" + THUMB_W_PX + "px;border:0;border-radius:50%;background:transparent}",
      ".dts-range::-moz-range-progress{background:transparent}",
      ".dts-error{margin-top:6px;font-size:11px;line-height:16px;color:var(--dsw-alias-state-error-primary,#e5484d)}",
      /* ── 席按钮迷你能量条（ComposerThoughtIndicator 的竖条）── */
      ".dts-seat__meter{position:relative;display:inline-block;width:4px;height:16px;overflow:hidden;border-radius:9999px;background:color-mix(in srgb,currentColor 10%,transparent);flex-shrink:0;margin:0;vertical-align:middle}",
      ".dts-seat__meterFill{position:absolute;bottom:0;left:0;width:100%;border-radius:9999px;background:var(--dts-success);transition:height 300ms cubic-bezier(0.34,1.56,0.64,1),background-color 200ms ease-out}",
      /* ── HS 输入框氛围（紫描边 + 四层辉光 + AMBIENCE_MS 的 cubic-bezier(0.45,0,0.55,1)；
          描边和辉光独立配色；底色跟宿主输入框自身背景，不覆盖）。
          会话输入框与预览舞台经 AMBIENCE_HOSTS 同一组规则（!important 只为盖宿主对
          composer 的自带样式，预览舞台是自家元素不受影响）── */
      AMBIENCE_HOSTS + "[data-dts-backdrop='1']{border:1px solid var(--dts-composer-border,#6041ff) !important;transition:border-color " + AMBIENCE_BEZIER + "}",
      AMBIENCE_HOSTS + "[data-dts-glow='1']{box-shadow:var(--dts-z-glow-shadow)," + innerGlow("var(--dts-composer-glow,#6041ff)") + " !important;transition:box-shadow " + AMBIENCE_BEZIER + "}",
      /* ── 漂浮粒子层：ZCode 用 444ms 淡入淡出（highspeed-particle-layer；时长与 80-particles 的拆画布延迟同源共享 PARTICLE_FADE_MS）── */
      ".dts-canvas--particles{opacity:0;transition:opacity " + PARTICLE_FADE_MS + "ms cubic-bezier(0.45,0,0.55,1)}",
      /* ── 漂浮粒子画布：非宿主模式回退为固定定位；宿主模式见 --layer（内容之下）── */
      ".dts-canvas{position:fixed;z-index:60;pointer-events:none}",
      /* ZCode：扩散/粒子是壳内背景材质层（内容浮在上面），不是盖住内容的浮层。
         z-index:-1 + 宿主 isolation:isolate → 落在宿主底色之上、内容之下。 */
      ".dts-canvas--layer{position:absolute;left:0;top:0;z-index:-1;border-radius:inherit}",
      ".dts-canvas--layer--deep{z-index:-2}",
      /* 系统「减少动态效果」：气泡、弹性、描边/氛围过渡全部静止（ZCode 同款豁免清单；
         氛围宿主清单纯从 SEAT_HOSTS/AMBIENCE_HOSTS 派生——会话与预览一并覆盖。
         transition:none 带 !important：状态规则的组合选择器（含 :not）特异度更高，
         不加压不住——旧版这里从未真正静止过）。 */
      "@media (prefers-reduced-motion: reduce){.dts-slider__bubbles{display:none}.dts-slider__bubble{animation:none}.dts-slider__stop,.dts-slider__thumb,.dts-slider__fill,.dts-slider__fill::before,.dts-slider__fill::after,.dts-seat__meterFill,.dts-canvas--particles{transition:none}" + SEAT_HOSTS + "[data-dts-seat='1']," + SEAT_HOSTS + "[data-dts-seat-glow='1']," + AMBIENCE_HOSTS + "[data-dts-backdrop='1']," + AMBIENCE_HOSTS + "[data-dts-glow='1']{transition:none !important}}",
      /* ── 设置面板（挂在 body 上，样式必须是全局的）── */
      ".dts-card{display:flex;flex-direction:column;gap:12px;min-width:0;font-family:var(--dsw-font-family,inherit);color:var(--dsw-alias-label-primary,#1b1c20)}",
      ".dts-card *,.dts-card *::before,.dts-card *::after{box-sizing:border-box}",
      ".dts-card__opt{display:flex;justify-content:space-between;gap:12px;align-items:center;min-width:0;min-height:28px;font-size:13px;font-weight:500;color:var(--dsw-alias-label-primary,#1b1c20)}",
      ".dts-card__group .dts-card__group .dts-card__opt{font-size:12px}",
      ".dts-card__opt>span{min-width:0;overflow-wrap:anywhere;cursor:pointer}",
      ".dts-card__opt>button{flex-shrink:0}",
      ".dts-card__error{flex-basis:100%;text-align:right;font-size:12px;color:var(--dsw-alias-state-error-primary,#e5484d)}",
      ".dts-card__actions{display:flex;justify-content:flex-end;flex-wrap:wrap;gap:8px;padding-top:4px}",
      ".dts-card__section{display:flex;flex-direction:column;gap:8px;min-width:0;padding:12px;border:1px solid var(--dsw-alias-border-l2,rgba(127,127,127,0.22));border-radius:var(--dsw-radius-md,8px);background:var(--dsw-alias-card-fill,transparent)}",
      ".dts-card__sectionTitle{font-weight:600;font-size:14px;color:var(--dsw-alias-label-primary,#1b1c20)}",
      ".dts-card__group{display:flex;flex-direction:column;gap:8px;min-width:0;padding:10px;border:1px solid var(--dsw-alias-border-l2,rgba(127,127,127,0.22));border-radius:var(--dsw-radius-md,8px)}",
      ".dts-card__grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,150px),1fr));gap:12px;min-width:0}",
      ".dts-card__inlineGrid,.dts-card__colorGrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,125px),1fr));gap:8px 12px;align-items:center;min-width:0}",
      ".dts-card__colorGrid .dts-card__field{gap:4px}",
      ".dts-card__field{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;min-width:0;font-size:12px;font-weight:400}",
      ".dts-card__field > span:first-child{color:var(--dsw-alias-label-secondary,#667085)}",
      ".dts-card__colorPair{display:flex;flex-wrap:wrap;gap:6px;align-items:center;justify-content:flex-end;min-width:0}",
      ".dts-card__color{width:116px;max-width:100%;flex:none}",
      ".dts-card__color input[type='text']{width:0;font-size:12px;font-variant-numeric:tabular-nums}",
      ".dts-card__color input[aria-invalid='true']{color:var(--dsw-alias-state-error-primary,#e5484d)}",
      ".dts-card__color .dts-card__swatch{box-sizing:border-box;width:16px;height:16px;padding:0;border:0;background:transparent;cursor:pointer}",
      ".dts-card__swatch::-webkit-color-swatch-wrapper{padding:0}",
      ".dts-card__swatch::-webkit-color-swatch{border:1px solid var(--dsw-alias-border-l2,rgba(127,127,127,0.22));border-radius:var(--dsw-radius-sm,6px)}",
      ".dts-card__swatch::-moz-color-swatch{border:1px solid var(--dsw-alias-border-l2,rgba(127,127,127,0.22));border-radius:var(--dsw-radius-sm,6px)}",
      ".dts-card__segments{display:flex;flex:1 1 120px;gap:4px;min-width:0}",
      ".dts-card__segments>button{flex:1 1 0;min-width:0;padding:4px 3px;font-size:11px;line-height:1.3;white-space:normal;overflow-wrap:anywhere}",
      /* 数值行：标签 + 实时值一行在上，整行原生拖动条在下（轨道即边界，值跟手显示） */
      ".dts-card__rowCol{display:flex;flex-direction:column;gap:4px}",
      ".dts-card__rowHead{display:flex;justify-content:space-between;align-items:baseline;font-size:12px;font-weight:400;color:var(--dsw-alias-label-secondary,#667085)}",
      ".dts-card__val{font-variant-numeric:tabular-nums;opacity:0.9}",
      /* 原生 range：宿主样式会重置 thumb 导致拖不动/看不见 → 显式补回 thumb + 轨道 */
      ".dts-card__range{width:100%;min-width:0;margin:2px 0;accent-color:var(--dsw-alias-brand-primary,#4d93f8)}",
      ".dts-card__range::-webkit-slider-runnable-track{height:4px;border-radius:9999px;background:rgba(127,127,127,0.30)}",
      ".dts-card__range::-webkit-slider-thumb{appearance:none;-webkit-appearance:none;width:14px;height:14px;margin-top:-5px;border:0;border-radius:50%;background:var(--dsw-alias-brand-primary,#4d93f8);cursor:pointer}",
      ".dts-card__range::-moz-range-track{height:4px;border-radius:9999px;background:rgba(127,127,127,0.30)}",
      ".dts-card__range::-moz-range-thumb{width:14px;height:14px;border:0;border-radius:50%;background:var(--dsw-alias-brand-primary,#4d93f8);cursor:pointer}",
      ".dts-themeBtns{display:flex;flex-wrap:wrap;gap:8px}",
      ".dts-themeBtns>button{flex:1 1 120px;min-width:0}",
      ".dts-preview{position:sticky;top:0;z-index:6;display:flex;flex-direction:column;gap:10px;min-width:0;padding:14px;border:1px solid var(--dsw-alias-border-l2,rgba(127,127,127,0.22));border-radius:var(--dsw-radius-md,8px);background:var(--dsw-alias-card-fill,var(--dsw-alias-bg-base,#fff));color:var(--dsw-alias-label-primary,#1b1c20)}",
      "@media (max-height:600px){.dts-preview{position:relative}}",
      ".dts-preview__layers{position:absolute;inset:0;z-index:-1;border-radius:inherit;overflow:hidden;pointer-events:none}",
      ".dts-preview__stage{position:relative;isolation:isolate;display:flex;flex-direction:column;gap:8px;padding:10px;border-radius:12px;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);border:1px solid var(--dsw-alias-border-l2,rgba(127,127,127,0.15))}",
      ".dts-preview__tools{display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;align-items:center;font-size:12px;color:var(--dsw-alias-label-secondary,#81858c)}",
      ".dts-preview__appearance{display:flex;align-items:center;flex-wrap:wrap;gap:2px;min-width:0}",
      ".dts-preview__menu{min-width:0;width:100%;padding:10px;box-shadow:var(--dsw-elevation-prominent);color:var(--dsw-alias-label-primary,#1b1c20)}",
      ".dts-preview__menuLabel{display:flex;justify-content:space-between;gap:8px;min-width:0;padding:0 2px 6px;font-size:12px;color:var(--dsw-alias-label-secondary,#667085)}",
      ".dts-preview__seat{align-self:flex-start}",
      /* 预览舞台的自有变量作用域：舞台外观（data-dts-appearance）不跟随宿主 body 亮暗，
         亮块常驻舞台、暗块由外观属性选择——fg 混色与 :root/body 同源（fgTint）；
         描边/渐变变量由 scopedThemeVarsCss 挂同一作用域（50-algorithms，同 selectors）。 */
      PREVIEW_STAGE_SCOPE + "{--dts-fg-10:" + fgTint("#0f1115", 10) + ";--dts-fg-26:" + fgTint("#0f1115", FG_TINT_LIGHT_PCT) + "}",
      PREVIEW_DARK_SCOPE + "{--dts-fg-26:" + fgTint("#e8e9ec", FG_TINT_DARK_PCT) + "}",
    ].join("\n");

    /** 幂等样式挂载（找旧 → 变了才写 → 没有则建 + 挂）：CSS 与主题变量层共用同一套
     *  语义（HMR 教训：原地更新，绝不沿用上一版规则）。find 定位既有元素（找不到
     *  返回 null/undefined）；prepare 只在新元素上打标记（认领属性 / id）。 */
    function ensureStyleEl(find, css, prepare) {
      var style = find();
      if (style) {
        if (style.textContent !== css) style.textContent = css;
        return style;
      }
      style = document.createElement("style");
      if (prepare) prepare(style);
      style.textContent = css;
      (document.head || document.documentElement).appendChild(style);
      return style;
    }

    /** 把样式挂进文档。加载器会把它认领为「本插件产出的 style」（HMR 卸载时一并清理）。 */
    function installStyles() {
      try {
        if (typeof document === "undefined" || !document.head) return null;
        return ensureStyleEl(
          function () { return document.querySelector('style[data-plugin-css="' + PACKAGE_ID + '"]'); },
          CSS,
          function (style) { style.setAttribute("data-plugin-css", PACKAGE_ID); },
        );
      } catch (error) {
        return null;
      }
    }

    /* ════════ 设置（主题模型 v3：结构开关 + 单一可调主题）════════ */

    /* 存储键/广播事件名从包名派生——
       改包名时存储与事件键自动跟随，不会静默失联。 */
    var SETTINGS_KEY = PACKAGE_ID + ".settings";
    var SETTINGS_EVENT = PACKAGE_ID + ":settings";
    var SETTINGS_VERSION = 3;

    /* 旧版键名 → 现行键名（v1 扁平配置的迁移表；normalize / flatToTheme 读取时自动映射） */
    var LEGACY_KEY_MAP = {
      menuSlider: "sliderOn",
      stops: "sliderStops",
      bubbles: "sliderBubbles",
      bubbleCount: "sliderBubbleCount",
      bubbleSpeed: "sliderBubbleSpeed",
      bubbleThreshold: "sliderBubbleThreshold",
      maxFollow: "sliderGradientFollow",
      maxFrom: "sliderGradientFrom",
      maxTo: "sliderGradientTo",
      meterMode: "seatMeterMode",
      meterFrom: "seatMeterFrom",
      meterTo: "seatMeterTo",
      borderOn: "composerBorderOn",
      borderLight: "composerBorderLight",
      borderDark: "composerBorderDark",
      particlesOn: "composerParticlesOn",
      particleLight: "composerParticlesLight",
      particleDark: "composerParticlesDark",
    };

    /* 两个起始样式；不保存多份主题。内部 ID 保持兼容旧配置。 */
    var PRESET_ZCODE_ID = "preset:zcode";
    var PRESET_HS_ID = "preset:highspeed";
    var DEFAULT_THEME_ID = PRESET_HS_ID;
    var PRESET_THEMES = {
      "preset:zcode": {
        effort: { from: "#1e8a3e", to: "#2b7fff", fromDark: "#46bf72", toDark: "#2b7fff", mode: "solid", space: "oklch" },
        maxGradient: { follow: false, mode: "gradient", from: "#1e8a3e", to: "#2b7fff", fromDark: "#46bf72", toDark: "#2b7fff" },
        bubbles: { rhythm: "default", count: 12, speed: 1, threshold: 100 },
        meter: { mode: "follow", from: "#1e8a3e", to: "#2b7fff" },
        text: { mode: "follow", color: "#2b7fff" },
        menuText: { mode: "follow", color: "#2b7fff" },
        seat: { borderOn: false, borderLight: "#6041ff", borderDark: "#b392ff", glowOn: false, glowLight: "#6041ff", glowDark: "#b392ff" },
        composer: { borderOn: false, borderLight: "#6041ff", borderDark: "#b392ff", glowOn: false, glowLight: "#6041ff", glowDark: "#b392ff",
          particlesOn: false, particlesLight: "#7453b0", particlesDark: "#b392ff" },
      },
      "preset:highspeed": {
        effort: { from: "#2b7fff", to: "#ad46ff", fromDark: "#2b7fff", toDark: "#ad46ff", mode: "solid", space: "oklab" },
        maxGradient: { follow: false, mode: "gradient", from: "#2b7fff", to: "#ad46ff", fromDark: "#2b7fff", toDark: "#ad46ff" },
        bubbles: { rhythm: "highspeed", count: 32, speed: 1, threshold: 100 },
        meter: { mode: "follow", from: "#2b7fff", to: "#ad46ff" },
        text: { mode: "follow", color: "#ad46ff" },
        menuText: { mode: "follow", color: "#ad46ff" },
        seat: { borderOn: false, borderLight: "#6041ff", borderDark: "#b392ff", glowOn: false, glowLight: "#6041ff", glowDark: "#b392ff" },
        composer: { borderOn: true, borderLight: "#6041ff", borderDark: "#6041ff", glowOn: true, glowLight: "#6041ff", glowDark: "#a888f2",
          particlesOn: true, particlesLight: "#7453b0", particlesDark: "#b392ff" },
      },
    };

    function presetTheme(id) {
      return cloneTheme(PRESET_THEMES[id] || PRESET_THEMES[DEFAULT_THEME_ID]);
    }
    /** 主题深拷贝（预设起步与补丁合并共用；主题是纯 JSON 数据）。 */
    function cloneTheme(theme) { return JSON.parse(JSON.stringify(theme)); }
    function defaultTheme() { return presetTheme(DEFAULT_THEME_ID); }

    /* 主题字段表（单一事实源：段 / 字段 / 扁平键 / 校验种类）——normalizeTheme（校验回落）、
     *  flatToTheme（v2 扁平迁移）、themeToFlat（渲染投影）三处消费同一张表：加/改字段只动
     *  这里一行（此前三处平行枚举曾漏改致「键名对不上恒走兜底」的真实 bug）。
     *  扁平键 = 投影键 = 迁移键；v1 旧键名经 LEGACY_KEY_MAP 仍按扁平键层兼容。
     *  校验种类见 THEME_VALIDATORS；hex/bool 等运行时符号是 50-algorithms 的跨前模块
     *  引用（函数体在调用时才求值，模块声明顺序无碍——normalizeTheme 先例同款）。 */
    var THEME_FIELDS = [
      ["effort", "from", "effortFrom", "hex"],
      ["effort", "to", "effortTo", "hex"],
      ["effort", "fromDark", "effortFromDark", "hex"],
      ["effort", "toDark", "effortToDark", "hex"],
      ["effort", "space", "effortSpace", "space"],
      ["effort", "mode", "effortMode", "colorMode"],
      ["maxGradient", "follow", "sliderGradientFollow", "bool"],
      ["maxGradient", "from", "sliderGradientFrom", "hex"],
      ["maxGradient", "to", "sliderGradientTo", "hex"],
      ["maxGradient", "fromDark", "sliderGradientFromDark", "hex"],
      ["maxGradient", "toDark", "sliderGradientToDark", "hex"],
      ["maxGradient", "mode", "sliderGradientMode", "colorMode"],
      ["bubbles", "count", "sliderBubbleCount", "count"],
      ["bubbles", "rhythm", "sliderBubbleRhythm", "rhythm"],
      ["bubbles", "speed", "sliderBubbleSpeed", "speed"],
      ["bubbles", "threshold", "sliderBubbleThreshold", "pct"],
      ["meter", "mode", "seatMeterMode", "mode"],
      ["meter", "from", "seatMeterFrom", "hex"],
      ["meter", "to", "seatMeterTo", "hex"],
      ["text", "mode", "seatTextMode", "textMode"],
      ["text", "color", "seatTextFixedColor", "hex"],
      ["menuText", "mode", "menuTextMode", "textMode"],
      ["menuText", "color", "menuTextFixedColor", "hex"],
      ["seat", "borderOn", "seatBorderOn", "bool"],
      ["seat", "borderLight", "seatBorderLight", "hex"],
      ["seat", "borderDark", "seatBorderDark", "hex"],
      ["seat", "glowOn", "seatGlowOn", "bool"],
      ["seat", "glowLight", "seatGlowLight", "hex"],
      ["seat", "glowDark", "seatGlowDark", "hex"],
      ["composer", "borderOn", "composerBorderOn", "bool"],
      ["composer", "borderLight", "composerBorderLight", "hex"],
      ["composer", "borderDark", "composerBorderDark", "hex"],
      ["composer", "glowOn", "composerGlowOn", "bool"],
      ["composer", "glowLight", "composerGlowLight", "hex"],
      ["composer", "glowDark", "composerGlowDark", "hex"],
      ["composer", "particlesOn", "composerParticlesOn", "bool"],
      ["composer", "particlesLight", "composerParticlesLight", "hex"],
      ["composer", "particlesDark", "composerParticlesDark", "hex"],
    ];

    /* 校验器（kind → 「校验通过才写」；不写 = 保持默认主题同名字段）：
     *  hex = #rrggbb 色串；bool = 布尔；pct = 百分比钳 0..100；space/mode = 枚举
     *  （非法值回落默认）；count/speed = 气泡数量/速度钳（50-algorithms 的
     *  clampBubbleCount/clampBubbleSpeed——与渲染侧同一把尺，非正值回落域下限）。 */
    var THEME_VALIDATORS = {
      hex: function (value, theme, section, field) { if (isValidHex(value)) theme[section][field] = value; },
      bool: function (value, theme, section, field) { if (typeof value === "boolean") theme[section][field] = value; },
      pct: function (value, theme, section, field) { if (typeof value === "number") theme[section][field] = clampNumber(value, 0, 100); },
      space: function (value, theme, section, field) { if (value === "oklab" || value === "oklch" || value === "srgb") theme[section][field] = value; },
      mode: function (value, theme, section, field) { if (value === "solid" || value === "custom") theme[section][field] = value; },
      textMode: function (value, theme, section, field) { if (value === "solid") theme[section][field] = value; },
      colorMode: function (value, theme, section, field) { if (value === "gradient" || value === "solid") theme[section][field] = value; },
      rhythm: function (value, theme, section, field) { if (value === "default" || value === "highspeed") theme[section][field] = value; },
      count: function (value, theme, section, field) { if (typeof value === "number") theme[section][field] = clampBubbleCount(value, BUBBLE_COUNT_MIN); },
      speed: function (value, theme, section, field) { if (typeof value === "number") theme[section][field] = clampBubbleSpeed(value, BUBBLE_SPEED_MIN); },
    };

    /* 扁平默认投影（themeToFlat 单次派生）：visualDefaults 的默认值单一事实源，
       与 normalizeTheme 的回落值天然不漂移（同走默认主题）。 */
    var VISUAL_DEFAULTS = themeToFlat(presetTheme(DEFAULT_THEME_ID));

    /* 结构开关（组件存在性）；视觉参数全部走 theme 字段（主题模型；纯配置插件，无自动切换） */
    var SETTINGS_SCHEMA = [
      { key: "seatThink", label: "能量竖条", default: true },
      { key: "seatTextColor", label: "档位文字", default: true },
      { key: "menuTextColor", label: "档位文字", default: true },
      { key: "sliderOn", label: "档位滑杆", default: true },
      { key: "sliderStops", label: "档位圆点", default: true },
      { key: "sliderStopsHoverGrow", label: "悬停放大", default: true },
      { key: "sliderBubbles", label: "档位动效", default: true },
    ];

    function schemaDefaults() {
      var schema = SETTINGS_SCHEMA;
      var out = {};
      for (var i = 0; i < schema.length; i += 1) out[schema[i].key] = schema[i].default;
      out.activeThemeId = DEFAULT_THEME_ID;
      out.theme = defaultTheme();
      return out;
    }

    /* 视觉默认（扁平视图）= 默认主题（HighSpeed 预设）的投影（定义见上方 VISUAL_DEFAULTS）：
     *  单一事实源，不再手抄一份表。命名规范：<组件><含义>：slider*（菜单滑杆）/ seat*（模型选框）/
     *  composer*（输入框）/ effort*（采样色尺）。sliderStopsHoverGrow 是结构开关（SETTINGS_SCHEMA），不在此表。 */
    function visualDefaults() { return Object.assign({}, VISUAL_DEFAULTS); }

    /* 主题规范化：逐字段校验（类型/范围/十六进制），坏值回落默认主题同名字段。
     *  字段清单与校验种类 = THEME_FIELDS / THEME_VALIDATORS（与迁移、投影同一张表）；
     *  段不是对象时整段跳过（同 v3 语义）。 */
    function normalizeTheme(raw) {
      var theme = defaultTheme();
      if (!raw || typeof raw !== "object") return theme;
      for (var i = 0; i < THEME_FIELDS.length; i += 1) {
        var spec = THEME_FIELDS[i];
        var section = raw[spec[0]];
        if (!section || typeof section !== "object") continue;
        var value = section[spec[1]];
        if (value === undefined) continue;
        THEME_VALIDATORS[spec[3]](value, theme, spec[0], spec[1]);
      }
      // 旧配置只有一组颜色：复制到深色，保留用户原来的外观。
      if (raw.effort && typeof raw.effort === "object") {
        if (raw.effort.mode === undefined) theme.effort.mode = "gradient";
        if (raw.effort.fromDark === undefined && isValidHex(raw.effort.from)) theme.effort.fromDark = theme.effort.from;
        if (raw.effort.toDark === undefined && isValidHex(raw.effort.to)) theme.effort.toDark = theme.effort.to;
      }
      if (raw.maxGradient && typeof raw.maxGradient === "object") {
        if (raw.maxGradient.fromDark === undefined && isValidHex(raw.maxGradient.from)) theme.maxGradient.fromDark = theme.maxGradient.from;
        if (raw.maxGradient.toDark === undefined && isValidHex(raw.maxGradient.to)) theme.maxGradient.toDark = theme.maxGradient.to;
      }
      // 旧配置的辉光由描边色派生；缺少新字段时沿用原颜色。
      ["seat", "composer"].forEach(function (name) {
        var source = raw[name];
        if (!source || typeof source !== "object") return;
        if (name === "composer" && source.glowDark === undefined && !isValidHex(source.borderDark)) {
          theme.composer.borderDark = "#b392ff";
        }
        if (source.glowLight === undefined) theme[name].glowLight = theme[name].borderLight;
        if (source.glowDark === undefined) theme[name].glowDark = theme[name].borderDark;
      });
      return theme;
    }

    /* v1 旧键 / v2 现行键 → 值（现行键优先；flatToTheme 与 normalizeSettings 共用）。 */
    function pickWithLegacy(source, key) {
      if (source[key] !== undefined) return source[key];
      for (var oldKey in LEGACY_KEY_MAP) {
        if (LEGACY_KEY_MAP[oldKey] === key && source[oldKey] !== undefined) return source[oldKey];
      }
      return undefined;
    }

    /* v2 扁平视觉键 → 主题字段（一次性迁移；LEGACY_KEY_MAP 兼容 v1 键名）。
     *  任一视觉键在场即视为 v2 数据；值原样搬运，normalizeTheme 负责校验收口。
     *  键路径 = THEME_FIELDS 的扁平键（与投影同一张表，不手抄第二份）。 */
    function flatToTheme(raw) {
      if (!raw || typeof raw !== "object") return null;
      var pick = function (key) { return pickWithLegacy(raw, key); };
      var found = false;
      for (var i = 0; i < THEME_FIELDS.length; i += 1) {
        if (pick(THEME_FIELDS[i][2]) !== undefined) { found = true; break; }
      }
      if (!found) return null;
      var theme = {};
      for (var j = 0; j < THEME_FIELDS.length; j += 1) {
        var spec = THEME_FIELDS[j];
        if (!theme[spec[0]]) theme[spec[0]] = {};
        theme[spec[0]][spec[1]] = pick(spec[2]);
      }
      return theme;
    }

    function normalizeSettings(raw) {
      var schema = SETTINGS_SCHEMA;
      var out = schemaDefaults();
      var source = (raw && typeof raw === "object") ? raw : {};
      // 旧键自动映射到现行键（v1 → v2 改名迁移；现行键优先于旧键）。
      var pick = function (key) { return pickWithLegacy(source, key); };
      for (var i = 0; i < schema.length; i += 1) {
        var item = schema[i];
        var value = pick(item.key);
        if (value === undefined) continue;
        if (typeof value === "boolean") out[item.key] = value;
      }
      out.activeThemeId = source.activeThemeId === PRESET_ZCODE_ID ? PRESET_ZCODE_ID : DEFAULT_THEME_ID;
      // 主题来源：显式 theme 优先 → v2 扁平键迁移 → 预设起步（主题跟选择器一致）
      if (source.theme && typeof source.theme === "object") out.theme = normalizeTheme(source.theme);
      else {
        var migrated = flatToTheme(source);
        if (migrated !== null) out.theme = normalizeTheme(migrated);
        else out.theme = presetTheme(out.activeThemeId);
      }
      // 旧配置没有节奏字段时，沿用原先由样式预设决定的节奏。
      var storedRhythm = source.theme && source.theme.bubbles ? source.theme.bubbles.rhythm : source.sliderBubbleRhythm;
      if (storedRhythm !== "default" && storedRhythm !== "highspeed") {
        out.theme.bubbles.rhythm = out.activeThemeId === PRESET_ZCODE_ID ? "default" : "highspeed";
      }
      return out;
    }

    /* 主题 → 扁平视觉视图（渲染层的派生形状：变量层/滑杆/席位/粒子等已验证管线不改，
     *  主题是唯一事实源，扁平只是渲染接缝的投影——见 CONFIG-DESIGN.md 生效链）。
     *  键 = THEME_FIELDS 的扁平键同序投影（表即键序的单一事实源）。 */
    function themeToFlat(theme) {
      var t = theme && typeof theme === "object" ? theme : defaultTheme();
      var out = {};
      for (var i = 0; i < THEME_FIELDS.length; i += 1) {
        out[THEME_FIELDS[i][2]] = t[THEME_FIELDS[i][0]][THEME_FIELDS[i][1]];
      }
      return out;
    }

    /* 结构开关的扁平投影：settings → { 开关键: 布尔 }。 */
    function switchView(settings) {
      var out = {};
      for (var i = 0; i < SETTINGS_SCHEMA.length; i += 1) {
        var key = SETTINGS_SCHEMA[i].key;
        out[key] = settings ? settings[key] === true : true;
      }
      return out;
    }

    /* 生效视觉（纯配置插件）：恒为用户主题的扁平投影。WeakMap 按设置对象缓存：
     *  面板（settings）与详情卡片（draft）互不逐出，同一设置恒返回同一对象引用
     *  （effect 依赖 vc 整体对象，不抖动）。 */
    var EFFECTIVE_MEMO = new WeakMap();
    function effectiveVisual(settings) {
      var key = settings && typeof settings === "object" ? settings : null;
      if (key !== null) {
        var memo = EFFECTIVE_MEMO.get(key);
        if (memo) return memo;
      }
      var theme = settings && settings.theme ? settings.theme : defaultTheme();
      var out = Object.assign({}, switchView(settings), themeToFlat(theme));
      if (key !== null) EFFECTIVE_MEMO.set(key, out);
      return out;
    }

    var settingsCache = null;
    var settingsRaw = null;

    function readSettings() {
      var raw = null;
      try {
        if (typeof localStorage !== "undefined" && localStorage) raw = localStorage.getItem(SETTINGS_KEY);
      } catch (error) {
        if (settingsCache !== null) return settingsCache;
      }
      if (settingsCache !== null && raw === settingsRaw) return settingsCache;
      var parsed = null;
      try { parsed = raw ? JSON.parse(raw) : null; } catch (error) { parsed = null; }
      var out = normalizeSettings(parsed);
      out.v = SETTINGS_VERSION;
      settingsCache = out;
      settingsRaw = raw;
      return out;
    }

    /** theme 段级深合并：currentTheme 深拷贝后按段（effort/maxGradient/…）Object.assign——
     *  局部补丁不丢其余字段。写侧（writeSettings）与草稿侧（patchTheme）共用同一语义。 */
    function mergeThemePatch(currentTheme, patch) {
      var next = cloneTheme(currentTheme);
      for (var section in patch) {
        if (patch[section] && typeof patch[section] === "object" && next[section]) {
          Object.assign(next[section], patch[section]);
        }
      }
      return next;
    }

    function writeSettings(patch) {
      var cur = readSettings();
      var merged = Object.assign({}, cur);
      if (patch && typeof patch === "object") {
        if (patch.theme && typeof patch.theme === "object") {
          merged.theme = mergeThemePatch(cur.theme, patch.theme);
        }
        for (var k2 in patch) {
          if (Object.prototype.hasOwnProperty.call(patch, k2) && k2 !== "theme") merged[k2] = patch[k2];
        }
      }
      var next = normalizeSettings(merged);
      next.v = SETTINGS_VERSION;
      var raw = JSON.stringify(next);
      if (typeof localStorage === "undefined" || !localStorage) throw new Error("Storage unavailable");
      localStorage.setItem(SETTINGS_KEY, raw);
      settingsCache = next;
      settingsRaw = raw;
      try {
        if (typeof window !== "undefined" && typeof window.dispatchEvent === "function" && typeof CustomEvent === "function") {
          window.dispatchEvent(new CustomEvent(SETTINGS_EVENT));
        }
      } catch (error) { /* 广播失败无妨 */ }
      return next;
    }

    /** 恢复默认（≠放弃）：立即把已保存配置整体重置为插件默认（写存储 + 广播重渲染），
     *  界面即刻回出厂观感、无需再点保存。放弃只丢草稿、不动已保存配置——
     *  两者只在「从未保存过」时结果恰好相同。 */
    function resetSettings() {
      return writeSettings(schemaDefaults());
    }
    /* ══════════════════════ 纯函数（可离线单测）═════════════════════ */

    /** 目录未就绪时的占位快照（仅组件实际消费的两字段；store 的错误态由各自快照携带）。 */
    var EMPTY_SNAPSHOT = Object.freeze({
      current: null,
      groups: [],
    });

    /** 当前模型身份键（provider + "\u0000" + model；目录未就绪 = null）。
     *  全库唯一格式：levels 缓存键（95）与提交管道的模型切换判定（65）共用。 */
    function modelKeyOf(state) {
      var current = state && state.current;
      if (!current || typeof current.provider !== "string" || typeof current.model !== "string") return null;
      return current.provider + "\u0000" + current.model;
    }

    /** 在目录快照里找到当前模型条目（groups[].models[]）。 */
    function modelOf(state) {
      var current = state && state.current;
      if (!current || typeof current.provider !== "string" || typeof current.model !== "string") return null;
      var groups = state && Array.isArray(state.groups) ? state.groups : [];
      for (var i = 0; i < groups.length; i += 1) {
        var group = groups[i];
        if (!group || group.id !== current.provider) continue;
        var models = Array.isArray(group.models) ? group.models : [];
        for (var j = 0; j < models.length; j += 1) {
          if (models[j] && models[j].id === current.model) return models[j];
        }
      }
      return null;
    }

    /** 当前模型真实可用的档位列表（官方 id + 官方显示名，按目录顺序）。 */
    function levelsOf(state) {
      var model = modelOf(state);
      var efforts = model && model.reasoning && Array.isArray(model.reasoning.efforts) ? model.reasoning.efforts : [];
      var out = [];
      var provider = state && state.current && state.current.provider;
      var hidesOff = provider === "deepseek-account" || provider === "deepseek-official";
      var defaultEffort = model && model.reasoning && model.reasoning.defaultEffort;
      for (var i = 0; i < efforts.length; i += 1) {
        var effort = efforts[i];
        if (!effort || typeof effort.id !== "string" || effort.id.length === 0) continue;
        // 与官方模型菜单一致：DeepSeek 的 Off 仅在它是模型默认档时可选。
        if (hidesOff && effort.id === "off" && defaultEffort !== "off") continue;
        out.push({
          id: effort.id,
          name: typeof effort.name === "string" && effort.name.length > 0 ? effort.name : effort.id,
        });
      }
      return out;
    }

    /** 档位列表的「抗瞬时为空」：宿主刷新时瞬时丢掉 efforts，同模型用缓存兜底。 */
    function resolveLevels(liveLevels, liveKey, cache, status) {
      if (liveLevels.length > 0) {
        cache.key = liveKey;
        cache.levels = liveLevels;
        return liveLevels;
      }
      if (status === "ready" || status === "selecting") {
        cache.key = liveKey;
        cache.levels = liveLevels;
        return liveLevels;
      }
      var sameModel = liveKey === null || cache.key === null || liveKey === cache.key;
      if (cache.levels.length > 0 && sameModel) return cache.levels;
      return liveLevels;
    }

    /** 显式档位优先；未指定时使用模型目录声明的默认档位。 */
    function effectiveEffortId(state) {
      var current = state && state.current;
      if (current && typeof current.reasoningEffort === "string" && current.reasoningEffort.length > 0) {
        return current.reasoningEffort;
      }
      var model = modelOf(state);
      var fallback = model && model.reasoning && model.reasoning.defaultEffort;
      return typeof fallback === "string" && fallback.length > 0 ? fallback : null;
    }

    function indexOfLevel(levels, id) {
      if (typeof id !== "string") return -1;
      for (var i = 0; i < levels.length; i += 1) if (levels[i].id === id) return i;
      return -1;
    }

    /* ══════════ 公共算法层（纯函数：档位语义 / 配色采样 / 动效参数 / 主题 / 触发）══════════ */

    /* ── ZCode thoughtLevelOptions.ts 的关闭档语义（原表移植）── */
    var NO_THOUGHT_LEVEL_VALUES = ["disabled", "false", "no", "none", "nothink", "no-think", "no_think", "off"];

    /** 气泡可配域：normalizeTheme（存储收口）与 bubblesFor（渲染）共用一把尺——
     *  改域只改这里，保存值与实际渲染不会漂移。 */
    var BUBBLE_COUNT_MIN = 1;
    var BUBBLE_COUNT_MAX = 48;
    var BUBBLE_SPEED_MIN = 0.2;
    var BUBBLE_SPEED_MAX = 4;
    var BUBBLE_SPEED_STEP = 0.1;

    /** count/speed 的统一钳制（30-settings 的校验器与 bubblesFor 同调）：非法/非正值
     *  回落 fallback；count 取整钳域；speed 钳域后按步进取整（此前渲染侧不取整，
     *  与存储侧语义漂移）。 */
    function clampBubbleCount(value, fallback) {
      return typeof value === "number" && value > 0 ? clampNumber(Math.round(value), BUBBLE_COUNT_MIN, BUBBLE_COUNT_MAX) : fallback;
    }
    function clampBubbleSpeed(value, fallback) {
      if (typeof value !== "number" || value <= 0) return fallback;
      var bounded = clampNumber(value, BUBBLE_SPEED_MIN, BUBBLE_SPEED_MAX);
      return Number((Math.round(bounded / BUBBLE_SPEED_STEP) * BUBBLE_SPEED_STEP).toFixed(2));
    }

    function clampNumber(value, min, max) { return Math.max(min, Math.min(max, value)); }

    function normalizeThoughtText(value) {
      return String(value == null ? "" : value).trim().toLowerCase();
    }

    function isNoThoughtLevel(level) {
      return NO_THOUGHT_LEVEL_VALUES.indexOf(normalizeThoughtText(level && level.id)) >= 0;
    }

    /**
     * 能量竖条进度（ZCode：只数「会思考」的档位，关闭档 = 0%）。
     * 返回 { label, meterPct, sliderPct, filled, fraction }。
     */
    function thoughtDisplay(levels, valueId) {
      var index = indexOfLevel(levels, valueId);
      var current = index >= 0 ? levels[index] : null;
      var thinking = [];
      for (var i = 0; i < levels.length; i += 1) if (!isNoThoughtLevel(levels[i])) thinking.push(levels[i]);
      var filled = current !== null && !isNoThoughtLevel(current);
      var meterPct = 0;
      if (filled && thinking.length > 0) {
        meterPct = ((thinking.indexOf(current) + 1) / thinking.length) * 100;
      }
      return {
        label: current !== null ? current.name : "—",
        levelCount: levels.length,
        meterPct: meterPct,
        // 动效位置使用完整滑杆位置，不受竖条只统计思考档的高度影响。
        sliderPct: index >= 0 ? sliderFraction(index, levels.length) * 100 : 0,
        filled: filled,
        // 思考档线性分数 0..1（off/未填充 = 0；单思考档 = 1）：竖条/文字/胶囊采样共用的一把尺
        fraction: filled ? (thinking.length > 1 ? thinking.indexOf(current) / (thinking.length - 1) : 1) : 0,
      };
    }

    /** 动效与动效配色共用同一触发条件。 */
    function sliderBubblesOn(vc, display) {
      return vc.sliderOn === true && vc.sliderBubbles === true && vc.motionReduced !== true &&
        display.filled === true && display.levelCount > 1 && display.sliderPct >= vc.sliderBubbleThreshold;
    }

    function activeColorPair(vc, display) {
      return vc.sliderGradientFollow === false && sliderBubblesOn(vc, display)
        ? maxPairOf(vc) : { from: vc.effortFrom, to: vc.effortTo };
    }

    /** 席位 Think 配色（竖条背景 + 档位名文字色）：未填充档两值皆空（= 官方观感）。
     *  会话（seatData 下发）与详情页预览共用——席位配色语义只此一份，改这里两处同生效。
     *  竖条色对（meterPair）从 vc 自派生：不存在「非 vc 投影来源」的色对，签名只收 vc。 */
    function seatThinkColors(vc, display) {
      if (display.filled !== true) return { background: "", textColor: "" };
      return {
        background: meterBackgroundFor(vc, display),
        textColor: vc.seatTextMode === "solid" ? vc.seatTextFixedColor : mixRgb(display.fraction, activeColorPair(vc, display).from, activeColorPair(vc, display).to),
      };
    }

    /** 菜单行文字与模型选框独立配置，关闭档继续使用官方颜色。 */
    function menuEffortTextColor(vc, display) {
      if (vc.menuTextColor !== true || display.filled !== true) return "";
      return vc.menuTextMode === "solid" ? vc.menuTextFixedColor : mixRgb(display.fraction, activeColorPair(vc, display).from, activeColorPair(vc, display).to);
    }

    /** 席位（模型选框）Think 视觉的共享模型：会话（桥下发）与详情页预览（JSX）同一份——
     *  开关 → 字段/属性的映射只此一份，两条渲染路径不再各自枚举（防「预览有、会话没有」
     *  的静默漂移；data-on 最小高度兜底也经这里下发）。visible 不含档位数判定
     *  （会话侧按需再 && levelCount > 0）；labelOverride 是会话专属的拖动草稿通道，不进模型。 */
    function seatVisualModel(vc, display) {
      var colors = seatThinkColors(vc, display);
      return {
        visible: vc.seatThink === true || vc.seatTextColor === true || vc.seatBorderOn === true || vc.seatGlowOn === true,
        meter: vc.seatThink === true,
        pct: display.meterPct,
        on: display.meterPct > 0,
        border: vc.seatBorderOn === true,
        glow: vc.seatGlowOn === true,
        color: vc.seatThink === true ? colors.background : "",
        textColor: vc.seatTextColor === true ? colors.textColor : "",
      };
    }

    /** 未声明具体默认档时借用关闭态外观；已选档位不在列表时保留宿主名称。
     *  draftId（拖动草稿）是最高优先级的显示意图：盖过 optimistic/effective——
     *  组件里不再各自分支「当前显示哪个档」，会话滑杆/席位/无障碍读数都读这里的返回。 */
    function effortPresentation(levels, effectiveId, optimistic, fallbackIndex, draftId, retainedLabel) {
      if (draftId !== null && draftId !== undefined) {
        var draftIndex = indexOfLevel(levels, draftId);
        if (draftIndex >= 0) return { index: draftIndex, display: thoughtDisplay(levels, draftId), isDefault: false };
      }
      var id = optimistic !== null ? optimistic.id : effectiveId;
      if (id === null) {
        var offIndex = -1;
        for (var i = 0; i < levels.length; i += 1) {
          if (isNoThoughtLevel(levels[i])) { offIndex = i; break; }
        }
        return { index: offIndex >= 0 ? offIndex : 0, display: thoughtDisplay(levels, null), isDefault: true };
      }
      var index = indexOfLevel(levels, id);
      if (index < 0) {
        index = fallbackIndex;
        var fallback = levels[index];
        var unknown = thoughtDisplay(levels, isNoThoughtLevel({ id: id }) ? null : fallback ? fallback.id : null);
        unknown.label = optimistic !== null ? id : retainedLabel || id;
        return { index: index, display: unknown, isDefault: false };
      }
      return { index: index, display: thoughtDisplay(levels, id), isDefault: false };
    }

    /** 菜单滑杆的几何（ZCode：fill 从圆心起算 STOP_INSET_PX，行进区宽 = 100% - THUMB_W_PX；常量与 20-styles 同源）。 */
    function sliderFraction(index, count) {
      if (count <= 1) return count === 1 ? 1 : 0;
      return clampNumber(index, 0, count - 1) / (count - 1);
    }

    function fillWidthCss(fraction) {
      return "calc(" + STOP_INSET_PX + "px + (100% - " + THUMB_W_PX + "px) * " + fraction + ")";
    }

    function thumbLeftCss(fraction) {
      return "calc((100% - " + THUMB_W_PX + "px) * " + fraction + ")";
    }

    /** 指针 x → 最近档位下标（与上面同一套几何；认不出 = -1）。 */
    function indexFromClientX(rect, clientX, count) {
      var trackWidth = rect.width - THUMB_W_PX;
      if (!(trackWidth > 0)) return -1;
      return clampNumber(Math.round(((clientX - rect.left - STOP_INSET_PX) / trackWidth) * (count - 1)), 0, count - 1);
    }

    /** 某档位圆心的页面 x（悬停命中判定：圆心 ±10px）。 */
    function stopCenterX(rect, index, count) {
      var trackWidth = rect.width - THUMB_W_PX;
      return trackWidth > 0 ? rect.left + STOP_INSET_PX + (trackWidth * index) / Math.max(1, count - 1) : 0;
    }

    /** 悬停的档位圆点（几何与拖动同一套；触屏不悬停放大；认不出 = -1）。
     *  会话菜单滑杆与详情页预览共用——悬停观感只此一份。 */
    function hoveredStopIndex(rect, clientX, pointerType, count) {
      var index = indexFromClientX(rect, clientX, count);
      var level = count > 0 && index >= 0 && index < count;
      if (!level || pointerType === "touch") return -1;
      return Math.abs(clientX - stopCenterX(rect, index, count)) <= 10 ? index : -1;
    }

    /** 采样混色（给定色对；竖条 custom 模式用）。 */
    function mixRgb(t, from, to) {
      var k = clampNumber(t, 0, 1);
      var a = hexToRgb(from);
      var b = hexToRgb(to);
      return "rgb(" + Math.round(a[0] + (b[0] - a[0]) * k) + ", " +
        Math.round(a[1] + (b[1] - a[1]) * k) + ", " +
        Math.round(a[2] + (b[2] - a[2]) * k) + ")";
    }

    /** 渐变插值空间归一（主题 effort.space 的三态收口）。 */
    function spaceOf(space) {
      return space === "oklab" ? "oklab" : space === "srgb" ? "srgb" : "oklch";
    }

    /** 固定和自定义竖条独立；跟随时使用当前基础或动效配色。 */
    function meterBackgroundFor(vc, display) {
      if (vc.seatMeterMode === "solid") return vc.seatMeterFrom;
      if (vc.seatMeterMode === "custom") return gradientCss(vc.seatMeterFrom, vc.seatMeterTo, spaceOf(vc.effortSpace));
      var pair = activeColorPair(vc, display);
      var custom = vc.sliderGradientFollow === false && sliderBubblesOn(vc, display);
      var mode = custom ? vc.sliderGradientMode : vc.effortMode;
      return mode === "solid" ? pair.from : gradientCss(pair.from, pair.to, spaceOf(vc.effortSpace));
    }

    /** 动效颜色：follow 为 true 时使用基础色，否则使用独立的固定色或渐变色对。 */
    function maxPairOf(vc) {
      var from = vc.sliderGradientFollow === false ? vc.sliderGradientFrom : vc.effortFrom;
      var to = vc.sliderGradientFollow === false ? vc.sliderGradientTo : vc.effortTo;
      if (vc.sliderGradientFollow === false && vc.sliderGradientMode === "solid") to = from;
      return { from: from, to: to };
    }

    /** 气泡动效原表（ZCode ComposerModelMenu.tsx 移植；固定种子错峰流动）。 */
    var EFFORT_BUBBLES = [
      { top: 4, size: 2, duration: 2.6, delay: -0.4 },
      { top: 14, size: 3, duration: 3.2, delay: -2.1 },
      { top: 8, size: 4, duration: 2.8, delay: -1.1 },
      { top: 18, size: 2, duration: 3.6, delay: -0.8 },
      { top: 3, size: 3, duration: 3, delay: -2.5 },
      { top: 12, size: 2, duration: 3.4, delay: -1.7 },
      { top: 6, size: 3, duration: 3.1, delay: -0.9 },
      { top: 17, size: 4, duration: 2.9, delay: -2.3 },
      { top: 10, size: 2, duration: 3.5, delay: -0.2 },
      { top: 2, size: 2, duration: 2.7, delay: -1.8 },
      { top: 15, size: 3, duration: 3.3, delay: -1.2 },
      { top: 7, size: 4, duration: 3.6, delay: -3.1 },
    ];

    /** 两种预设共用形状和渲染；HighSpeed 的周期/错峰取 ZCode 原公式。
     *  速度同时缩放周期和延迟，保持每颗气泡的初始相位。 */
    function bubblesFor(cfg) {
      var speed = clampBubbleSpeed(cfg && cfg.speed, 1);
      var count = clampBubbleCount(cfg && cfg.count, EFFORT_BUBBLES.length);
      var highspeed = cfg && cfg.rhythm === "highspeed";
      var out = [];
      for (var i = 0; i < count; i += 1) {
        var template = EFFORT_BUBBLES[i % EFFORT_BUBBLES.length];
        var duration = highspeed ? (8 + i % 5) / 10 : template.duration;
        var delay = highspeed ? -i * 0.137 : template.delay;
        out.push({
          top: template.top,
          size: template.size,
          duration: duration / speed,
          delay: delay / speed,
        });
      }
      return out;
    }

    function isValidHex(value) { return typeof value === "string" && /^#[0-9a-fA-F]{6}$/.test(value); }

    /** hex→RGB 的小缓存：滑杆每次渲染都按色对采样（fill 背景 + 竖条 + 文字色），
     *  同一主题下反复 parseInt 同几个串是纯浪费；键域 = 用户可配的合法 hex，天然有界。 */
    var HEX_RGB_CACHE = {};
    function hexToRgb(hex) {
      var key = String(hex);
      var hit = HEX_RGB_CACHE[key];
      if (hit) return hit;
      var v = isValidHex(hex) ? hex : "#000000";
      var rgb = [parseInt(v.slice(1, 3), 16), parseInt(v.slice(3, 5), 16), parseInt(v.slice(5, 7), 16)];
      HEX_RGB_CACHE[key] = rgb;
      return rgb;
    }

    function rgbaFrom(hex, alpha) {
      var c = hexToRgb(hex);
      return "rgb(" + c[0] + " " + c[1] + " " + c[2] + " / " + alpha + "%)";
    }

    /** 主题粒子两色（hex）→ 渲染色板：高亮 100% / 主体 76% / 辉光 38%(亮) 68%(暗)，ZCode 层级。
     *  兜底色从默认主题（HighSpeed 预设）派生——预设调色后缺键/非法值用户自动跟随，
     *  不再手抄第二份色值（30-settings 先于本模块求值，引用安全）。 */
    function particlePaletteFrom(particles) {
      var p = particles || {};
      var fallback = PRESET_THEMES[DEFAULT_THEME_ID].composer;
      // 扁平配置键（composerParticlesLight/composerParticlesDark）；曾经错读主题嵌套键 colorLight/colorDark，
      // 两个都对不上 → 恒走兜底紫，配置怎么改预览/会话都没变化。
      var light = isValidHex(p.composerParticlesLight) ? p.composerParticlesLight : fallback.particlesLight;
      var dark = isValidHex(p.composerParticlesDark) ? p.composerParticlesDark : fallback.particlesDark;
      return {
        light: { color: rgbaFrom(light, 76), highlight: rgbaFrom(light, 100), glow: rgbaFrom(light, 38) },
        dark: { color: rgbaFrom(dark, 76), highlight: rgbaFrom(dark, 100), glow: rgbaFrom(dark, 68) },
      };
    }

    /** 渐变串生成（mode："oklch"→oklch shorter hue / "oklab" / "srgb"；deg 缺省 "0deg"）。 */
    function gradientCss(from, to, mode, deg) {
      var axis = typeof deg === "string" ? deg : "0deg";
      var interp = mode === "oklab" ? axis + " in oklab" : mode === "srgb" ? axis + " in srgb" : axis + " in oklch shorter hue";
      return "linear-gradient(" + interp + ", " + from + " 0%, " + to + " 100%)";
    }

    /** 计算当前外观下的采样色；固定色和自定义色对保持原值。 */
    function visualForAppearance(vc, dark) {
      var from = dark ? vc.effortFromDark : vc.effortFrom;
      var to = dark ? vc.effortToDark : vc.effortTo;
      return Object.assign({}, vc, {
        effortFrom: from, effortTo: vc.effortMode === "solid" ? from : to,
        sliderGradientFrom: dark ? vc.sliderGradientFromDark : vc.sliderGradientFrom,
        sliderGradientTo: dark ? vc.sliderGradientToDark : vc.sliderGradientTo,
      });
    }

    /** 主题 → CSS 变量声明体（不带选择器）：会话（applyThemeVars）与详情页预览（previewVarsCss）
     *  共用的单一事实源——两处只差选择器前缀，改这里即可全局生效。
     *  亮块含全套（采样色/渐变串）；暗块只含随亮暗切换的 token；四层辉光不再经变量下发——
     *  20-styles 使用独立的描边和辉光颜色变量派生各层阴影。 */
    function themeVarDecls(vc) {
      var space = spaceOf(vc.effortSpace);
      var light = visualForAppearance(vc, false);
      var dark = visualForAppearance(vc, true);
      var maxPair = maxPairOf(light);
      var darkMaxPair = maxPairOf(dark);
      return {
        light:
          "--dts-success:" + light.effortFrom + ";" +
          "--dts-blue:" + light.effortTo + ";" +
          "--dts-base-grad:" + gradientCss(light.effortTo, light.effortFrom, space, "270deg") + ";" +
          "--dts-max-grad:" + gradientCss(maxPair.to, maxPair.from, space, "270deg") + ";" +
          "--dts-seat-border:" + vc.seatBorderLight + ";" +
          "--dts-seat-glow:" + vc.seatGlowLight + ";" +
          "--dts-composer-border:" + vc.composerBorderLight + ";" +
          "--dts-composer-glow:" + vc.composerGlowLight + ";",
        dark:
          "--dts-success:" + dark.effortFrom + ";" +
          "--dts-blue:" + dark.effortTo + ";" +
          "--dts-base-grad:" + gradientCss(dark.effortTo, dark.effortFrom, space, "270deg") + ";" +
          "--dts-max-grad:" + gradientCss(darkMaxPair.to, darkMaxPair.from, space, "270deg") + ";" +
          "--dts-seat-border:" + vc.seatBorderDark + ";" +
          "--dts-seat-glow:" + vc.seatGlowDark + ";" +
          "--dts-composer-border:" + vc.composerBorderDark + ";" +
          "--dts-composer-glow:" + vc.composerGlowDark + ";",
      };
    }

    /** 亮/暗两块变量声明的选择器包装（单一事实源）：会话挂 :root + body 暗属性；
     *  预览传自己的暗选择器（PREVIEW_DARK_SCOPE——舞台外观不跟随宿主 body），亮暗判定
     *  属性或组合方式变了只改这里（暗属性名 = HOST_DARK_ATTR，00-prologue 同源）。 */
    function scopedThemeVarsCss(decls, scope, darkSelector) {
      var hostDark = "body[" + HOST_DARK_ATTR + "]";
      var darkScope = darkSelector || (scope === ":root" ? hostDark : hostDark + " " + scope);
      return scope + "{" + decls.light + "}" + darkScope + "{" + decls.dark + "}";
    }

    /** 样式变量覆盖层：扁平配置 → CSS 变量；原地更新 textContent（HMR 教训，
     *  upsert 语义与 installStyles 共用 ensureStyleEl）。
     *  亮 :root + 暗 body[data-ds-dark-theme]；变量清单见 themeVarDecls。 */
    function applyThemeVars(vc) {
      if (typeof document === "undefined" || !document) return;
      ensureStyleEl(
        function () { return typeof document.getElementById === "function" ? document.getElementById("dts-theme-vars") : null; },
        scopedThemeVarsCss(themeVarDecls(vc), ":root"),
        function (style) { style.id = "dts-theme-vars"; },
      );
    }

    /* ══════════ 官方目录访问（每会话一个，永不抛错）═════════ */

    function createDirectoryAccess(ctx, sessionId, timers) {
      var listeners = [];
      var directory = null;
      var unsubscribe = null;
      var last = EMPTY_SNAPSHOT;
      var retryIndex = 0;
      var retryTimer = null;
      var closed = false;

      function notify() {
        var current = listeners.slice();
        for (var i = 0; i < current.length; i += 1) {
          try { current[i](); } catch (error) { /* 单个订阅者抛错不影响其它订阅者 */ }
        }
      }

      function scheduleRetry() {
        if (closed || retryTimer !== null) return;
        var delay = RETRY_DELAYS[Math.min(retryIndex, RETRY_DELAYS.length - 1)];
        retryIndex += 1;
        retryTimer = timers.set(function () {
          retryTimer = null;
          if (resolve() !== null) { notify(); return; }
          scheduleRetry();
        }, delay);
      }

      function resolve() {
        if (closed) return null;
        var fresh = null;
        try {
          fresh = ctx.modelDirectories.directoryFor(sessionId);
        } catch (error) {
          fresh = null;
        }
        if (!fresh || !fresh.store || typeof fresh.store.getSnapshot !== "function") fresh = null;
        if (fresh === directory) return directory;
        if (unsubscribe !== null) {
          try { unsubscribe(); } catch (error) { /* 退订失败不影响新订阅 */ }
          unsubscribe = null;
        }
        directory = fresh;
        if (directory !== null) {
          retryIndex = 0;
          try {
            unsubscribe = typeof directory.store.subscribe === "function" ? directory.store.subscribe(notify) : null;
          } catch (error) {
            unsubscribe = null;
          }
          kickLoad();
        }
        return directory;
      }

      function kickLoad() {
        if (closed || directory === null || typeof directory.load !== "function") return;
        var target = directory;
        try {
          Promise.resolve(target.load()).catch(function () { /* 失败由 store 自身快照呈现 */ });
        } catch (error) { /* load 同步抛：交给 store 状态 */ }
      }

      return {
        activate: function () { closed = false; },
        getSnapshot: function () {
          if (closed) return EMPTY_SNAPSHOT;
          // 渲染期读取不得启动订阅、load 或定时器；首次解析由 subscribe 在提交后完成。
          if (directory !== null) {
            try {
              var value = directory.store.getSnapshot();
              if (value && typeof value === "object") last = value;
            } catch (error) {
              /* 保留上一次快照，绝不把渲染打崩 */
            }
          }
          return last;
        },
        subscribe: function (listener) {
          if (closed) return function () {};
          listeners.push(listener);
          if (directory === null) {
            resolve();
            if (directory === null) scheduleRetry();
          }
          return function () {
            var at = listeners.indexOf(listener);
            if (at >= 0) listeners.splice(at, 1);
          };
        },
        directory: function () {
          return resolve();   // resolve() 为 null 时 directory 必已为 null（closed 或未就绪）
        },
        dispose: function () {
          closed = true;
          listeners.length = 0;
          if (retryTimer !== null) {
            try { timers.clear(retryTimer); } catch (error) { /* 忽略 */ }
            retryTimer = null;
          }
          if (unsubscribe !== null) {
            try { unsubscribe(); } catch (error) { /* 忽略 */ }
            unsubscribe = null;
          }
          directory = null;
        },
      };
    }

    /* 会话内提交管道：超时、迟到结果、卸载与模型切换互不干扰。 */

    /** 失败文案收口（Error.message / 字符串 / 通用回退）：提交超时与 reject 路径共用。
     *  定义在提交层（本模块）——只依赖 10-i18n 的 t()，不再反向依赖后置的组件层。 */
    function errorTextOf(error) {
      if (error && typeof error.message === "string" && error.message.length > 0) return error.message;
      if (typeof error === "string" && error.length > 0) return error;
      return t("档位切换失败");
    }

    function createCommitController(access, timers, update) {
      var current = null;
      var closed = false;
      var modelKey = null;
      var unsubscribe = null;
      var onModelChange = null;

      /** 目录通知即同步模型身份：换模型 = 作废在飞请求（取消超时、释放禁用、清乐观态）。
       *  目录瞬时为空（key = null）时保留当前模型身份，不当切换处理。 */
      function syncModel() {
        if (closed || !access) return;
        var next = modelKeyOf(access.getSnapshot());
        if (next === null) return;
        var changed = modelKey !== null && modelKey !== next;
        modelKey = next;
        if (changed) {
          cancel();
          if (onModelChange) onModelChange();
          update({ optimistic: null, busy: false, error: null });
        }
      }

      function cancel() {
        if (current && current.timer !== null) timers.clear(current.timer);
        current = null;
      }
      function send(level) {
        if (closed || !access || !level || typeof level.id !== "string" || !level.id) return;
        syncModel();
        var snapshot = access.getSnapshot();
        if (modelKeyOf(snapshot) === null) {
          update({ error: t("模型目录尚未就绪，无法写入档位") });
          return;
        }
        var directory = access.directory();
        if (!directory || typeof directory.select !== "function") {
          update({ error: t("模型目录不可用，档位未写入") });
          return;
        }
        // 解析目录可能遇到会话重新绑定，不能把旧模型的操作写入新模型。
        var latest = access.getSnapshot();
        if (modelKeyOf(latest) !== modelKeyOf(snapshot)) { syncModel(); return; }
        if (current && current.inFlight) { current.queued = level; return; }
        // 其他入口正在切换模型时与官方菜单一样等待结果。
        if (latest.pending != null) return;
        if (current && !current.acked && current.id === level.id) return;
        if ((!current || current.acked) && effectiveEffortId(latest) === level.id) return;
        var selected = latest.current;
        cancel();
        var request = { id: level.id, inFlight: true, acked: false, queued: null, timer: null };
        current = request;
        update({ optimistic: { id: level.id }, error: null, busy: true });
        request.timer = timers.set(function () {
          // syncModel 可能取消在飞请求（换模型）或关闭管道，其后必须重验存活
          syncModel();
          if (closed || current !== request) return;
          current = null;
          update({ optimistic: null, busy: false,
            error: request.acked ? null : t("档位切换超时，宿主未回报结果（已回滚显示）") });
        }, COMMIT_DEADLINE_MS);
        var selection = { provider: selected.provider, model: selected.model, reasoningEffort: level.id };
        var result;
        try { result = directory.select(selection); } catch (error) { result = Promise.reject(error); }
        Promise.resolve(result).then(function (outcome) {
          syncModel();
          if (closed || current !== request) return;
          if (outcome && outcome.ok === false) {
            cancel();
            update({ optimistic: null, busy: false, error: errorTextOf(outcome.error) });
            return;
          }
          request.inFlight = false;
          update({ busy: false });
          var queued = request.queued;
          request.queued = null;
          if (queued && queued.id !== request.id) send(queued);
          else if (request.acked) cancel();
        }, function (error) {
          syncModel();
          if (closed || current !== request) return;
          cancel();
          update({ optimistic: null, busy: false, error: errorTextOf(error) });
        });
      }

      // 在 React effect 中启动订阅；构造期间没有订阅或定时器。
      return {
        start: function (modelChanged) {
          closed = false;
          onModelChange = typeof modelChanged === "function" ? modelChanged : null;
          if (unsubscribe === null && access && typeof access.subscribe === "function") {
            unsubscribe = access.subscribe(syncModel);
          }
          syncModel();
        },
        send: send,
        acknowledge: function (id) {
          if (closed || !current) return;
          syncModel();
          if (!current || current.id !== id) return;
          current.acked = true;
          update({ optimistic: null });
          if (!current.inFlight) cancel();
        },
        dispose: function () {
          closed = true;
          onModelChange = null;
          cancel();
          if (unsubscribe !== null) {
            try { unsubscribe(); } catch (error) { /* 退订失败不挡销毁 */ }
            unsubscribe = null;
          }
        },
      };
    }
    /* ════════ 官方菜单那一行的 DOM 桥（只动那一行；fail-open；共存让位）════════ */

    /** 「元素还在文档里」的统一谓词：isConnected 优先（穿 shadow DOM），
     *  无 isConnected 的环境（测试桩）回退 documentElement.contains。 */
    function stillInDoc(doc, el) {
      if (!el) return false;
      if (el.isConnected !== undefined) return el.isConnected === true;
      try { return !!(doc && doc.documentElement && doc.documentElement.contains(el)); } catch (error) { return false; }
    }

    /** 档位名空白归一（官方渲染可能在名里加空格，按归一后文字认）。 */
    function compactText(value) {
      return typeof value === "string" ? value.replace(/\s+/g, "") : "";
    }

    /** 档位名表 → 去空去重的归一化名单（认席位/行里的档位文字共用）。 */
    function normalizedNames(list) {
      var out = [];
      if (!Array.isArray(list)) return out;
      for (var i = 0; i < list.length; i += 1) {
        var name = compactText(list[i]);
        if (name !== "" && out.indexOf(name) < 0) out.push(name);
      }
      return out;
    }

    function firstSpanText(row) {
      try {
        var spans = row.querySelectorAll("span");
        for (var i = 0; i < spans.length; i += 1) {
          var text = spans[i].textContent;
          if (typeof text === "string" && text.length > 0) return text;
        }
      } catch (error) { /* 认不出就算了 */ }
      return "";
    }

    /** 收起态模型席按钮里「档位名」那段文字：按文字认（官方用哈希 class）。 */
    function findSeatEffort(doc, composer, expectedLabels) {
      if (!doc || !composer || typeof composer.querySelectorAll !== "function") return null;
      var wanted = normalizedNames(expectedLabels);
      if (wanted.length === 0) return null;
      try {
        // 只扫 composer 子树（比全文档再 contains 过滤小几个数量级）
        var seats = composer.querySelectorAll('button[aria-haspopup="menu"]');
        for (var i = 0; i < seats.length; i += 1) {
          var spans = seats[i].querySelectorAll("span");
          for (var j = 0; j < spans.length; j += 1) {
            if (wanted.indexOf(compactText(spans[j].textContent)) >= 0) return spans[j];
          }
        }
      } catch (error) {
        return null;
      }
      return null;
    }

    /** 行锚点失联告警：菜单开着、行却一条都认不出时提醒一次（每个菜单元素一次，
     *  重扫不刷屏）。锚点文案表过期会让滑杆静默让行——没有这条，排查无从下手。 */
    var warnedRowMenus = typeof WeakSet === "function" ? new WeakSet() : null;
    function warnRowAnchorLost(menu, seenLabels) {
      if (warnedRowMenus !== null) {
        if (warnedRowMenus.has(menu)) return;
        try { warnedRowMenus.add(menu); } catch (error) { return; }
      }
      try {
        console.warn(
          "[" + PACKAGE_ID + "] 菜单已展开但没认出「推理等级」行（锚点文案表可能过期，滑杆不注入）。" +
            "菜单现有行文案：" + (seenLabels || "—") +
            "。若菜单确有档位行，请反馈以上文案以便更新 EFFORT_ROW_LABELS。"
        );
      } catch (error) { /* 控制台不可用就算了 */ }
    }

    /** 在自己所属的 composer 里找「打开的那颗席」对应的菜单，再找推理等级那一行。
     *  菜单里有行却一条不认识 → warnRowAnchorLost 提醒一次（绝不静默）。
     *  knownSeat = 桥缓存的席按钮（syncSeatMeter 建立时捕获）：命中时以一次
     *  getAttribute 判定菜单开关，免去 composer 全子树查询（菜单关闭的稳态下
     *  MO 每帧都进这里，全子树遍历是纯常驻开销）。 */
    /** 行标签的预归一表：compactText 是本模块的函数声明（提升可用），表在模块求值期
     *  算一次——行重建期（菜单刚开/官方换节点/失联重试）不再对每个 menuitem × 10 个
     *  标签现场跑正则归一，内层只剩比较。 */
    var EFFORT_ROW_LABELS_COMPACT = EFFORT_ROW_LABELS.map(compactText);

    function findEffortRow(doc, composer, knownSeat) {
      if (!doc || !composer || typeof composer.querySelectorAll !== "function") return null;
      var seat;
      if (knownSeat) {
        if (knownSeat.getAttribute("aria-expanded") !== "true") return null;
        seat = knownSeat;
      } else {
        // 子树查询的第一个展开席就是本会话的席（全文档查再 contains 过滤等价但慢）
        seat = composer.querySelector('button[aria-haspopup="menu"][aria-expanded="true"]');
      }
      if (seat === null) return null;

      var menuId = typeof seat.getAttribute === "function" ? seat.getAttribute("aria-controls") : null;
      var menu = menuId && typeof doc.getElementById === "function" ? doc.getElementById(menuId) : null;
      if (!menu) return null;

      var items = menu.querySelectorAll('button[role="menuitem"]');
      var seen = [];
      for (var j = 0; j < items.length; j += 1) {
        var raw = firstSpanText(items[j]).trim();
        // 行标签比较与席位/行值匹配（compactText）同一归一策略：多词语种标签里
        // 出现双空格/NBSP 也不失联（fail-open 锚点是全插件最不能静默让位的一环）。
        var label = compactText(raw);
        if (raw !== "" && seen.length < 8) seen.push(raw);
        if (label !== "" && EFFORT_ROW_LABELS_COMPACT.indexOf(label) >= 0) return items[j];
      }
      if (seen.length > 0) warnRowAnchorLost(menu, seen.join(" / "));
      return null;
    }

    /**
     * **共存守卫**：目标行里若已有别的滑条（别家 effort 滑杆的 `.sse-inline` /
     * `.ces-inline` / `.zshs-inline` 类名、或任何不属于本插件的 slider 轨道）→ 本插件让位。
     * 用复合选择器一次识别插件容器和滑杆，避免多次遍历目标行。
     */
    function foreignSliderIn(row) {
      try {
        var candidates = row.querySelectorAll(".ces-inline, .sse-inline, .zshs-inline, [role=\"slider\"], input[type=\"range\"]");
        for (var i = 0; i < candidates.length; i += 1) {
          var el = candidates[i];
          var cls = typeof el.className === "string" ? el.className : "";
          if (cls.indexOf("ces-inline") >= 0 || cls.indexOf("sse-inline") >= 0 || cls.indexOf("zshs-inline") >= 0) return true;
          if (!el.closest || !el.closest(".dts-inline")) return true;
        }
      } catch (error) { /* 认不出就不拦 */ }
      return false;
    }

    /** 本插件挂进行的容器类名。 */
    var INLINE_CLASS = "dts-inline";

    /** 席位 Think 竖条的 DOM 契约：桥（会话，innerHTML 直挂）与详情页预览（JSX）同一份
     *  类名/结构；20-styles 的选择器与测试桩的匹配串是同一契约的消费面——改结构四处联动，
     *  改类名先改这里。 */
    var SEAT_CLASS = "dts-seat";
    var SEAT_METER_CLASS = "dts-seat__meter";
    var SEAT_METER_FILL_CLASS = "dts-seat__meterFill";
    var SEAT_METER_HTML =
      '<span class="' + SEAT_METER_CLASS + '" aria-hidden="true"><span class="' + SEAT_METER_FILL_CLASS + '"></span></span>';

    /**
     * 监听文档，把滑杆容器挂进官方那一行。
     * @param options.anchor   () => 本会话在 composer 里的锚点元素
     * @param options.active   () => boolean（没档位或开关关闭就不注入）
     * @param options.onChange (host | null) => void
     * @param options.seatLabels () => string[]，全部已知档位名（席上找文字用）
     * @param options.onComposerChange (element | null) => void（宿主变化时迁移粒子）
     */
    function createMenuBridge(options) {
      var doc = options.doc;
      var win = options.win;
      var anchor = options.anchor;
      var active = options.active;
      var onChange = options.onChange;
      var seatLabels = options.seatLabels;
      var onComposerChange = options.onComposerChange;
      if (!doc || typeof doc.createElement !== "function") return null;

      var current = null;
      var seatMeter = null;   // 模型选框里的 Think 样式容器（竖条 + 文字/描边宿主引用）
      var seatBtn = null;     // 席按钮缓存（findEffortRow 的快路径；失联即回子树查询）
      var lastSeatData = null;
      var lastComposer = null;
      var lastComposerAmbience = null;
      var draftTexts = { row: null, seat: null };
      var menuTextColor = "";
      var menuTextRecord = null;
      var composerFlagHosts = {}; // data 属性 → 上次挂过的 composer 壳（换壳时摘旧挂新）
      var observer = null;
      var timer = null;
      var disposed = false;

      /** 改单一文本子节点时原位写入；childList observer 不会被会话预览自身触发。 */
      function assignDraftText(el, text) {
        var textNode = el && el.firstChild;
        if (textNode && textNode === el.lastChild && textNode.nodeType === 3) textNode.nodeValue = text;
        else el.textContent = text;
      }

      /** 本会话的 composer 容器：从锚点向上找官方标记。 */
      function composerOf() {
        var node = anchor();
        if (!node) return null;
        var el = node;
        while (el && el.nodeType === 1) {
          if (typeof el.getAttribute === "function" && el.getAttribute("data-composer-card") !== null) return el;
          el = el.parentNode;
        }
        return null;
      }

      /** 临时预览只覆盖已识别的文字；恢复时尊重宿主期间写入的新值。 */
      function restoreDraftText(key) {
        var record = draftTexts[key];
        if (record === null) return;
        try {
          if (record.el.textContent === record.written) assignDraftText(record.el, record.original);
        } catch (error) { /* 宿主可能已移除元素 */ }
        draftTexts[key] = null;
      }
      function clearDraftText() {
        restoreDraftText("row");
        restoreDraftText("seat");
      }
      /** 宿主已确认拖动档位：保留当前文字，放弃旧值快照，避免提交回报前闪回旧档。 */
      function acceptDraftText() {
        draftTexts.row = null;
        draftTexts.seat = null;
      }
      function rowValue(row) {
        if (!row || !row.children) return null;
        var names = normalizedNames(typeof seatLabels === "function" ? seatLabels() : []);
        var children = row.children;
        var seenLabel = false;
        for (var i = 0; i < children.length; i += 1) {
          var child = children[i];
          if (!child || String(child.tagName || "").toUpperCase() !== "SPAN") continue;
          if (!seenLabel) { seenLabel = true; continue; }
          if (names.indexOf(compactText(child.textContent)) >= 0) return child;
        }
        return null;
      }
      function draftRowValue() { return rowValue(current && current.row); }
      function restoreMenuTextColor() {
        if (menuTextRecord === null) return;
        var record = menuTextRecord;
        if (record.el.style && record.el.style.color === record.written) record.el.style.color = record.original;
        menuTextRecord = null;
      }
      function syncMenuTextColor(row) {
        var el = menuTextColor ? rowValue(row) : null;
        if (menuTextRecord && menuTextRecord.el !== el) restoreMenuTextColor();
        if (!el || !el.style) return;
        if (menuTextRecord === null) menuTextRecord = { el: el, original: el.style.color || "", written: null, requested: null };
        else if (el.style.color !== menuTextRecord.written) menuTextRecord.original = el.style.color || "";
        // CSSOM 会把 #RRGGBB 读回 rgb(...)，按写入后的规范值比较避免每次扫描都重写。
        if (menuTextRecord.requested !== menuTextColor || el.style.color !== menuTextRecord.written) {
          el.style.color = menuTextColor;
          menuTextRecord.written = el.style.color;
          menuTextRecord.requested = menuTextColor;
        }
      }
      function writeDraftText(key, el, text) {
        var record = draftTexts[key];
        if (record && record.el !== el) { restoreDraftText(key); record = null; }
        if (!el || typeof el.textContent !== "string") return;
        if (record === null) {
          record = { el: el, original: el.textContent, written: null };
          draftTexts[key] = record;
        } else if (el.textContent !== record.written) {
          record.original = el.textContent;
        }
        if (el.textContent !== text) assignDraftText(el, text);
        record.written = text;
      }
      /** 同一份拖动草稿同步写菜单行与收起态模型按钮的档位文字。 */
      function setDraftText(text) {
        if (disposed || typeof text !== "string" || text === "") return;
        try {
          writeDraftText("row", draftRowValue(), text);
          syncSeatLabel(text, composerOf());
        } catch (error) { /* 找不到文字就保留官方显示 */ }
      }
      /** 席位档位名的草稿预览/还原：优先用已挂竖条的 textEl（免重扫），
       *  竖条没挂（开关全关）才退回全子树查找。空值 = 还原官方文字。
       *  composer 由调用方传入（scan/setSeatThink 已算过，免重走祖先链）。 */
      function syncSeatLabel(override, composer) {
        if (disposed) return;
        if (typeof override === "string" && override !== "") {
          var el = seatMeter !== null && seatMeter.textEl ? seatMeter.textEl : findSeatEffort(doc, composer, seatLabels());
          if (el !== null) writeDraftText("seat", el, override);
        } else {
          restoreDraftText("seat");
        }
      }

      /** 席位两通道（竖条容器 + 档位名文字）的统一下发：scan 重建路径与
       *  setSeatThink 直发路径共用——给席位再加同步步骤时只改这里，两条路径不再各自记。 */
      function applySeatData(data, composer) {
        try { syncSeatMeter(data, composer); } catch (seatError) { /* fail-open */ }
        // 拖动草稿比 React effect / MutationObserver 的上次快照新；迟到的旧数据不得闪回席位文字。
        var draft = draftTexts.row !== null ? draftTexts.row : draftTexts.seat;
        var labelOverride = draft !== null ? draft.written : data && data.labelOverride;
        try { syncSeatLabel(labelOverride, composer); } catch (seatError) { /* fail-open */ }
      }

      function detach() {
        clearDraftText();
        if (current === null) return;
        var row = current.row;
        var container = current.container;
        try {
          if (container && container.parentNode) container.parentNode.removeChild(container);
        } catch (error) { /* 行可能已被官方卸载 */ }
        try {
          var previous = current.previous;
          if (row && row.style) {
            if (row.style.height === "auto") row.style.height = previous.height;
            if (row.style.flexWrap === "wrap") row.style.flexWrap = previous.flexWrap;
            if (row.style.paddingTop === ROW_PADDING_BLOCK) row.style.paddingTop = previous.paddingTop;
            if (row.style.paddingBottom === ROW_PADDING_BLOCK) row.style.paddingBottom = previous.paddingBottom;
          }
        } catch (error) { /* 还原失败不影响官方菜单自身 */ }
        current = null;
        onChange(null);
      }

      /** 模型选框 Think 样式：能量竖条 + 档位名颜色同步 + 描边/辉光。data=null → 全部还原。
       *  composer 可由调用方传入（scan 已算过，避免同一批次双走祖先链）。 */
      var SEAT_GLOW_ATTR = "data-dts-seat";
      var SEAT_GLOW2_ATTR = "data-dts-seat-glow";

      /** 下发字段的统一防护：值没变不写（scan 每帧重进，免付 CSSOM 解析与 attribute 失效检查）。 */
      function setStyleIfChanged(style, prop, value) {
        if (style[prop] !== value) style[prop] = value;
      }
      function setAttrIfChanged(el, attr, on) {
        if (on) { if (el.getAttribute(attr) !== "1") el.setAttribute(attr, "1"); }
        else if (el.getAttribute(attr) !== null) el.removeAttribute(attr);
      }

      function restoreSeatColor() {
        if (!seatMeter || !seatMeter.colorRecord) return;
        var record = seatMeter.colorRecord;
        if (seatMeter.textEl.style.color === record.written) seatMeter.textEl.style.color = record.original;
        seatMeter.colorRecord = null;
      }

      function releaseSeatMeter() {
        if (seatMeter === null) return;
        try {
          if (seatMeter.button) {
            seatMeter.button.removeAttribute(SEAT_GLOW_ATTR);
            seatMeter.button.removeAttribute(SEAT_GLOW2_ATTR);
          }
          restoreSeatColor();
          if (seatMeter.el && seatMeter.el.parentNode) seatMeter.el.parentNode.removeChild(seatMeter.el);
        } catch (error) { /* 元素可能已被官方卸载 */ }
        seatMeter = null;
        seatBtn = null;
      }

      function syncSeatMeter(data, composer) {
        if (disposed) return;
        if (composer === null || !data || data.visible !== true) {
          releaseSeatMeter();
          return;
        }
        // 官方重渲染会换节点：我们的容器/宿主不在文档里就整个重建
        if (seatMeter !== null && (!stillInDoc(doc, seatMeter.el) || !stillInDoc(doc, seatMeter.textEl) ||
          seatMeter.el.parentNode !== seatMeter.textEl.parentNode ||
          (typeof composer.contains === "function" && !composer.contains(seatMeter.el)))) {
          releaseSeatMeter();
        }
        if (seatMeter === null) {
          var wanted = typeof seatLabels === "function" ? seatLabels() : null;
          var textEl = findSeatEffort(doc, composer, wanted);
          if (textEl === null || !textEl.parentNode) return;
          var button = textEl.closest ? textEl.closest("button") : null;
          var el = doc.createElement("span");
          el.className = SEAT_CLASS;
          el.setAttribute("data-dts-part", "seat-think");
          el.innerHTML = SEAT_METER_HTML;
          try {
            // 竖条放在档位名左边（ZCode：indicator 在模型名旁）
            textEl.parentNode.insertBefore(el, textEl);
            seatMeter = {
              el: el,
              textEl: textEl,
              button: button,
            };
            seatBtn = button;   // 席按钮缓存：findEffortRow 的快路径用
          } catch (error) {
            return;
          }
        }
        // innerHTML 在桩件 DOM 里不解析 → lastChild 可能不存在，别让高度更新打断后面的样式
        var meterEl = seatMeter.el.lastChild;
        var fill = meterEl && meterEl.firstChild ? meterEl.firstChild : null;
        // 竖条与文字换色互相独立：只开文字换色时竖条整体隐藏（元素保留，切回开关零重建）
        if (seatMeter.el.style) {
          setStyleIfChanged(seatMeter.el.style, "display", data.meter === false ? "none" : "");
        }
        if (fill && fill.style) {
          // data-on：有值时最小高度兜底（20-styles 的 meterFill[data-on='1']），判定与
          // 预览同源（seatVisualModel.on）——会话与预览不再一边有一边没有。
          setAttrIfChanged(fill, "data-on", data.on === true);
          // 高度/颜色都走「值没变不写」（scan 每帧重进，免付 CSSOM 解析）
          setStyleIfChanged(fill.style, "height", clampNumber(data.pct, 0, 100) + "%");
          // 颜色 = 颜色区间在当前档位的采样色（随拖动实时变）
          setStyleIfChanged(fill.style, "background", typeof data.color === "string" ? data.color : "");
        }
        if (seatMeter.textEl.style) {
          var textStyle = seatMeter.textEl.style;
          var color = typeof data.textColor === "string" ? data.textColor : "";
          if (color === "") restoreSeatColor();
          else {
            var record = seatMeter.colorRecord;
            if (!record) record = seatMeter.colorRecord = { original: textStyle.color || "", written: null, requested: null };
            else if (textStyle.color !== record.written) record.original = textStyle.color || "";
            if (record.requested !== color || textStyle.color !== record.written) {
              textStyle.color = color;
              record.written = textStyle.color;
              record.requested = color;
            }
          }
        }
        // 描边/辉光挂在模型选框按钮上（两件事两个属性，样式全在 CSS）
        if (seatMeter.button) {
          setAttrIfChanged(seatMeter.button, SEAT_GLOW_ATTR, data.border === true);
          setAttrIfChanged(seatMeter.button, SEAT_GLOW2_ATTR, data.glow === true);
        }
      }

      function scan() {
        if (disposed) return;
        try {
          var composer = composerOf();
          if (composer !== lastComposer) {
            lastComposer = composer;
            if (lastComposerAmbience !== null) applyComposerAmbience(lastComposerAmbience);
            if (typeof onComposerChange === "function") onComposerChange(composer);
          }
          if (composer === null) { detach(); restoreMenuTextColor(); releaseSeatMeter(); return; }
          // 菜单没开/没档位只影响滑杆行；模型选框的 Think 样式在收起态也要活着，
          // 只按组件给的 lastSeatData 重新同步（官方重渲染换节点时在这里重建，
          // 席位档位名的草稿预览也随重建的 textEl 重新落上）。
          applySeatData(lastSeatData, composer);
          if (active() !== true) {
            detach();
            syncMenuTextColor(menuTextColor ? findEffortRow(doc, composer, seatBtn !== null && seatBtn.isConnected === true ? seatBtn : null) : null);
            return;
          }

          // 稳态快路径：容器已挂、行仍在文档里且未换节点（官方重渲染换节点后旧行
          // 脱离文档）、无外来滑条进驻 → 跳过 findEffortRow 的子树扫描。
          // 全 body MutationObserver 在宿主流式渲染期间每帧都进这里，省下的是常驻开销。
          if (
            current !== null &&
            stillInDoc(doc, current.row) &&
            current.row.contains(current.container) &&
            !foreignSliderIn(current.row)
          ) { syncMenuTextColor(current.row); return; }

          var row = findEffortRow(doc, composer, seatBtn !== null && seatBtn.isConnected === true ? seatBtn : null);
          if (row === null) { detach(); restoreMenuTextColor(); return; }
          if (foreignSliderIn(row)) { detach(); restoreMenuTextColor(); return; }
          // 复挂同一行只可能经上面的稳态快路径（findEffortRow 只会返回文档树内的行，
          // 旧行若还在文档里且未换外来滑条，快路径早已 return）——这里直接 detach 重挂。
          detach();

          var previous = {
            height: row.style.height || "",
            flexWrap: row.style.flexWrap || "",
            paddingTop: row.style.paddingTop || "",
            paddingBottom: row.style.paddingBottom || "",
          };
          row.style.height = "auto";
          row.style.flexWrap = "wrap";
          row.style.paddingTop = ROW_PADDING_BLOCK;
          row.style.paddingBottom = ROW_PADDING_BLOCK;

          var container = doc.createElement("div");
          container.className = INLINE_CLASS;
          container.setAttribute("data-dts-part", "host");
          row.appendChild(container);

          current = { row: row, container: container, previous: previous };
          syncMenuTextColor(row);
          onChange(current);
          // 不派发 resize：官方菜单在 resize 上有 dismiss 监听，会让菜单刚开就关。
        } catch (error) {
          try { detach(); } catch (inner) { /* 兜到底 */ }
        }
      }

      function start() {
        scan();
        var MO = win && (win.MutationObserver || (typeof MutationObserver === "function" ? MutationObserver : null));
        if (typeof MO === "function") {
          try {
            var scanPending = false;
            observer = new MO(function () {
              if (scanPending) return;
              scanPending = true;
              (typeof win.requestAnimationFrame === "function" ? win.requestAnimationFrame : function (cb) { setTimeout(cb, 16); })(function () {
                scanPending = false;
                if (!disposed) scan();
              });
            });
            observer.observe(doc.body || doc.documentElement, { childList: true, subtree: true });
            return;
          } catch (error) {
            observer = null;
          }
        }
        if (win && typeof win.setInterval === "function") timer = win.setInterval(scan, 400);
      }

      /** 输入框氛围的统一机制：给 composer 壳挂/摘一个布尔 data 属性（样式全在 CSS）。
       *  描边（data-dts-backdrop）与辉光（data-dts-glow）是两个独立开关、同一套挂摘逻辑，
       *  对外收成 setComposerAmbience 一个数据对象式入口：新增第三个氛围标记 =
       *  加一个字段，不加方法不加调用点。 */
      function setComposerFlag(attr, on) {
        var composer = composerOf();
        var previous = composerFlagHosts[attr];
        if (previous !== undefined && previous !== composer) {
          try { previous.removeAttribute(attr); } catch (error) { /* 忽略 */ }
        }
        if (composer === null) { delete composerFlagHosts[attr]; return; }
        composerFlagHosts[attr] = composer;
        try {
          setAttrIfChanged(composer, attr, on === true);
        } catch (error) { /* 忽略 */ }
      }

      function applyComposerAmbience(flags) {
        setComposerFlag("data-dts-backdrop", flags.backdrop === true);
        setComposerFlag("data-dts-glow", flags.glow === true);
      }

      return {
        scan: scan,
        start: start,
        setDraftText: setDraftText,
        clearDraftText: clearDraftText,
        acceptDraftText: acceptDraftText,
        setMenuTextColor: function (color) {
          menuTextColor = typeof color === "string" ? color : "";
          if (current !== null) syncMenuTextColor(current.row);
          else if (menuTextColor === "") restoreMenuTextColor();
          else scan();
        },
        setSeatThink: function (data) {
          lastSeatData = data;
          applySeatData(data, composerOf());
        },
        setComposerAmbience: function (data) {
          lastComposerAmbience = data || {};
          applyComposerAmbience(lastComposerAmbience);
        },
        composerRect: function () {
          // 复用 scan 已解析的 composer（粒子帧循环 30fps 进这里，别每帧重走祖先链）；
          // null（尚未扫到）才现走一次 composerOf。
          var composer = lastComposer !== null ? lastComposer : composerOf();
          if (!composer || typeof composer.getBoundingClientRect !== "function") return null;
          try {
            var rect = composer.getBoundingClientRect();
            return (rect && rect.width > 0) ? rect : null;
          } catch (error) {
            return null;
          }
        },
        dispose: function () {
          disposed = true;
          restoreMenuTextColor();
          if (observer !== null) {
            try { observer.disconnect(); } catch (error) { /* 忽略 */ }
            observer = null;
          }
          if (timer !== null) {
            try { win.clearInterval(timer); } catch (error) { /* 忽略 */ }
            timer = null;
          }
          releaseSeatMeter();
          for (var attr in composerFlagHosts) {
            try { composerFlagHosts[attr].removeAttribute(attr); } catch (error) { /* 忽略 */ }
          }
          composerFlagHosts = {};
          detach();
        },
      };
    }

    /* ════════ HS 漂浮粒子（floating-particles.tsx 原样移植）════════
       96 颗、半径 1px（仅 7 颗高亮 1.5px + 7px 辉光）、sin-hash 固定种子、
       五关键点分段轨迹（升浮 72–136px + 横漂 ±18px + 摆动 ±8px）、
       不透明度/缩放都走同一套通道插值；辉光离屏 sprite 只画一次。 */

    var PARTICLE_FRAME_INTERVAL_MS = 1000 / 30;
    // PARTICLE_FADE_MS（444ms）定义在 00-prologue：与 20-styles 的 .dts-canvas--particles
    // 过渡时长同一常量（CSS 拼接引用），改一处亮暗两侧同步。
    var PARTICLE_TEAR_MS = PARTICLE_FADE_MS + 16;   // 淡出完 + 一拍余量，之后才拆画布/释放宿主
    var PARTICLE_COUNT = 96;
    var PARTICLE_SPRITE_SIZE = 24;
    var PARTICLE_RADIUS = 1;
    var HIGHLIGHT_PARTICLE_RADIUS = 1.5;
    var HIGHLIGHT_PARTICLE_BLUR = 7;
    /** 高亮 index 按 seeded startLeft 选取（ZCode 原表），亮点横向覆盖约 8%–92%。 */
    var HIGHLIGHT_PARTICLE_INDICES = [1, 22, 42, 56, 57, 74, 90];

    /** ZCode seededUnit：sin-hash，同 index 同 salt 恒定（重渲染不重新随机）。 */
    function seededUnit(index, salt) {
      var value = Math.sin((index + 1) * 12.9898 + salt * 78.233) * 43758.5453;
      return value - Math.floor(value);
    }

    var PARTICLES = Array.from({ length: PARTICLE_COUNT }, function (_, index) {
      var highlight = HIGHLIGHT_PARTICLE_INDICES.indexOf(index) >= 0;
      var rise = 72 + seededUnit(index, 3) * 64;
      var drift = seededUnit(index, 4) * 36 - 18;
      var sway = seededUnit(index, 5) * 16 - 8;
      var opacity = highlight ? 0.82 + seededUnit(index, 6) * 0.16 : 0.4 + seededUnit(index, 6) * 0.32;
      return {
        startTop: 94 + seededUnit(index, 1) * 6,
        startLeft: seededUnit(index, 2) * 100,
        cycleDuration: 6.4 + seededUnit(index, 7) * 4.8,
        phaseOffset: seededUnit(index, 8) * 2.6,
        highlight: highlight,
        // 五关键点通道值在构造期一次算好（帧循环零分配，30fps × 96 颗不再造短命数组）
        xKeys: [0, sway * 0.35, -sway * 0.25, drift * 0.65 + sway * 0.2, drift],
        yKeys: [0, -rise * 0.38, -rise * 0.64, -rise * 0.82, -rise],
        opacityKeys: [0, opacity, opacity * 0.92, opacity * 0.7, 0],
      };
    });

    /** 缩放通道（全局常量，与每颗粒子无关）。 */
    var PARTICLE_SCALE_KEYS = [0.55, 1.1, 1, 0.8, 0.4];

    function lerpNumber(from, to, progress) { return from + (to - from) * progress; }

    var PARTICLE_CHANNEL_TIMES = [0, 0.12, 0.38, 0.7, 1];

    /** 五关键点通道插值（ZCode interpolateParticleChannel 原样）。
     *  通道表与各 values 数组恒长 5（构建期固定），索引无需兜底。 */
    function interpolateParticleChannel(progress, values) {
      var nextIndex = -1;
      for (var i = 0; i < PARTICLE_CHANNEL_TIMES.length; i += 1) {
        if (PARTICLE_CHANNEL_TIMES[i] > progress) { nextIndex = i; break; }
      }
      var segment = clampNumber(nextIndex - 1, 0, PARTICLE_CHANNEL_TIMES.length - 2);
      var start = PARTICLE_CHANNEL_TIMES[segment];
      var end = PARTICLE_CHANNEL_TIMES[segment + 1];
      return lerpNumber(
        values[segment],
        values[segment + 1],
        (progress - start) / Math.max(end - start, Number.EPSILON),
      );
    }

    /** 辉光离屏 sprite 只画一次（ZCode：shadowBlur 逐帧软件栅格化太贵）。 */
    function createParticleSprite(doc, color, glowColor, highlight, pixelRatio) {
      var sprite = doc.createElement("canvas");
      sprite.width = Math.ceil(PARTICLE_SPRITE_SIZE * pixelRatio);
      sprite.height = Math.ceil(PARTICLE_SPRITE_SIZE * pixelRatio);
      var ctx = sprite.getContext("2d", { alpha: true });
      if (!ctx) return sprite;
      ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      ctx.fillStyle = color;
      if (highlight) {
        ctx.shadowBlur = HIGHLIGHT_PARTICLE_BLUR;
        ctx.shadowColor = glowColor ?? "transparent";
      }
      ctx.beginPath();
      ctx.arc(
        PARTICLE_SPRITE_SIZE / 2,
        PARTICLE_SPRITE_SIZE / 2,
        highlight ? HIGHLIGHT_PARTICLE_RADIUS : PARTICLE_RADIUS,
        0,
        Math.PI * 2,
      );
      ctx.fill();
      return sprite;
    }

    // 同一宿主可能同时存在淡出旧画布与新画布；最后一层退出后才恢复原样式。
    // 计数挂在宿主元素上（而非本模块闭包）：产物被双份加载时两副本共享同一 DOM 宿主，
    // 闭包计数无法协调不同工厂，可能提前恢复对方仍在使用的隔离样式。
    function acquireParticleHost(host) {
      var entry = host.__dtsParticleHosts;
      if (!entry) {
        entry = { count: 0, isolation: host.style.isolation || "" };
        host.__dtsParticleHosts = entry;
      }
      entry.count += 1;
      host.style.isolation = "isolate";
      return function () {
        entry.count -= 1;
        if (entry.count === 0) {
          host.__dtsParticleHosts = null;
          if (host.style.isolation === "isolate") host.style.isolation = entry.isolation;
        }
      };
    }

    /**
     * 在 composer 矩形里撒 ZCode 同款 96 颗粒子。返回 stop()。
     * 粒子从底部 94%–100% 处升起 72–136px，升完即淡出——只在输入框下缘流动，不糊满整框。
     */
    function playFloatingParticles(doc, win, getRect, host, palettes, getDark) {
      if (!doc || !win) return function () {};
      var canvas = doc.createElement("canvas");
      // ZCode：粒子层 444ms 淡入淡出（highspeed-particle-layer），且在内容层之下。
      var inHost = !!(host && host.nodeType === 1 && typeof host.insertBefore === "function");
      canvas.className = inHost
        ? "dts-canvas dts-canvas--particles dts-canvas--layer dts-canvas--layer--deep"
        : "dts-canvas dts-canvas--particles";
      canvas.setAttribute("data-dts-part", "particles");
      var releaseHost = null;
      if (inHost) {
        try {
          releaseHost = acquireParticleHost(host);
          host.insertBefore(canvas, host.firstChild);
        } catch (error) { if (releaseHost) releaseHost(); return function () {}; }
      } else {
        try { doc.body.appendChild(canvas); } catch (error) { return function () {}; }
      }
      var ctx = null;
      try { ctx = canvas.getContext("2d", { alpha: true }); } catch (error) { /* 无画布上下文 */ }
      if (!ctx) {
        try { if (canvas.parentNode) canvas.parentNode.removeChild(canvas); } catch (error) { /* 忽略 */ }
        if (releaseHost) releaseHost();
        return function () {};
      }
      var raf = null;
      var stopped = false;
      var lastFrame = -PARTICLE_FRAME_INTERVAL_MS;
      var startAt = 0;
      var width = 0;
      var height = 0;
      var lastLeft = -1;
      var lastTop = -1;
      var sprite = null;
      var highlightSprite = null;
      var spriteDark = null;   // sprite 的烘制明暗（null = 未烘）
      var spriteScale = 0;     // sprite 的烘制 DPR

      function cleanup() {
        if (stopped) return;
        stopped = true;
        if (raf !== null) {
          try { win.cancelAnimationFrame(raf); } catch (error) { /* 忽略 */ }
          raf = null;
        }
        // 淡出后再拆（ZCode：合成层只剩 opacity 过渡，不硬切）。
        try {
          canvas.style.opacity = "0";
        } catch (error) { /* 忽略 */ }
        (typeof win.setTimeout === "function" ? win.setTimeout : setTimeout)(function () {
          try { if (canvas.parentNode) canvas.parentNode.removeChild(canvas); } catch (error) { /* 忽略 */ }
          try { if (releaseHost) releaseHost(); } catch (error) { /* 忽略 */ }
        }, PARTICLE_TEAR_MS);
      }

      // 首帧前一拍把透明度挂上：append 时是 0（CSS 初值），下一帧 → 1，走 444ms 过渡。
      // 回调里的 stopped 守卫兜住「淡入还没跑就停了」的时序。
      try {
        win.requestAnimationFrame(function () {
          if (!stopped) { try { canvas.style.opacity = "1"; } catch (error) { /* 忽略 */ } }
        });
      } catch (error) { /* 忽略 */ }

      function resize(rect) {
        var nextWidth = Math.max(1, Math.round(rect.width));
        var nextHeight = Math.max(1, Math.round(rect.height));
        var dark = false;
        try { dark = typeof getDark === "function" ? getDark() === true : readBodyDark(doc); } catch (error) { /* 默认亮色 */ }
        var scale = Math.min((typeof win.devicePixelRatio === "number" && win.devicePixelRatio) || 1, 2);
        var sizeChanged = nextWidth !== width || nextHeight !== height;
        // sprite 只依赖色板/明暗/DPR——尺寸变化（折行/缩放连续发生）只更新主画布，
        // 不重付 shadowBlur 软件栅格化（那正是预烘想省掉的事）。
        var bake = dark !== spriteDark || scale !== spriteScale;
        if (!sizeChanged && !bake) return;
        width = nextWidth;
        height = nextHeight;
        if (sizeChanged || scale !== spriteScale) {
          canvas.width = Math.round(width * scale);
          canvas.height = Math.round(height * scale);
          ctx.setTransform(scale, 0, 0, scale, 0, 0);
          canvas.style.width = width + "px";
          canvas.style.height = height + "px";
        }
        if (bake) {
          spriteDark = dark;
          spriteScale = scale;
          // 缺省色板 = particlePaletteFrom(null) 的 ZCode 兜底紫（与有配置用户同一套派生）
          var palettes2 = palettes || particlePaletteFrom(null);
          var palette = dark ? palettes2.dark : palettes2.light;
          sprite = createParticleSprite(doc, palette.color, undefined, false, scale);
          highlightSprite = createParticleSprite(doc, palette.highlight, palette.glow, true, scale);
        }
      }

      // 减动态效由调用方把关（useFloatingParticles 统一判定），这里只管画。
      function frame(ts) {
        if (stopped) return;
        raf = null;
        // 节流先于布局读：被丢弃的帧不付 getBoundingClientRect 的钱；lastFrame 在
        // rect 判定前更新——composer 隐藏（rect 恒 null）期间同样受 30fps 预算约束，
        // 不退化为满帧率自旋。
        if (ts - lastFrame < PARTICLE_FRAME_INTERVAL_MS) { raf = win.requestAnimationFrame(frame); return; }
        lastFrame = ts;
        var rect = getRect();
        if (rect === null) { raf = win.requestAnimationFrame(frame); return; }
        if (!startAt) startAt = ts;
        resize(rect);
        if (!sprite || !highlightSprite) { raf = win.requestAnimationFrame(frame); return; }
        ctx.clearRect(0, 0, width, height);
        var elapsedSeconds = Math.max(0, (ts - startAt) / 1000);

        for (var i = 0; i < PARTICLES.length; i += 1) {
          var p = PARTICLES[i];
          var activeElapsed = elapsedSeconds - p.phaseOffset;
          var progress = (activeElapsed % p.cycleDuration) / p.cycleDuration;
          if (activeElapsed < 0) continue;
          var x = interpolateParticleChannel(progress, p.xKeys);
          var y = interpolateParticleChannel(progress, p.yKeys);
          var opacity = interpolateParticleChannel(progress, p.opacityKeys);
          var particleScale = interpolateParticleChannel(progress, PARTICLE_SCALE_KEYS);
          var draw = p.highlight ? highlightSprite : sprite;
          var spriteSize = PARTICLE_SPRITE_SIZE * particleScale;
          var particleX = (p.startLeft / 100) * width + x;
          var particleY = (p.startTop / 100) * height + y;
          ctx.globalAlpha = opacity;
          ctx.drawImage(draw, particleX - spriteSize / 2, particleY - spriteSize / 2, spriteSize, spriteSize);
        }
        ctx.globalAlpha = 1;
        if (!inHost) {
          // 固定回退定位：位置变了才写（避免每帧 CSSOM 写入）
          var leftPx = Math.round(rect.left);
          var topPx = Math.round(rect.top);
          if (lastLeft !== leftPx) { lastLeft = leftPx; canvas.style.left = leftPx + "px"; }
          if (lastTop !== topPx) { lastTop = topPx; canvas.style.top = topPx + "px"; }
        }
        raf = win.requestAnimationFrame(frame);
      }

      raf = win.requestAnimationFrame(frame);
      return cleanup;
    }

    /* ════════ 共享渲染：菜单滑杆的可视层（菜单与详情页预览共用）════════ */

    /** 气泡子树的按参缓存：specs 只随 (rhythm, speed, count) 变化，而悬停跨档/拖动/目录
     *  notify/设置刷新都会重渲染滑杆——命中即复用同一棵元素（引用相等 = React
     *  直接跳过该子树的 reconcile）。元素是不可变描述符，多处/多次挂载安全。 */
    var bubbleTreeCache = { key: null, node: null };

    /**
     * composer-thought-slider 可视层（aria-hidden）。几何与类名一比一：
     * fill 宽 calc(14px + (100% - 28px)*p)，thumb left calc((100% - 28px)*p)。
     * @param options.levels / options.index
     * @param options.display thoughtDisplay 的产物（调用方已算好传入：filled 与采样进度同源，
     *   不在内部重算——重算会与传入值静默不一致）
     * @param options.disabled
     * @param options.vc 生效视觉投影（开关/阈值/气泡/色对全在其上；会话传 settings 的投影、预览传草稿的投影）
     * @param options.hoveredIndex number | null（悬停的档位圆点）
     */
    function sliderVisualNodes(options) {
      var levels = options.levels;
      var count = levels.length;
      var index = clampNumber(options.index, 0, count - 1);
      var fraction = sliderFraction(index, count);
      var display = options.display;
      var filled = display.filled === true;
      var colorT = display.fraction;
      var vc = options.vc;

      var bubbles = null;
      if (options.disabled !== true && sliderBubblesOn(vc, display)) {
        var bubbleKey = vc.sliderBubbleRhythm + "\u0000" + vc.sliderBubbleSpeed + "\u0000" + vc.sliderBubbleCount;
        if (bubbleTreeCache.key !== bubbleKey) {
          var specs = bubblesFor({ rhythm: vc.sliderBubbleRhythm, speed: vc.sliderBubbleSpeed, count: vc.sliderBubbleCount });
          var nodes = [];
          for (var i = 0; i < specs.length; i += 1) {
            var spec = specs[i];
            nodes.push(React.createElement(
              "span",
              {
                key: i,
                className: "dts-slider__bubble",
                // bubblesFor 先按主题速度倍率得到参考距离下的播放时长；
                // 实际总移动距离随填充层宽度变化，所以时长和错峰延迟都乘同一距离因子，
                // 让设置预览与会话的实际流动速度一致。
                style: {
                  top: spec.top,
                  animationDuration: "calc(" + spec.duration + "s * var(--dts-bubble-distance, 1))",
                  animationDelay: "calc(" + spec.delay + "s * var(--dts-bubble-distance, 1))",
                },
              },
              React.createElement("span", {
                className: "dts-slider__bubbleDot",
                style: { width: spec.size, height: spec.size },
              }),
            ));
          }
          bubbleTreeCache = { key: bubbleKey, node: React.createElement("div", { className: "dts-slider__bubbles", "data-dts-part": "bubbles" }, nodes) };
        }
        bubbles = bubbleTreeCache.node;
      }

      var stops = null;
      if (vc.sliderStops) {
        var stopNodes = [];
        for (var s = 0; s < count; s += 1) {
          stopNodes.push(React.createElement("span", {
            key: levels[s].id,
            className: "dts-slider__stop",
            "data-dts-part": "stop",
            "data-filled": filled && s <= index ? "true" : undefined,
            "data-hovered": vc.sliderStopsHoverGrow !== false && options.hoveredIndex === s ? "true" : undefined,
          }));
        }
        stops = React.createElement("div", { className: "dts-slider__stops", "data-dts-part": "stops" }, stopNodes);
      }

      return React.createElement(
        "div",
        { key: options.visualKey, className: "dts-slider__visual", "aria-hidden": "true", "data-dts-part": "visual" },
        React.createElement(
          "div",
          { className: "dts-slider__track", "data-dts-part": "track" },
          React.createElement("div", { className: "dts-slider__border" }),
          React.createElement(
            "div",
            {
              className: "dts-slider__fill",
              "data-dts-part": "fill",
              "data-max": sliderBubblesOn(vc, display) && vc.sliderGradientFollow === false ? "true" : undefined,
              "data-overlay": filled && vc.effortMode === "gradient" ? "true" : undefined,
              style: {
                width: filled ? fillWidthCss(fraction) : "0px",
                background: filled ? mixRgb(colorT, vc.effortFrom, vc.effortTo) : undefined,
              },
            },
            bubbles,
          ),
        ),
        stops,
        React.createElement("div", {
          className: "dts-slider__thumb",
          "data-dts-part": "thumb",
          style: { left: thumbLeftCss(fraction) },
        }),
      );
    }

    /* ════════════════════════════ 组件 ════════════════════════════ */

    /** 同一工厂中的面板选举主实例，避免同一输入框重复注入。 */
    var __dtsLivePanels = [];

    /** 气泡的 animationDuration 是一轮播放时长，不存在独立的 CSS 流速属性。
     *  气泡节点位于 .dts-slider__fill 内，translateX 的百分比基于该填充层宽度；
     *  因此总移动距离约为「实际填充宽度 × 108%」。速度倍率先生成参考距离下的播放时长，
     *  再按实际动画层宽度同比例调整时长和错峰延迟。 */
    var BUBBLE_REF_WIDTH_PX = 280;
    function useBubbleDistanceDuration(ref, active, visualKey) {
      React.useEffect(function () {
        if (active !== true) return undefined;
        var root = ref.current;
        if (!root || typeof root.style === "undefined" || typeof ResizeObserver === "undefined") return undefined;
        var distanceNode = function () {
          if (typeof root.querySelector !== "function") return root;
          return root.querySelector('[data-dts-part="fill"]') || root;
        };
        var apply = function () {
          var node = distanceNode();
          var width = node && typeof node.getBoundingClientRect === "function"
            ? node.getBoundingClientRect().width : 0;
          if (width > 0) root.style.setProperty("--dts-bubble-distance", String(width / BUBBLE_REF_WIDTH_PX));
        };
        apply();
        var ro = new ResizeObserver(apply);
        ro.observe(root);
        var fill = distanceNode();
        if (fill !== root) ro.observe(fill);
        return function () { ro.disconnect(); };
      }, [ref, active, visualKey]);
    }

    /** 设置快照订阅（模块级函数：引用恒稳定，uSES 的 subscribe 契约天然满足）。 */
    function subscribeSettings(listener) {
      if (typeof window === "undefined" || typeof window.addEventListener !== "function") return function () {};
      function onStorage(event) {
        if (event.key !== null && event.key !== SETTINGS_KEY) return;
        try { if (event.storageArea && event.storageArea !== localStorage) return; } catch (error) { return; }
        listener();
      }
      window.addEventListener(SETTINGS_EVENT, listener);
      window.addEventListener("storage", onStorage);
      return function () {
        window.removeEventListener(SETTINGS_EVENT, listener);
        window.removeEventListener("storage", onStorage);
      };
    }

    /** 设置快照订阅（localStorage + CustomEvent 的读侧）。与目录快照同走
     *  useSyncExternalStore（同一类外部状态一种范式）：settingsCache 保证同一份
     *  设置恒返回同一引用（getSnapshot 契约天然满足），写入即广播换引用 → 重渲染。 */
    function useSettings() {
      return React.useSyncExternalStore(subscribeSettings, readSettings, readSettings);
    }

    /** 漂浮粒子的统一启停（会话与详情页预览共用）：开关变化或 restartKey 变化
     *  即停旧挂新；减动态效不启动。restartKey = 调用方的作用域键（会话传 sessionId、
     *  预览传常量）、宿主节点 + 调色板内容指纹——「什么输入影响 sprite 重烘（调色换色是一次性的）」
     *  是启停机制的内生依赖，在 hook 内部派生，调用者不替机制记钥匙；明暗切换走
     *  getDark（80-particles 的 resize 每帧轮询、无重启换色），不进钥匙。
     *  deps 变化时 React 先跑上次 cleanup 再跑新 body——停旧/挂新/卸载拆全由 effect
     *  的 cleanup 语义承担。getRect/getHost/palette/getDark 只在 effect 真跑时才被读取。 */
    function useFloatingParticles(enabled, getRect, getHost, palette, scopeKey, getDark, hostKey) {
      var paletteKey = palette.light.color + "\u0000" + palette.dark.color;
      React.useEffect(function () {
        if (enabled !== true || typeof document === "undefined") return undefined;
        var media = typeof window !== "undefined" && window.matchMedia
          ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
        var stop = null;
        function stopParticles() {
          var current = stop;
          stop = null;
          if (current !== null) {
            try { current(); } catch (error) { /* 清理失败不阻断卸载 */ }
          }
        }
        function syncMotion() {
          if (media && media.matches) {
            stopParticles();
          } else if (stop === null) {
            stop = playFloatingParticles(document, window, getRect, getHost(), palette, getDark);
          }
        }
        syncMotion();
        if (media && media.addEventListener) media.addEventListener("change", syncMotion);
        else if (media && media.addListener) media.addListener(syncMotion);
        return function () {
          if (media && media.removeEventListener) media.removeEventListener("change", syncMotion);
          else if (media && media.removeListener) media.removeListener(syncMotion);
          stopParticles();
        };
      }, [enabled, scopeKey, paletteKey, hostKey]);
    }

    /** 读取宿主 body 的暗色标记，供会话配色和粒子使用。 */
    function readBodyDark(doc) {
      try {
        var body = doc && doc.body ? doc.body : (typeof document !== "undefined" ? document.body : null);
        return body ? body.getAttribute(HOST_DARK_ATTR) !== null : false;
      } catch (error) { return false; }
    }

    /** CSS 动效被系统关闭时，同步停止使用触发配色。 */
    function useReducedMotion() {
      var media = React.useMemo(function () {
        return typeof window !== "undefined" && window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
      }, []);
      var subscribe = React.useCallback(function (listener) {
        if (!media) return function () {};
        if (media.addEventListener) media.addEventListener("change", listener);
        else if (media.addListener) media.addListener(listener);
        return function () {
          if (media.removeEventListener) media.removeEventListener("change", listener);
          else if (media.removeListener) media.removeListener(listener);
        };
      }, [media]);
      var snapshot = React.useCallback(function () { return !!(media && media.matches); }, [media]);
      return React.useSyncExternalStore(subscribe, snapshot, function () { return false; });
    }

    function subscribeHostAppearance(listener) {
      if (typeof document === "undefined" || !document.body || typeof MutationObserver === "undefined") return function () {};
      var observer = new MutationObserver(listener);
      observer.observe(document.body, { attributes: true, attributeFilter: [HOST_DARK_ATTR] });
      return function () { observer.disconnect(); };
    }
    function hostAppearanceSnapshot() { return readBodyDark(); }

    /**
     * 会话主组件：不可见锚点 + 菜单滑杆（portal 进官方行）+ 模型选框/HS 视效调度。
     * 渲染在 conversation.input.right，锚点拿 sessionId，桥负责找官方行。
     */
    function HighSpeedPanel(props) {
      return React.createElement(HighSpeedPanelInner, Object.assign({}, props, { key: props.sessionId || "" }));
    }

    function HighSpeedPanelInner(props) {
      var ctx = props.__ctx;
      var sessionId = typeof props.sessionId === "string" ? props.sessionId : null;

      /* 主实例选举：必须在 effect 期做，不能用 render 期 ++ 计数——
         DSH 切会话是「新面板 render 先于旧面板 cleanup」：render 抢序号时旧实例
         还没释放，新面板被判非主 → 锚点 span 不渲染 → composerOf 永远 null →
         竖条/换色/氛围/粒子在切换后的会话全部消失（cleanup 后也没有重选，永远输）。
         effect 选举时序天然正确（同一提交里 cleanup 先跑）；万一出现重叠挂载，
         cleanup 末尾会叫幸存者重选。 */
      var isPrimaryState = React.useState(false);
      var isPrimary = isPrimaryState[0];
      var setIsPrimary = isPrimaryState[1];
      var panelTokenRef = React.useRef(null);
      // 主实例镜像 ref：桥的 anchor 访问器用它拦非主实例（不重建桥即可生效/失效）
      var isPrimaryRef = React.useRef(false);
      isPrimaryRef.current = isPrimary;
      React.useEffect(function () {
        var token = {};
        var entry = {
          token: token,
          recheck: function () {
            if (__dtsLivePanels.length === 1 && __dtsLivePanels[0].token === token && panelTokenRef.current !== null) {
              setIsPrimary(true);
            }
          },
        };
        panelTokenRef.current = token;
        __dtsLivePanels.push(entry);
        if (__dtsLivePanels.length === 1) setIsPrimary(true);
        return function () {
          panelTokenRef.current = null;
          for (var i = 0; i < __dtsLivePanels.length; i += 1) {
            if (__dtsLivePanels[i].token === token) { __dtsLivePanels.splice(i, 1); break; }
          }
          for (var j = 0; j < __dtsLivePanels.length; j += 1) {
            try { __dtsLivePanels[j].recheck(); } catch (error) { /* 单个失活不拖累其它 */ }
          }
        };
      }, []);

      var timers = React.useMemo(function () {
        return {
          set: function (fn, ms) { return setTimeout(fn, ms); },
          clear: function (handle) { clearTimeout(handle); },
        };
      }, []);

      // 构造访问对象不触发宿主调用；订阅与载入由提交后的 effect/subscribe 启动。
      var access = React.useMemo(function () {
        return ctx && sessionId !== null ? createDirectoryAccess(ctx, sessionId, timers) : null;
      }, [ctx, sessionId, timers]);
      React.useEffect(function () {
        if (access === null) return undefined;
        access.activate();
        return function () { access.dispose(); };
      }, [access]);

      var subscribe = React.useCallback(
        function (listener) { return access === null ? function () {} : access.subscribe(listener); },
        [access],
      );
      var getSnapshot = React.useCallback(
        function () { return access === null ? EMPTY_SNAPSHOT : access.getSnapshot(); },
        [access],
      );
      var state = React.useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

      var settings = useSettings();

      var levelsCacheRef = React.useRef({ key: null, levels: [] });
      // levels 按快照对象身份缓存（uSES 契约保证同一底层状态返回同一引用）：
      // levelsOf 每渲染重建数组会让 levels 身份每渲染必变，击穿下方 presentation/seatNames
      // 的 memo 与席位同步 effect 的「无关重渲染不抖」——缓存后派生链真正安定。
      var liveLevels = React.useMemo(function () { return levelsOf(state); }, [state]);
      var liveLevelKey = modelKeyOf(state);
      var levels = resolveLevels(liveLevels, liveLevelKey, levelsCacheRef.current, state.status);
      var levelCount = levels.length;

      // 生效视觉（纯配置插件）：恒为用户主题的扁平投影（无模型判定）。
      // 结构开关（sliderOn/seatThink/…）也在投影里——组件统一只读 vc。
      var hostDark = React.useSyncExternalStore(subscribeHostAppearance, hostAppearanceSnapshot, function () { return false; });
      var baseVc = effectiveVisual(settings);
      var motionReduced = useReducedMotion();
      var vc = React.useMemo(function () {
        return Object.assign(visualForAppearance(baseVc, hostDark), { motionReduced: motionReduced });
      }, [baseVc, hostDark, motionReduced]);
      // 「菜单滑杆行该不该活」的单一谓词：menuActiveRef（桥的 active 门）、气泡时长
      // 层的启停、menuUi 渲染门三处共用（此前同条件手抄三份）。
      var menuSliderActive = vc.sliderOn === true && levelCount > 1;

      var pendingDragState = React.useState(null);
      var pendingDrag = pendingDragState[0];
      var setPendingDrag = pendingDragState[1];
      var pendingDragRef = React.useRef(null);
      pendingDragRef.current = pendingDrag;

      var effectiveId = effectiveEffortId(state);
      var committedIndex = indexOfLevel(levels, effectiveId);
      var pendingDragIndex = pendingDrag !== null && pendingDrag.modelKey === liveLevelKey
        ? indexOfLevel(levels, pendingDrag.id) : -1;
      var pendingDragLevel = pendingDragIndex >= 0 ? levels[pendingDragIndex] : null;

      var optimisticState = React.useState(null);
      var optimistic = optimisticState[0];
      var setOptimistic = optimisticState[1];
      var errorState = React.useState(null);
      var errorTextState = errorState[0];
      var setError = errorState[1];
      var busyState = React.useState(false);
      var busy = busyState[0];
      var setBusy = busyState[1];
      var composerState = React.useState(null);
      var composerHost = composerState[0];
      var setComposerHost = composerState[1];
      var hostState = React.useState(null);
      var host = hostState[0];
      var setHost = hostState[1];

      var anchorRef = React.useRef(null);
      var levelsRef = React.useRef(levels);
      var seatNamesRef = React.useRef([]);
      var bridgeRef = React.useRef(null);
      var menuActiveRef = React.useRef(true);
      levelsRef.current = levels;
      // 单档模型没有可调范围（ZCode：只出标题不出滑杆）；busy 不算「不可用」——
      // 提交中拆容器再挂回来会闪一下，禁用交互交给滑杆自己的 aria-disabled。
      menuActiveRef.current = menuSliderActive;

      /* 桥：找到官方菜单那一行，把滑杆容器挂进去 */
      React.useEffect(function () {
        if (sessionId === null || !ctx) return undefined;
        var bridge = createMenuBridge({
          doc: typeof document === "undefined" ? null : document,
          win: typeof window === "undefined" ? null : window,
          anchor: function () { return isPrimaryRef.current === true ? anchorRef.current : null; },
          active: function () { return menuActiveRef.current === true; },
          onChange: function (next) { setHost(next); },
          onComposerChange: function (next) { setComposerHost(next); },
          seatLabels: function () { return seatNamesRef.current; },
        });
        if (bridge === null) return undefined;
        bridgeRef.current = bridge;
        bridge.start();
        bridge.setMenuTextColor(menuTextColorRef.current);
        // 桥生命周期统一重放：换会话重建后桥内 lastSeatData/lastComposerAmbience 归零，
        // 创建期从渲染期存好的 ref 补发当期数据——「桥诞生 = 自动重放」成为桥生命周期
        // 的内建行为，各下发 effect 的 deps 只跟数据本身，不再手工补 sessionId/isPrimary
        // 生命周期补偿键（升主开门场景由桥 scan 的 composer 变化重放覆盖）。
        bridge.setSeatThink(seatModelRef.current);
        bridge.setComposerAmbience(ambienceDataRef.current);
        return function () {
          bridgeRef.current = null;
          bridge.dispose();
        };
      }, [ctx, sessionId]);

      /** 档位是后到的（目录 load 完才有 efforts），MO 不一定响 → 主动重扫。
          选为主实例也要扫一次：锚点门（isPrimaryRef）刚开，桥还没找到 composer。 */
      React.useEffect(function () {
        if (bridgeRef.current !== null) bridgeRef.current.scan();
      }, [levelCount, vc.sliderOn, isPrimary]);

      var commitController = React.useMemo(function () {
        return createCommitController(access, timers, function (patch) {
          if (Object.prototype.hasOwnProperty.call(patch, "optimistic")) setOptimistic(patch.optimistic);
          if (Object.prototype.hasOwnProperty.call(patch, "error")) setError(patch.error);
          if (Object.prototype.hasOwnProperty.call(patch, "busy")) setBusy(patch.busy);
        });
      }, [access, timers]);
      React.useEffect(function () {
        commitController.start(cancelDragOnModelSwitch);
        return function () { commitController.dispose(); };
      }, [commitController]);
      var commitIndex = React.useCallback(function (index) {
        var level = levelsRef.current[index];
        if (level) commitController.send(level);
      }, [commitController]);
      React.useEffect(function () {
        commitController.acknowledge(effectiveId);
      }, [commitController, effectiveId, optimistic]);

      // 无法定位的档位沿用上次有效位置；未声明默认档时按 Off 外观展示。
      var lastSidRef = React.useRef(null);
      var lastValidIndexRef = React.useRef(-1);
      if (lastSidRef.current !== sessionId) {
        // 换会话：兜底档位不跨会话带（新目录未载入时回落档数正中，不是上个会话的档）
        lastSidRef.current = sessionId;
        lastValidIndexRef.current = -1;
      }
      if (committedIndex >= 0) lastValidIndexRef.current = committedIndex;
      var midIndex = Math.max(0, Math.floor((levelCount - 1) / 2));
      var lastIdx = lastValidIndexRef.current;
      var fallbackIndex = (lastIdx >= 0 && lastIdx < levelCount) ? lastIdx : midIndex;

      var hoveredStopState = React.useState(-1);
      var hoveredStop = hoveredStopState[0];
      var setHoveredStop = hoveredStopState[1];
      var dragIndexState = React.useState(null);
      var dragIndex = dragIndexState[0];
      var setDragIndex = dragIndexState[1];
      var draggingRef = React.useRef(false);
      var dragIndexRef = React.useRef(null);
      var dragPointerRef = React.useRef(null);
      var dragModelRef = React.useRef(null);
      var dragTargetRef = React.useRef(null);
      var dragFallbackRef = React.useRef(null);
      var disabledRef = React.useRef(false);
      // 提交中只禁止交互，维持当前视觉与气泡，避免松手后短暂变暗和重启动画。
      var sliderUnavailable = levelCount < 2;
      var sliderDisabled = busy === true || state.pending != null || sliderUnavailable;
      disabledRef.current = sliderDisabled;

      // 拖动草稿 = 最高优先级显示意图，经 effortPresentation 统一收口：
      // 圆钮/填充/席位能量条与颜色/无障碍读数全读 presentation，不各自分支。
      var draftLevel = draggingRef.current === true && dragIndex !== null && host !== null ? levels[dragIndex] : null;
      var retainedLabel = state && typeof state.retainedEffort === "string" ? state.retainedEffort : "";
      var presentation = React.useMemo(
        function () { return effortPresentation(levels, effectiveId, optimistic, fallbackIndex, draftLevel ? draftLevel.id : null, retainedLabel); },
        [levels, effectiveId, optimistic, fallbackIndex, draftLevel, retainedLabel],
      );
      var effectiveIndex = presentation.index;
      var display = presentation.display;
      var menuTextColorRef = React.useRef("");
      menuTextColorRef.current = menuEffortTextColor(vc, display);
      React.useEffect(function () {
        if (bridgeRef.current !== null) bridgeRef.current.setMenuTextColor(menuTextColorRef.current);
      }, [vc, display]);
      // 能量条语义（ZCode）：只数思考档；滑杆几何在 sliderVisualNodes 里算。
      var defaultLevelLabel = t("默认档位");
      var displayLabel = presentation.isDefault ? defaultLevelLabel : display.label;

      // 默认态的官方按钮文字也要能找到（中文界面显示 Default）。
      var seatNames = React.useMemo(function () {
        var names = ["Default", defaultLevelLabel, retainedLabel];
        for (var n = 0; n < levels.length; n += 1) {
          if (levels[n] && typeof levels[n].name === "string" && levels[n].name.length > 0) names.push(levels[n].name);
        }
        return names;
      }, [levels, defaultLevelLabel, retainedLabel]);
      seatNamesRef.current = seatNames;

      var menuSliderRef = React.useRef(null);
      // 与 ZCode 一样，只在模型或档位目录切换时重建视觉层，避免跨模型补间。
      // 输入层保留焦点；气泡宽度观察随视觉层一起重新绑定。
      var sliderVisualKey = JSON.stringify([liveLevelKey, levels.map(function (level) { return level.id; })]);
      useBubbleDistanceDuration(menuSliderRef, host !== null && menuSliderActive, sliderVisualKey);
      /* 选框视觉与预览共用模型；桥负责节点替换时重放，拖动时另下发草稿文字。 */
      var seatModel = seatVisualModel(vc, display);
      seatModel.visible = seatModel.visible && levelCount > 0;
      seatModel.labelOverride = draftLevel ? draftLevel.name : pendingDragLevel ? pendingDragLevel.name : "";
      var seatModelRef = React.useRef(seatModel);
      seatModelRef.current = seatModel;
      React.useEffect(function () {
        if (bridgeRef.current === null) return;
        bridgeRef.current.setSeatThink(seatModelRef.current);
      // 配置或显示档位变化时重新下发，包括拖动草稿。
      }, [vc, levelCount, presentation]);

      // 保留松手后的菜单/席位文字，直到正式档位确认；失败、超时或切模型时恢复官方值。
      React.useEffect(function () {
        if (pendingDrag === null) return;
        var currentModel = modelKeyOf(state);
        var confirmed = currentModel !== null && currentModel === pendingDrag.modelKey && effectiveId === pendingDrag.id;
        var abandoned = (currentModel !== null && currentModel !== pendingDrag.modelKey) || (optimistic === null && busy !== true);
        if (!confirmed && !abandoned) return;
        pendingDragRef.current = null;
        if (bridgeRef.current !== null) {
          if (confirmed && typeof bridgeRef.current.acceptDraftText === "function") bridgeRef.current.acceptDraftText();
          else bridgeRef.current.clearDraftText();
        }
        setPendingDrag(null);
      }, [pendingDrag, state, effectiveId, optimistic, busy]);

      // CSS 变量覆盖层跟配置走（原地 textContent）
      React.useEffect(function () {
        applyThemeVars(baseVc);
      }, [baseVc]);   // 变量串由多键拼成（采样/渐变对/色彩空间/描边色）——按对象整体跟，漏键 = 保存后样式不生效

      /* HS 输入框描边 / 辉光：两个独立开关、同一套「composer 壳挂布尔 data 属性」机制
         （1040ms 过渡；摘掉即还原；桥的 setComposerAmbience 一次下发，deps 变化即重新下发）。
         卸载时的还原由 bridge.dispose 统一承担（清册遍历 composerFlagHosts 摘全部标记），
         组件层不重复兜底——桥 effect 的 cleanup 先把 bridgeRef 置 null，任何「卸载再下发」
         的兜底 effect 都必然拿不到桥。非主实例不手工 AND：桥的锚点门让 composerOf() 恒
         null、setComposerFlag 自然 no-op——主实例判定只收敛在锚点门单一机制。 */
      var ambienceData = {
        backdrop: vc.composerBorderOn === true,
        glow: vc.composerGlowOn === true,
      };
      var ambienceDataRef = React.useRef(ambienceData);
      ambienceDataRef.current = ambienceData;
      React.useEffect(function () {
        if (bridgeRef.current === null) return;
        bridgeRef.current.setComposerAmbience(ambienceDataRef.current);
        // 换会话/升主的重下发不经这里：桥 effect 创建期补发 + 桥 scan 的 composer
        // 变化重放（70-bridge 的 lastComposerAmbience）共同覆盖。
      }, [vc.composerBorderOn, vc.composerGlowOn]);


      /* 漂浮粒子：HS 开着就常驻（ZCode stable 相位），关掉即淡出拆除。
         换会话 = 粒子层宿主（composer 卡片）换了；调色板烘进 sprite 是一次性的——
         重烘指纹由 useFloatingParticles 从色板内容自派生（机制内生依赖），
         明暗切换由 getDark 的帧轮询无重启跟随；宿主变化触发迁移。 */
      var particlePalette = React.useMemo(function () { return particlePaletteFrom(vc); }, [vc]);
      useFloatingParticles(
        vc.composerParticlesOn === true && isPrimary === true && composerHost !== null,
        function () { return bridgeRef.current !== null ? bridgeRef.current.composerRect() : null; },
        function () { return composerHost; },
        particlePalette,
        sessionId,
        readBodyDark,
        composerHost,
      );

      /* 非「主实例」不 return null：锚点恒渲染（隐形无副作用），
         失效下沉到桥的 anchor 访问器（isPrimaryRef）——return null 在 hooks 之后
         会让 isPrimary 翻转时 hook 数量变化（Rules of Hooks 违规）。 */

      /* ── 菜单滑杆（portal 进官方行；拖拽由插件自己接管指针）── */
      function matchesDragPointer(event) {
        return dragPointerRef.current === null || event.pointerId === undefined || event.pointerId === dragPointerRef.current;
      }
      function removeDragFallback() {
        if (dragFallbackRef.current !== null) {
          dragFallbackRef.current();
          dragFallbackRef.current = null;
        }
      }
      function clearDragResources() {
        var target = dragTargetRef.current;
        var pointerId = dragPointerRef.current;
        draggingRef.current = false;
        dragIndexRef.current = null;
        dragPointerRef.current = null;
        dragModelRef.current = null;
        dragTargetRef.current = null;
        removeDragFallback();
        if (target && target.releasePointerCapture && pointerId !== null) {
          try { target.releasePointerCapture(pointerId); } catch (error) { /* 捕获可能已丢失 */ }
        }
      }
      function cancelDragOnModelSwitch() {
        if (draggingRef.current) {
          if (bridgeRef.current !== null) bridgeRef.current.clearDraftText();
          clearDragResources();
          setDragIndex(null);
          setHoveredStop(-1);
        }
        if (pendingDragRef.current !== null) {
          pendingDragRef.current = null;
          setPendingDrag(null);
          if (bridgeRef.current !== null) bridgeRef.current.clearDraftText();
        }
      }
      function dragModelStillCurrent() {
        var currentKey = access ? modelKeyOf(access.getSnapshot()) : null;
        return currentKey !== null && currentKey === dragModelRef.current;
      }
      /** 拖动 move 的统一守卫链（React 事件与窗口兜底两条路径共用）：模型没换才落点，
       *  换了即取消；stop = 是否拦官方菜单行的事件传播（窗口兜底不拦）。 */
      function dragMove(event, stop) {
        if (!dragModelStillCurrent()) { cancelDragOnModelSwitch(); return; }
        if (stop && typeof event.stopPropagation === "function") event.stopPropagation();
        updateDragPosition(event);
      }
      // 容器消失或组件卸载时撤掉窗口监听；不提交未完成的拖动。
      React.useEffect(function () {
        return function () { clearDragResources(); };
      }, [host]);

      function updateDragPosition(event) {
        var target = dragTargetRef.current;
        if (!target || typeof event.clientX !== "number") return;
        var index = indexFromClientX(target.getBoundingClientRect(), event.clientX, levelsRef.current.length);
        if (index < 0) return;
        // 档位没变就不做任何事：高采样指针下两次跨档之间的行程占绝大多数，
        // 跳过它就跳过了行扫描/席位写入/重渲染整条链。
        if (index === dragIndexRef.current) return;
        dragIndexRef.current = index;
        var level = levelsRef.current[index];
        if (level && bridgeRef.current !== null) bridgeRef.current.setDraftText(level.name);
        setDragIndex(index);
      }
      function finishDrag(event, commit) {
        if (!draggingRef.current || !matchesDragPointer(event)) return;
        if (!dragModelStillCurrent()) { cancelDragOnModelSwitch(); return; }
        if (typeof event.stopPropagation === "function") event.stopPropagation();
        if (commit) updateDragPosition(event);
        var index = dragIndexRef.current;
        var level = commit && !disabledRef.current && index !== null && index >= 0 ? levelsRef.current[index] : null;
        if (level && level.id !== effectiveId) {
          var pending = { modelKey: dragModelRef.current, id: level.id };
          pendingDragRef.current = pending;
          setPendingDrag(pending);
        } else {
          pendingDragRef.current = null;
          setPendingDrag(null);
          if (bridgeRef.current !== null) bridgeRef.current.clearDraftText();
        }
        clearDragResources();
        setDragIndex(null);
        setHoveredStop(-1);
        if (level) commitIndex(index);
      }
      function installDragFallback() {
        if (typeof window === "undefined" || typeof window.addEventListener !== "function") return;
        var move = function (event) {
          if (draggingRef.current && matchesDragPointer(event)) dragMove(event);
        };
        var up = function (event) { finishDrag(event, true); };
        var cancel = function (event) { finishDrag(event, false); };
        window.addEventListener("pointermove", move);
        window.addEventListener("pointerup", up);
        window.addEventListener("pointercancel", cancel);
        dragFallbackRef.current = function () {
          window.removeEventListener("pointermove", move);
          window.removeEventListener("pointerup", up);
          window.removeEventListener("pointercancel", cancel);
        };
      }

      var menuUi = null;
      if (host !== null && host.container && menuSliderActive) {
        var handlePointerDown = function (event) {
          event.stopPropagation();
          // preventDefault：拦掉官方菜单行对 pointerdown 的默认处理，否则原生拖拽起不来
          event.preventDefault();
          if (sliderDisabled || draggingRef.current || (typeof event.button === "number" && event.button !== 0)) return;
          if (pendingDragRef.current !== null) {
            pendingDragRef.current = null;
            setPendingDrag(null);
            if (bridgeRef.current !== null) bridgeRef.current.clearDraftText();
          }
          var dragModel = access ? modelKeyOf(access.getSnapshot()) : null;
          if (dragModel === null) return;
          dragModelRef.current = dragModel;
          draggingRef.current = true;
          dragPointerRef.current = event.pointerId === undefined ? null : event.pointerId;
          dragTargetRef.current = event.currentTarget;
          updateDragPosition(event);
          var captured = false;
          if (event.currentTarget.setPointerCapture && event.pointerId !== undefined) {
            try { event.currentTarget.setPointerCapture(event.pointerId); captured = true; } catch (error) { /* 使用窗口监听 */ }
          }
          if (!captured) installDragFallback();
        };
        var handlePointerMove = function (event) {
          if (draggingRef.current === true) {
            if (!matchesDragPointer(event)) return;
            dragMove(event, true);
            return;
          }
          var rect = event.currentTarget.getBoundingClientRect();
          var next = sliderDisabled ? -1 : hoveredStopIndex(rect, event.clientX, event.pointerType, levelCount);
          if (next !== hoveredStop) setHoveredStop(next);
        };
        menuUi = ReactDOM.createPortal(
          React.createElement(
            "div",
            { className: "dts-inline", "data-dts-part": "root" },
            React.createElement(
              "div",
              { className: "dts-slider", "data-dts-part": "slider", "data-disabled": sliderUnavailable ? "true" : "false", "data-dragging": draggingRef.current === true ? "true" : "false", ref: menuSliderRef },
              sliderVisualNodes({
                visualKey: sliderVisualKey,
                levels: levels,
                index: effectiveIndex,
                display: display,
                disabled: sliderUnavailable,
                vc: vc,
                hoveredIndex: hoveredStop,
              }),
              React.createElement("input", {
                type: "range",
                role: "slider",
                className: "dts-range",
                "data-dts-part": "range",
                min: 0,
                max: Math.max(0, levelCount - 1),
                step: 1,
                value: Math.max(0, effectiveIndex),
                "aria-disabled": sliderDisabled ? "true" : undefined,
                "aria-label": t("思考档位"),
                "aria-valuetext": displayLabel,
                onPointerDown: handlePointerDown,
                onPointerMove: handlePointerMove,
                onPointerUp: function (event) { finishDrag(event, true); },
                onPointerCancel: function (event) { finishDrag(event, false); },
                onLostPointerCapture: function (event) { finishDrag(event, false); },
                onPointerLeave: function () { setHoveredStop(-1); },
                onClick: function (event) { event.stopPropagation(); },
                onDoubleClick: function (event) { event.stopPropagation(); },
                onKeyDown: function (event) {
                  event.stopPropagation();
                  if (sliderDisabled && !["Tab", "Escape"].includes(event.key)) event.preventDefault();
                },
                onKeyUp: function (event) {
                  if (!sliderDisabled && ["Home", "End", "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "PageUp", "PageDown"].indexOf(event.key) >= 0) {
                    commitIndex(Number(event.currentTarget.value));
                  }
                },
                onChange: function (event) {
                  // 指针路径已被 preventDefault 拦掉，这里只剩键盘：逐格立即提交
                  if (!sliderDisabled && draggingRef.current !== true) commitIndex(Number(event.currentTarget.value));
                },
              }),
            ),
            errorTextState !== null
              ? React.createElement("div", { className: "dts-error", "data-dts-part": "error", role: "status" }, errorTextState)
              : null,
          ),
          host.container,
        );
      }

      // 锚点：不可见、不占位——拿住插槽给的 sessionId，并给桥一个反查 composer 的立足点。
      return React.createElement("span", {
        ref: anchorRef,
        hidden: true,
        "data-dts-part": "anchor",
        "aria-hidden": "true",
      }, menuUi);
    }

    /* ════ 详情页实时预览：假档位现场渲染滑杆与入口，不连宿主 ════ */

    /** 合成预览档位：Off + 思考档。count = Off 以外的档位数，1~6（名字表就 6 个：
     *  Low/Medium/High/Max/Ultra/Extreme，钳制上限 = 名字表长度，不存在无名档；
     *  官方编辑器规则：至少添加一个 Off 以外的档位，不需要思考请关闭推理等级开关）。
     *  注：官方选框列表还会在 efforts[] 前插 provider-default 兜底行（文案 "Default"，
     *  模型没给 defaultEffort 时的「用模型默认推理」项，非自建档）——示例里不放它。 */
    var PREVIEW_LEVEL_NAMES = ["Low", "Medium", "High", "Max", "Ultra", "Extreme"];
    /** 预览档位数的可配域：clampPreviewCount 的钳制（被测试钉住）与设置卡拖动条边界同一把尺。 */
    var PREVIEW_LEVELS_MIN = 1;
    var PREVIEW_LEVELS_MAX = 6;
    /** 档位数归一（Number → isFinite → 取整 → 钳域）：makePreviewLevels 的构造与
     *  setShape 的拖动条写入共用——域或归一规则只此一处，两处不漂移。 */
    function clampPreviewCount(value) {
      var numeric = Number(value);
      return Number.isFinite(numeric)
        ? clampNumber(Math.round(numeric), PREVIEW_LEVELS_MIN, PREVIEW_LEVELS_MAX)
        : PREVIEW_LEVELS_MIN;
    }
    function makePreviewLevels(count) {
      var total = clampPreviewCount(count);
      var out = [{ id: "off", name: "Off" }];
      for (var i = 0; i < total; i += 1) out.push({ id: "lvl" + (i + 1), name: PREVIEW_LEVEL_NAMES[i] });
      return out;
    }

    /** 从宿主样式表读取官方 body 主题变量，按浅色基础 + 可选深色覆盖作用于预览。
     * 不改 body；跳过不可访问的跨域样式表。跟随样式表更新，避免维护另一套颜色表。 */
    function officialPreviewTokens(doc, win, dark) {
      var light = {}, darkTokens = {};
      function collect(rules) {
        for (var i = 0; rules && i < rules.length; i += 1) {
          var rule = rules[i];
          if (rule.cssRules && !rule.style) {
            if (rule.media && win && win.matchMedia && !win.matchMedia(rule.conditionText || rule.media.mediaText).matches) continue;
            if (rule.conditionText && !rule.media && typeof CSS !== "undefined" && CSS.supports && !CSS.supports(rule.conditionText)) continue;
            collect(rule.cssRules);
            continue;
          }
          if (!rule.style || !rule.selectorText) continue;
          // 快筛：目标只有 body 与 body[data-ds-dark-theme] 两种选择器，不含 "body"
          // 的规则不必切分选择器列表（免掉绝大多数规则的 split+map 分配）。
          if (rule.selectorText.indexOf("body") < 0) continue;
          var selectors = rule.selectorText.split(",").map(function (s) { return s.trim(); });
          var isLight = selectors.indexOf("body") >= 0;
          var isDark = selectors.indexOf("body[" + HOST_DARK_ATTR + "]") >= 0 || selectors.indexOf('body[' + HOST_DARK_ATTR + '=""]') >= 0;
          if (!isLight && !isDark) continue;
          for (var j = 0; j < rule.style.length; j += 1) {
            var name = rule.style[j];
            if (name.indexOf("--dsw-") !== 0) continue;
            if (isLight) light[name] = rule.style.getPropertyValue(name).trim();
            if (isDark) darkTokens[name] = rule.style.getPropertyValue(name).trim();
          }
        }
      }
      var sheets = doc && doc.styleSheets;
      for (var i = 0; sheets && i < sheets.length; i += 1) {
        try { collect(sheets[i].cssRules); } catch (error) { /* 跨域样式表不可读取 */ }
      }
      return dark ? Object.assign(light, darkTokens) : light;
    }

    function usePreviewAppearance(mode) {
      var system = React.useState(function () {
        return typeof window !== "undefined" && window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)").matches : false;
      });
      React.useEffect(function () {
        if (typeof window === "undefined" || !window.matchMedia) return undefined;
        var media = window.matchMedia("(prefers-color-scheme: dark)");
        var update = function () { system[1](media.matches); };
        update();
        if (media.addEventListener) media.addEventListener("change", update);
        else if (media.addListener) media.addListener(update);
        return function () {
          if (media.removeEventListener) media.removeEventListener("change", update);
          else if (media.removeListener) media.removeListener(update);
        };
      }, []);
      var dark = mode === "dark" || (mode === "system" && system[0]);
      var tokenState = React.useState({});
      React.useEffect(function () {
        if (typeof document === "undefined") return undefined;
        var update = function () { tokenState[1](officialPreviewTokens(document, typeof window !== "undefined" ? window : null, dark)); };
        update();
        if (typeof MutationObserver === "undefined" || !document.head) return undefined;
        // head 的写入（宿主/其它插件注 style、本插件原地更新变量层）往往成串发生：
        // 收敛成一次 trailing 去抖的全量重收，不为每次突变各付一遍 O(全部规则)。
        var timer = null;
        var observer = new MutationObserver(function () {
          if (timer !== null) clearTimeout(timer);
          timer = setTimeout(function () { timer = null; update(); }, 150);
        });
        observer.observe(document.head, { childList: true, subtree: true, characterData: true });
        return function () {
          observer.disconnect();
          if (timer !== null) clearTimeout(timer);
        };
      }, [dark]);
      return { dark: dark, tokens: tokenState[0] };
    }

    /** 预览里可拖的那根 ZCode 滑杆（与真实菜单滑杆同一渲染函数）。vc = 草稿配置的扁平投影。 */
    function SliderPreview(props) {
      // 配置来自父级草稿；外观和减少动态效果分别订阅。
      var baseVc = props.vc;
      var appearanceState = React.useState("system");
      var appearance = usePreviewAppearance(appearanceState[0]);
      var motionReduced = useReducedMotion();
      var vc = React.useMemo(function () {
        return Object.assign(visualForAppearance(baseVc, appearance.dark), { motionReduced: motionReduced });
      }, [baseVc, appearance.dark, motionReduced]);
      var countState = React.useState(5);
      var count = countState[0];
      var setShape = function (n) {
        var next = clampPreviewCount(n);
        countState[1](next);
        indexState[1](next);
      };
      // 初始停在最高档，便于预览动效和触发后的配色。
      var indexState = React.useState(function () { return count; });
      var index = indexState[0];
      var setIndex = indexState[1];
      var hoverState = React.useState(-1);
      var hovered = hoverState[0];
      var setHovered = hoverState[1];
      var layerRef = React.useRef(null);
      var stageRef = React.useRef(null);
      var previewSliderRef = React.useRef(null);
      // 外观暗色的 ref 镜像：粒子 getDark 闭包读 ref（不捕获渲染期值），明暗切换
      // 由 80-particles 的 resize 轮询无重启换色——不必把 dark 编进启停钥匙。
      var darkRef = React.useRef(appearance.dark);
      darkRef.current = appearance.dark;
      useBubbleDistanceDuration(previewSliderRef, vc.sliderOn === true);

      var levels = React.useMemo(function () { return makePreviewLevels(count); }, [count]);
      var levelCount = levels.length;
      var display = thoughtDisplay(levels, levels[index].id);
      var seatModel = seatVisualModel(vc, display);

      // 草稿变量与会话共享生成逻辑；暗块选择器 = 舞台外观属性（不跟随宿主 body 亮暗，
      // 与 20-styles 的舞台 fg 规则同一约定）——组件只设 data-dts-appearance 属性。
      var previewVarsCss = React.useMemo(function () {
        return scopedThemeVarsCss(themeVarDecls(baseVc), PREVIEW_STAGE_SCOPE, PREVIEW_DARK_SCOPE);
      }, [baseVc]);

      // 漂浮粒子：开关开时直接在预览舞台上跑同一套 96 颗粒子；
      // 颜色烘进 sprite 是一次性的 → 调色板变化必须停旧挂新（否则改色无反应；
      // 重烘指纹由 useFloatingParticles 从色板内容自派生，这里只传常量作用域键）。
      var particlePalette = React.useMemo(function () { return particlePaletteFrom(vc); }, [vc]);
      useFloatingParticles(
        vc.composerParticlesOn === true,
        function () {
          var stage = stageRef.current;
          if (!stage || typeof stage.getBoundingClientRect !== "function") return null;
          var rect = stage.getBoundingClientRect();
          return rect && rect.width > 0 ? rect : null;
        },
        function () { return layerRef.current; },
        particlePalette,
        "preview",
        function () { return darkRef.current; },
      );

      return React.createElement(
        "div",
        { className: "dts-preview", "data-dts-part": "preview", "data-dts-appearance": appearance.dark ? "dark" : "light", style: appearance.tokens },
        React.createElement("style", {
          "data-dts-part": "preview-vars",
          key: "preview-vars",
          dangerouslySetInnerHTML: { __html: previewVarsCss },
        }),
        React.createElement(
          "div",
          { className: "dts-preview__tools", "data-dts-part": "preview-tools" },
          React.createElement("span", null, t("预览")),
          React.createElement("div", { className: "dts-preview__appearance", role: "group", "aria-label": t("外观") },
            [ { value: "light", label: "浅色" }, { value: "dark", label: "深色" }, { value: "system", label: "跟随系统" } ].map(function (option) {
              return React.createElement(UI.Button, { key: option.value, size: "sm", variant: appearanceState[0] === option.value ? "primary" : "ghost",
                "aria-pressed": appearanceState[0] === option.value, onClick: function () { appearanceState[1](option.value); } }, t(option.label));
            })),
        ),
        React.createElement(
          "div",
          {
            className: "dts-preview__stage",
            "data-dts-part": "preview-stage",
            "data-dts-backdrop": vc.composerBorderOn === true ? "1" : undefined,
            "data-dts-glow": vc.composerGlowOn === true ? "1" : undefined,
            // 舞台外观：亮暗两块变量（描边/渐变/fg）全由上面的 previewVarsCss 与
            // 20-styles 的舞台规则按该属性选择，组件不再内联覆写任何变量。
            "data-dts-appearance": appearance.dark ? "dark" : "light",
            ref: stageRef,
          },
          React.createElement("div", {
            className: "dts-preview__layers",
            "data-dts-part": "preview-layers",
            "aria-hidden": "true",
            ref: layerRef,
          }),
          (vc.sliderOn === true || vc.menuTextColor === true) ? React.createElement(
            UI.MenuSurface,
            { className: "dts-preview__menu", "data-dts-part": "preview-menu" },
            React.createElement("div", { className: "dts-preview__menuLabel" },
              React.createElement("span", null, t("思考档位")),
              React.createElement("span", { "data-dts-part": "preview-menu-value", style: { color: menuEffortTextColor(vc, display) || undefined } }, levels[index].name)),
            vc.sliderOn === true ? React.createElement(
            "div",
            { className: "dts-slider", "data-dts-part": "preview-slider", "data-disabled": "false", ref: previewSliderRef },
            sliderVisualNodes({
              levels: levels,
              index: index,
              display: display,
              disabled: false,
              vc: vc,
              hoveredIndex: hovered,
            }),
            React.createElement("input", {
              type: "range",
              className: "dts-range",
              "data-dts-part": "preview-range",
              min: 0,
              max: Math.max(0, levelCount - 1),
              step: 1,
              value: index,
              "aria-label": t("思考档位"),
              // 受控 range 无 preventDefault：拖动/键盘的值变化都由 onChange 提交
              onChange: function (event) { setIndex(Number(event.currentTarget.value)); },
              onPointerMove: function (event) {
                // 几何或档位数可能变化，同坐标也要重新判定；命中不变时不重渲染。
                var next = hoveredStopIndex(event.currentTarget.getBoundingClientRect(), event.clientX, event.pointerType, levelCount);
                if (next !== hovered) setHovered(next);
              },
              onPointerLeave: function () { setHovered(-1); },
            }),
            ) : null,
          ) : null,
          React.createElement(
            UI.Button,
            {
              className: "dts-preview__seat",
              variant: "ghost", size: "sm", type: "button",
              "data-dts-part": "preview-seat",
              "data-dts-seat": seatModel.border ? "1" : undefined,
              "data-dts-seat-glow": seatModel.glow ? "1" : undefined,
            },
            t("请选择模型"),
            seatModel.meter ? React.createElement(
              "span",
              { className: SEAT_CLASS, "data-dts-part": "preview-seat-think", "aria-hidden": "true" },
              React.createElement(
                "span",
                { className: SEAT_METER_CLASS },
                React.createElement("span", {
                  className: SEAT_METER_FILL_CLASS,
                  "data-on": seatModel.on ? "1" : "0",
                  style: {
                    height: seatModel.pct + "%",
                    background: display.filled ? seatModel.color : undefined,
                  },
                }),
              ),
            ) : null,
            React.createElement(
              "span",
              {
                className: "dts-preview__seatEffort",
                style: seatModel.textColor !== "" ? { color: seatModel.textColor } : undefined,
              },
              levels[index].name,
            ),
          ),
        ),
        themeSliderRow(
          t("档位数"), String(count),
          React.createElement("input", {
            type: "range", className: "dts-card__range", min: PREVIEW_LEVELS_MIN, max: PREVIEW_LEVELS_MAX, step: 1, value: count,
            "aria-label": t("档位数"),
            onChange: function (event) { setShape(Number(event.currentTarget.value)); },
          }),
          "preview-count", { "data-dts-part": "preview-count" },
        ),
        props.actions,
      );
    }

    /* ── 卡片控件助手 ── */
    function themeSectionTitle(text) {
      return React.createElement("div", { className: "dts-card__sectionTitle" }, text);
    }
    function settingsGroup(key, children) {
      return React.createElement("div", { className: "dts-card__group", key: key }, children);
    }
    function settingsInlineGrid(key, children) {
      return React.createElement("div", { className: "dts-card__inlineGrid", key: key }, children);
    }
    /** 多选一沿用官方按钮；每个选项可键盘聚焦并通过 aria-pressed 声明选中状态。 */
    function segmentedControl(label, value, options, onChange) {
      return React.createElement("div", { className: "dts-card__segments", role: "group", "aria-label": label },
        options.map(function (option) {
          var selected = option.value === value;
          return React.createElement(UI.Button, {
            key: option.value, type: "button", size: "sm", variant: selected ? "primary" : "outline",
            "aria-pressed": selected, onClick: function () { onChange(option.value); },
          }, option.label);
        }));
    }
    function themeFieldRow(label, control, key, tag) {
      return React.createElement(tag || "label", {
        className: "dts-card__field", key: key,
      },
      React.createElement("span", null, label), control);
    }
    /** 数值行：标签 + 实时值同行（拖动即变），整行原生拖动条在下。attrs 透传外层
     *  div（预览档位数行的 data-dts-part 标记由此携带）。 */
    function themeSliderRow(labelText, valueText, input, key, attrs) {
      return React.createElement("div", Object.assign({
        className: "dts-card__rowCol", key: key,
      }, attrs),
      React.createElement(
        "div",
        { className: "dts-card__rowHead" },
        React.createElement("span", null, labelText),
        React.createElement("span", { className: "dts-card__val" }, valueText),
      ),
      input);
    }
    /** 保留输入中间态；只把合法颜色写入草稿。失焦时支持三位简写并还原无效输入。
     *  完整 hex 规则复用 50-algorithms 的 isValidHex（6 位串在库内只此一份）；
     *  hexDraftOk 是输入框中间态的宽容判定（# 可省、允许三位简写）。 */
    function ColorInput(props) {
      var textState = React.useState(props.value);
      var text = textState[0];
      var setText = textState[1];
      React.useEffect(function () { setText(props.value); }, [props.value]);
      var HEX3_RE = /^[0-9a-fA-F]{3}$/;
      function stripped(raw) { return raw.trim().replace(/^#/, ""); }
      function fullHex(raw) {
        var hex = stripped(raw);
        return isValidHex("#" + hex) ? "#" + hex.toLowerCase() : null;
      }
      function hexDraftOk(raw) {
        var hex = stripped(raw);
        return HEX3_RE.test(hex) || isValidHex("#" + hex);
      }
      function finish() {
        var hex = stripped(text);
        if (HEX3_RE.test(hex)) hex = hex.replace(/./g, function (ch) { return ch + ch; });
        var next = fullHex(hex);
        setText(next || props.value);
        if (next && next !== props.value) props.onChange(next);
      }
      var swatch = React.createElement("input", {
        type: "color", className: "dts-card__swatch", value: props.value, "aria-label": props.label,
        onChange: function (event) { setText(event.currentTarget.value); props.onChange(event.currentTarget.value); },
      });
      return React.createElement(UI.Input, {
        type: "text", className: "dts-card__color", icon: swatch, value: text,
        "aria-label": props.label + " HEX", "aria-invalid": text !== "" && !hexDraftOk(text) || undefined,
        spellCheck: false, autoComplete: "off", placeholder: "#RRGGBB",
        onChange: function (event) {
          var raw = event.currentTarget.value;
          setText(raw);
          var next = fullHex(raw);
          if (next && next !== props.value) props.onChange(next);
        },
        onBlur: finish,
        onKeyDown: function (event) { if (event.key === "Enter") event.currentTarget.blur(); },
      });
    }
    function themeColorInput(value, label, onChange, key) {
      return React.createElement(ColorInput, { key: key, value: value, label: label, onChange: onChange });
    }
    /** 插件详情页设置卡片（plugins.bundle.config 插槽渲染）——主题编辑器：
     *  预设二选一（Default / HighSpeed）起步 → 主题字段逐项可调（改动进草稿、
     *  预览即时生效）→ 保存落 localStorage。纯配置插件：不保存多份主题、无自动切换。
     *  三键语义：保存 = 草稿写存储；放弃 = 只丢草稿回已保存值；恢复默认 = 立即清
     *  已保存配置回出厂观感（写存储，无需再保存）。 */
    function PluginSettingsCard() {
      var saved = useSettings();
      var draftState = React.useState(null);
      var draft = draftState[0] || saved;
      var setDraft = draftState[1];
      var errorState = React.useState(false);
      var saveError = errorState[0];
      var setSaveError = errorState[1];
      // 两侧序列化都按引用缓存（settingsCache / patch 各自稳定引用）：
      // 编辑期每个 input tick 的重渲染不再重复 JSON.stringify。
      var savedJson = React.useMemo(function () { return JSON.stringify(saved); }, [saved]);
      var draftJson = React.useMemo(function () { return draftState[0] === null ? null : JSON.stringify(draft); }, [draft]);
      var dirty = draftJson !== null && draftJson !== savedJson;
      var patch = function (p) { setDraft(Object.assign({}, draft, p)); };
      var patchTheme = function (p) {
        setDraft(Object.assign({}, draft, { theme: mergeThemePatch(draft.theme, p) }));
      };
      var vc = effectiveVisual(draft);   // 草稿的扁平投影（开关 + 主题）供预览与行条件
      var th = draft.theme;

      /* checkbox 行的统一构造：结构开关、主题字段开关、反语义开关（max-follow）
         三者只有数据来源与 patch 通道不同，形状只此一份（data-dts-key 供测试/审计）。 */
      var checkboxRow = function (key, checked, onChange, labelText) {
        return React.createElement(
          "div",
          { key: key, className: "dts-card__opt", "data-dts-key": key },
          React.createElement("span", { onClick: function () { onChange(!checked); } }, t(labelText)),
          React.createElement(UI.Switch, { checked: checked, onChange: onChange, label: t(labelText) }),
        );
      };
      /* ── 主题字段的行构造器（新主题字段 = 一行数据声明，不再整块手装）── */
      /** 单段单字段补丁通道（mergeThemePatch 保证段级深合并、不丢其余字段）。 */
      var patchField = function (section, field, value) {
        var p = {};
        p[section] = {};
        p[section][field] = value;
        patchTheme(p);
      };
      var colorPairBox = function (inputs) {
        return React.createElement("span", { className: "dts-card__colorPair" }, inputs);
      };
      /** 单色行（标签 + 一个 color input）。ariaText = 无障碍名（缺省用行标签；
       *  浅色/深色这类重复行标签由调用点显式传完整消歧名）。 */
      var themeColorRow = function (section, field, labelText, key, ariaText) {
        return themeFieldRow(t(labelText), themeColorInput(th[section][field], t(ariaText || labelText), function (v) { patchField(section, field, v); }, key), key, "div");
      };
      /** 色对行（fields = [{ field, key }]；flex 包裹的两个 color input，aria 名在行语境后追加起始/结束色）。 */
      var themeColorPairRow = function (section, fields, labelText, key, ariaText) {
        var accessible = t(ariaText || labelText);
        return themeFieldRow(t(labelText), colorPairBox(fields.map(function (f) {
          var suffix = (f.field === "from" || f.field === "fromDark") ? t("起始色") : (f.field === "to" || f.field === "toDark") ? t("结束色") : f.field;
          return themeColorInput(th[section][f.field], accessible + " " + suffix, function (v) { patchField(section, f.field, v); }, f.key);
        })), key, "div");
      };
      /** 亮/暗双色网格（席位/输入框描边辉光、悬浮粒子配色共用）：section 的亮暗两字段
       *  各一行，aria 名 = 前缀 + 模式词。keys = [网格 key, 亮行 key, 暗行 key]。 */
      var lightDarkColorGrid = function (section, fields, keys, ariaPrefix) {
        return React.createElement("div", { className: "dts-card__colorGrid", key: keys[0] }, [
          themeColorRow(section, fields[0], "浅色", keys[1], ariaPrefix + " " + t("浅色")),
          themeColorRow(section, fields[1], "深色", keys[2], ariaPrefix + " " + t("深色")),
        ]);
      };
      /** 数值行（标签 + fmt 实时值同行，整行原生拖动条在下；min/max/step 与 patch 都走 section.field；
       *  ariaText = 无障碍名，缺省用行标签）。 */
      var themeRangeRow = function (section, field, labelText, min, max, step, fmt, key, ariaText) {
        return themeSliderRow(t(labelText), fmt(th[section][field]), React.createElement("input", {
          type: "range", className: "dts-card__range", min: min, max: max, step: step, value: th[section][field],
          "aria-label": t(ariaText || labelText),
          onChange: function (event) { patchField(section, field, Number(event.currentTarget.value)); },
        }), key);
      };
      /* 开关行（原生 checkbox；结构/触发开关定义在 SETTINGS_SCHEMA） */
      var makeSwitch = function (key) {
        var label = key;
        for (var s = 0; s < SETTINGS_SCHEMA.length; s += 1) {
          if (SETTINGS_SCHEMA[s].key === key) { label = SETTINGS_SCHEMA[s].label; break; }
        }
        return checkboxRow(key, vc[key] === true, function (checked) {
          var p = {};
          p[key] = checked;
          patch(p);
        }, label);
      };
      /* 主题字段的开关行（checkbox 同款；data-dts-key 用主题路径） */
      var makeThemeSwitch = function (path, section, field, labelText) {
        return checkboxRow(path, th[section][field] === true, function (checked) {
          patchField(section, field, checked);
        }, labelText);
      };

      /* 样式预设：载入颜色、装饰与动效参数；气泡节奏可继续单独调整。 */
      var presetRows = [];
      presetRows.push(React.createElement(
        "div",
        { className: "dts-themeBtns", key: "presets" },
        [PRESET_ZCODE_ID, PRESET_HS_ID].map(function (id) {
          var active = draft.activeThemeId === id;
          return React.createElement(UI.Button, {
            type: "button",
            variant: active ? "primary" : "outline", size: "sm",
            key: id,
            "data-dts-preset": id,
            "aria-pressed": active,
            onClick: function () {
              setDraft(Object.assign({}, draft, { activeThemeId: id, theme: presetTheme(id), menuTextColor: true }));
            },
          }, t(id === PRESET_ZCODE_ID ? "默认" : "高速"));
        }),
      ));


      /* 菜单滑杆：开关 → 结构件 → 气泡（子项随开关折叠；气泡参数在主题 bubbles 段） */
      var sliderRows = [];
      var sliderGroupRows = [makeSwitch("sliderOn")];
      var menuTextHeads = [makeSwitch("menuTextColor")];
      var menuTextRows = [];
      if (vc.menuTextColor === true) {
        menuTextHeads.push(themeFieldRow(t("配色"), segmentedControl(t("思考档位") + " " + t("档位文字配色"), th.menuText.mode, [
          { value: "follow", label: t("跟随档位") }, { value: "solid", label: t("固定") },
        ], function (value) { patchTheme({ menuText: { mode: value } }); }), "menu-text-mode", "div"));
        if (th.menuText.mode === "solid") {
          menuTextRows.push(themeFieldRow(t("颜色"), themeColorInput(th.menuText.color,
            t("思考档位") + " " + t("档位文字颜色"), function (v) { patchField("menuText", "color", v); }, "menu-text-color"), "menu-text-color", "div"));
        }
      }
      menuTextRows.unshift(settingsInlineGrid("menu-text-controls", menuTextHeads));
      if (vc.sliderOn !== false) {
        var stopsRows = [makeSwitch("sliderStops")];
        if (vc.sliderStops !== false) stopsRows.push(makeSwitch("sliderStopsHoverGrow"));
        sliderGroupRows.push(settingsGroup("stops-group", [settingsInlineGrid("stops-controls", stopsRows)]));
        var bubbleHeads = [makeSwitch("sliderBubbles")];
        var bubbleRows = [];
        if (vc.sliderBubbles !== false) {
          bubbleHeads.push(themeFieldRow(t("流动方式"), segmentedControl(t("动效流动方式"), th.bubbles.rhythm, [
            { value: "default", label: t("平缓") }, { value: "highspeed", label: t("活跃") },
          ], function (value) { patchTheme({ bubbles: { rhythm: value } }); }), "bubble-rhythm", "div"));
          var bubbleParameters = [];
          bubbleParameters.push(themeRangeRow("bubbles", "count", "数量", BUBBLE_COUNT_MIN, BUBBLE_COUNT_MAX, 1,
            function (v) { return String(v); }, "bubble-count", "动效数量"));
          bubbleParameters.push(themeRangeRow("bubbles", "speed", "速度", BUBBLE_SPEED_MIN, BUBBLE_SPEED_MAX, BUBBLE_SPEED_STEP,
            function (v) { return v.toFixed(2).replace(/(\.\d)0$/, "$1") + "×"; }, "bubble-speed", "动效速度"));
          bubbleParameters.push(themeRangeRow("bubbles", "threshold", "出现位置", 0, 100, 5,
            function (v) { return String(v) + "%"; }, "bubble-threshold", "动效出现位置"));
          bubbleRows.push(React.createElement("div", { className: "dts-card__grid", key: "bubble-parameters" }, bubbleParameters));
        }
        bubbleRows.unshift(settingsInlineGrid("bubble-controls", bubbleHeads));
        sliderGroupRows.push(settingsGroup("bubbles-group", bubbleRows));
      }
      sliderRows.push(settingsGroup("slider-group", sliderGroupRows));
      sliderRows.push(settingsGroup("menu-text-group", menuTextRows));

      /* 颜色：滑杆胶囊/档位名文字/竖条（跟随态）共用同一把采样尺（主题 effort 段） */
      var colorRows = [];
      colorRows.push(themeFieldRow(t("配色"), segmentedControl(t("颜色区间"), th.effort.mode, [
        { value: "solid", label: t("固定") }, { value: "gradient", label: t("渐变") },
      ], function (value) { patchTheme({ effort: { mode: value } }); }), "effort-mode", "div"));
      if (th.effort.mode === "solid") {
        colorRows.push(themeColorRow("effort", "from", "浅色", "effort", "颜色区间"));
        colorRows.push(themeColorRow("effort", "fromDark", "深色", "effort-dark", t("颜色区间") + " " + t("深色")));
      } else {
        colorRows.push(themeColorPairRow("effort",
          [{ field: "from", key: "effort-from" }, { field: "to", key: "effort-to" }], "浅色", "effort", "颜色区间"));
        colorRows.push(themeColorPairRow("effort",
          [{ field: "fromDark", key: "effort-from-dark" }, { field: "toDark", key: "effort-to-dark" }], "深色", "effort-dark", t("颜色区间") + " " + t("深色")));
      }
      var gradientSettings = [];
      gradientSettings.push(themeFieldRow(t("渐变色彩空间"), segmentedControl(t("渐变色彩空间"), th.effort.space, [
        { value: "oklab", label: "OKLab" }, { value: "oklch", label: "OKLCH" }, { value: "srgb", label: "sRGB" },
      ], function (value) { patchTheme({ effort: { space: value } }); }), "space", "div"));
      colorRows.push(settingsInlineGrid("gradient-settings", gradientSettings));
      var customGradientRows = [checkboxRow(
        "theme.maxGradient.follow", th.maxGradient.follow === false,
        function (checked) { patchTheme({ maxGradient: { follow: !checked } }); }, "自定义动效配色"
      )];
      if (th.maxGradient.follow === false) {
        customGradientRows.push(themeFieldRow(t("配色"), segmentedControl(t("动效配色"), th.maxGradient.mode, [
          { value: "solid", label: t("固定") }, { value: "gradient", label: t("渐变") },
        ], function (value) { patchTheme({ maxGradient: { mode: value } }); }), "max-mode", "div"));
        if (th.maxGradient.mode === "solid") {
          customGradientRows.push(themeColorRow("maxGradient", "from", "浅色", "max", "动效配色"));
          customGradientRows.push(themeColorRow("maxGradient", "fromDark", "深色", "max-dark", t("动效配色") + " " + t("深色")));
        } else {
          customGradientRows.push(themeColorPairRow("maxGradient",
            [{ field: "from", key: "max-from" }, { field: "to", key: "max-to" }], "浅色", "max", "渐变色对"));
          customGradientRows.push(themeColorPairRow("maxGradient",
            [{ field: "fromDark", key: "max-from-dark" }, { field: "toDark", key: "max-to-dark" }], "深色", "max-dark", t("渐变色对") + " " + t("深色")));
        }
      }
      colorRows.push(settingsGroup("custom-gradient-group", customGradientRows));

      /* 模型选框：Think 样式（竖条）/文字换色/描边/辉光 互相独立 */
      var seatRows = [];
      var meterHeads = [makeSwitch("seatThink")];
      var meterRows = [];
      if (vc.seatThink !== false) {
        meterHeads.push(themeFieldRow(t("配色"), segmentedControl(t("竖条配色"), th.meter.mode, [
          { value: "follow", label: t("跟随档位") }, { value: "solid", label: t("固定") }, { value: "custom", label: t("渐变") },
        ], function (value) { patchTheme({ meter: { mode: value } }); }), "meter-mode", "div"));
        if (th.meter.mode === "solid") {
          meterRows.push(themeColorRow("meter", "from", "颜色", "meter-color"));
        } else if (th.meter.mode === "custom") {
          meterRows.push(themeColorPairRow("meter",
            [{ field: "from", key: "meter-from" }, { field: "to", key: "meter-to" }], "色对", "meter-colors"));
        }
      }
      meterRows.unshift(settingsInlineGrid("meter-controls", meterHeads));
      seatRows.push(settingsGroup("meter-group", meterRows));
      var textHeads = [makeSwitch("seatTextColor")];
      var textRows = [];
      if (vc.seatTextColor !== false) {
        textHeads.push(themeFieldRow(t("配色"), segmentedControl(t("档位文字配色"), th.text.mode, [
          { value: "follow", label: t("跟随档位") }, { value: "solid", label: t("固定") },
        ], function (value) { patchTheme({ text: { mode: value } }); }), "text-mode", "div"));
        if (th.text.mode === "solid") {
          textRows.push(themeColorRow("text", "color", "颜色", "text-color", "档位文字颜色"));
        }
      }
      textRows.unshift(settingsInlineGrid("text-controls", textHeads));
      seatRows.push(settingsGroup("text-group", textRows));
      function ambienceGroup(section, field, label, prefix) {
        var rows = [makeThemeSwitch("theme." + section + "." + field + "On", section, field + "On", label)];
        if (th[section][field + "On"] === true) {
          rows.push(lightDarkColorGrid(section,
            [field + "Light", field + "Dark"],
            [section + "-" + field + "-colors", section + "-" + field + "-light", section + "-" + field + "-dark"],
            t(prefix) + " " + t(label)));
        }
        return settingsGroup(section + "-" + field + "-group", rows);
      }
      seatRows.push(ambienceGroup("seat", "border", "描边", "模型选框"));
      seatRows.push(ambienceGroup("seat", "glow", "辉光", "模型选框"));

      /* 输入框：描边、辉光和粒子分别配置。 */
      var composerRows = [];
      composerRows.push(ambienceGroup("composer", "border", "描边", "输入框"));
      composerRows.push(ambienceGroup("composer", "glow", "辉光", "输入框"));
      var particleRows = [makeThemeSwitch("theme.composer.particlesOn", "composer", "particlesOn", "悬浮粒子")];
      if (th.composer.particlesOn !== false) {
        particleRows.push(lightDarkColorGrid("composer",
          ["particlesLight", "particlesDark"],
          ["particle-colors", "particle-light", "particle-dark"],
          t("输入框") + " " + t("悬浮粒子")));
      }
      composerRows.push(settingsGroup("particle-group", particleRows));

      var presetSection = React.createElement("div", { className: "dts-card__section", key: "sec-preset" },
        themeSectionTitle(t("样式预设")),
        presetRows,
      );
      var sliderSection = React.createElement("div", { className: "dts-card__section", key: "sec-slider" },
        themeSectionTitle(t("思考档位")),
        sliderRows,
      );
      var colorSection = React.createElement("div", { className: "dts-card__section", key: "sec-color" },
        themeSectionTitle(t("颜色")),
        colorRows,
      );
      var seatSection = React.createElement("div", { className: "dts-card__section", key: "sec-seat" },
        themeSectionTitle(t("模型选框")),
        seatRows,
      );
      var composerSection = React.createElement("div", { className: "dts-card__section", key: "sec-composer" },
        themeSectionTitle(t("输入框")),
        composerRows,
      );

      var actions = React.createElement(
          "div",
          { className: "dts-card__actions" },
          saveError ? React.createElement("span", { className: "dts-card__error", role: "alert" }, t("保存失败，请重试")) : null,
          React.createElement(UI.Button, {
            type: "button",
            variant: "outline", size: "sm",
            // 恢复默认 = 立即重置已保存配置（写存储，界面即刻回出厂观感）；
            // 放弃 = 只丢草稿回到已保存值——两者语义不同，没保存过时结果才恰好一样。
            onClick: function () {
              try { resetSettings(); setDraft(null); setSaveError(false); } catch (error) { setSaveError(true); }
            },
          }, t("恢复默认")),
          dirty ? React.createElement(UI.Button, {
            type: "button", variant: "ghost", size: "sm", className: "dts-card__discard",
            onClick: function () { setDraft(null); setSaveError(false); },
          }, t("放弃")) : null,
          React.createElement(UI.Button, {
            type: "button", variant: "primary", size: "sm", className: "dts-card__save", disabled: dirty === false,
            onClick: function () {
              try { writeSettings(draft); setDraft(null); setSaveError(false); } catch (error) { setSaveError(true); }
            },
          }, t(dirty === true ? "保存" : "已保存")),
        );
      return React.createElement(
        "div",
        { className: "dts-card", "data-dts-part": "settings-card" },
        React.createElement(SliderPreview, { vc: vc, actions: actions }),
        presetSection,
        colorSection,
        sliderSection,
        seatSection,
        composerSection,
      );
    }
    /* ════════════════════════════ 插件接线 ════════════════════════════ */

    /**
     * 六个服务都是官方客户端插件已经在用的（参考实现的事故教训：`remote` /
     * `remote.session` 少声明会让 directoryFor 在会话作用域就绪前长期失败 →
     * 档位列表恒为空）。ModuleLoader 靠 exports.inject 知道该给 ctx 装哪些服务。
     */
    var inject = ["slots", "sessions", "modelDirectories", "remote", "remote.session", "locale"];

    function apply(ctx) {
      installStyles();
      applyThemeVars(visualDefaults());   // 幂等首刷：元素已在工厂期建好并被加载器认领
      // 官方规范：词典注册进 DSH locale 服务；语言选择/回退/插值归宿主管理。
      localeService = ctx.locale || null;
      try {
        if (ctx.locale && typeof ctx.locale.register === "function") {
          if (typeof ctx.effect === "function") ctx.effect(function () { return ctx.locale.register(LOCALE_NS, DICTS); }, "think-slider.locale");
          else ctx.locale.register(LOCALE_NS, DICTS);
        }
        if (ctx.locale && typeof ctx.locale.bind === "function") boundT = ctx.locale.bind(LOCALE_NS);
      } catch (error) {
        boundT = null;
      }
      // 插件详情页的设置卡片（plugins.bundle.config 插槽；key = 包名）。
      try {
        ctx.slots.inject("plugins.bundle.config", function () {
          return ctx.slots.register(
            { name: "plugins.bundle.config", key: PACKAGE_ID, locale: LOCALE_NS },
            PluginSettingsCard,
          );
        });
      } catch (error) {
        try { console.error("[" + PACKAGE_ID + "] 详情页设置卡片注册失败：", error); } catch (e) { /* 忽略 */ }
      }
      try {
        ctx.slots.inject(SLOT_NAME, function () {
          return ctx.slots.register(
            {
              name: SLOT_NAME,
              id: ENTRY_ID,
              order: ENTRY_ORDER,
              label: function () { return "Think"; },
              // 会话 id 的第二条来路（标准 props 一般已经带了；两条都走 props.sessionId）。
              inject: function (passedSessionId) { return { sessionId: passedSessionId }; },
            },
            function SlotComponent(slotProps) {
              return React.createElement(HighSpeedPanel, Object.assign({}, slotProps, { __ctx: ctx }));
            },
          );
        });
      } catch (error) {
        try { console.error("[" + PACKAGE_ID + "] 插槽注册失败，控件不会出现：", error); } catch (e) { /* 忽略 */ }
      }
    }

    installStyles();
    // 变量覆盖层也必须在**工厂执行期**首建：加载器只认领工厂期内注入的未标记
    // <style>（claimStyles），apply()/effect 期创建的不会进清册——卸载/禁用后就
    // 会留在页面里（死 CSS 变量，刷新才消失）。这里先建好元素，后续 applyThemeVars
    // 原地更新同一元素，卸载时随认领清册一并移除。
    applyThemeVars(visualDefaults());

    exports.apply = apply;
    exports.inject = inject;
    // 离线测试用的接缝（纯函数 + 桥 + 组件本身）。运行时无副作用。
    // 只导出测试真正访问的键（bundle.test 走产物文本抽取，不经这里）；
    // 其余内部符号不加——接缝清单只增不减会让真正的测试契约埋在噪音里。
    exports.__internals = {
      translate: t,
      HighSpeedPanel: HighSpeedPanel,
      PluginSettingsCard: PluginSettingsCard,
      createDirectoryAccess: createDirectoryAccess,
      createCommitController: createCommitController,
      effectiveEffortId: effectiveEffortId,
      effortPresentation: effortPresentation,
      levelsOf: levelsOf,
      makePreviewLevels: makePreviewLevels,
      officialPreviewTokens: officialPreviewTokens,
      maxPairOf: maxPairOf,
      meterBackgroundFor: meterBackgroundFor,
      playFloatingParticles: playFloatingParticles,
      readSettings: readSettings,
      resetSettings: resetSettings,
      visualDefaults: visualDefaults,
      writeSettings: writeSettings,
    };

    return module.exports;
  },
});
