/* GAME 04 로봇 챌린지 (ALPHA 5) — 타임어택(고스트) · AI 레이스(경쟁 로봇 3대) · 무한 질주
   코스는 robot-test-course 그림의 구간을 이어 붙여 만들어요(그림과 지형 판정이 같아요).
   AI 로봇도 플레이어와 같은 규칙(지형 감속 · 부스터 재충전 · 충돌 감속 · 보호 식물 감속)으로 실제 코스를 달려요. 순간 이동은 없어요. */
'use strict';
const RCS = {
  CROP: { start: [0, 500], flat: [500, 1120], rock: [1120, 1680], mud: [1680, 2245], plant: [2245, 2850], gate: [2850, 3460], boost: [2850, 3460], finish: [3460, 3900] },
  NAME: { start: '출발', flat: '평지', rock: '바위 구간', mud: '진흙 구간', plant: '보호 식물 구간', gate: '좁은 장애물 구간', boost: '부스터 직선', finish: '결승' },
  TINT: { 1: null, 2: 'rgba(150,110,60,.13)', 3: 'rgba(40,80,60,.16)', 4: 'rgba(120,200,120,.10)', 5: 'rgba(255,200,80,.08)', E: 'rgba(80,120,255,.08)' },
  LOW: { 'a3-r-crates': 1, 'a3-r-cone': 1, 'a3-r-block': 1 },   // 점프로 넘을 수 있는 낮은 장애물(바위·바리케이드는 높아서 못 넘어요)
  SIZE: 140, Y0: 110, Y1: 860, LANES: [300, 470, 640]
};
Screens.add('race', {
  enter(app, sc) {
    const robot = Store.data.robot; if (!robot) { Screens.go('garage', { fresh: true }); return; }
    const G = Kit.mount(app, sc, { id: 'race', title: '로봇 챌린지', act: { ic: '⚡', label: '부스터' },
      hud: `<div class="h-left"><div class="h-time"><span>⏱</span><b id="hTime">0.0</b></div><div class="h-score" id="hBest">최고 -</div></div>
            <div class="h-mid"><div class="h-goal" id="hLeg">🏁 결승까지</div><div class="h-phase on" id="hZone"></div><div class="h-prog"><i id="hProg"></i><b id="hDot"></b><span id="hAiDots"></span></div></div>
            <div class="h-rank" id="hRank" hidden></div><div class="h-split" id="hSplit"></div>` });
    $('#boost', app).innerHTML = '<span>⤴</span><i></i>'; $('#boost', app).setAttribute('aria-label', '점프');
    const g = G.g, CFG = GAME_CFG.race;
    let M, S, stageN = 1, ter, mode;
    const ghostKey = () => `race:${stageN}:${robot.move}`;
    const BCD = 4 * Lab.cdMul(), JCD = CFG.jump.cd * Lab.cdMul(), MOT = Lab.mul('motor');
    /* ---------- 코스 만들기 ---------- */
    let OBJ = 0;
    function segObjs(sg, M) {   // 구간별 장애물 · 식물 · 발판 · 지름길
      const x0 = sg.x0, w = sg.x1 - sg.x0, o = { solids: [], plants: [], pads: [], planks: [], movers: [], walls: null };
      if (sg.k === 'rock') {
        if (M.narrow) o.walls = [270, 700];
        [[0.25, 0.42], [0.45, 0.68], [0.62, 0.35], [0.82, 0.58]].forEach(([fx, fy]) => { const y = M.narrow ? 270 + fy * 430 : 140 + fy * 700; o.solids.push({ id: ++OBJ, x: x0 + w * fx, y, r: 38, k: 'a3-r-rocks' }); });
      }
      if (sg.k === 'mud') { const top = (x0 / 100 | 0) % 2 === 0; o.planks.push({ x0: x0 + w * 0.12, x1: x0 + w * 0.72, y0: top ? 150 : 730, y1: top ? 232 : 812 }); if (M.movers) o.movers.push({ id: ++OBJ, x: x0 + w * 0.5, y: 470, amp: 230, sp: 1.3, k: 'a3-r-crates', r: 36, ph: rand(0, 6) }); }
      if (sg.k === 'plant') {
        const P = M.movers ? [[0.18, 0.3], [0.18, 0.62], [0.42, 0.22], [0.42, 0.5], [0.42, 0.78], [0.66, 0.36], [0.66, 0.66], [0.86, 0.25], [0.86, 0.55], [0.86, 0.82]] : [[0.2, 0.33], [0.45, 0.62], [0.65, 0.28], [0.85, 0.7]];
        P.forEach(([fx, fy], i) => o.plants.push({ x: x0 + w * fx, y: 130 + fy * 700, k: ['a3-r-flowers-p', 'a3-r-flowers-w', 'a3-r-flowerbush'][i % 3] }));
      }
      if (sg.k === 'gate') {
        const gap = 240; [0.12, 0.45, 0.78].forEach((fx, i) => { const x = x0 + w * fx, open = i % 2 ? [560, 560 + gap] : [180, 180 + gap];
          for (let y = 110; y < 860; y += 80) { if (y + 40 > open[0] && y - 40 < open[1]) continue; o.solids.push({ id: ++OBJ, x, y, x0: x - 34, x1: x + 34, y0: y - 34, y1: y + 34, k: ['a3-r-barrier', 'a3-r-crates', 'a3-r-block', 'a3-r-cone'][(i + y / 80) % 4 | 0] }); } });
        if (M.movers) o.movers.push({ id: ++OBJ, x: x0 + w * 0.62, y: 470, amp: 300, sp: 1.6, k: 'a3-r-cone', r: 30, ph: rand(0, 6) });
      }
      if (sg.k === 'boost') { [[0.2, 320], [0.2, 620], [0.5, 470], [0.75, 300], [0.75, 640]].forEach(([fx, y]) => o.pads.push({ x: x0 + w * fx, y })); if (M.movers) o.movers.push({ id: ++OBJ, x: x0 + w * 0.88, y: 470, amp: 280, sp: 1.1, k: 'a3-r-block', r: 34, ph: rand(0, 6) }); }
      if (sg.k === 'flat' && M.stage === 1) o.pads.push({ x: x0 + w * 0.6, y: 470 });
      return o;
    }
    function build(course) {
      let x = 0; const segs = [];
      ['start'].concat(course, ['finish']).forEach(k => { const c = RCS.CROP[k], w = c[1] - c[0]; segs.push({ k, x0: x, x1: x + w, c }); x += w; });
      const objs = { solids: [], plants: [], pads: [], planks: [], movers: [], walls: [] };
      segs.forEach(sg => { const o = segObjs(sg, M); ['solids', 'plants', 'pads', 'planks', 'movers'].forEach(k => objs[k].push(...o[k])); if (o.walls) objs.walls.push({ x0: sg.x0, x1: sg.x1, y0: o.walls[0], y1: o.walls[1] }); });
      return { segs, W: x, START: 230, FIN: segs[segs.length - 1].x0 + 30, ...objs };
    }
    function extend() {
      const C = S.C, lvl = Math.floor(S.t / 15), pool = ['flat', 'rock', 'mud', 'plant', 'gate', 'boost'].slice(0, 2 + Math.min(4, lvl));
      while (C.W < S.cam + 4000) { const k = pick(pool), c = RCS.CROP[k], sg = { k, x0: C.W, x1: C.W + c[1] - c[0], c }; C.segs.push(sg); const o = segObjs(sg, Object.assign({}, M, { movers: lvl >= 2, narrow: lvl >= 3 })); ['solids', 'plants', 'pads', 'planks', 'movers'].forEach(q => C[q].push(...o[q])); if (o.walls) C.walls.push({ x0: sg.x0, x1: sg.x1, y0: o.walls[0], y1: o.walls[1] }); C.W = sg.x1; }
      const cut = S.cam - 800; ['solids', 'plants', 'pads', 'planks', 'movers'].forEach(q => { C[q] = C[q].filter(o => (o.x1 || o.x || 0) > cut); }); C.segs = C.segs.filter(sg => sg.x1 > cut); C.walls = C.walls.filter(w => w.x1 > cut);
    }
    const segAt = x => S.C.segs.find(sg => x < sg.x1) || S.C.segs[S.C.segs.length - 1];
    const wallAt = x => S.C.walls.find(w => x > w.x0 && x < w.x1);
    const onPlankAt = (x, y) => S.C.planks.some(p => x > p.x0 && x < p.x1 && y > p.y0 && y < p.y1);
    const obsAll = () => S.C.solids.concat(S.C.movers.map(m => ({ id: m.id, x: m.x, y: m.cy, r: m.r, k: m.k, mover: 1 })));
    /* ---------- AI 길찾기(다익스트라): AI마다 자기 지형 속도로 비용을 매겨요. 보호 식물은 아주 비싸게(피해 가요) ---------- */
    function aiPlan(A) {
      const C = S.C, st = 30, W = Math.ceil(C.W / st) + 1, H = Math.ceil(900 / st), N = W * H, dist = new Float64Array(N).fill(1e9), prev = new Int32Array(N).fill(-1);
      const sol = C.solids, ok = new Int8Array(N);
      for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const x = i * st, y = j * st, w = wallAt(x); let v = y >= (w ? w.y0 : RCS.Y0) && y <= (w ? w.y1 : RCS.Y1);
        if (v) v = !sol.some(o => o.r ? Math.hypot(x - o.x, y - o.y) < o.r + 40 : x > o.x0 - 40 && x < o.x1 + 40 && y > o.y0 - 40 && y < o.y1 + 40); ok[j * W + i] = v ? 1 : 0; }
      const cost = (x, y) => { const k = segAt(x).k, t = k === 'rock' ? A.T.rock : k === 'mud' && !onPlankAt(x, y) ? A.T.mud : A.T.flat; return 1 / t + (C.plants.some(p => Math.hypot(x - p.x, (y - p.y) * 1.3) < 90) ? 60 : 0) + Math.abs(y - A.lane) / 900; };
      const s0 = Math.round(A.y / st) * W + Math.round(A.x / st), heap = [[0, s0]]; dist[s0] = 0; let end = -1;
      const push = (d, c) => { heap.push([d, c]); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
      const pop2 = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
      while (heap.length) { const [d, c] = pop2(); if (d > dist[c]) continue; const i = c % W, j = (c / W) | 0; if (i * st >= C.FIN + 60) { end = c; break; }
        for (const [a, b] of [[1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 0]]) { const ii = i + a, jj = j + b; if (ii < 0 || jj < 0 || ii >= W || jj >= H) continue; const n = jj * W + ii; if (!ok[n]) continue; const nd = d + Math.hypot(a, b) * cost(ii * st, jj * st); if (nd < dist[n]) { dist[n] = nd; prev[n] = c; push(nd, n); } } }
      const out = []; let c = end; while (c >= 0) { out.unshift([(c % W) * st, ((c / W) | 0) * st]); c = prev[c]; } return out.length ? out : [[C.FIN + 80, A.lane]];
    }
    function makeAI() {
      const L = ['speed', 'tech', 'power'], sk = CFG.aiSkill[stageN] || 0.8;
      return L.map((k, i) => { const D = CFG.ai[k]; const A = { k, D, n: D.n, robot: { mode: 'skin', skin: D.skin, move: D.move, name: D.n }, T: { flat: D.flat * sk, rock: D.rock * sk, mud: D.mud * sk },
        x: 120, y: RCS.LANES[(i + 1) % 3] + (i === 1 ? -20 : 20), lane: RCS.LANES[[0, 2, 1][i]], vx: 0, vy: 0, face: 1, boostT: 0, boostCd: rand(1, 3), slowT: 0, frame: 0, ft: 0, pIdx: 0, fin: 0, finT: 0, dodgeY: 0, hits: 0 };
        A.path = aiPlan(A); return A; });
    }
    function newRound() {
      G.newRound(); stageN = Kit.stage('race'); M = Kit.cfg('race', stageN); ter = CFG.terrain[robot.move] || CFG.terrain.wheel; OBJ = 0;
      mode = M.endless ? 'endless' : Store.data.settings.raceMode === 'time' ? 'time' : 'ai';
      S = { st: 'ready', t: 0, cp: {}, splits: [], plantHits: 0, segHit: false, safePass: 0, score: 0, boosts: 0, chain: 0, lastPad: -9, fx: [], pops: [], cam: 0, shortcut: 0, rec: [], recT: 0, spurt: false,
        near: 0, nearRun: 0, nearBest: 0, nearT: -9, hits: 0, jumps: 0, rank: 1, ais: [], shield: Lab.shield(), stepT: 0, lastTer: '', overtakes: 0, finishOrder: [],
        bot: { x: 140, y: 470, vx: 0, vy: 0, face: 1, boostT: 0, boostK: 1.6, boostCd: 0, slowT: 0, frame: 0, ft: 0, say: '', sayT: 0, jumpT: 0, jumpCd: 0, z: 0 } };
      S.C = M.endless ? { segs: [], W: 0, START: 230, FIN: 1e9, solids: [], plants: [], pads: [], planks: [], movers: [], walls: [] } : build(M.course);
      if (M.endless) { S.C.segs.push({ k: 'start', x0: 0, x1: 500, c: RCS.CROP.start }); S.C.W = 500; extend(); }
      S.C.movers.forEach(m => { m.cy = m.y + Math.sin(m.ph) * m.amp; });
      if (mode === 'ai') S.ais = makeAI();
      const gh = Store.data.ghosts[ghostKey()]; S.ghost = gh && mode === 'time' ? gh : null;
      const best = M.endless ? Store.data.endless.race : (Kit.prog('race').best[stageN] || null), mb = Store.data.raceBest[robot.move + ':' + stageN];
      $('#hBest', app).textContent = M.endless ? (best ? `🏆 ${best.dist}m` : '🏆 기록 없음') : best ? `🏆 ${best.time}초${mb ? ` · ${PERF[robot.move].ic}${mb}초` : ''}` : '🏆 기록 없음';
      $('#hRank', app).hidden = mode !== 'ai'; $('#hAiDots', app).innerHTML = mode === 'ai' ? S.ais.map(A => `<b class="ai-dot ${A.k}"></b>`).join('') : '';
      hud(true);
      const cnt = k => (M.course || []).filter(x => x === k).length;
      const MV = ['wheel', 'legs', 'track'].map(m => { const T = CFG.terrain[m], bar = v => `<i style="width:${Math.round(v * 100)}%"></i>`;
        return `<button class="rp-mv ${m === robot.move ? 'on' : ''}" data-rmove="${m}"><b>${PERF[m].ic} ${PERF[m].n}</b><span>평지<em>${bar(T.flat)}</em></span><span>바위<em>${bar(T.rock)}</em></span><span>진흙<em>${bar(T.mud)}</em></span></button>`; }).join('');
      Kit.ready(G, { id: 'race', ic: '🏁', title: '로봇 챌린지', art: 'bg-race-banner', goal: M.endless ? '점점 빨라지는 화면에 <b>잡히지 않게</b> 최대한 멀리!' : mode === 'ai' ? `<b>AI 로봇 3대</b>와 ${M.n} 레이스! 1등을 노려요 · 🥇${M.medal[0]}초` : `<b>${M.n}</b> 타임어택! 👻 내 최고 기록과 경주 · 🥇${M.medal[0]}초 · 🥈${M.medal[1]}초 · 🥉${M.medal[2]}초`,
        sub: ['🌸 보호 식물은 피해요(점프로도 못 넘어요)', '⤴ 점프: 상자·콘·블록을 넘어요', '✨ 장애물 옆을 아슬아슬하게 = NEAR MISS', M.course && M.course.includes('mud') ? '🌉 진흙 위 나무 다리 = 지름길' : ''].filter(Boolean).join(' · '),
        howto: [['🕹️', '위아래·앞뒤로 달리기'], ['⚡', '부스터'], ['⤴', '점프'], ['🌸', '보호 식물 피하기']], bestFmt: (b, n) => n === 'E' ? `${b.dist}m` : `${b.time}초`,
        extra: `<div class="race-prep">${M.endless ? '' : `<div class="rp-modes"><button class="btn ${mode === 'time' ? 'primary' : ''}" data-rmode="time">⏱ 타임어택 (고스트)</button><button class="btn ${mode === 'ai' ? 'primary' : ''}" data-rmode="ai">🤖 AI 레이스 (3대와 경쟁)</button></div>`}
          <div class="rp-moves">${MV}</div>
          <p class="rp-info">⚡ 부스터 ×1.6 · 재충전 ${BCD.toFixed(1)}초 · ⤴ 점프 재충전 ${JCD.toFixed(1)}초${Lab.upgraded() ? ' · 🔬 연구소 업그레이드 적용 중' : ''}${M.course ? ` · 이 코스: 평지 ${cnt('flat') + cnt('boost')} · 바위 ${cnt('rock')} · 진흙 ${cnt('mud')} · 보호 식물 ${cnt('plant')} · 장애물 ${cnt('gate')}` : ''}</p></div>` });
    }
    function say(t, s = 1.4) { S.bot.say = t; S.bot.sayT = s; }
    const pop = (x, y, t, c = '#fff36b', s = 1) => S.pops.push({ x, y, t: 0, txt: t, c, s });
    const burst = (x, y, n, cs) => { n = Math.round(n * FXK()); for (let i = 0; i < n; i++) { const a = rand(0, 6.28), s = rand(80, 260); S.fx.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 80, t: 0, life: rand(0.4, 0.8), c: pick(cs) }); } };
    function boost(fromPad) {
      const b = S.bot; if (!fromPad && b.boostCd > 0) { SFX.play('miss'); return; }
      if (fromPad) { S.chain = S.t - S.lastPad < 1.8 ? S.chain + 1 : 1; S.lastPad = S.t; if (S.chain >= 2) { pop(b.x, b.y - 170, `연속 부스터 ×${S.chain}!`, '#9ff3ff', 1.15); } }
      b.boostK = fromPad && S.chain >= 2 ? Math.min(2.1, 1.6 + 0.15 * S.chain) : 1.6; b.boostT = fromPad ? 1.1 : 1.3; if (!fromPad) b.boostCd = BCD; S.boosts++; SFX.play('boost');
    }
    function jump() { const b = S.bot; if (b.jumpT > 0 || b.jumpCd > 0) { SFX.play('miss'); return; } b.jumpT = CFG.jump.t; b.jumpCd = JCD; S.jumps++; SFX.play('jump'); }
    let lastHud = '';
    function hud(force) {
      const t = S.t.toFixed(1), sg = segAt(S.bot.x), k = [t, sg.k, S.rank].join(); if (k === lastHud && !force) return; lastHud = k;
      $('#hTime', app).textContent = t; $('#hTime', app).parentElement.classList.toggle('low', !M.endless && M.time - S.t <= 10 && S.st === 'play');
      $('#hZone', app).textContent = RCS.NAME[sg.k] || ''; $('#hLeg', app).textContent = M.endless ? `🏃 ${Math.max(0, Math.round((S.bot.x - 230) / 10))}m` : mode === 'ai' ? '🤖 AI 레이스' : '⏱ 타임어택';
      const P = x => clamp((x - S.C.START) / (S.C.FIN - S.C.START), 0, 1) * 100 + '%';
      if (!M.endless) { $('#hDot', app).style.left = P(S.bot.x); $('#hProg', app).style.width = P(S.bot.x); $$('#hAiDots .ai-dot', app).forEach((d, i) => { d.style.left = P(S.ais[i].x); }); }
      $('#hDot', app).parentElement.style.visibility = M.endless ? 'hidden' : 'visible';
      if (mode === 'ai') { const lead = Math.max(...S.ais.map(A => A.x)), gap = Math.round((lead - S.bot.x) / 10); $('#hRank', app).innerHTML = `<b>${S.rank}</b><small>위 / 4</small><em>${S.rank === 1 ? '🥇 선두!' : `선두와 ${Math.max(0, gap)}m`}</em>`; }
    }
    function update(dt) {
      S.fx.forEach(p => { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 500 * dt; }); S.fx = S.fx.filter(p => p.t < p.life);
      S.pops.forEach(p => { p.t += dt; p.y -= 40 * dt; }); S.pops = S.pops.filter(p => p.t < 1.2);
      const b = S.bot, C = S.C;
      if (M.endless) { if (S.st === 'play') { const vmax = CFG.endlessMax * CFG.base * ter.flat * MOT, v = Math.min(M.endless.scroll + M.endless.accel * S.t, vmax); S.cam += v * dt; S.scrollV = v; extend(); } }   // 화면 속도는 내 평지 속도의 85%까지만(끝없이 빨라지지 않아요)
      else S.cam = lerp(S.cam, clamp(b.x - 560 + clamp(b.vx * 0.35, -80, 220), 0, C.W - 1600), 1 - Math.exp(-dt * 4));   // 빠를수록 앞을 더 보여 줘요
      C.movers.forEach(m => { m.ph += dt * m.sp; m.cy = m.y + Math.sin(m.ph) * m.amp; });
      if (S.st !== 'play') return;
      S.t += dt; S.shield.step(dt);
      let ix = Input.x, iy = Input.y; const il = Math.hypot(ix, iy); if (il > 1) { ix /= il; iy /= il; }
      if (Input.takeAct()) boost(false);
      if (Input.takeBoost()) jump();
      b.boostT = Math.max(0, b.boostT - dt); b.boostCd = Math.max(0, b.boostCd - dt); b.slowT = Math.max(0, b.slowT - dt); b.jumpCd = Math.max(0, b.jumpCd - dt);
      if (b.jumpT > 0) { b.jumpT -= dt; b.z = Math.sin(Math.PI * (1 - b.jumpT / CFG.jump.t)) * 70; if (b.jumpT <= 0) { b.z = 0; SFX.play('land'); for (let i = 0; i < 8; i++) S.fx.push({ x: b.x + rand(-30, 30), y: b.y, vx: rand(-90, 90), vy: rand(-80, -20), t: 0, life: 0.45, c: '#c9b48a' }); } }
      const air = b.jumpT > 0, sg = segAt(b.x), onPlank = onPlankAt(b.x, b.y);
      const tk = air ? (b.airTk || ter.flat) : sg.k === 'rock' ? ter.rock : sg.k === 'mud' && !onPlank ? ter.mud : ter.flat; if (!air) b.airTk = tk;
      const spurt = !M.endless && b.x > C.FIN - 700; if (spurt && !S.spurt) { S.spurt = true; Kit.bigLab(G, 'FINAL STRETCH!', 'fev'); SFX.play('power-up'); }
      const sp = CFG.base * MOT * tk * (b.boostT > 0 ? b.boostK : 1) * (b.slowT > 0 ? 0.35 : 1) * (spurt ? 1.12 : 1);
      const kk = 1 - Math.exp(-dt * 6); b.vx = lerp(b.vx, ix * sp, kk); b.vy = lerp(b.vy, iy * sp * 0.85, kk);
      const wall = wallAt(b.x), y0 = wall ? wall.y0 : RCS.Y0, y1 = wall ? wall.y1 : RCS.Y1;
      const p = { x: clamp(b.x + b.vx * dt, M.endless ? S.cam + 30 : 40, M.endless ? S.cam + 1570 : C.W - 40), y: clamp(b.y + b.vy * dt, y0, y1) };
      /* 충돌: 밀어내기 + 감속. 점프 중이면 낮은 장애물은 넘어가요 */
      const OB = obsAll().filter(o => !(air && RCS.LOW[o.k]));
      OB.forEach(o => { const q = { x: p.x, y: p.y }; Kit.pushOut(q, 30, [o]); if (Math.hypot(q.x - p.x, q.y - p.y) > 0.5) { p.x = q.x; p.y = q.y; collide(o); } });
      b.x = p.x; b.y = clamp(p.y, y0, y1);
      nearMiss(OB);
      if (M.endless) { S.pinT = b.x <= S.cam + 34 ? (S.pinT || 0) + dt : 0; if (S.pinT > 0.6) return finish(false, 'caught'); }
      if (Math.abs(b.vx) > 20) b.face = b.vx > 0 ? 1 : -1;
      if (Math.hypot(b.vx, b.vy) > 30) { b.ft += dt; if (b.ft > 0.12) { b.ft = 0; b.frame++; if (!air && ((sg.k === 'mud' && !onPlank) || sg.k === 'rock')) S.fx.push({ x: b.x - b.face * 30, y: b.y, vx: -b.face * 40, vy: -60, t: 0, life: 0.5, c: sg.k === 'mud' ? '#6b4a2a' : '#9aa0a8' }); }
        S.stepT -= dt; if (S.stepT <= 0 && !air) { S.stepT = 0.22; if (sg.k === 'rock') SFX.play('stepr'); else if (sg.k === 'mud' && !onPlank) SFX.play('stepm'); } }   // 지형마다 다른 발소리
      const tkey = onPlank ? 'plank' : sg.k; if (tkey !== S.lastTer) { S.lastTer = tkey; if (tkey === 'rock') SFX.play('clank'); if (tkey === 'mud') SFX.play('splash'); }
      if (b.sayT > 0) b.sayT -= dt;
      if (onPlank && !b.onPlank) { S.shortcut++; say('🌉 지름길! 나무 다리', 1.2); SFX.play('beep'); } b.onPlank = onPlank;
      C.plants.forEach(pl => { if (Math.hypot(b.x - pl.x, (b.y - pl.y) * 1.3) < 62 && b.slowT <= 0) { if (S.shield.use()) { say('🛡️ 보호 장갑: 멈춰서 식물을 지켰어요', 1.2); b.slowT = 0.3; return; } b.slowT = 0.9; S.plantHits++; S.segHit = true; S.nearRun = 0; SFX.play('warn'); say('🌸 보호 식물이에요! 돌아가요', 1.4); } });
      C.pads.forEach(pd => { if (!air && Math.abs(b.x - pd.x) < 70 && Math.abs(b.y - pd.y) < 45 && b.boostT < 0.3) { boost(true); burst(b.x, b.y, 10, ['#9ff3ff', '#fff']); } });
      if (!M.endless) C.segs.forEach((s2, i) => { if (!i || S.cp[i] || b.x < s2.x0) return; S.cp[i] = S.t; S.splits.push(Math.round(S.t * 10) / 10); SFX.play('count');
        const bs = (Kit.prog('race').best[stageN] || {}).splits, ref = bs && bs[S.splits.length - 1], d = ref != null ? S.t - ref : null;
        pop(b.x, b.y - 170, `✔ ${S.t.toFixed(1)}초${d != null ? (d <= 0 ? ` (−${(-d).toFixed(1)})` : ` (+${d.toFixed(1)})`) : ''}`, d != null && d <= 0 ? '#9cff8a' : '#9ff3ff');
        const sp2 = $('#hSplit', app); sp2.innerHTML = d != null ? `<span class="${d <= 0 ? 'good' : 'bad'}">${d <= 0 ? '▼' : '▲'} ${Math.abs(d).toFixed(1)}초</span>` : ''; });
      const inPlant = sg.k === 'plant'; if (inPlant && !S.inPlant) S.segHit = false;
      if (!inPlant && S.inPlant) { if (!S.segHit) { S.safePass++; S.score += 500; pop(b.x, b.y - 200, '🌸 보호 구역 안전 통과 +500', '#b6ff9a', 1.1); SFX.play('bloom'); Codex.see('nature', 'plants', '로봇 챌린지: 보호 식물 구역을 안전하게 통과'); } } S.inPlant = inPlant;
      S.recT += dt; if (S.recT >= 0.1) { S.recT = 0; S.rec.push([Math.round(b.x), Math.round(b.y)]); }
      if (mode === 'ai') { S.ais.forEach(A => aiStep(A, dt)); const before = S.rank; S.rank = 1 + S.ais.filter(A => A.fin ? (!S.finAt || A.finT < S.finAt) : A.x > b.x).length;
        if (S.rank < before && S.t > 2) { S.overtakes++; pop(b.x, b.y - 210, `🔥 추월! ${S.rank}위`, '#ffb347', 1.2); SFX.play('pass'); } }
      if (S.nearRun && S.t - S.nearT > 4) S.nearRun = 0;
      if (!M.endless && b.x >= C.FIN) finish(true);
      if (S.st === 'play' && !M.endless && S.t >= M.time) finish(false);
      hud();
    }
    function collide(o) {   // 충돌: 잠깐 느려지고 NEAR MISS 연속이 끊겨요(한 장애물에 한 번만 감속)
      const b = S.bot; o = S.C.solids.find(x => x.id === o.id) || S.C.movers.find(x => x.id === o.id) || o; o.hitBy = o.hitBy || {}; if (o.hitBy.me) return; o.hitBy.me = 1;
      S.hits++; S.nearRun = 0; if (S.shield.use()) { say('🛡️ 보호 장갑!', 0.8); return; } b.slowT = Math.max(b.slowT, 0.45 * Lab.hitSlow()); SFX.play('clank');
    }
    function nearMiss(OB) {   // NEAR MISS: 부딪히지 않고 가까이 지나간 장애물(한 장애물에 한 번 · 보호 식물은 아니에요)
      const b = S.bot; if (b.jumpT > 0) return;
      OB.forEach(o0 => { const o = S.C.solids.find(x => x.id === o0.id) || S.C.movers.find(x => x.id === o0.id); if (!o || o.nm || (o.hitBy && o.hitBy.me)) return;
        const ox = o.x, oy = o.mover ? o.cy : o.cy != null ? o.cy : o.y, edge = o.r ? Math.hypot(b.x - ox, b.y - oy) - o.r - 30 : Math.hypot(b.x - clamp(b.x, o.x0, o.x1), b.y - clamp(b.y, o.y0, o.y1)) - 30;
        if (edge < CFG.nearMiss && Math.abs(b.x - ox) < 60) o.close = 1;
        if (o.close && b.x > (o.x1 || ox + (o.r || 0)) + 30) { o.nm = 1; if (o.hitBy && o.hitBy.me) return; S.near++; S.nearRun = S.t - S.nearT < 4 ? S.nearRun + 1 : 1; S.nearT = S.t; S.nearBest = Math.max(S.nearBest, S.nearRun);
          S.score += 100 + 25 * Math.min(10, S.nearRun); b.boostCd = Math.max(0, b.boostCd - 0.8); pop(b.x, b.y - 150, `✨ NEAR MISS${S.nearRun > 1 ? ' ×' + S.nearRun : ''}`, '#9ff3ff', 1); SFX.play('near'); Ach.ev('race', { near: S.nearRun }); } });
    }
    /* ---------- AI 로봇 한 프레임 ---------- */
    function aiStep(A, dt) {
      const C = S.C; A.boostT = Math.max(0, A.boostT - dt); A.boostCd = Math.max(0, A.boostCd - dt); A.slowT = Math.max(0, A.slowT - dt);
      if (A.fin) { A.vx *= 0.95; A.x += A.vx * dt; return; }
      const P = A.path; while (A.pIdx < P.length - 1 && P[A.pIdx][0] < A.x + 40) A.pIdx++;
      const tgt = P[Math.min(A.pIdx + 1, P.length - 1)]; let ty = tgt[1];
      C.movers.forEach(m => { if (m.x - A.x > -20 && m.x - A.x < 170 && Math.abs(m.cy - A.y) < 95) ty += (A.y - m.cy > 0 ? 1 : -1) * 130 * A.D.dodge; });   // 움직이는 장애물 피하기(기술봇이 가장 잘해요)
      const sg = segAt(A.x), onP = onPlankAt(A.x, A.y), tk = sg.k === 'rock' ? A.T.rock : sg.k === 'mud' && !onP ? A.T.mud : A.T.flat;
      if (A.boostCd <= 0 && (A.k !== 'speed' || sg.k === 'flat' || sg.k === 'boost' || sg.k === 'start') && Math.random() < dt * 2) { A.boostT = 1.3; A.boostCd = A.D.boostEvery; }
      C.pads.forEach(pd => { if (Math.abs(A.x - pd.x) < 70 && Math.abs(A.y - pd.y) < 45 && A.boostT < 0.3) A.boostT = 1.1; });
      const sp = CFG.base * tk * (A.boostT > 0 ? 1.6 : 1) * (A.slowT > 0 ? 0.35 : 1) * (A.x > C.FIN - 700 ? 1.12 : 1);
      const dx = tgt[0] - A.x, dy = ty - A.y, d = Math.hypot(dx, dy) || 1, kk = 1 - Math.exp(-dt * 6);
      A.vx = lerp(A.vx, dx / d * sp, kk); A.vy = lerp(A.vy, dy / d * sp * 0.85, kk);
      const w = wallAt(A.x), y0 = w ? w.y0 : RCS.Y0, y1 = w ? w.y1 : RCS.Y1, p = { x: A.x + A.vx * dt, y: clamp(A.y + A.vy * dt, y0, y1) };
      obsAll().forEach(o => { const q = { x: p.x, y: p.y }; Kit.pushOut(q, 30, [o]); if (Math.hypot(q.x - p.x, q.y - p.y) > 0.5) { p.x = q.x; p.y = q.y; const oo = C.solids.find(x => x.id === o.id) || C.movers.find(x => x.id === o.id); if (oo) { oo.hitBy = oo.hitBy || {}; if (!oo.hitBy[A.k]) { oo.hitBy[A.k] = 1; A.slowT = Math.max(A.slowT, 0.45 * A.D.hit); A.hits++; } } } });
      A.x = p.x; A.y = clamp(p.y, y0, y1);
      C.plants.forEach(pl => { if (Math.hypot(A.x - pl.x, (A.y - pl.y) * 1.3) < 62 && A.slowT <= 0) A.slowT = 0.9; });
      if (Math.abs(A.vx) > 20) A.face = A.vx > 0 ? 1 : -1; A.ft += dt; if (A.ft > 0.13) { A.ft = 0; A.frame++; }
      if (A.x >= C.FIN) { A.fin = 1; A.finT = S.t; S.finishOrder.push(A.k); }
    }
    function draw() {
      const T = now(), cx = Math.round(S.cam), C = S.C; g.clearRect(0, 0, 1600, 900);
      if (Assets.ok('bg-race')) C.segs.forEach(sg => { if (sg.x1 < cx || sg.x0 > cx + 1600) return; const sx = Math.max(sg.x0, cx), ex = Math.min(sg.x1, cx + 1600); g.drawImage(IMG['bg-race'], sg.c[0] + (sx - sg.x0), 0, ex - sx, 900, sx - cx, 0, ex - sx, 900); });
      if (RCS.TINT[stageN]) { g.fillStyle = RCS.TINT[stageN]; g.fillRect(0, 0, 1600, 900); }
      g.save(); g.translate(-cx, 0);
      C.walls.forEach(w => { for (let x = w.x0 + 30; x < w.x1; x += 80) { Kit.sprite(g, 'a3-r-rocks', x, w.y0 - 6, 70); Kit.sprite(g, 'a3-r-rocks', x + 40, w.y1 + 58, 70); } g.fillStyle = 'rgba(60,50,40,.35)'; g.fillRect(w.x0, 0, w.x1 - w.x0, w.y0 - 40); g.fillRect(w.x0, w.y1 + 40, w.x1 - w.x0, 900 - w.y1 - 40); });
      C.planks.forEach(pk => { for (let x = pk.x0 + 30; x < pk.x1; x += 90) Kit.sprite(g, 'a3-bridge-log', x, pk.y1 + 6, 84); g.font = 'bold 24px sans-serif'; g.textAlign = 'center'; g.fillStyle = '#fff'; g.strokeStyle = 'rgba(0,30,20,.8)'; g.lineWidth = 5; g.strokeText('🌉 지름길', (pk.x0 + pk.x1) / 2, pk.y0 - 18); g.fillText('🌉 지름길', (pk.x0 + pk.x1) / 2, pk.y0 - 18); });
      C.segs.forEach((sg, i) => { if (i && sg.k !== 'finish') Kit.sprite(g, 'a3-r-checkpoint', sg.x0, 120, 90); if (sg.k === 'gate') Kit.sprite(g, 'a3-r-warn', sg.x0 + 30, 104, 60); if (sg.k === 'boost') Kit.sprite(g, 'a3-r-chevron', sg.x0 + 30, 104, 60); });
      if (!M.endless) { Kit.sprite(g, 'a3-r-finish', C.FIN, 470, 130); Kit.sprite(g, 'a3-bunting', C.FIN + 60, 140, 80); Kit.sprite(g, 'a3-bunting', C.START, 110, 70); if (S.t < 1.2 && S.st === 'play') for (let i = 0; i < 5; i++) Kit.sprite(g, 'a3-r-dust', 120 + i * 20 - S.t * 80, 500 + i * 20, 60, { alpha: Math.max(0, 1 - S.t) }); }
      C.pads.forEach(pd => Kit.sprite(g, 'a3-r-boost', pd.x, pd.y + 30, 64));
      const items = [];
      C.plants.forEach(pl => items.push({ y: pl.y, f: () => Kit.sprite(g, pl.k, pl.x, pl.y + 30, 80) }));
      C.solids.forEach(o => items.push({ y: o.y, f: () => Kit.sprite(g, o.k, o.x, o.y + 36, o.r ? 90 : 76) }));
      C.movers.forEach(m => items.push({ y: m.cy, f: () => { g.save(); g.setLineDash([8, 8]); g.strokeStyle = 'rgba(255,220,120,.5)'; g.lineWidth = 4; g.beginPath(); g.moveTo(m.x, m.y - m.amp); g.lineTo(m.x, m.y + m.amp); g.stroke(); g.restore(); Kit.sprite(g, m.k, m.x, m.cy + 36, 76); } }));
      if (S.ghost && S.st !== 'ready') { const i = Math.min(S.ghost.length - 1, Math.floor(S.t * 10)), gp = S.ghost[i]; if (gp) items.push({ y: gp[1], f: () => { Kit.drawRobot(g, robot, gp[0], gp[1], RCS.SIZE, { alpha: 0.35 }); g.font = 'bold 20px sans-serif'; g.textAlign = 'center'; g.fillStyle = 'rgba(255,255,255,.8)'; g.fillText('👻 내 최고 기록', gp[0], gp[1] - RCS.SIZE - 6); } }); }
      S.ais.forEach(A => items.push({ y: A.y, f: () => { if (A.boostT > 0) Kit.sprite(g, 'a3-x-boost', A.x - A.face * 100, A.y - 50, 50, { flip: A.face < 0, alpha: 0.6, center: 1 }); Kit.drawRobot(g, A.robot, A.x, A.y, RCS.SIZE * 0.95, { face: A.face, frame: A.frame % 2, rot: A.slowT > 0 ? Math.sin(T * 30) * 0.06 : 0 });
        g.font = 'bold 18px sans-serif'; g.textAlign = 'center'; g.lineWidth = 4; g.strokeStyle = 'rgba(0,0,0,.6)'; const tag = { speed: '⚡SPEED', tech: '🎯TECH', power: '💪POWER' }[A.k]; g.strokeText(tag, A.x, A.y - RCS.SIZE - 4); g.fillStyle = { speed: '#ff9ad5', tech: '#b6ff9a', power: '#9ff3ff' }[A.k]; g.fillText(tag, A.x, A.y - RCS.SIZE - 4); } }));
      const b = S.bot; items.push({ y: b.y, f: drawBot }); items.sort((p, q) => p.y - q.y); items.forEach(i => i.f(T));
      S.fx.forEach(p => { g.globalAlpha = Math.max(0, 1 - p.t / p.life); g.fillStyle = p.c; g.beginPath(); g.arc(p.x, p.y, 5, 0, 6.28); g.fill(); }); g.globalAlpha = 1;
      g.textAlign = 'center'; g.textBaseline = 'middle';
      S.pops.forEach(p => { g.globalAlpha = Math.min(1, 1.2 - p.t); g.font = `900 ${Math.round(30 * p.s)}px sans-serif`; g.lineWidth = 6; g.strokeStyle = 'rgba(0,40,30,.85)'; g.strokeText(p.txt, p.x, p.y); g.fillStyle = p.c; g.fillText(p.txt, p.x, p.y); }); g.globalAlpha = 1;
      if (b.sayT > 0 && b.say) { g.font = 'bold 26px sans-serif'; const w = g.measureText(b.say).width + 30, y = Math.max(40, b.y - RCS.SIZE - 10 - b.z);
        g.fillStyle = 'rgba(255,255,255,.95)'; g.strokeStyle = '#2b4a3a'; g.lineWidth = 3; g.beginPath(); g.roundRect(b.x - w / 2, y - 24, w, 46, 16); g.fill(); g.stroke(); g.fillStyle = '#1d3b2a'; g.fillText(b.say, b.x, y); }
      g.restore();
      const fast = b.boostT > 0 || S.spurt || (M.endless && S.t > 30);
      if (fast && S.st === 'play') { g.save(); for (let i = 0; i < (b.boostT > 0 ? 20 : 12); i++) { const y = 120 + ((i * 97 + T * 40) % 700), len = 70 + (i * 37) % 90, sp = (T * 1100 + i * 200) % 300, x0 = i % 2 ? 1600 - sp : sp - len; g.strokeStyle = 'rgba(255,240,180,.5)'; g.lineWidth = 3; g.beginPath(); g.moveTo(x0, y); g.lineTo(x0 + len, y); g.stroke(); } g.restore(); }
      if (S.spurt && S.st === 'play') { g.font = '900 34px sans-serif'; g.textAlign = 'center'; g.lineWidth = 6; g.strokeStyle = 'rgba(80,30,0,.8)'; g.strokeText('🏁 FINAL STRETCH', 800, 70); g.fillStyle = '#ffd84a'; g.fillText('🏁 FINAL STRETCH', 800, 70); }
      if (M.endless && S.st === 'play') { const gr = g.createLinearGradient(0, 0, 120, 0); gr.addColorStop(0, 'rgba(255,60,40,.45)'); gr.addColorStop(1, 'rgba(255,60,40,0)'); g.fillStyle = gr; g.fillRect(0, 0, 120, 900); }
    }
    function drawBot(T) {
      const b = S.bot, moving = Math.hypot(b.vx, b.vy) > 30, skin = isSkin(robot);
      if (b.z > 0) { g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(b.x, b.y, 50 - b.z * 0.3, 12, 0, 0, 6.28); g.fill(); }
      if (b.boostT > 0) { Kit.sprite(g, 'a3-x-boost', b.x - b.face * 110, b.y - 50 - b.z, 60, { flip: b.face < 0, alpha: 0.7, center: 1 }); for (let i = 1; i <= 2; i++) Kit.drawRobot(g, robot, b.x - b.face * 30 * i, b.y - b.z, RCS.SIZE, { face: b.face, alpha: 0.2 / i }); }
      if (S.shield.has) { g.strokeStyle = S.shield.ready ? 'rgba(120,220,255,.7)' : 'rgba(120,220,255,.15)'; g.lineWidth = 4; g.beginPath(); g.ellipse(b.x, b.y - 60 - b.z, 70, 80, 0, 0, 6.28); g.stroke(); }
      Kit.drawRobot(g, robot, b.x, b.y - b.z, RCS.SIZE, { face: b.face, frame: robot.move === 'wheel' && !skin ? 0 : b.frame % 2, bob: skin && moving && !b.z ? -Math.abs(Math.sin(T * 12)) * 5 : 0, rot: b.z ? -0.12 * b.face : b.slowT > 0 ? Math.sin(T * 30) * 0.06 : moving ? clamp(b.vx / 1600, -0.08, 0.08) : 0 });
      g.font = 'bold 18px sans-serif'; g.textAlign = 'center'; g.fillStyle = '#fff36b'; g.strokeStyle = 'rgba(0,0,0,.6)'; g.lineWidth = 4; g.strokeText('▼ 나', b.x, b.y - RCS.SIZE - 4 - b.z); g.fillText('▼ 나', b.x, b.y - RCS.SIZE - 4 - b.z);
    }
    function medalOf(t) { return !M.medal ? 0 : t <= M.medal[0] ? 3 : t <= M.medal[1] ? 2 : t <= M.medal[2] ? 1 : 0; }
    function finish(clear, why) {
      const R = G.round; if (R.fin) return; R.fin = true; S.st = 'over'; Input.reset(); Music.stop();
      const time = Math.round(S.t * 10) / 10, d = Store.data, dist = Math.max(0, Math.round((S.bot.x - 230) / 10)), medal = clear ? medalOf(time) : 0;
      S.finAt = clear ? S.t : null; const rank = mode === 'ai' && clear ? 1 + S.ais.filter(A => A.fin && A.finT < S.t).length : null; if (rank) S.rank = rank;
      /* 남은 AI의 예상 도착 시간(지금 속도로 계속 달린다고 보고 계산 · 순위표용) */
      const table = mode === 'ai' ? [{ n: esc(robot.name) + ' (나)', t: clear ? time : null, me: 1, robot }].concat(S.ais.map(A => ({ n: A.n, robot: A.robot, t: A.fin ? Math.round(A.finT * 10) / 10 : Math.round((S.t + (S.C.FIN - A.x) / Math.max(60, CFG.base * A.T.flat * 0.8)) * 10) / 10, est: !A.fin }))).sort((a, b) => (a.t == null ? 1e9 : a.t) - (b.t == null ? 1e9 : b.t)) : null;
      let C, moveBest = false; const up = Lab.upgraded();
      if (M.endless) { S.score = dist * 10 + S.safePass * 500 + S.near * 100; C = Kit.commitStage('race', 'E', { score: S.score, progress: Math.min(1, dist / 300), record: { score: S.score, dist, time, move: robot.move, up } }); }
      else {
        S.score += clear ? Math.max(0, Math.round((M.time - time) * 100)) + (stageN === 5 ? 3000 : 0) + (rank === 1 ? 2000 : rank === 2 ? 800 : 0) : 0;
        const mk = robot.move + ':' + stageN, prevMove = d.raceBest[mk];
        if (clear && (!prevMove || time < prevMove)) { d.raceBest[mk] = time; moveBest = true; d.ghosts[ghostKey()] = S.rec; }
        if (clear && (!d.raceBest[robot.move] || time < d.raceBest[robot.move])) d.raceBest[robot.move] = time;
        C = Kit.commitStage('race', stageN, { clear, partial: Object.keys(S.cp).length >= 2, score: S.score, time, timeBest: true, stars: Math.max(1, medal), progress: clamp((S.bot.x - S.C.START) / (S.C.FIN - S.C.START), 0, 1), record: { time, move: robot.move, score: S.score, splits: S.splits, medal, rank, up } });
      }
      Ach.ev('race', { finish: clear && !M.endless, rank, stage: stageN, plants: S.plantHits, dist: M.endless ? dist : 0, near: S.nearBest });
      if (clear) burst(S.bot.x, S.bot.y - 100, 50, ['#ffe066', '#ff8a3d', '#9ff3ff', '#ffffff', '#b6ff9a']);
      G.msg.innerHTML = M.endless ? '<span class="cd up">잡혔어요!</span>' : clear ? `<span class="cd clear">${rank ? rank + '위 GOAL!' : 'GOAL!'} ${['', '🥉', '🥈', '🥇'][medal]}</span>` : '<span class="cd up">TIME UP</span>'; SFX.play(clear ? 'clear' : 'timeup');
      S.result = { clear, stars: Math.max(1, medal), C, time, medal, rank };
      const MED = ['메달 없음', '🥉 동메달', '🥈 은메달', '🥇 금메달'];
      const podium = table ? `<div class="podium">${[1, 0, 2].map(i => table[i] ? `<div class="pd p${i + 1} ${table[i].me ? 'me' : ''}"><canvas width="460" height="460" data-pd="${i}"></canvas><b>${i + 1}위</b><small>${table[i].n}</small></div>` : '').join('')}</div>
        <table class="rank-t">${table.map((r, i) => `<tr class="${r.me ? 'me' : ''}"><td>${i + 1}위</td><td>${r.n}</td><td>${r.t == null ? '완주 못 함' : r.t + '초' + (r.est ? ' (예상)' : '')}</td></tr>`).join('')}</table>` : '';
      G.later(() => { G.msg.innerHTML = ''; Kit.result(G, { id: 'race', stage: stageN, C, clear: clear || !!M.endless, stars: M.endless ? 0 : clear ? Math.max(1, medal) : 0, isBest: C.isBest || moveBest,
        goalText: M.endless ? `${dist}m 달림` : `${mode === 'ai' ? 'AI 레이스' : '타임어택'} · 🥇${M.medal[0]} · 🥈${M.medal[1]} · 🥉${M.medal[2]}초`, failText: '체크포인트까지 왔어요! 지름길·점프·연속 부스터를 써 봐요.',
        stats: M.endless ? [['🏃', `${dist}m`, C.isBest ? '<em class="newbest">NEW 최고!</em>' : '달린 거리'], ['⏱', `${time}초`, '버틴 시간'], ['✨', `${S.near}번`, `NEAR MISS (연속 ${S.nearBest})`], ['🌸', S.plantHits ? `${S.plantHits}번` : '모두 지킴', '보호 식물']]
          : [['⏱', clear ? `${time}초` : '-', C.isBest ? '<em class="newbest">NEW 최고 기록!</em>' : '주행 시간'], rank ? ['🏆', `${rank}위`, '순위'] : ['🏅', MED[medal], '메달'], ['✨', `${S.near}번`, `NEAR MISS (연속 ${S.nearBest})`], [PERF[robot.move].ic, d.raceBest[robot.move + ':' + stageN] ? `${d.raceBest[robot.move + ':' + stageN]}초` : '-', moveBest ? `<em class="newbest">${PERF[robot.move].n} 최고!</em>` : `${PERF[robot.move].n} 최고`], ['🌸', S.plantHits ? `${S.plantHits}번` : '모두 지킴', '보호 식물']],
        extraHTML: podium + (M.endless ? '' : `<p class="r-mode">${rank ? MED[medal] + ' · ' : ''}이동 장치별 최고: ${['wheel', 'legs', 'track'].map(m => `${PERF[m].ic} ${d.raceBest[m + ':' + stageN] ? d.raceBest[m + ':' + stageN] + '초' : '-'}`).join(' · ')}${up ? ' · 🔬 업그레이드 적용 기록' : ''}</p>`) });
        $$('.podium canvas').forEach(cv => { const r = table[+cv.dataset.pd]; if (r) RobotArt.draw(cv.getContext('2d'), r.robot); }); }, 900);
    }
    function start() {   // 출발 신호등: 빨강 3번 → 초록
      if (S.st !== 'ready') return; S.st = 'count'; closeOverlay(); let n = Kit.cdN(G); Store.data.seen.race = 1; const m = G.msg;
      const tick = () => { if (n > 0) { m.innerHTML = `<div class="lights">${[3, 2, 1].map(i => `<i class="${i >= n ? 'r' : ''}"></i>`).join('')}</div>`; SFX.play('count'); n--; G.later(tick, 600); }
        else { m.innerHTML = '<div class="lights go"><i></i><i></i><i></i></div>'; SFX.play('go'); S.st = 'play'; Music.start('race'); G.later(() => { if (m.querySelector('.lights.go')) m.innerHTML = ''; }, 600); } };
      tick();
    }
    const pz = () => { if (S.st === 'play') { S.st = 'pause'; Kit.pause(G); } };
    Kit.wire(G, { id: 'race', start, again: newRound, stageNow: () => stageN, pause: pz, resume: () => { closeOverlay(); if (S.st === 'pause') { S.st = 'play'; Input.reset(); Music.resume(); } },
      escape: () => { if (S.st === 'play') pz(); else if (S.st === 'pause') { closeOverlay(); S.st = 'play'; Music.resume(); } }, hidden: pz,
      custom: (k, t) => { if (t.dataset.rmode) { Store.data.settings.raceMode = t.dataset.rmode; Store.save(); SFX.play('click'); newRound(); return true; }
        if (t.dataset.rmove) { robot.move = t.dataset.rmove; Store.save(); SFX.play('click'); newRound(); return true; } return false; } });
    newRound(); sc.loop(dt => { update(dt); draw(); });
    window.__game = { id: 'race', get S() { return S; }, get M() { return M; }, get stage() { return stageN; }, get mode() { return mode; }, segAt: x => segAt(x), obs: () => obsAll(), aiPlan: A => aiPlan(A) };
  },
  leave() { window.__game = null; Music.stop(); }
});
