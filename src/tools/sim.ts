// 결산까지 자동 플레이 표: node src/tools/sim.ts
import { bot, line } from '../core/bot.ts';
import { YEARS } from '../core/data.ts';
for (const good of [true, false]) for (let s = 1; s <= 6; s++) { const pop: number[] = []; const g = bot(s, YEARS * 48 + 0.1, good, (g) => { const q = Math.floor(g.t / 24); if (pop.length < q) pop.push(Math.round(g.pop)); }); console.log(good ? '생각  ' : '무작위', line(g), '반년별 인기', pop.join(' ')); }
