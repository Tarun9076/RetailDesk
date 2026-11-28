/** The RetailDesk mark: a case of goods (a "peti"), drawn in one stroke. */
export function LogoMark({ size = 28, className = "", light = false }: { size?: number; className?: string; light?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden className={className}>
      <rect width="32" height="32" rx="9" fill={light ? "#fff" : "currentColor"} />
      <g fill="none" stroke={light ? "#11694a" : "#fff"} strokeWidth="1.9" strokeLinejoin="round" strokeLinecap="round">
        <path d="M8.5 12.2 16 8.5l7.5 3.7v7.6L16 23.5l-7.5-3.7z" />
        <path d="M8.5 12.2 16 16l7.5-3.8M16 16v7.5" />
      </g>
    </svg>
  );
}

/** Mark and name together. `Retail` is ink and `Desk` is the brand green. */
export function Logo({ size = 28, name = true }: { size?: number; name?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2">
      <LogoMark size={size} className="text-accent" />
      {name && (
        <span className="text-[17px] font-bold leading-none tracking-tight text-ink">
          Retail<span className="text-accent">Desk</span>
        </span>
      )}
    </span>
  );
}
