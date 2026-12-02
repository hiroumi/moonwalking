// 隠しイベント（v5）の登場者: 宇宙服の猫、小さな UFO、岩陰の小さな宇宙生物。
// どれもまれにしか現れない。ふだんは見えず（pointer-events なし）、start() で一度だけ登場して帰っていく。
import { el, f } from '../../lib/ink.ts';
import { clamp, ease, spring } from '../../lib/motion.ts';
import { C } from '../theme/palette.ts';
import { glow } from '../theme/light.ts';
import { SP, SD, line, solidShape, colourShape } from './kit.ts';

const PAPER = '#fdfdfc';
const smooth = (a: number, b: number, x: number) => ease(clamp((x - a) / (b - a), 0, 1));

// ---------------------------------------------------------------- 宇宙服の猫
export interface Cat { update(t: number, dt: number): void; start(): boolean; readonly busy: boolean; readonly x: number; readonly y: number }

/** 家の玄関（door）から出てきて、前庭を散歩し、座って地球を見上げ、しっぽを振って、また家に戻る。 */
export function createCat(parent: SVGGElement, door: [number, number], walkTo: number, openDoor: (o: boolean) => void): Cat {
  const g = el('g', { opacity: 0, 'pointer-events': 'none' }, parent);
  el('ellipse', { cx: 0.5, cy: 0.3, rx: 5.2, ry: 0.8, fill: C.shadow, opacity: 0.8 }, g);
  const fig = el('g', {}, g);
  const tail = el('path', { fill: 'none', stroke: 'currentColor', 'stroke-width': 1.5, 'stroke-linecap': 'round' }, fig);
  const tailIn = el('path', { fill: 'none', stroke: PAPER, 'stroke-width': 0.6, 'stroke-linecap': 'round' }, fig);
  const legsBack = line(fig, '', SD * 1.6);
  // 小さな酸素ボンベ（錆色）と胴
  colourShape(fig, 'M-3.4 -7.6 L-0.6 -7.6 L-0.6 -5.6 L-3.4 -5.6 Z', C.rust, SD);
  const bodyP = solidShape(fig, '', SP * 0.75);
  const legsFront = line(fig, '', SD * 1.6);
  const headG = el('g', {}, fig);
  solidShape(headG, 'M2.6 -8.6 L3.1 -11.4 L4.4 -9.6 Z M5.4 -9.6 L6.6 -11.6 L7 -8.8 Z', SD * 1.2);
  el('circle', { cx: 5, cy: -7.6, r: 2.3, fill: PAPER, class: 'pp', stroke: 'currentColor', 'stroke-width': SP * 0.75 }, headG);
  el('circle', { cx: 6.1, cy: -8, r: 0.38, fill: 'currentColor' }, headG);
  line(headG, 'M7.1 -7 l1.6 -0.3 M7.1 -6.6 l1.6 0.3', SD * 0.6);
  el('path', { d: 'M6.9 -7.1 l0.4 0.25 l-0.4 0.25 z', fill: C.rust }, headG);
  // 金魚鉢のヘルメット
  el('circle', { cx: 5, cy: -8, r: 4.1, fill: C.glass, 'fill-opacity': 0.18, stroke: 'currentColor', 'stroke-width': SP * 0.7 }, headG);
  el('path', { d: 'M2.4 -10 Q3 -11.6 4.6 -11.9', fill: 'none', stroke: PAPER, 'stroke-width': 0.5, 'stroke-linecap': 'round' }, headG);

  type Ph = 'idle' | 'out' | 'walk' | 'sit' | 'home' | 'in';
  let ph: Ph = 'idle', pt = 0, now = 0, x = door[0], y = door[1], dir: 1 | -1 = 1, phase = 0, vis = 0, sitK = 0;
  const at = (p: Ph) => { ph = p; pt = now; };
  const sw = spring(10, 2.2);
  const SPEED = 7;
  return {
    get busy() { return ph !== 'idle'; },
    get x() { return x; },
    get y() { return y; },
    start() { if (ph !== 'idle') return false; x = door[0]; y = door[1]; dir = 1; at('out'); openDoor(true); return true; },
    update(t, dt) {
      now = t;
      const e = t - pt;
      let v = 0, sitT = 0;
      switch (ph) {
        case 'idle': vis = 0; break;
        case 'out': if (e > 1.4) { vis = Math.min(1, vis + dt * 2); y = door[1] + 9 * smooth(1.4, 3, e); v = e < 3 ? 3 : 0; } if (e > 3.2) at('walk'); break;
        case 'walk': { const d = walkTo - x; dir = d > 0 ? 1 : -1; v = Math.min(SPEED, 0.5 + Math.abs(d)) * dir; x += v * dt; if (Math.abs(d) < 0.3) at('sit'); break; }
        case 'sit': sitT = e; if (e > 1.2 && e < 1.25) openDoor(false); if (e > 7.5) { at('home'); openDoor(true); } break;
        case 'home': { const d = door[0] - x; dir = d > 0 ? 1 : -1; v = Math.min(SPEED, 0.5 + Math.abs(d)) * dir; x += v * dt; if (Math.abs(d) < 0.3) at('in'); break; }
        case 'in': y = door[1] + 9 * (1 - smooth(0, 1.6, e)); if (e > 0.8) vis = Math.max(0, vis - dt * 2); if (e > 2.2) { openDoor(false); at('idle'); } break;
      }
      phase += Math.abs(v) * dt / 3.2;
      sitK += ((ph === 'sit' && sitT > 0.3 && sitT < 7.1 ? 1 : 0) - sitK) * Math.min(1, dt * 4);
      // 足: 4 本、対角の足をそろえて歩く。座ると後ろ足を折りたたむ
      const L = (x0: number, ph0: number, back: boolean) => {
        const s = Math.sin((phase + ph0) * Math.PI * 2) * Math.min(1, Math.abs(v) / 2);
        const fx = x0 + 1.2 * s, lift = Math.max(0, Math.cos((phase + ph0) * Math.PI * 2)) * 0.8 * Math.min(1, Math.abs(v) / 2);
        if (back && sitK > 0.01) return `M${x0} -4.4 L${f(fx - 1.6 * sitK)} ${f(-lift - 0.8 * sitK)} l${f(2.4 * sitK)} 0`;
        return `M${x0} -4.4 L${f(fx)} ${f(-lift)}`;
      };
      legsBack.setAttribute('d', L(-2.4, 0.5, true) + L(2.6, 0, false));
      legsFront.setAttribute('d', L(-1.6, 0, true) + L(3.4, 0.5, false));
      // 胴: 座ると後ろが下がって、上体が起きる
      const rear = 1.8 * sitK;
      bodyP.setAttribute('d', `M-3.8 ${f(-6.2 + rear)} Q-4.4 ${f(-3.6 + rear * 0.5)} -2 -3.6 L3 -4 Q4.6 -4.4 4.2 -6.4 Q3.6 -8.4 1 -8.2 L-2.4 ${f(-8.2 + rear)} Q-3.8 ${f(-8 + rear)} -3.8 ${f(-6.2 + rear)} Z`);
      // しっぽ: 歩くときは上に、座ると地面でゆっくり左右に振る
      const swish = sw.step(ph === 'sit' ? Math.sin(t * 2.2) * 3 : Math.sin(t * 4) * 1.2, dt);
      const tb: [number, number] = [-3.8, -6.6 + rear];
      const tp = sitK > 0.5 ? `M${f(tb[0])} ${f(tb[1])} Q${f(-7 + swish * 0.3)} ${f(-1 + rear * 0.3)} ${f(-8 + swish)} ${f(-2.4)}` : `M${f(tb[0])} ${f(tb[1])} Q-7 -8 ${f(-6.6 + swish * 0.4)} ${f(-11.4)}`;
      tail.setAttribute('d', tp); tailIn.setAttribute('d', tp);
      // 首: 座っているあいだ、地球のある右上を見上げて、ときどきこちらを見る
      const look = sitK * (sitT > 2 && sitT < 5 ? -22 : 6 * Math.sin(t * 1.3));
      headG.setAttribute('transform', `translate(0 ${f(-1.2 * sitK)}) rotate(${f(look)} 4.6 -5.6)`);
      const hop = Math.abs(v) > 1 ? Math.abs(Math.sin(phase * Math.PI * 2)) * 0.6 : 0;
      fig.setAttribute('transform', `translate(0 ${f(-hop)})`);
      g.setAttribute('opacity', f(vis));
      g.setAttribute('transform', `translate(${f(x)} ${f(y)}) scale(${dir * 0.95} 0.95)`);
    },
  };
}

