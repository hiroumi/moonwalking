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
