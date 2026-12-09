/* DMZ 탐험대 RE:BUILD — 공통 도구: 그림 불러오기 · 저장 · 소리 · 입력 · 화면 전환 */
'use strict';

/* ---------- 작은 도우미 ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const rand = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const now = () => performance.now() / 1000;

/* ---------- 그림 목록 (모두 이 폴더 안의 파일 · 인터넷에서 불러오지 않아요) ---------- */
const ASSET_FILES = {
  'bg-garage': 'assets/bg/garage.webp',
  'bg-map': 'assets/bg/dmz-map.webp',
  'bg-title': 'assets/bg/dmz-ending.webp',
  'bg-after': 'assets/bg/dmz-restoration-after.webp',
  'body-capsule': 'assets/robots/parts/body-capsule.webp',
  'body-square': 'assets/robots/parts/body-square.webp',
  'body-dome': 'assets/robots/parts/body-dome.webp',
  'head-smile': 'assets/robots/parts/head-smile.webp',
  'head-jar': 'assets/robots/parts/head-jar.webp',
  'head-scout': 'assets/robots/parts/head-scout.webp',
  'move-wheel': 'assets/robots/parts/move-wheel.webp',
  'move-legs': 'assets/robots/parts/move-legs.webp',
  'move-track': 'assets/robots/parts/move-track.webp',
  'tool-claw': 'assets/robots/parts/tool-claw.webp',
  'tool-camera': 'assets/robots/parts/tool-camera.webp',
  'tool-thermal': 'assets/robots/parts/tool-thermal.webp',
  'trash-bottle': 'assets/props/bottle.webp',
  'trash-can': 'assets/props/can.webp',
  'trash-glass': 'assets/props/glass-bottle.webp',
  'trash-bag': 'assets/props/plastic-bag.webp',
  'fish': 'assets/animals/fish.webp',
  'frog': 'assets/animals/frog.webp',
  'mallard': 'assets/animals/mallard.webp',
  'mandarin': 'assets/animals/mandarin-duck.webp',
  'kingfisher': 'assets/animals/kingfisher.webp',
  'dragonfly': 'assets/animals/dragonfly.webp',
  'guide': 'assets/characters/guide.png',
  'skin-sky': 'assets/robots/skins/sky.webp',
  'skin-mint': 'assets/robots/skins/mint.webp',
  'skin-yellow': 'assets/robots/skins/yellow.webp',
  'skin-orange': 'assets/robots/skins/orange.webp',
  'skin-pink': 'assets/robots/skins/pink.webp',
  'skin-purple': 'assets/robots/skins/purple.webp',
  'skin-red-rescue': 'assets/robots/skins/red-rescue.webp',
  'skin-dark-neon': 'assets/robots/skins/dark-neon.webp',
  'skin-aqua-cleaner': 'assets/robots/skins/aqua-cleaner.webp',
  'skin-forest-rescue': 'assets/robots/skins/forest-rescue.webp',
  'skin-safety-guardian': 'assets/robots/skins/safety-guardian.webp',
  'skin-eco-scientist': 'assets/robots/skins/eco-scientist.webp',
  'skin-night-ranger': 'assets/robots/skins/night-ranger.webp',
  'skin-flower-guardian': 'assets/robots/skins/flower-guardian.webp',
  'mask-body-capsule': 'assets/robots/masks/body-capsule.webp',
  'mask-body-square': 'assets/robots/masks/body-square.webp',
  'mask-body-dome': 'assets/robots/masks/body-dome.webp',
  'mask-head-smile': 'assets/robots/masks/head-smile.webp',
  'mask-head-jar': 'assets/robots/masks/head-jar.webp',
  'mask-head-scout': 'assets/robots/masks/head-scout.webp',
  'mask-move-wheel': 'assets/robots/masks/move-wheel.webp',
  'mask-move-legs': 'assets/robots/masks/move-legs.webp',
  'mask-move-track': 'assets/robots/masks/move-track.webp',
  'mask-tool-claw': 'assets/robots/masks/tool-claw.webp',
  'mask-tool-camera': 'assets/robots/masks/tool-camera.webp',
  'mask-tool-thermal': 'assets/robots/masks/tool-thermal.webp'
};
const IMG = {};
const Assets = {
  ready: false, failed: [],
  load(onProgress) {
    const keys = Object.keys(ASSET_FILES); let done = 0;
    return Promise.all(keys.map(k => new Promise(res => {
      const im = new Image();
      im.onload = () => { IMG[k] = im; done++; onProgress && onProgress(done / keys.length); res(); };
      im.onerror = () => { this.failed.push(k); done++; onProgress && onProgress(done / keys.length); res(); };
      im.src = ASSET_FILES[k];
    }))).then(() => { this.ready = true; });
  },
  url(k) { if (k.startsWith('skin-') && this.ready && !this.ok(k) && typeof RobotArt !== 'undefined') return RobotArt.fallbackURL(); return ASSET_FILES[k]; },   // 스킨 그림을 못 읽으면 기본 로봇 그림으로
  ok(k) { return !!(IMG[k] && IMG[k].naturalWidth); }
};

