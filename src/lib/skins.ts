import type { SkinId } from "../types";

/**
 * Skins are pure CSS: each one overrides the design tokens (and a few
 * component classes) under `html[data-skin="…"]` in index.css. Components
 * never branch on the skin; they use the semantic classes and tokens.
 */
export interface SkinDef {
  id: SkinId;
  label: string;
  blurb: string;
  /** swatch colours for the picker: [background, panel, accent, foreground] */
  swatch: [string, string, string, string];
}

export const SKINS: SkinDef[] = [
  {
    id: "louvre",
    label: "Louvre",
    blurb: "Gallery red, stone and glass. Progress lights the panes of the pyramid. Light or dark.",
    swatch: ["#74201f", "#d9d8d3", "#1c252c", "#e3b655"],
  },
  {
    id: "paris",
    label: "Paris",
    blurb: "Zinc grey, and the Eiffel Tower at the blue hour. It lights up as the work gets done. Light or dark.",
    swatch: ["#e6e9ec", "#0b3b69", "#1c74bf", "#ffc778"],
  },
  {
    id: "clean",
    label: "Clean",
    blurb: "The original. Quiet greys, graphite accent, light or dark.",
    swatch: ["#f7f7f8", "#ffffff", "#1c1c22", "#6b6b76"],
  },
  {
    id: "terminal",
    label: "Terminal",
    blurb: "Monospace, square corners, phosphor green. Light or dark.",
    swatch: ["#0b0f0c", "#101511", "#39ff88", "#d6f5e1"],
  },
  {
    id: "soft",
    label: "Soft",
    blurb: "Rounded pastel cards with gentle shadows. Light or dark.",
    swatch: ["#f4f1fb", "#ffffff", "#7c5cff", "#2a2540"],
  },
  {
    id: "press",
    label: "Press",
    blurb: "Newsprint and hazard red. Square corners, heavy rules, hard shadows.",
    swatch: ["#eae8e3", "#f4f4f0", "#e61919", "#0a0a0a"],
  },
];

/** Every id the registry defines — the single source of truth for validation. */
export const SKIN_IDS: readonly SkinId[] = SKINS.map((s) => s.id);
