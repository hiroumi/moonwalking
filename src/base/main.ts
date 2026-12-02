// 月面基地の一角（v2）: 動く絵本。
// 郵便局・丸窓の家・修理工房・天文台・灯台、遠くの山並みと別の基地、そこで暮らす 3 人と機械たち。
//  ?debug   rAF を止めて window.__step(秒) で進める。window.__press(i) で住人 i をクリックしたのと同じ動作。
//  ?still   1 コマだけ描く
import { el, inkDefs, run } from '../../lib/ink.ts';
import { C } from '../theme/palette.ts';
import { glowFill, setPoolLayer } from '../theme/light.ts';
import { createSky } from '../stage/sky.ts';
import { createLandscape } from '../stage/landscape.ts';
import { createAndromeda } from '../stage/galaxy.ts';
import { createRailway } from '../stage/railway.ts';
import { createSkyEvents } from '../stage/skyevents.ts';
import { createLaunchPad } from '../props/launchpad.ts';
import { rock, signpost, cable, footprints } from '../props/terrain.ts';
import { lampPost, wires, crate, groundShadow } from '../props/details.ts';
import { createPostOffice } from '../props/postoffice.ts';
import { createHouse } from '../props/house.ts';
import { createWorkshop } from '../props/workshop.ts';
import { createRobot } from '../props/robot.ts';
import { createRover } from '../props/rover.ts';
import { createLighthouse } from '../props/lighthouse.ts';
import { createObservatory } from '../props/observatory.ts';
import { createShips } from '../props/spaceship.ts';
import { label } from '../props/kit.ts';
import { onTap } from '../interaction/pointer.ts';
import { createResidents } from './residents.ts';
import { createDirector } from './director.ts';
import { exposeDebug, setClock, Picker, register, tapActor, touch, idleFor, type Actor } from '../interaction/actions.ts';
import { svgPoint } from '../interaction/pointer.ts';
import { createMailbot } from '../props/mailbot.ts';
import { createCat, createUfo, createCritter } from '../props/hidden.ts';
import { createSand } from '../stage/sand.ts';
import { horizonAt } from '../stage/landscape.ts';
import { W, H, SHIFT, EARTH, PATROL, ROVER_Y, ROVER_STOP, ROBOT_Y, along } from './layout.ts';

const card = document.querySelector<HTMLElement>('#card')!;
const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': '月面基地の一角。郵便局、丸窓の家、修理工房、天文台、灯台と、そこで暮らす3人の宇宙飛行士とローバー、作業ロボット' });
svg.style.color = C.ink;
svg.style.setProperty('--paper', C.paper);
card.append(svg);
const { defs, filter } = inkDefs(svg, 'base');
const glowUrl = glowFill(defs, 'base-glow');

// --- レイヤー（奥から手前へ）。空とグローはインクの揺らぎフィルタの外。地面から下は SHIFT だけ下げる。
const skyL = el('g', {}, svg);
const shipL = el('g', {}, svg);
const scene = el('g', { filter, transform: `translate(0 ${SHIFT})` }, svg);
const backL = el('g', {}, scene);    // 遠くの山並み・別の基地・通信施設
const groundL = el('g', {}, scene);  // 地面・丘・クレーター・岩石群・小道
const poolL = el('g', { style: 'mix-blend-mode: multiply', 'pointer-events': 'none' }, scene); // 地面の光だまり（乗算）
setPoolLayer(poolL, defs);
// 地面の周辺減光: 灯りのともる基地のあたりは明るく、手前の隅ほど藍に沈む（絵として視線を基地へ集める）
const vg = el('radialGradient', { id: 'ground-vignette', cx: 0.4, cy: 0.05, r: 1.0, gradientUnits: 'objectBoundingBox' }, defs);
el('stop', { offset: '0%', 'stop-color': C.skyBottom, 'stop-opacity': 0 }, vg);
el('stop', { offset: '62%', 'stop-color': C.skyBottom, 'stop-opacity': 0 }, vg);
el('stop', { offset: '100%', 'stop-color': C.skyBottom, 'stop-opacity': 0.3 }, vg);
el('rect', { x: -4, y: 206, width: W + 8, height: H - 202, fill: 'url(#ground-vignette)', 'pointer-events': 'none' }, scene);
const farL = el('g', {}, scene);     // 天文台・灯台・電線
const baseL = el('g', {}, scene);    // 郵便局・家・工房・街灯
const actorsL = el('g', {}, scene);  // 住人・ローバー・ロボット・標識（足元の y で毎フレーム並べ替え）
const frontL = el('g', {}, scene);   // 手前の岩
const airL = el('g', {}, scene);     // 空を渡る封筒
const landL = el('g', {}, svg);      // 月面に降りてくる銀河鉄道（v5 の隠しイベント）
const glowL = el('g', { style: 'mix-blend-mode: screen; pointer-events: none', transform: `translate(0 ${SHIFT})` }, svg);
const skyGlowL = el('g', { style: 'mix-blend-mode: screen; pointer-events: none' }, svg);
const hintL = el('g', { 'pointer-events': 'none' }, svg);

