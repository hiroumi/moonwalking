// 小型の作業ロボット: キャタピラの台車、箱の胴、丸い頭に一つ目のランプ、細い腕。
// 仕事（plan）があれば、その手順どおりに動く（工房の戸口で荷物を受け取り、ローバーまで運んで載せる…）。
// 仕事がないときは戸口のあたりで小さくうろうろして、腕で何かをいじっている。
// クリックすると小さく跳ねて目が光る。
import { el, f, limb } from '../../lib/ink.ts';
import { ease, spring, seeded } from '../../lib/motion.ts';
import { C } from '../theme/palette.ts';
import { glow } from '../theme/light.ts';
import { onTap } from '../interaction/pointer.ts';
import { merge } from '../interaction/actions.ts';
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
  /** v5: 'hop'（跳ねて目が光る）/ 'spin'（その場で回転）/ 'dance'（ダンス）/ 'antenna'（アンテナを伸ばす）。 */
  perform(name: string): boolean;
  readonly busy: boolean;
  onTap: () => void;
  /** 何か（UFO など）を追いかける。target が null を返したら追うのをやめて、もとの場所へ戻る。 */
  chase(target: () => number | null): void;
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
  const antL = line(headG, 'M38.5 90 L37 84', SD * 1.4);
  const antRings = line(headG, '', SD);
  const antTip = el('circle', { cx: 37, cy: 83.4, r: 0.9, fill: C.lamp, stroke: 'currentColor', 'stroke-width': SD }, headG);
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
  let actName = '', actT = -1, chaseFn: (() => number | null) | null = null, homeX = 0;
  const LEN: Record<string, number> = { hop: 1.2, spin: 2.4, dance: 5.6, antenna: 5.2 };
  const tipGlow = glow(glowLayer, glowUrl, 6);
  const api0 = {
    onTap: () => { if (hopT < 0) { hopT = 0; flash = 1; } },
    get busy() { return actT >= 0; },
    perform(name: string): boolean {
      if (actT >= 0 || !(name in LEN)) return false;
      if (name === 'hop') { if (hopT >= 0) return false; hopT = 0; flash = 1; }
      actName = name; actT = 0;
      return true;
    },
    chase(fn: () => number | null) { if (!chaseFn) homeX = x; chaseFn = fn; },
  };
  onTap(hit, () => api0.onTap(), '作業ロボット');
  const SPEED = 9;
  let now = 0;

  const api: Robot = merge(api0, {
    get x() { return x; },
    get idle() { return steps.length === 0; },
    plan(s: RobotStep[]) { steps = s.slice(); workT = -1; },
    carry(on: boolean) { holding = on; },
    update(t: number, dt: number) {
      now = t;
      // 仕事がなければ、ときどき戸口のあたりで小さな用事をこしらえる
      if (!steps.length && t > idleNext) {
        steps = [{ to: rnd(xa, xb) }, { work: rnd(1.8, 3) }];
        idleNext = t + rnd(5, 10);
      }
      let v = 0;
      // v5: アクションの最中は手順を止めて、その場で
      if (actT >= 0) { actT += dt; if (actT > LEN[actName]) actT = -1; }
      const acting = actT >= 0;
      // 追いかける: 目標の x へ急いで、見失ったら元の場所へ戻る
      let chasing = false;
      if (chaseFn && !acting) {
        const tx0 = chaseFn();
        const tx = tx0 === null ? homeX : Math.max(150, Math.min(560, tx0));
        if (tx0 === null && Math.abs(homeX - x) < 0.5) chaseFn = null;
        else {
          chasing = true;
          const d = tx - x;
          if (Math.abs(d) > 0.5) { dir = d > 0 ? 1 : -1; v = Math.sign(d) * Math.min(SPEED * 2.2, 0.3 + Math.abs(d) * 1.2); x += v * dt; }
        }
      }
      const cur = acting || chasing ? undefined : steps[0];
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
      const e = actT;
      const is = (n: string) => acting && actName === n;
      // ダンス: 弾むリズム、首を左右に、腕を上下に、その場で小さく左右へ
      let bob = 0, tilt = 0, shuffle = 0, armUp = 0;
      if (is('dance')) {
        const k = Math.min(1, e / 0.4, (LEN.dance - e) / 0.4);
        bob = k * 2.2 * Math.abs(Math.sin(e * Math.PI * 2.4));
        tilt = k * 14 * Math.sin(e * Math.PI * 1.2);
        shuffle = k * 3 * Math.sin(e * Math.PI * 1.2);
        armUp = k * (0.5 + 0.5 * Math.sin(e * Math.PI * 2.4));
        if (Math.floor(e * 2.4) !== Math.floor((e - dt) * 2.4)) flash = Math.max(flash, 0.6);
      }
      // 回転: その場でくるりと 2 回（紙人形のように幅が縮んで裏返る）
      const spinA = is('spin') ? 2 * Math.PI * 2 * (1 - Math.cos((Math.PI * e) / LEN.spin)) / 2 : 0;
      // アンテナ: すうっと伸びて、先の灯りが点滅し、また縮む
      const ext = is('antenna') ? Math.min(1, e / 1.2, (LEN.antenna - e) / 1.0) : 0;
      const antLen = 6 + 22 * Math.max(0, ext);
      antL.setAttribute('d', `M38.5 90 L${f(38.5 - antLen * 0.25)} ${f(90 - antLen)}`);
      let rings = '';
      for (let i = 1; i <= 3 && ext > 0.05; i++) { const yy = 90 - antLen * (i / 4), xx = 38.5 - antLen * 0.25 * (i / 4); rings += `M${f(xx - 0.9)} ${f(yy)} L${f(xx + 0.9)} ${f(yy)}`; }
      antRings.setAttribute('d', rings);
      const tipX = 38.5 - antLen * 0.25, tipY = 90 - antLen - 0.6;
      antTip.setAttribute('cx', f(tipX)); antTip.setAttribute('cy', f(tipY));
      const tipOn = ext > 0.6 ? (Math.floor(e * 4) % 2 ? 1 : 0.2) : 0.85;
      antTip.setAttribute('fill-opacity', f(tipOn));
      bodyG.setAttribute('transform', `translate(0 ${f(-hop - bob)})`);
      headG.setAttribute('transform', `rotate(${f(-8 * down + tilt + (hopT >= 0 ? 10 * Math.sin(hopT * 9) : 0) + (holding ? 3 * Math.sin(now * 3) : 0))} 40 95)`);
      if (armUp > 0) { const hy = 101 - 14 * armUp; arm.draw([sh, [sh[0] + 5, (sh[1] + hy) / 2 - 2], [sh[0] + 7, hy]], [0.2, 0.2]); claw.setAttribute('d', `M${f(sh[0] + 5.4)} ${f(hy - 1)} L${f(sh[0] + 7)} ${f(hy - 2.4)} L${f(sh[0] + 8.6)} ${f(hy - 1)}`); }
      shadow.setAttribute('rx', f(10 * (1 - (hop + bob) / 20)));
      const blink = (t % 4.3) < 0.12 ? 0.2 : 1;
      eye.setAttribute('fill-opacity', f(blink));
      const sx = Math.cos(spinA);
      const vis = Math.sign(sx || 1) * Math.max(0.08, Math.abs(sx));
      g.setAttribute('transform', `translate(${f(x + shuffle * S)} ${f(gy)}) scale(${f(dir * vis * S)} ${f(S)}) translate(-40 -120)`);
      const tg = [x + shuffle * S + dir * vis * (tipX - 40) * S, gy + (tipY - 120 - hop - bob) * S];
      tipGlow.setAttribute('cx', f(tg[0])); tipGlow.setAttribute('cy', f(tg[1])); tipGlow.setAttribute('opacity', f(ext > 0.6 ? tipOn : 0));
      const ex = x + shuffle * S + dir * vis * (43.6 - 40) * S, ey = gy + ((93 - 120) - hop - bob) * S;
      eyeGlow.setAttribute('cx', f(ex)); eyeGlow.setAttribute('cy', f(ey));
      eyeGlow.setAttribute('opacity', f((0.45 + 0.55 * flash) * blink * (sx > 0 ? 1 : 0.15)));
    },
  });
  return api;
}
