import type { Variants } from 'framer-motion';

/**
 * Shared reveal variants (Jakub Krehel §5 "split and stagger").
 *
 * Don't animate a whole container as one block — break a header into its
 * semantic chunks (title, subtitle, tools) and let each rise in turn. The
 * cascade reads as intentional craft rather than a single fade.
 *
 * Travel/opacity here is JS-driven by Framer; the app-wide
 * `<MotionConfig reducedMotion="user">` collapses the y-travel to a plain
 * opacity change when the OS asks (§17), so these are safe to use anywhere.
 */
export const staggerHeader: Variants = {
  initial: {},
  animate: { transition: { staggerChildren: 0.08, delayChildren: 0.04 } },
};

/** One header chunk: rises a touch as it fades in. Pair with `staggerHeader`. */
export const riseItem: Variants = {
  initial: { opacity: 0, y: 10 },
  animate: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.32, ease: [0.16, 1, 0.3, 1] },
  },
};
