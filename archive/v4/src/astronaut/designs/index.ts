import { designA } from './a-bubble.ts';
import { designB } from './b-dumpling.ts';
import { designC } from './c-lantern.ts';
import type { AstronautDesign } from '../types.ts';

export const designs: AstronautDesign[] = [designA, designB, designC];
export { designA, designB, designC };
