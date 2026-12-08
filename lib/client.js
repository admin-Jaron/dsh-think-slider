/**
 * dsh-think-slider — 客户端半边（2026-12-02 官方一比一轮定稿）
 *
 * 把 ZCode 的推理档位 UI 搬进 DSH（纯配置插件）：
 *   1. 菜单滑杆（composer-thought-slider）：胶囊轨道 + 白色圆钮 + 档位圆点 +
 *      气泡动效（顶格冒泡；数量/速度/阈值可配）+ oklch/oklab 渐变填充；
 *   2. 模型选框 Think 样式（ComposerThoughtIndicator）：能量竖条（300ms 弹性
 *      回填）+ 档位名采样色换色，挂在官方模型按钮上；
 *   3. 样式全部走主题模型：ZCode / HighSpeed 两套预设起步，详情页逐项可调；
 *      无模型自动切换（自动 HighSpeed 已按需求移除）。
 *
 * 锚点全用语义属性：button[aria-haspopup][aria-expanded][aria-controls]、
 * button[role=menuitem]、[data-composer-card]。认不出就不注入（fail-open）。
 * 数据路径：directoryFor(sessionId).store 读，directory.select({ provider, model,
 * reasoningEffort }) 写，useSyncExternalStore 订阅；提交管道为自有实现（松手才
 * 提交、超时回滚、单飞 + 排队最新值）。共存守卫：行里已有 .ces-inline / .sse-inline
 * 就让位，不与 effort 滑块插件打架。
 */
