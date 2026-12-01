// 建物の描き込み用の部品: 配管、ハシゴ、ボルト、計器、タンク、太陽電池板、街灯、電線、木箱。
// 線はすべてシーンのペン（SP / SD）で、塗りは紙か少ない差し色だけ。
import { el, f, limb } from '../../lib/ink.ts';
import { wobble } from '../../lib/motion.ts';
import { C } from '../theme/palette.ts';
import { glow, pool as groundPool } from '../theme/light.ts';
import { SP, SD, line, solidShape, colourShape } from './kit.ts';

type V = [number, number];

/** ボルトの列。 */
export function bolts(p: Element, x0: number, y0: number, x1: number, y1: number, n: number, r = 0.5): void {
  for (let i = 0; i < n; i++) { const u = n === 1 ? 0.5 : i / (n - 1); el('circle', { cx: f(x0 + (x1 - x0) * u), cy: f(y0 + (y1 - y0) * u), r, fill: 'currentColor' }, p); }
}

/** 配管: 開いた二本線の管（limb）を直角に曲げ、継ぎ目にフランジ。 */
export function pipe(p: Element, pts: V[], w = 2.4): void {
  for (let i = 1; i < pts.length; i++) limb(p, w, SP * 0.75).draw([pts[i - 1], pts[i]], [0, 0]);
  for (let i = 0; i < pts.length; i++) {
    const [x, y] = pts[i];
    const horiz = i > 0 ? Math.abs(pts[i][1] - pts[i - 1][1]) < 0.01 : Math.abs(pts[1][1] - pts[0][1]) < 0.01;
    solidShape(p, horiz ? `M${f(x - 0.7)} ${f(y - w * 0.75)} L${f(x + 0.7)} ${f(y - w * 0.75)} L${f(x + 0.7)} ${f(y + w * 0.75)} L${f(x - 0.7)} ${f(y + w * 0.75)}Z`
      : `M${f(x - w * 0.75)} ${f(y - 0.7)} L${f(x + w * 0.75)} ${f(y - 0.7)} L${f(x + w * 0.75)} ${f(y + 0.7)} L${f(x - w * 0.75)} ${f(y + 0.7)}Z`, SD);
  }
}

/** ハシゴ。 */
export function ladder(p: Element, x: number, yTop: number, yBot: number, w = 4.6): void {
  let d = `M${f(x - w / 2)} ${f(yTop)} L${f(x - w / 2)} ${f(yBot)} M${f(x + w / 2)} ${f(yTop)} L${f(x + w / 2)} ${f(yBot)}`;
  for (let y = yTop + 2.4; y < yBot; y += 3.2) d += ` M${f(x - w / 2)} ${f(y)} L${f(x + w / 2)} ${f(y)}`;
  line(p, d, SD * 1.3);
  line(p, `M${f(x - w / 2)} ${f(yTop)} Q${f(x - w / 2)} ${f(yTop - 3)} ${f(x)} ${f(yTop - 3)} Q${f(x + w / 2)} ${f(yTop - 3)} ${f(x + w / 2)} ${f(yTop)}`, SD * 1.3);
}

/** 丸い計器。針がゆっくり揺れる。 */
export function gauge(p: Element, x: number, y: number, r = 2.6, seed = 1): { update(t: number): void } {
  el('circle', { cx: x, cy: y, r, fill: '#fdfdfc', class: 'pp', stroke: 'currentColor', 'stroke-width': SD * 1.4 }, p);
  let ticks = '';
  for (let i = 0; i <= 4; i++) { const a = -Math.PI * (5 / 6) + (i * Math.PI * (2 / 3)) / 4; const c = Math.cos(a), s = Math.sin(a); ticks += `M${f(x + c * r * 0.62)} ${f(y + s * r * 0.62)} L${f(x + c * r * 0.85)} ${f(y + s * r * 0.85)}`; }
  line(p, ticks, SD * 0.6);
  const needle = line(p, '', SD * 1.1);
  return {
    update(t) {
      const a = -Math.PI / 2 + 0.7 * wobble(t * 0.4 + seed * 5, 1) + 0.15 * Math.sin(t * 7 + seed);
      needle.setAttribute('d', `M${x} ${y} L${f(x + Math.cos(a) * r * 0.8)} ${f(y + Math.sin(a) * r * 0.8)}`);
    },
  };
}

