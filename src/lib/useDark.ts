import { useSyncExternalStore } from "react";

/** Whether the page is dark, for pictures that are another picture at night. applyTheme() writes it on <html>, also when the system changes its own. */
export function useDark(): boolean {
  return useSyncExternalStore(
    (changed) => {
      const watch = new MutationObserver(changed);
      watch.observe(document.documentElement, { attributeFilter: ["class"] });
      return () => watch.disconnect();
    },
    () => document.documentElement.classList.contains("dark"),
    () => false,
  );
}
