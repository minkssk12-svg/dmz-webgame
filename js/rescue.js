/* GAME 02 생명 구조대 — 숲속 덤불에 숨은, 도움이 필요한 동물을 탐지기로 찾아요.
   찾으면 안전거리(초록 원)에서 지켜보고 [구조 요청]으로 전문가를 불러요. 로봇은 동물을 붙잡거나 치료하지 않아요.
   배경: V8 rescue-forest(위에서 본 숲 풀밭). 동물: 선생님이 주신 산양·고라니 걷기 그림. */
'use strict';
const RSC = {
  BUSH: [{ x: 390, y: 285 }, { x: 985, y: 250 }, { x: 1120, y: 462 }, { x: 1295, y: 628 }, { x: 675, y: 695 }],   // 그림 속 덤불
  EXTRA: [{ x: 560, y: 470, k: 'a3-bush-flower' }, { x: 820, y: 410, k: 'a3-bush' }, { x: 1440, y: 470, k: 'a3-p-bush' }, { x: 230, y: 760, k: 'a3-bush' }, { x: 960, y: 640, k: 'a3-bush-flower' }, { x: 640, y: 150, k: 'a3-p-flowerbush' }, { x: 1090, y: 780, k: 'a3-p-bush' }],   // 덤불 그림을 더 놓아 숨을 곳을 늘려요
  SOLID: [{ x0: 0, y0: 0, x1: 1600, y1: 95 }, { x0: 0, y0: 95, x1: 105, y1: 345 }, { x0: 1170, y0: 95, x1: 1600, y1: 390 }, { x0: 0, y0: 815, x1: 560, y1: 900 }, { x0: 1430, y0: 610, x1: 1600, y1: 900 }, { x0: 860, y0: 820, x1: 1300, y1: 900 }],
  MUD: { x0: 0, y0: 400, x1: 540, y1: 700 },
  MOVE: { wheel: { sp: 340, mud: 0.5 }, legs: { sp: 285, mud: 0.78 }, track: { sp: 305, mud: 0.9 } },
  SCAN: { thermal: 540, camera: 440, claw: 370 },   // 도구별 탐지 거리
  ANIMALS: [{ k: 'goral', n: '산양', walk: 6, rest: 'a3-goral-rest', print: 'a3-print-hoof', h: 110 }, { k: 'deer', n: '고라니', walk: 5, rest: 'a3-deer-rest', print: 'a3-print-hoof', h: 120 }, { k: 'hare', n: '멧토끼', walk: 0, rest: 'a3-hare', print: 'a3-print-paw', h: 80 }],
  MAZE: [{ x0: 200, y0: 368, x1: 700, y1: 402 }, { x0: 880, y0: 120, x1: 914, y1: 372 }, { x0: 700, y0: 566, x1: 1080, y1: 600 }, { x0: 470, y0: 600, x1: 504, y1: 812 }, { x0: 1180, y0: 432, x1: 1420, y1: 466 }],   // STAGE 4·5 덤불 미로 벽
  NEAR: 125, SAFE: 290, SIZE: 165
};
Screens.add('rescue', {
  enter(app, sc) {
    const robot = Store.data.robot; if (!robot) { Screens.go('garage', { fresh: true }); return; }
    const G = Kit.mount(app, sc, { id: 'rescue', title: '생명 구조대', act: { ic: '🔍', label: '살펴보기' },
      hud: `<div class="h-left"><div class="h-time"><span>⏱</span><b id="hTime">0</b></div><div class="h-score"><b id="hScore">0</b>점</div></div>
            <div class="h-mid"><div class="h-goal">🐾 <b id="hGot">0</b> / <span id="hGoal">3</span> 구조</div><div class="h-scan"><span>📡 탐지</span><i><b id="hSig"></b></i></div></div>
            <div class="h-ai" id="hAi" hidden><button class="aichip" data-k="aitog"></button><div class="rule" id="hRule"></div></div>
            <div class="h-ev" id="hEv"></div><canvas class="minimap" id="mini" width="320" height="180" aria-label="탐색 미니맵" hidden></canvas>` });
    const g = G.g, mv0 = RSC.MOVE[robot.move] || RSC.MOVE.wheel, mv = Object.assign({}, mv0, { sp: mv0.sp * Lab.mul('motor') }), BCD = 4 * Lab.cdMul();
    const mini = $('#mini', app), mg = mini.getContext('2d'), dark = document.createElement('canvas'); dark.width = 800; dark.height = 450; const dg = dark.getContext('2d');
    let M, S;
    const scanR = () => (RSC.SCAN[robot.tool] || 400) * M.detect * Lab.mul('detector');   // 연구소: 생명 탐지기
    const lv = () => M.endless && S && S.doneAt ? Math.floor(S.doneAt.length / 2) : 0;   // 무한 구조: 2마리마다 한 단계 어려워져요
    const fogR = () => M.fog || (M.endless && lv() >= 2 ? 380 - Math.min(80, lv() * 10) : 0);
    const nightOn = () => M.night || (M.endless && lv() >= 4 && lv() % 2 === 0);
    const mazeOn = () => !!M.maze;   // 무한 구조는 판 중간에 벽이 생기지 않게 미로를 쓰지 않아요
    const movingT = () => M.moving || (M.endless && lv() >= 3 ? Math.max(12, 22 - lv()) : 0);
    const scanCdV = () => M.scanCd || (M.endless && lv() >= 1 ? Math.min(9, 4 + lv()) : 0);
    let stageN = 1;
    const solids = () => RSC.SOLID.concat(mazeOn() ? RSC.MAZE : []);
    function reachSpots(spots) {   // 로봇이 실제로 갈 수 있는 덤불만 써요(무작위 배치가 막힌 곳에 놓이지 않게)
      const st = 20, W = 80, H = 45, ok = (x, y) => { const p = { x, y }; Kit.pushOut(p, 34, solids().concat(spots.map(s => ({ x: s.x, y: s.y + 10, r: 46 })))); return Math.hypot(p.x - x, p.y - y) < 1 && x > 40 && x < 1560 && y > 110 && y < 860; };
      const seen = new Set(), q = [[38, 24]]; seen.add('38,24');
      while (q.length) { const [i, j] = q.pop(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = (i + a) + ',' + (j + b); if (seen.has(k) || i + a < 0 || j + b < 0 || i + a >= W || j + b >= H || !ok((i + a) * st, (j + b) * st)) continue; seen.add(k); q.push([i + a, j + b]); } }
      const cells = [...seen].map(k => k.split(',').map(v => +v * st));
      return spots.filter(sp => cells.some(([x, y]) => Math.hypot(x - sp.x, y - sp.y) < 125));
    }
    function makePrints(sp) { const a = rand(0, 6.28), out = []; for (let k = 5; k >= 1; k--) out.push({ x: sp.x + Math.cos(a) * k * 70 + rand(-10, 10), y: sp.y + Math.sin(a) * k * 55 + 40, rot: a + Math.PI / 2 + (k % 2 ? 0.15 : -0.15) }); return out; }
    function newRound() {
      G.newRound(); stageN = Kit.stage('rescue'); M = Kit.cfg('rescue', stageN);
      const all = RSC.BUSH.map(b => ({ x: b.x, y: b.y, img: null })).concat(RSC.EXTRA.map(b => ({ x: b.x, y: b.y, img: b.k })));
      const spots = reachSpots(all).sort(() => Math.random() - 0.5);
      const n = M.endless ? 2 : Math.min(M.goal, spots.length), hz = Math.min(M.healthy || 0, spots.length - n);
      const animals = spots.slice(0, n + hz).map((sp, i) => {
        const healthy = i >= n, A = RSC.ANIMALS[i % RSC.ANIMALS.length];
        return { A, healthy, spot: sp, x: sp.x + 50, y: sp.y + 40, st: 'hidden', stress: 0, prints: healthy || i < M.clues ? makePrints(sp) : [], t: rand(0, 5) };
      });
      S = { st: 'ready', t: 0, left: M.time, score: 0, saved: 0, found: 0, tooClose: 0, empty: 0, disturb: 0, chain: 0, lastReq: -99, spots, animals, teams: [], fx: [], pops: [], reqTimes: [], foundAt: {},
        bot: { x: 760, y: 480, vx: 0, vy: 0, face: 1, boostT: 0, boostCd: 0, frame: 0, ft: 0, say: '', sayT: 0, ringT: 0 }, goal: n,
        beep: 0, scanT: M.scanCd ? 0 : 1e9, scanCd: 0, reveal: 0, moveT: M.moving || 0, rain: [],
        ai: { taught: false, on: false, stop: false, call: false, inRing: 0 }, searched: new Set(),
        explored: new Uint8Array(32 * 18), seenPrints: [], doneAt: [], evT: 22, ev: null, evDone: 0, aiUsed: false, scans: 0, best: 0, species: {}, ang: 0, shield: Lab.shield() };
      if (M.storm) for (let i = 0; i < 70; i++) S.rain.push({ x: rand(0, 1600), y: rand(0, 900), v: rand(700, 1000) });
      $('#hGoal', app).textContent = M.endless ? '∞' : n; renderAI(); hud(); mini.hidden = Store.data.settings.minimap === false; $('#hEv', app).innerHTML = ''; $('#hEv', app).classList.remove('on');
      Kit.ready(G, { id: 'rescue', ic: '🐾', title: '생명 구조대', art: 'bg-rescue', goal: M.endless ? '시간이 끝날 때까지 <b>최대한 많이</b> 구조 요청! 요청할 때마다 시간이 늘어요' : `숲에 숨은 동물 <b>${n}마리</b>를 찾아 구조 요청!`,
        sub: [M.healthy ? '🐾 건강한 동물의 발자국도 섞여 있어요(🩹 도움 신호를 찾아요)' : '🟢 초록 원에서 지켜보고 · 🔴 빨간 원 안으로는 들어가지 않아요', M.fog ? '🌫️ 안개: 가까운 곳만 보여요' : '', M.scanCd ? `📡 탐지기는 [탐지]를 눌러 ${M.scanCd}초마다` : '', M.maze ? '🌳 덤불 미로' : '', M.moving ? '🐾 동물이 자리를 옮겨요' : '', M.storm ? '⛈️ 폭풍이 오기 전에!' : '', M.night ? '🔦 야간 원격 탐사: 손전등 방향 = 로봇이 가는 방향' : '', M.events ? '🚨 긴급 구조 신호는 선택 보너스' : ''].filter(Boolean).join(' · '),
        howto: [['🕹️', '움직이기'], ['🔍', '덤불 살펴보기'], M.scanCd ? ['📡', '탐지 펄스'] : ['📡', '초록 원에서 구조 요청']], bestFmt: (b, n2) => n2 === 'E' ? `${b.saved || 0}마리` : `${(b.score || 0).toLocaleString()}점` });
    }
    const near = (a, b, r) => Math.hypot(a.x - b.x, a.y - b.y) < r;
    const target = () => S.animals.filter(a => a.st === 'hidden' && !a.healthy).sort((a, b) => Math.hypot(a.spot.x - S.bot.x, a.spot.y - S.bot.y) - Math.hypot(b.spot.x - S.bot.x, b.spot.y - S.bot.y))[0];
    const foundOne = () => S.animals.find(a => a.st === 'found' && !a.healthy);
    function say(t, s = 1.5) { S.bot.say = t; S.bot.sayT = s; }
    const pop = (x, y, t, c = '#fff36b', s = 1) => S.pops.push({ x, y, t: 0, txt: t, c, s });
    function act() {
      const b = S.bot, f = foundOne();
      if (f) { const d = Math.hypot(f.x - b.x, f.y - b.y);
        if (d <= RSC.SAFE && d >= RSC.NEAR) return request(f);
        if (d < RSC.NEAR) { say('너무 가까워요! 한 걸음 물러나요', 1.4); SFX.play('warn'); return; } }
      const dd = s => Math.hypot(s.x - b.x, s.y - b.y), sp = S.spots.filter(s => near(s, b, 140)).sort((p, q) => (S.searched.has(p) - S.searched.has(q)) || dd(p) - dd(q))[0];   // 덤불 두 개가 가까우면 아직 안 살펴본 쪽부터
      if (!sp) { if (scanCdV()) { scan(); return; } SFX.play('miss'); say(f ? '초록 원 안에서 구조 요청해요' : '덤불 가까이 가서 살펴봐요', 1.2); return; }
      const a = S.animals.find(x => x.spot === sp && x.st === 'hidden');
      if (a && a.healthy) { a.st = 'leave'; a.x = sp.x + 60; a.y = sp.y + 30; S.disturb++; SFX.play('miss'); say('건강한 동물이에요! 방해하지 말고 지나가요', 1.8); a.tx = a.x < 800 ? -150 : 1750; a.ty = a.y; return; }
      if (a) { a.st = 'found'; S.foundAt[S.animals.indexOf(a)] = S.t; a.x = sp.x + (b.x < sp.x ? -70 : 70); a.y = sp.y + 30; S.found++; S.score += 300; pop(sp.x, sp.y - 80, '+300 발견!'); SFX.play('bloom');
        burst(a.x, a.y - 40, 18, ['#9ff3ff', '#ffffff', '#b6ff9a']); Kit.banner(G, `🩹 도움이 필요한 <b>${a.A.n}</b>를 찾았어요! 초록 원에서 지켜봐요`, 2400); }
      else if (!S.searched.has(sp)) { S.searched.add(sp); S.empty++; SFX.play('miss'); say('여기는 바람에 흔들린 덤불이었어요', 1.6); }
      else say('여긴 이미 살펴봤어요', 1);
    }
    function scan() {
      if (S.scanCd > 0) { SFX.play('miss'); say(`📡 탐지기 충전 중… ${Math.ceil(S.scanCd)}초`, 1); return; }
      S.scanT = 3.5; S.scanCd = scanCdV(); S.reveal = 4.5; S.scans++; SFX.play('power-up'); S.fx.push({ ring: 1, x: S.bot.x, y: S.bot.y - 20, t: 0, life: 0.9 });
    }
    function request(a) {
      a.st = 'called'; S.reqTimes.push(Math.round((S.t - (S.foundAt[S.animals.indexOf(a)] || S.t)) * 10) / 10); const chain = S.t - S.lastReq < 25 ? ++S.chain : (S.chain = 0); S.lastReq = S.t;
      const pts = 500 + chain * 200; S.score += pts; pop(a.x, a.y - 100, chain ? `+${pts} 연속 구조!` : `+${pts}`, chain ? '#ffb347' : '#fff36b', chain ? 1.25 : 1);
      SFX.play('clear'); Kit.banner(G, '📡 구조 요청 완료! 전문가가 와서 돌봐 줄 거예요', 2200); S.best = Math.max(S.best, chain + 1);
      Codex.see('life', a.A.k, '생명 구조대: 안전거리에서 구조 요청'); Ach.ev('rescue', { request: 1 }); S.species[a.A.k] = 1; S.doneAt.push([a.x, a.y]);
      if (S.ev && S.ev.a === a) evSuccess();
      if (M.endless) { const add = Math.max(M.endless.min, Math.round(M.endless.add * Math.pow(M.endless.decay, S.doneAt.length - 1)));  /* 구조할수록 늘어나는 시간이 줄어요 */ S.left += add; pop(a.x, a.y - 150, `+${add}초`, '#9ff3ff', 1.2); G.later(() => { if (S.st === 'play') addTarget(false); }, 1500); }
      const fromL = a.x > 800; S.teams.push({ a, x: fromL ? 1650 : -60, y: a.y + 30, dir: fromL ? -1 : 1, st: 'go' });
      if (S.ai.on) S.aiUsed = true;
      if (!S.ai.taught && !S.teachQ) { S.teachQ = true; G.later(() => { S.teachQ = false; teach(); }, 1600); }
    }
    /* AI 보조: 학생이 고른 약속만 해요(동물을 대신 찾지는 않아요) */
    function teach() {
      if (S.st !== 'play' || S.ai.taught) return;   // 한 번만, 플레이 중에만
      S.st = 'teach'; Input.reset(); Music.pause();
      overlay(`<div class="teach"><div class="t-head"><canvas width="460" height="460"></canvas><div class="t-bubble">다친 동물을 발견하면<br><b>어떻게 할까요?</b><small>가르쳐 준 대로 도와줄게요!</small></div></div>
        <div class="t-cards three">
          <button class="tcard on" data-r="stop"><span class="tc-pic">✋🟢</span><b>멈춰서 거리 두기</b><i>✔</i></button>
          <button class="tcard on" data-r="call"><span class="tc-pic">📡🧑‍⚕️</span><b>전문가에게 알리기</b><i>✔</i></button>
          <button class="tcard" data-r="grab"><span class="tc-pic">🤲🩹</span><b>직접 붙잡아 치료하기</b><i>✔</i></button>
        </div><p class="t-note" id="tNote">고른 약속만 로봇이 해요. 동물을 찾는 건 여러분 몫이에요!</p>
        <div class="btns"><button class="btn" data-k="later">나중에</button><button class="btn primary huge" data-k="teachok" data-focus>🤖 이렇게 가르치기</button></div></div>`, 'wide');
      RobotArt.draw($('.teach canvas').getContext('2d'), robot);
    }
    function renderAI() {
      const a = S.ai, el = $('#hAi', app); el.hidden = !a.taught; if (!a.taught) return;
      $('[data-k=aitog]', app).innerHTML = `🤖 AI 보조 <b>${a.on ? '켜짐' : '꺼짐'}</b>`; $('[data-k=aitog]', app).classList.toggle('on', a.on);
      $('#hRule', app).innerHTML = `<span class="${a.stop ? 'on' : 'off'}">✋ 거리 두기</span><em>→</em><span class="${a.call ? 'on' : 'off'}">📡 전문가에게 알리기</span>`;
    }
    const burst = (x, y, n, cs) => { for (let i = 0; i < n; i++) { const a = rand(0, 6.28), s = rand(60, 220); S.fx.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 60, t: 0, life: rand(0.3, 0.6), c: pick(cs) }); } };
    let lastHud = '';
    function hud() {
      const k = [Math.ceil(S.left), S.score, S.saved].join('|'); if (k === lastHud) return; lastHud = k;
      $('#hTime', app).textContent = Math.max(0, Math.ceil(S.left)); $('#hTime', app).parentElement.classList.toggle('low', S.left <= 10 && S.st === 'play');
      $('#hScore', app).textContent = S.score.toLocaleString(); $('#hGot', app).textContent = S.saved;
    }
    function update(dt) {
      S.fx.forEach(p => { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 500 * dt; }); S.fx = S.fx.filter(p => p.t < p.life);
      S.pops.forEach(p => { p.t += dt; p.y -= 40 * dt; }); S.pops = S.pops.filter(p => p.t < 1.2);
      S.animals.forEach(a => { a.t += dt; });
      if (S.st !== 'play') return;
      S.t += dt; S.left -= dt; const b = S.bot;
      /* 이동 */
      let ix = Input.x, iy = Input.y; const il = Math.hypot(ix, iy); if (il > 1) { ix /= il; iy /= il; }
      if (Input.takeBoost() && b.boostCd <= 0) { b.boostT = 1.2; b.boostCd = BCD; SFX.play('boost'); }
      b.boostT = Math.max(0, b.boostT - dt); b.boostCd = Math.max(0, b.boostCd - dt);
      const m = RSC.MUD, inMud = b.x > m.x0 && b.x < m.x1 && b.y > m.y0 && b.y < m.y1;
      let sp = mv.sp * (b.boostT > 0 ? 1.6 : 1) * (inMud ? mv.mud : 1);
      const f = foundOne();
      const kk = 1 - Math.exp(-dt * 8); b.vx = lerp(b.vx, ix * sp, kk); b.vy = lerp(b.vy, iy * sp * 0.85, kk);
      let nx = b.x + b.vx * dt, ny = b.y + b.vy * dt;
      if (f && S.ai.on && S.ai.stop) { const d = Math.hypot(nx - f.x, ny - f.y); if (d < RSC.NEAR + 15) { const a = Math.atan2(ny - f.y, nx - f.x); nx = f.x + Math.cos(a) * (RSC.NEAR + 15); ny = f.y + Math.sin(a) * (RSC.NEAR + 15); if (b.sayT <= 0) say('✋ 멈춰서 거리를 지켜요', 1); } }
      const p = { x: clamp(nx, 40, 1560), y: clamp(ny, 110, 860) };
      Kit.pushOut(p, 34, solids().concat(S.spots.map(s => ({ x: s.x, y: s.y + 10, r: 46 }))));
      b.x = p.x; b.y = p.y; if (Math.abs(b.vx) > 20) b.face = b.vx > 0 ? 1 : -1;
      if (Math.hypot(b.vx, b.vy) > 40) { const ta = Math.atan2(b.vy, b.vx); let da = ((ta - S.ang) % 6.283 + 9.425) % 6.283 - 3.1416; S.ang += da * Math.min(1, dt * 6); }   // 손전등은 가는 방향을 부드럽게 따라가요
      explore(); eventStep(dt); rustle(dt);
      if (Math.hypot(b.vx, b.vy) > 30) { b.ft += dt; if (b.ft > 0.14) { b.ft = 0; b.frame++; } }
      if (b.sayT > 0) b.sayT -= dt;
      /* 너무 가까우면 동물이 놀라요 → 다른 덤불로 옮겨 숨어요(다치지 않아요) */
      if (f) { const d = Math.hypot(f.x - b.x, f.y - b.y);
        if (d < RSC.NEAR) { f.stress += dt * 45; if (b.sayT <= 0) say('😰 너무 가까워요! 뒤로 물러나요', 1.1); }
        else f.stress = Math.max(0, f.stress - dt * 20);
        if (f.stress >= 100) { S.tooClose++; f.stress = 0; f.st = 'moving'; SFX.play('warn');
          const free = S.spots.filter(s => !S.animals.some(a => a !== f && a.spot === s) && Math.hypot(s.x - f.x, s.y - f.y) > 300); f.spot = pick(free) || f.spot; f.tx = f.spot.x; f.ty = f.spot.y + 30;
          Kit.banner(G, `😰 ${f.A.n}가 놀라 다른 덤불로 숨었어요. 다시 찾아요! 이번엔 초록 원에서 지켜봐요`, 2600); }
        if (S.ai.on && S.ai.call && d >= RSC.NEAR && d <= RSC.SAFE) { S.ai.inRing += dt; if (S.ai.inRing > 0.8) { S.ai.inRing = 0; say('📡 전문가에게 알려요!', 1.2); request(f); } } else S.ai.inRing = 0; }
      S.scanCd = Math.max(0, S.scanCd - dt); if (scanCdV()) S.scanT = Math.max(0, S.scanT - dt); S.reveal = Math.max(0, S.reveal - dt);
      if (M.storm) S.rain.forEach(r => { r.y += r.v * dt; r.x -= r.v * 0.25 * dt; if (r.y > 900) { r.y = -20; r.x = rand(0, 1800); } });
      if (movingT()) { S.moveT -= dt; if (S.moveT <= 0) { S.moveT = movingT(); const mv = S.animals.filter(a => a.st === 'hidden' && !a.healthy && Math.hypot(a.spot.x - b.x, a.spot.y - b.y) > 260); const a = pick(mv);
          if (a) { const free = S.spots.filter(s => !S.animals.some(o => o.spot === s && o.st !== 'saved' && o.st !== 'gone') && Math.hypot(s.x - a.spot.x, s.y - a.spot.y) > 250); if (free.length) { a.spot = pick(free); a.st = 'moving'; a.tx = a.spot.x; a.ty = a.spot.y + 30; a.relocate = 1; a.x = a.x; } } } }
      S.animals.forEach(a => { if (a.st === 'leave') { a.x += Math.sign(a.tx - a.x) * 200 * dt; if (a.x < -120 || a.x > 1720) a.st = 'gone'; } });
      S.animals.forEach(a => { if (a.st !== 'moving') return; const dx = a.tx - a.x, dy = a.ty - a.y, d = Math.hypot(dx, dy); if (d < 8) { a.st = 'hidden'; S.searched.delete(a.spot); a.x = a.spot.x + 50; a.y = a.spot.y + 40; if (a.prints.length || a.relocate) a.prints = makePrints(a.spot); return; } a.x += dx / d * 230 * dt; a.y += dy / d * 230 * dt; });
      /* 구조대 */
      S.teams.forEach(t => { if (t.st === 'go') { const tx = t.a.x - t.dir * 60; t.x += t.dir * 260 * dt; if ((t.dir > 0 && t.x >= tx) || (t.dir < 0 && t.x <= tx)) { t.st = 'care'; t.wait = 1.2; } }
        else if (t.st === 'care') { t.wait -= dt; if (t.wait <= 0) { t.st = 'back'; t.dir *= -1; t.a.st = 'carried'; } }
        else if (t.st === 'back') { t.x += t.dir * 230 * dt; t.a.x = t.x + t.dir * -10; t.a.y = t.y - 10; if (t.x < -120 || t.x > 1720) { t.st = 'done'; t.a.st = 'saved'; S.saved++; hud(); news(`🧑‍⚕️ ${t.a.A.n}를 안전한 쉼터로 옮겼어요!`); if (!M.endless && S.saved >= S.goal) finalize(true); } } });
      /* 탐지기 */
      const tg = target(); let sig = 0;
      if (tg && S.scanT > 0) { const d = Math.hypot(tg.spot.x - b.x, tg.spot.y - b.y), R = scanR(); sig = clamp(1 - d / R, 0, 1); }
      S.sig = sig; if (sig > 0) { S.beep -= dt; if (S.beep <= 0) { S.beep = lerp(1.1, 0.14, sig); SFX.play('beep'); } }
      $('#hSig', app).style.width = Math.round(sig * 100) + '%';
      const actEl = $('#act', app), nb = S.spots.some(s => near(s, b, 140)), fd = f && Math.hypot(f.x - b.x, f.y - b.y), lab = f && fd >= RSC.NEAR && fd <= RSC.SAFE ? ['📡', '구조 요청', 'ready'] : nb ? ['🔍', '살펴보기', 'ready'] : scanCdV() ? ['📡', S.scanCd > 0 ? `충전 ${Math.ceil(S.scanCd)}` : '탐지', S.scanCd > 0 ? 'idle' : 'ready'] : ['🔍', '살펴보기', 'idle'];
      if (actEl.dataset.l !== lab[1] + lab[2]) { actEl.dataset.l = lab[1] + lab[2]; actEl.className = 'actbtn ' + lab[2]; actEl.querySelector('.ai-ic').textContent = lab[0]; actEl.querySelector('b').textContent = lab[1]; }
      if (Input.takeAct()) act();
      if (S.st === 'play' && S.left <= 0) { S.left = 0; finalize(!!M.endless); }
      if (!S.miniT || (S.miniT -= dt) <= 0) { S.miniT = 0.2; drawMini(); }
      hud();
    }
    function news(t) { const d = document.createElement('div'); d.className = 'news'; d.textContent = t; G.msg.appendChild(d); SFX.play('bloom'); G.later(() => d.remove(), 2200); }
    function draw() {
      const T = now(); g.clearRect(0, 0, 1600, 900);
      if (Assets.ok('bg-rescue')) g.drawImage(IMG['bg-rescue'], 0, 0, 1600, 900);
      if (mazeOn()) RSC.MAZE.forEach(w => { const horiz = w.x1 - w.x0 > w.y1 - w.y0; if (horiz) for (let x = w.x0 + 25; x < w.x1; x += 48) Kit.sprite(g, (x / 48 | 0) % 2 ? 'a3-p-bush' : 'a3-bush', x, w.y1 + 12, 64); else for (let y = w.y0 + 30; y <= w.y1 + 10; y += 40) Kit.sprite(g, 'a3-p-bush', (w.x0 + w.x1) / 2, y + 10, 62); });
      S.animals.forEach(a => a.prints.forEach(p => { if (a.st !== 'hidden') return; Kit.sprite(g, a.A.print, p.x, p.y, 34, { rot: p.rot, center: 1, alpha: robot.tool === 'camera' ? 0.95 : 0.6 });
        if (!a.healthy && (S.reveal > 0 || robot.tool === 'camera') && M.healthy) { g.fillStyle = `rgba(255,140,40,${0.55 + 0.3 * Math.sin(T * 6)})`; g.beginPath(); g.arc(p.x + 16, p.y - 14, 7, 0, 6.28); g.fill(); } }));
      const items = [];
      S.spots.forEach(s => { if (s.img) items.push({ y: s.y + 30, f: () => Kit.sprite(g, s.img, s.x, s.y + 45, 105) }); });
      S.animals.forEach(a => { if (a.st === 'hidden' || a.st === 'saved' || a.st === 'gone') return; items.push({ y: a.y, f: () => drawAnimal(a, T) }); });
      S.teams.forEach(t => { if (t.st === 'done') return; items.push({ y: t.y + 1, f: () => Kit.sprite(g, 'a3-team', t.x, t.y, 70, { flip: t.dir < 0 }) }); });
      const b = S.bot; items.push({ y: b.y, f: () => drawBot(T) }); items.sort((p, q) => p.y - q.y);
      /* 안전 관찰 범위 */
      const f = foundOne(); if (f) { g.save(); g.setLineDash([14, 10]); g.lineDashOffset = -T * 30; g.lineWidth = 5;
        g.strokeStyle = 'rgba(80,220,110,.9)'; g.fillStyle = 'rgba(80,220,110,.12)'; g.beginPath(); g.ellipse(f.x, f.y, RSC.SAFE, RSC.SAFE * 0.8, 0, 0, 6.28); g.fill(); g.stroke();
        g.strokeStyle = 'rgba(255,90,90,.95)'; g.fillStyle = 'rgba(255,90,90,.16)'; g.beginPath(); g.ellipse(f.x, f.y, RSC.NEAR, RSC.NEAR * 0.8, 0, 0, 6.28); g.fill(); g.stroke(); g.restore();
        if (f.stress > 0) { g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(f.x - 50, f.y - 150, 100, 12); g.fillStyle = '#ff6b6b'; g.fillRect(f.x - 50, f.y - 150, f.stress, 12); } }
      items.forEach(i => i.f());
      drawDark(T, b);
      if (f) { g.save(); g.setLineDash([14, 10]); g.lineDashOffset = -T * 30; g.lineWidth = 4; g.strokeStyle = 'rgba(80,220,110,.95)'; g.beginPath(); g.ellipse(f.x, f.y, RSC.SAFE, RSC.SAFE * 0.8, 0, 0, 6.28); g.stroke(); g.strokeStyle = 'rgba(255,90,90,.95)'; g.beginPath(); g.ellipse(f.x, f.y, RSC.NEAR, RSC.NEAR * 0.8, 0, 0, 6.28); g.stroke(); g.restore(); }   // 안개·밤에도 안전 거리 원은 꼭 보여요
      if (S.ev && S.ev.a && S.ev.a.st === 'hidden' && S.ev.kind === 'prints') S.ev.a.prints.forEach(p => { g.fillStyle = `rgba(255,220,90,${0.6 + 0.3 * Math.sin(T * 6)})`; g.beginPath(); g.arc(p.x, p.y, 9, 0, 6.28); g.fill(); });
      /* 탐지 화살표 */
      const tg0 = target(); if (S.st === 'play' && S.sig > 0 && tg0) { const tg = tg0, a = Math.atan2(tg.spot.y - b.y + 60, tg.spot.x - b.x); g.save(); g.translate(b.x + Math.cos(a) * 110, b.y - 60 + Math.sin(a) * 80); g.rotate(a); g.globalAlpha = 0.5 + 0.5 * S.sig;
        g.fillStyle = S.sig > 0.6 ? '#ff9a3d' : '#ffe066'; g.strokeStyle = '#3a2a00'; g.lineWidth = 4; g.beginPath(); g.moveTo(30, 0); g.lineTo(-12, -20); g.lineTo(-12, 20); g.closePath(); g.stroke(); g.fill(); g.restore(); }
      S.fx.forEach(p => { g.globalAlpha = 1 - p.t / p.life; if (p.ring) { g.strokeStyle = '#9ff3ff'; g.lineWidth = 5; g.beginPath(); g.ellipse(p.x, p.y, scanR() * p.t / p.life, scanR() * 0.8 * p.t / p.life, 0, 0, 6.28); g.stroke(); } else { g.fillStyle = p.c; g.beginPath(); g.arc(p.x, p.y, 4, 0, 6.28); g.fill(); } }); g.globalAlpha = 1;
      if ((fogR() || nightOn()) && S.reveal > 0) S.animals.forEach(a => { if (a.healthy || a.st !== 'hidden') return; g.strokeStyle = `rgba(255,160,60,${S.reveal / 4.5})`; g.lineWidth = 4; g.beginPath(); g.arc(a.spot.x, a.spot.y, 70, 0, 6.28); g.stroke(); });
      if (M.storm && S.st === 'play') { g.strokeStyle = 'rgba(200,220,255,.45)'; g.lineWidth = 2; S.rain.forEach(r => { g.beginPath(); g.moveTo(r.x, r.y); g.lineTo(r.x - 8, r.y + 26); g.stroke(); }); }
      g.textAlign = 'center'; g.textBaseline = 'middle';
      S.pops.forEach(p => { g.globalAlpha = Math.min(1, 1.2 - p.t); g.font = `900 ${Math.round(34 * p.s)}px sans-serif`; g.lineWidth = 6; g.strokeStyle = 'rgba(0,40,30,.85)'; g.strokeText(p.txt, p.x, p.y); g.fillStyle = p.c; g.fillText(p.txt, p.x, p.y); }); g.globalAlpha = 1;
      if (b.sayT > 0 && b.say) bubble(b.x, b.y - RSC.SIZE - 10, b.say);
    }
    function drawAnimal(a, T) {
      const walking = a.st === 'moving' || a.st === 'carried' || a.st === 'leave'; if (a.st === 'leave') a.tx = a.tx;
      const key = walking && a.A.walk ? `a3-${a.A.k}-w${Math.floor(T * 10) % a.A.walk}` : a.A.rest;
      const flip = walking ? (a.tx != null && a.tx < a.x) : a.x < a.spot.x;
      Kit.sprite(g, key, a.x, a.y, a.A.h, { flip });
      if (a.healthy && a.st === 'leave') { g.font = '28px sans-serif'; g.textAlign = 'center'; g.fillText('💚', a.x, a.y - a.A.h - 6); }
      if (a.st === 'found') { g.font = '30px sans-serif'; g.textAlign = 'center'; g.fillText('🩹', a.x + 30, a.y - a.A.h - 6 + Math.sin(T * 4) * 4); }
    }
    function drawBot(T) {
      const b = S.bot, moving = Math.hypot(b.vx, b.vy) > 30, skin = isSkin(robot);
      const R = scanR(); if (S.st === 'play') { const k = (T * 0.8) % 1; g.strokeStyle = `rgba(120,230,255,${0.35 * (1 - k)})`; g.lineWidth = 3; g.beginPath(); g.ellipse(b.x, b.y - 20, R * k, R * k * 0.8, 0, 0, 6.28); g.stroke();
        Kit.sprite(g, 'a3-radar-a', b.x, b.y - 10, 70, { center: 1, alpha: 0.45 + 0.4 * (S.sig || 0) }); }
      if (b.boostT > 0) for (let i = 1; i <= 2; i++) Kit.drawRobot(g, robot, b.x - b.face * 30 * i, b.y, RSC.SIZE, { face: b.face, alpha: 0.2 / i });
      Kit.drawRobot(g, robot, b.x, b.y, RSC.SIZE, { face: b.face, frame: robot.move === 'wheel' && !skin ? 0 : b.frame % 2, bob: skin && moving ? -Math.abs(Math.sin(T * 11)) * 5 : 0, rot: moving ? clamp(b.vx / 1600, -0.08, 0.08) : 0 });
    }
    function bubble(x, y, t) { g.font = 'bold 26px sans-serif'; const w = g.measureText(t).width + 30; x = clamp(x, w / 2 + 10, 1590 - w / 2); y = Math.max(40, y);
      g.fillStyle = 'rgba(255,255,255,.95)'; g.strokeStyle = '#2b4a3a'; g.lineWidth = 3; g.beginPath(); g.roundRect(x - w / 2, y - 24, w, 46, 16); g.fill(); g.stroke(); g.fillStyle = '#1d3b2a'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x, y); }
    function finalize(clear) {
      const R = G.round; if (R.fin) return; R.fin = true; S.st = 'over'; Input.reset(); Music.stop();
      if (clear) S.score += Math.round(S.left) * 10 + (stageN === 5 ? 3000 : 0);
      const stars = Kit.stars3(clear, S.tooClose + S.disturb <= 1, S.left >= M.time * 0.25), avg = S.reqTimes.length ? Math.round(S.reqTimes.reduce((x, y) => x + y, 0) / S.reqTimes.length * 10) / 10 : null;
      const acc = S.found + S.empty ? Math.round(S.found / (S.found + S.empty) * 100) : 0, spc = Object.keys(S.species).map(k => RSC.ANIMALS.find(a => a.k === k).n);
      Ach.ev('rescue', { clear: clear && !M.endless, stage: stageN, ai: S.aiUsed, disturb: S.disturb, night: M.night, endless: M.endless ? S.saved : 0 });
      const C = M.endless ? Kit.commitStage('rescue', 'E', { score: S.score, progress: Math.min(1, S.saved / 2), record: { score: S.score, saved: S.saved, time: Math.round(S.t), chain: S.best, acc, species: spc } })
        : Kit.commitStage('rescue', stageN, { clear, partial: S.saved >= 1 || S.found >= 1, score: S.score, stars, progress: S.saved / S.goal + (S.found - S.saved) * 0.1, record: { score: S.score, saved: S.saved, time: Math.round(M.time - S.left), avgReq: avg } });
      G.msg.innerHTML = M.endless ? '<span class="cd up">구조 기록 끝!</span>' : clear ? '<span class="cd clear">MISSION CLEAR!</span>' : `<span class="cd up">${M.storm ? '폭풍이 왔어요' : 'TIME UP'}</span>`; SFX.play(clear ? 'clear' : 'timeup');
      S.result = { clear, stars, C };
      G.later(() => { G.msg.innerHTML = ''; Kit.result(G, { id: 'rescue', stage: stageN, C, clear, stars: M.endless ? 0 : stars, isBest: C.isBest, goalText: M.endless ? `${S.saved}마리 구조 · ${Math.round(S.t)}초 버팀` : `${S.goal}마리 구조`,
        extraHTML: M.endless ? `<p class="r-mode">연속 구조 최고 ${S.best} · 탐지 정확도 ${acc}% · 만난 동물: ${spc.join(', ') || '-'}</p>` : S.evDone ? `<p class="r-mode">🚨 긴급 구조 성공 ${S.evDone}번</p>` : '', failText: S.saved ? '조금만 더 찾으면 모두 구할 수 있어요! 🌱' : '발자국과 탐지기 화살표를 따라가 봐요.',
        stats: [['🐾', M.endless ? `${S.saved}마리` : `${S.saved} / ${S.goal}`, '구조 요청'], ['⭐', `${S.score.toLocaleString()}점`, C.isBest ? '<em class="newbest">NEW 최고!</em>' : '최고 ' + (((C.prev && C.prev.score) || 0).toLocaleString())], ['⏱', avg != null ? `${avg}초` : '-', '발견→요청 평균'], ['🟢', S.tooClose ? `${S.tooClose}번` : '모두 지킴', '안전거리'], ['💚', S.disturb ? `${S.disturb}번` : '0번', '건강한 동물 방해']] }); }, 700);
    }
    /* ---------- 야간 탐색: 어둠 + 기본 시야 + 손전등 부채꼴(가는 방향) · 너무 어둡지 않게(밝기는 선생님 설정) ---------- */
    function drawDark(T, b) {
      const fr = fogR(), nt = nightOn(); if (S.st === 'ready' || (!fr && !nt)) return;
      dg.setTransform(0.5, 0, 0, 0.5, 0, 0); dg.globalCompositeOperation = 'source-over'; dg.clearRect(0, 0, 1600, 900);
      const dk = nt ? clamp(0.35 + 0.6 * (+Store.data.settings.night || 0.55), 0.5, 0.82) : 0;   // 설정 밝게 0.4 → 0.59 · 보통 0.55 → 0.68 · 어둡게 0.7 → 0.77
      if (nt) { dg.fillStyle = `rgba(8,14,40,${dk})`; dg.fillRect(0, 0, 1600, 900); }
      if (fr) { const R0 = fr * (M.storm ? 1 - 0.35 * clamp(S.t / M.time, 0, 1) : 1); dg.fillStyle = M.storm ? 'rgba(14,20,30,.55)' : 'rgba(30,42,36,.5)'; dg.fillRect(0, 0, 1600, 900); }
      dg.globalCompositeOperation = 'destination-out';
      const cx = b.x, cy = b.y - 60, base = nt ? 170 : (fr || 300), gr = dg.createRadialGradient(cx, cy, base * 0.45, cx, cy, base);
      gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); dg.fillStyle = gr; dg.beginPath(); dg.arc(cx, cy, base, 0, 6.28); dg.fill();
      if (nt) { const L = 520, w = 0.55, g2 = dg.createRadialGradient(cx, cy, 40, cx, cy, L); g2.addColorStop(0, 'rgba(0,0,0,.95)'); g2.addColorStop(0.75, 'rgba(0,0,0,.6)'); g2.addColorStop(1, 'rgba(0,0,0,0)');
        dg.fillStyle = g2; dg.beginPath(); dg.moveTo(cx, cy); dg.arc(cx, cy, L, S.ang - w, S.ang + w); dg.closePath(); dg.fill(); }
      if (S.reveal > 0) { const k = S.reveal / 4.5; S.animals.forEach(a => { if (a.st !== 'hidden') return; a.prints.forEach(p => { dg.fillStyle = `rgba(0,0,0,${0.8 * k})`; dg.beginPath(); dg.arc(p.x, p.y, 46, 0, 6.28); dg.fill(); }); }); }
      g.drawImage(dark, 0, 0, 1600, 900);
      if (nt) {   // 어둠 속 단서: 반짝이는 발자국 · 흔들리는 덤불(가까운 도움 필요 동물)
        S.animals.forEach(a => { if (a.st !== 'hidden' || a.healthy) return; const d = Math.hypot(a.spot.x - b.x, a.spot.y - b.y); if (d > 520) return;
          a.prints.forEach((p, i) => { const tw = 0.35 + 0.35 * Math.sin(T * 4 + i); g.fillStyle = `rgba(180,240,255,${tw})`; g.beginPath(); g.arc(p.x, p.y, 5, 0, 6.28); g.fill(); });
          if (d < 360) { const sh = Math.sin(T * 18) * 4; g.strokeStyle = 'rgba(200,255,200,.55)'; g.lineWidth = 3; for (let i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(a.spot.x + i * 22 + sh, a.spot.y - 48); g.lineTo(a.spot.x + i * 26 - sh, a.spot.y - 66); g.stroke(); } } });
        g.save(); g.translate(b.x + Math.cos(S.ang) * 70, b.y - 60 + Math.sin(S.ang) * 50); g.rotate(S.ang); g.fillStyle = 'rgba(255,250,200,.9)'; g.beginPath(); g.arc(0, 0, 8, 0, 6.28); g.fill(); g.restore(); }
    }
    /* 소리 단서: 가까운 숨은 동물이 바스락(멀수록 드물게) */
    let rustleT = 0;
    function rustle(dt) { if (!nightOn()) return; rustleT -= dt; if (rustleT > 0) return; const b = S.bot, a = S.animals.filter(a => a.st === 'hidden' && !a.healthy).map(a => [a, Math.hypot(a.spot.x - b.x, a.spot.y - b.y)]).sort((p, q) => p[1] - q[1])[0];
      if (!a || a[1] > 600) { rustleT = 1; return; } rustleT = lerp(0.7, 2.6, a[1] / 600); SFX.play('stepm'); }
    /* ---------- 미니맵: 탐색한 곳만 밝혀져요(숨은 동물 위치는 안 보여 줘요) ---------- */
    function explore() { const b = S.bot, r = nightOn() ? 200 : fogR() || 260; for (let j = 0; j < 18; j++) for (let i = 0; i < 32; i++) { if (S.explored[j * 32 + i]) continue; if (Math.hypot(i * 50 + 25 - b.x, j * 50 + 25 - b.y) < r) S.explored[j * 32 + i] = 1; }
      S.animals.forEach(a => { if (a.st === 'hidden') a.prints.forEach(p => { if (!p.seen && Math.hypot(p.x - b.x, p.y - b.y) < r) { p.seen = 1; S.seenPrints.push(p); } }); }); }
    function drawMini() {
      if (mini.hidden) return; const k = 0.2; mg.clearRect(0, 0, 320, 180); mg.fillStyle = 'rgba(10,30,20,.85)'; mg.fillRect(0, 0, 320, 180);
      for (let j = 0; j < 18; j++) for (let i = 0; i < 32; i++) if (S.explored[j * 32 + i]) { mg.fillStyle = '#4f8a52'; mg.fillRect(i * 10, j * 10, 10, 10); }
      mg.fillStyle = '#20301f'; solids().forEach(o => { const cx = (o.x0 + o.x1) / 2, cy = (o.y0 + o.y1) / 2, ex = S.explored[clamp(Math.floor(cy / 50), 0, 17) * 32 + clamp(Math.floor(cx / 50), 0, 31)]; if (ex || o.y1 - o.y0 > 200 || o.x1 - o.x0 > 500) mg.fillRect(o.x0 * k, o.y0 * k, (o.x1 - o.x0) * k, (o.y1 - o.y0) * k); });
      S.spots.forEach(sp => { if (!S.explored[clamp(Math.floor(sp.y / 50), 0, 17) * 32 + clamp(Math.floor(sp.x / 50), 0, 31)]) return; mg.fillStyle = S.searched.has(sp) ? '#8a9a8c' : '#b6ff9a'; mg.beginPath(); mg.arc(sp.x * k, sp.y * k, 4, 0, 6.28); mg.fill(); });
      mg.fillStyle = '#ffd84a'; S.seenPrints.forEach(p => mg.fillRect(p.x * k - 1, p.y * k - 1, 3, 3));
      mg.font = '11px sans-serif'; mg.textAlign = 'center'; mg.textBaseline = 'middle'; S.doneAt.forEach(([x, y]) => { mg.fillStyle = '#5fd3ff'; mg.fillText('✔', x * k, y * k); });
      mg.fillStyle = '#fff'; mg.fillText('★', 760 * k, 480 * k);
      mg.fillStyle = '#ff6b6b'; mg.beginPath(); mg.arc(S.bot.x * k, S.bot.y * k, 5, 0, 6.28); mg.fill(); mg.strokeStyle = '#fff'; mg.lineWidth = 2; mg.stroke();
    }
    /* ---------- 긴급 구조 이벤트(선택형 보너스 · 실패해도 미션은 그대로) ---------- */
    function freeSpot(far) { const b = S.bot; const L = S.spots.filter(s => !S.animals.some(a => a.spot === s && !['saved', 'gone'].includes(a.st)) && (!far || Math.hypot(s.x - b.x, s.y - b.y) > far)); return pick(L.length ? L : S.spots.filter(s => !S.animals.some(a => a.spot === s && a.st === 'hidden'))); }
    function addTarget(bonus, near) {
      const sp = freeSpot(near ? 0 : 320); if (!sp) return null; const A = RSC.ANIMALS[Math.floor(Math.random() * 3)];
      const a = { A, healthy: false, spot: sp, x: sp.x + 50, y: sp.y + 40, st: 'hidden', stress: 0, prints: makePrints(sp), t: 0, bonus }; S.animals.push(a); S.searched.delete(sp); return a;
    }
    function eventStep(dt) {
      if (!M.events || S.st !== 'play') return; const E = S.ev;
      if (E) { E.left -= dt; $('#hEv', app).innerHTML = `🚨 ${E.n} <b>${Math.ceil(E.left)}초</b>`;
        if (E.left <= 0) { if (E.a && E.a.st === 'hidden' && E.a.bonus) { E.a.st = 'gone'; } Kit.banner(G, '📶 긴급 신호가 약해졌어요. 괜찮아요, 미션은 계속돼요', 1800); S.ev = null; $('#hEv', app).classList.remove('on'); S.evT = rand(24, 34); } return; }
      if (M.endless && lv() < 1) return; S.evT -= dt; if (S.evT > 0) return;
      const kind = pick(['signal', 'prints', 'moving']); let a = null, n = '';
      if (kind === 'signal') { a = addTarget(true); n = '새 구조 신호! 탐지기로 찾아 요청'; }
      if (kind === 'prints') { a = addTarget(true, true); n = '가까운 곳에 새 발자국! 노란 발자국을 따라가요'; }
      if (kind === 'moving') { a = S.animals.find(x => x.st === 'hidden' && !x.healthy && Math.hypot(x.spot.x - S.bot.x, x.spot.y - S.bot.y) > 260); if (a) { const sp = freeSpot(250); if (sp) { a.spot = sp; a.st = 'moving'; a.tx = sp.x; a.ty = sp.y + 30; a.relocate = 1; } } n = '동물이 자리를 옮겼어요! 새 위치를 찾아요'; }
      if (!a) { S.evT = 10; return; }
      S.ev = { kind, a, n, left: kind === 'moving' ? 30 : 28 }; $('#hEv', app).classList.add('on'); SFX.play('warn'); Kit.banner(G, "🚨 긴급 구조 신호! (선택 보너스)", 1800);
    }
    function evSuccess() { const n = Lab.addRP(40, '긴급 구조 성공'); S.evDone++; S.score += 800; pop(S.bot.x, S.bot.y - 190, `🚨 긴급 구조 성공! +800 · 🔬+${n}`, '#ffb347', 1.2); Ach.ev('rescue', { event: 1 }); S.ev = null; $('#hEv', app).classList.remove('on'); S.evT = rand(26, 36); }
    function start() { if (S.st !== 'ready') return; Kit.countdown(G, () => { S.st = 'play'; Music.start(nightOn() ? 'night' : 'normal'); }); S.st = 'count'; }
    Kit.wire(G, { id: 'rescue', start, again: newRound, stageNow: () => stageN,
      pause: () => { if (S.st !== 'play') return; S.st = 'pause'; Kit.pause(G); }, resume: () => { closeOverlay(); if (S.st === 'pause' || S.st === 'teach') { S.st = 'play'; Input.reset(); Music.resume(); } },
      escape: () => { if (S.st === 'play') { S.st = 'pause'; Kit.pause(G); } else if (S.st === 'pause') { closeOverlay(); S.st = 'play'; Music.resume(); } },
      hidden: () => { if (S.st === 'play') { S.st = 'pause'; Kit.pause(G); } },
      custom: (k, t) => {
        if (t.dataset.r) { t.classList.toggle('on'); SFX.play('click'); if (t.dataset.r === 'grab' && t.classList.contains('on')) $('#tNote').innerHTML = '🙅 로봇은 동물을 붙잡거나 치료하지 않아요. 치료는 전문가의 일이에요!'; return true; }
        if (k === 'teachok') { const on = id => { const e = $(`.tcard[data-r=${id}]`); return !!e && e.classList.contains('on'); }, grab = on('grab'); S.ai = { taught: true, on: on('stop') || on('call'), stop: on('stop'), call: on('call'), inRing: 0 };
          closeOverlay(); renderAI(); say(grab ? '붙잡는 약속은 빼고 배웠어요' : '알겠어요! 약속대로 도울게요', 2); S.st = 'play'; Music.resume(); return true; }
        if (k === 'later') { S.ai = { taught: true, on: false, stop: false, call: false, inRing: 0 }; closeOverlay(); renderAI(); S.st = 'play'; Music.resume(); return true; }
        if (k === 'aitog') { if (!S.ai.stop && !S.ai.call) { teach(); return true; } S.ai.on = !S.ai.on; renderAI(); SFX.play('click'); return true; }
      } });
    newRound(); sc.loop(dt => { update(dt); draw(); });
    window.__game = { id: 'rescue', get S() { return S; }, get M() { return M; }, get stage() { return stageN; }, RSC, act: () => act(), scanR,
      explored: () => S.explored, lv: () => lv(), walk: (x, y) => { const p = { x, y }; Kit.pushOut(p, 34, solids().concat(S.spots.map(s => ({ x: s.x, y: s.y + 10, r: 46 })))); return Math.hypot(p.x - x, p.y - y) < 1 && x > 40 && x < 1560 && y > 110 && y < 860; } };
  },
  leave() { window.__game = null; Music.stop(); }
});
