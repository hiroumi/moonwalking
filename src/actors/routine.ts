// 住人の日課: 目的地まで歩く → 減速して着く → その場で仕事（観察・採取・点検・見張り…）→ 次の目的地へ。
// クリックされたら（または誰かとすれ違ったら）、いまの動きを中断して立ち止まり、挨拶してから元の日課に戻る。
// 位置は gait.speed × 縮尺 × go で進めるので足は滑らない。減速距離も同じ式から求めて、目的地にぴたりと止まる。
// ground を渡すと、奥へ向かう道（x に応じて足元の y と縮尺が変わる）を歩く。
import { f } from '../../lib/ink.ts';
import { ease, clamp, spring } from '../../lib/motion.ts';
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
  /** クリックで選ばれるアクション（v5）。なければ挨拶だけ。 */
  pick?: () => string | null;
  /** そのアクションのとき向く x（例: 地球を指さすなら地球の方）。 */
  faceFor?: (action: string) => number | null;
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
  private actName = 'greet';
  private actHold: number | undefined;
  /** 日課に割り込む行き先（ローバーが停まったら近づく、など）。 */
  private pending: Stop | null = null;
  /** 見た目の向き（-1…1）。向きを変えるときは紙人形が裏返るように細くなってから反対を向く。 */
  private vis: number;
  // カーソルへの注意
  private lookP: [number, number] | null = null;
  private near = 0;
  private turned = false;
  private gazeS = spring(14, 6);
  onPress?: () => void;

  constructor(readonly astro: Astronaut, readonly o: RoutineOptions) {
    this.x = o.x;
    this.dir = o.dir ?? 1;
    this.vis = this.dir;
    this.stop = { x: o.x, stay: 1 };
    astro.g.addEventListener('pointerdown', (e) => { e.stopPropagation(); this.press(); });
  }

  /** 足元（y・縮尺・道の傾き）。 */
  get here(): Ground { return this.o.ground ? this.o.ground(this.x) : { y: this.o.y ?? 0, scale: this.o.scale ?? 1, slope: 0 }; }
  get y(): number { return this.here.y; }
  get greeting(): boolean { return this.greet !== 'none'; }
  get walking(): boolean { return this.g > 0.5; }
  get task(): string | undefined { return this.mode === 'stay' ? this.stop.task : undefined; }

  /** いま何かのアクション中か。 */
  get acting(): boolean { return this.greet !== 'none'; }
  get actionName(): string | null { return this.greet === 'none' ? null : this.actName; }

  /** クリック: 立ち止まって、選ばれたアクションをする（アクション中のクリックは受け流す）。 */
  press(): void {
    if (this.greet !== 'none') return;
    this.onPress?.();
    const a = this.o.pick?.() ?? 'greet';
    this.react(a, this.o.faceFor?.(a) ?? null);
  }
  /** すれ違い: 相手（x）のほうを向いて挨拶する。 */
  meet(x: number): void { this.react('greet', x); }
  /** 立ち止まってアクションをする。faceX があればそちらを向いてから。hold は長さ（秒）。 */
  react(action: string, faceX: number | null = null, hold?: number): boolean {
    if (this.greet !== 'none' || !this.astro.actions.includes(action)) return false;
    this.greet = 'halt'; this.faceX = faceX; this.actName = action; this.actHold = hold;
    return true;
  }
  /** 日課に割り込んで、ある場所へ行く（いまの用事は早めに切り上げる）。 */
  request(stop: Stop): void {
    this.pending = stop;
    if (this.mode === 'stay') this.timer = Math.max(this.timer, this.stop.stay);
    else if (this.mode === 'travel' && Math.sign(stop.x - this.x) !== this.dir) {
      // 反対向きなら、まず減速して止まる（その場で向きを変えてから向かう）
      this.stop = { x: this.x, stay: 0 }; this.mode = 'arrive';
    } else if (this.mode === 'travel') { this.stop = stop; this.pending = null; }
  }
  /** カーソル（シーン座標）。null なら遠い。 */
  attend(p: [number, number] | null): void { this.lookP = p; }

  step(t: number, dt: number): void {
    const { o, astro } = this;
    const stopT = o.stopTime ?? 0.7, startT = o.startTime ?? 0.9;
    const here = this.here;
    const speed = astro.gait.speed * here.scale;
    let wantGo = 0, wantAct = 0;

    if (this.greet !== 'none') {
      if (this.greet === 'halt' && this.g === 0 && this.act < 0.02) {
        if (this.faceX !== null && Math.abs(this.faceX - this.x) > 1) this.dir = this.faceX > this.x ? 1 : -1;
        if (!astro.perform(this.actName, this.actHold)) astro.greet();
        this.greet = 'greeting';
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
          this.stop = this.pending ?? o.next(this);
          this.pending = null;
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
        if (this.pending) this.timer = this.stop.stay;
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

    // --- カーソルへの注意: 近くにあれば首をそちらへ。立ち止まっていれば体ごと振り向く
    let gazeT = 0;
    const P = this.lookP;
    const headY = at.y - 78 * at.scale;
    const isNear = !!P && Math.abs(P[0] - this.x) < 110 * at.scale && P[1] > headY - 70 * at.scale && P[1] < at.y + 30 * at.scale;
    this.near = isNear ? Math.min(1.5, Math.max(0, this.near) + dt) : Math.max(-1.6, Math.min(0, this.near) - dt);
    if (isNear && P) {
      gazeT = clamp((Math.atan2(headY - P[1], Math.abs(P[0] - this.x) + 20 * at.scale) * 180) / Math.PI, -14, 26);
      const still = this.greet === 'none' && this.mode === 'stay' && this.g < 0.05;
      const side = P[0] > this.x ? 1 : -1;
      if (still && this.near > 0.35 && side !== this.dir && Math.abs(P[0] - this.x) > 6 * at.scale) { this.dir = side; this.turned = true; }
    } else if (this.turned && this.near < -1.5) {
      this.turned = false;
      if (this.greet === 'none' && this.mode === 'stay' && this.stop.face) this.dir = this.stop.face;
    }
    if (this.mode !== 'stay') this.turned = false;
    const gaze = this.gazeS.step(this.greet === 'none' ? gazeT : 0, dt);

    // 向きの切り替え: 細くなってから反対を向く（0.25 秒）。位置は飛ばない
    this.vis += clamp(this.dir - this.vis, -dt / 0.13, dt / 0.13);
    const sx = Math.sign(this.vis || this.dir) * Math.max(0.08, Math.abs(this.vis));
    astro.g.setAttribute('transform', `translate(${f(this.x)} ${f(at.y)}) scale(${f(sx * at.scale)} ${f(at.scale)}) translate(-40 -120)`);
    const taskT = this.mode === 'stay' ? this.timer : 0;
    astro.update({ t, dt, phase: this.phase, go, activity: this.act, task: this.mode === 'stay' ? this.stop.task : undefined, taskT, gaze });
  }
}