// --- 空と風景
const sky = createSky(skyL, defs, { width: W, height: H, horizon: 205 + SHIFT, uid: 'base', earth: EARTH }, svg);
// 空の奥: アンドロメダ銀河（常に、ごく淡く）と、まれに通る銀河鉄道
const andromeda = createAndromeda(skyL, defs, 205, 100, 52, -24);
const railway = createRailway(skyL, skyGlowL, glowUrl, W, filter);
const ships = createShips(shipL, skyGlowL, glowUrl, W, false);
const land = createLandscape(backL, groundL, glowL, glowUrl, W, H);


// --- 建物の足もとの影（地面の層。光は左上から、影は右へ）
for (const [x0, x1, gy, reach] of [[34, 100, 284, 20], [118, 202, 282, 24], [222, 324, 286, 22], [596, 612, 232, 12], [398, 426, 185, 8]] as Array<[number, number, number, number]>) groundShadow(groundL, x0, x1, gy, reach);

// --- 中景: 天文台、灯台、灯台へ続く電線
const observatory = createObservatory(farL, glowL, glowUrl, 412, 185);
const lighthouse = createLighthouse(farL, glowL, defs, glowUrl, 604, 232);
wires(farL, [[372, 286, 22], [452, 262, 17], [520, 250, 14], [586, 236, 11]]);

// --- 基地（左〜中央）
const post = createPostOffice(baseL, airL, glowL, glowUrl, svg, 34, 284, [EARTH.x, EARTH.y - SHIFT]);
cable(baseL, [[110, 285], [118, 289], [130, 287]]);
const house = createHouse(baseL, glowL, glowUrl, 160, 282);
cable(baseL, [[205, 283], [214, 288], [226, 286]]);
const workshop = createWorkshop(baseL, glowL, glowUrl, 228, 286);
footprints(baseL, 136, 288, 150, 340, 9);
crate(baseL, 120, 300, 7, 5, '#e2d3b4');
crate(baseL, 126, 300, 5, 3.6);
// 小道の街灯（奥へ行くほど小さく）
const lamps = [180, 340, 470, 540].map((x, i) => { const a = along(PATROL, x); return lampPost(baseL, glowL, glowUrl, x + 6, a.y - 6, 18 * (a.scale / 0.56), i + 1); });

// --- 動くもの（足元の y で並べ替える）
const mk = () => el('g', {}, actorsL);
const signG = mk();
signpost(signG, 522, 306, '静かの海 第3基地', 'ここより居住区');
const robotG = mk(), roverG = mk();
const robot = createRobot(robotG, glowL, glowUrl, 246, 290, ROBOT_Y, 0.78);
const rover = createRover(roverG, glowL, defs, glowUrl, ROVER_STOP.work, ROVER_Y);
// 発射場（中景の右）: クラシックなロケットが、ときどき打ち上がり、ときどき帰ってくる
const PAD_Y = 320;
const padG = mk();
const pad = createLaunchPad(padG, glowL, glowUrl, 700, PAD_Y);
const skyEvents = createSkyEvents({
  ship: { start: () => ships.launch(), get busy() { return ships.busy; } },
  rocket: { start: () => pad.start(), get busy() { return pad.busy; } },
  train: { start: () => railway.run(), get busy() { return railway.busy; } },
});
const residents = createResidents(actorsL, defs, { rover, lighthouse });
// 郵便配達ロボット（v5）: 郵便局の扉から、家の玄関へ
const mailG = mk();
const mailbot = createMailbot(mailG, glowL, glowUrl, {
  home: [76, 284], dest: [house.porch[0], house.porch[1]],
  openHome: (o) => (o ? post.door.open() : post.door.close()),
  openDest: (o) => (o ? house.door.open() : house.door.close()),
});
const sortables: Array<{ g: SVGGElement; y: () => number }> = [
  { g: signG, y: () => 306 }, { g: mailG, y: () => mailbot.y }, { g: robotG, y: () => ROBOT_Y }, { g: roverG, y: () => ROVER_Y }, { g: padG, y: () => PAD_Y },
  ...residents.all.map((r, i) => ({ g: residents.groups[i], y: () => r.y })),
];
let order = '';
const sortActors = () => {
  const s = sortables.slice().sort((a, b) => a.y() - b.y());
  const key = s.map((x) => sortables.indexOf(x)).join(',');
  if (key !== order) { order = key; for (const x of s) actorsL.appendChild(x.g); }
};

