/** The slips in the corner of a print: the series, "famous places of Kyoto", and the name of the view. */
export function Slip({ view, className }: { view: string; className?: string }) {
  return (
    <div className={`k-slip ${className ?? ""}`} lang="ja" aria-hidden>
      <span>京都名所之内</span>
      <span>{view}</span>
    </div>
  );
}
