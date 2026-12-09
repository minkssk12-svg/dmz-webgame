/* GAME 01 하천 대청소 (ALPHA 2) — 탑다운 아케이드 수거 게임
   · 화면 좌표는 배경 그림(1600×900) 그대로. 로봇은 물(WATER 다각형) 안에서만 움직여요.
   · 한 판마다 roundId를 새로 받아요. 이전 판의 예약 작업은 roundId가 달라 실행되지 않아요.
   · 결과는 한 번만 확정해요(finalize). 목표를 이룬 판은 시간 종료가 겹쳐도 성공이에요. */
'use strict';
const RIVER_LAYOUTS = {
  art: { bg: 'bg-river2', reeds: true,
    WATER: [[560, 262], [700, 250], [1000, 236], [1300, 255], [1440, 320], [1470, 415], [1330, 468], [1140, 500], [1110, 560], [1250, 628], [1290, 690], [1190, 760], [980, 776], [962, 900], [462, 900], [300, 800], [120, 680], [0, 640], [0, 450], [60, 440], [230, 405], [370, 335], [520, 300]],
    LILY: [{ x: 200, y: 560, rx: 92, ry: 28 }, { x: 700, y: 795, rx: 100, ry: 28 }, { x: 1140, y: 652, rx: 80, ry: 26 }],
    ROCK: [{ x: 300, y: 597, rx: 80, ry: 24 }, { x: 760, y: 757, rx: 90, ry: 28 }, { x: 580, y: 376, rx: 46, ry: 14 }, { x: 1185, y: 707, rx: 60, ry: 20 }],
    WHIRL: [{ x: 760, y: 470, r: 92 }, { x: 1010, y: 360, r: 76 }],
    ZONES: [{ id: 'top', n: '먼 물가', y0: 236, y1: 340, k: 0.55 }, { id: 'mid', n: '가운데 물길', y0: 340, y1: 560, k: 1.35 }, { id: 'low', n: '얕은 물', y0: 560, y1: 900, k: 0.7 }],
    L: { yMax: 888, start: [520, 540], left: [462, 612], shore: [[275, 330], [740, 870]], mid: [360, 550], all: [280, 870], x: [220, 1320], fishY: [300, 860], school: [420, 700], dfly: [300, 560], duck: [380, 340, 1250], itemY: [320, 840], center: [700, 560], murk: [236, 900], spark: [280, 600], frogs: [[1030, 742], [150, 382]], king: [1190, 410] } },
  wide: { bg: 'bg-river-wide', reeds: false,
    WATER: [[0, 184], [400, 182], [800, 184], [1200, 182], [1600, 184], [1600, 766], [1200, 768], [800, 766], [400, 768], [0, 766]],
    LILY: [{ x: 600, y: 548, rx: 175, ry: 32 }, { x: 1000, y: 664, rx: 175, ry: 30 }, { x: 130, y: 625, rx: 100, ry: 24 }],
    ROCK: [{ x: 415, y: 503, rx: 70, ry: 18 }, { x: 790, y: 503, rx: 72, ry: 18 }, { x: 1405, y: 600, rx: 92, ry: 26 }, { x: 195, y: 715, rx: 95, ry: 28 }],
    WHIRL: [{ x: 820, y: 372, r: 92 }, { x: 1260, y: 330, r: 80 }],
    ZONES: [{ id: 'top', n: '윗물가', y0: 182, y1: 280, k: 0.55 }, { id: 'mid', n: '가운데 물길', y0: 280, y1: 470, k: 1.35 }, { id: 'low', n: '얕은 물', y0: 470, y1: 770, k: 0.7 }],
    L: { yMax: 760, start: [300, 430], left: [200, 740], shore: [[196, 250], [700, 750]], mid: [290, 460], all: [200, 745], x: [220, 1380], fishY: [230, 730], school: [300, 640], dfly: [210, 460], duck: [-80, 236, 1700], itemY: [220, 730], center: [800, 470], murk: [184, 766], spark: [200, 560], frogs: [[640, 505], [1080, 622]], king: [360, 60] } }
};
const RV = {
  W: 1600, H: 900,
  /* 하천 배경 두 가지(설정 js/config.js의 river.background로 골라요). 두 배경 모두 물 판정이 그림 속 실제 물과 맞아요.
     art  = 선생님이 주신 새 하천 그림(기본) · wide = 원본 하천 그림의 물만 이어 붙여 넓힌 그림(물 영역이 가장 넓어요) */
  ...(RIVER_LAYOUTS[GAME_CFG.river.background] || RIVER_LAYOUTS.art),
  MOVE: { wheel: { sp: 330, drift: 1.0, rock: 0.55 }, legs: { sp: 250, drift: 0.5, rock: 1.0 }, track: { sp: 270, drift: 0.18, rock: 0.85 } },
  TRASH: {   // 종류마다 점수와 움직임이 달라요
    bottle: { img: 'a3-x-bottle', imgs: ['a3-x-bottle', 'a3-x-cup'], n: '페트병', pts: 100, sp: 1.0 },
    can: { img: 'a3-x-can', imgs: ['a3-x-can'], n: '캔', pts: 150, sp: 1.55 },
    bag: { img: 'a3-x-bag', imgs: ['a3-x-bag', 'a3-x-chips', 'a3-x-foam', 'a3-x-mask'], n: '비닐', pts: 200, sp: 0.85, wave: 1 },
    glass: { img: 'trash-glass', n: '유리병', pts: 150, sp: 0.55, shore: 1 },
    gold: { img: 'a3-x-gold', n: '황금 캔', pts: 800, sp: 0.9, gold: 1 },              // 특별 이벤트: 게임 보너스 대상(실제 금 아님)
    big: { img: 'a3-x-barrel', imgs: ['a3-x-barrel', 'a3-x-net-trash'], n: '대형 쓰레기', pts: 400, sp: 0.45, big: 1, hp: 2 }     // 특별 이벤트: 줍기 두 번
  },
  ITEMS: {
    net: { ic: '✨', n: '반짝 그물', t: '멀리서도 줍고 점수 2배', dur: 7 },
    magnet: { ic: '🧲', n: '자석 수거기', t: '쓰레기를 끌어와요', dur: 5 },
    time: { ic: '⏱️', n: '시간 +5초', t: '남은 시간 5초 늘어요', dur: 0 },
    leaf: { ic: '🍀', n: '생명의 잎사귀', t: '+300점 · 복원 보상', dur: 0 }
  },
  EVENTS: {
    wave: { ic: '🌊', n: '쓰레기 웨이브', warn: '🌊 쓰레기가 몰려와요!' },
    gold: { ic: '✨', n: '황금 캔', warn: '✨ 반짝이는 황금 캔 보너스!' },
    rapid: { ic: '💨', n: '급류', warn: '💨 급류! 가운데 물길이 빨라져요' },
    big: { ic: '📦', n: '대형 쓰레기', warn: '📦 대형 쓰레기! 줍기를 두 번 눌러요' },
    bonus: { ic: '🎯', n: '보너스 미션', warn: '🎯 보너스 미션!' }
  },
  BONUS: [{ k: 'quick', n: '10초 안에 쓰레기 3개!', need: 3, sec: 10 }, { k: 'can', n: '캔 3개 줍기!', need: 3, sec: 18 }, { k: 'safe', n: '생물을 놀라게 하지 않고 5개 연속!', need: 5, sec: 20 }],
  COMBO_LABEL: { 3: 'GOOD!', 5: 'GREAT!', 8: 'EXCELLENT!', 10: 'FEVER BONUS!', 20: 'AMAZING 20!', 30: 'LEGEND 30!', 50: 'DMZ MASTER 50!' },
  ROBOT_SCALE: GAME_CFG.river.robotScale
};
const zoneAt = y => RV.ZONES.find(z => y < z.y1) || RV.ZONES[2];
const RK = RV.ROBOT_SCALE / 0.46;   // 로봇 크기 비율: 손 위치·집는 거리·보호 거리를 그림 크기에 맞춰요
function inPoly(x, y, P) { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, yi] = P[i], [xj, yj] = P[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; }
const inEll = (x, y, e, k = 1) => ((x - e.x) / (e.rx * k)) ** 2 + ((y - e.y) / (e.ry * k)) ** 2 < 1;
const inWater = (x, y) => inPoly(x, y, RV.WATER) && inPoly(x, y - 14, RV.WATER) && x > 30 && x < 1570 && y < RV.L.yMax;
const RIVER_TIPS = { 1: '🐟 물고기와 🌿 수초는 피해 가요', 2: '🔥 COMBO · 아이템 · FEVER로 점수를 올려요', 3: '🌀 소용돌이가 움직이고, 물살 방향이 가끔 거꾸로 바뀌어요', 4: '🌊 대형 쓰레기 · 연속 급류 · 여러 번의 물결! ⚡부스터가 중요해요', 5: '🏆 3페이즈 보스 스테이지', E: '♾️ 15초마다 더 어려워져요 · 안전하게 주우면 +시간 · 🌿ECO COMBO +2초' };
let RIVER_ROUND = 0;