/** 縦型のタンク（帯つき）。 */
export function tank(p: Element, x: number, gy: number, w: number, h: number, band: string = C.rust): void {
  solidShape(p, `M${f(x - w / 2)} ${gy} L${f(x - w / 2)} ${f(gy - h + w / 2)} Q${f(x - w / 2)} ${f(gy - h)} ${x} ${f(gy - h)} Q${f(x + w / 2)} ${f(gy - h)} ${f(x + w / 2)} ${f(gy - h + w / 2)} L${f(x + w / 2)} ${gy} Z`);
  colourShape(p, `M${f(x - w / 2)} ${f(gy - h * 0.42)} L${f(x + w / 2)} ${f(gy - h * 0.42)} L${f(x + w / 2)} ${f(gy - h * 0.32)} L${f(x - w / 2)} ${f(gy - h * 0.32)} Z`, band, SD);
  line(p, `M${f(x - w * 0.25)} ${f(gy - h + w * 0.3)} L${f(x - w * 0.25)} ${f(gy - h * 0.55)}`, SD).setAttribute('opacity', '0.6');
  line(p, `M${x} ${f(gy - h)} L${x} ${f(gy - h - 2)} M${f(x - 1.2)} ${f(gy - h - 2)} L${f(x + 1.2)} ${f(gy - h - 2)}`, SD * 1.2);
}

/** 傾いた太陽電池板（脚つき）。 */
export function solarPanel(p: Element, x: number, gy: number, w = 18, h = 9): void {
  line(p, `M${x} ${gy} L${x} ${gy - 7} M${x - 3} ${gy} L${x} ${gy - 4} L${x + 3} ${gy}`, SP * 0.8);
  const x0 = x - w / 2, y0 = gy - 7;
  solidShape(p, `M${f(x0)} ${f(y0)} L${f(x0 + w)} ${f(y0 - 3)} L${f(x0 + w - 2)} ${f(y0 - 3 - h)} L${f(x0 - 2)} ${f(y0 - h)} Z`);
  let d = '';
  for (let i = 1; i < 4; i++) { const u = i / 4; d += `M${f(x0 + w * u)} ${f(y0 - 3 * u)} L${f(x0 + w * u - 2)} ${f(y0 - 3 * u - h)}`; }
  d += `M${f(x0 - 1)} ${f(y0 - h / 2)} L${f(x0 + w - 1)} ${f(y0 - 3 - h / 2)}`;
  line(p, d, SD * 0.8);
}

/** 小道の街灯。灯りはかすかに揺らぐ。 */
export function lampPost(p: Element, glowLayer: Element, glowUrl: string, x: number, gy: number, h = 18, seed = 1): { update(t: number): void } {
  line(p, `M${x} ${gy} L${x} ${f(gy - h)} Q${x} ${f(gy - h - 3)} ${f(x + 3)} ${f(gy - h - 3)}`, SP * 0.8);
  line(p, `M${f(x - 1.6)} ${gy} L${f(x + 1.6)} ${gy}`, SP);
  solidShape(p, `M${f(x + 1.4)} ${f(gy - h - 3)} L${f(x + 4.6)} ${f(gy - h - 3)} L${f(x + 5.2)} ${f(gy - h - 1)} L${f(x + 0.8)} ${f(gy - h - 1)} Z`, SD * 1.4);
  const bulb = el('circle', { cx: x + 3, cy: gy - h - 0.4, r: 0.9, fill: C.lamp }, p);
  const g = glow(glowLayer, glowUrl, 9); g.setAttribute('cx', f(x + 3)); g.setAttribute('cy', f(gy - h + 1));
  // 足もとを淡く照らす光だまり
  const pool = groundPool(glowLayer, glowUrl, { cx: f(x + 3), cy: f(gy + 0.6), rx: f(h * 1.3), ry: f(h * 0.22) });
  return {
    update(t) { const k = 0.82 + 0.1 * wobble(t * 0.6 + seed * 3, 1.4); g.setAttribute('opacity', f(k)); pool.setAttribute('opacity', f(k * 0.8)); bulb.setAttribute('opacity', f(0.75 + 0.25 * k)); },
  };
}

