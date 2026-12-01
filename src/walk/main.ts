// 歩行確認ページ: 3 体が同じ月面を、それぞれの歩き方で行き来する。
// クリックすると立ち止まって挨拶し、また歩き出す。
//  ?debug        rAF を止めて window.__step(秒) で進める。window.__press(i) でクリックと同じ動作。
//  ?only=a       1 体だけ（a / b / c）
//  キー 1 / 2 / 3 でも各飛行士に挨拶できる。
import { el, inkDefs, run } from '../../lib/ink.ts';
import { C } from '../theme/palette.ts';
import { createLunarStage } from '../stage/lunar.ts';
import { designA, designB, designC } from '../astronaut/designs/index.ts';
import { Stroll } from '../astronaut/stroll.ts';
import type { AstronautDesign } from '../astronaut/types.ts';

const W = 640, H = 320, HORIZON = 178;
const MARGIN = 70;

// 奥から手前へ: 奥ほど小さく、地面が上。向きと出発位置はばらばらに。
interface Lane { design: AstronautDesign; y: number; scale: number; dir: 1 | -1; x: number; stopTime: number; startTime: number }
const lanes: Lane[] = [
  { design: designA, y: 232, scale: 0.78, dir: 1, x: 90, stopTime: 0.7, startTime: 0.8 },
  { design: designC, y: 264, scale: 0.9, dir: -1, x: 470, stopTime: 0.8, startTime: 1.0 },
  { design: designB, y: 300, scale: 1.02, dir: 1, x: 250, stopTime: 1.1, startTime: 1.4 },
];
const only = new URLSearchParams(location.search).get('only');

const card = document.querySelector<HTMLElement>('#card')!;
const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': '月面を歩く3人の宇宙飛行士' });
svg.style.color = C.ink;
svg.style.setProperty('--paper', C.paper);
card.append(svg);
const { defs, filter } = inkDefs(svg, 'walk');
const scene = el('g', { filter }, svg);
const stage = createLunarStage(svg, defs, scene, { width: W, height: H, horizon: HORIZON, uid: 'walk', seed: 12 });

const strolls = lanes
  .filter((l) => !only || l.design.id === only)
  .map((l, i) => {
    const astro = l.design.create(scene, { defs, uid: `walk-${l.design.id}${i}` });
    return { id: l.design.id, s: new Stroll(astro, { x: l.x, y: l.y, dir: l.dir, scale: l.scale, minX: -MARGIN, maxX: W + MARGIN, stopTime: l.stopTime, startTime: l.startTime }) };
  });

const byKey: Record<string, string> = { '1': 'a', '2': 'b', '3': 'c' };
addEventListener('keydown', (e) => { const id = byKey[e.key]; strolls.find((x) => x.id === id)?.s.press(); });

declare global { interface Window { __press?: (i: number) => void } }
window.__press = (i) => strolls[i]?.s.press();

run((t, dt) => {
  stage.update(t);
  for (const { s } of strolls) s.step(t, dt);
});
