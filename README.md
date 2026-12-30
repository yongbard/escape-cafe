# escape_cafe_261230 — 한 시간만 갇혀 주세요 (가칭)

- JIRA 주소: 없음 (취미)
- 목적: 카이로소프트 풍 방탈출 카페 타이쿤 폰 웹 게임. 테마와 장치 3 ~ 6개로 방을 만들고 손님이 푸는 모습을 보며 고친다.
- 현재 상태: 2026-12-30 둘째 판(카이로소프트 게임과 비슷한 진행 방식, 3년 분량) 만듦. 2026-12-30 웹 배포. 사용자 평가 대기. 실제 폰은 확인 전. 소리, 1층·2층 확장, 이름 있는 단골, 새 테마 14개는 아직 없음.
- 바로 해 보기: results/play.html 더블클릭 (파일 하나, 인터넷 필요 없음)

## 데이터

테마 6, 장치 13, 손님 7, 직원 12, 시설 10, 자리 궁합 8, 사건 10, 물건 4, 목표 19의 숫자는 src/core/data.ts. 저장은 브라우저 localStorage(escape-cafe-1).

## 모델(출처)

- 그림: FLUX.2-klein-4B (Black Forest Labs, Apache 2.0) 로 이 PC 에서 생성, 코드로 도트로 줄임. 가중치는 ../gene_league_261216/models/hf 의 것을 쓴다. 벽·바닥은 코드로 그림.
- 글꼴: 갈무리 11, 갈무리 14 (OFL)

## 폴더 구조

```
escape_cafe_261230/
├── README.md, HISTORY.md, package.json, vite.config.ts, tsconfig.json
├── .github/workflows/pages.yml      시험과 GitHub Pages 배포
├── docs/2026-12-30-design.md        기획서 (처음부터 끝까지)
├── docs/2026-12-30-pixel-guide.md   도트 규칙 (크기, 빛, 테두리, 색)
├── src/index.html
├── src/core/                        계산. data.ts 숫자 표, game.ts 규칙, bot.ts 대신 해 보는 사람, game.test.ts 시험
├── src/ui/                          화면. scene.ts 가게 그림과 사람 움직임, main.ts 창·단추·저장, style.css
├── src/public/                      art/ 도트 그림(atlas.png, atlas.json, bg.png), fonts/, icon.png
├── src/tools/sim.ts                 3년 균형 표
├── src/tools/play.mjs               창 없는 Chrome 으로 화면 찍기, 단추만 눌러 1년 해 보기
├── src/tools/single.mjs             빌드 결과를 파일 하나로 묶기
├── src/tools/balance_sketch.py      기획서 표로 10년 돈 흐름을 어림하는 계산
├── src/tools/art/                   jobs.py·jobs1.py·jobs2.py 그림 목록, flux.py 생성, sheet.py 모아 보기, build.py 도트로 줄이기·벽·바닥, compare.py 전후 비교
├── results/play.html                게임, 파일 하나
├── results/                         견본 화면 (sample.html, 그림 2장)
├── archive/                         견본 화면 원본과 묶는 도구
├── data/art/, logs/                 그림 후보, 찍은 화면 (git 에 넣지 않음)
└── conversations/                   대화 기록 (git 에 넣지 않음)
```

## 실행

```
npm run dev                                   개발 화면
npm test ; npm run typecheck ; npm run build
node src/tools/single.mjs                     빌드한 뒤 results/play.html 만들기
node src/tools/sim.ts                         3년 균형 표
npx vite preview --port 4199                  아래 두 줄은 이것을 띄운 뒤
node src/tools/play.mjs year 390x844@2 3      단추만 눌러 3년
node src/tools/play.mjs shot 이름 "?demo=36" 390x844@2 "2500"
```

주소 뒤에 ?demo=36 을 붙이면 36주 지난 구경용 가게가 열린다(저장 안 됨).

그림 다시 만들기 (Git Bash, 프로젝트 루트, conda env pixelgen 과 triposr)

```
export HF_HOME=$(cygpath -m ../gene_league_261216/models/hf) HF_HUB_OFFLINE=1 PYTHONUTF8=1
{pixelgen}/python.exe src/tools/art/jobs1.py front     (앞모습·가구, 그다음 back 은 뒷모습)
{pixelgen}/python.exe src/tools/art/flux.py data/art/front1.json
{triposr}/python.exe src/tools/art/build.py
```

## 경로

- 로컬: C:\Users\USER\Desktop\yongbeom\escape_cafe_261230
- 서버: 없음
- 배포: https://yongbard.github.io/escape-cafe/ (레포 yongbard/escape-cafe, main push 하면 Actions 가 시험·빌드·배포)
