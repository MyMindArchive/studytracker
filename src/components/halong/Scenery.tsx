/** What every view of the bay is made of, from far to near. Which rocks and which sky it gets is up to the screen. */
export function Scenery() {
  return (
    <>
      <i className="h-haze" />
      <i className="h-shore" />
      <i className="h-sea" />
      <i className="h-sky" />
      <i className="h-coast" />
    </>
  );
}
