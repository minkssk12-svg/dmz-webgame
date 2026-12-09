/* 로봇 부품 목록과 조립 그림 — 조립실과 게임 속 로봇이 같은 함수로 그려져요 */
'use strict';

const PARTS = {
  body: [
    { id: 'capsule', img: 'body-capsule', n: '둥근 몸체', t: '통통하고 튼튼해요' },
    { id: 'square', img: 'body-square', n: '사각 몸체', t: '든든하고 넓어요' },
    { id: 'dome', img: 'body-dome', n: '탐험 몸체', t: '가볍고 잘 보여요' }
  ],
  head: [
    { id: 'smile', img: 'head-smile', n: '스마일 머리', t: '표정이 보여요' },
    { id: 'jar', img: 'head-jar', n: '새싹 유리 머리', t: '자연을 좋아해요' },
    { id: 'scout', img: 'head-scout', n: '탐험 카메라 머리', t: '멀리 내다봐요' }
  ],
  move: [
    { id: 'wheel', img: 'move-wheel', n: '바퀴', t: '쌩쌩 빨라요' },
    { id: 'legs', img: 'move-legs', n: '다리', t: '울퉁불퉁 길도 척척' },
    { id: 'track', img: 'move-track', n: '무한궤도', t: '물살에도 끄떡없어요' }
  ],
  tool: [
    { id: 'claw', img: 'tool-claw', n: '집게', t: '쓰레기를 멀리서도 꽉!' },
    { id: 'camera', img: 'tool-camera', n: '카메라', t: '숨은 쓰레기를 찾아요' },
    { id: 'thermal', img: 'tool-thermal', n: '탐지기', t: '가까운 쓰레기를 알려 줘요' }
  ]
};
/* 자유 조립 색: 스킨 색과 이름을 맞췄어요. 외장(흰 판)만 물들여요 */
const COLORS = [
  { id: '', n: '하양' }, { id: '#4fb2f0', n: '하늘' }, { id: '#45cf9c', n: '민트' }, { id: '#ffc928', n: '노랑' },
  { id: '#ff8a3d', n: '주황' }, { id: '#ff82b8', n: '분홍' }, { id: '#a77cf5', n: '보라' }
];
/* 특별 색(ALPHA 4): 게임마다 STAGE 3·5 보상으로 열려요. 처음부터 열린 7색과 함께 골라요 */
const SPECIAL_COLORS = [
  { id: '#e0b23a', n: '황금빛', hint: '하천 대청소 STAGE 3' }, { id: '#1bb5a6', n: '청록', hint: '생명 구조대 STAGE 3' }, { id: '#ff6a4d', n: '노을', hint: '숲을 지켜라 STAGE 3' },
  { id: '#b8c4cf', n: '은빛', hint: '로봇 챌린지 STAGE 3' }, { id: '#9be15d', n: '연두', hint: '생명의 길 STAGE 3' },
  { id: '#7b5cff', n: '전설 은하', hint: '로봇 챌린지 STAGE 5', legend: 1 }, { id: '#ff3d7f', n: '전설 꽃잎', hint: '생명의 길 STAGE 5', legend: 1 }
];
/* 완성형 로봇 스킨 14종 (선생님이 주신 그림). 모습만 바뀌고 성능은 학생이 따로 골라요 */
const SKINS = [
  { id: 'sky', n: '하늘 로봇', g: 'color', unlock: null }, { id: 'mint', n: '민트 로봇', g: 'color', unlock: null },
  { id: 'yellow', n: '노랑 로봇', g: 'color', unlock: null }, { id: 'orange', n: '주황 로봇', g: 'color', unlock: null },
  { id: 'pink', n: '분홍 로봇', g: 'color', unlock: null }, { id: 'purple', n: '보라 로봇', g: 'color', unlock: null },
  { id: 'red-rescue', n: '레드 구조형', g: 'color', unlock: 'stage', hint: '생명 구조대 STAGE 5 클리어' },
  { id: 'dark-neon', n: '다크 네온형', g: 'color', unlock: 'stage', hint: '하천 대청소 STAGE 5 클리어' },
  { id: 'aqua-cleaner', n: '아쿠아 클리너', g: 'theme', d: '하천 정화 로봇', unlock: 'stage', hint: '하천 대청소 STAGE 4 클리어', move: 'track', tool: 'claw' },
  { id: 'forest-rescue', n: '포레스트 레스큐', g: 'theme', d: '생명 구조 로봇', unlock: 'stage', hint: '생명 구조대 STAGE 4 클리어', move: 'legs', tool: 'thermal' },
  { id: 'safety-guardian', n: '세이프티 가디언', g: 'theme', d: '위험 감시 로봇', unlock: 'stage', hint: '숲을 지켜라 STAGE 4 클리어', move: 'legs', tool: 'thermal' },
  { id: 'eco-scientist', n: '에코 사이언티스트', g: 'theme', d: '생태 연구 로봇', unlock: 'stage', hint: '숲을 지켜라 STAGE 5 클리어', move: 'wheel', tool: 'camera' },
  { id: 'night-ranger', n: '나이트 레인저', g: 'theme', d: '야간 탐험 로봇', unlock: 'stage', hint: '로봇 챌린지 STAGE 4 클리어', move: 'track', tool: 'camera' },
  { id: 'flower-guardian', n: '플라워 가디언', g: 'theme', d: '자연 복원 로봇', unlock: 'stage', hint: '생명의 길 STAGE 4 클리어', move: 'legs', tool: 'claw' }
];
/* 테마 로봇은 모습이 정해져 있어서, 부품 이름 대신 '성능'과 '능력'으로 골라요 (바퀴를 골랐는데 다리로 보이는 일이 없게) */
const PERF = { wheel: { n: '쌩쌩형', ic: '🏎️', t: '가장 빨라요 · 물살에 잘 밀려요' }, legs: { n: '척척형', ic: '🦿', t: '바위 위도 그대로 · 조금 느려요' }, track: { n: '든든형', ic: '🛡️', t: '물살에도 끄떡없어요' } };
const ABIL = { claw: { n: '멀리 집기', ic: '🦾', t: '쓰레기를 멀리서도 집어요' }, camera: { n: '숨은 쓰레기 찾기', ic: '📷', t: '물속 쓰레기가 잘 보여요' }, thermal: { n: '쓰레기 레이더', ic: '📡', t: '가까운 쓰레기 방향을 알려 줘요' } };
const skinOf = id => SKINS.find(s => s.id === id) || null;
const isSkin = r => !!(r && r.mode === 'skin' && skinOf(r.skin));
const NAME_IDEAS = ['초록이', '반짝봇', '물결이', '새싹봇', '튼튼이', '두루봇', '맑음이', '씽씽이'];
const partOf = (slot, id) => PARTS[slot].find(p => p.id === id) || null;

