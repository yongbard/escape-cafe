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
  { name: '회사 동료', lv: 4, good: '협동', n: 4, pop: 120, like: '첨단', looks: ['man', 'aunt', 'dad', 'tall', 'mom'] },
  { name: '대학 동아리', lv: 5, good: '추리', n: 4, pop: 220, like: '신비', looks: ['hood', 'girl', 'jock', 'tall', 'woman'] },
  { name: '방탈출 마니아', lv: 6, good: '추리', n: 3, pop: 320, like: '무서움', looks: ['uncle', 'hood', 'man', 'ghost'] },
];

export type Stat = 'story' | 'craft' | 'art' | 'care';
export const STAT: Record<Stat, string> = { story: '이야기', craft: '솜씨', art: '미술', care: '응대' };
export const STAFF: Record<string, { name: string; look: string; s: Record<Stat, number>; pay: number; tier: number; perk: string; hello: string }> = {
  ko: { name: '고은별', look: 'clerk', s: { story: 8, craft: 3, art: 5, care: 4 }, pay: 40, tier: 0, perk: '추천 손님이 동네 초보인 방의 재미 +1', hello: '처음 오신 분도 웃고 나가게 할게요!' },
  ma: { name: '마동수', look: 'mech', s: { story: 3, craft: 9, art: 2, care: 6 }, pay: 40, tier: 0, perk: '고장 수리가 두 배 빠름', hello: '고장 나면 부르십쇼.' },
  baek: { name: '백설기', look: 'artist', s: { story: 5, craft: 4, art: 12, care: 5 }, pay: 60, tier: 0, perk: '일상 느낌 테마를 만들 때 점수 20% 늘어남', hello: '벽지 냄새까지 그려 드려요.' },
  cheon: { name: '천재인', look: 'genius', s: { story: 14, craft: 6, art: 3, care: 1 }, pay: 70, tier: 0, perk: '함께 만든 방의 추리 장치 재미 +1', hello: '답은 이미 이 대화 안에 있습니다.' },
  gu: { name: '구지혜', look: 'host', s: { story: 6, craft: 5, art: 6, care: 16 }, pay: 80, tier: 0, perk: '두 번째 힌트까지 점수가 깎이지 않음', hello: '막히신 곳, 제가 먼저 알아챌게요.' },
  oops: { name: '허당', look: 'oops', s: { story: 9, craft: 9, art: 9, care: 9 }, pay: 90, tier: 0, perk: '제작 점수가 가끔 두 배, 가끔 0', hello: '시켜만 주시면 뭐든 합니다! 아마도요!' },
  scary: { name: '소름이', look: 'scary', s: { story: 12, craft: 5, art: 14, care: 12 }, pay: 110, tier: 1, perk: '무서운 테마의 방 만족도 +3', hello: '…뒤에 누가 서 있어요.' },
  eng: { name: '공대인', look: 'eng', s: { story: 4, craft: 25, art: 6, care: 3 }, pay: 130, tier: 1, perk: '장치 고장이 절반으로 줄어듦', hello: '배선은 제가 다 다시 했습니다.' },
  actor: { name: '연희', look: 'actor', s: { story: 10, craft: 8, art: 18, care: 20 }, pay: 150, tier: 1, perk: '옛날 느낌 테마의 방 만족도 +3', hello: '손님은 관객이에요. 막을 올릴까요?' },
  writer: { name: '문장가', look: 'writer', s: { story: 30, craft: 5, art: 12, care: 8 }, pay: 180, tier: 2, perk: '담당을 맡으면 번뜩일 확률 두 배', hello: '첫 문장은 이미 써 두었소.' },
  maker: { name: '이손끝', look: 'maker', s: { story: 12, craft: 28, art: 26, care: 6 }, pay: 220, tier: 2, perk: '함께 만들면 제작이 1주 짧아짐', hello: '못 하나도 허투루 박지 않습니다.' },
  master: { name: '장인정', look: 'master', s: { story: 25, craft: 35, art: 25, care: 25 }, pay: 300, tier: 2, perk: '방을 열 때마다 함께 만든 직원의 능력 +1', hello: '좋은 가게는 좋은 팀에서 나오죠.' },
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
  game: { name: '보드게임 탁자', art: 'boardgame', cost: 90, size: 1, seat: 2, clean: 0, tip: '두 명이 놀며 기다린다' },
  rest: { name: '안마 의자', art: 'massage', cost: 120, size: 1, seat: 0, clean: 0, tip: '쉬는 직원의 기력이 두 배 빨리 찬다 (하나만)' },
};

