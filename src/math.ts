/** Clamp a number to 0..1. */
export function clamp01(n: number): number {
  'worklet';
  return Math.min(1, Math.max(0, n));
}

/** Map a value in min..max to a 0..1 fraction of the range. */
export function toFraction(value: number, min: number, max: number): number {
  'worklet';
  if (max === min) {
    return 0;
  }
  return clamp01((value - min) / (max - min));
}

/** Map a 0..1 fraction back to a value in min..max. */
export function fromFraction(
  fraction: number,
  min: number,
  max: number
): number {
  'worklet';
  return min + clamp01(fraction) * (max - min);
}

/** Round a 0..1 fraction to the nearest step of the min..max range. A step of 0 or less does not snap. */
export function snapFraction(
  fraction: number,
  min: number,
  max: number,
  step: number
): number {
  'worklet';
  const range = max - min;
  if (step <= 0 || range <= 0) {
    return clamp01(fraction);
  }
  const steps = Math.round((clamp01(fraction) * range) / step);
  return clamp01((steps * step) / range);
}
