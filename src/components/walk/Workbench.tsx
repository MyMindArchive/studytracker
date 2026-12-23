import { memo, type ReactNode } from "react";

const T = ({ c, d }: { c: string; d: string }) => <path className={`tool-${c}`} d={d} />;

/** One tool for each section of the settings, 64 by 64 with its foot on 0. */
const TOOLS: Record<string, ReactNode> = {
  // a palette and a brush: the colours of the app
  Appearance: (
    <>
      <T c="wood" d="M-27-12Q-34-38-6-44Q28-48 29-24Q28-12 16-16Q6-19 7-9Q8 1-8 0Q-24-1-27-12Z" />
      <T c="red" d="M-15-33a4.500 4.500 0 1 0 9 0a4.500 4.500 0 1 0-9 0z" />
      <T c="gold" d="M1-37a4.500 4.500 0 1 0 9 0a4.500 4.500 0 1 0-9 0z" />
      <T c="green" d="M14-29a4.500 4.500 0 1 0 9 0a4.500 4.500 0 1 0-9 0z" />
      <T c="slate" d="M-22-20a4.500 4.500 0 1 0 9 0a4.500 4.500 0 1 0-9 0z" />
      <T c="line" d="M-4-9L26-52" />
      <T c="dark" d="M23-49L27-60L31-46Z" />
    </>
  ),
  // the hourglass: how much a day
  Targets: (
    <>
      <T c="glass" d="M-14-50H14Q14-36 2-28Q14-20 14-6H-14Q-14-20-2-28Q-14-36-14-50Z" />
      <T c="gold" d="M-9.500-41H9.500Q7-34 0-29Q-7-34-9.500-41ZM-12-6Q-8-16 0-18Q8-16 12-6Z" />
      <T c="line" d="M0-29V-17" />
      <T c="wood" d="M-19-56H19V-50H-19ZM-19-6H19V0H-19Z" />
      <T c="line" d="M-16-50V-6M16-50V-6" />
    </>
  ),
  Timer: (
    <>
      <T c="wood" d="M-26 0Q-24-14-19-14V-34A19 19 0 0 1 19-34V-14Q24-14 26 0Z" />
      <T c="paper" d="M-14-33a14 14 0 1 0 28 0a14 14 0 1 0-28 0z" />
      <T c="line" d="M0-42V-33L6-29" />
      <T c="gold" d="M-3-53a3 3 0 1 0 6 0a3 3 0 1 0-6 0z" />
    </>
  ),
  // a curtain that can be drawn, and the bell
  "Focus screen": (
    <>
      <T c="line" d="M-28-54H28" />
      <T c="red" d="M-26-54H-3Q-6-26-19-20Q-15-8-17 0H-26ZM26-54H3Q6-26 19-20Q15-8 17 0H26Z" />
      <T c="line" d="M-19-54Q-19-34-23-22M-11-54Q-12-34-19-20M19-54Q19-34 23-22M11-54Q12-34 19-20" />
      <T c="gold" d="M-8 0Q-7-3-6-8Q-5-16 0-16Q5-16 6-8Q7-3 8 0Z" />
    </>
  ),
  // the scales: what counts how much
  "Roll-up": (
    <>
      <T c="wood" d="M-14 0Q-10-6-3-6V-48H3V-6Q10-6 14 0Z" />
      <T c="line" d="M-24-40L24-48M-24-40L-32-20M-24-40L-16-20M24-48L16-28M24-48L32-28" />
      <T c="gold" d="M-34-20H-14Q-16-12-24-12T-34-20ZM14-28H34Q32-20 24-20T14-28ZM-3-50a3 3 0 1 0 6 0a3 3 0 1 0-6 0z" />
    </>
  ),
  // the metronome
  "Pace period": (
    <>
      <T c="wood" d="M-19 0L-9-52H9L19 0Z" />
      <T c="paper" d="M-10-11L-5-45H5L10-11Z" />
      <T c="line" d="M0-13L15-56M-6-20H-2M-5-27H-2M-4-34H-1M-19 0L-17-9H17L19 0" />
      <T c="dark" d="M7-38L14-35.500L16-42L9-44.500Z" />
    </>
  ),
  // the crate everything travels in
  "Backup & restore": (
    <>
      <T c="wood" d="M-30-38H30V0H-30Z" />
      <T c="line" d="M-30-25H30M-30-12H30M-22-38V0M22-38V0" />
      <T c="paper" d="M-9-31H9V-19H-9Z" />
      <T c="line" d="M0-22V-28M-3-26L0-29L3-26" />
    </>
  ),
  // a cabinet for drawings
  Storage: (
    <>
      <T c="wood" d="M-28-54H28V0H-28Z" />
      <T c="line" d="M-24-50H24V-39H-24ZM-24-37H24V-26H-24ZM-24-24H24V-13H-24ZM-24-11H24V-3H-24Z" />
      <T c="gold" d="M-4-46H4V-43H-4ZM-4-33H4V-30H-4ZM-4-20H4V-17H-4ZM-4-8.500H4V-6H-4Z" />
      <T c="paper" d="M10-39H22V-36.500H10Z" />
    </>
  ),
};

/** The id a section can be reached by. */
export const sectionId = (title: string) => `settings-${title.toLowerCase().replace(/[^a-z]+/g, "-")}`;

/** Scrolls to a section of the settings and puts the focus there. */
export function goToSection(title: string) {
  const at = document.getElementById(sectionId(title));
  at?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
  at?.focus({ preventScroll: true });
}

/**
 * The workshop behind the galleries: a tool on the bench for every section of the settings, and a click goes
 * there. The page is three screens long, so the picture is its index. For the skin that shows it.
 */
export const Workbench = memo(function Workbench() {
  return (
    <nav className="workbench" aria-label="Sections">
      {Object.entries(TOOLS).map(([title, tool]) => (
        <button key={title} className="tool text-xs" onClick={() => goToSection(title)}>
          <svg viewBox="-36 -62 72 66" aria-hidden>
            {tool}
          </svg>
          <span>{title}</span>
        </button>
      ))}
    </nav>
  );
});