export const SIZES = { 3: { name: '작은 방', weeks: 6, target: 350, cost: 200 }, 4: { name: '중간 방', weeks: 7, target: 650, cost: 500 } } as const;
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
  { id: 'pair', text: '자리 궁합 하나 찾기', money: 50 },
  { id: 'swap', text: '막히는 장치나 쉬운 장치 바꿔 보기', money: 50 },
  { id: 'two', text: '방 두 개 열기', money: 100 },
  { id: 'study', text: '새 테마나 장치 하나 연구', money: 50 },
  { id: 'pop20', text: '인기 20 (중고등학생이 온다)', money: 100 },
  { id: 'chart', text: '이달의 방 순위 10위 안', money: 100 },
  { id: 'fan', text: '한 손님과 친밀도 3', money: 100 },
  { id: 'escape', text: '손님이 5분 이하를 남기고 탈출', money: 100 },
  { id: 'master', text: '명작 조합 하나 찾기', money: 200 },
  { id: 'star4', text: '별 4개 받기', money: 200 },
  { id: 'three', text: '방 세 개 열기', money: 200 },
  { id: 'pop50', text: '인기 50 (가족이 온다)', money: 200 },
  { id: 'lv3', text: '테마나 장치 하나를 레벨 3으로', money: 200 },
  { id: 'hall', text: '심사 32점으로 명예의 전당에 오르기', money: 500 },
  { id: 'award', text: '연말 시상식에서 상 받기', money: 500 },
  { id: 'pop220', text: '인기 220 (대학 동아리가 온다)', money: 500 },
  { id: 'first', text: '이달의 방 1위', money: 1000 },
];

