/* GAME 03 숲을 지켜라 — 위험 신호 탐지 → 안전한 길로 신고 장소까지 → 신고!
   핵심: 위험한 곳(빨간 원)에 들어가지 않고, 안전한 곳에서 확인하고 사람에게 알려요. 들어가야만 성공하는 상황은 없어요.
   배경: 선생님이 주신 위에서 본 숲(forest-top). 로봇은 흙길과 풀밭(안전한 땅)에서만 움직여요. */
'use strict';
const FR = {
  PATHS: [[[110, 232], [330, 215], [420, 330], [500, 400], [500, 520], [560, 560], [700, 600], [820, 660], [950, 700], [1040, 715]],
    [[500, 520], [400, 600], [250, 680], [165, 760], [170, 890]],
    [[420, 330], [560, 330], [700, 262], [820, 222], [960, 222], [1080, 262], [1140, 330], [1180, 400], [1300, 440], [1415, 452]],
    [[1140, 300], [1190, 180], [1300, 112], [1400, 70], [1440, 20]],
    [[640, 470], [600, 385], [560, 330]], [[660, 480], [700, 600]], [[1050, 610], [1060, 715]]],   // 풀밭 ↔ 흙길 연결(그림 속 풀밭)
  CLEAR: [{ x: 640, y: 470, rx: 150, ry: 62 }, { x: 1050, y: 610, rx: 150, ry: 70 }, { x: 870, y: 640, rx: 90, ry: 45 }, { x: 290, y: 520, rx: 90, ry: 42 }],
  HALF: 78,   // 길 반폭(로봇 중심이 다닐 수 있는 범위)
  DANGER: [{ x: 250, y: 410 }, { x: 870, y: 372 }, { x: 1040, y: 85 }, { x: 610, y: 775 }, { x: 1250, y: 800 }, { x: 70, y: 580 }, { x: 1530, y: 240 }],
  STATION: [{ x: 150, y: 232, n: '서쪽 산불 감시탑' }, { x: 170, y: 860, n: '남쪽 산림 사무소' }, { x: 1405, y: 452, n: '동쪽 산불 감시탑' }, { x: 1420, y: 55, n: '북쪽 산불 감시탑' }],
  MOVE: { wheel: { sp: 335, grass: 0.8 }, legs: { sp: 285, grass: 1 }, track: { sp: 305, grass: 0.95 } },
  SCAN: { thermal: 560, camera: 450, claw: 380 },
  GATES: [{ x: 500, y: 460 }, { x: 960, y: 222 }, { x: 1180, y: 400 }, { x: 330, y: 640 }],   // STAGE 4·5: 막혔다 열리는 길목(늘 다시 열려요)
  DR: 112, SIZE: 150
};
function frSegDist(px, py, a, b) { const dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy, t = clamp(((px - a[0]) * dx + (py - a[1]) * dy) / L, 0, 1); return Math.hypot(px - a[0] - dx * t, py - a[1] - dy * t); }
function frOnPath(x, y) { let m = 1e9; FR.PATHS.forEach(P => { for (let i = 0; i < P.length - 1; i++) m = Math.min(m, frSegDist(x, y, P[i], P[i + 1])); }); return m; }
const frInClear = (x, y) => FR.CLEAR.some(c => ((x - c.x) / c.rx) ** 2 + ((y - c.y) / c.ry) ** 2 < 1);
function frNearest(x, y) { let best = [x, y], bd = 1e9; FR.PATHS.forEach(P => { for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], t = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy), 0, 1), px = a[0] + dx * t, py = a[1] + dy * t, d = Math.hypot(x - px, y - py); if (d < bd) { bd = d; best = [px, py]; } } }); return best; }
const frWalk = (x, y) => x > 20 && x < 1580 && y > 15 && y < 895 && (frOnPath(x, y) <= FR.HALF || frInClear(x, y));
/* ---------- ALPHA 5 회피 패턴 엔진 ----------
   위험은 항상 '예고(노란 빗금) → 발동(빨강)' 순서예요. 예고가 시작될 때 로봇이 지금 자리에서 예고 시간 안에
   걸어갈 수 있는 안전한 칸이 있는지 길찾기(격자 BFS)로 확인하고, 없으면 그 위험을 다시 고르거나 줄여요. */