/* ---------- 저장 (이 기기 브라우저) ---------- */
const SAVE_KEY = 'dmz-rebuild-v1';
const DEFAULT_SAVE = () => ({
  v: 1, robot: null,                    // { body, head, move, tool, color, name }
  done: {},                             // { river: true }
  best: {},                             // { river: { score, combo, trash } }
  restore: { river: 0, rescue: 0, fire: 0, race: 0, path: 0, stickers: [] },  // 미션별 0 아직 · 1 조금 회복 · 2 활짝 회복(가장 좋았던 상태만 남겨요)
  rewards: [],                          // 얻은 동물 스티커 id
  settings: { sound: true, volume: 0.7, mode: 'normal', modes: {}, unlockAll: false, stageAll: false, play: 'class', stage: {},
    music: true, sfx: true, fx: 'normal', lowSpec: false, night: 0.55, minimap: true, joySize: 1, joySide: 'left', quickCount: false,   // ALPHA 5 설정
    rpMul: 1, upgrades: true, labClass: true, makerClass: true, endlessClass: false, raceMode: 'ai' },   // play: 'class' 수업 모드 · 'free' 자유 도전(무한 모드)   // mode: 하천 · modes: 다른 미션별 난이도
  skins: [],                            // 열린 로봇 스킨(기본 6색은 처음부터 열려 있어요)
  stats: { plays: 0, eco: 0, hidden: 0 },   // 스킨 열기에 쓰는 누적 기록
  raceBest: {},                         // 로봇 챌린지: 이동 장치별 최고 기록(초)
  stages: {},                           // ALPHA 4: { river: { cleared:[1,2], best:{1:{...}}, stars:{1:3} }, ... }
  endless: {},                          // 무한 도전 기록(일반 스테이지와 따로)
  colors: [], legends: [],              // 열린 특별 색 · 전설 보상(게임별 STAGE 5)
  ghosts: {},                           // 로봇 챌린지 최고 기록 고스트
  rp: 0, rpTotal: 0, lab: {},           // ALPHA 5: 연구 포인트 · 연구소 업그레이드 레벨 { motor:1, ... }
  ach: {}, codex: {},                   // 업적 { id: 시각 } · 도감 { 'life:goral': { at, where } }
  rare: {}, puzzles: {}, myPuzzles: [], seen: {},   // 특별 수거품 개수 · 생명의 길 퍼즐별 기록 · 내가 만든 퍼즐 · 처음 안내 본 게임
  last: 'title'
});
const Store = {
  data: DEFAULT_SAVE(), canSave: true,
  init() {
    try { const t = '__t'; localStorage.setItem(t, '1'); localStorage.removeItem(t); }
    catch (e) { this.canSave = false; }
    if (this.canSave) {
      try { const raw = localStorage.getItem(SAVE_KEY); if (raw) this.data = Object.assign(DEFAULT_SAVE(), JSON.parse(raw)); }
      catch (e) { this.data = DEFAULT_SAVE(); }
    }
    this.normalize();
  },
  normalize() {
    this.data.settings = Object.assign(DEFAULT_SAVE().settings, this.data.settings);
    if (this.data.settings.easy === true && !this.data.settings.modeSet) this.data.settings.mode = 'easy';   // ALPHA 1 '쉬운 모드' 설정 옮기기
    delete this.data.settings.easy;
    this.data.restore = Object.assign(DEFAULT_SAVE().restore, this.data.restore);
    this.data.stats = Object.assign(DEFAULT_SAVE().stats, this.data.stats);
    if (!Array.isArray(this.data.skins)) this.data.skins = [];
    if (!this.data.settings.modes || typeof this.data.settings.modes !== 'object') this.data.settings.modes = {};
    if (!this.data.raceBest || typeof this.data.raceBest !== 'object') this.data.raceBest = {};
    ['stages', 'endless', 'ghosts', 'lab', 'ach', 'codex', 'rare', 'puzzles', 'seen'].forEach(k => { if (!this.data[k] || typeof this.data[k] !== 'object') this.data[k] = {}; });
    if (!Array.isArray(this.data.myPuzzles)) this.data.myPuzzles = []; this.data.rp = Math.max(0, +this.data.rp || 0);
    ['colors', 'legends'].forEach(k => { if (!Array.isArray(this.data[k])) this.data[k] = []; });
    if (!this.data.settings.stage || typeof this.data.settings.stage !== 'object') this.data.settings.stage = {};
    this.migrateStages();   // 로봇 챌린지: 이동 장치별 최고 기록(초)
    if (this.data.robot && !this.data.robot.mode) this.data.robot.mode = 'free';   // ALPHA 1 로봇 = 자유 조립
  },
  save() { if (!this.canSave) return false; try { localStorage.setItem(SAVE_KEY, JSON.stringify(this.data)); return true; } catch (e) { this.canSave = false; return false; } },
  hasGame() { return !!this.data.robot; },
  reset() { const s = this.data.settings; this.data = DEFAULT_SAVE(); this.data.settings = s; this.save(); },
  /* ALPHA 3 → 4: 이전 기록을 스테이지로 옮겨요(지우지 않아요). 쉬운=STAGE 1 · 기본=STAGE 2 · 도전=STAGE 3. 완료한 미션은 STAGE 1 클리어 */
  migrateStages() {
    const d = this.data; if (d.stageMig) return; d.stageMig = 1;
    ['river', 'rescue', 'fire', 'race', 'path'].forEach(id => {
      const P = d.stages[id] = d.stages[id] || { cleared: [], best: {}, stars: {} };
      [['easy', 1], ['normal', 2], ['challenge', 3]].forEach(([m, n]) => { const b = d.best[id + ':' + m]; if (b && !P.best[n]) P.best[n] = Object.assign({ from: 'alpha3' }, b); });
      if (d.done[id] && !P.cleared.includes(1)) P.cleared.push(1);
    });
  },
  colorOpen(id) { return this.data.settings.unlockAll || (this.data.colors || []).includes(id); },
  skinOpen(id) { const k = skinOf(id); return !!k && (!k.unlock || this.data.settings.unlockAll || this.data.skins.includes(id)); }
};

