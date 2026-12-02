// 銀河鉄道: 空の高いところを、線画の小さな列車がゆっくり横切る（とてもまれに）。
// ローバーや建物と同じペンで描く: 紙色の車体にインクの輪郭、錆色の帯、窓にあたたかい灯り。
// 小さな蒸気機関車（煙突、蒸気溜め、運転室、排障器、回るスポークの動輪）、炭水車、客車 4 両。
// 列車のまわりにだけ点線の「光の線路」がかすかに浮かび、煙突から星屑がこぼれる。
import { el, f } from '../../lib/ink.ts';
import { seeded, clamp } from '../../lib/motion.ts';
import { C } from '../theme/palette.ts';
import { glow } from '../theme/light.ts';
import { onTap } from '../interaction/pointer.ts';

export interface Railway {
  update(t: number, dt: number): void;
  run(): boolean;
  readonly busy: boolean;
  /** 空に見えているか（走っているか）。 */
  readonly visible: boolean;
  /** v5: 'whistle'（汽笛）/ 'smoke'（煙をもくもく）/ 'windows'（客車の窓が順に灯る）。 */
  perform(name: string): boolean;
  /** 隠しイベント: 月面に降りてきて停車し、また空へ帰っていく。landLayer は地面より手前の層。 */
  land(landLayer: SVGGElement): boolean;
  onTap: () => void;
  /** 停車したとき / 発車するとき。 */
  onStop?: (x: number, y: number) => void;
  onDepart?: () => void;
}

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
  // v5: 煙突の湯気（紙色のふくらみ）と汽笛の音の弧
  const steam = Array.from({ length: 12 }, () => ({ n: el('circle', { r: 1, fill: PAPER, class: 'pp', stroke: INK, 'stroke-width': DW * 0.8, opacity: 0, 'pointer-events': 'none' }, ink), t0: -99, x: 0, y: 0, vx: 0, vy: 0, r1: 3 }));
  const toot = L(ink, '', DW);

  // 着陸の線路: 高い空 → 弧を描いて降りる → 月面（手前の右）に停車 → また空へ
  const LAND_Y = 362, STOP = 716;
  const lyAt = (x: number) => {
    if (x < -160) return 24;
    if (x < 450) { const u = (x + 160) / 610; return 24 + (LAND_Y - 24) * (0.5 - 0.5 * Math.cos(Math.PI * u)); }
    if (x < 724) return LAND_Y;
    const u = Math.min(1, (x - 724) / 300); return LAND_Y - (LAND_Y + 60) * (0.5 - 0.5 * Math.cos(Math.PI * u));
  };
  const lslope = (x: number) => (lyAt(x + 1) - lyAt(x - 1)) / 2;
  // 弧長の表（坂でも車両の間隔が開かないように、線路に沿った長さで並べる）
  const table = (Yf: (x: number) => number) => {
    const xs: number[] = [], ss: number[] = [];
    let acc = 0, py = Yf(-700);
    for (let x = -700; x <= 1600; x += 2) { const y = Yf(x); if (xs.length) acc += Math.hypot(2, y - py); xs.push(x); ss.push(acc); py = y; }
    const sOf = (x: number) => { const i = clamp(Math.floor((x + 700) / 2), 0, xs.length - 2); return ss[i] + (ss[i + 1] - ss[i]) * ((x - xs[i]) / 2); };
    const xOf = (sv: number) => { let lo = 0, hi = ss.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (ss[m] < sv) lo = m; else hi = m; } return xs[lo] + 2 * clamp((sv - ss[lo]) / (ss[hi] - ss[lo] || 1), 0, 1); };
    return { sOf, xOf };
  };
  const skyTab = table((x) => yAt(x)), landTab = table(lyAt);
  // 手前に来るほど大きく（遠近）
  const kAt = (y: number) => 1 + 0.75 * clamp((y - 40) / (LAND_Y - 40), 0, 1);

  let t0 = -999, now = 0, whistle = 0, lastDust = 0, dist = 0, lastSteam = 0, steamBurst = -1, winSeq = -1, tootT = -1;
  let mode: 'sky' | 'land' = 'sky', lt = 0, landHead = 0, landPhase: 'in' | 'stop' | 'out' | 'none' = 'none', skyParent: Element | null = null;
  const LAND_IN = 26, LAND_STOP = 15, LAND_OUT = 16;
  const puffSteam = (x: number, y: number, k: number, big: boolean) => {
    const s0 = steam.reduce((a, b) => (a.t0 < b.t0 ? a : b));
    Object.assign(s0, { t0: now, x, y, vx: -rnd(1, 3) * k, vy: -rnd(2, 4) * k, r1: (big ? rnd(4, 6) : rnd(2, 3.4)) * k });
  };
  const api: Railway = {
    onTap: () => { whistle = 1; },
    get busy() { return mode === 'land' || now - t0 < DUR; },
    get visible() { return mode === 'land' || (now - t0 >= 0 && now - t0 < DUR); },
    perform(name) {
      if (!api.visible) return false;
      if (name === 'whistle') { whistle = 1; tootT = 0; return true; }
      if (name === 'smoke') { steamBurst = now + 3; return true; }
      if (name === 'windows') { winSeq = 0; return true; }
      return false;
    },
    run() { if (api.busy) return false; t0 = now; return true; },
    land(layer) {
      if (api.busy) return false;
      mode = 'land'; lt = 0; landPhase = 'in';
      skyParent = root.parentNode as Element; layer.appendChild(root);
      return true;
    },
    update(t, dt) {
      now = t;
      let head: number, fade: number, k0 = 1;
      if (mode === 'land') {
        lt += dt;
        const total = LAND_IN + LAND_STOP + LAND_OUT;
        // 先頭の位置: 減速しながら駅（STOP）へ、停車、ゆっくり加速して空へ
        const start = -60;
        if (lt < LAND_IN) { const u = lt / LAND_IN; head = start + (STOP - start) * (1 - Math.pow(1 - u, 2.2)); landPhase = 'in'; }
        else if (lt < LAND_IN + LAND_STOP) {
          head = STOP;
          if (landPhase !== 'stop') { landPhase = 'stop'; winSeq = 0; api.onStop?.(STOP - TRAIN * 0.6, LAND_Y); }
          const e = lt - LAND_IN;
          if (e > 2 && e < 9 && Math.floor(e / 2.4) !== Math.floor((e - dt) / 2.4)) steamBurst = now + 0.8;
          if (Math.abs(e - (LAND_STOP - 2.2)) < dt * 0.6) { whistle = 1; tootT = 0; }
        } else {
          if (landPhase !== 'out') { landPhase = 'out'; api.onDepart?.(); }
          const u = (lt - LAND_IN - LAND_STOP) / LAND_OUT; head = STOP + 520 * u * u;
        }
        fade = clamp(Math.min(lt / 2, (total - lt) / 2), 0, 1);
        dist = head;
        if (lt > total) { mode = 'sky'; landPhase = 'none'; skyParent?.appendChild(root); root.setAttribute('opacity', '0'); lightGlow.setAttribute('opacity', '0'); t0 = -999; return; }
        landHead = head;
      } else {
        const u = (t - t0) / DUR;
        if (u < 0 || u > 1) { root.setAttribute('opacity', '0'); lightGlow.setAttribute('opacity', '0'); return; }
        fade = clamp(Math.min(u * 8, (1 - u) * 8), 0, 1);
        head = X0 + (X1 - X0 + TRAIN) * u;
        dist = (X1 - X0 + TRAIN) * u;
      }
      void landHead; void k0;
      const Y = mode === 'land' ? lyAt : yAt, SL = mode === 'land' ? lslope : slope;
      const K = (x: number) => (mode === 'land' ? kAt(Y(x)) : 1);
      whistle = Math.max(0, whistle - dt * 0.5);
      root.setAttribute('opacity', f(0.92 * fade + (mode === 'land' ? 0.08 * fade : 0)));
      const tab = mode === 'land' ? landTab : skyTab;
      // xRight の点から、線路に沿って len（×遠近）だけ後ろに車両を置き、後ろ端の x を返す
      const put = (g: SVGGElement, xRight: number, len: number): number => {
        const k = K(xRight), sR = tab.sOf(xRight), xLeft = tab.xOf(sR - len * k);
        const a = (Math.atan2(Y(xRight) - Y(xLeft), xRight - xLeft) * 180) / Math.PI;
        g.setAttribute('transform', `translate(${f(xLeft)} ${f(Y(xLeft))}) rotate(${f(a)}) scale(${f(k)})`);
        return xLeft;
      };
      const back = (x: number, gap: number) => tab.xOf(tab.sOf(x) - gap * K(x));
      let xr = head;
      let xl = put(loco, xr, LOCO);
      const locoL = xl, locoA = Math.atan2(Y(head) - Y(locoL), head - locoL), kL = K(head);
      xr = back(xl, GAP); xl = put(tender, xr, TENDER);
      // 窓の点灯の順番（v5）: いったん暗くなってから、先頭の車両から一つずつ
      if (winSeq >= 0) { winSeq += dt; if (winSeq > 6) winSeq = -1; }
      cars.forEach((c, i) => {
        xr = back(xl, GAP); xl = put(c.g, xr, CAR);
        c.wins.forEach((w, k) => {
          let o = clamp(0.78 + 0.22 * Math.sin(t * 1.2 + i * 1.7 + k * 0.9) + whistle * 0.3, 0, 1);
          if (winSeq >= 0) { const idx = i * 4 + k; o = winSeq < 0.6 ? 0.12 : winSeq - 0.6 > idx * 0.2 ? Math.min(1, 0.12 + (winSeq - 0.6 - idx * 0.2) * 3) : 0.12; }
          w.setAttribute('opacity', f(o));
        });
      });
      const tail = xl;
      // 車輪は滑らずに回る
      for (const s of spokes) {
        const a = dist / s.r;
        s.n.setAttribute('d', `M${f(s.cx - Math.cos(a) * s.r * 0.8)} ${f(-s.r - Math.sin(a) * s.r * 0.8)} L${f(s.cx + Math.cos(a) * s.r * 0.8)} ${f(-s.r + Math.sin(a) * s.r * 0.8)} M${f(s.cx + Math.sin(a) * s.r * 0.8)} ${f(-s.r - Math.cos(a) * s.r * 0.8)} L${f(s.cx - Math.sin(a) * s.r * 0.8)} ${f(-s.r + Math.cos(a) * s.r * 0.8)}`);
      }
      const mid = (tail + head) / 2;
      hit.setAttribute('transform', `translate(${f(tail)} ${f(Y(mid))}) rotate(${f((Math.atan(SL(mid)) * 180) / Math.PI)}) scale(${f((head - tail) / TRAIN)} ${f(K(mid))})`);
      // 光の線路: 列車の少し前後だけ浮かぶ
      let d = '';
      for (let x = tail - 80; x <= head + 60; x += 4) d += `${d ? 'L' : 'M'}${f(x)} ${f(Y(x) + 0.4)}`;
      rail.setAttribute('d', d);
      headLamp.setAttribute('opacity', f(0.8 + 0.2 * Math.sin(t * 5)));
      cabWin.setAttribute('opacity', '0.95');
      // 煙突の位置（機関車の座標 (18.4, -17.4) をシーンへ）
      const lx = locoL, aL = locoA;
      const fx = lx + (18.4 * Math.cos(aL) + 17.4 * Math.sin(aL)) * kL, fy = Y(lx) + (18.4 * Math.sin(aL) - 17.4 * Math.cos(aL)) * kL;
      // 湯気: ふだんはときどき、煙の演出・汽笛のときはもくもくと
      const burst = t < steamBurst;
      if ((burst && t - lastSteam > 0.12) || (tootT >= 0 && tootT < 1.4 && t - lastSteam > 0.08) || (!burst && t - lastSteam > 1.6)) { lastSteam = t; puffSteam(fx, fy, kL, burst); }
      for (const s0 of steam) {
        const u = (t - s0.t0) / 3;
        if (u < 0 || u > 1) { s0.n.setAttribute('opacity', '0'); continue; }
        const e = 1 - Math.pow(1 - u, 2);
        s0.n.setAttribute('cx', f(s0.x + s0.vx * e * 3)); s0.n.setAttribute('cy', f(s0.y + s0.vy * e * 3));
        s0.n.setAttribute('r', f(0.6 * kL + s0.r1 * Math.sqrt(u))); s0.n.setAttribute('opacity', f(0.9 * (1 - u)));
      }
      // 汽笛の音: 煙突の上から広がる弧
      if (tootT >= 0) { tootT += dt; if (tootT > 2.2) tootT = -1; }
      toot.setAttribute('d', tootT >= 0 ? [0, 1, 2].map((i) => { const r = (2 + i * 2.2 + (tootT * 7) % 2.2) * kL; return `M${f(fx - r * 0.7)} ${f(fy - 2 - r * 0.7)} Q${f(fx)} ${f(fy - 2 - r * 1.15)} ${f(fx + r * 0.7)} ${f(fy - 2 - r * 0.7)}`; }).join(' ') : '');
      toot.setAttribute('opacity', f(tootT >= 0 ? (1 - tootT / 2.2) * 0.9 : 0));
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
      lightGlow.setAttribute('cx', f(mx)); lightGlow.setAttribute('cy', f(Y(mx) - 8 * K(mx)));
      lightGlow.setAttribute('opacity', f(fade * (0.2 + whistle * 0.3)));
    },
  };
  onTap(hit, () => api.onTap(), '銀河鉄道');
  return api;
}
