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

/** The first is the default: DEFAULT_SETTINGS and index.html name it too. */
export const SKINS: SkinDef[] = [
  {
    id: "louvre",
    label: "Louvre",
    blurb: "A walk through the museum, one room for each screen. Every project is a canvas on its way from chalk to paint. By day or by lamplight.",
    swatch: ["#822a24", "#fdf9f0", "#74201f", "#e3b655"],
  },
  {
    id: "kyoto",
    label: "Kyoto",
    blurb: "A woodblock print of the city. Every project is an avenue, and the clouds clear as the work gets done. By day or by night.",
    swatch: ["#1f3f68", "#f8f1de", "#8db184", "#dd8a45"],
  },
  {
    id: "paris",
    label: "Paris",
    blurb: "A fair day on the Seine. Projects sail to the pier, and the Eiffel Tower turns gold as the work gets done. Light or dark.",
    swatch: ["#123a6b", "#9fd5f3", "#16719f", "#ffc672"],
  },
  {
    id: "mont",
    label: "Mont-Saint-Michel",
    blurb: "A print of the bay in limestone, slate and tide grey. Projects cross before the tide, and the abbey is inked as the work gets done. Light or dark.",
    swatch: ["#22343b", "#dcdedb", "#57626a", "#e6dfd0"],
  },
];

/** Every id the registry defines — the single source of truth for validation. */
export const SKIN_IDS: readonly SkinId[] = SKINS.map((s) => s.id);
