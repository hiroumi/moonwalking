// クレーターの縁に建つ灯台: 細い塔に錆色の帯、回廊、ガラスの灯室。光の帯がゆっくり回る
// （こちらを向いた瞬間にふわっと明るくなる）。クリックすると 3 回またたいてあいさつする。
import { el, f } from '../../lib/ink.ts';
import { C } from '../theme/palette.ts';
import { glow } from '../theme/light.ts';
import { onTap } from '../interaction/pointer.ts';
import { SP, SD, line, solidShape, colourShape } from './kit.ts';

export interface Lighthouse {
  update(t: number, dt: number): void;
  /** 3 回またたく（あいさつ）。 */
  hello(): void;
  /** v5: 'hello' / 'colors'（光の色がうつり変わる）/ 'morse'（モールス信号のように点滅する）。 */
  perform(name: string): boolean;
  readonly busy: boolean;
  onTap: () => void;
}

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
  const colourStops: SVGStopElement[] = [];
  colourStops.push(el('stop', { offset: '0%', 'stop-color': C.lamp, 'stop-opacity': 0.55 }, bg));
  colourStops.push(el('stop', { offset: '100%', 'stop-color': C.lamp, 'stop-opacity': 0 }, bg));
  const bl = el('linearGradient', { id: 'beam-grad-l', x1: 1, y1: 0, x2: 0, y2: 0 }, defs);
  colourStops.push(el('stop', { offset: '0%', 'stop-color': C.lamp, 'stop-opacity': 0.55 }, bl));
  colourStops.push(el('stop', { offset: '100%', 'stop-color': C.lamp, 'stop-opacity': 0 }, bl));
  const beam = el('path', { fill: 'url(#beam-grad)', 'pointer-events': 'none' }, glowLayer);
  // 灯台専用のにじみ（色を変えられるように）
  const hg = el('radialGradient', { id: 'lh-halo' }, defs);
  for (const [o, a] of [[0, 0.6], [40, 0.2], [100, 0]]) colourStops.push(el('stop', { offset: `${o}%`, 'stop-color': C.lamp, 'stop-opacity': a }, hg));
  void glowUrl;
  const halo = glow(glowLayer, 'url(#lh-halo)', 16);
  halo.setAttribute('cx', f(x)); halo.setAttribute('cy', f(ly));

  let phi = 0, hello = -1, colT = -1, morseT = -1;
  const hit = el('rect', { x: x - 10, y: top - 18, width: 20, height: H + 18, fill: 'transparent' }, p);
  // 色のうつり変わり: 灯りの黄 → 月の青 → 桃 → 若葉 → 黄
  const PAL = ['#f2c04c', '#9fd0ee', '#efa3bd', '#b7e39a', '#f2c04c'];
  const hex = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const mix = (u: number): string => {
    const k = Math.min(PAL.length - 1.0001, Math.max(0, u * (PAL.length - 1))), i = Math.floor(k), w = k - i;
    const a = hex(PAL[i]), b = hex(PAL[i + 1]);
    return '#' + a.map((v, j) => Math.round(v + (b[j] - v) * w).toString(16).padStart(2, '0')).join('');
  };
  // モールス信号: 「・・・・ ・・」（HI）を 2 回。1 単位 0.22 秒
  const MORSE = '.... .. / .... ..';
  const sched: Array<[number, number]> = [];
  { let c = 0.6; for (const ch of MORSE) { if (ch === '.') { sched.push([c, c + 0.22]); c += 0.44; } else if (ch === '-') { sched.push([c, c + 0.66]); c += 0.88; } else if (ch === ' ') c += 0.44; else c += 1.1; } }
  const morseLen = sched[sched.length - 1][1] + 0.8;
  let lastCol = '';
  const api: Lighthouse = {
    onTap: () => { if (hello < 0) hello = 0; },
    get busy() { return hello >= 0 || colT >= 0 || morseT >= 0; },
    hello() { if (hello < 0) hello = 0; },
    perform(name) {
      if (api.busy) return false;
      if (name === 'hello') hello = 0;
      else if (name === 'colors') colT = 0;
      else if (name === 'morse') morseT = 0;
      else return false;
      return true;
    },
    update(_t, dt) {
      let col = C.lamp as string;
      if (colT >= 0) { colT += dt; col = mix(Math.min(1, colT / 8)); if (colT > 8) colT = -1; }
      if (col !== lastCol) { lastCol = col; for (const st of colourStops) st.setAttribute('stop-color', col); lamp.setAttribute('fill', col); }
      phi += dt * ((2 * Math.PI) / 9);
      const c = Math.cos(phi), s = Math.sin(phi);
      // c > 0: 右へ、c < 0: 左へ。|s| が大きいほどこちら（または奥）を向いていて短く見える
      const len = 150 * Math.abs(c), dir = Math.sign(c) || 1, spread = 3 + 10 * Math.abs(c);
      beam.setAttribute('d', `M${f(x)} ${f(ly - 1.5)} L${f(x + dir * len)} ${f(ly - spread)} L${f(x + dir * len)} ${f(ly + spread * 0.7)} L${f(x)} ${f(ly + 1.5)} Z`);
      beam.setAttribute('fill', dir < 0 ? 'url(#beam-grad-l)' : 'url(#beam-grad)');
      const facing = Math.max(0, s) ** 6; // こちら向きの瞬間
      let k = 0.55 + 0.45 * facing;
      if (hello >= 0) { hello += dt; k = Math.max(k, (Math.floor(hello / 0.25) % 2 === 0) ? 1 : 0.3); if (hello > 1.5) hello = -1; }
      let morseOn = -1;
      if (morseT >= 0) {
        morseT += dt;
        morseOn = sched.some(([a, b]) => morseT >= a && morseT < b) ? 1 : 0;
        k = morseOn ? 1.15 : 0.12;
        if (morseT > morseLen) morseT = -1;
      }
      beam.setAttribute('opacity', f(morseOn === 0 ? 0.05 : morseOn === 1 ? 0.9 : 0.4 + 0.4 * Math.abs(c)));
      halo.setAttribute('r', f(12 + 14 * k));
      halo.setAttribute('opacity', f(k));
      lamp.setAttribute('opacity', f(Math.min(1, 0.7 + 0.3 * k)));
    },
  };
  onTap(hit, () => api.onTap(), '灯台');
  return api;
}
