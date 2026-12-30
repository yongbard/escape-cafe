// 가게 계산. 화면을 모른다. 같은 시드와 같은 조작이면 같은 결과가 나온다
import { COURSES, DEVICES, DESK, EVENTS, FACS, FANLV, GOALS, GUESTS, ITEMS, JOBS, LOTS, MASTERS, MID_RP, N, PAIRS, PRICE, RECRUIT, RIVALS, SEASONS, SIZES, SKILLLV, STAFF, STAIRS, THEMES, WAYS, YEARS, dev } from './data.ts';
import type { Device, Size, Stat, Theme } from './data.ts';

export const WEEK = 20, PLAY = 25, MIN = 60 / PLAY; // 1주 20초, 손님의 60분은 25초
const CREW = 15, MAX_WAIT = 4; // 화면의 한 팀은 15팀을 대표한다

export interface Staff { id: string; lv: number; s: Record<Stat, number>; en: number; tr: number }
export interface Rec { g: number; times: number[]; hints: number; left: number; ok: boolean; sat: number; say: string }
export interface Room {
  id: number; lot: number; size: Size; theme: Theme; devs: Device[]; comp: number; fresh: number; guest: number; price: number; name: string;
  swaps: number; closed: number; why: '' | '수리' | '장치 교체'; hist: Rec[]; count: number; sum: number; crew: string[]; cr: number[]; bugs: number; mon: number; // cr 심사위원 네 명 점수, mon 이번 달 순위 점수
}
export interface Build {
  lot: number; size: Size; theme: Theme; devs: Device[]; crew: string[]; guest: number; price: number; name: string;
  weeks: number; left: number; pts: { story: number; craft: number; art: number }; test: boolean; swapped: boolean;
  way: number; start: number; tick: number; ask: number; job: number; asked: number; bugs: number; fix: boolean; // ask 지금 고를 담당(JOBS 번호, 없으면 -1), job 정한 담당 수
}
export interface Team {
  id: number; g: number; looks: string[]; phase: 'come' | 'wait' | 'enter' | 'play' | 'leave'; left: number; room: number;
  at: number; walk: number; need: number; spent: number; limit: number; clock: number; hints: number; stuck: number; hold: boolean; broke: boolean; stood: boolean; times: number[]; ok: boolean;
}
export interface Fac { id: number; k: string; u: number; v: number }
export interface Game {
  v: 2; rng: number; t: number; name: string; money: number; pop: number; rp: number; themes: Theme[]; devices: Device[]; mid: boolean; staff: Staff[];
  rooms: Room[]; build: Build | null; facs: Fac[]; teams: Team[]; acc: number; next: number; known: string[]; masters: string[]; goals: string[];
  loan: number; ad: number; reviews: { room: string; g: number; sat: number; say: string }[]; tut: number; ended: boolean; month: { in: number; out: number }; last: { in: number; out: number }; year: { teams: number; earn: number; best: number };
  exp: Record<string, number>; fan: number[]; bag: Record<string, number>; apply: string[]; pairs: string[]; hall: { name: string; theme: Theme; sum: number; y: number }[]; chart: { name: string; pts: number; mine: boolean }[]; rank: number; top: number;
  opens: { name: string; cr: number[] }[]; awards: { y: number; name: string; room: string; win: boolean }[]; evNext: number; seen: string[]; offers: string[];
}
export type Ev =
  | { k: 'solve' | 'stuck' | 'hint' | 'broke'; team: number }
  | { k: 'result'; team: number; rec: Rec; pay: number; pop: number }
  | { k: 'pts'; stat: 'story' | 'craft' | 'art'; n: number; staff: string }
  | { k: 'test' | 'month' | 'yearEnd' | 'loan' | 'ask' | 'merchant' } | { k: 'event'; id: string } | { k: 'fan'; g: number; lv: number; item: string } | { k: 'pair'; name: string } | { k: 'rank'; rank: number; was: number } | { k: 'level'; name: string; lv: number } | { k: 'bug'; staff: string } | { k: 'goal'; id: string } | { k: 'fixed'; lot: number } | { k: 'guest'; g: number };

const START: Device[] = (Object.keys(DEVICES) as Device[]).filter((d) => dev(d).rp === 0);
export const person = (id: string): Staff => ({ id, lv: 1, s: { ...STAFF[id].s }, en: 100, tr: 0 });
export type Carry = Pick<Game, 'exp' | 'known' | 'masters'>;
export function newGame(seed: number, name = '지하 1층 방탈출', carry?: Carry): Game {
  return {
    v: 2, rng: seed >>> 0, t: 0, name, money: 1500, pop: 0, rp: 0, themes: (Object.keys(THEMES) as Theme[]).filter((t) => THEMES[t].rp === 0), devices: [...START], mid: false,
    staff: [person('ko'), person('ma')], rooms: [], build: null, facs: [{ id: 1, k: 'chair', u: 5, v: 6 }, { id: 2, k: 'chair', u: 6, v: 6 }], teams: [], acc: 0.7, next: 3, known: [...(carry?.known ?? [])], masters: [...(carry?.masters ?? [])], goals: [],
    loan: 0, ad: -9, reviews: [], tut: 0, ended: false, month: { in: 0, out: 0 }, last: { in: 0, out: 0 }, year: { teams: 0, earn: 0, best: 0 },
    exp: { ...carry?.exp }, fan: GUESTS.map(() => 0), bag: {}, apply: [], pairs: [], hall: [], chart: [], rank: 0, top: 0, opens: [], awards: [], evNext: 9, seen: [], offers: [],
  };
}
function rand(g: Game): number { // mulberry32
  g.rng = (g.rng + 0x6d2b79f5) >>> 0; let x = g.rng;
  x = Math.imul(x ^ (x >>> 15), x | 1); x ^= x + Math.imul(x ^ (x >>> 7), x | 61); return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
}
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
// ---- 레벨: 테마와 장치는 쓸수록, 손님은 만족할수록 오른다
const lvOf = (x: number, t: number[]) => t.filter((n) => x >= n).length;
export const level = (g: Game, name: string) => 1 + lvOf(g.exp[name] ?? 0, SKILLLV), fanLv = (g: Game, i: number) => lvOf(g.fan[i] ?? 0, FANLV);
function learn(g: Game, name: string, n: number, ev: Ev[]) { const was = level(g, name); g.exp[name] = (g.exp[name] ?? 0) + n; const lv = level(g, name); if (lv > was) { ev.push({ k: 'level', name, lv }); if (lv >= 3) goal(g, 'lv3', ev); } }
export const year = (g: Game) => Math.floor(g.t / 48) + 1, month = (g: Game) => Math.floor((g.t % 48) / 4) + 1, season = (g: Game) => SEASONS[month(g)];
const tired = (p: Staff) => (p.en < 30 ? 0.6 : 1), who = (g: Game, id: string) => g.staff.some((s) => s.id === id), feels = (t: Theme, f: string) => (THEMES[t].feel as readonly string[]).includes(f);
const earn = (g: Game, n: number) => { g.money += n; if (n > 0) { g.month.in += n; g.year.earn += n; } else g.month.out -= n; };

