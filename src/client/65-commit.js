    /* 会话内提交管道：超时、迟到结果和卸载互不干扰。 */
    function createCommitController(access, timers, update) {
      var current = null;
      var closed = false;

      function cancel() {
        if (current && current.timer !== null) timers.clear(current.timer);
        current = null;
      }
      function send(level) {
        if (closed || !access || !level || typeof level.id !== "string" || !level.id) return;
        var snapshot = access.getSnapshot();
        var selected = snapshot && snapshot.current;
        if (!selected || typeof selected.provider !== "string" || typeof selected.model !== "string") {
          update({ error: t("模型目录尚未就绪，无法写入档位") });
          return;
        }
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
          current = null;
          update({ optimistic: null, busy: false,
            error: request.acked ? null : t("档位切换超时，宿主未回报结果（已回滚显示）") });
        }, COMMIT_DEADLINE_MS);
        var selection = { provider: selected.provider, model: selected.model, reasoningEffort: level.id };
        var result;
        try { result = directory.select(selection); } catch (error) { result = Promise.reject(error); }
        Promise.resolve(result).then(function (outcome) {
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
          cancel();
          update({ optimistic: null, busy: false, error: errorTextOf(error) });
        });
      }
      return {
        send: send,
        acknowledge: function (id) {
          if (!current || current.id !== id) return;
          current.acked = true;
          update({ optimistic: null });
          if (!current.inFlight) cancel();
        },
        dispose: function () { closed = true; cancel(); },
      };
    }
