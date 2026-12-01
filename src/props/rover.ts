// クラシックカーのような月面ローバー: 丸いフェンダー、ガラスの風防、白いリムの車輪、丸いライト、メッキのバンパー。
// 2 点のあいだをゆっくり短く行き来する（戻りはバックで）。車輪は滑らずに回り、車体は小さく揺れる。
// クリックするとブレーキをかけて止まり、ライトが点く。しばらくすると消えて、また走り出す。
import { el, f } from '../../lib/ink.ts';
import { spring, pendulum, clamp } from '../../lib/motion.ts';
import { C } from '../theme/palette.ts';
import { glow } from '../theme/light.ts';
import { onTap } from '../interaction/pointer.ts';
import { SP, SD, line, solidShape, colourShape } from './kit.ts';

export interface Rover { update(t: number, dt: number): void; readonly x: number; readonly parked: boolean }

const WR = 6.6;
const WHEELS = [-19, 19];

export function createRover(p: SVGGElement, glowLayer: SVGGElement, defs: SVGDefsElement, glowUrl: string, xa: number, xb: number, gy: number): Rover {
  const g = el('g', {}, p);
  el('ellipse', { cx: 0, cy: 0.6, rx: 34, ry: 2, fill: C.shadow, opacity: 0.75 }, g);
  const body = el('g', {}, g);
  // 後ろのアンテナ（振り子で揺れる）
  const whip = line(body, '', SD * 1.4);
  const whipTip = el('circle', { r: 1.1, fill: C.lamp, stroke: 'currentColor', 'stroke-width': SD }, body);
  // 風防（ガラス）と座席、ハンドル
  el('path', { d: 'M-12 -20 Q-10 -33 3 -33 Q13 -33 15 -21 Z', fill: C.glass, 'fill-opacity': 0.2, stroke: 'currentColor', 'stroke-width': SP }, body);
  line(body, 'M-7 -20 L-7 -27 Q-7 -29 -4 -29 M7 -24 L10 -28', SD * 1.4);
  el('path', { d: 'M-9 -29 Q-8 -31 -5 -31.6', fill: 'none', stroke: C.paper, 'stroke-width': 0.7, 'stroke-linecap': 'round' }, body);
  // 車体: 長いボンネット、丸いトランク（錆色）
  colourShape(body, 'M-35 -11 Q-37 -19 -29 -20.5 L-12 -21 Q-3 -22.6 15 -21.4 L28 -19.6 Q37 -18 37 -11 L36 -7.5 L-34 -7.5 Z', C.rust);
  // フェンダーのふくらみ
  for (const wx of WHEELS) colourShape(body, `M${wx - 10} -9 Q${wx - 9} -18.5 ${wx} -18.5 Q${wx + 9} -18.5 ${wx + 10} -9 Z`, C.rust);
  line(body, 'M-27 -15.6 L30 -15 M-1 -20.8 L-1 -9', SD);
  // メッキのバンパーと丸いライト
  solidShape(body, 'M35 -10.5 L39 -10.5 Q40 -9 39 -7.5 L35 -7.5 Z', SD * 1.4);
  solidShape(body, 'M-34 -10.5 L-38 -10.5 Q-39 -9 -38 -7.5 L-34 -7.5 Z', SD * 1.4);
  const head = el('circle', { cx: 34.2, cy: -15.6, r: 2.3, fill: '#fdfdfc', class: 'pp', stroke: 'currentColor', 'stroke-width': SP * 0.9 }, body);
  const tail = el('circle', { cx: -34.6, cy: -15, r: 1.3, fill: C.rust, stroke: 'currentColor', 'stroke-width': SD }, body);
  // 車輪: 白いリムとスポーク
  const spokes = WHEELS.map((wx) => {
    el('circle', { cx: wx, cy: -WR, r: WR, fill: '#fdfdfc', class: 'pp', stroke: 'currentColor', 'stroke-width': SP }, g);
    el('circle', { cx: wx, cy: -WR, r: WR * 0.62, fill: 'none', stroke: 'currentColor', 'stroke-width': SP * 0.9 }, g);
    el('circle', { cx: wx, cy: -WR, r: 0.9, fill: 'currentColor' }, g);
    return line(g, '', SD);
  });

  // ヘッドライトの光（グローレイヤー）: 前方に広がる帯
  const lg = el('linearGradient', { id: 'rover-beam', x1: 0, y1: 0, x2: 1, y2: 0 }, defs);
  el('stop', { offset: '0%', 'stop-color': C.lamp, 'stop-opacity': 0.6 }, lg);
  el('stop', { offset: '100%', 'stop-color': C.lamp, 'stop-opacity': 0 }, lg);
  const cone = el('path', { fill: 'url(#rover-beam)', opacity: 0, 'pointer-events': 'none' }, glowLayer);
  const hGlow = glow(glowLayer, glowUrl, 9);

  let x = xa, v = 0, goal = xb, wait = 3, roll = 0, lights = 0, stopUntil = -1, now = 0;
  const bounce = spring(40, 5), whipP = pendulum(14, 1.2);
  const hit = el('rect', { x: -40, y: -36, width: 80, height: 38, fill: 'transparent' }, g);
  onTap(hit, () => { stopUntil = now + 5.5; }, '月面ローバー（クリックで停車してライト点灯）');

  return {
    get x() { return x; },
    get parked() { return Math.abs(v) < 0.05; },
    update(t, dt) {
      now = t;
      const stopped = t < stopUntil;
      let want = 0;
      if (!stopped) {
        if (wait > 0) { wait -= dt; }
        else {
          const rem = goal - x;
          // ゆっくり加速し、残りの距離に応じて減速する
          want = clamp(rem * 0.5, -7, 7);
          if (Math.abs(rem) < 0.15 && Math.abs(v) < 0.2) { goal = goal === xb ? xa : xb; wait = 6 + Math.random() * 4; want = 0; }
        }
      }
      const prevV = v;
      v += (want - v) * Math.min(1, dt * (stopped ? 2.2 : 0.8));
      x += v * dt;
      const acc = (v - prevV) / Math.max(dt, 1e-3);
      roll += (v * dt) / WR;
      lights += ((stopped ? 1 : 0) - lights) * Math.min(1, dt * 3);

      const bump = Math.abs(v) > 0.1 ? 0.35 * Math.sin(x * 1.3) + 0.2 * Math.sin(x * 2.9) : 0;
      const b = bounce.step(bump - acc * 0.04, dt);
      const pitch = clamp(-acc * 0.25, -2, 2);
      body.setAttribute('transform', `translate(0 ${f(b)}) rotate(${f(pitch)} 0 -8)`);
      const wa = whipP.step(-acc * 0.12, dt);
      const wb: [number, number] = [-28, -20], wtip: [number, number] = [wb[0] + Math.sin(wa) * 18, wb[1] - Math.cos(wa) * 18];
      whip.setAttribute('d', `M${wb[0]} ${wb[1]} Q${f(wb[0] + Math.sin(wa) * 6)} ${f(wb[1] - 9)} ${f(wtip[0])} ${f(wtip[1])}`);
      whipTip.setAttribute('cx', f(wtip[0])); whipTip.setAttribute('cy', f(wtip[1]));
      spokes.forEach((s, i) => {
        const cx = WHEELS[i];
        s.setAttribute('d', [0, 1, 2].map((k) => { const a = roll + (k * Math.PI) / 3; return `M${f(cx + Math.cos(a) * WR * 0.6)} ${f(-WR + Math.sin(a) * WR * 0.6)} L${f(cx - Math.cos(a) * WR * 0.6)} ${f(-WR - Math.sin(a) * WR * 0.6)}`; }).join(' '));
      });
      head.setAttribute('fill', lights > 0.05 ? C.lamp : '#fdfdfc');
      head.classList.toggle('pp', lights <= 0.05);
      tail.setAttribute('fill-opacity', f(0.6 + 0.4 * lights));
      g.setAttribute('transform', `translate(${f(x)} ${gy})`);
      const hx = x + 34.2, hy = gy - 15.6 + b;
      cone.setAttribute('d', `M${f(hx)} ${f(hy - 1.5)} L${f(hx + 70)} ${f(hy - 6)} L${f(hx + 70)} ${f(hy + 14)} L${f(hx)} ${f(hy + 1.5)} Z`);
      cone.setAttribute('opacity', f(lights * 0.9));
      hGlow.setAttribute('cx', f(hx)); hGlow.setAttribute('cy', f(hy));
      hGlow.setAttribute('opacity', f(lights));
    },
  };
}
