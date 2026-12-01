// 小さな物語の進行役。誰かが命令するのではなく、時間とともに少しずつ出来事が起こるようにする。
//  ・配達: ローバーが工房の前に着く → ロボットが戸口から荷物を運んで荷台に載せる → ローバーが郵便局へ
//          → 郵便局の扉が開いて荷物が運び込まれる → しばらくして工房へ戻る（くり返し）
//  ・扉: 家の扉がときどき開いて、しばらくして閉まる
//  ・窓: 灯りがときどき点いたり消えたりする。丸窓の中をときどき誰かが横切る
//  ・すれ違い: 住人どうしが近くを通ると、ときどき立ち止まって挨拶を交わす
import { seeded } from '../../lib/motion.ts';
import type { Routine } from '../actors/routine.ts';
import type { Rover } from '../props/rover.ts';
import type { Robot } from '../props/robot.ts';
import type { PostOffice } from '../props/postoffice.ts';
import type { House } from '../props/house.ts';
import type { LitWindow } from '../props/window.ts';
import { ROVER_STOP, WORK_DOOR_X } from './layout.ts';

export interface DirectorParts { rover: Rover; robot: Robot; post: PostOffice; house: House; windows: LitWindow[]; residents: Routine[] }

export function createDirector(P: DirectorParts): { update(t: number, dt: number): void } {
  const rnd = seeded(101);
  type Phase = 'toWork' | 'loading' | 'loaded' | 'toPost' | 'unloading' | 'resting';
  let phase: Phase = 'loading', pt = 0, now = 0, loadingStarted = false;
  const at = (p: Phase) => { phase = p; pt = now; };

  let nextDoor = 18, doorClose = -1, nextWin = 10, nextSil = 22;
  const cooldown = new Map<string, number>();

  return {
    update(t) {
      now = t;
      const { rover, robot, post, house } = P;

      // --- 配達
      switch (phase) {
        case 'loading':
          if (!loadingStarted && rover.parked) {
            loadingStarted = true;
            const deck = rover.x - 30;
            robot.plan([
              { to: WORK_DOOR_X }, { work: 1.4, then: () => robot.carry(true) },
              { to: deck }, { work: 1.4, then: () => { robot.carry(false); rover.cargo(true); at('loaded'); } },
              { to: WORK_DOOR_X + 12 },
            ]);
          }
          break;
        case 'loaded':
          if (t - pt > 3.5) { at('toPost'); rover.driveTo(ROVER_STOP.post, () => { at('unloading'); post.door.open(); }); }
          break;
        case 'unloading':
          if (t - pt > 2.6 && t - pt < 2.7) rover.cargo(false);
          if (t - pt > 5) { post.door.close(); at('resting'); }
          break;
        case 'resting':
          if (t - pt > 11) { at('toWork'); rover.driveTo(ROVER_STOP.work, () => { at('loading'); loadingStarted = false; }); }
          break;
      }

      // --- 家の扉
      if (t > nextDoor) { house.door.open(); doorClose = t + 5 + rnd(0, 3); nextDoor = t + rnd(35, 60); }
      if (doorClose > 0 && t > doorClose) { house.door.close(); doorClose = -1; }

      // --- 窓の灯り（いつも 6 割以上は点けておく）
      if (t > nextWin) {
        const w = P.windows[Math.floor(rnd() * P.windows.length)];
        const lit = P.windows.filter((x) => x.on).length;
        if (!w.on || lit - 1 >= P.windows.length * 0.6) w.toggle();
        nextWin = t + rnd(9, 22);
      }
      if (t > nextSil) { house.silhouette(); nextSil = t + rnd(25, 45); }

      // --- すれ違いの挨拶
      const R = P.residents;
      for (let i = 0; i < R.length; i++) for (let j = i + 1; j < R.length; j++) {
        const a = R[i], b = R[j], key = `${i}-${j}`;
        if (a.greeting || b.greeting) continue;
        if ((cooldown.get(key) ?? 0) > t) continue;
        if (!a.walking && !b.walking) continue;
        if (Math.abs(a.x - b.x) < 30 && Math.abs(a.y - b.y) < 26) {
          cooldown.set(key, t + 50);
          if (rnd() < 0.75) { a.meet(b.x); b.meet(a.x); }
        }
      }
    },
  };
}
