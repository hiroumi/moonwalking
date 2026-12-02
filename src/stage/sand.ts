// 月面にふれる（v5）: 地面をクリックすると砂ぼこりがふわりと舞い（まれに小さな花が咲き）、
// ドラッグすると指で砂に描いたような跡が残って、しばらくして消えていく。
// 層はシーンの地面の層（建物や住人より奥）。座標はシーン座標（svg の座標から SHIFT を引く）。
import { el, f } from '../../lib/ink.ts';
import { clamp, ease } from '../../lib/motion.ts';
import { C } from '../theme/palette.ts';
import { onDrag, type P2 } from '../interaction/pointer.ts';
import { SD } from '../props/kit.ts';

export interface Sand {
  update(t: number, dt: number): void;
  /** クリック（ドラッグしなかった）したとき。p はシーン座標。 */
  onTap: (p: P2) => void;
  dust(p: P2, big?: boolean): void;
  flower(p: P2): boolean;
}

const PAPER = '#fdfdfc';

export function createSand(layer: SVGGElement, svg: SVGSVGElement, shift: number, top: (x: number) => number, W: number, H: number): Sand {
  // 当たり判定: 地平線から下の全面（建物などは手前の層にあるので、そちらが先にクリックを受ける）
  let d = `M-4 ${H + 4}`;
  for (let x = -4; x <= W + 4; x += 20) d += ` L${x} ${f(top(x) + 1)}`;
  const hit = el('path', { d: d + ` L${W + 4} ${H + 4} Z`, fill: 'transparent' }, layer);
  const traces = el('g', { 'pointer-events': 'none' }, layer);
  const fx = el('g', { 'pointer-events': 'none' }, layer);
  const toScene = (p: P2): P2 => [p[0], p[1] - shift];

  // --- 砂の跡: くぼみ（影の色の太い線）と、その縁の細いインクの線
  type Trace = { a: SVGPathElement; b: SVGPathElement; pts: P2[]; t0: number; done: boolean };
  const list: Trace[] = [];
  let cur: Trace | null = null, now = 0;
  const pathOf = (pts: P2[], dy = 0) => 'M' + pts.map((q) => `${f(q[0])} ${f(q[1] + dy)}`).join('L');

  // --- 砂ぼこり（輪と粒）
  const puffs = Array.from({ length: 4 }, () => ({
    ring: el('ellipse', { fill: 'none', stroke: 'currentColor', 'stroke-width': SD, opacity: 0 }, fx),
    grains: Array.from({ length: 6 }, () => el('circle', { r: 0.9, fill: PAPER, class: 'pp', stroke: 'currentColor', 'stroke-width': SD * 0.7, opacity: 0 }, fx)),
    t0: -9, x: 0, y: 0, k: 1, a: [] as number[],
  }));

  // --- 小さな花（茎が伸び、葉がひらき、つぼみがほころぶ。しばらくして閉じて砂に帰る）
  type Flower = { g: SVGGElement; stem: SVGPathElement; leaf: SVGPathElement; petals: SVGPathElement; core: SVGCircleElement; t0: number; x: number; y: number; k: number; hue: string };
  const flowers: Flower[] = [];
  const HUES = [C.lamp, '#efa3bd', '#9fd0ee'];
  let hueI = 0;

  const api: Sand = {
    onTap: (p) => api.dust(p),
    dust(p, big = false) {
      const q = puffs.reduce((a, b) => (a.t0 < b.t0 ? a : b));
      q.t0 = now; q.x = p[0]; q.y = p[1]; q.k = (big ? 1.8 : 1) * (0.5 + 0.6 * clamp((p[1] - 205) / 180, 0, 1));
      q.a = q.grains.map(() => Math.random() * Math.PI);
    },
    flower(p) {
      if (flowers.length >= 3) return false;
      const k = 0.8 + 0.8 * clamp((p[1] - 205) / 180, 0, 1);
      const g = el('g', { transform: `translate(${f(p[0])} ${f(p[1])}) scale(${f(k)})` }, fx);
      const stem = el('path', { fill: 'none', stroke: 'currentColor', 'stroke-width': SD * 1.4, 'stroke-linecap': 'round' }, g);
      const leaf = el('path', { fill: PAPER, class: 'pp', stroke: 'currentColor', 'stroke-width': SD * 1.1 }, g);
      const hue = HUES[hueI++ % HUES.length];
      const petals = el('path', { fill: hue, stroke: 'currentColor', 'stroke-width': SD * 1.1, 'stroke-linejoin': 'round' }, g);
      const core = el('circle', { r: 0.9, fill: C.rust, stroke: 'currentColor', 'stroke-width': SD * 0.8 }, g);
      flowers.push({ g, stem, leaf, petals, core, t0: now, x: p[0], y: p[1], k, hue });
      api.dust(p);
      return true;
    },
    update(t) {
      now = t;
      // 跡: 離してから 6 秒そのまま、8 秒かけて薄れて消える
      for (let i = list.length - 1; i >= 0; i--) {
        const tr = list[i];
        if (!tr.done) continue;
        const k = clamp(1 - (t - tr.t0 - 6) / 8, 0, 1);
        tr.a.setAttribute('opacity', f(0.75 * k)); tr.b.setAttribute('opacity', f(0.4 * k));
        if (k <= 0) { tr.a.remove(); tr.b.remove(); list.splice(i, 1); }
      }
      for (const q of puffs) {
        const u = (t - q.t0) / 2.2;
        if (u < 0 || u > 1) { q.ring.setAttribute('opacity', '0'); q.grains.forEach((g) => g.setAttribute('opacity', '0')); continue; }
        const e = 1 - Math.pow(1 - u, 2.4);
        q.ring.setAttribute('cx', f(q.x)); q.ring.setAttribute('cy', f(q.y));
        q.ring.setAttribute('rx', f((2 + 10 * e) * q.k)); q.ring.setAttribute('ry', f((0.6 + 2.6 * e) * q.k));
        q.ring.setAttribute('opacity', f(0.5 * (1 - u)));
        q.grains.forEach((g, i) => {
          const a = q.a[i], s = (3 + 7 * (i % 3)) * q.k;
          g.setAttribute('cx', f(q.x + Math.cos(a + Math.PI) * s * e * (i % 2 ? 1 : -1)));
          g.setAttribute('cy', f(q.y - 9 * q.k * Math.sin(Math.PI * Math.min(1, u * 1.3)) * (0.5 + 0.5 * Math.sin(a))));
          g.setAttribute('r', f((0.5 + 1.2 * u) * q.k));
          g.setAttribute('opacity', f(0.8 * (1 - u)));
        });
      }
      for (let i = flowers.length - 1; i >= 0; i--) {
        const F = flowers[i], e = t - F.t0, LIFE = 16;
        const grow = ease(clamp(e / 1.6, 0, 1)) * (1 - ease(clamp((e - LIFE + 2.4) / 2.4, 0, 1)));
        const open = ease(clamp((e - 1.4) / 1.4, 0, 1)) * (1 - ease(clamp((e - LIFE + 3.6) / 1.4, 0, 1)));
        const sway = 4 * Math.sin(t * 1.3 + F.x) * grow;
        const h = 9 * grow, tx = Math.sin((sway * Math.PI) / 180) * h, ty = -h;
        F.stem.setAttribute('d', `M0 0 Q${f(tx * 0.2 - 0.6)} ${f(ty * 0.5)} ${f(tx)} ${f(ty)}`);
        F.leaf.setAttribute('d', grow > 0.3 ? `M${f(tx * 0.1)} ${f(ty * 0.35)} q${f(2.6 * grow)} ${f(-1.8 * grow)} ${f(4 * grow)} ${f(-0.6 * grow)} q${f(-1.8 * grow)} ${f(1.8 * grow)} ${f(-4 * grow)} ${f(0.6 * grow)} Z` : '');
        let pd = '';
        const n = 5, R = 0.8 + 2.4 * open, w = 0.5 + 1.2 * open;
        for (let j = 0; j < n; j++) {
          const a = (j / n) * Math.PI * 2 - Math.PI / 2 + t * 0.15, c = Math.cos(a), s = Math.sin(a);
          const px = tx + c * R, py = ty + s * R * (0.55 + 0.45 * open);
          pd += `M${f(tx)} ${f(ty)} Q${f(tx + c * R * 0.6 - s * w)} ${f(ty + s * R * 0.6 + c * w)} ${f(px)} ${f(py)} Q${f(tx + c * R * 0.6 + s * w)} ${f(ty + s * R * 0.6 - c * w)} ${f(tx)} ${f(ty)} Z`;
        }
        F.petals.setAttribute('d', grow > 0.5 ? pd : '');
        F.core.setAttribute('cx', f(tx)); F.core.setAttribute('cy', f(ty)); F.core.setAttribute('opacity', grow > 0.5 ? '1' : '0');
        if (e > LIFE) { F.g.remove(); flowers.splice(i, 1); }
      }
    },
  };

  onDrag(hit, svg, {
    start(p) {
      const q = toScene(p);
      const a = el('path', { fill: 'none', stroke: C.shadow, 'stroke-width': 2.2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: 0.75 }, traces);
      const b = el('path', { fill: 'none', stroke: 'currentColor', 'stroke-width': 0.35, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: 0.4 }, traces);
      cur = { a, b, pts: [q], t0: now, done: false };
      list.push(cur);
      while (list.length > 10) { const o = list.shift()!; o.a.remove(); o.b.remove(); }
    },
    move(p) {
      if (!cur) return;
      const q = toScene(p), last = cur.pts[cur.pts.length - 1];
      if (q[1] < top(q[0]) + 2) return; // 空へははみ出さない
      if (Math.hypot(q[0] - last[0], q[1] - last[1]) < 1.2) return;
      cur.pts.push(q);
      cur.a.setAttribute('d', pathOf(cur.pts));
      cur.b.setAttribute('d', pathOf(cur.pts, 1.0));
    },
    end(moved) {
      if (cur) {
        cur.done = true; cur.t0 = now;
        if (!moved || cur.pts.length < 2) { cur.a.remove(); cur.b.remove(); list.splice(list.indexOf(cur), 1); }
        const p0 = cur.pts[0];
        cur = null;
        if (!moved) api.onTap(p0);
      }
    },
  }, '月面（クリックで砂ぼこり、なぞると砂に絵が描けます）');
  (hit as SVGElement).style.cursor = 'default';
  void ease;
  return api;
}
