# escape_cafe_261230 — 한 시간만 갇혀 주세요 (가칭)

- JIRA 주소: 없음 (취미)
- 목적: 카이로소프트 풍 방탈출 카페 타이쿤 폰 웹 게임. 테마와 장치 3 ~ 6개로 방을 만들고 손님이 푸는 모습을 보며 고친다.
- 현재 상태: 2026-12-30 기획서 확인받음. 0단계 그림 견본(고밀도 도트, 움직임) 만듦, 사용자 확인 대기. 게임 규칙 코드는 아직 없음. 다음은 1단계(1년 분량).

## 데이터

테마·장치·손님 표는 기획서 안에 있다.

## 모델(출처)

- 그림: FLUX.2-klein-4B (Black Forest Labs, Apache 2.0) 로 이 PC 에서 생성, 코드로 도트로 줄임. 가중치는 ../gene_league_261216/models/hf 의 것을 쓴다. 벽·바닥은 코드로 그림.
- 글꼴: 갈무리 11 (OFL)

## 폴더 구조

```
escape_cafe_261230/
├── README.md, HISTORY.md
├── docs/2026-12-30-design.md        기획서 (처음부터 끝까지)
├── docs/2026-12-30-pixel-guide.md   도트 규칙 (크기, 빛, 테두리, 색)
├── results/sample.html              그림 견본, 파일 하나 (더블클릭으로 열림)
├── results/2026-12-30-sample.png    견본 화면
├── results/2026-12-30-dots-before-after.png   도트 정리 전(위)과 뒤(아래)
├── src/sample/                      견본 화면 원본 (index.html, art/ 도트 그림, fonts/)
├── src/tools/art/                   jobs.py 그림 목록, flux.py 생성, sheet.py 모아 보기, build.py 도트로 줄이기·벽·바닥, compare.py 전후 비교
├── src/tools/pack.py, shot.sh       파일 하나로 묶기, 화면 찍기
├── data/art/                        그림 후보 (git 에 넣지 않음)
├── src/tools/balance_sketch.py      기획서 표를 읽어 만족도와 10년 돈 흐름을 어림하는 계산
└── conversations/                   대화 기록 (git 에 넣지 않음)
```

## 실행

```
PYTHONUTF8=1 C:/Users/USER/anaconda3/python.exe src/tools/balance_sketch.py docs/2026-12-30-design.md 15
```

그림 다시 만들기 (Git Bash, 프로젝트 루트, conda env pixelgen 과 triposr)

```
export HF_HOME=$(cygpath -m ../gene_league_261216/models/hf) HF_HUB_OFFLINE=1 PYTHONUTF8=1
{pixelgen}/python.exe src/tools/art/jobs.py front     (앞모습·가구, 그다음 back 은 뒷모습)
{pixelgen}/python.exe src/tools/art/flux.py data/art/front.json
{triposr}/python.exe src/tools/art/build.py
{triposr}/python.exe src/tools/pack.py                 results/sample.html
```

균형 계산의 마지막 숫자는 화면의 한 팀이 대표하는 팀 수.

## 경로

- 로컬: C:\Users\USER\Desktop\yongbeom\escape_cafe_261230
- 서버: 없음
