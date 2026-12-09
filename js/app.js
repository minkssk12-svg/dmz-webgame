/* 시작: 저장 불러오기 → 그림 불러오기(진행 막대) → 시작 화면 */
'use strict';
(function boot() {
  Store.init(); Input.init();
  const app = $('#app');
  app.innerHTML = `<div class="loading"><div class="lg-title">DMZ 탐험대</div><div class="bar"><i></i></div><p>로봇 부품을 꺼내는 중…</p></div>`;
  Assets.load(p => { const i = $('.loading .bar i'); if (i) i.style.width = Math.round(p * 100) + '%'; }).then(() => {
    if (Assets.failed.length) console.warn('불러오지 못한 그림:', Assets.failed);
    Screens.go('title');
  });
  /* 화면이 바뀌어도 게임 입력이 남지 않게 */
  addEventListener('contextmenu', e => { if (e.target.closest('.game, .g-stage, .tray')) e.preventDefault(); });
})();
