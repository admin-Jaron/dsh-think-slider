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

