/* ALPHA 5 · DMZ MASTER 공통 시스템
   · 연구 포인트(RP)와 로봇 연구소 업그레이드(실제 성능에 연결: Lab.mul / Lab.add)
   · 업적(Ach) · 생태 도감(Codex) · 특별 수거품(RARE)
   · 모든 수치는 이 파일 위쪽 MASTER 한 곳에서 고쳐요. */
'use strict';
const MASTER = {
  /* 연구 포인트: 처음 클리어 · 다시 클리어 · 최고 기록 · 실패(진행량) · 무한 · 희귀 수거품 */
  RP: { first: { 1: 100, 2: 150, 3: 200, 4: 300, 5: 500 }, replay: n => 30 + 10 * (n - 1), best: n => 30 + 15 * (n - 1), fail: p => Math.round(25 * clamp(p, 0, 1)), failMin: 0.2,
    endless: s => clamp(Math.round(s / 400), 10, 150), rare: { gold: 50, glass: 30, metal: 25, capsule: 40, star: 20 } },
  /* 업그레이드: vals = 레벨 0~3의 실제 효과, games = 적용되는 게임 */
  UP: {
    motor: { n: '이동 모터', ic: '⚙️', t: '이동 속도', vals: [0, 0.05, 0.10, 0.15], fmt: v => `+${Math.round(v * 100)}%`, games: ['river', 'rescue', 'fire', 'race'] },
    collector: { n: '수거 장치', ic: '🦾', t: '수거 범위', vals: [0, 0.05, 0.10, 0.20], fmt: v => `+${Math.round(v * 100)}%`, games: ['river'] },
    detector: { n: '생명 탐지기', ic: '📡', t: '탐지 범위', vals: [0, 0.05, 0.10, 0.20], fmt: v => `+${Math.round(v * 100)}%`, games: ['rescue', 'fire'] },
    armor: { n: '보호 장갑', ic: '🛡️', t: '충돌 대비', vals: [0, 1, 2, 3], fmt: v => ['없음', '충돌 감속 30% 줄임', '+ 회복 시간 40% 줄임', '+ 20초마다 충돌 1번 막기'][v], games: ['fire', 'race'] },
    booster: { n: '부스터 엔진', ic: '⚡', t: '재충전 시간', vals: [0, 0.05, 0.10, 0.15], fmt: v => `-${Math.round(v * 100)}%`, games: ['river', 'rescue', 'fire', 'race'] }
  },
  COST: [100, 200, 350],   // LV.1 · LV.2 · LV.3
  SHIELD_SEC: 20
};
const GAME_NAME = { river: '하천 대청소', rescue: '생명 구조대', fire: '숲을 지켜라', race: '로봇 챌린지', path: '생명의 길' };
const GAME_IC = { river: '🗑️', rescue: '🐾', fire: '🌲', race: '🏁', path: '🌉' };

