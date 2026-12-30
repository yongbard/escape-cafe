import { DEVICES, FACS, GOALS, GUESTS, LOTS, MASTERS, MID_RP, PRICE_NAME, SIZES, STAFF, STAT, THEMES, dev } from '../core/data.ts';
import type { Device, Size, Stat, Theme } from '../core/data.ts';
import * as G from '../core/game.ts';
import type { Ev, Game, Plan, Room } from '../core/game.ts';
import { bot } from '../core/bot.ts';
import * as S from './scene.ts';

const $ = (q: string) => document.querySelector<HTMLElement>(q)!, KEY = 'escape-cafe-1', demo = new URLSearchParams(location.search).get('demo');
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const won = (n: number) => { const r = Math.round(n), a = Math.abs(r); return (r < 0 ? '-' : '') + (a >= 10000 ? `${Math.floor(a / 10000)}억 ${a % 10000 ? (a % 10000) + '만' : ''}` : `${a}만`) + '원'; };
const starText = (sat: number) => `<span class="star">별 ${G.stars(sat).toFixed(1)}</span>`;
const tryGet = () => { try { return localStorage.getItem(KEY); } catch { return null; } };

let g: Game = G.newGame(1), speed = 1, sheet = '', tick = '', tab = '방', step = 1, plan: Plan, roomId = 0, swapAt = -1, focusGuest = 0, started = false, confirm = '', testDone = false;
const talkQ: { who: string; text: string; then?: () => void; btns?: [string, () => void][] }[] = [];
const save = () => { if (!demo && started) try { localStorage.setItem(KEY, JSON.stringify(g)); } catch { toast('저장하지 못했어요. 더 → 저장 내보내기를 써 주세요', true); } };
function toast(t: string, no = false) { const p = document.createElement('p'); p.textContent = t; if (no) p.className = 'no'; const box = $('#toasts'); box.append(p); while (box.children.length > 3) box.firstChild!.remove(); setTimeout(() => p.remove(), 2600); }
const act = (err: string, good = '') => { if (err) toast(err, true); else if (good) toast(good); return !err; };

// ---- 말하기
function talk(who: string, ...lines: (string | { text: string; then?: () => void; btns?: [string, () => void][] })[]) { for (const l of lines) talkQ.push({ who, ...(typeof l === 'string' ? { text: l } : l) }); showTalk(); }
function showTalk() {
  const t = talkQ[0], el = $('#talk'); el.hidden = !t; if (!t) return; const name = t.who === 'gran' ? '건물주 할머니' : t.who === 'guest' ? '손님' : (STAFF[t.who]?.name ?? '');
  el.innerHTML = `<div class="say"><div class="face">${S.icon(t.who === 'gran' ? 'gran' : t.who === 'guest' ? 'hood' : STAFF[t.who].look, 2)}</div><div><b>${name}</b><p>${esc(t.text)}</p></div><div class="btns">${(t.btns ?? [['다음', () => {}]]).map(([b], i, a) => `<button data-act="talk" data-v="${i}" class="${i === 0 ? 'go' : ''}">${b}</button>`).join('')}${!t.btns && talkQ.length > 2 ? '<button data-act="talkskip">건너뛰기</button>' : ''}</div></div>`;
}
function nextTalk(i = 0) { const t = talkQ.shift(); showTalk(); t?.btns?.[i]?.[1](); t?.then?.(); }

// ---- 위아래 막대
let hudKey = '';
function hud() {
  const d = G.date(g), goal = GOALS.find((x) => !g.goals.includes(x.id)), dot = { 연구: canStudy(), 만들기: !g.build && g.rooms.length < 3 && g.money > 600, 직원: g.staff.some((s) => s.lv < 10 && g.rp >= G.trainCost(s)) } as Record<string, boolean>;
  const key = [d.y, d.m, d.w, Math.round(g.money), Math.round(g.pop), Math.round(g.rp), speed, goal?.id, g.build?.test, tick, dot.연구, dot.만들기, dot.직원].join(); if (key === hudKey) return; hudKey = key;
  $('#hud').innerHTML = `<div class="bar"><div class="box">${d.y}년 ${d.m}월<small>${d.w}주</small></div><div class="box ${g.money < 0 ? 'minus' : ''}">${won(g.money)}<small>돈</small></div><div class="box">${Math.round(g.pop)}<small>인기</small></div><div class="box">${Math.floor(g.rp)}<small>연구</small></div><button data-act="speed" aria-label="빠르기">${['멈춤', '1배', '2배', '3배'][speed]}</button></div>`
    + (g.build?.test ? '<button class="goal go" data-act="test"><b>새 방이 완성됐어요.</b> 시험 결과 보기</button>' : goal ? `<button class="goal" data-act="open" data-v="goals"><b>목표</b> ${goal.text}</button>` : '');
  $('#nav').innerHTML = ['만들기', '직원', '연구', '손님', '더'].map((n) => `<button data-act="open" data-v="${n}">${n}${dot[n] ? '<i></i>' : ''}</button>`).join('');
  $('#tick').innerHTML = tick; $('#tick').hidden = !tick;
}
const canStudy = () => (Object.keys(DEVICES) as Device[]).some((d) => !g.devices.includes(d) && g.rp >= dev(d).rp) || (Object.keys(THEMES) as Theme[]).some((t) => !g.themes.includes(t) && g.rp >= THEMES[t].rp) || (!g.mid && g.rp >= MID_RP);

