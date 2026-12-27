import { useEffect, useRef, useState } from "react";
import { AlertTriangle, Check, Download, FolderOpen, HardDriveDownload, Image as ImageIcon, Music, RefreshCw, Square, Upload, Volume2 } from "lucide-react";
import { useApp } from "../../store/app";
import { Field, NumberInput } from "../ui/Field";
import { Modal } from "../ui/Modal";
import { CURRENT_SCHEMA_VERSION } from "../../db/migrations";
import { copyDatabase, dirname, fileExists, isTauri, openPath, pickFolder, pickOpenFile, pickOpenFiles, readBytes, readText, downloadBlob, joinPath, playChime, stopChime } from "../../platform";
import { dataUrlBytes, fmtBytes, pickMedia, shrinkImage, IMAGE_QUALITIES, IMAGE_QUALITY_LABEL, MAX_AUDIO_BYTES } from "../../lib/media";
import { parseNodesCsv, type ImportedNodeRow } from "../../lib/csv";
import { backupCounts, type BackupFile } from "../../lib/backup";
import { backupFromFiles, type PickedFile } from "../../lib/restore";
import { mirrorFiles, writeMirror } from "../../lib/mirror";
import { DB_FILENAME, rememberStoragePath } from "../../db";
import { earlierFile } from "../../db/idb";
import { PACE_PERIODS, ROLLUP_MODES, SEASON_CHOICES, type PacePeriodDays, type Settings, type SkinId } from "../../types";
import { ROLLUP_HELP, ROLLUP_LABEL } from "../../lib/rollup";
import { cycleBlocks } from "../../lib/cycle";
import { SKINS } from "../../lib/skins";
import { fmtSpan } from "../../lib/time";
import { seasonOf } from "../../lib/kyoto";
import { cn } from "../../lib/cn";
import { SqlJsDriver } from "../../db/sqljs";
import { ViewHeader } from "../layout/ViewHeader";
import { sectionId, Workbench } from "../walk/Workbench";
import { Shelves } from "../kyoto/Shelves";
import { Worn } from "../ui/Worn";

/** The dashboard of every skin, by day and by night (art/skins). */
const PICTURES = import.meta.glob<string>("../../assets/skins/*.webp", { eager: true, query: "?url", import: "default" });
const skinPicture = (id: SkinId, time: "day" | "night") => PICTURES[`../../assets/skins/${id}-${time}.webp`];

const PACE_PERIOD_LABEL: Record<PacePeriodDays, string> = { 2: "2 days", 3: "3 days", 7: "Week" };
const PACE_PERIOD_HELP: Record<PacePeriodDays, string> = {
  2: "Reacts fastest; looks back 12 days. Jumpy if you skip a day.",
  3: "Looks back 18 days. Follows a change in pace within a week or so.",
  7: "Calendar weeks, looking back 6 weeks. Steadiest, slowest to react.",
};

