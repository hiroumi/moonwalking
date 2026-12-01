// 銀河鉄道: 空の高いところを、線画の小さな列車がゆっくり横切る（とてもまれに）。
// ローバーや建物と同じペンで描く: 紙色の車体にインクの輪郭、錆色の帯、窓にあたたかい灯り。
// 小さな蒸気機関車（煙突、蒸気溜め、運転室、排障器、回るスポークの動輪）、炭水車、客車 4 両。
// 列車のまわりにだけ点線の「光の線路」がかすかに浮かび、煙突から星屑がこぼれる。
import { el, f } from '../../lib/ink.ts';
import { seeded, clamp } from '../../lib/motion.ts';
import { C } from '../theme/palette.ts';
import { glow } from '../theme/light.ts';
import { onTap } from '../interaction/pointer.ts';

export interface Railway { update(t: number, dt: number): void; run(): boolean; readonly busy: boolean }

const CARS = 4, LOCO = 24, TENDER = 11, CAR = 19, GAP = 1.8, DUR = 58;
const INK = 'currentColor', PAPER = '#fdfdfc';
const PW = 0.62, DW = 0.38; // 列車のペン（遠いので細め）

export function createRailway(sky: SVGGElement, glowLayer: SVGGElement, glowUrl: string, W: number, inkFilter = ''): Railway {
  const rnd = seeded(808);
  const TRAIN = LOCO + TENDER + CARS * (CAR + GAP) + GAP;
  const X0 = -TRAIN - 20, X1 = W + 30;
  // 空の高いところの、ゆるい弧（地球の上を越える）
  const yAt = (x: number) => 46 - 20 * Math.sin((Math.PI * (x - X0)) / (X1 + TRAIN - X0));
  const slope = (x: number) => (yAt(x + 1) - yAt(x - 1)) / 2;

  const root = el('g', { opacity: 0 }, sky);
  const rail = el('path', { fill: 'none', stroke: C.star, 'stroke-width': 0.5, 'stroke-dasharray': '0.4 2.4', 'stroke-linecap': 'round', opacity: 0.4, 'pointer-events': 'none' }, root);
  const dust = Array.from({ length: 18 }, () => ({ n: el('circle', { r: 0.55, fill: C.star, opacity: 0, 'pointer-events': 'none' }, root), t0: -99, x: 0, y: 0, vx: 0, vy: 0 }));
  const ink = el('g', { filter: inkFilter, style: `color:${C.ink}` }, root);
  const P = (g: Element, d: string, fill = PAPER, w = PW) => el('path', { d, fill, stroke: INK, 'stroke-width': w, 'stroke-linejoin': 'round', 'stroke-linecap': 'round', ...(fill === PAPER ? { class: 'pp' } : {}) }, g);
  const L = (g: Element, d: string, w = DW) => el('path', { d, fill: 'none', stroke: INK, 'stroke-width': w, 'stroke-linecap': 'round' }, g);
  const wheel = (g: Element, cx: number, r: number) => {
    el('circle', { cx, cy: -r, r, fill: PAPER, class: 'pp', stroke: INK, 'stroke-width': PW }, g);
    el('circle', { cx, cy: -r, r: r * 0.25, fill: INK }, g);
    return L(g, '');
  };

  // 機関車（自分の座標: 左端 0、線路 y=0、右向き）
  const loco = el('g', {}, ink);
  const spokes: Array<{ n: SVGPathElement; cx: number; r: number }> = [];
  P(loco, 'M1 -4 L1 -13.4 L8.6 -13.4 L8.6 -4 Z');                      // 運転室
  P(loco, 'M0 -13.4 L9.6 -13.4 L9.6 -15 L0 -15 Z');                    // 屋根
  const cabWin = el('rect', { x: 3, y: -11.8, width: 3.8, height: 3.2, rx: 0.5, fill: C.lamp, stroke: INK, 'stroke-width': DW }, loco);
  P(loco, 'M8.6 -4.4 L8.6 -11 L19.6 -11 Q21.4 -11 21.4 -7.7 Q21.4 -4.4 19.6 -4.4 Z'); // ボイラー
  L(loco, 'M12 -11 L12 -4.4 M15.6 -11 L15.6 -4.4');
  P(loco, 'M17.2 -11 L17.4 -15.6 L16.4 -17 L20.4 -17 L19.4 -15.6 L19.6 -11 Z'); // 煙突
  P(loco, 'M11.6 -11 Q11.6 -13.6 13.4 -13.6 Q15.2 -13.6 15.2 -11 Z');     // 蒸気溜め
  P(loco, 'M0.4 -4 L22 -4 L22 -2.8 L0.4 -2.8 Z', C.rust, DW);             // 台枠（錆色）
  P(loco, 'M22 -4 L25 -0.4 L22 -0.4 Z', PAPER, DW);                          // 排障器
  L(loco, 'M22.6 -3.2 L23.2 -0.6 M23.6 -2.2 L24 -0.6');
  const headLamp = el('circle', { cx: 21.6, cy: -9.4, r: 0.9, fill: C.lamp, stroke: INK, 'stroke-width': DW }, loco);
  for (const [cx, r] of [[5, 3.3], [12.2, 3.3], [19.2, 2]] as Array<[number, number]>) spokes.push({ n: wheel(loco, cx, r), cx, r });
  L(loco, 'M5 -3.3 L12.2 -3.3', PW); // 連結棒
  // 炭水車
  const tender = el('g', {}, ink);
  P(tender, `M0 -3 L0 -9.4 L${TENDER} -9.4 L${TENDER} -3 Z`);
  L(tender, `M0.6 -10.6 Q2 -11.8 3.4 -10.6 Q5 -12.2 6.6 -10.6 Q8.4 -11.8 ${TENDER - 0.6} -10.6`);
  P(tender, `M0 -6 L${TENDER} -6 L${TENDER} -5 L0 -5 Z`, C.rust, DW);
  for (const cx of [2.6, TENDER - 2.6]) spokes.push({ n: wheel(tender, cx, 1.8), cx, r: 1.8 });
  // 客車
  const cars = Array.from({ length: CARS }, () => {
    const g = el('g', {}, ink);
    P(g, `M0 -3 L0 -11.6 Q0 -13.6 2 -13.6 L${CAR - 2} -13.6 Q${CAR} -13.6 ${CAR} -11.6 L${CAR} -3 Z`);
    P(g, `M-0.6 -13.4 Q${CAR / 2} -16.4 ${CAR + 0.6} -13.4 Z`);             // 丸屋根
    P(g, `M0 -5.6 L${CAR} -5.6 L${CAR} -4.4 L0 -4.4 Z`, C.rust, DW);        // 錆色の帯
    const wins = [3, 7.4, 11.8, 16.2].map((wx) => el('rect', { x: wx - 1.6, y: -11.4, width: 3.2, height: 3.6, rx: 0.7, fill: C.lamp, stroke: INK, 'stroke-width': DW }, g));
    for (const cx of [3.2, CAR - 3.2]) spokes.push({ n: wheel(g, cx, 1.8), cx, r: 1.8 });
    return { g, wins };
  });
  const lightGlow = glow(glowLayer, glowUrl, 34);
  const hit = el('rect', { x: 0, y: -18, width: TRAIN, height: 20, fill: 'transparent' }, root);

  let t0 = -999, now = 0, whistle = 0, lastDust = 0, dist = 0;
  const api: Railway = {
    get busy() { return now - t0 < DUR; },
    run() { if (now - t0 < DUR) return false; t0 = now; return true; },
    update(t, dt) {
      now = t;
      const u = (t - t0) / DUR;
      if (u < 0 || u > 1) { root.setAttribute('opacity', '0'); lightGlow.setAttribute('opacity', '0'); return; }
      whistle = Math.max(0, whistle - dt * 0.5);
      const fade = clamp(Math.min(u * 8, (1 - u) * 8), 0, 1);
      root.setAttribute('opacity', f(0.92 * fade));
      const head = X0 + (X1 - X0 + TRAIN) * u;
      dist = (X1 - X0 + TRAIN) * u;
      const put = (g: SVGGElement, xLeft: number, len: number) => {
        const xm = xLeft + len / 2, a = (Math.atan(slope(xm)) * 180) / Math.PI;
        g.setAttribute('transform', `translate(${f(xLeft)} ${f(yAt(xLeft))}) rotate(${f(a)})`);
      };
      let xl = head - LOCO;
      put(loco, xl, LOCO);
      xl -= TENDER + GAP; put(tender, xl, TENDER);
      cars.forEach((c, i) => {
        xl -= CAR + GAP;
        put(c.g, xl, CAR);
        c.wins.forEach((w, k) => w.setAttribute('opacity', f(clamp(0.78 + 0.22 * Math.sin(t * 1.2 + i * 1.7 + k * 0.9) + whistle * 0.3, 0, 1))));
      });
      const tail = xl;
      // 車輪は滑らずに回る
      for (const s of spokes) {
        const a = dist / s.r;
        s.n.setAttribute('d', `M${f(s.cx - Math.cos(a) * s.r * 0.8)} ${f(-s.r - Math.sin(a) * s.r * 0.8)} L${f(s.cx + Math.cos(a) * s.r * 0.8)} ${f(-s.r + Math.sin(a) * s.r * 0.8)} M${f(s.cx + Math.sin(a) * s.r * 0.8)} ${f(-s.r - Math.cos(a) * s.r * 0.8)} L${f(s.cx - Math.sin(a) * s.r * 0.8)} ${f(-s.r + Math.cos(a) * s.r * 0.8)}`);
      }
      hit.setAttribute('transform', `translate(${f(tail)} ${f(yAt(tail + TRAIN / 2))}) rotate(${f((Math.atan(slope(tail + TRAIN / 2)) * 180) / Math.PI)})`);
      // 光の線路: 列車の少し前後だけ浮かぶ
      let d = '';
      for (let x = tail - 80; x <= head + 60; x += 4) d += `${d ? 'L' : 'M'}${f(x)} ${f(yAt(x) + 0.4)}`;
      rail.setAttribute('d', d);
      headLamp.setAttribute('opacity', f(0.8 + 0.2 * Math.sin(t * 5)));
      cabWin.setAttribute('opacity', '0.95');
      // 星屑: 煙突からこぼれて後ろへ流れ、消える
      const fx = head - LOCO + 18.4, fy = yAt(head - LOCO) - 17.4;
      if (t - lastDust > (whistle > 0 ? 0.07 : 0.26)) {
        lastDust = t;
        const s = dust.reduce((a, b) => (a.t0 < b.t0 ? a : b));
        s.t0 = t; s.x = fx; s.y = fy; s.vx = -rnd(4, 8); s.vy = -rnd(0.6, 2.2);
      }
      for (const s of dust) {
        const k = (t - s.t0) / 2.8;
        if (k < 0 || k > 1) { s.n.setAttribute('opacity', '0'); continue; }
        s.n.setAttribute('cx', f(s.x + s.vx * k * 2.8)); s.n.setAttribute('cy', f(s.y + s.vy * k * 2.8));
        s.n.setAttribute('r', f(0.4 + 0.5 * k)); s.n.setAttribute('opacity', f((1 - k) * 0.9));
      }
      const mx = (head + tail) / 2;
      lightGlow.setAttribute('cx', f(mx)); lightGlow.setAttribute('cy', f(yAt(mx) - 8));
      lightGlow.setAttribute('opacity', f(fade * (0.2 + whistle * 0.3)));
    },
  };
  onTap(hit, () => { whistle = 1; }, '銀河鉄道');
  return api;
}