// ---------------------------------------------------------------- 小さな UFO
export interface Ufo { update(t: number, dt: number): void; start(): boolean; readonly busy: boolean; /** 見えていれば x。 */ readonly x: number | null; readonly y: number }

/** クレーター（cx, cy）の中からふわりと浮かび上がり、灯りをまたたかせ、地面すれすれを左へ右へ。最後は空の彼方へ。 */
export function createUfo(parent: SVGGElement, glowLayer: SVGGElement, glowUrl: string, cx: number, cy: number): Ufo {
  const g = el('g', { opacity: 0, 'pointer-events': 'none' }, parent);
  const beam = el('path', { fill: C.lamp, opacity: 0 }, g);
  const body = el('g', {}, g);
  el('path', { d: 'M-5 -2 Q-4.4 -8.6 0 -8.8 Q4.4 -8.6 5 -2 Z', fill: C.glass, 'fill-opacity': 0.3, stroke: 'currentColor', 'stroke-width': SD * 1.3 }, body);
  // 中にちいさな乗組員（丸い頭と目）
  el('circle', { cx: 0.4, cy: -4.6, r: 1.6, fill: '#b7e39a', stroke: 'currentColor', 'stroke-width': SD }, body);
  el('circle', { cx: 1.1, cy: -4.9, r: 0.35, fill: 'currentColor' }, body);
  line(body, 'M-0.4 -6.1 L-1 -7.6 M1.2 -6 L1.7 -7.6', SD * 0.7);
  solidShape(body, 'M-13 0 Q-11 -3.4 0 -3.6 Q11 -3.4 13 0 Q11 2.6 0 2.8 Q-11 2.6 -13 0 Z', SP * 0.85);
  colourShape(body, 'M-12.2 -0.6 Q0 -2 12.2 -0.6 L12.6 0.4 Q0 -0.8 -12.6 0.4 Z', C.rust, SD);
  line(body, 'M-4 2.6 L-5 4.4 M4 2.6 L5 4.4', SD * 1.2);
  const lights = [-9, -4.5, 0, 4.5, 9].map((x) => el('circle', { cx: x, cy: 1.2, r: 0.75, fill: C.lamp, stroke: 'currentColor', 'stroke-width': SD * 0.6 }, body));
  const gl = glow(glowLayer, glowUrl, 16);

  let T = -1, x = cx, y = cy, vis = 0;
  const DUR = 16;
  // 位置のキー（時刻, x, y）
  const keys: Array<[number, number, number]> = [[0, cx, cy + 2], [2.4, cx, cy - 22], [4.4, cx - 6, cy - 26], [6.6, cx - 120, cy - 34], [8.2, cx - 150, cy - 30], [10.2, cx - 40, cy - 40], [11.6, cx - 10, cy - 60], [16, cx + 330, -60]];
  const at = (t: number): [number, number] => {
    let i = 0; while (i < keys.length - 2 && t > keys[i + 1][0]) i++;
    const a = keys[i], b = keys[i + 1], u = ease(clamp((t - a[0]) / (b[0] - a[0]), 0, 1));
    return [a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
  };
  return {
    get busy() { return T >= 0; },
    get x() { return T >= 0 && T < 11 ? x : null; },
    get y() { return y; },
    start() { if (T >= 0) return false; T = 0; return true; },
    update(t, dt) {
      if (T < 0) { g.setAttribute('opacity', '0'); gl.setAttribute('opacity', '0'); return; }
      T += dt;
      const [px, py] = at(T);
      const hover = T > 2.4 && T < 11.6 ? 1.2 * Math.sin(t * 2.4) : 0;
      const vx = (at(T + 0.05)[0] - px) / 0.05;
      x = px; y = py + hover;
      vis = clamp(Math.min(T / 1.2, (DUR - T) / 1.5), 0, 1);
      const sc = 1.3 * (0.55 + 0.45 * smooth(0, 2.4, T) - 0.4 * smooth(11.6, 16, T));
      g.setAttribute('opacity', f(vis));
      g.setAttribute('transform', `translate(${f(x)} ${f(y)}) scale(${f(sc)})`);
      body.setAttribute('transform', `rotate(${f(clamp(vx * 0.12, -14, 14))})`);
      lights.forEach((l, i) => l.setAttribute('opacity', Math.floor(t * 6 + i) % 5 === 0 ? '1' : '0.35'));
      // 浮かんで止まったあいだ、真下へ淡い光をおろす
      const bk = smooth(2.6, 3.4, T) * (1 - smooth(4.2, 4.8, T)) + smooth(8.2, 8.6, T) * (1 - smooth(9.4, 9.9, T));
      beam.setAttribute('d', `M-4 2 L4 2 L${f(10)} ${f(cy + 2 - y)} L${f(-10)} ${f(cy + 2 - y)} Z`);
      beam.setAttribute('opacity', f(0.28 * bk));
      gl.setAttribute('cx', f(x)); gl.setAttribute('cy', f(y)); gl.setAttribute('opacity', f(vis * (0.5 + 0.4 * bk)));
      if (T > DUR) { T = -1; g.setAttribute('opacity', '0'); gl.setAttribute('opacity', '0'); }
    },
  };
}

// ---------------------------------------------------------------- 岩陰の宇宙生物
export interface Critter { update(t: number, dt: number): void; start(): boolean; readonly busy: boolean }

/**
 * 岩（rocks: 岩の中心 x, 岩のてっぺんの y）の陰から、まるい小さな生き物が顔を出す。
 * 目玉の柄をきょろきょろさせ、まばたきして、引っ込む。隣の岩からもう一度だけのぞいて、いなくなる。
 * layer は岩より奥（先に描く層）に置くこと。
 */
export function createCritter(layer: SVGGElement, rocks: Array<[number, number]>): Critter {
  const g = el('g', { opacity: 0, 'pointer-events': 'none' }, layer);
  const stalks = line(g, '', SD * 1.2);
  const eyes = [0, 1].map(() => el('ellipse', { rx: 1.25, ry: 1.25, fill: PAPER, class: 'pp', stroke: 'currentColor', 'stroke-width': SD }, g));
  const pupils = [0, 1].map(() => el('circle', { r: 0.5, fill: 'currentColor' }, g));
  solidShape(g, 'M-4.6 6 Q-5 -2.6 0 -2.8 Q5 -2.6 4.6 6 Z', SP * 0.8);
  // ほっぺの模様
  el('path', { d: 'M-3.2 0.6 q0.6 -0.5 1.2 0 M2 0.6 q0.6 -0.5 1.2 0', fill: 'none', stroke: C.rust, 'stroke-width': 0.6, 'stroke-linecap': 'round' }, g);
  el('circle', { cx: -1.4, cy: 2.4, r: 0.5, fill: C.rust, opacity: 0.7 }, g);
  el('circle', { cx: 1.6, cy: 3.2, r: 0.4, fill: C.rust, opacity: 0.7 }, g);

  let T = -1;
  const LEN = 11;
  return {
    get busy() { return T >= 0; },
    start() { if (T >= 0) return false; T = 0; return true; },
    update(t, dt) {
      if (T < 0) return;
      T += dt;
      // 1 つめの岩（0〜6.5 秒）、2 つめの岩（7.5〜LEN 秒）
      const first = T < 7;
      const [rx, ry] = rocks[first ? 0 : 1];
      const u = first ? T : T - 7.2;
      const span = first ? 6.4 : 3.4;
      // 顔を出す量（0 = 岩の陰に隠れている）: いちど少し、つぎにもう少し
      const peek = first
        ? 0.45 * smooth(0.4, 1.0, u) + 0.55 * smooth(1.8, 2.4, u) - smooth(span - 0.6, span, u)
        : smooth(0, 0.5, u) - smooth(span - 0.4, span, u);
      const dy = 7.5 - 9 * clamp(peek, 0, 1);
      const side = first ? (u > 4.4 ? 4 * smooth(4.4, 4.9, u) : 0) : 0;
      g.setAttribute('opacity', T < LEN && peek > 0.01 ? '1' : '0');
      g.setAttribute('transform', `translate(${f(rx + side)} ${f(ry - 3 + dy)}) scale(0.9)`);
      // 目玉: 柄の先がきょろきょろ（左、右、こちら）
      const look = first ? (u < 2.6 ? -1 : u < 3.6 ? 1 : 0) : Math.sin(u * 3);
      const blink = (u % 2.3) < 0.12;
      const E = [-1.6, 1.6].map((ox, i): [number, number] => [ox + 0.8 * look + 0.4 * Math.sin(t * 3 + i), -5.6 + 0.3 * Math.sin(t * 2.6 + i * 2)]);
      stalks.setAttribute('d', E.map((p, i) => `M${i ? 1 : -1} -2.6 Q${f(p[0] * 0.6)} ${f(-4)} ${f(p[0])} ${f(p[1] + 1)}`).join(' '));
      E.forEach((p, i) => {
        eyes[i].setAttribute('cx', f(p[0])); eyes[i].setAttribute('cy', f(p[1]));
        eyes[i].setAttribute('ry', blink ? '0.2' : '1.25');
        pupils[i].setAttribute('cx', f(p[0] + 0.5 * look)); pupils[i].setAttribute('cy', f(p[1] + 0.2));
        pupils[i].setAttribute('opacity', blink ? '0' : '1');
      });
      if (T > LEN) { T = -1; g.setAttribute('opacity', '0'); }
    },
  };
}
