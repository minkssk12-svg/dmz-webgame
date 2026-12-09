/* 새 미션 공통 틀 (ALPHA 3) — 생명 구조대 · 숲을 지켜라 · 로봇 챌린지 · 생명의 길
   모든 미션이 같은 순서로 진행돼요: 준비 → 카운트다운 → 플레이 → 결과.
   · 한 판마다 roundId를 새로 받아요. 이전 판의 예약 작업은 실행되지 않아요.
   · 결과는 한 번만 확정하고 저장해요. 저장이 막혀도 결과 화면은 나와요.
   · 결과 창 버튼은 언제나 4개예요: 나만의 DMZ · 다시 도전 · 임무 지도 · 로봇 꾸미기 */
'use strict';
/* ALPHA 4 스테이지 보상(처음 클리어할 때 한 번만). 1 기본 복원 · 2 자연 장식 · 3 특별 색 · 4 미션 테마 스킨 · 5 전설 보상
   스킨 조건은 다섯 게임에 고르게 나눴어요(한 게임에 몰리지 않게). */
const STAGE_REWARDS = {
  river: { 1: { stickers: ['fish', 'frog'] }, 2: { stickers: ['mallard', 'dragonfly', 'a3-cattail'] }, 3: { color: '#e0b23a' }, 4: { skin: 'aqua-cleaner' }, 5: { skin: 'dark-neon', legend: '🏆 하천 수호자', stickers: ['kingfisher', 'mandarin'] } },
  rescue: { 1: { stickers: ['a3-deer-w0'] }, 2: { stickers: ['a3-goral-w0', 'a3-tree-a'] }, 3: { color: '#1bb5a6' }, 4: { skin: 'forest-rescue' }, 5: { skin: 'red-rescue', legend: '🏆 생명 지킴이', stickers: ['a3-hare'] } },
  fire: { 1: { stickers: ['a3-squirrel'] }, 2: { stickers: ['a3-owl', 'a3-pine'] }, 3: { color: '#ff6a4d' }, 4: { skin: 'safety-guardian' }, 5: { skin: 'eco-scientist', legend: '🏆 숲의 파수꾼', stickers: ['a3-woodpecker'] } },
  race: { 1: { stickers: ['a3-sign-paw'] }, 2: { stickers: ['a3-sign-deer', 'a3-flower-y'] }, 3: { color: '#b8c4cf' }, 4: { skin: 'night-ranger' }, 5: { color: '#7b5cff', legend: '🏆 그랑프리 챔피언', stickers: ['a3-bunting'] } },
  path: { 1: { stickers: ['a3-otter2'] }, 2: { stickers: ['a3-boar', 'a3-flower-p'] }, 3: { color: '#9be15d' }, 4: { skin: 'flower-guardian' }, 5: { color: '#ff3d7f', legend: '🏆 생태 설계사', stickers: ['a3-turtle'] } }
};
const STAGE_ART = { river: 'bg-river2', rescue: 'bg-rescue', fire: 'bg-forest-top', race: 'bg-race', path: 'bg-path-map' };
const HAS_ENDLESS = { river: 1, fire: 1, race: 1, path: 1, rescue: 1 };
let KIT_ROUND = 0;
const Kit = {
  /* ---------- 스테이지 ---------- */
  prog(id) { const d = Store.data; d.stages[id] = d.stages[id] || { cleared: [], best: {}, stars: {} }; return d.stages[id]; },
  cleared(id, n) { return this.prog(id).cleared.includes(n); },
  free() { return Store.data.settings.play === 'free'; },
  endlessOK() { return this.free() || Store.data.settings.endlessClass === true; },
  unlocked(id, n) { if (n === 'E') return HAS_ENDLESS[id] && this.endlessOK() && (Store.data.settings.stageAll || this.cleared(id, 1)); return n === 1 || Store.data.settings.stageAll || this.cleared(id, n - 1); },
  stage(id) { const v = (Store.data.settings.stage || {})[id]; const n = v === 'E' ? 'E' : +v || 1; return this.unlocked(id, n) ? n : 1; },
  setStage(id, n) { Store.data.settings.stage[id] = n; Store.save(); },
  cfg(id, n) { const c = GAME_CFG[id].stages[n]; return Object.assign({ stage: n }, c); },
  stageBar(id, cur, fmt) {
    const P = this.prog(id), list = [1, 2, 3, 4, 5].concat(HAS_ENDLESS[id] && this.endlessOK() ? ['E'] : []);
    return `<div class="stagebar">${list.map((n, i) => { const c = GAME_CFG[id].stages[n], open = this.unlocked(id, n), st = P.stars[n] || 0, b = n === 'E' ? (Store.data.endless[id] || null) : P.best[n];
      return `<button class="stg ${n === cur ? 'on' : ''} ${open ? '' : 'locked'} ${P.cleared.includes(n) ? 'clear' : ''} ${n === 'E' ? 'endless' : ''}" ${open ? `data-stg="${n}"` : `data-stglock="${n}"`} aria-label="STAGE ${n} ${c.n}${open ? '' : ' 잠김'}">
        <span class="stg-art" style="background-image:url(${Assets.url(STAGE_ART[id])});background-position:${n === 'E' ? 50 : (i * 25)}% ${n === 'E' ? 50 : 30 + i * 10}%"></span>
        <span class="stg-n">${n === 'E' ? '∞ 무한' : 'STAGE ' + n}</span><b>${c.n}</b>
        <span class="stg-d">${n === 'E' ? '기록 도전' : STAGE_NAMES[n] + ' ' + '●'.repeat(n) + '○'.repeat(5 - n)}</span>
        <span class="stg-s">${open ? (n === 'E' ? (b ? '최고 ' + fmt(b, n) : '도전!') : `${'★'.repeat(st)}<i>${'★'.repeat(3 - st)}</i>${P.cleared.includes(n) ? ' ✔' : ''}`) : '🔒 이전 스테이지 클리어'}</span>
        ${open && n !== 'E' && b ? `<span class="stg-b">최고 ${fmt(b, n)}</span>` : ''}</button>`; }).join('')}</div>`;
  },
  /* 스테이지 결과 저장: 진행도·최고 기록·별·처음 클리어 보상(한 번만) */
  commitStage(id, n, r) {
    const d = Store.data, P = this.prog(id), out = { first: false, isBest: false, got: [], prev: null };
    if (n === 'E') { const prev = d.endless[id]; out.prev = prev; if (!prev || r.score > prev.score) { d.endless[id] = Object.assign({ at: Date.now() }, r.record || { score: r.score }); out.isBest = true; } }
    else {
      const prev = P.best[n]; out.prev = prev || null;
      const better = r.timeBest ? (r.clear && (!prev || !prev.time || r.time < prev.time)) : (!prev || r.score > (prev.score || 0));
      if (better && (r.clear || !r.timeBest)) { P.best[n] = Object.assign({ at: Date.now() }, r.record || { score: r.score }); out.isBest = !!prev || r.clear; }
      if (r.clear) { P.stars[n] = Math.max(P.stars[n] || 0, r.stars || 1);
        if (!P.cleared.includes(n)) { P.cleared.push(n); out.first = true; out.got = this.grant(id, n); }
        d.done[id] = true; }
      d.restore[id] = Math.max(d.restore[id] || 0, r.clear ? 2 : r.partial ? 1 : 0);   // 한 번 되살린 자연은 다시 나빠지지 않아요
    }
    if (!r.noCount) d.stats.plays++;
    out.rp = Lab.award(id, n, r, out);   // ALPHA 5: 연구 포인트(아무것도 안 한 판은 0)
    out.got.forEach(g => { if (g.t === 'sticker' && STICKER_CODEX[g.k]) Codex.see('life', STICKER_CODEX[g.k], '나만의 DMZ 보상'); });
    try { Store.save(); } catch (e) { }
    Ach.scan();
    return out;
  },
  grant(id, n) {
    const d = Store.data, R = (STAGE_REWARDS[id] || {})[n] || {}, got = [];
    (R.stickers || []).forEach(k => { if (!d.rewards.includes(k)) { d.rewards.push(k); got.push({ t: 'sticker', k, n: Kit.stickerName(k) }); } });
    if (R.color && !d.colors.includes(R.color)) { d.colors.push(R.color); const c = SPECIAL_COLORS.find(x => x.id === R.color); got.push({ t: 'color', k: R.color, n: c ? c.n : '특별 색' }); }
    if (R.skin && !d.skins.includes(R.skin)) { d.skins.push(R.skin); got.push({ t: 'skin', k: R.skin, n: skinOf(R.skin).n }); }
    if (R.legend && !d.legends.includes(id)) { d.legends.push(id); got.push({ t: 'legend', k: id, n: R.legend }); }
    return got;
  },
  rewardHTML(got) {
    if (!got || !got.length) return '';
    return `<div class="unlock"><b>🎉 STAGE 첫 클리어 보상!</b><div>${got.map(g => g.t === 'sticker' ? `<span class="uk"><img src="${Assets.url(g.k)}" alt="">${g.n}</span>`
      : g.t === 'skin' ? `<span class="uk"><img src="${Assets.url('skin-' + g.k)}" alt="">${g.n}</span>` : g.t === 'color' ? `<span class="uk"><i class="uk-c" style="background:${g.k}"></i>특별 색 · ${g.n}</span>`
      : `<span class="uk legend"><i class="uk-l">🏆</i>${g.n}</span>`).join('')}</div></div>`;
  },
  allLegend() { return ['river', 'rescue', 'fire', 'race', 'path'].every(id => Kit.cleared(id, 5)); },
  setMode(id, m) { Store.data.settings.modes = Store.data.settings.modes || {}; Store.data.settings.modes[id] = m; Store.save(); },
  /* 화면 틀: 1600×900 캔버스 + HUD + 조이스틱/행동/부스터 */
  mount(app, sc, o) {
    app.innerHTML = `
      <div class="game kit-${o.id}">
        <div class="stagebox">
          <canvas id="gc" width="1600" height="900" aria-label="${o.title} 게임 화면"></canvas>
          <div class="hud">${o.hud}<div class="h-right2"><button class="iconbtn" data-k="pause" aria-label="잠깐 멈춤">⏸</button></div></div>
          <div class="center-msg" id="cMsg"></div>
        </div>
        <p class="rotate-tip">📱 태블릿을 가로로 돌리면 화면이 더 커져요</p>
        <div class="ctrl" ${o.noCtrl ? 'hidden' : ''}>
          <div class="joy" id="joy" aria-label="이동 조이스틱"><div class="knob"></div></div>
          <div class="btncol">
            ${o.boost === false ? '' : '<button class="boostbtn" id="boost" aria-label="부스터"><span>⚡</span><i></i></button>'}
            <button class="actbtn" id="act" aria-label="${o.act.label}"><span class="ai-ic">${o.act.ic}</span><b>${o.act.label}</b></button>
          </div>
        </div>
      </div>`;
    const G = { id: o.id, app, sc, cv: $('#gc', app), box: $('.stagebox', app), ctrl: $('.ctrl', app), msg: $('#cMsg', app) };
    G.g = G.cv.getContext('2d');
    G.fit = () => {
      const vw = innerWidth, vh = innerHeight, portrait = vh > vw * 1.05, box = G.box, ctrl = G.ctrl;
      let w = vw, h = w * 9 / 16; const maxH = portrait ? vh * 0.58 : vh; if (h > maxH) { h = maxH; w = h * 16 / 9; }
      box.style.width = w + 'px'; box.style.height = h + 'px'; box.style.left = (vw - w) / 2 + 'px'; box.style.top = (portrait ? Math.max(8, (vh * 0.62 - h) / 2) : (vh - h) / 2) + 'px';
      box.style.setProperty('--u', (w / 1600).toFixed(4)); app.classList.toggle('portrait', portrait);
      ctrl.style.setProperty('--js', clamp(portrait ? vw * 0.3 : h * 0.2, 108, 176) + 'px');
      if (portrait) { const t = parseFloat(box.style.top) + h + 12; ctrl.style.top = t + 'px'; ctrl.style.bottom = 'auto'; ctrl.style.height = (vh - t - 12) + 'px'; }
      else { ctrl.style.top = 'auto'; ctrl.style.bottom = Math.max(8, (vh - h) / 2 + 6) + 'px'; ctrl.style.height = 'auto'; }
      ctrl.style.left = portrait ? '0px' : (vw - w) / 2 + 'px'; ctrl.style.width = portrait ? vw + 'px' : w + 'px';
    };
    const fit0 = G.fit; G.fit = () => { fit0(); ctrlPrefs(G.ctrl); };
    sc.on(window, 'resize', G.fit); G.fit();
    if (!o.noCtrl) { Input.bindJoystick($('#joy', app), sc); Input.bindButton($('#act', app), sc, 'act'); if (o.boost !== false) Input.bindButton($('#boost', app), sc, 'boost'); }
    G.round = { id: 0 };
    G.newRound = () => { G.round = { id: ++KIT_ROUND, fin: false, shown: false }; closeOverlay(); G.msg.innerHTML = ''; Music.stop(); Round.begin(); return G.round; };
    G.later = (fn, ms) => { const id = G.round.id; sc.timeout(() => { if (G.round.id === id) fn(); }, ms); };
    return G;
  },
  /* 화면 가운데 짧은 알림(한 번에 하나) */
  banner(G, t, ms = 2000, cls = '') { G.msg.querySelectorAll('.banner').forEach(x => x.remove()); const d = document.createElement('div'); d.className = 'banner ' + cls; d.innerHTML = t; G.msg.appendChild(d); G.later(() => d.remove(), ms); },
  bigLab(G, t, cls = '') { const d = document.createElement('div'); d.className = 'combo-lab ' + cls; d.textContent = t; G.msg.appendChild(d); G.later(() => d.remove(), 1100); },
  /* 준비 카드: 목표 한 문장 + 조작 + 모드 + 시작 */
  ready(G, o) {
    const robot = Store.data.robot;
    overlay(`<div class="ready-card kit-ready">
      ${o.art ? `<div class="kr-art" style="background-image:url(${Assets.url(o.art)})"></div>` : ''}
      <div class="rc-top"><canvas width="460" height="460" class="rc-robot"></canvas><div><h2>${o.ic} ${o.title}</h2><p class="goal-line">${o.goal}</p>${o.sub ? `<p class="goal-line sub">${o.sub}</p>` : ''}</div></div>
      <div class="howto ${Store.data.seen[o.id] ? 'mini' : ''}">${o.howto.map(([ic, t]) => `<div><span class="mini-act">${ic}</span><small>${t}</small></div>`).join('')}</div>
      ${o.extra || ''}
      ${Kit.stageBar(o.id, Kit.stage(o.id), o.bestFmt || (b => (b.score || 0).toLocaleString() + '점'))}
      <div class="btns"><button class="btn" data-k="map">지도로</button><button class="btn primary huge" data-k="start" data-focus>▶ 시작!</button></div></div>`, 'wide');
    RobotArt.draw($('.rc-robot').getContext('2d'), robot);
  },
  countdown(G, onGo) {
    closeOverlay(); let n = Kit.cdN(G); const m = G.msg; if (G.id) Store.data.seen[G.id] = 1;
    const tick = () => { if (n > 0) { m.innerHTML = `<span class="cd">${n}</span>`; SFX.play('count'); n--; G.later(tick, 650); }
      else { m.innerHTML = '<span class="cd go">GO!</span>'; SFX.play('go'); onGo(); G.later(() => { const f = m.querySelector('.cd.go'); if (f) f.remove(); }, 600); } };
    tick();
  },
  pause(G, onResume, onAgain) {
    Input.reset(); Music.pause();
    overlay(`<h2>⏸ 잠깐 멈춤</h2><div class="btns col"><button class="btn primary huge" data-k="resume" data-focus>▶ 계속하기</button><button class="btn" data-k="again">↺ 처음부터</button><button class="btn ghost" data-k="map">🗺️ 지도로</button></div>`, 'small');
  },

  /* 결과 창 */
  result(G, o) {
    const C = o.C, robot = Store.data.robot, NAMES = Kit.stickerName;
    const head = o.clear ? `<h1 class="res-clear">MISSION CLEAR!</h1><div class="stars">${'★'.repeat(o.stars)}<i>${'★'.repeat(3 - o.stars)}</i></div>`
      : `<h1 class="res-up">${o.failTitle || 'TIME UP'}</h1><p class="res-sub">${o.failText || ''}</p>`;
    overlay(`<div class="result2">
      <div class="r-head"><canvas width="460" height="460" class="r-robot ${o.clear ? 'jump' : ''}"></canvas><div>${head}<p class="r-mode">${o.stage === 'E' ? '∞ 무한 도전' : 'STAGE ' + o.stage + ' · ' + GAME_CFG[o.id].stages[o.stage].n} · ${o.goalText}</p>${o.isBest ? '<p class="newrec">🎉 NEW 최고 기록!</p>' : ''}</div></div>
      <div class="res-grid">${o.stats.map(([ic, v, l]) => `<div><span>${ic}</span><b>${v}</b><small>${l}</small></div>`).join('')}</div>
      ${Kit.rewardHTML(C.got)}
      ${Round.html()}
      ${o.extraHTML || ''}
      <div class="btns r-btns">
        ${Kit.nextOf(o.id, o.stage, o.clear) ? `<button class="btn primary huge" data-k="next" data-focus>▶ STAGE ${Kit.nextOf(o.id, o.stage, o.clear)} 도전</button>` : ''}
        <button class="btn ${o.clear ? '' : 'primary huge'}" data-k="again" ${o.clear && Kit.nextOf(o.id, o.stage, o.clear) ? '' : 'data-focus'}>↺ 바로 다시</button>
        <button class="btn ${o.clear && !Kit.nextOf(o.id, o.stage, o.clear) ? 'primary' : ''}" data-k="restore">🌱 나만의 DMZ</button>
        <button class="btn" data-k="stages">🎯 스테이지 선택</button>
        <button class="btn" data-k="map">🗺️ 임무 지도</button>
      </div></div>`, 'wide result-dlg');
    RobotArt.draw($('.r-robot').getContext('2d'), robot);
  },
  cdN(G) { const q = Store.data.settings.quickCount && G.retry; G.retry = false; return q ? 1 : 3; },
  nextOf(id, n, clear) { if (n === 'E' || n >= 5 || !clear) return 0; return Kit.unlocked(id, n + 1) ? n + 1 : 0; },
  stickerName(k) { return (typeof STICKERS !== 'undefined' && STICKERS[k] && STICKERS[k].n) || k; },
  quick(h) { setTimeout(() => { if ($('.ready-card [data-k=start]')) h.start(); }, 0); },
  /* 공통 버튼 처리(결과·멈춤·준비 카드) */
  wire(G, h) {
    const onClick = e => {
      const t = e.target.closest('[data-k],[data-stg],[data-stglock],[data-r],[data-pc],[data-rmode],[data-rmove],[data-pt]'); if (!t) return;
      if (t.dataset.stglock) { SFX.play('miss'); toast(`🔒 STAGE ${+t.dataset.stglock - 1}을(를) 클리어하면 열려요`, 2200); return; }
      if (t.dataset.stg) { Kit.setStage(h.id, t.dataset.stg === 'E' ? 'E' : +t.dataset.stg); SFX.play('click'); h.again(); return; }
      const k = t.dataset.k; if (h.custom && h.custom(k, t) === true) return; if (!k) return; SFX.play('click');
      if (k === 'start') h.start();
      if (k === 'map') Screens.go('map');
      if (k === 'garage') Screens.go('garage', { tab: Store.data.robot && Store.data.robot.mode === 'skin' ? 'skin' : undefined });
      if (k === 'restore') Screens.go('restore', { from: h.id });
      if (k === 'again') { G.retry = true; h.again(); if (G.round) Kit.quick(h); }
      if (k === 'stages') h.again();   // 준비 창(스테이지 고르기)으로   // 실패해도 버튼 한 번에 바로 카운트다운
      if (k === 'next') { const nx = Kit.nextOf(h.id, h.stageNow(), true); if (nx) { Kit.setStage(h.id, nx); h.again(); Kit.quick(h); } }
      if (k === 'pause') h.pause();
      if (k === 'resume') h.resume();
    };
    G.sc.on(G.app, 'click', onClick); G.sc.on($('#overlay'), 'click', onClick);
    G.sc.on(window, 'keydown', e => { if (e.code === 'Escape' || e.code === 'KeyP') h.escape && h.escape();
      if ((e.code === 'Enter' || e.code === 'Space') && !e.repeat) { const st = document.querySelector('.ready-card [data-k=start]'); if (st) { e.preventDefault(); st.click(); } } });   // 키보드: Enter·Space로 시작
    G.sc.on(document, 'visibilitychange', () => { if (document.hidden) h.hidden && h.hidden(); });
  },
  /* 내 로봇 그리기(스킨·자유 조립 모두 RobotArt 한 곳에서). y = 발 위치 */
  drawRobot(g, robot, x, y, size, o = {}) {
    const img = RobotArt.canvas(robot, { frame: o.frame || 0 });
    g.save(); g.translate(x, y + (o.bob || 0)); if (o.rot) g.rotate(o.rot); g.scale(o.face || 1, 1); if (o.alpha != null) g.globalAlpha = o.alpha;
    g.drawImage(img, -size / 2, -size + size * 0.013, size, size); g.restore();
  },
  /* 작은 그림 그리기(가운데·바닥 기준) */
  sprite(g, key, x, y, h, o = {}) {
    const im = IMG[key]; if (!im || !im.naturalWidth) return false; const w = h * im.naturalWidth / im.naturalHeight;
    g.save(); g.translate(x, y); if (o.rot) g.rotate(o.rot); if (o.flip) g.scale(-1, 1); if (o.alpha != null) g.globalAlpha = o.alpha;
    g.drawImage(im, -w / 2, o.center ? -h / 2 : -h, w, h); g.restore(); return true;
  },
  /* 원과 축이 정렬된 상자 충돌: 로봇이 바위·나무에 끼지 않게 밀어내요 */
  pushOut(p, r, obs) {
    obs.forEach(o => { if (o.r) { const dx = p.x - o.x, dy = p.y - o.y, d = Math.hypot(dx, dy) || 1, m = r + o.r; if (d < m) { p.x = o.x + dx / d * m; p.y = o.y + dy / d * m; } }
      else { const cx = clamp(p.x, o.x0, o.x1), cy = clamp(p.y, o.y0, o.y1), dx = p.x - cx, dy = p.y - cy, d = Math.hypot(dx, dy); if (d < r) { if (d > 0.01) { p.x = cx + dx / d * r; p.y = cy + dy / d * r; } else p.y = o.y1 + r; } } });
  },
  stars3(c, a, b) { return !c ? 0 : 1 + (a ? 1 : 0) + (a && b ? 1 : 0); }
};
