// あたたかい灯りの窓。クリックで点灯／消灯が切り替わり、点いている間はほんのわずかに揺らぐ。
import { el, f } from '../../lib/ink.ts';
import { wobble, clamp } from '../../lib/motion.ts';
import { C } from '../theme/palette.ts';
import { glow, pool as groundPool } from '../theme/light.ts';
import { onTap } from '../interaction/pointer.ts';
import { SP, SD, line } from './kit.ts';

export interface WindowSpec {
  kind: 'round' | 'rect';
  x: number; y: number;
  /** round: 半径 / rect: 幅・高さ */
  r?: number; w?: number; h?: number;
  on?: boolean;
  seed?: number;
  title?: string;
  /** 窓の光が落ちる地面の y（指定すると足もとに淡い光だまりができる）。 */
  poolY?: number;
}

export interface LitWindow { update(t: number, dt: number): void; toggle(): void; flash(): void; readonly on: boolean }

export function createWindow(parent: Element, glowLayer: Element, glowUrl: string, s: WindowSpec): LitWindow {
  const geom = s.kind === 'round'
    ? (fill: string, extra = {}) => el('circle', { cx: s.x, cy: s.y, r: s.r ?? 4, fill, ...extra }, parent)
    : (fill: string, extra = {}) => el('rect', { x: s.x - (s.w ?? 8) / 2, y: s.y - (s.h ?? 8) / 2, width: s.w ?? 8, height: s.h ?? 8, rx: 1.4, fill, ...extra }, parent);
  const pane = geom(C.visor, { stroke: 'currentColor', 'stroke-width': SP });
  const lit = geom(C.lamp, { 'pointer-events': 'none' });
  if (s.kind === 'round') {
    el('circle', { cx: s.x, cy: s.y, r: (s.r ?? 4) + 1.3, fill: 'none', stroke: 'currentColor', 'stroke-width': SD, 'pointer-events': 'none' }, parent);
  } else {
    const w = s.w ?? 8, h = s.h ?? 8;
    line(parent, `M${s.x} ${s.y - h / 2} L${s.x} ${s.y + h / 2} M${s.x - w / 2} ${s.y} L${s.x + w / 2} ${s.y}`, SD).setAttribute('pointer-events', 'none');
  }
  const size = s.kind === 'round' ? (s.r ?? 4) : Math.max(s.w ?? 8, s.h ?? 8) / 2;
  const g = glow(glowLayer, glowUrl, size * 4.2);
  g.setAttribute('cx', f(s.x)); g.setAttribute('cy', f(s.y));
  const pool = s.poolY !== undefined ? groundPool(glowLayer, glowUrl, { cx: f(s.x + 2), cy: f(s.poolY + 3), rx: f(size * 4 + 8), ry: f(3 + size * 0.35) }) : null;
  // 小さな窓でも押しやすいように透明な当たり判定を重ねる
  const hit = el('circle', { cx: s.x, cy: s.y, r: Math.max(6, size + 3), fill: 'transparent' }, parent);

  let on = s.on ?? true, level = on ? 1 : 0, boost = 0;
  const seed = s.seed ?? 1;
  const api: LitWindow = {
    get on() { return on; },
    toggle() { on = !on; },
    flash() { boost = 1; },
    update(t, dt) {
      level += ((on ? 1 : 0) - level) * Math.min(1, dt * 3.2);
      boost = Math.max(0, boost - dt * 0.5);
      const flick = 1 + 0.05 * wobble(t * 0.5 + seed * 7.3, 1.3);
      const v = clamp(level * flick + boost * 0.6, 0, 1.4);
      lit.setAttribute('opacity', f(clamp(v, 0, 1)));
      g.setAttribute('opacity', f(clamp(v * 0.85, 0, 1)));
      pool?.setAttribute('opacity', f(clamp(v * 0.75, 0, 1)));
    },
  };
  onTap(hit, () => api.toggle(), s.title ?? '窓の灯り');
  onTap(pane, () => api.toggle());
  return api;
}
