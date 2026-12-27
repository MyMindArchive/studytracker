import { useApp } from "../../store/app";
import { useTimer } from "../../store/timer";
import { CheckIn } from "../timer/CheckIn";
import { X } from "lucide-react";

export function Toasts() {
  const toasts = useApp((s) => s.toasts);
  const dismiss = useApp((s) => s.dismissToast);
  const checkIn = useTimer((s) => s.checkIn !== null);
  if (toasts.length === 0 && !checkIn) return null;
  return (
    <div className="toasts pointer-events-none fixed bottom-4 right-4 z-50 flex max-w-[calc(100vw-2rem)] flex-col gap-2">
      {toasts.map((t) => (
        <div key={t.id} className="toast pointer-events-auto flex items-center gap-3 self-end text-sm">
          <span>{t.message}</span>
          {t.action && (
            <button
              className="font-semibold text-accent hover:underline"
              onClick={() => {
                t.action!.run();
                dismiss(t.id);
              }}
            >
              {t.action.label}
            </button>
          )}
          <button className="text-muted hover:text-fg" onClick={() => dismiss(t.id)} aria-label="Dismiss">
            <X size={14} />
          </button>
        </div>
      ))}
      <CheckIn />
    </div>
  );
}