/* ---------- 로봇 연구소 ---------- */
const Lab = {
  on() { return Store.data.settings.upgrades !== false; },
  lv(k) { return clamp((Store.data.lab || {})[k] | 0, 0, 3); },
  val(k) { return this.on() ? MASTER.UP[k].vals[this.lv(k)] : 0; },
  mul(k) { return 1 + this.val(k); },              // 속도·범위: 곱하기
  cdMul() { return 1 - this.val('booster'); },     // 부스터 재충전: 줄이기
  armor() { return this.on() ? this.lv('armor') : 0; },
  hitSlow() { return this.armor() >= 1 ? 0.7 : 1 },  // 충돌 감속 시간 배율
  recover() { return this.armor() >= 2 ? 0.6 : 1 },  // 회복(멈춤) 시간 배율
  upgraded() { return this.on() && Object.keys(MASTER.UP).some(k => this.lv(k) > 0); },
  /* 20초마다 한 번 충돌을 막는 방패(보호 장갑 LV.3). 판마다 Lab.shield() 새로 만들어요 */
  shield() { const has = this.armor() >= 3; return { has, ready: has, t: 0, step(dt) { if (this.has && !this.ready) { this.t += dt; if (this.t >= MASTER.SHIELD_SEC) { this.ready = true; this.t = 0; } } }, use() { if (this.has && this.ready) { this.ready = false; this.t = 0; return true; } return false; } }; },
  cost(k) { const l = this.lv(k); return l >= 3 ? 0 : MASTER.COST[l]; },
  buy(k) {
    const d = Store.data, c = this.cost(k); if (!c || (d.rp | 0) < c) return false;
    d.rp = Math.max(0, (d.rp | 0) - c); d.lab[k] = this.lv(k) + 1; d.stats.upgrades = (d.stats.upgrades | 0) + 1; Store.save();
    Ach.ev('upgrade'); return true;
  },
  addRP(n, why) { n = Math.max(0, Math.round(n * (+Store.data.settings.rpMul || 1))); if (!n) return 0; const d = Store.data; d.rp = (d.rp | 0) + n; d.rpTotal = (d.rpTotal | 0) + n; Lab.round.push({ n, why }); return n; },
  round: [],   // 이번 판에서 얻은 포인트(결과 창에 한 번에 보여 줘요)
  /* 스테이지 결과에 따른 포인트. 아무것도 안 하고 끝낸 판은 0이에요 */
  award(id, n, r, out) {
    let got = 0; const R = MASTER.RP;
    if (n === 'E') { if (r.progress >= R.failMin || r.score > 0 && r.progress == null) got += this.addRP(R.endless(r.score || 0) + (out.isBest ? 30 : 0), '무한 도전 기록'); return got; }
    if (r.onlyFirst) return out.first ? this.addRP(R.first[n] || 100, `STAGE ${n} 첫 클리어`) : 0;
    if (r.clear) {
      if (out.first) got += this.addRP(R.first[n] || 100, `STAGE ${n} 첫 클리어`);
      else if (!r.skipReplay) got += this.addRP(R.replay(n), '다시 클리어');
      if (out.isBest && out.prev) got += this.addRP(R.best(n), '최고 기록 갱신');
    } else if ((r.progress || 0) >= R.failMin && !r.noCount) got += this.addRP(R.fail(r.progress), '도전 진행');
    return got;
  }
};

/* ---------- 특별 수거품(하천) ---------- */
const RARE = {
  gold: { n: '황금 캔', img: 'a3-x-gold', glow: '#ffe066', t: '반짝반짝 빛나는 캔이에요. 진짜 금은 아니지만 꼭 주워야 할 쓰레기예요.', p: 0 },
  glass: { n: '희귀 유리병', img: 'trash-glass', glow: '#9ff3ff', t: '오래 떠다닌 유리병이에요. 깨지면 생물이 다칠 수 있어 조심히 주워요.', p: 0.35 },
  metal: { n: '오래된 금속 부품', img: 'a3-x-can', tint: 'grayscale(1) brightness(.85)', glow: '#d8dee6', t: '녹슨 금속 조각이에요. 물을 더럽히지 않게 꺼내서 재활용해요.', p: 0.3 },
  capsule: { n: '재활용 에너지 캡슐', img: 'a3-x-battery', glow: '#b6ff9a', t: '버려진 전지예요. 따로 모아야 땅과 물이 오염되지 않아요.', p: 0.2 },
  star: { n: '반짝 별 조각', img: null, glow: '#ffb3ff', t: '물결에 반짝이는 플라스틱 조각이에요. 작아도 물고기에게 위험해요.', p: 0.15 }
};

