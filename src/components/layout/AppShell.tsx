import { lazy, Suspense, useEffect, useRef, useState, type CSSProperties } from "react";
import { BarChart3, Inbox, ListTree, Settings as SettingsIcon, Target, Timer as TimerIcon } from "lucide-react";
import { useApp, type View } from "../../store/app";
import { useTimer } from "../../store/timer";
import { TreeView } from "../tree/TreeView";
import { FocusView } from "../focus/FocusView";
import { TimerView } from "../timer/TimerView";
import { InboxView } from "../inbox/InboxView";
import { SettingsView } from "../settings/SettingsView";
import { TodayFigure } from "./TodayFigure";
import { unassignedHours } from "../../lib/stats";
import { fmtClock } from "../../lib/time";
import { childrenOf } from "../../lib/rollup";
import { MOD } from "../../lib/keys";
import { cn } from "../../lib/cn";
import { type Night, useNight } from "../../lib/kyoto";
import { isNumber, NAV, navStep, navWidth, readJson, useHorizontalDrag, writeJson } from "../../lib/resize";

/**
 * `keys` goes in the tooltip. `room` is the stop the screen is on the walk through the Louvre, `place` and `sign` where
 * it is in Kyoto, and `nights` the same on the nights with a story there; the skin that is one shows it.
 */
const VIEWS: { id: View; label: string; room: string; place: string; sign: string; nights?: Record<Night, { place: string; sign: string }>; icon: typeof ListTree; keys?: string }[] = [
  { id: "tree", label: "Tree", room: "the plan", place: "the chest", sign: "箪笥", icon: ListTree, keys: `N new task · E edit percent · ${MOD}Z undo` },
  { id: "focus", label: "Focus", room: "the stairs", place: "the garden path", sign: "露地", icon: Target },
  { id: "timer", label: "Timer", room: "the studio", place: "the stone garden", sign: "石庭", nights: { pond: { place: "the pond", sign: "夜桜" }, festival: { place: "the festival", sign: "花火" }, forge: { place: "the forge", sign: "鍛冶" }, parade: { place: "the ghost parade", sign: "百鬼" }, window: { place: "the round window", sign: "円窓" } }, icon: TimerIcon, keys: "Space start / pause" },
  { id: "inbox", label: "Inbox", room: "the store", place: "the entrance", sign: "玄関", icon: Inbox },
  { id: "dashboard", label: "Dashboard", room: "the red room", place: "the folding screen", sign: "屏風", icon: BarChart3 },
  { id: "settings", label: "Settings", room: "the workshop", place: "the shelves", sign: "棚", icon: SettingsIcon },
];

/** Its chart library is a third of the program and no other screen needs it, so it comes just after the first screen. */
const loadDashboard = () => import("../dashboard/DashboardView");
const DashboardView = lazy(() => loadDashboard().then((m) => ({ default: m.DashboardView })));

const NAV_KEY = "studytracker.nav_w";

function isEditingTarget(el: EventTarget | null): boolean {
  if (!(el instanceof HTMLElement)) return false;
  const tag = el.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || el.isContentEditable;
}

const CONTROL = "button, a[href], summary, [role='button'], [role='tab'], [role='switch']";
const OVERLAY = "[role='dialog'], [role='alertdialog'], [role='menu']";
const within = (el: EventTarget | null, selector: string): boolean => el instanceof Element && el.closest(selector) !== null;

/**
 * The running clock, as text. The timer ticks every second, and whoever listens is drawn again: only the small
 * parts that show the time do, never the shell, which would draw the whole open screen along with it.
 */
const useClock = () => useTimer((s) => (s.phase === "idle" ? null : fmtClock(s.shown())));

/** Window title mirrors the countdown */
function TitleClock() {
  const clock = useClock();
  useEffect(() => {
    document.title = clock === null ? "StudyTracker" : `${clock} · StudyTracker`;
  }, [clock]);
  return null;
}

function NavClock() {
  const clock = useClock();
  const paused = useTimer((s) => s.phase === "paused");
  if (clock === null) return null;
  return (
    <>
      <span className={cn("font-mono text-xs @max-[9rem]/nav:hidden", paused ? "text-muted" : "text-accent")}>{clock}</span>
      <span className={cn("dot absolute right-1.5 top-1.5 h-2 w-2 @min-[9rem]/nav:hidden", paused ? "bg-muted" : "bg-accent")} aria-hidden />
    </>
  );
}