// ---- 방 계산
export const fit = (t: Theme, d: Device) => [0, 6, 10][dev(d).feel.filter((f) => (THEMES[t].feel as readonly string[]).includes(f)).length];
export const isMaster = (t: Theme, devs: Device[]) => MASTERS.find((m) => m.theme === t && m.devs.every((d) => devs.includes(d)));
export const minutes = (d: Device, guest: number) => dev(d).min * clamp(1.2 ** (dev(d).lv - GUESTS[guest].lv - (dev(d).kind === GUESTS[guest].good ? 1.5 : 0)), 0.4, 2.5);
export const estimate = (devs: Device[], guest: number) => devs.reduce((a, d) => a + minutes(d, guest), 0) + Math.max(0, devs.length - 1) * 2;
export function order(devs: Device[]) {
  const k = devs.map((d) => dev(d).kind), l = devs.map((d) => dev(d).lv);
  return { kinds: new Set(k).size >= 3, last: l.length > 0 && l[l.length - 1] === Math.max(...l), mix: k.every((x, i) => !i || x !== k[i - 1]) };
}
export const comp = (b: Pick<Build, 'pts' | 'size'>) => 100 * (1 - Math.exp(-(b.pts.story + b.pts.craft + b.pts.art) / SIZES[b.size].target));
export const seats = (g: Game) => g.facs.reduce((a, f) => a + FACS[f.k].seat, 0);
const has = (g: Game, k: string) => g.facs.some((f) => f.k === k);
export const shop = (g: Game) => ({ clean: 2 + (has(g, 'lock') ? 1 : 0) + (has(g, 'wc') ? 2 : 0), wait: Math.min(5, seats(g) / 2) });
export function plants(g: Game, r: Pick<Room, 'lot' | 'size'>) {
  const b = LOTS[r.lot].box(r.size);
  return Math.min(2, g.facs.filter((f) => f.k === 'plant' && f.u >= b.u - 1 && f.u <= b.u + b.w && f.v >= b.v - 1 && f.v <= b.v + b.h).length);
}
const FREE_HINT = (g: Game) => (g.staff.some((s) => s.id === 'gu') ? 2 : 1);

export interface Play { solved: number; left: number; ok: boolean; hints: number; broke: boolean; stood: boolean }
export function score(g: Game, r: Room, p: Play) {
  const n = r.devs.length, o = order(r.devs);
  const fun = r.devs.slice(0, p.solved).reduce((a, d) => a + dev(d).fun + (level(g, d) - 1) * 0.5 + (r.guest === 0 && g.staff.some((s) => s.id === 'ko') ? 1 : 0) + (dev(d).kind === '추리' && r.crew.includes('cheon') ? 1 : 0), 0) / n;
  const quality = Math.min(20, fun * 1.5) + level(g, r.theme) - 1 + r.comp * 0.15 + r.devs.reduce((a, d) => a + fit(r.theme, d), 0) / n;
  const tense = p.ok ? (p.left <= 5 ? 35 : p.left <= 12 ? 28 : p.left <= 20 ? 16 : 4) : p.solved === n - 1 ? 20 : 0;
  const s = shop(g), minus = Math.max(0, p.hints - FREE_HINT(g)) * 3 + (p.broke ? 10 : 0) + (p.stood ? 5 : 0) + (r.price === 2 ? 5 : 0);
  return clamp(quality + tense + 5 * (+o.kinds + +o.last + +o.mix) + s.clean + s.wait + plants(g, r) + (isMaster(r.theme, r.devs) ? 8 : 0) + clamp((sumOf(r.cr) - 20) / 3, -4, 5) + Math.min(5, pairs(g).reduce((a, p) => a + p.sat, 0)) + (who(g, 'scary') && feels(r.theme, '무서움') ? 3 : 0) + (who(g, 'actor') && feels(r.theme, '옛날') ? 3 : 0) - minus, 0, 100);
}
export const sumOf = (a: number[]) => a.reduce((x, y) => x + y, 0);
export const stars = (sat: number) => Math.round(sat / 10) / 2;

function say(g: Game, r: Room, tm: Team, p: Play, sat: number): string {
  const worst = tm.times.indexOf(Math.max(...tm.times)), bad = r.devs.find((d) => fit(r.theme, d) === 0), o = order(r.devs);
  const L: string[] = [];
  if (p.broke) L.push('풀던 장치가 고장 났어요. 김빠졌어요.');
  if (!p.ok && p.solved < r.devs.length - 1) L.push(`${r.devs[Math.min(p.solved, r.devs.length - 1)]}에서 시간이 다 갔어요. 너무 어려워요.`);
  if (!p.ok && p.solved === r.devs.length - 1) L.push(`마지막 ${r.devs[p.solved]}만 풀면 됐는데! 아까워요.`);
  if (p.ok && p.left > 20) L.push(`${Math.round(p.left)}분이나 남았어요. 너무 쉬워요.`);
  else if (p.ok && p.left > 12) L.push(`${Math.round(p.left)}분 남기고 나왔어요. 조금 더 어려워도 좋겠어요.`);
  if (p.ok && p.left <= 5) L.push(`${Math.max(1, Math.round(p.left))}분 남기고 탈출! 심장 터지는 줄 알았어요.`);
  if (p.hints > FREE_HINT(g)) L.push(`힌트를 ${p.hints}번이나 받았어요. ${r.devs[worst]}에서 오래 헤맸어요.`);
  if (p.stood) L.push('서서 기다렸더니 다리가 아파요.');
  if (sat < 75) {
    if (bad) L.push(`${r.theme}인데 웬 ${bad}?`);
    if (!o.kinds) L.push('비슷한 문제만 나와서 심심했어요.');
    if (!o.mix) L.push('같은 종류가 연달아 나와요.');
    if (r.comp < 45) L.push('소품이 조금 엉성해요.');
    if (shop(g).clean < 4) L.push('화장실이 있으면 좋겠어요.');
  } else L.push(isMaster(r.theme, r.devs) ? '이야기가 딱 맞아떨어져요. 명작이에요!' : '친구한테 꼭 하라고 할 거예요.');
  return L[Math.floor(rand(g) * Math.min(2, L.length))] ?? '무난하게 재밌었어요.';
}