/* ---------- 생태 도감 (게임에 실제로 나오는 것만) ---------- */
const CODEX = {
  life: [
    { id: 'goral', n: '산양', img: 'a3-goral', where: '생명 구조대 · 생명의 길', t: '바위가 많은 험한 산에서 사는 멸종 위기 동물이에요. 발굽이 바위를 잘 붙잡아요.', care: '바위 숲에 들어가지 말고 멀리서 지켜봐요.' },
    { id: 'deer', n: '고라니', img: 'a3-deer2', where: '생명 구조대 · 생명의 길', t: '수컷도 뿔이 없고, 긴 송곳니가 있어요. 물가 풀숲을 좋아해요.', care: '찻길에 동물 통로를 만들어 주면 안전하게 건너요.' },
    { id: 'hare', n: '멧토끼', img: 'a3-hare', where: '생명 구조대', t: '귀가 길고 뒷다리가 튼튼해 아주 빨리 뛰어요.', care: '놀라지 않게 조용히 지나가요.' },
    { id: 'otter', n: '수달', img: 'a3-otter2', where: '생명의 길 · 나만의 DMZ', t: '물속에서 헤엄을 잘 치는 천연기념물이에요. 물고기가 많은 하천과 물가에서 살아요.', care: '하천에 쓰레기를 버리지 않아요.' },
    { id: 'boar', n: '멧돼지', img: 'a3-boar', where: '생명의 길', t: '코로 땅을 파서 먹이를 찾아요. 숲의 흙을 뒤섞어 줘요.', care: '마주치면 가까이 가지 말고 천천히 물러나요.' },
    { id: 'fish', n: '물고기', img: 'fish', where: '하천 대청소', t: '맑은 물에서 무리 지어 헤엄쳐요.', care: '물고기 곁에서는 천천히 움직여요.' },
    { id: 'frog', n: '개구리', img: 'frog', where: '하천 대청소', t: '물과 땅을 오가며 살아요. 피부로 숨을 쉬어서 물이 깨끗해야 해요.', care: '습지를 지켜 주세요.' },
    { id: 'dragonfly', n: '잠자리', img: 'dragonfly', where: '하천 대청소', t: '애벌레 때는 물속에서 살아요. 잠자리가 많으면 물가가 건강하다는 신호예요.', care: '물가 풀을 함부로 뽑지 않아요.' },
    { id: 'mallard', n: '청둥오리', img: 'mallard', where: '하천 대청소', t: '수컷 머리가 초록빛으로 반짝여요.', care: '먹이를 함부로 던지지 않아요.' },
    { id: 'mandarin', n: '원앙', img: 'mandarin', where: '하천 대청소', t: '수컷의 깃털이 알록달록한 천연기념물이에요.', care: '물가 나무를 지켜요. 나무 구멍에 둥지를 지어요.' },
    { id: 'kingfisher', n: '물총새', img: 'kingfisher', where: '하천 대청소', t: '물속으로 쏜살같이 뛰어들어 물고기를 잡아요.', care: '물고기가 사는 맑은 하천을 지켜요.' },
    { id: 'squirrel', n: '다람쥐', img: 'a3-squirrel', where: '숲을 지켜라', t: '등에 줄무늬가 있고, 도토리를 땅에 묻어 둬요.', care: '숲에서 불을 쓰지 않아요.' },
    { id: 'owl', n: '부엉이', img: 'a3-owl', where: '숲을 지켜라', t: '밤에 사냥하는 새예요. 귀처럼 보이는 깃털이 있어요.', care: '밤 숲을 시끄럽게 하지 않아요.' },
    { id: 'woodpecker', n: '딱따구리', img: 'a3-woodpecker', where: '숲을 지켜라', t: '부리로 나무를 두드려 벌레를 찾고 둥지를 만들어요.', care: '오래된 나무를 아껴요.' },
    { id: 'turtle', n: '남생이', img: 'a3-turtle', where: '나만의 DMZ', t: '우리나라 토종 거북이에요. 물가 모래에 알을 낳아요.', care: '거북이를 집으로 데려가지 않아요.' }
  ],
  nature: [
    { id: 'river', n: '하천', img: 'bg-river2', where: '하천 대청소', t: '물이 흐르는 길이에요. 많은 생물이 물을 마시고 살아가요.', care: '쓰레기를 줍고 버리지 않아요.' },
    { id: 'wetland', n: '습지(수초)', img: 'a3-cattail', where: '하천 대청소', t: '물풀이 자라는 축축한 땅이에요. 물을 깨끗하게 걸러 줘요.', care: '수초 사이로 함부로 들어가지 않아요.' },
    { id: 'forest', n: '숲', img: 'a3-pine', where: '숲을 지켜라', t: '나무가 맑은 공기를 만들고 동물의 집이 되어 줘요.', care: '위험을 발견하면 어른에게 알려요.' },
    { id: 'plants', n: '보호 식물', img: 'a3-r-flowers-p', where: '로봇 챌린지', t: '사람 발길에 쉽게 다치는 꽃과 풀이에요.', care: '정해진 길로만 다녀요.' },
    { id: 'overpass', n: '생태 육교', img: 'a3-overpass', where: '생명의 길', t: '찻길 위로 동물이 건너가는 다리예요.', care: '동물 통로 주변에서는 차를 천천히 몰아요.' },
    { id: 'bridge', n: '나무 다리', img: 'a3-bridge-wood', where: '생명의 길', t: '개울을 건너는 작은 다리예요.', care: '물길을 막지 않게 만들어요.' },
    { id: 'tunnel', n: '생태 터널', img: 'a3-tunnel', where: '생명의 길', t: '찻길 아래로 동물이 지나가는 굴이에요.', care: '터널 입구를 막지 않아요.' },
    { id: 'habitat', n: '연결된 서식지', img: 'a3-goal-flag', where: '생명의 길', t: '끊어진 숲과 물가가 길로 이어지면 동물이 짝과 먹이를 찾기 쉬워요.', care: '숲과 숲 사이를 이어 줘요.' }
  ],
  rare: Object.keys(RARE).map(k => ({ id: k, n: RARE[k].n, img: RARE[k].img, where: '하천 대청소', t: RARE[k].t, care: '쓰레기는 종류별로 나눠 버려요.', tint: RARE[k].tint, glow: RARE[k].glow }))
};
const Codex = {
  has(kind, id) { return !!((Store.data.codex || {})[kind + ':' + id]); },
  see(kind, id, where) {
    const d = Store.data, key = kind + ':' + id; if (!CODEX[kind] || !CODEX[kind].some(x => x.id === id)) return false;
    if (d.codex[key]) return false; d.codex[key] = { at: Date.now(), where: where || '' }; Store.save();
    const e = CODEX[kind].find(x => x.id === id); Notice.show(`📖 도감 등록: <b>${e.n}</b>`, 'codex'); Ach.ev('codex'); return true;
  },
  count(kind) { return CODEX[kind].filter(e => this.has(kind, e.id)).length; },
  total() { return ['life', 'nature', 'rare'].reduce((a, k) => a + CODEX[k].length, 0); },
  got() { return ['life', 'nature', 'rare'].reduce((a, k) => a + this.count(k), 0); }
};
/* 스티커(나만의 DMZ 보상)로 받은 동물도 도감에 올려요 */
const STICKER_CODEX = { fish: 'fish', frog: 'frog', mallard: 'mallard', mandarin: 'mandarin', kingfisher: 'kingfisher', dragonfly: 'dragonfly', 'a3-deer-w0': 'deer', 'a3-goral-w0': 'goral', 'a3-hare': 'hare', 'a3-squirrel': 'squirrel', 'a3-owl': 'owl', 'a3-woodpecker': 'woodpecker', 'a3-otter2': 'otter', 'a3-boar': 'boar', 'a3-turtle': 'turtle' };

