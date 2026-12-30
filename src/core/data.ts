// 1단계(1년 분량)에 쓰는 표. 전체 표는 docs/2026-12-30-design.md
export type Feel = '무서움' | '옛날' | '첨단' | '모험' | '일상' | '신비';
export type Kind = '관찰' | '추리' | '계산' | '손재주' | '협동';

export const THEMES = {
  '탐정 사무소': { feel: ['옛날', '일상'], rp: 0, cost: 80, art: 'det' },
  '학교 교실': { feel: ['일상', '무서움'], rp: 0, cost: 60, art: 'sch' },
  '할머니 댁': { feel: ['옛날', '일상'], rp: 0, cost: 60, art: 'gra' },
  '은행 금고': { feel: ['첨단', '일상'], rp: 0, cost: 100, art: 'ban' },
  '폐병원': { feel: ['무서움', '일상'], rp: 40, cost: 150, art: 'hos' },
  '해적선': { feel: ['모험', '옛날'], rp: 60, cost: 180, art: 'shi' },
} as const satisfies Record<string, { feel: Feel[]; rp: number; cost: number; art: string }>;
export type Theme = keyof typeof THEMES;

interface DeviceDef { kind: Kind; lv: number; min: number; fun: number; feel: Feel[]; cost: number; fault: number; rp: number; art: string; tip: string }
export const DEVICES = {
  '숫자 자물쇠': { kind: '계산', lv: 2, min: 12, fun: 3, feel: ['일상', '옛날'], cost: 20, fault: 0, rp: 0, art: 'd_num', tip: '네 자리 숫자를 맞춘다' },
  '자물쇠 서랍': { kind: '관찰', lv: 2, min: 12, fun: 3, feel: ['일상', '옛날'], cost: 20, fault: 0, rp: 0, art: 'drawer', tip: '열쇠 구멍에 맞는 열쇠를 찾는다' },
  '숨은 열쇠': { kind: '관찰', lv: 1, min: 13, fun: 3, feel: ['일상', '모험'], cost: 10, fault: 0, rp: 0, art: 'd_key', tip: '화분 밑이 수상하다' },
  '찢어진 편지': { kind: '추리', lv: 3, min: 14, fun: 4, feel: ['옛날', '일상'], cost: 20, fault: 0, rp: 0, art: 'd_letter', tip: '조각을 맞추면 글이 보인다' },
  '액자 순서': { kind: '추리', lv: 3, min: 13, fun: 4, feel: ['옛날', '무서움'], cost: 30, fault: 0, rp: 0, art: 'd_frames', tip: '그림을 이야기 순서로 건다' },
  '전화기 암호': { kind: '계산', lv: 3, min: 13, fun: 4, feel: ['일상', '첨단'], cost: 50, fault: 1, rp: 0, art: 'd_phone', tip: '맞는 번호를 걸면 목소리가 들린다' },
  '매듭 풀기': { kind: '손재주', lv: 2, min: 12, fun: 3, feel: ['모험', '옛날'], cost: 10, fault: 0, rp: 0, art: 'd_knot', tip: '당길수록 조여 드는 매듭' },
  '둘이 당기는 줄': { kind: '협동', lv: 2, min: 11, fun: 4, feel: ['모험', '일상'], cost: 40, fault: 1, rp: 0, art: 'd_pull', tip: '동시에 당겨야 종이 울린다' },
  '거울 글씨': { kind: '관찰', lv: 4, min: 11, fun: 5, feel: ['무서움', '일상'], cost: 60, fault: 0, rp: 30, art: 'd_mirror', tip: '거꾸로 쓴 글씨가 나타난다' },
  '인체 모형': { kind: '추리', lv: 4, min: 12, fun: 5, feel: ['무서움', '일상'], cost: 90, fault: 1, rp: 40, art: 'skeleton', tip: '뼈 하나가 제자리에 없다' },
  '보물 지도': { kind: '추리', lv: 4, min: 13, fun: 5, feel: ['모험', '옛날'], cost: 60, fault: 0, rp: 40, art: 'd_map', tip: '접으면 다른 길이 보인다' },
  '저울 맞추기': { kind: '계산', lv: 4, min: 11, fun: 5, feel: ['옛날', '신비'], cost: 80, fault: 1, rp: 50, art: 'd_scale', tip: '무게를 똑같이 맞춘다' },
  '나무 블록 퍼즐': { kind: '손재주', lv: 4, min: 12, fun: 5, feel: ['옛날', '일상'], cost: 70, fault: 0, rp: 50, art: 'd_block', tip: '딱 한 가지 방법으로만 들어간다' },
} as const satisfies Record<string, DeviceDef>;
export type Device = keyof typeof DEVICES;
export const dev = (d: Device): DeviceDef => DEVICES[d];