// ---- 손님
const room = (g: Game, id: number) => g.rooms.find((r) => r.id === id);
export const unlocked = (g: Game) => GUESTS.map((_, i) => i).filter((i) => g.pop >= GUESTS[i].pop || g.reviews.some((r) => r.g === i));
function pick<T>(g: Game, xs: T[], w: (x: T) => number): T | undefined {
  let r = rand(g) * xs.reduce((a, x) => a + w(x), 0);
  for (const x of xs) if ((r -= w(x)) <= 0) return x;
  return xs[xs.length - 1];
}
function arrive(g: Game, ev: Ev[]) {
  const kinds = unlocked(g), k = pick(g, kinds, (i) => (g.rooms.some((r) => r.guest === i) ? 2 : 1) * (1 + 0.15 * fanLv(g, i)) * (season(g)?.guest === i ? season(g).mul : 1))!, G = GUESTS[k];
  if (GUESTS[k].pop > 0 && !g.reviews.some((r) => r.g === k) && !g.teams.some((t) => t.g === k)) ev.push({ k: 'guest', g: k });
  const pool = [...G.looks], looks: string[] = [];
  while (looks.length < G.n) looks.push(pool.splice(Math.floor(rand(g) * pool.length), 1)[0]);
  g.teams.push({ id: g.next++, g: k, looks, phase: 'come', left: 4, room: 0, at: 0, walk: 0, need: 0, spent: 0, limit: 0, clock: 0, hints: 0, stuck: 0, hold: false, broke: false, stood: false, times: [], ok: false });
}
function setDevice(g: Game, tm: Team, r: Room, ev: Ev[]) {
  const d = r.devs[tm.at]; tm.need = minutes(d, tm.g) * (0.8 + rand(g) * 0.4); tm.spent = 0; tm.limit = dev(d).min * 1.2; tm.stuck = 0; tm.hold = false; tm.walk = tm.at ? 2 : 0;
  if (!tm.broke && rand(g) * 100 < (dev(d).fault + r.bugs * 0.35) * (who(g, 'eng') ? 0.5 : 1)) { tm.broke = true; tm.need += 4; ev.push({ k: 'broke', team: tm.id }); }
}
export function hint(g: Game, id: number, ev: Ev[] = []) {
  const tm = g.teams.find((t) => t.id === id); if (!tm || tm.phase !== 'play' || !tm.stuck) return false;
  const d = room(g, tm.room)!.devs[tm.at]; tm.need /= 2; tm.hints++; tm.stuck = 0; tm.hold = false; tm.limit = tm.spent + dev(d).min * 0.75; ev.push({ k: 'hint', team: id }); return true;
}
export const hold = (g: Game, id: number) => { const tm = g.teams.find((t) => t.id === id); if (tm?.stuck) tm.hold = true; };
const best = (g: Game, s: Stat) => Math.max(...g.staff.map((p) => p.s[s]));

function finish(g: Game, tm: Team, r: Room, ev: Ev[]) {
  const p: Play = { solved: tm.at, left: Math.max(0, 60 - tm.clock), ok: tm.ok, hints: tm.hints, broke: tm.broke, stood: tm.stood }, sat = score(g, r, p);
  const rec: Rec = { g: tm.g, times: [...tm.times], hints: tm.hints, left: Math.round(p.left), ok: tm.ok, sat, say: say(g, r, tm, p, sat) };
  r.hist = [rec, ...r.hist].slice(0, 5); r.count++; r.sum += sat; r.mon += sat / 5; r.fresh = Math.max(0, r.fresh - 2); g.reviews = [{ room: r.name, g: tm.g, sat, say: rec.say }, ...g.reviews].slice(0, 40);
  const pay = PRICE[r.price] * GUESTS[tm.g].n * CREW * (1 + 0.04 * fanLv(g, tm.g)) + (has(g, 'vend') ? 3 * g.facs.filter((f) => f.k === 'vend').length : 0), was = g.pop, fl = fanLv(g, tm.g);
  g.pop = Math.max(0, g.pop + (sat - 50) / 10 + (sat >= 70 && has(g, 'photo') ? 1 : 0)); g.rp += sat / 10; earn(g, pay); g.year.teams++; g.year.best = Math.max(g.year.best, sat);
  tm.phase = 'leave'; tm.left = 6; r.closed = Math.max(r.closed, (5 - (has(g, 'tool') ? 2 : 0)) / WEEK);
  if (tm.broke) { r.closed = Math.max(0.5, 1.5 - best(g, 'craft') * 0.05) / (g.staff.some((s) => s.id === 'ma') ? 2 : 1); r.why = '수리'; }
  ev.push({ k: 'result', team: tm.id, rec, pay, pop: g.pop - was });
  if (sat >= 70) learn(g, r.theme, 0.25, ev);
  if (sat > 45) { g.fan[tm.g] += (sat - 40) / 25; const lv = fanLv(g, tm.g); if (lv > fl) { const item = ['drink', 'paint', 'flyer', 'box', 'box'][lv - 1]; give(g, item); ev.push({ k: 'fan', g: tm.g, lv, item }); if (lv >= 3) goal(g, 'fan', ev); } }
  if (tm.ok && p.left <= 5) goal(g, 'escape', ev);
  if (stars(sat) >= 3) goal(g, 'star3', ev);
  if (stars(sat) >= 4) goal(g, 'star4', ev);
}
function goal(g: Game, id: string, ev: Ev[]) {
  if (g.goals.includes(id)) return;
  g.goals.push(id); earn(g, GOALS.find((x) => x.id === id)!.money); ev.push({ k: 'goal', id });
}

