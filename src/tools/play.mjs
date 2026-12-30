// 창 없는 Chrome 으로 실제 화면을 눌러 본다. 먼저 npx vite preview --port 4199 를 띄운다
// 찍기: node src/tools/play.mjs shot 이름 "?demo=30" 390x844@2 "2500" "300:[data-v=만들기]" "500:!tap 5 5" ...  → logs/shots/{이름}_{순서}.png
// 한 해 해 보기: node src/tools/play.mjs year 390x844@2 3   (3은 몇 년 결산까지. 화면 단추만 누른다. 시간은 빨리 감는다)
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const [mode, ...rest] = process.argv.slice(2), [name, url, size, ...steps] = mode === 'year' ? ['year' + rest[0].split('x')[0], '', rest[0]] : rest;
const [, width, height, scale] = size.match(/(\d+)x(\d+)@?(\d*)/).map(Number), base = process.env.URL_BASE ?? 'http://localhost:4199/';
const port = 9300 + (process.pid % 600), profile = mkdtempSync(join(tmpdir(), 'ec-shot-')), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--disable-gpu', '--mute-audio', '--no-first-run', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, 'about:blank'], { stdio: 'ignore' });
const FAST = `{ let t = 0; window.requestAnimationFrame = (f) => { setTimeout(() => f(t += 100), 0); return 0; }; }`;
const PLAYER = `window.P = { log: {}, small: new Set(), wide: new Set(), covered: new Set(), n: 0, stat: {}, last: '' };
P.t = setInterval(() => {
  const q = (s) => document.querySelector(s), vis = (e) => e && !e.hidden, hit = (e) => { if (!e) return; e.scrollIntoView({ block: 'nearest' }); const r = e.getBoundingClientRect(), t = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); if (!(t && (e.contains(t) || t.closest('button') === e))) P.covered.add(e.textContent.slice(0, 20) + ' <- ' + (t?.id || t?.className || t)); e.click(); return true; }; P.n++;
  for (const b of document.querySelectorAll('button')) { const r = b.getBoundingClientRect(); if (r.width && (r.height < 43.5 || r.width < 43.5)) P.small.add(b.textContent.slice(0, 20) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height)); if (r.width && b.scrollWidth > b.clientWidth + 1) P.wide.add(b.textContent.slice(0, 24)); }
  for (const b of document.querySelectorAll('.body,.panel,#hud .bar,.say,.row,.slot,.cell')) if (b.scrollWidth > b.clientWidth + 1) P.wide.add(b.className + ':' + b.textContent.slice(0, 24));
  P.hud = q('#hud').innerText.replace(/\\n/g, ' ');
  if (vis(q('#talk'))) return hit(q('#talk button'));
  if (vis(q('#placing'))) return hit(q('#placing .go:not(:disabled)')) || hit(q('#placing button'));
  if (vis(q('#sheet'))) {
    const h = q('#sheet h2').textContent; P.log[h] = (P.log[h] ?? 0) + 1; P.seen ??= {}; if (!P.seen[h]) P.seen[h] = 1;
    if (h === window.YEAR + '년 결산') { P.year = q('.body').innerText; clearInterval(P.t); return; }
    if (/ [1-4] \\/ 4$/.test(h)) { const d = [...document.querySelectorAll('[data-act=dev]')]; if (h.includes('3 / 4') && q('footer .go').disabled && d.length) return hit(d[Math.floor(Math.random() * Math.min(6, d.length))]); if (h.includes('2 / 4') && Math.random() < 0.6) { const t = [...document.querySelectorAll('[data-act=theme]')]; hit(t[Math.floor(Math.random() * t.length)]); } return hit(q('footer .go:not(:disabled)')) || hit(q('.panel header button')); }
    const any = (s) => { const l = [...document.querySelectorAll(s)]; return hit(l[Math.floor(Math.random() * l.length)]); };
    if (h.includes('담당 고르기')) return any('[data-act=job]:not(:disabled)');
    if (h === '시험 플레이 결과') return (Math.random() < 0.5 && hit(q('[data-act=morefix]'))) || hit(q('footer .go'));
    if (/심사|결산/.test(h)) return hit(q('footer .go'));
    if (h === '떠돌이 장수' && Math.random() < 0.7 && any('[data-act=buyitem]:not(:disabled)')) return;
    if (h.endsWith(' 쓰기')) return any('[data-act=useon]');
    if (h === '가방' && any('[data-act=useitem]:not(:disabled)')) return;
    if (h.endsWith(' 훈련') && Math.random() < 0.6 && any('[data-act=course]:not(:disabled)')) return;
    if (h === '한 시간만 갇혀 주세요') return hit(q('[data-act=fresh]'));
    if (h === '만들기') { if (P.last !== 'fac') { P.last = 'fac'; if (hit(q('[data-act=newroom]:not(.off)'))) return; if (hit(q('[data-act=tab][data-v=시설]'))) return; } const f = [...document.querySelectorAll('[data-act=buy]:not(.off)')]; P.last = ''; if (f.length && P.fac !== 8 && (P.fac = (P.fac ?? 0) + 1)) return hit(f[Math.floor(Math.random() * f.length)]); }
    if (h === '연구' && hit(q('[data-act=study]:not(:disabled):not(.off)'))) return;
    if (h === '직원' && (hit(q('[data-act=hire]:not(:disabled)')) || (Math.random() < 0.2 && hit(q('[data-act=recruit]:not(:disabled)'))) || (Math.random() < 0.5 && any('[data-act=learn]')) || hit(q('[data-act=train]:not(:disabled)')))) return;
    if (h === '더') { hit(q('[data-act=ad]:not(:disabled)')); if (Math.random() < 0.7) return any('.tabs [data-act=open]'); }
    if (h === '만들기') hit(q('[data-act=tab][data-v=방]'));
    return hit(q('.panel header button'));
  }
  if (q('#hud [data-act=speed]').textContent !== '3배') return hit(q('#hud [data-act=speed]'));
  if (hit(q('[data-act=test]'))) return;
  if (P.n % 9 === 0) hit(document.querySelectorAll('#nav button')[Math.floor(Math.random() * 5)]);
}, 25);`;
try {
  let page; for (let i = 0; i < 40 && !page; i++) { await sleep(250); page = await fetch(`http://127.0.0.1:${port}/json`).then((r) => r.json()).then((l) => l.find((t) => t.type === 'page')).catch(() => null); }
  const ws = new WebSocket(page.webSocketDebuggerUrl), wait = new Map(); await new Promise((ok) => { ws.onopen = ok; }); let id = 0, errors = 0;
  ws.onmessage = (e) => { const m = JSON.parse(e.data); wait.get(m.id)?.(m.result ?? m.error); if (m.method === 'Runtime.exceptionThrown' && ++errors < 5) console.log('오류:', m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text); if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') console.log('기록:', m.params.entry.text, m.params.entry.url ?? ''); };
  const send = (method, params = {}) => new Promise((ok) => { wait.set(++id, ok); ws.send(JSON.stringify({ id, method, params })); });
  const run = (expression) => send('Runtime.evaluate', { expression, returnByValue: true }).then((r) => r.result?.value);
  const shot = async (f) => writeFileSync(`logs/shots/${f}.png`, Buffer.from((await send('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
  mkdirSync('logs/shots', { recursive: true }); await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable'); await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: scale || 1, mobile: width < 700 });
  if (mode === 'year') await send('Page.addScriptToEvaluateOnNewDocument', { source: FAST });
  await send('Page.navigate', { url: base + url });
  for (let i = 0; i < 80 && !(await run(`!!document.querySelector('#hud button')`)); i++) await sleep(200);
  if (mode === 'year') {
    await run(`window.YEAR = ${rest[1] ?? 1}`); await run(PLAYER); let done = false, before = '', same = 0;
    for (let i = 0; i < 130 && !done; i++) { await sleep(1000); done = await run('!!P.year'); if (i % 12 === 5) await shot(`${name}_${i}`); const h = await run('P.hud'); if (i % 15 === 0) console.log(i + '초', h); same = h === before ? same + 1 : 0; before = h; if (same > 8) { console.log('멈춤:', await run('document.body.innerText.slice(0,300)')); break; } }
    await shot(`${name}_end`); console.log(await run(`JSON.stringify({ 결산: P.year, 창: P.log, 작은단추: [...P.small], 넘침: [...P.wide], 가려진단추: [...P.covered] }, null, 1)`));
    await run(`localStorage.length`).then((n) => console.log('저장', n, '오류', errors)); 
  } else for (const [i, s] of steps.entries()) {
    const [, ms, sel] = s.match(/^(\d+):?(.*)$/s); await sleep(Number(ms));
    if (sel.startsWith('!tap')) { const a = sel.slice(5), [x, y] = (/^\d/.test(a) ? a : await run(a)).split(' ').map(Number); for (const type of ['mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 }); await sleep(400); }
    else if (sel.startsWith('!js')) { console.log(await run(sel.slice(4))); await sleep(300); }
    else if (sel) { if (!(await run(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); e?.click(); return !!e; })()`))) console.log('없음:', sel); await sleep(350); }
    await shot(`${name}_${i}`);
  }
  console.log('넘침(가로):', await run('document.documentElement.scrollWidth - innerWidth')); ws.close();
} finally { chrome.kill(); await sleep(1200); try { rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 }); } catch { console.log('임시 폴더가 남음:', profile); } }
