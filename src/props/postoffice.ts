// 地球からの手紙を受信する月面郵便局: 丸屋根の小さな局舎、丸窓、看板、錆色の郵便ポスト、屋根のパラボラ。
// ときどき（またはポスト・局舎をクリックすると）アンテナが地球を向き、光る封筒が空を渡ってくる。
// 届くと窓が明るくなり、ポストの旗が上がる。
import { el, f } from '../../lib/ink.ts';
import { seeded, ease, spring } from '../../lib/motion.ts';
import { C } from '../theme/palette.ts';
import { glow } from '../theme/light.ts';
import { onTap } from '../interaction/pointer.ts';
import { merge } from '../interaction/actions.ts';
import { SP, SD, line, solidShape, colourShape, label } from './kit.ts';
import { createWindow, type LitWindow } from './window.ts';
import { createDish, type Dish } from './dish.ts';
import { ladder, gauge, pipe, bolts, slideDoor, stairs, clockFace, patch, streak, dent, type Door } from './details.ts';

export interface PostOffice {
  update(t: number, dt: number): void; windows: LitWindow[]; dish: Dish; door: Door;
  /** 手紙を受信する（受信中なら false）。 */
  receive(): boolean;
  readonly receiving: boolean;
  /** クリックされたときの動作（v5: シーン側がアクションを選ぶ）。 */
  onTap: () => void;
}

