// アンドロメダ銀河: 空の奥にうっすらと浮かぶ、傾いた渦巻き。天の川（帯）とは違い、
// ぼかした楕円の光と明るい核、点線で描いた細い渦の腕、暗い塵の筋、小さな伴銀河 2 つ。
// 常に表示されるが、とても淡い（気づく人だけが気づく）。ごくゆっくり明るさが息づく。
import { el, f } from '../../lib/ink.ts';
import { C } from '../theme/palette.ts';
import { glowFill } from '../theme/light.ts';
import { seeded } from '../../lib/motion.ts';

export interface Galaxy { update(t: number): void }

export function createAndromeda(layer: SVGGElement, defs: SVGDefsElement, cx: number, cy: number, R: number, tilt = -24): Galaxy {
  const blur = el('filter', { id: 'andromeda-blur', x: '-50%', y: '-80%', width: '200%', height: '260%' }, defs);
  el('feGaussianBlur', { stdDeviation: 3.2 }, blur);
  const soft = el('filter', { id: 'andromeda-soft', x: '-50%', y: '-80%', width: '200%', height: '260%' }, defs);
  el('feGaussianBlur', { stdDeviation: 0.8 }, soft);
  const halo = glowFill(defs, 'andromeda-halo', '#dcdcf4', 0.55);
  const core = glowFill(defs, 'andromeda-core', '#f6efd8', 0.9);

  const g = el('g', { transform: `rotate(${tilt} ${cx} ${cy})`, 'pointer-events': 'none' }, layer);
  const glowG = el('g', { filter: 'url(#andromeda-blur)' }, g);
  el('ellipse', { cx, cy, rx: R, ry: R * 0.27, fill: halo }, glowG);
  el('ellipse', { cx, cy, rx: R * 0.55, ry: R * 0.16, fill: halo }, glowG);
  // 暗い塵の筋（核の上下に細く）
  el('ellipse', { cx, cy: cy - R * 0.055, rx: R * 0.62, ry: R * 0.022, fill: C.skyTop, opacity: 0.55 }, glowG);
  el('ellipse', { cx: cx + R * 0.05, cy: cy + R * 0.07, rx: R * 0.5, ry: R * 0.018, fill: C.skyTop, opacity: 0.4 }, glowG);
  const coreN = el('ellipse', { cx, cy, rx: R * 0.16, ry: R * 0.07, fill: core }, glowG);

  // 渦の腕: 傾いた楕円上の螺旋を、細い点線でそっとなぞる（手描きの線画の手ざわり）
  const arms = el('g', { filter: 'url(#andromeda-soft)', opacity: 0.55 }, g);
  for (const k of [0, Math.PI]) {
    let d = '';
    for (let i = 0; i <= 70; i++) {
      const u = i / 70, a = k + u * Math.PI * 2.1, r = R * (0.12 + 0.88 * u);
      const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r * 0.27;
      d += `${i ? 'L' : 'M'}${f(x)} ${f(y)}`;
    }
    el('path', { d, fill: 'none', stroke: C.star, 'stroke-width': 0.45, 'stroke-dasharray': '0.6 1.8', 'stroke-linecap': 'round' }, arms);
  }
  // 腕に沿った星の粒（とても細かく）
  let dots = '';
  const rnd = seeded(61);
  for (let i = 0; i < 90; i++) {
    const u = rnd(), a = (i % 2 ? Math.PI : 0) + u * Math.PI * 2.1, r = R * (0.15 + 0.85 * u) + (rnd() - 0.5) * R * 0.08;
    dots += `M${f(cx + Math.cos(a) * r)} ${f(cy + Math.sin(a) * r * 0.27)}h0.01`;
  }
  el('path', { d: dots, fill: 'none', stroke: C.star, 'stroke-width': 0.5, 'stroke-linecap': 'round', opacity: 0.5 }, arms);

  // 伴銀河（M32 と M110 にあたる、小さなにじみ）
  const sat = el('g', { filter: 'url(#andromeda-blur)' }, layer);
  const s1 = rotPt(cx + R * 0.18, cy + R * 0.2, cx, cy, tilt), s2 = rotPt(cx - R * 0.32, cy - R * 0.34, cx, cy, tilt);
  el('ellipse', { cx: f(s1[0]), cy: f(s1[1]), rx: R * 0.05, ry: R * 0.04, fill: core, opacity: 0.6 }, sat);
  el('ellipse', { cx: f(s2[0]), cy: f(s2[1]), rx: R * 0.09, ry: R * 0.05, fill: halo, opacity: 0.8, transform: `rotate(${tilt + 40} ${f(s2[0])} ${f(s2[1])})` }, sat);

  g.setAttribute('opacity', '0.75');
  return {
    update(t) {
      // ゆっくり息づく（約 40 秒周期、ほんのわずか）
      const k = 0.55 + 0.05 * Math.sin((t * 2 * Math.PI) / 40);
      g.setAttribute('opacity', f(k));
      coreN.setAttribute('opacity', f(0.85 + 0.15 * Math.sin((t * 2 * Math.PI) / 23)));
    },
  };
}

function rotPt(x: number, y: number, cx: number, cy: number, deg: number): [number, number] {
  const r = (deg * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r);
  return [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c];
}