// ---- 시간
export const rent = (g: Game) => 120 * (Math.floor((g.t - 1) / 48) + 1); // 해마다 오른다
export const rate = (g: Game) => (g.rooms.length ? 0.6 + Math.sqrt(g.pop) / 5 + 0.03 * g.fan.reduce((a, _, i) => a + fanLv(g, i), 0) : 0);
export function step(g: Game, dt: number): Ev[] {
  const ev: Ev[] = [], w0 = Math.floor(g.t); g.t += dt / WEEK;
  for (const r of g.rooms) if (r.closed > 0) { r.closed -= dt / WEEK; if (r.closed <= 0) { r.closed = 0; if (r.why) { r.why = ''; ev.push({ k: 'fixed', lot: r.lot }); } } }
  if (g.rooms.length) {
    g.acc = Math.min(2, g.acc + (rate(g) * dt) / WEEK);
    if (g.acc >= 1 && g.teams.filter((t) => t.phase === 'come' || t.phase === 'wait').length < MAX_WAIT) { g.acc -= 1; arrive(g, ev); }
  }
  for (const tm of [...g.teams]) {
    if (tm.phase === 'come' && (tm.left -= dt) <= 0) tm.phase = 'wait';
    if (tm.phase === 'wait') {
      const free = g.rooms.filter((r) => r.closed <= 0 && !g.teams.some((t) => t.room === r.id && (t.phase === 'enter' || t.phase === 'play')));
      const r = pick(g, free, (r) => ((THEMES[r.theme].feel as readonly string[]).includes(GUESTS[tm.g].like) ? 2 : 1) * (r.guest === tm.g ? 2 : 1) * (0.5 + sumOf(r.cr) / 40) * (season(g)?.feel && feels(r.theme, season(g).feel!) ? season(g).mul : 1) * (r.fresh <= 0 ? 0.05 : r.fresh < 30 ? 0.5 : 1));
      if (r) { tm.phase = 'enter'; tm.left = 4; tm.room = r.id; } else {
        const ahead = g.teams.filter((t) => t.phase === 'wait' && t.id <= tm.id).reduce((a, t) => a + t.looks.length, 0);
        if (ahead > seats(g)) tm.stood = true;
        if (!g.rooms.length) { tm.phase = 'leave'; tm.left = 6; }
      }
    } else if (tm.phase === 'enter') { if ((tm.left -= dt) <= 0) { tm.phase = 'play'; setDevice(g, tm, room(g, tm.room)!, ev); } }
    else if (tm.phase === 'play') {
      const r = room(g, tm.room)!, m = dt * MIN; tm.clock += m;
      if (tm.walk > 0) tm.walk -= m; else {
        tm.need -= m; tm.spent += m;
        if (tm.need <= 0) {
          tm.times.push(tm.spent); tm.at++; ev.push({ k: 'solve', team: tm.id });
          if (tm.at === r.devs.length) { tm.ok = true; finish(g, tm, r, ev); continue; }
          setDevice(g, tm, r, ev);
        } else if (!tm.stuck && tm.spent > tm.limit) { tm.stuck = Math.max(0.5, 7 - 0.3 * best(g, 'care')); ev.push({ k: 'stuck', team: tm.id }); }
        else if (tm.stuck && !tm.hold && (tm.stuck -= m) <= 0) { tm.stuck = 0.01; hint(g, tm.id, ev); }
      }
      if (tm.phase === 'play' && tm.clock >= 60) { tm.times.push(tm.spent); finish(g, tm, r, ev); }
    } else if (tm.phase === 'leave' && (tm.left -= dt) <= 0) g.teams.splice(g.teams.indexOf(tm), 1);
  }
  if (g.build && !g.build.test) work(g, g.build, ev);
  for (let w = w0 + 1; w <= Math.floor(g.t); w++) week(g, w, ev);
  if (g.pop >= 20) goal(g, 'pop20', ev);
  if (g.pop >= 50) goal(g, 'pop50', ev);
  if (g.pop >= 220) goal(g, 'pop220', ev);
  return ev;
}
function week(g: Game, w: number, ev: Ev[]) {
  g.pop *= 0.985;
  const at = new Set(g.build && !g.build.test ? g.build.crew : []);
  for (const p of g.staff) p.en = clamp(p.en + (at.has(p.id) ? -4 : has(g, 'rest') ? 16 : 8), 0, 100);
  if (w % 4 === 0) {
    earn(g, -rent(g) - g.staff.reduce((a, s) => a + STAFF[s.id].pay, 0));
    if (g.loan && w - g.loan >= 48 && w - g.loan < 88) earn(g, -100);
    g.last = g.month; g.month = { in: 0, out: 0 }; ev.push({ k: 'month' });
  }
  if (g.money < 0 && !g.loan) { g.loan = w; g.money += 1000; ev.push({ k: 'loan' }); }
  if (w % 4 === 0) chart(g, w / 4, ev);
  if (w % 48 === 0) { awards(g, w / 48, ev); if (w === 48 * YEARS) g.ended = true; ev.push({ k: 'yearEnd' }); }
  if (w % 14 === 5 && w > 6) { g.offers = Object.keys(ITEMS).sort(() => rand(g) - 0.5).slice(0, 3); ev.push({ k: 'merchant' }); }
  else if (w >= g.evNext && g.rooms.length) {
    if (g.seen.length === EVENTS.length) g.seen = []; const e = pick(g, EVENTS.filter((x) => !g.seen.includes(x.id)), () => 1)!; g.seen.push(e.id); g.evNext = w + 5 + Math.floor(rand(g) * 4); ev.push({ k: 'event', id: e.id });
  }
}

