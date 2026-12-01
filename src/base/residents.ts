// 3 人の住人と、それぞれの仕事。
//  A ガラス玉の探検家: 灯台のそばの岩石群をめぐり、岩を観察し、ときどきサンプルを採る
//  B おまんじゅう整備士: 停まっているローバーのボンネットを点検し、郵便局のアンテナを見上げて点検し、家の計器を確かめる
//  C ランタン持ちの見張り番: 基地の手前から小道をたどって灯台まで巡回し、灯台の下でランタンを高く掲げる
import { seeded } from '../../lib/motion.ts';
import { designA, designB, designC } from '../astronaut/designs/index.ts';
import { Routine, type Stop } from '../actors/routine.ts';
import { PATROL, EXPLORE, MECH_Y, MECH_SCALE, EARTH, along } from './layout.ts';
import { Picker, register } from '../interaction/actions.ts';
import type { Rover } from '../props/rover.ts';
import type { Lighthouse } from '../props/lighthouse.ts';

export interface ResidentHooks { rover: Rover; lighthouse: Lighthouse }
export interface Residents { all: Routine[]; groups: SVGGElement[] }

export function createResidents(layer: SVGGElement, defs: SVGDefsElement, h: ResidentHooks): Residents {
  const rnd = seeded(23);
  const gA = document.createElementNS('http://www.w3.org/2000/svg', 'g'), gB = gA.cloneNode() as SVGGElement, gC = gA.cloneNode() as SVGGElement;
  layer.append(gA, gB, gC);

  // 発射場（右）の整備塔と重ならないよう、灯台のそばの岩石群だけをめぐる
  const rocks = [548, 576, 612, 640];
  let lastRock = 612;
  // クリックで選ばれるアクション（v5）。'skyward' は探検家・整備士では周りの出来事への反応にだけ使う
  const pickA = new Picker(['greet', 'salute', 'jump', 'telescope', 'point']);
  const pickB = new Picker(['greet', 'tools', 'tumble', 'exercise']);
  const pickC = new Picker(['greet', 'swing', 'bow', 'skyward']);
  const explorer = new Routine(designA.create(gA, { defs, uid: 'base-a' }), {
    x: 600, dir: 1, stopTime: 0.7, startTime: 0.8,
    pick: () => pickA.pick(),
    faceFor: (a) => (a === 'point' ? EARTH.x : null),
    ground: (x) => along(EXPLORE, x),
    next: () => {
      let x = lastRock;
      while (x === lastRock) x = rocks[Math.floor(rnd() * rocks.length)];
      lastRock = x;
      const sample = rnd() < 0.4;
      return { x: x + rnd(-6, 6), face: rnd() < 0.5 ? 1 : -1, stay: sample ? 7.5 : rnd(5, 9), task: sample ? 'sample' : 'observe' };
    },
  });

  let turn = 0;
  const mechanic = new Routine(designB.create(gB, { defs, uid: 'base-b' }), {
    x: 188, y: MECH_Y, scale: MECH_SCALE, dir: -1, stopTime: 1.1, startTime: 1.4,
    pick: () => pickB.pick(),
    next: (r) => {
      // ローバーが停まっていれば、まずボンネット（前側）を点検しにいく
      if (h.rover.parked && Math.abs(h.rover.x + 44 - r.x) > 8 && turn % 2 === 0) { turn++; return { x: h.rover.x + 44, face: -1, stay: rnd(8, 12), task: 'inspect' }; }
      turn++;
      return rnd() < 0.5
        ? { x: 50, face: 1, stay: rnd(7, 10), task: 'lookup' }   // 郵便局のアンテナ
        : { x: 190, face: -1, stay: rnd(6, 9), task: 'inspect' }; // 家の計器
    },
  });

  const loop: Array<() => Stop> = [
    () => ({ x: 70, face: 1, stay: rnd(5, 7), task: 'watch' }),
    () => ({ x: 300 + rnd(-10, 10), stay: rnd(3, 4), task: 'watch' }),
    () => ({ x: 556, face: 1, stay: 9, task: 'beacon', onArrive: () => h.lighthouse.hello() }),
    () => ({ x: 430 + rnd(-10, 10), face: -1, stay: rnd(3, 4), task: 'watch' }),
  ];
  let leg = 0;
  const watcher = new Routine(designC.create(gC, { defs, uid: 'base-c' }), {
    x: 240, dir: 1, stopTime: 0.8, startTime: 1.0,
    pick: () => pickC.pick(),
    ground: (x) => along(PATROL, x),
    next: () => loop[leg++ % loop.length](),
  });

  // デバッグ用に登録（__act('explorer', 'salute') など）
  const names = ['explorer', 'mechanic', 'watcher'];
  [explorer, mechanic, watcher].forEach((r, i) => register(names[i], {
    actions: r.astro.actions,
    perform: (a) => r.react(a, r.o.faceFor?.(a) ?? null),
  }));
  return { all: [explorer, mechanic, watcher], groups: [gA, gB, gC] };
}
