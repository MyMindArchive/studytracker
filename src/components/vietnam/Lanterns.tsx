import { memo } from "react";
import { LANTERNS, lit } from "../../lib/vietnam";

/**
 * The session as four lanterns over the river of Hoi An, lit one after the other as the clock runs. In a cycle a fainter
 * light runs ahead, as far as the running round will get. The clock beside it says the same in numbers.
 */
export const Lanterns = memo(function Lanterns({ share, round, label }: { share: number; round: number; label?: string }) {
  return (
    <div className="lanterns v-scene">
      <i className="v-town" />
      <i className="v-garland" />
      {LANTERNS.map(({ x, y, w, h }, no) => (
        <span key={no} className="lantern" data-no={no} style={{ "--x": x, "--y": y, "--w": w, "--h": h } as React.CSSProperties}>
          <i className="lantern-plan" />
          {round > share && round * LANTERNS.length > no && <i className="lantern-round" style={{ clipPath: lit(no, round) }} />}
          {share * LANTERNS.length > no && <i className="lantern-lit" style={{ clipPath: lit(no, share) }} />}
        </span>
      ))}
      <div className="junk-words">
        {label && (
          <p>
            <span className="stat text-2xl">{Math.round(share * 100)}%</span> <span className="text-sm">{label}</span>
          </p>
        )}
        <p className="text-xs">{label ? "Each lantern is a quarter of it." : "The lanterns light up while the clock runs."}</p>
      </div>
    </div>
  );
});