export function createPostOffice(p: SVGGElement, air: SVGGElement, glowLayer: SVGGElement, glowUrl: string, svg: SVGSVGElement, x0: number, gy: number, earth: [number, number]): PostOffice {
  const W = 66, x1 = x0 + W, eave = gy - 32;
  // 屋根のマスト（アンテナ台）
  const mx = x0 + 22;
  line(p, `M${mx - 2.5} ${eave - 4} L${mx - 1} ${eave - 30} M${mx + 2.5} ${eave - 4} L${mx + 1} ${eave - 30} M${mx - 2.2} ${eave - 10} L${mx + 1.8} ${eave - 17} L${mx - 1.6} ${eave - 24}`, SP * 0.8);
  const dishG = el('g', {}, p);
  // 局舎: 弓なりの屋根
  solidShape(p, `M${x0} ${gy} L${x0} ${eave} Q${x0 + W / 2} ${eave - 11} ${x1} ${eave} L${x1} ${gy} Z`);
  line(p, `M${x0 - 3} ${eave + 0.6} Q${x0 + W / 2} ${eave - 10.6} ${x1 + 3} ${eave + 0.6}`, SP * 1.1);
  line(p, `M${x0} ${gy - 4} L${x1} ${gy - 4}`, SD);
  // 看板
  solidShape(p, `M${x0 + 12} ${eave - 2} L${x1 - 10} ${eave - 2} L${x1 - 10} ${eave + 6} L${x0 + 12} ${eave + 6} Z`);
  label(p, x0 + 12 + (W - 22) / 2, eave + 4.1, '月面郵便局', 5);
  // 屋根と看板だけを「郵便局」の当たり判定に（窓や扉のクリックを邪魔しない）
  const hit = el('rect', { x: x0, y: eave - 12, width: W, height: 19, fill: 'transparent' }, p);
  // 引き戸、配管、ハシゴ、計器、ボルト
  const dx = x0 + 42;
  const door = slideDoor(p, glowLayer, glowUrl, dx - 6, gy - 22, dx + 6, gy);
  pipe(p, [[x0 + 4, eave + 1], [x0 + 4, gy - 7], [x0 - 4, gy - 7]], 2);
  ladder(p, x1 + 2.6, eave - 1, gy - 0.5, 3.8);
  const g1 = gauge(p, dx + 11, gy - 15, 2.1, 3);
  line(p, `M${dx + 9.4} ${gy - 9} L${dx + 12.6} ${gy - 9} M${dx + 9.4} ${gy - 7} L${dx + 12.6} ${gy - 7}`, SD);
  bolts(p, x0 + 3, gy - 2, x1 - 3, gy - 2, 10, 0.42);
  line(p, `M${x0 + 25} ${gy - 13} L${x0 + 31} ${gy - 13}`, SP * 1.2);
  line(p, `M${mx} ${eave - 4} Q${mx + 6} ${eave + 2} ${x0 + 4} ${eave + 1}`, SD);
  const windows = [
    createWindow(p, glowLayer, glowUrl, { kind: 'round', poolY: gy, x: x0 + 15, y: gy - 17, r: 5.4, seed: 7, title: '郵便局の丸窓' }),
  ];
  // 郵便ポスト（錆色）と旗
  const px = x1 + 9;
  colourShape(p, `M${px - 4} ${gy} L${px - 4} ${gy - 13} Q${px - 4} ${gy - 18} ${px} ${gy - 18} Q${px + 4} ${gy - 18} ${px + 4} ${gy - 13} L${px + 4} ${gy} Z`, C.rust);
  line(p, `M${px - 2.4} ${gy - 12} L${px + 2.4} ${gy - 12}`, SP);
  line(p, `M${px - 4} ${gy - 4} L${px + 4} ${gy - 4}`, SD);
  const flagG = el('g', {}, p);
  line(flagG, `M${px + 4} ${gy - 9} L${px + 4} ${gy - 17}`, SP * 0.8);
  colourShape(flagG, `M${px + 4} ${gy - 17} L${px + 9} ${gy - 16} L${px + 4} ${gy - 14} Z`, C.lamp, SD * 1.4);
  // 時計塔: 屋根の右に小さな塔、丸い時計、とんがり屋根の先に受信ランプ
  const tx = x0 + 49;
  solidShape(p, `M${tx - 5} ${eave - 3} L${tx - 5} ${eave - 21} L${tx + 5} ${eave - 21} L${tx + 5} ${eave - 3} Z`);
  solidShape(p, `M${tx - 6.5} ${eave - 21} L${tx} ${eave - 30} L${tx + 6.5} ${eave - 21} Z`);
  line(p, `M${tx - 3} ${eave - 23} L${tx - 1.4} ${eave - 25.6} M${tx - 5} ${eave - 7} L${tx + 5} ${eave - 7}`, SD);
  const clock = clockFace(p, tx, eave - 14, 3.6);
  const rx = tx;
  line(p, `M${rx} ${eave - 30} L${rx} ${eave - 32.5}`, SD * 1.4);
  const rLamp = el('circle', { cx: rx, cy: eave - 33.6, r: 1.3, fill: C.lamp, stroke: 'currentColor', 'stroke-width': SD }, p);
  const rGlow = glow(glowLayer, glowUrl, 8);
  rGlow.setAttribute('cx', f(rx)); rGlow.setAttribute('cy', f(eave - 33.6));
  // 外階段と屋上の手すり（アンテナの点検用）
  stairs(p, x0 - 19, gy, x0 - 1, eave + 1, 7);
  const ry = (x: number) => { const u = (x - x0) / W; return eave - 22 * u * (1 - u); };
  let rail = `M${x0 + 1} ${f(ry(x0 + 1) - 5)} L${x0 + 15} ${f(ry(x0 + 15) - 5)}`;
  for (const x of [x0 + 1, x0 + 8, x0 + 15]) rail += ` M${x} ${f(ry(x))} L${x} ${f(ry(x) - 5)}`;
  line(p, rail, SD);
  // 年月の跡: 継ぎあて、錆の筋、へこみ
  patch(p, x0 + 57, gy - 25, 7, 5, -4);
  patch(p, x0 + 24, gy - 8, 5, 4, 3);
  streak(p, x0 + 29, eave + 6.5, 6); streak(p, x0 + 47, eave + 6.5, 4); streak(p, x0 + 4, gy - 6, 4);
  dent(p, x0 + 62, gy - 9);

  const dish = createDish(dishG, svg, mx, eave - 30, 14);

  // 空を渡る封筒（シーンの上空レイヤー、インクフィルタあり）
  const env = el('g', { opacity: 0, 'pointer-events': 'none' }, air);
  const envGlow = glow(glowLayer, glowUrl, 9);
  el('rect', { x: -3, y: -2, width: 6, height: 4, fill: '#fdfdfc', class: 'pp', stroke: 'currentColor', 'stroke-width': SD * 1.3 }, env);
  line(env, 'M-3 -2 L0 0.4 L3 -2', SD);
  const sparks = Array.from({ length: 7 }, () => el('circle', { r: 0.6, fill: C.star, opacity: 0, 'pointer-events': 'none' }, air));

  const rnd = seeded(17);
  let next = 9, phase: 'idle' | 'turn' | 'fly' | 'arrived' = 'idle', pt0 = 0, now = 0;
  const flag = spring(16, 3.5, 88);
  let flagUp = 0;
  const receive = (): boolean => { if (phase !== 'idle') return false; phase = 'turn'; pt0 = now; dish.aim(Math.PI / 2, 8); return true; };
  const api = { onTap: () => { receive(); } };
  onTap(flagG, () => api.onTap());
  onTap(hit, () => api.onTap(), '月面郵便局');

  const along = (u: number): [number, number] => {
    const a = earth, b = dish.feed(), c: [number, number] = [(a[0] + b[0]) / 2, Math.min(a[1], b[1]) - 30];
    const v = 1 - u;
    return [v * v * a[0] + 2 * v * u * c[0] + u * u * b[0], v * v * a[1] + 2 * v * u * c[1] + u * u * b[1]];
  };

  return merge(api, {
    windows, dish, receive, door,
    get receiving() { return phase !== 'idle'; },
    update(t: number, dt: number) {
      now = t;
      dish.update(t, dt);
      for (const w of windows) w.update(t, dt);
      door.update(t, dt);
      g1.update(t);
      clock.update(t);
      if (phase === 'idle' && t > next) receive();
      let lamp = 0.35 + 0.15 * Math.sin(t * 0.9);
      if (phase === 'turn') { lamp = 0.6 + 0.4 * Math.sin(t * 8); if (t - pt0 > 2.6) { phase = 'fly'; pt0 = t; } }
      if (phase === 'fly') {
        lamp = 0.7 + 0.3 * Math.sin(t * 8);
        const u = Math.min(1, (t - pt0) / 6.5), e = ease(u);
        const q = along(e);
        env.setAttribute('opacity', f(Math.min(1, u * 5, (1 - u) * 12 + 0.2)));
        env.setAttribute('transform', `translate(${f(q[0])} ${f(q[1])}) rotate(${f(8 * Math.sin(t * 2))}) scale(${f(0.7 + 0.5 * u)})`);
        envGlow.setAttribute('cx', f(q[0])); envGlow.setAttribute('cy', f(q[1])); envGlow.setAttribute('opacity', '0.8');
        sparks.forEach((s, i) => { const k = along(Math.max(0, e - 0.025 * (i + 1))); s.setAttribute('cx', f(k[0])); s.setAttribute('cy', f(k[1])); s.setAttribute('opacity', f((1 - i / 7) * 0.7 * Math.min(1, u * 4))); });
        if (u >= 1) { phase = 'arrived'; pt0 = t; flagUp = 1; windows.forEach((w) => w.flash()); }
      } else {
        env.setAttribute('opacity', '0'); envGlow.setAttribute('opacity', '0');
        sparks.forEach((s) => s.setAttribute('opacity', '0'));
      }
      if (phase === 'arrived') { lamp = 1; if (t - pt0 > 7) { phase = 'idle'; flagUp = 0; next = t + rnd(24, 38); } }
      // 旗: ふだんは横に倒れていて、手紙が届くと立つ
      const fa = flag.step(flagUp ? 0 : 88, dt);
      flagG.setAttribute('transform', `rotate(${f(fa)} ${px + 4} ${gy - 9})`);
      rLamp.setAttribute('fill-opacity', f(lamp));
      rGlow.setAttribute('opacity', f(lamp * 0.8));
    },
  });
}
