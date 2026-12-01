// 骨格: 脚は gait() で解く（立ちは go = 0）。そこにしゃがみ・跳躍を足して膝を IK で解き直す。
// 歩かせるときは同じ solve() に phase と go を渡すだけでよい。
import { gait, type Gait, type Foot, type GaitKind } from '../../lib/gait.ts';
import { joint, hang, type Vec } from '../../lib/ink.ts';

export interface RigSpec {
  thigh: number;
  shin: number;
  /** 足首の高さ（地面 y = 120 からブーツ底の厚みぶん上）。 */
  ankleY: number;
  /** 立ち姿での前後の足の開き（gait の既定は ±2）。 */
  stance?: number;
  /** 'walk'（常にどちらかの足が接地）/ 'run'（両足が浮く時間がある）。 */
  kind?: GaitKind;
  stride?: number;
  period?: number;
  duty?: number;
  /** 遊脚の持ち上げ量。 */
  lift?: number;
  heelKick?: number;
  /** 低重力の浮き: 両足が離れている間に全身をさらに持ち上げる量（kind: 'run' で使う）。 */
  float?: number;
}

export interface BodyPose { hip: Vec; feet: [Foot, Foot]; front: 0 | 1; bob: number }

export interface Rig {
  gait: Gait;
  restHip: number;
  /** crouch: 腰を下げる量、lift: 全身を持ち上げる量（図形単位）。 */
  solve(phase: number, go: number, crouch?: number, lift?: number): BodyPose;
  /** 歩行中の脚の振り（-1…1 前後）。腕を脚と逆に振るのに使う。 */
  swing(p: BodyPose): number;
}

export function createRig(spec: RigSpec): Rig {
  const s = { stance: 2, stride: (spec.thigh + spec.shin) * 0.5, period: 1.15, kind: 'walk' as GaitKind, float: 0, ...spec };
  const g = gait({
    kind: s.kind, thigh: s.thigh, shin: s.shin, ankleY: s.ankleY, stride: s.stride, period: s.period,
    lift: s.lift ?? Math.min(3.4, (s.thigh + s.shin) * 0.08),
    ...(s.duty !== undefined ? { duty: s.duty } : {}),
    ...(s.heelKick !== undefined ? { heelKick: s.heelKick } : {}),
  });
  const restHip = g.pose(0, 0).hip[1];
  return {
    gait: g,
    restHip,
    solve(phase, go, crouch = 0, lift = 0) {
      // 両足が浮いている時間（位相の半周期のうち duty 以降）だけ、ふわりと持ち上げる
      if (s.float && go > 0) {
        const half = (((phase % 0.5) + 0.5) % 0.5);
        if (half >= g.duty) lift += s.float * go * Math.sin((Math.PI * (half - g.duty)) / (0.5 - g.duty));
      }
      const p = g.pose(phase, go);
      const hip: Vec = [p.hip[0], p.hip[1] + crouch - lift];
      const spread = (s.stance - 2) * (1 - go);
      const feet = p.feet.map((fo, i) => {
        const ankle: Vec = [fo.ankle[0] + (i ? -spread : spread), fo.ankle[1] - lift];
        return { ...fo, ankle, knee: joint(hip, ankle, s.thigh, s.shin, 1) };
      }) as [Foot, Foot];
      return { hip, feet, front: p.front, bob: p.bob + crouch - lift };
    },
    swing(p) {
      return Math.max(-1.3, Math.min(1.3, (p.feet[0].ankle[0] - 40) / (g.stride / 2 + 0.01)));
    },
  };
}

/** 肩から 2 つの角度（真下から、前方が正の度数）で腕の関節を求める。 */
export function armFromAngles(sh: Vec, upper: number, fore: number, a1: number, a2: number): [Vec, Vec, Vec] {
  const e = hang(sh, upper, a1);
  return [sh, e, hang(e, fore, a2)];
}

/** 手先の目標位置から腕を IK で解く（肘は前 = +x 側に曲がる）。 */
export function armToTarget(sh: Vec, upper: number, fore: number, hand: Vec, bend: 1 | -1 = 1): [Vec, Vec, Vec] {
  const dx = hand[0] - sh[0], dy = hand[1] - sh[1], d = Math.hypot(dx, dy), max = upper + fore - 0.05;
  const h: Vec = d > max ? [sh[0] + (dx / d) * max, sh[1] + (dy / d) * max] : hand;
  return [sh, joint(sh, h, upper, fore, bend), h];
}
