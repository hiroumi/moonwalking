// クレーターの縁に建つ灯台: 細い塔に錆色の帯、回廊、ガラスの灯室。光の帯がゆっくり回る
// （こちらを向いた瞬間にふわっと明るくなる）。クリックすると 3 回またたいてあいさつする。
import { el, f } from '../../lib/ink.ts';
import { C } from '../theme/palette.ts';
import { glow } from '../theme/light.ts';
import { onTap } from '../interaction/pointer.ts';
import { SP, SD, line, solidShape, colourShape } from './kit.ts';

export interface Lighthouse { update(t: number, dt: number): void; /** 3 回またたく（あいさつ）。 */ hello(): void }

export function createLighthouse(p: SVGGElement, glowLayer: SVGGElement, defs: SVGDefsElement, glowUrl: string, x: number, gy: number): Lighthouse {
  const H = 50, wb = 7.5, wt = 4.8, top = gy - H;
  const at = (u: number, side: number) => x + side * (wb + (wt - wb) * u);
  solidShape(p, `M${at(0, -1)} ${gy} L${at(1, -1)} ${top} L${at(1, 1)} ${top} L${at(0, 1)} ${gy} Z`);
  for (const [u0, u1] of [[0.18, 0.3], [0.55, 0.67]]) {
    const y0 = gy - H * u0, y1 = gy - H * u1;
    colourShape(p, `M${at(u0, -1)} ${y0} L${at(u1, -1)} ${y1} L${at(u1, 1)} ${y1} L${at(u0, 1)} ${y0} Z`, C.rust, SD);
  }
  // 小窓と扉
  solidShape(p, `M${x - 2.2} ${gy} L${x - 2.2} ${gy - 6} Q${x} ${gy - 8.4} ${x + 2.2} ${gy - 6} L${x + 2.2} ${gy} Z`, SD * 1.5);
  el('circle', { cx: x, cy: gy - H * 0.43, r: 1.2, fill: C.visor, stroke: 'currentColor', 'stroke-width': SD }, p);
  // 回廊
  solidShape(p, `M${x - 8} ${top} L${x + 8} ${top} L${x + 8} ${top + 1.8} L${x - 8} ${top + 1.8} Z`, SD * 1.5);
  line(p, `M${x - 7} ${top} L${x - 7} ${top - 3.5} L${x + 7} ${top - 3.5} L${x + 7} ${top} M${x - 3.5} ${top} L${x - 3.5} ${top - 3.5} M${x} ${top} L${x} ${top - 3.5} M${x + 3.5} ${top} L${x + 3.5} ${top - 3.5}`, SD);
  // 灯室とドーム屋根
  const lamp = el('rect', { x: x - 4, y: top - 10, width: 8, height: 7, fill: C.lamp }, p);
  line(p, `M${x - 4} ${top - 3} L${x - 4} ${top - 10} L${x + 4} ${top - 10} L${x + 4} ${top - 3} M${x} ${top - 10} L${x} ${top - 3}`, SP * 0.8);
  solidShape(p, `M${x - 5.5} ${top - 10} Q${x} ${top - 17} ${x + 5.5} ${top - 10} Z`);
  line(p, `M${x} ${top - 13.6} L${x} ${top - 18}`, SD * 1.4);
  const ly = top - 6.5;

  // 光の帯（グローレイヤー、スクリーン合成）: 横方向に伸び縮みして回転を表す
  const bg = el('linearGradient', { id: 'beam-grad', x1: 0, y1: 0, x2: 1, y2: 0 }, defs);
  el('stop', { offset: '0%', 'stop-color': C.lamp, 'stop-opacity': 0.55 }, bg);
  el('stop', { offset: '100%', 'stop-color': C.lamp, 'stop-opacity': 0 }, bg);
  const bl = el('linearGradient', { id: 'beam-grad-l', x1: 1, y1: 0, x2: 0, y2: 0 }, defs);
  el('stop', { offset: '0%', 'stop-color': C.lamp, 'stop-opacity': 0.55 }, bl);
  el('stop', { offset: '100%', 'stop-color': C.lamp, 'stop-opacity': 0 }, bl);
  const beam = el('path', { fill: 'url(#beam-grad)', 'pointer-events': 'none' }, glowLayer);
  const halo = glow(glowLayer, glowUrl, 16);
  halo.setAttribute('cx', f(x)); halo.setAttribute('cy', f(ly));

  let phi = 0, hello = -1;
  const hit = el('rect', { x: x - 10, y: top - 18, width: 20, height: H + 18, fill: 'transparent' }, p);
  onTap(hit, () => { hello = 0; }, '灯台');

  return {
    hello() { if (hello < 0) hello = 0; },
    update(_t, dt) {
      phi += dt * ((2 * Math.PI) / 9);
      const c = Math.cos(phi), s = Math.sin(phi);
      // c > 0: 右へ、c < 0: 左へ。|s| が大きいほどこちら（または奥）を向いていて短く見える
      const len = 150 * Math.abs(c), dir = Math.sign(c) || 1, spread = 3 + 10 * Math.abs(c);
      beam.setAttribute('d', `M${f(x)} ${f(ly - 1.5)} L${f(x + dir * len)} ${f(ly - spread)} L${f(x + dir * len)} ${f(ly + spread * 0.7)} L${f(x)} ${f(ly + 1.5)} Z`);
      beam.setAttribute('fill', dir < 0 ? 'url(#beam-grad-l)' : 'url(#beam-grad)');
      const facing = Math.max(0, s) ** 6; // こちら向きの瞬間
      let k = 0.55 + 0.45 * facing;
      if (hello >= 0) { hello += dt; k = Math.max(k, (Math.floor(hello / 0.25) % 2 === 0) ? 1 : 0.3); if (hello > 1.5) hello = -1; }
      beam.setAttribute('opacity', f(0.4 + 0.4 * Math.abs(c)));
      halo.setAttribute('r', f(12 + 14 * k));
      halo.setAttribute('opacity', f(k));
      lamp.setAttribute('opacity', f(0.7 + 0.3 * k));
    },
  };
}
