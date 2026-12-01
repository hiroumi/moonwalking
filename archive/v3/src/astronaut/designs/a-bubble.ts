// 案A「ガラス玉の探検家」: 細身。金魚鉢のような透明ヘルメットの中に小さな頭、
// 背中の細いアンテナの先に黄色い灯り。反応: 腕を大きく上げてゆっくり手を振る。
// 歩き方: 低重力で両足が浮く「跳ね歩き」。前傾し、着地のたびにアンテナがしなる。
import { el, pen, shape, blot, paint, PEN, f, type Vec } from '../../../lib/ink.ts';
import { spring, lerp, clamp } from '../../../lib/motion.ts';
import { C } from '../../theme/palette.ts';
import { createRig, armFromAngles } from '../rig.ts';
import { Gesture, envelope, breath, idleLook } from '../gesture.ts';
import { scaffold, legSet, armSet, ellipse, moveTo, glowFill, glow, rot, keepPen } from '../parts.ts';
import type { AstronautDesign } from '../types.ts';

export const designA: AstronautDesign = {
  id: 'a',
  label: '案A',
  name: 'ガラス玉の探検家',
  blurb: '細身。透明な大きい丸ヘルメットと、背中のしなるアンテナ。',
  walk: '低重力で跳ねるように歩く。歩幅が大きく、足が地面を離れている時間が長い。',
  create(parent, ctx) {
    const rig = createRig({ thigh: 15, shin: 15, ankleY: 116, stance: 2.4, kind: 'run', period: 1.05, duty: 0.36, stride: 12, lift: 6, heelKick: 1.2, float: 6 });
    // 上半身は腰 y = 74.7 の想定で描いてあるので、脚を短くした分だけ下げる
    const DROP = rig.restHip - 74.7;
    const gesture = new Gesture(2.9);
    const S = scaffold(parent, '案A ガラス玉の探検家');
    function greet() { if (gesture.start()) antenna.kick(70); }

    // --- 奥: 遠い側の腕、背負い箱、アンテナ
    const farArm = armSet(S.back, 4.8, 2.6);
    shape(S.back).setAttribute('d', 'M27.4 51 L32.6 50.2 L33 71 L28 71.6 Q26.2 71.4 26.2 69.4 L26.2 53 Q26.2 51.3 27.4 51Z');
    pen(S.back, PEN * 0.5).setAttribute('d', 'M26.6 57 L32.6 56.4 M26.6 63.5 L32.8 63');
    const antBase: Vec = [28.4, 50.6];
    const ant = pen(S.back, PEN * 0.75);
    const tipGlow = glow(S.back, glowFill(ctx.defs, `${ctx.uid}-gA`), 8);
    const tip = el('circle', { r: 1.7, fill: C.lamp, stroke: 'currentColor', 'stroke-width': PEN * 0.7 }, S.back);

    const legs = legSet(S.legs, 5.6, { len: 8.6, shaft: 4, sole: 4 });

    // --- 手前: 胴、ベルト、胸のパネル、襟、ヘルメット、手前の腕
    shape(S.front).setAttribute('d', 'M31.2 53 Q40 47.6 49.2 53 L49.6 66 Q49.4 76.4 46 77.4 L34.4 77.4 Q31 76.4 30.8 66 Z');
    pen(S.front, PEN * 0.55).setAttribute('d', 'M31 70.2 Q40 72.6 49.4 70.2 M40.6 63.6 L40.9 70.4');
    shape(S.front, PEN * 0.6).setAttribute('d', 'M38.6 70.4 L42.6 70.6 L42.4 73.4 L38.4 73.2Z');
    paint(S.front, C.rust, PEN * 0.7).setAttribute('d', 'M37.2 55.8 L46.2 55.6 Q46.8 55.6 46.8 56.2 L46.6 62.6 L37.4 62.8 Q36.8 62.8 36.8 62.2 L36.8 56.2Z');
    blot(S.front).setAttribute('d', 'M39.4 59.2 m-0.8 0 a0.8 0.8 0 1 0 1.6 0 a0.8 0.8 0 1 0 -1.6 0');
    const chestLamp = el('circle', { cx: 43.6, cy: 59.2, r: 1.1, fill: C.lamp }, S.front);
    ellipse(S.front, 40.6, 50.2, 8.4, 2.6);

    // ヘルメットは大きめに（頭身を下げる）。襟の位置を中心に拡大
    const helmetG = el('g', { transform: 'translate(40.6 50) scale(1.3) translate(-40.6 -50)' }, S.front);
    const headG = el('g', {}, helmetG);
    pen(headG, PEN * 0.8).setAttribute('d', 'M43 44.6 L42.2 49.4 M45.6 44.8 L45.4 49.2');
    ellipse(headG, 44.6, 40, 4.3, 5.3);
    blot(headG).setAttribute('d', 'M40.6 40.6 Q39.4 34 44.2 34.2 Q48.8 34.2 49 38 Q45.6 36.2 43 37.6 Q42.2 40.4 42.6 43.6 Q40.8 43 40.6 40.6Z');
    el('circle', { cx: 41.6, cy: 37, r: 13, fill: C.glass, 'fill-opacity': 0.16, stroke: 'currentColor', 'stroke-width': PEN }, helmetG);
    el('path', { d: 'M32.4 33.6 Q34 28 39.4 26.4 M33.4 38.4 L33.3 36.6', fill: 'none', stroke: C.paper, 'stroke-width': 1.1, 'stroke-linecap': 'round' }, helmetG);
    keepPen(helmetG, 1.3);
    const nearArm = armSet(S.front, 4.8, 2.6);
    const sample = el('ellipse', { rx: 1.7, ry: 1.2, fill: '#d9d3c4', stroke: 'currentColor', 'stroke-width': PEN * 0.6, opacity: 0 }, S.front);

    const antenna = spring(16, 1.6);
    const nU = spring(24, 6, 8), nF = spring(24, 6, 14), fU = spring(24, 6, -6);
    const look = idleLook(3);
    let antAngle = 0, prevBob = 0;

    return {
      g: S.g,
      gait: rig.gait,
      get greeting() { return gesture.active; },
      greet,
      update({ t, dt, phase, go, activity = 0, task, taskT = 0 }) {
        const gt = gesture.step(dt);
        const up = envelope(gt, 0, 0.7, 2.05, 2.9);
        const wave = envelope(gt, 0.55, 0.8, 1.85, 2.1);
        const br = breath(t);

        const act = activity;
        // 採取: しゃがんで地面に手を伸ばし（reach）、拾った石を胸のポーチへ（stow）
        const sampling = task === 'sample';
        const reach = sampling ? envelope(taskT, 1.4, 2.4, 2.9, 3.6) : 0;
        const stow = sampling ? envelope(taskT, 3.0, 3.6, 4.3, 4.9) : 0;
        const p = rig.solve(phase, go, 0.5 * up + 3.5 * act + 4.5 * reach, 0);
        legs.draw(p);
        const sw = rig.swing(p);
        // 跳ねて上下する速さ（上向き正）。着地や踏み切りでアンテナがしなる
        const vy = clamp((prevBob - p.bob) / Math.max(dt, 1e-3), -40, 40); prevBob = p.bob;
        const lean = 5 * go - 2.5 * up + 10 * act + 9 * reach;
        S.setUpper(p.hip[0] - 40, p.bob + br + DROP, lean, [40, 74.7]);
        S.setShadow(Math.max(0, -p.bob), 14);

        // アンテナ: 低重力でゆっくりしなって、なかなか止まらない
        antAngle = antenna.step(-lean * 1.4 + br * 1.2 - vy * 0.45, dt);
        const tipP = rot([antBase[0], antBase[1] - 46], antBase, antAngle);
        const mid = rot([antBase[0], antBase[1] - 23], antBase, antAngle * 0.35);
        ant.setAttribute('d', `M${f(antBase[0])} ${f(antBase[1])} Q${f(mid[0])} ${f(mid[1])} ${f(tipP[0])} ${f(tipP[1])}`);
        moveTo(tip, tipP); moveTo(tipGlow, tipP);
        tipGlow.setAttribute('opacity', f(0.75 + 0.25 * Math.sin(t * 1.3) + 0.3 * act * Math.sin(t * 5)));
        chestLamp.setAttribute('opacity', f(0.7 + 0.3 * Math.sin(t * 0.9 + 1)));

        headG.setAttribute('transform', `rotate(${f(look.step(t, dt) - 5 * up + 12 * act)} 44 48)`);

        // 腕は脚と逆に、肘を曲げて大きめに振る（跳ねる勢いを腕でとる）
        // 探査: 前かがみで、手前の手を地面のほうへ伸ばす
        const a1 = nU.step(lerp(8 + 30 * act + 26 * reach - 18 * stow, 150, up) + br * 1.5 + sw * 26 * go, dt);
        const a2 = nF.step(lerp(14 + go * (sw * 26 + 24) + 34 * act + 4 * act * (1 - reach) * Math.sin(t * 2.2) + 14 * reach + 70 * stow, 172, up) + 26 * wave * Math.sin((gt - 0.55) * 2 * Math.PI * 1.6), dt);
        const na = armFromAngles([45.4, 53.4], 13, 12, a1, a2);
        nearArm.draw(na);
        // 拾った石（手の中）
        const holding = sampling && taskT > 2.75 && taskT < 4.6;
        sample.setAttribute('opacity', holding ? '1' : '0');
        sample.setAttribute('cx', f(na[2][0] + 1.6)); sample.setAttribute('cy', f(na[2][1] + 0.6));
        const b1 = fU.step(-6 - 8 * up - br - sw * 28 * go, dt);
        farArm.draw(armFromAngles([35.4, 53.2], 13, 12, b1, b1 + 6 + 34 * go));
      },
    };
  },
};
