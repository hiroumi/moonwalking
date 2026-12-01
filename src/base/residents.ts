// 3 人の住人とその日課。
//  A ガラス玉の探検家: 基地から少し離れた灯台のクレーターあたりを、あちこち探査して回る
//  B おまんじゅう整備士: 工房の前の設備と、ローバーを行き来して点検する
//  C ランタン持ちの見張り番: 基地の手前を端から端まで、静かに巡回する
import { seeded } from '../../lib/motion.ts';
import { designA, designB, designC } from '../astronaut/designs/index.ts';
import { Routine } from '../actors/routine.ts';
import type { Rover } from '../props/rover.ts';

export interface ResidentLayers { far: SVGGElement; mid: SVGGElement; near: SVGGElement }

export function createResidents(L: ResidentLayers, defs: SVGDefsElement, rover: Rover): Routine[] {
  const rnd = seeded(23);

  const explorer = new Routine(designA.create(L.far, { defs, uid: 'base-a' }), {
    x: 600, y: 266, scale: 0.42, dir: 1, stopTime: 0.7, startTime: 0.8,
    next: (r) => {
      let x = r.x;
      while (Math.abs(x - r.x) < 45) x = rnd(540, 770);
      return { x, stay: rnd(5, 9), work: rnd() < 0.8 };
    },
  });

  let toRover = true;
  const mechanic = new Routine(designB.create(L.mid, { defs, uid: 'base-b' }), {
    x: 352, y: 328, scale: 0.52, dir: -1, stopTime: 1.1, startTime: 1.4,
    next: () => {
      toRover = !toRover;
      return toRover
        ? { x: rover.x - 40, face: 1, stay: rnd(7, 11), work: true }
        : { x: 350, face: -1, stay: rnd(6, 9), work: true };
    },
  });

  const route = [60, 250, 470];
  let leg = 0, step = 1;
  const watcher = new Routine(designC.create(L.near, { defs, uid: 'base-c' }), {
    x: 250, y: 358, scale: 0.56, dir: 1, stopTime: 0.8, startTime: 1.0,
    next: () => {
      if (leg + step < 0 || leg + step >= route.length) step = -step;
      leg += step;
      return { x: route[leg] + rnd(-12, 12), stay: rnd(3, 5), work: true };
    },
  });

  return [explorer, mechanic, watcher];
}