// ---- 창
function open(name: string) { sheet = name; confirm = ''; render(true); }
function close() { sheet = ''; swapAt = -1; $('#sheet').hidden = true; }
function render(top = false) {
  const el = $('#sheet'), at = top ? 0 : (el.querySelector('.body')?.scrollTop ?? 0), v = VIEWS[sheet]?.(); if (!v) return close();
  el.hidden = false; el.innerHTML = `<section class="panel" role="dialog" aria-label="${v[0]}"><header><h2>${v[0]}</h2>${sheet === 'title' ? '' : '<button data-act="close" aria-label="닫기">X</button>'}</header><div class="body">${v[1]}</div>${v[2] ? `<footer>${v[2]}</footer>` : ''}</section>`; el.querySelector('.body')!.scrollTop = at;
}
const pic = (k: string) => `<span class="pic">${S.icon(k)}</span>`;
const fitMark = (t: Theme, d: Device) => (g.known.includes(`${t}|${d}`) ? { 10: '<span class="fit ok">궁합 ◎</span>', 6: '<span class="fit">궁합 ○</span>', 0: '<span class="fit bad">궁합 △</span>' }[G.fit(t, d)]! : '<span class="fit sub">궁합 ?</span>');
const feels = (f: readonly string[]) => f.map((x) => `<span class="tag">${x}</span>`).join('');
const verdict = (m: number) => (m > 64 ? ['bad', '너무 어려움'] : m > 59 ? ['bad', '빠듯함'] : m >= 48 ? ['ok', '딱 좋음'] : m >= 40 ? ['', '조금 쉬움'] : ['bad', '너무 쉬움']);
const meter = (devs: Device[], guest: number) => { const m = G.estimate(devs, guest); return `<div class="meter"><u style="left:${(48 / 75) * 100}%;width:${(12 / 75) * 100}%"></u><i style="width:${Math.min(100, (m / 75) * 100)}%"></i><s style="left:80%"></s></div>`; };
const guestFit = (devs: Device[]) => `<div class="g3">${G.unlocked(g).map((i) => { const m = G.estimate(devs, i), v = verdict(m); return `<div class="cell">${GUESTS[i].name}<br><b>${Math.round(m)}분</b><br><span class="${v[0]}">${v[1]}</span></div>`; }).join('')}</div>`;
const orderList = (devs: Device[]) => { const o = G.order(devs); return `<div>${([['kinds', '푸는 종류가 3가지 이상'], ['last', '마지막 장치가 가장 어려움'], ['mix', '같은 종류가 연달아 없음']] as const).map(([k, t]) => `<div class="${o[k] ? 'ok' : 'sub'}">${o[k] ? '+5' : '--'} ${t}</div>`).join('')}</div>`; };
const devRow = (d: Device, attr: string, cls = '', end = '') => { const x = dev(d); return `<button class="row ${cls}" ${attr}>${pic(x.art)}<span class="txt"><b>${d}</b>${x.kind} · 난이도 ${x.lv} · 약 ${x.min}분 · 재미 ${x.fun}<br>${feels(x.feel)}</span><span class="end">${end}</span></button>`; };
const pickRow = (xs: string[], on: number, a: string) => `<div class="tabs">${xs.map((x, i) => `<button data-act="${a}" data-v="${i}" class="${i === on ? 'on' : ''}">${x}</button>`).join('')}</div>`;

function newPlan(lot: number, old?: Room): Plan { return { lot, size: old?.size ?? 3, theme: old?.theme ?? g.themes[0], devs: old ? [] : [], crew: g.staff.map((s) => s.id), guest: old?.guest ?? 0, price: old?.price ?? 1, name: old?.name ?? '' }; }
const renewing = () => g.rooms.find((r) => r.lot === plan.lot);
const cost = () => G.buildCost(plan.size, plan.theme, plan.devs, !!renewing());