// ---- 방 만드는 동안: 직원이 1주에 여섯 번 점수를 낸다. 세 번 담당을 고르고, 불량도 쌓인다
export const progress = (g: Game) => { const b = g.build; return !b ? 0 : b.test ? 1 : clamp((g.t - b.start) / b.weeks, 0, 1); };
function work(g: Game, b: Build, ev: Ev[]) {
  const p = progress(g); b.left = Math.max(0, Math.ceil(b.start + b.weeks - g.t));
  if (!b.fix) {
    if (b.ask < 0 && b.job < 3 && p >= b.job / 3) { b.ask = b.job; b.asked = g.t; ev.push({ k: 'ask' }); }
    else if (b.ask >= 0 && g.t - b.asked > 0.25) pickJob(g, bestFor(g, JOBS[b.ask].s), ev); // 고르지 않고 두면 알아서 맡는다
  }
  for (const n = Math.floor(p * b.weeks * 6); b.tick < n; b.tick++) b.crew.forEach((id, i) => {
    const s = g.staff.find((x) => x.id === id); if (!s) return;
    if (b.fix) { const n = Math.min(b.bugs, (s.s.craft * tired(s)) / 14); b.bugs -= n; return; }
    const k = JOBS[(b.tick + i) % 3].s, luck = id === 'oops' ? [0, 1, 1, 2][Math.floor(rand(g) * 4)] : 1, up = id === 'baek' && feels(b.theme, '일상') ? 1.2 : 1;
    const v = (s.s[k] / 2) * up * luck * tired(s) * (0.8 + rand(g) * 0.4) * (SIZES[b.size].weeks / b.weeks) * WAYS[b.way].pts; b.pts[k] += v; if (v >= 0.5) ev.push({ k: 'pts', stat: k, n: Math.round(v), staff: id });
    if (rand(g) < Math.max(0.05, 0.3 - s.s.craft * 0.006) * WAYS[b.way].bug * (6 / b.weeks) * (2 / (b.crew.length + 1))) { b.bugs++; ev.push({ k: 'bug', staff: id }); }
  });
  if (p >= 1) { while (b.job < 3 && !b.fix) { b.ask = b.job; pickJob(g, bestFor(g, JOBS[b.ask].s), ev); } b.test = true; b.fix = false; b.left = 0; ev.push({ k: 'test' }); }
}
const bestFor = (g: Game, s: Stat) => g.staff.reduce((a, b) => (b.s[s] * tired(b) > a.s[s] * tired(a) ? b : a)).id;
export const PRO = { cost: 150, power: (g: Game) => 14 + year(g) * 8 }; // 밖에서 부르는 전문가
export function pickJob(g: Game, id: string, ev: Ev[] = []): { n: number; crit: boolean } | string {
  const b = g.build; if (!b || b.ask < 0) return '지금 맡길 일이 없어요'; const k = JOBS[b.ask].s, s = g.staff.find((x) => x.id === id);
  if (!s && id !== 'pro') return '우리 직원이 아니에요'; if (!s && g.money < PRO.cost) return '돈이 모자라요';
  const crit = rand(g) < (id === 'writer' ? 0.3 : 0.15), n = Math.round((s ? s.s[k] * tired(s) : PRO.power(g)) * (1.8 + rand(g)) * (crit ? 2 : 1));
  if (s) s.en = Math.max(0, s.en - 15); else earn(g, -PRO.cost);
  b.pts[k] += n; b.job++; b.ask = -1; for (let i = 0; i < 4; i++) ev.push({ k: 'pts', stat: k, n: Math.ceil(n / 4), staff: id }); return { n, crit };
}
export function moreFix(g: Game): string { const b = g.build; if (!b?.test) return '시험 중이 아니에요'; if (b.bugs < 1) return '고칠 불량이 없어요'; Object.assign(b, { test: false, fix: true, start: g.t, weeks: 1, left: 1, tick: 0 }); return ''; }
// 개업 심사: 네 사람이 10점씩. 해가 갈수록 눈이 높아진다
export function review(g: Game, b: Build): number[] {
  const T = (SIZES[b.size].target / 3) * (1 + 0.9 * (year(g) - 1)), q = (x: number) => 9 * (1 - Math.exp(-x / T)), o = order(b.devs), n = b.devs.length, f = b.devs.reduce((a, d) => a + fit(b.theme, d), 0) / n, e = Math.abs(54 - estimate(b.devs, b.guest));
  const fun = b.devs.reduce((a, d) => a + dev(d).fun + (level(g, d) - 1) * 0.5, 0) / n;
  return [q(b.pts.story) + (o.last ? 0.8 : 0) + (isMaster(b.theme, b.devs) ? 1.5 : 0), q(b.pts.craft) + (o.kinds ? 0.8 : 0) - b.bugs * 0.15, q(b.pts.art) + (f - 5) * 0.2 + (level(g, b.theme) - 1) * 0.3, 2.5 + fun * 1.15 - e * 0.2 + (o.mix ? 0.5 : 0)].map((x) => clamp(Math.round(x + rand(g) * 1.6 - 0.8), 1, 10));
}

// ---- 이달의 방 순위와 연말 시상식
function chart(g: Game, m: number, ev: Ev[]) {
  const was = g.rank, r = RIVALS.map((name, i) => ({ name, pts: Math.round((56 - i * 4.6) * (1 + m * 0.008) * (0.88 + rand(g) * 0.24)), mine: false }));
  for (const x of g.rooms) { r.push({ name: x.name, pts: Math.round(x.mon + (sumOf(x.cr) * x.fresh) / 200), mine: true }); x.mon = 0; }
  r.sort((a, b) => b.pts - a.pts); g.chart = r.slice(0, 10); const at = g.chart.findIndex((x) => x.mine) + 1; g.rank = at; if (!at) return;
  g.top = g.top ? Math.min(g.top, at) : at; g.pop += at === 1 ? 10 : at <= 3 ? 5 : 2; goal(g, 'chart', ev); if (at === 1) goal(g, 'first', ev); ev.push({ k: 'rank', rank: at, was });
}
export const PRIZES = [{ name: '이야기상', i: 0, money: 200 }, { name: '손재주상', i: 1, money: 200 }, { name: '분위기상', i: 2, money: 200 }, { name: '올해의 방 대상', i: -1, money: 1000 }];
function awards(g: Game, y: number, ev: Ev[]) {
  for (const p of PRIZES) {
    const val = (x: { cr: number[] }) => (p.i < 0 ? sumOf(x.cr) : x.cr[p.i]), best = g.opens.reduce<(typeof g.opens)[0] | null>((a, x) => (!a || val(x) > val(a) ? x : a), null), bar = p.i < 0 ? 30 + y : Math.min(9, 7 + y), win = !!best && val(best) >= bar;
    g.awards.push({ y, name: p.name, room: win ? best!.name : RIVALS[Math.floor(rand(g) * RIVALS.length)], win }); if (win) { earn(g, p.money); g.pop += p.i < 0 ? 40 : 10; goal(g, 'award', ev); }
  }
  g.opens = [];
}
export const finalScore = (g: Game) => ({ '남은 돈': Math.max(0, Math.round(g.money / 10)), '인기': Math.round(g.pop * 5), '명작': g.masters.length * 200, '명예의 전당': g.hall.length * 300, '시상식': g.awards.filter((a) => a.win).length * 200, '목표': g.goals.length * 50, '손님 친밀도': g.fan.reduce((a, _, i) => a + fanLv(g, i), 0) * 30 });

