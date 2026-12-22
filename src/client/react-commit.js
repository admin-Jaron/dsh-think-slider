import * as React from "react";

function useCommittedRef(value) {
  var ref = React.useRef(value);
  // 浏览器在绘制前更新已提交的值；服务端渲染不执行布局 effect。
  var useCommitEffect = typeof document === "undefined" ? React.useEffect : React.useLayoutEffect;
  useCommitEffect(function () { ref.current = value; }, [value]);
  return ref;
}

export { useCommittedRef };
