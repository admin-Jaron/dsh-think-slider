import * as React from "react";

var EMPTY_SOURCE = Object.freeze({ subscribe: function () { return function () {}; }, getSnapshot: function () { return undefined; } });
function useSource(source, fallback) {
  var target = source && typeof source.subscribe === "function" && typeof source.getSnapshot === "function" ? source : EMPTY_SOURCE;
  var value = React.useSyncExternalStore(
    React.useCallback(function (fn) { return target.subscribe(fn); }, [target]),
    React.useCallback(function () { return target.getSnapshot(); }, [target]),
    function () { return undefined; },
  );
  return value === undefined ? fallback : value;
}

export { EMPTY_SOURCE, useSource };
