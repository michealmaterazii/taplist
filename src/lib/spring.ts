/**
 * Springs with Apple's designer parameters (WWDC 2018, Designing Fluid Interfaces):
 * damping ratio (1 = no overshoot) and response (seconds, not a duration).
 * They start from the live value and carry velocity, so any motion can be
 * caught and redirected mid-flight.
 */
export type Spring = { stop(): void; readonly value: number; readonly velocity: number; target: number };

const reduced = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export function spring(o: { from: number; to: number; velocity?: number; damping?: number; response?: number; onUpdate(x: number): void; onDone?(): void }): Spring {
  const damping = o.damping ?? 1, response = o.response ?? 0.35;
  const k = (2 * Math.PI / response) ** 2, c = (4 * Math.PI * damping) / response;
  let x = o.from, v = o.velocity ?? 0, last = performance.now(), raf = 0, stopped = false;
  const handle: Spring = { stop() { stopped = true; cancelAnimationFrame(raf); }, get value() { return x; }, get velocity() { return v; }, target: o.to };
  if (reduced()) { x = o.to; v = 0; o.onUpdate(o.to); o.onDone?.(); return handle; }
  const tick = (now: number) => {
    if (stopped) return;
    const dt = Math.min(0.064, (now - last) / 1000); last = now;
    const n = Math.ceil(dt / 0.004), h = dt / n;
    for (let i = 0; i < n; i++) { const a = -k * (x - o.to) - c * v; v += a * h; x += v * h; }
    o.onUpdate(x);
    if (Math.abs(v) < 0.5 && Math.abs(x - o.to) < 0.3) { x = o.to; v = 0; o.onUpdate(o.to); o.onDone?.(); return; }
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
  return handle;
}

/** Where a flick will come to rest (Apple's projection, deceleration 0.998). */
export const project = (v: number, d = 0.998) => ((v / 1000) * d) / (1 - d);

/** Soft resistance past an edge. */
export const rubber = (over: number, dim: number, c = 0.55) => (over * dim * c) / (dim + c * Math.abs(over));

export const buzz = (p: number | number[]) => { try { navigator.vibrate?.(p); } catch { /* not supported */ } };
