import type { SkinId } from "../types";

/**
 * Skins are pure CSS: each one overrides the design tokens (and a few
 * component classes) under `html[data-skin="…"]` in index.css. Components
 * use the semantic classes and tokens and never branch on the skin; only the
 * pictures that belong to one skin stand in a <Worn>, which leaves them out
 * of the page while another skin is worn.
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
    id: "halong",
    label: "Ha Long Bay",
    blurb: "The bay in lacquer: gold leaf by day, black lacquer and a gold moon at night. Every project is a boat, and its sail takes colour as the work gets done.",
    swatch: ["#241713", "#f0dfb2", "#2b7f77", "#c23a1c"],
  },
  {
    id: "vietnam",
    label: "Vietnam",
    blurb: "The country in silk embroidery. What is done is laid in thread, what is left is pencilled on the silk. Every project is a lotus that opens as the work gets done. By day or by lantern light.",
    swatch: ["#0f4f48", "#fbf1e6", "#c2366b", "#e6a63c"],
  },
];

/** Every id the registry defines — the single source of truth for validation. */
export const SKIN_IDS: readonly SkinId[] = SKINS.map((s) => s.id);

/** Skins that made way for another one. Settings and backups that still name them move on to the successor. */
export const RETIRED_SKINS: Readonly<Record<string, SkinId>> = { mont: "halong" };
