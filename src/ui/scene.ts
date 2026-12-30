// 가게 그림. 계산(core)의 상태를 읽어 사람을 걷게 하고 그린다. 자리는 소수로 계산하고 그릴 때 반올림한다
import { DESK, FACS, LOTS, N, STAIRS, THEMES, dev } from '../core/data.ts';
import type { Size } from '../core/data.ts';
import { WEEK, canPlace, progress, route, solid, stars } from '../core/game.ts';
import type { Ev, Game } from '../core/game.ts';

type P = [number, number];
interface Meta { frames: Record<string, [number, number, number, number]>; rooms: Record<string, P>; bg: P; ox: number; oy: number }
let meta: Meta; const img: Record<string, HTMLCanvasElement> = {}; let floor: HTMLImageElement;
const load = (u: string) => new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = u; });
export async function loadArt() {
  meta = await (await fetch('./art/atlas.json')).json(); const [sheet, f] = await Promise.all([load('./art/atlas.png'), load('./art/bg.png'), document.fonts.load('12px Gal', '가'), document.fonts.load('15px Gal14', '가'), document.fonts.load('700 12px Gal', '가')]); floor = f;
  for (const k in meta.frames) { const [x, y, w, h] = meta.frames[k], o = (img[k] = document.createElement('canvas')); o.width = w; o.height = h; o.getContext('2d')!.drawImage(sheet, -x, -y); }
}
const urls: Record<string, string> = {};
export const icon = (k: string, z = 1, cls = '') => `<img class="px ${cls}" src="${(urls[k] ??= img[k].toDataURL())}" width="${img[k].width * z}" height="${img[k].height * z}"${k.startsWith('room') ? ' data-room' : ''} alt="">`;
const iso = (u: number, v: number): P => [meta.ox + (u - v) * 32, meta.oy + (u + v) * 16];

// ---- 방 안 자리: 장치가 놓이는 곳과 푸는 사람이 서는 곳
const DECOR: Record<string, string> = { det: 'bookshelf', sch: 'podium', gra: 'chest', ban: 'gold', hos: 'cabinet', shi: 'treasure' };
export function spots(lot: number, size: Size): { at: P; left: boolean }[] {
  const b = LOTS[lot].box(size), left = (v: number) => ({ at: [b.u + 0.55, b.v + v] as P, left: true }), right = (u: number) => ({ at: [b.u + u, b.v + 0.55] as P, left: false });
  if (size === 3) return [left(1.75), right(1.6), right(2.5)];
  return b.h === 4 ? [left(3.05), left(1.8), right(1.6), right(2.5)] : [left(1.75), right(1.6), right(2.5), right(3.4)];
}
const stand = (lot: number, size: Size, i: number, k: number): P => {
  const s = spots(lot, size)[i], o = [-0.35, 0.35, 0.05, 0.6][k], d = [1, 1.05, 1.5, 1.55][k], b = LOTS[lot].box(size);
  const p: P = s.left ? [s.at[0] + d - 0.15, s.at[1] + o] : [s.at[0] + o, s.at[1] + d - 0.15];
  return [Math.min(b.u + b.w - 0.3, Math.max(b.u + 0.6, p[0])), Math.min(b.v + b.h - 0.3, Math.max(b.v + 0.6, p[1]))];
};

// ---- 사람
interface Actor { look: string; p: P; path: P[]; goal: string; back: boolean; flip: boolean; walk: boolean; zone: number; sit: number; gone: boolean; phase: number; work: boolean; jump: number; wait: number }
const actors = new Map<string, Actor>();
interface Pop { key: string; text: string; until: number; tone: 'say' | 'good' | 'bad' | 'pts'; born: number }
let pops: Pop[] = [], T = 0, sparks: { x: number; y: number; vx: number; vy: number; c: string; t: number }[] = [];
export const ghost: { k: string; u: number; v: number; id: number } = { k: '', u: 5, v: 5, id: 0 };
export function resetScene() { actors.clear(); pops = []; sparks = []; }
const SPOTS: P[] = [[4.45, 4.5], [5.3, 4.45], [5.4, 5.3], [4.6, 5.4], [3.5, 5.0], [6.3, 5.4], [3.6, 4.2], [6.5, 6.5], [5.5, 6.4], [4.5, 6.4], [2.5, 4.4], [1.6, 4.3], [7.4, 5.5], [5.6, 7.4], [4.6, 7.4], [6.6, 7.4]];

