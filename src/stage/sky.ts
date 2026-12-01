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

  // 淡い天の川: 左下の地平線から右上へ、ぼかした光の帯と、細かな星の粒
  const bandAt = (x: number) => 250 - 0.32 * (x + 40);
  const blur = el('filter', { id: `${uid}-mw`, x: '-20%', y: '-50%', width: '140%', height: '200%' }, defs);
  el('feGaussianBlur', { stdDeviation: 9 }, blur);
  const mwGrad = glowFill(defs, `${uid}-mwg`, '#d8dbf2', 0.5);
  const mw = el('g', { filter: `url(#${uid}-mw)`, opacity: 0.55, 'pointer-events': 'none' }, layer);
  const ang = (Math.atan(-0.32) * 180) / Math.PI;
  for (let i = 0; i < 9; i++) {
    const x = -20 + i * 105 + rnd(-20, 20), y = bandAt(x) + rnd(-8, 8);
    el('ellipse', { cx: f(x), cy: f(y), rx: f(rnd(70, 110)), ry: f(rnd(16, 30)), fill: mwGrad, transform: `rotate(${f(ang)} ${f(x)} ${f(y)})` }, mw);
  }
  // 暗い筋（星間の塵）をかすかに
  for (let i = 0; i < 4; i++) {
    const x = 120 + i * 170 + rnd(-30, 30), y = bandAt(x) + rnd(-3, 6);
    el('ellipse', { cx: f(x), cy: f(y), rx: f(rnd(40, 70)), ry: f(rnd(3, 6)), fill: C.skyTop, opacity: 0.5, transform: `rotate(${f(ang + rnd(-4, 4))} ${f(x)} ${f(y)})` }, mw);
  }
  const gauss = () => (rnd() + rnd() + rnd() - 1.5) / 1.5;
  let dust = '';
  for (let i = 0; i < 420; i++) {
    const x = rnd(-10, W + 10), y = bandAt(x) + gauss() * 34;
    if (y > Y - 6 || y < 0 || Math.hypot(x - E.x, y - E.y) < E.r * 1.3) continue;
    dust += `M${f(x)} ${f(y)}h0.01`;
  }
  el('path', { d: dust, fill: 'none', stroke: C.star, 'stroke-width': 0.55, 'stroke-linecap': 'round', opacity: 0.45, 'pointer-events': 'none' }, layer);

  // 星: 大小と密度に変化をつける。大きい星だけ瞬かせ、いくつかは十字に光らせる
  const stars: Array<{ s: SVGElement; base: number; w: number; ph: number }> = [];
  let tiny = '';
  for (let i = 0; i < 160; i++) {
    const x = rnd(3, W - 3), y = rnd(4, Y - 8) * (rnd() < 0.3 ? rnd(0.3, 1) : 1);
    if (Math.hypot(x - E.x, y - E.y) < E.r * 1.6) continue;
    tiny += `M${f(x)} ${f(y)}h0.01`;
  }
  el('path', { d: tiny, fill: 'none', stroke: C.star, 'stroke-width': 0.7, 'stroke-linecap': 'round', opacity: 0.6, 'pointer-events': 'none' }, layer);
  while (stars.length < 46) {
    const x = rnd(3, W - 3), y = rnd(4, Y - 10);
    if (Math.hypot(x - E.x, y - E.y) < E.r * 2.4) continue;
    const r = rnd() < 0.2 ? rnd(0.85, 1.25) : rnd(0.45, 0.8);
    stars.push({ s: el('circle', { cx: f(x), cy: f(y), r: f(r), fill: C.star, 'pointer-events': 'none' }, layer), base: rnd(0.5, 1), w: rnd(0.5, 1.7), ph: rnd(0, 6.28) });
  }
  for (const [x, y, L] of [[118, 58, 4.2], [312, 30, 3.4], [468, 92, 3], [586, 22, 3.8], [770, 150, 3.2], [36, 150, 2.8], [232, 128, 2.6]] as Array<[number, number, number]>) {
    const g = el('g', { 'pointer-events': 'none' }, layer);
    el('path', { d: `M${x - L} ${y} L${x + L} ${y} M${x} ${y - L} L${x} ${y + L} M${x - L * 0.35} ${y - L * 0.35} L${x + L * 0.35} ${y + L * 0.35} M${x - L * 0.35} ${y + L * 0.35} L${x + L * 0.35} ${y - L * 0.35}`, stroke: C.star, 'stroke-width': 0.45, 'stroke-linecap': 'round', fill: 'none' }, g);
    el('circle', { cx: x, cy: y, r: 0.9, fill: C.star }, g);
    stars.push({ s: g, base: 0.85, w: rnd(0.4, 1.1), ph: rnd(0, 6.28) });
  }

  // 地球: 青い海、ゆっくり回る大陸、白い雲。左上から光が当たり、右側は夜。
  el('circle', { cx: E.x, cy: E.y, r: E.r * 2.6, fill: glowFill(defs, `${uid}-earthglow`, '#9fb6e6', 0.3), 'pointer-events': 'none' }, layer);
  const clip = el('clipPath', { id: `${uid}-earthclip` }, defs);
  el('circle', { cx: E.x, cy: E.y, r: E.r }, clip);
  const eg = el('g', { 'clip-path': `url(#${uid}-earthclip)`, 'pointer-events': 'none' }, layer);
  const { x, y, r } = E;
  el('circle', { cx: x, cy: y, r, fill: '#4f73b9' }, eg);
  // 海の濃淡（光の当たる側を少し明るく）
  el('circle', { cx: x - r * 0.35, cy: y - r * 0.3, r: r * 0.75, fill: '#7d9bd2', opacity: 0.5 }, eg);
  // 大陸（2 周ぶん描いて横に流し、つなぎ目なく回す）
  const land = el('g', {}, eg);
  const span = r * 3.2;
  const continents = (ox: number) => {
    const L = (d: string, fill: string) => el('path', { d, fill, stroke: '#3e5a8f', 'stroke-width': 0.35, 'stroke-linejoin': 'round' }, land);
    L(`M${ox + x - r * 0.9} ${y - r * 0.45} q${r * 0.2} ${-r * 0.35} ${r * 0.55} ${-r * 0.3} q${r * 0.3} ${r * 0.05} ${r * 0.25} ${r * 0.35} q${-r * 0.1} ${r * 0.25} ${r * 0.1} ${r * 0.5} q${-r * 0.05} ${r * 0.35} ${-r * 0.3} ${r * 0.45} q${-r * 0.25} ${r * 0.05} ${-r * 0.3} ${-r * 0.3} q${-r * 0.05} ${-r * 0.3} ${-r * 0.3} ${-r * 0.5} q${-r * 0.1} ${-r * 0.2} 0 ${-r * 0.5}Z`, '#b9b287');
    L(`M${ox + x + r * 0.25} ${y - r * 0.75} q${r * 0.45} ${-r * 0.1} ${r * 0.7} ${r * 0.15} q${r * 0.2} ${r * 0.25} ${-r * 0.05} ${r * 0.45} q${-r * 0.3} ${r * 0.1} ${-r * 0.45} ${-r * 0.1} q${-r * 0.25} ${-r * 0.2} ${-r * 0.2} ${-r * 0.5}Z`, '#93a97c');
    L(`M${ox + x + r * 0.4} ${y + r * 0.2} q${r * 0.3} ${-r * 0.05} ${r * 0.4} ${r * 0.25} q${r * 0.05} ${r * 0.35} ${-r * 0.2} ${r * 0.55} q${-r * 0.2} ${-r * 0.15} ${-r * 0.25} ${-r * 0.45} q${-r * 0.05} ${-r * 0.25} ${r * 0.05} ${-r * 0.35}Z`, '#a7ad80');
    L(`M${ox + x - r * 1.7} ${y + r * 0.1} q${r * 0.3} ${-r * 0.2} ${r * 0.5} 0 q${r * 0.1} ${r * 0.3} ${-r * 0.15} ${r * 0.45} q${-r * 0.3} ${-r * 0.1} ${-r * 0.35} ${-r * 0.45}Z`, '#b9b287');
  };
  continents(0); continents(span);
  // 雲（白い渦と帯）
  const clouds = el('g', {}, eg);
  const cloud = (ox: number) => el('path', { d: `M${ox + x - r * 1.1} ${y + r * 0.05} q${r * 0.45} ${-r * 0.16} ${r * 0.9} ${r * 0.02} M${ox + x - r * 0.75} ${y - r * 0.62} q${r * 0.35} ${-r * 0.12} ${r * 0.7} ${r * 0.04} q${r * 0.12} ${r * 0.1} 0 ${r * 0.18} M${ox + x - r * 0.3} ${y + r * 0.72} q${r * 0.4} ${-r * 0.12} ${r * 0.8} 0 M${ox + x + r * 0.2} ${y - r * 0.2} q${r * 0.2} ${-r * 0.2} ${r * 0.4} 0 q-${r * 0.05} ${r * 0.18} ${-r * 0.22} ${r * 0.1}`, fill: 'none', stroke: '#f6f3ea', 'stroke-width': 1.1, 'stroke-linecap': 'round', opacity: 0.9 }, clouds);
  cloud(0); cloud(span);
  // 夜の側（右）: 藍の影、境目はやわらかく
  // 夜の側: 右端の三日月形（k: 明暗境界の楕円の膨らみ）。やわらかい縁を 2 段で
  const night = (k: number, op: number) => el('path', { d: `M${x} ${y - r} A${r} ${r} 0 0 1 ${x} ${y + r} A${r * k} ${r} 0 0 0 ${x} ${y - r}Z`, fill: '#141a40', opacity: op }, eg);
  night(0.12, 0.28);
  night(0.42, 0.72);
  el('circle', { cx: x, cy: y, r, fill: 'none', stroke: '#bcd0f2', 'stroke-width': 0.7, opacity: 0.7, 'pointer-events': 'none' }, layer);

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
      // 地球はゆっくり自転する（約 4 分で大陸がひと回り）、雲は少しだけ速く
      land.setAttribute('transform', `translate(${f(-((t * span) / 240) % span)} 0)`);
      clouds.setAttribute('transform', `translate(${f(-((t * span) / 170) % span)} 0)`);
      if (t > next) { launch(); next = t + rnd(12, 28); }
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
