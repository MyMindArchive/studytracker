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
    id: "mont",
    label: "Mont-Saint-Michel",
    blurb: "A print of the bay in limestone, slate and tide grey. Projects cross before the tide, and the abbey is inked as the work gets done. Light or dark.",
    swatch: ["#22343b", "#dcdedb", "#57626a", "#e6dfd0"],
  },
  {
    id: "clean",
    label: "Clean",
    blurb: "The original. Quiet greys, graphite accent, light or dark.",
    swatch: ["#f7f7f8", "#ffffff", "#1c1c22", "#6b6b76"],
  },
];

/** Every id the registry defines — the single source of truth for validation. */
export const SKIN_IDS: readonly SkinId[] = SKINS.map((s) => s.id);