const VIEWS: Record<string, () => [string, string, string?]> = {
  만들기: () => ['만들기', `<div class="tabs">${['방', '시설'].map((t) => `<button data-act="tab" data-v="${t}" class="${tab === t ? 'on' : ''}">${t}</button>`).join('')}</div>` + (tab === '방'
    ? LOTS.map((l, i) => { const r = g.rooms.find((x) => x.lot === i), b = g.build?.lot === i ? g.build : null; if (r) return `<button class="row" data-act="room" data-v="${r.id}">${pic(dev(r.devs[0]).art)}<span class="txt"><b>${esc(r.name)}</b>${r.theme} · ${r.count ? starText(r.sum / r.count) : '첫 손님을 기다려요'}<br>신선도 ${Math.round(r.fresh)}</span><span class="end">고치기</span></button>`; if (b) return `<div class="row">${pic('boxes')}<span class="txt"><b>${b.theme}</b>${b.test ? '시험 플레이가 끝났어요' : `만드는 중 · ${b.left}주 남음`}</span>${b.test ? '<button data-act="test" class="go">결과</button>' : ''}</div>`; return `<button class="row ${g.build ? 'off' : ''}" data-act="newroom" data-v="${i}">${pic('empty_' + i)}<span class="txt"><b>${l.name} 빈 자리</b>${l.max === 4 ? '작은 방, 중간 방' : '작은 방'}</span><span class="end">새 방</span></button>`; }).join('') + `<p class="sub">방은 한 번에 하나씩 만들어요. 가게에서 방을 눌러도 열려요.</p>`
    : `<p class="sub">대기 자리 ${G.seats(g)}명 · 청결 ${G.shop(g).clean}/5 · 놓은 시설을 누르면 옮기거나 팔 수 있어요.</p>` + Object.entries(FACS).map(([k, f]) => `<button class="row ${g.money < f.cost ? 'off' : ''}" data-act="buy" data-v="${k}">${pic(f.art)}<span class="txt"><b>${f.name}</b>${f.tip}${f.size > 1 ? ' · 2 x 2칸' : ''}</span><span class="end">${won(f.cost)}</span></button>`).join(''))],
  builder: () => {
    const re = renewing(), title = `${re ? '새로 꾸미기' : '새 방'} ${step} / 4`; if (step < 3) focusGuest = plan.guest;
    const back = `<button data-act="step" data-v="-1">${step === (re ? 3 : 1) ? '그만두기' : '뒤로'}</button>`, next = (t: string, ok = true) => `${back}<button class="go" data-act="step" data-v="1" ${ok ? '' : 'disabled'}>${t}</button>`;
    if (step === 1) return [title, `<h3>크기</h3>${([3, 4] as Size[]).map((s) => { const no = s === 4 && (!g.mid || LOTS[plan.lot].max < 4); return `<button class="row ${plan.size === s ? 'sel' : ''}" data-act="size" data-v="${s}" ${no ? 'disabled' : ''}><span class="txt"><b>${SIZES[s].name}</b>장치 ${s}개 · 만드는 데 ${SIZES[s].weeks}주${no ? (g.mid ? '<br>이 자리는 좁아요' : '<br>연구에서 열 수 있어요') : ''}</span><span class="end">${won(SIZES[s].cost)}</span></button>`; }).join('')}`, next('테마 고르기')];
    if (step === 2) return [title, `<h3>어떤 이야기의 방인가요</h3>${g.themes.map((t) => `<button class="row ${plan.theme === t ? 'sel' : ''}" data-act="theme" data-v="${t}">${pic(`room_${THEMES[t].art}_0_3`)}<span class="txt"><b>${t}</b>${feels(THEMES[t].feel)}</span><span class="end">${won(THEMES[t].cost)}</span></button>`).join('')}<p class="sub">테마와 느낌이 같은 장치를 놓으면 궁합이 좋아요.</p>`, next('장치 놓기')];
    if (step === 3) return [title, `<h3>${plan.theme} · 푸는 순서대로 장치 ${plan.size}개</h3><div class="slots">${Array.from({ length: plan.size }, (_, i) => { const d = plan.devs[i]; return d ? `<button class="slot full" data-act="undev" data-v="${i}"><b>${i + 1}</b><span class="pic">${S.icon(dev(d).art)}</span><span>${d}<br>${fitMark(plan.theme, d)}</span><span class="sub">빼기</span></button>` : `<div class="slot"><b>${i + 1}</b><span class="sub">아래에서 장치를 누르세요</span></div>`; }).join('')}</div>${plan.devs.length ? `${meter(plan.devs, focusGuest)}<p class="sub">걸리는 시간. 빨간 선이 60분, 초록 칸에 끝나면 아슬아슬해서 가장 좋아해요.</p>${plan.devs.length === plan.size ? guestFit(plan.devs) + orderList(plan.devs) : ''}` : ''}<h3>장치</h3>${g.devices.filter((d) => !plan.devs.includes(d)).sort((a, b) => dev(a).lv - dev(b).lv).map((d) => devRow(d, `data-act="dev" data-v="${d}"`, '', `${won(dev(d).cost)}<br>${fitMark(plan.theme, d)}`)).join('')}`, next('직원 고르기', plan.devs.length === plan.size)];
    const w = g.tut < 2 ? 1 : SIZES[plan.size].weeks, sum = plan.crew.reduce((a, id) => { const s = g.staff.find((x) => x.id === id)!.s; return a + s.story + s.craft + s.art; }, 0) * SIZES[plan.size].weeks, c = Math.round(100 * (1 - Math.exp(-sum / SIZES[plan.size].target)));
    return [title, `<h3>함께 만들 직원</h3>${g.staff.map((s) => `<button class="row ${plan.crew.includes(s.id) ? 'sel' : ''}" data-act="crew" data-v="${s.id}">${pic(STAFF[s.id].look)}<span class="txt"><b>${STAFF[s.id].name}</b>이야기 ${s.s.story} · 솜씨 ${s.s.craft} · 미술 ${s.s.art}</span><span class="end">${plan.crew.includes(s.id) ? '함께' : ''}</span></button>`).join('')}<p>예상 완성도 <b>${c}</b> / 100</p>
<h3>추천 손님</h3>${pickRow(G.unlocked(g).map((i) => `${GUESTS[i].name}<br>${Math.round(G.estimate(plan.devs, i))}분`), G.unlocked(g).indexOf(plan.guest), 'guest')}<p class="sub">추천한 손님이 이 방을 두 배 자주 골라요. 50분대가 좋아요.</p><h3>요금 (한 사람)</h3>${pickRow(PRICE_NAME, plan.price, 'price')}${plan.price === 2 ? '<p class="bad">비싸면 만족도가 5점 깎여요.</p>' : ''}<h3>비용</h3><p>${won(cost())} <span class="sub">가진 돈 ${won(g.money)} · ${w}주 걸려요</span></p>`, `${back}<button class="go" data-act="build" ${g.money < cost() || !plan.crew.length ? 'disabled' : ''}>${g.money < cost() ? '돈이 모자라요' : '만들기 시작'}</button>`];
  },
  test: () => {
    const b = g.build; if (!b?.test) return ['', '', '']; const m = G.estimate(b.devs, b.guest), v = verdict(m), slow = b.devs.reduce((a, d) => (G.minutes(d, b.guest) > G.minutes(a, b.guest) ? d : a));
    if (swapAt >= 0) return ['장치 바꾸기', swapList(b.devs, b.theme, b.guest, 'testswap', true), '<button data-act="unswap">돌아가기</button>'];
    return ['시험 플레이 결과', `<p>직원들이 <b>${GUESTS[b.guest].name}</b> 실력에 맞춰 풀어 봤어요.</p>${b.devs.map((d, i) => { const x = G.minutes(d, b.guest); return `<div class="row">${pic(dev(d).art)}<span class="txt"><b>${i + 1}. ${d}</b>약 ${Math.round(x)}분 걸림<div class="meter"><i style="width:${Math.min(100, (x / 30) * 100)}%"></i></div></span>${b.swapped ? '' : `<button data-act="swapat" data-v="${i}">바꾸기</button>`}</div>`; }).join('')}${meter(b.devs, b.guest)}<p>모두 <b>${Math.round(m)}분</b> · <b class="${v[0]}">${v[1]}</b></p><p class="sub">${m > 59 ? `${slow}이 오래 걸려요. 더 쉬운 장치로 바꾸면 좋아요.` : m < 48 ? '시간이 많이 남아요. 더 어려운 장치로 바꾸면 좋아요.' : '이대로 열어도 좋아요.'} ${b.swapped ? '공짜 교체는 이미 썼어요.' : '지금은 장치 하나를 공짜로 바꿀 수 있어요.'}</p>${orderList(b.devs)}<p>완성도 <b>${Math.round(G.comp(b))}</b> <span class="sub">이야기 ${Math.round(b.pts.story)} · 장치 ${Math.round(b.pts.craft)} · 분위기 ${Math.round(b.pts.art)}</span></p><h3>방 이름</h3><input type="text" id="rname" maxlength="14" value="${esc(b.name || suggest(b.theme))}" aria-label="방 이름">`, '<button class="go" data-act="grand">손님 받기</button>'];
  },
  room: () => {
    const r = g.rooms.find((x) => x.id === roomId); if (!r) return ['', '', '']; if (swapAt >= 0) return ['장치 바꾸기', swapList(r.devs, r.theme, r.guest, 'swap', false), '<button data-act="unswap">돌아가기</button>'];
    const h = r.hist, bad = h.length ? r.devs.map((d, i) => [h.reduce((a, x) => a + (x.times[i] ?? 0), 0) / Math.max(1, h.filter((x) => x.times[i] !== undefined).length) / dev(d).min, d] as const).reduce((a, b) => (b[0] > a[0] ? b : a)) : null, fail = h.filter((x) => !x.ok).length, easy = h.filter((x) => x.ok && x.left > 14).length, outs = h.filter((x) => x.ok), spare = outs.reduce((a, x) => a + x.left, 0) / Math.max(1, outs.length);
    const tip = !h.length ? '아직 기록이 없어요.' : fail >= 2 ? `${bad![1]}에서 자주 막혀요. 더 쉬운 장치로 바꿔 보세요.` : easy >= 2 || spare > 9 ? `${Math.round(spare)}분쯤 남기고 나와요. 조금 더 어려운 장치로 바꾸면 아슬아슬해져서 별점이 올라요.` : '난이도가 잘 맞아요.';
    return [esc(r.name), `<p>${r.theme} · ${r.count ? `${starText(r.sum / r.count)} · 손님 ${r.count}팀` : '첫 손님을 기다려요'}${r.why ? ` · <b class="bad">${r.why} 중</b>` : ''}</p>${G.isMaster(r.theme, r.devs) ? `<p class="ok"><b>명작 「${G.isMaster(r.theme, r.devs)!.name}」</b> 만족도 +8</p>` : ''}<div class="stat"><span>신선도</span><i style="--n:${r.fresh};--k:#309549"></i><b>${Math.round(r.fresh)}</b><span>완성도</span><i style="--n:${r.comp}"></i><b>${Math.round(r.comp)}</b></div><p class="sub">한 번 푼 방은 다시 하지 않아서 신선도가 줄어요. 30 아래면 손님이 잘 고르지 않아요.</p>
<h3>막힌 곳 기록 (최근 5팀)</h3><p><b>${tip}</b></p>${h.map((x) => `<div class="rec"><div>${GUESTS[x.g].name} · ${x.ok ? `${x.left}분 남기고 탈출` : '<span class="bad">실패</span>'} · 힌트 ${x.hints} · ${starText(x.sat)}</div><div class="bars">${x.times.map((t, i) => `<i class="k${i}" style="width:${(t / 60) * 100}%">${i + 1} ${Math.round(t)}분</i>`).join('')}</div><div class="sub">${esc(x.say)}</div></div>`).join('')}
<h3>장치 (바꾸기 ${3 - r.swaps}번 남음)</h3>${r.devs.map((d, i) => `<div class="row">${pic(dev(d).art)}<span class="txt"><b>${i + 1}. ${d}</b>${dev(d).kind} · 난이도 ${dev(d).lv}<br>${fitMark(r.theme, d)}</span><button data-act="swapat" data-v="${i}" ${r.swaps >= 3 || r.why ? 'disabled' : ''}>바꾸기</button></div>`).join('')}<p class="sub">바꾸면 1주 쉬고, 신선도가 15 올라요.</p>${orderList(r.devs)}
<h3>추천 손님</h3>${pickRow(G.unlocked(g).map((i) => `${GUESTS[i].name}<br>${Math.round(G.estimate(r.devs, i))}분`), G.unlocked(g).indexOf(r.guest), 'rguest')}<h3>요금</h3>${pickRow(PRICE_NAME, r.price, 'rprice')}<div class="tabs"><button data-act="renew" ${g.build ? 'disabled' : ''}>새로 꾸미기</button><button data-act="demolish">${confirm === 'demolish' ? '정말 허물까요?' : '허물기'}</button></div><p class="sub">새로 꾸미면 장치를 모두 다시 고르고 신선도가 100이 돼요. 공사비는 절반이에요.</p>`];
  },
  직원: () => ['직원', g.staff.map((s) => { const x = STAFF[s.id]; return `<div class="row">${pic(x.look)}<span class="txt"><b>${x.name} <span class="sub">레벨 ${s.lv} · 월급 ${won(x.pay)}</span></b><div class="stat">${(Object.keys(STAT) as Stat[]).map((k) => `<span>${STAT[k]}</span><i style="--n:${Math.min(100, s.s[k] * 2.5)}"></i><b>${s.s[k]}</b>`).join('')}</div>${x.perk}<button data-act="train" data-v="${s.id}" ${s.lv >= 10 || g.rp < G.trainCost(s) ? 'disabled' : ''}>${s.lv >= 10 ? '다 배웠어요' : `훈련 (연구 ${G.trainCost(s)})`}</button></span></div>`; }).join('') + (g.staff.length < Object.keys(STAFF).length ? `<h3>함께 일하고 싶어 하는 사람 (${g.staff.length}/${G.MAX_STAFF})</h3>${Object.keys(STAFF).filter((k) => !g.staff.some((s) => s.id === k)).map((k) => { const x = STAFF[k]; return `<div class="row">${pic(x.look)}<span class="txt"><b>${x.name} <span class="sub">월급 ${won(x.pay)}</span></b>"${x.hello}"<br>${(Object.keys(STAT) as Stat[]).map((q) => `${STAT[q]} ${x.s[q]}`).join(' · ')}<br><span class="ok">${x.perk}</span><br><button data-act="hire" data-v="${k}" ${g.staff.length >= G.MAX_STAFF || g.money < G.HIRE ? 'disabled' : ''}>${g.staff.length >= G.MAX_STAFF ? '자리가 없어요' : `뽑기 ${won(G.HIRE)}`}</button></span></div>`; }).join('')}<p class="sub">지하에서는 네 명까지 일할 수 있어요.</p>` : '')],
  연구: () => { const row = (name: string, art: string, txt: string, rp: number, done: boolean) => `<button class="row ${done ? '' : g.rp < rp ? 'off' : ''}" data-act="study" data-v="${name}" ${done ? 'disabled' : ''}>${pic(art)}<span class="txt"><b>${name === 'mid' ? '중간 방' : name}</b>${txt}</span><span class="end">${done ? '완료' : `연구 ${rp}`}</span></button>`; const ds = (Object.keys(DEVICES) as Device[]).filter((d) => dev(d).rp), ts = (Object.keys(THEMES) as Theme[]).filter((t) => THEMES[t].rp); return ['연구', `<p>연구 점수 <b>${Math.floor(g.rp)}</b> <span class="sub">손님이 만족할수록 많이 쌓여요</span></p><h3>테마</h3>${ts.map((t) => row(t, `room_${THEMES[t].art}_0_3`, feels(THEMES[t].feel), THEMES[t].rp, g.themes.includes(t))).join('')}<h3>크기</h3>${row('mid', 'boxes', '장치 네 개를 놓는 방. 왼쪽 안과 오른쪽 안 자리에 만들 수 있어요', MID_RP, g.mid)}<h3>장치</h3>${ds.map((d) => row(d, dev(d).art, `${dev(d).kind} · 난이도 ${dev(d).lv} · 재미 ${dev(d).fun}<br>${dev(d).tip}<br>${feels(dev(d).feel)}`, dev(d).rp, g.devices.includes(d))).join('')}`]; },
  손님: () => ['손님', GUESTS.map((x, i) => { const on = G.unlocked(g).includes(i); return `<div class="row ${on ? '' : 'off'}">${pic(x.looks[0])}<span class="txt"><b>${x.name}</b>${on ? `실력 ${x.lv} · 잘하는 것 ${x.good} · ${x.n}명<br>좋아하는 느낌 ${feels([x.like])}` : `인기 ${x.pop}이 되면 와요`}</span></div>`; }).join('') + `<h3>후기</h3>${g.reviews.map((r) => `<div class="rec"><div>${starText(r.sat)} ${GUESTS[r.g].name} · ${esc(r.room)}</div><div>${esc(r.say)}</div></div>`).join('') || '<p class="sub">아직 후기가 없어요.</p>'}`],
  goals: () => ['목표', GOALS.map((x) => `<div class="row" style="min-height:0"><span class="txt">${x.text}</span><span class="end ${g.goals.includes(x.id) ? 'ok' : ''}">${g.goals.includes(x.id) ? '해냈어요' : won(x.money)}</span></div>`).join('')],
  더: () => ['더', `<div class="tabs"><button data-act="open" data-v="goals">목표 ${g.goals.length}/${GOALS.length}</button><button data-act="open" data-v="book">명작 도감 ${g.masters.length}/${MASTERS.length}</button></div><h3>홍보 (한 달에 한 번)</h3><div class="tabs">${G.ADS.map((a, i) => `<button data-act="ad" data-v="${i}" ${g.t - g.ad < 4 ? 'disabled' : ''}>${a.name}<br>${won(a.cost)} · 인기 +${a.pop}</button>`).join('')}</div><h3>장부</h3><p>이번 달 들어온 돈 ${won(g.month.in)} · 나간 돈 ${won(g.month.out)}<br>지난달 들어온 돈 ${won(g.last.in)} · 나간 돈 ${won(g.last.out)}<br><span class="sub">달마다 월세 120만원과 월급 ${won(g.staff.reduce((a, s) => a + STAFF[s.id].pay, 0))}이 나가요. 화면의 한 팀은 그동안 온 15팀을 대표해서 요금도 15팀 몫이 들어와요.</span></p>${g.loan ? '<p class="sub">할머니에게 1000만원을 빌렸어요. 1년 뒤부터 달마다 100만원씩 갚아요.</p>' : ''}<h3>저장</h3><p class="sub">1주마다 이 기기에 저절로 저장돼요.</p><div class="tabs"><button data-act="export">내보내기</button><button data-act="import">불러오기</button><button data-act="reset">${confirm === 'reset' ? '정말 지울까요?' : '처음부터'}</button></div><input type="file" id="file" accept=".json,application/json" hidden><h3>만든 것들</h3><p class="sub">그림 FLUX.2-klein-4B (Apache 2.0) · 글꼴 갈무리 (OFL)</p>`],
  book: () => ['명작 도감', MASTERS.map((m) => { const on = g.masters.includes(m.name); return `<div class="row ${on ? '' : 'off'}">${pic(`room_${THEMES[m.theme].art}_0_3`)}<span class="txt"><b>${on ? m.name : '???'}</b>${on ? `${m.theme} · ${m.devs.join(' + ')}` : `${m.theme} · ${dev(m.devs[0]).kind} 장치와 ${dev(m.devs[1]).kind} 장치`}</span></div>`; }).join('') + '<p class="sub">테마에 딱 맞는 두 장치를 함께 놓으면 명작이 돼요. 만족도가 8점 올라요.</p>'],
  year: () => ['1년 결산', `<div class="title">${S.icon('photozone', 2)}<h1>${esc(g.name)}<br>첫 해를 마쳤어요</h1></div><div class="g3"><div class="cell">다녀간 손님<br><b>${g.year.teams * 15}팀</b></div><div class="cell">번 돈<br><b>${won(g.year.earn)}</b></div><div class="cell">인기<br><b>${Math.round(g.pop)}</b></div><div class="cell">가장 좋은 후기<br>${starText(g.year.best)}</div><div class="cell">명작<br><b>${g.masters.length}개</b></div><div class="cell">목표<br><b>${g.goals.length}/${GOALS.length}</b></div></div><p>여기까지가 지금 만들어진 내용이에요. 가게는 계속할 수 있어요. 다음 판에서는 1층과 2층, 단골, 대회, 경쟁 가게가 나와요.</p>`, '<button class="go" data-act="close">계속하기</button>'],
  title: () => ['한 시간만 갇혀 주세요', `<div class="title">${S.icon('door_r', 2)}<h1>한 시간만<br>갇혀 주세요</h1><p>손님이 막히는 곳을 보고 고치는<br>지하 1층 방탈출 카페</p></div>`, tryGet() && !demo ? `<button data-act="fresh">${confirm === 'fresh' ? '저장을 지울까요?' : '새로 하기'}</button><button class="go" data-act="continue">이어 하기</button>` : '<button class="go" data-act="fresh">시작하기</button>'],
  fac: () => { const f = g.facs.find((x) => x.id === roomId); if (!f) return ['', '', '']; const F = FACS[f.k]; return [F.name, `<div class="row">${pic(F.art)}<span class="txt">${F.tip}</span></div>`, `<button data-act="sellfac">팔기 ${won(F.cost / 2)}</button><button class="go" data-act="movefac">옮기기</button>`]; },
};
const suggest = (t: Theme) => ({ '탐정 사무소': '사라진 의뢰인', '학교 교실': '방과 후 7시', '할머니 댁': '할머니의 비밀', '은행 금고': '금고 속 60분', '폐병원': '303호 환자', '해적선': '선장의 보물' })[t];
function swapList(devs: Device[], t: Theme, guest: number, a: string, free: boolean) {
  const old = devs[swapAt], now = G.estimate(devs, guest); return `<p>${swapAt + 1}. ${old} 대신 무엇을 놓을까요? <span class="sub">지금 ${Math.round(now)}분</span></p>${g.devices.filter((d) => !devs.includes(d)).sort((x, y) => dev(x).lv - dev(y).lv).map((d) => { const m = G.estimate(devs.map((x, i) => (i === swapAt ? d : x)), guest), v = verdict(m); return devRow(d, `data-act="${a}" data-v="${d}"`, '', `${free ? '공짜' : won(dev(d).cost)}<br><span class="${v[0]}">${Math.round(m)}분</span><br>${fitMark(t, d)}`); }).join('')}`;
}

