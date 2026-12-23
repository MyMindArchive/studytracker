import { SUBJECT_COLORS } from "../types";

const KNOWN = new Set(SUBJECT_COLORS);

/**
 * The colour a project is drawn in. A skin may mix its own tone of a swatch by setting
 * `--project-<hex>`; without one, and for a colour that is not a swatch, it is the stored
 * colour as it is. What is stored never changes, so switching skins loses nothing.
 */
export function projectColor(color: string | null | undefined): string {
  if (!color) return "var(--accent)";
  const hex = color.toLowerCase();
  return KNOWN.has(hex) ? `var(--project-${hex.slice(1)}, ${hex})` : color;
}
