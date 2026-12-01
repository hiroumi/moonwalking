// 基地シーンの風景（v2）: 遠くの山並み・遠くの別基地と通信施設・中景の丘・クレーター群・岩石群・地面の質感・小道。
// 遠いものほど線を細く薄く、近いものほど線と点描を濃くして奥行きを出す。
import { el, f } from '../../lib/ink.ts';
import { seeded } from '../../lib/motion.ts';
import { C } from '../theme/palette.ts';
import { glow } from '../theme/light.ts';
import { SP, SD, line } from '../props/kit.ts';
import { rock } from '../props/terrain.ts';
import { PATROL, along } from '../base/layout.ts';

export interface Landscape { update(t: number, dt: number): void }

/** 地平線の y。 */
export const horizonAt = (x: number, W = 800): number => { const u = x / W; return 205 - 7 * u * (1 - u) * 4 + 3 * u; };

/** なだらかな稜線の点列（シードつき）。 */
function ridge(x0: number, x1: number, base: (x: number) => number, peaks: Array<[number, number, number]>, rnd: () => number): Array<[number, number]> {
  const pts: Array<[number, number]> = [];
  for (let x = x0; x <= x1; x += 4) {
    let h = 0;
    for (const [px, ph, pw] of peaks) h = Math.max(h, ph * Math.exp(-(((x - px) / pw) ** 2)));
    pts.push([x, base(x) - h - (rnd() - 0.5) * 0.35]);
  }
  return pts;
}
const P = (pts: Array<[number, number]>) => 'M' + pts.map((q) => `${f(q[0])} ${f(q[1])}`).join(' L');

/** 内側に影のハッチがあるクレーター（光は左上から）。 */
export function craterBowl(p: Element, cx: number, cy: number, rx: number, ry: number, w = 1): void {
  line(p, `M${f(cx - rx)} ${f(cy)} Q${f(cx)} ${f(cy - ry * 1.9)} ${f(cx + rx)} ${f(cy)}`, SP * 0.85 * w);
  line(p, `M${f(cx - rx * 0.84)} ${f(cy + ry * 0.3)} Q${f(cx)} ${f(cy + ry * 1.6)} ${f(cx + rx * 0.88)} ${f(cy + ry * 0.25)}`, SD * w);
  const n = Math.max(2, Math.round(rx / 5));
  let d = '';
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n, x = cx - rx * 0.78 + rx * 0.55 * u;
    d += `M${f(x)} ${f(cy - ry * 0.55 + ry * 0.35 * u)} l${f(rx * 0.06)} ${f(ry * 0.55)}`;
  }
  line(p, d, SD * 0.8 * w).setAttribute('opacity', '0.6');
}