// ---- 2판: 제작 담당, 심사, 훈련, 구인, 친밀도, 자리 궁합, 순위, 시상식, 사건, 물건
export const YEARS = 3; // 결산까지 몇 년
export const JOBS = [{ s: 'story', name: '이야기', ask: '이 방의 이야기를 누가 쓸까요?' }, { s: 'craft', name: '장치', ask: '장치를 누가 조립할까요?' }, { s: 'art', name: '분위기', ask: '벽과 소품을 누가 꾸밀까요?' }] as const;
export const WAYS = [{ name: '보통', tip: '정해진 기간대로', weeks: 0, pts: 1, bug: 1, cost: 0 }, { name: '서두르기', tip: '2주 짧고 점수가 적고 불량이 늘어요', weeks: -2, pts: 0.8, bug: 1.7, cost: 0 }, { name: '공들이기', tip: '2주 길고 점수가 많아요', weeks: 2, pts: 1.35, bug: 0.8, cost: 150 }];
export const CRITICS: { name: string; look: string; what: string; say: [string, string, string] }[] = [
  { name: '깐깐한 백 기자', look: 'j_note', what: '이야기', say: ['왜 갇혔는지 끝까지 모르겠어요.', '이야기는 알겠는데 끝이 약해요.', '마지막 한 줄에서 소름이 돋았어요.'] },
  { name: '열쇠공 진', look: 'j_key', what: '장치', say: ['손만 대도 덜컹거려요.', '무난해요. 놀랄 장치가 하나 더 있으면.', '딸깍 하는 순간이 완벽해요.'] },
  { name: '겁쟁이 도 피디', look: 'j_fear', what: '분위기', say: ['그냥 빈 창고 같았어요.', '문을 열 때는 두근거렸어요.', '진짜 그곳에 있는 줄 알았어요!'] },
  { name: '백 번 탈출한 오 선생', look: 'j_old', what: '재미', say: ['하품이 나오더군요.', '한 시간이 그럭저럭 갔습니다.', '예순 분이 육 초 같았습니다.'] },
];
export const COURSES: { name: string; up: Stat | 'all'; cost: number; rp: number }[] = [
  { name: '추리 소설 읽기', up: 'story', cost: 30, rp: 6 }, { name: '자물쇠 분해', up: 'craft', cost: 30, rp: 6 }, { name: '극장 견학', up: 'art', cost: 30, rp: 6 }, { name: '인사 연습', up: 'care', cost: 20, rp: 4 }, { name: '방탈출 여행', up: 'all', cost: 200, rp: 20 },
];
export const RECRUIT = [{ name: '동네 게시판', cost: 40, w: [1, 0, 0] }, { name: '구인 잡지', cost: 150, w: [0.4, 1, 0.1] }, { name: '업계 소개', cost: 400, w: [0, 0.6, 1] }];
export const ITEMS: Record<string, { name: string; art: string; cost: number; to: 'staff' | 'skill' | 'room' | ''; tip: string }> = {
  drink: { name: '기력 음료', art: 'i_drink', cost: 40, to: 'staff', tip: '직원 한 명의 기력 +50' }, box: { name: '소품 상자', art: 'i_box', cost: 120, to: 'skill', tip: '테마나 장치 하나의 경험 +3' },
  paint: { name: '새 페인트', art: 'i_paint', cost: 100, to: 'room', tip: '방 하나의 신선도 +30' }, flyer: { name: '입소문 전단', art: 'i_flyer', cost: 80, to: '', tip: '인기 +12' },
};
// 붙여 놓으면 좋은 짝. b 가 '방:느낌' 이면 그 느낌의 방 옆
export const PAIRS: { name: string; a: string; b: string; sat: number; pop: number }[] = [
  { name: '음료 한 잔의 여유', a: 'sofa', b: 'vend', sat: 2, pop: 5 }, { name: '초록 쉼터', a: 'chair', b: 'plant', sat: 1, pop: 5 }, { name: '반짝반짝 구역', a: 'lock', b: 'tool', sat: 1, pop: 5 }, { name: '한 판만 더', a: 'game', b: 'vend', sat: 2, pop: 8 },
  { name: '사진 명당', a: 'photo', b: 'plant', sat: 1, pop: 10 }, { name: '공포 인증샷', a: 'photo', b: '방:무서움', sat: 2, pop: 10 }, { name: '무서우면 화장실', a: 'wc', b: '방:무서움', sat: 2, pop: 5 }, { name: '사랑방', a: 'sofa', b: '방:옛날', sat: 2, pop: 8 },
];
export const RIVALS = ['잠긴 방 13호', '탈출공장 1번 라인', '사라진 관리인', '심야 도서관', '붉은 문', '탈출공장 2번 라인', '고양이 백작의 성', '교수님의 답안지', '지하 7층', '탈출공장 3번 라인'];
export const SEASONS: Record<number, { text: string; feel?: Feel; guest?: number; mul: number }> = {
  2: { text: '새 학기 준비 달. 중고등학생이 많이 와요.', guest: 2, mul: 2 }, 4: { text: '시험 기간. 중고등학생이 거의 안 와요.', guest: 2, mul: 0.3 }, 5: { text: '가족의 달. 가족 손님이 많이 와요.', guest: 3, mul: 2.2 },
  7: { text: '여름 공포 주간. 무서운 방이 인기예요.', feel: '무서움', mul: 2.5 }, 8: { text: '한여름. 무서운 방이 인기예요.', feel: '무서움', mul: 2.5 }, 9: { text: '명절. 옛날 느낌 방이 인기예요.', feel: '옛날', mul: 2 }, 12: { text: '성탄절. 연인 손님이 많이 와요.', guest: 1, mul: 2.2 },
};
interface Fx { money?: number; pop?: number; rp?: number; en?: number; item?: string }
export const EVENTS: { id: string; text: string; a: [string, string, Fx]; b: [string, string, Fx] }[] = [
  { id: 'key', text: '손님이 열쇠를 집에 가져갔대요. 어떻게 할까요?', a: ['전화한다', '사과와 함께 귤 한 봉지가 돌아왔어요.', { pop: 4 }], b: ['새로 만든다', '만드는 김에 더 좋은 열쇠를 생각해 냈어요.', { money: -30, rp: 10 }] },
  { id: 'spoil', text: '누가 우리 방 정답을 인터넷에 올렸어요!', a: ['지워 달라고 한다', '글쓴이가 사과하고 추천 글을 새로 써 줬어요.', { pop: 5 }], b: ['그냥 둔다', '정답을 봐도 못 풀겠다는 댓글이 달렸어요.', { rp: 12 }] },
  { id: 'marry', text: '방 안에서 청혼하고 싶다는 손님이 왔어요.', a: ['돕는다', '마지막 상자에서 반지가 나왔어요. 모두 울었어요.', { money: -50, pop: 15 }], b: ['정중히 거절한다', '손님이 이해해 줬어요.', { en: 5 }] },
  { id: 'tv', text: '방송국에서 하루 빌리고 싶대요.', a: ['비워 준다', '우리 가게가 텔레비전에 나왔어요!', { money: -80, pop: 20 }], b: ['대여료를 받는다', '방송에는 안 나왔지만 돈이 들어왔어요.', { money: 200 }] },
  { id: 'group', text: '단체 예약 30명이 들어왔어요.', a: ['모두 받는다', '정신없는 하루였지만 많이 벌었어요.', { money: 250, en: -15 }], b: ['나눠서 받는다', '모두 편하게 놀다 갔어요.', { money: 100, pop: 6 }] },
  { id: 'sleep', text: '한 명이 안 나왔어요. 방에서 자고 있네요.', a: ['깨운다', '눈을 뜨더니 마지막 문제를 풀어 버렸어요.', { rp: 15 }], b: ['담요를 덮어 준다', '세상에서 제일 편한 폐병원이라는 후기가 달렸어요.', { pop: 8 }] },
  { id: 'idea', text: '직원이 밤새 새 장치를 그려 왔어요.', a: ['바로 만들어 본다', '반은 망했지만 반은 대단했어요.', { money: -60, rp: 25 }], b: ['칭찬하고 재운다', '푹 자고 나니 기운이 넘쳐요.', { en: 25 }] },
  { id: 'party', text: '직원 생일이에요. 무엇을 할까요?', a: ['다 같이 회식', '고기 앞에서는 모두 한마음이에요.', { money: -60, en: 40 }], b: ['작은 선물', '선물 상자에도 자물쇠를 채웠어요.', { money: -20, en: 15 }] },
  { id: 'rain', text: '장마로 지하에 물이 새요!', a: ['제대로 고친다', '이제 비가 와도 걱정 없어요.', { money: -120, pop: 3 }], b: ['양동이를 놓는다', '손님들이 새 장치인 줄 알고 풀려고 했어요.', { money: -20, rp: 6 }] },
  { id: 'rumor', text: '진짜 귀신이 나온다는 소문이 났어요.', a: ['소문을 키운다', '무서운 걸 좋아하는 손님이 줄을 섰어요.', { pop: 14, en: -10 }], b: ['사실을 밝힌다', '귀신의 정체는 환풍기였어요.', { item: 'flyer' }] },
];
export const FANLV = [3, 8, 16, 28, 44], SKILLLV = [2, 5, 9, 14];