// ---- 시설 놓기
function placing(k: string, id = 0) {
  Object.assign(S.ghost, { k, id }); const f = g.facs.find((x) => x.id === id); if (f) Object.assign(S.ghost, { u: f.u, v: f.v }); else { S.ghost.u = 5; S.ghost.v = 5; out: for (const v of [6, 7, 5, 4, 3]) for (const u of [6, 7, 5, 4, 3]) if (!G.canPlace(g, { k, u, v })) { S.ghost.u = u; S.ghost.v = v; break out; } }
  close(); S.look(5, 5); showPlacing();
}
function showPlacing() { const el = $('#placing'), no = S.ghost.k && G.canPlace(g, S.ghost, S.ghost.id); el.hidden = !S.ghost.k; $('#nav').hidden = !!S.ghost.k; if (S.ghost.k) el.innerHTML = `<p>${FACS[S.ghost.k].name} · ${no ? `<b class="bad">${no}</b>` : '바닥을 눌러 자리를 고르세요'}</p><div><button data-act="noplace">취소</button><button class="go" data-act="place" ${no ? 'disabled' : ''}>여기에 놓기</button></div>`; }
const endPlacing = () => { S.ghost.k = ''; S.ghost.id = 0; showPlacing(); };

// ---- 단추
function beginBuild(lot: number, r?: Room) { plan = newPlan(lot, r); step = r ? 3 : 1; open('builder'); }
const ACT: Record<string, (v: string) => void> = {
  open: (v) => open(v), close: () => { if (sheet === 'title') return; if (sheet === 'builder' && g.tut < 1) return; close(); }, tab: (v) => { tab = v; render(true); }, zoom: (v) => S.zoom(+v), speed: () => { speed = (speed + 1) % 4; hud(); },
  talk: (v) => nextTalk(+v), talkskip: () => { while (talkQ.length > 1 && !talkQ[0].then && !talkQ[0].btns) talkQ.shift(); showTalk(); },
  newroom: (v) => { if (g.build) return void toast('지금 만드는 방이 끝나야 해요', true); beginBuild(+v); }, room: (v) => { roomId = +v; swapAt = -1; open('room'); },
  size: (v) => { plan.size = +v as Size; plan.devs = plan.devs.slice(0, plan.size); render(); }, theme: (v) => { plan.theme = v as Theme; render(); }, dev: (v) => { if (plan.devs.length < plan.size) plan.devs.push(v as Device); else toast('자리가 다 찼어요. 하나를 빼 주세요', true); render(); }, undev: (v) => { plan.devs.splice(+v, 1); render(); },
  crew: (v) => { plan.crew = plan.crew.includes(v) ? plan.crew.filter((x) => x !== v) : [...plan.crew, v]; render(); }, guest: (v) => { plan.guest = G.unlocked(g)[+v]; render(); }, price: (v) => { plan.price = +v; render(); },
  step: (v) => { const min = renewing() ? 3 : 1; if (+v < 0 && step === min) { if (g.tut < 1) return void toast('첫 방을 만들어 봐요'); return close(); } step += +v; if (step === 4) { const k = G.unlocked(g); plan.guest = k.reduce((a, b) => (Math.abs(55 - G.estimate(plan.devs, b)) < Math.abs(55 - G.estimate(plan.devs, a)) ? b : a)); } render(true); },
  build: () => { if (!act(G.startBuild(g, plan))) return; close(); if (g.tut < 1) { g.tut = 1; talk('ma', '제가 뚝딱 만들겠습니다. 한 주면 됩니다!'); } const b = LOTS[plan.lot].box(plan.size); S.look(b.u + b.w / 2, b.v + b.h / 2); speed ||= 1; save(); },
  test: () => open('test'), swapat: (v) => { swapAt = +v; render(true); }, unswap: () => { swapAt = -1; render(true); }, testswap: (v) => { if (act(G.testSwap(g, swapAt, v as Device), '장치를 바꿨어요')) swapAt = -1; render(true); },
  grand: () => { const lot = g.build!.lot, ev: Ev[] = [], { master } = G.open(g, ($('#rname') as HTMLInputElement).value, ev); close(); testDone = false; events(ev); const b = LOTS[lot].box(3); S.look(b.u + 1.5, b.v + 1.5); toast('새 방을 열었어요!'); if (master) talk('ko', `이건 명작이에요! 「${master}」라고 부를래요.`); if (g.tut < 2) { g.tut = 2; talk('gran', '문 열었구나. 저 계단으로 손님이 올 게다.', '손님 머리 위에 ?가 뜨면 막힌 거야. 눌러서 힌트를 주거나 더 지켜보렴.'); } save(); },
  swap: (v) => { const ev: Ev[] = []; if (act(G.swap(g, roomId, swapAt, v as Device, ev), '한 주 동안 장치를 바꿔요')) { swapAt = -1; events(ev); save(); } render(true); }, rguest: (v) => { g.rooms.find((r) => r.id === roomId)!.guest = G.unlocked(g)[+v]; render(); }, rprice: (v) => { g.rooms.find((r) => r.id === roomId)!.price = +v; render(); },
  renew: () => { const r = g.rooms.find((x) => x.id === roomId)!; if (G.busy(g, r)) return void toast('손님이 나간 뒤에 할 수 있어요', true); beginBuild(r.lot, r); }, demolish: () => { if (confirm !== 'demolish') { confirm = 'demolish'; return render(); } if (act(G.demolish(g, roomId), '방을 허물었어요')) close(); },
  train: (v) => { if (act(G.train(g, v), `${STAFF[v].name}의 실력이 늘었어요`)) render(); }, hire: (v) => { if (act(G.hire(g, v), `${STAFF[v].name}, 함께 일해요!`)) render(); }, study: (v) => { const ev: Ev[] = []; if (act(G.study(g, v as Device, ev), `${v === 'mid' ? '중간 방' : v} 연구 완료!`)) events(ev); render(); }, ad: (v) => { if (act(G.advertise(g, +v), '동네에 소문을 냈어요')) render(); },
  buy: (v) => { if (g.money < FACS[v].cost) return void toast('돈이 모자라요', true); placing(v); }, noplace: endPlacing, place: () => { const s = S.ghost, k = s.k; if (act(s.id ? G.move(g, s.id, s.u, s.v) : G.place(g, k, s.u, s.v), `${FACS[k].name}을 놓았어요`.replace('자을', '자를').replace('파을', '파를').replace('기을', '기를'))) { endPlacing(); save(); } },
  movefac: () => { const f = g.facs.find((x) => x.id === roomId)!; placing(f.k, f.id); }, sellfac: () => { G.sell(g, roomId); close(); toast('시설을 팔았어요'); },
  export: () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(g)], { type: 'application/json' })); a.download = 'escape-cafe.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); },
  import: () => { const f = $('#file') as HTMLInputElement; f.onchange = async () => { const n = f.files?.[0] && G.load(await f.files[0].text()); if (!n) return void toast('읽을 수 없는 파일이에요', true); g = n; S.resetScene(); close(); toast('불러왔어요'); save(); }; f.click(); },
  reset: () => { if (confirm !== 'reset') { confirm = 'reset'; return render(); } try { localStorage.removeItem(KEY); } catch { /* 저장이 막힌 브라우저 */ } started = false; location.reload(); },
  continue: () => { const n = G.load(tryGet() ?? ''); if (!n) { toast('저장한 가게를 읽지 못했어요', true); return; } g = n; started = true; S.resetScene(); close(); if (g.tut < 1) intro(); },
  fresh: () => { if (tryGet() && !demo && confirm !== 'fresh') { confirm = 'fresh'; return render(); } g = G.newGame(Math.floor(Math.random() * 2 ** 32)); started = true; S.resetScene(); close(); intro(); },
};
function intro() {
  S.look(4.5, 4.5); talk('gran', '왔구나. 이 건물 지하가 3년째 비어 있단다.', '방탈출 카페를 하겠다고? 한 시간 동안 갇히는 데 돈을 낸다니, 별일이야.', { text: '첫 방은 내 방처럼 꾸며 보렴. 장치 두 개는 골라 뒀으니 마지막 하나만 정하면 된다.', then: () => { plan = { ...newPlan(1), theme: '할머니 댁', devs: ['자물쇠 서랍', '숫자 자물쇠'] }; step = 3; open('builder'); } });
}
document.addEventListener('click', (e) => { const b = (e.target as HTMLElement).closest<HTMLElement>('[data-act]'); if (b && !(b as HTMLButtonElement).disabled) { ACT[b.dataset.act!](b.dataset.v ?? ''); hud(); } else if ((e.target as HTMLElement).id === 'sheet') ACT.close(''); });
addEventListener('keydown', (e) => { if ((e.target as HTMLElement).tagName === 'INPUT') return; if (e.key === 'Escape' && !talkQ.length) { if (S.ghost.k) endPlacing(); else ACT.close(''); } else if (e.key === ' ' && !(e.target as HTMLElement).closest('button')) { speed = speed ? 0 : 1; hud(); } });