/* ---------- 소리 (Web Audio로 직접 만들어요 · 파일 없음) ---------- */
const SFX = {
  ctx: null, master: null,
  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    try { this.ctx = new AC(); this.master = this.ctx.createGain(); this.master.connect(this.ctx.destination); this.vol(); } catch (e) { this.ctx = null; }
  },
  vol() { if (this.master) this.master.gain.value = Store.data.settings.sound ? Store.data.settings.volume : 0; },
  tone(f, t0, dur, type = 'square', v = 0.15, f2) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t0); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(v, t0 + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(this.master); o.start(t0); o.stop(t0 + dur + 0.02);
  },
  noise(t0, dur, v = 0.2, hp = 1200) {
    const c = this.ctx, n = Math.floor(c.sampleRate * dur), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; f.type = 'highpass'; f.frequency.value = hp; g.gain.value = v;
    s.connect(f); f.connect(g); g.connect(this.master); s.start(t0);
  },
  play(name, k = 0) {
    if (!this.ctx || !Store.data.settings.sound || Store.data.settings.sfx === false) return;
    const t = this.ctx.currentTime;
    try {
      switch (name) {
        case 'click': this.tone(660, t, 0.05, 'square', 0.06); break;
        case 'pick': this.tone(520, t, 0.08, 'triangle', 0.12, 780); break;
        case 'clank': this.noise(t, 0.08, 0.35, 2500); this.tone(180, t, 0.1, 'square', 0.12, 90); this.tone(1400, t + 0.03, 0.06, 'triangle', 0.08); break;
        case 'spark': this.noise(t, 0.15, 0.12, 5000); break;
        case 'power': [262, 330, 392, 523, 659].forEach((f, i) => this.tone(f, t + i * 0.09, 0.14, 'square', 0.09)); this.tone(80, t, 0.6, 'sawtooth', 0.06, 300); break;
        case 'collect': this.tone(880 + Math.min(k, 8) * 70, t, 0.09, 'square', 0.1, 1320 + Math.min(k, 8) * 70); this.noise(t, 0.05, 0.08, 3000); break;
        case 'splash': this.noise(t, 0.25, 0.18, 800); break;
        case 'warn': this.tone(300, t, 0.12, 'sawtooth', 0.1, 200); this.tone(300, t + 0.15, 0.12, 'sawtooth', 0.1, 200); break;
        case 'miss': this.tone(240, t, 0.1, 'triangle', 0.08, 180); break;
        case 'count': this.tone(520, t, 0.12, 'square', 0.1); break;
        case 'go': this.tone(784, t, 0.25, 'square', 0.12); this.tone(1046, t + 0.05, 0.3, 'square', 0.08); break;
        case 'boost': this.tone(200, t, 0.3, 'sawtooth', 0.07, 600); break;
        case 'power-up': [660, 880, 1100, 1320].forEach((f, i) => this.tone(f, t + i * 0.06, 0.1, 'triangle', 0.1)); break;
        case 'clear': [523, 659, 784, 1046, 784, 1046, 1318].forEach((f, i) => this.tone(f, t + i * 0.11, 0.2, 'square', 0.09)); break;
        case 'timeup': [523, 440, 392, 330].forEach((f, i) => this.tone(f, t + i * 0.14, 0.2, 'triangle', 0.1)); break;
        case 'beep': this.tone(990, t, 0.07, 'sine', 0.1); this.tone(1320, t + 0.09, 0.09, 'sine', 0.1); break;
        case 'fever': [523, 659, 784, 1046].forEach((f, i) => this.tone(f, t + i * 0.035, 0.12, 'square', 0.1)); this.tone(1568, t + 0.15, 0.22, 'triangle', 0.12); this.noise(t + 0.15, 0.12, 0.12, 4000); break;
        case 'special': this.tone(180, t, 0.35, 'sawtooth', 0.09, 900); [784, 988, 1175, 1568].forEach((f, i) => this.tone(f, t + 0.08 + i * 0.05, 0.16, 'triangle', 0.1)); this.noise(t, 0.2, 0.1, 2500); break;
        case 'rare': [1318, 1568, 2093].forEach((f, i) => this.tone(f, t + i * 0.07, 0.18, 'sine', 0.12)); break;
        case 'dodge': this.tone(1200, t, 0.06, 'square', 0.07, 1800); this.tone(1800, t + 0.05, 0.08, 'triangle', 0.08); break;
        case 'jump': this.tone(300, t, 0.18, 'square', 0.08, 700); break;
        case 'land': this.noise(t, 0.08, 0.15, 700); this.tone(120, t, 0.08, 'square', 0.08, 70); break;
        case 'pass': [880, 1175].forEach((f, i) => this.tone(f, t + i * 0.06, 0.1, 'square', 0.08)); break;
        case 'light': [523, 0, 523, 0, 1046].forEach((f, i) => f && this.tone(f, t + i * 0.001, 0.15, 'square', 0.1)); break;
        case 'stepr': this.tone(140 + Math.random() * 40, t, 0.04, 'square', 0.035); break;
        case 'stepm': this.noise(t, 0.07, 0.05, 300); break;
        case 'near': this.tone(1500, t, 0.05, 'sine', 0.08, 2200); this.noise(t, 0.08, 0.06, 4000); break;
        case 'bloom': [392, 494, 587, 784].forEach((f, i) => this.tone(f, t + i * 0.12, 0.35, 'sine', 0.1)); break;
      }
    } catch (e) { /* 소리가 안 나도 게임은 계속해요 */ }
  }
};

