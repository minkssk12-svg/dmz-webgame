/* 생명의 길 공용 규칙(ALPHA 5) — 게임 · 퍼즐 제작 · 퍼즐 생성기(tools/make_puzzles5.js)가 모두 이 규칙 하나를 써요.
   · 방향 조각: 각 조각은 연결 방향(북1 동2 남4 서8)을 가져요. 두 칸은 "서로 마주 보는 방향"이 모두 열려 있을 때만 이어져요(옆에 붙었다고 이어지지 않아요).
   · 찻길 칸: 🌉 생태 육교 / 🕳️ 생태 터널(찻길을 가로지르는 방향만) · 개울 칸: 🪵 나무 다리(개울을 가로지르는 방향만)
   · 동물별 조건(생태 사실을 단순하게): 산양 = 탁 트인 생태 육교를 써요(어두운 터널은 꺼려요) · 수달 = 물가와 이어진 낮은 생태 터널을 써요(높은 육교는 잘 안 써요)
     고라니·멧돼지 = 육교·터널 모두 써요.
   · 쉬운 길(1~2단계 퍼즐, dir 없음): 예전처럼 흙길을 붙여 놓기만 해도 이어져요. */
'use strict';
const PATHLIB = (() => {
  const DIRS = [[0, -1, 1], [1, 0, 2], [0, 1, 4], [-1, 0, 8]], OPP = { 1: 4, 2: 8, 4: 1, 8: 2 };
  const BASE = { st: 5, cv: 3, tj: 14, x: 15, over: 5, tunnel: 5, bridge: 5 };
  const ROT = (m, r) => { r = ((r % 4) + 4) % 4; return ((m << r) | (m >> (4 - r))) & 15; };
  const GRASS = ['st', 'cv', 'tj', 'x'], ROADP = ['over', 'tunnel'];
  const INFO = { st: ['➖', '곧은 길'], cv: ['↪', '굽은 길'], tj: ['⊤', '세 갈래'], x: ['✚', '네 갈래'], over: ['🌉', '생태 육교'], tunnel: ['🕳️', '생태 터널'], bridge: ['🪵', '나무 다리'], path: ['🟫', '흙길'] };
  const ANI_OK = { goral: { tunnel: 0 }, otter: { over: 0 } };   // 0 = 이 동물은 못 써요
  const WHY = { goral: '이 퍼즐에서 산양은 🌉 생태 육교로 건너요', otter: '이 퍼즐에서 수달은 🕳️ 생태 터널로 건너요' };
  const ch = (G, c, r) => (r < 0 || r >= G.length || c < 0 || c >= G.length) ? 'X' : G[r][c];
  const kind = (G, c, r) => { const k = ch(G, c, r); return k === 'X' ? 'out' : k === 'C' ? 'cross' : (k === 'T' || k === 'R') ? 'block' : k === 'W' ? 'water' : k === '=' ? 'road' : 'grass'; };
  /* 찻길·개울 칸의 "건너는 방향": 찻길이 가로로 이어지면 세로(5)로만, 세로로 이어지면 가로(10)로만 건너요 */
  function crossMask(G, c, r) {
    const k = kind(G, c, r); if (k !== 'road' && k !== 'water') return 15;
    const same = (cc, rr) => { const q = kind(G, cc, rr); return q === k || (k === 'road' && q === 'cross'); };
    const h = same(c - 1, r) || same(c + 1, r), v = same(c, r - 1) || same(c, r + 1);
    return h && !v ? 5 : v && !h ? 10 : h && v ? 0 : (k === 'road' ? 5 : 10);   // 갈림길(교차로)에는 통로를 놓지 않아요
  }
  const allowed = (a, t) => !(ANI_OK[a] && ANI_OK[a][t] === 0);
  /* 모양(mask) → 조각 종류 + 회전 */
  function fit(m, types) { for (const t of types) for (let r = 0; r < 4; r++) if (ROT(BASE[t], r) === m) return [t, r]; return null; }
  function maskOf(cell) { if (!cell) return 0; if (cell.m != null) return cell.m; return ROT(BASE[cell.t] || 0, cell.r || 0); }
  /* 놓인 칸들로 동물 a가 집에 갈 수 있나? (dir 퍼즐) — 경로·멈춘 곳·막힌 이유를 돌려줘요 */
  function route(P, grid, an) {
    const G = P.grid, ends = new Set(), key = (c, r) => c + ',' + r; P.an.forEach(x => { ends.add(key(...x.from)); ends.add(key(...x.to)); });
    const mk = (c, r) => { const k = key(c, r); if (ends.has(k)) return 15; const v = grid[k]; if (!v) return 0; if (!P.dir) return 15; return maskOf(v); };
    const ok = (c, r) => { const v = grid[key(c, r)]; return !v || allowed(an.a, v.t); };
    const [sc, sr] = an.from, [tc, tr] = an.to, prev = { [key(sc, sr)]: null }, q = [[sc, sr]]; let best = [sc, sr], bd = 1e9, why = '';
    while (q.length) { const [c, r] = q.shift(); const d = Math.abs(c - tc) + Math.abs(r - tr); if (d < bd) { bd = d; best = [c, r]; } if (c === tc && r === tr) { bd = 0; best = [c, r]; break; }
      const m = mk(c, r);
      DIRS.forEach(([dc, dr, b]) => { const n = [c + dc, r + dr], k = key(...n); if (k in prev) return; const m2 = mk(...n); if (!m2) return;
        if (P.dir && (!(m & b) || !(m2 & OPP[b]))) return;
        if (!ok(...n)) { if (!why) why = WHY[an.a] || ''; return; }
        prev[k] = [c, r]; q.push(n); }); }
    const cells = []; let cur = best; while (cur) { cells.unshift(cur); cur = prev[key(...cur)]; }
    return { ok: bd === 0, cells, why };
  }
  /* 풀이 찾기(퍼즐 생성·퍼즐 제작 검증): 동물을 한 마리씩(조건이 까다로운 동물 먼저) 가장 싼 길로 잇고, 이미 놓은 칸은 같이 써요.
     opts.dir 방향 조각 퍼즐 · opts.rnd 무작위(고라니·멧돼지가 육교/터널 중 무엇을 쓸지) · 결과: { ok, sol:[[c,r,t,rot]], pieces, par, why } */
  function solve(G, an, opts = {}) {
    const N = G.length, key = (c, r) => c + ',' + r, ends = new Set(); an.forEach(x => { ends.add(key(...x.from)); ends.add(key(...x.to)); });
    const placed = {};   // key → { m, t }
    const order = an.slice().sort((a, b) => (ANI_OK[b.a] ? 1 : 0) - (ANI_OK[a.a] ? 1 : 0));
    for (const A of order) {
      const s = key(...A.from), t = key(...A.to), dist = { [s]: 0 }, prev = {}, pq = [[0, A.from[0], A.from[1]]];
      while (pq.length) {
        pq.sort((p, q) => p[0] - q[0]); const [d, c, r] = pq.shift(); const k0 = key(c, r); if (k0 === t) break; if (d > dist[k0]) continue;
        const k0kind = kind(G, c, r);
        for (const [dc, dr, b] of DIRS) {
          const nc = c + dc, nr = r + dr, k = key(nc, nr), kk = kind(G, nc, nr); if (kk === 'out') continue;
          if (opts.dir && (k0kind === 'road' || k0kind === 'water') && !ends.has(k0) && !(crossMask(G, c, r) & b)) continue;
          let w;
          if (ends.has(k)) w = 0;
          else if (kk === 'block' || kk === 'cross') continue;
          else {
            if (opts.dir && (kk === 'road' || kk === 'water') && !(crossMask(G, nc, nr) & OPP[b])) continue;
            const p = placed[k]; if (p) { if (p.t && !allowed(A.a, p.t)) continue; w = 0; }
            else w = kk === 'grass' ? 1 : 3;
          }
          if ((dist[k] ?? 1e9) > d + w) { dist[k] = d + w; prev[k] = [c, r, b]; pq.push([d + w, nc, nr]); }
        }
      }
      if (!(t in dist)) return { ok: false, why: `${A.a}`, who: A.a };
      let cur = t;
      while (cur !== s) { const [pc, pr, b] = prev[cur]; const pk = key(pc, pr);
        [[cur, OPP[b]], [pk, b]].forEach(([k, bit]) => { if (ends.has(k)) return; const [cc, rr] = k.split(',').map(Number), kk = kind(G, cc, rr);
          const p = placed[k] || (placed[k] = { m: 0, t: kk === 'water' ? 'bridge' : kk === 'road' ? (A.a === 'goral' ? 'over' : A.a === 'otter' ? 'tunnel' : (opts.rnd ? (opts.rnd() < 0.5 ? 'over' : 'tunnel') : 'over')) : null });
          p.m |= bit; });
        cur = pk; }
    }
    const sol = [], pieces = {};
    for (const k in placed) { const [c, r] = k.split(',').map(Number), p = placed[k];
      let t, rot = 0;
      if (!opts.dir) t = p.t === 'bridge' ? 'bridge' : p.t ? 'over' : 'path';
      else if (p.t) { t = p.t; rot = p.m === 10 || (p.m & 10 && !(p.m & 5)) ? 1 : 0; }
      else { const f = fit(p.m, GRASS); if (!f) { const f2 = fit(p.m | 0, GRASS); t = f2[0]; rot = f2[1]; } else { t = f[0]; rot = f[1]; } }
      if (!opts.dir && t === 'over' && p.t === 'tunnel') t = 'over';
      sol.push([c, r, t, rot]); pieces[t] = (pieces[t] || 0) + 1; }
    sol.sort((a, b) => a[1] - b[1] || a[0] - b[0]);
    return { ok: true, sol, pieces, par: sol.length };
  }
  /* 판 전체 점검: 놓인 칸으로 모든 동물이 집에 가나 */
  function check(P, grid) { return P.an.map(a => route(P, grid, a)); }
  /* 풀이(sol)를 그대로 놓았을 때 정말 풀리는지(생성기·제작 검증용) */
  function verify(P) { const grid = {}; P.sol.forEach(([c, r, t, rot]) => { grid[c + ',' + r] = { t, r: rot }; }); return check(P, grid).every(x => x.ok); }
  return { DIRS, OPP, BASE, ROT, GRASS, ROADP, INFO, ANI_OK, WHY, kind, crossMask, allowed, fit, maskOf, route, solve, check, verify };
})();
if (typeof module !== 'undefined') module.exports = PATHLIB;