// --- 手前（岩の陰の生き物は、岩より先に描く）
const critterL = el('g', {}, frontL);
const critter = createCritter(critterL, [[724, 357], [752, 367]]);
rock(frontL, 36, 376, 30, 10, 1);
rock(frontL, 62, 382, 12, 5, 9);
rock(frontL, 84, 384, 13, 5, 2);
rock(frontL, 726, 366, 26, 9, 3);
rock(frontL, 752, 371, 12, 5, 8);
rock(frontL, 764, 377, 10, 4, 6);
rock(frontL, 604, 362, 8, 3, 7);
rock(frontL, 250, 392, 9, 3, 10);
const rockHit = el('path', { d: 'M708 368 Q712 352 728 353 Q744 354 760 362 L770 378 L708 378 Z', fill: 'transparent' }, frontL);

// シーンの時間で動くタイマー（?debug でも __step に合わせて進む）
const timers: Array<{ at: number; fn: () => void }> = [];
let sceneT = 0;
const setTimeout0 = (fn: () => void, sec: number) => { timers.push({ at: sceneT + sec, fn }); };

// --- v5: クリックで起こるアクション（建物）
const act = (name: string, a: Actor, picker: Picker, tapHook: (fn: () => void) => void, can?: (n: string) => boolean): Actor => {
  register(name, a);
  tapHook(() => tapActor(a, picker, can));
  return a;
};
act('post', { actions: ['receive', 'mailbot'], perform: (n) => (n === 'receive' ? post.receive() : n === 'mailbot' ? mailbot.start() : false) },
  new Picker(['receive', 'mailbot']), (fn) => { post.onTap = fn; });
const houseA: Actor = { actions: ['wave', 'visit', 'silhouette'], hidden: ['cat'], perform: (n) => (n === 'wave' ? house.wave() : n === 'visit' ? house.visit() : n === 'silhouette' ? (house.silhouette(), true) : n === 'cat' ? startCat() : false) };
const pickHouse = new Picker(['wave', 'visit', 'silhouette'], ['cat']);
register('house', houseA);
act('workshop', { actions: ['steam', 'shutter', 'machine'], perform: (n) => workshop.perform(n) },
  new Picker(['steam', 'shutter', 'machine']), (fn) => { workshop.onTap = fn; });
act('observatory', { actions: ['observe', 'spin', 'track'], perform: (n) => observatory.perform(n) },
  new Picker(['observe', 'spin', 'track']), (fn) => { observatory.onTap = fn; });
observatory.onTrack = () => sky.shoot();
act('lighthouse', { actions: ['hello', 'colors', 'morse'], perform: (n) => lighthouse.perform(n) },
  new Picker(['hello', 'colors', 'morse']), (fn) => { lighthouse.onTap = fn; });

act('rover', { actions: ['stop', 'blink', 'horn', 'reverse', 'roof'], perform: (n) => rover.perform(n) },
  new Picker(['stop', 'blink', 'horn', 'reverse', 'roof']), (fn) => { rover.onTap = fn; });
act('robot', { actions: ['hop', 'spin', 'dance', 'antenna'], perform: (n) => robot.perform(n) },
  new Picker(['hop', 'spin', 'dance', 'antenna']), (fn) => { robot.onTap = fn; });

// --- v5: 空・地球・銀河鉄道・月面
const sand = createSand(groundL, svg, SHIFT, (x) => horizonAt(x, W), W, H);
const cat = createCat(mk(), house.porch, 196, (o) => (o ? house.door.open() : house.door.close()));
sortables.push({ g: actorsL.lastChild as SVGGElement, y: () => cat.y });
const ufo = createUfo(airL, glowL, glowUrl, 566, 336);
const CRATER: [number, number, number, number] = [566, 338, 30, 9];
const quiet = () => !railway.busy && !pad.busy;
const pickSky = new Picker(['shoot'], ['train']);
const landTrain = () => railway.land(landL);
const skyA = act('sky', { actions: ['shoot'], hidden: ['train'], perform: (n) => (n === 'shoot' ? (sky.shoot(), true) : n === 'train' ? landTrain() : false) },
  pickSky, (fn) => { sky.onTap = fn; }, (n) => n !== 'train' || quiet());