const RobotArt = {
  S: 460,   // 조립 그림 한 변 (바닥 기준점: 가운데 아래)
  SC: { body: 0.66, head: { smile: 0.62, jar: 0.55, scout: 0.6 }, move: 0.62, tool: 0.6 },
  OV: { wheel: 0.45, legs: 0.55, track: 0.42 },        // 몸체가 이동 장치 위로 겹치는 정도
  HO: { capsule: 0.18, square: 0.14, dome: 0.2 },      // 머리가 몸체 위로 겹치는 정도
  cache: new Map(),
  dims(key, sc) { const im = IMG[key]; const w = im ? im.naturalWidth : 300, h = im ? im.naturalHeight : 200; return { w: w * sc, h: h * sc }; },
  /* 각 부품의 자리(460 그림 기준). 아직 안 단 부품은 기본 부품 크기로 '빈 자리'를 계산해요 */
  layout(r) {
    r = r || {}; const S = this.S, gx = S / 2, gy = S - 18;
    const mv = r.move || 'wheel', bd = r.body || 'capsule', hd = r.head || 'smile', tl = r.tool || 'claw';
    const m = this.dims('move-' + mv, this.SC.move), b = this.dims('body-' + bd, this.SC.body), h = this.dims('head-' + hd, this.SC.head[hd]), t = this.dims('tool-' + tl, this.SC.tool);
    const my = gy - m.h, by = my + m.h * this.OV[mv] - b.h, hy = by + b.h * this.HO[bd] - h.h;
    return {
      move: { x: gx - m.w / 2, y: my, w: m.w, h: m.h, img: 'move-' + mv, has: !!r.move },
      body: { x: gx - b.w / 2, y: by, w: b.w, h: b.h, img: 'body-' + bd, has: !!r.body },
      tool: { x: gx + b.w / 2 - t.w * 0.35, y: by + b.h * 0.35, w: t.w, h: t.h, img: 'tool-' + tl, has: !!r.tool },
      head: { x: gx - h.w / 2, y: hy, w: h.w, h: h.h, img: 'head-' + hd, has: !!r.head },
      ground: { x: gx, y: gy }
    };
  },
  /* 색칠: 마스크(흰 외장)에만 색을 곱해요 → 눈·렌즈·새싹 무늬·외곽선·음영은 그대로 */
  tint(key, color) {
    const ck = key + '|' + color; if (this.cache.has(ck)) return this.cache.get(ck);
    const im = IMG[key]; if (!im) return null;
    const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; const g = c.getContext('2d');
    g.drawImage(im, 0, 0);
    const mk = IMG['mask-' + key];
    if (color && mk) {
      const m = document.createElement('canvas'); m.width = c.width; m.height = c.height; const mg = m.getContext('2d');
      mg.drawImage(mk, 0, 0, c.width, c.height); mg.globalCompositeOperation = 'source-in'; mg.fillStyle = color; mg.fillRect(0, 0, c.width, c.height);
      g.globalCompositeOperation = 'multiply'; g.drawImage(m, 0, 0); g.globalCompositeOperation = 'destination-in'; g.drawImage(im, 0, 0);
    }
    this.cache.set(ck, c); return c;
  },
  /* 화면에 넣을 부품 그림(캔버스). 파일로 열어도(file://) 색칠이 보이도록 이미지 주소 대신 캔버스를 써요 */
  partEl(key, color) {
    const src = this.tint(key, color);
    const c = document.createElement('canvas'); if (!src) return c; c.width = src.naturalWidth || src.width; c.height = src.naturalHeight || src.height;
    c.getContext('2d').drawImage(src, 0, 0); return c;
  },
  partURL(key, color) { const c = this.tint(key, color); try { return c ? c.toDataURL() : Assets.url(key); } catch (e) { return Assets.url(key); } },
  /* 완성 로봇 한 장 (게임용). opts.pose: 다리 걸음 등 살짝 움직임 */
  canvas(r, opts = {}) {
    const key = JSON.stringify([r.mode || 'free', r.skin || '', r.body, r.head, r.move, r.tool, r.color, opts.frame || 0]);
    if (this.cache.has(key)) return this.cache.get(key);
    const S = this.S, c = document.createElement('canvas'); c.width = S; c.height = S; const g = c.getContext('2d');
    this.draw(g, r, opts); this.cache.set(key, c); return c;
  },
  draw(g, r, opts = {}) {
    if (isSkin(r)) return this.drawSkin(g, r, opts);
    const L = this.layout(r), f = opts.frame || 0;
    const put = (p, img, dy = 0, flip = false) => { if (!img) return; g.save(); if (flip) { g.translate(p.x + p.w, p.y + dy); g.scale(-1, 1); g.drawImage(img, 0, 0, p.w, p.h); } else g.drawImage(img, p.x, p.y + dy, p.w, p.h); g.restore(); };
    if (!opts.noShadow) { g.fillStyle = 'rgba(0,0,0,.22)'; g.beginPath(); g.ellipse(L.ground.x, L.ground.y - 2, L.move.w * 0.46, 12, 0, 0, Math.PI * 2); g.fill(); }
    if (r.move) { const dy = r.move === 'legs' ? (f % 2 ? -3 : 0) : 0; put(L.move, this.tint(L.move.img, r.color), dy); }
    const bob = r.move === 'legs' ? (f % 2 ? -4 : 0) : r.move === 'track' ? (f % 2 ? 1 : 0) : 0;
    if (r.body) put(L.body, this.tint(L.body.img, r.color), bob);
    if (r.tool) put(L.tool, this.tint(L.tool.img, r.color), bob);
    if (r.head) put(L.head, this.tint(L.head.img, r.color), bob);
  },
  /* 완성형 스킨: 512 그림(발이 아래에서 16px 위)을 460 캔버스의 같은 바닥선에 맞춰 그려요. 비율은 그대로 */
  SKIN_SIZE: 400,
  bbox(key) { this._bb = this._bb || {}; if (this._bb[key]) return this._bb[key]; const im = IMG[key]; const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; const x = c.getContext('2d'); x.drawImage(im, 0, 0);
    const d = x.getImageData(0, 0, c.width, c.height).data; let x0 = c.width, y0 = c.height, x1 = 0, y1 = 0; for (let y = 0; y < c.height; y += 2) for (let i = 0; i < c.width; i += 2) if (d[(y * c.width + i) * 4 + 3] > 40) { if (i < x0) x0 = i; if (i > x1) x1 = i; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    return (this._bb[key] = x1 > x0 ? { x: x0, y: y0, w: x1 - x0 + 2, h: y1 - y0 + 2 } : { x: 0, y: 0, w: c.width, h: c.height }); },
  /* ALPHA 5.1 스킨 합성: 스킨마다 [몸통 아랫면 y(다리 사이 빈틈 위), 발 왼쪽 x, 발 오른쪽 x] (512 그림 기준 · tools/skins로 원본 시트에서 계산)
     바퀴·무한궤도를 고르면: 이동 장치를 먼저(뒤에) 그리고 → 다리 부분만 지운 스킨을 위에 그려요(몸통이 바퀴 위를 자연스럽게 덮어요). 다리는 원본 그대로. */
  SKIN_META: { 'sky': [454, 155, 357], 'mint': [454, 156, 356], 'yellow': [454, 156, 356], 'orange': [453, 155, 356], 'pink': [455, 155, 358], 'purple': [455, 156, 356], 'red-rescue': [459, 157, 355], 'dark-neon': [454, 155, 356], 'aqua-cleaner': [416, 161, 353], 'forest-rescue': [419, 157, 355], 'safety-guardian': [421, 160, 352], 'eco-scientist': [429, 158, 355], 'night-ranger': [421, 158, 355], 'flower-guardian': [421, 155, 358] },
  trimmed(id) {   // 발 범위 안의 다리만 지운 스킨(한 번 만들어 재사용) · 옆 장비는 그대로
    this._trim = this._trim || {}; if (this._trim[id]) return this._trim[id];
    const im = IMG['skin-' + id], M = this.SKIN_META[id]; if (!im || !M) return null;
    const c = document.createElement('canvas'); c.width = 512; c.height = 512; const x = c.getContext('2d');
    x.drawImage(im, 0, 0, 512, 512); x.clearRect(M[1] - 6, M[0] + 3, M[2] - M[1] + 12, 512 - M[0]);
    return (this._trim[id] = c);
  },
  fallbackURL() { if (this._fb) return this._fb; try { const c = document.createElement('canvas'); c.width = c.height = this.S; this.draw(c.getContext('2d'), { mode: 'free', body: 'capsule', head: 'smile', move: 'wheel', tool: 'claw', color: '' }); this._fb = c.toDataURL(); } catch (e) { this._fb = ''; } return this._fb; },
  skinOK(id) { const im = IMG['skin-' + id]; return !!(im && im.complete !== false && (im.naturalWidth || im.width)); },
  drawSkin(g, r, opts = {}) {
    const S = this.S, gy = S - 18, k = this.SKIN_SIZE / 512, f = opts.frame || 0;
    if (!this.skinOK(r.skin)) {   // 그림이 없거나 못 읽으면 기본 로봇으로 대신 그려요(빈칸·깨짐 방지)
      return this.draw(g, { mode: 'free', body: 'capsule', head: 'smile', move: r.move || (skinOf(r.skin) || {}).move || 'wheel', tool: r.tool || 'claw', color: r.color || '' }, opts);
    }
    const im = IMG['skin-' + r.skin];
    if (!opts.noShadow) { g.fillStyle = 'rgba(0,0,0,.22)'; g.beginPath(); g.ellipse(S / 2, gy - 2, 120, 12, 0, 0, Math.PI * 2); g.fill(); }   // 바닥 그림자는 회전·흔들림 없이 수평으로
    const bob = f % 2 ? -5 : 0, x0 = (S - this.SKIN_SIZE) / 2, y0 = gy - 496 * k;   // 512 그림의 발 기준선 y=496 → 캔버스 바닥선
    const mv = r.move || (skinOf(r.skin) || {}).move, part = mv && mv !== 'legs' && IMG['move-' + mv], M = this.SKIN_META[r.skin], trim = part && M && this.trimmed(r.skin);
    if (!trim) { g.drawImage(im, x0, y0 + bob, this.SKIN_SIZE, this.SKIN_SIZE); return; }
    const bb = this.bbox('move-' + mv), lift = Math.max(0, 44 - (496 - M[0]) * k), legH = (496 - M[0]) * k + lift, fw = (M[2] - M[1]) * k;   // 다리가 짧은 스킨은 몸통을 조금 올려 바퀴가 보이게
    let pw = fw * (mv === 'track' ? 1.05 : 1.0), ph = pw * bb.h / bb.w; if (ph < legH + 14) { ph = legH + 14; pw = ph * bb.w / bb.h; }
    const fb = f % 2 && mv === 'track' ? 1 : 0, cx = x0 + ((M[1] + M[2]) / 2) * k;
    g.drawImage(part, bb.x, bb.y, bb.w, bb.h, cx - pw / 2, gy - ph + fb, pw, ph);          // 이동 장치(뒤)
    g.drawImage(trim, x0, y0 - lift + (bob ? -2 : 0), this.SKIN_SIZE, this.SKIN_SIZE);            // 다리를 지운 스킨(앞)
  }
};