export function AppShell() {
  const view = useApp((s) => s.view);
  const setView = useApp((s) => s.setView);
  const sessions = useApp((s) => s.sessions);
  const threshold = useApp((s) => s.settings.unassigned_badge_threshold_hours);
  const unassigned = unassignedHours(sessions);
  const showBadge = unassigned > threshold;
  const night = useNight();

  const [navW, setNavW] = useState(() => navWidth(readJson(NAV_KEY, NAV.normal, isNumber)));
  const navRef = useRef(navW);
  const drag = useHorizontalDrag();
  const resizeNav = (w: number) => {
    navRef.current = w;
    setNavW(w);
  };
  const saveNav = (w: number) => {
    resizeNav(w);
    writeJson(NAV_KEY, w);
  };

  useEffect(() => {
    const t = setTimeout(() => loadDashboard().catch(() => {}), 1500);
    return () => clearTimeout(t);
  }, []);

  // Global keyboard shortcuts
  useEffect(() => {
    // A mouse click leaves focus on the button it hit, and Space should still
    // reach the timer then. Focus the keyboard moved there belongs to the control.
    let focusFromPointer = false;
    const onPointer = () => {
      focusFromPointer = true;
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Tab") focusFromPointer = false;
      const meta = e.metaKey || e.ctrlKey;
      if (meta && e.key.toLowerCase() === "z" && !e.shiftKey) {
        if (isEditingTarget(e.target)) return;
        e.preventDefault();
        useApp.getState().undo();
        return;
      }
      if (isEditingTarget(e.target) || meta) return;
      // Inside a dialog or menu the keys work that dialog or menu, not the app behind it.
      if (e.key !== "Escape" && within(e.target, OVERLAY)) return;
      const app = useApp.getState();
      if (e.altKey) {
        // Alt+Up / Alt+Down: move the selected row among its siblings (manual order only)
        if ((e.key === "ArrowUp" || e.key === "ArrowDown") && app.view === "tree" && app.selectedNodeId) {
          e.preventDefault();
          if (app.treeSort !== "manual") {
            app.toast("Switch the tree to manual order to move rows");
            return;
          }
          const node = app.nodes.find((n) => n.id === app.selectedNodeId);
          if (!node) return;
          const sibs = childrenOf(app.nodes).get(node.parent_id) ?? [];
          const idx = sibs.findIndex((n) => n.id === node.id);
          const target = e.key === "ArrowUp" ? idx - 1 : idx + 1;
          if (target < 0 || target >= sibs.length) return;
          app.moveNode(node.id, node.parent_id, target);
        }
        return;
      }
      if (e.key === " " || e.code === "Space") {
        if (!focusFromPointer && within(e.target, CONTROL)) return;
        e.preventDefault();
        useTimer.getState().toggle();
        const { phase, nodeId } = useTimer.getState();
        const task = app.nodes.find((n) => n.id === nodeId)?.name;
        if (app.view !== "timer" && phase !== "idle") app.toast(`Timer ${phase}${task ? ` on "${task}"` : ""}`);
      } else if (e.key.toLowerCase() === "n") {
        e.preventDefault();
        if (app.view !== "tree") app.setView("tree");
        if (app.selectedNodeId) app.addNear(app.selectedNodeId);
        else app.addSubject();
      } else if (e.key.toLowerCase() === "e") {
        if (app.view === "tree" && app.selectedNodeId) {
          e.preventDefault();
          app.requestEditPct();
        }
      } else if (e.key === "Escape") {
        if (useTimer.getState().alarmPlaying) useTimer.getState().stopAlarm();
        else app.select(null);
      }
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onPointer, true);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onPointer, true);
    };
  }, []);

  return (
    <div className="app-shell">
      <TitleClock />
      {/* Dragged narrow, or below 1000px, the menu keeps only its icons. */}
      <nav className="sidebar" style={{ "--nav-w": `${navW}px` } as CSSProperties}>
        <div className="brand-block">
          <div className="brand @max-[9rem]/nav:hidden">StudyTracker</div>
          <div className="brand @min-[9rem]/nav:hidden" title="StudyTracker">ST</div>
        </div>
        <ul className="nav-list">
          {VIEWS.map(({ id, label, room, place, sign, nights, icon: Icon, keys }) => (
            <li key={id}>
              <button
                onClick={() => setView(id)}
                className="nav-item relative @max-[9rem]/nav:justify-center"
                data-active={view === id}
                aria-current={view === id ? "page" : undefined}
                aria-label={label}
                title={keys ? `${label}\n${keys}` : label}
              >
                <Icon size={16} className="nav-icon shrink-0" />
                <span className="nav-label flex-1 text-left @max-[9rem]/nav:hidden">
                  {label}
                  <span className="nav-room text-xs">{room}</span>
                  <span className="nav-place text-xs">{(night && nights?.[night].place) ?? place}</span>
                </span>
                {id === "inbox" && showBadge && (
                  <>
                    <span className="badge @max-[9rem]/nav:hidden">{unassigned.toFixed(1)}h</span>
                    <span className="dot absolute right-1.5 top-1.5 h-2 w-2 bg-accent @min-[9rem]/nav:hidden" aria-hidden />
                  </>
                )}
                {id === "timer" && <NavClock />}
                <span className="nav-sign @max-[9rem]/nav:hidden" lang="ja" aria-hidden>
                  {(night && nights?.[night].sign) ?? sign}
                </span>
              </button>
            </li>
          ))}
        </ul>
        <TodayFigure />
        <div
          className="nav-resizer"
          data-active={drag.active === "nav"}
          role="separator"
          tabIndex={0}
          aria-orientation="vertical"
          aria-label="Resize menu"
          aria-valuemin={NAV.icons}
          aria-valuemax={NAV.max}
          aria-valuenow={navW}
          title="Drag to resize · double-click to reset"
          onPointerDown={(e) => {
            const from = e.currentTarget.parentElement!.offsetWidth;
            drag.start(e, "nav", (dx) => resizeNav(navWidth(from + dx)), () => writeJson(NAV_KEY, navRef.current));
          }}
          onDoubleClick={() => saveNav(NAV.normal)}
          onKeyDown={(e) => {
            if (e.key === "ArrowLeft" || e.key === "ArrowRight") saveNav(navStep(navW, e.key === "ArrowRight" ? 1 : -1));
          }}
        />
      </nav>
      <main className="min-h-0 min-w-0 flex-1 overflow-hidden">
        {view === "tree" && <TreeView />}
        {view === "focus" && <FocusView />}
        {view === "timer" && <TimerView />}
        {view === "inbox" && <InboxView />}
        {view === "dashboard" && (
          <Suspense fallback={null}>
            <DashboardView />
          </Suspense>
        )}
        {view === "settings" && <SettingsView />}
      </main>
    </div>
  );
}
