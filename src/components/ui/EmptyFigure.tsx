import { Disc } from "./Disc";
import { Mont } from "./Mont";
import { Pyramid } from "./Pyramid";
import { Tower } from "./Tower";

/** The picture on a screen with nothing on it yet: the skin's figure, with nothing done. */
export function EmptyFigure() {
  return (
    <>
      <Disc className="empty-figure" />
      <Pyramid parts={[]} className="empty-figure" />
      <Tower share={0} className="tower empty-figure" />
      <Mont share={0} className="empty-figure" />
    </>
  );
}
