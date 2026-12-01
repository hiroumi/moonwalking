// 最小限の月面: 藍の空と星、ゆるく湾曲した地平線、クレーターの縁が少し。
import { el, pen, PEN } from '../../lib/ink.ts';
import { seeded } from '../../lib/motion.ts';
import { C } from '../theme/palette.ts';

export interface LunarStage { update(t: number): void }

export interface LunarOptions { width: number; height: number; horizon: number; uid: string; seed?: number }

export function createLunarStage(svg: SVGSVGElement, defs: SVGDefsElement, parent: SVGGElement, o: LunarOptions): LunarStage {
  const { width: W, height: H, horizon: Y, uid } = o;
  const rnd = seeded(o.seed ?? 5);

  // 空（グラデーションは空と光だけに使う）。インクの揺らぎフィルタの外に置く。
  const grad = el('linearGradient', { id: `${uid}-sky`, x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
  el('stop', { offset: '0%', 'stop-color': C.skyTop }, grad);
  el('stop', { offset: '100%', 'stop-color': C.skyBottom }, grad);
  const sky = el('rect', { x: 0, y: 0, width: W, height: H, fill: `url(#${uid}-sky)` });
  svg.insertBefore(sky, parent);

  const stars = Array.from({ length: 28 }, () => {
    const r = rnd() < 0.15 ? rnd(0.8, 1.1) : rnd(0.3, 0.65);
    const s = el('circle', { cx: rnd(4, W - 4).toFixed(1), cy: rnd(5, Y - 14).toFixed(1), r: r.toFixed(2), fill: C.star }, parent);
    return { s, base: rnd(0.45, 0.95), w: rnd(0.6, 1.8), ph: rnd(0, 6.28) };
  });

  // 月面: 地平線は少しだけ丸く。線は図形と同じペン（図の縮尺に合わせて約 1.0）。
  const top = `M-2 ${Y + 4} Q${W * 0.3} ${Y - 5} ${W * 0.6} ${Y - 2} Q${W * 0.85} ${Y} ${W + 2} ${Y + 4}`;
  el('path', { d: `${top} L${W + 2} ${H + 2} L-2 ${H + 2}Z`, fill: C.regolith }, parent);
  pen(parent, PEN * 0.75).setAttribute('d', top);
  // 遠くの低い起伏（細いペン）
  pen(parent, PEN * 0.4).setAttribute('d', `M${W * 0.08} ${Y + 1} Q${W * 0.18} ${Y - 4} ${W * 0.3} ${Y - 3.2}`);
  // クレーター: 奥の縁と手前の縁を別々の開いた線で
  const crater = (cx: number, cy: number, rx: number, ry: number) => {
    pen(parent, PEN * 0.7).setAttribute('d', `M${cx - rx} ${cy} Q${cx} ${cy - ry * 1.9} ${cx + rx} ${cy}`);
    pen(parent, PEN * 0.4).setAttribute('d', `M${cx - rx * 0.82} ${cy + ry * 0.3} Q${cx} ${cy + ry * 1.6} ${cx + rx * 0.86} ${cy + ry * 0.25}`);
  };
  crater(W * 0.2, Y + 30, 15, 2.6);
  crater(W * 0.83, Y + 16, 8, 1.5);
  crater(W * 0.72, H - 16, 11, 2);
  for (let i = 0; i < 6; i++) {
    const x = rnd(8, W - 8), y = rnd(Y + 8, H - 6);
    el('ellipse', { cx: x.toFixed(1), cy: y.toFixed(1), rx: rnd(0.6, 1.4).toFixed(2), ry: 0.55, fill: C.paper, stroke: 'currentColor', 'stroke-width': PEN * 0.45 }, parent);
  }

  return {
    update(t) {
      for (const st of stars) st.s.setAttribute('opacity', (st.base * (0.72 + 0.28 * Math.sin(t * st.w + st.ph))).toFixed(2));
    },
  };
}
