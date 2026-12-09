/* 임무 지도 — 완성된 미션 5개. 순서 없이 원하는 미션을 골라요(앞 미션을 못 깨도 모두 열려 있어요). ALPHA 4: 핀에 스테이지 진행(1~5)과 별 합계를 보여요. */
'use strict';
const MISSIONS = [
  { id: 'river', n: '하천 대청소', ic: '🗑️', art: 'bg-river2', goal: '쓰레기를 주워 하천을 맑게! 물고기와 수초는 지켜요.', reward: '맑은 물 · 물고기 · 개구리 · 물가 식물', x: 15, y: 60, best: b => `${b.score.toLocaleString()}점` },
  { id: 'rescue', n: '생명 구조대', ic: '🐾', art: 'bg-rescue', goal: '숲에 숨은 동물을 찾아 안전거리에서 구조 요청!', reward: '고라니 · 산양 · 멧토끼 · 안전한 쉼터', x: 31, y: 37, best: b => `${b.score.toLocaleString()}점` },
  { id: 'fire', n: '숲을 지켜라', ic: '🌲', art: 'bg-fire-title', goal: '위험 신호를 찾아 안전한 길로 가서 신고해요.', reward: '회복된 나무 · 다람쥐 · 부엉이 · 딱따구리', x: 52, y: 20, best: b => `${b.score.toLocaleString()}점` },
  { id: 'race', n: '로봇 챌린지', ic: '🏁', art: 'bg-race-banner', goal: '내 로봇으로 시험 코스를 왕복! 최고 기록에 도전해요.', reward: '관찰 안내판 · 깃발 장식', x: 67, y: 55, best: b => `${b.time}초` },
  { id: 'path', n: '생명의 길', ic: '🌉', art: 'bg-path-map', goal: '찻길을 피해 동물이 집에 갈 수 있게 생태 통로를 이어요.', reward: '생태 통로 · 수달 · 멧돼지 · 남생이', x: 57, y: 84, best: b => `⭐${b.stars}` }
];
const stageSum = id => { const P = Kit.prog(id), stars = [1, 2, 3, 4, 5].reduce((a, n) => a + (P.stars[n] || 0), 0); return { stars, cleared: P.cleared.filter(n => n !== 'E').length }; };
const stageDots = id => [1, 2, 3, 4, 5].map(n => `<i class="${Kit.cleared(id, n) ? 'on' : ''}">${n}</i>`).join('');
Screens.add('map', {
  enter(app, sc) {
    const r = Store.data.robot; if (!r) { Screens.go('garage', { fresh: true }); return; }
    const d = Store.data, doneN = MISSIONS.filter(m => d.done[m.id]).length, stN = MISSIONS.reduce((a, m) => a + stageSum(m.id).cleared, 0);
    Ach.scan(); const newAch = Object.values(d.ach).some(t => t > (d.seen.achAt || 0)), newSkin = (d.skins.length + d.colors.length) > (d.seen.skinN || 0);
    const labOK = d.settings.labClass !== false || Kit.free();
    app.innerHTML = `
      <div class="bgimg" style="background-image:url(${Assets.url('bg-map')})"></div>
      <header class="topbar">
        <button class="iconbtn" data-k="home" aria-label="시작 화면">🏠</button>
        <div class="tb-title">🗺️ 임무 지도 <small class="tb-sub">완료 ${doneN}/${MISSIONS.length} · STAGE ${stN}/25</small></div><span class="rp-chip" title="연구 포인트">🔬 <b>${d.rp | 0}</b></span>
        <div class="tb-right">${soundBtnHTML()}<button class="iconbtn" data-k="set" aria-label="설정">⚙️</button></div>
      </header>
      <div class="mapwrap">
        ${MISSIONS.map(m => { const ss = stageSum(m.id);
          return `<button class="pin ${d.done[m.id] ? 'done' : 'new'}" data-mis="${m.id}" style="left:${m.x}%;top:${m.y}%" aria-label="${m.n}">
            <span class="pin-ic">${m.ic}</span><span class="pin-n">${m.n}${d.done[m.id] ? ' ✔' : ''}</span><span class="pin-best">${ss.cleared ? `★${ss.stars} · STAGE ${ss.cleared}/5` : '출동!'}</span><span class="pin-dots">${stageDots(m.id)}</span></button>`; }).join('')}
        <canvas class="map-robot" width="460" height="460" aria-hidden="true"></canvas>
      </div>
      <nav class="map-menu" aria-label="메뉴">
        ${labOK ? `<button class="mbtn" data-k="lab"><span>🔬</span><b>연구소</b></button>` : ''}
        <button class="mbtn" data-k="codex"><span>📖</span><b>도감</b><small>${Codex.got()}/${Codex.total()}</small></button>
        <button class="mbtn ${newAch ? 'new' : ''}" data-k="ach"><span>🏅</span><b>업적</b><small>${Ach.count()}/${ACH.length}</small></button>
        ${(d.settings.makerClass !== false || Kit.free()) ? `<button class="mbtn" data-k="maker"><span>🧩</span><b>퍼즐 제작</b></button>` : ''}
      </nav>
      <nav class="map-side">
        <button class="sidebtn ${newSkin ? 'new' : ''}" data-k="garage"><canvas width="460" height="460" aria-hidden="true"></canvas><b>로봇 조립실</b><small>${esc(r.name)} 꾸미기${newSkin ? ' · ✨새 스킨' : ''}</small></button>
        <button class="sidebtn" data-k="restore"><span class="sb-ic">🌱</span><b>나만의 DMZ</b><small>되살린 곳 ${MISSIONS.filter(m => (d.restore[m.id] || 0) > 0).length} / 5</small></button>
      </nav>`;
    RobotArt.draw($('.map-robot', app).getContext('2d'), r);
    RobotArt.draw($('.sidebtn canvas', app).getContext('2d'), r);
    function card(m) {
      const ss = stageSum(m.id), st = d.restore[m.id] || 0, nx = Kit.stage(m.id);
      overlay(`<div class="mis-card">
        <div class="mis-art" style="background-image:url(${Assets.url(m.art)})"><span class="mis-ic">${m.ic}</span>${d.done[m.id] ? '<span class="mis-done">✔ 완료</span>' : ''}</div>
        <h2>${m.n}</h2><p class="goal">${m.goal}</p>
        <div class="mis-info"><div><small>스테이지</small><b>${ss.cleared}/5 클리어 · ★${ss.stars}</b><span class="pin-dots big">${stageDots(m.id)}</span></div><div><small>나만의 DMZ</small><b>${st === 2 ? '활짝 회복' : st === 1 ? '조금 회복' : '아직 메말라요'}</b></div></div>
        <p class="mis-rw">🎁 복원 보상: ${m.reward} · STAGE마다 새 장식·특별 색·스킨</p>
        <div class="btns"><button class="btn" onclick="closeOverlay()">다른 미션 보기</button><button class="btn primary huge" id="goMis" data-focus>🚀 ${nx === 'E' ? '∞ 무한' : 'STAGE ' + nx} 출동!</button></div></div>`, 'small');
      $('#goMis').onclick = () => Screens.go(m.id);
    }
    sc.on(app, 'click', e => {
      const t = e.target.closest('[data-k],[data-mis]'); if (!t) return; SFX.play('click');
      if (t.dataset.mis) { card(MISSIONS.find(x => x.id === t.dataset.mis)); return; }
      const k = t.dataset.k;
      if (k === 'home') Screens.go('title');
      if (k === 'garage') { d.seen.skinN = d.skins.length + d.colors.length; Store.save(); Screens.go('garage', { tab: r.mode === 'skin' ? 'skin' : undefined }); }
      if (k === 'lab') Screens.go('lab');
      if (k === 'codex') Screens.go('codex');
      if (k === 'ach') { d.seen.achAt = Date.now(); Store.save(); Screens.go('ach'); }
      if (k === 'maker') Screens.go('maker');
      if (k === 'set') settingsOverlay();
      if (k === 'restore') Screens.go('restore');
      if (k === 'sound') { Store.data.settings.sound = !Store.data.settings.sound; SFX.vol(); Store.save(); t.outerHTML = soundBtnHTML(); }
    });
    window.__map = { MISSIONS, card: id => card(MISSIONS.find(x => x.id === id)) };
  }
});
