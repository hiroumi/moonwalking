// シーン内の操作: タップ（クリック）とドラッグ。座標は svg の viewBox 単位で返す。
import { el } from '../../lib/ink.ts';

export type P2 = [number, number];

export function svgPoint(svg: SVGSVGElement, e: PointerEvent): P2 {
  const m = svg.getScreenCTM();
  if (!m) return [0, 0];
  const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
  return [p.x, p.y];
}

/** クリックで反応する。title はツールチップ（読み上げ用にも）。 */
export function onTap(node: Element, fn: () => void, title?: string): void {
  (node as SVGElement).style.cursor = 'pointer';
  node.addEventListener('pointerdown', (e) => { e.stopPropagation(); fn(); });
  if (title) el('title', {}, node).textContent = title;
}

export interface DragHandlers {
  start?(p: P2): void;
  move(p: P2, dx: number, dy: number): void;
  /** moved = false ならクリック扱い。 */
  end?(moved: boolean): void;
}

/** ドラッグ（ポインタキャプチャ付き）。3 単位未満しか動かなければクリックとして end(false)。 */
export function onDrag(node: Element, svg: SVGSVGElement, h: DragHandlers, title?: string): void {
  (node as SVGElement).style.cursor = 'grab';
  if (title) el('title', {}, node).textContent = title;
  let origin: P2 | null = null, last: P2 = [0, 0], moved = false;
  node.addEventListener('pointerdown', (ev) => {
    const e = ev as PointerEvent;
    e.stopPropagation();
    (node as Element).setPointerCapture(e.pointerId);
    origin = last = svgPoint(svg, e); moved = false;
    h.start?.(origin);
  });
  node.addEventListener('pointermove', (ev) => {
    if (!origin) return;
    const p = svgPoint(svg, ev as PointerEvent);
    if (Math.hypot(p[0] - origin[0], p[1] - origin[1]) > 3) moved = true;
    h.move(p, p[0] - last[0], p[1] - last[1]);
    last = p;
  });
  const done = () => { if (origin) { origin = null; h.end?.(moved); } };
  node.addEventListener('pointerup', done);
  node.addEventListener('pointercancel', done);
}
