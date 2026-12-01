// 反応（ジェスチャー）とアイドルの小さな動きのための道具。
import { ease, spring, seeded } from '../../lib/motion.ts';

/** 一度きりのタイムライン。start() で 0 から進み、duration で終わる（-1 = 非アクティブ）。 */
export class Gesture {
  t = -1;
  constructor(public duration: number) {}
  get active(): boolean { return this.t >= 0; }
  /** 始める（d を渡すと、その長さで）。進行中なら何もしない。 */
  start(d?: number): boolean { if (this.t >= 0) return false; if (d !== undefined) this.duration = d; this.t = 0; return true; }
  step(dt: number): number {
    if (this.t >= 0) { this.t += dt; if (this.t >= this.duration) this.t = -1; }
    return this.t;
  }
}

/** a→b でイーズイン、c まで保持、c→d でイーズアウト。t < 0 は 0。 */
export const envelope = (t: number, a: number, b: number, c: number, d: number): number =>
  t < 0 || t <= a || t >= d ? 0 : t < b ? ease((t - a) / (b - a)) : t < c ? 1 : 1 - ease((t - c) / (d - c));

/** 呼吸（±0.35 図形単位）。 */
export const breath = (t: number, phase = 0): number => 0.35 * Math.sin((t * 2 * Math.PI) / 3.8 + phase);

/** ときどき首（ヘルメット）をかしげる。間隔をランダムにし、形はランダムにしない。 */
export function idleLook(seed: number) {
  const r = seeded(seed);
  const s = spring(12, 5);
  let next = r(1.2, 3.5), target = 0;
  return {
    step(t: number, dt: number): number {
      if (t >= next) { target = r() < 0.4 ? 0 : r(-3.5, 4.5); next = t + r(2.5, 6.5); }
      return s.step(target, dt);
    },
  };
}
