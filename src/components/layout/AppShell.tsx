import { useEffect } from "react";
import { BarChart3, Inbox, ListTree, Settings as SettingsIcon, Target, Timer as TimerIcon } from "lucide-react";
import { useApp, type View } from "../../store/app";
import { useTimer } from "../../store/timer";
import { TreeView } from "../tree/TreeView";
import { FocusView } from "../focus/FocusView";
import { TimerView } from "../timer/TimerView";
import { InboxView } from "../inbox/InboxView";
import { DashboardView } from "../dashboard/DashboardView";
import { SettingsView } from "../settings/SettingsView";
import { TodayFigure } from "./TodayFigure";
import { unassignedHours } from "../../lib/stats";
import { fmtClock } from "../../lib/time";
import { childrenOf } from "../../lib/rollup";
import { cn } from "../../lib/cn";

const NAV: { id: View; label: string; icon: typeof ListTree }[] = [
  { id: "tree", label: "Tree", icon: ListTree },
  { id: "focus", label: "Focus", icon: Target },
  { id: "timer", label: "Timer", icon: TimerIcon },
  { id: "inbox", label: "Inbox", icon: Inbox },
  { id: "dashboard", label: "Dashboard", icon: BarChart3 },
  { id: "settings", label: "Settings", icon: SettingsIcon },
];

function isEditingTarget(el: EventTarget | null): boolean {
  if (!(el instanceof HTMLElement)) return false;
  const tag = el.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || el.isContentEditable;
}

const CONTROL = "button, a[href], summary, [role='button'], [role='tab'], [role='switch']";
const OVERLAY = "[role='dialog'], [role='alertdialog'], [role='menu']";
const within = (el: EventTarget | null, selector: string): boolean => el instanceof Element && el.closest(selector) !== null;

export function AppShell() {
  const view = useApp((s) => s.view);
  const setView = useApp((s) => s.setView);
  const sessions = useApp((s) => s.sessions);
  const threshold = useApp((s) => s.settings.unassigned_badge_threshold_hours);
  const unassigned = unassignedHours(sessions);
  const showBadge = unassigned > threshold;

  const phase = useTimer((s) => s.phase);
  const tick = useTimer((s) => s.tick);
  const remaining = useTimer((s) => s.shown)();
  void tick;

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
        if (app.view !== "timer" && useTimer.getState().phase !== "idle") app.toast("Timer " + (useTimer.getState().phase === "running" ? "running" : "paused"));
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

  // Window title mirrors the countdown
  useEffect(() => {
    document.title = phase === "idle" ? "StudyTracker" : `${fmtClock(remaining)} · StudyTracker`;
  }, [phase, remaining]);

  return (
    <div className="flex h-full">
      {/* Below 1000px the sidebar keeps only its icons, so the tree gets the width. */}
      <nav className="sidebar flex w-52 shrink-0 flex-col max-[999px]:w-14">
        <div className="px-4 pt-5 pb-3 max-[999px]:px-0 max-[999px]:text-center">
          <div className="brand max-[999px]:hidden">StudyTracker</div>
          <div className="brand min-[1000px]:hidden" title="StudyTracker">ST</div>
          <div className="text-[11px] text-muted max-[999px]:hidden">local-first</div>
        </div>
        <ul className="flex flex-col gap-0.5 px-2">
          {NAV.map(({ id, label, icon: Icon }) => (
            <li key={id}>
              <button
                onClick={() => setView(id)}
                className="nav-item relative max-[999px]:justify-center"
                data-active={view === id}
                aria-current={view === id ? "page" : undefined}
                aria-label={label}
                title={label}
              >
                <Icon size={16} className="shrink-0" />
                <span className="flex-1 text-left max-[999px]:hidden">{label}</span>
                {id === "inbox" && showBadge && (
                  <>
                    <span className="badge max-[999px]:hidden">{unassigned.toFixed(1)}h</span>
                    <span className="dot absolute right-1.5 top-1.5 h-2 w-2 bg-accent min-[1000px]:hidden" aria-hidden />
                  </>
                )}
                {id === "timer" && phase !== "idle" && (
                  <>
                    <span className={cn("font-mono text-[11px] max-[999px]:hidden", phase === "paused" ? "text-muted" : "text-accent")}>{fmtClock(remaining)}</span>
                    <span className={cn("dot absolute right-1.5 top-1.5 h-2 w-2 min-[1000px]:hidden", phase === "paused" ? "bg-muted" : "bg-accent")} aria-hidden />
                  </>
                )}
              </button>
            </li>
          ))}
        </ul>
        <div className="mt-auto flex flex-col gap-1 px-4 pb-4 text-[11px] text-muted max-[999px]:hidden">
          <div>
            <span className="kbd">space</span> start / pause
          </div>
          <div>
            <span className="kbd">N</span> new task
          </div>
          <div>
            <span className="kbd">E</span> edit percent
          </div>
          <div>
            <span className="kbd">⌘Z</span> undo
          </div>
        </div>
        <TodayFigure />
      </nav>
      <main className="min-w-0 flex-1 overflow-hidden">
        {view === "tree" && <TreeView />}
        {view === "focus" && <FocusView />}
        {view === "timer" && <TimerView />}
        {view === "inbox" && <InboxView />}
        {view === "dashboard" && <DashboardView />}
        {view === "settings" && <SettingsView />}
      </main>
    </div>
  );
}