void skyA;
act('earth', { actions: ['satellite', 'lights'], perform: (n) => sky.earthAct(n) }, new Picker(['satellite', 'lights']), (fn) => { sky.onEarthTap = fn; });
act('railway', {
  actions: ['whistle', 'smoke', 'windows'], hidden: ['land'],
  perform: (n) => (n === 'land' ? landTrain() : (railway.visible || railway.run(), railway.perform(n))),
}, new Picker(['whistle', 'smoke', 'windows'], ['land']), (fn) => { railway.onTap = fn; }, (n) => n !== 'land' || !pad.busy);
// 隠しイベントの登場者
const groundA: Actor = { actions: ['dust'], hidden: ['flower'], perform: (n) => (n === 'dust' ? (sand.dust(lastTap), true) : n === 'flower' ? sand.flower(lastTap) : false) };
const craterA: Actor = { actions: ['dust'], hidden: ['ufo'], perform: (n) => (n === 'dust' ? (sand.dust([CRATER[0], CRATER[1]], true), true) : n === 'ufo' ? startUfo() : false) };
const rockA: Actor = { actions: ['dust'], hidden: ['critter'], perform: (n) => (n === 'dust' ? (sand.dust([738, 368]), true) : n === 'critter' ? critter.start() : false) };
register('ground', groundA); register('crater', craterA); register('rock', rockA);
const pickGround = new Picker(['dust'], ['flower']), pickCrater = new Picker(['dust'], ['ufo']), pickRock = new Picker(['dust'], ['critter']);
let lastTap: [number, number] = [330, 300];
sand.onTap = (p) => {
  lastTap = p;
  const inCrater = Math.abs(p[0] - CRATER[0]) < CRATER[2] && Math.abs(p[1] - CRATER[1]) < CRATER[3];
  if (inCrater) tapActor(craterA, pickCrater, (n) => n !== 'ufo' || !ufo.busy);
  else tapActor(groundA, pickGround);
};
onTap(rockHit, () => tapActor(rockA, pickRock, (n) => n !== 'critter' || !critter.busy), '岩');
const startUfo = (): boolean => {
  if (!ufo.start()) return false;
  sand.dust([CRATER[0], CRATER[1]], true);
  // ロボットが追いかけ、探検家と見張り番は見上げる
  setTimeout0(() => robot.chase(() => ufo.x), 2.6);
  setTimeout0(() => { residents.all[0].react('skyward', CRATER[0] - 60, 7); residents.all[2].react('skyward', CRATER[0] - 60, 7); }, 2.2);
  return true;
};
// 家の隠しイベント: 宇宙服の猫の散歩。近くにいる住人が手を振る
house.onTap = () => tapActor(houseA, pickHouse, (n) => n !== 'cat' || (!cat.busy && !mailbot.busy));
const startCat = (): boolean => {
  if (!cat.start()) return false;
  setTimeout0(() => { const m = residents.all.reduce((a, b) => (Math.abs(a.x - 196) < Math.abs(b.x - 196) ? a : b)); m.react('greet', cat.x); }, 6.5);
  return true;
};
// 銀河鉄道が降りてきたら、住人たちがそちらを向いて手を振り、発車すると見送る
railway.onStop = (x) => residents.all.forEach((r, i) => setTimeout0(() => r.react('greet', x), 0.6 + i * 0.8));
railway.onDepart = () => residents.all.forEach((r, i) => setTimeout0(() => r.react('skyward', 760, 6), 1.5 + i * 0.5));

// --- v5: カーソルが近くにあると、住人がそちらを向く（マウスのとき）
svg.addEventListener('pointermove', (e) => {
  touch();
  if (e.pointerType !== 'mouse') return;
  const p = svgPoint(svg, e);
  for (const r of residents.all) r.attend([p[0], p[1] - SHIFT]);
});
svg.addEventListener('pointerleave', () => { for (const r of residents.all) r.attend(null); });
svg.addEventListener('pointerdown', () => touch());

