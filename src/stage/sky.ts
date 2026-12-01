// 基地シーンの空: 藍のグラデーション、瞬く星、遠くの地球、ときどき流れる流れ星。
// インクの揺らぎフィルタの外（空のレイヤー）に置く。空をクリックすると流れ星が流れる。
import { el, f } from '../../lib/ink.ts';
import { seeded, clamp } from '../../lib/motion.ts';
import { C } from '../theme/palette.ts';
import { glowFill } from '../theme/light.ts';
import { onTap } from '../interaction/pointer.ts';

export interface SkyOptions { width: number; height: number; horizon: number; uid: string; earth: { x: number; y: number; r: number }; seed?: number }
export interface Sky { update(t: number, dt: number): void; shoot(): void }

export function createSky(layer: SVGGElement, defs: SVGDefsElement, o: SkyOptions): Sky {
  const { width: W, height: H, horizon: Y, uid, earth: E } = o;
  const rnd = seeded(o.seed ?? 9);

  const grad = el('linearGradient', { id: `${uid}-sky`, x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
  el('stop', { offset: '0%', 'stop-color': C.skyTop }, grad);
  el('stop', { offset: '100%', 'stop-color': C.skyBottom }, grad);
  const skyRect = el('rect', { x: 0, y: 0, width: W, height: H, fill: `url(#${uid}-sky)` }, layer);

  const stars: Array<{ s: SVGCircleElement; base: number; w: number; ph: number }> = [];
  while (stars.length < 70) {
    const x = rnd(3, W - 3), y = rnd(4, Y - 10);
    if (Math.hypot(x - E.x, y - E.y) < E.r * 2.4) continue;
    const r = rnd() < 0.12 ? rnd(0.8, 1.15) : rnd(0.3, 0.65);
    stars.push({ s: el('circle', { cx: f(x), cy: f(y), r: f(r), fill: C.star, 'pointer-events': 'none' }, layer), base: rnd(0.4, 0.95), w: rnd(0.5, 1.7), ph: rnd(0, 6.28) });
  }

  // 地球: 左上から光の当たった満ちかけの地球。輪郭は淡い線、雲と陸はかすかに。
  el('circle', { cx: E.x, cy: E.y, r: E.r * 2.6, fill: glowFill(defs, `${uid}-earthglow`, '#9fb6e6', 0.28), 'pointer-events': 'none' }, layer);
  const clip = el('clipPath', { id: `${uid}-earthclip` }, defs);
  el('circle', { cx: E.x, cy: E.y, r: E.r }, clip);
  const eg = el('g', { 'clip-path': `url(#${uid}-earthclip)`, 'pointer-events': 'none' }, layer);
  el('circle', { cx: E.x, cy: E.y, r: E.r, fill: '#2f3d80' }, eg);
  const { x, y, r } = E;
  el('path', { d: `M${x} ${y - r} A${r} ${r} 0 0 0 ${x} ${y + r} A${r * 0.42} ${r} 0 0 0 ${x} ${y - r}Z`, fill: '#cdd8ee' }, eg);
  el('path', { d: `M${x - r * 0.7} ${y - r * 0.25} q${r * 0.25} ${-r * 0.35} ${r * 0.55} ${-r * 0.1} q${r * 0.2} ${r * 0.3} ${-r * 0.05} ${r * 0.55} q${-r * 0.3} ${r * 0.2} ${-r * 0.5} ${-r * 0.45}Z M${x - r * 0.2} ${y + r * 0.35} q${r * 0.3} ${-r * 0.1} ${r * 0.45} ${r * 0.15} q${-r * 0.15} ${r * 0.3} ${-r * 0.45} ${r * 0.2}Z`, fill: '#a9b9d8' }, eg);
  el('path', { d: `M${x - r * 0.85} ${y + r * 0.05} q${r * 0.4} ${-r * 0.12} ${r * 0.8} ${r * 0.02} M${x - r * 0.6} ${y - r * 0.6} q${r * 0.35} ${-r * 0.08} ${r * 0.6} ${r * 0.06} M${x - r * 0.5} ${y + r * 0.7} q${r * 0.3} ${-r * 0.1} ${r * 0.55} 0`, fill: 'none', stroke: '#f6f3ea', 'stroke-width': 0.9, 'stroke-linecap': 'round', opacity: 0.85 }, eg);
  el('circle', { cx: x, cy: y, r, fill: 'none', stroke: C.star, 'stroke-width': 0.6, opacity: 0.6, 'pointer-events': 'none' }, layer);

  // 流れ星（1 本を使い回す）
  const trail = el('path', { fill: 'none', stroke: C.star, 'stroke-width': 0.9, 'stroke-linecap': 'round', opacity: 0, 'pointer-events': 'none' }, layer);
  const head = el('circle', { r: 0.9, fill: C.star, opacity: 0, 'pointer-events': 'none' }, layer);
  let st0 = -10, sx = 0, sy = 0, sdx = 0, sdy = 0, next = rnd(4, 9), now = 0;
  const launch = () => {
    st0 = now; sx = rnd(W * 0.15, W * 0.85); sy = rnd(12, Y * 0.45);
    const a = rnd(0.35, 0.65) * (rnd() < 0.5 ? 1 : -1);
    sdx = Math.sign(a) * Math.cos(Math.abs(a)) * 120; sdy = Math.sin(Math.abs(a)) * 120;
  };
  onTap(skyRect, () => { if (now - st0 > 1.1) launch(); }, '星空（クリックで流れ星）');

  return {
    shoot: launch,
    update(t) {
      now = t;
      for (const s of stars) s.s.setAttribute('opacity', f(s.base * (0.7 + 0.3 * Math.sin(t * s.w + s.ph))));
      if (t > next) { launch(); next = t + rnd(7, 16); }
      const u = (t - st0) / 1.0;
      if (u >= 0 && u <= 1) {
        const e = 1 - (1 - u) * (1 - u);
        const hx = sx + sdx * e, hy = sy + sdy * e, len = 0.32 * (1 - u * 0.5);
        trail.setAttribute('d', `M${f(hx - sdx * len)} ${f(hy - sdy * len)} L${f(hx)} ${f(hy)}`);
        const op = clamp(Math.sin(Math.PI * u) * 1.2, 0, 1);
        trail.setAttribute('opacity', f(op * 0.8)); head.setAttribute('opacity', f(op));
        head.setAttribute('cx', f(hx)); head.setAttribute('cy', f(hy));
      } else { trail.setAttribute('opacity', '0'); head.setAttribute('opacity', '0'); }
    },
  };
}