export const MASTERS: { name: string; theme: Theme; devs: [Device, Device] }[] = [
  { name: '마지막 의뢰인', theme: '탐정 사무소', devs: ['찢어진 편지', '전화기 암호'] },
  { name: '나머지 공부', theme: '학교 교실', devs: ['숫자 자물쇠', '거울 글씨'] },
  { name: '손주에게 남긴 것', theme: '할머니 댁', devs: ['자물쇠 서랍', '나무 블록 퍼즐'] },
  { name: '마지막 근무', theme: '폐병원', devs: ['거울 글씨', '인체 모형'] },
  { name: '선장의 비밀', theme: '해적선', devs: ['보물 지도', '매듭 풀기'] },
];

export const GUESTS: { name: string; lv: number; good: Kind; n: number; pop: number; like: Feel; looks: string[] }[] = [
  { name: '동네 초보', lv: 2, good: '관찰', n: 3, pop: 0, like: '일상', looks: ['tall', 'hood', 'uncle', 'aunt', 'woman'] },
  { name: '연인', lv: 3, good: '협동', n: 2, pop: 0, like: '무서움', looks: ['man', 'woman'] },
  { name: '중고등학생', lv: 3, good: '손재주', n: 4, pop: 20, like: '모험', looks: ['boy', 'girl', 'jock', 'tall'] },
  { name: '가족', lv: 3, good: '관찰', n: 4, pop: 50, like: '옛날', looks: ['dad', 'mom', 'kid', 'twin'] },
];

export type Stat = 'story' | 'craft' | 'art' | 'care';
export const STAT: Record<Stat, string> = { story: '이야기', craft: '솜씨', art: '미술', care: '응대' };
export const STAFF: Record<string, { name: string; look: string; s: Record<Stat, number>; pay: number; perk: string; hello: string }> = {
  ko: { name: '고은별', look: 'clerk', s: { story: 8, craft: 3, art: 5, care: 4 }, pay: 40, perk: '추천 손님이 동네 초보인 방의 재미 +1', hello: '처음 오신 분도 웃고 나가게 할게요!' },
  ma: { name: '마동수', look: 'mech', s: { story: 3, craft: 9, art: 2, care: 6 }, pay: 40, perk: '고장 수리가 두 배 빠름', hello: '고장 나면 부르십쇼.' },
  baek: { name: '백설기', look: 'artist', s: { story: 5, craft: 4, art: 12, care: 5 }, pay: 60, perk: '일상 느낌 테마를 만들 때 점수 20% 늘어남', hello: '벽지 냄새까지 그려 드려요.' },
  cheon: { name: '천재인', look: 'genius', s: { story: 14, craft: 6, art: 3, care: 1 }, pay: 70, perk: '함께 만든 방의 추리 장치 재미 +1', hello: '답은 이미 이 대화 안에 있습니다.' },
  gu: { name: '구지혜', look: 'host', s: { story: 6, craft: 5, art: 6, care: 16 }, pay: 80, perk: '두 번째 힌트까지 점수가 깎이지 않음', hello: '막히신 곳, 제가 먼저 알아챌게요.' },
};

