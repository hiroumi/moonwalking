// パラボラアンテナ: ゆっくり首を振る（鉛直軸まわりの回転を、皿の楕円の幅で表す）。
// ドラッグで回せて、離すと慣性で回り、やがていつもの速さに戻る。クリックすると軽く会釈するように揺れる。
// aim() で特定の向き（例: 地球の方角）へ向けて保持できる。
import { el, f } from '../../lib/ink.ts';
import { spring, clamp } from '../../lib/motion.ts';
import { onDrag } from '../interaction/pointer.ts';
import { SP, SD, line, ellipsePts, poly } from './kit.ts';

export interface Dish {
  update(t: number, dt: number): void;
  /** 向き（ラジアン）。0 = こちら向き、+π/2 = 右（地球のある側）。 */
  readonly angle: number;
  aim(angle: number, hold: number): void;
  /** 給電部（皿の焦点）のシーン座標。 */
  feed(): [number, number];
}

export function createDish(p: SVGGElement, svg: SVGSVGElement, mx: number, my: number, S = 17): Dish {
  const feedBack = el('path', { fill: 'none', stroke: 'currentColor', 'stroke-width': SP * 0.8, 'stroke-linecap': 'round' }, p);
  const yoke = line(p, '', SP);
  const backRibs = line(p, '', SD);
  const rim = el('path', { fill: '#fdfdfc', class: 'pp', stroke: 'currentColor', 'stroke-width': SP, 'stroke-linejoin': 'round' }, p);
  const bowl = line(p, '', SD);
  const ribs = line(p, '', SD);
  const feedFront = el('path', { fill: 'none', stroke: 'currentColor', 'stroke-width': SP * 0.8, 'stroke-linecap': 'round' }, p);
  const horn = el('circle', { r: 1.3, fill: '#fdfdfc', class: 'pp', stroke: 'currentColor', 'stroke-width': SD * 1.4 }, p);
  const hit = el('circle', { cx: mx, cy: my - 12, r: S + 6, fill: 'transparent' }, p);

  let th = 0.4, w = 0.2;
  const W0 = 0.2;
  let mode: 'free' | 'aim' | 'drag' = 'free', target = 0, hold = 0;
  const nod = spring(30, 3);
  let lastF: [number, number] = [mx, my];

  onDrag(hit, svg, {
    start() { mode = 'drag'; w = 0; },
    move(_p, dx) { th += dx * 0.045; w = w * 0.6 + dx * 0.045 * 60 * 0.4; },
    end(moved) { mode = 'free'; if (!moved) { nod.kick(60); w += 1.6; } },
  }, 'パラボラアンテナ（ドラッグで回せます）');

  return {
    get angle() { return th; },
    aim(a, h) { if (mode !== 'drag') { mode = 'aim'; target = a; hold = h; } },
    feed: () => lastF,
    update(_t, dt) {
      if (mode === 'free') { w += (W0 - w) * Math.min(1, 0.5 * dt); th += w * dt; }
      else if (mode === 'aim') {
        let d = target - th; d = Math.atan2(Math.sin(d), Math.cos(d));
        w = clamp(d * 1.2, -0.8, 0.8); th += w * dt;
        if (Math.abs(d) < 0.02 && (hold -= dt) <= 0) { mode = 'free'; w = 0; }
      }
      const n = nod.step(0, dt);
      const s = Math.sin(th), c = Math.cos(th);
      const cx = mx + s * 3, cy = my - 12 + n * 0.05;
      const tilt = -16 + n * 0.25;
      const rx = Math.max(2.2, S * Math.abs(c));
      const rimPts = ellipsePts(cx, cy, rx, S, tilt, 30);
      rim.setAttribute('d', poly(rimPts, true));
      const r = (tilt * Math.PI) / 180;
      const top: [number, number] = [cx + S * Math.sin(-r) * 1, cy - S * Math.cos(r)];
      const bot: [number, number] = [cx - S * Math.sin(-r), cy + S * Math.cos(r)];
      const fp: [number, number] = [cx + s * S * 0.95, cy - S * 0.42 + n * 0.08];
      lastF = fp;
      const feedD = `M${f(top[0])} ${f(top[1])} L${f(fp[0])} ${f(fp[1])} M${f(bot[0])} ${f(bot[1])} L${f(fp[0])} ${f(fp[1])}`;
      const front = c >= 0;
      feedFront.setAttribute('d', front ? feedD : '');
      feedBack.setAttribute('d', front ? '' : feedD);
      horn.setAttribute('cx', f(fp[0])); horn.setAttribute('cy', f(fp[1]));
      horn.setAttribute('opacity', front || rx < 4 ? '1' : '0');
      const bx = cx - s * S * 0.12;
      bowl.setAttribute('d', front ? poly(ellipsePts(bx, cy, rx * 0.5, S * 0.5, tilt, 20), true) : '');
      const rib = (k: number) => ellipsePts(cx, cy, rx, S, tilt, 4, k, k + 0.01)[0];
      const ribIn = (k: number) => ellipsePts(bx, cy, rx * 0.5, S * 0.5, tilt, 4, k, k + 0.01)[0];
      ribs.setAttribute('d', front ? [0.8, 2.4, 3.9, 5.5].map((k) => `M${f(ribIn(k)[0])} ${f(ribIn(k)[1])} L${f(rib(k)[0])} ${f(rib(k)[1])}`).join(' ') : '');
      backRibs.setAttribute('d', front ? '' : [0.8, 2.4, 3.9, 5.5].map((k) => `M${f(cx)} ${f(cy)} L${f(rib(k)[0])} ${f(rib(k)[1])}`).join(' '));
      yoke.setAttribute('d', `M${mx} ${my} L${f(cx - s * 2)} ${f(cy + 2)}`);
    },
  };
}
