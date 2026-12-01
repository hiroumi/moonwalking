// 宇宙飛行士で共有する部品: 図形の土台（影・レイヤー・当たり判定）、脚とブーツ、腕と手袋、灯りのにじみ。
import { el, pen, shape, limb, pt, f, PAPER, INK, PEN, type Vec, type Pt, type Limb } from '../../lib/ink.ts';
import { C } from '../theme/palette.ts';
import type { BodyPose } from './rig.ts';

export const rot = (p: Pt, c: Pt, deg: number): Vec => {
  const r = (deg * Math.PI) / 180, co = Math.cos(r), s = Math.sin(r), dx = p[0] - c[0], dy = p[1] - c[1];
  return [c[0] + dx * co - dy * s, c[1] + dx * s + dy * co];
};
export const lerpV = (a: Pt, b: Pt, t: number): Vec => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

export function ellipse(parent: Element, cx: number, cy: number, rx: number, ry: number, fill: string = PAPER, w = PEN): SVGEllipseElement {
  return el('ellipse', { cx, cy, rx, ry, fill, stroke: INK, 'stroke-width': w }, parent);
}
export const moveTo = (e: SVGEllipseElement | SVGCircleElement, p: Pt): void => { e.setAttribute('cx', f(p[0])); e.setAttribute('cy', f(p[1])); };

/** 図形の土台。上半身は back / front の 2 層で、脚の層を挟む。 */
export interface Scaffold {
  g: SVGGElement;
  back: SVGGElement;
  legs: SVGGElement;
  front: SVGGElement;
  /** 上半身を腰に追従させる（dx, dy）＋ pivot まわりの傾き。 */
  setUpper(dx: number, dy: number, lean: number, pivot: Pt): void;
  /** 跳ぶと影が小さく薄くなる。 */
  setShadow(lift: number, rx: number): void;
  /** 全身（上半身と脚）を pivot まわりに回す（転ぶとき）。 */
  setWhole(deg: number, pivot: Pt): void;
}

export function scaffold(parent: SVGGElement, label: string): Scaffold {
  const g = el('g', { class: 'astronaut', role: 'button', 'aria-label': label, style: 'cursor:pointer' }, parent);
  // 足もとの影: 光は左上から。右へ少しずれた淡い影と、足もとの濃い接地影
  const shadow = el('ellipse', { cx: 44, cy: 120.6, rx: 15, ry: 2, fill: C.shadow, opacity: 0.55 }, g);
  const contact = el('ellipse', { cx: 41, cy: 120.3, rx: 9, ry: 1.1, fill: C.shadow }, g);
  const whole = el('g', {}, g);
  const back = el('g', {}, whole), legs = el('g', {}, whole), front = el('g', {}, whole);
  el('rect', { x: 10, y: 6, width: 62, height: 118, fill: 'transparent', 'pointer-events': 'all' }, g);
  return {
    g, back, legs, front,
    setUpper(dx, dy, lean, pivot) {
      const tr = `translate(${f(dx)} ${f(dy)}) rotate(${f(lean)} ${f(pivot[0])} ${f(pivot[1])})`;
      back.setAttribute('transform', tr); front.setAttribute('transform', tr);
    },
    setWhole(deg, pivot) {
      whole.setAttribute('transform', Math.abs(deg) < 0.01 ? '' : `rotate(${f(deg)} ${f(pivot[0])} ${f(pivot[1])})`);
    },
    setShadow(lift, rx) {
      const k = Math.max(0.45, 1 - lift / 22);
      shadow.setAttribute('rx', f(rx * 1.15 * k)); shadow.setAttribute('opacity', f(0.5 * k));
      contact.setAttribute('rx', f(rx * 0.6 * k)); contact.setAttribute('opacity', f(lift > 0.5 ? 0.3 * k : 0.85));
    },
  };
}

export interface BootSpec { len: number; shaft: number; sole: number }

/** 丸いムーンブーツ。足首を中心に pitch 度（つま先下向きが正）回す。 */
export function boot(node: SVGPathElement, cuff: SVGPathElement, ankle: Pt, pitch: number, b: BootSpec): void {
  const { len: L, shaft: h, sole: g } = b;
  const S = (x: number, y: number) => pt(rot([ankle[0] + x, ankle[1] + y], ankle, pitch));
  node.setAttribute('d', `M${S(-3.4, -h)} L${S(-3.9, g - 2.4)} Q${S(-4.1, g)} ${S(-1.8, g)} L${S(L - 2.6, g)} Q${S(L + 0.7, g)} ${S(L + 0.3, g - 2.4)} Q${S(L - 0.4, g - 4.6)} ${S(3, -h * 0.1)} L${S(2.9, -h)} Z`);
  cuff.setAttribute('d', `M${S(-3.5, -h + 1.4)} L${S(2.9, -h + 1.4)} M${S(-3.9, g - 1.5)} L${S(L - 0.4, g - 1.5)}`);
}

/** 脚 2 本＋ブーツ。前に出ている脚を上に描く。 */
export function legSet(parent: SVGGElement, width: number, b: BootSpec) {
  const legs = [0, 1].map(() => {
    const g = el('g', {}, parent);
    const l = limb(g, width);
    const bt = shape(g);
    const cuff = pen(g, PEN * 0.5);
    return { g, l, bt, cuff };
  });
  return {
    draw(p: BodyPose): void {
      p.feet.forEach((fo, i) => {
        const L = legs[i];
        L.l.draw([p.hip, fo.knee, fo.ankle], [0.3, 0.8]);
        boot(L.bt, L.cuff, fo.ankle, fo.pitch, b);
      });
      parent.appendChild(legs[p.front].g);
    },
  };
}

/** 腕（開いた二本線）＋ミトン型の手袋。 */
export function armSet(parent: SVGGElement, width: number, glove: number) {
  const l: Limb = limb(parent, width);
  const hand = ellipse(parent, 0, 0, glove, glove * 1.05);
  return {
    draw(j: readonly Vec[]): void {
      l.draw(j, [0.2, 0.5]);
      moveTo(hand, j[j.length - 1]);
    },
  };
}

export { glowFill, glow } from '../theme/light.ts';

/** 拡大したグループ内の線幅を割り戻して、全体で同じペン幅に保つ。 */
export function keepPen(g: Element, scale: number): void {
  g.querySelectorAll('[stroke-width]').forEach((n) => {
    n.setAttribute('stroke-width', f(Number(n.getAttribute('stroke-width')) / scale));
  });
}
