// 小物を描くための共通の道具。シーンのペンは「図形のペン × 人物の縮尺」に合わせる（約 0.82）。
import { pen, shape, paint, el } from '../../lib/ink.ts';

/** シーンのペン幅。 */
export const SP = 0.82;
/** 細部（継ぎ目、リブ、ハッチ）。 */
export const SD = 0.45;

export const line = (p: Element, d: string, w = SP): SVGPathElement => { const n = pen(p, w); n.setAttribute('d', d); return n; };
export const solidShape = (p: Element, d: string, w = SP): SVGPathElement => { const n = shape(p, w); n.setAttribute('d', d); return n; };
export const colourShape = (p: Element, d: string, colour: string, w = SP): SVGPathElement => { const n = paint(p, colour, w); n.setAttribute('d', d); return n; };

/** 小さな手書き文字（標識・看板）。 */
export function label(p: Element, x: number, y: number, text: string, size = 5, anchor: 'start' | 'middle' | 'end' = 'middle'): SVGTextElement {
  const t = el('text', { x, y, 'font-size': size, 'text-anchor': anchor, fill: 'currentColor', 'font-family': '"Hiragino Mincho ProN","Yu Mincho",serif', 'letter-spacing': 0.3 }, p);
  t.textContent = text;
  return t;
}

/** 楕円上の点列（回転つき）。ドームやアンテナの皿に使う。 */
export function ellipsePts(cx: number, cy: number, rx: number, ry: number, rotDeg = 0, n = 28, a0 = 0, a1 = Math.PI * 2): Array<[number, number]> {
  const r = (rotDeg * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r);
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = a0 + ((a1 - a0) * i) / n, x = rx * Math.cos(a), y = ry * Math.sin(a);
    return [cx + x * c - y * s, cy + x * s + y * c];
  });
}
export const poly = (pts: Array<[number, number]>, close = false): string =>
  'M' + pts.map((p) => `${p[0].toFixed(2)} ${p[1].toFixed(2)}`).join('L') + (close ? 'Z' : '');
