// 灯りのにじみ（放射グラデーション）。窓・ランプ・ランタンで共有する。
import { el } from '../../lib/ink.ts';
import { C } from './palette.ts';

export function glowFill(defs: SVGDefsElement, id: string, colour: string = C.lamp, peak = 0.6): string {
  const g = el('radialGradient', { id }, defs);
  el('stop', { offset: '0%', 'stop-color': colour, 'stop-opacity': peak }, g);
  el('stop', { offset: '40%', 'stop-color': colour, 'stop-opacity': peak / 3 }, g);
  el('stop', { offset: '100%', 'stop-color': colour, 'stop-opacity': 0 }, g);
  return `url(#${id})`;
}

export const glow = (parent: Element, fill: string, r: number): SVGCircleElement =>
  el('circle', { r, fill, 'pointer-events': 'none' }, parent);

// ---- 地面の光だまり ----
// 明るい月面に黄色をスクリーン合成しても見えないので、地面の光は「乗算」のレイヤーに暖色をにじませて表す。
// シーンが setPoolLayer() で層を登録すると、窓・扉・街灯・ローバーの光だまりはそこへ描かれる（未登録なら fallback へ）。
let poolLayer: Element | null = null;
let poolUrl = '';
export function setPoolLayer(layer: Element, defs: SVGDefsElement): void {
  poolLayer = layer;
  poolUrl = glowFill(defs, 'ground-pool', '#f0c25a', 0.62);
}
export function pool(fallback: Element, fallbackFill: string, attrs: Record<string, string | number>): SVGElement {
  const tag = 'd' in attrs ? 'path' : 'ellipse';
  return el(tag as 'path', { ...attrs, fill: poolLayer ? poolUrl : fallbackFill, 'pointer-events': 'none' }, poolLayer ?? fallback);
}
