/** Thin L-shaped corner brackets that frame the hand area on the live camera screen. */
export function HandGuide() {
  return (
    <div className="dhw-cam-frame" aria-hidden="true">
      <span className="dhw-corner tl" />
      <span className="dhw-corner tr" />
      <span className="dhw-corner br" />
      <span className="dhw-corner bl" />
    </div>
  );
}
