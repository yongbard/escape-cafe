# escape_cafe_261230 — 한 시간만 갇혀 주세요 (가칭)

- JIRA 주소: 없음 (취미)
- 목적: 카이로소프트 풍 방탈출 카페 타이쿤 폰 웹 게임. 테마와 장치 3 ~ 6개로 방을 만들고 손님이 푸는 모습을 보며 고친다.
- 현재 상태: 2026-12-30 기획서 작성, 사용자 확인 대기. 게임 코드는 아직 없음. 다음은 0단계 그림 견본.

## 데이터

테마·장치·손님 표는 기획서 안에 있다.

## 모델(출처)

아직 없음. 그림은 FLUX.2-klein-4B (Apache 2.0) 예정.

## 폴더 구조

```
escape_cafe_261230/
├── README.md, HISTORY.md
├── docs/2026-12-30-design.md        기획서 (처음부터 끝까지)
├── src/tools/balance_sketch.py      기획서 표를 읽어 만족도와 10년 돈 흐름을 어림하는 계산
└── conversations/                   대화 기록 (git 에 넣지 않음)
```

## 실행

```
PYTHONUTF8=1 C:/Users/USER/anaconda3/python.exe src/tools/balance_sketch.py docs/2026-12-30-design.md 15
```

마지막 숫자는 화면의 한 팀이 대표하는 팀 수.

## 경로

- 로컬: C:\Users\USER\Desktop\yongbeom\escape_cafe_261230
- 서버: 없음
