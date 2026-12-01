// 星空を観測する小さな天文台: 丘の上の円筒にドーム。ドームはゆっくり回り（スリットが横へ移る）、
// ときどきスリットが開いて望遠鏡がのぞく。クリックするとスリットが開き、望遠鏡が見上げた先の星がきらりと光る。
import { el, f } from '../../lib/ink.ts';
import { spring } from '../../lib/motion.ts';
import { C } from '../theme/palette.ts';
import { glow } from '../theme/light.ts';
import { onTap } from '../interaction/pointer.ts';
import { SP, SD, line, solidShape } from './kit.ts';
import { createWindow, type LitWindow } from './window.ts';

export interface Observatory {
  update(t: number, dt: number): void; windows: LitWindow[];
  /** v5: 'observe'（ドームが開いて望遠鏡が星を観測）/ 'spin'（ドームがくるりと一回り）/ 'track'（流れ星を追う）。 */
  perform(name: string): boolean;
  readonly busy: boolean;
  onTap: () => void;
  /** 'track' のときに呼ばれる（シーン側で流れ星を流す）。 */
  onTrack?: () => void;
}

export function createObservatory(p: SVGGElement, skyGlow: SVGGElement, glowUrl: string, x: number, gy: number): Observatory {
  const R = 13, base = gy - 11;
  const scope = el('path', { fill: '#fdfdfc', class: 'pp', stroke: 'currentColor', 'stroke-width': SP * 0.9, 'stroke-linejoin': 'round' }, p);
  solidShape(p, `M${x - R} ${gy} L${x - R} ${base} L${x + R} ${base} L${x + R} ${gy} Z`);
  line(p, `M${x - R} ${gy - 4} L${x + R} ${gy - 4}`, SD);
  const windows = [createWindow(p, skyGlow, glowUrl, { kind: 'rect', poolY: gy, x: x - 6, y: gy - 6.5, w: 4.4, h: 4, seed: 11, title: '天文台の窓' })];
  solidShape(p, `M${x - R - 1} ${base} A${R + 1} ${R} 0 0 1 ${x + R + 1} ${base} Z`);
  const slit = el('path', { fill: C.visor, stroke: 'currentColor', 'stroke-width': SD }, p);
  const ribs = line(p, '', SD);
  const star = el('circle', { r: 1.1, fill: C.star, opacity: 0.6, 'pointer-events': 'none' }, skyGlow);
  const starGlow = glow(skyGlow, glowUrl, 7);

  const open = spring(6, 3.2), tilt = spring(5, 3);
  let yaw = 0.2, peek = 0, now = 0, nextPeek = 6, spinT = -1, actUntil = -1, trackT = -1, wide = 0;
  const hit = el('rect', { x: x - R - 2, y: base - R - 4, width: 2 * R + 4, height: gy - base + R + 4, fill: 'transparent' }, p);
  const api: Observatory = {
    windows,
    onTap: () => { peek = now + 6; },
    get busy() { return now < actUntil; },
    perform(name) {
      if (now < actUntil) return false;
      if (name === 'observe') { peek = now + 8; wide = 1; actUntil = now + 8; nextPeek = Math.max(nextPeek, now + 20); return true; }
      if (name === 'spin') { spinT = 0; peek = 0; actUntil = now + 5; return true; }
      if (name === 'track') { peek = now + 9; trackT = 0; wide = 1; actUntil = now + 9; nextPeek = Math.max(nextPeek, now + 20); return true; }
      return false;
    },
    update(t, dt) {
      now = t;
      for (const w of windows) w.update(t, dt);
      if (t > nextPeek) { peek = t + 7; nextPeek = t + 22; }
      const isOpen = t < peek;
      if (t >= peek) wide = 0;
      // くるりと一回り（ゆっくり加速して、ゆっくり止まる）
      if (spinT >= 0) { spinT += dt; const u = Math.min(1, spinT / 4.5); yaw += dt * 2 * Math.PI * (6 * u * (1 - u)) / 4.5; if (u >= 1) spinT = -1; }
      else if (wide && Math.cos(yaw - 0.35) < 0.995) yaw += dt * 1.1 * Math.sign(Math.sin(0.35 - yaw)); // スリットをこちらへ向ける
      else yaw += dt * (isOpen ? 0.02 : 0.12);
      // 流れ星を追う: 1.5 秒で流し、望遠鏡が横へ振れる
      let sweep = 0;
      if (trackT >= 0) { trackT += dt; if (trackT - dt < 1.5 && trackT >= 1.5) api.onTrack?.(); sweep = trackT > 1.5 ? Math.min(1, (trackT - 1.5) / 1.2) : 0; if (trackT > 9) trackT = -1; }
      const o = open.step(isOpen ? 1 + 0.6 * wide : spinT >= 0 ? 0.8 : 0, dt);
      const a = tilt.step(isOpen ? 1 + 0.25 * wide : 0, dt);
      // スリット: ドームの経線に沿った帯。中心の経度 yaw、幅 o
      const s = Math.sin(yaw), cw = Math.max(0.15, Math.cos(yaw));
      const half = (0.9 + 2.6 * o) * cw;
      const sx = x + s * R * 0.6;
      slit.setAttribute('d', o > 0.02 && Math.cos(yaw) > 0
        ? `M${f(sx - half)} ${f(base)} Q${f(sx - half * 0.8)} ${f(base - R * 0.8)} ${f(x + s * 2)} ${f(base - R + 0.4)} Q${f(sx + half * 0.8)} ${f(base - R * 0.8)} ${f(sx + half)} ${f(base)} Z` : '');
      // ドームの経線（ドームの回転とともに横へ流れる）
      let rd = '';
      for (let k = 0; k < 4; k++) {
        const lam = yaw + Math.PI / 4 + (k * Math.PI) / 2;
        if (Math.cos(lam) <= 0.05) continue;
        const sx2 = Math.sin(lam);
        rd += `M${f(x + R * sx2)} ${f(base)} Q${f(x + R * 0.85 * sx2)} ${f(base - R * 0.7)} ${f(x)} ${f(base - R)}`;
      }
      ribs.setAttribute('d', rd);
      // 望遠鏡: スリットから斜め上へ
      const ang = (-35 - 20 * a + 25 * sweep) * Math.PI / 180, L = 4 + 10 * a;
      const bx = sx, by = base - R * 0.45;
      const ex = bx + Math.cos(ang) * L * Math.sign(s || 1), ey = by + Math.sin(ang) * L;
      const nx = -(ey - by) / (L || 1) * 1.6, ny = (ex - bx) / (L || 1) * 1.6;
      scope.setAttribute('d', a > 0.05 ? `M${f(bx + nx)} ${f(by + ny)} L${f(ex + nx * 1.2)} ${f(ey + ny * 1.2)} L${f(ex - nx * 1.2)} ${f(ey - ny * 1.2)} L${f(bx - nx)} ${f(by - ny)} Z` : '');
      // 見上げた先の星
      const tx = bx + (ex - bx) * 9, ty = by + (ey - by) * 9;
      star.setAttribute('cx', f(tx)); star.setAttribute('cy', f(ty)); starGlow.setAttribute('cx', f(tx)); starGlow.setAttribute('cy', f(ty));
      const tw = Math.min(1, a) * (0.6 + 0.4 * Math.sin(t * 5)) * (1 + 0.5 * wide);
      star.setAttribute('opacity', f(0.25 + 0.75 * tw)); starGlow.setAttribute('opacity', f(0.7 * tw));
    },
  };
  onTap(hit, () => api.onTap(), '天文台');
  return api;
}
