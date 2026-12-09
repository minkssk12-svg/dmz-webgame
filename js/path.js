/* GAME 05 생명의 길 (ALPHA 4 → ALPHA 5: 3단계부터 방향 조각 · 회전 · 동물별 조건 · 차와 동물 이동 · 퍼즐별 저장 · 직접 만든 퍼즐 풀기) — 스테이지마다 판이 커지고(4×4 → 8×8) 동물·찻길·개울이 늘어나는 생태 통로 퍼즐.
   · 퍼즐은 js/puzzles.js(해답이 있는지 확인된 것만). 스테이지 하나 = 퍼즐 3개(그 스테이지 퍼즐 중 무작위 3개).
   · 미리보기(이어진 칸이 동물 색으로 빛나요) · 되돌리기 · 초기화 · 단계별 힌트 · 최소 조각 보너스 · 동물 이동 애니메이션
   · 길이 끊기면 동물은 출발점에서 기다려요(다치는 장면 없음). 시간 제한 없음(무한 퍼즐만 기록 도전용 시간). */
'use strict';
const PZ = {
  ANI: { deer: { n: '고라니', walk: 'a3-deer-w', frames: 5, c: '#ffb347' }, goral: { n: '산양', walk: 'a3-goral-w', frames: 6, c: '#9ff3ff' }, otter: { n: '수달', still: 'a3-otter2', c: '#b6ff9a' }, boar: { n: '멧돼지', still: 'a3-boar', c: '#ff9ad5' } },
  HOMES: { forest: { n: '숲 쉼터', ic: '🌳' }, cave: { n: '동굴 쉼터', ic: '⛰️' }, fall: { n: '폭포 연못', ic: '💧' }, pondB: { n: '연못', ic: '🏞️' } },
  BX: 300, BY: 118, BW: 1260, BH: 760
};
Screens.add('path', {
  enter(app, sc, params) {
    const robot = Store.data.robot; if (!robot) { Screens.go('garage', { fresh: true }); return; }
    const CP = params && params.custom;   // 퍼즐 제작에서 넘어온 내 퍼즐
    const G = Kit.mount(app, sc, { id: 'path', title: '생명의 길', act: { ic: '🟫', label: '놓기' },
      hud: `<div class="h-left"><div class="h-score" id="hLv">퍼즐 1</div><div class="h-score"><b id="hStar">0</b>⭐</div><div class="h-time" id="hTimeBox" hidden><span>⏱</span><b id="hTime">0</b></div></div>
            <div class="h-mid"><div class="h-goal" id="hName"></div><div class="h-tip" id="hTip">동물이 집까지 갈 수 있게 길을 이어요</div></div>
            <div class="pt-tray" id="tray"></div>` });
    const g = G.g, L = PATHLIB; { const bb = $('#boost', app); if (bb) { bb.querySelector('span').textContent = '🧽'; bb.setAttribute('aria-label', '치우기'); } }
    let M, S, P, stageN = 1;
    const key = (c, r) => c + ',' + r;
    function geom() { const N = P.grid.length, cs = Math.min(PZ.BW / N, PZ.BH / N, 150); return { N, cs, x0: PZ.BX + (PZ.BW - cs * N) / 2, y0: PZ.BY + (PZ.BH - cs * N) / 2 }; }
    const cellRect = (c, r) => { const q = geom(); return { x: q.x0 + c * q.cs, y: q.y0 + r * q.cs, w: q.cs, h: q.cs }; };
    const cellCenter = (c, r) => { const q = cellRect(c, r); return { x: q.x + q.w / 2, y: q.y + q.h / 2 }; };
    const ch = (c, r) => (c < 0 || r < 0 || r >= P.grid.length || c >= P.grid.length) ? 'X' : P.grid[r][c];
    const kind = (c, r) => { const k = ch(c, r); return k === 'X' ? 'out' : k === 'C' ? 'cross' : k === 'T' || k === 'R' ? 'block' : k === 'W' ? 'water' : k === '=' ? 'road' : 'grass'; };
    const isEnd = (c, r) => P.an.some(a => (a.from[0] === c && a.from[1] === r) || (a.to[0] === c && a.to[1] === r));
    const passable = (c, r) => isEnd(c, r) || !!S.grid[key(c, r)];
    const pid = () => P.id;   // 퍼즐 번호(퍼즐별 기록 저장)
    const rec = () => P.id ? (Store.data.puzzles[P.id] = Store.data.puzzles[P.id] || {}) : {};
    function saveLay() { if (!P.id || CP) return; const R0 = rec(); R0.lay = Object.entries(S.grid).map(([k, v]) => { const [c, r] = k.split(',').map(Number); return [c, r, v.t, v.r || 0]; }); Store.save(); }
    function saveHint() { if (!P.id || CP) return; rec().hintN = S.hintN; Store.save(); }
    function newGame() {
      G.newRound(); stageN = CP ? 0 : Kit.stage('path'); M = CP ? { stage: 'C', n: '내가 만든 퍼즐', size: CP.grid.length, hints: 3 } : Kit.cfg('path', stageN);
      const base = CP ? [Object.assign({ id: null }, CP)] : PUZZLES[stageN].map((p, i) => Object.assign({ id: `${stageN}-${i}` }, p));
      /* 스테이지마다 퍼즐 3개: 아직 안 푼 퍼즐부터(무한 퍼즐은 무작위) */
      const list = M.stage === 'E' ? base.sort(() => Math.random() - 0.5) : CP ? base : base.slice().sort((a, b) => ((Store.data.puzzles[a.id] || {}).stars ? 1 : 0) - ((Store.data.puzzles[b.id] || {}).stars ? 1 : 0)).slice(0, 3);
      S = { st: 'ready', list, li: 0, stars: [], score: 0, fails: 0, totalFails: 0, hintsUsed: 0, t: 0, left: M.stage === 'E' ? 240 : 0, solved: 0, fx: [] };
      $('#hTimeBox', app).hidden = M.stage !== 'E';
      load(0);
      const dir = list.some(p => p.dir);
      Kit.ready(G, { id: 'path', ic: '🌉', title: CP ? '내가 만든 퍼즐' : '생명의 길', art: 'bg-path-map', goal: CP ? `<b>${CP.name || '내 퍼즐'}</b>: 동물이 모두 집에 가게 길을 이어요!` : M.stage === 'E' ? '퍼즐을 <b>계속</b> 풀어요! 풀 때마다 시간 추가(+20초에서 점점 줄어요)' : `<b>${M.size}×${M.size}</b> 퍼즐 3개: 동물이 모두 집에 가게 길을 이어요!`,
        sub: dir ? '조각마다 길 방향이 있어요: 놓은 칸을 한 번 더 누르면 돌아가요 · 🌉 육교/🕳️ 터널은 찻길에 · 🪵 다리는 개울에 · 이 퍼즐에서는 동물이 안전하게 이동할 수 있도록 정해진 통로를 이용해요(산양은 육교, 수달은 터널)'
          : '찻길에는 🌉 생태 육교 · 개울에는 🪵 나무 다리 · 🚶 횡단보도는 사람 길 · 조각 수가 정해져 있어요 · 이 퍼즐에서는 동물이 정해진 통로를 이용해요',
        howto: dir ? [['🧩', '조각 고르기'], ['👆', '놓기 · 한 번 더 = 돌리기'], ['🧽', '치우기'], ['▶', '점검 출발']] : [['👆', '칸 눌러 놓기·치우기'], ['💡', '막히면 힌트'], ['▶', '점검 출발']], bestFmt: (b, n) => n === 'E' ? `${b.solved}개` : `${(b.score || 0).toLocaleString()}점` });
    }
    function load(i) {
      S.li = i; P = S.list[i % S.list.length]; S.grid = {}; S.hist = []; S.fails = 0; S.hint = null; S.hintN = 0; S.run = null; S.erase = false;
      S.gTool = P.dir ? (L.GRASS.find(t => P.pieces[t] > 0) || 'st') : 'path'; S.rTool = P.pieces.over > 0 ? 'over' : 'tunnel';
      const sv = P.id && Store.data.puzzles[P.id]; if (sv && !sv.stars) S.hintN = Math.min(M.hints, sv.hintN | 0);   // 쓴 힌트 수도 퍼즐별로 기억(나갔다 와도 다시 생기지 않아요)
      if (sv && sv.lay && !sv.stars) sv.lay.forEach(([c, r, t, rot]) => { if (P.pieces[t] > 0) S.grid[key(c, r)] = { t, r: rot }; });   // 풀던 판 이어서
      S.anim = P.an.map(a => ({ a, c: a.from[0], r: a.from[1], route: null, k: 0, done: false, wait: false }));
      S.cur = { c: P.an[0].from[0], r: P.an[0].from[1], mv: 0 }; const p = cellCenter(S.cur.c, S.cur.r); S.cur.x = p.x; S.cur.y = p.y;
      $('#hLv', app).textContent = CP ? '내 퍼즐' : M.stage === 'E' ? `${S.solved + 1}번째 퍼즐` : `퍼즐 ${i + 1} / ${S.list.length}`; $('#hName', app).textContent = `🌉 ${P.grid.length}×${P.grid.length} · 동물 ${P.an.length}마리${P.dir ? ' · 방향 조각' : ''}`;
      if (Object.keys(S.grid).length) G.later(() => say('💾 풀던 판을 이어서 해요', 1.8), 300);
      tray();
    }
    const left = t => (P.pieces[t] || 0) - Object.values(S.grid).filter(v => v.t === t).length;
    function tray() {
      const T = ['path', 'st', 'cv', 'tj', 'x', 'over', 'tunnel', 'bridge'].filter(t => P.pieces[t] > 0), sel = t => !S.erase && (t === S.gTool || t === S.rTool) && P.dir;
      $('#tray', app).classList.toggle('many', T.length > 3); $('#tray', app).innerHTML = T.map(t => { const [ic, n] = L.INFO[t], pick = P.dir && t !== 'bridge';
        return `<${pick ? 'button' : 'div'} class="pc ${pick ? 'tool' : 'info'} ${sel(t) ? 'sel' : ''}" ${pick ? `data-pc="t:${t}"` : ''}>${P.dir && L.GRASS.includes(t) ? `<span class="pv">${pieceSVG(t)}</span>` : `<span>${ic}</span>`}<b>${n}</b><i>${left(t)}</i></${pick ? 'button' : 'div'}>`; }).join('')
        + (P.dir ? `<button class="pc ${S.erase ? 'sel' : ''}" data-pc="erase"><span>🧽</span><b>치우기</b></button>` : '')
        + `<button class="pc go" data-pc="go"><span>▶</span><b>점검 출발</b></button>`
        + `<button class="pc" data-pc="undo" ${S.hist.length ? '' : 'disabled'}><span>↶</span><b>되돌리기</b></button>`
        + `<button class="pc clr" data-pc="clear"><span>🧽</span><b>초기화</b></button>`
        + `<button class="pc hint" data-pc="hint" ${S.hintN >= M.hints ? 'disabled' : ''}><span>💡</span><b>힌트 ${M.hints - S.hintN}</b></button>`
        + (Store.data.settings.ansBtn ? `<button class="pc hint" data-pc="answer"><span>📖</span><b>정답</b></button>` : '');
      $('#hStar', app).textContent = S.stars.reduce((a, b) => a + b, 0);
    }
    function say(t, s = 1.8) { S.say = t; S.sayT = s; }
    function place(id, v) { S.hist.push([id, S.grid[id] ? Object.assign({}, S.grid[id]) : null]); if (v) S.grid[id] = v; else delete S.grid[id]; saveLay(); }
    function remove(c, r) { const id = key(c, r); if (!S.grid[id] || S.run || S.st !== 'play') return; place(id, null); SFX.play('pick'); tray(); }
    /* 이웃과 가장 많이 맞물리는 방향으로 놓아 줘요(그다음 눌러서 돌려요) */
    function bestRot(c, r, t) { let best = 0, bs = -1; for (let rot = 0; rot < 4; rot++) { const m = L.ROT(L.BASE[t], rot); let sc = 0;
        L.DIRS.forEach(([dc, dr, b]) => { if (!(m & b)) return; const nc = c + dc, nr = r + dr, nm = isEnd(nc, nr) ? 15 : L.maskOf(S.grid[key(nc, nr)]); if (nm & L.OPP[b]) sc += 2; else if (kind(nc, nr) === 'block' || kind(nc, nr) === 'out') sc -= 1; });
        if (sc > bs) { bs = sc; best = rot; } } return best; }
    function toggleDir(c, r) {
      const k = kind(c, r), id = key(c, r), v = S.grid[id];
      if (S.erase) { if (v) remove(c, r); return; }
      if (k === 'cross') { say('🚶 횡단보도는 사람의 길이에요. 다른 곳에 놓아요'); SFX.play('warn'); return; }
      if (k === 'block' || k === 'out') { say('🌳 나무·바위가 있어 놓을 수 없어요'); SFX.play('miss'); return; }
      if (k === 'road' || k === 'water') {
        const cm = L.crossMask(P.grid, c, r); if (!cm) { say('찻길이 만나는 곳에는 통로를 놓을 수 없어요'); SFX.play('miss'); return; }
        const rot = cm === 10 ? 1 : 0;
        const t = k === 'water' ? 'bridge' : (left(S.rTool) > 0 || (v && v.t === S.rTool)) ? S.rTool : L.ROADP.find(x => left(x) > 0 || (v && v.t === x));
        if (v && v.t === t) { if (k === 'road' && L.ROADP.filter(x => P.pieces[x] > 0).length > 1) { const o = t === 'over' ? 'tunnel' : 'over'; if (left(o) > 0) { place(id, { t: o, r: rot }); S.rTool = o; SFX.play('clank'); tray(); return; } }
          say(k === 'water' ? '🪵 나무 다리는 개울을 가로질러 놓여요' : '육교·터널은 찻길을 가로질러 놓여요'); return; }
        if (!t || left(t) <= 0) { say(k === 'water' ? (P.pieces.bridge ? '나무 다리 조각을 다 썼어요' : '이 판에는 나무 다리가 없어요') : '찻길 통로 조각을 다 썼어요 — 다른 길을 찾아봐요'); SFX.play('miss'); return; }
        place(id, { t, r: rot }); SFX.play('clank'); const p = cellCenter(c, r); burst(p.x, p.y, 8, ['#e8c27a', '#b6ff9a', '#fff']); tray(); return; }
      const t = S.gTool;
      if (v && v.t === t) { place(id, { t, r: (v.r + 1) % 4 }); SFX.play('pick'); tray(); return; }   // 같은 조각 = 돌리기
      if (left(t) <= 0) { say(`${L.INFO[t][1]} 조각을 다 썼어요 — 다른 조각을 골라요`); SFX.play('miss'); return; }
      place(id, { t, r: bestRot(c, r, t) }); if (S.hint && S.hint[0] === c && S.hint[1] === r) S.hint = null; SFX.play('clank'); const p = cellCenter(c, r); burst(p.x, p.y, 8, ['#e8c27a', '#b6ff9a', '#fff']); tray();
    }
    function toggle(c, r) {
      if (S.st !== 'play' || S.run) return; const k = kind(c, r), id = key(c, r);
      if (isEnd(c, r)) { say('여기는 동물의 출발점·집이에요'); return; }
      if (P.dir) return toggleDir(c, r);
      if (S.grid[id]) { place(id, null); SFX.play('pick'); tray(); return; }
      const need = k === 'road' ? 'over' : k === 'water' ? 'bridge' : k === 'grass' ? 'path' : null;
      if (k === 'cross') { say('🚶 횡단보도는 사람의 길이에요. 다른 곳에 놓아요'); SFX.play('warn'); return; }
      if (!need) { say(k === 'block' ? '🌳 나무·바위가 있어 놓을 수 없어요' : '여기는 놓을 수 없어요'); SFX.play('miss'); return; }
      if (left(need) <= 0) { say(P.pieces[need] ? `${need === 'path' ? '흙길' : need === 'over' ? '생태 육교' : '나무 다리'} 조각을 다 썼어요 — 다른 길을 찾아봐요` : k === 'road' ? '찻길에는 생태 육교가 필요해요' : '개울에는 나무 다리가 필요해요'); SFX.play('miss'); return; }
      place(id, { t: need, r: 0 }); if (S.hint && S.hint[0] === c && S.hint[1] === r) S.hint = null; SFX.play('clank'); const p = cellCenter(c, r); burst(p.x, p.y, 8, ['#e8c27a', '#b6ff9a', '#fff']); tray();
    }
    function undo() { const h = S.hist.pop(); if (!h) return; if (h[1]) S.grid[h[0]] = h[1]; else delete S.grid[h[0]]; saveLay(); SFX.play('pick'); tray(); }
    function answer() {   // 선생님 모드 「퍼즐 정답 버튼」: 해답 조각을 모두 놓아 보여 줘요(점검 출발은 직접)
      if (S.run || S.st !== 'play') return; S.hist.push(['*', null]); S.grid = {}; P.sol.forEach(([c, r, t, rot]) => { S.grid[key(c, r)] = { t, r: rot }; }); S.hist = []; S.hint = null; S.erase = false; S.hintN = M.hints; S.hintsUsed += M.hints; saveLay(); saveHint();
      SFX.play('beep'); say('📖 정답이에요! ▶ 점검 출발을 눌러 동물이 가는 길을 확인해요', 2.6); tray();
    }
    function hint() {   // 해답에서 아직 안 놓은 칸을 하나씩 알려 줘요(잘못 놓은 칸이 있으면 그것부터)
      if (S.hintN >= M.hints || S.run) return; const sol = {}; P.sol.forEach(([c, r, t, rot]) => { sol[key(c, r)] = { t, r: rot }; });
      const same = (a, b) => a.t === b.t && (!P.dir || L.maskOf(a) === L.maskOf(b));
      const wrong = Object.keys(S.grid).find(k => !sol[k]), turned = Object.keys(S.grid).find(k => sol[k] && !same(S.grid[k], sol[k])); S.hintN++; S.hintsUsed++; saveHint();
      if (wrong) { const [c, r] = wrong.split(',').map(Number); S.hint = [c, r, 'wrong']; say('💡 이 칸은 해답 길이 아니에요(치워 봐요)', 2.2); }
      else if (turned) { const [c, r] = turned.split(',').map(Number), w = sol[turned]; S.hint = [c, r, 'go']; say(S.grid[turned].t === w.t ? '💡 이 칸 조각의 방향을 돌려 봐요' : `💡 이 칸에는 ${L.INFO[w.t][1]} 조각이 맞아요`, 2.2); }
      else { const nx = P.sol.find(([c, r]) => !S.grid[key(c, r)]); if (nx) { S.hint = [nx[0], nx[1], 'go']; if (P.dir && L.GRASS.includes(nx[2])) S.gTool = nx[2]; S.erase = false; say(P.dir ? `💡 반짝이는 칸에 ${L.INFO[nx[2]][1]}을(를) 놓아 봐요` : '💡 반짝이는 칸에 놓아 봐요', 2.2); } }
      SFX.play('beep'); tray();
    }
    /* 미리보기·점검 모두 PATHLIB 규칙 하나로(방향 조각이면 서로 마주 보는 방향이 열려 있어야 이어져요) */
    const route = an => L.route(P, S.grid, an);
    function flood(an) { const r0 = route(an), seen = new Set(); if (r0.ok) r0.cells.forEach(c => seen.add(key(...c)));
      const q = [an.from], vis = new Set([key(...an.from)]); while (q.length) { const [c, r] = q.shift(); seen.add(key(c, r)); const m = isEnd(c, r) ? 15 : P.dir ? L.maskOf(S.grid[key(c, r)]) : 15;
        L.DIRS.forEach(([dc, dr, b]) => { const n = [c + dc, r + dr], k = key(...n); if (vis.has(k) || !passable(...n)) return; const m2 = isEnd(...n) ? 15 : P.dir ? L.maskOf(S.grid[k]) : 15;
          if (P.dir && (!(m & b) || !(m2 & L.OPP[b]))) return; const v = S.grid[k]; if (v && !L.allowed(an.a, v.t)) return; vis.add(k); q.push(n); }); } return seen; }
    function check() {
      if (S.run) return; const rs = S.anim.map(x => route(x.a)), ok = rs.every(r => r.ok);
      S.anim.forEach((x, i) => { x.route = rs[i].cells; x.k = 0; x.c = x.a.from[0]; x.r = x.a.from[1]; x.done = false; x.wait = false; });
      S.run = { ok, phase: 'robot', t: 0, rs }; SFX.play('power-up'); say('🤖 길을 점검할게요!', 1.2);
    }
    function stepRun(dt) {
      const R = S.run; R.t += dt;
      if (R.phase === 'robot') { const tgt = R.rs.find(r => !r.ok) || R.rs[0], cells = tgt.cells, idx = Math.min(cells.length - 1, Math.floor(R.t * 7));
        const p = cellCenter(...cells[idx]); S.cur.x = lerp(S.cur.x, p.x, 1 - Math.exp(-dt * 14)); S.cur.y = lerp(S.cur.y, p.y, 1 - Math.exp(-dt * 14)); S.cur.c = cells[idx][0]; S.cur.r = cells[idx][1];
        if (idx >= cells.length - 1 && R.t > cells.length / 7 + 0.3) {
          if (!R.ok) { S.fails++; S.totalFails++; R.phase = 'stop'; R.t = 0; SFX.play('warn'); const q = cellCenter(...cells[cells.length - 1]); S.gap = { x: q.x, y: q.y, t: 2.4 }; S.anim.forEach((x, i) => { if (!R.rs[i].ok) x.wait = true; });
            const last = cells[cells.length - 1], nearRoad = L.DIRS.some(([dc, dr]) => kind(last[0] + dc, last[1] + dr) === 'road');
            say(tgt.why ? '❗ ' + tgt.why : nearRoad ? '🚗 찻길 앞에서 멈췄어요 — 안전한 통로(육교·터널)가 필요해요' : P.dir ? '❗ 여기서 길이 끊겼어요 — 조각 방향을 확인해요' : '❗ 여기서 길이 끊겼어요. 동물은 출발점에서 기다려요', 2.6); }
          else { R.phase = 'walk'; R.t = 0; SFX.play('beep'); say('✅ 모두 이어졌어요! 출발!', 1.2); } }
        return; }
      if (R.phase === 'stop') { if (R.t > 2) S.run = null; return; }
      let all = true; S.anim.forEach(x => { if (x.done) return; x.k += dt * 4; const i = Math.floor(x.k); if (i >= x.route.length - 1) { x.done = true; x.c = x.route[x.route.length - 1][0]; x.r = x.route[x.route.length - 1][1]; const p = cellCenter(x.c, x.r); burst(p.x, p.y - 30, 16, ['#b6ff9a', '#fff36b', '#fff']); SFX.play('bloom'); return; } all = false; });
      if (all) solved();
    }
    function solved() {
      const used = Object.keys(S.grid).length, minB = used <= P.par, st = 1 + (minB ? 1 : 0) + (minB && S.fails === 0 && S.hintN === 0 ? 1 : 0);
      S.stars[S.li] = st; S.solved++;
      if (P.id) { const R0 = rec(); R0.stars = Math.max(R0.stars || 0, st); R0.best = Math.min(R0.best || 99, used); delete R0.lay; delete R0.hintN; Store.save(); }
      Ach.ev('path', { solved: 1, animals: P.an.length, under: used < P.par, hint: S.hintN > 0, maker: !!CP && CP.mine });
      P.an.forEach(a => Codex.see('life', a.a, '생명의 길: 생태 통로로 집에 감')); Codex.see('nature', 'habitat', '생명의 길'); Object.values(S.grid).forEach(v => { if (['over', 'bridge', 'tunnel'].includes(v.t)) Codex.see('nature', v.t, '생명의 길'); });
      S.score += 500 + st * 200 + (used < P.par ? 300 : 0) + P.grid.length * 50; S.run = null; tray(); SFX.play('clear');
      Kit.bigLab(G, `${'★'.repeat(st)} 길 완성!`); Kit.banner(G, used < P.par ? '🌟 기준보다 적은 조각! 최소 조각 보너스 +300' : st === 3 ? '🌿 딱 알맞은 조각으로 한 번에!' : used > P.par ? `🌿 성공! 조각 ${P.par}개로도 할 수 있어요` : '🌿 성공! 다음엔 힌트 없이 한 번에!', 2000);
      if (CP) { S.st = 'wait'; G.later(() => finalize(true), 1400); return; }
      if (M.stage === 'E') { const add = Math.max(8, 20 - S.solved); S.left += add; say(`⏱ +${add}초`, 1.4); S.st = 'wait'; G.later(() => { S.st = 'play'; load(S.li + 1); }, 1600); return; }
      if (S.li + 1 >= S.list.length) { S.st = 'wait'; G.later(() => finalize(true), 1400); }
      else { S.st = 'wait'; G.later(() => { S.st = 'play'; load(S.li + 1); }, 1700); }
    }
    const burst = (x, y, n, cs) => { for (let i = 0; i < n; i++) { const a = rand(0, 6.28), s = rand(60, 200); S.fx.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 60, t: 0, life: rand(0.3, 0.6), c: pick(cs) }); } };
    function update(dt) {
      S.fx.forEach(p => { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 500 * dt; }); S.fx = S.fx.filter(p => p.t < p.life);
      if (S.sayT > 0) S.sayT -= dt; if (S.gap) { S.gap.t -= dt; if (S.gap.t <= 0) S.gap = null; }
      if (S.st !== 'play') return; S.t += dt;
      if (M.stage === 'E') { S.left -= dt; $('#hTime', app).textContent = Math.max(0, Math.ceil(S.left)); if (S.left <= 0 && !S.run) return finalize(false); }
      S.carT = (S.carT || 0) + dt; if (S.run) { stepRun(dt); return; }
      const cu = S.cur, N = P.grid.length; cu.mv -= dt; const ix = Input.x, iy = Input.y;
      if (cu.mv <= 0 && (Math.abs(ix) > 0.5 || Math.abs(iy) > 0.5)) { const dc = Math.abs(ix) > Math.abs(iy) ? Math.sign(ix) : 0, dr = dc ? 0 : Math.sign(iy); cu.c = clamp(cu.c + dc, 0, N - 1); cu.r = clamp(cu.r + dr, 0, N - 1); cu.mv = 0.18; }
      if (Math.abs(ix) < 0.3 && Math.abs(iy) < 0.3) cu.mv = 0;
      const p = cellCenter(cu.c, cu.r); cu.x = lerp(cu.x, p.x, 1 - Math.exp(-dt * 14)); cu.y = lerp(cu.y, p.y, 1 - Math.exp(-dt * 14));
      if (Input.takeAct()) toggle(cu.c, cu.r);
      if (Input.takeBoost()) { if (P.dir || S.grid[key(cu.c, cu.r)]) remove(cu.c, cu.r); }
      S.carT = (S.carT || 0) + dt;
    }
    function tileFor(c, r) {
      let n = passable(c, r - 1), s = passable(c, r + 1), e = passable(c + 1, r), w = passable(c - 1, r);
      if (P.dir && !isEnd(c, r)) { const m = L.maskOf(S.grid[key(c, r)]); n = !!(m & 1); e = !!(m & 2); s = !!(m & 4); w = !!(m & 8); }
      const cnt = n + s + e + w;
      if (cnt >= 4) return ['a3-tile-x', 0];
      if (cnt === 3) return !n ? ['a3-tile-t', 0] : !s ? ['a3-tile-t', Math.PI] : !w ? ['a3-tile-t', -Math.PI / 2] : ['a3-tile-t', Math.PI / 2];
      if (s && e) return ['a3-tile-se', 0]; if (s && w) return ['a3-tile-sw', 0]; if (n && e) return ['a3-tile-se', -Math.PI / 2]; if (n && w) return ['a3-tile-se', Math.PI];
      if (n || s) return ['a3-tile-v', 0]; return ['a3-tile-h', 0];
    }
    /* 차 이동: 찻길 줄마다 차가 오가요(육교 위·터널 아래 동물과는 만나지 않아요 · 신호를 기다리는 장면은 없어요) */
    function drawCars(T, q) {
      const N = q.N, cs = q.cs; for (let r = 0; r < N; r++) { let n = 0; for (let c = 0; c < N; c++) if (kind(c, r) === 'road' || kind(c, r) === 'cross') n++; if (n < N - 1) continue;
        for (let i = 0; i < 2; i++) { const dirn = (r + i) % 2 ? 1 : -1, sp = cs * (1.1 + i * 0.4), span = cs * N + cs * 2, x = q.x0 - cs + (((S.carT || 0) * sp + i * span / 2) % span), X = dirn > 0 ? x : q.x0 + cs * N - (x - q.x0 + cs) + cs * 0, y = q.y0 + r * cs + cs * (i ? 0.7 : 0.3);
          if (X < q.x0 - cs * 0.3 || X > q.x0 + cs * N + cs * 0.3) continue; g.save(); g.translate(X, y); if (dirn < 0) g.scale(-1, 1);
          g.fillStyle = i ? '#ffcf4a' : '#ff6b6b'; g.beginPath(); g.roundRect(-cs * 0.28, -cs * 0.11, cs * 0.56, cs * 0.22, cs * 0.06); g.fill(); g.fillStyle = '#cfefff'; g.fillRect(cs * 0.04, -cs * 0.08, cs * 0.14, cs * 0.16); g.fillStyle = '#222'; [-0.17, 0.17].forEach(o => { g.beginPath(); g.arc(cs * o, cs * 0.11, cs * 0.05, 0, 6.28); g.fill(); }); g.restore(); } }
    }
    function pieceSVG(t) { const m = L.BASE[t], seg = []; if (m & 1) seg.push('M12 12V2'); if (m & 2) seg.push('M12 12H22'); if (m & 4) seg.push('M12 12V22'); if (m & 8) seg.push('M12 12H2');
      return `<svg viewBox="0 0 24 24" width="1.2em" height="1.2em"><rect x="1" y="1" width="22" height="22" rx="4" fill="#5f8f4a"/><path d="${seg.join(' ')}" stroke="#e8c27a" stroke-width="7" stroke-linecap="round"/></svg>`; }
    function draw() {
      const T = now(), q = geom(), N = q.N, cs = q.cs; g.clearRect(0, 0, 1600, 900);
      if (Assets.ok('bg-path-map')) g.drawImage(IMG['bg-path-map'], 0, 0, 1600, 900); g.fillStyle = 'rgba(15,40,25,.45)'; g.fillRect(0, 0, 1600, 900);
      g.fillStyle = 'rgba(255,255,255,.18)'; g.beginPath(); g.roundRect(q.x0 - 12, q.y0 - 12, cs * N + 24, cs * N + 24, 18); g.fill();
      /* 미리보기: 각 동물 출발점에서 지금 이어진 칸 */
      const pre = {}; if (!S.run) S.anim.forEach(x => flood(x.a).forEach(k => { (pre[k] = pre[k] || []).push(PZ.ANI[x.a.a].c); }));
      for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) { const R = cellRect(c, r), k = kind(c, r), v = S.grid[key(c, r)];
        if (k === 'road' || k === 'cross') { g.fillStyle = '#5b6168'; g.fillRect(R.x, R.y, cs, cs); g.fillStyle = '#e8e8e8'; if (k === 'cross') for (let i = 0; i < 5; i++) g.fillRect(R.x + 6 + i * cs / 5, R.y + cs * 0.15, cs / 10, cs * 0.7); else g.fillRect(R.x + cs * 0.1, R.y + cs / 2 - 3, cs * 0.35, 6); }
        else if (k === 'water') { g.fillStyle = '#3fb4e0'; g.fillRect(R.x, R.y, cs, cs); g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 3; for (let i = 0; i < 2; i++) { const yy = R.y + cs * (0.35 + i * 0.3) + Math.sin(T * 2 + c) * 3; g.beginPath(); g.moveTo(R.x + 8, yy); g.quadraticCurveTo(R.x + cs / 2, yy - 8, R.x + cs - 8, yy); g.stroke(); } }
        else if (IMG['a3-tile-grass']) g.drawImage(IMG['a3-tile-grass'], R.x - 1, R.y - 1, cs + 2, cs + 2);
        if (pre[key(c, r)] && (v || isEnd(c, r))) { g.fillStyle = pre[key(c, r)][0] + '55'; g.fillRect(R.x + 3, R.y + 3, cs - 6, cs - 6); }
        if (k === 'block') Kit.sprite(g, P.grid[r][c] === 'T' ? ((c + r) % 2 ? 'a3-tree-a' : 'a3-pine') : 'a3-p-rock', R.x + cs / 2, R.y + cs - 4, cs * 0.95);
        if ((v && (v.t === 'path' || L.GRASS.includes(v.t))) || (isEnd(c, r) && (k === 'grass'))) { const [im, rot] = tileFor(c, r); g.save(); g.translate(R.x + cs / 2, R.y + cs / 2); g.rotate(rot); if (IMG[im]) g.drawImage(IMG[im], -cs / 2 - 1, -cs / 2 - 1, cs + 2, cs + 2); g.restore(); }
        if (v && v.t === 'tunnel') { g.fillStyle = 'rgba(40,30,20,.55)'; g.fillRect(R.x + cs * 0.3, R.y, cs * 0.4, cs); if (IMG['a3-tunnel']) { g.drawImage(IMG['a3-tunnel'], R.x + cs * 0.15, R.y - cs * 0.12, cs * 0.7, cs * 0.45); g.save(); g.translate(R.x + cs / 2, R.y + cs); g.scale(1, -1); g.drawImage(IMG['a3-tunnel'], -cs * 0.35, -cs * 0.12, cs * 0.7, cs * 0.45); g.restore(); } }
        if (v && v.t === 'bridge') { const vert = P.dir ? v.r % 2 === 0 : (kind(c, r - 1) === 'water' || kind(c, r + 1) === 'water'); g.save(); g.translate(R.x + cs / 2, R.y + cs / 2); if (!vert) g.rotate(Math.PI / 2); if (IMG['a3-bridge-wood']) g.drawImage(IMG['a3-bridge-wood'], -cs / 2 - 4, -cs / 2, cs + 8, cs); g.restore(); }
        g.strokeStyle = 'rgba(255,255,255,.25)'; g.lineWidth = 1; g.strokeRect(R.x + 0.5, R.y + 0.5, cs - 1, cs - 1); }
      if (P.dir) for (const id in S.grid) { const [c, r] = id.split(',').map(Number), m = L.maskOf(S.grid[id]), p = cellCenter(c, r);   // 이어지지 않은 끝은 빨간 점
        L.DIRS.forEach(([dc, dr, b]) => { if (!(m & b)) return; const nc = c + dc, nr = r + dr, nm = isEnd(nc, nr) ? 15 : L.maskOf(S.grid[key(nc, nr)]); if (nm & L.OPP[b]) return;
          g.fillStyle = 'rgba(255,80,70,.9)'; g.beginPath(); g.arc(p.x + dc * cs * 0.42, p.y + dr * cs * 0.42, Math.max(5, cs * 0.06), 0, 6.28); g.fill(); }); }
      drawCars(T, q);
      for (const id in S.grid) { const v = S.grid[id]; if (v.t !== 'over' || !IMG['a3-overpass']) continue; const [c, r] = id.split(',').map(Number), R = cellRect(c, r); g.save(); g.translate(R.x + cs / 2, R.y + cs / 2); if (v.r % 2) g.rotate(Math.PI / 2); g.drawImage(IMG['a3-overpass'], -cs / 2 - 6, -cs / 2 - 4, cs + 12, cs + 8); g.restore(); }   // 육교는 차 위로
      if (S.hint) { const R = cellRect(S.hint[0], S.hint[1]); g.strokeStyle = S.hint[2] === 'wrong' ? '#ff6b6b' : '#fff36b'; g.lineWidth = 6; g.setLineDash([10, 8]); g.lineDashOffset = -T * 30; g.strokeRect(R.x + 4, R.y + 4, cs - 8, cs - 8); g.setLineDash([]); }
      /* 집 · 동물 */
      P.an.forEach(a => { const p = cellCenter(...a.to), H = PZ.HOMES[a.home] || PZ.HOMES.forest; Kit.sprite(g, 'a3-goal-flag', p.x + cs * 0.22, p.y + cs * 0.42, cs * 0.72);
        g.font = `bold ${Math.max(16, cs * 0.2)}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 5; g.strokeStyle = 'rgba(0,40,30,.85)'; const t = `${H.ic} ${PZ.ANI[a.a].n} 집`; g.strokeText(t, p.x, p.y - cs * 0.42); g.fillStyle = PZ.ANI[a.a].c; g.fillText(t, p.x, p.y - cs * 0.42); });
      S.anim.forEach(x => { const A = PZ.ANI[x.a.a]; let p, flip = false, walking = false;
        if (x.route && S.run && S.run.phase === 'walk' && !x.done) { const i = Math.floor(x.k), f = x.k - i, a = cellCenter(...x.route[i]), b = cellCenter(...x.route[Math.min(i + 1, x.route.length - 1)]); p = { x: lerp(a.x, b.x, f), y: lerp(a.y, b.y, f) }; flip = b.x < a.x; walking = true; }
        else p = cellCenter(x.c, x.r);
        const onT = S.grid[key(Math.round(x.c), Math.round(x.r))]; if (walking) { const i = Math.floor(x.k), cc = x.route[Math.min(i, x.route.length - 1)]; const v2 = S.grid[key(...cc)]; g.globalAlpha = v2 && v2.t === 'tunnel' ? 0.45 : 1; }
        const k2 = A.walk ? (walking ? A.walk + (Math.floor(T * 10) % A.frames) : A.walk + '0') : A.still;
        Kit.sprite(g, k2, p.x, p.y + cs * 0.38 + (walking && !A.walk ? -Math.abs(Math.sin(T * 12)) * 5 : 0), cs * 0.78, { flip }); g.globalAlpha = 1;
        g.fillStyle = A.c; g.beginPath(); g.arc(p.x - cs * 0.36, p.y - cs * 0.36, cs * 0.08, 0, 6.28); g.fill();
        if (x.wait) { g.font = `${cs * 0.3}px sans-serif`; g.textAlign = 'center'; g.fillText('💭', p.x + cs * 0.28, p.y - cs * 0.42 + Math.sin(T * 3) * 3); }
        if (x.done) { g.font = `${cs * 0.3}px sans-serif`; g.textAlign = 'center'; g.fillText('💚', p.x, p.y - cs * 0.5); } });
      const cu = S.cur, R = cellRect(cu.c, cu.r);
      if (S.st === 'play' && !S.run) { g.strokeStyle = '#fff36b'; g.lineWidth = 5; g.setLineDash([10, 6]); g.lineDashOffset = -T * 20; g.strokeRect(R.x + 3, R.y + 3, cs - 6, cs - 6); g.setLineDash([]); }
      Kit.drawRobot(g, robot, cu.x, cu.y + cs * 0.45, Math.min(130, cs * 1.15), { bob: -Math.abs(Math.sin(T * 6)) * 3, alpha: 0.95 });
      if (S.gap) { g.font = 'bold 46px sans-serif'; g.textAlign = 'center'; g.fillStyle = '#ff5a4a'; g.fillText('❗', S.gap.x, S.gap.y - cs * 0.6 + Math.sin(T * 8) * 4); }
      S.fx.forEach(p => { g.globalAlpha = 1 - p.t / p.life; g.fillStyle = p.c; g.beginPath(); g.arc(p.x, p.y, 4, 0, 6.28); g.fill(); }); g.globalAlpha = 1;
      if (S.sayT > 0 && S.say) { g.font = 'bold 26px sans-serif'; const w = g.measureText(S.say).width + 30, x = clamp(cu.x, w / 2 + 300, 1590 - w / 2), y = Math.max(40, cu.y - cs * 0.9);
        g.fillStyle = 'rgba(255,255,255,.96)'; g.strokeStyle = '#2b4a3a'; g.lineWidth = 3; g.beginPath(); g.roundRect(x - w / 2, y - 24, w, 46, 16); g.fill(); g.stroke(); g.fillStyle = '#1d3b2a'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(S.say, x, y); g.textBaseline = 'alphabetic'; }
    }
    function finalize(clear) {
      const R = G.round; if (R.fin) return; R.fin = true; S.st = 'over'; Input.reset(); Music.stop();
      if (CP) { SFX.play('clear'); if (CP.mine) Ach.ev('path', { maker: 1 }); const o = overlay(`<h2>🧩 ${CP.name || '내 퍼즐'} 완성!</h2><p>동물이 모두 생태 통로로 집에 갔어요. ${CP.mine ? '내가 만든 퍼즐이 풀린다는 것도 확인했어요!' : ''}</p><p class="r-mode">퍼즐 제작 기록은 학습 기록(별·점수)에 넣지 않아요</p>
          <div class="row"><button class="btn" id="cpA">🔁 다시 풀기</button><button class="btn" id="cpM">🧩 퍼즐 제작으로</button><button class="btn ghost" id="cpH">🗺️ 지도</button></div>`, 'res');
        o.querySelector('#cpA').onclick = () => { closeOverlay(); newGame(); }; o.querySelector('#cpM').onclick = () => Screens.go('maker'); o.querySelector('#cpH').onclick = () => Screens.go('map'); return; }
      const total = S.stars.reduce((a, b) => a + (b || 0), 0), max = S.list.length * 3, stars = M.stage === 'E' ? 0 : Kit.stars3(clear, total >= max * 0.66, total === max);
      if (clear) S.score += stageN === 5 ? 3000 : 0;
      Ach.ev('path', { clear: clear && M.stage !== 'E', stage: stageN });
      const C = Kit.commitStage('path', stageN, { clear, partial: S.solved >= 1, score: S.score, stars, progress: M.stage === 'E' ? Math.min(1, S.solved / 3) : S.solved / S.list.length, record: { score: S.score, stars: total, solved: S.solved } });
      SFX.play(clear ? 'clear' : 'timeup'); S.result = { clear, stars, C };
      Kit.result(G, { id: 'path', stage: stageN, C, clear: clear || M.stage === 'E', stars, isBest: C.isBest, goalText: M.stage === 'E' ? `${S.solved}개 풀기` : `${M.size}×${M.size} 퍼즐 3개`, failTitle: '시간 끝', failText: '',
        stats: [['🌉', M.stage === 'E' ? `${S.solved}개` : `${S.stars.filter(Boolean).length} / ${S.list.length}`, '완성한 길'], ['⭐', `${total}${M.stage === 'E' ? '' : ' / ' + max}`, '별'], ['💡', `${S.hintsUsed}번`, '힌트'], ['🧩', `${S.totalFails}번`, '다시 고친 횟수'], ['🏆', `${S.score.toLocaleString()}점`, C.isBest ? '<em class="newbest">NEW 최고!</em>' : '점수']] });
    }
    function start() { if (S.st !== 'ready') return; S.st = 'count'; Kit.countdown(G, () => { S.st = 'play'; Music.start('normal'); }); }
    sc.on(G.cv, 'pointerdown', e => { if (S.st !== 'play' || S.run) return; const r = G.cv.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 1600, y = (e.clientY - r.top) / r.height * 900, q = geom();
      const c = Math.floor((x - q.x0) / q.cs), row = Math.floor((y - q.y0) / q.cs); if (c < 0 || row < 0 || c >= q.N || row >= q.N) return; S.cur.c = c; S.cur.r = row; toggle(c, row); });
    const pz = () => { if (S.st === 'play') { S.st = 'pause'; Kit.pause(G); } };
    Kit.wire(G, { id: 'path', start, again: newGame, stageNow: () => stageN, pause: pz, resume: () => { closeOverlay(); if (S.st === 'pause') { S.st = 'play'; Input.reset(); Music.resume(); } },
      escape: () => { if (S.st === 'play') pz(); else if (S.st === 'pause') { closeOverlay(); S.st = 'play'; Music.resume(); } }, hidden: pz,
      custom: (k, t) => { const pc = t.dataset.pc; if (!pc) return false; SFX.play('click'); if (S.st !== 'play') return true;
        if (pc.startsWith('t:')) { const t = pc.slice(2); if (L.ROADP.includes(t)) S.rTool = t; else S.gTool = t; S.erase = false; tray(); }
        else if (pc === 'erase') { S.erase = !S.erase; tray(); say(S.erase ? '🧽 치우기: 놓은 칸을 누르면 치워요' : '🧩 놓기로 돌아왔어요', 1.4); }
        else if (pc === 'go') check(); else if (pc === 'undo') { if (!S.run) undo(); } else if (pc === 'hint') hint(); else if (pc === 'answer') answer(); else if (pc === 'clear') { if (!S.run) { S.grid = {}; S.hist = []; saveLay(); S.hint = null; S.anim.forEach(x => { x.wait = false; }); tray(); } } return true; } });
    newGame(); sc.loop(dt => { update(dt); draw(); });
    window.__game = { id: 'path', get S() { return S; }, get M() { return M; }, get P() { return P; }, get stage() { return stageN; }, toggle: (c, r) => toggle(c, r), tool: t => { if (L.ROADP.includes(t)) S.rTool = t; else S.gTool = t; S.erase = false; }, remove: (c, r) => remove(c, r), L, check: () => check(), geom: () => geom(), kind: (c, r) => kind(c, r), undo: () => undo(), hint: () => hint(), load: p => { S.list = [p]; load(0); }, route: a => route(a), left: t => left(t) };
  },
  leave() { window.__game = null; Music.stop(); }
});