/** 電柱と、たるんだ電線。 */
export function wires(p: Element, posts: Array<[number, number, number]>): void {
  for (const [x, gy, h] of posts) line(p, `M${x} ${gy} L${x} ${gy - h} M${x - 2.4} ${gy - h + 1.5} L${x + 2.4} ${gy - h + 1.5}`, SP * 0.75);
  let d = '';
  for (let i = 1; i < posts.length; i++) {
    const a = posts[i - 1], b = posts[i];
    for (const off of [-2, 2]) {
      const ax = a[0] + off, ay = a[1] - a[2] + 1.5, bx = b[0] + off, by = b[1] - b[2] + 1.5;
      d += `M${f(ax)} ${f(ay)} Q${f((ax + bx) / 2)} ${f(Math.max(ay, by) + 5)} ${f(bx)} ${f(by)}`;
    }
  }
  line(p, d, SD * 0.8);
}

/** 木箱（または荷物）。 */
export function crate(p: Element, x: number, gy: number, w: number, h: number, colour = '#d8c7a6'): void {
  colourShape(p, `M${f(x - w / 2)} ${gy} L${f(x - w / 2)} ${f(gy - h)} L${f(x + w / 2)} ${f(gy - h)} L${f(x + w / 2)} ${gy} Z`, colour);
  line(p, `M${f(x - w / 2)} ${f(gy - h)} L${f(x + w / 2)} ${gy} M${f(x - w / 2)} ${f(gy - h / 2)} L${f(x + w / 2)} ${f(gy - h / 2)}`, SD);
}

/** 引き戸: 開くと中のあたたかい灯りが見える。open()/close() で、ゆっくり開け閉めする。 */
export interface Door { update(t: number, dt: number): void; open(): void; close(): void; readonly opened: number }
export function slideDoor(p: Element, glowLayer: Element, glowUrl: string, x0: number, y0: number, x1: number, y1: number, rounded = true): Door {
  const w = x1 - x0, h = y1 - y0, r = rounded ? Math.min(w / 2, 4) : 0.8;
  const clip = `door-${Math.round(x0 * 10)}-${Math.round(y0 * 10)}`;
  const cp = el('clipPath', { id: clip }, p);
  el('rect', { x: x0, y: y0, width: w, height: h, rx: r }, cp);
  const g = el('g', { 'clip-path': `url(#${clip})` }, p);
  el('rect', { x: x0, y: y0, width: w, height: h, fill: C.lamp, opacity: 0.9 }, g);
  line(g, `M${f(x0 + w * 0.3)} ${f(y1)} L${f(x0 + w * 0.3)} ${f(y1 - h * 0.4)} M${f(x0 + w * 0.7)} ${f(y1 - h * 0.7)} L${f(x0 + w * 0.95)} ${f(y1 - h * 0.7)}`, SD);
  const panel = el('g', {}, g);
  solidShape(panel, `M${x0} ${y0} L${x1} ${y0} L${x1} ${y1} L${x0} ${y1} Z`, SD);
  line(panel, `M${f(x0 + w * 0.78)} ${f(y0 + h * 0.5)} L${f(x0 + w * 0.78)} ${f(y0 + h * 0.62)}`, SD * 1.4);
  el('rect', { x: x0, y: y0, width: w, height: h, rx: r, fill: 'none', stroke: 'currentColor', 'stroke-width': SP }, p);
  const gl = glow(glowLayer, glowUrl, Math.max(w, h) * 1.4);
  gl.setAttribute('cx', f(x0 + w / 2)); gl.setAttribute('cy', f(y0 + h * 0.6));
  // 開いた扉から地面へこぼれる光
  const spill = groundPool(glowLayer, glowUrl, { d: `M${f(x0)} ${f(y1)} L${f(x1)} ${f(y1)} L${f(x1 + w * 1.6)} ${f(y1 + 9)} L${f(x0 - w * 1.6)} ${f(y1 + 9)} Z`, opacity: 0 });
  let target = 0, k = 0;
  return {
    get opened() { return k; },
    open() { target = 1; },
    close() { target = 0; },
    update(_t, dt) {
      k += Math.max(-dt / 1.4, Math.min(dt / 1.4, target - k));
      const e = k * k * (3 - 2 * k);
      panel.setAttribute('transform', `translate(${f(w * 0.92 * e)} 0)`);
      gl.setAttribute('opacity', f(e * 0.9));
      spill.setAttribute('opacity', f(e * 0.9));
    },
  };
}

