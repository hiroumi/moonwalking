// 基地シーンの風景（v3）: 3 層の山並み・遠くの別基地と通信施設・ゆるやかにうねる丘・クレーター群・岩石群・地面のハッチング・小道。
// 光は左上から（地球の明るい側と同じ向き）。影の側に細いハッチングを入れ、遠いものほど線を細く淡くして奥行きを出す。
import { el, f } from '../../lib/ink.ts';
import { seeded } from '../../lib/motion.ts';
import { C } from '../theme/palette.ts';
import { glow } from '../theme/light.ts';
import { SP, SD, line } from '../props/kit.ts';
import { rock } from '../props/terrain.ts';
import { PATROL, along } from '../base/layout.ts';

export interface Landscape { update(t: number, dt: number): void }

type V = [number, number];

/** 地平線の y。 */
export const horizonAt = (x: number, W = 800): number => { const u = x / W; return 205 - 7 * u * (1 - u) * 4 + 3 * u; };

/** なだらかな稜線の点列（シードつき）。 */
function ridge(x0: number, x1: number, base: (x: number) => number, peaks: Array<[number, number, number]>, rnd: () => number, jitter = 0.35): V[] {
  const pts: V[] = [];
  for (let x = x0; x <= x1; x += 3) {
    let h = 0;
    for (const [px, ph, pw] of peaks) h = Math.max(h, ph * Math.exp(-(((x - px) / pw) ** 2)));
    pts.push([x, base(x) - h - (rnd() - 0.5) * jitter]);
  }
  return pts;
}
const P = (pts: V[]) => 'M' + pts.map((q) => `${f(q[0])} ${f(q[1])}`).join(' L');

/** 稜線の影の側（右下がりの斜面）に、斜面に沿った短いハッチングを入れる。 */
function slopeHatch(pts: V[], every: number, len: number, minDrop: number): string {
  let d = '';
  for (let i = 1; i < pts.length - 1; i += every) {
    const [x, y] = pts[i], [x2, y2] = pts[i + 1];
    if (y2 - y > minDrop) {
      const L = len * Math.min(1, (y2 - y) / (minDrop * 4));
      d += `M${f(x + 0.6)} ${f(y + 1.2)} l${f(L * 0.35)} ${f(L)}`;
    }
  }
  return d;
}

/** クレーター: 奥の縁、手前の縁、内側の影（左の内壁）をクロスハッチ、外側右の斜面に影、まわりに飛び散った粒。 */
export function craterBowl(p: Element, cx: number, cy: number, rx: number, ry: number, w = 1, seed = 1): void {
  const rnd = seeded(seed * 13 + 5);
  line(p, `M${f(cx - rx)} ${f(cy)} Q${f(cx)} ${f(cy - ry * 1.9)} ${f(cx + rx)} ${f(cy)}`, SP * 0.85 * w);
  line(p, `M${f(cx - rx * 0.84)} ${f(cy + ry * 0.3)} Q${f(cx)} ${f(cy + ry * 1.6)} ${f(cx + rx * 0.88)} ${f(cy + ry * 0.25)}`, SD * w);
  const n = Math.max(3, Math.round(rx / 3.2));
  let d = '', d2 = '';
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n, x = cx - rx * 0.8 + rx * 0.62 * u, top = cy - ry * 0.62 + ry * 0.45 * u * u;
    const len = ry * (0.9 - 0.5 * u);
    d += `M${f(x)} ${f(top)} q${f(rx * 0.03)} ${f(len * 0.5)} ${f(rx * 0.07)} ${f(len)}`;
    if (i % 2 === 0 && u < 0.6) d2 += `M${f(x - rx * 0.04)} ${f(top + len * 0.4)} l${f(rx * 0.12)} ${f(-len * 0.18)}`;
  }
  line(p, d, SD * 0.75 * w).setAttribute('opacity', '0.65');
  line(p, d2, SD * 0.6 * w).setAttribute('opacity', '0.45');
  // 外側右の斜面の影
  let o = '';
  for (let i = 0; i < 3; i++) o += `M${f(cx + rx * (0.95 + i * 0.07))} ${f(cy - ry * 0.1 + i * 0.3)} l${f(rx * 0.05)} ${f(ry * 0.5)}`;
  line(p, o, SD * 0.7 * w).setAttribute('opacity', '0.45');
  // 飛び散った粒
  let e = '';
  for (let i = 0; i < Math.round(rx / 2.5); i++) {
    const a = rnd(0, Math.PI * 2), k = rnd(1.15, 1.6);
    e += `M${f(cx + Math.cos(a) * rx * k)} ${f(cy + Math.sin(a) * ry * k * 1.2)}h0.01`;
  }
  el('path', { d: e, fill: 'none', stroke: 'currentColor', 'stroke-width': 0.7 * w, 'stroke-linecap': 'round', opacity: 0.4 }, p);
}