/* ---------- 작은 알림(화면을 가리지 않아요 · 게임을 멈추지 않아요) ---------- */
const Notice = {
  q: [], busy: false, roundAch: [],
  show(html, cls = '') { this.q.push({ html, cls }); if (!this.busy) this.next(); },
  next() {
    const it = this.q.shift(); if (!it) { this.busy = false; return; } this.busy = true;
    let el = $('#notice'); if (!el) { el = document.createElement('div'); el.id = 'notice'; el.setAttribute('aria-live', 'polite'); document.body.appendChild(el); }
    const d = document.createElement('div'); d.className = 'ntc ' + it.cls; d.innerHTML = it.html; el.appendChild(d);
    setTimeout(() => { d.classList.add('out'); setTimeout(() => d.remove(), 350); this.next(); }, 1900);
  }
};

/* ---------- 업적 ---------- */
const ACH = [
  // 하천
  { id: 'r_first', g: 'river', n: '하천의 첫걸음', t: '하천 대청소 스테이지 클리어' },
  { id: 'r_combo20', g: 'river', n: '콤보의 달인', t: '한 판에서 20 COMBO' },
  { id: 'r_combo30', g: 'river', n: '하천의 수호자', t: '한 판에서 30 COMBO', hard: 1 },
  { id: 'r_perfect', g: 'river', n: '완벽한 정화', t: '물고기·수초를 한 번도 방해하지 않고 클리어' },
  { id: 'r_s5', g: 'river', n: '오염 정복자', t: '하천 STAGE 5 클리어', hard: 1 },
  { id: 'r_magnet', g: 'river', n: '마그넷 마스터', t: '에코 마그넷 한 번으로 쓰레기 6개 수거' },
  { id: 'r_rare', g: 'river', n: '보물 탐사대', t: '특별 수거품 3종류 발견' },
  // 생명 구조대
  { id: 's_first', g: 'rescue', n: '첫 구조 요청', t: '안전거리에서 구조 요청 성공' },
  { id: 's_detective', g: 'rescue', n: '숲속의 명탐정', t: 'AI 보조 없이 건강한 동물을 방해하지 않고 STAGE 2 이상 클리어' },
  { id: 's_night', g: 'rescue', n: '야간 탐험가', t: '야간 탐색 스테이지 클리어' },
  { id: 's_event', g: 'rescue', n: '긴급 구조 전문가', t: '긴급 구조 이벤트 성공', hard: 1 },
  { id: 's_endless', g: 'rescue', n: '생명 수호대장', t: '무한 구조에서 구조 요청 10번' },
  // 숲
  { id: 'f_first', g: 'fire', n: '첫 위험 신고', t: '위험 신호를 찾아 신고' },
  { id: 'f_nohit', g: 'fire', n: '회피의 달인', t: 'STAGE 3 이상을 한 번도 부딪히지 않고 클리어' },
  { id: 'f_dodge', g: 'fire', n: '퍼펙트 회피', t: 'PERFECT DODGE 5번 연속', hard: 1 },
  { id: 'f_clutch', g: 'fire', n: '위기 극복', t: '내구도 1칸 남기고 클리어' },
  { id: 'f_s5', g: 'fire', n: '숲의 수호자', t: '숲을 지켜라 STAGE 5 클리어', hard: 1 },
  // 챌린지
  { id: 'c_first', g: 'race', n: '첫 번째 완주', t: '레이스 결승선 통과' },
  { id: 'c_win', g: 'race', n: '첫 번째 우승', t: 'AI 레이스 1등' },
  { id: 'c_endless', g: 'race', n: '무한 질주의 달인', t: '무한 질주 1500m' },
  { id: 'c_near', g: 'race', n: '니어 미스 마스터', t: 'NEAR MISS 8 COMBO' },
  { id: 'c_allmove', g: 'race', n: '만능 로봇', t: '바퀴·다리·무한궤도로 모두 완주' },
  { id: 'c_clean', g: 'race', n: '완벽한 레이서', t: '보호 식물에 닿지 않고 AI 레이스 우승 (STAGE 4 이상)' },
  { id: 'c_gp', g: 'race', n: 'DMZ 그랑프리 챔피언', t: 'STAGE 5 AI 레이스 1등', hard: 1 },
  // 생명의 길
  { id: 'p_first', g: 'path', n: '첫 번째 생태 통로', t: '퍼즐 하나 완성' },
  { id: 'p_all', g: 'path', n: '생태 설계사', t: '동물 3마리 이상이 모두 안전하게 이동' },
  { id: 'p_min', g: 'path', n: '천재 설계사', t: '힌트 없이 기준보다 적은 조각으로 완성', hard: 1 },
  { id: 'p_s5', g: 'path', n: '퍼즐 마스터', t: '생명의 길 STAGE 5 클리어', hard: 1 },
  { id: 'p_maker', g: 'path', n: '창의적인 설계사', t: '직접 만든 퍼즐 검증 성공' },
  // 종합
  { id: 't_robot', g: 'all', n: '첫 번째 로봇', t: '로봇 만들기' },
  { id: 't_lab', g: 'all', n: '연구의 시작', t: '연구소에서 첫 업그레이드' },
  { id: 't_eng', g: 'all', n: '로봇 엔지니어', t: '업그레이드 6번' },
  { id: 't_life', g: 'all', n: '생명 탐험가', t: '생명 도감 8종 등록' },
  { id: 't_codex', g: 'all', n: '생태 도감 수집가', t: '도감 20개 등록' },
  { id: 't_restore', g: 'all', n: '자연 복원 전문가', t: '나만의 DMZ 다섯 곳 모두 활짝 회복' },
  { id: 't_five', g: 'all', n: '다섯 분야의 수호자', t: '다섯 게임 STAGE 1 클리어' },
  { id: 't_master', g: 'all', n: 'DMZ MASTER', t: '25개 스테이지 모두 클리어', hard: 1 },
  { id: 't_legend', g: 'all', n: 'LEGEND OF DMZ', t: 'DMZ MASTER + 어려운 업적 8개', hard: 1 }
];
const Ach = {
  has(id) { return !!(Store.data.ach || {})[id]; },
  give(id) {
    if (this.has(id) || !ACH.some(a => a.id === id)) return false; const a = ACH.find(x => x.id === id);
    Store.data.ach[id] = Date.now(); Store.save(); Notice.roundAch.push(a); Notice.show(`🏅 업적 달성: <b>${a.n}</b>`, 'ach');
    const R = { r_s5: 1, f_s5: 1, p_s5: 1, c_gp: 1, t_master: 1 }; Lab.addRP(R[id] ? 150 : a.hard ? 100 : 50, '업적 ' + a.n);
    setTimeout(() => this.scan(), 0); return true;
  },
  /* 게임이 알려 주는 사건 */
  ev(type, x = {}) {
    try {
      if (type === 'river') { if (x.combo >= 20) this.give('r_combo20'); if (x.combo >= 30) this.give('r_combo30'); if (x.clear) this.give('r_first'); if (x.clear && x.perfect) this.give('r_perfect'); if (x.clear && x.stage === 5) this.give('r_s5'); }
      if (type === 'magnet' && x.n >= 6) this.give('r_magnet');
      if (type === 'rare') { if (Codex.count('rare') >= 3) this.give('r_rare'); }
      if (type === 'rescue') { if (x.request) this.give('s_first'); if (x.clear && x.stage >= 2 && x.stage !== 'E' && !x.ai && !x.disturb) this.give('s_detective'); if (x.clear && x.night) this.give('s_night'); if (x.event) this.give('s_event'); if (x.endless >= 10) this.give('s_endless'); }
      if (type === 'fire') { if (x.report) this.give('f_first'); if (x.clear && x.stage >= 3 && x.stage !== 'E' && !x.hits) this.give('f_nohit'); if (x.dodgeRun >= 5) this.give('f_dodge'); if (x.clear && x.hp === 1) this.give('f_clutch'); if (x.clear && x.stage === 5) this.give('f_s5'); }
      if (type === 'race') { if (x.finish) this.give('c_first'); if (x.rank === 1) this.give('c_win'); if (x.dist >= 1500) this.give('c_endless'); if (x.near >= 8) this.give('c_near'); if (x.rank === 1 && x.stage >= 4 && !x.plants) this.give('c_clean'); if (x.rank === 1 && x.stage === 5) this.give('c_gp');
        const rb = Store.data.raceBest || {}; if (['wheel', 'legs', 'track'].every(m => Object.keys(rb).some(k => k === m || k.startsWith(m + ':')))) this.give('c_allmove'); }
      if (type === 'path') { if (x.solved) this.give('p_first'); if (x.solved && x.animals >= 3) this.give('p_all'); if (x.solved && x.under && !x.hint) this.give('p_min'); if (x.clear && x.stage === 5) this.give('p_s5'); if (x.maker) this.give('p_maker'); }
      if (type === 'robot') this.give('t_robot');
      this.scan();
    } catch (e) { console.error(e); }
  },
  /* 저장 데이터를 보고 종합 업적 확인(언제 불러도 안전해요) */
  scan() {
    const d = Store.data; if (!d.ach) return;
    if (d.robot) this.give('t_robot');
    const ups = Object.keys(MASTER.UP).reduce((a, k) => a + Lab.lv(k), 0);
    if (ups >= 1) this.give('t_lab'); if (ups >= 6) this.give('t_eng');
    if (Codex.count('life') >= 8) this.give('t_life'); if (Codex.got() >= 20) this.give('t_codex');
    if (['river', 'rescue', 'fire', 'race', 'path'].every(id => (d.restore[id] || 0) >= 2)) this.give('t_restore');
    if (['river', 'rescue', 'fire', 'race', 'path'].every(id => Kit.cleared(id, 1))) this.give('t_five');
    if (['river', 'rescue', 'fire', 'race', 'path'].every(id => [1, 2, 3, 4, 5].every(n => Kit.cleared(id, n)))) this.give('t_master');
    if (this.has('t_master') && ACH.filter(a => a.hard && a.id !== 't_master' && a.id !== 't_legend' && this.has(a.id)).length >= 8) this.give('t_legend');
  },
  count() { return ACH.filter(a => this.has(a.id)).length; }
};