/** 建物の足もとの影: やわらかな接地の影と、右へ寝る細いハッチングの影（光は左上から）。地面の層に描く。 */
export function groundShadow(p: Element, x0: number, x1: number, gy: number, reach: number): void {
  el('ellipse', { cx: f((x0 + x1) / 2 + 2), cy: f(gy + 0.8), rx: f((x1 - x0) / 2 + 3), ry: 2.2, fill: C.shadow, opacity: 0.55 }, p);
  let d = '';
  for (let i = 0; i < 6; i++) { const y = gy - 0.4 + i * 0.9, L = reach * (1 - i * 0.14); d += `M${f(x1 - 4)} ${f(y)} l${f(L)} ${f(0.4)}`; }
  line(p, d, SD * 0.65).setAttribute('opacity', '0.45');
}

// ---- 年月を経た感じ（つぎはぎ、錆の筋、へこみ）と、個性を出す部品 ----

/** 鋲で留めた継ぎあての板（少し傾けて）。 */
export function patch(p: Element, x: number, y: number, w: number, h: number, rot = 0): void {
  const g = el('g', { transform: `rotate(${rot} ${x} ${y})` }, p);
  solidShape(g, `M${f(x - w / 2)} ${f(y - h / 2)} L${f(x + w / 2)} ${f(y - h / 2)} L${f(x + w / 2)} ${f(y + h / 2)} L${f(x - w / 2)} ${f(y + h / 2)} Z`, SD * 1.1);
  for (const [dx, dy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) el('circle', { cx: f(x + dx * (w / 2 - 0.9)), cy: f(y + dy * (h / 2 - 0.9)), r: 0.32, fill: 'currentColor' }, g);
}

/** 錆の筋（ボルトや継ぎ目から下へ垂れる細い線）。 */
export function streak(p: Element, x: number, y: number, len: number): void {
  el('path', { d: `M${f(x)} ${f(y)} q0.4 ${f(len * 0.5)} ${f(-0.2)} ${f(len)}`, fill: 'none', stroke: C.rust, 'stroke-width': 0.55, 'stroke-linecap': 'round', opacity: 0.55 }, p);
}

/** 小さなへこみ（短い弧）。 */
export function dent(p: Element, x: number, y: number, r = 1.4): void {
  line(p, `M${f(x - r)} ${f(y)} q${f(r)} ${f(r * 0.7)} ${f(2 * r)} 0`, SD * 0.7).setAttribute('opacity', '0.6');
}

/** 丸い時計。針はゆっくり進む（長針が 10 分でひと回り）。 */
export function clockFace(p: Element, x: number, y: number, r: number): { update(t: number): void } {
  el('circle', { cx: x, cy: y, r, fill: '#fdfdfc', class: 'pp', stroke: 'currentColor', 'stroke-width': SD * 1.4 }, p);
  let d = '';
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, k = i % 3 === 0 ? 0.66 : 0.78; d += `M${f(x + Math.cos(a) * r * k)} ${f(y + Math.sin(a) * r * k)} L${f(x + Math.cos(a) * r * 0.88)} ${f(y + Math.sin(a) * r * 0.88)}`; }
  line(p, d, SD * 0.55);
  const hands = line(p, '', SD * 1.2);
  el('circle', { cx: x, cy: y, r: 0.35, fill: 'currentColor' }, p);
  return {
    update(t) {
      const m = -Math.PI / 2 + (t / 600) * Math.PI * 2 + 1.1, h = -Math.PI / 2 + (t / 7200) * Math.PI * 2 + 3.6;
      hands.setAttribute('d', `M${x} ${y} L${f(x + Math.cos(m) * r * 0.78)} ${f(y + Math.sin(m) * r * 0.78)} M${x} ${y} L${f(x + Math.cos(h) * r * 0.5)} ${f(y + Math.sin(h) * r * 0.5)}`);
    },
  };
}

