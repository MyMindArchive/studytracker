import { Boat } from "../halong/Boat";
import { Pagoda } from "../kyoto/Pagoda";
import { Pyramid } from "./Pyramid";
import { Tower } from "./Tower";

/** The picture on a screen with nothing on it yet: the skin's figure, with nothing done. */
export function EmptyFigure() {
  return (
    <>
      <Pyramid parts={[]} className="empty-figure" />
      <Tower share={0} className="tower empty-figure" />
      <Boat share={0} className="empty-figure" />
      <Pagoda share={0} className="empty-figure" />
      <i className="lotus-plan empty-figure" aria-hidden />
    </>
  );
}
