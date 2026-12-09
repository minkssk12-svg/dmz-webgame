/* 나만의 DMZ (ALPHA 3) — 다섯 미션의 결과가 한 풍경에 모여요.
   · 아직 되살리지 못한 곳은 빛바랜 색, 미션으로 되살린 곳은 제 색으로 피어나요(조금 회복 = 반쯤).
   · 한 번 되살린 곳은 다른 미션에 실패해도 그대로예요(가장 좋았던 상태만 저장).
   · 받은 동물·장식 스티커를 알맞은 자리에 놓아요. 다섯 미션을 모두 마치면 특별 엔딩이 열려요. */
'use strict';
const RS_W = 1600, RS_H = 920;
const RS_AREAS = [   // 복원 후 그림(1600×920)에서 미션별로 되살아나는 곳
  { id: 'river', n: '맑은 하천', ic: '💧', spots: [{ x: 1120, y: 800, rx: 430, ry: 175 }, { x: 1320, y: 690, rx: 230, ry: 80 }] },
  { id: 'rescue', n: '동물 쉼터', ic: '🐾', spots: [{ x: 260, y: 790, rx: 330, ry: 190 }] },
  { id: 'fire', n: '푸른 숲', ic: '🌲', spots: [{ x: 800, y: 560, rx: 900, ry: 120 }, { x: 230, y: 470, rx: 260, ry: 170 }] },
  { id: 'race', n: '자연 관찰 공간', ic: '🏁', spots: [{ x: 1500, y: 720, rx: 180, ry: 210 }] },
  { id: 'path', n: '생태 통로', ic: '🌉', spots: [{ x: 690, y: 700, rx: 300, ry: 120 }] }
];
const RS_ZONES = {   // 스티커가 살기 좋은 곳
  water: [{ x: 880, y: 770, rx: 230, ry: 70 }, { x: 1150, y: 635, rx: 170, ry: 45 }, { x: 1300, y: 545, rx: 120, ry: 30 }],
  edge: [{ x: 870, y: 640, rx: 80, ry: 26 }, { x: 1140, y: 598, rx: 70, ry: 20 }, { x: 1090, y: 712, rx: 60, ry: 22 }, { x: 640, y: 720, rx: 60, ry: 22 }],
  perch: [{ x: 140, y: 640, rx: 110, ry: 40 }, { x: 870, y: 640, rx: 80, ry: 26 }, { x: 300, y: 700, rx: 70, ry: 30 }],
  air: [{ x: 950, y: 470, rx: 330, ry: 70 }, { x: 500, y: 520, rx: 230, ry: 60 }],
  meadow: [{ x: 300, y: 810, rx: 220, ry: 60 }, { x: 560, y: 710, rx: 150, ry: 40 }, { x: 720, y: 690, rx: 120, ry: 35 }],
  tree: [{ x: 250, y: 560, rx: 130, ry: 50 }, { x: 700, y: 610, rx: 120, ry: 40 }, { x: 1480, y: 620, rx: 90, ry: 60 }],
  deco: [{ x: 700, y: 770, rx: 120, ry: 40 }, { x: 1460, y: 830, rx: 110, ry: 50 }, { x: 520, y: 640, rx: 90, ry: 30 }]
};
const STICKERS = {
  fish: { n: '물고기', zone: 'water', w: 110, m: 'river' }, mallard: { n: '청둥오리', zone: 'water', w: 120, m: 'river' }, frog: { n: '개구리', zone: 'edge', w: 90, m: 'river' },
  kingfisher: { n: '물총새', zone: 'perch', w: 90, m: 'river' }, dragonfly: { n: '잠자리', zone: 'air', w: 100, m: 'river' }, mandarin: { n: '원앙', zone: 'water', w: 120, m: 'river' },
  'a3-deer-w0': { n: '고라니', zone: 'meadow', w: 120, m: 'rescue' }, 'a3-goral-w0': { n: '산양', zone: 'meadow', w: 120, m: 'rescue' }, 'a3-hare': { n: '멧토끼', zone: 'meadow', w: 80, m: 'rescue' },
  'a3-squirrel': { n: '다람쥐', zone: 'tree', w: 80, m: 'fire' }, 'a3-owl': { n: '부엉이', zone: 'tree', w: 90, m: 'fire' }, 'a3-woodpecker': { n: '딱따구리', zone: 'tree', w: 90, m: 'fire' },
  'a3-sign-paw': { n: '발자국 안내판', zone: 'deco', w: 90, m: 'race' }, 'a3-sign-deer': { n: '고라니 안내판', zone: 'deco', w: 90, m: 'race' }, 'a3-bunting': { n: '깃발 장식', zone: 'deco', w: 130, m: 'race' },
  'a3-otter2': { n: '수달', zone: 'edge', w: 100, m: 'path' }, 'a3-boar': { n: '멧돼지', zone: 'meadow', w: 110, m: 'path' }, 'a3-turtle': { n: '남생이', zone: 'edge', w: 90, m: 'path' },
  /* ALPHA 4 스테이지 보상 장식 */
  'a3-cattail': { n: '부들', zone: 'edge', w: 80, m: 'river' }, 'a3-tree-a': { n: '어린 나무', zone: 'meadow', w: 120, m: 'rescue' }, 'a3-pine': { n: '소나무', zone: 'tree', w: 110, m: 'fire' },
  'a3-flower-y': { n: '노란 꽃', zone: 'deco', w: 70, m: 'race' }, 'a3-flower-p': { n: '분홍 꽃', zone: 'deco', w: 70, m: 'path' }
};
const THINK = ['내가 로봇으로 지킨 생명은 무엇인가요?', '게임에서처럼 실제 자연을 지키려면 무엇을 할 수 있을까요?', '사람의 길과 동물의 길을 함께 생각하면 무엇이 좋아질까요?', '로봇이 할 일과 사람이 할 일은 어떻게 나누면 좋을까요?', '평화로운 자연을 지키기 위해 우리가 함께 할 수 있는 일은 무엇일까요?'];
/* ALPHA 5 복원 단계: 다섯 게임에서 깬 스테이지 수(0~25)로 정해요. 한 번 오른 단계는 내려가지 않아요(d.restore.lv). */
const RS_LV = [[0, '메마른 땅'], [1, '복원 시작'], [5, '생명이 돌아오는 땅'], [10, '이어지는 숲과 물'], [18, '함께 사는 DMZ'], [25, '평화와 생명의 땅']];
function rsLevel() { const d = Store.data; let n = 0; ['river', 'rescue', 'fire', 'race', 'path'].forEach(g => { n += ((d.stages[g] || {}).cleared || []).length; });
  let lv = 0; RS_LV.forEach(([m], i) => { if (n >= m) lv = i; }); d.restore.lv = Math.max(d.restore.lv | 0, lv); return { lv: d.restore.lv, n, next: RS_LV[d.restore.lv + 1] }; }
