"use client";

import { LazyMotion, MotionConfig } from "motion/react";
import type { ReactNode } from "react";

/**
 * Motion for the whole app, loaded so it can never slow a first visit: the animation engine is
 * fetched after the page is already usable (shopkeepers are often on 3G), and anyone who has asked
 * their phone for reduced motion gets none of it. Use `m` (not `motion`) from "motion/react" in
 * components, so only the small shared engine is ever downloaded.
 */
const loadFeatures = () => import("./motion-features").then((mod) => mod.default);

export function MotionProvider({ children }: { children: ReactNode }) {
  return (
    <LazyMotion features={loadFeatures} strict>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </LazyMotion>
  );
}

/** The one gentle spring used for things that move: quick to start, settles without wobble. */
export const spring = { type: "spring", stiffness: 520, damping: 38, mass: 0.7 } as const;