function go(g: Game, a: Actor, goal: string, to: P, zone: number) {
  if (a.goal === goal) return; a.goal = goal; const m = solid(g), pts: P[] = []; let from: P = [Math.floor(a.p[0]), Math.floor(a.p[1])];
  if (a.zone !== zone || (zone < 0)) {
    if (a.zone >= 0) { pts.push(LOTS[a.zone].in, [LOTS[a.zone].out[0] + 0.5, LOTS[a.zone].out[1] + 0.5]); from = LOTS[a.zone].out; }
    const end: P = zone >= 0 ? LOTS[zone].out : [Math.floor(to[0]), Math.floor(to[1])], r = route(m, from, end);
    if (r) pts.push(...r.slice(a.zone >= 0 ? 1 : 0).map(([u, v]): P => [u + 0.5, v + 0.5]));
    if (zone >= 0) pts.push(LOTS[zone].in); else pts.pop();
  }
  pts.push(to); a.path = pts; a.zone = zone;
}
function actor(key: string, look: string, p: P): Actor {
  let a = actors.get(key); if (!a) { a = { look, p: [...p], path: [], goal: '', back: false, flip: false, walk: false, zone: -1, sit: 0, gone: false, phase: Math.random() * 9, work: false, jump: 0, wait: 0 }; actors.set(key, a); } a.gone = false; return a;
}
const DOOR: P = [STAIRS[0] + 0.5, STAIRS[1] + 0.95];
function direct(g: Game) { // 누가 어디로 가야 하는지
  for (const a of actors.values()) a.gone = true;
  const seat: { p: P; h: number }[] = [];
  for (const f of g.facs) if (f.k === 'chair') seat.push({ p: [f.u + 0.5, f.v + 0.52], h: 7 }); else if (f.k === 'sofa') for (const o of [-0.22, 0.05, 0.3]) seat.push({ p: [f.u + 0.45 - o, f.v + 0.55 + o], h: 8 });
  const m = solid(g), free = SPOTS.filter(([u, v]) => !m[Math.floor(v)][Math.floor(u)]); let si = 0, fi = 0;
  for (const t of g.teams) t.looks.forEach((look, k) => {
    const a = actor(`t${t.id}_${k}`, look, [DOOR[0] + (k % 2) * 0.3 - 0.15, DOOR[1] - 0.2 - k * 0.12]); let sit = 0;
    if (t.phase === 'come' || t.phase === 'wait') { const s = seat[si]; if (s) { si++; go(g, a, `s${s.p}`, s.p, -1); sit = s.h; } else { const p = free[fi++ % free.length]; go(g, a, `f${p}`, p, -1); } }
    else if (t.phase === 'leave') { go(g, a, 'out', DOOR, -1); if (!a.path.length) a.goal = 'out'; }
    else { const r = g.rooms.find((x) => x.id === t.room); if (!r) return; const i = Math.min(t.at, r.devs.length - 1), s = spots(r.lot, r.size)[i]; go(g, a, `d${r.id}_${i}`, stand(r.lot, r.size, i, k), r.lot); if (!a.path.length) { a.back = true; a.flip = s.left; } }
    a.sit = sit && !a.path.length ? sit : 0; if (a.sit) { a.back = false; a.flip = true; }
  });
  const crew = new Set(g.build && !g.build.test ? g.build.crew : []), fix = g.rooms.find((r) => r.why), rest = g.staff.filter((s) => !crew.has(s.id)).sort((a, b) => b.s.care - a.s.care);
  const fixer = fix && rest.length ? rest.reduce((a, b) => (b.s.craft > a.s.craft ? b : a)) : null, desk = rest.find((s) => s !== fixer) ?? null;
  g.staff.forEach((s, k) => {
    const a = actor('m' + s.id, s.id, [4.5 + k * 0.4, 2.4]); a.look = LOOK[s.id]; a.work = false;
    if (crew.has(s.id)) { const c = [...crew].indexOf(s.id), b = LOTS[g.build!.lot].box(g.build!.size); go(g, a, `b${g.build!.lot}`, [b.u + 0.9 + (c % 2) * 1.1, b.v + 0.9 + (c >> 1) * 1 + (c % 2) * 0.4], g.build!.lot); if (!a.path.length) { a.work = true; a.back = c % 2 === 0; a.flip = c % 2 === 1; } }
    else if (s === fixer) { const p = stand(fix!.lot, fix!.size, 1, 0); go(g, a, `x${fix!.lot}`, p, fix!.lot); if (!a.path.length) { a.work = true; a.back = true; a.flip = false; } }
    else if (s === desk) { go(g, a, 'desk', [DESK[0] + 0.45, DESK[1] - 0.4], -1); if (!a.path.length) { a.back = false; a.flip = false; } }
    else if (!a.path.length && T > a.wait) { a.wait = T + 5 + Math.random() * 6; const p = free[Math.floor(Math.random() * free.length)]; go(g, a, `w${T}`, [p[0] + 0.2, p[1] - 0.2], -1); a.back = false; }
  });
  if (g.tut < 3) go(g, actor('gran', 'gran', [5.3, 4.9]), 'gran', [5.4, 5.4], -1);
}
let LOOK: Record<string, string> = {}; export const setLooks = (l: Record<string, string>) => { LOOK = l; };
function walk(dt: number) {
  for (const [key, a] of actors) {
    if (a.gone && a.goal !== 'out' && last) go(last, a, 'out', DOOR, -1);
    let d = dt * (a.path.length > 5 ? 3 : 2.3); a.walk = a.path.length > 0; if (a.walk) a.sit = 0;
    while (d > 0 && a.path.length) {
      const [u, v] = a.path[0], du = u - a.p[0], dv = v - a.p[1], L = Math.hypot(du, dv);
      if (L > 0.02) { a.back = du + dv < -0.01; const right = du - dv > 0; a.flip = a.back ? !right : right; }
      if (L <= d) { a.p = [u, v]; a.path.shift(); d -= L; } else { a.p = [a.p[0] + (du / L) * d, a.p[1] + (dv / L) * d]; d = 0; }
    }
    if (a.gone && !a.path.length) actors.delete(key);
  }
}

