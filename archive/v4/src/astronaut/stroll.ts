// 歩行コントローラー: 歩く → クリックで減速して立ち止まる → 挨拶 → 少し間をおいて歩き出す。
// 位置は gait.speed × 縮尺 × go で進めるので、接地している足は地面に止まって見える。
import { place } from '../../lib/ink.ts';
import { ease } from '../../lib/motion.ts';
import type { Astronaut } from './types.ts';

export interface StrollOptions {
  x: number;
  /** 足元の y（シーン座標）。 */
  y: number;
  dir: 1 | -1;
  scale: number;
  /** この範囲を出たら反対側から入り直す。 */
  minX: number;
  maxX: number;
  /** 立ち止まるまで / 歩き出すまでの秒数（キャラクターの重さで変える）。 */
  stopTime?: number;
  startTime?: number;
}

type State = 'walk' | 'stopping' | 'greeting' | 'pause' | 'starting';

export class Stroll {
  x: number;
  phase = 0;
  private g = 1;
  private state: State = 'walk';
  private wait = 0;

  constructor(readonly astro: Astronaut, readonly o: StrollOptions) {
    this.x = o.x;
    astro.g.addEventListener('pointerdown', (e) => { e.stopPropagation(); this.press(); });
  }

  /** クリック（またはキー）で呼ぶ。歩いていれば止まって挨拶する。 */
  press(): void {
    if (this.state === 'walk' || this.state === 'starting') this.state = 'stopping';
  }

  step(t: number, dt: number): void {
    const { astro, o } = this;
    switch (this.state) {
      case 'stopping':
        this.g = Math.max(0, this.g - dt / (o.stopTime ?? 0.6));
        if (this.g === 0) { astro.greet(); this.state = 'greeting'; }
        break;
      case 'greeting':
        if (!astro.greeting) { this.state = 'pause'; this.wait = 0; }
        break;
      case 'pause':
        if ((this.wait += dt) > 0.5) this.state = 'starting';
        break;
      case 'starting':
        this.g = Math.min(1, this.g + dt / (o.startTime ?? 0.9));
        if (this.g === 1) this.state = 'walk';
        break;
    }
    const go = ease(this.g);
    this.phase += (dt / astro.gait.period) * go;
    this.x += o.dir * astro.gait.speed * o.scale * dt * go;
    if (o.dir > 0 && this.x > o.maxX) this.x = o.minX;
    if (o.dir < 0 && this.x < o.minX) this.x = o.maxX;
    place(astro.g, this.x, o.y, o.dir, o.scale);
    astro.update({ t, dt, phase: this.phase, go });
  }
}
