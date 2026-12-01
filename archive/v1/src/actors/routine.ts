// 住人の日課: 目的地まで歩く → 減速して着く → その場で作業（探査・点検・見張り）→ 次の目的地へ。
// クリックされたら、いまの動きを中断して立ち止まり、挨拶してから、元の日課に戻る。
// 位置は gait.speed × 縮尺 × go で進めるので足は滑らない。減速距離も同じ式から求めて、目的地にぴたりと止まる。
import { place } from '../../lib/ink.ts';
import { ease } from '../../lib/motion.ts';
import type { Astronaut } from '../astronaut/types.ts';

export interface Stop {
  x: number;
  /** 着いたら向く方向（省略時は歩いてきた向きのまま）。 */
  face?: 1 | -1;
  /** その場にいる秒数。 */
  stay: number;
  /** その場で作業ポーズをとるか。 */
  work?: boolean;
}

export interface RoutineOptions {
  x: number;
  /** 足元の y（シーン座標）。 */
  y: number;
  scale: number;
  dir?: 1 | -1;
  /** 次の目的地を決める（日課）。 */
  next: (r: Routine) => Stop;
  stopTime?: number;
  startTime?: number;
}

type Mode = 'travel' | 'arrive' | 'stay';

export class Routine {
  x: number;
  dir: 1 | -1;
  phase = 0;
  private g = 0;
  private act = 0;
  private mode: Mode = 'stay';
  private stop: Stop;
  private timer = 0;
  private greet: 'none' | 'halt' | 'greeting' | 'after' = 'none';
  private after = 0;

  constructor(readonly astro: Astronaut, readonly o: RoutineOptions) {
    this.x = o.x;
    this.dir = o.dir ?? 1;
    this.stop = { x: o.x, stay: 1 };
    astro.g.addEventListener('pointerdown', (e) => { e.stopPropagation(); this.press(); });
  }

  press(): void { if (this.greet === 'none') this.greet = 'halt'; }

  private speed(): number { return this.astro.gait.speed * this.o.scale; }

  step(t: number, dt: number): void {
    const { o, astro } = this;
    const stopT = o.stopTime ?? 0.7, startT = o.startTime ?? 0.9;
    let wantGo = 0, wantAct = 0;

    if (this.greet !== 'none') {
      // 挨拶: まず止まって作業の手を休め、それから挨拶、少し間をおいて日課に戻る
      if (this.greet === 'halt' && this.g === 0 && this.act < 0.02) { astro.greet(); this.greet = 'greeting'; }
      else if (this.greet === 'greeting' && !astro.greeting) { this.greet = 'after'; this.after = 0; }
      else if (this.greet === 'after' && (this.after += dt) > 0.5) this.greet = 'none';
    } else if (this.mode === 'stay') {
      wantAct = this.stop.work ? 1 : 0;
      this.timer += dt;
      if (this.timer >= this.stop.stay) {
        wantAct = 0;
        if (this.act < 0.02) {
          this.stop = o.next(this);
          if (Math.abs(this.stop.x - this.x) > 1) {
            this.dir = this.stop.x > this.x ? 1 : -1; // 立ち止まった状態で向きを変える
            this.mode = 'travel';
          } else { this.timer = 0; if (this.stop.face) this.dir = this.stop.face; }
        }
      }
    } else {
      const rem = (this.stop.x - this.x) * this.dir;
      const brake = this.speed() * stopT * 0.5;
      if (this.mode === 'travel' && rem <= brake) this.mode = 'arrive';
      wantGo = this.mode === 'travel' ? 1 : 0;
      if (this.mode === 'arrive' && this.g === 0) {
        this.mode = 'stay'; this.timer = 0;
        if (this.stop.face) this.dir = this.stop.face;
      }
    }

    this.g += Math.max(-dt / stopT, Math.min(dt / startT, wantGo - this.g));
    // 作業ポーズへの出入り: 一定の速さで。挨拶のために手を休めるときは素早く（約 0.6 秒）
    const actRate = this.greet === 'halt' ? dt / 0.6 : dt / 1.2;
    this.act += Math.max(-actRate, Math.min(actRate, wantAct - this.act));
    const go = ease(this.g);
    this.phase += (dt / astro.gait.period) * go;
    this.x += this.dir * this.speed() * dt * go;
    place(astro.g, this.x, o.y, this.dir, o.scale);
    astro.update({ t, dt, phase: this.phase, go, activity: this.act });
  }
}
