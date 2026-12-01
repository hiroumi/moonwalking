// 案C「ランタン持ちの見張り番」: 脚がやや長い体に錆色のポンチョ、縦長カプセル型ヘルメットに丸い覗き窓。
// 背中のボンベからホースがヘルメットへ。遠い側の手に小さなランタン。
// 反応: ふわりと低重力の小ジャンプをして、手前の手を高く上げて振る。ポンチョの裾とランタンが遅れてついてくる。
// 歩き方: 静かでなめらか。上下動は小さく、足を低く運ぶ。歩みに合わせてランタンが揺れ、灯りがわずかに揺らぐ。
import { el, pen, shape, paint, limb, PEN, f, pt, type Vec } from '../../../lib/ink.ts';
import { spring, pendulum, clamp, lerp, wobble } from '../../../lib/motion.ts';
import { C } from '../../theme/palette.ts';
import { createRig, armFromAngles } from '../rig.ts';
import { Gesture, envelope, breath, idleLook } from '../gesture.ts';
import { scaffold, legSet, armSet, glowFill, glow, keepPen } from '../parts.ts';
import type { AstronautDesign } from '../types.ts';

const HOP = 9, T0 = 0.42, AIR = 2.0;

export const designC: AstronautDesign = {
  id: 'c',
  label: '案C',
  name: 'ランタン持ちの見張り番',
  blurb: '3案でいちばん脚長。ポンチョとカプセル型ヘルメット、手にはランタン。',
  walk: '静かに一定の歩調で。上下の揺れは小さく、歩みに合わせてランタンが揺れて灯りが揺らぐ。',
  create(parent, ctx) {
    const rig = createRig({ thigh: 18, shin: 18, ankleY: 117, stance: 2.4, period: 1.4, duty: 0.64, stride: 17, lift: 2.2 });
    // 上半身は腰 y = 69.8 の想定で描いてあるので、脚を短くした分だけ下げる
    const DROP = rig.restHip - 69.8;
    const gesture = new Gesture(3.0);
    const S = scaffold(parent, '案C ランタン持ちの見張り番');
    // アクション（v5）: 跳んで手を振る・ランタンを振る・お辞儀・空を見上げる
    const DUR: Record<string, number> = { greet: 3.0, swing: 5.2, bow: 3.8, skyward: 5.5 };
    let action = 'greet';
    function perform(name: string, hold?: number): boolean {
      if (!(name in DUR) || gesture.active) return false;
      action = name; gesture.start(hold ?? DUR[name]);
      return true;
    }
    function greet() { perform('greet'); }

    // --- 奥: ボンベ、ホース、遠い側の腕
    shape(S.back).setAttribute('d', 'M21 50 Q21 47.8 24 47.8 Q27 47.8 27 50 L27 68 Q27 70.2 24 70.2 Q21 70.2 21 68Z');
    pen(S.back, PEN * 0.5).setAttribute('d', 'M21.2 52.4 L26.8 52.4 M21.2 66 L26.8 66');
    const hose = limb(S.back, 2.8);
    const farArm = armSet(S.back, 4.4, 2.4);

    const legs = legSet(S.legs, 4.8, { len: 9, shaft: 3.6, sole: 3 });

    // --- 手前: ポンチョ（毎フレーム、裾が遅れる）、ヘルメット、ランタン、手前の腕
    el('path', { d: 'M33.4 48 L47.6 48 L48 70 L33 70Z', fill: '#fdfdfc', class: 'pp' }, S.front);
    const poncho = paint(S.front, C.rust);
    const band = el('path', { fill: 'none', stroke: C.paper, 'stroke-width': 1, 'stroke-linecap': 'round', opacity: 0.85 }, S.front);
    const helmetG = el('g', {}, S.front);
    pen(helmetG, PEN * 0.8).setAttribute('d', 'M41.6 19.6 L41.6 15.4');
    el('circle', { cx: 41.6, cy: 14.4, r: 1.2, fill: '#fdfdfc', class: 'pp', stroke: 'currentColor', 'stroke-width': PEN * 0.7 }, helmetG);
    shape(helmetG).setAttribute('d', 'M30.6 47.2 L30.6 33 Q30.6 19.6 41.6 19.6 Q52.6 19.6 52.6 33 L52.6 47.2 Q41.6 50.2 30.6 47.2Z');
    pen(helmetG, PEN * 0.55).setAttribute('d', 'M30.8 42 Q41.6 45 52.4 42');
    el('circle', { cx: 46.6, cy: 32, r: 5.4, fill: C.visor, stroke: 'currentColor', 'stroke-width': PEN }, helmetG);
    el('path', { d: 'M43.6 29.6 Q45.4 27.8 47.8 28.2', fill: 'none', stroke: C.paper, 'stroke-width': 1, 'stroke-linecap': 'round' }, helmetG);
    for (const a of [40, 140, 220, 320]) {
      const r = (a * Math.PI) / 180;
      el('circle', { cx: f(46.6 + 7.4 * Math.cos(r)), cy: f(32 + 7.4 * Math.sin(r)), r: 0.55, fill: 'currentColor' }, helmetG);
    }

    keepPen(helmetG, 1.3);
    // ランタンが足もとの地面を淡く照らす（影より手前、脚より奥）
    const pool = el('ellipse', { cx: 52, cy: 120.4, rx: 34, ry: 4.6, fill: glowFill(ctx.defs, `${ctx.uid}-pool`, '#f0c25a', 0.6), 'pointer-events': 'none', style: 'mix-blend-mode: multiply' }, S.g);
    S.g.insertBefore(pool, S.back.parentNode);
    const lanternG = el('g', {}, S.front);
    const lGlow = glow(lanternG, glowFill(ctx.defs, `${ctx.uid}-gC`), 20);
    lGlow.setAttribute('cy', '9');
    pen(lanternG, PEN * 0.7).setAttribute('d', 'M-2.4 3.4 Q0 -1.2 2.4 3.4');
    shape(lanternG, PEN * 0.9).setAttribute('d', 'M-3.6 3.4 L3.6 3.4 L3 5.2 L-3 5.2Z');
    paint(lanternG, C.lamp, PEN * 0.9).setAttribute('d', 'M-2.8 5.2 L2.8 5.2 Q3.4 9.4 2.8 13 L-2.8 13 Q-3.4 9.4 -2.8 5.2Z');
    pen(lanternG, PEN * 0.5).setAttribute('d', 'M0 5.4 L0 12.8 M-1.6 5.4 Q-2 9 -1.6 12.8 M1.6 5.4 Q2 9 1.6 12.8');
    shape(lanternG, PEN * 0.9).setAttribute('d', 'M-3.4 13 L3.4 13 L2.6 14.8 L-2.6 14.8Z');
    const nearArm = armSet(S.front, 4.4, 2.4);

    const hem = spring(20, 2.4), hoseS = spring(10, 1.8);
    const lantern = pendulum(8, 0.7);
    const nU = spring(22, 5.5, 6), nF = spring(22, 5.5, 10), fU = spring(24, 6, 24);
    const look = idleLook(21);
    let prevGt = -1, prevGo = 0;

    return {
      g: S.g,
      gait: rig.gait,
      get greeting() { return gesture.active; },
      greet,
      actions: Object.keys(DUR),
      perform,
      update({ t, dt, phase, go, activity: act0 = 0, task, gaze = 0 }) {
        const gt0 = gesture.step(dt);
        const D = gesture.duration;
        const is = (n: string) => gesture.active && action === n;
        // 挨拶（跳躍）だけ従来のタイムライン gt を使う
        const gt = is('greet') ? gt0 : -1;
        const swing = is('swing') ? envelope(gt0, 0, 0.7, D - 0.8, D) : 0;
        const bow = is('bow') ? envelope(gt0, 0.1, 1.2, 2.2, 3.6) : 0;
        const sky = is('skyward') ? envelope(gt0, 0, 1.0, D - 1.1, D) : 0;
        const busy = Math.max(swing, bow, sky, gt >= 0 ? 1 : 0);
        const activity = act0 * (1 - busy);
        // 灯台では、ランタンを高く掲げる
        const high = task === 'beacon' ? activity : 0;
        const br = breath(t, 2.2);

        // 跳躍: しゃがむ → ゆっくり放物線で浮く（低重力）→ 着地で膝が沈む
        let lift = 0, vy = 0, tuck = 0, crouch = 0;
        if (gt >= 0) {
          if (gt < 0.5) crouch = gt < 0.35 ? 4 * Math.sin((Math.PI / 2) * (gt / 0.35)) : 4 * (1 - (gt - 0.35) / 0.15);
          if (gt >= T0 && gt < T0 + AIR) {
            const u = (gt - T0) / AIR;
            lift = 4 * HOP * u * (1 - u); vy = (4 * HOP * (1 - 2 * u)) / AIR;
            tuck = 2.6 * Math.sin(Math.PI * u);
          }
          if (gt >= T0 + AIR && gt < T0 + AIR + 0.5) crouch = 3 * Math.sin((Math.PI * (gt - T0 - AIR)) / 0.5);
          if (prevGt < T0 && gt >= T0) lantern.kick(1.4);
          if (prevGt < T0 + AIR && gt >= T0 + AIR) lantern.kick(-1.1);
        }
        prevGt = gt;

        const p = rig.solve(phase, go, crouch + tuck + 1.6 * bow, lift + tuck);
        if (tuck > 0) p.feet.forEach((fo) => { fo.pitch += 5 * tuck; });
        legs.draw(p);
        const sw = rig.swing(p);
        const dx = p.hip[0] - 40, dy = p.bob * 0.7 + br + DROP;
        S.setUpper(dx, dy, 1.5 * go + 26 * bow - 6 * sky, [40, 69.8]);
        S.setShadow(lift, 13);

        helmetG.setAttribute('transform', `rotate(${f(look.step(t, dt) - 3 * envelope(gt, 0.3, 0.8, 2.2, 2.8) - activity * (4 + 6 * Math.sin(t * 0.8)) * (1 - high) - 10 * high + 10 * bow - 24 * sky + 3 * sky * Math.sin(gt0 * 0.9) - gaze)} 41.6 47) translate(41.6 48) scale(1.3) translate(-41.6 -48)`);

        // ポンチョ: 上昇中は裾が下に残り、下降中はふわりと持ち上がる
        const h = clamp(hem.step(vy * 0.6 + br * 0.6 + 0.6 * go * Math.sin(4 * Math.PI * phase), dt), -6, 6);
        const kF = p.feet[p.front].knee;
        const fx = Math.max(54.6, Math.min(58, kF[0] - dx + 2)) + h * 0.2, hy = 82 + h;
        poncho.setAttribute('d', `M36 47.6 Q41 50.4 46.4 47.6 Q50.8 48.4 51.6 52.4 L${f(fx)} ${f(hy - 1)} Q${f(fx - 1)} ${f(hy + 1.6)} ${f(fx - 3)} ${f(hy + 1.4)} Q40 ${f(84 + h * 1.15)} ${f(26.6 - h * 0.25)} ${f(hy + 0.6)} Q${f(25.6 - h * 0.25)} ${f(hy - 0.6)} 26.4 ${f(hy - 2.4)} L30.4 52.4 Q31.2 48.4 36 47.6Z`);
        band.setAttribute('d', `M${f(27 - h * 0.2)} ${f(hy - 4.4)} Q40 ${f(81 + h * 1.1)} ${f(fx - 1.4)} ${f(hy - 4.2)}`);

        const sag = hoseS.step(-vy * 0.35 + br, dt);
        hose.draw([[31.2, 39], [22.2, 42 + sag], [23.6, 47.8]], [0.2, 0.2]);

        // 遠い側の手にランタン。振り子で揺れ、灯りがにじむ
        // 見張り: ランタンを胸の高さに掲げて、あたりを見回す
        // ランタンを振る: 高く掲げて、大きな弧を描くように
        const arc = 38 * Math.sin((2 * Math.PI * Math.max(0, gt0 - 0.5)) / 1.7);
        const b1 = fU.step(lerp(24 + br - 5 * sw * go + 46 * activity + 70 * high + 30 * sky, 92 + 1.2 * arc, swing), dt);
        const fa = armFromAngles([35.4, 51], 14, 13, b1, lerp(70 + 26 * activity + 60 * high + 20 * sky, b1 + 6 + 0.25 * arc, swing));
        farArm.draw(fa);
        const hand: Vec = fa[2];
        // 揺れの原因: 一歩ごとの前後の加減速、立ち止まり・歩き出し、跳躍
        const accel = 0.55 * go * Math.cos(4 * Math.PI * phase) + clamp((go - prevGo) / Math.max(dt, 1e-3), -3, 3) * 0.9;
        prevGo = go;
        const la = lantern.step(-accel - vy * 0.05 + Math.sin(t * 0.7) * 0.04, dt);
        lanternG.setAttribute('transform', `translate(${pt(hand)}) rotate(${f(la * 57.3)})`);
        // 灯りはわずかに揺らぐ（炎のように不規則に、振れが大きいと少し強く）
        lGlow.setAttribute('opacity', f(clamp(0.82 + 0.09 * wobble(t * 2.3, 1.7) + 0.5 * Math.abs(la) + 0.25 * swing, 0, 1)));
        lGlow.setAttribute('r', f(20 + 1.2 * wobble(t * 1.7 + 3) + 8 * swing));
        pool.setAttribute('cx', f(hand[0] - 2 + la * 8)); pool.setAttribute('opacity', f(clamp(0.75 + 0.1 * wobble(t * 2.3, 1.7), 0, 1)));

        const up = envelope(gt, 0.25, 0.75, 2.25, 2.95);
        const wave = envelope(gt, 0.7, 0.95, 2.0, 2.3);
        // お辞儀: 手前の手を胸に当てる
        const a1 = nU.step(lerp(6 + 12 * sw * go, 162, up) + br + 14 * bow + 10 * sky, dt);
        const a2 = nF.step(lerp(10 + go * (12 * sw + 8), 180, up) + 20 * wave * Math.sin((gt - 0.7) * 2 * Math.PI * 1.5) - 90 * bow + 20 * sky, dt);
        nearArm.draw(armFromAngles([46.4, 51], 14, 13, a1, a2));
      },
    };
  },
};