const rsMask = st => RS_AREAS.flatMap(a => (st[a.id] || 0) > 0 ? a.spots.map(s => `radial-gradient(ellipse ${s.rx / RS_W * 100}% ${s.ry / RS_H * 100}% at ${s.x / RS_W * 100}% ${s.y / RS_H * 100}%, rgba(0,0,0,${st[a.id] === 2 ? 1 : 0.55}) 55%, transparent 100%)`) : []).join(',') || 'linear-gradient(transparent,transparent)';
Screens.add('restore', {
  enter(app, sc, params) {
    const d = Store.data; if (typeof d.restore.seen !== 'object' || !d.restore.seen) d.restore.seen = { river: typeof d.restore.seen === 'number' ? d.restore.seen : 0 };
    const st = {}; RS_AREAS.forEach(a => { st[a.id] = d.restore[a.id] || 0; });
    const fresh = RS_AREAS.filter(a => st[a.id] > (d.restore.seen[a.id] || 0));   // 새로 되살린 곳만 피어나는 연출
    const allDone = RS_AREAS.every(a => d.done[a.id]), any = RS_AREAS.some(a => st[a.id] > 0);
    const back = params.from && Screens.list[params.from] ? params.from : null;
    const lvSeen = d.restore.lvSeen | 0, LV = rsLevel(); Store.save();
    app.innerHTML = `
      <div class="bgimg blur" style="background-image:url(${Assets.url('bg-after')})"></div>
      <header class="topbar">
        <button class="iconbtn" data-k="map" aria-label="지도로">◀</button>
        <div class="tb-title">🌱 나만의 DMZ</div>
        <div class="tb-right"><span class="rs-lv">🌱 ${LV.lv} 단계 · <b>${RS_LV[LV.lv][1]}</b>${LV.next ? `<i style="--p:${Math.min(1, LV.n / LV.next[0])}"></i><small>다음: 스테이지 ${LV.next[0]}개 (지금 ${LV.n})</small>` : ' ✔'}</span><span class="rs-state">되살린 곳 ${RS_AREAS.filter(a => st[a.id]).length} / 5</span></div>
      </header>
      <div class="rs-box">
        <div class="rs-scene">
          <img class="rs-gray" src="${Assets.url('bg-after')}" alt="아직 메마른 DMZ">
          <img class="rs-color" src="${Assets.url('bg-after')}" alt="되살아난 DMZ">
          <div class="rs-labels">${RS_AREAS.map(a => { const s = a.spots[0]; return `<span class="rs-lab ${st[a.id] ? 'on' : ''}" style="left:${s.x / RS_W * 100}%;top:${(s.y - s.ry * 0.6) / RS_H * 100}%">${a.ic} ${a.n}${st[a.id] === 2 ? ' ✔' : st[a.id] === 1 ? ' (조금)' : ''}</span>`; }).join('')}</div>
          <canvas class="rs-anim" width="800" height="460" aria-hidden="true"></canvas><div class="zones"></div><div class="placed"></div><canvas class="rs-robot" width="460" height="460" aria-label="내 로봇"></canvas><div class="rs-msg"></div>
        </div>
      </div>
      <footer class="rs-foot">
        <div class="stk-tray"></div>
        <div class="think">💬 <b>생각해 봐요</b> ${THINK[(d.rewards.length + RS_AREAS.filter(a => st[a.id]).length) % THINK.length]}</div>
        <div class="rs-btns">
          <button class="btn ${back ? 'primary' : ''}" data-k="again">${back ? '↺ 다시 도전' : '🗑️ 하천 대청소'}</button>
          <button class="btn ${back ? '' : 'primary'}" data-k="map">🗺️ 임무 지도</button>
          <button class="btn" data-k="garage">🤖 로봇 꾸미기</button>
          <button class="btn ${allDone ? 'primary' : ''}" data-k="finish">🏁 활동 마무리</button>
        </div>
      </footer>`;
    const scene = $('.rs-scene', app), zonesEl = $('.zones', app), placedEl = $('.placed', app), color = $('.rs-color', app);
    const fit = () => { const b = $('.rs-box', app).getBoundingClientRect(); let w = b.width, h = w * RS_H / RS_W; if (h > b.height) { h = b.height; w = h * RS_W / RS_H; } scene.style.width = w + 'px'; scene.style.height = h + 'px'; };
    sc.on(window, 'resize', fit); fit();
    const gray = $('.rs-gray', app);
    const setMask = s => { const m = rsMask(s); color.style.webkitMaskImage = m; color.style.maskImage = m;
      const f = RS_AREAS.reduce((a, x) => a + (s[x.id] || 0) / 2, 0) / RS_AREAS.length;   // 되살린 만큼 나머지 풍경(하늘·산)도 함께 밝아져요 → 다섯 곳 모두면 제 색
      gray.style.filter = `grayscale(${(0.85 * (1 - f)).toFixed(2)}) sepia(${(0.35 * (1 - f)).toFixed(2)}) brightness(${(0.82 + 0.18 * f).toFixed(2)})`; };
    const shown = {}; RS_AREAS.forEach(a => { shown[a.id] = fresh.includes(a) ? (d.restore.seen[a.id] || 0) : st[a.id]; }); setMask(shown);
    if (!any) $('.rs-msg', app).innerHTML = '<div class="rs-note">아직 메마른 땅이에요.<br><b>임무 지도</b>에서 미션을 골라 자연을 되살려요!</div>';
    if (fresh.length) {   // 새로 되살린 곳이 차례로 피어나요
      fresh.forEach((a, i) => sc.timeout(() => { shown[a.id] = st[a.id]; setMask(shown); color.classList.remove('bloom'); void color.offsetWidth; color.classList.add('bloom'); SFX.play('bloom');
        $('.rs-msg', app).innerHTML = `<div class="rs-big">${a.ic} ${a.n}${(a.n.charCodeAt(a.n.length - 1) - 0xac00) % 28 ? '이' : '가'} ${st[a.id] === 2 ? '되살아났어요!' : '조금 되살아났어요!'}</div>`; $$('.rs-lab', app)[RS_AREAS.indexOf(a)].classList.add('on'); }, 500 + i * 1800));
      sc.timeout(() => { const m = $('.rs-big', app); m && m.classList.add('out'); }, 500 + fresh.length * 1800 + 900);
      fresh.forEach(a => { d.restore.seen[a.id] = st[a.id]; }); Store.save();
    }
    /* ----- 스티커 ----- */
    let sel = null;
    const placedOf = id => d.restore.stickers.find(s => s.id === id);
    function renderPlaced() {
      placedEl.innerHTML = d.restore.stickers.map(s => { const sk = STICKERS[s.id]; if (!sk) return '';
        return `<img class="stk on-scene ${s.id}" data-id="${s.id}" src="${Assets.url(s.id)}" alt="${sk.n}" style="left:${s.x}%;top:${s.y}%;width:${sk.w / RS_W * 100}%">`; }).join('');
    }
    function renderTray() {
      const have = d.rewards.filter(k => STICKERS[k]);
      $('.stk-tray', app).innerHTML = have.length ? `<b>🎁 내 친구·장식</b>${have.map(k => `<button class="stk-b ${placedOf(k) ? 'used' : ''} ${sel === k ? 'sel' : ''}" data-stk="${k}"><img src="${Assets.url(k)}" alt=""><small>${STICKERS[k].n}</small></button>`).join('')}`
        : '<b>🎁 미션을 하면 동물 친구와 장식이 생겨요</b>';
    }
    function showZones(k) {
      zonesEl.innerHTML = k ? RS_ZONES[STICKERS[k].zone].map(z => `<i class="zone" style="left:${(z.x - z.rx) / RS_W * 100}%;top:${(z.y - z.ry) / RS_H * 100}%;width:${z.rx * 2 / RS_W * 100}%;height:${z.ry * 2 / RS_H * 100}%"></i>`).join('') : '';
      scene.classList.toggle('placing', !!k);
    }
    function place(k, px, py) {   // 좋은 자리 밖이면 가장 가까운 좋은 자리로 살짝 옮겨요
      const zs = RS_ZONES[STICKERS[k].zone]; let best = null, bd = 1e9;
      zs.forEach(z => { const dx = (px - z.x) / z.rx, dy = (py - z.y) / z.ry, r = Math.hypot(dx, dy);
        const q = r <= 0.85 ? { x: px, y: py } : { x: z.x + dx / r * z.rx * 0.8, y: z.y + dy / r * z.ry * 0.8 }; const dist = Math.hypot(q.x - px, q.y - py); if (dist < bd) { bd = dist; best = q; } });
      const s = placedOf(k), rec = { id: k, x: best.x / RS_W * 100, y: best.y / RS_H * 100 };
      if (s) Object.assign(s, rec); else d.restore.stickers.push(rec); Store.save();
      sel = null; showZones(null); renderPlaced(); renderTray(); SFX.play(bd > 1 ? 'pick' : 'bloom'); const nt = $('.rs-note.sm', app); if (nt) nt.remove();
      const el = placedEl.querySelector(`[data-id="${k}"]`); if (el) el.classList.add('pop');
    }
    sc.on(app, 'click', e => {
      const b = e.target.closest('[data-stk]');
      if (b) { sel = sel === b.dataset.stk ? null : b.dataset.stk; SFX.play('click'); renderTray(); showZones(sel); return; }
      const ps = e.target.closest('.stk.on-scene'); if (ps && !sel) { sel = ps.dataset.id; SFX.play('click'); renderTray(); showZones(sel); return; }
      if (sel && e.target.closest('.rs-scene')) { const r = scene.getBoundingClientRect(); place(sel, (e.clientX - r.left) / r.width * RS_W, (e.clientY - r.top) / r.height * RS_H); return; }
      const t = e.target.closest('[data-k]'); if (!t) return; SFX.play('click');
      if (t.dataset.k === 'map') Screens.go('map');
      if (t.dataset.k === 'again') Screens.go(back || 'river');
      if (t.dataset.k === 'garage') Screens.go('garage', { tab: d.robot && d.robot.mode === 'skin' ? 'skin' : undefined });
      if (t.dataset.k === 'finish') finishDay();
    });
    /* 활동 마무리 · 특별 엔딩 */
    function finishDay() {
      const doneList = RS_AREAS.filter(a => d.done[a.id]), animals = d.restore.stickers.length;
      if (doneList.length === RS_AREAS.length) return ending();
      overlay(`<div class="finish-card">${doneList.length ? `<h1 class="res-clear">MISSION COMPLETE!</h1><p class="goal-line">${doneList.map(a => a.ic + ' ' + a.n).join(' · ')}을(를) 되살렸어요!</p>` : '<h1 class="res-up" style="color:#2f8f4e;-webkit-text-stroke:0">오늘 활동 끝!</h1><p class="goal-line">DMZ의 생명을 지키려고 끝까지 애썼어요!</p>'}
        <canvas width="460" height="460" class="fc-robot"></canvas>
        <div class="res-grid three"><div><span>🗺️</span><b>${doneList.length} / 5</b><small>완료한 미션</small></div><div><span>🐾</span><b>${animals}개</b><small>놓은 친구·장식</small></div><div><span>🤖</span><b>${esc((d.robot || {}).name || '')}</b><small>내 로봇</small></div></div>
        <p class="think2">💬 ${THINK[0]}</p>
        <div class="btns"><button class="btn" onclick="closeOverlay()">계속 둘러보기</button><button class="btn primary huge" id="toTitle">🏠 처음 화면</button></div></div>`, 'small');
      if (d.robot) RobotArt.draw($('.fc-robot').getContext('2d'), d.robot);
      $('#toTitle').onclick = () => Screens.go('title'); SFX.play(doneList.length ? 'clear' : 'bloom');
    }
    function ending() {
      d.restore.ending = true; Store.save();
      overlay(`<div class="ending" style="background-image:url(${Assets.url('bg-title')})">
        <div class="end-in"><h1>🌏 DMZ가 다시 살아났어요!</h1><p>하천은 맑아지고, 숲과 동물의 길이 이어졌어요.<br>로봇은 찾고 알리고, 사람은 돌보고 지켰어요.</p>
        <canvas width="460" height="460" class="end-robot"></canvas>
        <div class="end-row">${RS_AREAS.map(a => `<span>${a.ic} ${a.n} ✔</span>`).join('')}</div>
        <p class="think2">💬 ${THINK[4]}</p>
        <div class="btns"><button class="btn" onclick="closeOverlay()">풍경 더 보기</button><button class="btn primary huge" id="toTitle">🏠 처음 화면</button></div></div></div>`, 'wide ending-dlg');
      if (d.robot) RobotArt.draw($('.end-robot').getContext('2d'), d.robot);
      $('#toTitle').onclick = () => Screens.go('title'); SFX.play('clear');
    }
    if (d.robot) RobotArt.draw($('.rs-robot', app).getContext('2d'), d.robot);
    renderPlaced(); renderTray();
    /* 가벼운 움직임: 되살린 곳에만 물고기·잠자리·동물·흔들리는 풀(복원 단계가 오를수록 조금씩 늘어요) · 저사양 모드면 아주 적게 · 30fps */
    const ac = $('.rs-anim', app), ag = ac.getContext('2d'), low = Store.data.settings.lowSpec, K = low ? 0.35 : 1, Lv = LV.lv;
    const mk = (n, f) => Array.from({ length: Math.round(n * K) }, (_, i) => f(i));
    const fish = st.river ? mk(2 + Lv, i => ({ x: rand(600, 1400), y: rand(740, 860), v: rand(30, 70) * (i % 2 ? 1 : -1), p: rand(0, 6) })) : [];
    const flies = st.river || st.path ? mk(1 + Math.ceil(Lv / 2), () => ({ x: rand(300, 1300), y: rand(400, 560), p: rand(0, 6), v: rand(0.3, 0.7) })) : [];
    const walkers = (st.rescue || st.path) && Lv >= 2 ? mk(Lv >= 4 ? 2 : 1, i => ({ k: i ? 'a3-goral-w' : 'a3-deer-w', fr: i ? 6 : 5, x: rand(150, 600), y: 790 + i * 30, v: 45 * (i ? -1 : 1) })) : [];
    const grass = mk(st.fire || st.rescue ? 10 + Lv * 3 : 0, () => ({ x: rand(60, 1540), y: rand(650, 900), h: rand(18, 34), p: rand(0, 6) }));
    let accT = 0;
    sc.loop(dt => { accT += dt; if (accT < 1 / 30) return; const t = now(); accT = 0; ag.setTransform(0.5, 0, 0, 0.5, 0, 0); ag.clearRect(0, 0, 1600, 920);
      grass.forEach(g0 => { const sw = Math.sin(t * 2 + g0.p) * 6; ag.strokeStyle = 'rgba(80,170,70,.75)'; ag.lineWidth = 4; ag.beginPath(); ag.moveTo(g0.x, g0.y); ag.quadraticCurveTo(g0.x + sw * 0.4, g0.y - g0.h * 0.6, g0.x + sw, g0.y - g0.h); ag.stroke(); });
      fish.forEach(f => { f.x += f.v * 1 / 30; if (f.x < 560 || f.x > 1500) f.v *= -1; const y = f.y + Math.sin(t * 2 + f.p) * 5; ag.save(); ag.translate(f.x, y); ag.scale(f.v > 0 ? 1 : -1, 1); ag.fillStyle = 'rgba(255,170,80,.85)'; ag.beginPath(); ag.ellipse(0, 0, 16, 7, 0, 0, 6.28); ag.fill(); ag.beginPath(); ag.moveTo(-14, 0); ag.lineTo(-24, -7); ag.lineTo(-24, 7); ag.fill(); ag.restore(); });
      flies.forEach(f => { const x = f.x + Math.sin(t * f.v + f.p) * 160, y = f.y + Math.sin(t * f.v * 2.3 + f.p) * 40; if (IMG.dragonfly) ag.drawImage(IMG.dragonfly, x - 26, y - 20, 52, 40); });
      walkers.forEach(w => { w.x += w.v / 30; if (w.x < 120 || w.x > 640) w.v *= -1; const im = IMG[w.k + (Math.floor(t * 8) % w.fr)]; if (im) { ag.save(); ag.translate(w.x, w.y); if (w.v < 0) ag.scale(-1, 1); const h = 90, wd = h * im.width / im.height; ag.drawImage(im, -wd / 2, -h, wd, h); ag.restore(); } });
    });
    $('.rs-robot', app).classList.add('walk');
    if (LV.lv > lvSeen && LV.lv > 0) { d.restore.lvSeen = LV.lv; Store.save(); sc.timeout(() => { Notice.show(`🌱 복원 ${LV.lv}단계: <b>${RS_LV[LV.lv][1]}</b>`); SFX.play('bloom'); }, 400 + fresh.length * 1800); }
    /* 전설 엔딩: 다섯 게임의 STAGE 5를 모두 깼을 때 한 번 */
    function legendEnding() {
      d.restore.legend = true; Store.save();
      overlay(`<div class="ending legend" style="background-image:url(${Assets.url('bg-title')})">
        <div class="end-in"><h1>🏆 DMZ 전설의 수호대!</h1><p>다섯 미션의 가장 어려운 STAGE 5까지 모두 해냈어요.<br>끝까지 포기하지 않고 연습한 내 로봇과 나의 기록이에요.</p>
        <canvas width="460" height="460" class="end-robot"></canvas>
        <div class="end-row">${RS_AREAS.map(a => `<span>${a.ic} ${a.n} STAGE 5 ✔</span>`).join('')}</div>
        <p class="think2">💬 어려운 스테이지를 깨는 것보다 더 중요한 건, 생명을 지키는 마음을 실제로 실천하는 거예요.</p>
        <div class="btns"><button class="btn" onclick="closeOverlay()">풍경 더 보기</button><button class="btn primary huge" id="toTitle">🏠 처음 화면</button></div></div></div>`, 'wide ending-dlg');
      if (d.robot) RobotArt.draw($('.end-robot').getContext('2d'), d.robot);
      $('#toTitle').onclick = () => Screens.go('title'); SFX.play('clear');
    }
    if (Kit.allLegend() && !d.restore.legend) { d.restore.ending = true; sc.timeout(legendEnding, 500 + fresh.length * 1800 + 600); }   // 전설 엔딩이 기본 엔딩을 포함해요
    else if (allDone && !d.restore.ending) sc.timeout(ending, 500 + fresh.length * 1800 + 600);
    else if (fresh.length && d.rewards.length && !d.restore.stickers.length) sc.timeout(() => { const m = $('.rs-msg', app); if (m) m.innerHTML = '<div class="rs-note sm">🎁 친구를 눌러 살기 좋은 곳에 놓아 줘요!</div>'; }, 500 + fresh.length * 1800 + 900);
    window.__restore = { place: (k, x, y) => place(k, x, y), zones: RS_ZONES, areas: RS_AREAS, ending, legendEnding };
  }
});
