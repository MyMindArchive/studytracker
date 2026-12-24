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
  /** under its picture in Settings */
  line: string;
  blurb: string;
}

/** The first is the default: DEFAULT_SETTINGS and index.html name it too. */
export const SKINS: SkinDef[] = [
  {
    id: "louvre",
    label: "Louvre",
    line: "A walk through the museum",
    blurb: "A walk through the museum, one room for each screen. Every project is a canvas on its way from chalk to paint. By day or by lamplight.",
  },
  {
    id: "kyoto",
    label: "Kyoto",
    line: "A woodblock print of the city",
    blurb: "A woodblock print of the city. Every project is an avenue, and the clouds clear as the work gets done. By day or by night.",
  },
  {
    id: "paris",
    label: "Paris",
    line: "A fair day on the Seine",
    blurb: "A fair day on the Seine. Projects sail to the pier, and the Eiffel Tower turns gold as the work gets done. Light or dark.",
  },
  {
    id: "halong",
    label: "Ha Long Bay",
    line: "The bay in lacquer and gold leaf",
    blurb: "The bay in lacquer: gold leaf by day, black lacquer and a gold moon at night. Every project is a boat, and its sail takes colour as the work gets done.",
  },
  {
    id: "vietnam",
    label: "Vietnam",
    line: "The country in silk embroidery",
    blurb: "The country in silk embroidery. Every project is a lotus that opens as the work gets done. By day or by lantern light.",
  },
];

/** Every id the registry defines — the single source of truth for validation. */
export const SKIN_IDS: readonly SkinId[] = SKINS.map((s) => s.id);

/** Skins that made way for another one. Settings and backups that still name them move on to the successor. */
export const RETIRED_SKINS: Readonly<Record<string, SkinId>> = { mont: "halong" };
