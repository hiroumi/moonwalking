// 空の出来事の順番係。宇宙船・ロケット（打ち上げ／着陸を交互に）・銀河鉄道は、同時には起こさず、
// あいだに静かな時間をはさみ、珍しいものほど間隔を長くする（数分眺めていると、ひとつ出会えるくらい）。
import { seeded } from '../../lib/motion.ts';

interface Ev { start(): boolean; readonly busy: boolean }
export interface SkyEvents { update(t: number): void }

export function createSkyEvents(ev: Record<'ship' | 'rocket' | 'train', Ev>): SkyEvents {
  const rnd = seeded(404);
  // 最初の出会いと、その後の間隔（秒）
  const next = { ship: 70, rocket: 165, train: 320 };
  const every: Record<keyof typeof next, [number, number]> = { ship: [170, 280], rocket: [300, 480], train: [600, 900] };
  const QUIET = 50; // 出来事と出来事のあいだの、最低限の静かな時間
  let quietUntil = 0;
  return {
    update(t) {
      const kinds = Object.keys(next) as Array<keyof typeof next>;
      if (kinds.some((k) => ev[k].busy)) { quietUntil = t + QUIET; return; }
      if (t < quietUntil) return;
      const due = kinds.filter((k) => t >= next[k]).sort((a, b) => next[a] - next[b])[0];
      if (!due) return;
      if (ev[due].start()) {
        const [a, b] = every[due];
        next[due] = t + rnd(a, b);
        quietUntil = t + QUIET;
      } else next[due] = t + 20;
    },
  };
}