/* ---------- 판 시작·끝: 이번 판의 포인트와 업적을 모아 결과 창에 한 번에 ---------- */
const Round = {
  begin() { Lab.round = []; Notice.roundAch = []; },
  html() {
    const rp = Lab.round.reduce((a, x) => a + x.n, 0), A = Notice.roundAch;
    if (!rp && !A.length) return '';
    return `<div class="round-sum">${rp ? `<span class="rs-rp">🔬 연구 포인트 <b>+${rp}</b><small>${Lab.round.map(x => x.why).filter((v, i, a) => a.indexOf(v) === i).slice(0, 3).join(' · ')}</small></span>` : ''}${A.map(a => `<span class="rs-ach">🏅 ${a.n}</span>`).join('')}</div>`;
  }
};

/* ---------- 화면: 로봇 연구소 ---------- */
Screens.add('lab', {
  enter(app, sc) {
    const r = Store.data.robot; if (!r) { Screens.go('garage', { fresh: true }); return; }
    const draw = (flash) => {
      const d = Store.data, on = Lab.on(), classLock = Store.data.settings.labClass === false && !Kit.free();
      app.innerHTML = `<div class="bgimg" style="background-image:url(${Assets.url('bg-garage')})"></div>
        <header class="topbar"><button class="iconbtn" data-k="map" aria-label="임무 지도">🗺️</button><div class="tb-title">🔬 로봇 연구소 <small class="tb-sub">업그레이드는 선택이에요. 안 해도 모든 스테이지를 깰 수 있어요</small></div><div class="tb-right"><span class="rp-chip">🔬 <b>${d.rp | 0}</b> RP</span></div></header>
        <div class="lab">
          <div class="lab-robot ${flash ? 'flash' : ''}"><canvas width="460" height="460"></canvas><b>${esc(r.name)}</b><small>업그레이드 ${Object.keys(MASTER.UP).reduce((a, k) => a + Lab.lv(k), 0)} / 15</small>
            ${!on ? '<p class="lab-off">선생님 설정으로 업그레이드 효과가 꺼져 있어요(기본 성능으로 플레이)</p>' : ''}</div>
          <div class="lab-list">${Object.entries(MASTER.UP).map(([k, U]) => { const l = Lab.lv(k), c = Lab.cost(k), can = !classLock && c && (d.rp | 0) >= c;
            return `<div class="lab-it"><span class="li-ic">${U.ic}</span><div class="li-main"><b>${U.n} <i>LV.${l} / 3</i></b><span class="li-bar">${[1, 2, 3].map(i => `<i class="${i <= l ? 'on' : ''}"></i>`).join('')}</span>
              <small>${U.t}: <b>${U.fmt(U.vals[l])}</b>${l < 3 ? ` → <b class="nx">${U.fmt(U.vals[l + 1])}</b>` : ' (최대)'}</small><small class="li-g">적용: ${U.games.map(g => GAME_IC[g] + ' ' + GAME_NAME[g]).join(' · ')}</small></div>
              <button class="btn ${can ? 'primary' : ''}" data-up="${k}" ${can ? '' : 'disabled'}>${l >= 3 ? 'MAX' : `🔬 ${c}`}</button></div>`; }).join('')}
            ${classLock ? '<p class="lab-off">수업 모드에서는 선생님이 연구소를 쉬게 했어요. 포인트는 계속 모여요.</p>' : ''}
            <p class="lab-note">연구 포인트는 스테이지 첫 클리어(100~500) · 다시 클리어 · 최고 기록 · 업적 · 특별 수거품으로 모여요. 실패해도 진행한 만큼 조금 받아요.</p></div>
        </div>`;
      RobotArt.draw($('.lab-robot canvas', app).getContext('2d'), r);
    };
    draw(false);
    sc.on(app, 'click', e => {
      const t = e.target.closest('[data-k],[data-up]'); if (!t) return;
      if (t.dataset.up) { if (Lab.buy(t.dataset.up)) { SFX.play('power-up'); draw(true); toast(`${MASTER.UP[t.dataset.up].ic} ${MASTER.UP[t.dataset.up].n} LV.${Lab.lv(t.dataset.up)}!`); } else SFX.play('miss'); return; }
      SFX.play('click'); if (t.dataset.k === 'map') Screens.go('map');
    });
  }
});

