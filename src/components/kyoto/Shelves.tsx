import { memo } from "react";
import { goToSection } from "../walk/Workbench";

/** What stands on the shelves, one thing for each section of the settings, in the order of the page. `at` is its place in the picture. */
export const ON_THE_SHELF: { title: string; at: number }[] = [
  { title: "Appearance", at: 0 }, // brush and ink stone
  { title: "Targets", at: 1 }, // a daruma gets his second eye when the goal is reached
  { title: "Timer", at: 2 }, // time was sold by the stick of incense
  { title: "Focus screen", at: 3 }, // a paper lamp
  { title: "Roll-up", at: 5 }, // the abacus
  { title: "Pace period", at: 4 }, // the drum that keeps the beat
  { title: "Backup & restore", at: 6 },
  { title: "Storage", at: 7 }, // a fireproof storehouse
];

/** Staggered shelves, as beside the alcove of a tea room: the index of the page. A click goes to the section. For the skin that shows it. */
export const Shelves = memo(function Shelves() {
  return (
    <nav className="shelves" aria-label="Sections">
      {ON_THE_SHELF.map(({ title, at }) => (
        <button key={title} className="shelf text-xs" onClick={() => goToSection(title)}>
          <i style={{ "--at": at } as React.CSSProperties} aria-hidden />
          <span>{title}</span>
        </button>
      ))}
    </nav>
  );
});