// --- v5: しばらく何も操作しないと、ふだんとは違う出来事が起こる
const windowsAll = [...post.windows, ...house.windows, ...workshop.windows, ...observatory.windows];
let specialN = 0, lastSpecial = -999, specialUntil = -1;
const IDLE = 75, SPECIAL_GAP = 140;
const specials: Array<() => boolean> = [
  // 流星群: 3 人とも立ち止まって、空を見上げる
  () => {
    sky.shower(24);
    residents.all.forEach((r, i) => setTimeout0(() => r.react('skyward', 420 + i * 60, 16), 1.5 + i * 0.9));
    specialUntil = sceneT + 26;
    return true;
  },
  // 灯りの合図: 基地の窓が一つずつ消え、灯台が地球へ信号を送ると、地球の夜の側の街の灯りがこたえる。そしてまた窓が灯る
  () => {
    const lit = windowsAll.filter((w) => w.on);
    lit.forEach((w, i) => setTimeout0(() => { if (w.on) w.toggle(); }, 0.6 + i * 0.5));
    const t1 = 1 + lit.length * 0.5;
    setTimeout0(() => lighthouse.perform('morse'), t1);
    setTimeout0(() => { sky.earthAct('lights'); sky.earthAct('satellite'); }, t1 + 6.5);
    lit.forEach((w, i) => setTimeout0(() => { if (!w.on) w.toggle(); }, t1 + 14 + i * 0.4));
    setTimeout0(() => residents.all[2].react('skyward', EARTH.x, 8), t1 + 6);
    specialUntil = sceneT + t1 + 16 + lit.length * 0.4;
    return true;
  },
  // 珍しいお客さん（隠しイベントのどれか）
  () => {
    const order = [() => startCat(), () => critter.start(), () => startUfo(), () => (quiet() ? landTrain() : false)];
    for (let k = 0; k < order.length; k++) if (order[(specialN + k) % order.length]()) { specialUntil = sceneT + 30; return true; }
    return false;
  },
];
const special = (i: number) => { const ok = specials[i % specials.length](); if (ok) { lastSpecial = sceneT; touch(); } return ok; };
declare global { interface Window { __special?: (i: number) => boolean } }
if (new URLSearchParams(location.search).has('debug')) window.__special = (i) => special(i);

// --- v5: 周りの連動
// ローバーが停まると、整備士が近づいて点検する
rover.onHalt = () => {
  const m = residents.all[1];
  if (!m.acting) m.request({ x: rover.x + 44, face: -1, stay: 6, task: 'inspect' });
};

// ロケットが打ち上がる（降りてくる）と、住人たちが立ち止まって発射場の空を見上げる
pad.onPhase = (ph) => {
  if (ph !== 'ignite' && ph !== 'descent') return;
  residents.all.forEach((r, i) => setTimeout0(() => r.react('skyward', 700, ph === 'ignite' ? 9 : 8), 0.4 + i * 0.7));
};

const director = createDirector({
  rover, robot, post, house, residents: residents.all,
  windows: [...post.windows, ...house.windows, ...workshop.windows, ...observatory.windows],
});

// ひとことの案内（空の上の端に、星のように淡く）
const hint = label(hintL, 16, 20, '人や乗りもの、建物や地球にふれたり、星空や月面をなぞったりしてみてください', 7, 'start');
hint.setAttribute('fill', C.star);
hint.setAttribute('opacity', '0.4');

declare global { interface Window { __press?: (i: number) => void } }
window.__press = (i) => residents.all[i]?.press();
// 検証用: 住人・ローバー・宇宙船をのぞけるように
Object.assign(window, { __residents: residents.all, __rover: rover, __ships: ships, __post: post, __pad: pad, __railway: railway });

const DEBUG = new URLSearchParams(location.search).has('debug');
if (DEBUG) exposeDebug();

run((t, dt) => {
  setClock(t);
  sceneT = t;
  for (let i = timers.length - 1; i >= 0; i--) if (t >= timers[i].at) { const f0 = timers[i].fn; timers.splice(i, 1); f0(); }
  sky.update(t, dt);
  andromeda.update(t);
  railway.update(t, dt);
  ships.update(t, dt);
  pad.update(t, dt);
  skyEvents.update(t);
  land.update(t, dt);
  observatory.update(t, dt);
  lighthouse.update(t, dt);
  post.update(t, dt);
  house.update(t, dt);
  workshop.update(t, dt);
  for (const l of lamps) l.update(t);
  director.update(t, dt);
  robot.update(t, dt);
  rover.update(t, dt);
  mailbot.update(t, dt);
  cat.update(t, dt);
  ufo.update(t, dt);
  critter.update(t, dt);
  sand.update(t, dt);
  for (const r of residents.all) r.step(t, dt);
  sortActors();
  // しばらく操作がなく、空の出来事も起きていなければ、特別な出来事を
  if (idleFor() > IDLE && t - lastSpecial > SPECIAL_GAP && t > specialUntil && quiet() && !ufo.busy) {
    if (special(specialN)) specialN++;
    else lastSpecial = t - SPECIAL_GAP + 20;
  }
});
