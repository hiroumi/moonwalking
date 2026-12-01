// クリック（タップ）で起こる「アクション」の共通の仕組み（v5）。
//  ・Picker: いくつかのアクションから 1 つを選ぶ。直前・その前に選んだものは選ばれにくくする。
//            隠しイベントがあれば、約 5% でそちらを選ぶ。
//  ・登録簿: 反応するもの（住人・建物・機械・空）を名前で登録しておき、デバッグ時に
//            window.__act('explorer', 'salute') のように 1 つずつ再現できるようにする。
//  ・bus:    出来事の知らせ（ロケットの打ち上げ、UFO の出現…）を周りの住人や機械に伝える。
//  ・操作の記録: 最後に操作した時刻（しばらく操作がないときの特別な出来事に使う）。

/** 隠しイベントが選ばれる割合。 */
export const RARE = 0.05;

export class Picker {
  private hist: string[] = [];
  constructor(readonly normal: readonly string[], readonly hidden: readonly string[] = [], readonly rare = RARE) {}

  /** 次のアクションを選ぶ。can(name) が false のもの（今は起こせないもの）は除く。 */
  pick(can: (name: string) => boolean = () => true, rnd: () => number = Math.random): string | null {
    const hid = this.hidden.filter(can);
    if (hid.length && rnd() < this.rare) return hid[Math.floor(rnd() * hid.length)];
    const list = this.normal.filter(can);
    if (!list.length) return null;
    const [last, prev] = [this.hist[this.hist.length - 1], this.hist[this.hist.length - 2]];
    const w = list.map((n) => (n === last ? 0.06 : n === prev ? 0.45 : 1));
    let r = rnd() * w.reduce((a, b) => a + b, 0), i = 0;
    while (i < list.length - 1 && (r -= w[i]) > 0) i++;
    this.note(list[i]);
    return list[i];
  }

  /** 外から起こしたアクションも履歴に入れる（同じものが続かないように）。 */
  note(name: string): void { this.hist.push(name); if (this.hist.length > 4) this.hist.shift(); }
}

export interface Actor {
  /** ふつうのアクション。 */
  actions: readonly string[];
  /** 隠しイベント。 */
  hidden?: readonly string[];
  /** 起こす。起こせなかったら false。 */
  perform(name: string): boolean;
}

const registry = new Map<string, Actor>();
export function register(name: string, a: Actor): Actor { registry.set(name, a); return a; }

/** クリックで呼ぶ: Picker で選んで perform する。 */
export function tapActor(a: Actor, picker: Picker, can?: (name: string) => boolean): void {
  touch();
  const n = picker.pick(can);
  if (n) a.perform(n);
}

// --- 出来事の知らせ
type Fn = (data?: unknown) => void;
const subs = new Map<string, Fn[]>();
export const bus = {
  on(ev: string, fn: Fn): void { (subs.get(ev) ?? subs.set(ev, []).get(ev)!).push(fn); },
  emit(ev: string, data?: unknown): void { for (const fn of subs.get(ev) ?? []) fn(data); },
};

// --- 最後に操作した時刻（シーンの時間）
let clock = 0, lastTouch = 0;
export const setClock = (t: number): void => { clock = t; };
export const touch = (): void => { lastTouch = clock; };
export const idleFor = (): number => clock - lastTouch;

declare global {
  interface Window {
    __act?: (target: string, action?: string) => boolean | string[];
    __actions?: () => Record<string, { actions: readonly string[]; hidden: readonly string[] }>;
  }
}
/** デバッグ用: __act('explorer','salute') / __act('explorer') で一覧 / __actions() で全部。 */
export function exposeDebug(): void {
  window.__act = (target, action) => {
    const a = registry.get(target);
    if (!a) throw new Error(`unknown target ${target}; known: ${[...registry.keys()].join(', ')}`);
    if (!action) return [...a.actions, ...(a.hidden ?? [])];
    return a.perform(action);
  };
  window.__actions = () => Object.fromEntries([...registry].map(([k, a]) => [k, { actions: a.actions, hidden: a.hidden ?? [] }]));
}

/** a に b のプロパティを足す（getter は getter のまま。Object.assign だと値に固まってしまうため）。 */
export function merge<A extends object, B extends object>(a: A, b: B): A & B {
  return Object.defineProperties(a, Object.getOwnPropertyDescriptors(b)) as A & B;
}