function tapped(u: number, v: number, team: number) {
  if (S.ghost.k) { const s = FACS[S.ghost.k].size; S.ghost.u = Math.max(0, Math.min(8 - s, Math.floor(u - (s - 1) / 2))); S.ghost.v = Math.max(0, Math.min(8 - s, Math.floor(v - (s - 1) / 2))); return showPlacing(); }
  if (team) { const t = g.teams.find((x) => x.id === team); if (!t?.stuck) return; const r = g.rooms.find((x) => x.id === t.room)!; return talkAsk(t.id, `${r.devs[t.at]}에서 막혔어요. 남은 시간은 ${Math.max(0, Math.round(60 - t.clock))}분, 받은 힌트는 ${t.hints}번이에요.`); }
  const U = Math.floor(u), V = Math.floor(v), lot = LOTS.findIndex((l, i) => { const b = l.box(g.rooms.find((r) => r.lot === i)?.size ?? 3); return U >= b.u && U < b.u + b.w && V >= b.v && V < b.v + b.h; });
  if (lot >= 0) { const r = g.rooms.find((x) => x.lot === lot); if (r) ACT.room(String(r.id)); else if (g.build?.lot === lot) { if (g.build.test) open('test'); else toast(`${g.build.left}주 남았어요`); } else if (g.tut >= 1) ACT.newroom(String(lot)); return; }
  const f = g.facs.find((x) => { const b = G.fbox(x); return U >= b.u && U < b.u + b.w && V >= b.v && V < b.v + b.h; }); if (f) { roomId = f.id; open('fac'); }
}
function talkAsk(id: number, text: string) { talkQ.unshift({ who: g.staff.reduce((a, b) => (b.s.care > a.s.care ? b : a)).id, text, btns: [['힌트 보내기', () => { const ev: Ev[] = []; if (G.hint(g, id, ev)) events(ev); }], ['더 지켜보기', () => G.hold(g, id)]] }); showTalk(); }

