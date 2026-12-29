/** Full-screen Bond Knot mark, used while the app loads. */
export function BrandMark({ pulse = true }: { pulse?: boolean }) {
  return (
    <img
      src="/logo-bk-loading.png"
      alt="Bond Knot"
      width={150}
      height={108}
      className={pulse ? "w-[150px] h-auto animate-pulse" : "w-[150px] h-auto"}
    />
  );
}

export function BrandLoading() {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center" role="status" aria-label="Loading Bond Knot">
      <BrandMark />
    </div>
  );
}
