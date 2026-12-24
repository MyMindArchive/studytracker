import { useCallback, useLayoutEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";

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

/** The details pane in pixels. It is dragged between min and max and never takes the list below `list`. */
export const PANE = { min: 300, normal: 340, max: 640, drawer: 380 };
/**
 * How wide a docked details pane can be beside a list that needs `list` pixels for its names,
 * or null when both do not fit and the pane has to lie over the list as a drawer. The pane
 * gives way before the names do. It goes by the room there is and not by the window, because
 * the menu can be dragged from 56 to 320.
 */
export const paneFit = (room: number, wanted: number, list: number): number | null =>
  room - PANE.min < list ? null : Math.min(clamp(wanted, PANE.min, PANE.max), room - list);

/** The width of an element, kept up to date. */
export function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const read = () => setWidth(el.clientWidth);
    read();
    const watch = new ResizeObserver(read);
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  return [ref, width] as const;
}

/** Whether an element is at least `min` pixels wide. It only speaks up when that changes, not at every pixel of a drag. */
export function useRoomFor<T extends HTMLElement>(min: number) {
  const ref = useRef<T>(null);
  const [enough, setEnough] = useState(false);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const read = () => setEnough(el.clientWidth >= min);
    read();
    const watch = new ResizeObserver(read);
    watch.observe(el);
    return () => watch.disconnect();
  }, [min]);
  return [ref, enough] as const;
}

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
