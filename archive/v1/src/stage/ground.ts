// 基地シーンの地面: ゆるく湾曲した地平線、遠くの低い丘（天文台が載る）、灯台の建つクレーターの縁。
import { el } from '../../lib/ink.ts';
import { C } from '../theme/palette.ts';
import { SP, SD, line } from '../props/kit.ts';

export interface GroundOptions { width: number; height: number }

/** 地平線の y（x に応じてわずかに湾曲）。 */
export const horizonAt = (x: number, W = 800): number => {
  const u = x / W;
  return 205 - 14 * u * (1 - u) * 4 * 0.5 + 3 * u;
};

export function createGround(layer: SVGGElement, o: GroundOptions): void {
  const { width: W, height: H } = o;
  const pts: string[] = [];
  for (let i = 0; i <= 20; i++) { const x = -4 + ((W + 8) * i) / 20; pts.push(`${x.toFixed(1)} ${horizonAt(x, W).toFixed(1)}`); }
  const top = 'M' + pts.join(' L');
  el('path', { d: `${top} L${W + 4} ${H + 4} L-4 ${H + 4}Z`, fill: C.regolith }, layer);

  // 遠くの丘（天文台の丘）。地平線より少し濃く、線は細く。
  // 塗りは閉じた形で、線は上の稜線だけ（下辺に線が出て地平線と二重にならないように）
  const hill = 'M318 204 Q352 191 384 186 Q412 182 440 186 Q474 192 508 203';
  el('path', { d: `${hill} Z`, fill: '#dcd9d0' }, layer);
  line(layer, hill, SP * 0.8);
  line(layer, top, SP * 0.9);
  // 遠くの稜線（薄い線）
  const far = el('g', { opacity: 0.45 }, layer);
  line(far, 'M20 204 Q60 197 104 199 Q140 201 168 205', SD);
  line(far, 'M470 200 Q520 195 560 197', SD);
  line(far, 'M700 205 Q740 199 790 204', SD);

  // 灯台の建つクレーターの縁（中景・右）
  const rim = 'M540 252 Q566 234 600 230 Q628 228 650 236 Q676 236 708 252';
  el('path', { d: `${rim} Z`, fill: '#e9e7e0' }, layer);
  line(layer, rim, SP);
  line(layer, 'M616 240 Q652 232 690 243', SP * 0.8);
  line(layer, 'M622 244 Q654 252 684 246', SD);

  // 地面のゆるい段差（中景の目印）
  line(layer, 'M0 262 Q90 256 170 260', SD).setAttribute('opacity', '0.6');
  line(layer, 'M480 276 Q560 270 640 274', SD).setAttribute('opacity', '0.5');
}
