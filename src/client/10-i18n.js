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
      "渐变位置": "Gradient start position",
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
      "自定义渐变色对": "Custom gradient pair",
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
      "渐变位置": "グラデーション開始位置",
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
      "自定义渐变色对": "カスタム・グラデーションペア",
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
      "渐变位置": "Inicio del degradado",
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
      "自定义渐变色对": "Par de degradado personalizado",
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
      "渐变位置": "Début du dégradé",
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
      "自定义渐变色对": "Paire de dégradé personnalisée",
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
      "渐变位置": "Verlaufsbeginn",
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
      "自定义渐变色对": "Eigenes Farbpaar für den Verlauf",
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
      "渐变位置": "Начало градиента",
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
      "自定义渐变色对": "Своя пара цветов градиента",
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
      "渐变位置": "Início do degradê",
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
      "自定义渐变色对": "Par de degradado personalizado",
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

