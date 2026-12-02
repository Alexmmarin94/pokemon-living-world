export const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
export const asPoint = (v) => ({ x: v[0], y: v[1] });
