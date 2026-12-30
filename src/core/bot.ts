// 1년을 대신 해 보는 단순한 사람. 균형을 볼 때와 시험에서 쓴다
import { COURSES, DEVICES, FACS, GUESTS, ITEMS, JOBS, LOTS, STAFF, STAT, THEMES, dev } from './data.ts';
import type { Device, Stat, Theme } from './data.ts';
import { buildCost, canPlace, estimate, fit, hire, newGame, open, order, place, startBuild, step, study, swap, train, trainCost, unlocked, advertise, choose, course, courseCost, fire, hireCost, moreFix, pickJob, recruit, sumOf, use } from './game.ts';
import type { Ev, Game } from './game.ts';

export function bot(seed: number, weeks: number, good: boolean, look?: (g: Game, ev: Ev[]) => void): Game {
  const g = newGame(seed); let r = seed; const rnd = () => ((r = (r * 48271) % 2147483647) / 2147483647);
  const mix = (theme: Theme, guest: number, keep = 250) => {
    let top = -1e9, out: Device[] = [];
    for (let i = 0; i < (good ? 200 : 1); i++) {
      const devs = [...g.devices].sort(() => rnd() - 0.5).slice(0, 3), o = order(devs), e = estimate(devs, guest);
      const v = -Math.abs(56 - e) + devs.reduce((a, d) => a + fit(theme, d) / 3 + dev(d).fun, 0) + 5 * (+o.kinds + +o.last + +o.mix) - (g.money - buildCost(3, theme, devs) < keep ? 500 : 0);
      if (v > top) { top = v; out = devs; }
    }
    return out;
  };
  while (g.t < weeks) {
    const w = Math.floor(g.t * 2), ev = step(g, 0.1); look?.(g, ev);
    for (const e of ev) if (e.k === 'event') choose(g, e.id, rnd() < 0.5 ? 0 : 1); else if (e.k === 'ask') { const s = JOBS[g.build!.ask].s; pickJob(g, good ? [...g.staff].sort((a, b) => b.s[s] * (b.en < 30 ? 0.6 : 1) - a.s[s] * (a.en < 30 ? 0.6 : 1))[0].id : g.staff[Math.floor(rnd() * g.staff.length)].id); }
    if (Math.floor(g.t * 2) === w) continue; // 조작은 한 주에 두 번
    if (g.build?.test && good && g.build.bugs > 9) moreFix(g);
    if (g.build?.test) { open(g, ''); if (g.tut < 2) g.tut = 2; }
    const lot = LOTS.findIndex((_, i) => !g.rooms.some((x) => x.lot === i));
    if (!g.build && (lot >= 0 || g.rooms.some((x) => x.fresh < 30))) {
      const old = lot < 0 ? g.rooms.find((x) => x.fresh < 30)! : null, theme = old?.theme ?? g.themes.filter((t) => !g.rooms.some((x) => x.theme === t))[0], ks = unlocked(g), guest = ks[Math.floor(rnd() * ks.length)], devs = mix(theme, guest);
      if (g.money - buildCost(3, theme, devs, !!old) > (g.rooms.length ? 400 : 100)) startBuild(g, { lot: old?.lot ?? [1, 0, 2].find((i) => !g.rooms.some((x) => x.lot === i))!, size: 3, theme, devs, crew: g.staff.map((s) => s.id), guest, price: 1, name: '' });
    }
    if (g.rooms.length > 1 && !g.build && g.money > (g.staff.length < 4 ? 900 : 2500) && (g.staff.length < 4 || (good && g.staff.some((s) => STAFF[s.id].tier === 0) && Math.floor(g.t) % 8 === 0))) {
      recruit(g, g.money > 3000 ? 2 : g.money > 1500 ? 1 : 0); const top = [...g.apply].sort((a, b) => STAFF[b].pay - STAFF[a].pay)[0];
      if (top && g.money > hireCost(top) + 600) { const low = [...g.staff].sort((a, b) => STAFF[a.id].pay - STAFF[b.id].pay)[0]; if (g.staff.length >= 4 && STAFF[top].tier > STAFF[low.id].tier) fire(g, low.id); hire(g, top); }
    }
    if (good && g.money > 600 && g.t - g.ad >= 4) advertise(g, g.money > 1500 ? 1 : 0);
    if (good) { for (const k of Object.keys(ITEMS)) if (g.bag[k]) use(g, k, k === 'drink' ? [...g.staff].sort((a, b) => a.en - b.en)[0].id : k === 'paint' ? String([...g.rooms].sort((a, b) => a.fresh - b.fresh)[0]?.id) : g.rooms[0]?.theme ?? '');
      if (g.money > 1200) for (const s of g.staff) if (s.en > 65 && g.rp > 12) { const c = (Object.keys(STAT) as Stat[]).reduce((a, k, i) => (s.s[k] > s.s[(Object.keys(STAT) as Stat[])[a]] ? i : a), 0); if (courseCost(s, c) < 150 && COURSES[c]) course(g, s.id, c); } }
    const next = [...(Object.keys(DEVICES) as Device[]).filter((d) => !g.devices.includes(d)).map((d) => [dev(d).rp, d] as const), ...(Object.keys(THEMES) as Theme[]).filter((t) => !g.themes.includes(t)).map((t) => [THEMES[t].rp, t] as const)].sort((a, b) => a[0] - b[0])[0];
    if (next && g.rp >= next[0]) study(g, next[1]); else if (!next && g.rp > trainCost(g.staff[0])) train(g, g.staff[0].id);
    for (const k of ['sofa', 'lock', 'wc', 'vend', 'rest', 'tool', 'plant']) if (!g.facs.some((f) => f.k === k) && g.money > FACS[k].cost + 600) { spot: for (let v = 7; v >= 3; v--) for (let u = 7; u >= 3; u--) if (!canPlace(g, { k, u, v })) { place(g, k, u, v); break spot; } }
    if (good) for (const x of g.rooms) if (x.hist.length >= 3 && !x.why && x.swaps < 3) {
      const slow = x.hist.filter((h) => h.left > 14).length, hard = x.hist.filter((h) => !h.ok).length; if (slow < 3 && hard < 3) continue;
      const i = x.devs.reduce((a, d, j) => ((slow >= 3 ? dev(d).lv < dev(x.devs[a]).lv : dev(d).lv > dev(x.devs[a]).lv) ? j : a), 0);
      const d = g.devices.filter((d) => !x.devs.includes(d) && (slow >= 3 ? dev(d).lv > dev(x.devs[i]).lv : dev(d).lv < dev(x.devs[i]).lv)).sort((a, b) => fit(x.theme, b) - fit(x.theme, a))[0]; if (d && g.money > 300) swap(g, x.id, i, d);
    }
  }
  return g;
}
export const line = (g: Game) => `돈 ${Math.round(g.money)} 인기 ${Math.round(g.pop)} 방 ${g.rooms.length} 팀 ${g.year.teams} 평균 ${(g.rooms.reduce((a, r) => a + r.sum, 0) / Math.max(1, g.rooms.reduce((a, r) => a + r.count, 0))).toFixed(0)} 최고 ${g.year.best.toFixed(0)} 심사 ${g.rooms.map((r) => sumOf(r.cr)).join('/')} 전당 ${g.hall.length} 상 ${g.awards.filter((a) => a.win).length} 순위 ${g.top} 친밀 ${g.fan.map((x) => Math.round(x)).join('/')} 능력 ${g.staff.reduce((a, s) => a + s.s.story + s.s.craft + s.s.art, 0)} 연구 ${g.devices.length + g.themes.length}/19 목표 ${g.goals.length} 손님층 ${unlocked(g).map((i) => GUESTS[i].name).length} 빚 ${g.loan}`;
