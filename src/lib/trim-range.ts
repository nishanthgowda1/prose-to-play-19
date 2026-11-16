/** Clamp a trim selection to the clip and enforce a minimum length. */
export const MIN_TRIM = 0.5;

export function clampTrim(start: number, end: number, duration: number) {
  const d = Math.max(0, duration);
  let s = Math.min(Math.max(0, start), d);
  let e = Math.min(Math.max(0, end), d);
  if (e - s < MIN_TRIM) {
    if (s + MIN_TRIM <= d) e = s + MIN_TRIM;
    else s = Math.max(0, e - MIN_TRIM);
  }
  return { start: s, end: e };
}

export function isValidTrim(start: number, end: number, duration: number) {
  return start >= 0 && end <= duration && end - start >= MIN_TRIM;
}