// ---- 사건, 물건, 떠돌이 장수
const give = (g: Game, k: string) => { g.bag[k] = (g.bag[k] ?? 0) + 1; };
export function choose(g: Game, id: string, i: 0 | 1): string { const e = EVENTS.find((x) => x.id === id)!, [, say, f] = i ? e.b : e.a; if (f.money) earn(g, f.money); g.pop = Math.max(0, g.pop + (f.pop ?? 0)); g.rp += f.rp ?? 0; if (f.en) for (const s of g.staff) s.en = clamp(s.en + f.en, 0, 100); if (f.item) give(g, f.item); return say; }
export function buy(g: Game, k: string): string { if (!g.offers.includes(k)) return '지금은 안 팔아요'; if (g.money < ITEMS[k].cost) return '돈이 모자라요'; earn(g, -ITEMS[k].cost); give(g, k); return ''; }
export function use(g: Game, k: string, to: string, ev: Ev[] = []): string {
  if (!g.bag[k]) return '가방에 없어요';
  if (k === 'drink') { const s = g.staff.find((x) => x.id === to); if (!s) return '직원을 골라 주세요'; s.en = Math.min(100, s.en + 50); }
  else if (k === 'paint') { const r = room(g, Number(to)); if (!r) return '방을 골라 주세요'; r.fresh = Math.min(100, r.fresh + 30); }
  else if (k === 'box') { if (!g.themes.includes(to as Theme) && !g.devices.includes(to as Device)) return '테마나 장치를 골라 주세요'; learn(g, to, 3, ev); } else g.pop += 12;
  g.bag[k]--; return '';
}

// ---- 자리 궁합
export function pairs(g: Game) {
  const near = (a: Box, b: Box) => a.u <= b.u + b.w && b.u <= a.u + a.w && a.v <= b.v + b.h && b.v <= a.v + a.h && !((a.u === b.u + b.w || b.u === a.u + a.w) && (a.v === b.v + b.h || b.v === a.v + a.h)); // 변이 맞닿을 때만
  return PAIRS.filter((p) => g.facs.some((a) => a.k === p.a && (p.b.startsWith('방:') ? g.rooms.some((r) => feels(r.theme, p.b.slice(2)) && near(fbox(a), LOTS[r.lot].box(r.size))) : g.facs.some((b) => b.k === p.b && near(fbox(a), fbox(b))))));
}
export function findPairs(g: Game, ev: Ev[]) { for (const p of pairs(g)) if (!g.pairs.includes(p.name)) { g.pairs.push(p.name); g.pop += p.pop; ev.push({ k: 'pair', name: p.name }); goal(g, 'pair', ev); } }