// ---- 일어난 일을 말풍선으로
const TALK = ['여기 뭔가 있어!', '이거랑 이거…', '잠깐, 알 것 같아', '나 좀 봐 봐', '숫자가 보여?', '다시 처음부터', '손대지 마 봐', '아까 그거!'];
const pop = (key: string, text: string, sec: number, tone: Pop['tone'] = 'say') => { pops = pops.filter((p) => p.key !== key || p.tone === 'pts'); pops.push({ key, text, until: T + sec, tone, born: T }); };
export function react(g: Game, evs: Ev[]) {
  for (const e of evs) {
    if (e.k === 'solve') { pop(`t${e.team}_0`, '풀었다!', 1.4, 'good'); for (let i = 0; i < 4; i++) { const a = actors.get(`t${e.team}_${i}`); if (a) a.jump = T + 0.7; } }
    else if (e.k === 'hint') pop(`t${e.team}_0`, '힌트다!', 1.6, 'good');
    else if (e.k === 'broke') pop(`t${e.team}_0`, '어, 고장 났어', 2, 'bad');
    else if (e.k === 'result') {
      pop(`t${e.team}_0`, `${e.rec.ok ? '탈출!' : '실패…'} 별 ${stars(e.rec.sat).toFixed(1)}`, 3.5, e.rec.ok ? 'good' : 'bad'); const a = actors.get(`t${e.team}_0`);
      if (a && e.rec.ok) { const [x, y] = iso(...a.p); for (let i = 0; i < 26; i++) sparks.push({ x, y: y - 50, vx: (Math.random() - 0.5) * 90, vy: -40 - Math.random() * 60, c: ['#ffd11f', '#df2c32', '#8fdac0', '#56a6ef', '#ffffff'][i % 5], t: 1.3 }); }
    } else if (e.k === 'pts') { const n = pops.filter((p) => p.tone === 'pts' && p.key === 'm' + e.staff).length, born = T + n * 0.6; pops.push({ key: 'm' + e.staff, text: `${{ story: '이야기', craft: '장치', art: '분위기' }[e.stat]} +${e.n}`, until: born + 1.1, tone: 'pts', born }); } // 한 사람 위에는 하나씩 떠올라야 읽힌다
    else if (e.k === 'bug') pop('m' + e.staff, '앗, 불량!', 1.2, 'bad'); else if (e.k === 'pair') sparks.push(...Array.from({ length: 30 }, (_, i) => ({ x: meta.bg[0] / 2, y: meta.bg[1] / 2, vx: (Math.random() - 0.5) * 160, vy: -50 - Math.random() * 90, c: ['#ffd11f', '#8fdac0', '#ffffff'][i % 3], t: 1.4 })));
  }
  if (Math.random() < 0.002) { const s = g.staff.find((x) => x.en < 30); if (s) pop('m' + s.id, '지쳤어요…', 2.2); }
  if (Math.random() < 0.004) { const p = g.teams.filter((t) => t.phase === 'play' && !t.stuck); const t = p[Math.floor(Math.random() * p.length)]; if (t && !pops.some((q) => q.key.startsWith(`t${t.id}_`))) pop(`t${t.id}_${Math.floor(Math.random() * t.looks.length)}`, TALK[Math.floor(Math.random() * TALK.length)], 2.2); }
}

