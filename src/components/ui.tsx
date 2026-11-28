import { TriangleAlert } from "lucide-react";
import type { ButtonHTMLAttributes, ComponentProps } from "react";

type Variant = "primary" | "secondary" | "ghost" | "danger" | "warning";
type Size = "lg" | "md" | "sm";

const VARIANT: Record<Variant, string> = {
  primary: "bg-accent text-white shadow-xs hover:bg-accent-strong active:bg-accent-strong disabled:bg-accent/45 disabled:shadow-none",
  secondary: "border border-line-strong bg-bg text-ink hover:bg-surface active:bg-surface disabled:text-subtle",
  ghost: "text-accent hover:bg-accent-soft active:bg-accent-soft disabled:text-subtle",
  danger: "bg-danger text-white hover:opacity-90 active:opacity-90 disabled:opacity-45",
  warning: "bg-amber-700 text-white hover:bg-amber-800 active:bg-amber-800 disabled:opacity-45",
};
const SIZE: Record<Size, string> = {
  lg: "min-h-14 rounded-xl px-5 text-base",
  md: "min-h-12 rounded-lg px-4 text-[15px]",
  sm: "min-h-10 rounded-lg px-3 text-sm",
};

/** The class list of a button, for links that must look like one. */
export function buttonStyles({ variant = "primary", size = "lg", inline = false }: { variant?: Variant; size?: Size; inline?: boolean } = {}) {
  return `inline-flex items-center justify-center gap-2 font-semibold transition-colors disabled:cursor-not-allowed ${inline ? "" : "w-full"} ${SIZE[size]} ${VARIANT[variant]}`;
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: Size;
  /** Fit the content instead of filling the row. */
  inline?: boolean;
};

/** 56 px tall by default: comfortable for thumbs on a low-end phone. */
export function Button({ variant = "primary", size = "lg", inline = false, className = "", ...props }: ButtonProps) {
  return <button {...props} className={`${buttonStyles({ variant, size, inline })} ${className}`} />;
}

/** The look shared by every text box, select and text area in the app. */
export const inputStyles =
  "min-h-12 w-full rounded-lg border border-line-strong bg-bg px-3.5 text-base text-ink placeholder:text-subtle";
export const labelStyles = "mb-1.5 block text-[13px] font-medium text-ink-2";

type FieldProps = ComponentProps<"input"> & { label: string; id: string; hint?: string };

export function Field({ label, id, hint, className = "", ...props }: FieldProps) {
  return (
    <div>
      <label htmlFor={id} className={labelStyles}>
        {label}
      </label>
      <input id={id} {...props} className={`${inputStyles} min-h-14 text-lg ${className}`} />
      {hint && <p className="mt-1.5 text-xs text-muted">{hint}</p>}
    </div>
  );
}

export function ErrorNote({ children }: { children: React.ReactNode }) {
  return (
    <p role="alert" className="flex items-start gap-2 rounded-lg bg-danger-soft px-3.5 py-3 text-sm text-danger">
      <TriangleAlert size={16} aria-hidden className="mt-0.5 shrink-0" />
      <span>{children}</span>
    </p>
  );
}