window.__ModuleLoader__.load({
  id: "dsh-think-slider",
  factory: function (require) {
    var module = { exports: {} };
    var exports = module.exports;

    var React = require("react");
    var ReactDOM = require("react-dom");

    var PACKAGE_ID = "dsh-think-slider";
    /** 不可见锚点注册进 conversation.input.right：每会话拿 sessionId 与 ctx 的立足点。 */
    var SLOT_NAME = "conversation.input.right";
    var ENTRY_ID = "dsh-think-slider";
    var ENTRY_ORDER = 46;
    /** 「加高那一行的上下内距」，让滑杆折行到第二行并铺满整行宽度。 */
    var ROW_PADDING_BLOCK = "10px";
    /** 官方那一行的行标签（多语言形状锚点；认不出就不注入，绝不猜）。 */
    var EFFORT_ROW_LABELS = ["推理等级", "Effort", "強度", "推論の強さ", "Esfuerzo", "Effort de raisonnement", "Aufwand", "Усилие", "Интенсивность рассуждений", "Esforço"];
    /** 提交后等宿主真实回报的上限；超时回滚并提示，不假装已生效。 */
    var COMMIT_DEADLINE_MS = 10000;
    /** 目录解析失败时的退避重试序列（毫秒；之后保持末尾间隔）。 */
    var RETRY_DELAYS = [60, 240, 540, 960, 1500, 3000, 3000];
    /* ── 跨 JS/CSS 共享的视觉常量（定义在首模块，20-styles 拼接 CSS 与
       50-algorithms 的几何计算都引用这里——两侧天然同源，改一处全局生效）── */
    /** 滑杆 thumb 直径（20-styles 的 thumb/range-thumb 宽高与 50-algorithms 的行进区宽度同源）。 */
    var THUMB_W_PX = 28;
    /** 首尾档位圆心内缩（= thumb 半径；CSS stops 左右内缩与拖拽/悬停命中判定同源）。 */
    var STOP_INSET_PX = 14;
    /** 粒子层淡入淡出时长（ZCode 444ms；20-styles 的过渡与 80-particles 的拆画布延迟同源）。 */
    var PARTICLE_FADE_MS = 444;

    /* ════ i18n：词典注册进 DSH locale 服务，中文即源键 ════ */

    var LOCALE_NS = "dsh-think-slider";

    var DICT_EN = {
      "默认档位": "Default",
      "恢复默认": "Reset to defaults",
      "主题预设": "Theme preset",
      "HighSpeed": "HighSpeed",
      "模型选框": "Model selector",
      "菜单滑杆": "Menu slider",
      "请选择模型": "Select model",
      "保存": "Save",
      "放弃": "Discard",
      "已保存": "Saved",
      "颜色": "Colors",
      "档位名文字换色": "Effort text color",
      "颜色区间": "Color range",
      "渐变色彩空间": "Gradient color space",
      "渐变阈值": "Gradient threshold",
      "渐变色对": "Gradient color pair",
      "竖条色对": "Meter color pair",
      "竖条配色": "Meter colors",
      "悬浮粒子": "Floating particles",
      "描边": "Outline",
      "气泡速度": "Bubble speed",
      "气泡数量": "Bubble count",
      "气泡阈值": "Bubble threshold",
      "聊天框": "Composer",
      "辉光": "Glow",
      "自定义渐变色对": "Custom gradient pair",
      "圆点悬停放大": "Dot grow on hover",
      "档位圆点": "Level dots",
      "能量竖条": "Energy meter",
      "跟随": "Follow",
      "气泡动效": "Bubble effect",
      "纯色": "Solid",
      "渐变": "Gradient",
      "竖条颜色": "Meter color",
      "粒子亮色": "Particles (light)",
      "粒子暗色": "Particles (dark)",
      "描边亮色": "Outline (light)",
      "描边暗色": "Outline (dark)",
      "菜单推理档位滑杆": "Reasoning slider in the model menu",
      "思考档位": "Think level",
      "档位切换失败": "Level change failed",
      "档位切换超时，宿主未回报结果（已回滚显示）": "Level change timed out; display rolled back",
      "模型目录尚未就绪，无法写入档位": "Model directory not ready; level not written",
      "模型目录不可用，档位未写入": "Model directory unavailable; level not written",
      "档位数": "Levels",
      "实时预览": "Live preview",
      "locale.code": "en",
    };

    var DICT_JA = {
      "默认档位": "デフォルト",
      "恢复默认": "デフォルトに戻す",
      "主题预设": "テーマプリセット",
      "模型选框": "モデルセレクター",
      "菜单滑杆": "メニューのスライダー",
      "请选择模型": "モデルを選択",
      "保存": "保存",
      "放弃": "破棄",
      "已保存": "保存済み",
      "颜色": "カラー",
      "档位名文字换色": "レベル文字の色",
      "颜色区间": "カラーレンジ",
      "渐变色彩空间": "グラデーション色空間",
      "渐变阈值": "グラデーションしきい値",
      "渐变色对": "グラデーション色ペア",
      "竖条色对": "メーターの色ペア",
      "竖条配色": "メーター色",
      "悬浮粒子": "浮遊粒子",
      "描边": "アウトライン",
      "气泡速度": "バブル速度",
      "气泡数量": "バブル数",
      "气泡阈值": "バブルしきい値",
      "聊天框": "入力欄",
      "辉光": "グロー",
      "自定义渐变色对": "カスタム・グラデーションペア",
      "圆点悬停放大": "ドットのホバー拡大",
      "档位圆点": "レベルドット",
      "能量竖条": "エネルギーバー",
      "跟随": "フォロー",
      "气泡动效": "バブルアニメーション",
      "纯色": "単色",
      "渐变": "グラデーション",
      "竖条颜色": "メーター色",
      "粒子亮色": "パーティクル（ライト）",
      "粒子暗色": "パーティクル（ダーク）",
      "描边亮色": "アウトライン（ライト）",
      "描边暗色": "アウトライン（ダーク）",
      "菜单推理档位滑杆": "メニュー内の推論レベルスライダー",
      "思考档位": "思考レベル",
      "档位切换失败": "レベル切替に失敗しました",
      "档位切换超时，宿主未回报结果（已回滚显示）": "レベル切替がタイムアウトしました（表示をロールバック）",
      "模型目录尚未就绪，无法写入档位": "モデルディレクトリが未準備のため、レベルを書き込めません",
      "模型目录不可用，档位未写入": "モデルディレクトリが利用不可のため、レベルは未書き込み",
      "档位数": "レベル数",
      "实时预览": "ライブプレビュー",
    };

    var DICT_ES = {
      "默认档位": "Predeterminado",
      "恢复默认": "Restaurar valores",
      "主题预设": "Preset de tema",

      "模型选框": "Selector de modelo",
      "菜单滑杆": "Deslizador del menú",
      "请选择模型": "Selecciona un modelo",
      "保存": "Guardar",
      "放弃": "Descartar",
      "已保存": "Guardado",
      "颜色": "Colores",
      "档位名文字换色": "Color del texto de nivel",
      "颜色区间": "Rango de color",
      "渐变色彩空间": "Espacio de color del degradado",
      "渐变阈值": "Umbral del degradado",
      "渐变色对": "Par de colores del degradado",
      "竖条色对": "Par de colores del medidor",
      "竖条配色": "Color del medidor",
      "悬浮粒子": "Partículas flotantes",
      "描边": "Contorno",
      "气泡速度": "Velocidad de burbujas",
      "气泡数量": "Número de burbujas",
      "气泡阈值": "Umbral de burbujas",
      "聊天框": "Cuadro de chat",
      "辉光": "Resplandor",
      "自定义渐变色对": "Par de degradado personalizado",
      "圆点悬停放大": "Ampliar puntos al pasar el cursor",
      "档位圆点": "Puntos de nivel",
      "能量竖条": "Medidor de energía",
      "跟随": "Seguir",
      "气泡动效": "Efecto de burbujas",
      "纯色": "Color sólido",
      "渐变": "Degradado",
      "竖条颜色": "Color del medidor",
      "粒子亮色": "Partículas (claro)",
      "粒子暗色": "Partículas (oscuro)",
      "描边亮色": "Contorno (claro)",
      "描边暗色": "Contorno (oscuro)",
      "菜单推理档位滑杆": "Deslizador de razonamiento en el menú",
      "思考档位": "Nivel de pensamiento",
      "档位切换失败": "Error al cambiar de nivel",
      "档位切换超时，宿主未回报结果（已回滚显示）": "El cambio de nivel agotó el tiempo; se revirtió la vista",
      "模型目录尚未就绪，无法写入档位": "Directorio de modelos no listo; nivel no escrito",
      "模型目录不可用，档位未写入": "Directorio de modelos no disponible; nivel no escrito",
      "档位数": "Niveles",
      "实时预览": "Vista previa en vivo",
    };

    var DICT_FR = {
      "默认档位": "Par défaut",
      "恢复默认": "Rétablir les valeurs",
      "主题预设": "Préréglage de thème",

      "模型选框": "Sélecteur de modèle",
      "菜单滑杆": "Curseur du menu",
      "请选择模型": "Sélectionnez un modèle",
      "保存": "Enregistrer",
      "放弃": "Abandonner",
      "已保存": "Enregistré",
      "颜色": "Couleurs",
      "档位名文字换色": "Couleur du texte de niveau",
      "颜色区间": "Plage de couleurs",
      "渐变色彩空间": "Espace colorimétrique du dégradé",
      "渐变阈值": "Seuil du dégradé",
      "渐变色对": "Paire de couleurs du dégradé",
      "竖条色对": "Paire de couleurs de la jauge",
      "竖条配色": "Couleurs du compteur",
      "悬浮粒子": "Particules flottantes",
      "描边": "Contour",
      "气泡速度": "Vitesse des bulles",
      "气泡数量": "Nombre de bulles",
      "气泡阈值": "Seuil des bulles",
      "聊天框": "Zone de chat",
      "辉光": "Lueur",
      "自定义渐变色对": "Paire de dégradé personnalisée",
      "圆点悬停放大": "Agrandir les points au survol",
      "档位圆点": "Points de niveau",
      "能量竖条": "Jauge d'énergie",
      "跟随": "Suivre",
      "气泡动效": "Effet de bulles",
      "纯色": "Couleur unie",
      "渐变": "Dégradé",
      "竖条颜色": "Couleur de la jauge",
      "粒子亮色": "Particules (clair)",
      "粒子暗色": "Particules (sombre)",
      "描边亮色": "Contour (clair)",
      "描边暗色": "Contour (sombre)",
      "菜单推理档位滑杆": "Curseur de raisonnement dans le menu",
      "思考档位": "Niveau de réflexion",
      "档位切换失败": "Échec du changement de niveau",
      "档位切换超时，宿主未回报结果（已回滚显示）": "Changement de niveau expiré ; affichage rétabli",
      "模型目录尚未就绪，无法写入档位": "Annuaire de modèles non prêt ; niveau non écrit",
      "模型目录不可用，档位未写入": "Annuaire de modèles indisponible ; niveau non écrit",
      "档位数": "Niveaux",
      "实时预览": "Aperçu en direct",
    };

    var DICT_DE = {
      "默认档位": "Standard",
      "恢复默认": "Zurücksetzen",
      "主题预设": "Design-Vorlage",

      "模型选框": "Modellauswahl",
      "菜单滑杆": "Menü-Regler",
      "请选择模型": "Modell auswählen",
      "保存": "Speichern",
      "放弃": "Verwerfen",
      "已保存": "Gespeichert",
      "颜色": "Farben",
      "档位名文字换色": "Stufentext-Farbe",
      "颜色区间": "Farbbereich",
      "渐变色彩空间": "Farbraum des Verlaufs",
      "渐变阈值": "Verlaufsschwelle",
      "渐变色对": "Farbpaar des Verlaufs",
      "竖条色对": "Farbpaar des Balkens",
      "竖条配色": "Meter-Farben",
      "悬浮粒子": "Schwebende Partikel",
      "描边": "Umriss",
      "气泡速度": "Blasengeschwindigkeit",
      "气泡数量": "Blasenanzahl",
      "气泡阈值": "Blasenschwelle",
      "聊天框": "Chatfeld",
      "辉光": "Glühen",
      "自定义渐变色对": "Eigenes Farbpaar für den Verlauf",
      "圆点悬停放大": "Punkte beim Hover vergrößern",
      "档位圆点": "Stufenpunkte",
      "能量竖条": "Energieanzeige",
      "跟随": "Folgen",
      "气泡动效": "Blaseneffekt",
      "纯色": "Einfarbig",
      "渐变": "Farbverlauf",
      "竖条颜色": "Anzeigenfarbe",
      "粒子亮色": "Partikel (hell)",
      "粒子暗色": "Partikel (dunkel)",
      "描边亮色": "Umriss (hell)",
      "描边暗色": "Umriss (dunkel)",
      "菜单推理档位滑杆": "Begründungs-Regler im Menü",
      "思考档位": "Denkstufe",
      "档位切换失败": "Stufenwechsel fehlgeschlagen",
      "档位切换超时，宿主未回报结果（已回滚显示）": "Stufenwechsel-Timeout; Anzeige zurückgerollt",
      "模型目录尚未就绪，无法写入档位": "Modellverzeichnis nicht bereit; Stufe nicht geschrieben",
      "模型目录不可用，档位未写入": "Modellverzeichnis nicht verfügbar; Stufe nicht geschrieben",
      "档位数": "Stufen",
      "实时预览": "Live-Vorschau",
    };

    var DICT_RU = {
      "默认档位": "По умолчанию",
      "恢复默认": "Сбросить",
      "主题预设": "Пресет темы",
      "模型选框": "Выбор модели",
      "菜单滑杆": "Ползунок в меню",
      "请选择模型": "Выберите модель",
      "保存": "Сохранить",
      "放弃": "Отменить",
      "已保存": "Сохранено",
      "颜色": "Цвета",
      "档位名文字换色": "Цвет текста уровня",
      "颜色区间": "Цветовой диапазон",
      "渐变色彩空间": "Цветовое пространство градиента",
      "渐变阈值": "Порог градиента",
      "渐变色对": "Пара цветов градиента",
      "竖条色对": "Пара цветов индикатора",
      "竖条配色": "Цвета индикатора",
      "悬浮粒子": "Парящие частицы",
      "描边": "Обводка",
      "气泡速度": "Скорость пузырьков",
      "气泡数量": "Количество пузырьков",
      "气泡阈值": "Порог пузырьков",
      "聊天框": "Поле чата",
      "辉光": "Свечение",
      "自定义渐变色对": "Своя пара цветов градиента",
      "圆点悬停放大": "Увеличение точек при наведении",
      "档位圆点": "Точки уровней",
      "能量竖条": "Шкала энергии",
      "跟随": "Вслед за капсулой",
      "气泡动效": "Эффект пузырьков",
      "纯色": "Сплошной",
      "渐变": "Градиент",
      "竖条颜色": "Цвет шкалы",
      "粒子亮色": "Частицы (светлые)",
      "粒子暗色": "Частицы (тёмные)",
      "描边亮色": "Обводка (светлая)",
      "描边暗色": "Обводка (тёмная)",
      "菜单推理档位滑杆": "Ползунок уровня рассуждений в меню",
      "思考档位": "Уровень размышления",
      "档位切换失败": "Не удалось сменить уровень",
      "档位切换超时，宿主未回报结果（已回滚显示）": "Истекло время смены уровня; показ откатен",
      "模型目录尚未就绪，无法写入档位": "Каталог моделей не готов; уровень не записан",
      "模型目录不可用，档位未写入": "Каталог моделей недоступен; уровень не записан",
      "档位数": "Уровней",
      "实时预览": "Живой предпросмотр",
    };

    var DICT_PT = {
      "默认档位": "Padrão",
      "恢复默认": "Restaurar padrões",
      "主题预设": "Predefinição de tema",

      "模型选框": "Seletor de modelo",
      "菜单滑杆": "Controle no menu",
      "请选择模型": "Selecione um modelo",
      "保存": "Salvar",
      "放弃": "Descartar",
      "已保存": "Salvo",
      "颜色": "Cores",
      "档位名文字换色": "Cor do texto de nível",
      "颜色区间": "Faixa de cor",
      "渐变色彩空间": "Espaço de cor do degradado",
      "渐变阈值": "Limiar do degradado",
      "渐变色对": "Par de cores do degradado",
      "竖条色对": "Par de cores do medidor",
      "竖条配色": "Cores do medidor",
      "悬浮粒子": "Partículas flutuantes",
      "描边": "Contorno",
      "气泡速度": "Velocidade das bolhas",
      "气泡数量": "Número de bolhas",
      "气泡阈值": "Limite das bolhas",
      "聊天框": "Caixa de chat",
      "辉光": "Brilho",
      "自定义渐变色对": "Par de degradado personalizado",
      "圆点悬停放大": "Ampliar pontos ao passar o cursor",
      "档位圆点": "Pontos de nível",
      "能量竖条": "Medidor de energia",
      "跟随": "Seguir",
      "气泡动效": "Efeito de bolhas",
      "纯色": "Cor sólida",
      "渐变": "Degradê",
      "竖条颜色": "Cor do medidor",
      "粒子亮色": "Partículas (claro)",
      "粒子暗色": "Partículas (escuro)",
      "描边亮色": "Contorno (claro)",
      "描边暗色": "Contorno (escuro)",
      "菜单推理档位滑杆": "Controle de raciocínio no menu",
      "思考档位": "Nível de pensamento",
      "档位切换失败": "Falha ao trocar de nível",
      "档位切换超时，宿主未回报结果（已回滚显示）": "Troca de nível expirou; exibição revertida",
      "模型目录尚未就绪，无法写入档位": "Diretório de modelos não pronto; nível não gravado",
      "模型目录不可用，档位未写入": "Diretório de modelos indisponível; nível não gravado",
      "档位数": "Níveis",
      "实时预览": "Pré-visualização ao vivo",
    };

    /** zh = 恒等映射（中文即源键），其余语种 = 恒等底表 + 各自翻译（缺键回落中文原文）。 */
    function identityDict(extra, code) {
      var out = {};
      for (var k in DICT_EN) {
        if (Object.prototype.hasOwnProperty.call(DICT_EN, k) && k !== "locale.code") out[k] = k;
      }
      if (extra) {
        for (var k2 in extra) {
          if (Object.prototype.hasOwnProperty.call(extra, k2)) out[k2] = extra[k2];
        }
      }
      out["locale.code"] = code;
      return out;
    }

    var DICTS = {
      zh: identityDict(null, "zh-CN"),
      en: DICT_EN,
      ja: identityDict(DICT_JA, "ja"),
      es: identityDict(DICT_ES, "es"),
      fr: identityDict(DICT_FR, "fr"),
      de: identityDict(DICT_DE, "de"),
      ru: identityDict(DICT_RU, "ru"),
      pt: identityDict(DICT_PT, "pt"),
    };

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
      var value = dict && Object.prototype.hasOwnProperty.call(dict, key) ? dict[key] : key;
      return params ? interpolate(value, params) : value;
    }
    function t(key, params) {
      if (boundT !== null) {
        try {
          var value = boundT(key, params);
          if (typeof value === "string" && value.length > 0) return value;
        } catch (error) { /* 服务异常走回退 */ }
      }
      return fallbackT(key, params);
    }

    /* ══════════════════════════ 样式（ZCode 一比一移植）═════════════════════════ */

    var CSS = [
      /* 主题令牌：ZCode 的语义色映射到 DSH 的 token；HS 描边/辉光沿用 ZCode 紫。
         四层辉光串聚合成 --dts-*-glow-shadow（引用底层 --dts-*-glow-01..26，
         JS 侧 applyThemeVars 覆写底层变量时组合自动跟随），seat/composer/预览三处共用。 */
      ":root{--dts-blue:var(--dsw-alias-state-business-primary,#4d93f8);--dts-success:var(--dsw-alias-state-success-primary,#22c55e);--dts-fg-10:color-mix(in srgb,var(--dsw-alias-label-primary,#0f1115) 10%,transparent);--dts-fg-26:color-mix(in srgb,var(--dsw-alias-label-primary,#0f1115) 26%,transparent);--dts-max-grad:linear-gradient(270deg in oklch shorter hue,#a855f7 0%,#4d93f8 100%);--dts-z-glow-01:rgb(96 65 255 / 1%);--dts-z-glow-04:rgb(96 65 255 / 4%);--dts-z-glow-15:rgb(96 65 255 / 15%);--dts-z-glow-26:rgb(96 65 255 / 26%);--dts-z-glow-shadow:0 0 3px var(--dts-z-glow-01),0 0 4px var(--dts-z-glow-04),0 0 6.8px var(--dts-z-glow-15),0 0 12px var(--dts-z-glow-26);--dts-seat-border:#6041ff;--dts-seat-glow-01:rgb(96 65 255 / 1%);--dts-seat-glow-04:rgb(96 65 255 / 4%);--dts-seat-glow-15:rgb(96 65 255 / 15%);--dts-seat-glow-26:rgb(96 65 255 / 26%);--dts-seat-glow-shadow:0 0 3px var(--dts-seat-glow-01),0 0 4px var(--dts-seat-glow-04),0 0 6.8px var(--dts-seat-glow-15),0 0 12px var(--dts-seat-glow-26);--dts-composer-border:#6041ff}",
      "body[data-ds-dark-theme]{--dts-z-glow-01:rgb(168 136 242 / 1%);--dts-z-glow-04:rgb(168 136 242 / 4%);--dts-z-glow-15:rgb(168 136 242 / 15%);--dts-z-glow-26:rgb(168 136 242 / 26%);--dts-seat-border:#b392ff;--dts-seat-glow-01:rgb(179 146 255 / 1%);--dts-seat-glow-04:rgb(179 146 255 / 4%);--dts-seat-glow-15:rgb(179 146 255 / 15%);--dts-seat-glow-26:rgb(179 146 255 / 26%);--dts-fg-26:color-mix(in srgb,var(--dsw-alias-label-primary,#e8e9ec) 30%,transparent)}",
      /* ── 模型选框 Think 样式（ZCode：能量竖条 + HS 高级描边挂在 model indicator 上）── */
      ".dts-seat{display:inline-flex;align-items:center;gap:4px}",
      /* 能量竖条：w-1 (4px) + 300ms 弹性回填（spring 过冲曲线来自 ThoughtLevelCycleControl） */
      ".dts-seat__meterFill[data-on='1']{min-height:4px}",
      /* HS 高级描边：挂在模型选框按钮上（HighspeedModelIndicator 的 stable 态），1040ms 过渡 */
      /* 选框描边/辉光组合态：box-shadow 不叠加（后写的整条赢），用组合选择器显式枚举三种状态；
         会话（button）与详情页预览（.dts-preview__seat）同一组规则，逗号并列 */
      ".dts-preview__seat[data-dts-seat='1']:not([data-dts-seat-glow='1']),button[data-dts-seat='1']:not([data-dts-seat-glow='1']){box-shadow:inset 0 0 0 1px var(--dts-seat-border,#6041ff);transition:box-shadow 1040ms ease}",
      ".dts-preview__seat[data-dts-seat-glow='1']:not([data-dts-seat='1']),button[data-dts-seat-glow='1']:not([data-dts-seat='1']){box-shadow:var(--dts-seat-glow-shadow);transition:box-shadow 1040ms ease}",
      ".dts-preview__seat[data-dts-seat='1'][data-dts-seat-glow='1'],button[data-dts-seat='1'][data-dts-seat-glow='1']{box-shadow:inset 0 0 0 1px var(--dts-seat-border,#6041ff),var(--dts-seat-glow-shadow);transition:box-shadow 1040ms ease}",
      /* ── 律动（ZCode 只有静态辉光，这里补上动感）──
         conic 高光沿 1px 描边转圈：@property 角度动画 + 双 mask 留出环带。 */
      /* HS 刻度呼吸：已到达的圆点随律动呼吸（2.4s，与转圈同周期） */
      /* ── 菜单滑杆（composer-thought-slider 一比一）── */
      ".dts-inline{box-sizing:border-box;flex-basis:100%;width:100%;min-width:0;padding:0 2px}",
      ".dts-slider{position:relative;height:32px;width:100%;border-radius:9999px}",
      ".dts-slider[data-disabled='true']{opacity:0.5}",
      ".dts-slider:has(input:focus-visible){outline:2px solid var(--dsw-focus-ring-color,var(--dts-blue));outline-offset:2px}",
      ".dts-slider__visual{position:absolute;inset:0;pointer-events:none}",
      ".dts-slider__track{position:absolute;left:0;right:0;top:4px;height:24px;border-radius:9999px;overflow:hidden;background:var(--dts-fg-10)}",
      ".dts-slider__border{position:absolute;inset:0;border-radius:inherit;border:1px solid var(--dts-fg-10)}",
      /* 填充：纯色绿；MAX 时渐变层淡入（纯色↔渐变不能直接插值，用透明度过渡） */
      ".dts-slider__fill{position:absolute;top:0;bottom:0;left:0;border-radius:9999px;overflow:hidden;background:var(--dts-success);transition:width 120ms ease-out,background-color 200ms ease-out}",
      ".dts-slider__fill::before{content:\"\";position:absolute;inset:0;border-radius:inherit;opacity:0;transition:opacity 200ms ease-out;background:var(--dts-max-grad,linear-gradient(270deg in oklch shorter hue,#4d93f8 0%,#22c55e 100%))}",
      ".dts-slider__fill[data-max='true']::before{opacity:1}",
      ".dts-slider__bubbles{position:absolute;inset:0}",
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
      /* ── HS 输入框氛围（紫描边 + 四层辉光 + 1040ms cubic-bezier(0.45,0,0.55,1)；
          辉光色 = 描边色派生；底色跟宿主聊天框自身背景，不覆盖）── */
      "[data-composer-card][data-dts-backdrop='1']{border:1px solid var(--dts-composer-border,#6041ff) !important;transition:border-color 1040ms cubic-bezier(0.45,0,0.55,1)}",
      "[data-composer-card][data-dts-glow='1']{box-shadow:var(--dts-z-glow-shadow),inset 0 0 24px rgb(96 65 255 / 3%) !important;transition:box-shadow 1040ms cubic-bezier(0.45,0,0.55,1)}",
      /* ── 漂浮粒子层：ZCode 用 444ms 淡入淡出（highspeed-particle-layer；时长与 80-particles 的拆画布延迟同源共享 PARTICLE_FADE_MS）── */
      ".dts-canvas--particles{opacity:0;transition:opacity " + PARTICLE_FADE_MS + "ms cubic-bezier(0.45,0,0.55,1)}",
      /* ── 漂浮粒子画布：非宿主模式回退为固定定位；宿主模式见 --layer（内容之下）── */
      ".dts-canvas{position:fixed;z-index:60;pointer-events:none}",
      /* ZCode：扩散/粒子是壳内背景材质层（内容浮在上面），不是盖住内容的浮层。
         z-index:-1 + 宿主 isolation:isolate → 落在宿主底色之上、内容之下。 */
      ".dts-canvas--layer{position:absolute;left:0;top:0;z-index:-1;border-radius:inherit}",
      ".dts-canvas--layer--deep{z-index:-2}",
      /* 系统「减少动态效果」：气泡、弹性、描边过渡全部静止（ZCode 同款豁免清单） */
      "@media (prefers-reduced-motion: reduce){.dts-slider__bubbles{display:none}.dts-slider__bubble{animation:none}.dts-slider__stop,.dts-slider__thumb,.dts-slider__fill,.dts-slider__fill::before,.dts-seat__meterFill{transition:none}button[data-dts-seat='1'],button[data-dts-seat-glow='1'],[data-composer-card][data-dts-backdrop='1'],[data-composer-card][data-dts-glow='1']{transition:none}}",
      /* ── 设置面板（挂在 body 上，样式必须是全局的）── */
      ".dts-card{display:flex;flex-direction:column;gap:10px;color:var(--dsw-alias-label-primary,#1b1c20)}",
      ".dts-card__opt{display:flex;gap:8px;align-items:center;font-size:13px;cursor:pointer}",
      ".dts-card__actions{display:flex;justify-content:flex-end;gap:8px}",
      ".dts-card button{cursor:pointer;font:inherit;color:inherit;padding:4px 10px;border-radius:6px;border:1px solid rgba(127,127,127,0.35);background:transparent}",
      ".dts-card button:hover{background:rgba(127,127,127,0.14)}",
      ".dts-card__section{margin-top:12px;padding-top:10px;border-top:1px solid rgba(127,127,127,0.18);display:flex;flex-direction:column;gap:6px}",
      ".dts-card__sectionTitle{font-weight:600;font-size:12px;opacity:0.85}",
      ".dts-card__field{display:flex;align-items:center;gap:6px;font-size:12px}",
      ".dts-card__field > span:first-child{flex:0 0 auto;min-width:82px;opacity:0.8}",
      ".dts-card__color{width:30px;height:22px;padding:0;border:1px solid rgba(127,127,127,0.35);border-radius:4px;background:none;cursor:pointer}",
      ".dts-card__select{flex:1;min-width:0;padding:2px 4px;border-radius:4px;background:transparent;color:inherit;border:1px solid rgba(127,127,127,0.35);font:inherit;font-size:12px}",
      /* 数值行：标签 + 实时值一行在上，整行原生拖动条在下（轨道即边界，值跟手显示） */
      ".dts-card__rowCol{display:flex;flex-direction:column;gap:4px}",
      ".dts-card__rowHead{display:flex;justify-content:space-between;align-items:baseline;font-size:12px;opacity:0.85}",
      ".dts-card__val{font-variant-numeric:tabular-nums;opacity:0.9}",
      /* 原生 range：宿主样式会重置 thumb 导致拖不动/看不见 → 显式补回 thumb + 轨道 */
      ".dts-card__range{width:100%;min-width:0;margin:2px 0;accent-color:#4d93f8}",
      ".dts-card__range::-webkit-slider-runnable-track{height:4px;border-radius:9999px;background:rgba(127,127,127,0.30)}",
      ".dts-card__range::-webkit-slider-thumb{appearance:none;-webkit-appearance:none;width:14px;height:14px;margin-top:-5px;border:0;border-radius:50%;background:#4d93f8;cursor:pointer}",
      ".dts-card__range::-moz-range-track{height:4px;border-radius:9999px;background:rgba(127,127,127,0.30)}",
      ".dts-card__range::-moz-range-thumb{width:14px;height:14px;border:0;border-radius:50%;background:#4d93f8;cursor:pointer}",
      ".dts-themeBtns{display:flex;gap:6px}",
      ".dts-themeBtns button{flex:1;padding:6px 0;border-radius:6px;font-weight:600;cursor:pointer;background:transparent;border:1px solid var(--dsw-alias-border-l2,rgba(127,127,140,0.35))}",
      ".dts-themeBtns button[data-active='true']{background:rgba(96,65,255,0.20);border-color:rgba(96,65,255,0.55)}",
      ".dts-card__save{background:var(--dts-composer-border,#6041ff);color:#fff;border:none;padding:6px 18px;border-radius:6px;cursor:pointer;font-weight:600}",
      ".dts-card__save:disabled{opacity:0.45;cursor:default}",
      ".dts-card__discard{padding:6px 12px;border-radius:6px;cursor:pointer}",
      ".dts-preview{position:sticky;top:0;z-index:6;display:flex;flex-direction:column;gap:10px;padding:10px 10px 12px;margin:0 -10px 2px;background:#fff;border-bottom:1px solid rgba(127,127,127,0.25);border-radius:12px 12px 0 0}",
      "body[data-ds-dark-theme] .dts-preview{background:#151515}",
      ".dts-preview__layers{position:absolute;inset:0;z-index:-1;border-radius:inherit;overflow:hidden;pointer-events:none}",
      ".dts-preview__stage{position:relative;isolation:isolate;display:flex;flex-direction:column;gap:8px;padding:10px;border-radius:12px;background:var(--dsw-menu-surface-fill,rgba(127,127,127,0.08));border:1px solid var(--dsw-alias-border-l2,rgba(127,127,127,0.15))}",
      ".dts-preview__tools{display:flex;gap:8px;align-items:center;font-size:12px;color:var(--dsw-alias-label-tertiary,#81858c)}",
      ".dts-preview__tools button{cursor:pointer;font:inherit;font-size:12px;padding:3px 9px;border-radius:999px;border:1px solid rgba(127,127,127,0.35);background:transparent;color:inherit}",
      ".dts-preview__tools button:hover{background:rgba(127,127,127,0.14)}",
      ".dts-preview__seat{display:inline-flex;align-items:center;gap:6px;height:28px;padding:0 8px;border:0;border-radius:8px;background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,0.12));color:var(--dsw-alias-label-primary,#1b1c20);font:inherit;font-size:13px;cursor:default;align-self:flex-start}",
      /* 详情页预览的 HS 激活：舞台容器也吃同款紫描边，给「开了 HS」的直观印象 */
      /* 预览舞台 = composer 壳 mock（hsComposerGlow）；席位 mock = 模型选框（hsSeatGlow） */
      ".dts-preview__stage[data-dts-backdrop='1']{border:1px solid var(--dts-composer-border,#6041ff);transition:border-color 1040ms cubic-bezier(0.45,0,0.55,1)}",
      ".dts-preview__stage[data-dts-glow='1']{box-shadow:var(--dts-z-glow-shadow),inset 0 0 24px rgb(96 65 255 / 3%);transition:box-shadow 1040ms cubic-bezier(0.45,0,0.55,1)}",
    ].join("\n");

    /** 把样式挂进文档。加载器会把它认领为「本插件产出的 style」（HMR 卸载时一并清理）。 */
    function installStyles() {
      try {
        if (typeof document === "undefined" || !document.head) return null;
        var existing = document.querySelector('style[data-plugin-css="' + PACKAGE_ID + '"]');
        if (existing) {
          // 热载/重载时旧 <style> 还挂在文档里：**原地更新内容**，绝不沿用上一版规则
          // （否则新 CSS（定位/颜色修正）永远换不掉旧 CSS，症状是"位置不对/颜色不对"）。
          if (existing.textContent !== CSS) existing.textContent = CSS;
          return existing;
        }
        var style = document.createElement("style");
        style.setAttribute("data-plugin-css", PACKAGE_ID);
        style.textContent = CSS;
        document.head.appendChild(style);
        return style;
      } catch (error) {
        return null;
      }
    }

    /* ════════ 设置（主题模型 v3：结构开关 + 单一可调主题 + 内置 HS 触发）════════ */

    var SETTINGS_KEY = "dsh-think-slider.settings";
    var SETTINGS_EVENT = "dsh-think-slider:settings";
    var SETTINGS_VERSION = 3;

    /* 旧版键名 → 现行键名（v1 扁平配置的迁移表；normalize / flatToTheme 读取时自动映射） */
    var LEGACY_KEY_MAP = {
      menuSlider: "sliderOn",
      stops: "sliderStops",
      bubbles: "sliderBubbles",
      bubbleCount: "sliderBubbleCount",
      bubbleSpeed: "sliderBubbleSpeed",
      bubbleThreshold: "sliderBubbleThreshold",
      maxThreshold: "sliderGradientThreshold",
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

    /* ── 主题预设（内置两个；用户从中起步调样式，v1 不保存多份主题，见 CONFIG-DESIGN.md）──
     *  preset:zcode      = ZCode 观感：绿→蓝、无氛围装饰、12 颗气泡；
     *  preset:highspeed  = ZCode HighSpeed 观感：蓝→紫、全套氛围、32 颗气泡（默认起步）。 */
    var PRESET_ZCODE_ID = "preset:zcode";
    var PRESET_HS_ID = "preset:highspeed";
    var DEFAULT_THEME_ID = PRESET_HS_ID;
    var PRESET_THEMES = {
      "preset:zcode": {
        effort: { from: "#22c55e", to: "#4d93f8", space: "oklch" },
        maxGradient: { threshold: 100, follow: true, from: "#22c55e", to: "#4d93f8" },
        bubbles: { count: 12, speed: 1, threshold: 100 },
        meter: { mode: "follow", from: "#22c55e", to: "#4d93f8" },
        seat: { borderOn: false, borderLight: "#6041ff", borderDark: "#b392ff", glowOn: false },
        composer: { borderOn: false, borderLight: "#6041ff", borderDark: "#b392ff", glowOn: false,
          particlesOn: false, particlesLight: "#7453b0", particlesDark: "#b392ff" },
      },
      "preset:highspeed": {
        effort: { from: "#4d93f8", to: "#a855f7", space: "oklab" },
        maxGradient: { threshold: 100, follow: true, from: "#4d93f8", to: "#a855f7" },
        bubbles: { count: 32, speed: 1, threshold: 100 },
        meter: { mode: "follow", from: "#4d93f8", to: "#a855f7" },
        seat: { borderOn: true, borderLight: "#6041ff", borderDark: "#b392ff", glowOn: true },
        composer: { borderOn: true, borderLight: "#6041ff", borderDark: "#b392ff", glowOn: true,
          particlesOn: true, particlesLight: "#7453b0", particlesDark: "#b392ff" },
      },
    };

    function presetTheme(id) {
      return cloneTheme(PRESET_THEMES[id] || PRESET_THEMES[DEFAULT_THEME_ID]);
    }
    /** 主题深拷贝（预设起步与补丁合并共用；主题是纯 JSON 数据）。 */
    function cloneTheme(theme) { return JSON.parse(JSON.stringify(theme)); }
    function defaultTheme() { return presetTheme(DEFAULT_THEME_ID); }

    /* 结构开关（组件存在性）；视觉参数全部走 theme 字段（主题模型；纯配置插件，无自动切换） */
    var SETTINGS_SCHEMA = [
      { key: "seatThink", kind: "switch", group: "模型选框", label: "能量竖条", default: true },
      { key: "seatTextColor", kind: "switch", group: "模型选框", label: "档位名文字换色", default: true },
      { key: "sliderOn", kind: "switch", group: "菜单滑杆", label: "菜单推理档位滑杆", default: true },
      { key: "sliderStops", kind: "switch", group: "菜单滑杆", label: "档位圆点", default: true },
      { key: "sliderStopsHoverGrow", kind: "switch", group: "菜单滑杆", label: "圆点悬停放大", default: true },
      { key: "sliderBubbles", kind: "switch", group: "菜单滑杆", label: "气泡动效", default: true },
    ];

    function schemaDefaults() {
      var schema = SETTINGS_SCHEMA;
      var out = {};
      for (var i = 0; i < schema.length; i += 1) {
        var item = schema[i];
        if (item.default !== undefined) { out[item.key] = item.default; continue; }
        out[item.key] = item.kind === "switch" ? true : null;
      }
      out.activeThemeId = DEFAULT_THEME_ID;
      out.theme = defaultTheme();
      return out;
    }

    /* 视觉默认（扁平视图）= 默认主题（HighSpeed 预设）的投影：单一事实源，不再手抄一份表。
     *  命名规范：<组件><含义>：slider*（菜单滑杆）/ seat*（模型选框）/ composer*（聊天框）/ effort*（采样色尺）。
     *  sliderStopsHoverGrow 是结构开关（SETTINGS_SCHEMA），不在此表。 */
    var VISUAL_DEFAULTS = themeToFlat(presetTheme(DEFAULT_THEME_ID));
    function visualDefaults() { return Object.assign({}, VISUAL_DEFAULTS); }

    /* 主题规范化：逐字段校验（类型/范围/十六进制），坏值回落默认主题同名字段。 */
    function normalizeTheme(raw) {
      var theme = defaultTheme();
      if (!raw || typeof raw !== "object") return theme;
      var e = raw.effort && typeof raw.effort === "object" ? raw.effort : null;
      if (e !== null) {
        if (isValidHex(e.from)) theme.effort.from = e.from;
        if (isValidHex(e.to)) theme.effort.to = e.to;
        theme.effort.space = e.space === "oklab" || e.space === "oklch" || e.space === "srgb" ? e.space : theme.effort.space;
      }
      var mg = raw.maxGradient && typeof raw.maxGradient === "object" ? raw.maxGradient : null;
      if (mg !== null) {
        if (typeof mg.threshold === "number") theme.maxGradient.threshold = Math.max(0, Math.min(100, mg.threshold));
        if (typeof mg.follow === "boolean") theme.maxGradient.follow = mg.follow;
        if (isValidHex(mg.from)) theme.maxGradient.from = mg.from;
        if (isValidHex(mg.to)) theme.maxGradient.to = mg.to;
      }
      var b = raw.bubbles && typeof raw.bubbles === "object" ? raw.bubbles : null;
      if (b !== null) {
        if (typeof b.count === "number") theme.bubbles.count = clampNumber(Math.round(b.count), BUBBLE_COUNT_MIN, BUBBLE_COUNT_MAX);
        if (typeof b.speed === "number") theme.bubbles.speed = clampNumber(b.speed, BUBBLE_SPEED_MIN, BUBBLE_SPEED_MAX);
        if (typeof b.threshold === "number") theme.bubbles.threshold = Math.max(0, Math.min(100, b.threshold));
      }
      var m = raw.meter && typeof raw.meter === "object" ? raw.meter : null;
      if (m !== null) {
        theme.meter.mode = m.mode === "solid" || m.mode === "custom" ? m.mode : "follow";
        if (isValidHex(m.from)) theme.meter.from = m.from;
        if (isValidHex(m.to)) theme.meter.to = m.to;
      }
      var s = raw.seat && typeof raw.seat === "object" ? raw.seat : null;
      if (s !== null) {
        if (typeof s.borderOn === "boolean") theme.seat.borderOn = s.borderOn;
        if (isValidHex(s.borderLight)) theme.seat.borderLight = s.borderLight;
        if (isValidHex(s.borderDark)) theme.seat.borderDark = s.borderDark;
        if (typeof s.glowOn === "boolean") theme.seat.glowOn = s.glowOn;
      }
      var c = raw.composer && typeof raw.composer === "object" ? raw.composer : null;
      if (c !== null) {
        if (typeof c.borderOn === "boolean") theme.composer.borderOn = c.borderOn;
        if (isValidHex(c.borderLight)) theme.composer.borderLight = c.borderLight;
        if (isValidHex(c.borderDark)) theme.composer.borderDark = c.borderDark;
        if (typeof c.glowOn === "boolean") theme.composer.glowOn = c.glowOn;
        if (typeof c.particlesOn === "boolean") theme.composer.particlesOn = c.particlesOn;
        if (isValidHex(c.particlesLight)) theme.composer.particlesLight = c.particlesLight;
        if (isValidHex(c.particlesDark)) theme.composer.particlesDark = c.particlesDark;
      }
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
     *  任一视觉键在场即视为 v2 数据；值原样搬运，normalizeTheme 负责校验收口。 */
    function flatToTheme(raw) {
      if (!raw || typeof raw !== "object") return null;
      var pick = function (key) { return pickWithLegacy(raw, key); };
      var visualKeys = ["effortFrom", "effortTo", "effortSpace", "sliderGradientThreshold", "sliderGradientFollow",
        "sliderGradientFrom", "sliderGradientTo", "sliderBubbleCount", "sliderBubbleSpeed", "sliderBubbleThreshold",
        "seatMeterMode", "seatMeterFrom", "seatMeterTo", "seatBorderOn", "seatBorderLight", "seatBorderDark", "seatGlowOn",
        "composerBorderOn", "composerBorderLight", "composerBorderDark", "composerGlowOn",
        "composerParticlesOn", "composerParticlesLight", "composerParticlesDark"];
      var found = false;
      for (var i = 0; i < visualKeys.length; i += 1) {
        if (pick(visualKeys[i]) !== undefined) { found = true; break; }
      }
      if (!found) return null;
      return {
        effort: { from: pick("effortFrom"), to: pick("effortTo"), space: pick("effortSpace") },
        maxGradient: { threshold: pick("sliderGradientThreshold"), follow: pick("sliderGradientFollow"),
          from: pick("sliderGradientFrom"), to: pick("sliderGradientTo") },
        bubbles: { count: pick("sliderBubbleCount"), speed: pick("sliderBubbleSpeed"), threshold: pick("sliderBubbleThreshold") },
        meter: { mode: pick("seatMeterMode"), from: pick("seatMeterFrom"), to: pick("seatMeterTo") },
        seat: { borderOn: pick("seatBorderOn"), borderLight: pick("seatBorderLight"), borderDark: pick("seatBorderDark"), glowOn: pick("seatGlowOn") },
        composer: { borderOn: pick("composerBorderOn"), borderLight: pick("composerBorderLight"), borderDark: pick("composerBorderDark"),
          glowOn: pick("composerGlowOn"), particlesOn: pick("composerParticlesOn"),
          particlesLight: pick("composerParticlesLight"), particlesDark: pick("composerParticlesDark") },
      };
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
        if (item.kind === "switch" && typeof value === "boolean") out[item.key] = value;
      }
      out.activeThemeId = source.activeThemeId === PRESET_ZCODE_ID ? PRESET_ZCODE_ID : DEFAULT_THEME_ID;
      // 主题来源：显式 theme 优先 → v2 扁平键迁移 → 预设起步（主题跟选择器一致）
      if (source.theme && typeof source.theme === "object") out.theme = normalizeTheme(source.theme);
      else {
        var migrated = flatToTheme(source);
        if (migrated !== null) out.theme = normalizeTheme(migrated);
        else out.theme = presetTheme(out.activeThemeId);
      }
      return out;
    }

    /* 主题 → 扁平视觉视图（渲染层的派生形状：变量层/滑杆/席位/粒子等已验证管线不改，
     *  主题是唯一事实源，扁平只是渲染接缝的投影——见 CONFIG-DESIGN.md 生效链）。 */
    function themeToFlat(theme) {
      var t = theme && typeof theme === "object" ? theme : defaultTheme();
      return {
        effortFrom: t.effort.from, effortTo: t.effort.to, effortSpace: t.effort.space,
        sliderGradientThreshold: t.maxGradient.threshold, sliderGradientFollow: t.maxGradient.follow,
        sliderGradientFrom: t.maxGradient.from, sliderGradientTo: t.maxGradient.to,
        sliderBubbleCount: t.bubbles.count, sliderBubbleSpeed: t.bubbles.speed, sliderBubbleThreshold: t.bubbles.threshold,
        seatMeterMode: t.meter.mode, seatMeterFrom: t.meter.from, seatMeterTo: t.meter.to,
        seatBorderOn: t.seat.borderOn, seatBorderLight: t.seat.borderLight, seatBorderDark: t.seat.borderDark,
        seatGlowOn: t.seat.glowOn,
        composerBorderOn: t.composer.borderOn, composerBorderLight: t.composer.borderLight,
        composerBorderDark: t.composer.borderDark, composerGlowOn: t.composer.glowOn,
        composerParticlesOn: t.composer.particlesOn,
        composerParticlesLight: t.composer.particlesLight, composerParticlesDark: t.composer.particlesDark,
      };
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
      var memo = key !== null ? EFFECTIVE_MEMO.get(key) : null;
      if (memo && memo.out) return memo.out;
      var theme = settings && settings.theme ? settings.theme : defaultTheme();
      var out = Object.assign({}, switchView(settings), themeToFlat(theme));
      if (key !== null) EFFECTIVE_MEMO.set(key, { out: out });
      return out;
    }

    var settingsCache = null;

    function readSettings() {
      if (settingsCache !== null) return settingsCache;
      var raw = null;
      try {
        if (typeof localStorage !== "undefined" && localStorage) raw = localStorage.getItem(SETTINGS_KEY);
      } catch (error) { /* 读不到用默认 */ }
      var parsed = null;
      try { parsed = raw ? JSON.parse(raw) : null; } catch (error) { parsed = null; }
      var out = normalizeSettings(parsed);
      out.v = SETTINGS_VERSION;
      settingsCache = out;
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
      settingsCache = next;
      try {
        if (typeof localStorage !== "undefined" && localStorage) localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
      } catch (error) { /* 存不下只影响「下次还记不记得」 */ }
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

    var EMPTY_SNAPSHOT = Object.freeze({
      current: null,
      groups: [],
      failures: [],
      status: "idle",
      pending: null,
      error: null,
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
      for (var i = 0; i < efforts.length; i += 1) {
        var effort = efforts[i];
        if (!effort || typeof effort.id !== "string" || effort.id.length === 0) continue;
        out.push({
          id: effort.id,
          name: typeof effort.name === "string" && effort.name.length > 0 ? effort.name : effort.id,
        });
      }
      return out;
    }

    /** 档位列表的「抗瞬时为空」：宿主刷新时瞬时丢掉 efforts，同模型用缓存兜底。 */
    function resolveLevels(liveLevels, liveKey, cache) {
      if (liveLevels.length > 0) {
        cache.key = liveKey;
        cache.levels = liveLevels;
        return liveLevels;
      }
      var sameModel = liveKey === null || cache.key === null || liveKey === cache.key;
      if (cache.levels.length > 0 && sameModel) return cache.levels;
      return liveLevels;
    }

    /** 只认显式档位；null 表示模型默认值，其实际强度不由插件推断。 */
    function effectiveEffortId(state) {
      var current = state && state.current;
      if (current && typeof current.reasoningEffort === "string" && current.reasoningEffort.length > 0) {
        return current.reasoningEffort;
      }
      return null;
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
    var BUBBLE_SPEED_MIN = 0.5;
    var BUBBLE_SPEED_MAX = 2;

    function clampNumber(value, min, max) { return Math.max(min, Math.min(max, value)); }

    function normalizeThoughtText(value) {
      return String(value == null ? "" : value).trim().toLowerCase();
    }

    function isNoThoughtLevel(level) {
      return NO_THOUGHT_LEVEL_VALUES.indexOf(normalizeThoughtText(level && level.id)) >= 0;
    }

    /**
     * 能量竖条进度（ZCode：只数「会思考」的档位，关闭档 = 0%）。
     * 返回 { label, meterPct, filled, fraction }。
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
        meterPct: meterPct,
        filled: filled,
        // 思考档线性分数 0..1（off/未填充 = 0；单思考档 = 1）：竖条/文字/胶囊采样共用的一把尺
        fraction: filled ? (thinking.length > 1 ? thinking.indexOf(current) / (thinking.length - 1) : 1) : 0,
      };
    }

    /** 席位 Think 配色（竖条背景 + 档位名文字色）：未填充档两值皆空（= 官方观感）。
     *  会话（seatData 下发）与详情页预览共用——席位配色语义只此一份，改这里两处同生效。 */
    function seatThinkColors(vc, display, meterPair) {
      if (display.filled !== true) return { background: "", textColor: "" };
      return {
        background: meterBackgroundFor(vc, display.meterPct >= vc.sliderGradientThreshold, display.fraction, meterPair),
        textColor: mixRgb(display.fraction, vc.effortFrom, vc.effortTo),
      };
    }

    /** 默认值只借用关闭态外观，不改变宿主值，也不加入可选档位。
     *  draftId（拖动草稿）是最高优先级的显示意图：盖过 optimistic/effective——
     *  组件里不再各自分支「当前显示哪个档」，会话滑杆/席位/无障碍读数都读这里的返回。 */
    function effortPresentation(levels, effectiveId, optimistic, fallbackIndex, draftId) {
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
      if (index < 0) index = fallbackIndex;
      var level = levels[index];
      return { index: index, display: thoughtDisplay(levels, level ? level.id : null), isDefault: false };
    }

    /** 菜单滑杆的几何（ZCode：fill 从圆心起算 STOP_INSET_PX，行进区宽 = 100% - THUMB_W_PX；常量与 20-styles 同源）。 */
    function sliderFraction(index, count) {
      if (count <= 1) return count === 1 ? 1 : 0;
      var safe = Math.max(0, Math.min(count - 1, index));
      return safe / (count - 1);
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
      return Math.max(0, Math.min(count - 1, Math.round(((clientX - rect.left - STOP_INSET_PX) / trackWidth) * (count - 1))));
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

    /**
     * @param gradientOn boolean  已过渐变阈值（调用方算：拉动条/竖条百分比 ≥ 主题阈值）
     * @param meterT number  思考档线性进度 0..1
     * @param meterPair {{from,to}|null}  竖条专属色对（主题 meter.mode="custom"）；null = 跟随（颜色区间）配色
     */
    function meterBackgroundFor(vc, gradientOn, meterT, meterPair) {
      var space = spaceOf(vc.effortSpace);
      if (gradientOn === true) {
        if (meterPair) return gradientCss(meterPair.from, meterPair.to, space);
        var mp = maxPairOf(vc);
        return gradientCss(mp.from, mp.to, space);
      }
      if (meterPair) return mixRgb(typeof meterT === "number" ? meterT : 1, meterPair.from, meterPair.to);
      return mixRgb(typeof meterT === "number" ? meterT : 1, vc.effortFrom, vc.effortTo);
    }

    /** 顶格渐变色对：maxGradient.follow（默认开）= 跟随颜色区间；关掉才是独立 from/to。 */
    function maxPairOf(vc) {
      return vc.sliderGradientFollow === false ? { from: vc.sliderGradientFrom, to: vc.sliderGradientTo } : { from: vc.effortFrom, to: vc.effortTo };
    }

    /** 竖条色对三态：custom = 独立色对 / solid = 固定纯色（to=from → 渐变退化为恒色）/ follow = null（跟随颜色区间）。 */
    function meterPairOf(vc) {
      return vc.seatMeterMode === "custom" ? { from: vc.seatMeterFrom, to: vc.seatMeterTo }
        : vc.seatMeterMode === "solid" ? { from: vc.seatMeterFrom, to: vc.seatMeterFrom } : null;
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

    /** 气泡动效原表（ZCode ComposerModelMenu.tsx 移植；固定种子错峰流动）。
     *  cfg.count 覆盖数量（BUBBLE_COUNT_MIN~MAX，缺省 = 原表条数），cfg.speed 倍率缩放时长（钳 0.4~6s）。 */
    function bubblesFor(cfg) {
      var speed = cfg && typeof cfg.speed === "number" && cfg.speed > 0 ? clampNumber(cfg.speed, BUBBLE_SPEED_MIN, BUBBLE_SPEED_MAX) : 1;
      var count = cfg && typeof cfg.count === "number" && cfg.count > 0 ? clampNumber(Math.round(cfg.count), BUBBLE_COUNT_MIN, BUBBLE_COUNT_MAX) : EFFORT_BUBBLES.length;
      var out = [];
      for (var i = 0; i < count; i += 1) {
        var template = EFFORT_BUBBLES[i % EFFORT_BUBBLES.length];
        out.push({
          top: template.top,
          size: template.size,
          duration: clampNumber(template.duration / speed, 0.4, 6),
          delay: template.delay,
        });
      }
      return out;
    }

    function isValidHex(value) { return typeof value === "string" && /^#[0-9a-fA-F]{6}$/.test(value); }

    function hexToRgb(hex) {
      var v = isValidHex(hex) ? hex : "#000000";
      return [parseInt(v.slice(1, 3), 16), parseInt(v.slice(3, 5), 16), parseInt(v.slice(5, 7), 16)];
    }

    function rgbaFrom(hex, alpha) {
      var c = hexToRgb(hex);
      return "rgb(" + c[0] + " " + c[1] + " " + c[2] + " / " + alpha + "%)";
    }

    /** 主题粒子两色（hex）→ 渲染色板：高亮 100% / 主体 76% / 辉光 38%(亮) 68%(暗)，ZCode 层级。 */
    function particlePaletteFrom(particles) {
      var p = particles || {};
      // 扁平配置键（composerParticlesLight/composerParticlesDark）；曾经错读主题嵌套键 colorLight/colorDark，
      // 两个都对不上 → 恒走兜底紫，配置怎么改预览/会话都没变化。
      var light = isValidHex(p.composerParticlesLight) ? p.composerParticlesLight : "#7453b0";
      var dark = isValidHex(p.composerParticlesDark) ? p.composerParticlesDark : "#b392ff";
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

    /** 辉光四层（1/4/15/26%）从基础色派生（ZCode 层级表）。 */
    function glowLayersFromBase(base) {
      return {
        "01": rgbaFrom(base, 1),
        "04": rgbaFrom(base, 4),
        "15": rgbaFrom(base, 15),
        "26": rgbaFrom(base, 26),
      };
    }

    /** 主题 → CSS 变量声明体（不带选择器）：会话（applyThemeVars）与详情页预览（previewVarsCss）
     *  共用的单一事实源——两处只差选择器前缀，改这里即可全局生效。
     *  亮块含全套（采样色/渐变串）；暗块只含随亮暗切换的 token（辉光四层由描边色派生，底色跟宿主）。 */
    function themeVarDecls(vc) {
      var light = glowLayersFromBase(vc.composerBorderLight);
      var dark = glowLayersFromBase(vc.composerBorderDark);
      var seatLight = glowLayersFromBase(vc.seatBorderLight);
      var seatDark = glowLayersFromBase(vc.seatBorderDark);
      var space = spaceOf(vc.effortSpace);
      var maxPair = maxPairOf(vc);
      return {
        light:
          "--dts-success:" + vc.effortFrom + ";" +
          "--dts-blue:" + vc.effortTo + ";" +
          "--dts-max-grad:" + gradientCss(maxPair.to, maxPair.from, space, "270deg") + ";" +
          "--dts-z-glow-01:" + light["01"] + ";" +
          "--dts-z-glow-04:" + light["04"] + ";" +
          "--dts-z-glow-15:" + light["15"] + ";" +
          "--dts-z-glow-26:" + light["26"] + ";" +
          "--dts-seat-border:" + vc.seatBorderLight + ";" +
          "--dts-seat-glow-01:" + seatLight["01"] + ";" +
          "--dts-seat-glow-04:" + seatLight["04"] + ";" +
          "--dts-seat-glow-15:" + seatLight["15"] + ";" +
          "--dts-seat-glow-26:" + seatLight["26"] + ";" +
          "--dts-composer-border:" + vc.composerBorderLight + ";",
        dark:
          "--dts-z-glow-01:" + dark["01"] + ";" +
          "--dts-z-glow-04:" + dark["04"] + ";" +
          "--dts-z-glow-15:" + dark["15"] + ";" +
          "--dts-z-glow-26:" + dark["26"] + ";" +
          "--dts-seat-border:" + vc.seatBorderDark + ";" +
          "--dts-seat-glow-01:" + seatDark["01"] + ";" +
          "--dts-seat-glow-04:" + seatDark["04"] + ";" +
          "--dts-seat-glow-15:" + seatDark["15"] + ";" +
          "--dts-seat-glow-26:" + seatDark["26"] + ";" +
          "--dts-composer-border:" + vc.composerBorderDark + ";",
      };
    }

    /** 样式变量覆盖层：扁平配置 → CSS 变量；原地更新 textContent（HMR 教训）。
     *  亮 :root + 暗 body[data-ds-dark-theme]；变量清单见 themeVarDecls。 */
    function applyThemeVars(vc, doc) {
      if (typeof document === "undefined" || !document) return;
      var d = doc || document;
      var decls = themeVarDecls(vc);
      var css = ":root{" + decls.light + "}" +
        "body[data-ds-dark-theme]{" + decls.dark + "}";
      var style = d.getElementById("dts-theme-vars");
      if (!style) {
        style = d.createElement("style");
        style.id = "dts-theme-vars";
        (d.head || d.documentElement).appendChild(style);
      }
      if (style.textContent !== css) style.textContent = css;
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
      var lastLoadAt = 0;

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
        var now = Date.now();
        if (now - lastLoadAt < 400) return;
        lastLoadAt = now;
        var target = directory;
        try {
          Promise.resolve(target.load()).catch(function () { /* 失败由 store 的 error 字段呈现 */ });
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
        var selected = snapshot.current;
        if (current && current.inFlight) { current.queued = level; return; }
        if (effectiveEffortId(snapshot) === level.id) return;
        var directory = access.directory();
        if (!directory || typeof directory.select !== "function") {
          update({ error: t("模型目录不可用，档位未写入") });
          return;
        }
        cancel();
        var request = { id: level.id, inFlight: true, acked: false, queued: null, timer: null };
        current = request;
        update({ optimistic: { id: level.id }, error: null, busy: true });
        request.timer = timers.set(function () {
          if (closed || current !== request) return;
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
          if (closed || current !== request) return;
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
          if (closed || current !== request) return;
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
      var wanted = normalizedNames(typeof expectedLabels === "string" ? [expectedLabels] : expectedLabels);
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
     *  菜单里有行却一条不认识 → warnRowAnchorLost 提醒一次（绝不静默）。 */
    function findEffortRow(doc, composer) {
      if (!doc || !composer || typeof composer.querySelectorAll !== "function") return null;
      // 子树查询的第一个展开席就是本会话的席（全文档查再 contains 过滤等价但慢）
      var seat = composer.querySelector('button[aria-haspopup="menu"][aria-expanded="true"]');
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
        for (var k = 0; k < EFFORT_ROW_LABELS.length; k += 1) {
          if (label !== "" && label === compactText(EFFORT_ROW_LABELS[k])) return items[j];
        }
      }
      if (seen.length > 0) warnRowAnchorLost(menu, seen.join(" / "));
      return null;
    }

    /**
     * **共存守卫**：目标行里若已有别的滑条（别家 effort 滑杆的 `.sse-inline` /
     * `.ces-inline` 类名、或任何不属于本插件的 slider 轨道）→ 本插件让位。
     */
    function foreignSliderIn(row) {
      try {
        if (row.querySelector(".ces-inline")) return true;
        if (row.querySelector(".sse-inline")) return true;
        var sliders = row.querySelectorAll('[role="slider"]');
        for (var i = 0; i < sliders.length; i += 1) {
          if (!sliders[i].closest || !sliders[i].closest(".dts-inline")) return true;
        }
      } catch (error) { /* 认不出就不拦 */ }
      return false;
    }

    /** 本插件挂进行的容器类名。 */
    var INLINE_CLASS = "dts-inline";

    /**
     * 监听文档，把滑杆容器挂进官方那一行。
     * @param options.anchor   () => 本会话在 composer 里的锚点元素
     * @param options.active   () => boolean（没档位或开关关闭就不注入）
     * @param options.onChange (host | null) => void
     * @param options.seatLabels () => string[]，全部已知档位名（席上找文字用）
     */
    function createMenuBridge(options) {
      var doc = options.doc;
      var win = options.win;
      var anchor = options.anchor;
      var active = options.active;
      var onChange = options.onChange;
      var seatLabels = options.seatLabels;
      if (!doc || typeof doc.createElement !== "function") return null;

      var current = null;
      var seatMeter = null;   // 模型选框里的 Think 样式容器（竖条 + 文字/描边宿主引用）
      var lastSeatData = null;
      var draftTexts = { row: null, seat: null };
      var composerFlagHosts = {}; // data 属性 → 上次挂过的 composer 壳（换壳时摘旧挂新）
      var observer = null;
      var timer = null;
      var disposed = false;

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
          if (record.el.textContent === record.written) record.el.textContent = record.original;
        } catch (error) { /* 宿主可能已移除元素 */ }
        draftTexts[key] = null;
      }
      function clearDraftText() {
        restoreDraftText("row");
        restoreDraftText("seat");
      }
      function draftRowValue() {
        if (!current || !current.row || !current.row.children) return null;
        var names = normalizedNames(typeof seatLabels === "function" ? seatLabels() : []);
        var children = current.row.children;
        var seenLabel = false;
        for (var i = 0; i < children.length; i += 1) {
          var child = children[i];
          if (!child || String(child.tagName || "").toUpperCase() !== "SPAN") continue;
          if (!seenLabel) { seenLabel = true; continue; }
          if (names.indexOf(compactText(child.textContent)) >= 0) return child;
        }
        return null;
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
        if (el.textContent !== text) el.textContent = text;
        record.written = text;
      }
      /** 拖动草稿写进官方菜单行的档位文字（席位文字走 setSeatThink 的 labelOverride 通道）。 */
      function setDraftText(text) {
        if (disposed || typeof text !== "string" || text === "") return;
        try {
          writeDraftText("row", draftRowValue(), text);
        } catch (error) { /* 找不到文字就保留官方显示 */ }
      }
      /** 席位档位名的草稿预览/还原：优先用已挂竖条的 textEl（免重扫），
       *  竖条没挂（开关全关）才退回全子树查找。空值 = 还原官方文字。 */
      function syncSeatLabel(override) {
        if (disposed) return;
        if (typeof override === "string" && override !== "") {
          var el = seatMeter !== null && seatMeter.textEl ? seatMeter.textEl : findSeatEffort(doc, composerOf(), seatLabels());
          if (el !== null) writeDraftText("seat", el, override);
        } else {
          restoreDraftText("seat");
        }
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
            row.style.height = previous.height;
            row.style.flexWrap = previous.flexWrap;
            row.style.paddingTop = previous.paddingTop;
            row.style.paddingBottom = previous.paddingBottom;
          }
        } catch (error) { /* 还原失败不影响官方菜单自身 */ }
        current = null;
        onChange(null);
      }

      /** 模型选框 Think 样式：能量竖条 + 档位名颜色同步 + 描边/辉光。data=null → 全部还原。
       *  composer 可由调用方传入（scan 已算过，避免同一批次双走祖先链）。 */
      var SEAT_GLOW_ATTR = "data-dts-seat";
      var SEAT_GLOW2_ATTR = "data-dts-seat-glow";

      function releaseSeatMeter() {
        if (seatMeter === null) return;
        try {
          if (seatMeter.button) {
            seatMeter.button.removeAttribute(SEAT_GLOW_ATTR);
            seatMeter.button.removeAttribute(SEAT_GLOW2_ATTR);
          }
          if (seatMeter.textEl && seatMeter.textEl.style) {
            // 文字颜色是桥写上去的内联，还原即回官方色
            seatMeter.textEl.style.color = "";
          }
          if (seatMeter.el && seatMeter.el.parentNode) seatMeter.el.parentNode.removeChild(seatMeter.el);
        } catch (error) { /* 元素可能已被官方卸载 */ }
        seatMeter = null;
      }

      function syncSeatMeter(data, composer) {
        if (disposed) return;
        if (composer === undefined) composer = composerOf();
        if (composer === null || !data || data.visible !== true) {
          releaseSeatMeter();
          return;
        }
        // 官方重渲染会换节点：我们的容器/宿主不在文档里就整个重建
        if (
          seatMeter !== null &&
          (!seatMeter.el || !seatMeter.el.parentNode || !doc.documentElement.contains(seatMeter.el))
        ) {
          releaseSeatMeter();
        }
        if (seatMeter === null) {
          var wanted = typeof seatLabels === "function" ? seatLabels() : null;
          var textEl = findSeatEffort(doc, composer, wanted);
          if (textEl === null || !textEl.parentNode) return;
          var button = textEl.closest ? textEl.closest("button") : null;
          var el = doc.createElement("span");
          el.className = "dts-seat";
          el.setAttribute("data-dts-part", "seat-think");
          el.innerHTML =
            '<span class="dts-seat__meter" aria-hidden="true"><span class="dts-seat__meterFill"></span></span>';
          try {
            // 竖条放在档位名左边（ZCode：indicator 在模型名旁）
            textEl.parentNode.insertBefore(el, textEl);
            seatMeter = {
              el: el,
              textEl: textEl,
              button: button,
            };
          } catch (error) {
            return;
          }
        }
        // innerHTML 在桩件 DOM 里不解析 → lastChild 可能不存在，别让高度更新打断后面的样式
        var meterEl = seatMeter.el.lastChild;
        var fill = meterEl && meterEl.firstChild ? meterEl.firstChild : null;
        // 竖条与文字换色互相独立：只开文字换色时竖条整体隐藏（元素保留，切回开关零重建）
        if (seatMeter.el && seatMeter.el.style) {
          var wantMeterDisplay = data.meter === false ? "none" : "";
          if (seatMeter.el.style.display !== wantMeterDisplay) seatMeter.el.style.display = wantMeterDisplay;
        }
        if (fill && fill.style) {
          // 与本函数 display/color 的防护同一模式：值没变不写（scan 每帧重进，免付 CSSOM 解析）
          var wantHeight = Math.max(0, Math.min(100, data.pct)) + "%";
          if (fill.style.height !== wantHeight) fill.style.height = wantHeight;
          // 颜色 = 颜色区间在当前档位的采样色（随拖动实时变）
          var wantBackground = typeof data.color === "string" ? data.color : "";
          if (fill.style.background !== wantBackground) fill.style.background = wantBackground;
        }
        if (seatMeter.textEl && seatMeter.textEl.style) {
          // 文字颜色 = 颜色区间采样实色（未填充档为空 = 官方色）。
          // 别把竖条背景（color 字段，MAX 时是渐变串）写进 color：CSS 不认，整条失效。
          var wantTextColor = typeof data.textColor === "string" ? data.textColor : "";
          if (seatMeter.textEl.style.color !== wantTextColor) seatMeter.textEl.style.color = wantTextColor;
        }
        // 描边/辉光挂在模型选框按钮上（两件事两个属性，样式全在 CSS）
        if (seatMeter.button) {
          if (data.seatBorder === true) seatMeter.button.setAttribute(SEAT_GLOW_ATTR, "1");
          else seatMeter.button.removeAttribute(SEAT_GLOW_ATTR);
          if (data.seatGlow === true) seatMeter.button.setAttribute(SEAT_GLOW2_ATTR, "1");
          else seatMeter.button.removeAttribute(SEAT_GLOW2_ATTR);
        }
      }

      function scan() {
        if (disposed) return;
        try {
          var composer = composerOf();
          if (composer === null) { detach(); releaseSeatMeter(); return; }
          // 菜单没开/没档位只影响滑杆行；模型选框的 Think 样式在收起态也要活着，
          // 只按组件给的 lastSeatData 重新同步（官方重渲染换节点时在这里重建，
          // 席位档位名的草稿预览也随重建的 textEl 重新落上）。
          try { syncSeatMeter(lastSeatData, composer); } catch (seatError) { /* fail-open */ }
          try { syncSeatLabel(lastSeatData && lastSeatData.labelOverride); } catch (seatError) { /* fail-open */ }
          if (active() !== true) { detach(); return; }

          // 稳态快路径：容器已挂、行仍在文档里且未换节点（官方重渲染换节点后旧行
          // isConnected 变 false）、无外来滑条进驻 → 跳过 findEffortRow 的子树扫描。
          // 全 body MutationObserver 在宿主流式渲染期间每帧都进这里，省下的是常驻开销。
          if (
            current !== null &&
            current.row.isConnected === true &&
            current.row.contains(current.container) &&
            !foreignSliderIn(current.row)
          ) return;

          var row = findEffortRow(doc, composer);
          if (row === null) { detach(); return; }
          if (foreignSliderIn(row)) { detach(); return; }
          if (current !== null && current.row === row && row.contains(current.container)) return;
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

      /** 聊天框氛围的统一机制：给 composer 壳挂/摘一个布尔 data 属性（样式全在 CSS）。
       *  描边（data-dts-backdrop）与辉光（data-dts-glow）是两个独立开关、同一套挂摘逻辑。 */
      function setComposerFlag(attr, on) {
        var composer = composerOf();
        if (composer === null) return;
        var previous = composerFlagHosts[attr];
        if (previous !== undefined && previous !== composer) {
          try { previous.removeAttribute(attr); } catch (error) { /* 忽略 */ }
        }
        composerFlagHosts[attr] = composer;
        try {
          if (on === true) composer.setAttribute(attr, "1");
          else composer.removeAttribute(attr);
        } catch (error) { /* 忽略 */ }
      }

      return {
        scan: scan,
        start: start,
        setDraftText: setDraftText,
        clearDraftText: clearDraftText,
        setSeatThink: function (data) {
          lastSeatData = data;
          try { syncSeatMeter(data); } catch (error) { /* fail-open */ }
          try { syncSeatLabel(data && data.labelOverride); } catch (error) { /* fail-open */ }
        },
        setComposerBackdrop: function (on) { setComposerFlag("data-dts-backdrop", on); },
        setComposerGlow: function (on) { setComposerFlag("data-dts-glow", on); },
        /** 粒子的宿主：composer 卡元素（画布挂进去、z-index:-2 落到内容之下）。 */
        hostEl: function () {
          return composerOf();
        },
        composerRect: function () {
          var composer = composerOf();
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
        riseDistance: rise,
        horizontalDrift: drift,
        swayDistance: sway,
        opacity: opacity,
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

    /** 五关键点通道插值（ZCode interpolateParticleChannel 原样）。 */
    function interpolateParticleChannel(progress, values) {
      var nextIndex = -1;
      for (var i = 0; i < PARTICLE_CHANNEL_TIMES.length; i += 1) {
        if (PARTICLE_CHANNEL_TIMES[i] > progress) { nextIndex = i; break; }
      }
      var segment = Math.max(0, Math.min(PARTICLE_CHANNEL_TIMES.length - 2, nextIndex - 1));
      var start = PARTICLE_CHANNEL_TIMES[segment] ?? 0;
      var end = PARTICLE_CHANNEL_TIMES[segment + 1] ?? 1;
      return lerpNumber(
        values[segment] ?? 0,
        values[segment + 1] ?? 0,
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
    // 闭包计数会各自为政、互相拆对方的隔离（__dtsLivePanels 防的就是这类双加载）。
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
    function playFloatingParticles(doc, win, getRect, host, palettes) {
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
      var spriteDark = null;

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
        try { dark = !!(doc.body && doc.body.getAttribute("data-ds-dark-theme") !== null); } catch (error) { /* 默认亮色 */ }
        var sizeChanged = nextWidth !== width || nextHeight !== height;
        if (!sizeChanged && dark === spriteDark) return;
        width = nextWidth;
        height = nextHeight;
        var scale = Math.min((typeof win.devicePixelRatio === "number" && win.devicePixelRatio) || 1, 2);
        if (sizeChanged) {
          canvas.width = Math.round(width * scale);
          canvas.height = Math.round(height * scale);
          ctx.setTransform(scale, 0, 0, scale, 0, 0);
          canvas.style.width = width + "px";
          canvas.style.height = height + "px";
        }
        spriteDark = dark;
        // 缺省色板 = particlePaletteFrom(null) 的 ZCode 兜底紫（与有配置用户同一套派生）
        var palettes2 = palettes || particlePaletteFrom(null);
        var palette = dark ? palettes2.dark : palettes2.light;
        sprite = createParticleSprite(doc, palette.color, undefined, false, scale);
        highlightSprite = createParticleSprite(doc, palette.highlight, palette.glow, true, scale);
      }

      // 减动态效由调用方把关（useFloatingParticles 统一判定），这里只管画。
      function frame(ts) {
        if (stopped) return;
        raf = null;
        // 节流先于布局读：被丢弃的帧不付 getBoundingClientRect 的钱
        if (ts - lastFrame < PARTICLE_FRAME_INTERVAL_MS) { raf = win.requestAnimationFrame(frame); return; }
        var rect = getRect();
        if (rect === null) { raf = win.requestAnimationFrame(frame); return; }
        lastFrame = ts;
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

    /**
     * composer-thought-slider 可视层（aria-hidden）。几何与类名一比一：
     * fill 宽 calc(14px + (100% - 28px)*p)，thumb left calc((100% - 28px)*p)。
     * @param options.levels / options.index
     * @param options.filled / options.disabled
     * @param options.vc 生效视觉投影（开关/阈值/气泡/色对全在其上；会话传 settings 的投影、预览传草稿的投影）
     * @param options.hoveredIndex number | null（悬停的档位圆点）
     */
    function sliderVisualNodes(options) {
      var levels = options.levels;
      var count = levels.length;
      var index = Math.max(0, Math.min(count - 1, options.index));
      var fraction = sliderFraction(index, count);
      var filled = options.filled === true;
      var vc = options.vc || {};
      var gradientThreshold = typeof vc.sliderGradientThreshold === "number" ? vc.sliderGradientThreshold : 100;
      var sliderBubbleThreshold = typeof vc.sliderBubbleThreshold === "number" ? vc.sliderBubbleThreshold : 100;
      var effortPair = { from: vc.effortFrom, to: vc.effortTo };
      // 填充颜色与档位名文字同一把尺：思考档线性（off 不参与，无填充无颜色）。
      // 之前用全档位 fraction（把 off 算进去）导致胶囊与文字在中间档错位。
      var thought = thoughtDisplay(levels, count > 0 ? levels[index].id : null);
      var colorT = thought.fraction;

      var bubbles = null;
      if (filled && options.disabled !== true && vc.sliderBubbles && fraction * 100 >= sliderBubbleThreshold) {
        var specs = bubblesFor({ speed: vc.sliderBubbleSpeed, count: vc.sliderBubbleCount });
        var nodes = [];
        for (var i = 0; i < specs.length; i += 1) {
          var spec = specs[i];
          nodes.push(React.createElement(
            "span",
            {
              key: i,
              className: "dts-slider__bubble",
              // 时长 × 轨道宽归一系数（--dts-bubble-norm，由 useBubbleSpeedNorm 按实测宽设置）：
              // 轨道越宽同样时长跑得越远 → 预览（宽）比会话菜单行（窄）视觉快；归一后 px/s 恒定。
              style: {
                top: spec.top,
                animationDuration: "calc(" + spec.duration + "s * var(--dts-bubble-norm, 1))",
                animationDelay: spec.delay + "s",
              },
            },
            React.createElement("span", {
              className: "dts-slider__bubbleDot",
              style: { width: spec.size, height: spec.size },
            }),
          ));
        }
        bubbles = React.createElement("div", { className: "dts-slider__bubbles", "data-dts-part": "bubbles" }, nodes);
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
        { className: "dts-slider__visual", "aria-hidden": "true", "data-dts-part": "visual" },
        React.createElement(
          "div",
          { className: "dts-slider__track", "data-dts-part": "track" },
          React.createElement("div", { className: "dts-slider__border" }),
          React.createElement(
            "div",
            {
              className: "dts-slider__fill",
              "data-dts-part": "fill",
              "data-max": filled && fraction * 100 >= gradientThreshold ? "true" : undefined,
              style: {
                width: filled ? fillWidthCss(fraction) : "0px",
                // 胶囊颜色同步渐变区间（用户设计）：非(MAX+渐变)时填充 =
                // 渐变区间在当前滑杆位置的采样纯色，随档位/拖动实时变；
                // (MAX+渐变) 时 ::before 渐变层照旧盖在上面（200ms 淡入）。
                background: filled ? mixRgb(colorT, effortPair.from, effortPair.to) : undefined,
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

    /** 唯一实例守卫：插件可能被加载两份，两份 UI 会互相打架；同一时刻只允许一份渲染。 */
    var __dtsLivePanels = [];

    /** 气泡流速按轨道宽度归一（px/s 恒定）：预览舞台比会话菜单行宽，同一时长在宽轨道上
     *  视觉更快——按实测宽度缩放时长（参考宽 280px ≈ 会话菜单滑杆自然宽），两侧观感一致。 */
    var BUBBLE_NORM_REF_WIDTH = 280;
    function useBubbleSpeedNorm(ref) {
      React.useEffect(function () {
        var root = ref.current;
        if (!root || typeof root.style === "undefined" || typeof ResizeObserver === "undefined") return undefined;
        var apply = function () {
          var w = root.getBoundingClientRect().width;
          if (w > 0) root.style.setProperty("--dts-bubble-norm", String(Math.max(0.4, Math.min(3, w / BUBBLE_NORM_REF_WIDTH))));
        };
        apply();
        var ro = new ResizeObserver(apply);
        ro.observe(root);
        return function () { ro.disconnect(); };
      }, [ref]);
    }

    /** 设置快照订阅（localStorage + CustomEvent 的读侧）。与目录快照同走
     *  useSyncExternalStore（同一类外部状态一种范式）：settingsCache 保证同一份
     *  设置恒返回同一引用（getSnapshot 契约天然满足），写入即广播换引用 → 重渲染。 */
    function useSettings() {
      var subscribe = React.useCallback(function (listener) {
        if (typeof window === "undefined" || typeof window.addEventListener !== "function") return function () {};
        window.addEventListener(SETTINGS_EVENT, listener);
        return function () { window.removeEventListener(SETTINGS_EVENT, listener); };
      }, []);
      return React.useSyncExternalStore(subscribe, readSettings, readSettings);
    }

    /** 漂浮粒子的统一启停（会话与详情页预览共用）：开关变化或 restartKey 变化
     *  （换会话 / 调色板换色——sprite 烘色是一次性的）即停旧挂新；减动态效不启动。
     *  deps 变化时 React 先跑上次 cleanup 再跑新 body——停旧/挂新/卸载拆全由 effect
     *  的 cleanup 语义承担。getRect/getHost/palette 只在 effect 真跑时才被读取。 */
    function useFloatingParticles(enabled, getRect, getHost, palette, restartKey) {
      React.useEffect(function () {
        if (enabled !== true || typeof document === "undefined") return undefined;
        var reduced = typeof window !== "undefined" && window.matchMedia &&
          window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        if (reduced) return undefined;
        var stop = playFloatingParticles(document, window, getRect, getHost(), palette);
        return function () { try { stop(); } catch (error) { /* 忽略 */ } };
      }, [enabled, restartKey]);
    }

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
      // levels/model 按快照对象身份缓存（uSES 契约保证同一底层状态返回同一引用）：
      // levelsOf 每渲染重建数组会让 levels 身份每渲染必变，击穿下方 presentation/seatNames
      // 的 memo 与席位同步 effect 的「无关重渲染不抖」——缓存后派生链真正安定。
      var live = React.useMemo(function () {
        return { levels: levelsOf(state), model: modelOf(state) };
      }, [state]);
      var liveLevels = live.levels;
      var liveLevelKey = modelKeyOf(state);
      var levels = resolveLevels(liveLevels, liveLevelKey, levelsCacheRef.current);
      var levelCount = levels.length;
      var model = live.model;
      var modelName = model ? (typeof model.name === "string" && model.name ? model.name : (model.id || "")) : "";

      // 生效视觉（纯配置插件）：恒为用户主题的扁平投影（无模型判定）。
      // 结构开关（sliderOn/seatThink/…）也在投影里——组件统一只读 vc。
      var vc = effectiveVisual(settings);
      var meterPair = meterPairOf(vc);

      var effectiveId = effectiveEffortId(state);
      var committedIndex = indexOfLevel(levels, effectiveId);

      var optimisticState = React.useState(null);
      var optimistic = optimisticState[0];
      var setOptimistic = optimisticState[1];
      var errorState = React.useState(null);
      var errorTextState = errorState[0];
      var setError = errorState[1];
      var busyState = React.useState(false);
      var busy = busyState[0];
      var setBusy = busyState[1];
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
      menuActiveRef.current = levelCount > 1 && vc.sliderOn === true;

      /* 桥：找到官方菜单那一行，把滑杆容器挂进去 */
      React.useEffect(function () {
        if (sessionId === null || !ctx) return undefined;
        var bridge = createMenuBridge({
          doc: typeof document === "undefined" ? null : document,
          win: typeof window === "undefined" ? null : window,
          anchor: function () { return isPrimaryRef.current === true ? anchorRef.current : null; },
          active: function () { return menuActiveRef.current === true; },
          onChange: function (next) { setHost(next); },
          seatLabels: function () { return seatNamesRef.current; },
        });
        if (bridge === null) return undefined;
        bridgeRef.current = bridge;
        bridge.start();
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

      // 无法识别的非空档位：优先最近一次有效档位，再回退到中间；默认态单独按 Off 展示。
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
      var sliderDisabled = busy === true || levelCount < 2;
      disabledRef.current = sliderDisabled;

      // 拖动草稿 = 最高优先级显示意图，经 effortPresentation 统一收口：
      // 圆钮/填充/席位能量条与颜色/无障碍读数全读 presentation，不各自分支。
      var draftLevel = draggingRef.current === true && dragIndex !== null && host !== null ? levels[dragIndex] : null;
      var presentation = React.useMemo(
        function () { return effortPresentation(levels, effectiveId, optimistic, fallbackIndex, draftLevel ? draftLevel.id : null); },
        [levels, effectiveId, optimistic, fallbackIndex, draftLevel],
      );
      var effectiveIndex = presentation.index;
      var display = presentation.display;
      // 能量条语义（ZCode）：只数思考档；滑杆几何在 sliderVisualNodes 里算。
      var displayLabel = presentation.isDefault ? t("默认档位") : display.label;

      // 默认态的官方按钮文字也要能找到（中文界面显示 Default）。
      var seatNames = React.useMemo(function () {
        var names = ["Default", t("默认档位")];
        for (var n = 0; n < levels.length; n += 1) {
          if (levels[n] && typeof levels[n].name === "string" && levels[n].name.length > 0) names.push(levels[n].name);
        }
        return names;
      }, [levels]);
      seatNamesRef.current = seatNames;

      var menuSliderRef = React.useRef(null);
      useBubbleSpeedNorm(menuSliderRef);   // 会话滑杆气泡流速按轨道宽归一（预览同款 → 观感一致）
      /* 模型选框 Think 样式（能量竖条 + 文字换色/HS 描边）：
         桥负责建/更新（官方重渲染换节点时由 scan 重建）。
         color = 竖条背景（MAX 是渐变串，只能进 background）；
         textColor = 滑杆渐变采样实色，给档位名文字（HS/非 HS 都生效）；
         labelOverride = 拖动草稿的档位名预览（桥统一应用/还原，与竖条同一数据通道）。 */
      React.useEffect(function () {
        // 能量竖条（seatThink）/档位名文字换色（seatTextColor）/选框描边（seatBorderOn → glow）
        // 三者互相独立：能量竖条 / 文字换色 / 描边+辉光（辉光色由选框描边色派生，开关独立）。
        var seatColors = seatThinkColors(vc, display, meterPair);
        var seatData = {
          visible: (vc.seatThink === true || vc.seatTextColor === true || vc.seatBorderOn === true || vc.seatGlowOn === true) && levelCount > 0,
          meter: vc.seatThink === true,
          pct: display.meterPct,
          seatBorder: vc.seatBorderOn === true,
          seatGlow: vc.seatGlowOn === true,
          color: vc.seatThink === true ? seatColors.background : "",
          textColor: vc.seatTextColor === true ? seatColors.textColor : "",
          labelOverride: draftLevel ? draftLevel.name : "",
        };
        if (bridgeRef.current === null) return;
        bridgeRef.current.setSeatThink(seatData);
        // sessionId/isPrimary 在 deps 里：换会话 = 桥被重建（lastSeatData 清零）；
        // 升为主实例 = 锚点门刚开。两者发生时即使派生值相同也必须重新下发，
        // 否则新会话竖条/文字换色全丢。
      // presentation（含拖动草稿）整体跟：显示意图变了就重下发；无关重渲染不抖。
      // 下发数据由整份配置拼成（effort 采样色/色彩空间/渐变阈值都在里面）——按 vc 整体跟，
      // 否则改颜色区间/色彩空间这类不在 deps 里的键，保存后席位竖条/文字颜色不刷新。
      }, [vc, levelCount, presentation, host, sessionId, isPrimary]);

      // CSS 变量覆盖层跟配置走（原地 textContent）
      React.useEffect(function () {
        applyThemeVars(vc);
      }, [vc]);   // 变量串由多键拼成（采样/渐变对/色彩空间/描边色）——按对象整体跟，漏键 = 保存后样式不生效

      /* HS 输入框描边 / 辉光：两个独立开关、同一套「composer 壳挂布尔 data 属性」机制
         （1040ms 过渡；摘掉即还原；桥的方法幂等，deps 变化即重新下发）。 */
      React.useEffect(function () {
        if (bridgeRef.current === null) return;
        bridgeRef.current.setComposerBackdrop(vc.composerBorderOn === true && isPrimary === true);
        bridgeRef.current.setComposerGlow(vc.composerGlowOn === true && isPrimary === true);
        // sessionId/isPrimary 在 deps 里：换会话 = 桥被重建、升为主实例 = 锚点门刚开，
        // 两者发生时即使开关值相同也必须重新下发，否则新会话氛围全丢。
      }, [vc.composerBorderOn, vc.composerGlowOn, sessionId, isPrimary]);
      React.useEffect(function () {
        return function () {
          if (bridgeRef.current === null) return;
          try { bridgeRef.current.setComposerBackdrop(false); } catch (error) { /* 忽略 */ }
          try { bridgeRef.current.setComposerGlow(false); } catch (error) { /* 忽略 */ }
        };
      }, []);


      /* 漂浮粒子：HS 开着就常驻（ZCode stable 相位），关掉即淡出拆除。
         换会话 = 粒子层宿主（composer 卡片）换了；调色板烘进 sprite 是一次性的——
         两者都进 restartKey，变了即停旧挂新（useFloatingParticles 统一管启停/清理）。 */
      useFloatingParticles(
        vc.composerParticlesOn === true && isPrimary === true,
        function () { return bridgeRef.current !== null ? bridgeRef.current.composerRect() : null; },
        function () { return bridgeRef.current !== null ? bridgeRef.current.hostEl() : null; },
        particlePaletteFrom(vc),
        sessionId + "\u0000" + String(vc.composerParticlesLight) + "\u0000" + String(vc.composerParticlesDark),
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
        if (!draggingRef.current) return;
        if (bridgeRef.current !== null) bridgeRef.current.clearDraftText();
        clearDragResources();
        setDragIndex(null);
        setHoveredStop(-1);
      }
      function dragModelStillCurrent() {
        var currentKey = access ? modelKeyOf(access.getSnapshot()) : null;
        return currentKey !== null && currentKey === dragModelRef.current;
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
        if (bridgeRef.current !== null) bridgeRef.current.clearDraftText();
        clearDragResources();
        setDragIndex(null);
        setHoveredStop(-1);
        if (commit && !disabledRef.current && index !== null && index >= 0) commitIndex(index);
      }
      function installDragFallback() {
        if (typeof window === "undefined" || typeof window.addEventListener !== "function") return;
        var move = function (event) {
          if (draggingRef.current && matchesDragPointer(event)) {
            if (!dragModelStillCurrent()) { cancelDragOnModelSwitch(); return; }
            updateDragPosition(event);
          }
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
      if (host !== null && host.container && vc.sliderOn === true && levelCount > 1) {
        var handlePointerDown = function (event) {
          event.stopPropagation();
          // preventDefault：拦掉官方菜单行对 pointerdown 的默认处理，否则原生拖拽起不来
          event.preventDefault();
          if (sliderDisabled || draggingRef.current || (typeof event.button === "number" && event.button !== 0)) return;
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
            if (!dragModelStillCurrent()) { cancelDragOnModelSwitch(); return; }
            event.stopPropagation();
            updateDragPosition(event);
            return;
          }
          var rect = event.currentTarget.getBoundingClientRect();
          setHoveredStop(
            sliderDisabled ? -1 : hoveredStopIndex(rect, event.clientX, event.pointerType, levelCount),
          );
        };
        menuUi = ReactDOM.createPortal(
          React.createElement(
            "div",
            { className: "dts-inline", "data-dts-part": "root" },
            React.createElement(
              "div",
              { className: "dts-slider", "data-dts-part": "slider", "data-disabled": sliderDisabled ? "true" : "false", ref: menuSliderRef },
              sliderVisualNodes({
                levels: levels,
                index: effectiveIndex,
                filled: display.filled,
                disabled: sliderDisabled,
                vc: vc,
                hoveredIndex: hoveredStop,
              }),
              React.createElement("input", {
                type: "range",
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
                  if (["Home", "End", "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "PageUp", "PageDown"].indexOf(event.key) >= 0) {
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
     *  Low/Medium/High/Max/Ultra/Extreme，上限 6 档；官方编辑器规则：至少添加一个
     *  Off 以外的档位，不需要思考请关闭推理等级开关）。
     *  注：官方选框列表还会在 efforts[] 前插 provider-default 兜底行（文案 "Default"，
     *  模型没给 defaultEffort 时的「用模型默认推理」项，非自建档）——示例里不放它。 */
    var PREVIEW_LEVEL_NAMES = ["Low", "Medium", "High", "Max", "Ultra", "Extreme"];
    function makePreviewLevels(count) {
      var total = Math.max(1, Math.min(6, count));
      var out = [{ id: "off", name: "Off" }];
      for (var i = 0; i < total; i += 1) out.push({ id: "lvl" + (i + 1), name: PREVIEW_LEVEL_NAMES[i] || ("L" + (i + 1)) });
      return out;
    }

    /** 预览里可拖的那根 ZCode 滑杆（与真实菜单滑杆同一渲染函数）。vc = 草稿配置的扁平投影。 */
    function SliderPreview(props) {
      // 无自订阅：刷新源是父级（PluginSettingsCard）传入的 vc prop，父重渲染即跟随。
      var vc = props.vc;
      var countState = React.useState(5);
      var count = countState[0];
      var setShape = function (n) {
        var next = Math.max(1, Math.min(6, n));
        countState[1](next);
        indexState[1](next);   // 顶格：气泡（MAX 限定）与阈值渐变一眼可见
      };
      var levels = makePreviewLevels(count);
      var levelCount = levels.length;
      // 初始停在顶格（最高档）：气泡是 MAX 限定演出、阈值渐变只在顶格附近可见，
      // 停次高档会让「气泡数量/速度/阈值」四项配置改了像没改。
      var indexState = React.useState(function () { return Math.max(0, levels.length - 1); });
      var index = indexState[0];
      var setIndex = indexState[1];
      var hoverState = React.useState(-1);
      var hovered = hoverState[0];
      var setHovered = hoverState[1];
      var layerRef = React.useRef(null);
      var stageRef = React.useRef(null);
      var previewSliderRef = React.useRef(null);
      useBubbleSpeedNorm(previewSliderRef);

      var previewMeterPair = meterPairOf(vc);
      var display = thoughtDisplay(levels, levels[index].id);
      var seatColors = seatThinkColors(vc, display, previewMeterPair);

      // 草稿变量只作用于预览舞台：作用域 <style> 同时给亮/暗两套（暗色跟宿主
      // body[data-ds-dark-theme] 切换）——不能内联 style 设变量（内联恒赢，暗色块会被
      // 亮色值压死，症状就是「预览的亮暗模式失效」）。变量清单与 applyThemeVars 同源
      // （themeVarDecls），只差选择器前缀：预览与会话观感永不漂移。
      var previewDecl = themeVarDecls(vc);
      var previewVarsCss =
        ".dts-preview__stage{" + previewDecl.light + "}" +
        "body[data-ds-dark-theme] .dts-preview__stage{" + previewDecl.dark + "}";

      // 漂浮粒子：开关开时直接在预览舞台上跑同一套 96 颗粒子；
      // 颜色烘进 sprite 是一次性的 → 调色板变化必须停旧挂新（否则改色无反应）。
      useFloatingParticles(
        vc.composerParticlesOn === true,
        function () {
          var stage = stageRef.current;
          if (!stage || typeof stage.getBoundingClientRect !== "function") return null;
          var rect = stage.getBoundingClientRect();
          return rect && rect.width > 0 ? rect : null;
        },
        function () { return layerRef.current; },
        particlePaletteFrom(vc),
        String(vc.composerParticlesLight) + "\u0000" + String(vc.composerParticlesDark),
      );

      return React.createElement(
        "div",
        { className: "dts-preview", "data-dts-part": "preview" },
        React.createElement("style", {
          "data-dts-part": "preview-vars",
          key: "preview-vars",
          dangerouslySetInnerHTML: { __html: previewVarsCss },
        }),
        React.createElement(
          "div",
          {
            className: "dts-preview__stage",
            "data-dts-part": "preview-stage",
            "data-dts-backdrop": vc.composerBorderOn === true ? "1" : undefined,
            "data-dts-glow": vc.composerGlowOn === true ? "1" : undefined,
            ref: stageRef,
          },
          React.createElement("div", {
            className: "dts-preview__layers",
            "data-dts-part": "preview-layers",
            "aria-hidden": "true",
            ref: layerRef,
          }),
          vc.sliderOn === true ? React.createElement(
            "div",
            { className: "dts-slider", "data-dts-part": "preview-slider", "data-disabled": "false", ref: previewSliderRef },
            sliderVisualNodes({
              levels: levels,
              index: index,
              filled: display.filled,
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
                // 悬停判定与真实菜单滑杆同一套几何（50-algorithms）
                setHovered(hoveredStopIndex(event.currentTarget.getBoundingClientRect(), event.clientX, event.pointerType, levelCount));
              },
              onPointerLeave: function () { setHovered(-1); },
            }),
          ) : null,
          React.createElement(
            "span",
            {
              className: "dts-preview__seat",
              "data-dts-part": "preview-seat",
              "data-dts-seat": vc.seatBorderOn === true ? "1" : undefined,
              "data-dts-seat-glow": vc.seatGlowOn === true ? "1" : undefined,
            },
            t("请选择模型"),
            vc.seatThink === true ? React.createElement(
              "span",
              { className: "dts-seat", "data-dts-part": "preview-seat-think", "aria-hidden": "true" },
              React.createElement(
                "span",
                { className: "dts-seat__meter" },
                React.createElement("span", {
                  className: "dts-seat__meterFill",
                  "data-on": display.meterPct > 0 ? "1" : "0",
                  style: {
                    height: display.meterPct + "%",
                    background: display.filled ? seatColors.background : undefined,
                  },
                }),
              ),
            ) : null,
            React.createElement(
              "span",
              {
                className: "dts-preview__seatEffort",
                style: vc.seatTextColor === true && display.filled === true
                  ? { color: seatColors.textColor }
                  : undefined,
              },
              levels[index].name,
            ),
          ),
        ),
        React.createElement(
          "div",
          { className: "dts-preview__tools", "data-dts-part": "preview-tools" },
          t("实时预览"),
        ),
        React.createElement(
          "div",
          { className: "dts-card__rowCol", "data-dts-part": "preview-count" },
          React.createElement(
            "div",
            { className: "dts-card__rowHead" },
            React.createElement("span", null, t("档位数")),
            React.createElement("span", { className: "dts-card__val" }, String(count)),
          ),
          React.createElement("input", {
            type: "range", className: "dts-card__range", min: 1, max: 6, step: 1, value: count,
            "aria-label": t("档位数"),
            onChange: function (event) { setShape(Number(event.currentTarget.value)); },
          }),
        ),
      );
    }

    /* ── 卡片控件助手 ── */
    function themeSectionTitle(text) {
      return React.createElement("div", { className: "dts-card__sectionTitle" }, text);
    }
    function themeFieldRow(label, control, key, depth) {
      return React.createElement("label", {
        className: "dts-card__field", key: key,
        style: depth ? { marginLeft: depth * 16 + "px" } : undefined,
      },
      React.createElement("span", null, label), control);
    }
    /** 数值行：标签 + 实时值同行（拖动即变），整行原生拖动条在下。depth = 层级缩进。 */
    function themeSliderRow(labelText, valueText, input, key, depth) {
      return React.createElement("div", {
        className: "dts-card__rowCol", key: key,
        style: depth ? { marginLeft: depth * 16 + "px" } : undefined,
      },
      React.createElement(
        "div",
        { className: "dts-card__rowHead" },
        React.createElement("span", null, labelText),
        React.createElement("span", { className: "dts-card__val" }, valueText),
      ),
      input);
    }
    function themeColorInput(value, label, onChange, key) {
      return React.createElement("input", {
        key: key,
        type: "color", className: "dts-card__color", value: value, "aria-label": label,
        onChange: function (event) { onChange(event.currentTarget.value); },
      });
    }
    /** 插件详情页设置卡片（plugins.bundle.config 插槽渲染）——主题编辑器：
     *  预设二选一（ZCode / HighSpeed）起步 → 主题字段逐项可调（改动进草稿、
     *  预览即时生效）→ 保存落 localStorage。纯配置插件：不保存多份主题、无自动切换。
     *  三键语义：保存 = 草稿写存储；放弃 = 只丢草稿回已保存值；恢复默认 = 立即清
     *  已保存配置回出厂观感（写存储，无需再保存）。 */
    function PluginSettingsCard() {
      var saved = useSettings();
      var draftState = React.useState(null);
      var draft = draftState[0] || saved;
      var setDraft = draftState[1];
      var dirty = draftState[0] !== null && JSON.stringify(draft) !== JSON.stringify(saved);
      var patch = function (p) { setDraft(Object.assign({}, draft, p)); };
      var patchTheme = function (p) {
        setDraft(Object.assign({}, draft, { theme: mergeThemePatch(draft.theme, p) }));
      };
      var vc = effectiveVisual(draft);   // 草稿的扁平投影（开关 + 主题）供预览与行条件
      var th = draft.theme;

      /* checkbox 行的统一构造：结构开关、主题字段开关、反语义开关（max-follow）
         三者只有数据来源与 patch 通道不同，形状只此一份（data-dts-key 供测试/审计）。 */
      var checkboxRow = function (key, checked, onChange, labelText, depth) {
        return React.createElement(
          "label",
          { key: key, className: "dts-card__opt", style: depth ? { marginLeft: depth * 16 + "px" } : undefined },
          React.createElement("input", {
            type: "checkbox",
            checked: checked,
            onChange: function (event) { onChange(event.currentTarget.checked === true); },
            "data-dts-key": key,
          }),
          React.createElement("span", null, t(labelText)),
        );
      };
      /* 开关行（原生 checkbox；结构/触发开关定义在 SETTINGS_SCHEMA） */
      var makeSwitch = function (key, depth) {
        var label = key;
        for (var s = 0; s < SETTINGS_SCHEMA.length; s += 1) {
          if (SETTINGS_SCHEMA[s].key === key) { label = SETTINGS_SCHEMA[s].label; break; }
        }
        return checkboxRow(key, vc[key] === true, function (checked) {
          var p = {};
          p[key] = checked;
          patch(p);
        }, label, depth);
      };
      /* 主题字段的开关行（checkbox 同款；data-dts-key 用主题路径） */
      var makeThemeSwitch = function (path, section, field, labelText, depth) {
        return checkboxRow(path, th[section][field] === true, function (checked) {
          var p = {};
          p[section] = {};
          p[section][field] = checked;
          patchTheme(p);
        }, labelText, depth);
      };
      /** 描边亮/暗色行（模型选框与聊天框两段共用，仅主题段与 key 前缀不同）。 */
      var borderPairRow = function (section, field, labelText, key) {
        return themeFieldRow(labelText, themeColorInput(th[section][field], key, function (v) {
          var p = {};
          p[section] = {};
          p[section][field] = v;
          patchTheme(p);
        }, key), key, 1);
      };

      /* 主题预设：二选一起步（点击 = 整份主题载入该预设；之后仍可逐项调整） */
      var presetRows = [];
      presetRows.push(React.createElement(
        "div",
        { className: "dts-themeBtns", key: "presets" },
        [PRESET_ZCODE_ID, PRESET_HS_ID].map(function (id) {
          var active = draft.activeThemeId === id;
          return React.createElement("button", {
            type: "button",
            key: id,
            "data-active": active ? "true" : "false",
            "data-dts-preset": id,
            "aria-pressed": active,
            onClick: function () {
              setDraft(Object.assign({}, draft, { activeThemeId: id, theme: presetTheme(id) }));
            },
          }, t(id === PRESET_ZCODE_ID ? "ZCode" : "HighSpeed"));
        }),
      ));


      /* 菜单滑杆：开关 → 结构件 → 气泡（子项随开关折叠；气泡参数在主题 bubbles 段） */
      var sliderRows = [];
      sliderRows.push(makeSwitch("sliderOn"));
      if (vc.sliderOn !== false) {
        sliderRows.push(makeSwitch("sliderStops", 1));
        if (vc.sliderStops !== false) sliderRows.push(makeSwitch("sliderStopsHoverGrow", 2));
        sliderRows.push(makeSwitch("sliderBubbles", 1));
        if (vc.sliderBubbles !== false) {
          sliderRows.push(themeSliderRow(t("气泡数量"), String(th.bubbles.count),
            React.createElement("input", {
              type: "range", className: "dts-card__range", min: 1, max: 48, step: 1, value: th.bubbles.count,
              "aria-label": t("气泡数量"),
              onChange: function (event) { patchTheme({ bubbles: { count: Number(event.currentTarget.value) } }); },
            }),
            "bubble-count", 2));
          sliderRows.push(themeSliderRow(t("气泡速度"), th.bubbles.speed.toFixed(1) + "×",
            React.createElement("input", {
              type: "range", className: "dts-card__range", min: 0.5, max: 2, step: 0.1, value: th.bubbles.speed,
              "aria-label": t("气泡速度"),
              onChange: function (event) { patchTheme({ bubbles: { speed: Number(event.currentTarget.value) } }); },
            }),
            "bubble-speed", 2));
          sliderRows.push(themeSliderRow(t("气泡阈值"), String(th.bubbles.threshold),
            React.createElement("input", {
              type: "range", className: "dts-card__range", min: 0, max: 100, step: 5, value: th.bubbles.threshold,
              "aria-label": t("气泡阈值"),
              onChange: function (event) { patchTheme({ bubbles: { threshold: Number(event.currentTarget.value) } }); },
            }),
            "bubble-threshold", 2));
        }
      }

      /* 颜色：滑杆胶囊/档位名文字/竖条（跟随态）共用同一把采样尺（主题 effort 段） */
      var colorRows = [];
      colorRows.push(themeFieldRow(t("颜色区间"),
        React.createElement("span", { style: { display: "flex", gap: "6px", alignItems: "center" } }, [
          themeColorInput(th.effort.from, "effort-from", function (v) { patchTheme({ effort: { from: v } }); }, "effort-from"),
          themeColorInput(th.effort.to, "effort-to", function (v) { patchTheme({ effort: { to: v } }); }, "effort-to"),
        ]), "effort"));
      colorRows.push(themeFieldRow(t("渐变色彩空间"),
        React.createElement("select", {
          className: "dts-card__select", value: th.effort.space,
          onChange: function (event) { patchTheme({ effort: { space: event.currentTarget.value } }); },
        }, [
          React.createElement("option", { key: "oklab", value: "oklab" }, "OKLab"),
          React.createElement("option", { key: "oklch", value: "oklch" }, "OKLCH"),
          React.createElement("option", { key: "srgb", value: "srgb" }, "sRGB"),
        ]), "space"));
      colorRows.push(themeSliderRow(t("渐变阈值"), String(th.maxGradient.threshold),
        React.createElement("input", {
          type: "range", className: "dts-card__range", min: 0, max: 100, step: 5, value: th.maxGradient.threshold,
          "aria-label": t("渐变阈值"),
          onChange: function (event) { patchTheme({ maxGradient: { threshold: Number(event.currentTarget.value) } }); },
        }),
        "max-threshold"));
      // 渐变色对联动隐藏：默认跟随颜色区间（不出现选择器），勾了自定义才显示色对
      colorRows.push(checkboxRow(
        "theme.maxGradient.follow",
        th.maxGradient.follow === false,
        function (checked) { patchTheme({ maxGradient: { follow: !checked } }); },
        "自定义渐变色对",
      ));
      if (th.maxGradient.follow === false) {
        colorRows.push(themeFieldRow(t("渐变色对"),
          React.createElement("span", { style: { display: "flex", gap: "6px", alignItems: "center" } }, [
            themeColorInput(th.maxGradient.from, "max-from", function (v) { patchTheme({ maxGradient: { from: v } }); }, "max-from"),
            themeColorInput(th.maxGradient.to, "max-to", function (v) { patchTheme({ maxGradient: { to: v } }); }, "max-to"),
          ]), "max", 1));
      }

      /* 模型选框：Think 样式（竖条）/文字换色/描边/辉光 互相独立 */
      var seatRows = [];
      seatRows.push(makeSwitch("seatThink"));
      if (vc.seatThink !== false) {
        seatRows.push(themeFieldRow(t("竖条配色"),
          React.createElement("select", {
            className: "dts-card__select", value: th.meter.mode,
            onChange: function (event) { patchTheme({ meter: { mode: event.currentTarget.value } }); },
          }, [
            React.createElement("option", { key: "follow", value: "follow" }, t("跟随")),
            React.createElement("option", { key: "solid", value: "solid" }, t("纯色")),
            React.createElement("option", { key: "custom", value: "custom" }, t("渐变")),
          ]), "meter-mode", 1));
        if (th.meter.mode === "solid") {
          seatRows.push(themeFieldRow(t("竖条颜色"),
            themeColorInput(th.meter.from, "meter-from", function (v) { patchTheme({ meter: { from: v } }); }, "meter-from"), "meter-color"));
        } else if (th.meter.mode === "custom") {
          seatRows.push(themeFieldRow(t("竖条色对"),
            React.createElement("span", { style: { display: "flex", gap: "6px", alignItems: "center" } }, [
              themeColorInput(th.meter.from, "meter-from", function (v) { patchTheme({ meter: { from: v } }); }, "meter-from"),
              themeColorInput(th.meter.to, "meter-to", function (v) { patchTheme({ meter: { to: v } }); }, "meter-to"),
            ]), "meter-colors", 2));
        }
      }
      seatRows.push(makeSwitch("seatTextColor"));
      seatRows.push(makeThemeSwitch("theme.seat.borderOn", "seat", "borderOn", "描边"));
      if (th.seat.borderOn !== false) {
        seatRows.push(borderPairRow("seat", "borderLight", t("描边亮色"), "seat-border-light"));
        seatRows.push(borderPairRow("seat", "borderDark", t("描边暗色"), "seat-border-dark"));
      }
      seatRows.push(makeThemeSwitch("theme.seat.glowOn", "seat", "glowOn", "辉光"));

      /* 聊天框：描边 / 辉光（独立开关）/ 悬浮粒子，子配置随开关联动 */
      var composerRows = [];
      composerRows.push(makeThemeSwitch("theme.composer.borderOn", "composer", "borderOn", "描边"));
      if (th.composer.borderOn !== false) {
        composerRows.push(borderPairRow("composer", "borderLight", t("描边亮色"), "border-light"));
        composerRows.push(borderPairRow("composer", "borderDark", t("描边暗色"), "border-dark"));
      }
      composerRows.push(makeThemeSwitch("theme.composer.glowOn", "composer", "glowOn", "辉光"));
      composerRows.push(makeThemeSwitch("theme.composer.particlesOn", "composer", "particlesOn", "悬浮粒子"));
      if (th.composer.particlesOn !== false) {
        composerRows.push(themeFieldRow(t("粒子亮色"),
          themeColorInput(th.composer.particlesLight, "particle-light", function (v) { patchTheme({ composer: { particlesLight: v } }); }), "particle-light", 1));
        composerRows.push(themeFieldRow(t("粒子暗色"),
          themeColorInput(th.composer.particlesDark, "particle-dark", function (v) { patchTheme({ composer: { particlesDark: v } }); }), "particle-dark", 1));
      }

      var presetSection = React.createElement("div", { className: "dts-card__section", key: "sec-preset" },
        themeSectionTitle(t("主题预设")),
        presetRows,
      );
      var sliderSection = React.createElement("div", { className: "dts-card__section", key: "sec-slider" },
        themeSectionTitle(t("菜单滑杆")),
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
        themeSectionTitle(t("聊天框")),
        composerRows,
      );

      return React.createElement(
        "div",
        { className: "dts-card", "data-dts-part": "settings-card" },
        React.createElement(SliderPreview, { vc: vc }),
        presetSection,
        sliderSection,
        colorSection,
        seatSection,
        composerSection,
        React.createElement(
          "div",
          { className: "dts-card__actions" },
          React.createElement("button", {
            type: "button",
            // 恢复默认 = 立即重置已保存配置（写存储，界面即刻回出厂观感）；
            // 放弃 = 只丢草稿回到已保存值——两者语义不同，没保存过时结果才恰好一样。
            onClick: function () { resetSettings(); setDraft(null); },
          }, t("恢复默认")),
          dirty ? React.createElement("button", {
            type: "button", className: "dts-card__discard",
            onClick: function () { setDraft(null); },
          }, t("放弃")) : null,
          React.createElement("button", {
            type: "button", className: "dts-card__save", disabled: dirty === false,
            onClick: function () { writeSettings(draft); setDraft(null); },
          }, t(dirty === true ? "保存" : "已保存")),
        ),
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
      try {
        if (ctx.locale && typeof ctx.locale.register === "function") {
          if (typeof ctx.effect === "function") ctx.effect(function () { ctx.locale.register(LOCALE_NS, DICTS); }, "think-slider.locale");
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
      HighSpeedPanel: HighSpeedPanel,
      PluginSettingsCard: PluginSettingsCard,
      createDirectoryAccess: createDirectoryAccess,
      createCommitController: createCommitController,
      effectiveEffortId: effectiveEffortId,
      effortPresentation: effortPresentation,
      levelsOf: levelsOf,
      makePreviewLevels: makePreviewLevels,
      maxPairOf: maxPairOf,
      meterBackgroundFor: meterBackgroundFor,
      meterPairOf: meterPairOf,
      playFloatingParticles: playFloatingParticles,
      readSettings: readSettings,
      resetSettings: resetSettings,
      visualDefaults: visualDefaults,
      writeSettings: writeSettings,
    };

    return module.exports;
  },
});
