/** Shared Framer Motion presets — used by AppLayout and pages. */

export const easeOutSmooth = [0.22, 1, 0.36, 1];

export const pageVariants = {
  initial: { opacity: 0, y: 14 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -10 },
};

export const pageTransition = {
  duration: 0.38,
  ease: easeOutSmooth,
};

export const mobileMenuVariants = {
  initial: { opacity: 0, y: -12 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -8 },
};

export const mobileMenuTransition = {
  duration: 0.28,
  ease: easeOutSmooth,
};
