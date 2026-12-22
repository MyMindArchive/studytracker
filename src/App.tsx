import { useEffect } from "react";
import { useApp } from "./store/app";
import { useTimer } from "./store/timer";
import { DB_FILENAME } from "./db";
import { storedFile } from "./db/idb";
import { downloadBlob, isTauri } from "./platform";
import { AppShell } from "./components/layout/AppShell";
import { StoragePicker } from "./components/settings/StoragePicker";
import { Toasts } from "./components/ui/Toasts";

export default function App() {
  const phase = useApp((s) => s.phase);
  const error = useApp((s) => s.error);
  const boot = useApp((s) => s.boot);

  useEffect(() => {
    boot();
  }, [boot]);

  useEffect(() => {
    if (phase !== "ready") return;
    useTimer.getState().loadDefaults();
    useTimer.getState().recover();
  }, [phase]);

  if (phase === "booting") {
    return (
      <div className="flex h-full items-center justify-center text-muted">
        <div className="animate-pulse text-sm">Opening StudyTracker…</div>
      </div>
    );
  }
  if (phase === "pick-storage") return <StoragePicker />;
  if (phase === "error") {
    return (
      <div className="flex h-full items-center justify-center p-8">
        <div className="card max-w-lg">
          <h1 className="h1 text-lg text-danger">Could not open the database</h1>
          <pre className="mt-3 whitespace-pre-wrap text-xs text-muted">{error}</pre>
          <div className="mt-4 flex gap-2">
            <button className="btn" onClick={() => location.reload()}>
              Retry
            </button>
            {isTauri() ? (
              <button
                className="btn"
                onClick={() => {
                  localStorage.removeItem("studytracker.storage_path");
                  location.reload();
                }}
              >
                Choose another folder
              </button>
            ) : (
              <button className="btn" onClick={() => storedFile().then((b) => b && downloadBlob(DB_FILENAME, b, "application/x-sqlite3"))}>
                Download my data
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }
  return (
    <>
      <AppShell />
      <Toasts />
    </>
  );
}