// 시설은 한 칸짜리만. 화장실은 2 x 2
export const FACS: Record<string, { name: string; art: string; cost: number; size: number; seat: number; clean: number; tip: string }> = {
  chair: { name: '나무 의자', art: 'chair', cost: 10, size: 1, seat: 1, clean: 0, tip: '한 명이 앉아 기다린다' },
  sofa: { name: '푹신한 소파', art: 'sofa', cost: 50, size: 1, seat: 3, clean: 0, tip: '세 명이 앉아 기다린다' },
  vend: { name: '음료 자판기', art: 'vending', cost: 80, size: 1, seat: 0, clean: 0, tip: '한 팀마다 3만원' },
  lock: { name: '물품 보관함', art: 'lockers', cost: 40, size: 1, seat: 0, clean: 1, tip: '청결 +1 (하나만)' },
  tool: { name: '청소 도구함', art: 'tools', cost: 30, size: 1, seat: 0, clean: 0, tip: '방 정리가 2초 빨라진다 (하나만)' },
  plant: { name: '화분', art: 'plant', cost: 15, size: 1, seat: 0, clean: 0, tip: '방 옆에 두면 그 방 만족도 +1 (방마다 2개)' },
  wc: { name: '화장실', art: 'toilet', cost: 200, size: 2, seat: 0, clean: 2, tip: '청결 +2 (하나만)' },
  photo: { name: '인증 사진 벽', art: 'photozone', cost: 150, size: 1, seat: 0, clean: 0, tip: '별 3.5 이상이면 인기 +1 더 (하나만)' },
};

export const SIZES = { 3: { name: '작은 방', weeks: 6, target: 250, cost: 200 }, 4: { name: '중간 방', weeks: 7, target: 500, cost: 500 } } as const;
export type Size = keyof typeof SIZES;
export const PRICE = [1.5, 2, 3], PRICE_NAME = ['1만 5천원', '2만원', '3만원'];
export const MID_RP = 60;

export interface Box { u: number; v: number; w: number; h: number }
// 방을 만들 수 있는 자리 세 곳(8 x 8 바닥). 문은 [문 앞 칸, 문 안쪽 자리]
export const LOTS: { name: string; box: (s: Size) => Box; max: Size; out: [number, number]; in: [number, number] }[] = [
  { name: '계단 옆', box: () => ({ u: 0, v: 0, w: 3, h: 3 }), max: 3, out: [1, 3], in: [1.5, 2.5] },
  { name: '왼쪽 안', box: (s) => ({ u: 0, v: 5, w: s, h: 3 }), max: 4, out: [4, 6], in: [2.5, 6.5] },
  { name: '오른쪽 안', box: (s) => ({ u: 5, v: 0, w: 3, h: s }), max: 4, out: [6, 4], in: [6.5, 2.5] },
];
export const N = 8, STAIRS: [number, number] = [3, 0], DESK: [number, number] = [4, 3];

export const GOALS: { id: string; text: string; money: number }[] = [
  { id: 'open', text: '첫 방 열기', money: 50 },
  { id: 'star3', text: '별 3개 받기', money: 100 },
  { id: 'swap', text: '막히는 장치나 쉬운 장치 바꿔 보기', money: 50 },
  { id: 'two', text: '방 두 개 열기', money: 100 },
  { id: 'study', text: '새 테마나 장치 하나 연구', money: 50 },
  { id: 'pop20', text: '인기 20 (중고등학생이 온다)', money: 100 },
  { id: 'escape', text: '손님이 5분 이하를 남기고 탈출', money: 100 },
  { id: 'master', text: '명작 조합 하나 찾기', money: 200 },
  { id: 'star4', text: '별 4개 받기', money: 200 },
  { id: 'three', text: '방 세 개 열기', money: 200 },
  { id: 'pop50', text: '인기 50 (가족이 온다)', money: 200 },
];
