import { useCallback, useState, type PointerEvent as ReactPointerEvent } from "react";

/** Widths someone has dragged live in localStorage: they belong to the screen, not to the study data. */
export function readJson<T>(key: string, fallback: T, check: (v: unknown) => v is T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const v = JSON.parse(raw);
    return check(v) ? v : fallback;
  } catch {
    return fallback;
  }
}
export function writeJson(key: string, v: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(v));
  } catch {
    /* storage unavailable: widths last for this session only */
  }
}
export const isNumber = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
export const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** The menu in pixels: icons alone, or wide enough for its words. Nothing in between fits either. */
export const NAV = { icons: 56, min: 168, normal: 208, max: 320 };
export const navWidth = (dragged: number) => (dragged < (NAV.icons + NAV.min) / 2 ? NAV.icons : clamp(Math.round(dragged), NAV.min, NAV.max));
/** One press of an arrow key; at the narrow end it steps over the gap. */
export const navStep = (w: number, dir: 1 | -1) => {
  if (w === NAV.icons) return dir > 0 ? NAV.min : w;
  return w === NAV.min && dir < 0 ? NAV.icons : clamp(w + dir * 16, NAV.min, NAV.max);
};

/**
 * Horizontal drag helper shared by the menu, the tree's columns and its details pane.
 * Calls `onMove(deltaX)` while dragging and `onEnd()` on release.
 */
export function useHorizontalDrag() {
  const [active, setActive] = useState<string | null>(null);
  const start = useCallback((e: ReactPointerEvent, id: string, onMove: (dx: number) => void, onEnd: () => void) => {
    e.preventDefault();
    e.stopPropagation();
    const x0 = e.clientX;
    setActive(id);
    const prevCursor = document.body.style.cursor;
    const prevSelect = document.body.style.userSelect;
    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";
    const move = (ev: PointerEvent) => onMove(ev.clientX - x0);
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      document.body.style.cursor = prevCursor;
      document.body.style.userSelect = prevSelect;
      setActive(null);
      onEnd();
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  }, []);
  return { active, start };
}