// ---- 조작. 안 되면 이유를 돌려준다(되면 '')
export const buildCost = (size: Size, theme: Theme, devs: Device[], renew = false) => SIZES[size].cost * (renew ? 0.5 : 1) + (renew ? 0 : THEMES[theme].cost) + devs.reduce((a, d) => a + dev(d).cost, 0);
export type Plan = Pick<Build, 'lot' | 'size' | 'theme' | 'devs' | 'crew' | 'guest' | 'price' | 'name'> & { way?: number };
export const busy = (g: Game, r: Room) => g.teams.some((t) => t.room === r.id && (t.phase === 'enter' || t.phase === 'play'));
export const buildWeeks = (g: Game, p: Pick<Plan, 'size' | 'way' | 'crew'>) => (g.tut < 2 ? 1 : SIZES[p.size].weeks + WAYS[p.way ?? 0].weeks - (p.crew.includes('maker') ? 1 : 0));
export function startBuild(g: Game, p: Plan): string {
  const old = g.rooms.find((r) => r.lot === p.lot), renew = !!old && old.theme === p.theme && old.size === p.size, way = p.way ?? 0, cost = buildCost(p.size, p.theme, p.devs, renew) + WAYS[way].cost;
  if (g.build) return '지금 만드는 방이 있어요';
  if (p.devs.length !== p.size || new Set(p.devs).size !== p.size) return `서로 다른 장치 ${p.size}개가 필요해요`;
  if (!g.themes.includes(p.theme) || p.devs.some((d) => !g.devices.includes(d))) return '아직 연구하지 않았어요';
  if (p.size === 4 && (!g.mid || LOTS[p.lot].max < 4)) return '이 자리에는 작은 방만 돼요';
  if (!p.crew.length || p.crew.some((c) => !g.staff.some((s) => s.id === c))) return '담당 직원을 골라 주세요';
  if (old && !renew) return '먼저 방을 허물어야 해요';
  if (old && busy(g, old)) return '손님이 나간 뒤에 할 수 있어요';
  if (!old && blocked(g, LOTS[p.lot].box(p.size))) return '시설이 놓여 있어요. 먼저 치워 주세요';
  if (g.money < cost) return '돈이 모자라요';
  const weeks = buildWeeks(g, p);
  if (old) g.rooms.splice(g.rooms.indexOf(old), 1);
  earn(g, -cost); g.build = { ...p, way, start: g.t, tick: 0, ask: -1, job: 0, asked: 0, bugs: 0, fix: false, devs: [...p.devs], crew: [...p.crew], weeks, left: weeks, pts: { story: 0, craft: 0, art: 0 }, test: false, swapped: false };
  return '';
}
export function testSwap(g: Game, i: number, d: Device): string {
  const b = g.build; if (!b?.test) return '시험 중이 아니에요';
  if (b.swapped) return '공짜 교체는 한 번이에요'; if (b.devs.includes(d) || !g.devices.includes(d)) return '고를 수 없어요';
  b.devs[i] = d; b.swapped = true; return '';
}
export function open(g: Game, name: string, ev: Ev[] = []): { master: string; cr: number[]; hall: boolean } {
  const b = g.build!, m = isMaster(b.theme, b.devs), cr = review(g, b), total = sumOf(cr), label = name.trim().slice(0, 14) || b.theme, hall = total >= 32; g.build = null;
  g.rooms.push({ id: g.next++, lot: b.lot, size: b.size, theme: b.theme, devs: b.devs, comp: comp(b), fresh: 100, guest: b.guest, price: b.price, name: label, swaps: 0, closed: 0, why: '', hist: [], count: 0, sum: 0, crew: b.crew, cr, bugs: b.bugs, mon: 0 });
  g.opens.push({ name: label, cr }); g.pop += Math.max(0, total - 18) * 0.5; if (hall) { g.hall.push({ name: label, theme: b.theme, sum: total, y: year(g) }); g.pop += 15; goal(g, 'hall', ev); }
  learn(g, b.theme, 2, ev); for (const d of b.devs) learn(g, d, 1.5, ev); findPairs(g, ev);
  if (b.crew.includes('master')) for (const s of g.staff) if (b.crew.includes(s.id)) for (const k of Object.keys(s.s) as Stat[]) s.s[k]++;
  for (const d of b.devs) { const k = `${b.theme}|${d}`; if (!g.known.includes(k)) g.known.push(k); }
  goal(g, 'open', ev); if (g.rooms.length >= 2) goal(g, 'two', ev); if (g.rooms.length >= 3) goal(g, 'three', ev);
  let master = ''; if (m) { goal(g, 'master', ev); if (!g.masters.includes(m.name)) { g.masters.push(m.name); master = m.name; } }
  if (g.rooms.length === 1) g.acc = Math.max(g.acc, 0.95);
  return { master, cr, hall };
}
export function swap(g: Game, id: number, i: number, d: Device, ev: Ev[] = []): string {
  const r = room(g, id)!; if (busy(g, r)) return '손님이 나간 뒤에 할 수 있어요'; if (r.why) return `${r.why} 중이에요`; if (r.swaps >= 3) return '이 방은 세 번 다 바꿨어요. 새로 꾸며 주세요';
  if (r.devs.includes(d) || !g.devices.includes(d)) return '고를 수 없어요'; if (g.money < dev(d).cost) return '돈이 모자라요';
  earn(g, -dev(d).cost); r.devs[i] = d; r.swaps++; r.fresh = Math.min(100, r.fresh + 15); r.closed = 1; r.why = '장치 교체'; r.hist = []; learn(g, d, 1, ev);
  if (!g.known.includes(`${r.theme}|${d}`)) g.known.push(`${r.theme}|${d}`);
  const m = isMaster(r.theme, r.devs); if (m && !g.masters.includes(m.name)) { g.masters.push(m.name); goal(g, 'master', ev); }
  goal(g, 'swap', ev); return '';
}
export function demolish(g: Game, id: number): string { const r = room(g, id)!; if (busy(g, r)) return '손님이 나간 뒤에 할 수 있어요'; g.rooms.splice(g.rooms.indexOf(r), 1); return ''; }
export function study(g: Game, what: Theme | Device | 'mid', ev: Ev[] = []): string {
  const rp = what === 'mid' ? MID_RP : what in THEMES ? THEMES[what as Theme].rp : dev(what as Device).rp; if (g.rp < rp) return '연구 점수가 모자라요';
  if (what === 'mid') { if (g.mid) return '이미 했어요'; g.mid = true; } else if (what in THEMES) { if (g.themes.includes(what as Theme)) return '이미 했어요'; g.themes.push(what as Theme); } else { if (g.devices.includes(what as Device)) return '이미 했어요'; g.devices.push(what as Device); }
  g.rp -= rp; goal(g, 'study', ev); return '';
}
export const trainCost = (s: Staff) => 5 + s.lv * 5;
export function train(g: Game, id: string): string {
  const s = g.staff.find((x) => x.id === id)!; if (s.lv >= 10) return '더 배울 것이 없어요'; if (g.rp < trainCost(s)) return '연구 점수가 모자라요';
  g.rp -= trainCost(s); s.lv++; const top = (Object.keys(s.s) as Stat[]).reduce((a, b) => (STAFF[id].s[b] > STAFF[id].s[a] ? b : a));
  for (const k of Object.keys(s.s) as Stat[]) s.s[k] += k === top ? 3 : 1;
  return '';
}
export function course(g: Game, id: string, c: number): { gain: Partial<Record<Stat, number>>; crit: boolean } | string {
  const s = g.staff.find((x) => x.id === id)!, C = COURSES[c], cost = courseCost(s, c); if (g.money < cost) return '돈이 모자라요'; if (g.rp < C.rp) return '연구 점수가 모자라요'; if (s.en < 30) return '지쳐서 쉬어야 해요';
  earn(g, -cost); g.rp -= C.rp; s.en -= 25; s.tr++; const crit = rand(g) < 0.12, gain: Partial<Record<Stat, number>> = {};
  for (const k of (C.up === 'all' ? Object.keys(s.s) : [C.up]) as Stat[]) { const n = (1 + Math.floor(rand(g) * 3)) * (crit ? 2 : 1); s.s[k] = Math.min(99, s.s[k] + n); gain[k] = n; } return { gain, crit };
}
export const courseCost = (s: Staff, c: number) => Math.round(COURSES[c].cost * (1 + s.tr * 0.3));
export const MAX_STAFF = 4, hireCost = (id: string) => STAFF[id].pay * 2;
export function recruit(g: Game, i: number): string {
  if (g.money < RECRUIT[i].cost) return '돈이 모자라요'; const pool = Object.keys(STAFF).filter((k) => !who(g, k)), out: string[] = [];
  while (out.length < 3) { const left = pool.filter((k) => !out.includes(k) && RECRUIT[i].w[STAFF[k].tier] > 0); if (!left.length) break; out.push(pick(g, left, (k) => RECRUIT[i].w[STAFF[k].tier])!); }
  if (!out.length) return '지원할 사람이 없어요'; earn(g, -RECRUIT[i].cost); g.apply = out; return '';
}
export function hire(g: Game, id: string): string {
  if (g.staff.length >= MAX_STAFF) return '지하에서는 네 명까지예요'; if (!g.apply.includes(id) || who(g, id)) return '지원한 사람이 아니에요'; if (g.money < hireCost(id)) return '돈이 모자라요';
  earn(g, -hireCost(id)); g.staff.push(person(id)); g.apply = g.apply.filter((x) => x !== id); return '';
}
export function fire(g: Game, id: string): string { if (g.staff.length < 2) return '한 명은 있어야 해요'; if (g.build?.crew.includes(id)) return '방을 만드는 중이에요'; g.staff = g.staff.filter((s) => s.id !== id); return ''; }
export const ADS = [{ name: '전단지', cost: 50, pop: 10 }, { name: '동네 신문', cost: 200, pop: 20 }];
export function advertise(g: Game, i: number): string {
  if (g.t - g.ad < 4) return '홍보는 한 달에 한 번이에요'; if (g.money < ADS[i].cost) return '돈이 모자라요';
  earn(g, -ADS[i].cost); g.pop += ADS[i].pop; g.ad = g.t; return '';
}

