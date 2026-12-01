// 月面の発射場（中景の右）: クラシックな宇宙ロケットが、ときどき打ち上がり、またときどき帰ってきて着陸する。
// ロケットはオリジナルの意匠: 弾丸形の胴、後ろへ流れる 3 枚のフィン（着陸脚を兼ねる）、丸窓、鋲留めの継ぎ目、
// アイボリーの機体に錆色の帯と鼻先。発射台には格子の整備塔、渡り腕、管制小屋、着陸の目印の輪、足もとのランプ。
//   打ち上げ: 秒読み（ランプが速く点滅し、白い蒸気）→ 渡り腕が離れて点火（炎と、低重力でゆっくり広がる煙）
//             → まっすぐゆっくり加速しながら昇り、点々と煙の跡を残して空の上へ
//   着陸:     空の上から尾を下にして降りてくる。炎で減速しながら、地面が近づくと砂ぼこり。
//             接地すると低重力で小さく弾んで止まり、炎が消え、渡り腕が戻る
// どちらもまれ（空の出来事の順番係が呼ぶ）。発射台かロケットをクリックしても始められる。
import { el, f } from '../../lib/ink.ts';
import { seeded, ease, spring, clamp } from '../../lib/motion.ts';
import { C } from '../theme/palette.ts';
import { glow, pool as groundPool } from '../theme/light.ts';
import { onTap } from '../interaction/pointer.ts';
import { SP, SD, line, solidShape, colourShape, label } from './kit.ts';
import { bolts, patch, streak } from './details.ts';

export interface LaunchPad { update(t: number, dt: number): void; start(): boolean; readonly busy: boolean; readonly docked: boolean; /** 段階が変わったとき（v5: 周りの住人が空を見上げる）。 */ onPhase?: (phase: string) => void }

type Phase = 'docked' | 'count' | 'ignite' | 'ascent' | 'away' | 'descent' | 'settle';
const COUNT = 10, IGNITE = 2.6, ASCENT = 36, DESCENT = 32, RISE = 420, S = 0.92;

