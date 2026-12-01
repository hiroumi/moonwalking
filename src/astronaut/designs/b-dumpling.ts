// 案B「おまんじゅう整備士」: ずんぐり丸い胴に大きな丸ヘルメット、暗いバイザー、短い手足と大きなブーツ。
// 背中に錆色の生命維持パック、ヘルメットの上に作業灯。
// 反応: ヘルメット越しにこくりと会釈し、作業灯を 2 回またたかせ、バイザーの前で小さく手を振る。
// 歩き方: 短い歩幅でゆっくり。重い胴が腰から遅れてついてきて、一歩ごとに前後へ揺れる。
import { el, pen, shape, paint, PEN, f, type Vec } from '../../../lib/ink.ts';
import { spring, ease } from '../../../lib/motion.ts';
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
    // アクション（v5）: 会釈・工具を取り出す・転んで起き上がる・体操・空を見上げる（反応）
    const DUR: Record<string, number> = { greet: 2.9, tools: 6, tumble: 5.2, exercise: 7.2, skyward: 6 };
    let action = 'greet';
    function perform(name: string, hold?: number): boolean {
      if (!(name in DUR) || gesture.active) return false;
      action = name; gesture.start(hold ?? DUR[name]);
      return true;
    }
    function greet() { perform('greet'); }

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
    // 工具（スパナ）: 手の中に。ふだんは見えない
    const wrench = el('g', { opacity: 0 }, S.front);
    shape(wrench, PEN * 0.8).setAttribute('d', 'M-1 -1 L9 -1.3 L9 1.3 L-1 1 Z');
    shape(wrench, PEN * 0.8).setAttribute('d', 'M9 -1.6 Q9.4 -4.2 12.2 -4 L11.4 -2 L12.4 -0.6 L14.2 -1 Q14.6 2.6 11 2.6 Q9.6 2.4 9 1.6 Z');
    paint(wrench, C.rust, PEN * 0.6).setAttribute('d', 'M0 -1.1 L4 -1.2 L4 1.2 L0 1.1 Z');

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
      actions: Object.keys(DUR),
      perform,
      update({ t, dt, phase, go, activity = 0, task, gaze = 0 }) {
        const gt = gesture.step(dt);
        const D = gesture.duration;
        const is = (n: string) => gesture.active && action === n;
        const raise = is('greet') ? envelope(gt, 0, 0.55, 2.2, 2.9) : 0;
        const nod = is('greet') ? envelope(gt, 0.55, 0.95, 1.4, 1.95) : 0;
        const sky = is('skyward') ? envelope(gt, 0, 0.9, D - 1, D) : 0;
        const tool = is('tools') ? envelope(gt, 0, 0.3, D - 0.3, D) : 0;
        // 転ぶ: つまずいて → 低重力でゆっくり前へ倒れ → 小さく弾んで → 起き上がり → ぽんぽんと砂を払う
        let fall = 0, flail = 0, pat = 0;
        if (is('tumble')) {
          if (gt < 0.6) flail = Math.sin((Math.PI * gt) / 0.6);
          else if (gt < 1.7) { fall = Math.pow((gt - 0.6) / 1.1, 2.2); flail = 1 - fall; }
          else if (gt < 2.0) fall = 1 - 0.07 * Math.sin((Math.PI * (gt - 1.7)) / 0.3);
          else if (gt < 2.6) fall = 1;
          else if (gt < 3.8) fall = 1 - ease((gt - 2.6) / 1.2);
          pat = envelope(gt, 3.9, 4.1, 4.9, 5.2);
        }
        // 体操（腕が短いので、腕を前後に大きく開いて低重力でぴょん → 左右に体を倒す → 屈伸）を 2 回
        let ex = 0, exUp = 0, exSide = 0, exSquat = 0;
        if (is('exercise')) {
          ex = envelope(gt, 0, 0.4, D - 0.4, D);
          const c = ((gt - 0.2) % 3.4 + 3.4) % 3.4;
          exUp = Math.max(0, Math.sin((Math.PI * c) / 1.2)) * (c < 1.2 ? 1 : 0);
          exSide = c > 1.2 && c < 2.4 ? Math.sin((2 * Math.PI * (c - 1.2)) / 1.2) : 0;
          exSquat = envelope(c, 2.4, 2.75, 2.85, 3.3);
        }
        const br = breath(t, 1);

        // 低重力の会釈: 膝も少し沈む
        // 一歩ごとに少し沈む（重さ）
        const sink = 0.9 * go * (0.5 - 0.5 * Math.cos(4 * Math.PI * phase));
        const p = rig.solve(phase, go, 1.3 * nod + sink + 4.2 * exSquat * ex + 1.4 * pat, 7 * exUp * ex);
        if (exUp * ex > 0.05) p.feet.forEach((fo) => { fo.pitch += 10 * exUp * ex; });
        legs.draw(p);
        const sw = rig.swing(p);
        const dy = body.step(p.bob, dt);
        const busy = Math.max(sky, tool, ex, fall, flail, raise);
        const act = activity * (1 - busy);
        // 見上げる仕事（アンテナの点検）では、上体を少し反らして上を指す。空を見上げる反応も同じ姿勢
        const up = Math.max(task === 'lookup' ? act : 0, sky);
        const lean = rock.step(2.4 * go + 2.2 * sw * go + 7 * (act - (task === 'lookup' ? act : 0)) - 4 * up - 6 * sky - 7 * flail + 16 * exSide * ex + 6 * exSquat * ex + 6 * tool * envelope(gt, 3.2, 3.6, 5, 5.5), dt);
        S.setUpper(p.hip[0] - 40, dy + br + DROP, lean + 3.5 * nod, [40, 91.4]);
        S.setShadow(7 * exUp * ex, 17);
        // 全身を前のつま先まわりに倒す
        S.setWhole(74 * fall, [52, 120]);

        helmetG.setAttribute('transform', `rotate(${f(look.step(t, dt) + 9 * nod + 7 * (act - (task === 'lookup' ? act : 0)) - 16 * up - 8 * sky - (dy - p.bob) * 1.2 - 8 * exUp * ex + 10 * pat - gaze)} 41 55) translate(41 55) scale(1.2) translate(-41 -55)`);

        // 作業灯: ふだんはほのかに、反応中は 2 回またたく
        const blink = gt > 0.9 && gt < 1.9 ? 0.5 + 0.5 * Math.cos((2 * Math.PI * (gt - 0.9)) / 0.5) : 1;
        lampGlow.setAttribute('opacity', f((0.55 + 0.1 * Math.sin(t * 0.8) + 0.3 * act) * (0.15 + 0.85 * blink) + 0.35 * raise * blink));
        lens.setAttribute('fill-opacity', f(0.35 + 0.65 * blink));

        // 手前の手はバイザーの前まで上がって小さく振る（IK）
        const wave = envelope(gt, 0.5, 0.75, 2.0, 2.3);
        // 点検: 手前の手を前に出して、こつこつと小刻みに作業する
        const work: Vec = up > 0 ? [58 + 1.2 * Math.sin(t * 1.7), 47 + 0.8 * Math.sin(t * 2.3)] : [60 + 1.2 * Math.sin(t * 7), 72 + 1.4 * Math.sin(t * 3.1)];
        const restW: Vec = lerpV([rest[0] + 2.2 * sw * go, rest[1] - 0.8 * go], work, act);
        let target = lerpV(restW, [60 + 1.8 * wave * Math.sin((gt - 0.5) * 2 * Math.PI * 2.2), 50.6], raise);
        // 工具: 背中のパックへ手を回す → スパナを取り出して掲げ、くるりと回す → こつこつ叩く → しまう
        let wAng = 0, wShow = 0;
        if (tool > 0) {
          const back: Vec = [30, 74], show: Vec = [60, 54], work: Vec = [61 + 0.8 * Math.sin(t * 13), 71 + 1.6 * Math.abs(Math.sin(t * 6.5))];
          const k1 = envelope(gt, 0.1, 0.8, 1.1, 1.6), k2 = envelope(gt, 1.3, 1.8, 3.0, 3.4), k3 = envelope(gt, 3.2, 3.6, 4.9, 5.3), k4 = envelope(gt, 5.0, 5.4, 5.6, 6);
          let tg = lerpV(target, back, k1); tg = lerpV(tg, show, k2); tg = lerpV(tg, work, k3); tg = lerpV(tg, back, k4);
          target = tg;
          wShow = gt > 1.55 && gt < 5.2 ? 1 : 0;
          wAng = -60 + (gt > 1.9 && gt < 2.9 ? (gt - 1.9) * 360 : 0) + 50 * k3;
        }
        // 体操: 両手を高く / 転ぶ: 手をばたばた
        if (ex > 0) target = lerpV(target, [66 - 2 * exSide, 54 + 14 * exSquat + 10 * Math.abs(exSide)], ex * Math.max(exUp, Math.abs(exSide), exSquat));
        if (sky > 0) target = lerpV(target, [58, 47], sky);
        if (flail > 0) target = lerpV(target, [58 + 3 * Math.sin(t * 17), 52 + 3 * Math.cos(t * 13)], flail);
        if (fall > 0.5) target = lerpV(target, [60, 66], (fall - 0.5) * 2);
        if (pat > 0) target = lerpV(target, [52, 82 + 2 * Math.sin(t * 16)], pat);
        const hand: Vec = [hx.step(target[0], dt), hy.step(target[1] + br, dt)];
        nearArm.draw(armToTarget(sh, 9, 9, hand));
        wrench.setAttribute('opacity', String(wShow));
        if (wShow) wrench.setAttribute('transform', `translate(${f(hand[0])} ${f(hand[1])}) rotate(${f(wAng)}) scale(1.35)`);
        const b1 = fU.step(-22 - br * 2 - 14 * sw * go - 95 * exUp * ex + 60 * flail + 70 * exSquat * ex, dt);
        farArm.draw(armFromAngles([31, 64], 9, 9, b1, b1 + 6 + 20 * flail * Math.sin(t * 15)));
      },
    };
  },
};