Screens.add('river', {
  enter(app, sc) {
    const robot = Store.data.robot; if (!robot) { Screens.go('garage', { fresh: true }); return; }
    app.innerHTML = `
      <div class="game">
        <div class="stagebox">
          <canvas id="gc" width="${RV.W}" height="${RV.H}" aria-label="하천 대청소 게임 화면"></canvas>
          <div class="hud">
            <div class="h-left"><div class="h-time"><span>⏱</span><b id="hTime">90</b></div><div class="h-score"><b id="hScore">0</b>점</div></div>
            <div class="h-mid"><div class="h-goal">🗑️ <b id="hGot">0</b> / <span id="hGoal">20</span></div>
              <div class="h-clean" aria-label="물 맑음"><i id="hClean"></i><span>💧 물 맑음</span></div>
              <div class="h-phase" id="hPhase"></div><div class="h-fev" id="hFev"><i></i></div></div>
            <div class="bossbar" id="hBoss" hidden><b id="hBossN">거대 쓰레기 소용돌이</b><div class="bb-bar"><i id="hBossBar"></i><span class="bb-seg s1"></span><span class="bb-seg s2"></span></div><small id="hBossPh"></small></div>
            <div class="h-right"><div class="h-combo" id="hCombo"></div><button class="iconbtn" data-k="pause" aria-label="잠깐 멈춤">⏸</button></div>
            <div class="h-ai" id="hAi" hidden><button class="aichip" data-k="aitog"></button><div class="rule" id="hRule"></div><button class="btn sm warn" data-k="reteach" id="hRe" hidden>약속 고치기</button></div>
            <div class="h-item" id="hItem"></div><div class="h-ev" id="hEv"></div>
          </div>
          <div class="center-msg" id="cMsg"></div>
        </div>
        <p class="rotate-tip">📱 태블릿을 가로로 돌리면 화면이 더 커져요</p>
        <div class="ctrl">
          <div class="joy" id="joy" aria-label="이동 조이스틱"><div class="knob"></div></div>
          <div class="btncol">
            <button class="spbtn" id="spc" aria-label="SPECIAL 에코 마그넷" hidden><span>🧲</span><b>SPECIAL</b><i></i></button>
            <button class="boostbtn" id="boost" aria-label="부스터"><span>⚡</span><i></i></button>
            <button class="actbtn" id="act" aria-label="줍기"><span class="ai-ic">🗑️</span><b>줍기</b></button>
          </div>
        </div>
      </div>`;
    const cv = $('#gc', app), g = cv.getContext('2d'), box = $('.stagebox', app), ctrl = $('.ctrl', app), gameEl = $('.game', app);
    const mvp0 = RV.MOVE[robot.move] || RV.MOVE.wheel, mvp = Object.assign({}, mvp0, { sp: mvp0.sp * GAME_CFG.river.speedK * Lab.mul('motor') });   // 연구소: 이동 모터
    let stageN = 1, M;   // 스테이지(ALPHA 4): 설정은 config.js GAME_CFG.river.stages 한 곳에서
    let S;   // 한 판의 상태 (다시 하기마다 새로 만들어요)
    const baseReach = Math.round((robot.tool === 'claw' ? 135 : 100) * (0.5 + 0.5 * RK) * Lab.mul('collector'));   // 연구소: 수거 장치
    const BCD = 4.5 * Lab.cdMul();   // 연구소: 부스터 엔진

    /* ---------- 화면 크기 맞추기 ---------- */
    function fit() {
      const vw = innerWidth, vh = innerHeight, portrait = vh > vw * 1.05;
      let w = vw, h = w * 9 / 16; const maxH = portrait ? vh * 0.58 : vh; if (h > maxH) { h = maxH; w = h * 16 / 9; }
      box.style.width = w + 'px'; box.style.height = h + 'px'; box.style.left = (vw - w) / 2 + 'px'; box.style.top = (portrait ? Math.max(8, (vh * 0.62 - h) / 2) : (vh - h) / 2) + 'px';
      box.style.setProperty('--u', (w / 1600).toFixed(4));
      app.classList.toggle('portrait', portrait);
      const js = clamp(portrait ? vw * 0.3 : h * 0.2, 108, 176);
      ctrl.style.setProperty('--js', js + 'px');
      if (portrait) { ctrl.style.top = (parseFloat(box.style.top) + h + 12) + 'px'; ctrl.style.bottom = 'auto'; ctrl.style.height = (vh - (parseFloat(box.style.top) + h + 12) - 12) + 'px'; }
      else { ctrl.style.top = 'auto'; ctrl.style.bottom = Math.max(8, (vh - h) / 2 + 6) + 'px'; ctrl.style.height = 'auto'; }
      ctrl.style.left = portrait ? '0px' : (vw - w) / 2 + 'px'; ctrl.style.width = portrait ? vw + 'px' : w + 'px';
      ctrlPrefs(ctrl);
    }
    sc.on(window, 'resize', fit); fit();
    Input.bindJoystick($('#joy', app), sc); Input.bindButton($('#act', app), sc, 'act'); Input.bindButton($('#boost', app), sc, 'boost'); Input.bindButton($('#spc', app), sc, 'sp');
    /* 이 판에서만 도는 예약 작업: 판이 바뀌면 실행하지 않아요 */
    const later = (fn, ms) => { const id = S.id; sc.timeout(() => { if (S && S.id === id) fn(); }, ms); };

    /* ---------- 한 판 준비 ---------- */
    function newRound() {
      stageN = Kit.stage('river'); M = Object.assign({ ic: stageN === 'E' ? '∞' : '🌊' }, Kit.cfg('river', stageN)); closeOverlay(); Round.begin(); Music.stop(); $('#cMsg', app).innerHTML = ''; gameEl.classList.remove('fever');
      S = { id: ++RIVER_ROUND, st: 'ready', t: 0, left: M.time, score: 0, got: 0, combo: 0, maxCombo: 0, lastPick: -9, bonusT: 0, comboBonusUsed: false,
        fishScare: 0, reedHits: 0, lost: 0, hiddenGot: 0, safeStreak: 0, eco: 0, cleared: false, fin: false, committed: false, result: null, unlocked: [],
        bot: { x: RV.L.start[0], y: RV.L.start[1], vx: 0, vy: 0, face: 1, boostT: 0, boostCd: 0, frame: 0, ft: 0, grab: null, say: '', sayT: 0, inLily: -1, inRockSfx: 0, inWhirl: -1, jumpT: 0, lilyArrow: 0 },
        trash: [], fish: [], fx: [], pops: [], life: { dragonfly: [], duck: null, king: false, frogs: false },
        items: [], act: { net: 0, magnet: 0 }, nextItem: 11, timeSpawned: 0, leafSpawned: 0, leafGot: 0, itemsGot: 0,
        phase: 1, feverShown: false, nextSchool: 9, spawnT: 0, whirlNote: false, ev: null, evPlan: planEvents(), evLog: [], bm: null, goldGot: 0, bigGot: 0, bonusDone: 0,
        flow: 1, flowT: 0, flowWarn: false, wpos: RV.WHIRL.map(w => ({ ...w })), lvl: 0, boss: M.boss ? { ph: 1, n: 0, hp: M.boss.hp, gauge: 100, hit: 0, cd: 0, blob: null, core: { x: 1060, y: 470, a: 0 }, orbit: [], waveT: 9, flipT: 0, rapT: 0, rapSt: 'off', chunks: [], ejectT: 2, giant: null } : null, early: null, earlyGot: [],
        sp: { g: 0, on: 0, n: 0, used: 0, best: 0 }, rareGot: [], trail: [], shake: 0, cleanFx: 0,
        manualPicks: 0, ai: { taught: false, on: false, pick: false, wait: false, t: 0, oops: 0, noPickNote: false, lilyT: 0, warned: false } };
      for (let i = 0; i < M.maxTrash - 3; i++) spawnTrash(rand(150, 1400));
      for (let i = 0; i < M.fish; i++) spawnFish();
      $('#hGoal', app).textContent = M.endless ? '∞' : M.goal; lastHud = ''; updHUD(); renderAI(); renderItem();
      $('#spc', app).hidden = !spOK(); $('#hBoss', app).hidden = !M.boss; if (M.boss) bossOrbit();
      showReady();
    }
    /* ---------- 특별 이벤트: 한 번에 하나만 · FEVER 전까지 고르게 나눠 배치 ---------- */
    function planEvents() {
      if (M.plan) return M.plan.map(([k, at]) => ({ k, at }));
      if (!M.events) return [];
      const [lo, hi] = M.events, n = lo + Math.floor(Math.random() * (hi - lo + 1)), pool = ['wave', 'gold', 'rapid', 'big', 'bonus'].sort(() => Math.random() - 0.5);
      const ws = M.time * 0.17, we = M.time - GAME_CFG.river.feverSec - 5, sp = (we - ws) / n;
      return pool.slice(0, n).map((k, i) => ({ k, at: ws + sp * (i + rand(0.15, 0.6)) }));
    }
    function startEvent(k) {
      const E = RV.EVENTS[k], P = M.eventPower; S.ev = { k, st: 'warn', t: 0 }; S.evLog.push(k);
      const pic = { wave: 'e-wave', gold: 'e-gold', rapid: 'e-rapid', big: 'e-big' }[k];
      if (pic && Assets.ok('a3-' + pic)) evPic('a3-' + pic); else banner(E.warn); SFX.play('beep');
      if (k === 'bonus') { const B = pick(RV.BONUS); if (B.k === 'quick' && Assets.ok('a3-e-bonus')) evPic('a3-e-bonus'); else banner('🎯 보너스 미션! ' + B.n); S.bm = { ...B, got: 0, left: B.sec * (P < 1 ? 1.3 : 1) }; S.ev.st = 'on'; S.ev.dur = S.bm.left; }
    }
    function eventOn() {
      const ev = S.ev, P = M.eventPower; ev.st = 'on'; ev.t = 0;
      if (ev.k === 'wave') { const n = Math.round(6 * P); ev.dur = 7; for (let i = 0; i < n; i++) later(() => { if (S.st === 'play' || S.st === 'teach') spawnTrash(-40 - rand(0, 60), null, RV.L.left[0] + (i + 0.5) * (RV.L.left[1] - RV.L.left[0]) / n); }, i * 260); }
      if (ev.k === 'gold') { ev.dur = P < 1 ? 10 : 8; for (let i = 0; i < 30 && !ev.obj; i++) { const x = rand(420, 1100), y = rand(RV.L.mid[0], RV.L.all[1] - 60); if (okSpot(x, y) && !fishNear(x, y, 140) && Math.hypot(x - S.bot.x, y - S.bot.y) > 180) ev.obj = spawnTrash(x, 'gold', y); } if (ev.obj) { ev.obj.pop = 0; ev.obj.hidden = false; } }
      if (ev.k === 'rapid') { ev.dur = P < 1 ? 5 : 8; ev.pow = 1 + 1.4 * P; }
      if (ev.k === 'big') { ev.dur = 16; ev.obj = spawnTrash(110, 'big', rand(RV.L.left[0] + 20, RV.L.left[1] - 20)); if (ev.obj) { ev.obj.hidden = false; ev.obj.pop = 0; } }
    }
    function endEvent(msg) { if (msg) banner(msg); S.ev = null; S.bm = null; }
    function eventStep(dt) {
      if (!S.ev) { const nx = S.evPlan.find(e => !e.done && S.t >= e.at); if (nx && S.phase < 3) { nx.done = true; startEvent(nx.k); } return; }
      const ev = S.ev; ev.t += dt;
      if (ev.st === 'warn') { if (ev.t >= 1.4) eventOn(); return; }
      if (ev.k === 'bonus') { const b = S.bm; b.left -= dt; if (b.got >= b.need) { S.bonusDone++; S.score += 600; SFX.play('clear'); bigLab('BONUS CLEAR! +600'); burst(S.bot.x, S.bot.y - 80, 30, ['#fff36b', '#ffffff', '#9ff3ff']); endEvent(); } else if (b.left <= 0) endEvent('아쉬워요! 다음에 또 도전해요'); return; }
      if ((ev.k === 'gold' || ev.k === 'big') && ev.obj && ev.obj.got) { endEvent(); return; }
      if (ev.k === 'gold' && ev.obj && ev.t > ev.dur) { ev.obj.got = true; ev.obj.gT = 0; ev.obj.sink = 1; endEvent('황금 캔이 물속으로 사라졌어요'); return; }
      if (ev.t > ev.dur) endEvent(ev.k === 'rapid' ? '물살이 다시 잔잔해졌어요' : '');
    }
    function evPic(key) { const m = $('#cMsg', app); m.querySelectorAll('.evpic').forEach(x => x.remove()); const d = document.createElement('div'); d.className = 'evpic'; d.innerHTML = `<img src="${Assets.url(key)}" alt="">`; m.appendChild(d); later(() => d.remove(), 1700); }
    function bigLab(t) { const m = $('#cMsg', app), d = document.createElement('div'); d.className = 'combo-lab bonus'; d.textContent = t; m.appendChild(d); later(() => d.remove(), 1100); }
    const rapidK = y => (S.boss && S.boss.ph === 2 && S.boss.rapSt === 'on' && zoneAt(y).id === 'mid' ? 1.9 : S.ev && S.ev.k === 'rapid' && S.ev.st === 'on' && zoneAt(y).id === 'mid' ? S.ev.pow : 1);
    const whirls = () => S.wpos.slice(0, (S.boss ? 1 : M.whirl) + (M.endless ? Math.min(1, Math.floor(S.lvl / 3)) : 0)).filter(() => S.boss ? S.boss.ph <= 2 : S.phase >= 2);
    const okSpot = (x, y) => (x > 30 ? inWater(x, y) : inPoly(40, y, RV.WATER) && inPoly(40, y - 14, RV.WATER)) && !RV.LILY.some(e => inEll(clamp(x, 40, 1560), y, e, 1.35)) && !RV.WHIRL.slice(0, M.whirl).some(w => Math.hypot(x - w.x, y - w.y) < w.r + 20);
    function spawnTrash(x, forceK, yHint) {
      const ph = S ? S.phase : 1;
      const k = forceK || (ph === 1 ? pick(['bottle', 'bottle', 'can', 'glass']) : pick(['bottle', 'can', 'bag', 'glass', 'bag', 'can'])), T = RV.TRASH[k], fromLeft = x == null && Math.random() < 0.7 && S && S.flow > 0;
      const yFor = () => {   // 구역별: 유리병은 물가, 캔·비닐은 가운데 물길에 더 많이
        if (yHint != null) return yHint + rand(-20, 20);
        if (T.shore) return rand(...pick(RV.L.shore));
        if ((k === 'can' || k === 'bag') && Math.random() < 0.6) return rand(...RV.L.mid);
        return rand(...RV.L.all);
      };
      for (let n = 0; n < 40; n++) {
        const xx = x != null ? x : fromLeft ? -40 : rand(...RV.L.x), y = fromLeft && x == null && yHint == null ? rand(...RV.L.left) : yFor();   // 왼쪽 물길 입구로 흘러 들어와요
        if (!okSpot(xx, y)) continue;
        const rr = !forceK && S && (S.phase >= 2 || stageN === 'E') && Math.random() < (stageN === 'E' ? 0.04 : 0.025) ? rareKind() : null;
        S.trash.push({ k, img: T.imgs ? pick(T.imgs) : T.img, x: xx, y, y0: y, ph: rand(0, 6.28), rot: rand(-0.5, 0.5), vr: rand(-0.4, 0.4), hidden: !rr && !T.big && !T.gold && Math.random() < 0.2, got: false, t: 0, pop: x == null && !fromLeft ? 0 : 1, whirlT: 0, out: 0, hp: T.hp || 1, rare: rr, vy: 0 });
        return S.trash[S.trash.length - 1];
      }
      return null;
    }
    function spawnFish(school) {
      for (let k = 0; k < 40; k++) { const x = rand(200, 1350), y = rand(...RV.L.fishY); if (!inWater(x, y)) continue;
        S.fish.push({ x, y, vx: rand(-60, 60) || 30, vy: 0, t: rand(0, 9), tx: x, ty: y, scared: 0, jump: rand(4, 12), jt: -1, arrive: 1 }); return; }
    }
    function spawnSchool() {
      const dir = Math.random() < 0.5 ? 1 : -1, y0 = rand(...RV.L.school);
      for (let i = 0; i < 5; i++) S.fish.push({ x: dir > 0 ? -60 - i * 55 : 1660 + i * 55, y: y0 + rand(-35, 35), vx: dir * 115, vy: 0, t: rand(0, 9), tx: 0, ty: 0, scared: 0, jump: 99, jt: -1, arrive: 1, school: dir });
      banner('🐟 물고기 떼가 지나가요! 잠깐 기다려도 좋아요'); SFX.play('splash');
    }

    /* ---------- 준비 · 카운트다운 ---------- */
    function showReady() {
      const ab = ABIL[robot.tool] || ABIL.claw, pf = PERF[robot.move] || PERF.wheel;
      overlay(`<div class="ready-card">
        <div class="rc-top"><canvas width="460" height="460" class="rc-robot"></canvas><div><h2>하천 대청소 <small class="stg-tag">${stageN === 'E' ? '∞ 무한' : 'STAGE ' + stageN} · ${M.n}</small></h2><p class="goal-line">${M.endless ? '⏱ 시간이 끝날 때까지 <b>최대한 많이</b>! 안전하게 주우면 시간이 늘어나요' : M.boss ? `🏆 <b>3페이즈</b>: 쓰레기 ${M.boss.p1}개 → 물살 속 ${M.boss.p2}개 → 거대 오염 덩어리!` : `🗑️ 쓰레기 <b>${M.goal}개</b> 줍기`}</p><p class="goal-line sub">${RIVER_TIPS[stageN] || ''}${M.endless || M.boss ? '' : ` · ⭐ 추가 도전 ${M.bonus}개`}</p></div></div>
        <div class="howto ${Store.data.seen.river ? 'mini' : ''}"><div><span class="mini-joy"><i></i></span><small>움직이기</small></div><div><span class="mini-act">🗑️</span><small>가까이 가서 줍기</small></div><div><span class="mini-act sm">⚡</span><small>빨리 달리기</small></div>${spOK() ? '<div><span class="mini-act sm">🧲</span><small>SPECIAL 게이지가 차면 에코 마그넷</small></div>' : ''}</div>
        <p class="mytool">${esc(robot.name)}: <b>${pf.ic} ${pf.n}</b> ${pf.t} · <b>${ab.ic} ${ab.n}</b></p>
        ${Kit.stageBar('river', stageN, (b, n) => n === 'E' ? `${(b.score || 0).toLocaleString()}점` : `${(b.score || 0).toLocaleString()}점`)}
        <div class="btns"><button class="btn" data-k="map">지도로</button><button class="btn primary huge" data-k="start" data-focus>▶ 시작!</button></div></div>`, 'wide');
      RobotArt.draw($('.rc-robot').getContext('2d'), robot);
    }
    function countdown() {
      closeOverlay(); S.st = 'count'; let n = Store.data.settings.quickCount && S.retry ? 1 : 3; const m = $('#cMsg', app); Store.data.seen.river = 1;
      const tick = () => { if (n > 0) { m.innerHTML = `<span class="cd">${n}</span>`; SFX.play('count'); n--; later(tick, 700); }
        else { m.innerHTML = '<span class="cd go">GO!</span>'; SFX.play('go'); S.st = 'play'; Music.start(M.boss ? 'boss1' : 'normal'); later(() => { if (m.firstChild && m.firstChild.classList.contains('go')) m.innerHTML = ''; }, 600); } };
      tick();
    }

    /* ---------- 줍기 ---------- */
    const reach = () => (S.act.net > 0 ? 180 : baseReach);
    const handPt = () => ({ x: S.bot.x + S.bot.face * 40 * RK, y: S.bot.y - 60 * RK });
    const reachable = t => !t.got && t.pop >= 1 && t.x > 20 && t.x < 1580;
    function nearest(r, ok) { const h = handPt(); let best = null, bd = r; S.trash.forEach(t => { if (!reachable(t) || (ok && !ok(t))) return; const d = Math.hypot(t.x - h.x, t.y - h.y); if (d < bd) { bd = d; best = t; } }); return best; }
    const fishNear = (x, y, r) => S.fish.find(f => Math.hypot(f.x - x, f.y - y) < r);
    function collect(t, byAI, unsafe) {
      t.got = true; t.gT = 0; const b = S.bot; b.grab = { t: 0, x: t.x, y: t.y };
      S.got++; if (t.hidden) S.hiddenGot++; if (!byAI) S.manualPicks++;
      if (unsafe) {   // AI가 물고기 곁에서 주웠어요: 쓰레기는 치웠지만 점수·콤보 없음
        S.combo = 0; S.safeStreak = 0; pop(t.x, t.y - 30, '0점 · 물고기가 놀랐어요', '#ffb0a0', 0.8);
      } else {
        const gap = S.t - S.lastPick; S.combo = gap < 3.5 ? S.combo + 1 : 1; S.lastPick = S.t; S.maxCombo = Math.max(S.maxCombo, S.combo);
        if (S.combo >= 10 && !S.comboBonusUsed) { S.comboBonusUsed = true; S.bonusT = 6; }
        const T = RV.TRASH[t.k], hot = S.bonusT > 0 || S.phase === 3 || (S.boss && S.boss.ph === 3);   // FEVER와 콤보 보너스는 겹치지 않아요(둘 중 하나만 1.5배)
        const mult = (1 + 0.1 * Math.min(S.combo - 1, 10)) * (hot ? 1.5 : 1) * (S.act.net > 0 ? 2 : 1);
        const pts = Math.round((T.pts + (t.hidden ? 100 : 0)) * mult / 10) * 10;
        S.score += pts; SFX.play('collect', S.combo); pop(t.x, t.y - 30, '+' + pts, t.hidden ? '#9ff3ff' : T.gold ? '#ffe066' : hot ? '#ffb347' : '#fff36b', S.phase === 3 || T.gold ? 1.35 : 1);
        if (T.gold) { S.goldGot++; SFX.play('power-up'); bigLab('GOLD BONUS!'); burst(t.x, t.y, 34, ['#ffe066', '#fff6c0', '#ffb300']); }
        if (T.big) { S.bigGot++; bigLab('대형 쓰레기 수거!'); S.shake = 0.35; burst(t.x, t.y, Math.round(34 * FXK()), ['#fff36b', '#d8dee6', '#9ff3ff', '#ffffff']); S.fx.push({ kind: 'ring', x: t.x, y: t.y, t: 0, life: 0.7, c: '#fff36b' }); SFX.play('clank'); }
        if (S.bm) { const b = S.bm; if (b.k === 'quick' || b.k === 'safe' || (b.k === 'can' && t.k === 'can')) b.got++; }
        const lab = RV.COMBO_LABEL[S.combo]; if (lab) { comboLabel(lab); }
        S.safeStreak++; if (S.safeStreak >= 8) ecoCombo();
      }
      burst(t.x, t.y, 10, ['#bff6ff', '#ffffff', '#8fe0ff']); S.fx.push({ kind: 'splash', x: t.x, y: t.y + 20, t: 0, life: 0.5 });
      if (!unsafe) { const T = RV.TRASH[t.k]; spCharge((T.big ? 15 : 4) + (S.combo >= 5 ? 2 : 0) + (fishNear(t.x, t.y, 200) ? 1 : 0));
        if (fishNear(t.x, t.y, 200)) Codex.see('life', 'fish', '하천 대청소: 물고기 곁에서 조심히 수거'); }
      if (t.rare) rareGot(t); if (RV.TRASH[t.k].gold && !unsafe) rareGot({ rare: 'gold', x: t.x, y: t.y });
      if (S.sp.on > 0) S.sp.n++;
      if (t.chunk) chunkGot(t);
      lifeCheck(); updHUD();
      if (M.boss && !t.chunk) bossCount(); if (M.endless && !unsafe) S.left += Math.max(0.1, 0.6 - 0.1 * S.lvl);   // 무한: 안전하게 주우면 시간이 조금씩 늘어요
      if (!S.cleared && !M.boss && !M.endless && S.got >= M.goal) reachGoal();
      else if (!S.ai.taught && S.manualPicks >= 3 && S.st === 'play') later(() => { if (S.st === 'play') teach(); }, 500);
    }
    function tryCollect() {
      if (blobNear()) { hitBlob(); return; }
      const t = nearest(reach()), b = S.bot;
      if (!t) { SFX.play('miss'); b.grab = { t: 0, x: b.x + b.face * 90 * RK, y: b.y - 40 * RK, miss: true }; return; }
      const f = fishNear(t.x, t.y, 75 * RK);
      if (f) { SFX.play('warn'); S.combo = 0; if (S.bm && S.bm.k === 'safe') S.bm.got = 0; say('잠깐! 물고기가 가까워요', 1.3); ring(f.x, f.y, '#ff6b6b'); updHUD(); return; }
      if (t.hp > 1) { t.hp--; t.hitT = 0.35; b.grab = { t: 0, x: t.x, y: t.y }; SFX.play('clank'); pop(t.x, t.y - 50, '한 번 더!', '#ffffff', 1.1); burst(t.x, t.y, 12, ['#d8dee6', '#ffffff']); return; }   // 대형 쓰레기: 첫 번째 줍기
      collect(t, false);
    }
    function comboLabel(lab) { if (S.combo === 10 && Assets.ok('a3-p-combo10')) { evPic('a3-p-combo10'); SFX.play('power-up'); burst(S.bot.x, S.bot.y - 90, 20, ['#ffd84a', '#fff', '#ff9ad5']); return; } if (S.combo >= 20) { const lv = S.combo >= 50 ? 3 : S.combo >= 30 ? 2 : 1; for (let i = 0; i < lv + 1; i++) S.fx.push({ kind: 'ring', x: S.bot.x, y: S.bot.y - 50, t: -i * 0.12, life: 0.8, c: ['#ffd84a', '#9ff3ff', '#ff9ad5', '#b6ff9a'][i] }); burst(S.bot.x, S.bot.y - 90, Math.round((20 + lv * 15) * FXK()), ['#ffd84a', '#fff', '#ff9ad5', '#9ff3ff']); S.shake = 0.2 + lv * 0.08; SFX.play('fever'); }
      const m = $('#cMsg', app), d = document.createElement('div'); d.className = 'combo-lab ' + (lab.startsWith('FEVER') || S.combo >= 20 ? 'hot' : '') + (S.phase === 3 ? ' fev' : '') + (S.combo >= 20 ? ' mega' : ''); d.textContent = lab; m.appendChild(d); SFX.play(lab.startsWith('FEVER') ? 'power-up' : 'beep'); burst(S.bot.x, S.bot.y - 90, 16, ['#ffd84a', '#fff', '#ff9a4a']); later(() => d.remove(), 1100); }
    function ecoCombo() {
      S.safeStreak = 0; S.eco++; S.score += 500; SFX.play('bloom'); if (M.endless) { S.left += 2; pop(S.bot.x, S.bot.y - 150, '+2초 🌿', '#b6ff9a', 1.2); }
      const m = $('#cMsg', app), d = document.createElement('div'); d.className = 'eco'; d.innerHTML = '🌿 ECO COMBO! <small>생명을 지키며 깨끗하게 만들었어요! +500</small>'; m.appendChild(d); later(() => d.remove(), 2200);
      if (S.leafSpawned < 2) { S.leafSpawned++; spawnItem('leaf'); }
    }

    /* ---------- 목표 달성 → 계속 도전 / 지금 마무리 ---------- */
    function reachGoal() {
      S.cleared = true; S.clearAt = S.t; commit(false);   // 기본 성공 보상은 바로 확보해요(중간에 나가도 남아요)
      if (M.boss) { SFX.play('clear'); burst(S.bot.x, S.bot.y - 60, 60, ['#fff36b', '#9ff3ff', '#ffffff', '#ff9cc0']); finalize('boss'); return; }
      SFX.play('clear'); burst(S.bot.x, S.bot.y - 60, 40, ['#fff36b', '#9ff3ff', '#ffffff', '#ff9cc0']); S.bot.jumpT = 0.7;
      if (S.left <= 0.05) { finalize('time'); return; }
      S.st = 'goal'; Input.reset(); Music.pause(); $('#cMsg', app).innerHTML = '';   // 떠 있던 알림을 지워 선택 창만 또렷하게
      overlay(`<div class="goal-card"><h1 class="res-clear">MISSION CLEAR!</h1><p class="goal-line">🗑️ ${M.goal}개를 모두 주웠어요!</p><p>남은 시간 동안 <b>최고 기록</b>에 도전해요!</p>
        <div class="btns"><button class="btn primary huge" data-k="cont" data-focus>▶ 계속 도전하기</button><button class="btn" data-k="stop">🏁 지금 마무리하기</button></div></div>`, 'small');
    }

    /* ---------- AI 보조: 학생이 가르친 약속대로만 (사람이 정한 규칙 · 학습형 AI 아님) ---------- */
    function teach() {
      if (S.st !== 'play') return; S.st = 'teach'; Input.reset(); Music.pause();
      const a = S.ai; if (!a.taught && Store.data.aiRule) { a.pick = Store.data.aiRule.pick; a.wait = Store.data.aiRule.wait; }
      overlay(`<div class="teach"><div class="t-head"><canvas width="460" height="460"></canvas><div class="t-bubble">쓰레기를 발견하면<br><b>어떻게 할까요?</b><small>가르쳐 준 대로 도와줄게요!</small></div></div>
        <div class="t-cards">
          <button class="tcard ${a.pick ? 'on' : ''}" data-r="pick"><span class="tc-pic">🗑️✋</span><b>쓰레기를 안전하게 주워요</b><i>✔</i></button>
          <button class="tcard ${a.wait ? 'on' : ''}" data-r="wait"><span class="tc-pic">🐟⏸️</span><b>물고기가 가까이 있으면<br>잠깐 기다려요</b><i>✔</i></button>
        </div>
        <p class="t-note">고른 약속만 로봇이 해요. 언제든 끄고 직접 할 수 있어요.</p>
        <div class="btns"><button class="btn" data-k="later">나중에</button><button class="btn primary huge" data-k="teachok" data-focus>🤖 이렇게 가르치기</button></div></div>`, 'wide');
      RobotArt.draw($('.teach canvas').getContext('2d'), robot);
    }
    function applyTeach(sel) {
      const a = S.ai; a.taught = true; a.pick = sel.pick; a.wait = sel.wait; a.on = sel.pick || sel.wait; a.oops = 0; a.noPickNote = false; a.warned = false;
      Store.data.aiRule = { pick: a.pick, wait: a.wait }; Store.save();
      closeOverlay(); renderAI(); SFX.play('beep');
      say(a.pick && a.wait ? '알겠어요! 주변 생명을 확인하고 주울게요' : a.pick ? '알겠어요! 쓰레기를 주울게요' : '물고기가 가까우면 알려 줄게요', 2.2);
      resume();
    }
    function renderAI() {
      const a = S.ai, el = $('#hAi', app); el.hidden = !a.taught; if (!a.taught) return;
      $('[data-k=aitog]', app).innerHTML = `🤖 AI 보조 <b>${a.on ? '켜짐' : '꺼짐'}</b>`; $('[data-k=aitog]', app).classList.toggle('on', a.on);
      $('#hRule', app).innerHTML = a.pick || a.wait ? `<span class="on">🗑️ 발견</span><em>→</em><span class="${a.wait ? 'on' : 'off'}">🐟 생명 확인</span><em>→</em><span class="${a.pick ? 'on' : 'off'}">✋ 안전하게 수거</span>` : '<span class="off">아직 가르친 약속이 없어요</span>';
      const re = $('#hRe', app); re.hidden = !((a.oops > 0 && !a.wait) || (a.noPickNote && !a.pick) || (!a.pick && !a.wait)); re.textContent = a.pick || a.wait ? '약속 고치기' : '가르치기';
    }
    function aiStep(dt) {
      const a = S.ai, b = S.bot; if (!a.on) return;
      a.lilyT -= dt; if (a.lilyT <= 0 && RV.LILY.some(e => inEll(b.x, b.y, e, 1.7) && !inEll(b.x, b.y, e))) { a.lilyT = 3; say('🌿 수초가 가까워요', 1.2); }
      a.t -= dt; if (a.t > 0) return; a.t = 1.3;   // 자동 수거는 1.3초에 한 번 · 손 닿는 범위만(학생 몫을 남겨요)
      const t = nearest(Math.min(reach(), 125 * RK), x => !RV.TRASH[x.k].gold && !RV.TRASH[x.k].big);   // 특별 쓰레기는 학생이 직접
      if (!a.pick) { if (fishNear(b.x, b.y - 10, 150)) say('🐟 물고기 조심!', 0.9); if (t && !a.noPickNote) { a.noPickNote = true; say('줍는 약속이 없어서 줍지 않아요', 2); renderAI(); } return; }
      if (!t) return;
      const f = fishNear(t.x, t.y, 110);
      if (f && a.wait) { say('⏸ 물고기가 지나가길 기다려요', 0.8); return; }
      if (f) {   // 위험한 판단: 쓰레기는 치우지만 물고기가 놀라고 점수가 없어요. 두 번이면 AI를 멈추고 약속을 고치게 해요
        scare(f, true); a.oops++; collect(t, true, true);
        if (a.oops >= 2 && !a.warned) { a.warned = true; a.on = false; banner('⚠️ 시뮬레이션 경고: 물고기가 계속 놀라요. 약속을 고쳐 볼까요?'); SFX.play('warn'); }
        else say('앗, 물고기가 놀랐어요!', 1.6);
        renderAI(); return;
      }
      collect(t, true);
    }

    /* ---------- 생물 보호 ---------- */
    function scare(f, byAI) {
      if (f.scared > 0) return; f.scared = 3; const b = S.bot, a = Math.atan2(f.y - b.y, f.x - b.x); f.vx = Math.cos(a) * 260; f.vy = Math.sin(a) * 160;
      S.fishScare++; S.combo = 0; S.safeStreak = 0; if (S.bm && S.bm.k === 'safe') S.bm.got = 0; SFX.play('splash'); ring(f.x, f.y, '#ff6b6b'); splash(f.x, f.y);
      if (!byAI) say('🐟 깜짝! 물고기 곁에서는 천천히', 1.4); updHUD();
    }
    function lifeCheck() {
      const c = Math.min(1, S.got / M.goal), L = S.life;
      const want = M.fish + Math.floor(c * 4); while (S.fish.filter(f => !f.school).length < want) { spawnFish(); S.fish[S.fish.length - 1].arrive = 0; }
      if (c >= 0.25 && !L.dragonfly.length) { L.dragonfly = [0, 1].map(i => ({ x: rand(300, 1300), y: rand(RV.L.dfly[0], RV.L.dfly[0] + 200), t: rand(0, 9), i })); news('🌱 잠자리가 돌아왔어요!'); Codex.see('life', 'dragonfly', '하천 대청소: 물이 맑아지자 돌아옴'); }
      if (c >= 0.5 && !L.duck) { L.duck = { x: RV.L.duck[0], y: RV.L.duck[1], k: pick(['mallard', 'mandarin']) }; news('🦆 오리가 헤엄쳐 와요!'); Codex.see('life', L.duck.k, '하천 대청소: 물이 맑아지자 돌아옴'); }
      if (c >= 0.75 && !L.king) { L.king = true; L.frogs = true; news('🐸 개구리와 물총새도 찾아왔어요!'); Codex.see('life', 'frog', '하천 대청소'); Codex.see('life', 'kingfisher', '하천 대청소'); }
    }

    /* ---------- 아이템 ---------- */
    function spawnItem(k) {
      for (let i = 0; i < 30; i++) { const x = rand(220, 1300), y = rand(...RV.L.itemY); if (inWater(x, y) && okSpot(x, y) && Math.hypot(x - S.bot.x, y - S.bot.y) > 160) { S.items.push({ k, x, y, t: 0 }); if (k === 'time') S.timeSpawned++; return; } }
    }
    function takeItem(it) {
      const I = RV.ITEMS[it.k]; S.itemsGot++; SFX.play('power-up'); burst(it.x, it.y - 20, 22, ['#fff36b', '#ffffff', '#9ff3ff']);
      if (it.k === 'net') S.act.net = I.dur;
      if (it.k === 'magnet') S.act.magnet = I.dur;
      if (it.k === 'time') { S.left += 5; pop(it.x, it.y - 40, '+5초', '#9ff3ff', 1.2); }
      if (it.k === 'leaf') { S.leafGot++; S.score += 300; pop(it.x, it.y - 40, '+300 🍀', '#b6ff9a', 1.2); }
      banner(`${I.ic} ${I.n}! ${I.t}`); renderItem();
    }
    let lastItem = '';
    function renderItem() {
      const a = S.act, k = [a.net > 0 ? `✨ 반짝 그물 ${Math.ceil(a.net)}초` : '', a.magnet > 0 ? `🧲 자석 ${Math.ceil(a.magnet)}초` : ''].filter(Boolean).join(' · ');
      if (k !== lastItem) { lastItem = k; const el = $('#hItem', app); el.textContent = k; el.classList.toggle('on', !!k); }
    }

    /* ---------- 효과 ---------- */
    const pop = (x, y, t, c, s = 1) => S.pops.push({ x: clamp(x, 110, 1490), y: Math.max(60, y), t: 0, txt: t, c, s });
    const ring = (x, y, c) => S.fx.push({ kind: 'ring', x, y, t: 0, life: 0.6, c });
    const splash = (x, y) => { for (let i = 0; i < 12; i++) S.fx.push({ kind: 'drop', x, y, vx: rand(-120, 120), vy: rand(-260, -80), t: 0, life: rand(0.4, 0.7) }); };
    const burst = (x, y, n, cs) => { for (let i = 0; i < n; i++) { const a = rand(0, 6.28), s = rand(60, 220); S.fx.push({ kind: 'spark', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 60, t: 0, life: rand(0.3, 0.6), c: pick(cs) }); } };
    function say(t, sec) { S.bot.say = t; S.bot.sayT = sec; }
    function news(t) { const m = $('#cMsg', app); const d = document.createElement('div'); d.className = 'news'; d.textContent = t; m.appendChild(d); SFX.play('bloom'); later(() => d.remove(), 2200); }
    function banner(t) { const m = $('#cMsg', app); m.querySelectorAll('.banner').forEach(x => x.remove()); const d = document.createElement('div'); d.className = 'banner'; d.textContent = t; m.appendChild(d); later(() => d.remove(), 2000); }

    /* ---------- HUD ---------- */
    let lastHud = '';
    const PHASE_N = { 1: '1단계 · 준비 운동', 2: '2단계 · 본격 대청소', 3: '🔥 FEVER TIME' };
    let lastEv = '';
    function renderEv() {
      const fe = $('#hFev', app), on = S.phase === 3 && S.st !== 'ready'; fe.classList.toggle('on', on); if (on) fe.firstChild.style.width = clamp(S.left / GAME_CFG.river.feverSec, 0, 1) * 100 + '%';
      const ev = S.ev, E = ev && RV.EVENTS[ev.k];
      const txt = !ev ? '' : ev.k === 'bonus' && S.bm ? `🎯 ${S.bm.n} <b>${S.bm.got}/${S.bm.need}</b> · ${Math.ceil(S.bm.left)}초` : ev.st === 'warn' ? `${E.ic} ${E.n} 곧 시작!` : `${E.ic} ${E.n}${ev.dur ? ' · ' + Math.max(0, Math.ceil(ev.dur - ev.t)) + '초' : ''}`;
      if (txt !== lastEv) { lastEv = txt; const el = $('#hEv', app); el.innerHTML = txt; el.classList.toggle('on', !!txt); }
    }
    function updHUD() {
      const c = Math.min(1, S.got / (M.endless ? 40 : M.goal)), key = [S.boss ? [S.boss.ph, S.boss.n, Math.ceil(S.boss.gauge)].join() : '', S.flow, Math.ceil(S.left), S.score, S.got, S.combo, S.phase, S.cleared, S.bonusT > 0].join('|'); if (key === lastHud) return; lastHud = key;
      $('#hTime', app).textContent = Math.max(0, Math.ceil(S.left)); $('#hTime', app).parentElement.classList.toggle('low', S.left <= 10 && S.st === 'play');
      $('#hScore', app).textContent = S.score.toLocaleString(); $('#hGot', app).textContent = S.got; $('#hClean', app).style.width = (c * 100) + '%';
      $('#hGoal', app).textContent = M.endless ? '∞' : S.cleared ? `${M.goal} ✔` : M.goal;
      if (S.boss) { const B = S.boss; $('#hGot', app).textContent = B.ph === 3 ? Math.round(100 - B.gauge) + '%' : B.n; $('#hGoal', app).textContent = B.ph === 3 ? '정화' : `${B.ph === 1 ? M.boss.p1 : M.boss.p2}`; $('#hClean', app).style.width = ((B.ph === 1 ? B.n / M.boss.p1 : B.ph === 2 ? 1 + B.n / M.boss.p2 : 2 + (100 - B.gauge) / 100) / 3 * 100) + '%'; }
      if (S.boss) { const B = S.boss, prog = B.ph === 1 ? B.n / M.boss.p1 / 3 : B.ph === 2 ? 1 / 3 + B.n / M.boss.p2 / 3 : 2 / 3 + (100 - B.gauge) / 300;
        $('#hBossBar', app).style.width = ((1 - prog) * 100) + '%'; $('#hBossPh', app).textContent = ['', `PHASE 1 · 오염의 시작 — 쓰레기 ${B.n}/${M.boss.p1}`, `PHASE 2 · 거센 역류 — 쓰레기 ${B.n}/${M.boss.p2}`, `PHASE 3 · 최후의 정화 — 오염 ${Math.ceil(B.gauge)}%`][B.ph]; $('#hBossN', app).textContent = B.ph === 3 ? '거대 오염 덩어리' : '거대 쓰레기 소용돌이'; }
      const cb = $('#hCombo', app); cb.innerHTML = S.combo >= 2 ? `COMBO <b>×${S.combo}</b>${S.bonusT > 0 ? ' 🔥' : ''}` : ''; cb.classList.toggle('on', S.combo >= 2);
      const ph = $('#hPhase', app); ph.textContent = S.st === 'ready' || S.st === 'count' ? '' : S.boss ? ''  : M.endless ? `∞ LEVEL ${S.lvl + 1}` : PHASE_N[S.phase] + (S.flow < 0 ? ' · ⬅ 역류' : ''); ph.classList.toggle('hot', S.phase === 3);
    }

    /* ---------- 한 프레임 ---------- */
    function update(dt) {
      if (S.st !== 'play') { animLife(dt); if (S.bot.jumpT > 0) S.bot.jumpT -= dt; return; }
      S.t += dt; S.left -= dt;
      /* 단계: 시간 연장을 받아도 단계가 다시 바뀌거나 FEVER가 끝없이 가지 않게 '진행한 시간' 기준 */
      const p1 = M.endless ? M.endless.every : M.boss ? 1e9 : M.time * 25 / 90, fev = stageN === 1 || M.endless || M.boss ? 1e9 : M.time - 20, ph = S.t < p1 ? 1 : S.t < fev ? 2 : 3;
      if (ph !== S.phase) { S.phase = ph; if (ph === 2) { banner('🌊 2단계! 물살이 조금씩 빨라져요'); if (M.whirl && !S.whirlNote) { S.whirlNote = true; later(() => banner('🌀 소용돌이가 생겼어요! 빙글빙글 구역 조심'), 2100); } }
        if (ph === 3 && !S.feverShown) { S.feverShown = true; gameEl.classList.add('fever'); if (S.ev && S.ev.k !== 'bonus') endEvent(); const m = $('#cMsg', app), d = document.createElement('div'); d.className = 'fever-lab'; d.innerHTML = Assets.ok('a3-x-fever') ? `<img src="${Assets.url('a3-x-fever')}" alt="FEVER!">` : 'FEVER!'; m.appendChild(d); later(() => d.remove(), 760); SFX.play('fever'); Music.mode('fever'); } }   // 0.18초 안에 등장 · 0.75초에 사라짐 · 조작은 멈추지 않아요
      const curK = S.phase === 1 ? 0.8 : S.phase === 2 ? 0.9 + 0.25 * clamp((S.t - p1) / (fev - p1), 0, 1) : 1.35;
      const cur = M.current * curK * (M.endless ? 1 + 0.1 * S.lvl : 1);
      stageStep(dt);
      S.bonusT = Math.max(0, S.bonusT - dt); if (S.bonusT <= 0 && S.combo < 10) S.comboBonusUsed = S.combo >= 10;
      const b = S.bot;
      /* 로봇 이동: 가속·감속 + 물살 + 소용돌이 */
      let ix = Input.x, iy = Input.y; const il = Math.hypot(ix, iy); if (il > 1) { ix /= il; iy /= il; }
      if (Input.takeBoost() && b.boostCd <= 0) { b.boostT = 1.4; b.boostCd = BCD; SFX.play('boost'); }
      if (Input.takeSp()) spFire();
      spStep(dt);
      b.boostT = Math.max(0, b.boostT - dt); b.boostCd = Math.max(0, b.boostCd - dt);
      let sp = mvp.sp * (b.boostT > 0 ? 1.65 : 1);
      const lily = RV.LILY.findIndex(e => inEll(b.x, b.y, e)), rock = RV.ROCK.some(e => inEll(b.x, b.y, e));
      if (lily >= 0) sp *= 0.45; if (rock) sp *= mvp.rock;
      let wx = 0, wy = 0; const W = whirls(), wi = W.findIndex(w => Math.hypot(b.x - w.x, b.y - w.y) < w.r);
      if (wi >= 0) { const w = W[wi], dx = b.x - w.x, dy = b.y - w.y, d = Math.hypot(dx, dy) || 1, k = 1 - d / w.r; sp *= 0.72; wx = (-dy / d) * 150 * k - dx / d * 30 * k; wy = (dx / d) * 150 * k - dy / d * 30 * k; }
      if (S.boss && S.boss.ph === 2) { const C = S.boss.core, dx = b.x - C.x, dy = (b.y - C.y) * 1.7, d = Math.hypot(dx, dy) || 1;   // 거대 소용돌이: 로봇을 끌어당겨요(부스터로 빠져나와요)
        if (d < 260) { const k = 1 - d / 260; wx += -dx / d * 120 * k + (-dy / d) * 90 * k; wy += -dy / d * 70 * k + (dx / d) * 50 * k; if (b.boostT <= 0) sp *= 0.85; if (!b.giantNote) { b.giantNote = 1; say('🌀 거대 소용돌이가 끌어당겨요! ⚡부스터', 1.6); } } else b.giantNote = 0;
        if (d < 80) { b.x = C.x + dx / d * 82; b.y = C.y + dy / d * 82 / 1.7; S.combo = 0; } }
      if (wi !== b.inWhirl) { if (wi >= 0) { say('🌀 소용돌이! 힘껏 빠져나가요', 1.3); SFX.play('splash'); } b.inWhirl = wi; }
      const kk = 1 - Math.exp(-dt * (il > 0.1 ? 7 : 5));
      b.vx = lerp(b.vx, ix * sp, kk); b.vy = lerp(b.vy, iy * sp * 0.8, kk);
      const drift = cur * zoneAt(b.y).k * rapidK(b.y) * mvp.drift * 0.6 * S.flow;
      let nx = b.x + (b.vx + drift + wx) * dt, ny = b.y + (b.vy + wy) * dt;
      if (inWater(nx, ny)) { b.x = nx; b.y = ny; } else if (inWater(nx, b.y)) { b.x = nx; b.vy *= 0.3; } else if (inWater(b.x, ny)) { b.y = ny; b.vx *= 0.3; } else { b.vx *= 0.2; b.vy *= 0.2; }
      if (Math.abs(b.vx) > 20) b.face = b.vx > 0 ? 1 : -1;
      const moving = Math.hypot(b.vx, b.vy) > 30; b.ft += dt;
      if (moving) { S.trail.push({ x: b.x - b.face * 18, y: b.y - 4, t: 0 }); if (S.trail.length > 26) S.trail.shift(); } S.trail.forEach(p => { p.t += dt; }); if (moving && b.ft > (robot.move === 'legs' ? 0.16 : 0.12)) { b.ft = 0; b.frame++; if (Math.random() < 0.5) S.fx.push({ kind: 'rip', x: b.x - b.face * 30, y: b.y, t: 0, life: 0.8 }); }
      if (rock && moving && robot.move === 'wheel' && (b.inRockSfx -= dt) <= 0) { b.inRockSfx = 1.2; say('덜컹덜컹! 바위는 천천히', 1); }
      if (lily !== b.inLily) { if (lily >= 0) { S.reedHits++; S.combo = 0; S.safeStreak = 0; if (S.bm && S.bm.k === 'safe') S.bm.got = 0; SFX.play('warn'); say('🌿 수초를 지켜 주세요! 화살표 쪽으로', 1.6); ring(b.x, b.y, '#7dff7a'); b.lilyArrow = 1.8; updHUD(); } b.inLily = lily; }
      b.lilyArrow = Math.max(0, b.lilyArrow - dt);
      if (b.sayT > 0) b.sayT -= dt; if (b.jumpT > 0) b.jumpT -= dt;
      if (b.grab) { b.grab.t += dt; if (b.grab.t > 0.32) b.grab = null; }
      if (Input.takeAct()) tryCollect();
      if (S.st !== 'play') return;   // 줍다가 목표 달성(선택 창) → 이 프레임은 여기까지
      /* 쓰레기: 종류마다 다르게 흘러요 */
      const mag = S.act.magnet > 0 ? handPt() : null;
      S.trash.forEach(t => { if (t.got) { t.gT += dt; return; } t.t += dt; if (t.pop < 1) { t.pop = Math.min(1, t.pop + dt * 1.5); return; }
        const T = RV.TRASH[t.k]; t.x += cur * zoneAt(t.y).k * rapidK(t.y) * T.sp * dt * S.flow; if (t.hitT > 0) t.hitT -= dt; t.ph += dt * 2; t.rot += t.vr * dt;
        if (T.wave) { const ny2 = t.y0 + Math.sin(t.t * 2.6) * 30; if (inPoly(clamp(t.x, 5, 1595), ny2, RV.WATER)) t.y = ny2; }
        if (t.out > 0) t.out -= dt;
        if (t.vy) { const ny3 = t.y + t.vy * dt; if (inPoly(clamp(t.x, 5, 1595), ny3, RV.WATER)) { t.y = ny3; t.y0 = ny3; } else t.vy *= -1; }
        if (t.orbit && S.boss) { const C0 = S.boss.core; t.oa += dt * 0.9; t.x = C0.x + Math.cos(t.oa) * t.or; t.y = C0.y + Math.sin(t.oa) * t.or * 0.55; t.y0 = t.y; return; }
        const w = W.find(w => Math.hypot(t.x - w.x, t.y - w.y) < w.r);
        if (w && t.out <= 0) { const a = Math.atan2(t.y - w.y, t.x - w.x) + 1.5 * dt, r = Math.max(28, Math.hypot(t.x - w.x, t.y - w.y) - 10 * dt); t.x = w.x + Math.cos(a) * r; t.y = w.y + Math.sin(a) * r; t.y0 = t.y; t.whirlT += dt;
          if (t.whirlT > 2.6) { t.out = 4; t.whirlT = 0; t.x = w.x + Math.cos(a) * (w.r + 6); t.y = w.y + Math.sin(a) * (w.r + 6); t.y0 = t.y; } }
        if (S.sp.on > 0 && !T.big && !t.orbit) { const h = handPt(), d = Math.hypot(h.x - t.x, h.y - t.y), R2 = baseReach * 2.5 + 120; if (d < R2 && d > 10) { const k3 = 520 * (1 - d / R2 * 0.5); t.x += (h.x - t.x) / d * k3 * dt; t.y += (h.y - t.y) / d * k3 * dt; t.y0 = t.y; t.sucked = 1; } }
        if (mag && !T.big && !fishNear(t.x, t.y, 110) && !RV.LILY.some(e => inEll(t.x, t.y, e, 1.2))) { const d = Math.hypot(mag.x - t.x, mag.y - t.y); if (d < 300 && d > 20) { t.x += (mag.x - t.x) / d * 170 * dt; t.y += (mag.y - t.y) / d * 170 * dt; t.y0 = t.y; } }
        if (t.x > 20 && !inPoly(t.x, t.y, RV.WATER)) { t.outT = (t.outT || 0) + dt; const a = Math.atan2(RV.L.center[1] - t.y, RV.L.center[0] - t.x); t.x += Math.cos(a) * 30 * dt; t.y += Math.sin(a) * 60 * dt; t.y0 = t.y; if (t.outT > 1.6) { t.got = true; t.gT = 0; t.sink = 1; S.lost++; } } else t.outT = 0; });   // 물가 바위에 닿으면 가운데로 밀리다가, 못 돌아오면 떠내려가요
      S.trash = S.trash.filter(t => { if (t.got && t.gT > 0.4) return false; if (!t.got && t.x > 1650) { S.lost++; return false; } if (!t.got && t.x < -90 && S.flow < 0) return false; return true; });
      S.spawnT -= dt; const maxT = M.maxTrash + (S.phase === 3 ? 3 : 0);
      if (S.spawnT <= 0 && S.trash.filter(t => !t.got).length < maxT) { S.spawnT = M.spawn / (M.endless ? 1 + 0.15 * S.lvl : 1) * (S.boss && S.boss.ph === 3 ? 2 : 1) * (S.phase === 1 ? 1.15 : S.phase === 3 ? 0.65 : 1) * rand(0.7, 1.3); spawnTrash(); }
      /* 물고기 */
      S.fish.forEach(f => { f.t += dt; f.arrive = Math.min(1, f.arrive + dt);
        if (f.scared > 0) { f.scared -= dt; f.vx *= 0.97; f.vy *= 0.97; }
        else if (f.school) { f.vx = f.school * 115; f.vy = Math.sin(f.t * 2) * 30; }
        else { if (Math.hypot(f.tx - f.x, f.ty - f.y) < 20 || Math.random() < dt * 0.15) { for (let i = 0; i < 10; i++) { const x = rand(120, 1400), y = rand(...RV.L.fishY); if (inWater(x, y)) { f.tx = x; f.ty = y; break; } } }
          const a = Math.atan2(f.ty - f.y, f.tx - f.x); f.vx = lerp(f.vx, Math.cos(a) * 70, dt * 1.5); f.vy = lerp(f.vy, Math.sin(a) * 40, dt * 1.5); }
        if (f.scared <= 0) { const rd = Math.hypot(f.x - b.x, f.y - (b.y - 10)); if (rd < 120) { const ra = Math.atan2(f.y - (b.y - 10), f.x - b.x), k2 = (120 - rd) / 120; f.vx += Math.cos(ra) * 260 * k2 * dt * 4; f.vy += Math.sin(ra) * 160 * k2 * dt * 4; if (!f.school) { f.tx = f.x + Math.cos(ra) * 200; f.ty = f.y + Math.sin(ra) * 120; } } }   // 로봇이 다가오면 물고기가 스스로 비켜요
        const nx2 = f.x + f.vx * dt, ny2 = f.y + f.vy * dt;
        if (f.school) { f.x = nx2; if (inWater(clamp(nx2, 40, 1560), ny2)) f.y = ny2; }
        else if (inWater(nx2, ny2)) { f.x = nx2; f.y = ny2; } else { f.vx *= -1; f.vy *= -1; f.tx = RV.L.center[0]; f.ty = RV.L.center[1]; }
        f.jump -= dt; if (f.jump <= 0 && f.jt < 0 && f.scared <= 0) { f.jt = 0; f.jump = rand(6, 14); } if (f.jt >= 0) { f.jt += dt; if (f.jt > 0.9) { f.jt = -1; splash(f.x, f.y); } }
        /* 로봇이 물고기 쪽으로 '빠르게 달려들 때'만 놀라요. 물고기가 먼저 다가온 것은 학생 잘못이 아니에요 */
        const dx = f.x - b.x, dy = f.y - (b.y - 10), d = Math.hypot(dx, dy) || 1, toward = (b.vx * dx + b.vy * dy) / d;
        if (f.scared <= 0 && d < 70 && Math.hypot(b.vx, b.vy) > 150 && toward > 110) scare(f, false); });
      S.fish = S.fish.filter(f => !f.school || (f.x > -400 && f.x < 2000));
      if (M.school && S.phase >= 2) { S.nextSchool -= dt; if (S.nextSchool <= 0) { S.nextSchool = rand(18, 24); spawnSchool(); } }
      /* 아이템 */
      S.act.net = Math.max(0, S.act.net - dt); S.act.magnet = Math.max(0, S.act.magnet - dt); renderItem();
      S.nextItem -= dt;
      if (S.nextItem <= 0) { S.nextItem = M.item; if (!S.items.some(i => i.k !== 'leaf')) { const c = ['net', 'magnet']; if (S.timeSpawned < 2 && S.left < 50 && S.phase >= 2) c.push('time', 'time'); spawnItem(pick(c)); } }
      S.items.forEach(it => { it.t += dt; }); S.items = S.items.filter(it => it.t < 10);
      const got = S.items.find(it => Math.hypot(it.x - b.x, it.y - (b.y - 30)) < 75); if (got) { S.items = S.items.filter(x => x !== got); takeItem(got); }
      eventStep(dt);
      if (S.ai.taught) aiStep(dt);
      animLife(dt);
      if (S.shake > 0) S.shake = Math.max(0, S.shake - dt);
      if (S.st === 'play' && S.left <= 0 && !(S.boss && S.boss.final)) { S.left = 0; finalize('time'); }
      S.boostShow = b.boostCd > 0 ? Math.ceil(b.boostCd) : 0; updHUD(); updButtons(); renderEv();
    }
    function animLife(dt) {
      S.fx.forEach(p => { p.t += dt; if (p.vx !== undefined) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 520 * dt; } }); S.fx = S.fx.filter(p => p.t < p.life);
      S.pops.forEach(p => { p.t += dt; p.y -= 40 * dt; }); S.pops = S.pops.filter(p => p.t < 1);
      const L = S.life; L.dragonfly.forEach(d => { d.t += dt; d.x += Math.cos(d.t * 0.9 + d.i) * 70 * dt; d.y += Math.sin(d.t * 1.7 + d.i) * 40 * dt; d.x = clamp(d.x, 200, 1400); d.y = clamp(d.y, ...RV.L.dfly); });
      if (L.duck) { L.duck.x += 34 * dt; if (L.duck.x > RV.L.duck[2]) L.duck.x = RV.L.duck[0]; }
    }
    let lastAct = '';
    function updButtons() {
      const t = nearest(reach()), f = t && fishNear(t.x, t.y, 75), st = blobNear() ? 'ready' : !t ? 'idle' : f ? 'wait' : 'ready', btn = $('#act', app);
      if (st !== lastAct) { lastAct = st; btn.className = 'actbtn ' + st; btn.querySelector('b').textContent = st === 'wait' ? '잠깐!' : '줍기'; btn.querySelector('.ai-ic').textContent = st === 'wait' ? '🐟' : '🗑️'; }
      const bb = $('#boost', app); bb.classList.toggle('cool', S.bot.boostCd > 0); bb.style.setProperty('--cd', (S.bot.boostCd / BCD).toFixed(2));
      if (spOK()) { const sb = $('#spc', app), full = S.sp.g >= 100; sb.classList.toggle('full', full && S.sp.on <= 0); sb.classList.toggle('on', S.sp.on > 0); sb.style.setProperty('--g', (S.sp.on > 0 ? S.sp.on / 3 : S.sp.g / 100).toFixed(2)); }
    }

    /* ---------- 그리기 ---------- */
    let murk = null;
    function makeMurk() { const c = document.createElement('canvas'); c.width = 1600; c.height = 900; const m = c.getContext('2d');
      m.filter = 'blur(18px)';
      m.beginPath(); RV.WATER.forEach(([x, y], i) => i ? m.lineTo(x, y) : m.moveTo(x, y)); m.closePath(); m.fillStyle = 'rgb(112,98,60)'; m.fill(); m.filter = 'none'; m.save(); m.clip();
      for (let i = 0; i < 70; i++) { m.fillStyle = `rgba(${rand(60, 100) | 0},${rand(70, 90) | 0},${rand(30, 50) | 0},${rand(0.2, 0.5)})`; m.beginPath(); m.ellipse(rand(0, 1600), rand(...RV.L.murk), rand(30, 140), rand(8, 26), 0, 0, 6.28); m.fill(); }
      m.restore(); return c; }
    function draw() {
      const T = now(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 1600, 900);
      if (S.shake > 0 && !Store.data.settings.lowSpec && Store.data.settings.fx !== 'low') g.translate(Math.sin(T * 90) * 6 * S.shake / 0.35, Math.cos(T * 70) * 4 * S.shake / 0.35);
      if (Assets.ok(RV.bg)) g.drawImage(IMG[RV.bg], 0, 0, 1600, 900); else { g.fillStyle = '#4aa3c8'; g.fillRect(0, 0, 1600, 900); }
      const clean = Math.min(1, S.got / (M.endless ? 40 : M.goal));
      /* 소용돌이 */
      whirls().forEach(w => { const near = Math.hypot(S.bot.x - w.x, S.bot.y - w.y) < w.r + 140, im = IMG['a3-x-whirl4'];
        g.save(); g.translate(w.x, w.y); g.scale(1, 0.6); g.rotate(-T * 1.8); g.globalAlpha = near ? 0.95 : 0.8;
        if (im) { const d = w.r * 2.3; g.drawImage(im, -d / 2, -d / 2 * im.naturalHeight / im.naturalWidth * 1.4, d, d * im.naturalHeight / im.naturalWidth * 1.4); } g.restore();
        if (near) { g.font = 'bold 24px sans-serif'; g.textAlign = 'center'; g.lineWidth = 5; g.strokeStyle = 'rgba(0,40,60,.8)'; g.strokeText('🌀 소용돌이', w.x, w.y - w.r * 0.6 - 10); g.fillStyle = '#fff'; g.fillText('🌀 소용돌이', w.x, w.y - w.r * 0.6 - 10); } });
      /* 수초 보호 구역(선생님이 주신 수초 그림) */
      if (RV.reeds) RV.LILY.forEach((e, i) => { for (let k = -1; k <= 1; k++) Kit.sprite(g, 'a3-x-reeds', e.x + k * e.rx * 0.55, e.y + 14 + Math.abs(k) * 4, 64 - Math.abs(k) * 10, { flip: (i + k) % 2 === 0 }); });
      /* 물고기(물속) */
      S.fish.forEach(f => { const jump = f.jt >= 0 ? Math.sin(f.jt / 0.9 * Math.PI) * 70 : 0, w = 76;
        g.save(); g.globalAlpha = (jump ? 1 : 0.78) * f.arrive; g.translate(f.x, f.y - jump); g.scale(f.vx < 0 ? -1 : 1, 1); g.rotate(jump ? (f.jt < 0.45 ? -0.5 : 0.5) : Math.sin(f.t * 6) * 0.06);
        if (Assets.ok('fish')) g.drawImage(IMG.fish, -w / 2, -w * 0.3, w, w * 0.6); g.restore();
        if (robot.tool === 'thermal' && Math.hypot(f.x - S.bot.x, f.y - S.bot.y) < 190) { g.strokeStyle = 'rgba(255,110,110,.55)'; g.setLineDash([6, 6]); g.lineWidth = 3; g.beginPath(); g.arc(f.x, f.y, 62, 0, 6.28); g.stroke(); g.setLineDash([]); } });
      if (!murk) murk = makeMurk(); g.globalAlpha = 0.58 * (1 - clean); g.drawImage(murk, Math.sin(T * 0.3) * 6, 0); g.globalAlpha = 1;
      /* 수초 보호 구역 */
      RV.LILY.forEach(e => { const d = Math.hypot(S.bot.x - e.x, S.bot.y - e.y), a = clamp(1 - (d - 120) / 220, 0.12, 0.85);
        g.strokeStyle = `rgba(140,255,140,${a})`; g.lineWidth = 3; g.setLineDash([10, 8]); g.lineDashOffset = -T * 20; g.beginPath(); g.ellipse(e.x, e.y, e.rx, e.ry, 0, 0, 6.28); g.stroke(); g.setLineDash([]);
        if (a > 0.5) { g.font = 'bold 24px sans-serif'; g.textAlign = 'center'; g.fillStyle = `rgba(255,255,255,${a})`; g.fillText('🌿 수초', e.x, e.y - e.ry - 8); } });
      for (let i = 0; i < 26; i++) { const y = RV.L.spark[0] + (i * 47) % RV.L.spark[1], z = zoneAt(y), x = (i * 131 + T * 30 * z.k * (S.phase === 3 ? 2.2 : 1) * (S.ev && S.ev.k === 'rapid' && z.id === 'mid' ? 2.5 : 1)) % 1600; if (!inPoly(x, y, RV.WATER)) continue; g.globalAlpha = (0.25 + 0.5 * clean) * (0.5 + 0.5 * Math.sin(T * 3 + i)); g.fillStyle = '#fff'; g.fillRect(x, y, 14, 2); }
      g.globalAlpha = 1;
      if (S.trail.length > 2) { g.save(); g.lineCap = 'round'; for (let i = 1; i < S.trail.length; i++) { const p0 = S.trail[i - 1], p1 = S.trail[i], a = Math.max(0, 0.35 - p1.t * 0.5); if (a <= 0) continue; g.strokeStyle = `rgba(255,255,255,${a})`; g.lineWidth = 4 + i * 0.5; g.beginPath(); g.moveTo(p0.x, p0.y); g.lineTo(p1.x, p1.y); g.stroke(); } g.restore(); }
      drawBossLayer(T);
      S.fx.filter(p => p.kind === 'rip').forEach(p => { const k = p.t / p.life; g.strokeStyle = `rgba(255,255,255,${0.5 * (1 - k)})`; g.lineWidth = 2; g.beginPath(); g.ellipse(p.x, p.y, 20 + 50 * k, 6 + 14 * k, 0, 0, 6.28); g.stroke(); });
      const L = S.life;
      if (L.frogs && Assets.ok('frog')) { RV.L.frogs.forEach(([x, y], i) => g.drawImage(IMG.frog, x, y, 64 - i * 4, 50 - i * 3)); }
      if (L.king && Assets.ok('kingfisher')) g.drawImage(IMG.kingfisher, RV.L.king[0], RV.L.king[1], 80, 76);
      if (L.duck && Assets.ok(L.duck.k)) { g.save(); g.translate(L.duck.x, L.duck.y + Math.sin(T * 2) * 3); g.drawImage(IMG[L.duck.k], -50, -62, 100, 72); g.restore(); }
      /* 아이템 */
      S.items.forEach(it => { const I = RV.ITEMS[it.k], s = 1 + Math.sin(T * 6) * 0.08, fade = it.t > 8 ? 0.5 + 0.5 * Math.sin(T * 20) : 1; g.save(); g.globalAlpha = fade; g.translate(it.x, it.y - 20); g.scale(s, s);
        const gr = g.createRadialGradient(0, 0, 4, 0, 0, 50); gr.addColorStop(0, it.k === 'leaf' ? 'rgba(210,255,190,1)' : 'rgba(255,255,200,1)'); gr.addColorStop(1, 'rgba(255,215,60,0)'); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 50, 0, 6.28); g.fill();
        if (!Kit.sprite(g, 'a3-i-' + it.k, 0, 0, 70, { center: 1 })) { g.font = '44px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(I.ic, 0, 0); } g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'bold 20px sans-serif'; g.lineWidth = 5; g.strokeStyle = 'rgba(0,40,30,.8)'; g.strokeText(I.n, 0, 44); g.fillStyle = '#fff'; g.fillText(I.n, 0, 44); g.restore(); });
      /* 물살 표시: 가운데 물길은 빠르게, 급류 땐 화살표 */
      const rap = S.ev && S.ev.k === 'rapid' && S.ev.st === 'on';
      if (rap || (S.ev && S.ev.k === 'rapid')) { const on = rap ? 1 : 0.45; for (let i = 0; i < 6; i++) { const x = ((i * 300 + T * 320) % 1900) - 150, y = 390 + (i % 3) * 52; if (!inPoly(clamp(x, 5, 1595), y, RV.WATER)) continue; Kit.sprite(g, i % 2 ? 'a3-x-rapid2' : 'a3-x-rapid3', x, y, 64, { center: 1, alpha: 0.8 * on }); } }
      if (S.phase === 3 && S.st === 'play') {   // FEVER: 화면 양쪽 가장자리 속도선(번쩍임 없이)
        g.save(); g.lineCap = 'round'; for (let i = 0; i < 16; i++) { const side = i % 2, y = 120 + ((i * 97 + T * 30) % 700), len = 60 + (i * 37) % 90, sp = (T * 900 + i * 200) % 260, x0 = side ? 1600 - sp : sp - len;
          g.strokeStyle = i % 3 ? 'rgba(255,236,170,.45)' : 'rgba(255,255,255,.55)'; g.lineWidth = 3 + (i % 3); g.beginPath(); g.moveTo(x0, y); g.lineTo(x0 + len, y); g.stroke(); } g.restore(); }
      /* 쓰레기 · 로봇 */
      const items = S.trash.map(t => ({ y: t.y, t })); items.push({ y: S.bot.y, bot: 1 }); items.sort((a, b) => a.y - b.y);
      const near = S.st === 'play' ? nearest(reach()) : null, aiR = S.ai.on && S.ai.pick ? Math.min(reach(), 125) : 0;
      items.forEach(it => { if (it.bot) drawBot(T); else drawTrash(it.t, T, it.t === near, aiR && reachable(it.t) && Math.hypot(it.t.x - handPt().x, it.t.y - handPt().y) < aiR); });
      if (robot.tool === 'thermal' && S.st === 'play') { const t = nearest(2000); if (t) { const b = S.bot, a = Math.atan2(t.y - (b.y - 60), t.x - b.x), r = 95; g.save(); g.translate(b.x + Math.cos(a) * r, b.y - 60 + Math.sin(a) * r); g.rotate(a); g.fillStyle = 'rgba(255,170,40,.9)'; g.beginPath(); g.moveTo(16, 0); g.lineTo(-10, -11); g.lineTo(-10, 11); g.closePath(); g.fill(); g.restore(); } }
      /* 수초 밖으로 나가는 화살표 */
      if (S.bot.lilyArrow > 0 && S.bot.inLily >= 0) { const e = RV.LILY[S.bot.inLily], b = S.bot, a = Math.atan2(b.y - e.y || -1, b.x - e.x); g.save(); g.translate(b.x + Math.cos(a) * 110, b.y - 30 + Math.sin(a) * 60); g.rotate(a); g.fillStyle = '#7dff7a'; g.strokeStyle = '#1d3b2a'; g.lineWidth = 4; g.beginPath(); g.moveTo(34, 0); g.lineTo(-10, -22); g.lineTo(-10, 22); g.closePath(); g.stroke(); g.fill(); g.restore(); }
      S.fx.forEach(p => { const k = p.t / p.life;
        if (p.kind === 'ring') { g.strokeStyle = p.c; g.globalAlpha = 1 - k; g.lineWidth = 5; g.beginPath(); g.arc(p.x, p.y, 20 + 70 * k, 0, 6.28); g.stroke(); }
        if (p.kind === 'drop') { g.globalAlpha = 1 - k; g.fillStyle = '#e6fbff'; g.beginPath(); g.arc(p.x, p.y, 4, 0, 6.28); g.fill(); }
        if (p.kind === 'splash') { g.globalAlpha = 1; Kit.sprite(g, 'a3-x-splash' + Math.min(4, Math.floor(k * 5)), p.x, p.y, 70); }
        if (p.kind === 'spark') { g.globalAlpha = 1 - k; g.fillStyle = p.c; g.beginPath(); g.arc(p.x, p.y, 4, 0, 6.28); g.fill(); } });
      g.globalAlpha = 1;
      L.dragonfly.forEach(d => { if (!Assets.ok('dragonfly')) return; g.save(); g.translate(d.x, d.y - 120); g.scale(Math.cos(d.t * 0.9 + d.i) < 0 ? -1 : 1, 1); g.drawImage(IMG.dragonfly, -36, -18 + Math.sin(d.t * 30) * 1.5, 72, 36); g.restore(); });
      g.textAlign = 'center'; g.textBaseline = 'middle';
      S.pops.forEach(p => { g.globalAlpha = 1 - p.t; g.font = `900 ${Math.round(34 * p.s)}px sans-serif`; g.lineWidth = 6; g.strokeStyle = 'rgba(0,40,60,.8)'; g.strokeText(p.txt, p.x, p.y); g.fillStyle = p.c; g.fillText(p.txt, p.x, p.y); });
      g.globalAlpha = 1;
      drawSpecial(T);
      if (S.cleanFx > 0) { const k = clamp(S.cleanFx / 1.6, 0, 1), r = 1900 * (1 - k); g.save(); const gr = g.createRadialGradient(S.bot.x, S.bot.y, Math.max(1, r - 260), S.bot.x, S.bot.y, r + 10); gr.addColorStop(0, 'rgba(160,240,255,0)'); gr.addColorStop(0.8, 'rgba(200,250,255,.55)'); gr.addColorStop(1, 'rgba(160,240,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 1600, 900); g.restore(); }
      g.setTransform(1, 0, 0, 1, 0, 0);
    }
    function drawBig(t, T) {   // 대형 쓰레기(녹슨 드럼통·버려진 그물) + 남은 횟수
      const x = t.x, y = t.y + Math.sin(t.ph) * 3, k = t.got ? Math.max(0, 1 - t.gT / 0.35) : 1, sh = t.hitT > 0 ? Math.sin(t.hitT * 60) * 5 : 0;
      g.save(); g.translate(x + sh, y); g.scale(k, k); Kit.sprite(g, t.img, 0, 50, 118); g.restore(); if (t.got) return;
      for (let i = 0; i < 2; i++) { g.fillStyle = i < 2 - t.hp ? '#9be15d' : 'rgba(255,255,255,.85)'; g.strokeStyle = '#1d3b2a'; g.lineWidth = 3; g.beginPath(); g.arc(x - 14 + i * 28, y - 82, 11, 0, 6.28); g.fill(); g.stroke(); }
      g.font = 'bold 22px sans-serif'; g.textAlign = 'center'; g.lineWidth = 5; g.strokeStyle = 'rgba(0,40,30,.85)'; g.strokeText('대형 쓰레기 · 두 번!', x, y - 104); g.fillStyle = '#fff'; g.fillText('대형 쓰레기 · 두 번!', x, y - 104);
    }
    function drawTrash(t, T, isNear, aiMark) {
      const TT = RV.TRASH[t.k]; if (TT.big) { drawBig(t, T); if (isNear && !t.got) { g.strokeStyle = '#fff36b'; g.lineWidth = 5; g.beginPath(); g.arc(t.x, t.y, 90, 0, 6.28); g.stroke(); } return; }
      const im = t.rare && RARE[t.rare].img ? rareImg(t.rare) : IMG[t.img || TT.img] || IMG[TT.img]; if (!im && !t.rare) return; const k = t.got ? Math.max(0, 1 - t.gT / 0.35) : 1;
      if (t.chunk) { drawChunk(t, T, isNear); return; }
      let x = t.x, y = t.y + Math.sin(t.ph) * 4; if (t.got && !t.sink) { x = lerp(t.x, S.bot.x, 1 - k); y = lerp(y, S.bot.y - 60 * RK, 1 - k); }
      const nw = im ? im.naturalWidth || im.width : 1, nh = im ? im.naturalHeight || im.height : 1, h = (TT.gold ? 92 : t.rare ? 74 : 62) * k * (t.pop < 1 ? t.pop : 1), w = h * nw / nh;
      if (TT.gold && !t.got) { const gr = g.createRadialGradient(x, y, 6, x, y, 80); gr.addColorStop(0, 'rgba(255,230,120,.75)'); gr.addColorStop(1, 'rgba(255,200,40,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, 80, 0, 6.28); g.fill();
        }
      if (t.rare && !t.got) { const Rr = RARE[t.rare], gr = g.createRadialGradient(x, y, 4, x, y, 70); gr.addColorStop(0, Rr.glow); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.globalAlpha = 0.55 + 0.35 * Math.sin(T * 6); g.fillStyle = gr; g.beginPath(); g.arc(x, y, 70, 0, 6.28); g.fill(); g.globalAlpha = 1;
        if (!Rr.img) { g.save(); g.translate(x, y); g.rotate(T * 2); g.fillStyle = Rr.glow; g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 12 : 28, a = i * Math.PI / 5; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fill(); g.stroke(); g.restore(); return; } }
      if (t.pop < 1) { g.strokeStyle = `rgba(255,255,255,${1 - t.pop})`; g.lineWidth = 3; g.beginPath(); g.ellipse(x, y + 20, 40 * (1 + t.pop), 12, 0, 0, 6.28); g.stroke(); }
      g.save(); g.translate(x, y); g.rotate(t.rot); g.globalAlpha = t.hidden && !t.got ? (robot.tool === 'camera' ? 0.75 : 0.38) : 1;
      g.fillStyle = 'rgba(20,50,60,.25)'; g.beginPath(); g.ellipse(0, h * 0.45, w * 0.6, 7, 0, 0, 6.28); g.fill();
      if (h > 1 && im) g.drawImage(im, -w / 2, -h / 2, w, h); g.restore(); g.globalAlpha = 1;
      if (t.got || t.pop < 1) return;
      if (t.hidden && robot.tool === 'camera') { g.strokeStyle = 'rgba(160,240,255,.9)'; g.lineWidth = 3; g.setLineDash([5, 5]); g.beginPath(); g.arc(x, y, 40, 0, 6.28); g.stroke(); g.setLineDash([]); g.font = '22px sans-serif'; g.textAlign = 'center'; g.fillText('📷', x + 34, y - 34); }
      if (aiMark) { g.strokeStyle = 'rgba(120,230,255,.9)'; g.lineWidth = 3; g.setLineDash([8, 6]); g.lineDashOffset = -T * 30; g.beginPath(); g.arc(x, y, 44, 0, 6.28); g.stroke(); g.setLineDash([]); }
      if (isNear) { const s = 1 + Math.sin(T * 8) * 0.06; g.strokeStyle = '#fff36b'; g.lineWidth = 5; g.beginPath(); g.arc(x, y, 40 * s, 0, 6.28); g.stroke(); }
    }
    function drawBot(T) {
      const b = S.bot, moving = Math.hypot(b.vx, b.vy) > 30, S2 = RobotArt.S * RV.ROBOT_SCALE, skin = isSkin(robot), fever = S.phase === 3 && S.st === 'play';
      const img = RobotArt.canvas(robot, { frame: robot.move === 'wheel' && !skin ? 0 : b.frame % 2 });
      const tilt = moving ? clamp(b.vx / 1600, -0.08, 0.08) : 0;
      const bob = skin && moving ? -Math.abs(Math.sin(T * 11)) * 6 : robot.move === 'track' && moving ? Math.sin(T * 40) * 1.2 : 0;
      const jump = b.jumpT > 0 ? -Math.sin((0.7 - b.jumpT) / 0.7 * Math.PI) * 60 : 0;
      if (b.boostT > 0) { Kit.sprite(g, 'a3-x-boost', b.x - b.face * 120, b.y - 60, 70, { flip: b.face < 0, alpha: 0.75, center: 1 });
        g.save(); g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 3; g.lineCap = 'round'; for (let i = 0; i < 6; i++) { const yy = b.y - 20 - i * 18, ln = 50 + (i * 23 + T * 400) % 60; g.globalAlpha = 0.25 + (i % 3) * 0.15; g.beginPath(); g.moveTo(b.x - b.face * (60 + (T * 600 + i * 40) % 80), yy); g.lineTo(b.x - b.face * (60 + ln + (T * 600 + i * 40) % 80), yy); g.stroke(); } g.restore(); }
      if (b.boostT > 0 || (fever && moving)) { for (let i = 1; i <= (b.boostT > 0 ? 2 : 1); i++) { g.save(); g.globalAlpha = 0.22 / i; g.translate(b.x - b.face * 34 * i, b.y); g.scale(b.face, 1); g.drawImage(img, -S2 / 2, -S2 + 6, S2, S2); g.restore(); } }
      if (S.act.net > 0) { g.strokeStyle = `rgba(255,230,90,${0.4 + 0.3 * Math.sin(T * 10)})`; g.lineWidth = 4; g.setLineDash([12, 8]); g.beginPath(); g.arc(handPt().x, handPt().y, reach(), 0, 6.28); g.stroke(); g.setLineDash([]); }
      if (S.act.magnet > 0) { g.strokeStyle = `rgba(255,120,120,${0.35 + 0.25 * Math.sin(T * 8)})`; g.lineWidth = 3; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(handPt().x, handPt().y, 300 * ((T * 0.8 + i / 3) % 1), 0, 6.28); g.stroke(); } }
      const grabLean = b.grab && !b.grab.miss ? 0.06 * b.face : 0;
      g.save(); g.translate(b.x, b.y + bob + jump); g.rotate(tilt + grabLean); g.scale(b.face, 1); g.drawImage(img, -S2 / 2, -S2 + 6, S2, S2); g.restore();
      if (b.grab) { const h = handPt(), k = Math.sin(Math.min(1, b.grab.t / 0.32) * Math.PI), ex = lerp(h.x, b.grab.x, k), ey = lerp(h.y, b.grab.y, k);
        g.strokeStyle = '#d8dee6'; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.moveTo(h.x, h.y); g.lineTo(ex, ey); g.stroke(); g.strokeStyle = '#4a5a6c'; g.lineWidth = 3; g.stroke();
        g.fillStyle = b.grab.miss ? '#b0b8c0' : '#ffd84a'; g.beginPath(); g.arc(ex, ey, 11, 0, 6.28); g.fill(); }
      if (b.sayT > 0 && b.say) { g.font = 'bold 26px sans-serif'; const w = g.measureText(b.say).width + 30, x = clamp(b.x, w / 2 + 10, 1590 - w / 2), y = Math.max(40, b.y - S2 - 10 + jump);
        g.fillStyle = 'rgba(255,255,255,.95)'; g.strokeStyle = '#2b4a3a'; g.lineWidth = 3; g.beginPath(); g.roundRect(x - w / 2, y - 24, w, 46, 16); g.fill(); g.stroke(); g.fillStyle = '#1d3b2a'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(b.say, x, y); }
    }

    /* ---------- 결과: 한 번만 확정 · 저장은 같은 판에서 두 번 하지 않아요 ---------- */

    /* ---------- STAGE 기능: 물살 역류(S3) · 움직이는 소용돌이(S3~) · 무한 레벨 · 3페이즈 보스(S5) ---------- */
    function stageStep(dt) {
      if (M.flowFlip) { S.flowT += dt; const F = M.flowFlip;
        if (S.flow > 0 && S.flowT > F - 1.6 && !S.flowWarn) { S.flowWarn = true; banner('⚠️ 곧 물살 방향이 바뀌어요!'); SFX.play('warn'); }
        if (S.flow > 0 && S.flowT > F) { S.flow = -1; S.flowT = 0; S.flowWarn = false; bigLab('⬅ 물살이 거꾸로!'); SFX.play('splash'); }
        else if (S.flow < 0 && S.flowT > 6) { S.flow = 1; S.flowT = 0; bigLab('➡ 물살이 원래대로!'); } }
      if (M.whirlMove) S.wpos.forEach((w, i) => { const b0 = RV.WHIRL[i]; if (!b0) return; const nx = b0.x + Math.sin(S.t * 0.4 + i * 2) * 140, ny = b0.y + Math.sin(S.t * 0.3 + i) * 45;
        if (inWater(nx, ny) && inWater(nx, ny + b0.r * 0.4) && inWater(nx, ny - b0.r * 0.4) && !RV.LILY.some(e => inEll(nx, ny, e, 1.2))) { w.x = nx; w.y = ny; } });
      if (M.endless) { const lv = Math.floor(S.t / M.endless.every); if (lv > S.lvl) { S.lvl = lv; bigLab(`LEVEL ${lv + 1}! 더 빨라져요`); SFX.play('power-up'); } }
      if (S.boss) bossStep(dt);
    }
    /* ---------- SPECIAL: 에코 마그넷 (STAGE 2부터) ---------- */
    const spOK = () => stageN !== 1;
    function spCharge(n) { if (!spOK() || S.sp.on > 0) return; const was = S.sp.g; S.sp.g = Math.min(100, S.sp.g + n * (S.phase === 3 ? 0.6 : 1)); if (was < 100 && S.sp.g >= 100) { SFX.play('beep'); pop(S.bot.x, S.bot.y - 170, '🧲 SPECIAL 준비!', '#9ff3ff', 1.1); } }
    function spFire() {
      if (!spOK() || S.st !== 'play') return; if (S.sp.g < 100 || S.sp.on > 0) { SFX.play('miss'); return; }
      S.sp.on = 3; S.sp.g = 0; S.sp.n = 0; S.sp.used++; SFX.play('special'); say('🧲 에코 마그넷!', 1);
      for (let i = 0; i < 3; i++) S.fx.push({ kind: 'ring', x: handPt().x, y: handPt().y, t: -i * 0.1, life: 0.7, c: '#6fd8ff' });
    }
    function spStep(dt) {
      if (S.sp.on <= 0) return; S.sp.on -= dt;
      const h = handPt(); S.trash.forEach(t => { if (t.got || !t.sucked || RV.TRASH[t.k].big || t.pop < 1) return; if (Math.hypot(t.x - h.x, t.y - h.y) < 70 && !fishNear(t.x, t.y, 60)) collect(t, false); });
      if (S.sp.on <= 0) { S.sp.on = 0; S.sp.best = Math.max(S.sp.best, S.sp.n); Ach.ev('magnet', { n: S.sp.n }); if (S.sp.n) pop(S.bot.x, S.bot.y - 170, `🧲 ${S.sp.n}개 수거!`, '#9ff3ff', 1.1); S.trash.forEach(t => { t.sucked = 0; }); }
    }
    function drawSpecial(T) {
      if (S.sp.on <= 0) return; const h = handPt(), R2 = baseReach * 2.5 + 120;
      g.save(); for (let i = 0; i < 3; i++) { const k = (T * 1.6 + i / 3) % 1; g.strokeStyle = `rgba(90,200,255,${0.55 * (1 - k)})`; g.lineWidth = 6 - k * 4; g.beginPath(); g.arc(h.x, h.y, R2 * (1 - k), 0, 6.28); g.stroke(); }
      S.trash.forEach(t => { if (!t.sucked || t.got) return; g.strokeStyle = 'rgba(160,235,255,.55)'; g.lineWidth = 3; g.setLineDash([6, 8]); g.lineDashOffset = -T * 80; g.beginPath(); g.moveTo(t.x, t.y); g.lineTo(h.x, h.y); g.stroke(); g.setLineDash([]); });
      const b = S.bot, y = b.y - RobotArt.S * RV.ROBOT_SCALE - 26; g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = 10; g.beginPath(); g.arc(b.x, y, 22, 0, 6.28); g.stroke(); g.strokeStyle = '#6fd8ff'; g.lineWidth = 8; g.beginPath(); g.arc(b.x, y, 22, -Math.PI / 2, -Math.PI / 2 + 6.28 * S.sp.on / 3); g.stroke();
      g.font = 'bold 18px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText(Math.ceil(S.sp.on), b.x, y); g.restore();
    }
    /* ---------- 특별 수거품 ---------- */
    function rareKind() { const L = Object.keys(RARE).filter(k => RARE[k].p > 0), tot = L.reduce((a, k) => a + RARE[k].p, 0); let r = Math.random() * tot; for (const k of L) { r -= RARE[k].p; if (r <= 0) return k; } return L[0]; }
    const rareCache = {};
    function rareImg(k) { const R0 = RARE[k]; if (!R0.tint) return IMG[R0.img]; if (rareCache[k]) return rareCache[k]; const im = IMG[R0.img]; if (!im) return null; const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; const x = c.getContext('2d'); x.filter = R0.tint; x.drawImage(im, 0, 0); return (rareCache[k] = c); }
    function rareGot(t) {
      const k = t.rare, d = Store.data; d.rare[k] = (d.rare[k] | 0) + 1; S.rareGot.push(k); const n = Lab.addRP(MASTER.RP.rare[k] || 20, '특별 수거품 ' + RARE[k].n);
      Codex.see('rare', k, '하천 대청소 ' + (stageN === 'E' ? '무한 도전' : 'STAGE ' + stageN)); Ach.ev('rare'); SFX.play('rare');
      pop(t.x, t.y - 70, `✨ ${RARE[k].n}! 🔬+${n}`, RARE[k].glow, 1.2); burst(t.x, t.y, Math.round(26 * FXK()), [RARE[k].glow, '#ffffff']); Store.save();
    }
    /* ---------- STAGE 5 보스: 거대 쓰레기 소용돌이(생물이 아니에요 · 정화하고 수거해요) ---------- */
    function bossCorePos() { for (const [x, y] of [[1180, 380], [1010, 420], [960, 470], [880, 480], [RV.L.center[0], RV.L.center[1]]]) if (inWater(x, y) && inWater(x + 120, y) && inWater(x - 120, y)) return { x, y }; return { x: RV.L.center[0], y: RV.L.center[1] }; }
    function bossOrbit() { const B = S.boss; Object.assign(B.core, bossCorePos()); B.orbit = []; for (let i = 0; i < 6; i++) addOrbit(i * Math.PI / 3); }
    function addOrbit(a) { const B = S.boss, t = spawnTrash(B.core.x, pick(['bottle', 'can', 'bag']), B.core.y); if (!t) return; t.orbit = 1; t.oa = a; t.or = rand(150, 190); t.pop = 1; t.hidden = false; }
    function bossStep(dt) {
      const B = S.boss; B.cd = Math.max(0, B.cd - dt); B.hit = Math.max(0, B.hit - dt); B.core.a += dt * (B.ph === 2 ? 2.2 : 1.2);
      if (B.ph === 1) { // 오염의 시작: 회전하는 쓰레기 고리 + 주기적 웨이브
        if (S.trash.filter(t => t.orbit && !t.got).length < 6 && Math.random() < dt * 0.8) addOrbit(B.core.a + rand(0, 6.28));
        B.waveT -= dt; if (B.waveT <= 0 && !S.ev) { B.waveT = 12; startEvent('wave'); } }
      if (B.ph === 2) { // 거센 역류: 물살 방향 변화(예고 1.8초) · 거대 소용돌이 끌림 · 급류 구역(예고 2초) · 여러 방향 쓰레기
        B.flipT += dt; if (S.flow > 0 && B.flipT > 7.2 && !B.flipWarn) { B.flipWarn = true; banner('⚠️ 1.8초 뒤 물살이 거꾸로!'); SFX.play('warn'); }
        if (B.flipT > 9) { B.flipT = 0; B.flipWarn = false; S.flow *= -1; bigLab(S.flow < 0 ? '⬅ 역류!' : '➡ 원래 물살!'); SFX.play('splash'); }
        B.rapT += dt; const cyc = B.rapT % 10; const st = cyc < 4 ? 'off' : cyc < 6 ? 'warn' : 'on'; if (st !== B.rapSt) { B.rapSt = st; if (st === 'warn') { banner('⚠️ 가운데 물길에 급류 예고! 위·아래 물가로'); SFX.play('warn'); } } }
      if (B.ph === 3 && B.blob && !B.final) { const o = B.blob; o.t += dt; const nx = o.x0 + Math.sin(o.t * 0.45) * 160, ny = o.y0 + Math.sin(o.t * 0.7) * 40; if (inWater(nx, ny)) { o.x = nx; o.y = ny; }
        B.ejectT -= dt; if (B.ejectT <= 0 && S.trash.filter(t => t.chunk && !t.got).length < 4) { B.ejectT = 2.2; const a = rand(0, 6.28), t = spawnTrash(o.x + Math.cos(a) * 90, 'bag', o.y + Math.sin(a) * 45); if (t) { t.chunk = 1; t.pop = 0.4; t.hidden = false; t.vy = Math.sin(a) * 50; t.img = pick(['a3-x-net-trash', 'a3-x-foam', 'a3-x-tire']); S.fx.push({ kind: 'ring', x: t.x, y: t.y, t: 0, life: 0.5, c: '#c9b27a' }); } } }
      if (B.final) { S.cleanFx -= dt; if (S.cleanFx <= 0 && !S.cleared) { B.final = false; reachGoal(); } }
    }
    function bossCount() { const B = S.boss; if (B.ph === 3) return; B.n++; if (B.ph === 1 && B.n >= M.boss.p1) bossPhase(2); else if (B.ph === 2 && B.n >= M.boss.p2) bossPhase(3); }
    function bossPhase(n) {
      const B = S.boss; B.ph = n; B.n = 0; S.left += 5; SFX.play('power-up'); spCharge(40);
      const m = $('#cMsg', app), d = document.createElement('div'); d.className = 'phase-lab'; d.innerHTML = `PHASE ${n}<small>${n === 2 ? '🌊 거센 역류! 예고를 보고 물가 쪽으로 · +5초' : '💧 최후의 정화! 떨어져 나온 덩어리를 수거해요 · +5초'}</small>`; m.appendChild(d); later(() => d.remove(), 1500);
      S.trash.forEach(t => { if (t.orbit) { t.orbit = 0; t.vy = rand(-40, 40); } });
      if (n === 2) { Music.mode('boss2'); B.flipT = 0; B.rapT = 0; }
      if (n === 3) { Music.mode('boss3'); gameEl.classList.add('fever'); if (S.ev) endEvent(); S.flow = 1; B.blob = { x: B.core.x, y: B.core.y, x0: B.core.x, y0: B.core.y, t: 0, r: 105 }; B.ejectT = 0.5; }
      updHUD();
    }
    const blobNear = () => { const B = S.boss; if (!B || B.ph !== 3 || !B.blob || B.final || B.gauge <= 0) return false; const h = handPt(); return Math.hypot(h.x - B.blob.x, h.y - B.blob.y) < reach() + B.blob.r * 0.75; };
    function purify(v, x, y) { const B = S.boss; B.gauge = Math.max(0, B.gauge - v); pop(x, y - 80, `정화 -${v}`, '#9ff3ff', 1); if (B.gauge <= 0 && !B.final) { B.final = true; S.cleanFx = 1.6; S.score += 3000; bigLab('💧 최후의 정화!'); SFX.play('bloom'); burst(B.blob.x, B.blob.y, Math.round(80 * FXK()), ['#fff36b', '#9ff3ff', '#ffffff', '#b6ff9a']); S.trash.forEach(t => { if (t.chunk && !t.got) { t.got = true; t.gT = 0; } }); } updHUD(); }
    function hitBlob() {
      const B = S.boss, o = B.blob, b = S.bot; if (B.cd > 0) return; B.cd = 0.16; B.hit = 0.25; b.grab = { t: 0, x: o.x, y: o.y };
      const pts = 120 * (S.act.net > 0 ? 2 : 1); S.score += pts; SFX.play('clank'); burst(o.x, o.y, Math.round(14 * FXK()), ['#8a7a5a', '#c9d6c0', '#ffffff']); spCharge(1.5); purify(M.boss.hit || 3, o.x + rand(-40, 40), o.y);
    }
    function chunkGot(t) { if (!S.boss || S.boss.ph !== 3) return; purify(M.boss.chunk || 12, t.x, t.y); }
    function drawChunk(t, T, isNear) { const k = t.got ? Math.max(0, 1 - t.gT / 0.35) : 1, y = t.y + Math.sin(t.ph) * 4; g.save(); g.translate(t.x, y); g.scale(k, k); g.fillStyle = 'rgba(90,75,45,.55)'; g.beginPath(); g.ellipse(0, 12, 46, 16, 0, 0, 6.28); g.fill(); Kit.sprite(g, t.img, 0, 30, 70); g.restore();
      if (!t.got) { g.font = 'bold 18px sans-serif'; g.textAlign = 'center'; g.fillStyle = '#fff'; g.strokeStyle = 'rgba(0,0,0,.7)'; g.lineWidth = 4; g.strokeText('오염 덩어리', t.x, y - 52); g.fillText('오염 덩어리', t.x, y - 52); if (isNear) { g.strokeStyle = '#fff36b'; g.lineWidth = 5; g.beginPath(); g.arc(t.x, y, 50, 0, 6.28); g.stroke(); } } }
    function drawBossLayer(T) {
      const B = S.boss; if (!B) return; const C = B.core;
      if (B.ph < 3) { // 거대 쓰레기 소용돌이(회전)
        g.save(); g.translate(C.x, C.y); g.scale(1, 0.55); g.rotate(-C.a); const im = IMG['a3-x-whirl4']; g.globalAlpha = 0.9; if (im) g.drawImage(im, -170, -170, 340, 340); g.restore();
        [['a3-x-foam', 0], ['a3-x-net-trash', 2.1], ['a3-x-tire', 4.2]].forEach(([k, o], i) => Kit.sprite(g, k, C.x + Math.cos(C.a + o) * 60, C.y + Math.sin(C.a + o) * 30 + 26, 56, { alpha: 0.9 }));
        if (B.ph === 2) { g.strokeStyle = 'rgba(255,120,90,.55)'; g.lineWidth = 4; g.setLineDash([10, 10]); g.lineDashOffset = T * 40; g.beginPath(); g.ellipse(C.x, C.y, 260, 150, 0, 0, 6.28); g.stroke(); g.setLineDash([]);
          if (B.rapSt !== 'off') { const z = RV.ZONES.find(z => z.id === 'mid'); g.save(); g.globalAlpha = B.rapSt === 'warn' ? 0.25 + 0.15 * Math.sin(T * 10) : 0.3; g.fillStyle = B.rapSt === 'warn' ? '#ffd84a' : '#ff8a5a'; for (let x = -200 + (T * 160) % 120; x < 1700; x += 120) { g.beginPath(); g.moveTo(x, z.y0); g.lineTo(x + 60, z.y0); g.lineTo(x + 20, z.y1); g.lineTo(x - 40, z.y1); g.closePath(); g.fill(); } g.restore();
            g.font = 'bold 26px sans-serif'; g.textAlign = 'center'; g.fillStyle = '#fff'; g.strokeStyle = 'rgba(0,0,0,.7)'; g.lineWidth = 5; const tx = B.rapSt === 'warn' ? '⚠️ 급류 예고' : '💨 급류!'; g.strokeText(tx, 800, z.y0 + 30); g.fillText(tx, 800, z.y0 + 30); }
          if (B.flipWarn) { g.save(); g.globalAlpha = 0.6 + 0.3 * Math.sin(T * 12); g.font = 'bold 60px sans-serif'; g.textAlign = 'center'; g.fillStyle = '#fff36b'; for (let i = 0; i < 3; i++) g.fillText(S.flow > 0 ? '⬅' : '➡', 400 + i * 400, 330); g.restore(); } } }
      if (B.ph === 3 && B.blob && B.gauge > 0) { const o = B.blob, k = 0.55 + 0.45 * B.gauge / 100, sh = B.hit > 0 ? Math.sin(B.hit * 80) * 6 : 0, r = o.r * k;
        g.save(); g.translate(o.x + sh, o.y); g.fillStyle = 'rgba(70,60,40,.55)'; g.beginPath(); g.ellipse(0, 10, r * 1.25, r * 0.6, 0, 0, 6.28); g.fill();
        [['a3-x-foam', -r * 0.5, 0.95], ['a3-x-net-trash', r * 0.45, 0.9], ['a3-x-barrel', 0, 0.85], ['a3-x-tire', -r * 0.1, 0.6]].forEach(([key, dx, s2], i) => Kit.sprite(g, key, dx + Math.sin(T * 2 + i) * 4, r * 0.35 + Math.cos(T * 1.6 + i) * 3, r * 1.15 * s2)); g.restore(); }
    }
    function stars() { const prot = S.fishScare + S.reedHits <= 1; return !S.cleared ? 0 : 1 + (prot ? 1 : 0) + (prot && (M.boss ? S.left >= 10 : S.got >= M.bonus) ? 1 : 0); }
    /* 결과 저장: 목표 달성 순간 한 번(보상 확보) + 끝날 때 한 번(최고 기록). 보상은 Kit.commitStage가 처음 클리어할 때만 줘요 */
    function commit(final) {
      const d = Store.data, st = stars(), rec = { score: S.score, combo: S.maxCombo, got: S.got, stars: st, time: Math.round(S.t) };
      const progress = M.boss ? (S.boss.ph - 1) / 3 + (S.boss.ph === 3 ? (100 - S.boss.gauge) / 300 : S.boss.n / (S.boss.ph === 1 ? M.boss.p1 : M.boss.p2) / 3) : M.endless ? Math.min(1, S.got / 30) : S.got / M.goal;
      if (!final) { const C = Kit.commitStage('river', stageN, { clear: true, score: S.score, stars: st, record: rec, noCount: true, onlyFirst: true }); S.earlyGot = C.got; S.earlyFirst = C.first; return C; }
      if (S.committed) return S.C; S.committed = true; d.stats.eco += S.eco; d.stats.hidden += S.hiddenGot;
      const C = M.endless ? Kit.commitStage('river', 'E', { score: S.score, record: rec, progress })
        : Kit.commitStage('river', stageN, { clear: S.cleared, partial: S.got >= Math.ceil(M.goal * 0.4), score: S.score, stars: st, record: rec, progress, skipReplay: !!S.earlyFirst });
      C.got = (S.earlyGot || []).concat(C.got); S.C = C; return C;
    }
    function finalize(reason) {
      if (S.fin) return; S.fin = true; Music.stop(); gameEl.classList.remove('fever'); S.st = 'over'; Input.reset(); S.ai.on = false; S.act.net = S.act.magnet = 0; closeOverlay();
      if (S.sp.on > 0) { S.sp.best = Math.max(S.sp.best, S.sp.n); Ach.ev('magnet', { n: S.sp.n }); S.sp.on = 0; }
      if (S.cleared) { Codex.see('nature', 'river', '하천 대청소 클리어'); if (!S.reedHits) Codex.see('nature', 'wetland', '하천 대청소: 수초를 지키며 클리어'); }
      Ach.ev('river', { combo: S.maxCombo, clear: S.cleared, perfect: !S.fishScare && !S.reedHits, stage: stageN });
      const C = commit(true);
      S.result = { clear: S.cleared, reason, isBest: C.isBest, stars: stars(), C };
      const m = $('#cMsg', app); m.innerHTML = S.cleared ? `<span class="cd clear">${M.boss ? 'BOSS CLEAR!' : 'MISSION COMPLETE!'}</span>` : M.endless ? '<span class="cd up">FINISH!</span>' : '<span class="cd up">TIME UP</span>';
      SFX.play(S.cleared || M.endless ? 'clear' : 'timeup'); if (S.cleared) S.bot.jumpT = 0.7;
      later(showResult, 1100);
    }
    function showResult() {
      if (S.shown) return; S.shown = true; $('#cMsg', app).innerHTML = '';
      const R = S.result, prot = S.fishScare + S.reedHits === 0 ? '모두 지킴' : `놀람 ${S.fishScare} · 수초 ${S.reedHits}`;
      Kit.result(null, { id: 'river', stage: stageN, C: R.C, clear: R.clear || !!M.endless, stars: M.endless ? 0 : R.stars, isBest: R.isBest,
        goalText: M.endless ? `${Math.round(S.t)}초 동안 청소` : M.boss ? '3페이즈 보스' : `목표 ${M.goal}개${R.clear && S.got > M.goal ? ` · 추가 +${S.got - M.goal}개` : ''}`,
        failText: M.boss ? `PHASE ${S.boss.ph}까지 왔어요! 부스터로 급류를 빠져나가 봐요.` : S.got >= Math.ceil(M.goal * 0.4) ? '하천이 조금 맑아졌어요! 🌱' : S.got ? '조금만 더 주우면 하천이 살아나요!' : '쓰레기 가까이 가서 <b>줍기</b>를 눌러요.',
        extraHTML: S.rareGot.length || S.sp.used ? `<p class="r-mode">${S.sp.used ? `🧲 에코 마그넷 ${S.sp.used}번 · 최고 ${S.sp.best}개 동시 수거` : ''}${S.rareGot.length ? ` ✨ 특별 수거품: ${S.rareGot.map(k => RARE[k].n).join(', ')}` : ''}</p>` : '',
        stats: [['🗑️', `${S.got}개`, '수거한 쓰레기'], ['⭐', `${S.score.toLocaleString()}점`, R.isBest ? '<em class="newbest">NEW 최고!</em>' : '점수'], ['🔥', `×${S.maxCombo}`, '최고 COMBO'], ['🐟', prot, '생명 보호'], ['🌿', `${S.eco}번`, 'ECO COMBO']] });
    }
    /* ---------- 멈춤 ---------- */
    function pause() { if (S.st !== 'play') return; S.st = 'pause'; Input.reset(); Music.pause();
      overlay(`<h2>⏸ 잠깐 멈춤</h2><div class="btns col"><button class="btn primary huge" data-k="resume" data-focus>▶ 계속하기</button><button class="btn" data-k="again">↺ 처음부터</button><button class="btn" data-k="sound2">${Store.data.settings.sound ? '🔊 소리 끄기' : '🔇 소리 켜기'}</button><button class="btn ghost" data-k="map">🗺️ 지도로</button></div>`, 'small'); }
    function resume() { closeOverlay(); if (S.st === 'pause' || S.st === 'teach' || S.st === 'goal') { S.st = 'play'; Input.reset(); Music.resume(); } }

    /* ---------- 버튼 처리 ---------- */
    const onClick = e => {
      const t = e.target.closest('[data-k],[data-stg],[data-stglock],[data-r]'); if (!t) return;
      if (t.dataset.stglock) { SFX.play('miss'); toast(`🔒 STAGE ${+t.dataset.stglock - 1}을(를) 클리어하면 열려요`, 2200); return; }
      if (t.dataset.stg) { Kit.setStage('river', t.dataset.stg === 'E' ? 'E' : +t.dataset.stg); SFX.play('click'); newRound(); return; }
      if (t.dataset.r) { t.classList.toggle('on'); SFX.play('click'); return; }
      const k = t.dataset.k; SFX.play('click');
      if (k === 'start') { if (S.st === 'ready') countdown(); }
      if (k === 'map') Screens.go('map');
      if (k === 'garage') Screens.go('garage', { tab: Store.data.robot && Store.data.robot.mode === 'skin' ? 'skin' : undefined });
      if (k === 'pause') pause();
      if (k === 'resume') resume();
      if (k === 'again') { const quick = S.st === 'over' || S.st === 'pause'; newRound(); S.retry = true; if (quick) countdown(); }
      if (k === 'stages') newRound();
      if (k === 'next') { const nx = Kit.nextOf('river', stageN, true); if (nx) { Kit.setStage('river', nx); newRound(); countdown(); } }
      if (k === 'restore') Screens.go('restore', { from: 'river' });
      if (k === 'cont') { if (S.st === 'goal') { resume(); banner('⭐ 추가 도전! 남은 시간 동안 더 주워 봐요'); } }
      if (k === 'stop') { if (S.st === 'goal') finalize('stop'); }
      if (k === 'sound2') { Store.data.settings.sound = !Store.data.settings.sound; SFX.vol(); Store.save(); t.textContent = Store.data.settings.sound ? '🔊 소리 끄기' : '🔇 소리 켜기'; }
      if (k === 'aitog') { if (!S.ai.pick && !S.ai.wait) { teach(); return; } S.ai.on = !S.ai.on; if (S.ai.on) { S.ai.oops = 0; S.ai.warned = false; } renderAI(); say(S.ai.on ? 'AI 보조를 켰어요' : 'AI 보조를 껐어요. 직접 해요!', 1.2); }
      if (k === 'reteach') teach();
      if (k === 'later') { S.ai.taught = true; S.ai.on = false; S.ai.pick = S.ai.wait = false; closeOverlay(); renderAI(); resume(); }
      if (k === 'teachok') { const on = id => $(`.tcard[data-r=${id}]`).classList.contains('on'); const sel = { pick: on('pick'), wait: on('wait') }; if (!sel.pick && !sel.wait) { toast('약속을 하나 이상 골라요'); return; } applyTeach(sel); }
    };
    sc.on(app, 'click', onClick); sc.on($('#overlay'), 'click', onClick);
    sc.on(window, 'keydown', e => { if (e.code === 'Escape' || e.code === 'KeyP') { if (S.st === 'play') pause(); else if (S.st === 'pause') resume(); }
      if ((e.code === 'Enter' || e.code === 'Space') && !e.repeat) { const st = document.querySelector('.ready-card [data-k=start]'); if (st) { e.preventDefault(); st.click(); } } });
    sc.on(document, 'visibilitychange', () => { if (document.hidden && S.st === 'play') pause(); });

    newRound();
    sc.loop(dt => { update(dt); draw(); });
    window.__river = { get S() { return S; }, get M() { return M; }, get mode() { return stageN; }, get stage() { return stageN; }, boss: () => S.boss, inWater, nearest: r => nearest(r || reach()), reach, collectNear: () => tryCollect(), RV, spawnItem: k => spawnItem(k), spawnSchool: () => spawnSchool(), startEvent: k => startEvent(k), spawnTrash: (x, k, y) => spawnTrash(x, k, y), zoneAt };
  },
  leave() { window.__river = null; Music.stop(); }
});
