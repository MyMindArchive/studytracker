import { Boat } from "../halong/Boat";
import { Pagoda } from "../kyoto/Pagoda";
import { Pyramid } from "./Pyramid";
import { Tower } from "./Tower";
import { Worn } from "./Worn";

/** The picture on a screen with nothing on it yet: the skin's figure, with nothing done. */
export function EmptyFigure() {
  return (
    <>
      <Worn by="louvre">
        <Pyramid parts={[]} className="empty-figure" />
      </Worn>
      <Worn by="paris">
        <Tower share={0} className="tower empty-figure" />
      </Worn>
      <Worn by="halong">
        <Boat share={0} className="empty-figure" />
      </Worn>
      <Worn by="vietnam">
        <i className="lotus-plan empty-figure" aria-hidden />
      </Worn>
      <Worn by="kyoto">
        <Pagoda share={0} className="empty-figure" />
      </Worn>
    </>
  );
}
