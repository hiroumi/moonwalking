// 宇宙飛行士コンポーネントの共通インターフェース。
// シーン側は phase / go を渡すだけ。go = 0 で立ち、go = 1 で各案固有の歩き方になる。
import type { Gait } from '../../lib/gait.ts';

export interface FrameInput {
  t: number;
  dt: number;
  /** 歩行サイクルの位相（周期単位）。立っている間は 0 のままでよい。 */
  phase: number;
  /** 0 = 立ち止まり、1 = 歩行。 */
  go: number;
  /** 0…1: その場での作業ポーズ（A: 地面を調べる / B: 手元を点検 / C: ランタンを掲げて見回す）。 */
  activity?: number;
  /** その場での仕事の種類（Stop.task）と、始まってからの秒数。 */
  task?: string;
  taskT?: number;
  /** 首を上へ向ける角度（度、上が正）。カーソルのほうを見るときに使う。 */
  gaze?: number;
}

export interface FigureContext {
  defs: SVGDefsElement;
  /** svg 内で一意な id 接頭辞（グラデーション等）。 */
  uid: string;
}

export interface Astronaut {
  /** place() で配置するグループ（図形空間: 足元 y = 120、x = 40 に立つ、+x 向き）。クリックの受け口もここ。 */
  g: SVGGElement;
  /** この案の歩き方。移動は gait.speed × 縮尺 × go で行うと接地足が滑らない。 */
  gait: Gait;
  /** 挨拶（またはほかのアクション）の最中か。 */
  readonly greeting: boolean;
  update(f: FrameInput): void;
  /** 挨拶を始める（立ち止まった状態で呼ぶ）。挨拶中は無視される。 */
  greet(): void;
  /** この案ができるアクション（'greet' を含む）。 */
  readonly actions: readonly string[];
  /** アクションを始める（立ち止まった状態で呼ぶ）。hold は 'skyward' など長さを変えられるものの秒数。 */
  perform(name: string, hold?: number): boolean;
}

export interface AstronautDesign {
  id: string;
  label: string;
  name: string;
  blurb: string;
  /** 歩き方のひとこと説明（歩行ページ用）。 */
  walk: string;
  create(parent: SVGGElement, ctx: FigureContext): Astronaut;
}
