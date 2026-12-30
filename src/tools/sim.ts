// 1년 자동 플레이 표: node src/tools/sim.ts
import { bot, line } from '../core/bot.ts';
for (const good of [true, false]) for (let s = 1; s <= 8; s++) { const pop: number[] = []; const g = bot(s, 48.1, good, (g) => { const q = Math.floor(g.t / 12); if (pop.length < q) pop.push(Math.round(g.pop)); }); console.log(good ? '생각  ' : '무작위', line(g), '분기별 인기', pop.join(' ')); }
