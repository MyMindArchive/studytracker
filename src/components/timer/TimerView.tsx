import { useEffect, useMemo, useState } from "react";
import { Bell, BellOff, CalendarPlus, Check, Pause, Play, Plus, Square, SkipForward, X } from "lucide-react";
import { applyTheme, useApp } from "../../store/app";
import { COUNTUP_MAX_SECONDS, TIMER_MODES, useTimer } from "../../store/timer";
import { NodePicker } from "../ui/NodePicker";
import { Modal } from "../ui/Modal";
import { Field, NumberInput } from "../ui/Field";
import { fmtClock, fmtDuration, fmtHours, fmtSpan } from "../../lib/time";
import { cn } from "../../lib/cn";
import { Dial } from "./Dial";
import { subjectIndex } from "../../lib/rollup";
import { dataUrlToObjectUrl } from "../../lib/media";
import { upNext } from "../../lib/focus";
import { relativeDue } from "../../lib/time";
import { PriorityChip } from "../tree/TreeRow";
import { wallOf } from "../../lib/paintings";
import { Easel } from "../walk/Easel";
import { Festival } from "../kyoto/Festival";
import { Forge } from "../kyoto/Forge";
import { Parade } from "../kyoto/Parade";
import { Pond } from "../kyoto/Pond";
import { RoundWindow } from "../kyoto/RoundWindow";
import { StoneGarden } from "../kyoto/StoneGarden";
import { HoldAir } from "../kyoto/Weather";
import { Stall } from "../vietnam/Stall";
import { Basin } from "../ui/Basin";
import { Disc } from "../ui/Disc";
import { Seine } from "../ui/Seine";
import { Worn } from "../ui/Worn";
import { useToday } from "./useToday";
import { ViewHeader } from "../layout/ViewHeader";
import { LogTimeDialog } from "../time/LogTimeDialog";
import { timerFinding } from "../../lib/findings";
import { sessionsToday } from "../../lib/stats";
import { projectColor } from "../../lib/projectColor";
import { useNight } from "../../lib/kyoto";
import { sessionShare } from "../../lib/measure";

/** Where today's ring starts and stops in the dial's 400 unit box: as wide as the countdown's, and clear of it. */
const DISC_OUTER = 160;
const DISC_HOLE = 144;
/** The river on the timer carries no boats. */
const NO_LANES: never[] = [];
/** One click goals for a count-up, in hours. */
const GOALS = [1, 2, 3, 4];

