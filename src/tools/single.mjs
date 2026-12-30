// dist 를 파일 하나로 묶는다 → results/play.html (더블클릭으로 열림). npm run build 뒤에 실행
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
const type = { png: 'image/png', json: 'application/json', woff2: 'font/woff2' }, uri = (f) => `data:${type[f.split('.').pop()]};base64,${readFileSync('dist/' + f).toString('base64')}`;
const assets = readdirSync('dist/assets'), read = (ext) => readFileSync('dist/assets/' + assets.find((f) => f.endsWith(ext)), 'utf8');
const css = read('.css').replace(/url\(["']?[^)"']*fonts\/([^)"']+)["']?\)/g, (_, f) => `url(${uri('fonts/' + f)})`);
const js = read('.js').replace(/(["'`])\.\/art\/([\w.]+)\1/g, (_, q, f) => `"${uri('art/' + f)}"`).replaceAll('</script', '<\\/script');
const html = readFileSync('dist/index.html', 'utf8').replace(/<script type="module"[^>]*><\/script>/, '').replace(/<link rel="stylesheet"[^>]*>/, () => `<style>${css}</style>`).replace(/href="\.\/icon\.png"/g, () => `href="${uri('icon.png')}"`).replace('</body>', () => `<script type="module">${js}</script></body>`);
if (/\.\/art\/|\/fonts\/Gal/.test(html)) throw new Error('묶이지 않은 파일이 있음'); writeFileSync('results/play.html', html); console.log((html.length / 1e6).toFixed(1) + 'MB');