/* ---------- 화면별 정리 묶음: 화면을 떠나면 이벤트·타이머·게임 반복을 모두 끊어요 ---------- */
function Scope() {
  const offs = [], timers = new Set(); let raf = 0, alive = true;
  return {
    on(el, ev, fn, opt) { el.addEventListener(ev, fn, opt); offs.push(() => el.removeEventListener(ev, fn, opt)); return fn; },
    timeout(fn, ms) { const id = setTimeout(() => { timers.delete(id); if (alive) fn(); }, ms); timers.add(id); return id; },
    loop(step) {   // 화면 하나에 반복은 하나만
      cancelAnimationFrame(raf); let last = performance.now();
      const f = t => { if (!alive) return; const dt = Math.min(0.05, Math.max(0, (t - last) / 1000)); last = t; raf = requestAnimationFrame(f); try { step(dt, t / 1000); } catch (e) { if (!f.warned) { f.warned = true; console.error(e); } } };   // 한 프레임 오류가 게임 전체를 멈추지 않게
      raf = requestAnimationFrame(f);
    },
    stopLoop() { cancelAnimationFrame(raf); raf = 0; },
    get alive() { return alive; },
    dispose() { alive = false; cancelAnimationFrame(raf); offs.forEach(f => f()); offs.length = 0; timers.forEach(clearTimeout); timers.clear(); }
  };
}