// ---- 그리기
let cv: HTMLCanvasElement, c: CanvasRenderingContext2D, W = 0, H = 0, dot = 2, zoomStep = 0, last: Game; const cam = { x: 0, y: 0 }, aim = { on: false, x: 0, y: 0 };
export function fit() {
  const d = devicePixelRatio || 1, w = innerWidth * d, h = innerHeight * d; dot = Math.max(1, Math.min(Math.round(w / 390), Math.floor(h / 350)) + zoomStep); W = Math.ceil(w / dot); H = Math.ceil(h / dot);
  cv.width = W; cv.height = H; cv.style.width = (W * dot) / d + 'px'; cv.style.height = (H * dot) / d + 'px'; clamp();
}
export function zoom(n: number) { if (dot + n > 0 && dot + n < 13) { zoomStep += n; fit(); } }
const clamp = () => { const mx = Math.max(0, (meta.bg[0] - W) / 2 + 12), my = Math.max(20, (meta.bg[1] - H) / 2 + 80); cam.x = Math.max(-mx, Math.min(mx, cam.x)); cam.y = Math.max(-my, Math.min(my, cam.y)); };
export function look(u: number, v: number) { const [x, y] = iso(u, v); aim.on = true; aim.x = x - meta.bg[0] / 2; aim.y = y - meta.bg[1] / 2 - 10; }
const shade: Record<number, HTMLCanvasElement> = {};
function shadow(w: number) { if (shade[w]) return shade[w]; const o = document.createElement('canvas'), h = w >> 1; o.width = w; o.height = h; const x = o.getContext('2d')!; x.fillStyle = '#14112c88'; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if ((((i + 0.5) / w) * 2 - 1) ** 2 + (((j + 0.5) / h) * 2 - 1) ** 2 < 1) x.fillRect(i, j, 1, 1); return (shade[w] = o); }
const notes: Record<string, HTMLCanvasElement> = {}, INK = [23, 17, 31];
function note(s: string, tone: Pop['tone']) { // 말풍선: 글자도 도트로 끊는다
  const key = tone + s; if (notes[key]) return notes[key]; const o = document.createElement('canvas'), x = o.getContext('2d', { willReadFrequently: true })!, font = `${tone === 'say' ? '' : '700 '}12px Gal`; x.font = font;
  const plain = tone === 'pts', w = Math.ceil(x.measureText(s).width) + (plain ? 4 : 12), h = plain ? 16 : 21, bg = { say: [255, 252, 240], good: [255, 241, 125], bad: [227, 231, 238], pts: [255, 241, 125] }[tone]; o.width = w; o.height = h + 5; x.font = font; x.textBaseline = 'top'; x.fillText(s, plain ? 2 : 6, plain ? 2 : 5);
  const a = x.getImageData(0, 0, w, h + 5), d = a.data, src = new Uint8Array(w * (h + 5)); for (let i = 0; i < src.length; i++) src[i] = d[i * 4 + 3] > 110 ? 1 : 0;
  for (let y = 0; y < h + 5; y++) for (let i = 0; i < w; i++) {
    const n = y * w + i, ink = src[n]; let q: number[] | null = null;
    if (plain) { if (ink) q = bg; else if ([n - 1, n + 1, n - w, n + w].some((k) => src[k])) q = INK; } else { const edge = y === 0 || y === h - 1 || i === 0 || i === w - 1, cor = (i < 1 || i > w - 2) && (y < 1 || y > h - 2), m = Math.abs(i - w / 2 + 0.5); if (y < h && !cor) q = ink || edge ? INK : bg; if (y === h - 1 && m < 4) q = bg; if (y >= h && m < h + 5 - y) q = m >= h + 4 - y ? INK : bg; }
    d.set(q ? [...q, 255] : [0, 0, 0, 0], n * 4);
  }
  x.putImageData(a, 0, 0); return (notes[key] = o);
}
function put(k: string, u: number, v: number, lift: number, flip = false, sh = 0.9) { const o = img[k], [X, Y] = iso(u, v), w = o.width, x = Math.round(X - w / 2), y = Math.round(Y + lift - o.height); if (sh) c.drawImage(shadow(Math.round(w * sh)), Math.round(X - (w * sh) / 2), Math.round(Y - w * sh * 0.2)); if (flip) { c.save(); c.translate(x * 2 + w, 0); c.scale(-1, 1); } c.drawImage(o, x, y); if (flip) c.restore(); }
const LIFT: Record<string, number> = { sofa: 14, stairs: 14, chest: 12, cabinet: 9, vending: 9, lockers: 11, desk: 14, tools: 9, toilet: 24, bookshelf: 9, gold: 9, treasure: 11, safe: 9, d_num: 10, d_letter: 10, d_map: 10, d_block: 11, d_scale: 11, d_phone: 6, d_knot: 8, photozone: 8, chair: 8, podium: 8, boardgame: 10, massage: 10 };
const lift = (k: string) => LIFT[k] ?? 6;
function person(a: Actor) {
  const o = img[a.look + (a.back ? 'b' : '')], w = o.width, h = o.height, [X, Y] = iso(...a.p), x = Math.round(X - w / 2); let y = Math.round(Y - h + 3); const t = T + a.phase;
  if (!a.sit) c.drawImage(shadow(22), Math.round(X - 11), Math.round(Y - 5));
  if (a.jump > T) y -= Math.round(Math.abs(Math.sin((a.jump - T) * 9)) * 7);
  c.save(); if (a.flip) { c.translate(x * 2 + w, 0); c.scale(-1, 1); }
  const legs = 8;
  if (a.sit) c.drawImage(o, 0, 0, w, h - 6, x, y - a.sit + 6, w, h - 6);
  else if (a.walk) { const ph = Math.floor(t * 7) % 4, bob = ph % 2, hw = w >> 1; c.drawImage(o, 0, 0, w, h - legs, x, y - bob, w, h - legs); c.drawImage(o, 0, h - legs, hw, legs, x, y + h - legs - bob - (ph === 0 ? 2 : 0), hw, legs); c.drawImage(o, hw, h - legs, w - hw, legs, x + hw, y + h - legs - bob - (ph === 2 ? 2 : 0), w - hw, legs); }
  else { const cut = Math.round(h * 0.72), br = a.work ? (Math.floor(t * 5) % 2) * 2 : Math.floor(t * 1.6) % 2; c.drawImage(o, 0, cut, w, h - cut, x, y + cut, w, h - cut); c.drawImage(o, 0, 0, w, cut, x, y + br, w, cut); }
  c.restore(); return [X, y - (a.sit ? a.sit - 6 : 0)] as P;
}
function diamond(u: number, v: number, w: number, h: number, col: string) { c.fillStyle = col; c.beginPath(); for (const [a, b] of [[u, v], [u + w, v], [u + w, v + h], [u, v + h]]) { const [x, y] = iso(a, b); c.lineTo(x, y); } c.fill(); }
let org: P = [0, 0]; export const stuckAt: { team: number; x: number; y: number }[] = [];
function draw(g: Game) {
  c.setTransform(1, 0, 0, 1, 0, 0); c.imageSmoothingEnabled = false; c.fillStyle = '#15132a'; c.fillRect(0, 0, W, H); const dx = Math.round((W - meta.bg[0]) / 2 - cam.x), dy = Math.round((H - meta.bg[1]) / 2 - cam.y); org = [dx, dy];
  c.fillStyle = '#1d1a38'; const mx = ((dx % 24) + 24) % 24, my = ((dy % 24) + 24) % 24;
  for (let y = -36; y < H + 24; y += 12) for (let x = -48; x < W + 48; x += 24) if (Math.abs(Math.sin(((x + mx - dx) * 0.37 + (y + my - dy) * 1.91) * 3.1)) < 0.5) c.fillRect(x + mx + ((y / 12) & 1) * 12, y + my, 22, 10);
  c.translate(dx, dy); c.drawImage(floor, 0, 0);
  if (ghost.k) for (let v = 0; v < N; v++) for (let u = 0; u < N; u++) if (!canPlace(g, { k: 'chair', u, v }, ghost.id)) diamond(u + 0.06, v + 0.06, 0.88, 0.88, '#8fdac040');
  const D: [number, () => void][] = [], solidWall = (k: string, lot: number, size: Size) => {
    const b = LOTS[lot].box(size), [rx, ry] = meta.rooms[k], o = img[k]; c.drawImage(o, rx, ry); if (lot === 0) return; const n = lot === 1 ? b.w : b.h; // 가게 안쪽을 향한 뒷벽은 뒤의 물건을 가려야 해서 한 칸씩 다시 그린다
    for (let i = 0; i < n; i++) D.push([b.u + b.v + i + 0.5, () => { const [X, Y] = lot === 1 ? iso(b.u + i, b.v) : iso(b.u, b.v + i); for (let x = 0; x < 32; x++) { const sx = lot === 1 ? X + x : X - 1 - x, sy = Y + (x >> 1) - 69; c.drawImage(o, sx - rx, sy - ry, 1, 70, sx, sy, 1, 70); } }]);
  };
  LOTS.forEach((l, i) => {
    const r = g.rooms.find((x) => x.lot === i), b = g.build?.lot === i ? g.build : null, s = r ?? b;
    if (!s) { const [x, y] = meta.rooms[`empty_${i}`]; c.drawImage(img[`empty_${i}`], x, y); return; }
    const box = l.box(s.size), art = THEMES[s.theme].art, done = b ? (b.fix ? 1 : progress(g)) : 1; if (b && done < 0.34) { const [x, y] = meta.rooms[`empty_${i}`]; c.drawImage(img[`empty_${i}`], x, y); D.push([box.u + box.v + 1.2, () => put('boxes', box.u + 0.7, box.v + 0.7, 8)]); } else solidWall(`room_${art}_${i}_${s.size}`, i, s.size);
    if (done > 0.5) D.push([box.u + box.v + 1.2, () => put(DECOR[art], box.u + 0.62, box.v + 0.62, lift(DECOR[art]))]);
    spots(i, s.size).forEach((q, k) => { if (done > 0.6 + k * 0.1) { const a = dev(s.devs[k]).art; D.push([q.at[0] + q.at[1], () => put(a, q.at[0], q.at[1], lift(a), q.left && ['d_mirror', 'd_frames'].includes(a) === false && a !== 'drawer')]); } });
    if (done >= 0.34) {
      const out = l.out, onX = out[1] === box.v + box.h; // 문이 앞 왼쪽 벽(v 끝)에 있나, 앞 오른쪽 벽(u 끝)에 있나
      for (let k = 0; k < box.w; k++) if (!(onX && box.u + k === out[0])) D.push([box.u + k + box.v + box.h + 0.5, () => { const o = img[`low_${art}_x`], [X, Y] = iso(box.u + k, box.v + box.h); c.drawImage(o, X, Y + 18 - o.height); }]);
      for (let k = 0; k < box.h; k++) if (!(!onX && box.v + k === out[1])) D.push([box.u + box.w + box.v + k + 0.5, () => { const o = img[`low_${art}_y`], [X, Y] = iso(box.u + box.w, box.v + k); c.drawImage(o, X - 32, Y + 18 - o.height); }]);
      const name = { det: 'doorwood', sch: 'doorschool', gra: 'door2', ban: 'doorbank', hos: 'door', shi: 'doorship' }[art]!, o = img[name + (onX ? '_r' : '_l')], [X, Y] = onX ? iso(out[0], out[1]) : iso(out[0], out[1]);
      D.push([out[0] + out[1] + 0.45, () => c.drawImage(o, onX ? X : X - 32, Y + 17 - o.height)]);
    }
    if (b && !b.test) D.push([99, () => { const [X, Y] = iso(box.u + box.w / 2, box.v + box.h / 2); c.fillStyle = '#17111f'; c.fillRect(X - 27, Y - 62, 54, 9); c.fillStyle = '#3d3e52'; c.fillRect(X - 26, Y - 61, 52, 7); c.fillStyle = '#ffd11f'; c.fillRect(X - 26, Y - 61, Math.round(52 * progress(g)), 7); }]);
    if (r?.why) D.push([99, () => { const [X, Y] = iso(box.u + box.w / 2, box.v + box.h / 2), o = note(r.why + ' 중', 'bad'); c.drawImage(o, Math.round(X - o.width / 2), Y - 66); }]);
  });
  D.push([STAIRS[0] + STAIRS[1] + 0.7, () => put('stairs', STAIRS[0] + 0.5, STAIRS[1] + 0.45, 14, false, 0)], [DESK[0] + DESK[1] + 1, () => put('desk', DESK[0] + 0.5, DESK[1] + 0.5, 14)]);
  for (const f of g.facs) if (f.id !== ghost.id) { const F = FACS[f.k], u = f.u + F.size / 2, v = f.v + F.size / 2; D.push([u + v - (F.seat ? 0.1 : 0), () => put(F.art, u, v, lift(F.art), f.k === 'chair' || f.k === 'sofa' || f.k === 'lock')]); }
  const head = new Map<string, P>(); for (const [k, a] of actors) D.push([a.p[0] + a.p[1] + (a.sit ? 0.12 : 0.05), () => head.set(k, person(a))]);
  D.sort((a, b) => a[0] - b[0]).forEach((d) => d[1]());
  if (ghost.k) { const F = FACS[ghost.k], ok = !canPlace(g, ghost, ghost.id); diamond(ghost.u, ghost.v, F.size, F.size, ok ? '#7fc55eaa' : '#df2c32aa'); c.globalAlpha = 0.85; put(F.art, ghost.u + F.size / 2, ghost.v + F.size / 2, lift(F.art), ghost.k === 'chair' || ghost.k === 'sofa' || ghost.k === 'lock', 0); c.globalAlpha = 1; }
  for (const s of sparks) { c.fillStyle = s.c; c.fillRect(Math.round(s.x), Math.round(s.y), 2, 2); }
  stuckAt.length = 0;
  for (const t of g.teams) if (t.phase === 'play' && t.stuck) { const h = head.get(`t${t.id}_0`); if (!h) continue; const o = note(t.hold ? '…' : '?', 'good'), x = Math.round(h[0] - o.width / 2), y = h[1] - 24 - (Math.floor(T * 3) % 2); c.drawImage(o, x, y); stuckAt.push({ team: t.id, x: h[0], y: y + 14 }); }
  for (const p of pops) { const h = head.get(p.key); if (!h || p.born > T) continue; if (p.tone !== 'pts' && stuckAt.some((s) => p.key.startsWith(`t${s.team}_`))) continue; const o = note(p.text, p.tone); c.drawImage(o, Math.round(h[0] - o.width / 2), h[1] - 26 - (p.tone === 'pts' ? Math.round((T - p.born) * 22) : 0)); }
}
export function frame(g: Game, dt: number, speed: number) { // dt 는 실제 초
  last = g; T += dt * Math.max(speed, 0.6); if (speed) { direct(g); walk(dt * speed); } pops = pops.filter((p) => p.until > T);
  sparks = sparks.filter((s) => (s.t -= dt) > 0); for (const s of sparks) { s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 160 * dt; }
  if (aim.on) { cam.x += (aim.x - cam.x) * Math.min(1, dt * 6); cam.y += (aim.y - cam.y) * Math.min(1, dt * 6); clamp(); if (Math.hypot(aim.x - cam.x, aim.y - cam.y) < 1) aim.on = false; }
  draw(g);
}
export function start(canvas: HTMLCanvasElement, tap: (u: number, v: number, team: number) => void) {
  cv = canvas; c = cv.getContext('2d')!; fit(); addEventListener('resize', fit); let at: P = [0, 0], moved = 0; const down = new Set<number>();
  cv.onpointerdown = (e) => { down.add(e.pointerId); at = [e.clientX, e.clientY]; moved = 0; cv.setPointerCapture(e.pointerId); aim.on = false; };
  cv.onpointermove = (e) => { if (!down.has(e.pointerId) || down.size > 1) return; const k = devicePixelRatio / dot, x = e.clientX - at[0], y = e.clientY - at[1]; moved += Math.hypot(x, y); if (moved > 6) { cam.x -= x * k; cam.y -= y * k; clamp(); } at = [e.clientX, e.clientY]; };
  cv.onpointercancel = (e) => down.delete(e.pointerId);
  cv.onpointerup = (e) => {
    down.delete(e.pointerId); if (moved > 6) return; const k = devicePixelRatio / dot, x = e.clientX * k - org[0], y = e.clientY * k - org[1];
    const s = stuckAt.map((q) => ({ q, d: Math.hypot(q.x - x, q.y + 12 - y) })).sort((a, b) => a.d - b.d)[0]; const a = (x - meta.ox) / 32, b = (y - meta.oy) / 16; tap((a + b) / 2, (b - a) / 2, s && s.d < 34 ? s.q.team : 0);
  };
  cv.addEventListener('wheel', (e) => { e.preventDefault(); if (Math.abs(e.deltaY) > 20) zoom(e.deltaY < 0 ? 1 : -1); }, { passive: false });
}
export const CLOCK = WEEK;