export function SettingsView() {
  const settings = useApp((s) => s.settings);
  const update = useApp((s) => s.updateSetting);
  const dbPath = useApp((s) => s.dbPath);
  const nodes = useApp((s) => s.nodes);
  const sessions = useApp((s) => s.sessions);
  const history = useApp((s) => s.history);
  const checklist = useApp((s) => s.checklist);
  const statusHistory = useApp((s) => s.statusHistory);
  const exportXlsx = useApp((s) => s.exportXlsx);
  const importNodes = useApp((s) => s.importNodes);
  const exportBackup = useApp((s) => s.exportBackup);
  const restoreBackup = useApp((s) => s.restoreBackup);
  const schemaVersion = useApp((s) => s.schemaVersion);
  const toast = useApp((s) => s.toast);
  const db = useApp((s) => s.db);

  const [presetsDraft, setPresetsDraft] = useState<string | null>(null);
  const [preview, setPreview] = useState<ImportedNodeRow[] | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const restoreRef = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<{ backup: BackupFile; from: string } | null>(null);
  const [restoring, setRestoring] = useState(false);
  const [saveFirst, setSaveFirst] = useState(true);

  const cycle = settings.cycle_defaults;
  const blocks = cycleBlocks(cycle);
  const setCycle = (patch: Partial<Settings["cycle_defaults"]>) => update("cycle_defaults", { ...cycle, ...patch });

  const changeFolder = async () => {
    const dir = await pickFolder(dbPath ? dirname(dbPath) : undefined);
    if (!dir) return;
    const target = joinPath(dir, DB_FILENAME);
    if (target === dbPath) return;
    try {
      if (await fileExists(target)) {
        toast("That folder already has a StudyTracker database; opening it. Reloading…");
      } else {
        // Carry the current data over, otherwise the app would open empty and
        // look as if everything had been lost. The old folder is left untouched.
        await copyDatabase(dbPath, target);
        toast("Copied your data to the new folder. Reloading…");
      }
    } catch (e) {
      toast(`Could not switch folder: ${e instanceof Error ? e.message : String(e)}`);
      return;
    }
    rememberStoragePath(target);
    setTimeout(() => location.reload(), 800);
  };

  const startImport = async () => {
    if (isTauri()) {
      const path = await pickOpenFile([{ name: "CSV", extensions: ["csv"] }]);
      if (!path) return;
      setPreview(parseNodesCsv(await readText(path)));
    } else {
      fileRef.current?.click();
    }
  };

  const readPicked = async (files: PickedFile[], label: string) => {
    try {
      setPending({ backup: await backupFromFiles(files, schemaVersion), from: label });
    } catch (e) {
      toast(e instanceof Error ? e.message : String(e), undefined, 10000);
    }
  };

  const startRestore = async () => {
    if (isTauri()) {
      const paths = await pickOpenFiles([{ name: "Backup, database or CSV", extensions: ["json", "db", "sqlite", "csv"] }]);
      if (!paths.length) return;
      const files = await Promise.all(paths.map(async (p) => ({ name: p.split(/[\\/]/).pop() ?? p, bytes: await readBytes(p) })));
      await readPicked(files, files.map((f) => f.name).join(", "));
    } else {
      restoreRef.current?.click();
    }
  };

  const applyRestore = async () => {
    if (!pending) return;
    setRestoring(true);
    try {
      // The one irreversible write in the app, so the way out of a mis-picked
      // file is offered before it happens rather than afterwards.
      if (saveFirst) await exportBackup();
      const c = await restoreBackup(pending.backup);
      setPending(null);
      toast(`Restored ${plural(c.nodes, "project or task", "projects and tasks")}, ${plural(c.sessions, "session")}, ${plural(c.history, "history row")}`, undefined, 8000);
    } catch (e) {
      toast(`Restore failed, nothing was changed: ${e instanceof Error ? e.message : String(e)}`, undefined, 12000);
    } finally {
      setRestoring(false);
    }
  };

  const [earlier, setEarlier] = useState<Uint8Array | null>(null);
  useEffect(() => {
    if (!isTauri()) earlierFile().then((b) => setEarlier(b ?? null), () => {});
  }, []);

  const existingIds = new Set(nodes.map((n) => n.id));

  const [busy, setBusy] = useState<"image" | "audio" | null>(null);
  const [previewing, setPreviewing] = useState(false);
  const previewBell = (data?: string | null) => {
    setPreviewing(true);
    playChime(data, () => setPreviewing(false));
  };
  const chooseBackground = async () => {
    setBusy("image");
    try {
      const picked = await pickMedia("image");
      if (!picked) return;
      const small = await shrinkImage(picked, settings.timer_background_quality);
      await update("timer_background", small);
      toast(`Backdrop set (${fmtBytes(dataUrlBytes(small.data))})`);
    } catch (e) {
      toast(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(null);
    }
  };
  const chooseBell = async () => {
    setBusy("audio");
    try {
      const picked = await pickMedia("audio");
      if (!picked) return;
      await update("bell", picked);
      previewBell(picked.data);
    } catch (e) {
      toast(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="flex h-full flex-col">
      <ViewHeader title="Settings" finding="every change is saved at once" />
      <div className="min-h-0 flex-1 overflow-y-auto p-5">
        <Worn by="louvre">
          <Workbench />
        </Worn>
        <Worn by="kyoto">
          <Shelves />
        </Worn>
        <div className="settings-page">
          <Section title="Appearance" desc="Pick a theme. It changes how everything looks, and none of your data." className="settings-look">
            <div className="skins" role="group" aria-label="Theme">
              {SKINS.map((s) => (
                <button key={s.id} className="skin-card" aria-pressed={settings.skin === s.id} title={s.blurb} onClick={() => update("skin", s.id)}>
                  <span className="skin-picture">
                    <img className="skin-day" src={skinPicture(s.id, "day")} alt="" width={480} height={300} loading="lazy" />
                    <img className="skin-night" src={skinPicture(s.id, "night")} alt="" width={480} height={300} loading="lazy" />
                  </span>
                  <span className="skin-name">
                    {s.label}
                    {settings.skin === s.id && <Check size={15} strokeWidth={3} aria-hidden />}
                  </span>
                  <span className="skin-line">{s.line}</span>
                </button>
              ))}
            </div>
            <div className="look-more">
              <Options label="Light or dark" of={["system", "light", "dark"]} value={settings.theme} name={(t) => t} onPick={(t) => update("theme", t)} shown />
              {/* only the skin with trees shows it */}
              <div className="season-field">
                <Options label="Season" of={SEASON_CHOICES} value={settings.season} name={(s) => (s === "auto" ? "by date" : s)} onPick={(s) => update("season", s)} shown />
                {settings.season === "auto" && <span className="text-xs text-muted">The date says {seasonOf(new Date())}.</span>}
              </div>
              <div className="season-field air-field">
                <Options label="Snow, petals and the cat" of={["falling", "still"]} value={settings.falling ? "falling" : "still"} name={(a) => a} onPick={(a) => update("falling", a === "falling")} shown />
              </div>
            </div>
          </Section>

          <div className="settings-cards">
            {/* what is changed most comes first; what is counted, and the data itself, after it */}
            <Section title="Targets">
              <Row label="Daily target" hint="What counts as a full day, in the menu and on the timer">
                <NumberInput value={settings.daily_target_hours} min={0} className="input set-number" onChange={(v) => update("daily_target_hours", Math.max(0, v ?? 0))} />
                <span className="set-unit">hours</span>
              </Row>
              <Row label="Inbox badge" hint="The menu shows it once more than this has no task">
                <NumberInput value={settings.unassigned_badge_threshold_hours} min={0} className="input set-number" onChange={(v) => update("unassigned_badge_threshold_hours", Math.max(0, v ?? 0))} />
                <span className="set-unit">hours</span>
              </Row>
            </Section>

            <Section title="Timer">
              <Row label="Quick choices" hint="Minutes for a single session, with commas between them">
                <input
                  className="input w-44"
                  value={presetsDraft ?? settings.timer_presets.join(", ")}
                  onChange={(e) => setPresetsDraft(e.target.value)}
                  onBlur={() => {
                    if (presetsDraft === null) return;
                    const list = presetsDraft
                      .split(/[,\s]+/)
                      .map((x) => Number(x))
                      .filter((n) => Number.isFinite(n) && n > 0)
                      .map((n) => Math.round(n));
                    if (list.length) update("timer_presets", [...new Set(list)]);
                    setPresetsDraft(null);
                  }}
                  onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
                />
              </Row>
              <div className="set-row" role="group" aria-label="Cycle">
                <span className="set-name">
                  Cycle
                  <span className="set-hint">
                    {plural(cycle.rounds, "round")} of {cycle.workMinutes} min, {fmtSpan(blocks.reduce((n, b) => n + b.minutes, 0) * 60)} with the breaks
                    {cycle.longBreakEvery > 0 && !blocks.some((b) => b.kind === "longbreak") && ". It ends before a long break"}
                  </span>
                </span>
                {/* as long as they are: what a change does to the evening is seen before it is lived */}
                {blocks.length <= 60 && (
                  <span className="cycle-strip" aria-hidden>
                    {blocks.map((b, i) => (
                      <span key={i} data-kind={b.kind} style={{ flexGrow: b.minutes }} />
                    ))}
                  </span>
                )}
                <div className="cycle-fields">
                  <Field label="Work" hint="min">
                    <NumberInput value={cycle.workMinutes} min={1} className="input w-full" onChange={(v) => setCycle({ workMinutes: Math.max(1, v ?? 1) })} />
                  </Field>
                  <Field label="Break" hint="min">
                    <NumberInput value={cycle.breakMinutes} min={0} className="input w-full" onChange={(v) => setCycle({ breakMinutes: Math.max(0, v ?? 0) })} />
                  </Field>
                  <Field label="Rounds">
                    <NumberInput value={cycle.rounds} min={1} className="input w-full" onChange={(v) => setCycle({ rounds: Math.max(1, Math.round(v ?? 1)) })} />
                  </Field>
                  <Field label="Long break" hint="min">
                    <NumberInput value={cycle.longBreakMinutes} min={0} className="input w-full" onChange={(v) => setCycle({ longBreakMinutes: Math.max(0, v ?? 0) })} />
                  </Field>
                  <Field label="Every" hint="rounds">
                    <NumberInput value={cycle.longBreakEvery} min={0} className="input w-full" ariaLabel="A long break after every so many rounds, 0 for none" onChange={(v) => setCycle({ longBreakEvery: Math.max(0, Math.round(v ?? 0)) })} />
                  </Field>
                </div>
              </div>
            </Section>

            <Section title="Backdrop & bell" desc="What a running timer looks like, and how it ends.">
              <Row group label="Picture" hint={settings.timer_background ? `${settings.timer_background.name}, ${fmtBytes(dataUrlBytes(settings.timer_background.data))}` : "Behind the countdown. JPG, PNG or WebP"}>
                {settings.timer_background && <img src={settings.timer_background.data} alt="" className="h-9 w-16 shrink-0 rounded-md border border-app object-cover" />}
                {settings.timer_background && (
                  <button className="btn btn-ghost" onClick={() => update("timer_background", null)}>
                    Remove
                  </button>
                )}
                <button className="btn" onClick={chooseBackground} disabled={busy !== null}>
                  {busy === "image" ? <RefreshCw size={14} className="animate-spin" /> : <ImageIcon size={14} />} Choose…
                </button>
              </Row>
              <Row group label="Picture size" hint="For the next picture you choose">
                <Options label="Picture size" of={IMAGE_QUALITIES} value={settings.timer_background_quality} name={(q) => IMAGE_QUALITY_LABEL[q]} onPick={(q) => update("timer_background_quality", q)} asWritten />
              </Row>
              {settings.timer_background && (
                <>
                  <Row group label="Shade over the picture" hint="So the digits can be read">
                    <Options label="Shade over the picture" of={["dark", "light"]} value={settings.timer_overlay_tone} name={(t) => t} onPick={(t) => update("timer_overlay_tone", t)} />
                  </Row>
                  <Row label="How strong the shade is">
                    <input
                      type="range"
                      min={0}
                      max={90}
                      step={5}
                      className="range range-thumb w-40"
                      style={{ "--range-fill": `${((settings.timer_overlay * 100) / 90) * 100}%` } as React.CSSProperties}
                      value={Math.round(settings.timer_overlay * 100)}
                      onChange={(e) => update("timer_overlay", Number(e.target.value) / 100)}
                    />
                    <span className="set-unit tabular-nums">{Math.round(settings.timer_overlay * 100)}%</span>
                  </Row>
                </>
              )}
              <Row label="Sound when the time is up">
                <Toggle checked={settings.sound} onChange={(v) => update("sound", v)} />
              </Row>
              <Row group label="Bell" hint={settings.bell ? settings.bell.name : `The built-in chime. Or your own, up to ${fmtBytes(MAX_AUDIO_BYTES)}`}>
                <button className="btn btn-ghost" onClick={() => (previewing ? stopChime() : previewBell(settings.bell?.data))}>
                  {previewing ? <Square size={14} /> : <Volume2 size={14} />} {previewing ? "Stop" : "Play"}
                </button>
                {settings.bell && (
                  <button className="btn btn-ghost" onClick={() => update("bell", null)}>
                    Reset
                  </button>
                )}
                <button className="btn" onClick={chooseBell} disabled={busy !== null}>
                  {busy === "audio" ? <RefreshCw size={14} className="animate-spin" /> : <Music size={14} />} Choose…
                </button>
              </Row>
            </Section>

            <Section title="Progress" desc="How the percent of a project comes from its tasks. A project or group can have a rule of its own, in its details.">
              <div className="grid gap-2 md:grid-cols-3" role="group" aria-label="Progress">
                {ROLLUP_MODES.map((m) => (
                  <button key={m} className="choice" data-active={settings.rollup_mode === m} aria-pressed={settings.rollup_mode === m} onClick={() => update("rollup_mode", m)}>
                    <span className="block text-sm font-medium">{ROLLUP_LABEL[m]}</span>
                    <span className="mt-0.5 block text-xs text-muted">{ROLLUP_HELP[m]}</span>
                  </button>
                ))}
              </div>
            </Section>

            <Section title="Pace" desc="The dashboard measures how fast you work in periods of this length, and looks back six of them at most.">
              <div className="grid gap-2 md:grid-cols-3" role="group" aria-label="Pace">
                {PACE_PERIODS.map((p) => (
                  <button key={p} className="choice" data-active={settings.pace_period_days === p} aria-pressed={settings.pace_period_days === p} onClick={() => update("pace_period_days", p)}>
                    <span className="block text-sm font-medium">{PACE_PERIOD_LABEL[p]}</span>
                    <span className="mt-0.5 block text-xs text-muted">{PACE_PERIOD_HELP[p]}</span>
                  </button>
                ))}
              </div>
            </Section>

            <Section
              title="Backup & restore"
              desc={
                isTauri()
                  ? "One file with everything in it. The app also makes a copy every day and keeps the last 7 in the backups folder."
                  : "One file with everything in it. The browser makes no copies by itself, so download one now and then."
              }
            >
              <div className="flex flex-wrap gap-2">
                <button
                  className="btn btn-primary"
                  onClick={async () => {
                    try {
                      const p = await exportBackup();
                      if (p) toast(isTauri() ? `Backup saved: ${p}` : `Backup downloaded: ${p}`);
                    } catch (e) {
                      toast(`Could not write the backup: ${e instanceof Error ? e.message : String(e)}`, undefined, 10000);
                    }
                  }}
                >
                  <HardDriveDownload size={14} /> Download backup
                </button>
                <button className="btn" onClick={startRestore}>
                  <Upload size={14} /> Restore from backup…
                </button>
                {earlier && (
                  <button
                    className="btn"
                    title="Your data exactly as it was before the last upgrade of the app. Restore from backup… reads this file."
                    onClick={() => downloadBlob("studytracker-before-upgrade.db", earlier, "application/x-sqlite3")}
                  >
                    Download copy from before the upgrade
                  </button>
                )}
                <input
                  ref={restoreRef}
                  type="file"
                  multiple
                  accept=".json,.db,.sqlite,.csv,application/json,text/csv"
                  className="hidden"
                  onChange={async (e) => {
                    const list = [...(e.target.files ?? [])];
                    e.target.value = "";
                    if (!list.length) return;
                    const files: PickedFile[] = await Promise.all(list.map(async (f) => ({ name: f.name, bytes: new Uint8Array(await f.arrayBuffer()) })));
                    await readPicked(files, files.map((f) => f.name).join(", "));
                  }}
                />
              </div>
              <p className="mt-2 text-xs text-muted">
                Restoring replaces what is in the app now, and shows you both before it does. It also reads a <code>{DB_FILENAME}</code> file, or the exported CSV files when you
                select them all together.
              </p>
            </Section>

            <Section title="Storage">
              {isTauri() ? (
                <Row group label="Where it is kept" hint={dbPath}>
                  <button className="btn" onClick={() => openPath(dbPath)} title="Show the file in its folder">
                    Show
                  </button>
                  <button className="btn" onClick={changeFolder}>
                    <FolderOpen size={14} /> Change…
                  </button>
                </Row>
              ) : (
                <Row group label="Where it is kept" hint="Clearing the data of this browser deletes it">
                  <span className="text-sm">In this browser, on this computer</span>
                </Row>
              )}
              <Row group label="What is in it">
                <span className="text-sm tabular-nums" title={`${plural(history.length, "entry", "entries")} of progress, form ${CURRENT_SCHEMA_VERSION} of the database`}>
                  {plural(nodes.length, "project or task", "projects and tasks")}, {plural(sessions.length, "session")}
                </span>
              </Row>
              <Row group label="Take it with you" hint="For Excel, Python or another app">
                <button
                  className="btn"
                  onClick={async () => {
                    const p = await exportXlsx();
                    if (p) toast(`Workbook saved: ${p}`);
                  }}
                >
                  <Download size={14} /> Excel
                </button>
                <button
                  className="btn"
                  onClick={async () => {
                    if (isTauri() && dbPath) {
                      await writeMirror(dirname(dbPath), { nodes, sessions, history, checklist, statusHistory, rollupMode: settings.rollup_mode });
                      toast("CSV files written next to the database");
                    } else {
                      for (const [name, text] of Object.entries(mirrorFiles({ nodes, sessions, history, checklist, statusHistory, rollupMode: settings.rollup_mode })))
                        downloadBlob(name, text, "text/csv");
                    }
                  }}
                >
                  <Download size={14} /> CSV
                </button>
                {!isTauri() && db instanceof SqlJsDriver && (
                  <button className="btn" onClick={() => downloadBlob(DB_FILENAME, db.exportBytes(), "application/x-sqlite3")}>
                    <Download size={14} /> Database
                  </button>
                )}
              </Row>
              {/* the browser cannot write files by itself, so there the switch would do nothing */}
              {isTauri() && (
                <Row label="Keep the CSV files up to date" hint="Written again after every change, so Excel and Python always read the latest">
                  <Toggle checked={settings.csv_mirror} onChange={(v) => update("csv_mirror", v)} />
                </Row>
              )}
              <Row group label="Add tasks from a file" hint="A CSV like nodes.csv. You see the rows before anything is written">
                <button className="btn" onClick={startImport}>
                  <Upload size={14} /> Choose…
                </button>
                <input
                  ref={fileRef}
                  type="file"
                  accept=".csv,text/csv"
                  className="hidden"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (f) setPreview(parseNodesCsv(await f.text()));
                    e.target.value = "";
                  }}
                />
              </Row>
            </Section>
          </div>
        </div>
      </div>

      <Modal
        open={pending !== null}
        onOpenChange={(o) => !o && !restoring && setPending(null)}
        title="Restore from backup"
        description="Everything currently in StudyTracker is replaced by the contents of this file. This cannot be undone."
        footer={
          <>
            <button className="btn" disabled={restoring} onClick={() => setPending(null)}>
              Cancel
            </button>
            <button className="btn btn-danger" disabled={restoring} onClick={applyRestore}>
              {restoring ? "Restoring…" : "Replace everything"}
            </button>
          </>
        }
      >
        {pending && (
          <div className="flex flex-col gap-3 text-sm">
            <p className="text-xs text-muted">
              From <span className="font-mono">{pending.from}</span>
              {pending.backup.exported_at ? ` · exported ${pending.backup.exported_at.slice(0, 16).replace("T", " ")}` : ""}
            </p>
            <table className="w-full text-xs">
              <thead className="table-head text-left">
                <tr>
                  <th className="px-2 py-1"> </th>
                  <th className="px-2 py-1 text-right">In the app now</th>
                  <th className="px-2 py-1 text-right">After restoring</th>
                </tr>
              </thead>
              <tbody>
                {(
                  [
                    ["Projects and tasks", nodes.length, backupCounts(pending.backup).nodes],
                    ["Sessions", sessions.length, backupCounts(pending.backup).sessions],
                    ["History rows", history.length + statusHistory.length, backupCounts(pending.backup).history],
                    ["Checklist items", checklist.length, backupCounts(pending.backup).checklist],
                  ] as const
                ).map(([label, before, after]) => (
                  <tr key={label} className="border-t border-app">
                    <td className="px-2 py-1">{label}</td>
                    <td className="px-2 py-1 text-right text-muted">{before}</td>
                    <td className="px-2 py-1 text-right font-medium">{after}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {pending.backup.schema_version > CURRENT_SCHEMA_VERSION && (
              <p className="flex items-start gap-1.5 text-xs text-warn">
                <AlertTriangle size={13} className="mt-px shrink-0" />
                This file was written by a newer StudyTracker. Anything this version does not know yet will be left out, so keep the file.
              </p>
            )}
            {backupCounts(pending.backup).settings === 0 && (
              <p className="flex items-start gap-1.5 text-xs text-muted">
                <AlertTriangle size={13} className="mt-px shrink-0" />
                This file carries no settings, so targets, timer presets and the backdrop stay as they are now.
              </p>
            )}
            <label className="flex items-center gap-2 text-xs">
              <input type="checkbox" checked={saveFirst} onChange={(e) => setSaveFirst(e.target.checked)} />
              {isTauri() ? "Save a backup of my current data first" : "Download a backup of my current data first"}
            </label>
          </div>
        )}
      </Modal>

      <Modal
        open={preview !== null}
        onOpenChange={(o) => !o && setPreview(null)}
        title="Import nodes from CSV"
        description="Rows with an id that already exists are updated; the rest are created. Nothing is written until you confirm."
        width="max-w-3xl"
        footer={
          <>
            <button className="btn" onClick={() => setPreview(null)}>
              Cancel
            </button>
            <button
              className="btn btn-primary"
              disabled={!preview?.length}
              onClick={async () => {
                if (!preview) return;
                try {
                  const r = await importNodes(preview);
                  toast(`Imported: ${r.created} created, ${r.updated} updated`);
                  setPreview(null);
                } catch (e) {
                  toast(`Import failed: ${e instanceof Error ? e.message : e}`);
                }
              }}
            >
              Apply {preview?.length ?? 0} row{preview?.length === 1 ? "" : "s"}
            </button>
          </>
        }
      >
        {preview?.some((r) => r.unreadable.length) && (
          <p className="mb-3 flex items-start gap-1.5 text-xs text-warn">
            <AlertTriangle size={13} className="mt-px shrink-0" />
            <span>
              Left out, because it could not be read:{" "}
              {preview.filter((r) => r.unreadable.length).slice(0, 5).map((r) => `${r.name}: ${r.unreadable.join(", ")}`).join("; ")}
              {preview.filter((r) => r.unreadable.length).length > 5 ? "; and more" : ""}. Dates work as 2026-12-31 or 31.12.2026.
            </span>
          </p>
        )}
        {preview && (
          <div className="max-h-80 overflow-auto rounded border border-app">
            <table className="w-full text-xs">
              <thead className="table-head sticky top-0 bg-panel-2 text-left">
                <tr>
                  <th className="px-2 py-1">Action</th>
                  <th className="px-2 py-1">Name</th>
                  <th className="px-2 py-1">Parent</th>
                  <th className="px-2 py-1 text-right">Est.</th>
                  <th className="px-2 py-1 text-right">%</th>
                  <th className="px-2 py-1">Unit</th>
                </tr>
              </thead>
              <tbody>
                {preview.map((r, i) => {
                  const exists = r.id && existingIds.has(r.id);
                  return (
                    <tr key={i} className="border-t border-app">
                      <td className={cn("px-2 py-1 font-medium", exists ? "text-warn" : "text-ok")}>{exists ? "update" : "create"}</td>
                      <td className="px-2 py-1">{r.name}</td>
                      <td className="px-2 py-1 text-muted">{r.parent_id ? nodes.find((n) => n.id === r.parent_id)?.name ?? r.parent_id.slice(0, 8) : "(project)"}</td>
                      <td className="px-2 py-1 text-right">{r.est_effort ?? ""}</td>
                      <td className="px-2 py-1 text-right">{r.pct_complete ?? ""}</td>
                      <td className="px-2 py-1">{r.unit ?? ""}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Modal>
    </div>
  );
}

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

function Section({ title, desc, className, children }: { title: string; desc?: string; className?: string; children: React.ReactNode }) {
  return (
    <section className={cn("card scroll-mt-5 outline-none", className)} id={sectionId(title)} tabIndex={-1}>
      <h2 className="section-title">{title}</h2>
      {desc && <p className="set-desc">{desc}</p>}
      <div className="mt-3">{children}</div>
    </section>
  );
}

/**
 * One setting: its name and what it does on the left, its control on the right. A click on the words reaches the control. Where
 * there are several buttons it is a `group`, and the words do nothing: a label would press the first of them.
 */
function Row({ label, hint, group, children }: { label: string; hint?: string; group?: boolean; children: React.ReactNode }) {
  const inside = (
    <>
      <span className="set-name">
        {label}
        {hint && <span className="set-hint">{hint}</span>}
      </span>
      <span className="set-control">{children}</span>
    </>
  );
  return group ? (
    <div className="set-row" role="group" aria-label={label}>
      {inside}
    </div>
  ) : (
    <label className="set-row">{inside}</label>
  );
}

/** A choice between a few words. `shown` puts its name beside it, `asWritten` leaves the letters alone. */
function Options<T extends string>({ label, of, value, name, onPick, shown, asWritten }: { label: string; of: readonly T[]; value: T; name: (v: T) => string; onPick: (v: T) => void; shown?: boolean; asWritten?: boolean }) {
  return (
    <span className="options">
      {shown && <span className="text-sm font-medium" aria-hidden>{label}</span>}
      <span className="seg" role="group" aria-label={label}>
        {of.map((v) => (
          <button key={v} onClick={() => onPick(v)} className="seg-item" data-active={value === v} aria-pressed={value === v} style={asWritten ? { textTransform: "none" } : undefined}>
            {name(v)}
          </button>
        ))}
      </span>
    </span>
  );
}

/** The word says what the colour says: in some skins either side of the switch could be the one that is on. */
function Toggle({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <>
      <span className="text-sm text-muted" aria-hidden>
        {checked ? "On" : "Off"}
      </span>
      <button role="switch" aria-checked={checked} onClick={() => onChange(!checked)} className="switch">
        <span className="switch-thumb" />
      </button>
    </>
  );
}