/* ---------- 화면 전환 ---------- */
/* ---------- 배경 리듬(Web Audio): 일반 플레이와 FEVER의 박자를 다르게 ----------
   효과음과 같은 master 음량을 써서 음소거 설정을 따라요. 화면을 옮기면 Screens.go가 멈춰요. */
const Music = {
  on: false, paused: false, md: 'normal', step: 0, next: 0, timer: 0,
  PAT: {
    normal: { bpm: 104, bass: [131, 0, 0, 0, 165, 0, 0, 0, 147, 0, 0, 0, 196, 0, 0, 0], hat: [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0], lead: [] },
    boss1: { bpm: 118, bass: [110, 0, 110, 0, 131, 0, 0, 110, 98, 0, 98, 0, 123, 0, 0, 0], hat: [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 1], lead: [440, 0, 0, 523, 0, 0, 494, 0, 440, 0, 0, 392, 0, 0, 440, 0] },
    boss2: { bpm: 132, bass: [98, 98, 0, 98, 117, 0, 117, 0, 87, 87, 0, 87, 104, 0, 117, 0], hat: [1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 1], lead: [392, 0, 466, 0, 523, 0, 466, 0, 392, 0, 349, 0, 392, 0, 0, 0] },
    boss3: { bpm: 152, bass: [131, 0, 131, 131, 165, 0, 165, 0, 196, 0, 196, 196, 247, 0, 262, 0], hat: [1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 0, 1, 1], lead: [523, 659, 784, 0, 659, 784, 988, 0, 784, 988, 1046, 0, 988, 784, 659, 0] },
    night: { bpm: 84, bass: [98, 0, 0, 0, 0, 0, 0, 0, 123, 0, 0, 0, 0, 0, 0, 0], hat: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0], lead: [0, 0, 587, 0, 0, 0, 0, 0, 0, 0, 659, 0, 0, 0, 523, 0] },
    race: { bpm: 138, bass: [147, 0, 147, 0, 175, 0, 147, 0, 196, 0, 175, 0, 147, 0, 131, 0], hat: [1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1], lead: [] },
    fever: { bpm: 144, bass: [131, 0, 131, 0, 165, 0, 165, 0, 196, 0, 196, 0, 220, 0, 196, 0], hat: [1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1], lead: [523, 0, 659, 0, 784, 0, 659, 0, 880, 0, 784, 0, 659, 0, 523, 0] }
  },
  start(md) { this.stop(); if (!SFX.ctx) return; this.on = true; this.paused = false; this.md = md || 'normal'; this.step = 0; this.next = SFX.ctx.currentTime + 0.05; this.timer = setInterval(() => this.tick(), 30); },
  mode(md) { if (!this.on || this.md === md) return; this.md = md; this.step = 0; },
  pause() { this.paused = true; }, resume() { if (this.on) { this.paused = false; if (SFX.ctx) this.next = SFX.ctx.currentTime + 0.05; } },
  stop() { this.on = false; clearInterval(this.timer); this.timer = 0; },
  tick() {
    const c = SFX.ctx; if (!c || !this.on) return this.stop(); if (this.paused || !Store.data.settings.sound || Store.data.settings.music === false) { this.next = c.currentTime + 0.05; return; }
    const P = this.PAT[this.md], dt = 60 / P.bpm / 4;
    while (this.next < c.currentTime + 0.12) {
      const i = this.step % 16, t = this.next;
      try {
        if (P.bass[i]) SFX.tone(P.bass[i] / 2, t, dt * 1.8, 'triangle', 0.05);
        if (P.hat[i]) SFX.noise(t, 0.03, 0.025, 7000);
        if (P.lead[i]) SFX.tone(P.lead[i], t, dt * 0.9, 'square', 0.025);
        if (i % 4 === 0 && (this.md === 'fever' || this.md === 'boss3' || this.md === 'race')) SFX.tone(90, t, 0.08, 'sine', 0.08, 50);
      } catch (e) { }
      this.step++; this.next += dt;
    }
  }
};

