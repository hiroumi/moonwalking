// 小型の作業ロボット: キャタピラの台車、箱の胴、丸い頭に一つ目のランプ、細い腕。
// 仕事（plan）があれば、その手順どおりに動く（工房の戸口で荷物を受け取り、ローバーまで運んで載せる…）。
// 仕事がないときは戸口のあたりで小さくうろうろして、腕で何かをいじっている。
// クリックすると小さく跳ねて目が光る。
import { el, f, limb, place } from '../../lib/ink.ts';
import { ease, spring, seeded } from '../../lib/motion.ts';
import { C } from '../theme/palette.ts';
import { glow } from '../theme/light.ts';
import { onTap } from '../interaction/pointer.ts';
import { SP, SD, line, solidShape, colourShape } from './kit.ts';

export interface RobotStep { to?: number; work?: number; then?: () => void }
export interface Robot {
  update(t: number, dt: number): void;
  readonly x: number;
  readonly idle: boolean;
  /** 手順を与える。前の手順は捨てる。 */
  plan(steps: RobotStep[]): void;
  /** 荷物を抱えているか（見た目）。 */
  carry(on: boolean): void;
}

export function createRobot(p: SVGGElement, glowLayer: SVGGElement, glowUrl: string, xa: number, xb: number, gy: number, S = 1): Robot {
  const g = el('g', {}, p);
  const shadow = el('ellipse', { cx: 40, cy: 120.4, rx: 10, ry: 1.4, fill: C.shadow, opacity: 0.8 }, g);
  const bodyG = el('g', {}, g);
  const arm = limb(bodyG, 2, SP);
  const claw = el('path', { fill: 'none', stroke: 'currentColor', 'stroke-width': SP, 'stroke-linecap': 'round' }, bodyG);
  solidShape(bodyG, 'M32 110 L48 110 L48 98 Q48 96 46 96 L34 96 Q32 96 32 98 Z');
  colourShape(bodyG, 'M34 101 L42 101 L42 106 L34 106 Z', C.rust, SD * 1.4);
  line(bodyG, 'M44 100 L46 100 M44 103 L46 103', SD);
  el('circle', { cx: 33.6, cy: 108.4, r: 0.45, fill: 'currentColor' }, bodyG);
  el('circle', { cx: 46.4, cy: 108.4, r: 0.45, fill: 'currentColor' }, bodyG);
  solidShape(bodyG, 'M27 98 L32 98 L32 106 L28 106 Z', SD * 1.6);
  line(bodyG, 'M28 101 L32 101', SD);
  const headG = el('g', {}, bodyG);
  line(headG, 'M38.5 90 L37 84', SD * 1.4);
  el('circle', { cx: 37, cy: 83.4, r: 0.9, fill: C.lamp, stroke: 'currentColor', 'stroke-width': SD }, headG);
  solidShape(headG, 'M33.5 96 Q33.5 89 40 89 Q46.5 89 46.5 96 Z');
  const eye = el('circle', { cx: 43.6, cy: 93, r: 1.5, fill: C.lamp, stroke: 'currentColor', 'stroke-width': SD }, headG);
  // 抱える荷物（小さな包み、ひもつき）
  const parcel = el('g', { opacity: 0 }, bodyG);
  colourShape(parcel, 'M-4 -3.4 L4 -3.4 L4 3 L-4 3 Z', '#e2d3b4', SD * 1.6);
  line(parcel, 'M0 -3.4 L0 3 M-4 -0.2 L4 -0.2', SD);
  solidShape(g, 'M31 114 Q30 110 33 110 L47 110 Q50 110 49 114 Q48 120 44 120 L36 120 Q32 120 31 114 Z');
  const WX = [34.5, 40, 45.5];
  const wheels = WX.map((x) => { el('circle', { cx: x, cy: 115.4, r: 2.4, fill: 'none', stroke: 'currentColor', 'stroke-width': SD }, g); return el('path', { fill: 'none', stroke: 'currentColor', 'stroke-width': SD }, g); });
  const eyeGlow = glow(glowLayer, glowUrl, 7);

  const rnd = seeded(77);
  let x = (xa + xb) / 2, dir: 1 | -1 = 1, roll = 0, hopT = -1, flash = 0, holding = false;
  let steps: RobotStep[] = [], workT = -1, workLen = 0, idleNext = 2;
  const armA = spring(18, 5, 30);
  const hit = el('rect', { x: 26, y: 82, width: 26, height: 40, fill: 'transparent' }, g);
  onTap(hit, () => { if (hopT < 0) { hopT = 0; flash = 1; } }, '作業ロボット');
  const SPEED = 9;
  let now = 0;

  const api: Robot = {
    get x() { return x; },
    get idle() { return steps.length === 0; },
    plan(s) { steps = s.slice(); workT = -1; },
    carry(on) { holding = on; },
    update(t, dt) {
      now = t;
      // 仕事がなければ、ときどき戸口のあたりで小さな用事をこしらえる
      if (!steps.length && t > idleNext) {
        steps = [{ to: rnd(xa, xb) }, { work: rnd(1.8, 3) }];
        idleNext = t + rnd(5, 10);
      }
      let v = 0;
      const cur = steps[0];
      if (cur) {
        if (cur.to !== undefined && Math.abs(cur.to - x) > 0.3) {
          const d = cur.to - x;
          dir = d > 0 ? 1 : -1;
          v = Math.sign(d) * Math.min(SPEED, 0.3 + Math.abs(d) * 1.5);
          x += v * dt;
        } else if (cur.work !== undefined && workT < 0) { workT = 0; workLen = cur.work; }
        else if (cur.work !== undefined) {
          workT += dt;
          if (workT >= workLen) { workT = -1; steps.shift(); cur.then?.(); }
        } else { steps.shift(); cur.then?.(); }
      }
      roll += (Math.abs(v) * dt) / 2.4;
      // 腕: 移動中は前に構え（荷物があれば胸の前で抱え）、作業中は下ろして、また上げる
      const w = workT >= 0 ? workT / Math.max(0.1, workLen) : -1;
      const down = w < 0 ? 0 : w < 0.4 ? ease(w / 0.4) : w < 0.6 ? 1 : 1 - ease((w - 0.6) / 0.4);
      const a = armA.step((holding ? 70 : 30) + (110 - (holding ? 40 : 0)) * down, dt);
      const sh: [number, number] = [45, 101];
      const r1 = (a * Math.PI) / 180;
      const el1: [number, number] = [sh[0] + 7 * Math.sin(r1 * 0.5 + 0.6), sh[1] + 7 * Math.cos(r1 * 0.5 + 0.6)];
      const hand: [number, number] = [el1[0] + 8 * Math.sin(r1 * 0.9), el1[1] + 8 * Math.cos(r1 * 0.9)];
      arm.draw([sh, el1, hand], [0.2, 0.2]);
      claw.setAttribute('d', `M${f(hand[0] - 1.6)} ${f(hand[1] + 1.4)} L${f(hand[0])} ${f(hand[1])} L${f(hand[0] + 1.8)} ${f(hand[1] + 1.2)}`);
      parcel.setAttribute('opacity', holding ? '1' : '0');
      parcel.setAttribute('transform', `translate(${f(hand[0] + 1)} ${f(hand[1] - 2.4)})`);
      wheels.forEach((n, i) => { const c = WX[i], r = roll * dir + i; n.setAttribute('d', `M${f(c + 2 * Math.cos(r))} ${f(115.4 + 2 * Math.sin(r))} L${f(c - 2 * Math.cos(r))} ${f(115.4 - 2 * Math.sin(r))}`); });
      let hop = 0;
      if (hopT >= 0) { hopT += dt; const u = hopT / 1.1; hop = u < 1 ? 7 * 4 * u * (1 - u) : 0; if (u >= 1) hopT = -1; }
      flash = Math.max(0, flash - dt * 0.6);
      bodyG.setAttribute('transform', `translate(0 ${f(-hop)})`);
      headG.setAttribute('transform', `rotate(${f(-8 * down + (hopT >= 0 ? 10 * Math.sin(hopT * 9) : 0) + (holding ? 3 * Math.sin(now * 3) : 0))} 40 95)`);
      shadow.setAttribute('rx', f(10 * (1 - hop / 20)));
      const blink = (t % 4.3) < 0.12 ? 0.2 : 1;
      eye.setAttribute('fill-opacity', f(blink));
      place(g as SVGGElement, x, gy, dir, S);
      const ex = x + dir * (43.6 - 40) * S, ey = gy + ((93 - 120) - hop) * S;
      eyeGlow.setAttribute('cx', f(ex)); eyeGlow.setAttribute('cy', f(ey));
      eyeGlow.setAttribute('opacity', f((0.45 + 0.55 * flash) * blink));
    },
  };
  return api;
}
