// 遠くを通り過ぎる小さな宇宙船。ときどき（2〜3 分に 1 度）、空の低いところを静かに横切る。
// 丸い窓のついたレトロなロケットと、灯りを点滅させる円盤の 2 種類。クリックすると灯りをまたたかせる。
import { el, f } from '../../lib/ink.ts';
import { seeded } from '../../lib/motion.ts';
import { C } from '../theme/palette.ts';
import { glow } from '../theme/light.ts';
import { onTap } from '../interaction/pointer.ts';
import { SP, SD, line, solidShape, colourShape } from './kit.ts';

export interface Ships { update(t: number, dt: number): void; launch(): boolean; readonly busy: boolean }

export function createShips(sky: SVGGElement, glowLayer: SVGGElement, glowUrl: string, W: number, auto = true): Ships {
  const rnd = seeded(5);
  // ロケット（右向き）
  const rocket = el('g', { opacity: 0 }, sky);
  solidShape(rocket, 'M-9 -2.4 L4 -2.4 Q10 -2 12 0 Q10 2 4 2.4 L-9 2.4 Q-10 0 -9 -2.4 Z', SP * 0.8);
  colourShape(rocket, 'M-9 -2.4 L-13 -6 L-6 -2.4 Z M-9 2.4 L-13 6 L-6 2.4 Z', C.rust, SD * 1.4);
  el('circle', { cx: 2.6, cy: 0, r: 1.3, fill: C.lamp, stroke: 'currentColor', 'stroke-width': SD }, rocket);
  line(rocket, 'M-4 -2.4 L-4 2.4', SD);
  const flame = el('path', { fill: C.lamp, opacity: 0.8 }, rocket);
  // 円盤
  const saucer = el('g', { opacity: 0 }, sky);
  el('path', { d: 'M-4 -1.4 Q0 -6.4 4 -1.4 Z', fill: C.glass, 'fill-opacity': 0.35, stroke: 'currentColor', 'stroke-width': SD }, saucer);
  solidShape(saucer, 'M-10 0 Q0 -3.4 10 0 Q0 3 -10 0 Z', SP * 0.8);
  const sLights = [-6, -2, 2, 6].map((x) => el('circle', { cx: x, cy: 0.6, r: 0.6, fill: C.lamp }, saucer));
  const g1 = glow(glowLayer, glowUrl, 7);

  let kind: 'rocket' | 'saucer' = 'rocket', t0 = -999, dur = 50, x0 = 0, x1 = 0, y0 = 0, next = 45, now = 0, flash = 0;
  const launch = (): boolean => {
    if (now - t0 < dur) return false;
    kind = rnd() < 0.55 ? 'rocket' : 'saucer';
    const ltr = rnd() < 0.5;
    x0 = ltr ? -20 : W + 20; x1 = ltr ? W + 20 : -20;
    y0 = rnd(96, 160); dur = rnd(38, 55); t0 = now;
    return true;
  };
  for (const n of [rocket, saucer]) onTap(n, () => { flash = 1; }, '宇宙船');

  return {
    launch,
    get busy() { return now - t0 < dur; },
    update(t, dt) {
      now = t;
      if (auto && t > next) { launch(); next = t + rnd(120, 200); }
      flash = Math.max(0, flash - dt * 0.7);
      const u = (t - t0) / dur;
      const active = u >= 0 && u <= 1;
      const node = kind === 'rocket' ? rocket : saucer;
      (kind === 'rocket' ? saucer : rocket).setAttribute('opacity', '0');
      if (!active) { node.setAttribute('opacity', '0'); g1.setAttribute('opacity', '0'); return; }
      const x = x0 + (x1 - x0) * u, y = y0 - 18 * Math.sin(Math.PI * u) + (kind === 'saucer' ? 1.2 * Math.sin(t * 1.6) : 0);
      const dirX = x1 > x0 ? 1 : -1;
      node.setAttribute('opacity', f(Math.min(1, u * 12, (1 - u) * 12) * 0.9));
      node.setAttribute('transform', `translate(${f(x)} ${f(y)}) scale(${dirX * 0.9} 0.9) rotate(${f(kind === 'rocket' ? -8 * Math.cos(Math.PI * u) : 0)})`);
      if (kind === 'rocket') flame.setAttribute('d', `M-10 -1.2 L${f(-14 - 2 * Math.abs(Math.sin(t * 17)))} 0 L-10 1.2 Z`);
      else sLights.forEach((l, i) => l.setAttribute('opacity', (Math.floor(t * 3) % 4) === i || flash > 0 ? '1' : '0.25'));
      g1.setAttribute('cx', f(x)); g1.setAttribute('cy', f(y));
      g1.setAttribute('opacity', f(0.35 + 0.6 * flash));
    },
  };
}