const Screens = {
  list: {}, cur: null, scope: null, name: '',
  add(name, def) { this.list[name] = def; },
  go(name, params) {
    if (this.scope) this.scope.dispose();
    if (this.cur && this.cur.leave) { try { this.cur.leave(); } catch (e) { } }
    Input.reset(); closeOverlay(); Music.stop();
    const app = $('#app'); app.innerHTML = ''; app.className = 'scr-' + name;
    this.scope = Scope(); this.cur = this.list[name]; this.name = name;
    if (['title', 'garage', 'map', 'restore'].includes(name)) { Store.data.last = name === 'title' ? Store.data.last : name; Store.save(); }
    this.cur.enter(app, this.scope, params || {});
    window.__screen = name;
  }
};

/* ---------- 알림 · 겹쳐 뜨는 창 ---------- */
function toast(html, ms = 1800) {
  const el = $('#toast'); el.innerHTML = `<div class="toast">${html}</div>`;
  clearTimeout(toast.t); toast.t = setTimeout(() => { el.innerHTML = ''; }, ms);
}
function overlay(html, cls = '') {
  const o = $('#overlay'); o.innerHTML = `<div class="ov"><div class="dlg ${cls}" role="dialog" aria-modal="true">${html}</div></div>`;
  const b = o.querySelector('[data-focus]') || o.querySelector('button'); if (b) setTimeout(() => b.focus(), 30);
  return o.firstElementChild;
}
function closeOverlay() { $('#overlay').innerHTML = ''; }
function overlayOpen() { return !!$('#overlay').innerHTML; }

/* ---------- 입력: 키보드 · 화면 조이스틱 · 행동/부스터 버튼 ----------
   게임은 Input.x / Input.y(-1~1), Input.act / Input.boost(눌렀는지)만 읽어요. */
