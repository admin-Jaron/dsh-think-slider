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
