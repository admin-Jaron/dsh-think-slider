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

