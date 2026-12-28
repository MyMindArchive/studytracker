import { memo } from "react";
import { Cat, Flower2, Snowflake } from "lucide-react";
import { PETALS, useSeason } from "../../lib/kyoto";
import { useApp } from "../../store/app";
import type { Season } from "../../types";

/** The season whose air has something in it, if this is one. */
function useFalls(season?: Season): "winter" | "spring" | null {
  const now = useSeason();
  const is = season ?? now;
  return is === "winter" || is === "spring" ? is : null;
}

/**
 * What falls through the air: snow in winter, cherry petals in spring, nothing in the other seasons. The prints have none
 * of it, so nothing hangs still beside what moves. Snow is three sheets that each run on into themselves, the far one
 * slow and fine, the near one faster and large; every petal is a piece of its own, because it turns. The graphics chip
 * moves both without the page doing anything (see .weather in index.css). `season` is for a picture that has its own.
 */
export const Weather = memo(function Weather({ season }: { season?: Season }) {
  const falls = useFalls(season);
  if (!falls) return null;
  return (
    <div className="weather" aria-hidden>
      {falls === "winter"
        ? ["far", "mid", "near"].map((sheet) => <i key={sheet} className={`snow snow-${sheet}`} />)
        : PETALS.map((petal, i) => <i key={i} className="petal" style={petal as React.CSSProperties} />)}
    </div>
  );
});

/**
 * Holds the snow or the petals still where they are, and lets them fall again. It stands on every picture that has some, and
 * says which of the two it is. `water` is for the picture whose water moves with them, `ghosts` for the parade, `cat` for those with the cat, where the button also stands in the seasons in which nothing falls. Beside a picture and never inside one that is hidden from a screen reader.
 */
export const HoldAir = memo(function HoldAir({ season, water, ghosts, cat }: { season?: Season; water?: boolean; ghosts?: boolean; cat?: boolean }) {
  const falls = useFalls(season);
  const falling = useApp((s) => s.settings.falling);
  const update = useApp((s) => s.updateSetting);
  if (!falls && !cat) return null;
  const all = [falls === "winter" && "snow", falls === "spring" && "petals", water && "the water", ghosts && "the ghosts", cat && "the cat"].filter(Boolean);
  const what = (all.length > 1 ? `${all.slice(0, -1).join(", ")} and ${all[all.length - 1]}` : String(all[0])).replace(/^the /, "");
  const Icon = falls === "winter" ? Snowflake : falls ? Flower2 : Cat;
  return (
    <button className="btn btn-sm hold-air" onClick={() => update("falling", !falling)} title={falling ? `Hold the ${what} still` : `Let the ${what} ${water || cat ? "move" : "fall"}`}>
      <Icon size={13} aria-hidden /> <span className="sr-only">{what}</span> {!falling ? "still" : falls ? "falling" : "moving"}
    </button>
  );
});