/* ---------- 화면: 생태 도감 ---------- */
Screens.add('codex', {
  enter(app, sc, p) {
    let tab = p.tab || 'life';
    const draw = () => {
      const L = CODEX[tab];
      app.innerHTML = `<div class="bgimg" style="background-image:url(${Assets.url('bg-after')})"></div>
        <header class="topbar"><button class="iconbtn" data-k="map" aria-label="임무 지도">🗺️</button><div class="tb-title">📖 생태 도감 <small class="tb-sub">${Codex.got()} / ${Codex.total()} 발견</small></div><div class="tb-right"></div></header>
        <div class="codex"><div class="cx-tabs">${[['life', '🦌 생명'], ['nature', '🌿 자연'], ['rare', '✨ 특별 수거품']].map(([k, n]) => `<button class="btn ${k === tab ? 'primary' : ''}" data-tab="${k}">${n} ${Codex.count(k)}/${CODEX[k].length}</button>`).join('')}</div>
        <div class="cx-grid">${L.map(e => { const h = Codex.has(tab, e.id), rec = h ? Store.data.codex[tab + ':' + e.id] : null;
          return `<button class="cx-card ${h ? 'on' : 'off'}" data-cx="${e.id}">${e.img ? `<img src="${Assets.url(e.img)}" alt="" style="${h ? (e.tint ? 'filter:' + e.tint : '') : 'filter:brightness(0) opacity(.35)'}">` : `<span class="cx-star">${h ? '✦' : '?'}</span>`}<b>${h ? e.n : '???'}</b>${h ? `<small>${new Date(rec.at).toLocaleDateString('ko-KR')}</small>` : '<small>아직 못 만났어요</small>'}</button>`; }).join('')}</div>
        <p class="cx-note">게임 속에서 생명을 지키는 행동을 하면 저절로 등록돼요. 퀴즈는 없어요.</p></div>`;
    };
    draw();
    sc.on(app, 'click', e => {
      const t = e.target.closest('[data-k],[data-tab],[data-cx]'); if (!t) return; SFX.play('click');
      if (t.dataset.k === 'map') Screens.go('map');
      if (t.dataset.tab) { tab = t.dataset.tab; draw(); }
      if (t.dataset.cx) { const E = CODEX[tab].find(x => x.id === t.dataset.cx), h = Codex.has(tab, E.id), rec = h && Store.data.codex[tab + ':' + E.id];
        overlay(h ? `<div class="cx-detail">${E.img ? `<img src="${Assets.url(E.img)}" alt="" style="${E.tint ? 'filter:' + E.tint : ''}">` : '<span class="cx-star big">✦</span>'}<h2>${E.n}</h2><p>${E.t}</p><p class="cx-care">💚 ${E.care}</p><p class="cx-where">📍 ${E.where}${rec.where ? ' · 처음 발견: ' + esc(rec.where) : ''} · ${new Date(rec.at).toLocaleString('ko-KR')}</p><div class="btns"><button class="btn primary" data-focus onclick="closeOverlay()">닫기</button></div></div>`
          : `<div class="cx-detail"><span class="cx-star big">?</span><h2>아직 발견하지 못했어요</h2><p>📍 힌트: ${E.where}</p><div class="btns"><button class="btn primary" data-focus onclick="closeOverlay()">닫기</button></div></div>`, 'small'); }
    });
  }
});

