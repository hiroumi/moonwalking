// スターター: 地面と、歩く脚だけ。ここを自分の最初の1体（または1コーナー）に置き換えていく。
// フィギュアは自分の座標系で描く（身長 ~95、足は y=120、+x 向き、x=40 に立つ）→ place() で配置。
import { el, pen, limb, shoe, place, inkDefs, run } from '../lib/ink.ts';
import { gait } from '../lib/gait.ts';

const W = 480, H = 240, GROUND = 196, SCALE = 1.25;
const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'Line drawing starter' });
const { filter } = inkDefs(svg, 's');
document.querySelector('#stage')!.appendChild(svg);
const scene = el('g', { filter }, svg);

pen(scene, 0.9).setAttribute('d', `M0 ${GROUND} L${W} ${GROUND}`);

const fig = el('g', {}, scene);
const legs = [limb(fig, 4.2), limb(fig, 4.2)];
const shoes = [el('path', {}, fig), el('path', {}, fig)];

const walk = gait({ kind: 'walk' });
let phase = 0, x = 60;
run((_t, dt) => {
  phase += dt / walk.period;
  x += walk.speed * SCALE * dt;            // gait の速度で動かすと接地足が滑らない
  place(fig, ((x + 40) % (W + 80)) - 40, GROUND, 1, SCALE);
  const p = walk.pose(phase);
  p.feet.forEach((foot, i) => {
    legs[i].draw([p.hip, foot.knee, foot.ankle]);
    shoe(shoes[i], foot.ankle, foot.pitch);
  });
});
