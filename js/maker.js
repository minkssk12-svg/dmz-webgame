/* 퍼즐 제작(ALPHA 5 · 선택 활동) — 4~8칸 판에 숲·찻길·개울·바위와 동물 출발점·집을 놓고, PATHLIB.solve로 "정말 풀리는지" 검증한 뒤에만 풀어 보기·저장·코드 내보내기를 할 수 있어요.
   · 조각 수는 검증기가 찾은 해답 조각 수 + 여유 흙길(0~3)로 정해져요(풀 수 없는 퍼즐은 저장되지 않아요).
   · 저장: 이 기기(Store.data.myPuzzles, 최대 12개) · 코드: DMZP1:... 글자(다른 기기에서 불러올 때도 다시 검증해요). */
'use strict';
const MAKER = {
  ANI: [['goral', '산양', 'cave'], ['otter', '수달', 'fall'], ['deer', '고라니', 'forest'], ['boar', '멧돼지', 'pondB']],
  TOOLS: [['.', '🌱', '풀밭'], ['T', '🌳', '나무'], ['R', '🪨', '바위'], ['W', '💧', '개울'], ['=', '🛣️', '찻길']],
  MAX: 12,
  enc(o) { return 'DMZP1:' + btoa(unescape(encodeURIComponent(JSON.stringify(o)))); },
  dec(t) { t = String(t || '').trim(); if (!t.startsWith('DMZP1:')) throw new Error('code'); return JSON.parse(decodeURIComponent(escape(atob(t.slice(6))))); },
  /* 저장 형식 → 검증 → 풀 수 있는 퍼즐(P) 또는 이유 */
  build(o) {
    const N = o.g.length; if (N < 4 || N > 8 || o.g.some(r => typeof r !== 'string' || r.length !== N || /[^.TRW=]/.test(r))) return { ok: false, why: '판 모양이 올바르지 않아요' };
    const an = (o.a || []).filter(x => x && x[1] != null && x[3] != null).map(([k, fc, fr, tc, tr]) => { const A = MAKER.ANI.find(a => a[0] === k); return A && { a: k, from: [fc, fr], to: [tc, tr], home: A[2] }; }).filter(Boolean);
    if (!an.length) return { ok: false, why: '동물을 한 마리 이상 놓아요(출발점과 집 모두)' };
    const bad = an.find(x => [x.from, x.to].some(([c, r]) => c < 0 || r < 0 || c >= N || r >= N || o.g[r][c] !== '.'));
    if (bad) return { ok: false, why: '출발점과 집은 풀밭에 놓아요' };
    const S = PATHLIB.solve(o.g, an, { dir: true });
    if (!S.ok) { const n = (MAKER.ANI.find(a => a[0] === S.who) || [, '동물'])[1]; const jo = (n.charCodeAt(n.length - 1) - 0xac00) % 28 ? '이' : '가'; return { ok: false, why: `${n}${jo} 집에 갈 수 있는 길이 없어요${S.who === 'goral' ? ' (산양은 찻길에서 육교만 써요)' : S.who === 'otter' ? ' (수달은 찻길에서 터널만 써요)' : ''}` }; }
    if (!S.par) return { ok: false, why: '출발점과 집이 바로 붙어 있어요 — 조금 떨어뜨려요' };
    const pieces = Object.assign({}, S.pieces), sl = Math.max(0, Math.min(3, +o.s || 0)); if (sl) pieces.st = (pieces.st || 0) + sl;
    const P = { grid: o.g.slice(), an, pieces, par: S.par, sol: S.sol, dir: 1, name: String(o.n || '내 퍼즐').slice(0, 16), mine: 1 };
    if (!PATHLIB.verify(P)) return { ok: false, why: '검증에 실패했어요' };
    return { ok: true, P };
  }
};
Screens.add('maker', {
  enter(app, sc) {
    const d = Store.data; let N = 6, G, A, slack = 1, name = '', tool = '.', aPick = null, hist = [], last = null;
    const blank = n => Array.from({ length: n }, () => '.'.repeat(n));
    function reset(n) { N = n; G = blank(n); A = []; hist = []; last = null; }
    reset(6);
    const snap = () => JSON.stringify({ G, A, slack, N });
    const push = () => { hist.push(snap()); if (hist.length > 60) hist.shift(); last = null; };
    const obj = () => ({ n: name || '내 퍼즐', g: G.slice(), a: A.map(x => [x.k, x.f ? x.f[0] : null, x.f ? x.f[1] : null, x.t ? x.t[0] : null, x.t ? x.t[1] : null]), s: slack });
    app.innerHTML = `<div class="mk">
      <header class="mk-top"><button class="btn ghost" data-k="map">🗺️ 지도</button><h2>🧩 퍼즐 제작 <small>선택 활동 · 풀리는 퍼즐만 저장돼요</small></h2>
        <label class="mk-name">이름 <input id="mkName" maxlength="16" placeholder="내 퍼즐"></label></header>
      <div class="mk-body">
        <aside class="mk-tools" id="mkTools"></aside>
        <div class="mk-board" id="mkBoard"></div>
        <aside class="mk-side">
          <div class="mk-row"><span>판 크기</span>${[4, 5, 6, 7, 8].map(n => `<button class="chip" data-n="${n}">${n}</button>`).join('')}</div>
          <div class="mk-row"><span>여유 흙길</span>${[0, 1, 2, 3].map(n => `<button class="chip" data-sl="${n}">${n}</button>`).join('')}</div>
          <div class="mk-row"><button class="btn" data-k="undo">↶ 되돌리기</button><button class="btn ghost" data-k="clear">🧽 초기화</button></div>
          <div class="mk-row"><button class="btn" data-k="check">✅ 검증</button><button class="btn go" data-k="play">▶ 풀어 보기</button></div>
          <div class="mk-row"><button class="btn" data-k="save">💾 기기에 저장</button></div>
          <div class="mk-row"><button class="btn ghost" data-k="out">📤 코드 내보내기</button><button class="btn ghost" data-k="in">📥 코드 불러오기</button></div>
          <div class="mk-msg" id="mkMsg" role="status">도구를 고르고 칸을 눌러 판을 만들어요</div>
          <div class="mk-list" id="mkList"></div>
        </aside>
      </div></div>`;
    const $m = s => app.querySelector(s);
    function msg(t, ok) { const m = $m('#mkMsg'); m.innerHTML = t; m.className = 'mk-msg' + (ok === true ? ' ok' : ok === false ? ' no' : ''); }
    function render() {
      $m('#mkTools').innerHTML = MAKER.TOOLS.map(([k, ic, n]) => `<button class="pc ${tool === k && !aPick ? 'sel' : ''}" data-t="${k}"><span>${ic}</span><b>${n}</b></button>`).join('')
        + '<hr>' + MAKER.ANI.map(([k, n]) => { const x = A.find(y => y.k === k), st = x && x.f && x.t ? '✔' : x && x.f ? '집?' : '';
          return `<button class="pc ${aPick && aPick.k === k ? 'sel' : ''}" data-a="${k}"><span>${PZ.HOMES[MAKER.ANI.find(a => a[0] === k)[2]].ic}</span><b>${n}</b><i>${st}</i></button>`; }).join('')
        + `<p class="mk-hint">${aPick ? (aPick.step === 'f' ? `${aPick.n}의 <b>출발점</b>을 눌러요` : `${aPick.n}의 <b>집</b>을 눌러요`) : '동물을 고르면 출발점 → 집 순서로 놓아요(다시 고르면 옮겨요)'}</p>`;
      const cs = `repeat(${N}, 1fr)`; let h = '';
      for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) { const k = G[r][c], f = A.find(x => x.f && x.f[0] === c && x.f[1] === r), t = A.find(x => x.t && x.t[0] === c && x.t[1] === r);
        const ic = f ? `<b class="an">${(MAKER.ANI.find(a => a[0] === f.k) || [])[1]}</b>` : t ? `<b class="home">${PZ.HOMES[MAKER.ANI.find(a => a[0] === t.k)[2]].ic}<small>${MAKER.ANI.find(a => a[0] === t.k)[1]} 집</small></b>` : (MAKER.TOOLS.find(x => x[0] === k) || [])[1];
        h += `<button class="mc t${'.TRW='.indexOf(k)}" data-c="${c}" data-r="${r}" aria-label="${c + 1}열 ${r + 1}행">${k === '.' && !f && !t ? '' : ic}</button>`; }
      const b = $m("#mkBoard"); b.style.gridTemplateColumns = cs; b.style.gridTemplateRows = cs; b.innerHTML = h;
      app.querySelectorAll('[data-n]').forEach(x => x.classList.toggle('on', +x.dataset.n === N));
      app.querySelectorAll('[data-sl]').forEach(x => x.classList.toggle('on', +x.dataset.sl === slack));
      app.querySelector('[data-k="undo"]').disabled = !hist.length;
      $m('#mkList').innerHTML = d.myPuzzles.length ? `<b>💾 내 퍼즐 (${d.myPuzzles.length}/${MAKER.MAX})</b>` + d.myPuzzles.map((p, i) => `<div class="mk-it"><span>${p.n}</span><button class="chip" data-ld="${i}">열기</button><button class="chip" data-pl="${i}">▶</button><button class="chip" data-del="${i}">🗑</button></div>`).join('') : '<small>저장한 퍼즐이 아직 없어요</small>';
    }
    function setCell(c, r) {
      if (aPick) { if (G[r][c] !== '.') { msg('출발점과 집은 풀밭(🌱)에만 놓아요', false); return; }
        if (A.some(x => (x.f && x.f[0] === c && x.f[1] === r && x !== aPick.x) || (x.t && x.t[0] === c && x.t[1] === r && x !== aPick.x))) { msg('다른 동물이 이미 있는 칸이에요', false); return; }
        push(); let x = A.find(y => y.k === aPick.k); if (!x) { x = { k: aPick.k }; A.push(x); }
        if (aPick.step === 'f') { x.f = [c, r]; aPick.step = 't'; aPick.x = x; } else { if (x.f && x.f[0] === c && x.f[1] === r) { hist.pop(); msg('출발점과 다른 칸을 골라요', false); return; } x.t = [c, r]; aPick = null; }
        SFX.play('clank'); render(); return; }
      if (A.some(x => (x.f && x.f[0] === c && x.f[1] === r) || (x.t && x.t[0] === c && x.t[1] === r))) { if (tool !== '.') { msg('동물이 있는 칸은 풀밭이어야 해요 — 동물을 먼저 옮겨요', false); return; } }
      if (G[r][c] === tool) return; push(); G[r] = G[r].slice(0, c) + tool + G[r].slice(c + 1); SFX.play('pick'); render();
    }
    function check(quiet) {
      const R = MAKER.build(obj());
      if (!quiet) { if (R.ok) { const p = R.P.pieces; msg(`✅ 풀 수 있는 퍼즐이에요! 해답 조각 ${R.P.par}개 · ${Object.keys(p).map(t => `${PATHLIB.INFO[t][0]}${p[t]}`).join(' ')}`, true); SFX.play('beep'); } else { msg('❌ ' + R.why, false); SFX.play('warn'); } }
      return R;
    }
    sc.on(app, 'click', e => {
      const t = e.target.closest('button'); if (!t) return; const ds = t.dataset;
      if (ds.c != null) return setCell(+ds.c, +ds.r);
      SFX.play('click');
      if (ds.t != null) { tool = ds.t; aPick = null; render(); return; }
      if (ds.a) { const A0 = MAKER.ANI.find(a => a[0] === ds.a); aPick = { k: ds.a, n: A0[1], step: 'f' }; render(); return; }
      if (ds.n) { if (+ds.n !== N) { push(); const n = +ds.n; G = Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => (G[r] && G[r][c]) || '.').join('')); A.forEach(x => { if (x.f && (x.f[0] >= n || x.f[1] >= n)) x.f = null; if (x.t && (x.t[0] >= n || x.t[1] >= n)) x.t = null; }); A = A.filter(x => x.f || x.t); N = n; render(); } return; }
      if (ds.sl != null) { push(); slack = +ds.sl; render(); return; }
      if (ds.ld != null) { const p = d.myPuzzles[+ds.ld]; push(); N = p.g.length; G = p.g.slice(); slack = p.s || 0; name = p.n; $m('#mkName').value = name; A = p.a.map(([k, fc, fr, tc, tr]) => ({ k, f: fc == null ? null : [fc, fr], t: tc == null ? null : [tc, tr] })); render(); msg(`📂 '${p.n}'을(를) 열었어요`); return; }
      if (ds.pl != null) { const R = MAKER.build(d.myPuzzles[+ds.pl]); if (R.ok) Screens.go('path', { custom: R.P }); else msg('❌ ' + R.why, false); return; }
      if (ds.del != null) { const i = +ds.del, p = d.myPuzzles[i]; const o = overlay(`<h2>🗑 '${p.n}' 지울까요?</h2><p>지운 퍼즐은 되돌릴 수 없어요(코드로 내보내 두었다면 다시 불러올 수 있어요).</p><div class="row"><button class="btn" id="dY">지우기</button><button class="btn ghost" id="dN" data-focus>취소</button></div>`);
        o.querySelector('#dY').onclick = () => { d.myPuzzles.splice(i, 1); Store.save(); closeOverlay(); render(); msg('지웠어요'); }; o.querySelector('#dN').onclick = closeOverlay; return; }
      const k = ds.k;
      if (k === 'map') return Screens.go('map');
      if (k === 'undo') { const h = hist.pop(); if (h) { const o = JSON.parse(h); G = o.G; A = o.A; slack = o.slack; N = o.N; render(); } return; }
      if (k === 'clear') { push(); G = blank(N); A = []; aPick = null; render(); msg('판을 비웠어요(↶ 되돌리기 가능)'); return; }
      if (k === 'check') { check(); return; }
      if (k === 'play') { const R = check(true); if (!R.ok) { msg('❌ 아직 풀 수 없는 퍼즐이에요: ' + R.why, false); return; } Screens.go('path', { custom: R.P }); return; }
      if (k === 'save') { const R = check(true); if (!R.ok) { msg('❌ 풀 수 있는 퍼즐만 저장해요: ' + R.why, false); return; }
        const o = obj(), i = d.myPuzzles.findIndex(p => p.n === o.n); if (i < 0 && d.myPuzzles.length >= MAKER.MAX) { msg(`💾 최대 ${MAKER.MAX}개까지 저장해요 — 하나를 지우고 저장해요`, false); return; }
        if (i >= 0) d.myPuzzles[i] = o; else d.myPuzzles.push(o); const ok = Store.save(); render(); msg(ok === false ? '⚠️ 이 기기에 저장하지 못했어요. 📤 코드로 내보내 두세요' : `💾 '${o.n}' 저장했어요`, ok !== false); return; }
      if (k === 'out') { const R = check(true); if (!R.ok) { msg('❌ 풀 수 있는 퍼즐만 코드로 내보내요: ' + R.why, false); return; } const code = MAKER.enc(obj());
        const o = overlay(`<h2>📤 퍼즐 코드</h2><p>이 글자를 복사해 다른 기기의 '📥 코드 불러오기'에 붙여 넣어요.</p><textarea class="mk-code" readonly>${code}</textarea><div class="row"><button class="btn" id="cpY">복사하기</button><button class="btn ghost" id="cpN" data-focus>닫기</button></div>`);
        const ta = o.querySelector('textarea'); ta.select(); o.querySelector('#cpY').onclick = () => { ta.select(); try { (navigator.clipboard && navigator.clipboard.writeText(code)) || document.execCommand('copy'); toast('복사했어요'); } catch (e) { toast('글자를 길게 눌러 복사해요'); } }; o.querySelector('#cpN').onclick = closeOverlay; return; }
      if (k === 'in') { const o = overlay(`<h2>📥 퍼즐 코드 불러오기</h2><textarea class="mk-code" placeholder="DMZP1:..."></textarea><div class="row"><button class="btn" id="inY">불러오기</button><button class="btn ghost" id="inN">닫기</button></div>`);
        const ta = o.querySelector('textarea'); setTimeout(() => ta.focus(), 30); o.querySelector('#inN').onclick = closeOverlay;
        o.querySelector('#inY').onclick = () => { let p; try { p = MAKER.dec(ta.value); } catch (e) { toast('코드가 올바르지 않아요'); return; } const R = MAKER.build(p); if (!R.ok) { toast('❌ ' + R.why); return; }
          closeOverlay(); push(); N = p.g.length; G = p.g.slice(); slack = p.s || 0; name = String(p.n || ''); $m('#mkName').value = name; A = p.a.map(([k2, fc, fr, tc, tr]) => ({ k: k2, f: [fc, fr], t: [tc, tr] })); render(); msg(`📥 '${R.P.name}' 불러왔어요 — 검증 통과`, true); }; return; }
    });
    sc.on($m('#mkName'), 'input', e => { name = e.target.value.trim(); });
    render();
    window.__game = { id: 'maker', obj, build: () => MAKER.build(obj()), set: o => { N = o.g.length; G = o.g.slice(); A = o.a.map(([k, fc, fr, tc, tr]) => ({ k, f: [fc, fr], t: [tc, tr] })); slack = o.s || 0; name = o.n || ''; render(); }, setCell, pick: k => { const A0 = MAKER.ANI.find(a => a[0] === k); aPick = { k, n: A0[1], step: 'f' }; render(); }, tool: k => { tool = k; aPick = null; render(); } };
  },
  leave() { window.__game = null; }
});
