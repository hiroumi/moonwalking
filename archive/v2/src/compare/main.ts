// 宇宙飛行士デザイン案の比較ページ。各案を同じ縮尺・同じ月面に立たせる。
//  ?design=b   1 案だけ大きく表示
//  ?debug      rAF を止めて window.__step(秒) で進める（キャプチャ用）。window.__greet(i) で反応を起動。
import { el, inkDefs, place, run } from '../../lib/ink.ts';
import { C } from '../theme/palette.ts';
import { createLunarStage } from '../stage/lunar.ts';
import { designs } from '../astronaut/designs/index.ts';
import type { Astronaut } from '../astronaut/types.ts';

const W = 300, H = 375, GROUND = 322, SCALE = 1.6;
const only = new URLSearchParams(location.search).get('design');
const list = only ? designs.filter((d) => d.id === only) : designs;
const grid = document.querySelector<HTMLElement>('#grid')!;
if (only) grid.classList.add('solo');

const cards = list.map((d, i) => {
  const fig = document.createElement('figure');
  fig.className = 'design';
  const card = document.createElement('div');
  card.className = 'card';
  card.tabIndex = 0;
  const cap = document.createElement('figcaption');
  cap.innerHTML = `<b>${d.label}</b> ${d.name}<small>${d.blurb}</small>`;
  fig.append(card, cap);
  grid.append(fig);

  const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': `${d.label} ${d.name}` });
  svg.style.color = C.ink;
  svg.style.setProperty('--paper', C.paper);
  card.append(svg);
  const uid = `d${d.id}${i}`;
  const { defs, filter } = inkDefs(svg, uid);
  const scene = el('g', { filter }, svg);
  const stage = createLunarStage(svg, defs, scene, { width: W, height: H, horizon: 252, uid, seed: 5 + i * 7 });
  const astro: Astronaut = d.create(scene, { defs, uid });
  place(astro.g, W / 2, GROUND, 1, SCALE);
  astro.g.addEventListener('pointerdown', () => astro.greet());
  card.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); astro.greet(); } });
  return { stage, astro };
});

declare global { interface Window { __greet?: (i: number) => void } }
window.__greet = (i) => cards[i]?.astro.greet();

run((t, dt) => {
  for (const c of cards) {
    c.stage.update(t);
    c.astro.update({ t, dt, phase: 0, go: 0 });
  }
});
