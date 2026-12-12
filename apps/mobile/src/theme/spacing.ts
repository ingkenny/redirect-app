export const spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
} as const;

export const radius = {
  sm: 6,
  md: 12,
  lg: 18,
  xl: 24,
  pill: 999,
} as const;

/** Minimum touch target (dp). Festival use: gloves, crowds, one hand. */
export const minTouch = 48;

export const hitSlop = { top: 10, bottom: 10, left: 10, right: 10 } as const;