const FRG = { ST: 20, W: 80, H: 45, ok: null };
function frGrid() { if (FRG.ok) return FRG.ok; const o = new Uint8Array(FRG.W * FRG.H); for (let j = 0; j < FRG.H; j++) for (let i = 0; i < FRG.W; i++) o[j * FRG.W + i] = frWalk(i * FRG.ST + 10, j * FRG.ST + 10) ? 1 : 0; return (FRG.ok = o); }
function frReach(x, y, budget) {   // 로봇이 budget(px) 안에 갈 수 있는 칸 [cx,cy] 목록
  const o = frGrid(), W = FRG.W, H = FRG.H, ST = FRG.ST, si = clamp(Math.floor(x / ST), 0, W - 1), sj = clamp(Math.floor(y / ST), 0, H - 1), dist = new Float32Array(W * H).fill(1e9), q = [si + sj * W], out = [];
  dist[q[0]] = 0; while (q.length) { const c = q.shift(), i = c % W, j = (c / W) | 0, d = dist[c]; out.push([i * ST + 10, j * ST + 10]);
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const ii = i + a, jj = j + b; if (ii < 0 || jj < 0 || ii >= W || jj >= H) continue; const n = ii + jj * W; if (!o[n] || dist[n] <= d + ST || d + ST > budget) continue; dist[n] = d + ST; q.push(n); } }
  return out;
}
const FR_HZ = {   // 모양마다: 맞았는지(hit) · 가장자리까지 거리(edge, 퍼펙트 회피 판정)
  cols: { hit: (h, x, y) => h.cols.some(c => x > c * 160 - 26 && x < c * 160 + 160 + 26), edge: (h, x, y) => Math.min(...h.cols.map(c => Math.max(c * 160 - x, x - c * 160 - 160))) - 26 },
  rows: { hit: (h, x, y) => h.rows.some(r => y > r * 150 - 26 && y < r * 150 + 150 + 26), edge: (h, x, y) => Math.min(...h.rows.map(r => Math.max(r * 150 - y, y - r * 150 - 150))) - 26 },
  circ: { hit: (h, x, y) => Math.hypot(x - h.x, y - h.y) < h.r + 26, edge: (h, x, y) => Math.hypot(x - h.x, y - h.y) - h.r - 26 },
  wedge: { hit: (h, x, y) => { const d = Math.hypot(x - h.x, y - h.y); if (d > h.R || d < 30) return false; const a = Math.atan2(y - h.y, x - h.x); return [0, Math.PI].some(o => { let da = ((a - h.a - o) % 6.283 + 9.425) % 6.283 - 3.1416; return Math.abs(da) < h.w / 2 + 26 / Math.max(d, 60); }); }, edge: () => 99 },
  safe: { hit: (h, x, y) => Math.hypot(x - h.x, y - h.y) > h.r - 20, edge: () => 99 }
};
Screens.add('fire', {
  enter(app, sc) {
    const robot = Store.data.robot; if (!robot) { Screens.go('garage', { fresh: true }); return; }
    const G = Kit.mount(app, sc, { id: 'fire', title: '숲을 지켜라', act: { ic: '📷', label: '위험 확인' },
      hud: `<div class="h-left"><div class="h-time"><span>⏱</span><b id="hTime">0</b></div><div class="h-score"><b id="hScore">0</b>점</div></div>
            <div class="h-mid"><div class="h-goal">🌲 <b id="hGot">0</b> / <span id="hGoal">3</span> 신고</div><div class="h-hp" id="hHp" hidden></div><div class="h-phase on" id="hPhase"></div><div class="h-scan"><span>📡 탐지</span><i><b id="hSig"></b></i></div></div>` });
    const g = G.g, mv0 = FR.MOVE[robot.move] || FR.MOVE.wheel, mv = Object.assign({}, mv0, { sp: mv0.sp * Lab.mul('motor') }), BCD = 4 * Lab.cdMul();   // 연구소: 이동 모터 · 부스터 엔진
    let M, S, stageN = 1;
    const scanR = () => (FR.SCAN[robot.tool] || 420) * M.detect * Lab.mul('detector');   // 연구소: 생명 탐지기
    function newRound() {
      G.newRound(); stageN = Kit.stage('fire'); M = Kit.cfg('fire', stageN);
      S = { st: 'ready', t: 0, left: M.time, score: 0, done: 0, ph: 1, hazard: 0, bumps: 0, roundT: 0, times: [], fx: [], pops: [], obs: [], obsT: 3, used: [], zones: [], movers: [], detected: 0,
        hp: M.hp || 0, inv: 0, wind: rand(0, 6.28), windT: 10, gates: M.gates ? FR.GATES.map((g, i) => ({ x: g.x, y: g.y, t: i * 2.5, st: 'open' })) : [],
        bot: { x: 640, y: 470, vx: 0, vy: 0, face: 1, boostT: 0, boostCd: 0, frame: 0, ft: 0, say: '', sayT: 0, stun: 0, inDanger: false, dashT: 0, dx: 0, dy: 0 }, beep: 0, danger: null, station: null,
        hz: [], patT: M.pat ? 4 : 1e9, patN: 0, queue: [], dodge: 0, dodgeRun: 0, dodgeBest: 0, hits: 0, final: null, shield: Lab.shield(), firstPat: {}, saved: [] };
      newDanger(); $('#hGoal', app).textContent = M.endless ? '∞' : M.phases ? 1 : M.rounds; hud(); hearts();
      Kit.ready(G, { id: 'fire', ic: '🌲', title: '숲을 지켜라', art: 'bg-fire-title', goal: M.endless ? '장애물을 피하며 위험 신호를 <b>계속</b> 신고해요!' : M.phases ? '위험 신호 <b>3개</b>를 찾고 → 장애물을 피해 → <b>최종 통신 지점</b>에서 신고!' : `위험 신호를 찾아 <b>${M.rounds}번</b> 신고해요!`,
        sub: ['🔴 빨간 원(위험한 곳)에는 들어가지 않아요', M.smokeMove ? '💨 연기가 바람 따라 움직여요' : '', M.gates ? '🚧 길목이 막혔다 열려요' : '', M.hp ? '❤️ 내구도 3칸' : '', M.pat ? '⚠️ 노란 빗금 = 곧 위험! 빗금 밖으로 · ⚡ 부스터 = 회피 대시' : ''].filter(Boolean).join(' · '),
        howto: [['🕹️', '길 따라 움직이기'], ['📷', '탐지기로 위험 확인'], ['📢', '신고 장소에서 신고']], bestFmt: (b, n) => n === 'E' ? `${b.done || 0}번 신고` : `${(b.score || 0).toLocaleString()}점` });
    }
    function hearts() { const el = $('#hHp', app); if (!el) return; el.hidden = !M.hp; el.innerHTML = '❤️'.repeat(Math.max(0, S.hp)) + '<i>' + '🤍'.repeat(Math.max(0, (M.hp || 0) - S.hp)) + '</i>'; }
    function damage(why) {   // 내구도: 맞은 뒤 1.3초 동안은 다시 다치지 않아요
      if (!M.hp || S.inv > 0 || S.st !== 'play') return; S.hits++; S.dodgeRun = 0;
      if (S.shield.use()) { S.inv = 1.3; say('🛡️ 보호 장갑이 막았어요!', 1.2); SFX.play('clank'); return; }   // 연구소: 보호 장갑 LV.3
      S.hp--; S.inv = 1.3; SFX.play('warn'); hearts(); say(why, 1.2); (S.hitLog = S.hitLog || []).push([Math.round(S.t), why]);
      if (S.hp <= 0) finalize(false, 'hp');
    }
    function newDanger() {
      const pool = FR.DANGER.filter(d => !S.used.includes(d) && Math.hypot(d.x - S.bot.x, d.y - S.bot.y) > 380); const d = pick(pool.length ? pool : FR.DANGER);
      S.used.push(d); if (S.used.length >= FR.DANGER.length) S.used = [d];
      S.danger = { x: d.x, y: d.y, ox: d.x, oy: d.y, seen: false, out: 0 }; S.station = null; S.ph = 1; S.roundT = 0; if (!M.phases) S.obs = []; phaseChip();
    }
    function phaseChip() { $('#hPhase', app).textContent = M.phases ? (S.ph === 1 ? `PHASE 1 · 위험 신호 ${S.detected}/3` : S.ph === 2 ? 'PHASE 2 · 장애물 피해 이동' : 'PHASE 3 · 최종 통신') : S.ph === 1 ? '1단계 · 위험 신호 찾기' : S.ph === 2 ? '2단계 · 안전한 길로 이동' : '3단계 · 신고하기'; }
    function say(t, s = 1.5) { S.bot.say = t; S.bot.sayT = s; }
    const pop = (x, y, t, c = '#fff36b', s = 1) => S.pops.push({ x, y, t: 0, txt: t, c, s });
    const burst = (x, y, n, cs) => { for (let i = 0; i < n; i++) { const a = rand(0, 6.28), s = rand(60, 220); S.fx.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 60, t: 0, life: rand(0.3, 0.6), c: pick(cs) }); } };
    function act() {
      const b = S.bot, D = S.danger;
      if (S.ph === 1) {
        if ((S.sig || 0) >= 0.35 && M.phases && S.detected < 2) { D.seen = true; S.zones.push(D); S.detected++; S.score += 300; pop(D.x, D.y - 120, `+300 위험 신호 ${S.detected}/3`); SFX.play('warn'); newDanger(); phaseChip(); return; }
        if ((S.sig || 0) >= 0.35) { D.seen = true; S.zones.push(D); S.ph = 2; S.score += 300; pop(D.x, D.y - 120, '+300 위험 확인!'); SFX.play('warn'); if (M.phases) { S.detected++; phaseBanner('PHASE 2', '장애물을 피해 최종 통신 지점으로!'); spawnMovers(2); } phaseChip();
          const far = FR.STATION.filter(s => S.zones.every(z => Math.hypot(s.x - z.x, s.y - z.y) > 420) && Math.hypot(s.x - b.x, s.y - b.y) > (M.phases ? 600 : 260)); S.station = M.phases ? (far.sort((p, q) => Math.hypot(q.x - b.x, q.y - b.y) - Math.hypot(p.x - b.x, p.y - b.y))[0] || FR.STATION[0]) : pick(far.length ? far : FR.STATION);
          if (!M.phases) Kit.banner(G, `🔥 연기를 확인했어요! 들어가지 말고 <b>${S.station.n}</b>에 알려요`, 2600); S.obsT = 2.5; }
        else { SFX.play('miss'); say(S.sig > 0 ? '조금 더 가까이(안전한 길에서)!' : '탐지기 신호를 따라가 봐요', 1.4); }
        return;
      }
      if (S.final && !S.final.done) { SFX.play('miss'); say('⚠️ 마지막 안전 구역을 먼저 지켜요!', 1.2); return; }
      if (S.ph >= 4) return;   // 이미 신고했어요(연타해도 점수는 한 번만)
      if (S.ph >= 2 && S.station && Math.hypot(S.station.x - b.x, S.station.y - b.y) < 110) report();
      else { SFX.play('miss'); say('신고 장소(📢)까지 가요', 1.2); }
    }
    function report() {
      if (S.ph >= 4 || S.st !== 'play') return;
      const sec = Math.round(S.roundT), bonus = Math.max(0, 40 - sec) * 20; S.score += 500 + bonus; S.done++; S.times.push(sec);
      pop(S.station.x, S.station.y - 100, `+${500 + bonus} 신고 완료!`, '#9ff3ff', 1.2); SFX.play('clear'); burst(S.station.x, S.station.y - 40, 30, ['#ffe066', '#fff', '#9ff3ff']);
      const D = S.danger; S.zones.forEach(z => { z.out = 1; }); S.zones = []; D.out = 1; Kit.banner(G, `📢 신고 완료! 🚒 산불 대원이 출동해 숲을 지켰어요 (${sec}초)`, 2400);
      S.ph = 4; hud(); Ach.ev('fire', { report: 1 });
      const sv = pick(['squirrel', 'owl', 'woodpecker']); S.saved.push({ k: sv, x: D.x, y: D.y, t: 0 }); Codex.see('life', sv, '숲을 지켜라: 신고로 지킨 숲에서 만남');
      if (M.phases || S.done >= M.rounds) { G.later(() => finalize(true), 1200); return; }
      if (M.endless && S.done >= 2 && S.movers.length < 1 + Math.floor(S.done / 3)) spawnMovers(1);
      G.later(() => { if (S.st === 'play' || S.st === 'pause') newDanger(); }, 2200);
    }
    function phaseBanner(t, sub) { const d = document.createElement('div'); d.className = 'phase-lab'; d.innerHTML = `${t}<small>${sub}</small>`; G.msg.appendChild(d); SFX.play('fever'); G.later(() => d.remove(), 1500); }
    function spawnMovers(n) {   // 굴러다니는 통나무: 길을 따라 왔다 갔다(1.2초 미리 길이 표시돼요)
      for (let k = 0; k < n; k++) { const P = pick(FR.PATHS.slice(0, 4)), i = Math.floor(rand(0, P.length - 1)); S.movers.push({ a: P[i], c: P[i + 1], u: 0, dir: 1, sp: 0.45 + rand(0, 0.25), warn: 1.2 }); }
    }
    function spawnObstacle() {
      const b = S.bot, st = S.station; if (!st) return;
      for (let k = 0; k < 40; k++) {   // 로봇과 신고 장소 사이의 길 위, 한쪽으로 치우쳐 놓아요 → 반대쪽으로 언제나 지나갈 수 있어요
        const P = pick(FR.PATHS), i = Math.floor(rand(0, P.length - 1)), t = rand(0.2, 0.8), a = P[i], c = P[i + 1];
        const x = lerp(a[0], c[0], t), y = lerp(a[1], c[1], t), nx = -(c[1] - a[1]), ny = c[0] - a[0], L = Math.hypot(nx, ny), side = Math.random() < 0.5 ? 1 : -1;
        const ox = x + nx / L * 44 * side, oy = y + ny / L * 44 * side, db = Math.hypot(ox - b.x, oy - b.y);
        if (db < 180 || db > 620 || Math.hypot(ox - st.x, oy - st.y) < 150 || S.obs.some(o => Math.hypot(o.x - ox, o.y - oy) < 140)) continue;
        S.obs.push({ x: ox, y: oy, r: 36, k: pick(['a3-log-branch', 'a3-thorn-a', 'a3-barrier', 'a3-log-hollow']), warn: 1, life: 7.5 }); return;
      }
    }
    let lastHud = '';
    function banner2(t) { Kit.banner(G, t, 1800); }
    function hud() { const k = [Math.ceil(S.left), Math.floor(S.t), S.score, S.done].join('|'); if (k === lastHud) return; lastHud = k;
      $('#hTime', app).textContent = M.endless ? Math.floor(S.t) : Math.max(0, Math.ceil(S.left)); $('#hTime', app).parentElement.classList.toggle('low', S.left <= 10 && S.st === 'play');
      $('#hScore', app).textContent = S.score.toLocaleString(); $('#hGot', app).textContent = S.done; }
    function update(dt) {
      S.fx.forEach(p => { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 500 * dt; }); S.fx = S.fx.filter(p => p.t < p.life);
      S.pops.forEach(p => { p.t += dt; p.y -= 40 * dt; }); S.pops = S.pops.filter(p => p.t < 1.2);
      if (S.danger && S.danger.out) S.danger.out = Math.min(3, S.danger.out + dt);
      if (S.st !== 'play') return;
      S.t += dt; S.left -= dt; S.roundT += dt; const b = S.bot;
      let ix = Input.x, iy = Input.y; const il = Math.hypot(ix, iy); if (il > 1) { ix /= il; iy /= il; }
      if (Input.takeBoost() && b.boostCd <= 0) { b.boostT = 1.2; b.boostCd = BCD; SFX.play('boost');   // 회피 대시: 누르는 순간 0.28초 빠르게 미끄러지고 그동안은 부딪히지 않아요
        if (M.pat && il > 0.2) { b.dashT = 0.28; b.dx = ix; b.dy = iy; SFX.play('dodge'); } }
      b.boostT = Math.max(0, b.boostT - dt); b.boostCd = Math.max(0, b.boostCd - dt); b.stun = Math.max(0, b.stun - dt); b.dashT = Math.max(0, b.dashT - dt); S.shield.step(dt);
      const grass = frOnPath(b.x, b.y) > FR.HALF * 0.75; let sp = mv.sp * (b.boostT > 0 ? 1.6 : 1) * (grass ? mv.grass : 1) * (b.stun > 0 ? 0.25 : 1);
      const kk = 1 - Math.exp(-dt * 8); b.vx = lerp(b.vx, ix * sp, kk); b.vy = lerp(b.vy, iy * sp * 0.9, kk);
      if (b.dashT > 0) { b.vx = b.dx * mv.sp * 2.4; b.vy = b.dy * mv.sp * 2.2; }
      const nx = b.x + b.vx * dt, ny = b.y + b.vy * dt;
      if (!frWalk(b.x, b.y)) { const q = frNearest(b.x, b.y); b.x = lerp(b.x, q[0], Math.min(1, dt * 6)); b.y = lerp(b.y, q[1], Math.min(1, dt * 6)); }   // 끼임 방지: 길 밖이면 가장 가까운 길로
      else if (frWalk(nx, ny)) { b.x = nx; b.y = ny; } else if (frWalk(nx, b.y)) { b.x = nx; b.vy *= 0.3; } else if (frWalk(b.x, ny)) { b.y = ny; b.vx *= 0.3; } else if (il > 0.2) { const q = frNearest(b.x, b.y), a = Math.atan2(q[1] - b.y, q[0] - b.x), sx = b.x + Math.cos(a) * sp * 0.5 * dt, sy = b.y + Math.sin(a) * sp * 0.5 * dt; if (frWalk(sx, sy)) { b.x = sx; b.y = sy; } }   // 모퉁이에 걸리면 길 가운데 쪽으로 미끄러져요
      if (Math.abs(b.vx) > 20) b.face = b.vx > 0 ? 1 : -1;
      if (Math.hypot(b.vx, b.vy) > 30) { b.ft += dt; if (b.ft > 0.14) { b.ft = 0; b.frame++; } }
      if (b.sayT > 0) b.sayT -= dt;
      /* 위험 구역: 들어가면 부드럽게 밀려 나와요(벌점 기록) */
      const D = S.danger; let inAny = false;
      S.zones.forEach(Z => { if (Z.out) return; const dx = b.x - Z.x, dy = b.y - Z.y, d = Math.hypot(dx, dy);
        if (d < FR.DR + 26) { inAny = true; if (!b.inDanger) { b.inDanger = true; S.hazard++; SFX.play('warn'); say('🔥 위험한 곳이에요! 들어가지 않아요', 1.6); damage('🔥 위험한 곳이에요!'); } const k = (FR.DR + 26 - d); b.x += dx / (d || 1) * Math.min(k, 260 * dt); b.y += dy / (d || 1) * Math.min(k, 260 * dt); } });
      if (!inAny) b.inDanger = false;
      /* 장애물: 미리 그림자로 알려 주고, 부딪히면 잠깐 느려져요 */
      const maxObs = M.obstacles + (M.endless ? Math.floor(S.done / 2) : 0);
      if (S.ph === 2 || S.ph === 3 || (M.branches && S.station)) { S.obsT -= dt; if (S.obsT <= 0) { S.obsT = rand(3.5, 5.5) * (M.endless ? Math.max(0.5, 1 - S.done * 0.05) : 1); if (S.obs.filter(o => o.life > 0).length < maxObs) spawnObstacle(); } }
      S.inv = Math.max(0, S.inv - dt);
      if (M.smokeMove) { S.windT -= dt; if (S.windT <= 0) { S.windT = 10; S.wind += rand(1.5, 3.5); banner2('💨 바람 방향이 바뀌었어요! 연기가 움직여요'); }
        S.zones.concat(S.danger && !S.danger.seen ? [S.danger] : []).forEach(z => { if (z.out) return; const nx = z.x + Math.cos(S.wind) * 16 * dt, ny = z.y + Math.sin(S.wind) * 12 * dt; if (Math.hypot(nx - z.ox, ny - z.oy) < 70) { z.x = nx; z.y = ny; } }); }
      S.gates.forEach(gt => { gt.t += dt; const c = gt.t % 9; const st = c < 4.5 ? 'open' : c < 6 ? 'warn' : 'closed';
        if (st === 'closed') { const d = Math.hypot(b.x - gt.x, b.y - gt.y); if (d < 70 + 26) { const a = Math.atan2(b.y - gt.y, b.x - gt.x) || 0; const px = gt.x + Math.cos(a) * 97, py = gt.y + Math.sin(a) * 97; if (frWalk(px, py)) { b.x = px; b.y = py; } else { b.x -= b.vx * dt * 1.5; b.y -= b.vy * dt * 1.5; } if (gt.st !== 'closed' && d < 60) damage('🚧 길목이 닫혀요! 다른 길로'); } }
        gt.st = st; });
      S.movers.forEach(m => { if (m.warn > 0) { m.warn -= dt; return; } m.u += m.dir * m.sp * dt; if (m.u > 1 || m.u < 0) { m.dir *= -1; m.u = clamp(m.u, 0, 1); } m.x = lerp(m.a[0], m.c[0], m.u); m.y = lerp(m.a[1], m.c[1], m.u);
        if (Math.hypot(b.x - m.x, b.y - m.y) < 34 + 26) { const a = Math.atan2(b.y - m.y, b.x - m.x); const px = m.x + Math.cos(a) * 62, py = m.y + Math.sin(a) * 62; if (frWalk(px, py)) { b.x = px; b.y = py; } if (b.dashT > 0 || S.inv > 0) return; b.stun = Math.max(b.stun, 0.35 * Lab.hitSlow() * Lab.recover()); S.bumps++; if (!M.hp) { S.inv = 0.8; S.hits++; S.dodgeRun = 0; } damage('🪵 통나무에 부딪혔어요!'); } });
      S.obs.forEach(o => { if (o.warn > 0) { o.warn -= dt; return; } o.life -= dt;
        const d = Math.hypot(b.x - o.x, b.y - o.y); if (d < o.r + 26 && o.life > 0) { const a = Math.atan2(b.y - o.y, b.x - o.x), px = o.x + Math.cos(a) * (o.r + 27), py = o.y + Math.sin(a) * (o.r + 27);
          if (frWalk(px, py)) { b.x = px; b.y = py; } else { b.x -= b.vx * dt * 1.2; b.y -= b.vy * dt * 1.2; } b.vx *= -0.3; b.vy *= -0.3; if (b.stun <= 0 && b.dashT <= 0) { b.stun = 0.4 * Lab.hitSlow() * Lab.recover(); S.bumps++; if (!M.hp) { S.hits++; S.dodgeRun = 0; } SFX.play('clank'); say('앗! 옆으로 피해 가요', 1.2); damage('🪵 부딪혔어요! 옆으로 피해요'); } } });
      S.obs = S.obs.filter(o => o.life > -0.6);
      patStep(dt);
      if (S.ph === 2 && S.station && Math.hypot(S.station.x - b.x, S.station.y - b.y) < 110) { S.ph = 3; phaseChip(); SFX.play('beep');
        if (M.final) startFinal(); else { say('📢 신고 버튼을 눌러요!', 1.6); if (M.phases) phaseBanner('PHASE 3', '최종 통신! 신고 버튼을 눌러요'); } }
      /* 탐지기 */
      let sig = 0; if (S.ph === 1 && D) { sig = clamp(1 - Math.hypot(D.ox - b.x, D.oy - b.y) / scanR(), 0, 1); }
      S.sig = sig; if (sig > 0) { S.beep -= dt; if (S.beep <= 0) { S.beep = lerp(1.1, 0.14, sig); SFX.play('beep'); } }
      $('#hSig', app).style.width = Math.round(sig * 100) + '%'; $('#hSig', app).parentElement.parentElement.style.visibility = S.ph === 1 ? 'visible' : 'hidden';
      const actEl = $('#act', app), lab = S.ph === 1 ? ['📷', '위험 확인', sig >= 0.35 ? 'ready' : 'idle'] : ['📢', '신고하기', S.ph === 3 && (!S.final || S.final.done) ? 'ready' : 'idle'];
      if (actEl.dataset.l !== lab.join()) { actEl.dataset.l = lab.join(); actEl.className = 'actbtn ' + lab[2]; actEl.querySelector('.ai-ic').textContent = lab[0]; actEl.querySelector('b').textContent = lab[1]; }
      if (Input.takeAct()) act();
      if (S.st === 'play' && S.left <= 0 && !M.endless) { S.left = 0; finalize(false); }
      hud();
    }
    function draw() {
      const T = now(); g.clearRect(0, 0, 1600, 900); if (Assets.ok('bg-forest-top')) g.drawImage(IMG['bg-forest-top'], 0, 0, 1600, 900);
      const b = S.bot, D = S.danger;
      /* 안전한 길 살짝 밝게(1단계에는 은은하게) */
      g.save(); g.globalAlpha = 0.12; g.strokeStyle = '#fffbe0'; g.lineCap = 'round'; g.lineJoin = 'round'; g.lineWidth = FR.HALF * 2; FR.PATHS.forEach(P => { g.beginPath(); P.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); }); g.restore();
      /* 위험 신호 */
      if (D) { if (D.seen) { const a = D.out ? Math.max(0, 1 - D.out / 2) : 1;
          g.save(); g.globalAlpha = a; g.setLineDash([14, 10]); g.lineDashOffset = -T * 30; g.lineWidth = 5; g.strokeStyle = 'rgba(255,80,60,.95)'; g.fillStyle = 'rgba(255,70,40,.18)'; g.beginPath(); g.arc(D.x, D.y, FR.DR, 0, 6.28); g.fill(); g.stroke(); g.restore();
          for (let i = 0; i < 3; i++) Kit.sprite(g, 'a3-smoke', D.x - 30 + i * 30, D.y - 10 - ((T * 30 + i * 40) % 120), 90 + i * 10, { alpha: 0.75 * a * (1 - ((T * 30 + i * 40) % 120) / 160), center: 1 });
          if (!D.out) { Kit.sprite(g, 'a3-sign-fire', D.x, D.y + FR.DR + 8, 80); Kit.sprite(g, 'a3-danger-mark', D.x, D.y, 90, { center: 1, alpha: 0.75 + 0.25 * Math.sin(T * 4) }); }
          else { g.font = 'bold 30px sans-serif'; g.textAlign = 'center'; g.fillStyle = `rgba(255,255,255,${a})`; g.fillText('🌲 숲을 지켰어요', D.x, D.y); } }
        else if (S.sig > 0.25) { g.save(); g.globalAlpha = (S.sig - 0.25) * 0.9; Kit.sprite(g, 'a3-smoke', D.x, D.y - ((T * 20) % 60), 80, { center: 1 }); g.restore(); } }
      S.zones.forEach(Z => { if (Z === D || Z.out) return; g.save(); g.setLineDash([14, 10]); g.lineDashOffset = -T * 30; g.lineWidth = 5; g.strokeStyle = 'rgba(255,80,60,.95)'; g.fillStyle = 'rgba(255,70,40,.18)'; g.beginPath(); g.arc(Z.x, Z.y, FR.DR, 0, 6.28); g.fill(); g.stroke(); g.restore();
        for (let i = 0; i < 2; i++) Kit.sprite(g, 'a3-smoke', Z.x - 20 + i * 40, Z.y - 10 - ((T * 30 + i * 50) % 120), 90, { alpha: 0.7 * (1 - ((T * 30 + i * 50) % 120) / 160), center: 1 }); Kit.sprite(g, 'a3-sign-fire', Z.x, Z.y + FR.DR + 8, 70); });
      S.gates.forEach(gt => { if (gt.st === 'open') { Kit.sprite(g, 'a3-cone', gt.x - 60, gt.y + 20, 40, { alpha: 0.8 }); Kit.sprite(g, 'a3-cone', gt.x + 60, gt.y + 20, 40, { alpha: 0.8 }); return; }
        if (gt.st === 'warn') { g.fillStyle = `rgba(255,190,40,${0.25 + 0.2 * Math.sin(T * 10)})`; g.beginPath(); g.arc(gt.x, gt.y, 70, 0, 6.28); g.fill(); Kit.sprite(g, 'a3-sign-warn', gt.x, gt.y + 10, 70); return; }
        g.fillStyle = 'rgba(255,80,60,.22)'; g.beginPath(); g.arc(gt.x, gt.y, 70, 0, 6.28); g.fill(); Kit.sprite(g, 'a3-barrier', gt.x, gt.y + 34, 80); Kit.sprite(g, 'a3-siren', gt.x + 46, gt.y - 10, 40); });
      S.movers.forEach(m => { g.save(); g.setLineDash([10, 8]); g.strokeStyle = m.warn > 0 ? `rgba(255,90,60,${0.5 + 0.4 * Math.sin(T * 12)})` : 'rgba(255,200,120,.35)'; g.lineWidth = 6; g.beginPath(); g.moveTo(...m.a); g.lineTo(...m.c); g.stroke(); g.restore();
        if (m.warn <= 0) Kit.sprite(g, 'a3-log-hollow', m.x, m.y + 26, 64, { rot: Math.sin(T * 8) * 0.08 }); });
      if (M.smokeMove && S.st === 'play') { g.save(); g.translate(1490, 150); g.rotate(S.wind); g.fillStyle = 'rgba(255,255,255,.85)'; g.strokeStyle = '#234'; g.lineWidth = 3; g.beginPath(); g.moveTo(34, 0); g.lineTo(-14, -18); g.lineTo(-6, 0); g.lineTo(-14, 18); g.closePath(); g.fill(); g.stroke(); g.restore(); g.font = 'bold 20px sans-serif'; g.textAlign = 'center'; g.fillStyle = '#fff'; g.fillText('💨 바람', 1490, 200); }
      drawHz(T);
      S.saved.forEach(a => { a.t += 1 / 60; const k = Math.min(1, a.t / 0.6); Kit.sprite(g, 'a3-' + a.k, a.x + 70, a.y + 40 - 20 * k, 80 * k, { alpha: Math.min(1, 3 - a.t / 2) }); });
      S.saved = S.saved.filter(a => a.t < 6);
      /* 신고 장소 */
      if (S.station) { const st = S.station; g.save(); g.strokeStyle = `rgba(120,230,255,${0.5 + 0.4 * Math.sin(T * 5)})`; g.lineWidth = 5; g.beginPath(); g.ellipse(st.x, st.y, 110, 60, 0, 0, 6.28); g.stroke(); g.restore();
        Kit.sprite(g, 'a3-tent', st.x - 30, st.y + 20, 70); Kit.sprite(g, 'a3-siren', st.x + 45, st.y + 18, 54); Kit.sprite(g, 'a3-flag-red', st.x + 8, st.y - 10, 80);
        g.font = 'bold 24px sans-serif'; g.textAlign = 'center'; g.lineWidth = 5; g.strokeStyle = 'rgba(0,40,30,.85)'; const nm = M.phases ? '📡 최종 통신 지점' : '📢 ' + st.n; g.strokeText(nm, st.x, st.y - 100); g.fillStyle = '#fff'; g.fillText(nm, st.x, st.y - 100); }
      /* 장애물 */
      S.obs.forEach(o => { if (o.warn > 0) { g.fillStyle = `rgba(255,80,60,${0.25 + 0.25 * Math.sin(T * 14)})`; g.beginPath(); g.ellipse(o.x, o.y + 10, o.r + 10, (o.r + 10) * 0.6, 0, 0, 6.28); g.fill(); Kit.sprite(g, 'a3-danger-mark', o.x, o.y - 10, 50, { center: 1 }); return; }
        Kit.sprite(g, o.k, o.x, o.y + 30, 82, { alpha: o.life < 0 ? Math.max(0, 1 + o.life / 0.6) : 1 }); });
      /* 로봇 */
      const moving = Math.hypot(b.vx, b.vy) > 30, skin = isSkin(robot);
      if (b.boostT > 0 || b.dashT > 0) for (let i = 1; i <= (b.dashT > 0 ? 4 : 2); i++) Kit.drawRobot(g, robot, b.x - b.vx * 0.03 * i, b.y + 30 - b.vy * 0.03 * i, FR.SIZE, { face: b.face, alpha: 0.22 / i });
      if (S.shield.has) { g.strokeStyle = S.shield.ready ? 'rgba(120,220,255,.7)' : 'rgba(120,220,255,.15)'; g.lineWidth = 4; g.beginPath(); g.ellipse(b.x, b.y - 40, 70, 80, 0, 0, 6.28); g.stroke(); }
      Kit.drawRobot(g, robot, b.x, b.y + 30, FR.SIZE, { alpha: S.inv > 0 ? 0.45 + 0.35 * Math.sin(T * 30) : 1, face: b.face, frame: robot.move === 'wheel' && !skin ? 0 : b.frame % 2, bob: skin && moving ? -Math.abs(Math.sin(T * 11)) * 5 : 0, rot: b.stun > 0 ? Math.sin(T * 40) * 0.1 : moving ? clamp(b.vx / 1600, -0.08, 0.08) : 0 });
      /* 방향 화살표: 1단계 = 위험 신호(가까워질수록 진하게) · 2단계 = 신고 장소 */
      const tgt = S.ph === 1 && S.sig > 0 ? D : (S.ph === 2 || S.ph === 3) && S.station ? S.station : null;
      if (tgt && S.st === 'play') { const a = Math.atan2(tgt.y - b.y, tgt.x - b.x); g.save(); g.translate(b.x + Math.cos(a) * 105, b.y - 40 + Math.sin(a) * 80); g.rotate(a); g.globalAlpha = S.ph === 1 ? 0.5 + 0.5 * S.sig : 0.95;
        g.fillStyle = S.ph === 1 ? '#ff9a3d' : '#7fe0ff'; g.strokeStyle = '#2a2000'; g.lineWidth = 4; g.beginPath(); g.moveTo(30, 0); g.lineTo(-12, -20); g.lineTo(-12, 20); g.closePath(); g.stroke(); g.fill(); g.restore(); }
      if (S.ph === 1 && S.st === 'play') { const R = scanR(), k = (T * 0.8) % 1; g.strokeStyle = `rgba(255,190,90,${0.35 * (1 - k)})`; g.lineWidth = 3; g.beginPath(); g.ellipse(b.x, b.y, R * k, R * k * 0.8, 0, 0, 6.28); g.stroke(); }
      S.fx.forEach(p => { g.globalAlpha = 1 - p.t / p.life; g.fillStyle = p.c; g.beginPath(); g.arc(p.x, p.y, 4, 0, 6.28); g.fill(); }); g.globalAlpha = 1;
      g.textAlign = 'center'; g.textBaseline = 'middle';
      S.pops.forEach(p => { g.globalAlpha = Math.min(1, 1.2 - p.t); g.font = `900 ${Math.round(34 * p.s)}px sans-serif`; g.lineWidth = 6; g.strokeStyle = 'rgba(0,40,30,.85)'; g.strokeText(p.txt, p.x, p.y); g.fillStyle = p.c; g.fillText(p.txt, p.x, p.y); }); g.globalAlpha = 1;
      if (b.sayT > 0 && b.say) { g.font = 'bold 26px sans-serif'; const w = g.measureText(b.say).width + 30, x = clamp(b.x, w / 2 + 10, 1590 - w / 2), y = Math.max(40, b.y - FR.SIZE);
        g.fillStyle = 'rgba(255,255,255,.95)'; g.strokeStyle = '#2b4a3a'; g.lineWidth = 3; g.beginPath(); g.roundRect(x - w / 2, y - 24, w, 46, 16); g.fill(); g.stroke(); g.fillStyle = '#1d3b2a'; g.fillText(b.say, x, y); }
    }
    /* ---------- 회피 패턴 ---------- */
    const P_NAME = { A: '세로 위험 구역', B: '가로 위험 구역', C: '회전 위험 구역', D: '추적 낙하물', E: '교차 회피', F: '안전 구역 축소' };
    const P_TIP = { A: '노란 세로 줄 밖으로!', B: '노란 가로 줄이 차례로 와요. 위아래로!', C: '빨간 날개가 화살표 방향으로 돌아요', D: '로봇 자리에 나뭇가지가 떨어져요. 옆으로!', E: '세로 다음 가로! 차례로 피해요', F: '안전한 원 안으로 들어가요' };
    const warnT = () => Math.max(0.9, M.pat.warn - (M.endless ? Math.min(0.5, S.t / 240) : 0));   // 예고 시간은 0.9초 아래로 줄이지 않아요
    function patPool() { if (!M.endless) return M.pat.pool; const t = S.t; return ['A', 'D'].concat(t > 40 ? ['B'] : [], t > 80 ? ['E'] : [], t > 120 ? ['C'] : [], t > 160 ? ['F'] : []); }
    function patStep(dt) {
      if (!M.pat) return;
      S.hz.forEach(h => { h.t += dt; if (h.kind === 'wedge' && h.t > h.warn) h.a += h.spin * dt; if (h.kind === 'safe' && h.t > h.warn) h.r = Math.max(h.rMin, h.r - h.shrink * dt);
        if (h.t > h.warn && !h.fired) { h.fired = true; dodgeCheck(h); SFX.play(h.kind === 'circ' ? 'clank' : 'splash'); }
        if (h.t > h.warn && h.t < h.warn + h.dur && FR_HZ[h.kind].hit(h, S.bot.x, S.bot.y)) hzHit(h); });
      S.hz = S.hz.filter(h => h.t < h.warn + h.dur + 0.4);
      S.queue.forEach(q => { q.t -= dt; if (q.t <= 0) { q.done = true; q.fn(); } }); S.queue = S.queue.filter(q => !q.done);
      if (S.final) { finalStep(dt); return; }
      S.patT -= dt; const every = M.pat.every * (M.endless ? Math.max(0.45, 1 - S.t / 300) : 1);
      if (S.patT <= 0 && S.ph < 4) { S.patT = every; runPat(pick(patPool())); }
    }
    function runPat(k) {
      const w = warnT(); S.patN++;
      if (!S.firstPat[k] && !Store.data.seen['fp_' + k]) { S.firstPat[k] = 1; Store.data.seen['fp_' + k] = 1; Kit.banner(G, `⚠️ ${P_NAME[k]}: ${P_TIP[k]}`, 1700); }   // 처음 만난 패턴만 짧게 안내(다시 하기에서는 반복하지 않아요)
      if (k === 'A') addCols(w);
      if (k === 'B') [0, 1, 2].forEach(i => later2(i * 1.6, () => addRows(w, M.endless && S.t > 100 ? 2 : 1)));
      if (k === 'C') addWedge(w + 0.6);
      if (k === 'D') [0, 1, 2].forEach(i => later2(i * 1.3, () => addCirc(w)));
      if (k === 'E') { addCols(w); later2(w + 1.4, () => addRows(w)); }
      if (k === 'F') addSafe(w, null);
    }
    const later2 = (sec, fn) => S.queue.push({ t: sec, fn });
    const sp0 = () => mv.sp * 0.45;   // 판단 시간을 생각한 이동 거리(공정성 검사용)
    function safeExists(test, budgetSec) { const R2 = frReach(S.bot.x, S.bot.y, sp0() * budgetSec); return R2.some(([x, y]) => !test(x, y)); }
    function addCols(w) {
      for (let k = 0; k < 20; k++) { const n = M.endless && S.t > 120 ? 5 : 4, all = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].sort(() => Math.random() - 0.5), cols = all.slice(0, n), h = { kind: 'cols', cols, t: 0, warn: w, dur: 1.0 };
        const gap = [0, 1, 2, 3, 4, 5, 6, 7, 8].some(c => !cols.includes(c) && !cols.includes(c + 1));   // 두 칸 너비 이상의 안전 통로가 꼭 있어요
        if (gap && safeExists((x, y) => FR_HZ.cols.hit(h, x, y), w)) { S.hz.push(h); return; } }
    }
    function addRows(w, n = 1) { for (let k = 0; k < 20; k++) { const rows = [0, 1, 2, 3, 4, 5].sort(() => Math.random() - 0.5).slice(0, n), h = { kind: 'rows', rows, t: 0, warn: w, dur: 0.9 }; if (safeExists((x, y) => FR_HZ.rows.hit(h, x, y), w)) { S.hz.push(h); return; } } }
    function addCirc(w) { const b = S.bot, h = { kind: 'circ', x: b.x, y: b.y, r: 62, t: 0, warn: w, dur: 0.5 }; if (safeExists((x, y) => FR_HZ.circ.hit(h, x, y), w)) S.hz.push(h); }
    function addWedge(w) {
      for (const [cx, cy] of [[640, 470], [1050, 610], [870, 640], [560, 330], [1140, 330]].sort(() => Math.random() - 0.5)) { const R0 = 360, h = { kind: 'wedge', x: cx, y: cy, R: R0, a: rand(0, 6.28), w: 0.6, spin: (Math.random() < 0.5 ? 1 : -1) * 0.55, t: 0, warn: w, dur: 5.5 };
        if (safeExists((x, y) => Math.hypot(x - cx, y - cy) < R0 + 30, 3) || !FR_HZ.wedge.hit(h, S.bot.x, S.bot.y)) { S.hz.push(h); return; } }
    }
    function addSafe(w, at, dur = 7, rMin = 150) { const b = S.bot, c = at || frReach(b.x, b.y, sp0() * 2).sort(() => Math.random() - 0.5)[0] || [b.x, b.y], r0 = Math.max(420, Math.hypot(c[0] - b.x, c[1] - b.y) + 260);
      S.hz.push({ kind: 'safe', x: c[0], y: c[1], r: r0, rMin, shrink: (r0 - rMin) / (dur * 0.7), t: 0, warn: w + 0.6, dur, tick: 0 }); }
    function hzHit(h) {
      const b = S.bot; if (b.dashT > 0 || S.inv > 0) return; h.hitOnce = true;
      if (h.kind === 'safe') { h.tick -= 1 / 60; if (h.tick > 0) return; h.tick = 1.2; }
      S.dodgeRun = 0; S.bumps++; b.stun = Math.max(b.stun, 0.35 * Lab.hitSlow() * Lab.recover()); SFX.play('clank'); burst(b.x, b.y - 40, Math.round(14 * FXK()), ['#ff8a5a', '#ffd84a', '#fff']);
      if (M.hp) damage(h.kind === 'circ' ? '🌿 나뭇가지에 부딪혔어요!' : h.kind === 'safe' ? '⚠️ 안전 구역 안으로!' : '💨 위험 구역이에요! 빗금 밖으로'); else { S.inv = 0.8; S.hits++; say('💨 빗금 밖으로 피해요!', 1); }
    }
    function dodgeCheck(h) {   // PERFECT DODGE: 발동 순간 가장자리 45px 안에서 아슬아슬하게 비켜 있었을 때(한 위험에 한 번)
      const b = S.bot; if (h.dodged || FR_HZ[h.kind].hit(h, b.x, b.y)) return; const e = FR_HZ[h.kind].edge(h, b.x, b.y);
      if (e >= 0 && e < 45 && !S.zones.some(z => !z.out && Math.hypot(b.x - z.x, b.y - z.y) < FR.DR + 80)) { h.dodged = true; S.dodge++; S.dodgeRun++; S.dodgeBest = Math.max(S.dodgeBest, S.dodgeRun); S.score += 150 + 30 * Math.min(S.dodgeRun, 10);
        b.boostCd = Math.max(0, b.boostCd - 1); pop(b.x, b.y - 150, `✨ PERFECT DODGE${S.dodgeRun > 1 ? ' ×' + S.dodgeRun : ''}`, '#9ff3ff', 1.1); SFX.play('dodge'); Ach.ev('fire', { dodgeRun: S.dodgeRun }); }
    }
    /* STAGE 5 최종 페이즈: 1 단일 패턴 → 2 두 패턴 조합 → 3 위험 구역 변화 + 이동 장애물 → 4 마지막 안전 구역 → 신고 */
    function startFinal() { S.final = { step: 0, t: 0, done: false }; phaseBanner('FINAL', '4단계 회피를 버티고 최종 통신!'); Music.mode('boss2'); nextFinal(); }
    function nextFinal() {
      const F = S.final; F.step++; F.t = 0; const w = warnT(); $('#hPhase', app).textContent = `FINAL ${Math.min(4, F.step)}/4 · ${['', '단일 패턴', '두 패턴 조합', '회전 구역 + 통나무', '마지막 안전 구역'][Math.min(4, F.step)]}`;
      if (F.step === 1) { addCols(w); later2(3.2, () => addCols(w)); F.len = 6.5; }
      if (F.step === 2) { [0, 1, 2].forEach(i => later2(i * 1.6, () => addRows(w, 2))); later2(1.0, () => addCirc(w)); later2(3.4, () => addCirc(w)); F.len = 6.5; }
      if (F.step === 3) { addWedge(w + 0.6); spawnMovers(2); F.len = 7; Music.mode('boss3'); }
      if (F.step === 4) { addSafe(w, [S.station.x, S.station.y], 6, 130); F.len = 6.8; }
      if (F.step > 4) { F.done = true; $('#hPhase', app).textContent = 'FINAL CLEAR · 신고하기!'; say('📢 이제 신고 버튼을 눌러요!', 2); SFX.play('power-up'); S.score += 1000; }
    }
    function finalStep(dt) { const F = S.final; if (F.done) return; F.t += dt; if (F.t >= F.len) nextFinal(); }
    function drawHz(T) {
      S.hz.forEach(h => { const warn = h.t < h.warn, k = warn ? h.t / h.warn : 1, a = warn ? 0.18 + 0.22 * k : Math.max(0, 1 - (h.t - h.warn - h.dur) / 0.4) * 0.45; if (a <= 0) return;
        g.save(); g.fillStyle = warn ? `rgba(255,205,40,${a})` : `rgba(255,70,40,${a})`; g.strokeStyle = warn ? 'rgba(255,220,60,.9)' : 'rgba(255,90,60,.9)'; g.lineWidth = 4;
        const hatch = (x, y, w, hh) => { g.save(); g.beginPath(); g.rect(x, y, w, hh); g.clip(); g.strokeStyle = warn ? 'rgba(120,80,0,.35)' : 'rgba(120,20,0,.3)'; g.lineWidth = 10; for (let i = -hh; i < w + hh; i += 34) { g.beginPath(); g.moveTo(x + i + (T * 60) % 34, y); g.lineTo(x + i - hh + (T * 60) % 34, y + hh); g.stroke(); } g.restore(); };
        if (h.kind === 'cols') h.cols.forEach(c => { g.fillRect(c * 160, 0, 160, 900); hatch(c * 160, 0, 160, 900); if (!warn) for (let i = 0; i < 3; i++) Kit.sprite(g, 'a3-smoke', c * 160 + 80, ((h.t - h.warn) / h.dur) * 1100 - 100 - i * 160, 120, { center: 1, alpha: 0.8 }); else { g.fillStyle = 'rgba(255,255,255,.9)'; g.fillRect(c * 160 + 10, 896 - 8, 140 * k, 6); } });
        if (h.kind === 'rows') h.rows.forEach(r => { g.fillRect(0, r * 150, 1600, 150); hatch(0, r * 150, 1600, 150); if (!warn) for (let i = 0; i < 4; i++) Kit.sprite(g, 'a3-smoke', ((h.t - h.warn) / h.dur) * 1900 - 150 - i * 180, r * 150 + 75, 110, { center: 1, alpha: 0.8 }); });
        if (h.kind === 'circ') { g.beginPath(); g.arc(h.x, h.y, h.r, 0, 6.28); g.fill(); g.stroke(); if (warn) { g.strokeStyle = '#fff'; g.beginPath(); g.arc(h.x, h.y, h.r * k, 0, 6.28); g.stroke(); Kit.sprite(g, 'a3-log-branch', h.x, h.y - 160 * (1 - k) - 40, 70 * (0.5 + 0.5 * k), { alpha: 0.4 + 0.6 * k }); } else Kit.sprite(g, 'a3-log-branch', h.x, h.y + 26, 82); }
        if (h.kind === 'wedge') { for (const o of [0, Math.PI]) { g.beginPath(); g.moveTo(h.x, h.y); g.arc(h.x, h.y, h.R, h.a + o - h.w / 2, h.a + o + h.w / 2); g.closePath(); g.fill(); g.stroke(); }
          if (warn) { g.strokeStyle = '#fff'; g.lineWidth = 5; for (const o of [0, Math.PI]) { const aa = h.a + o + h.w / 2 + 0.2 * Math.sign(h.spin); g.beginPath(); g.arc(h.x, h.y, h.R * 0.75, h.a + o, aa, h.spin < 0); g.stroke(); const ex = h.x + Math.cos(aa) * h.R * 0.75, ey = h.y + Math.sin(aa) * h.R * 0.75; g.fillStyle = '#fff'; g.beginPath(); g.arc(ex, ey, 9, 0, 6.28); g.fill(); } g.font = 'bold 26px sans-serif'; g.textAlign = 'center'; g.fillStyle = '#fff'; g.fillText(h.spin > 0 ? '↻ 시계 방향' : '↺ 반시계 방향', h.x, h.y - 20); } }
        if (h.kind === 'safe') { g.beginPath(); g.rect(0, 0, 1600, 900); g.arc(h.x, h.y, h.r, 0, 6.28, true); g.fillStyle = warn ? `rgba(255,205,40,${a * 0.6})` : 'rgba(255,60,40,.28)'; g.fill(); g.strokeStyle = '#7fffa0'; g.lineWidth = 6; g.setLineDash([16, 10]); g.lineDashOffset = -T * 40; g.beginPath(); g.arc(h.x, h.y, h.r, 0, 6.28); g.stroke(); g.setLineDash([]); g.font = 'bold 24px sans-serif'; g.textAlign = 'center'; g.fillStyle = '#fff'; g.fillText('🟢 안전 구역', h.x, h.y - h.r - 12); }
        g.restore(); });
    }
    function finalize(clear, why) {
      const R = G.round; if (R.fin) return; R.fin = true; S.st = 'over'; Input.reset(); Music.stop();
      if (clear) S.score += Math.round(S.left) * 10 + (stageN === 5 ? 3000 : 0);
      const fast = S.times.length ? Math.min(...S.times) : null, stars = Kit.stars3(clear, S.hazard === 0 && S.bumps <= 2, S.left >= M.time * 0.25);
      const progress = M.endless ? Math.min(1, S.done / 2) : M.phases ? (S.detected + (S.ph >= 3 ? 1 : 0) + (S.final ? S.final.step / 4 : 0)) / 5 : (S.done + (S.ph >= 2 ? 0.5 : 0)) / M.rounds;
      if (clear) Codex.see('nature', 'forest', '숲을 지켜라 클리어');
      Ach.ev('fire', { clear, stage: stageN, hits: S.hits + S.hazard, hp: S.hp, dodgeRun: S.dodgeBest });
      const C = Kit.commitStage('fire', stageN, { clear, partial: S.done >= 1 || S.detected >= 1, score: S.score, stars, progress, record: { score: S.score, done: S.done, fastest: fast, time: Math.round(S.t), up: Lab.upgraded() } });
      const end = M.endless ? '<span class="cd up">기록 도전 끝!</span>' : clear ? '<span class="cd clear">MISSION CLEAR!</span>' : why === 'hp' ? '<span class="cd up">로봇이 쉬어야 해요</span>' : '<span class="cd up">TIME UP</span>';
      G.msg.innerHTML = end; SFX.play(clear ? 'clear' : 'timeup'); S.result = { clear, stars, C };
      G.later(() => { G.msg.innerHTML = ''; Kit.result(G, { id: 'fire', stage: stageN, C, clear: clear || !!M.endless, stars: M.endless ? 0 : stars, isBest: C.isBest, goalText: M.endless ? `${S.done}번 신고 · ${Math.floor(S.t)}초 버팀` : M.phases ? '신호 3개 → 최종 통신' : `${M.rounds}번 신고`,
        failTitle: why === 'hp' ? '내구도 0' : 'TIME UP', failText: why === 'hp' ? '부딪힌 곳을 기억하고 다시 도전! 장애물은 미리 빨간 그림자로 알려 줘요.' : S.done ? '숲을 지키려고 끝까지 애썼어요! 🌲' : '탐지기 화살표를 따라 길을 가 봐요.',
        stats: [['📢', `${S.done}번`, '신고'], ['⭐', `${S.score.toLocaleString()}점`, C.isBest ? '<em class="newbest">NEW 최고!</em>' : '최고 ' + (((C.prev && C.prev.score) || 0).toLocaleString())], ['⚡', fast != null ? `${fast}초` : '-', '가장 빠른 신고'], ['🔴', S.hazard ? `${S.hazard}번` : '안 들어감', '위험 구역'], ['🪵', `${S.bumps}번`, '장애물']].concat(M.pat ? [['✨', `${S.dodge}번`, `PERFECT DODGE (연속 ${S.dodgeBest})`]] : []) }); }, 700);
    }
    function start() { if (S.st !== 'ready') return; S.st = 'count'; Kit.countdown(G, () => { S.st = 'play'; Music.start('normal'); }); }
    const pz = () => { if (S.st === 'play') { S.st = 'pause'; Kit.pause(G); } };
    Kit.wire(G, { id: 'fire', start, again: newRound, stageNow: () => stageN, pause: pz, resume: () => { closeOverlay(); if (S.st === 'pause') { S.st = 'play'; Input.reset(); Music.resume(); } },
      escape: () => { if (S.st === 'play') pz(); else if (S.st === 'pause') { closeOverlay(); S.st = 'play'; Music.resume(); } }, hidden: pz });
    newRound(); sc.loop(dt => { update(dt); draw(); });
    window.__game = { id: 'fire', get S() { return S; }, get M() { return M; }, get stage() { return stageN; }, damage: w => damage(w), FR, act: () => act(), walk: frWalk, scanR, hzHit: (x, y) => S.hz.some(h => h.t < h.warn + h.dur && FR_HZ[h.kind].hit(h, x, y)), FR_HZ, runPat: k => runPat(k), reach: (x, y, b) => frReach(x, y, b) };
  },
  leave() { window.__game = null; Music.stop(); }
});
