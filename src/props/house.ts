// 丸い窓のある小さな月面住宅: ドーム形の家、張り出した玄関、玄関灯、ガラス玉の小さな温室。
import { el, f } from '../../lib/ink.ts';
import { C } from '../theme/palette.ts';
import { glow } from '../theme/light.ts';
import { SP, SD, line, solidShape, colourShape, ellipsePts, poly } from './kit.ts';
import { createWindow, type LitWindow } from './window.ts';
import { ladder, gauge, solarPanel, pipe, bolts, slideDoor, patch, streak, dent, yagi, type Door } from './details.ts';
import { label } from './kit.ts';
import { onTap } from '../interaction/pointer.ts';
import { ease } from '../../lib/motion.ts';

export interface House {
  update(t: number, dt: number): void; windows: LitWindow[]; door: Door;
  /** 丸窓の中を誰かが横切る。 */
  silhouette(): void;
  /** 丸窓から住人が手を振る（v5）。 */
  wave(): boolean;
  /** 玄関の扉を開けて、しばらくして閉める（v5）。 */
  visit(): boolean;
  readonly busy: boolean;
  /** 玄関の x と地面の y。 */
  readonly porch: [number, number];
  onTap: () => void;
}

export function createHouse(p: SVGGElement, glowLayer: SVGGElement, glowUrl: string, cx: number, gy: number): House {
  const R = 40, Hd = 38, base = gy - 5;
  // 屋根の換気ドームと細いアンテナ
  line(p, `M${cx + 6} ${base - Hd + 2} L${cx + 9} ${base - Hd - 16}`, SP * 0.7);
  const tip = el('circle', { cx: cx + 9, cy: base - Hd - 17, r: 1.2, fill: C.lamp, stroke: 'currentColor', 'stroke-width': SD }, p);
  // 展望室: 屋根のてっぺんのガラスの丸屋根。中に小さな望遠鏡と、あたたかい灯り
  const vx = cx - 4, vy = base - Hd + 1;
  solidShape(p, `M${vx - 9} ${vy + 2} L${vx + 9} ${vy + 2} L${vx + 8} ${vy - 1.5} L${vx - 8} ${vy - 1.5} Z`);
  const vLit = el('path', { d: `M${vx - 7.5} ${vy - 1.5} A7.5 7.5 0 0 1 ${vx + 7.5} ${vy - 1.5} Z`, fill: C.lamp, opacity: 0.55 }, p);
  line(p, `M${vx - 3} ${vy - 1.5} L${vx - 1} ${vy - 4} M${vx - 1.6} ${vy - 2.6} L${vx + 3.4} ${vy - 6.4}`, SD * 1.3);
  el('path', { d: `M${vx - 7.5} ${vy - 1.5} A7.5 7.5 0 0 1 ${vx + 7.5} ${vy - 1.5} Z`, fill: C.glass, 'fill-opacity': 0.12, stroke: 'currentColor', 'stroke-width': SP }, p);
  line(p, `M${vx} ${vy - 9} L${vx} ${vy - 1.5} M${vx - 7.5} ${vy - 1.5} Q${vx - 6} ${vy - 6} ${vx} ${vy - 9}`, SD * 0.7);
  el('path', { d: `M${vx - 5} ${vy - 4} Q${vx - 4} ${vy - 7} ${vx - 1.5} ${vy - 8}`, fill: 'none', stroke: C.paper, 'stroke-width': 0.6, 'stroke-linecap': 'round' }, p);
  const vGlow = glow(glowLayer, glowUrl, 14);
  vGlow.setAttribute('cx', f(vx)); vGlow.setAttribute('cy', f(vy - 3));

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

  const windowsFirst = el('g', {}, p);
  const windows = [
    createWindow(p, glowLayer, glowUrl, { kind: 'round', poolY: gy, x: cx + 3, y: base - 18, r: 5.6, seed: 2, title: '丸い窓' }),
    createWindow(p, glowLayer, glowUrl, { kind: 'round', poolY: gy, x: cx + 24, y: base - 12, r: 4.8, seed: 3, on: false, title: '丸い窓' }),
    createWindow(p, glowLayer, glowUrl, { kind: 'round', poolY: gy, x: cx - 6, y: base - 32, r: 3, seed: 4, title: '天窓' }),
  ];

  // 窓の中を、ときどき誰かが横切る（大きな丸窓）
  const sx = cx + 3, sy = base - 18;
  const sclip = el('clipPath', { id: 'house-sil' }, p);
  el('circle', { cx: sx, cy: sy, r: 5.4 }, sclip);
  const silG = el('g', { 'clip-path': 'url(#house-sil)', 'pointer-events': 'none' }, p);
  const sil = el('path', { d: `M-2.2 6 Q-2.4 1.6 0 1.4 Q2.4 1.6 2.2 6 Z M0 1 m-1.7 0 a1.7 1.9 0 1 0 3.4 0 a1.7 1.9 0 1 0 -3.4 0`, fill: C.visor, opacity: 0 }, silG);
  let silT = -1;
  // 手を振る人影（v5）: 頭と肩、上げた腕。窓の下からせり上がって、手を振って、また沈む
  const waveG = el('g', { opacity: 0 }, silG);
  el('path', { d: 'M-3.2 7 Q-3.4 2.6 0 2.4 Q3.4 2.6 3.2 7 Z M0 1.6 m-1.9 0 a1.9 2.1 0 1 0 3.8 0 a1.9 2.1 0 1 0 -3.8 0', fill: C.visor }, waveG);
  const waveArm = el('path', { fill: 'none', stroke: C.visor, 'stroke-width': 1.3, 'stroke-linecap': 'round' }, waveG);
  let waveT = -1, visitT = -1;
  // ドームの当たり判定（窓は後から描くので窓のクリックが優先される）
  const domeHit = el('path', { d: `M${cx - R} ${base} A${R} ${Hd} 0 0 1 ${cx + R} ${base} Z`, fill: 'transparent' }, p);
  p.insertBefore(domeHit, windowsFirst);
  // ハシゴ（右の肩から屋根の点検口へ）、計器、配管、ボルト
  ladder(p, cx + 35, base - 17, gy - 0.5, 4.2);
  const g1 = gauge(p, cx + 15, base - 5.2, 2);
  pipe(p, [[cx + R + 1, gy - 3], [cx + R + 3.5, gy - 3]], 1.8);
  bolts(p, cx - 12, base - 31, cx + 4, base - 34, 4, 0.4);
  // 小さな八木アンテナ、吊りランタン、年月の跡
  yagi(p, cx + 21, base - 30.5, 9);
  line(p, `M${cx - 11} ${gy - 21} L${cx - 8} ${gy - 21} L${cx - 8} ${gy - 18.5}`, SD);
  solidShape(p, `M${cx - 9.4} ${gy - 18.5} L${cx - 6.6} ${gy - 18.5} L${cx - 6.9} ${gy - 15} L${cx - 9.1} ${gy - 15} Z`, SD);
  const hang = el('rect', { x: cx - 8.9, y: gy - 18, width: 1.8, height: 2.5, fill: C.lamp }, p);
  const hangGlow = glow(glowLayer, glowUrl, 8); hangGlow.setAttribute('cx', f(cx - 8)); hangGlow.setAttribute('cy', f(gy - 16.5));
  patch(p, cx - 19, base - 22, 6, 4.4, 10);
  patch(p, cx + 13, base - 26, 5, 4, -8);
  streak(p, vx + 7, vy + 2, 7); streak(p, cx + 30, base - 1, 3);
  dent(p, cx - 4, base - 9);
  // ガラス玉の温室（小さな芽）
  const gx = cx + R + 9;
  solidShape(p, `M${gx - 7} ${gy} L${gx + 7} ${gy} L${gx + 6} ${gy - 2.6} L${gx - 6} ${gy - 2.6} Z`);
  line(p, `M${gx} ${gy - 2.6} Q${gx - 0.6} ${gy - 7} ${gx + 0.4} ${gy - 10} M${gx} ${gy - 6.5} Q${gx - 3} ${gy - 8.5} ${gx - 4} ${gy - 7} M${gx + 0.2} ${gy - 8} Q${gx + 3} ${gy - 10.5} ${gx + 4} ${gy - 9}`, SD);
  el('path', { d: poly(ellipsePts(gx, gy - 2.6, 6.6, 9, 0, 18, Math.PI, Math.PI * 2)), fill: C.glass, 'fill-opacity': 0.18, stroke: 'currentColor', 'stroke-width': SP * 0.8 }, p);
  el('path', { d: `M${gx - 4} ${gy - 7} Q${gx - 3.4} ${gy - 9.6} ${gx - 1} ${gy - 10.6}`, fill: 'none', stroke: C.paper, 'stroke-width': 0.6, 'stroke-linecap': 'round' }, p);

  const api: House = {
    windows, door,
    porch: [cx - 23, gy],
    onTap: () => {},
    get busy() { return waveT >= 0 || visitT >= 0 || silT >= 0; },
    silhouette() { if (silT < 0 && waveT < 0 && windows[0].on) silT = 0; },
    wave() { if (waveT >= 0 || silT >= 0) return false; if (!windows[0].on) windows[0].toggle(); waveT = 0; return true; },
    visit() { if (visitT >= 0) return false; visitT = 0; door.open(); return true; },
    update(t, dt) {
      if (waveT >= 0) {
        waveT += dt;
        const u = waveT;
        const rise = ease(Math.min(1, Math.max(0, (u - 0.6) / 0.8))) * (1 - ease(Math.min(1, Math.max(0, (u - 4.6) / 0.8))));
        const k = Math.max(0, Math.min(1, (u - 1.2) / 0.4)) * (1 - Math.max(0, Math.min(1, (u - 4.2) / 0.4)));
        const a = (-150 + 30 * Math.sin((u - 1.2) * 2 * Math.PI * 1.3)) * k + 20 * (1 - k);
        const r = (a * Math.PI) / 180;
        waveArm.setAttribute('d', `M2.4 4 L${f(2.4 + 4.6 * Math.sin(-r))} ${f(4 + 4.6 * Math.cos(r))}`);
        waveG.setAttribute('transform', `translate(${f(sx - 1)} ${f(sy - 1 + 7 * (1 - rise))})`);
        waveG.setAttribute('opacity', f(0.75 * Math.min(1, rise * 3)));
        if (u > 5.6) { waveT = -1; waveG.setAttribute('opacity', '0'); }
      }
      if (visitT >= 0) { visitT += dt; if (visitT > 6) { door.close(); } if (visitT > 7.5) visitT = -1; }
      for (const w of windows) w.update(t, dt);
      door.update(t, dt);
      g1.update(t);
      const vk = 0.5 + 0.08 * Math.sin(t * 0.7);
      vLit.setAttribute('opacity', f(vk)); vGlow.setAttribute('opacity', f(vk * 1.1));
      hang.setAttribute('opacity', f(0.85 + 0.15 * Math.sin(t * 2.6))); hangGlow.setAttribute('opacity', f(0.7 + 0.1 * Math.sin(t * 2.6)));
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
  onTap(domeHit, () => api.onTap(), '丸窓の家');
  return api;
}
