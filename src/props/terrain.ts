// 月面の小物: 岩、クレーター、標識、ケーブル、足あと。どれも静止。
import { el, f } from '../../lib/ink.ts';
import { seeded } from '../../lib/motion.ts';
import { C } from '../theme/palette.ts';
import { SP, SD, line, solidShape, colourShape, label } from './kit.ts';

/** でこぼこの岩: 紙で塗って奥を隠し、光の当たらない右側にハッチング、右へ落ちる影もハッチングで。 */
let rockId = 0;
export function rock(p: Element, x: number, y: number, w: number, h: number, seed = 1): void {
  const r = seeded(seed * 97 + 3);
  // 右へ伸びる影（地面に寝た細い平行線）
  let sh = '';
  const sl = w * 0.9, n = Math.max(2, Math.round(h / 1.4));
  for (let i = 0; i < n; i++) { const u = i / Math.max(1, n - 1); sh += `M${f(x + w * 0.2)} ${f(y - 0.2 + u * 1.2)} l${f(sl * (1 - u * 0.5))} ${f(0.3)}`; }
  line(p, sh, SD * 0.7).setAttribute('opacity', '0.5');
  el('ellipse', { cx: f(x + w * 0.1), cy: f(y + 0.5), rx: f(w * 0.55), ry: f(Math.max(0.8, h * 0.12)), fill: C.shadow, opacity: 0.5 }, p);
  const k = 7, pts: string[] = [];
  for (let i = 0; i <= k; i++) {
    const a = Math.PI + (Math.PI * i) / k;
    const m = i === 0 || i === k ? 1 : r(0.78, 1.08);
    pts.push(`${f(x + Math.cos(a) * w * 0.5 * m)} ${f(y + Math.sin(a) * h * m)}`);
  }
  const outline = `M${pts.join(' L')} Z`;
  solidShape(p, outline);
  // 右側の陰（輪郭で切り抜いた斜めのハッチング）
  const id = `rk${rockId++}`;
  const cp = el('clipPath', { id }, p);
  el('path', { d: outline }, cp);
  let hd = '';
  for (let xx = x + w * 0.05; xx < x + w * 0.6; xx += Math.max(0.8, w / 9)) hd += `M${f(xx)} ${f(y + 0.5)} l${f(h * 0.5)} ${f(-h * 1.3)}`;
  const hp = line(p, hd, SD * 0.6);
  hp.setAttribute('clip-path', `url(#${id})`); hp.setAttribute('opacity', '0.6');
  line(p, `M${f(x - w * 0.12)} ${f(y - h * 0.75)} Q${f(x + w * 0.02)} ${f(y - h * 0.4)} ${f(x + w * 0.14)} ${f(y - h * 0.15)}`, SD);
}

/** クレーター: 奥の縁と手前の縁を別の開いた線で。 */
export function crater(p: Element, cx: number, cy: number, rx: number, ry: number): void {
  line(p, `M${f(cx - rx)} ${f(cy)} Q${f(cx)} ${f(cy - ry * 1.9)} ${f(cx + rx)} ${f(cy)}`, SP * 0.85);
  line(p, `M${f(cx - rx * 0.82)} ${f(cy + ry * 0.3)} Q${f(cx)} ${f(cy + ry * 1.6)} ${f(cx + rx * 0.86)} ${f(cy + ry * 0.25)}`, SD);
}

/** 道しるべ。板に文字、根元に小石。 */
export function signpost(p: Element, x: number, y: number, text: string, sub?: string): void {
  line(p, `M${x - 0.6} ${y} L${x - 0.4} ${y - 30} M${x + 0.8} ${y} L${x + 0.9} ${y - 30}`);
  solidShape(p, `M${x - 22} ${y - 37} L${x + 20} ${y - 37} L${x + 25} ${y - 32} L${x + 20} ${y - 27} L${x - 22} ${y - 27} Z`);
  label(p, x - 0.5, y - 30.4, text, 4.3);
  if (sub) {
    solidShape(p, `M${x - 14} ${y - 24} L${x + 14} ${y - 24} L${x + 14} ${y - 17.5} L${x - 14} ${y - 17.5} Z`);
    label(p, x, y - 19.4, sub, 3.8);
  }
  el('ellipse', { cx: x, cy: y + 0.5, rx: 6, ry: 1.2, fill: C.shadow, opacity: 0.7 }, p);
}

/** 地面を這うケーブル（たるんだ曲線）。 */
export function cable(p: Element, pts: Array<[number, number]>): void {
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i];
    d += ` Q${f((a[0] + b[0]) / 2)} ${f(Math.max(a[1], b[1]) + 2.2)} ${f(b[0])} ${f(b[1])}`;
  }
  line(p, d, SP * 0.7);
}

/** 足あと（小さな楕円の列）。 */
export function footprints(p: Element, x0: number, y0: number, x1: number, y1: number, n: number): void {
  const g = el('g', { opacity: 0.55 }, p);
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1), side = i % 2 ? 1 : -1;
    el('ellipse', { cx: f(x0 + (x1 - x0) * u), cy: f(y0 + (y1 - y0) * u + side * 1.1), rx: 1.5, ry: 0.55, fill: 'none', stroke: 'currentColor', 'stroke-width': SD }, g);
  }
}