const Input = {
  keys: new Set(), joy: { x: 0, y: 0 }, actQ: 0, boostQ: 0, spQ: 0, actHeld: false,
  get x() { const k = this.keys; let x = (k.has('ArrowRight') || k.has('KeyD') ? 1 : 0) - (k.has('ArrowLeft') || k.has('KeyA') ? 1 : 0); return x || this.joy.x; },
  get y() { const k = this.keys; let y = (k.has('ArrowDown') || k.has('KeyS') ? 1 : 0) - (k.has('ArrowUp') || k.has('KeyW') ? 1 : 0); return y || this.joy.y; },
  takeAct() { const a = this.actQ > 0; this.actQ = 0; return a; },
  takeBoost() { const b = this.boostQ > 0 || this.keys.has('ShiftLeft') || this.keys.has('ShiftRight'); this.boostQ = 0; return b; },
  takeSp() { const a = this.spQ > 0; this.spQ = 0; return a; },   // 특수 능력(하천 SPECIAL · 레이싱 점프): 버튼 또는 Q키
  reset() { this.keys.clear(); this.joy = { x: 0, y: 0 }; this.actQ = 0; this.boostQ = 0; this.spQ = 0; },
  init() {
    addEventListener('keydown', e => {
      if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) return;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
      if (!e.repeat && (e.code === 'Space' || e.code === 'KeyE')) this.actQ++;
      if (!e.repeat && (e.code === 'KeyQ' || e.code === 'KeyR')) this.spQ++;
      this.keys.add(e.code);
    });
    addEventListener('keyup', e => this.keys.delete(e.code));
    addEventListener('blur', () => this.reset());
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.reset(); });
  },
  /* 조이스틱: 화면마다 새로 붙이고, 화면을 떠나면 scope가 떼어 내요 */
  bindJoystick(el, sc) {
    const knob = el.querySelector('.knob'); let id = null, cx = 0, cy = 0, R = 1;
    const set = (x, y) => { const d = Math.hypot(x, y), m = Math.min(1, d / R), a = Math.atan2(y, x);
      const k = d < R * 0.12 ? 0 : m; this.joy = { x: Math.cos(a) * k, y: Math.sin(a) * k };
      knob.style.transform = `translate(${Math.cos(a) * m * R * 0.62}px, ${Math.sin(a) * m * R * 0.62}px)`; };
    const end = () => { id = null; this.joy = { x: 0, y: 0 }; knob.style.transform = ''; el.classList.remove('on'); };
    sc.on(el, 'pointerdown', e => { e.preventDefault(); SFX.unlock(); id = e.pointerId; const r = el.getBoundingClientRect(); cx = r.left + r.width / 2; cy = r.top + r.height / 2; R = r.width / 2;
      try { el.setPointerCapture(id); } catch (_) { } el.classList.add('on'); set(e.clientX - cx, e.clientY - cy); });
    sc.on(el, 'pointermove', e => { if (e.pointerId === id) set(e.clientX - cx, e.clientY - cy); });
    sc.on(el, 'pointerup', e => { if (e.pointerId === id) end(); });
    sc.on(el, 'pointercancel', e => { if (e.pointerId === id) end(); });
    sc.on(el, 'lostpointercapture', e => { if (e.pointerId === id) end(); });
  },
  bindButton(el, sc, kind) {
    sc.on(el, 'pointerdown', e => { e.preventDefault(); SFX.unlock(); if (kind === 'act') this.actQ++; else if (kind === 'sp') this.spQ++; else this.boostQ++; el.classList.add('down'); });
    const up = () => el.classList.remove('down');
    sc.on(el, 'pointerup', up); sc.on(el, 'pointercancel', up); sc.on(el, 'pointerleave', up);
  }
};

/* 조이스틱 크기·위치(선생님 설정) */
function ctrlPrefs(ctrl) { if (!ctrl) return; const s = Store.data.settings, js = parseFloat(ctrl.style.getPropertyValue('--js')) || 140;
  ctrl.style.setProperty('--js', clamp(js * (+s.joySize || 1), 90, 230) + 'px'); ctrl.classList.toggle('joy-right', s.joySide === 'right'); }
/* 저사양 모드: 파티클 수 줄이기(게임 진행에 필요한 표시는 그대로) */
const FXK = () => Store.data.settings.lowSpec ? 0.35 : Store.data.settings.fx === 'low' ? 0.6 : 1;
/* 화면 아무 데나 처음 누르면 소리 준비 (브라우저 규칙) */
addEventListener('pointerdown', () => SFX.unlock(), { capture: true });
addEventListener('keydown', () => SFX.unlock(), { capture: true });
