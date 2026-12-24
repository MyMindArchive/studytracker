import { useEffect, useState, type ReactNode } from "react";
import { Info } from "lucide-react";

/**
 * `hint` is a word or two shown after the label (a unit, a count); `help` is an
 * explanation, kept behind an info mark so a narrow pane of fields does not
 * turn into a page of wrapped sentences. Several buttons are a `group`: in a label, a click on the words would press the first.
 */
export function Field({ label, hint, help, children, group, className = "" }: { label: string; hint?: string; help?: string; children: ReactNode; group?: boolean; className?: string }) {
  const Tag = group ? "div" : "label";
  return (
    <Tag className={`block py-1.5 ${className}`} role={group ? "group" : undefined} aria-label={group ? label : undefined}>
      <span className={`flex gap-1 text-xs font-medium text-muted ${help ? "items-center" : "items-start"}`}>
        {/* in a narrow column a long hint takes a second line; the label is never what gives way to it */}
        <span className={hint ? "shrink-0" : "truncate"}>{label}</span>
        {hint && <span className="font-normal">· {hint}</span>}
        {help && <InfoTip text={help} />}
      </span>
      <div className="mt-1">{children}</div>
    </Tag>
  );
}

/**
 * Number field that commits on blur or Enter (not per keystroke), so typing
 * "40" produces one write instead of two and never fights with re-renders.
 */
export function NumberInput({
  value,
  onChange,
  min,
  max,
  step,
  placeholder,
  className = "input w-28",
  allowNull,
  ariaLabel,
}: {
  value: number | null;
  onChange: (v: number | null) => void;
  min?: number;
  max?: number;
  step?: number;
  placeholder?: string;
  className?: string;
  allowNull?: boolean;
  ariaLabel?: string;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  useEffect(() => setDraft(null), [value]);
  const commit = (raw: string) => {
    setDraft(null);
    const t = raw.trim();
    if (t === "") {
      if ((allowNull ? null : 0) !== value) onChange(allowNull ? null : 0);
      return;
    }
    let n = Number(t);
    if (!Number.isFinite(n)) return;
    if (min !== undefined) n = Math.max(min, n);
    if (max !== undefined) n = Math.min(max, n);
    if (n !== value) onChange(n);
  };
  return (
    <input
      type="number"
      className={className}
      aria-label={ariaLabel}
      value={draft ?? (value ?? "")}
      min={min}
      max={max}
      step={step ?? "any"}
      placeholder={placeholder}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={(e) => commit(e.target.value)}
      onKeyDown={(e) => {
        const el = e.target as HTMLInputElement;
        if (e.key === "Enter") {
          e.preventDefault();
          commit(el.value);
          el.blur();
        } else if (e.key === "Escape") {
          setDraft(null);
          el.blur();
        }
      }}
    />
  );
}

/** Small info mark whose text shows on hover and is read out by screen readers. */
export function InfoTip({ text, className = "" }: { text: string; className?: string }) {
  return (
    <span className={`inline-flex shrink-0 cursor-help text-muted opacity-60 hover:opacity-100 ${className}`} title={text} aria-label={text} role="img">
      <Info size={12} />
    </span>
  );
}
