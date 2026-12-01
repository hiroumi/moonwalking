// 基地シーンの配置（シーン座標、地面より下は SHIFT だけ下げて描く）。
export const W = 800, H = 400, SHIFT = 16;
export const EARTH = { x: 690, y: 78, r: 25 };

/** 見張り番の巡回路: 基地の手前から灯台の足もとまで、奥へ向かう道。[x, 足元 y, 縮尺] */
export const PATROL: Array<[number, number, number]> = [
  [52, 356, 0.58], [300, 352, 0.56], [430, 330, 0.53], [512, 296, 0.49], [566, 264, 0.45],
];
/** 探検家が歩く中景の帯（灯台のクレーターの手前）。 */
export const EXPLORE: Array<[number, number, number]> = [
  [520, 270, 0.43], [640, 266, 0.42], [790, 276, 0.43],
];
/** 整備士の帯（建物の前）。 */
export const MECH_Y = 330, MECH_SCALE = 0.52;

export const ROVER_Y = 314;
export const ROVER_STOP = { post: 98, work: 338 };
export const ROBOT_Y = 299;
export const WORK_DOOR_X = 266;

/** 折れ線 [x, y, s] を x で補間する。 */
export function along(pts: Array<[number, number, number]>, x: number): { y: number; scale: number; slope: number } {
  if (x <= pts[0][0]) return { y: pts[0][1], scale: pts[0][2], slope: 0 };
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i];
    if (x <= b[0]) {
      const u = (x - a[0]) / (b[0] - a[0]);
      return { y: a[1] + (b[1] - a[1]) * u, scale: a[2] + (b[2] - a[2]) * u, slope: (b[1] - a[1]) / (b[0] - a[0]) };
    }
  }
  const z = pts[pts.length - 1];
  return { y: z[1], scale: z[2], slope: 0 };
}
