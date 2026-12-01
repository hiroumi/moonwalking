// 案B「おまんじゅう整備士」: ずんぐり丸い胴に大きな丸ヘルメット、暗いバイザー、短い手足と大きなブーツ。
// 背中に錆色の生命維持パック、ヘルメットの上に作業灯。
// 反応: ヘルメット越しにこくりと会釈し、作業灯を 2 回またたかせ、バイザーの前で小さく手を振る。
// 歩き方: 短い歩幅でゆっくり。重い胴が腰から遅れてついてきて、一歩ごとに前後へ揺れる。
import { el, pen, shape, paint, PEN, f, type Vec } from '../../../lib/ink.ts';
import { spring } from '../../../lib/motion.ts';
import { C } from '../../theme/palette.ts';
import { createRig, armFromAngles, armToTarget } from '../rig.ts';
import { Gesture, envelope, breath, idleLook } from '../gesture.ts';
import { scaffold, legSet, armSet, ellipse, glowFill, glow, lerpV, keepPen } from '../parts.ts';
import type { AstronautDesign } from '../types.ts';

export const designB: AstronautDesign = {
  id: 'b',
  label: '案B',
  name: 'おまんじゅう整備士',
  blurb: 'ずんぐり丸い。暗いバイザーの大きなヘルメットと、頭の上の作業灯。',
  walk: 'ゆっくり、少し重そうに。短い歩幅で足を低く運び、丸い胴が一歩ごとに揺れる。',
  create(parent, ctx) {
    const rig = createRig({ thigh: 8, shin: 8, ankleY: 113, stance: 4.4, period: 1.7, duty: 0.7, stride: 11, lift: 1.8 });
    // 上半身は腰 y = 91.4 の想定で描いてあるので、脚を短くした分だけ下げる
    const DROP = rig.restHip - 91.4;
    const gesture = new Gesture(2.9);
    const S = scaffold(parent, '案B おまんじゅう整備士');
    function greet() { gesture.start(); }

    // --- 奥: 遠い側の腕、生命維持パック
    const farArm = armSet(S.back, 7, 3.5);
    paint(S.back, C.rust).setAttribute('d', 'M19.4 56.4 L27 56 L27.4 89.6 L19.6 90 Q16.6 89.8 16.6 86.8 L16.6 59.4 Q16.8 56.6 19.4 56.4Z');
    ellipse(S.back, 21.4, 64.4, 2.5, 2.5);
    pen(S.back, PEN * 0.55).setAttribute('d', 'M21.4 64.4 L22.6 62.8 M17.2 76 L26.8 75.6 M17.2 79.4 L26.8 79');

    const legs = legSet(S.legs, 8.2, { len: 11.5, shaft: 3, sole: 7 });

    // --- 手前: 丸い胴、ヘルメット、手前の腕
    shape(S.front).setAttribute('d', 'M40 55.6 C53.2 55.6 59.4 66 59 78 C58.6 90 51 97 40 97 C29 97 21.6 90 21.8 78 C22 66 27 55.6 40 55.6Z');
    pen(S.front, PEN * 0.55).setAttribute('d', 'M23.4 83 Q40 89 57.6 83 M25 87.8 Q40 93.6 56 87.8');
    ellipse(S.front, 46, 68, 1.4, 1.4); ellipse(S.front, 50.4, 67.6, 1.4, 1.4);
    pen(S.front, PEN * 0.5).setAttribute('d', 'M44.4 72.6 L52.2 72.2 M44.6 74.8 L52 74.4');

    const helmetG = el('g', {}, S.front);
    const lampGlow = glow(helmetG, glowFill(ctx.defs, `${ctx.uid}-gB`), 11);
    lampGlow.setAttribute('cx', '45.6'); lampGlow.setAttribute('cy', '22.6');
    shape(helmetG).setAttribute('d', 'M34.4 20.6 L42.6 20 Q43.8 20 43.8 21.2 L43.8 25 L34.6 25.6Z');
    const lens = el('ellipse', { cx: 44, cy: 22.6, rx: 1.1, ry: 2.1, fill: C.lamp, stroke: 'currentColor', 'stroke-width': PEN * 0.7 }, helmetG);
    el('circle', { cx: 41, cy: 40, r: 16, fill: '#fdfdfc', class: 'pp', stroke: 'currentColor', 'stroke-width': PEN }, helmetG);
    paint(helmetG, C.visor).setAttribute('d', 'M38.6 30.6 Q51.6 28.6 54.6 38.6 Q55.6 48.8 46.4 51 Q36.4 51.8 34.6 42.4 Q33.8 32.4 38.6 30.6Z');
    el('path', { d: 'M40 34.4 Q45.6 32.4 50.2 35.2 M51.8 38.6 L52 40', fill: 'none', stroke: C.paper, 'stroke-width': 1.1, 'stroke-linecap': 'round' }, helmetG);
    pen(helmetG, PEN * 0.55).setAttribute('d', 'M27.6 49.6 Q41 57.4 54.6 49.6 M26.6 38 Q27.4 30.4 32 27');
    keepPen(helmetG, 1.2);
    const nearArm = armSet(S.front, 7, 3.5);

    const hx = spring(22, 6.5), hy = spring(22, 6.5), fU = spring(24, 6, -22);
    const look = idleLook(8);
    // 重い胴: 腰の上下に遅れてついてきて、少し行き過ぎてから落ち着く（低重力なのでゆっくり）
    const body = spring(26, 4.2), rock = spring(14, 3.2);
    const sh: Vec = [49, 64];
    const rest = armFromAngles(sh, 9, 9, 24, 18)[2];
    hx.x = rest[0]; hy.x = rest[1];

    return {
      g: S.g,
      gait: rig.gait,
      get greeting() { return gesture.active; },
      greet,
      update({ t, dt, phase, go, activity = 0, task }) {
        const gt = gesture.step(dt);
        const raise = envelope(gt, 0, 0.55, 2.2, 2.9);
        const nod = envelope(gt, 0.55, 0.95, 1.4, 1.95);
        const br = breath(t, 1);

        // 低重力の会釈: 膝も少し沈む
        // 一歩ごとに少し沈む（重さ）
        const sink = 0.9 * go * (0.5 - 0.5 * Math.cos(4 * Math.PI * phase));
        const p = rig.solve(phase, go, 1.3 * nod + sink, 0);
        legs.draw(p);
        const sw = rig.swing(p);
        const dy = body.step(p.bob, dt);
        const act = activity;
        // 見上げる仕事（アンテナの点検）では、上体を少し反らして上を指す
        const up = task === 'lookup' ? act : 0;
        const lean = rock.step(2.4 * go + 2.2 * sw * go + 7 * (act - up) - 4 * up, dt);
        S.setUpper(p.hip[0] - 40, dy + br + DROP, lean + 3.5 * nod, [40, 91.4]);
        S.setShadow(0, 17);

        helmetG.setAttribute('transform', `rotate(${f(look.step(t, dt) + 9 * nod + 7 * (act - up) - 16 * up - (dy - p.bob) * 1.2)} 41 55) translate(41 55) scale(1.2) translate(-41 -55)`);

        // 作業灯: ふだんはほのかに、反応中は 2 回またたく
        const blink = gt > 0.9 && gt < 1.9 ? 0.5 + 0.5 * Math.cos((2 * Math.PI * (gt - 0.9)) / 0.5) : 1;
        lampGlow.setAttribute('opacity', f((0.55 + 0.1 * Math.sin(t * 0.8) + 0.3 * act) * (0.15 + 0.85 * blink) + 0.35 * raise * blink));
        lens.setAttribute('fill-opacity', f(0.35 + 0.65 * blink));

        // 手前の手はバイザーの前まで上がって小さく振る（IK）
        const wave = envelope(gt, 0.5, 0.75, 2.0, 2.3);
        // 点検: 手前の手を前に出して、こつこつと小刻みに作業する
        const work: Vec = up > 0 ? [58 + 1.2 * Math.sin(t * 1.7), 47 + 0.8 * Math.sin(t * 2.3)] : [60 + 1.2 * Math.sin(t * 7), 72 + 1.4 * Math.sin(t * 3.1)];
        const restW: Vec = lerpV([rest[0] + 2.2 * sw * go, rest[1] - 0.8 * go], work, act);
        const target = lerpV(restW, [60 + 1.8 * wave * Math.sin((gt - 0.5) * 2 * Math.PI * 2.2), 50.6], raise);
        nearArm.draw(armToTarget(sh, 9, 9, [hx.step(target[0], dt), hy.step(target[1] + br, dt)]));
        const b1 = fU.step(-22 - br * 2 - 14 * sw * go, dt);
        farArm.draw(armFromAngles([31, 64], 9, 9, b1, b1 + 6));
      },
    };
  },
};
