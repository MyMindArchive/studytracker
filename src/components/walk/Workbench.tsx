import { memo, type ReactNode } from "react";

const T = ({ c, d }: { c: string; d: string }) => <path className={`tool-${c}`} d={d} />;

/**
 * One tool for each section of the settings, 64 by 64 with its foot on 0. Every one has the same three things: a shadow
 * on the bench, the grain of its wood, and a line of light on the side of the window, which is on the left.
 */
const TOOLS: Record<string, ReactNode> = {
  // a palette and a brush: the colours of the app
  Appearance: (
    <>
      <T c="wood" d="M-27-12Q-34-38-6-44Q28-48 29-24Q28-12 16-16Q6-19 7-9Q8 1-8 0Q-24-1-27-12Z" />
      <T c="red" d="M-15-33a4.500 4.500 0 1 0 9 0a4.500 4.500 0 1 0-9 0z" />
      <T c="gold" d="M1-37a4.500 4.500 0 1 0 9 0a4.500 4.500 0 1 0-9 0z" />
      <T c="green" d="M14-29a4.500 4.500 0 1 0 9 0a4.500 4.500 0 1 0-9 0z" />
      <T c="slate" d="M-22-20a4.500 4.500 0 1 0 9 0a4.500 4.500 0 1 0-9 0z" />
      <T c="hole" d="M-21-11Q-20-15-16-14.500T-13-9.500Q-14-6-17.500-6.500T-21-11Z" />
      <T c="lit" d="M-24-13Q-29-33-10-39M-12.500-35.500h2M3.500-39.500h2M16.500-31.500h2M-19.500-22.500h2" />
      <T c="dark" d="M-5-9.500L18-43L21-41L-3-8.500Z" />
      <T c="gold" d="M18-43L22-49L25.500-46.500L21-41Z" />
      <T c="dark" d="M22-49Q21-55 28-61Q29-52 25.500-46.500Z" />
    </>
  ),
  // the hourglass: how much a day
  Targets: (
    <>
      <T c="glass" d="M-14-50H14Q14-36 2-28Q14-20 14-6H-14Q-14-20-2-28Q-14-36-14-50Z" />
      <T c="gold" d="M-9.500-41H9.500Q7-34 0-29Q-7-34-9.500-41ZM-12-6Q-8-16 0-18Q8-16 12-6Z" />
      <T c="line" d="M0-29V-17" />
      <T c="lit" d="M-10.500-47Q-10-38-5-33M-5-23Q-10-17-10.500-10" />
      <T c="wood" d="M-19-56H19V-50H-19ZM-19-6H19V0H-19ZM-17.500-50H-14.500V-6H-17.500ZM14.500-50H17.500V-6H14.500Z" />
      <T c="line" d="M-18.500-39H-13.500M-18.500-28H-13.500M-18.500-17H-13.500M13.500-39H18.500M13.500-28H18.500M13.500-17H18.500" />
      <T c="grain" d="M-15-53H6M10-53H15M-13-3H2M6-3H14" />
    </>
  ),
  Timer: (
    <>
      <T c="wood" d="M-26 0Q-24-14-19-14V-34A19 19 0 0 1 19-34V-14Q24-14 26 0Z" />
      <T c="paper" d="M-14-33a14 14 0 1 0 28 0a14 14 0 1 0-28 0z" />
      <T c="line" d="M0-42V-33L6-29M0-45.500V-44M0-22V-20.500M-12.500-33H-11M11-33H12.500" />
      <T c="grain" d="M-8.800-42l.8.8M8.800-42l-.8.8M-8.800-24.200l.8-.8M8.800-24.200l-.8-.8M-14-9Q0-6 14-9M-19-3.500H-4M2-3.500H20" />
      <T c="lit" d="M-16.500-20V-34Q-16-44-8-48.500" />
      <T c="gold" d="M-3-53a3 3 0 1 0 6 0a3 3 0 1 0-6 0z" />
    </>
  ),
  // a curtain that can be drawn, and the bell
  "Focus screen": (
    <>
      <T c="line" d="M-28-54H28" />
      <T c="gold" d="M-31-54a2 2 0 1 0 4 0a2 2 0 1 0-4 0zM27-54a2 2 0 1 0 4 0a2 2 0 1 0-4 0z" />
      <T c="red" d="M-26-54H-3Q-6-26-19-20Q-15-8-17 0H-26ZM26-54H3Q6-26 19-20Q15-8 17 0H26Z" />
      <T c="line" d="M-19-54Q-19-34-23-22M-11-54Q-12-34-19-20M19-54Q19-34 23-22M11-54Q12-34 19-20" />
      <T c="grain" d="M-23.500-50Q-23-36-25-24M-15-50Q-15-38-20.500-24M-7-50Q-8-34-15-24M23.500-50Q23-36 25-24M15-50Q15-38 20.500-24M7-50Q8-34 15-24M-22-17V-3M22-17V-3" />
      <T c="gold" d="M-25-22L-15-23.500L-14.500-20.500L-25-18.500ZM25-22L15-23.500L14.500-20.500L25-18.500Z" />
      {/* the bell has a ring to lift it by, a rim and a clapper */}
      <T c="line" d="M-3-18a3 3 0 1 1 6 0" />
      <T c="gold" d="M-9-2Q-6.500-4-6-9Q-5-16.500 0-16.500T6-9Q6.500-4 9-2Z" />
      <T c="gold" d="M-10-2H10V0H-10Z" />
      <T c="lit" d="M-3.500-6Q-3.500-12-1-14" />
    </>
  ),
  // the scales: what counts how much
  "Roll-up": (
    <>
      <T c="wood" d="M-14 0Q-10-6-3-6V-48H3V-6Q10-6 14 0Z" />
      <T c="line" d="M-24-40L24-48M-24-40L-32-20M-24-40L-16-20M24-48L16-28M24-48L32-28" />
      {/* the lower pan has the heavier weight */}
      <T c="dark" d="M-28.500-20V-28H-26V-30H-22V-28H-19.500V-20ZM21.500-28V-33H23V-34.500H25V-33H26.500V-28Z" />
      <T c="grain" d="M-1-44V-8M1-40V-14" />
      <T c="gold" d="M-34-20H-14Q-16-12-24-12T-34-20ZM14-28H34Q32-20 24-20T14-28ZM-3-50a3 3 0 1 0 6 0a3 3 0 1 0-6 0z" />
    </>
  ),
  // the metronome
  "Pace period": (
    <>
      <T c="wood" d="M-19 0L-9-52H9L19 0Z" />
      <T c="paper" d="M-10-11L-5-45H5L10-11Z" />
      <T c="line" d="M0-13L15-56M-6-20H-2M-5-27H-2M-4-34H-1M-19 0L-17-9H17L19 0" />
      <T c="grain" d="M-13-5H-2M2-5H12M-7.500-48.500H7.500" />
      <T c="lit" d="M-15-7L-7.500-47" />
      <T c="dark" d="M7-38L14-35.500L16-42L9-44.500Z" />
      <T c="gold" d="M17-22H21V-25H23V-17H21V-20H17.500Z" />
    </>
  ),
  // the crate everything travels in
  "Backup & restore": (
    <>
      <T c="wood" d="M-30-38H30V0H-30Z" />
      <T c="grain" d="M-18-33Q-14-31.500-11-33M12-33Q16-31.500 19-33M-18-28H-12M12-28.500H18M-18-20Q-14-18.500-11-20M12-16Q16-14.500 19-16M-18-7Q0-4.500 18-7" />
      <T c="line" d="M-30-25H30M-30-12H30M-22-38V0M22-38V0M-26-32h.01M-26-18.500h.01M-26-6h.01M26-32h.01M26-18.500h.01M26-6h.01" />
      <T c="lit" d="M-29-36.500H29" />
      <T c="paper" d="M-9-31H9V-19H-9Z" />
      <T c="line" d="M0-22V-28M-3-26L0-29L3-26" />
    </>
  ),
  // a cabinet for drawings
  Storage: (
    <>
      <T c="wood" d="M-28-54H28V0H-28Z" />
      <T c="line" d="M-24-50H24V-39H-24ZM-24-37H24V-26H-24ZM-24-24H24V-13H-24ZM-24-11H24V-3H-24Z" />
      <T c="grain" d="M-20-46Q-14-44-8-46M8-45H18M-20-32H-9M8-31Q14-29.500 20-31M-20-19Q-14-17-8-19M9-18.500H20M-18-7H-8M8-7H19" />
      <T c="lit" d="M-27-52.800H27" />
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
            <ellipse className="tool-shadow" cx={3} cy={0.8} rx={30} ry={2.600} />
            {tool}
          </svg>
          <span>{title}</span>
        </button>
      ))}
    </nav>
  );
});