export function createLaunchPad(p: SVGGElement, glowLayer: SVGGElement, glowUrl: string, x: number, gy: number): LaunchPad {
  const rnd = seeded(303);
  const g = el('g', {}, p);

  // --- 発射台
  el('ellipse', { cx: x + 4, cy: gy + 1.4, rx: 44, ry: 4, fill: C.shadow, opacity: 0.5 }, g);
  solidShape(g, `M${x - 30} ${gy} L${x - 26} ${gy - 5} L${x + 26} ${gy - 5} L${x + 30} ${gy} Z`);
  line(g, `M${x - 26} ${gy - 2.6} L${x + 26} ${gy - 2.6}`, SD);
  bolts(g, x - 24, gy - 3.8, x + 24, gy - 3.8, 9, 0.4);
  // 着陸の目印（台の上の楕円の輪）
  el('ellipse', { cx: x, cy: gy - 5, rx: 15, ry: 1.6, fill: 'none', stroke: C.rust, 'stroke-width': 0.7, 'stroke-dasharray': '2 1.4' }, g);
  // 台の縁のランプ
  const padLamps = [-22, -8, 8, 22].map((dx) => el('circle', { cx: x + dx, cy: gy - 5.6, r: 0.7, fill: C.lamp, stroke: 'currentColor', 'stroke-width': SD * 0.8 }, g));

  // --- 整備塔（左）と渡り腕
  const tx = x - 21, tTop = gy - 66;
  let lat = `M${tx - 4} ${gy - 5} L${tx - 3} ${tTop} M${tx + 4} ${gy - 5} L${tx + 3} ${tTop}`;
  for (let y = gy - 5, i = 0; y > tTop + 4; y -= 6, i++) lat += ` M${tx - 3.8} ${y} L${tx + 3.6} ${y - 6} M${tx - 3.8} ${y} L${tx + 3.8} ${y}`;
  line(g, lat, SD * 1.3);
  solidShape(g, `M${tx - 6} ${tTop} L${tx + 6} ${tTop} L${tx + 6} ${tTop - 4} L${tx - 6} ${tTop - 4} Z`, SD * 1.2);
  line(g, `M${tx} ${tTop - 4} L${tx} ${tTop - 12}`, SD * 1.2);
  const beacon = el('circle', { cx: tx, cy: tTop - 12.8, r: 1.1, fill: C.lamp, stroke: 'currentColor', 'stroke-width': SD }, g);
  const beaconGlow = glow(glowLayer, glowUrl, 7); beaconGlow.setAttribute('cx', f(tx)); beaconGlow.setAttribute('cy', f(tTop - 12.8));
  const armG = el('g', {}, g);
  solidShape(armG, `M0 -1.4 L16 -1.4 L16 1.4 L0 1.4 Z`, SD * 1.1);
  line(armG, 'M2 -1.4 L4 1.4 L6 -1.4 L8 1.4 L10 -1.4 L12 1.4 L14 -1.4', SD * 0.6);
  const armY = gy - 46;
  // 給電ケーブル（塔から地面へ）
  line(g, `M${tx + 4} ${gy - 20} Q${tx + 10} ${gy - 8} ${tx + 14} ${gy - 5}`, SD);

  // --- 管制小屋（右）
  const hx = x + 34;
  solidShape(g, `M${hx} ${gy} L${hx} ${gy - 11} Q${hx + 9} ${gy - 17} ${hx + 18} ${gy - 11} L${hx + 18} ${gy} Z`);
  const hWin = el('rect', { x: hx + 4, y: gy - 9, width: 10, height: 3.6, rx: 1, fill: C.lamp, stroke: 'currentColor', 'stroke-width': SD * 1.2 }, g);
  line(g, `M${hx + 9} ${gy - 9} L${hx + 9} ${gy - 5.4} M${hx + 16} ${gy - 14} L${hx + 16} ${gy - 21} M${hx + 14} ${gy - 19} L${hx + 18} ${gy - 19}`, SD);
  label(g, hx + 9, gy - 1.4, '発射場', 2.6);
  const hGlow = glow(glowLayer, glowUrl, 12); hGlow.setAttribute('cx', f(hx + 9)); hGlow.setAttribute('cy', f(gy - 7));
  groundPool(glowLayer, glowUrl, { cx: f(hx + 9), cy: f(gy + 2.5), rx: 16, ry: 2.6 });
  patch(g, hx + 4, gy - 3, 3.4, 2.6, 6);

  // --- 煙と砂ぼこり（ロケットより奥）
  const smoke = Array.from({ length: 26 }, () => ({ n: el('circle', { r: 1, fill: '#fdfdfc', class: 'pp', stroke: 'currentColor', 'stroke-width': SD * 0.7, opacity: 0, 'pointer-events': 'none' }, g), t0: -99, x: 0, y: 0, vx: 0, vy: 0, life: 6, r0: 1, r1: 6 }));
  const puff = (px: number, py: number, vx: number, vy: number, life: number, r0: number, r1: number) => {
    const s = smoke.reduce((a, b) => (a.t0 < b.t0 ? a : b));
    Object.assign(s, { t0: now, x: px, y: py, vx, vy, life, r0, r1 });
  };

  // --- ロケット（自分の座標: フィンの先が地面 (0,0)、上が -y）
  const rocket = el('g', {}, g);
  const flame = el('path', { fill: C.lamp, stroke: 'currentColor', 'stroke-width': SD, opacity: 0 }, rocket);
  const flameCore = el('path', { fill: '#fdf3d0', opacity: 0 }, rocket);
  // 奥のフィン（正面向き、細く）
  colourShape(rocket, 'M-1.2 -22 L1.2 -22 L1.6 -2 L0 1 L-1.6 -2 Z', C.rust, SD * 1.2);
  // 胴体
  solidShape(rocket, 'M-5.4 -10 C-7.6 -18 -8.4 -28 -8 -36 C-7.4 -48 -4.2 -58 0 -67 C4.2 -58 7.4 -48 8 -36 C8.4 -28 7.6 -18 5.4 -10 Z', SP * 1.05);
  // 錆色の鼻先と帯
  colourShape(rocket, 'M-2.6 -60 C-1.6 -63 -0.8 -65 0 -67 C0.8 -65 1.6 -63 2.6 -60 Q0 -59 -2.6 -60 Z', C.rust, SD * 1.2);
  colourShape(rocket, 'M-7.9 -40 Q0 -38 7.9 -40 L8 -36 Q0 -34 -8 -36 Z', C.rust, SD * 1.2);
  colourShape(rocket, 'M-6.6 -16.5 Q0 -15 6.6 -16.5 L6.1 -13.6 Q0 -12.2 -6.1 -13.6 Z', C.rust, SD * 1.2);
  // 継ぎ目と鋲、丸窓、ハッチ
  line(rocket, 'M-7.6 -28 Q0 -26.4 7.6 -28 M-5.6 -52 Q0 -50.6 5.6 -52', SD * 0.8);
  bolts(rocket, -6.4, -27.4, 6.4, -27.4, 7, 0.32);
  const port = el('circle', { cx: 0, cy: -47, r: 2.6, fill: C.lamp, stroke: 'currentColor', 'stroke-width': SP * 0.9 }, rocket);
  el('circle', { cx: 0, cy: -47, r: 3.4, fill: 'none', stroke: 'currentColor', 'stroke-width': SD * 0.8 }, rocket);
  solidShape(rocket, 'M-2.4 -18.6 L-2.4 -24.6 Q0 -26.4 2.4 -24.6 L2.4 -18.6 Z', SD * 1.1);
  line(rocket, 'M1.3 -21.6 L1.9 -21.6', SD * 1.3);
  streak(rocket, -3.5, -27, 5); streak(rocket, 4.2, -38, 3);
  el('path', { d: 'M-5.6 -44 Q-5 -52 -2.8 -57', fill: 'none', stroke: C.paper, 'stroke-width': 0.8, 'stroke-linecap': 'round', opacity: 0.9 }, rocket);
  // 噴射口
  solidShape(rocket, 'M-3.2 -10 L-4.2 -5.4 L4.2 -5.4 L3.2 -10 Z', SD * 1.2);
  // 左右のフィン（後ろへ流れて地面に届く＝着陸脚）
  colourShape(rocket, 'M-6 -25 Q-9 -16 -16 -5 L-16.6 0 L-13 0 L-6.4 -9.6 Z', C.rust, SD * 1.2);
  colourShape(rocket, 'M6 -25 Q9 -16 16 -5 L16.6 0 L13 0 L6.4 -9.6 Z', C.rust, SD * 1.2);
  line(rocket, 'M-16.6 0 L-12.6 0 M16.6 0 L12.6 0', SP);
  // 先端の小さなアンテナ
  line(rocket, 'M0 -67 L0 -71', SD);
  const portGlow = glow(glowLayer, glowUrl, 6);
  const flameGlow = glow(glowLayer, glowUrl, 22);
  const flamePool = groundPool(glowLayer, glowUrl, { cx: f(x), cy: f(gy - 3), rx: 40, ry: 5, opacity: 0 });
  const hit = el('rect', { x: -18, y: -72, width: 36, height: 74, fill: 'transparent' }, rocket);
  const padHit = el('rect', { x: x - 30, y: gy - 6, width: 84, height: 8, fill: 'transparent' }, g);

  let phase: Phase = 'docked', pt = 0, now = 0, lastPuff = 0;
  const bounce = spring(30, 3.2);
  const set = (ph: Phase) => { phase = ph; pt = now; api.onPhase?.(ph); };
  const api: LaunchPad = {
    onPhase: undefined,
    get busy() { return phase !== 'docked' && phase !== 'away'; },
    get docked() { return phase === 'docked'; },
    start() {
      if (phase === 'docked') { set('count'); return true; }
      if (phase === 'away') { set('descent'); return true; }
      return false;
    },
    update(t, dt) {
      now = t;
      const e = t - pt;
      let h = 0, flameK = 0, armOut = 0, vis = 1;
      const fast = phase === 'count' || phase === 'ignite';
      const blink = fast ? (Math.floor(t * 4) % 2 ? 1 : 0.25) : 0.55 + 0.45 * Math.max(0, Math.sin(t * 1.1));
      padLamps.forEach((l, i) => l.setAttribute('opacity', f(fast ? (i % 2 ? blink : 1.25 - blink) : 0.55 + 0.35 * Math.sin(t * 0.8 + i))));
      const bk = (t % 2.8) < 0.35 ? 1 : 0.2;
      beacon.setAttribute('opacity', f(0.3 + 0.7 * bk)); beaconGlow.setAttribute('opacity', f(bk));
      hWin.setAttribute('opacity', f(0.85 + 0.1 * Math.sin(t * 0.6) + (fast ? 0.15 * Math.sin(t * 9) : 0)));
      hGlow.setAttribute('opacity', f(0.6));

      switch (phase) {
        case 'docked': break;
        case 'count':
          if (t - lastPuff > 0.6) { lastPuff = t; const sd = rnd() < 0.5 ? -1 : 1; puff(x + sd * 6, gy - 6, sd * 3, -0.6, 4, 1, 4); }
          if (e > COUNT) set('ignite');
          break;
        case 'ignite':
          armOut = ease(Math.min(1, e / 1.6));
          flameK = Math.min(1, e / IGNITE);
          if (t - lastPuff > 0.18) { lastPuff = t; const sd = rnd() < 0.5 ? -1 : 1; puff(x + sd * rnd(2, 8), gy - 4, sd * rnd(5, 9), -rnd(0.3, 1.2), 9, 1.5, rnd(7, 11)); }
          if (e > IGNITE) set('ascent');
          break;
        case 'ascent': {
          armOut = 1; flameK = 1;
          const u = Math.min(1, e / ASCENT);
          h = RISE * u * u;
          if (h < 40 && t - lastPuff > 0.2) { lastPuff = t; const sd = rnd() < 0.5 ? -1 : 1; puff(x + sd * rnd(2, 8), gy - 4, sd * rnd(4, 8), -rnd(0.2, 1), 10, 1.5, rnd(7, 12)); }
          else if (h >= 40 && t - lastPuff > 0.4 && u < 0.85) { lastPuff = t; puff(x + rnd(-1, 1), gy - h + 2, rnd(-0.4, 0.4), 0.3, 16, 1.4, 4); }
          if (u >= 1) set('away');
          break;
        }
        case 'away': armOut = Math.max(0, 1 - e / 8); vis = 0; break;
        case 'descent': {
          armOut = 1;
          const u = Math.min(1, e / DESCENT);
          h = RISE * Math.pow(1 - u, 2.4);
          flameK = 0.55 + 0.45 * clamp(1 - h / 160, 0, 1);
          if (h < 36 && t - lastPuff > 0.22) { lastPuff = t; const sd = rnd() < 0.5 ? -1 : 1; puff(x + sd * rnd(4, 12), gy - 3, sd * rnd(3, 7), -rnd(0.2, 0.8), 8, 1.2, rnd(5, 9)); }
          if (u >= 1) { set('settle'); bounce.x = 0; bounce.v = -9; }
          break;
        }
        case 'settle':
          armOut = Math.max(0, 1 - Math.max(0, e - 3) / 2.5);
          flameK = Math.max(0, 0.6 - e * 0.8);
          if (e > 6) set('docked');
          break;
      }
      const b = phase === 'settle' ? Math.max(0, -bounce.step(0, dt)) : 0;
      rocket.setAttribute('transform', `translate(${x} ${f(gy - 5 - h - b)}) scale(${S})`);
      rocket.setAttribute('opacity', f(vis));
      // 炎: インクの輪郭つきの、ゆらめくしずく形
      const fl = flameK * (9 + 3 * Math.abs(Math.sin(t * 19)) + 2 * Math.sin(t * 7));
      flame.setAttribute('d', `M-3.4 -5.4 Q-4.4 ${f(-5.4 + fl * 0.4)} 0 ${f(-5.4 + fl)} Q4.4 ${f(-5.4 + fl * 0.4)} 3.4 -5.4 Z`);
      flameCore.setAttribute('d', `M-1.6 -5.4 Q-2 ${f(-5.4 + fl * 0.3)} 0 ${f(-5.4 + fl * 0.6)} Q2 ${f(-5.4 + fl * 0.3)} 1.6 -5.4 Z`);
      flame.setAttribute('opacity', f(Math.min(1, flameK * 1.4) * vis));
      flameCore.setAttribute('opacity', f(Math.min(1, flameK * 1.4) * vis));
      const fy = gy - 5 - h - b + (-5.4 + fl * 0.6) * S;
      flameGlow.setAttribute('cx', f(x)); flameGlow.setAttribute('cy', f(fy));
      flameGlow.setAttribute('opacity', f(flameK * vis * 0.9));
      flamePool.setAttribute('opacity', f(flameK * vis * clamp(1 - h / 80, 0, 1)));
      port.setAttribute('opacity', f(0.75 + 0.25 * Math.sin(t * 0.9)));
      portGlow.setAttribute('cx', f(x)); portGlow.setAttribute('cy', f(gy - 5 - h - b - 47 * S)); portGlow.setAttribute('opacity', f(0.7 * vis));
      // 渡り腕: 塔からロケットの胴へ。点火の前に外へ跳ね上がる
      armG.setAttribute('transform', `translate(${tx + 3} ${armY}) rotate(${f(-armOut * 75)})`);
      for (const s of smoke) {
        const u = (t - s.t0) / s.life;
        if (u < 0 || u > 1) { s.n.setAttribute('opacity', '0'); continue; }
        const k = 1 - Math.pow(1 - u, 2.2);
        s.n.setAttribute('cx', f(s.x + s.vx * k * s.life * 0.6)); s.n.setAttribute('cy', f(s.y + s.vy * k * s.life * 0.6));
        s.n.setAttribute('r', f(s.r0 + (s.r1 - s.r0) * Math.sqrt(u)));
        s.n.setAttribute('opacity', f(0.9 * (1 - u) * Math.min(1, (t - s.t0) * 3)));
      }
    },
  };
  onTap(hit, () => api.start(), 'ロケット');
  onTap(padHit, () => api.start(), '発射場');
  return api;
}
