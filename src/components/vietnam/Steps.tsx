import { memo, useState } from "react";
import { stepsOf, type Picture } from "../../lib/vietnam";

/**
 * What has opened so far in a picture. The picture itself has everything still closed; each step lies over it exactly where
 * it was cut out of the drawing (art/vietnam), so nothing else is painted again. What opens while somebody looks comes up
 * slowly; what was open before is just there.
 */
export const Steps = memo(function Steps({ of, from = 0, open }: { of: Picture; /** where its steps begin, on a sheet with several kinds */ from?: number; open: number }) {
  const [before] = useState(open);
  return stepsOf(of)
    .slice(from, from + open)
    .map((box, i) => <i key={from + i} className="v-step" data-live={i >= before || undefined} style={box} />);
});
