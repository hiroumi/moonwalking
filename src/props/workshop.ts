// 煙突のついたロボット修理工房: かまぼこ形の小屋、開いたシャッターの奥に作業灯と作業台、
// 煙突からゆっくり昇る湯気（低重力なので、ふわりと長く漂う）。外には木箱とタイヤ。
import { el, f } from '../../lib/ink.ts';
import { seeded } from '../../lib/motion.ts';
import { C } from '../theme/palette.ts';
import { glow, pool as groundPool } from '../theme/light.ts';
import { onTap } from '../interaction/pointer.ts';
import { SP, SD, line, solidShape, colourShape, label } from './kit.ts';
import { createWindow, type LitWindow } from './window.ts';
import { ladder, gauge, pipe, bolts, tank, crate, gear, patch, streak, dent } from './details.ts';
import { pendulum } from '../../lib/motion.ts';

export interface Workshop { update(t: number, dt: number): void; windows: LitWindow[]; door: [number, number] }

export function createWorkshop(p: SVGGElement, glowLayer: SVGGElement, glowUrl: string, x0: number, gy: number): Workshop {
  const W = 96, x1 = x0 + W, top = gy - 50;
  const arcY = (x: number) => { const u = (x - x0) / W; return gy - 22 - 28 * Math.sin(Math.PI * u) ** 0.6; };

  // 煙突（小屋の奥）
  const cx = x1 - 20;
  solidShape(p, `M${cx - 3.2} ${arcY(cx) + 4} L${cx - 3.2} ${top - 14} L${cx + 3.2} ${top - 14} L${cx + 3.2} ${arcY(cx) + 4} Z`);
  solidShape(p, `M${cx - 5} ${top - 14} L${cx + 5} ${top - 14} L${cx + 4.2} ${top - 18} L${cx - 4.2} ${top - 18} Z`);
  colourShape(p, `M${cx - 3.2} ${top - 4} L${cx + 3.2} ${top - 4} L${cx + 3.2} ${top - 1} L${cx - 3.2} ${top - 1} Z`, C.rust, SD);

  // かまぼこ形の本体とリブ
  let d = `M${x0} ${gy} L${x0} ${arcY(x0)}`;
  for (let i = 1; i <= 24; i++) { const x = x0 + (W * i) / 24; d += ` L${f(x)} ${f(arcY(x))}`; }
  solidShape(p, `${d} L${x1} ${gy} Z`);
  for (let i = 1; i < 8; i++) { const x = x0 + (W * i) / 8; if (x > x0 + 28 && x < x0 + 64) continue; line(p, `M${f(x)} ${gy} L${f(x)} ${f(arcY(x) + 0.6)}`, SD); }
  line(p, `M${x0 + 2} ${gy - 18} Q${x0 + W / 2} ${gy - 15} ${x1 - 2} ${gy - 18}`, SD);

  // 開いたシャッター: 奥の作業灯であたたかい
  const dx0 = x0 + 30, dx1 = x0 + 62, dTop = gy - 30;
  const inner = el('rect', { x: dx0, y: dTop, width: dx1 - dx0, height: gy - dTop, fill: C.lamp, opacity: 0.85 }, p);
  // 作業台と吊りランプ、修理中の小さなロボットの頭
  line(p, `M${dx0 + 3} ${gy - 9} L${dx1 - 3} ${gy - 9} M${dx0 + 5} ${gy - 9} L${dx0 + 5} ${gy} M${dx1 - 5} ${gy - 9} L${dx1 - 5} ${gy}`, SP * 0.8);
  solidShape(p, `M${dx0 + 18} ${gy - 9} Q${dx0 + 18} ${gy - 16} ${dx0 + 23} ${gy - 16} Q${dx0 + 28} ${gy - 16} ${dx0 + 28} ${gy - 9} Z`, SP * 0.8);
  el('circle', { cx: dx0 + 25.5, cy: gy - 12.6, r: 1, fill: 'currentColor' }, p);
  line(p, `M${dx0 + 9} ${dTop} L${dx0 + 9} ${dTop + 8}`, SD);
  solidShape(p, `M${dx0 + 6} ${dTop + 11} Q${dx0 + 9} ${dTop + 6.5} ${dx0 + 12} ${dTop + 11} Z`, SD * 1.4);
  line(p, `M${dx0} ${gy} L${dx0} ${dTop} L${dx1} ${dTop} L${dx1} ${gy}`, SP);
  // 巻き上げたシャッター
  solidShape(p, `M${dx0 - 1.5} ${dTop - 5} L${dx1 + 1.5} ${dTop - 5} L${dx1 + 1.5} ${dTop} L${dx0 - 1.5} ${dTop} Z`);
  line(p, `M${dx0} ${dTop - 2.5} L${dx1} ${dTop - 2.5}`, SD);
  // 看板: 歯車と「修理」
  solidShape(p, `M${x0 + 34} ${dTop - 15} L${x0 + 58} ${dTop - 15} L${x0 + 58} ${dTop - 7} L${x0 + 34} ${dTop - 7} Z`);
  label(p, x0 + 49.5, dTop - 9.2, '修理', 5);
  const sgGear = gear(p, x0 + 38.6, dTop - 11, 2.7, 8);
  const doorGlow = glow(glowLayer, glowUrl, 30);
  doorGlow.setAttribute('cx', f((dx0 + dx1) / 2)); doorGlow.setAttribute('cy', f(gy - 12));
  // 開いたシャッターから地面へこぼれる光
  const spill = groundPool(glowLayer, glowUrl, { d: `M${dx0} ${gy} L${dx1} ${gy} L${dx1 + 22} ${gy + 14} L${dx0 - 22} ${gy + 14} Z` });

  const windows = [
    createWindow(p, glowLayer, glowUrl, { kind: 'rect', poolY: gy, x: x0 + 15, y: gy - 24, w: 10, h: 8, seed: 5, title: '工房の窓' }),
    createWindow(p, glowLayer, glowUrl, { kind: 'rect', poolY: gy, x: x1 - 15, y: gy - 24, w: 10, h: 8, seed: 6, on: false, title: '工房の窓' }),
  ];

  // ハシゴ（左の壁から屋根へ）、煙突へ続く配管、計器盤、ボンベ、積んだ木箱
  ladder(p, x0 + 7, arcY(x0 + 7) + 1, gy - 0.5, 4);
  pipe(p, [[cx + 3.2, top + 6], [x1 - 6, top + 6], [x1 - 6, gy - 30]], 1.8);
  solidShape(p, `M${x0 + 68} ${gy - 15} L${x0 + 80} ${gy - 15} L${x0 + 80} ${gy - 5} L${x0 + 68} ${gy - 5} Z`, SD * 1.4);
  const gs = [gauge(p, x0 + 71.4, gy - 11, 1.8, 5), gauge(p, x0 + 76.6, gy - 11, 1.8, 6)];
  const led = el('circle', { cx: x0 + 74, cy: gy - 7, r: 0.7, fill: C.lamp }, p);
  bolts(p, x0 + 3, gy - 1.6, x1 - 3, gy - 1.6, 11, 0.42);
  tank(p, x1 + 22, gy, 4.2, 13);
  tank(p, x1 + 27, gy, 4.2, 11);
  crate(p, x1 + 10.5, gy - 10, 9, 6, '#e2d3b4');
  // 屋根の小さなクレーン: 柱、腕、鎖の先のフック（ゆっくり揺れる）
  const kx = x0 + 18, ky = arcY(kx);
  line(p, `M${kx} ${ky} L${kx} ${ky - 16} L${x0 - 12} ${ky - 13} M${kx} ${ky - 9} L${kx - 8} ${ky - 15.2} M${kx} ${ky - 16} L${kx + 4} ${ky - 16}`, SP * 0.85);
  solidShape(p, `M${kx + 2} ${ky - 18} L${kx + 6} ${ky - 18} L${kx + 6} ${ky - 14} L${kx + 2} ${ky - 14} Z`, SD * 1.2);
  const hookTop: [number, number] = [x0 - 9, ky - 13.3];
  const chain = line(p, '', SD);
  const hook = el('path', { fill: 'none', stroke: 'currentColor', 'stroke-width': SP * 0.8, 'stroke-linecap': 'round' }, p);
  const sway = pendulum(4, 0.25, 0.08);
  // 年月の跡
  patch(p, x0 + 22, gy - 33, 7, 5, 4);
  patch(p, x0 + 88, gy - 30, 5, 4, -6);
  streak(p, cx - 1.6, top - 1, 9); streak(p, x0 + 66, gy - 15, 5); streak(p, x0 + 12, gy - 18, 6);
  dent(p, x0 + 70, gy - 33);
  line(p, `M${cx - 3.2} ${top - 12} q1.6 2 3.2 0 q1.6 -2 3.2 0`, SD).setAttribute('opacity', '0.7');
  // 外の木箱と立てかけたタイヤ
  colourShape(p, `M${x1 + 4} ${gy} L${x1 + 4} ${gy - 10} L${x1 + 17} ${gy - 10} L${x1 + 17} ${gy} Z`, '#d8c7a6');
  line(p, `M${x1 + 4} ${gy - 10} L${x1 + 17} ${gy} M${x1 + 4} ${gy - 5} L${x1 + 17} ${gy - 5}`, SD);
  el('ellipse', { cx: x0 - 5, cy: gy - 7, rx: 3.2, ry: 7, fill: '#fdfdfc', class: 'pp', stroke: 'currentColor', 'stroke-width': SP }, p);
  el('ellipse', { cx: x0 - 5, cy: gy - 7, rx: 1.4, ry: 3.4, fill: 'none', stroke: 'currentColor', 'stroke-width': SD }, p);

  // 湯気: 紙色のふくらみが、ゆっくり昇って大きく薄くなる（6 個を使い回す）
  const rnd = seeded(31);
  const puffs = Array.from({ length: 6 }, (_, i) => ({ n: el('circle', { r: 2, fill: '#fdfdfc', class: 'pp', stroke: 'currentColor', 'stroke-width': SD, 'pointer-events': 'none' }, p), t0: -i * 1.4, drift: rnd(-1, 1) }));
  let interval = 1.4, burstUntil = -1;
  // 工房（シャッターの奥）をクリックすると作業灯がまたたき、湯気がぽんぽん上がる
  const hit = el('rect', { x: dx0, y: dTop, width: dx1 - dx0, height: gy - dTop, fill: 'transparent' }, p);
  let now = 0, spark = 0;
  onTap(hit, () => { burstUntil = now + 2.5; spark = 1; }, '修理工房');
  let last = 0;

  return {
    windows,
    door: [(dx0 + dx1) / 2, gy],
    update(t, dt) {
      now = t;
      for (const w of windows) w.update(t, dt);
      for (const g of gs) g.update(t);
      sgGear.update(t);
      const sa = sway.step(Math.sin(t * 0.31) * 0.02, dt);
      const hb: [number, number] = [hookTop[0] + Math.sin(sa) * 11, hookTop[1] + Math.cos(sa) * 11];
      chain.setAttribute('d', `M${f(hookTop[0])} ${f(hookTop[1])} L${f(hb[0])} ${f(hb[1])}`);
      hook.setAttribute('d', `M${f(hb[0])} ${f(hb[1])} l0 1.6 q0 2 1.8 1.6 q1 -0.4 0.6 -1.4`);
      led.setAttribute('opacity', (t % 2.2) < 1.1 ? '1' : '0.25');
      spark = Math.max(0, spark - dt * 1.2);
      const flick = 0.85 + 0.06 * Math.sin(t * 1.3) + 0.15 * spark * Math.abs(Math.sin(t * 25));
      inner.setAttribute('opacity', f(flick));
      doorGlow.setAttribute('opacity', f(0.7 * flick));
      spill.setAttribute('opacity', f(0.95 * flick));
      const iv = t < burstUntil ? 0.35 : interval;
      if (t - last > iv) {
        last = t;
        const pf = puffs.reduce((a, b) => (a.t0 < b.t0 ? a : b));
        pf.t0 = t; pf.drift = rnd(-1, 1);
      }
      for (const pf of puffs) {
        const u = (t - pf.t0) / 6;
        if (u < 0 || u > 1) { pf.n.setAttribute('opacity', '0'); continue; }
        pf.n.setAttribute('cx', f(cx + pf.drift * 6 * u + 5 * u * u));
        pf.n.setAttribute('cy', f(top - 19 - 34 * (1 - (1 - u) ** 1.6)));
        pf.n.setAttribute('r', f(1.6 + 4.2 * u));
        pf.n.setAttribute('opacity', f(Math.min(1, u * 6) * (1 - u) * 0.9));
      }
    },
  };
}