/** 魚の骨のような小さなアンテナ（八木アンテナ）。 */
export function yagi(p: Element, x: number, y: number, len: number, w = 3): void {
  let d = `M${x} ${y} L${x} ${f(y - len)} M${f(x - w * 0.4)} ${f(y - len)} L${f(x + len * 0.55)} ${f(y - len)}`;
  for (let i = 0; i < 4; i++) { const xx = x + i * len * 0.15; const ww = w * (1 - i * 0.18); d += ` M${f(xx)} ${f(y - len - ww / 2)} L${f(xx)} ${f(y - len + ww / 2)}`; }
  line(p, d, SD * 1.1);
}

/** 外階段（斜めの段と手すり、踊り場）。 */
export function stairs(p: Element, xBot: number, gy: number, xTop: number, yTop: number, steps: number): void {
  let d = '', rail = '';
  for (let i = 0; i < steps; i++) {
    const u0 = i / steps, u1 = (i + 1) / steps;
    const x0 = xBot + (xTop - xBot) * u0, y0 = gy + (yTop - gy) * u0, x1 = xBot + (xTop - xBot) * u1, y1 = gy + (yTop - gy) * u1;
    d += `M${f(x0)} ${f(y0)} L${f(x0)} ${f(y1)} L${f(x1)} ${f(y1)}`;
  }
  line(p, d, SD * 1.2);
  line(p, `M${f(xBot + 1.5)} ${f(gy + 0.5)} L${f(xTop + 1.5)} ${f(yTop + 0.5)}`, SD);
  rail = `M${f(xBot)} ${f(gy - 6)} L${f(xTop)} ${f(yTop - 6)}`;
  for (let i = 0; i <= steps; i += 2) { const u = i / steps; const x = xBot + (xTop - xBot) * u, y = gy + (yTop - gy) * u; rail += ` M${f(x)} ${f(y)} L${f(x)} ${f(y - 6)}`; }
  line(p, rail, SD * 0.9);
}

/** ゆっくり回る歯車（看板などに）。 */
export function gear(p: Element, x: number, y: number, r: number, teeth = 8): { update(t: number): void } {
  const g = el('g', {}, p);
  let d = '';
  for (let i = 0; i < teeth * 2; i++) {
    const a = (i / (teeth * 2)) * Math.PI * 2, rr = i % 2 ? r * 0.78 : r;
    const a2 = ((i + 1) / (teeth * 2)) * Math.PI * 2;
    d += `${i ? 'L' : 'M'}${f(Math.cos(a) * rr)} ${f(Math.sin(a) * rr)} L${f(Math.cos(a2) * rr)} ${f(Math.sin(a2) * rr)}`;
  }
  solidShape(g, d + 'Z', SD * 1.1);
  el('circle', { cx: 0, cy: 0, r: r * 0.32, fill: 'none', stroke: 'currentColor', 'stroke-width': SD }, g);
  return { update(t) { g.setAttribute('transform', `translate(${x} ${y}) rotate(${f(t * 12)})`); } };
}