function events(evs: Ev[]) {
  S.react(g, evs);
  for (const e of evs) {
    if (e.k === 'result') {
      const t = g.teams.find((x) => x.id === e.team), r = g.rooms.find((x) => x.id === t?.room); tick = `<b>별 ${G.stars(e.rec.sat).toFixed(1)}</b> ${GUESTS[e.rec.g].name} "${esc(e.rec.say)}" <b>+${won(e.pay)}</b>`;
      if (g.tut === 2 && r) { g.tut = 3; talk('gran', '첫 손님이 후기를 남겼구나. 어디서 시간을 썼는지 같이 보자.', { text: '방을 누르면 언제든 이 기록이 나온단다. 장치 하나만 바꿔도 별점이 달라져.', then: () => ACT.room(String(r.id)) }); }
    } else if (e.k === 'goal') toast(`목표 달성! ${GOALS.find((x) => x.id === e.id)!.text} +${won(GOALS.find((x) => x.id === e.id)!.money)}`);
    else if (e.k === 'test') { const b = LOTS[g.build!.lot].box(g.build!.size); S.look(b.u + b.w / 2, b.v + b.h / 2); if (!testDone) { testDone = true; talk(g.build!.crew[0], { text: '방이 완성됐어요! 저희가 먼저 풀어 봤어요.', then: () => open('test') }); } }
    else if (e.k === 'guest') toast(`${GUESTS[e.g].name} 손님이 처음 왔어요!`); else if (e.k === 'fixed') toast(`${LOTS[e.lot].name} 방이 다시 열렸어요`);
    else if (e.k === 'loan') talk('gran', '돈이 떨어졌구나. 1000만원을 빌려주마. 1년 뒤부터 조금씩 갚으렴.', '별점이 50점을 못 넘으면 인기가 줄어든단다. 막힌 곳 기록을 보고 고쳐 보거라.'); else if (e.k === 'yearEnd') open('year');
  }
}

