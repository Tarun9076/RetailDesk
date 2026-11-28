import type { ComponentProps } from "react";

/** The same panel as a class list, for elements that are not a div (a link, a list item). */
export const cardStyles = "rounded-2xl border border-line bg-bg shadow-xs";

/** A white panel with a hairline border: the basic container of every screen. */
export function Card({ className = "", ...props }: ComponentProps<"div">) {
  return <div {...props} className={`${cardStyles} ${className}`} />;
}
