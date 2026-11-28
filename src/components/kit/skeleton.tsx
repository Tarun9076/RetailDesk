/** A grey placeholder shaped like what is loading, so the page does not jump when the real thing arrives. */
export function Skeleton({ className = "" }: { className?: string }) {
  return <div aria-hidden className={`animate-shimmer rounded-lg bg-surface ${className}`} />;
}