// ---- 돌리기
let prev = 0, rest = 0, wk = 0;
function loop(ms: number) {
  const dt = Math.min(0.1, (ms - prev) / 1000 || 0); prev = ms; const run = started && !sheet && !talkQ.length && !S.ghost.k ? speed : 0;
  if (run) { rest += dt * run; while (rest >= 0.05) { rest -= 0.05; const ev = G.step(g, 0.05); if (ev.length) events(ev); if (sheet || talkQ.length) { rest = 0; break; } } if (Math.floor(g.t) !== wk) { wk = Math.floor(g.t); save(); } }
  S.frame(g, dt, run); hud(); requestAnimationFrame(loop);
}
S.setLooks(Object.fromEntries(Object.entries(STAFF).map(([k, v]) => [k, v.look])));
S.loadArt().then(() => {
  S.start($('#c') as HTMLCanvasElement, tapped); addEventListener('visibilitychange', () => { if (document.hidden) save(); });
  if (demo) { g = bot(5, Math.max(1, Math.min(48, Number(demo) || 36)), true); g.tut = 3; started = true; toast('구경용 가게예요. 저장되지 않아요'); } else open('title');
  if (import.meta.env.DEV || demo) Object.assign(window, { cafe: { get g() { return g; }, S, G, events } });
  requestAnimationFrame(loop);
}, () => { document.body.insertAdjacentHTML('beforeend', '<p style="position:fixed;inset:40% 0 auto;text-align:center;color:#fff">그림을 불러오지 못했어요. 새로 고침해 주세요.</p>'); });