// ---- 시설 자리
type Box = { u: number; v: number; w: number; h: number };
const inside = (b: Box, u: number, v: number) => u >= b.u && u < b.u + b.w && v >= b.v && v < b.v + b.h;
export const fbox = (f: Pick<Fac, 'k' | 'u' | 'v'>): Box => ({ u: f.u, v: f.v, w: FACS[f.k].size, h: FACS[f.k].size });
const blocked = (g: Game, b: Box) => g.facs.some((f) => { const q = fbox(f); return q.u < b.u + b.w && b.u < q.u + q.w && q.v < b.v + b.h && b.v < q.v + q.h; });
const lotBox = (g: Game, i: number): Box => LOTS[i].box(g.rooms.find((r) => r.lot === i)?.size ?? (g.build?.lot === i ? g.build.size : 3));
export function solid(g: Game, facs = g.facs): boolean[][] { // [v][u] 가 막혔는지
  const m = Array.from({ length: N }, () => Array<boolean>(N).fill(false));
  for (let v = 0; v < N; v++) for (let u = 0; u < N; u++) m[v][u] = LOTS.some((_, i) => inside(lotBox(g, i), u, v)) || facs.some((f) => inside(fbox(f), u, v)) || (u === DESK[0] && v === DESK[1]);
  return m;
}
export function route(m: boolean[][], a: [number, number], b: [number, number]): [number, number][] | null { // 칸 단위 길찾기
  const key = (p: [number, number]) => p[1] * N + p[0], from = new Map<number, [number, number] | null>([[key(a), null]]), q = [a];
  while (q.length) {
    const p = q.shift()!; if (p[0] === b[0] && p[1] === b[1]) { const out = [p]; for (let c = from.get(key(p)); c; c = from.get(key(c))) out.unshift(c); return out; }
    for (const [x, y] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) { const n: [number, number] = [p[0] + x, p[1] + y]; if (n[0] < 0 || n[1] < 0 || n[0] >= N || n[1] >= N || from.has(key(n)) || (m[n[1]][n[0]] && !(n[0] === b[0] && n[1] === b[1]))) continue; from.set(key(n), p); q.push(n); }
  }
  return null;
}
export const FRONT: [number, number] = [4, 4]; // 접수대 앞
export function canPlace(g: Game, f: Pick<Fac, 'k' | 'u' | 'v'>, moving = 0): string {
  const rest = g.facs.filter((x) => x.id !== moving), b = fbox(f);
  if (b.u < 0 || b.v < 0 || b.u + b.w > N || b.v + b.h > N) return '가게 밖이에요';
  const m = solid(g, rest), stay = [STAIRS, FRONT, ...LOTS.map((l) => l.out)];
  for (let v = b.v; v < b.v + b.h; v++) for (let u = b.u; u < b.u + b.w; u++) if (m[v][u]) return '자리가 차 있어요'; else if (stay.some((s) => s[0] === u && s[1] === v)) return '문 앞과 계단 앞은 비워 두세요';
  const all = solid(g, [...rest, { id: -1, ...f }]);
  return stay.every((s) => route(all, STAIRS, s)) ? '' : '길이 막혀요';
}
export function place(g: Game, k: string, u: number, v: number, ev: Ev[] = []): string {
  const no = canPlace(g, { k, u, v }); if (no) return no; if (g.money < FACS[k].cost) return '돈이 모자라요';
  earn(g, -FACS[k].cost); g.facs.push({ id: g.next++, k, u, v }); findPairs(g, ev); return '';
}
export function move(g: Game, id: number, u: number, v: number, ev: Ev[] = []): string { const f = g.facs.find((x) => x.id === id)!, no = canPlace(g, { k: f.k, u, v }, id); if (!no) { f.u = u; f.v = v; findPairs(g, ev); } return no; }
export function sell(g: Game, id: number) { const f = g.facs.find((x) => x.id === id)!; g.facs.splice(g.facs.indexOf(f), 1); earn(g, FACS[f.k].cost / 2); }

export const date = (g: Game) => { const w = Math.floor(g.t); return { y: Math.floor(w / 48) + 1, m: Math.floor((w % 48) / 4) + 1, w: (w % 4) + 1 }; };
function upgrade(o: Record<string, any>) { // 첫 판(v 1) 저장을 잇는다. 만들던 방은 돈으로 돌려준다
  for (const s of o.staff) { s.en = 100; s.tr = 0; } for (const r of o.rooms) Object.assign(r, { cr: [5, 5, 5, 5], bugs: 0, mon: 0 });
  if (o.build) { o.money += buildCost(o.build.size, o.build.theme, o.build.devs); o.build = null; }
  const d = newGame(o.rng); for (const k of Object.keys(d) as (keyof Game)[]) if (!(k in o)) o[k] = d[k]; o.v = 2; o.ended = false; o.evNext = Math.floor(o.t) + 4;
}
export function load(text: string): Game | null { // 저장 자료는 밖에서 온 것일 수 있어 모양을 본다
  try {
    const raw = JSON.parse(text); if (raw?.v !== 1 && raw?.v !== 2) return null; if (raw.v === 1) upgrade(raw);
    const g = raw as Game, ok = [g.rng, g.t, g.money, g.pop, g.rp, g.next, g.acc].every(Number.isFinite) && typeof g.name === 'string' && [g.themes, g.devices, g.staff, g.rooms, g.facs, g.teams, g.known, g.masters, g.goals, g.reviews, g.fan, g.apply, g.pairs, g.hall, g.chart, g.opens, g.awards, g.seen, g.offers].every(Array.isArray) && !!g.exp && !!g.bag
      && g.themes.every((t) => Object.hasOwn(THEMES, t)) && g.devices.every((d) => Object.hasOwn(DEVICES, d)) && g.staff.length > 0 && g.staff.every((s) => Object.hasOwn(STAFF, s.id)) && g.facs.every((f) => Object.hasOwn(FACS, f.k))
      && [...g.rooms, ...(g.build ? [g.build] : [])].every((r) => Object.hasOwn(THEMES, r.theme) && LOTS[r.lot] && r.devs.every((d) => Object.hasOwn(DEVICES, d)));
    return ok ? g : null;
  } catch { return null; }
}
