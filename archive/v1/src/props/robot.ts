// 小型の作業ロボット: キャタピラの台車、箱の胴、丸い頭に一つ目のランプ、細い腕。
// 2 点のあいだを短く往復し、端で腕を下ろして何かを拾う／置く。クリックすると小さく跳ねて目が光る。
import { el, f, limb, place } from '../../lib/ink.ts';
import { ease, spring } from '../../lib/motion.ts';
import { C } from '../theme/palette.ts';
import { glow } from '../theme/light.ts';
import { onTap } from '../interaction/pointer.ts';
import { SP, SD, line, solidShape, colourShape } from './kit.ts';

export interface Robot { update(t: number, dt: number): void; readonly x: number }

export function createRobot(p: SVGGElement, glowLayer: SVGGElement, glowUrl: string, xa: number, xb: number, gy: number, S = 1): Robot {
  // ロボット自身の座標: 足元 (40, 120)、+x 向き。place() で縮尺 1 のまま置く。
  const g = el('g', {}, p);
  const shadow = el('ellipse', { cx: 40, cy: 120.4, rx: 10, ry: 1.4, fill: C.shadow, opacity: 0.8 }, g);
  const bodyG = el('g', {}, g);
  const arm = limb(bodyG, 2, SP);
  const claw = el('path', { fill: 'none', stroke: 'currentColor', 'stroke-width': SP, 'stroke-linecap': 'round' }, bodyG);
  solidShape(bodyG, 'M32 110 L48 110 L48 98 Q48 96 46 96 L34 96 Q32 96 32 98 Z');
  colourShape(bodyG, 'M34 101 L42 101 L42 106 L34 106 Z', C.rust, SD * 1.4);
  line(bodyG, 'M44 100 L46 100 M44 103 L46 103', SD);
  // 背中のかご
  solidShape(bodyG, 'M27 98 L32 98 L32 106 L28 106 Z', SD * 1.6);
  line(bodyG, 'M28 101 L32 101', SD);
  const headG = el('g', {}, bodyG);
  line(headG, 'M38.5 90 L37 84', SD * 1.4);
  el('circle', { cx: 37, cy: 83.4, r: 0.9, fill: C.lamp, stroke: 'currentColor', 'stroke-width': SD }, headG);
  solidShape(headG, 'M33.5 96 Q33.5 89 40 89 Q46.5 89 46.5 96 Z');
  const eye = el('circle', { cx: 43.6, cy: 93, r: 1.5, fill: C.lamp, stroke: 'currentColor', 'stroke-width': SD }, headG);
  // キャタピラ
  solidShape(g, 'M31 114 Q30 110 33 110 L47 110 Q50 110 49 114 Q48 120 44 120 L36 120 Q32 120 31 114 Z');
  const wheels = [34.5, 40, 45.5].map((x) => { el('circle', { cx: x, cy: 115.4, r: 2.4, fill: 'none', stroke: 'currentColor', 'stroke-width': SD }, g); return el('path', { fill: 'none', stroke: 'currentColor', 'stroke-width': SD }, g); });
  const eyeGlow = glow(glowLayer, glowUrl, 7);

  let x = xa, dir: 1 | -1 = 1, state: 'move' | 'work' = 'move', timer = 0, roll = 0, hopT = -1, flash = 0;
  const armA = spring(18, 5, 30);
  const hit = el('rect', { x: 26, y: 82, width: 26, height: 40, fill: 'transparent' }, g);
  onTap(hit, () => { if (hopT < 0) { hopT = 0; flash = 1; } }, '作業ロボット');
  const SPEED = 9;

  return {
    get x() { return x; },
    update(t, dt) {
      let v = 0;
      if (state === 'move') {
        const target = dir > 0 ? xb : xa, rem = Math.abs(target - x);
        v = Math.min(SPEED, 0.2 + rem * 1.6) * dir;
        x += v * dt;
        if (rem < 0.3) { state = 'work'; timer = 0; }
      } else {
        timer += dt;
        if (timer > 2.4) { state = 'move'; dir = dir > 0 ? -1 : 1; }
      }
      roll += (Math.abs(v) * dt) / 2.4;
      // 腕: 移動中は前に構え、作業中は下ろして拾い、背中のかごへ
      const w = state === 'work' ? timer : -1;
      const down = w < 0 ? 0 : w < 0.7 ? ease(w / 0.7) : w < 1.3 ? 1 : 1 - ease((w - 1.3) / 0.8);
      const a = armA.step(30 + 110 * down - (w > 1.3 && w < 2.1 ? 60 * Math.sin(Math.PI * (w - 1.3) / 0.8) : 0), dt);
      const sh: [number, number] = [45, 101];
      const r1 = (a * Math.PI) / 180;
      const el1: [number, number] = [sh[0] + 7 * Math.sin(r1 * 0.5 + 0.6), sh[1] + 7 * Math.cos(r1 * 0.5 + 0.6)];
      const hand: [number, number] = [el1[0] + 8 * Math.sin(r1 * 0.9), el1[1] + 8 * Math.cos(r1 * 0.9)];
      arm.draw([sh, el1, hand], [0.2, 0.2]);
      claw.setAttribute('d', `M${f(hand[0] - 1.6)} ${f(hand[1] + 1.4)} L${f(hand[0])} ${f(hand[1])} L${f(hand[0] + 1.8)} ${f(hand[1] + 1.2)}`);
      wheels.forEach((n, i) => { const c = [34.5, 40, 45.5][i], r = roll * dir + i; n.setAttribute('d', `M${f(c + 2 * Math.cos(r))} ${f(115.4 + 2 * Math.sin(r))} L${f(c - 2 * Math.cos(r))} ${f(115.4 - 2 * Math.sin(r))}`); });
      // 跳ねる反応（低重力でゆっくり）と目の光
      let hop = 0;
      if (hopT >= 0) { hopT += dt; const u = hopT / 1.1; hop = u < 1 ? 7 * 4 * u * (1 - u) : 0; if (u >= 1) hopT = -1; }
      flash = Math.max(0, flash - dt * 0.6);
      bodyG.setAttribute('transform', `translate(0 ${f(-hop)})`);
      headG.setAttribute('transform', `rotate(${f(-8 * down + (hopT >= 0 ? 10 * Math.sin(hopT * 9) : 0))} 40 95)`);
      shadow.setAttribute('rx', f(10 * (1 - hop / 20)));
      const blink = (t % 4.3) < 0.12 ? 0.2 : 1;
      eye.setAttribute('fill-opacity', f(blink));
      place(g as SVGGElement, x, gy, dir, S);
      const ex = x + dir * (43.6 - 40) * S, ey = gy + ((93 - 120) - hop) * S;
      eyeGlow.setAttribute('cx', f(ex)); eyeGlow.setAttribute('cy', f(ey));
      eyeGlow.setAttribute('opacity', f((0.45 + 0.55 * flash) * blink));
    },
  };
}