/* ---------- 화면: 업적 ---------- */
Screens.add('ach', {
  enter(app, sc) {
    const groups = ['river', 'rescue', 'fire', 'race', 'path', 'all'];
    app.innerHTML = `<div class="bgimg" style="background-image:url(${Assets.url('bg-map')})"></div>
      <header class="topbar"><button class="iconbtn" data-k="map" aria-label="임무 지도">🗺️</button><div class="tb-title">🏅 업적 <small class="tb-sub">${Ach.count()} / ${ACH.length}</small></div><div class="tb-right"></div></header>
      <div class="achs">${groups.map(gk => `<section><h3>${gk === 'all' ? '🌏 종합' : GAME_IC[gk] + ' ' + GAME_NAME[gk]}</h3><div class="ach-grid">${ACH.filter(a => a.g === gk).map(a => { const h = Ach.has(a.id);
        return `<div class="ach ${h ? 'on' : ''} ${a.hard ? 'hard' : ''}"><span>${h ? '🏅' : '🔒'}</span><b>${a.n}</b><small>${a.t}</small>${h ? `<em>${new Date(Store.data.ach[a.id]).toLocaleDateString('ko-KR')}</em>` : ''}</div>`; }).join('')}</div></section>`).join('')}</div>`;
    sc.on(app, 'click', e => { const t = e.target.closest('[data-k]'); if (!t) return; SFX.play('click'); if (t.dataset.k === 'map') Screens.go('map'); });
  }
});

/* ---------- 기록 내보내기·불러오기(저장이 막힌 기기 · 다른 기기로 옮길 때) ---------- */
const SaveCode = {
  out() { try { return btoa(unescape(encodeURIComponent(JSON.stringify(Store.data)))); } catch (e) { return ''; } },
  in(code) { try { const o = JSON.parse(decodeURIComponent(escape(atob(code.trim())))); if (!o || typeof o !== 'object' || !('stages' in o || 'robot' in o)) return false; const keep = Store.data.settings; Store.data = Object.assign(DEFAULT_SAVE(), o); Store.data.settings = Object.assign(keep, o.settings || {}); Store.normalize(); Store.save(); return true; } catch (e) { return false; } }
};
