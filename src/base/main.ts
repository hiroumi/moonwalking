// 月面基地の一角: 郵便局・丸窓の家・修理工房・天文台・灯台と、そこで暮らす 3 人。
//  ?debug      rAF を止めて window.__step(秒) で進める。window.__press(i) で住人 i をクリックしたのと同じ動作。
//  ?still      1 コマだけ描く
import { el, inkDefs, run } from '../../lib/ink.ts';
import { C } from '../theme/palette.ts';
import { glowFill } from '../theme/light.ts';
import { createSky } from '../stage/sky.ts';
import { createGround } from '../stage/ground.ts';
import { rock, crater, signpost, cable, footprints } from '../props/terrain.ts';
import { createPostOffice } from '../props/postoffice.ts';
import { createHouse } from '../props/house.ts';
import { createWorkshop } from '../props/workshop.ts';
import { createRobot } from '../props/robot.ts';
import { createRover } from '../props/rover.ts';
import { createLighthouse } from '../props/lighthouse.ts';
import { createObservatory } from '../props/observatory.ts';
import { createResidents } from './residents.ts';
import { label } from '../props/kit.ts';

const W = 800, H = 400;
const EARTH = { x: 690, y: 76, r: 19 };

const card = document.querySelector<HTMLElement>('#card')!;
const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': '月面基地の一角。郵便局、丸窓の家、修理工房、天文台、灯台と、3人の宇宙飛行士' });
svg.style.color = C.ink;
svg.style.setProperty('--paper', C.paper);
card.append(svg);
const { defs, filter } = inkDefs(svg, 'base');
const glowUrl = glowFill(defs, 'base-glow');

// --- レイヤー（奥から手前へ）。空とグローはインクの揺らぎフィルタの外。
const skyL = el('g', {}, svg);
// 地面から下をすこし下げて、空の余白を広くとる（空とグローは同じだけずらす）
const SHIFT = 16;
const scene = el('g', { filter, transform: `translate(0 ${SHIFT})` }, svg);
const groundL = el('g', {}, scene);
const farL = el('g', {}, scene);      // 天文台・灯台・遠くの小物
const explorerL = el('g', {}, scene); // A（中景）
const baseL = el('g', {}, scene);     // 郵便局・家・工房・標識
const robotL = el('g', {}, scene);
const roverL = el('g', {}, scene);
const mechanicL = el('g', {}, scene); // B
const watcherL = el('g', {}, scene);  // C（いちばん手前）
const frontL = el('g', {}, scene);    // 手前の岩
const airL = el('g', {}, scene);      // 空を渡る封筒
const glowL = el('g', { style: 'mix-blend-mode: screen; pointer-events: none', transform: `translate(0 ${SHIFT})` }, svg);
const hintL = el('g', { 'pointer-events': 'none' }, svg);

// --- 背景
const sky = createSky(skyL, defs, { width: W, height: H, horizon: 205 + SHIFT, uid: 'base', earth: EARTH });
createGround(groundL, { width: W, height: H });

// --- 遠景・中景
const observatory = createObservatory(farL, glowL, glowUrl, 412, 185);
const lighthouse = createLighthouse(farL, glowL, defs, glowUrl, 604, 232);
crater(farL, 420, 252, 10, 1.4);
crater(farL, 742, 286, 14, 2);
rock(farL, 548, 258, 9, 4, 4);
rock(farL, 770, 262, 7, 3, 5);

// --- 基地（左〜中央）
const post = createPostOffice(baseL, airL, glowL, glowUrl, svg, 34, 284, [EARTH.x, EARTH.y - SHIFT]);
cable(baseL, [[110, 285], [118, 289], [130, 287]]);
const house = createHouse(baseL, glowL, glowUrl, 160, 282);
cable(baseL, [[205, 283], [214, 288], [226, 286]]);
const workshop = createWorkshop(baseL, glowL, glowUrl, 228, 286);
signpost(baseL, 522, 306, '静かの海 第3基地', 'ここより居住区');
footprints(baseL, 136, 288, 150, 340, 9);
footprints(baseL, 520, 300, 600, 272, 10);
crater(baseL, 150, 330, 18, 2.4);
crater(baseL, 566, 336, 26, 3.4);

const robot = createRobot(robotL, glowL, glowUrl, 248, 300, 298, 0.78);
const rover = createRover(roverL, glowL, defs, glowUrl, 396, 452, 314);

// --- 手前
rock(frontL, 36, 376, 30, 10, 1);
rock(frontL, 84, 384, 13, 5, 2);
rock(frontL, 726, 366, 26, 9, 3);
rock(frontL, 764, 377, 10, 4, 6);
rock(frontL, 604, 362, 8, 3, 7);

const residents = createResidents({ far: explorerL, mid: mechanicL, near: watcherL }, defs, rover);

// ひとことの案内（カードの中、地面の色に溶けるくらい淡く）
const hint = label(hintL, 16, 20, '人や乗りもの、窓やアンテナ、灯台や星空にふれてみてください', 7, 'start');
hint.setAttribute('fill', C.star);
hint.setAttribute('opacity', '0.4');
hint.setAttribute('font-style', 'italic');

declare global { interface Window { __press?: (i: number) => void } }
window.__press = (i) => residents[i]?.press();
// 検証用: 住人の状態をのぞけるように
(window as unknown as { __residents: unknown }).__residents = residents;

run((t, dt) => {
  sky.update(t, dt);
  observatory.update(t, dt);
  lighthouse.update(t, dt);
  post.update(t, dt);
  house.update(t, dt);
  workshop.update(t, dt);
  robot.update(t, dt);
  rover.update(t, dt);
  for (const r of residents) r.step(t, dt);
});
