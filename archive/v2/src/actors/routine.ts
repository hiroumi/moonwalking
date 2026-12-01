// 住人の日課: 目的地まで歩く → 減速して着く → その場で仕事（観察・採取・点検・見張り…）→ 次の目的地へ。
// クリックされたら（または誰かとすれ違ったら）、いまの動きを中断して立ち止まり、挨拶してから元の日課に戻る。
// 位置は gait.speed × 縮尺 × go で進めるので足は滑らない。減速距離も同じ式から求めて、目的地にぴたりと止まる。
// ground を渡すと、奥へ向かう道（x に応じて足元の y と縮尺が変わる）を歩く。
import { place } from '../../lib/ink.ts';
import { ease } from '../../lib/motion.ts';
import type { Astronaut } from '../astronaut/types.ts';

export interface Stop {
  x: number;
  /** 着いたら向く方向（省略時は歩いてきた向きのまま）。 */
  face?: 1 | -1;
  /** その場にいる秒数。 */
  stay: number;
  /** その場での仕事。省略すると立っているだけ。キャラクターごとに解釈する（'observe' / 'sample' / 'inspect' / 'lookup' / 'watch' / 'beacon'）。 */
  task?: string;
  /** 着いたときに呼ぶ（物語のきっかけ）。 */
  onArrive?: () => void;
}

export interface Ground { y: number; scale: number; slope: number }

export interface RoutineOptions {
  x: number;
  /** 足元の y（ground がなければ固定）。 */
  y?: number;
  scale?: number;
  ground?: (x: number) => Ground;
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
  private faceX: number | null = null;

  constructor(readonly astro: Astronaut, readonly o: RoutineOptions) {
    this.x = o.x;
    this.dir = o.dir ?? 1;
    this.stop = { x: o.x, stay: 1 };
    astro.g.addEventListener('pointerdown', (e) => { e.stopPropagation(); this.press(); });
  }

  /** 足元（y・縮尺・道の傾き）。 */
  get here(): Ground { return this.o.ground ? this.o.ground(this.x) : { y: this.o.y ?? 0, scale: this.o.scale ?? 1, slope: 0 }; }
  get y(): number { return this.here.y; }
  get greeting(): boolean { return this.greet !== 'none'; }
  get walking(): boolean { return this.g > 0.5; }
  get task(): string | undefined { return this.mode === 'stay' ? this.stop.task : undefined; }

  /** クリック: 立ち止まって挨拶する。 */
  press(): void { if (this.greet === 'none') { this.greet = 'halt'; this.faceX = null; } }
  /** すれ違い: 相手（x）のほうを向いて挨拶する。 */
  meet(x: number): void { if (this.greet === 'none') { this.greet = 'halt'; this.faceX = x; } }

  step(t: number, dt: number): void {
    const { o, astro } = this;
    const stopT = o.stopTime ?? 0.7, startT = o.startTime ?? 0.9;
    const here = this.here;
    const speed = astro.gait.speed * here.scale;
    let wantGo = 0, wantAct = 0;

    if (this.greet !== 'none') {
      if (this.greet === 'halt' && this.g === 0 && this.act < 0.02) {
        if (this.faceX !== null && Math.abs(this.faceX - this.x) > 1) this.dir = this.faceX > this.x ? 1 : -1;
        astro.greet(); this.greet = 'greeting';
      } else if (this.greet === 'greeting' && !astro.greeting) { this.greet = 'after'; this.after = 0; }
      else if (this.greet === 'after' && (this.after += dt) > 0.6) {
        this.greet = 'none';
        // 挨拶で振り向いたなら、目的地のほうへ向き直す
        if (this.mode !== 'stay') this.dir = this.stop.x > this.x ? 1 : -1;
        else if (this.stop.face) this.dir = this.stop.face;
      }
    } else if (this.mode === 'stay') {
      wantAct = this.stop.task ? 1 : 0;
      this.timer += dt;
      if (this.timer >= this.stop.stay) {
        wantAct = 0;
        if (this.act < 0.02) {
          this.stop = o.next(this);
          if (Math.abs(this.stop.x - this.x) > speed * stopT * 0.6 + 1) {
            this.dir = this.stop.x > this.x ? 1 : -1; // 立ち止まった状態で向きを変える
            this.mode = 'travel';
          } else { this.timer = 0; if (this.stop.face) this.dir = this.stop.face; this.stop.onArrive?.(); }
        }
      }
    } else {
      const rem = (this.stop.x - this.x) * this.dir;
      const brake = speed * stopT * 0.5;
      if (this.mode === 'travel' && rem <= brake) this.mode = 'arrive';
      wantGo = this.mode === 'travel' ? 1 : 0;
      if (this.mode === 'arrive' && this.g === 0) {
        this.mode = 'stay'; this.timer = 0;
        if (this.stop.face) this.dir = this.stop.face;
        this.stop.onArrive?.();
      }
    }

    this.g += Math.max(-dt / stopT, Math.min(dt / startT, wantGo - this.g));
    const actRate = this.greet === 'halt' ? dt / 0.6 : dt / 1.2;
    this.act += Math.max(-actRate, Math.min(actRate, wantAct - this.act));
    const go = ease(this.g);
    this.phase += (dt / astro.gait.period) * go;
    // 奥へ向かう道では、画面上の横移動は道の傾きのぶんだけ短くなる
    this.x += (this.dir * speed * dt * go) / Math.sqrt(1 + here.slope * here.slope);
    const at = this.here;
    place(astro.g, this.x, at.y, this.dir, at.scale);
    const taskT = this.mode === 'stay' ? this.timer : 0;
    astro.update({ t, dt, phase: this.phase, go, activity: this.act, task: this.mode === 'stay' ? this.stop.task : undefined, taskT });
  }
}
