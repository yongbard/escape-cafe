import { describe, expect, it } from 'vitest';
import { bot, line } from './bot.ts';
import { DEVICES, LOTS, THEMES } from './data.ts';
import { FRONT, canPlace, estimate, fit, hint, load, newGame, open, order, place, route, score, solid, startBuild, step, study, swap } from './game.ts';
import type { Device, Theme } from './data.ts';
import type { Ev, Game, Plan, Room } from './game.ts';

const plan = (devs: Device[], theme: Theme = '할머니 댁'): Plan => ({ lot: 1, size: 3, theme, devs, crew: ['ko', 'ma'], guest: 0, price: 1, name: '' });
const D: Device[] = ['자물쇠 서랍', '숫자 자물쇠', '찢어진 편지'];
const run = (g: Game, sec: number, on?: (e: Ev) => void) => { for (let i = 0; i < sec * 10; i++) step(g, 0.1).forEach((e) => on?.(e)); };
const opened = () => { const g = newGame(1); expect(startBuild(g, plan(D))).toBe(''); run(g, 41); expect(g.build?.test).toBe(true); open(g, '첫 방'); return g; };

describe('방', () => {
  it('궁합과 순서', () => {
    expect(fit('할머니 댁', '찢어진 편지')).toBe(10); expect(fit('폐병원', '보물 지도')).toBe(0);
    expect(order(D)).toEqual({ kinds: true, last: true, mix: true }); expect(order(['숨은 열쇠', '자물쇠 서랍', '매듭 풀기']).mix).toBe(false);
  });
  it('아슬아슬한 탈출이 가장 높고, 못 가 본 장치의 재미는 없다', () => {
    const g = opened(), r = g.rooms[0], p = { solved: 3, ok: true, hints: 0, broke: false, stood: false };
    const s = [3, 10, 18, 30].map((left) => score(g, r, { ...p, left })); expect(s).toEqual([...s].sort((a, b) => b - a));
    expect(score(g, r, { ...p, ok: false, left: 0, solved: 2 })).toBeGreaterThan(score(g, r, { ...p, ok: false, left: 0, solved: 1 }));
  });
  it('만들 수 없는 때를 막는다', () => {
    const g = newGame(1); expect(startBuild(g, plan(['숨은 열쇠', '숨은 열쇠', '매듭 풀기']))).toContain('서로 다른');
    expect(startBuild(g, plan(['거울 글씨', '숨은 열쇠', '매듭 풀기']))).toContain('연구'); expect(startBuild(g, { ...plan(D), size: 4, devs: [...D, '숨은 열쇠'] })).toContain('작은 방');
    g.money = 10; expect(startBuild(g, plan(D))).toContain('돈'); expect(g.money).toBe(10); expect(study(g, '거울 글씨')).toContain('모자라');
  });
  it('손님이 있을 때는 바꾸지 못하고, 바꾸면 신선도가 오른다', () => {
    const g = opened(); run(g, 12); const r = g.rooms[0]; expect(swap(g, r.id, 0, '매듭 풀기')).toContain('나간 뒤');
    g.teams = []; r.fresh = 50; expect(swap(g, r.id, 0, '매듭 풀기')).toBe(''); expect(r.fresh).toBe(65); expect(r.why).toBe('장치 교체');
  });
});
describe('손님', () => {
  it('첫 손님이 들어와 풀고 후기를 남기고 나간다', () => {
    const g = opened(), seen: string[] = []; run(g, 60, (e) => seen.push(e.k)); expect(seen).toContain('solve'); expect(seen).toContain('result'); expect(g.reviews[0].say.length).toBeGreaterThan(3); expect(g.rooms[0].hist[0].times.length).toBeGreaterThan(0);
  });
  it('힌트는 막혔을 때만, 남은 시간을 반으로 줄인다', () => {
    const g = opened(); let id = 0; for (let i = 0; i < 9000 && !id; i++) for (const e of step(g, 0.1)) if (e.k === 'stuck') id = e.team;
    const t = g.teams.find((x) => x.id === id)!, n = t.need; expect(hint(g, id)).toBe(true); expect(t.need).toBeCloseTo(n / 2); expect(hint(g, id)).toBe(false);
  });
  it('방이 없으면 손님이 오지 않는다', () => { const g = newGame(3); run(g, 100); expect(g.teams.length).toBe(0); });
  it('쉬운 방은 시간이 남고 어려운 방은 모자란다', () => expect(estimate(['숨은 열쇠', '자물쇠 서랍', '매듭 풀기'], 2)).toBeLessThan(estimate(['거울 글씨', '저울 맞추기', '인체 모형'], 0)));
});
describe('시설', () => {
  it('문 앞과 길을 막을 수 없고, 언제나 모든 문까지 갈 수 있다', () => {
    const g = newGame(1); g.money = 1e6; for (const l of LOTS) expect(canPlace(g, { k: 'chair', u: l.out[0], v: l.out[1] })).toContain('비워'); expect(canPlace(g, { k: 'wc', u: 7, v: 7 })).toContain('밖');
    for (let v = 0; v < 8; v++) for (let u = 0; u < 8; u++) place(g, 'chair', u, v);
    const m = solid(g); for (const l of LOTS) expect(route(m, [3, 0], l.out)).toBeTruthy(); expect(route(m, [3, 0], FRONT)).toBeTruthy();
  });
});
describe('저장', () => {
  it('저장했다 불러오면 똑같이 이어진다', () => { const a = opened(); run(a, 20); const b = load(JSON.stringify(a))!; run(a, 200); run(b, 200); expect(JSON.stringify(b)).toBe(JSON.stringify(a)); });
  it('망가진 자료는 받지 않는다', () => { for (const s of ['', '{}', 'null', '{"v":1}', JSON.stringify({ ...newGame(1), themes: ['constructor'] }), JSON.stringify({ ...newGame(1), money: null })]) expect(load(s)).toBeNull(); });
});
describe('1년', () => {
  const G = [1, 2, 3, 4, 5, 6].map((s) => bot(s, 48.1, true)), B = [1, 2, 3, 4, 5, 6].map((s) => bot(s, 48.1, false)), avg = (x: Game[], f: (g: Game) => number) => x.reduce((a, g) => a + f(g), 0) / x.length;
  it('막히지 않고 끝까지 가며, 생각해서 만든 쪽이 낫다', () => {
    console.log([...G, ...B].map((g, i) => (i < 6 ? '생각  ' : '무작위 ') + line(g)).join('\n'));
    for (const g of [...G, ...B]) { expect(g.ended).toBe(true); for (const x of [g.money, g.pop, g.rp]) expect(Number.isFinite(x)).toBe(true); }
    expect(avg(G, (g) => g.pop)).toBeGreaterThan(avg(B, (g) => g.pop)); expect(G.every((g) => !g.loan)).toBe(true); expect(avg(G, (g) => g.rooms.length)).toBeGreaterThan(2);
  });
});
it('표의 이름이 서로 맞는다', () => { expect(Object.keys(THEMES).length).toBe(6); expect(Object.keys(DEVICES).length).toBe(13); });
export type { Room };
