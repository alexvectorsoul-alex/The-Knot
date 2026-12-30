/** "BOND / KNOT" in the app's heading type, as the old loader showed THE_KNOT_. */
export function BrandMark({ pulse = true }: { pulse?: boolean }) {
  return (
    <div
      className={`text-primary font-heading text-xl leading-tight text-center ${pulse ? "animate-pulse" : ""}`}
      aria-label="Bond Knot"
    >
      BOND
      <br />
      KNOT
    </div>
  );
}

export function BrandLoading() {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center" role="status">
      <BrandMark />
    </div>
  );
}