export function createLandscape(back: SVGGElement, ground: SVGGElement, glowLayer: SVGGElement, glowUrl: string, W: number, H: number): Landscape {
  const rnd = seeded(41);
  const hz = (x: number) => horizonAt(x, W);

  // --- 遠くの山並み（いちばん奥、淡く）
  const farG = el('g', { opacity: 0.9 }, back);
  const farL = ridge(-4, 300, hz, [[30, 15, 34], [96, 26, 30], [150, 18, 26], [210, 22, 40], [270, 9, 24]], rnd);
  const farR = ridge(470, 804, hz, [[505, 10, 20], [570, 20, 34], [636, 28, 30], [700, 17, 30], [760, 24, 34], [800, 12, 20]], rnd);
  for (const pts of [farL, farR]) {
    el('path', { d: `${P(pts)} L${pts[pts.length - 1][0]} ${hz(pts[pts.length - 1][0]) + 2} L${pts[0][0]} ${hz(pts[0][0]) + 2}Z`, fill: '#e0dde6' }, farG);
    line(farG, P(pts), SD * 1.1).setAttribute('opacity', '0.45');
    // 右側の斜面の影（短いハッチ）と山肌のくぼみ
    let d = '';
    for (let i = 2; i < pts.length - 2; i += 3) {
      const [x, y] = pts[i], [x2, y2] = pts[i + 1];
      if (y2 > y + 0.3 && hz(x) - y > 6) d += `M${f(x + 1)} ${f(y + 2)} l${f(1.2)} ${f(Math.min(6, (hz(x) - y) * 0.45))}`;
      if (rnd() < 0.12 && hz(x) - y > 9) d += `M${f(x - 2)} ${f(y + 5)} q2 -1.2 4 0`;
      void x2;
    }
    line(farG, d, SD * 0.7).setAttribute('opacity', '0.3');
  }

  // --- 遠くの別の基地（左の山すそ）: 小さなドームと筒、灯り
  const ob = el('g', { opacity: 0.8 }, back);
  const bx = 64, by = hz(64) + 1;
  for (const [dx, r] of [[0, 5], [9, 3.6], [-7, 3]] as Array<[number, number]>) el('path', { d: `M${bx + dx - r} ${by} A${r} ${r * 0.9} 0 0 1 ${bx + dx + r} ${by}Z`, fill: '#fdfdfc', class: 'pp', stroke: 'currentColor', 'stroke-width': SD }, ob);
  line(ob, `M${bx + 13} ${by} L${bx + 13} ${by - 11} M${bx + 11.5} ${by - 8} L${bx + 14.5} ${by - 8}`, SD);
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
  const pts: string[] = [];
  for (let i = 0; i <= 24; i++) { const x = -4 + ((W + 8) * i) / 24; pts.push(`${f(x)} ${f(hz(x))}`); }
  const top = 'M' + pts.join(' L');
  el('path', { d: `${top} L${W + 4} ${H + 4} L-4 ${H + 4}Z`, fill: C.regolith }, ground);
  line(ground, top, SP * 0.9);

  // 中景の丘（左右）と天文台の丘、灯台の建つクレーターの縁
  const hill = (d: string, fill: string, w = SP * 0.8) => { el('path', { d: `${d} Z`, fill }, ground); line(ground, d, w); };
  hill('M-4 222 Q40 210 92 212 Q140 214 176 222', '#dedbd2', SD * 1.6);
  hill('M690 226 Q730 214 770 215 Q792 216 806 220', '#dedbd2', SD * 1.6);
  hill('M318 204 Q352 191 384 186 Q412 182 440 186 Q474 192 508 203', '#dcd9d0');
  // 丘の斜面のハッチ
  let hd = '';
  for (let i = 0; i < 9; i++) { const x = 446 + i * 6; hd += `M${x} ${f(188 + i * 1.6)} l1.4 ${f(4 + i * 0.4)}`; }
  for (let i = 0; i < 6; i++) { const x = 120 + i * 8; hd += `M${x} ${f(215 + i)} l1.2 4`; }
  line(ground, hd, SD * 0.7).setAttribute('opacity', '0.5');
  hill('M540 252 Q566 234 600 230 Q628 228 650 236 Q676 236 708 252', '#e9e7e0', SP);
  line(ground, 'M616 240 Q652 232 690 243', SP * 0.8);
  line(ground, 'M622 244 Q654 252 684 246', SD);

  // --- 地面の質感: 手前ほど濃い点描と短い横線
  const tex = el('g', {}, ground);
  let dots = '', dashes = '';
  for (let i = 0; i < 420; i++) {
    const y = 214 + (H - 214) * Math.pow(rnd(), 0.75), x = rnd(-2, W + 2);
    if (y < hz(x) + 4) continue;
    const near = (y - 214) / (H - 214);
    if (rnd() < 0.55) dots += `M${f(x)} ${f(y)} h0.01`;
    else dashes += `M${f(x)} ${f(y)} h${f(0.8 + near * 2.6)}`;
  }
  el('path', { d: dots, fill: 'none', stroke: 'currentColor', 'stroke-width': 0.9, 'stroke-linecap': 'round', opacity: 0.32 }, tex);
  el('path', { d: dashes, fill: 'none', stroke: 'currentColor', 'stroke-width': SD * 0.9, 'stroke-linecap': 'round', opacity: 0.4 }, tex);

  // --- クレーター群（遠いほど細く小さく）
  const craters: Array<[number, number, number, number, number]> = [
    [232, 222, 9, 1.2, 0.7], [468, 226, 12, 1.5, 0.7], [520, 240, 7, 1, 0.7], [742, 238, 10, 1.3, 0.7], [44, 238, 12, 1.6, 0.8],
    [420, 252, 10, 1.4, 0.85], [742, 290, 14, 2, 0.9], [790, 254, 8, 1.2, 0.8],
    [150, 332, 18, 2.4, 1], [566, 338, 26, 3.4, 1], [690, 312, 12, 1.8, 1], [330, 380, 22, 3, 1.1], [462, 372, 9, 1.5, 1],
  ];
  for (const [x, y, rx, ry, w] of craters) craterBowl(ground, x, y, rx, ry, w);
  // 小さなクレーターの散らばり
  for (let i = 0; i < 14; i++) {
    const x = rnd(10, W - 10), y = rnd(230, 392);
    const r = 1.6 + (y - 230) / 40;
    line(ground, `M${f(x - r)} ${f(y)} Q${f(x)} ${f(y - r * 0.4)} ${f(x + r)} ${f(y)}`, SD).setAttribute('opacity', '0.7');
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

  return {
    update(t) {
      for (const L of farLights) { const k = 0.6 + 0.4 * Math.sin(t * 0.7 + L.ph); L.g.setAttribute('opacity', f(k * 0.8)); L.d.setAttribute('opacity', f(k)); }
      const b = (t % 3.2) < 0.35 ? 1 : 0.15;
      beacon.setAttribute('opacity', f(0.3 + 0.7 * b)); beaconG.setAttribute('opacity', f(b));
    },
  };
}
