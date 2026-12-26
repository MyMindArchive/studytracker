import { memo } from "react";
import { PETALS, useSeason } from "../../lib/kyoto";
import type { Season } from "../../types";

/**
 * What falls through the air: snow in winter, cherry petals in spring, nothing in the other seasons. The prints have none
 * of it, so nothing hangs still beside what moves. Snow is three sheets that each run on into themselves, the far one
 * slow and fine, the near one faster and large; every petal is a piece of its own, because it turns. The graphics chip
 * moves both without the page doing anything (see .weather in index.css). `season` is for a picture that has its own;
 * `over` lets it stop.
 */
export const Weather = memo(function Weather({ season, over }: { season?: Season; over?: boolean }) {
  const now = useSeason();
  const falls = season ?? now;
  if (falls !== "winter" && falls !== "spring") return null;
  return (
    <div className="weather" data-over={over || undefined} aria-hidden>
      {falls === "winter"
        ? ["far", "mid", "near"].map((sheet) => <i key={sheet} className={`snow snow-${sheet}`} />)
        : PETALS.map((petal, i) => <i key={i} className="petal" style={petal as React.CSSProperties} />)}
    </div>
  );
});