export function TimerView() {
  const t = useTimer();
  const presets = useApp((s) => s.settings.timer_presets);
  const backdrop = useApp((s) => s.settings.timer_background);
  const overlay = useApp((s) => s.settings.timer_overlay);
  const tone = useApp((s) => s.settings.timer_overlay_tone);
  const nodes = useApp((s) => s.nodes);
  const goal = useApp((s) => s.settings.countup_goal_hours);
  const rest = useApp((s) => s.settings.single_break_minutes);
  const update = useApp((s) => s.updateSetting);
  const sessions = useApp((s) => s.sessions);
  const blocksToday = useMemo(() => sessionsToday(sessions).length, [sessions]);
  const night = useNight();
  const [logOpen, setLogOpen] = useState(false);
  /** the same number as in the navigation */
  const { hours: today, target: dailyTarget, measure: todayRing } = useToday();
  // A blob: URL keeps the (possibly large) data: URL out of the DOM; revoked when it changes.
  const [bgUrl, setBgUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!backdrop) {
      setBgUrl(null);
      return;
    }
    const url = dataUrlToObjectUrl(backdrop.data);
    setBgUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [backdrop]);
  const remaining = t.remaining();
  const countUp = t.mode === "countup";
  const elapsed = t.elapsed();
  const running = t.phase === "running";
  const idle = t.phase === "idle";
  const isBreak = t.blockKind !== "work";
  const node = nodes.find((n) => n.id === t.nodeId);
  // Untagged time has to be sorted out in the inbox later, so it is a choice and not the default.
  const { suggestTask } = t;
  useEffect(() => {
    if (idle) suggestTask();
  }, [idle, nodes, suggestTask]);
  const subject = node ? subjectIndex(nodes).get(node.id) : undefined;
  const color = isBreak ? "var(--ok)" : projectColor(subject?.color);
  // The dial draws what is left of a countdown. A count-up fills it: once round is the goal, and past it the ring stays full.
  const progress = countUp ? 1 - elapsed / (goal * 3600) : idle ? 0 : 1 - remaining / Math.max(1, t.plannedSeconds);

  /** what the large picture beside the clock shows, in the skin that has one */
  /** it stays where the session ended, through the break after it and until the next one begins */
  const lit = t.finished ? 1 : idle ? t.reached : sessionShare({ mode: t.mode, elapsed, goalSeconds: goal * 3600, remaining, plannedSeconds: t.plannedSeconds, round: t.round, rounds: t.cycle.rounds, isBreak });
  /** the same in steps of half a percent: a picture that moves every second is painted again every second, for a change nobody sees */
  const step = Math.floor(lit * 200) / 200;
  /** how far the work in the nights with a story is: the same, but steel does not grow back, nor a firework or snow, when minutes are added */
  const built = t.added && t.mode !== "countup" && !isBreak && !idle ? Math.floor(sessionShare({ mode: t.mode, elapsed, goalSeconds: 1, remaining: 1 - t.done(), plannedSeconds: 1, round: t.round, rounds: t.cycle.rounds, isBreak }) * 200) / 200 : step;
  /** and the end of the story waits until the question in front of it is answered. */
  const asked = t.tagPrompt || t.tagSoon ? Math.min(built, 0.995) : built;
  /** the picture on the easel: the one that belongs to the project, and in a cycle how far this round will get */
  const wall = useMemo(() => wallOf(nodes), [nodes]);
  const round = !idle && t.mode === "cycle" && !isBreak ? t.round / Math.max(1, t.cycle.rounds) : step;
  const litOf = idle || t.finished ? undefined : countUp ? `of your ${goal}h goal` : t.mode === "single" ? `of ${fmtSpan(t.plannedSeconds)}` : `of ${t.cycle.rounds} rounds`;

  const digits = fmtClock(countUp ? Math.min(COUNTUP_MAX_SECONDS, elapsed) : remaining);

  // an app that stays open for days finds out here that it is another evening, and never in the middle of a session
  useEffect(() => {
    if (useTimer.getState().phase === "idle") applyTheme(useApp.getState().settings);
  }, []);

  // Drawn again once a second while the clock runs, through the tick
  void t.tick;

  const [minutesDraft, setMinutesDraft] = useState<string | null>(null);
  useEffect(() => setMinutesDraft(null), [t.singleMinutes]);

  // when the bell rings: at the end of a countdown, at the goal of a count-up
  const toBell = countUp ? goal * 3600 - elapsed : remaining;
  const bellAt = running && toBell > 0 ? new Date(Date.now() + toBell * 1000) : null;
  const stateLabel = idle
    ? countUp
      ? `count up to ${goal}h`
      : t.mode === "single"
      ? `${t.singleMinutes} min`
      : `${t.cycle.rounds} rounds · ${t.cycle.workMinutes} / ${t.cycle.breakMinutes} min`
    : isBreak
      ? t.blockKind === "longbreak"
        ? "long break"
        : "break"
      : t.phase === "paused"
        ? "paused"
        : node
          ? node.name
          : "focus";

  return (
    <div className="flex h-full flex-col">
      <ViewHeader title="Timer" finding={timerFinding(blocksToday)}>
        <button className="btn" onClick={() => setLogOpen(true)} title="Record hours worked away from the timer">
          <CalendarPlus size={14} /> Log time
        </button>
      </ViewHeader>
      <div className="timer-stage min-h-0 flex-1" data-tone={bgUrl ? tone : undefined} style={{ "--stage-overlay": overlay } as React.CSSProperties}>
        {bgUrl && <div className="timer-stage-bg" style={{ backgroundImage: `url("${bgUrl}")` }} aria-hidden />}
        <div className="timer-stage-content h-full overflow-y-auto px-6 py-6">
          <div className="timer-layout">
            <div className="timer-scene" role="img" aria-label={t.finished ? "The session is finished" : idle && lit > 0 ? `The last session got to ${Math.round(lit * 100)}% of the goal` : idle ? "This session has not started yet" : `${Math.round(lit * 100)}% ${litOf}`}>
              <Worn by="paris">
                <Seine lanes={NO_LANES} overall={lit} label={litOf} active={null} quiet />
              </Worn>
              <Worn by="louvre">
                <Easel painting={subject ? (wall.get(subject.id) ?? 0) : null} share={step} round={round} label={litOf} />
              </Worn>
              <Worn by="kyoto">
                {night === "forge" ? (
                  // the sword is taken off the block when the question in front of it is answered
                  <Forge share={asked} clock={step} busy={running && !isBreak} label={litOf} />
                ) : night === "parade" ? (
                  // the shrine is not lit before that either
                  <Parade share={asked} clock={step} label={litOf} />
                ) : night === "festival" ? (
                  // the last firework waits until the question in front of it is answered
                  <Festival share={asked} clock={step} busy={running && !isBreak} label={litOf} />
                ) : night === "window" ? (
                  // and here nobody comes in before that
                  <RoundWindow share={asked} clock={step} label={litOf} />
                ) : night === "pond" ? (
                  // nor does anybody sit down to tea
                  <Pond share={asked} clock={step} label={litOf} />
                ) : (
                  <StoneGarden share={step} round={round} label={litOf} />
                )}
              </Worn>
              <Worn by="vietnam">
                <Stall share={step} label={litOf} />
              </Worn>
            </div>
            {/* beside the picture, which is one image to a screen reader */}
            <Worn by="kyoto">
              <HoldAir season={night === "window" ? "winter" : undefined} water={night === "pond"} ghosts={night === "parade"} cat />
            </Worn>
            <div className="timer-dial">
              <div className="dial-wrap">
                <Dial progress={progress} color={color} interactive={idle && t.mode === "single"} minutes={t.singleMinutes} onMinutes={(m) => t.setSingleMinutes(m)} />
                <Disc className="pointer-events-none absolute inset-0" rings={[todayRing]} outer={DISC_OUTER} hole={DISC_HOLE} />
                <Worn by="paris">
                  <Basin share={Math.min(1, today / Math.max(0.01, dailyTarget))} className="pointer-events-none absolute" />
                </Worn>
                <div className="dial-readout pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <div className={cn("timer-digits", t.phase === "paused" && "opacity-65")} data-long={digits.length > 5}>
                    {digits}
                  </div>
                  <div className="dial-state mt-1 truncate">{stateLabel}</div>
                  {bellAt && (
                    <div className="dial-bell mt-1 flex items-center gap-1 text-muted" title={countUp ? `When you reach ${goal}h` : "When the time is up"}>
                      <Bell size={13} /> {bellAt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    </div>
                  )}
                  {t.mode === "cycle" && !idle && (
                    <div className="mt-2 flex items-center gap-1.5" aria-label={`Round ${t.round} of ${t.cycle.rounds}`}>
                      {Array.from({ length: t.cycle.rounds }, (_, i) => (
                        <span key={i} className="round-dot" data-state={i + 1 < t.round || (i + 1 === t.round && isBreak) ? "done" : i + 1 === t.round ? "current" : "todo"} />
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* controls */}
              <div className="dial-controls">
                {idle ? (
                  <button className="round-btn" data-primary onClick={t.start}>
                    <Play size={18} />
                    <span>Start</span>
                  </button>
                ) : (
                  <>
                    <button className="round-btn" style={{ "--tint": "var(--stop, var(--danger))" } as React.CSSProperties} onClick={t.requestAbort}>
                      {isBreak || countUp ? <X size={18} /> : <Square size={16} />}
                      <span>{isBreak ? "End" : countUp ? "Discard" : "Abort"}</span>
                    </button>
                    {countUp ? (
                      <button className="round-btn" data-primary={running ? true : undefined} style={running ? undefined : ({ "--tint": "var(--ok)" } as React.CSSProperties)} onClick={t.finish} title="Stop and log the time counted">
                        <Check size={18} />
                        <span>Finish</span>
                      </button>
                    ) : (
                    <div className="dial-extend flex items-center gap-2">
                      <button className="btn btn-sm rounded-[var(--r-pill)] px-3" onClick={() => t.extend(5)}>
                        <Plus size={12} /> 5
                      </button>
                      <button className="btn btn-sm rounded-[var(--r-pill)] px-3" onClick={() => t.extend(10)}>
                        <Plus size={12} /> 10
                      </button>
                      {isBreak && (
                        <button className="btn btn-sm rounded-[var(--r-pill)] px-3" onClick={t.skipBreak}>
                          <SkipForward size={12} /> Skip
                        </button>
                      )}
                    </div>
                    )}
                    <button className="round-btn" data-primary={running ? undefined : true} style={running ? ({ "--tint": "var(--warn)" } as React.CSSProperties) : undefined} onClick={running ? t.pause : t.resume}>
                      {running ? <Pause size={18} /> : <Play size={18} />}
                      <span>{running ? "Pause" : "Resume"}</span>
                    </button>
                  </>
                )}
              </div>
              <p className="timer-note text-center text-xs text-balance text-muted">
                <span className="kbd">space</span> start / pause{"\u00a0"}· {countUp ? `logged when you finish, or at ${COUNTUP_MAX_SECONDS / 3600} h` : `elapsed ${fmtDuration(elapsed)}`}
                <br />
                {/* what the figure in the dial shows; the skin that has the figure shows its line */}
                <span className="disc-note">
                  The inner ring is today: {`${fmtHours(today)} of ${fmtHours(dailyTarget, dailyTarget % 1 ? 1 : 0)}.`.replaceAll(" ", "\u00a0")}
                </span>
                <span className="basin-note">
                  The water is today: {`${fmtHours(today)} of ${fmtHours(dailyTarget, dailyTarget % 1 ? 1 : 0)}.`.replaceAll(" ", "\u00a0")}
                </span>
              </p>
              {t.alarmPlaying && (
                <button className="dial-alarm btn btn-primary rounded-[var(--r-pill)] px-4" onClick={t.stopAlarm} title="Stop the bell (Esc)">
                  <BellOff size={14} /> Stop sound
                </button>
              )}
            </div>

            <div className="timer-side flex min-w-0 flex-col gap-5">
              {/* the mode cannot change while the clock runs, so it is not offered then */}
              {idle && (
                <div className="seg seg-lg self-start">
                  {TIMER_MODES.map((m) => (
                    <button key={m.id} onClick={() => t.setMode(m.id)} className="seg-item" data-active={t.mode === m.id} aria-pressed={t.mode === m.id}>
                      {m.label}
                    </button>
                  ))}
                </div>
              )}

              {idle && t.mode === "single" && (
                <div className="flex flex-wrap items-center gap-2">
                  {presets.map((p) => (
                    <button key={p} className={cn("btn btn-sm rounded-[var(--r-pill)] px-3", t.singleMinutes === p && "btn-primary")} onClick={() => t.setSingleMinutes(p)}>
                      {p} min
                    </button>
                  ))}
                  <input
                    type="number"
                    min={1}
                    max={600}
                    className="input w-20 text-right"
                    value={minutesDraft ?? t.singleMinutes}
                    onChange={(e) => setMinutesDraft(e.target.value)}
                    onBlur={() => {
                      if (minutesDraft !== null) t.setSingleMinutes(Number(minutesDraft) || t.singleMinutes);
                      setMinutesDraft(null);
                    }}
                    onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
                    aria-label="Minutes"
                  />
                  <span className="text-sm text-muted">min</span>
                  <span className="flex basis-full items-center gap-2 text-sm text-muted">
                    then a break of
                    <NumberInput value={rest} min={0} max={60} step={1} className="input w-16 text-right" ariaLabel="Break after it, in minutes" onChange={(v) => update("single_break_minutes", v ?? 0)} />
                    min
                  </span>
                </div>
              )}
              {idle && t.mode === "cycle" && (
                <div className="card grid grid-cols-12 items-end gap-3 *:col-span-4 [&>*:nth-child(4)]:col-span-7 [&>*:nth-child(5)]:col-span-5">
                  <Field label="Work" hint="min">
                    <NumberInput value={t.cycle.workMinutes} min={1} step={1} className="input w-full" onChange={(v) => t.setCycle({ workMinutes: Math.max(1, v ?? 1) })} />
                  </Field>
                  <Field label="Break" hint="min">
                    <NumberInput value={t.cycle.breakMinutes} min={0} step={1} className="input w-full" onChange={(v) => t.setCycle({ breakMinutes: Math.max(0, v ?? 0) })} />
                  </Field>
                  <Field label="Rounds">
                    <NumberInput value={t.cycle.rounds} min={1} step={1} className="input w-full" onChange={(v) => t.setCycle({ rounds: Math.max(1, Math.round(v ?? 1)) })} />
                  </Field>
                  <Field label="Long break every" hint="rounds">
                    <NumberInput value={t.cycle.longBreakEvery} min={0} step={1} className="input w-full" onChange={(v) => t.setCycle({ longBreakEvery: Math.max(0, Math.round(v ?? 0)) })} />
                  </Field>
                  <Field label="Long break" hint="min">
                    <NumberInput value={t.cycle.longBreakMinutes} min={0} step={1} className="input w-full" onChange={(v) => t.setCycle({ longBreakMinutes: Math.max(0, v ?? 0) })} />
                  </Field>
                </div>
              )}

              {countUp && <Goal seconds={elapsed} goal={goal} running={!idle} />}

              {/* tag */}
              <div>
                <label className="mb-1 block text-xs text-muted" htmlFor="timer-task">
                  Task
                </label>
                <NodePicker id="timer-task" value={t.nodeId} onChange={t.setNode} emptyLabel="Untagged (goes to the inbox)" className="input w-full" upNextFirst />
              </div>

              {idle && <UpNext selected={t.nodeId} onPick={t.setNode} />}
            </div>
          </div>

          {/* abort dialog */}
          <Modal
            open={t.abortPrompt}
            onOpenChange={(o) => !o && t.cancelAbort()}
            title={countUp ? "Discard this session?" : "Abort this session?"}
            description={countUp ? `You have counted ${fmtDuration(t.elapsed())}. Discarded time is not logged.` : `You've studied for ${fmtDuration(t.elapsed())} of ${fmtDuration(t.plannedSeconds)}. Credit that time or discard it?`}
            footer={
              <>
                <button className="btn" onClick={t.cancelAbort}>
                  Keep going
                </button>
                <button className="btn btn-danger" onClick={() => t.confirmAbort(false)}>
                  Discard
                </button>
                <button className="btn btn-primary" onClick={() => t.confirmAbort(true)}>
                  {countUp ? "Log" : "Credit"} {fmtDuration(t.elapsed())}
                </button>
              </>
            }
          />

          {/* untagged prompt */}
          <TagPrompt />
        </div>
      </div>
      <LogTimeDialog open={logOpen} onOpenChange={setLogOpen} />
    </div>
  );
}

/** The count-up against its goal, with the buttons that set how far. The large picture beside it, .timer-scene, shows the same. */
function Goal({ seconds, goal, running }: { seconds: number; goal: number; running: boolean }) {
  const left = goal * 3600 - seconds;
  return (
    <div className="grid gap-2">
      <p>
        <span className="stat text-2xl">{!running ? `${goal}h` : fmtSpan(left > 0 ? Math.ceil(left / 60) * 60 : Math.floor(-left / 60) * 60)}</span>{" "}
        <span className="text-sm text-muted">{!running ? "goal" : left > 0 ? `to your ${goal}h goal` : `past your ${goal}h goal`}</span>
      </p>
      <GoalPicker goal={goal} />
    </div>
  );
}

/** How far a count-up should go. It can be moved while the clock runs. */
function GoalPicker({ goal }: { goal: number }) {
  const update = useApp((s) => s.updateSetting);
  const max = COUNTUP_MAX_SECONDS / 3600;
  return (
    <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Hours to count up to">
      {GOALS.map((h) => (
        <button key={h} className={cn("btn btn-sm rounded-[var(--r-pill)] px-3", goal === h && "btn-primary")} aria-pressed={goal === h} onClick={() => update("countup_goal_hours", h)}>
          {h}h
        </button>
      ))}
      <span className="flex items-center gap-1.5">
        <NumberInput value={goal} min={0.25} max={max} step={0.25} className="input w-16 text-right" ariaLabel="Goal in hours" onChange={(v) => v && update("countup_goal_hours", v)} />
        <span className="text-sm text-muted">h</span>
      </span>
    </div>
  );
}

function TagPrompt() {
  const pending = useTimer((s) => s.tagPrompt);
  const resolve = useTimer((s) => s.resolveTagPrompt);
  const [choice, setChoice] = useState<string | null>(null);
  useEffect(() => setChoice(null), [pending]);
  return (
    <Modal
      open={pending !== null}
      onOpenChange={(o) => !o && resolve(null)}
      title="Tag this session?"
      description={pending ? `${fmtDuration(pending.actual_seconds)} is saved in the inbox. Pick its task now, or leave it there.` : undefined}
      footer={
        <>
          <button className="btn" onClick={() => resolve(null)}>
            Skip
          </button>
          <button className="btn btn-primary" disabled={!choice} onClick={() => resolve(choice)}>
            Assign
          </button>
        </>
      }
    >
      <NodePicker value={choice} onChange={setChoice} ariaLabel="Task" className="input w-full" autoFocus />
    </Modal>
  );
}

/** The top of the Focus order, one click from being the next block's task. */
function UpNext({ selected, onPick }: { selected: string | null; onPick: (id: string) => void }) {
  const nodes = useApp((s) => s.nodes);
  const rollup = useApp((s) => s.rollup);
  const dailyTarget = useApp((s) => s.settings.daily_target_hours);
  const setView = useApp((s) => s.setView);
  const items = useMemo(() => upNext({ nodes, rollup, dailyTargetHours: dailyTarget, today: new Date() }), [nodes, rollup, dailyTarget]);
  if (items.length === 0) return null;
  return (
    <div className="card w-full p-2">
      <div className="flex items-center justify-between px-1 pb-1">
        <span className="table-head">Up next</span>
        <button className="min-h-6 text-xs text-muted hover:text-fg" onClick={() => setView("focus")}>
          See all →
        </button>
      </div>
      {items.map((i) => {
        const due = i.deadline ? relativeDue(i.deadline) : null;
        const active = selected === i.node.id;
        return (
          <button
            key={i.node.id}
            className="pick-row flex w-full items-center gap-3 rounded px-1.5 py-1 text-left text-sm"
            onClick={() => onPick(i.node.id)}
            title={`Tag the timer with ${i.node.name}`}
            aria-pressed={active}
          >
            <span className="dot h-3 w-3 shrink-0" style={{ background: projectColor(i.subject.color) }} />
            <span className="min-w-0 flex-1">
              <span className="block truncate" title={i.node.name}>
                {i.node.name}
              </span>
              {i.subject.id !== i.node.id && <span className="block truncate text-xs text-muted">{i.subject.name}</span>}
            </span>
            {i.priority !== null && <PriorityChip priority={{ rank: i.priority, inherited: i.priorityInherited }} />}
            {due && (
              <span className="due min-w-16 shrink-0 text-right" data-tone={due.tone}>
                {due.label}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
