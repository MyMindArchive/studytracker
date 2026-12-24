import { useEffect, useRef, useState } from "react";

/**
 * Whether something on the dashboard has come near the part you see. It is for what is dear to draw and lies below the
 * fold: the place for it is kept free, and it is drawn before you get there. Once drawn it stays.
 */
export function useNear<T extends Element>() {
  const ref = useRef<T>(null);
  const [near, setNear] = useState(() => typeof IntersectionObserver === "undefined");
  useEffect(() => {
    const at = ref.current;
    if (near || !at) return;
    // the margin counts from the edges of the box that scrolls, so that box has to be named
    const watch = new IntersectionObserver((seen) => seen.some((e) => e.isIntersecting) && setNear(true), { root: at.closest(".dash"), rootMargin: "700px 0px" });
    watch.observe(at);
    return () => watch.disconnect();
  }, [near]);
  return [ref, near] as const;
}
