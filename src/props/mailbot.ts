// 郵便配達ロボット（v5）: 郵便局の扉から出てきて、手紙を家の玄関まで届け、また局へ戻る小さなロボット。
// ポストのような錆色の丸屋根、胴の投函口、一つ目のランプ、旗つきのアンテナ、小さな二輪。
// 手紙は頭の上に載せて運ぶ。坂のない月面を、低重力でぴょこぴょこ跳ねながら転がっていく。
import { el, f } from '../../lib/ink.ts';
import { clamp, ease } from '../../lib/motion.ts';
import { C } from '../theme/palette.ts';
import { glow } from '../theme/light.ts';
import { SP, SD, line, solidShape, colourShape } from './kit.ts';

export interface Mailbot {
  update(t: number, dt: number): void;
  /** 出発する（配達中なら false）。 */
  start(): boolean;
  readonly busy: boolean;
  readonly y: number;
  readonly g: SVGGElement;
}

export interface MailbotRoute {
  /** 出入りする扉の x と足元の y。 */
  home: [number, number];
  /** 届け先の x と足元の y。 */
  dest: [number, number];
  /** 局の扉、届け先の扉。 */
  openHome(open: boolean): void;
  openDest(open: boolean): void;
}

export function createMailbot(parent: SVGGElement, glowLayer: SVGGElement, glowUrl: string, R: MailbotRoute): Mailbot {
  const g = el('g', { opacity: 0, 'pointer-events': 'none' }, parent);
  el('ellipse', { cx: 0.6, cy: 0.3, rx: 5, ry: 0.9, fill: C.shadow, opacity: 0.8 }, g);
  const body = el('g', {}, g);
  // 二輪
  const wheels = [-2.6, 2.6].map((x) => { el('circle', { cx: x, cy: -1.5, r: 1.5, fill: '#fdfdfc', class: 'pp', stroke: 'currentColor', 'stroke-width': SD }, body); return line(body, '', SD * 0.8); });
  // 胴（ポストのかたち）
  solidShape(body, 'M-4 -2.6 L-4 -9 Q-4 -12.6 0 -12.6 Q4 -12.6 4 -9 L4 -2.6 Z', SP * 0.8);
  colourShape(body, 'M-4 -9 Q-4 -12.6 0 -12.6 Q4 -12.6 4 -9 Z', C.rust, SP * 0.8);
  line(body, 'M-2 -6.6 L1.4 -6.6', SP * 0.8);
  const eye = el('circle', { cx: 2.2, cy: -10.4, r: 0.75, fill: C.lamp, stroke: 'currentColor', 'stroke-width': SD * 0.7 }, body);
  // アンテナと小旗
  line(body, 'M-1.4 -12.4 L-2 -16.4', SD);
  colourShape(body, 'M-2 -16.4 L0.6 -15.8 L-1.8 -14.8 Z', C.lamp, SD * 0.7);
  // 頭に載せた手紙
  const letter = el('g', {}, body);
  el('rect', { x: -2.6, y: -15.6, width: 5.2, height: 3, fill: '#fdfdfc', class: 'pp', stroke: 'currentColor', 'stroke-width': SD }, letter);
  line(letter, 'M-2.6 -15.6 L0 -13.8 L2.6 -15.6', SD * 0.7);
  const eg = glow(glowLayer, glowUrl, 4);

  type Ph = 'idle' | 'out' | 'go' | 'give' | 'back' | 'in';
  let ph: Ph = 'idle', pt = 0, now = 0, x = R.home[0], y = R.home[1], dir = 1, roll = 0, vis = 0, hasLetter = true;
  const at = (p: Ph) => { ph = p; pt = now; };
  const SPEED = 9;
  return {
    g,
    get busy() { return ph !== 'idle'; },
    get y() { return y; },
    start() { if (ph !== 'idle') return false; at('out'); R.openHome(true); hasLetter = true; x = R.home[0]; y = R.home[1]; return true; },
    update(t, dt) {
      now = t;
      const e = t - pt;
      let v = 0;
      switch (ph) {
        case 'idle': vis = 0; break;
        case 'out': // 扉が開いて、中から転がり出てくる（扉の前へ少し下りる）
          if (e > 1.2) { vis = Math.min(1, vis + dt * 2.5); y = R.home[1] + 8 * ease(clamp((e - 1.2) / 1.4, 0, 1)); v = e < 2.6 ? 3 : 0; }
          if (e > 2.8) { R.openHome(false); at('go'); }
          break;
        case 'go': case 'back': {
          const tx = ph === 'go' ? R.dest[0] : R.home[0];
          const d = tx - x; dir = d > 0 ? 1 : -1;
          v = Math.sign(d) * Math.min(SPEED, 0.6 + Math.abs(d) * 1.2);
          x += v * dt;
          const ty = (ph === 'go' ? R.dest[1] : R.home[1]) + 8;
          y += clamp(ty - y, -dt * 3, dt * 3);
          if (Math.abs(d) < 0.3) {
            if (ph === 'go') { at('give'); R.openDest(true); } else { at('in'); R.openHome(true); }
          }
          break;
        }
        case 'give': // 玄関の前で手紙を差し出し、扉の中へ（手紙が消える）、ぺこり
          if (e > 1.6 && hasLetter) hasLetter = false;
          if (e > 3.4) { R.openDest(false); at('back'); }
          break;
        case 'in':
          y = R.home[1] + 8 * (1 - ease(clamp(e / 1.4, 0, 1)));
          if (e > 1.0) vis = Math.max(0, vis - dt * 2.5);
          if (e > 2.4) { R.openHome(false); at('idle'); }
          break;
      }
      roll += (v * dt) / 1.5;
      // 低重力のはずみ: 走るあいだ小さく跳ねる
      const hop = Math.abs(v) > 1 ? Math.abs(Math.sin(t * 6.5)) * 1.1 : 0;
      const bow = ph === 'give' ? Math.sin(Math.PI * clamp((e - 1.2) / 1.2, 0, 1)) * 14 : 0;
      body.setAttribute('transform', `translate(0 ${f(-hop)}) rotate(${f(bow * dir - v * 0.5)} 0 -1)`);
      wheels.forEach((n, i) => { const c = i ? 2.6 : -2.6, a = roll; n.setAttribute('d', `M${f(c + 1.2 * Math.cos(a))} ${f(-1.5 + 1.2 * Math.sin(a))} L${f(c - 1.2 * Math.cos(a))} ${f(-1.5 - 1.2 * Math.sin(a))}`); });
      letter.setAttribute('opacity', hasLetter ? '1' : '0');
      letter.setAttribute('transform', ph === 'give' && hasLetter ? `translate(${f(2.4 * ease(clamp((e - 0.3) / 1, 0, 1)))} 3)` : '');
      g.setAttribute('opacity', f(vis));
      g.setAttribute('transform', `translate(${f(x)} ${f(y)}) scale(${dir} 1)`);
      const blink = (t % 3.1) < 0.12 ? 0.2 : 1;
      eye.setAttribute('fill-opacity', f(blink));
      eg.setAttribute('cx', f(x + dir * 2.2)); eg.setAttribute('cy', f(y - 10.4 - hop)); eg.setAttribute('opacity', f(0.7 * vis * blink));
    },
  };
}