export function createLandscape(back: SVGGElement, ground: SVGGElement, glowLayer: SVGGElement, glowUrl: string, W: number, H: number): Landscape {
  const rnd = seeded(41);
  const hz = (x: number) => horizonAt(x, W);

  // --- 山並み 3 層（奥ほど淡く高く、手前ほど低く線がはっきり）
  const layers: Array<{ peaks: Array<[number, number, number]>; fill: string; ink: number; hatch: number; x0: number; x1: number }> = [
    { x0: -4, x1: 804, fill: '#e7e4ee', ink: 0.22, hatch: 0, peaks: [[20, 22, 40], [120, 34, 46], [236, 26, 40], [350, 18, 50], [470, 24, 44], [560, 36, 40], [660, 30, 52], [780, 38, 44]] },
    { x0: -4, x1: 330, fill: '#dfdce6', ink: 0.38, hatch: 0.22, peaks: [[34, 16, 30], [98, 25, 28], [154, 17, 24], [214, 21, 36], [276, 9, 22]] },
    { x0: 468, x1: 804, fill: '#dfdce6', ink: 0.38, hatch: 0.22, peaks: [[506, 11, 20], [572, 21, 30], [638, 27, 28], [702, 16, 28], [760, 23, 32], [800, 12, 18]] },
    { x0: -4, x1: 190, fill: '#d9d6d6', ink: 0.55, hatch: 0.35, peaks: [[14, 8, 22], [70, 12, 26], [132, 7, 20], [176, 5, 14]] },
    { x0: 610, x1: 804, fill: '#d9d6d6', ink: 0.55, hatch: 0.35, peaks: [[640, 6, 16], [694, 10, 24], [752, 8, 20], [796, 11, 20]] },
  ];
  for (const L of layers) {
    const g = el('g', {}, back);
    const pts = ridge(L.x0, L.x1, hz, L.peaks, rnd);
    el('path', { d: `${P(pts)} L${L.x1} ${hz(L.x1) + 2} L${L.x0} ${hz(L.x0) + 2}Z`, fill: L.fill }, g);
    line(g, P(pts), SD * 1.1).setAttribute('opacity', f(L.ink));
    if (L.hatch) {
      line(g, slopeHatch(pts, 2, 7, 0.25), SD * 0.6).setAttribute('opacity', f(L.hatch));
      // 山肌のくぼみ（小さな弧）
      let c = '';
      for (let i = 4; i < pts.length - 4; i += 7) { const [x, y] = pts[i]; if (hz(x) - y > 8 && rnd() < 0.5) c += `M${f(x - 2)} ${f(y + 4 + rnd(0, 3))} q2 -1.1 4 0`; }
      line(g, c, SD * 0.6).setAttribute('opacity', f(L.hatch * 1.4));
    }
  }

  // --- 遠くの別の基地（左の山すそ）: 小さなドームと筒、灯り
  const ob = el('g', { opacity: 0.8 }, back);
  const bx = 64, by = hz(64) + 1;
  for (const [dx, r] of [[0, 5], [9, 3.6], [-7, 3]] as Array<[number, number]>) el('path', { d: `M${bx + dx - r} ${by} A${r} ${r * 0.9} 0 0 1 ${bx + dx + r} ${by}Z`, fill: '#fdfdfc', class: 'pp', stroke: 'currentColor', 'stroke-width': SD }, ob);
  line(ob, `M${bx + 13} ${by} L${bx + 13} ${by - 11} M${bx + 11.5} ${by - 8} L${bx + 14.5} ${by - 8} M${bx - 12} ${by} L${bx - 12} ${by - 6} M${bx - 14} ${by - 6} q2 -2 4 0`, SD);
  const farLights = [[bx - 1.5, by - 2.2], [bx + 2, by - 2], [bx + 9, by - 1.5], [bx + 13, by - 11.5]].map(([x, y], i) => {
    const g = glow(glowLayer, glowUrl, i === 3 ? 4 : 2.6); g.setAttribute('cx', f(x)); g.setAttribute('cy', f(y));
    const d = el('circle', { cx: x, cy: y, r: 0.45, fill: C.lamp }, ob);
    return { g, d, ph: rnd(0, 6) };
  });

  // --- 遠くの通信施設（右の山すそ）: 格子の塔に小さな皿 2 枚
  const cm = el('g', { opacity: 0.8 }, back);
  const cx = 742, cy = hz(742) + 1;
  line(cm, `M${cx - 3} ${cy} L${cx - 0.8} ${cy - 22} M${cx + 3} ${cy} L${cx + 0.8} ${cy - 22} M${cx - 2.4} ${cy - 4} L${cx + 2} ${cy - 9} L${cx - 1.6} ${cy - 14} L${cx + 1.2} ${cy - 19}`, SD);
  el('path', { d: `M${cx - 6} ${cy - 15} q-2 3 0 6 z`, fill: '#fdfdfc', class: 'pp', stroke: 'currentColor', 'stroke-width': SD }, cm);
  el('path', { d: `M${cx + 5} ${cy - 20} q2.4 3.4 0 7 z`, fill: '#fdfdfc', class: 'pp', stroke: 'currentColor', 'stroke-width': SD }, cm);
  line(cm, `M${cx - 6} ${cy - 12} L${cx - 1.6} ${cy - 13} M${cx + 5} ${cy - 16.5} L${cx + 1.2} ${cy - 17}`, SD);
  el('rect', { x: cx + 6, y: cy - 4, width: 7, height: 4, fill: '#fdfdfc', class: 'pp', stroke: 'currentColor', 'stroke-width': SD }, cm);
  const beaconG = glow(glowLayer, glowUrl, 4.5); beaconG.setAttribute('cx', f(cx)); beaconG.setAttribute('cy', f(cy - 23));
  const beacon = el('circle', { cx, cy: cy - 23, r: 0.6, fill: C.lamp }, cm);

  // --- 地面
  const gp: string[] = [];
  for (let i = 0; i <= 24; i++) { const x = -4 + ((W + 8) * i) / 24; gp.push(`${f(x)} ${f(hz(x))}`); }
  const top = 'M' + gp.join(' L');
  el('path', { d: `${top} L${W + 4} ${H + 4} L-4 ${H + 4}Z`, fill: C.regolith }, ground);
  line(ground, top, SP * 0.9);

  // ゆるやかにうねる丘（奥から手前へ）。稜線の下の影の側にハッチング
  // 丘の塗りは、下へいくほど地面の色に溶ける（四角い縁が出ないように）
  let hillN = 0;
  const defs = (ground.ownerSVGElement as SVGSVGElement).querySelector('defs')!;
  const hill = (pts: V[], fill: string, w: number, hatchLen: number, ink = 1) => {
    const id = `hillfade${hillN++}`;
    const lg = el('linearGradient', { id, x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
    el('stop', { offset: '0%', 'stop-color': fill }, lg);
    el('stop', { offset: '55%', 'stop-color': fill }, lg);
    el('stop', { offset: '100%', 'stop-color': C.regolith }, lg);
    const lo = Math.max(...pts.map((q) => q[1]));
    el('path', { d: `${P(pts)} L${pts[pts.length - 1][0]} ${f(lo + 14)} L${pts[0][0]} ${f(lo + 14)}Z`, fill: `url(#${id})` }, ground);
    line(ground, P(pts), w).setAttribute('opacity', f(ink));
    if (hatchLen) line(ground, slopeHatch(pts, 2, hatchLen, 0.2), SD * 0.65).setAttribute('opacity', f(0.45 * ink));
  };
  const flat = (y: number, x0: number, x1: number, peaks: Array<[number, number, number]>) => ridge(x0, x1, (x) => y + 0.012 * (x - x0), peaks, rnd, 0.1);
  hill(flat(222, -4, 190, [[40, 10, 46], [130, 7, 40]]), C.regolith, SD * 1.5, 5, 0.8);
  hill(flat(226, 640, 806, [[700, 9, 40], [776, 8, 34]]), C.regolith, SD * 1.5, 5, 0.8);
  // 天文台の丘
  const obsHill = ridge(318, 508, (x) => 204 - 0.0 * x, [[412, 22, 62]], rnd, 0.1);
  hill(obsHill, '#dcd9d0', SP * 0.8, 6);
  // 灯台の建つクレーターの縁
  const rim = ridge(540, 708, (x) => 252 - 0.0 * x, [[600, 22, 42], [650, 15, 30]], rnd, 0.1);
  hill(rim, '#e9e7e0', SP, 4);
  line(ground, 'M616 240 Q652 232 690 243', SP * 0.8);
  line(ground, 'M622 244 Q654 252 684 246', SD);
  // 手前のゆるいうねり（低い起伏の稜線だけ、ハッチングで量感）
  const swell = (pts: V[]) => { line(ground, P(pts), SD * 1.2).setAttribute('opacity', '0.55'); line(ground, slopeHatch(pts, 2, 4, 0.08), SD * 0.6).setAttribute('opacity', '0.35'); };
  swell(ridge(-4, 230, (x) => 366 - 0.02 * x, [[60, 4, 40], [170, 3, 30]], rnd, 0.1));
  swell(ridge(500, 806, (x) => 348 + 0.01 * (x - 500), [[580, 3, 34], [700, 5, 50]], rnd, 0.1));
  swell(ridge(150, 460, (x) => 262 + 0.01 * (x - 150), [[250, 2, 40], [380, 2.5, 50]], rnd, 0.1));

  // --- 地面の質感: 平行な短い線の小さな束（ハッチの房）と点描。手前ほど大きく濃く
  let dots = '', hat = '';
  for (let i = 0; i < 520; i++) {
    const y = 214 + (H - 214) * Math.pow(rnd(), 0.7), x = rnd(-2, W + 2);
    if (y < hz(x) + 4) continue;
    const near = (y - 214) / (H - 214);
    if (rnd() < 0.62) { dots += `M${f(x)} ${f(y)}h0.01`; continue; }
    const n = 2 + Math.floor(rnd() * 3), len = 1 + near * 3.4, gap = 0.9 + near * 0.8;
    for (let k = 0; k < n; k++) hat += `M${f(x + k * 0.5)} ${f(y + k * gap)} q${f(len * 0.5)} ${f(-0.3)} ${f(len)} 0`;
  }
  el('path', { d: dots, fill: 'none', stroke: 'currentColor', 'stroke-width': 0.85, 'stroke-linecap': 'round', opacity: 0.3 }, ground);
  el('path', { d: hat, fill: 'none', stroke: 'currentColor', 'stroke-width': SD * 0.8, 'stroke-linecap': 'round', opacity: 0.38 }, ground);

  // --- クレーター群（遠いほど細く小さく）
  const craters: Array<[number, number, number, number, number]> = [
    [232, 222, 9, 1.2, 0.7], [468, 226, 12, 1.5, 0.7], [520, 240, 7, 1, 0.7], [742, 238, 10, 1.3, 0.7], [44, 238, 12, 1.6, 0.8],
    [420, 252, 10, 1.4, 0.85], [742, 290, 14, 2, 0.9], [790, 254, 8, 1.2, 0.8], [172, 246, 7, 1, 0.8],
    [150, 332, 18, 2.4, 1], [566, 338, 26, 3.4, 1], [690, 312, 12, 1.8, 1], [330, 382, 24, 3.2, 1.1], [462, 372, 9, 1.5, 1], [108, 372, 11, 1.6, 1.05],
  ];
  craters.forEach(([x, y, rx, ry, w], i) => craterBowl(ground, x, y, rx, ry, w, i + 1));
  for (let i = 0; i < 16; i++) {
    const x = rnd(10, W - 10), y = rnd(230, 392);
    const r = 1.6 + (y - 230) / 40;
    line(ground, `M${f(x - r)} ${f(y)} Q${f(x)} ${f(y - r * 0.4)} ${f(x + r)} ${f(y)} M${f(x - r * 0.6)} ${f(y + 0.3)} l${f(r * 0.2)} ${f(r * 0.25)}`, SD).setAttribute('opacity', '0.65');
  }

  // --- 灯台への小道: 踏み固められた二本のかすかな線
  const path: string[] = [], path2: string[] = [];
  for (let x = 60; x <= 566; x += 6) { const a = along(PATROL, x); path.push(`${f(x)} ${f(a.y - 1.6)}`); path2.push(`${f(x + 1)} ${f(a.y + 2.4)}`); }
  line(ground, 'M' + path.join(' L'), SD).setAttribute('stroke-dasharray', '2.4 3.2');
  line(ground, 'M' + path2.join(' L'), SD).setAttribute('stroke-dasharray', '1.6 4');

  // --- 岩石群（中景・近景）
  const cluster = (p: Element, x: number, y: number, n: number, s: number, seed: number) => {
    const r = seeded(seed);
    for (let i = 0; i < n; i++) rock(p, x + r(-s * 1.6, s * 1.6), y + r(-s * 0.25, s * 0.35), s * r(0.5, 1.2), s * r(0.25, 0.5), seed * 10 + i);
  };
  cluster(ground, 612, 270, 4, 7, 2);
  cluster(ground, 720, 262, 3, 6, 3);
  cluster(ground, 770, 284, 4, 8, 4);
  cluster(ground, 560, 258, 3, 5, 5);
  cluster(ground, 210, 238, 3, 4, 6);
  cluster(ground, 400, 268, 2, 4, 7);
  cluster(ground, 650, 380, 3, 6, 11);
  cluster(ground, 180, 360, 2, 5, 12);

  return {
    update(t) {
      for (const L of farLights) { const k = 0.6 + 0.4 * Math.sin(t * 0.7 + L.ph); L.g.setAttribute('opacity', f(k * 0.8)); L.d.setAttribute('opacity', f(k)); }
      const b = (t % 3.2) < 0.35 ? 1 : 0.15;
      beacon.setAttribute('opacity', f(0.3 + 0.7 * b)); beaconG.setAttribute('opacity', f(b));
    },
  };
}
