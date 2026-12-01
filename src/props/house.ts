// 丸い窓のある小さな月面住宅: ドーム形の家、張り出した玄関、玄関灯、ガラス玉の小さな温室。
import { el, f } from '../../lib/ink.ts';
import { C } from '../theme/palette.ts';
import { glow } from '../theme/light.ts';
import { SP, SD, line, solidShape, colourShape, ellipsePts, poly } from './kit.ts';
import { createWindow, type LitWindow } from './window.ts';
import { ladder, gauge, solarPanel, pipe, bolts, slideDoor, type Door } from './details.ts';
import { label } from './kit.ts';

export interface House { update(t: number, dt: number): void; windows: LitWindow[]; door: Door; silhouette(): void }

export function createHouse(p: SVGGElement, glowLayer: SVGGElement, glowUrl: string, cx: number, gy: number): House {
  const R = 40, Hd = 38, base = gy - 5;
  // 屋根の換気ドームと細いアンテナ
  line(p, `M${cx + 6} ${base - Hd + 2} L${cx + 9} ${base - Hd - 16}`, SP * 0.7);
  const tip = el('circle', { cx: cx + 9, cy: base - Hd - 17, r: 1.2, fill: C.lamp, stroke: 'currentColor', 'stroke-width': SD }, p);
  solidShape(p, `M${cx - 9} ${base - Hd + 3} Q${cx - 2} ${base - Hd - 6} ${cx + 5} ${base - Hd + 3}Z`);

  // ドームの奥の太陽電池板（縁から少しのぞく）
  solarPanel(p, cx - 28, base - 22, 16, 8);
  // 土台とドーム
  solidShape(p, `M${cx - R - 2} ${gy} L${cx - R - 2} ${base} L${cx + R + 2} ${base} L${cx + R + 2} ${gy} Z`);
  for (let i = -3; i <= 3; i++) el('circle', { cx: cx + i * 12, cy: gy - 2.5, r: 0.55, fill: 'currentColor' }, p);
  solidShape(p, `M${cx - R} ${base} A${R} ${Hd} 0 0 1 ${cx + R} ${base} Z`);
  // 経線と緯線（ドームの継ぎ目）
  for (const k of [-0.72, -0.3, 0.3, 0.72]) {
    const pts: Array<[number, number]> = [];
    for (let i = 0; i <= 10; i++) { const lat = (Math.PI / 2) * (i / 10); pts.push([cx + R * k * Math.cos(lat), base - Hd * Math.sin(lat)]); }
    line(p, poly(pts), SD);
  }
  const ring = (lat: number) => { const y = base - Hd * Math.sin(lat), w = R * Math.cos(lat); line(p, `M${f(cx - w)} ${f(y)} Q${f(cx)} ${f(y + 3.5)} ${f(cx + w)} ${f(y)}`, SD); };
  ring(0.55);

  // 玄関の張り出し（丸い戸窓）と玄関灯
  solidShape(p, `M${cx - 33} ${gy} L${cx - 33} ${gy - 15} Q${cx - 33} ${gy - 23} ${cx - 23} ${gy - 23} Q${cx - 13} ${gy - 23} ${cx - 13} ${gy - 15} L${cx - 13} ${gy} Z`);
  const door = slideDoor(p, glowLayer, glowUrl, cx - 29, gy - 18.5, cx - 17, gy);
  label(p, cx - 23, gy - 19.8, '1', 2.6);
  colourShape(p, `M${cx - 31} ${gy - 26.5} L${cx - 15} ${gy - 26.5}`, C.rust, 0);
  const porch = el('circle', { cx: cx - 23, cy: gy - 25.5, r: 1.4, fill: C.lamp, stroke: 'currentColor', 'stroke-width': SD }, p);
  const porchGlow = glow(glowLayer, glowUrl, 11);
  porchGlow.setAttribute('cx', f(cx - 23)); porchGlow.setAttribute('cy', f(gy - 22));

  const windows = [
    createWindow(p, glowLayer, glowUrl, { kind: 'round', x: cx + 3, y: base - 18, r: 5.6, seed: 2, title: '丸い窓' }),
    createWindow(p, glowLayer, glowUrl, { kind: 'round', x: cx + 24, y: base - 12, r: 4.8, seed: 3, on: false, title: '丸い窓' }),
    createWindow(p, glowLayer, glowUrl, { kind: 'round', x: cx - 6, y: base - 32, r: 3, seed: 4, title: '天窓' }),
  ];

  // 窓の中を、ときどき誰かが横切る（大きな丸窓）
  const sx = cx + 3, sy = base - 18;
  const sclip = el('clipPath', { id: 'house-sil' }, p);
  el('circle', { cx: sx, cy: sy, r: 5.4 }, sclip);
  const silG = el('g', { 'clip-path': 'url(#house-sil)', 'pointer-events': 'none' }, p);
  const sil = el('path', { d: `M-2.2 6 Q-2.4 1.6 0 1.4 Q2.4 1.6 2.2 6 Z M0 1 m-1.7 0 a1.7 1.9 0 1 0 3.4 0 a1.7 1.9 0 1 0 -3.4 0`, fill: C.visor, opacity: 0 }, silG);
  let silT = -1;
  // ハシゴ（右の肩から屋根の点検口へ）、計器、配管、ボルト
  ladder(p, cx + 35, base - 17, gy - 0.5, 4.2);
  const g1 = gauge(p, cx + 15, base - 5.2, 2);
  pipe(p, [[cx + R + 1, gy - 3], [cx + R + 3.5, gy - 3]], 1.8);
  bolts(p, cx - 12, base - 31, cx + 4, base - 34, 4, 0.4);
  // ガラス玉の温室（小さな芽）
  const gx = cx + R + 9;
  solidShape(p, `M${gx - 7} ${gy} L${gx + 7} ${gy} L${gx + 6} ${gy - 2.6} L${gx - 6} ${gy - 2.6} Z`);
  line(p, `M${gx} ${gy - 2.6} Q${gx - 0.6} ${gy - 7} ${gx + 0.4} ${gy - 10} M${gx} ${gy - 6.5} Q${gx - 3} ${gy - 8.5} ${gx - 4} ${gy - 7} M${gx + 0.2} ${gy - 8} Q${gx + 3} ${gy - 10.5} ${gx + 4} ${gy - 9}`, SD);
  el('path', { d: poly(ellipsePts(gx, gy - 2.6, 6.6, 9, 0, 18, Math.PI, Math.PI * 2)), fill: C.glass, 'fill-opacity': 0.18, stroke: 'currentColor', 'stroke-width': SP * 0.8 }, p);
  el('path', { d: `M${gx - 4} ${gy - 7} Q${gx - 3.4} ${gy - 9.6} ${gx - 1} ${gy - 10.6}`, fill: 'none', stroke: C.paper, 'stroke-width': 0.6, 'stroke-linecap': 'round' }, p);

  return {
    windows, door,
    silhouette() { if (silT < 0 && windows[0].on) silT = 0; },
    update(t, dt) {
      for (const w of windows) w.update(t, dt);
      door.update(t, dt);
      g1.update(t);
      if (silT >= 0) {
        silT += dt;
        const u = silT / 6;
        sil.setAttribute('transform', `translate(${f(sx - 9 + 18 * u)} ${f(sy - 2 + 0.4 * Math.sin(u * 20))})`);
        sil.setAttribute('opacity', f(0.55 * Math.min(1, u * 8, (1 - u) * 8)));
        if (u >= 1) { silT = -1; sil.setAttribute('opacity', '0'); }
      }
      const blink = 0.55 + 0.45 * Math.max(0, Math.sin(t * 1.4));
      tip.setAttribute('fill-opacity', f(blink));
      porch.setAttribute('fill-opacity', f(0.9 + 0.1 * Math.sin(t * 2.3)));
      porchGlow.setAttribute('opacity', f(0.75 + 0.06 * Math.sin(t * 1.7)));
    },
  };
}
