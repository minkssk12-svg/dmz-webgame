/* 시작 화면 */
'use strict';
const SHOWCASE = { body: 'capsule', head: 'smile', move: 'wheel', tool: 'claw', color: '', name: '' };

function soundBtnHTML() { const on = Store.data.settings.sound; return `<button class="iconbtn" data-k="sound" aria-label="효과음 ${on ? '끄기' : '켜기'}">${on ? '🔊' : '🔇'}</button>`; }
function settingsOverlay(onClose) {
  const s = Store.data.settings, T = (k, on, a, b) => `<button class="tog ${on ? 'on' : ''}" data-t="${k}">${on ? a : b}</button>`;
  const seg = (k, opts) => `<span class="seg">${opts.map(([v, n]) => `<button class="chip ${String(s[k]) === String(v) ? 'on' : ''}" data-seg="${k}" data-v="${v}">${n}</button>`).join('')}</span>`;
  overlay(`<h2>⚙️ 설정</h2><div class="set-scroll">
    <div class="set-grid">
      <span>효과음</span>${T('sfx', s.sound && s.sfx !== false, '켜짐', '꺼짐')}
      <span>배경 음악</span>${T('music', s.sound && s.music !== false, '켜짐', '꺼짐')}
      <span>소리 크기</span><input type="range" min="0" max="1" step="0.1" value="${s.volume}" data-k="vol" aria-label="소리 크기">
      <span>화면 효과</span>${seg('fx', [['normal', '보통'], ['low', '적게']])}
      <span>저사양 모드</span>${T('lowSpec', s.lowSpec, '켜짐', '꺼짐')}
      <span>조이스틱 크기</span>${seg('joySize', [[0.85, '작게'], [1, '보통'], [1.2, '크게']])}
      <span>조이스틱 위치</span>${seg('joySide', [['left', '왼쪽'], ['right', '오른쪽']])}
      <span>다시하기 카운트다운</span>${seg('quickCount', [[false, '3·2·1'], [true, '짧게']])}
      <span>탐색 미니맵</span>${T('minimap', s.minimap !== false, '보여요', '숨겨요')}
    </div>
    <p class="note-s">저사양 모드: 반짝이·흔들림·입자를 줄여요(위험 경고·안전 표시는 그대로 보여요).</p>
    <div class="teacher" id="save"><b>💾 기록 저장</b> <span class="note-s">${Store.canSave ? '✅ 이 기기에 자동 저장돼요' : '⚠️ 이 기기는 저장이 막혀 있어요 → 기록 코드로 옮겨 두세요'}</span>
      <div class="row"><button class="btn ghost" data-k="sout">📤 기록 코드 내보내기</button><button class="btn ghost" data-k="sin">📥 기록 코드 불러오기</button></div></div>
    </div><div class="btns"><button class="btn primary" data-k="close" data-focus>닫기</button></div>`, 'tch-dlg set-dlg');
  const o = $('#overlay');
  const done = () => { Store.save(); SFX.vol(); };
  o.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { const k = b.dataset.t;
    if (k === 'sfx' || k === 'music') { if (!s.sound) { s.sound = true; s.sfx = k === 'sfx'; s.music = k === 'music'; } else s[k] = s[k] === false; }
    else if (k === 'minimap') s.minimap = s.minimap === false; else s[k] = !s[k];
    const on = k === 'sfx' || k === 'music' ? s.sound && s[k] !== false : k === 'minimap' ? s.minimap !== false : s[k];
    b.classList.toggle('on', on); b.textContent = on ? (k === 'minimap' ? '보여요' : '켜짐') : (k === 'minimap' ? '숨겨요' : '꺼짐'); if (k === 'music' && on === false) Music.stop(); done(); SFX.play('click'); });
  const bindSeg = root => root.querySelectorAll('[data-seg]').forEach(b => b.onclick = () => { const k = b.dataset.seg, v0 = b.dataset.v; s[k] = v0 === 'true' ? true : v0 === 'false' ? false : isNaN(+v0) ? v0 : +v0;
    root.querySelectorAll(`[data-seg="${k}"]`).forEach(x => x.classList.toggle('on', x === b)); done(); SFX.play('click'); });
  bindSeg(o);
  o.querySelector('[data-k=vol]').oninput = e => { s.volume = +e.target.value; SFX.vol(); Store.save(); };
  o.querySelector('[data-k=vol]').onchange = () => SFX.play('beep');
  o.querySelector('[data-k=close]').onclick = () => { closeOverlay(); onClose && onClose(); };
  const hold = (btn, fn, ms = 2000) => { let h = 0; const dn = e => { e.preventDefault(); btn.classList.add('holding'); h = setTimeout(() => { btn.classList.remove('holding'); fn(); Store.save(); SFX.play('power-up'); }, ms); }, upf = () => { clearTimeout(h); btn.classList.remove('holding'); };
    btn.addEventListener('pointerdown', dn); ['pointerup', 'pointerleave', 'pointercancel'].forEach(k => btn.addEventListener(k, upf)); };
  o.querySelector('[data-k=sout]').onclick = () => { const code = SaveCode.out(); const box = o.querySelector('#save'); box.insertAdjacentHTML('beforeend', `<textarea class="mk-code" readonly>${code}</textarea><p class="note-s">이 글자를 복사해 두었다가 다른 기기에서 '불러오기'에 붙여 넣어요.</p>`); const ta = box.querySelector('textarea'); ta.select(); try { navigator.clipboard && navigator.clipboard.writeText(code); toast('기록 코드를 복사했어요'); } catch (e) { } };
  o.querySelector('[data-k=sin]').onclick = () => { const box = o.querySelector('#save'); if (box.querySelector('#sinTa')) return; box.insertAdjacentHTML('beforeend', `<textarea class="mk-code" id="sinTa" placeholder="기록 코드를 붙여 넣어요"></textarea><button class="btn warn" id="sinGo">불러오기(지금 기록을 바꿔요)</button>`);
    box.querySelector('#sinGo').onclick = () => { if (SaveCode.in(box.querySelector('#sinTa').value)) { toast('기록을 불러왔어요'); closeOverlay(); Screens.go(Store.hasGame() ? 'map' : 'title'); } else toast('코드가 올바르지 않아요'); }; };

}
/* 선생님 모드: 시작 화면 제목을 5번 누르고 PIN(9999)을 넣어야 열려요(학생 화면에는 입구가 보이지 않아요). */
const TEACHER_PIN = '9999';
function teacherPin() {
  overlay(`<h2>🔐 선생님 확인</h2><p>PIN 번호 4자리를 넣어요.</p><input class="pin-in" type="password" inputmode="numeric" maxlength="4" autocomplete="off" aria-label="PIN 번호">
    <p class="pin-err" role="status"></p><div class="btns"><button class="btn" id="pinN">닫기</button><button class="btn primary" id="pinY">확인</button></div>`, 'small');
  const o = $('#overlay'), inp = o.querySelector('.pin-in'); setTimeout(() => inp.focus(), 30);
  const go = () => { if (inp.value === TEACHER_PIN) { SFX.play('power-up'); closeOverlay(); teacherOverlay(); } else { inp.value = ''; o.querySelector('.pin-err').textContent = '번호가 맞지 않아요'; SFX.play('miss'); } };
  o.querySelector('#pinY').onclick = go; o.querySelector('#pinN').onclick = closeOverlay; inp.onkeydown = e => { if (e.key === 'Enter') go(); };
}
function teacherOverlay() {
  const s = Store.data.settings, done = () => { Store.save(); SFX.vol(); };
  const seg = (k, opts) => `<span class="seg">${opts.map(([v, n]) => `<button class="chip ${String(s[k]) === String(v) ? 'on' : ''}" data-seg="${k}" data-v="${v}">${n}</button>`).join('')}</span>`;
  overlay(`<h2>👨‍🏫 선생님 모드</h2><div class="set-scroll"><div class="teacher" id="tch"></div></div><div class="btns"><button class="btn primary" data-k="close" data-focus>닫기</button></div>`, 'tch-dlg set-dlg');
  const o = $('#overlay');
  const bindSeg = root => root.querySelectorAll('[data-seg]').forEach(b => b.onclick = () => { const k = b.dataset.seg, v0 = b.dataset.v; s[k] = v0 === 'true' ? true : v0 === 'false' ? false : isNaN(+v0) ? v0 : +v0;
    root.querySelectorAll(`[data-seg="${k}"]`).forEach(x => x.classList.toggle('on', x === b)); done(); SFX.play('click'); });
  o.querySelector('[data-k=close]').onclick = () => { closeOverlay(); if (Screens.name === 'title') Screens.go('title'); };
    const L = (k, a, b) => `<button class="btn ${s[k] ? 'warn' : ''}" data-h="${k}">${s[k] ? a : b}</button>`;
    o.querySelector('#tch').innerHTML = `
      <div class="set-grid">
        <span>모든 로봇 스킨</span>${L('unlockAll', '🔓 열림', '🔒 잠김')}
        <span>모든 스테이지</span>${L('stageAll', '🔓 STAGE 1~5 열림', '🔒 차례대로 열기')}
        <span>수업 / 자유</span><button class="btn ${s.play === 'free' ? 'warn' : ''}" data-h="play">${s.play === 'free' ? '🎮 자유 도전(∞ 열림)' : '🏫 수업 모드'}</button>
        <span>수업 모드에서 허용</span><span class="seg">${[['endlessClass', '∞ 무한'], ['labClass', '🔬 연구소'], ['makerClass', '🧩 퍼즐 제작']].map(([k, n]) => `<button class="chip ${s[k] !== false && (k !== 'endlessClass' || s[k]) ? 'on' : ''}" data-cls="${k}">${n}</button>`).join('')}</span>
        <span>로봇 업그레이드</span><button class="tog ${s.upgrades !== false ? 'on' : ''}" data-up="1">${s.upgrades !== false ? '켜짐' : '꺼짐(모두 기본 성능)'}</button>
        <span>RP 받는 양</span>${seg('rpMul', [[0.5, '×0.5'], [1, '×1'], [2, '×2'], [5, '×5'], [10, '×10']])}
        <span>RP 바로 주기 <small class="note-s" id="rpNow">지금 🔬 ${(Store.data.rp | 0).toLocaleString()} RP</small></span><span class="seg"><button class="chip" data-rp="10000">+1만</button><button class="chip" data-rp="99999">💎 +99,999</button><button class="chip" data-rp="max">🔬 999,999로</button></span>
        <span>퍼즐 정답 버튼</span><button class="tog ${s.ansBtn ? 'on' : ''}" data-ans="1">${s.ansBtn ? '켜짐(생명의 길에 📖 정답)' : '꺼짐'}</button>
        <span>야간 어둡기</span>${seg('night', [[0.4, '밝게'], [0.55, '보통'], [0.7, '어둡게']])}
      </div>
      <p class="note-s">스테이지는 실력 연습이에요. STAGE 1만 해도 미션 완료로 봐요. 게임 기록은 도덕 평가와 연결하지 않아요.</p>
      <div class="row"><button class="btn primary" data-k="tguide">📘 자료 소개 및 활용 안내</button><button class="btn primary" data-k="model">📖 모범답안 보기</button></div>
      <button class="btn" data-k="wipe">🗑 학생 기록 지우기(한 번 더 확인해요)</button>`;
    bindSeg(o.querySelector('#tch'));
    o.querySelectorAll('[data-h]').forEach(b => b.onclick = (() => { const k = b.dataset.h; if (k === 'play') { s.play = s.play === 'free' ? 'class' : 'free'; b.textContent = s.play === 'free' ? '🎮 자유 도전(∞ 열림)' : '🏫 수업 모드'; b.classList.toggle('warn', s.play === 'free'); }
      else { s[k] = !s[k]; b.classList.toggle('warn', s[k]); b.textContent = k === 'unlockAll' ? (s[k] ? '🔓 열림' : '🔒 잠김') : (s[k] ? '🔓 STAGE 1~5 열림' : '🔒 차례대로 열기'); } Store.save(); SFX.play('click'); toast('바꿨어요(기록은 그대로)'); }));
    o.querySelectorAll('[data-cls]').forEach(b => b.onclick = () => { const k = b.dataset.cls, on = k === 'endlessClass' ? !s[k] : s[k] === false; s[k] = on; b.classList.toggle('on', on); done(); SFX.play('click'); });
    o.querySelectorAll('[data-rp]').forEach(b => b.onclick = () => { const d = Store.data, v = b.dataset.rp; d.rp = v === 'max' ? Math.max(d.rp | 0, 999999) : Math.min(999999, (d.rp | 0) + +v); Store.save(); SFX.play('power-up');
      o.querySelector('#rpNow').textContent = `지금 🔬 ${(d.rp | 0).toLocaleString()} RP`; toast(`연구 포인트 ${(d.rp | 0).toLocaleString()} RP`); });
    o.querySelector('[data-ans]').onclick = e => { s.ansBtn = !s.ansBtn; e.target.classList.toggle('on', s.ansBtn); e.target.textContent = s.ansBtn ? '켜짐(생명의 길에 📖 정답)' : '꺼짐'; done(); SFX.play('click'); };
    o.querySelector('[data-k=model]').onclick = () => { SFX.play('click'); modelAnswers(); };
    o.querySelector('[data-k=tguide]').onclick = () => { SFX.play('click'); guideOverlay(true); };
    o.querySelector('[data-up]').onclick = e => { s.upgrades = s.upgrades === false; e.target.classList.toggle('on', s.upgrades); e.target.textContent = s.upgrades ? '켜짐' : '꺼짐(모두 기본 성능)'; done(); };
    o.querySelector('[data-k=wipe]').onclick = () => { const b = o.querySelector('[data-k=wipe]'); b.outerHTML = `<div class="row"><b>정말 지울까요? 로봇·스테이지·RP·도감·업적이 모두 지워져요(설정은 남아요).</b><button class="btn warn" id="wYes">네, 지워요</button><button class="btn" id="wNo">아니요</button></div>`;
      o.querySelector('#wYes').onclick = () => { Store.reset(); toast('기록을 지웠어요'); closeOverlay(); Screens.go('title'); }; o.querySelector('#wNo').onclick = () => { closeOverlay(); teacherOverlay(); }; };
  
}
/* 선생님용 모범답안: 게임별로 꼭 보여 줄 바른 판단 + 「생각해 봐요」 예시 답 */
const MODEL = [
  ['🗑️ 하천 대청소 · AI 약속', '<b>두 약속을 모두</b> 가르쳐요 — ① 쓰레기를 안전하게 주워요 ② 물고기가 가까이 있으면 잠깐 기다려요.', '쓰레기를 치우는 까닭은 물속 생명을 지키기 위해서예요. 줍는 것만 가르치면 물고기가 놀라고, 기다리는 것만 가르치면 강이 깨끗해지지 않아요.'],
  ['🐾 생명 구조대 · AI 약속', '<b>✋ 멈춰서 거리 두기 + 📡 전문가에게 알리기</b>를 골라요. <b>🤲 직접 붙잡아 치료하기는 고르지 않아요.</b>', '야생동물을 붙잡으면 동물이 더 놀라고 다칠 수 있고, 사람도 위험해요. 안전한 거리에서 지켜보며 전문가에게 맡기는 것이 생명을 존중하는 방법이에요.'],
  ['🌲 숲을 지켜라', '빨간 원(위험한 곳)에는 <b>들어가지 않고</b>, 흙길·풀밭 같은 안전한 길로 신고 장소까지 가서 <b>사람에게 알려요.</b>', '로봇은 위험을 찾아 알리고, 불을 끄거나 위험한 곳을 정리하는 일은 사람(전문가)이 해요. 들어가야만 성공하는 상황은 없어요.'],
  ['🏁 로봇 챌린지', '빠르게 달리되 <b>보호 식물 구간은 밟지 않고</b> 장애물과 다른 로봇에 부딪히지 않게 달려요.', '이기는 것보다 규칙과 생명을 지키는 것이 먼저예요. 보호 식물을 밟으면 느려지도록 만든 까닭을 함께 이야기해요.'],
  ['🌉 생명의 길', '찻길에는 <b>생태 육교·터널</b>, 개울에는 <b>나무 다리</b>, 풀밭에는 흙길을 놓아 동물이 집까지 가게 해요. 횡단보도는 사람의 길이라 쓰지 않아요.', '사람의 길과 동물의 길을 함께 생각하면 동물이 찻길에서 다치지 않고, 사람도 안전해요. (퍼즐마다 정답은 선생님 모드 「퍼즐 정답 버튼」을 켜면 게임 안에서 볼 수 있어요.)']
];
const MODEL_THINK = [
  ['내가 로봇으로 지킨 생명은 무엇인가요?', '하천의 물고기와 개구리를 지켰어요. 쓰레기를 주울 때 물고기가 놀라지 않게 기다렸어요. / 다친 고라니를 찾아 거리를 두고 전문가에게 알렸어요.'],
  ['게임에서처럼 실제 자연을 지키려면 무엇을 할 수 있을까요?', '산이나 강에 갈 때 쓰레기를 가져와요. 야생동물을 만나면 쫓아가거나 만지지 않고 멀리서 조용히 봐요. 정해진 길로만 다녀요.'],
  ['사람의 길과 동물의 길을 함께 생각하면 무엇이 좋아질까요?', '동물이 찻길에서 다치는 일이 줄어요. 사람도 운전할 때 더 안전해요. 사람과 동물이 함께 살 수 있어요.'],
  ['로봇이 할 일과 사람이 할 일은 어떻게 나누면 좋을까요?', '로봇은 위험한 곳을 살펴보고, 쓰레기를 줍고, 위험을 빨리 알려요. 다친 동물을 치료하거나 중요한 결정을 하는 일은 사람이 책임지고 해요.'],
  ['평화로운 자연을 지키기 위해 우리가 함께 할 수 있는 일은 무엇일까요?', '생각이 다른 친구와도 다투지 않고 대화로 의견을 나누며 자연 보호 약속을 함께 정하고 지켜요. 쓰레기 줍기, 정해진 길로 다니기처럼 작은 실천부터 함께해요.']
];
function modelAnswers() {
  overlay(`<h2>📖 모범답안 <small class="note-s">선생님만 보는 화면</small></h2><div class="set-scroll model">
    <h3>게임별 바른 판단</h3>${MODEL.map(([t, a, w]) => `<div class="mcard"><b>${t}</b><p>✅ ${a}</p><p class="note-s">💬 까닭: ${w}</p></div>`).join('')}
    <h3>💬 생각해 봐요 · 예시 답</h3>${MODEL_THINK.map(([q, a]) => `<div class="mcard"><b>Q. ${q}</b><p>예) ${a}</p></div>`).join('')}
    <p class="note-s">예시 답은 하나의 본보기예요. 학생이 자기 경험과 까닭을 넣어 말하면 모두 좋은 답이에요.</p></div>
    <div class="btns"><button class="btn" data-k="back">◀ 선생님 모드</button><button class="btn primary" data-k="close" data-focus>닫기</button></div>`, 'wide set-dlg');
  const o = $('#overlay'); o.querySelector('[data-k=back]').onclick = () => { closeOverlay(); teacherOverlay(); }; o.querySelector('[data-k=close]').onclick = () => { closeOverlay(); if (Screens.name === 'title') Screens.go('title'); };
}
/* 교사용 안내 (자료 소개 · 권장 수업 운영) */
function guideOverlay(fromTeacher) {
  overlay(`<h2>📘 DMZ 탐험대 — 자료 소개 및 활용 안내</h2><div class="set-scroll tguide">
<p>본 웹앱은 초등학교 4학년 도덕 ‘비무장 지대, 평화와 생명의 땅을 지켜요’ 단원과 연계하여 제작한 교사 자체 개발 보조 학습 자료입니다.</p>
<p>DMZ의 역사적 의미와 생태적 가치를 이해하고, 평화와 생명 존중의 중요성을 경험하며 생활 속 실천 방법을 생각해 보는 것을 목적으로 합니다.</p>
<p>게임 속 지도, 로봇, 생태 환경 및 미션은 학생의 이해를 돕기 위해 교육적으로 재구성한 가상의 설정으로 실제 DMZ의 지형이나 출입 환경과는 다릅니다.</p>
<p>본 자료는 특정 국가의 정치 체제, 정당, 이념 또는 정책에 대한 지지나 반대를 유도하기 위한 자료가 아닙니다.</p>
<p>교사는 학습 목표와 학생의 발달 수준을 고려하여 필요한 활동을 선택하고, 게임 활동 이후 평화와 생명 존중에 관한 생각 나누기 및 성찰 활동을 진행해 주시기 바랍니다.</p>
<p>게임 점수 및 미션 달성 여부는 학생의 도덕적 성취도를 직접적으로 평가하는 기준이 아닙니다.</p>
<p>본 자료는 AI 도구를 활용하여 제작한 교육용 콘텐츠이며 일부 이미지와 상황은 실제와 다를 수 있습니다.</p>
<h3>권장 수업 운영 (2~3차시 · 40분 통합 예시)</h3>
<ul><li>0~3분: 지난 시간 떠올리기 및 학습 목표</li><li>3~8분: 나만의 로봇 제작</li><li>8~31분: 생명 보호 미션</li><li>31~35분: 나만의 DMZ 복원</li><li>35~40분: 생각 나누기 및 실천 약속</li></ul>
<p>학급 상황에 따라 두 차시로 나누거나 한 차시로 통합할 수 있어요. 모든 게임과 스테이지를 끝낼 필요는 없어요.</p>
<h3>알아 두면 좋은 점</h3><ul>
<li>다섯 게임의 지도, 로봇, 동물의 행동 규칙(예: 생명의 길 퍼즐에서 동물별로 쓰는 통로)은 게임을 위해 단순하게 정한 <b>가상 설정</b>이에요. 실제 생태 사실과 구분해 지도해 주세요.</li>
<li>기록 저장: 로봇·연구 포인트·진행도 등 게임 기록은 <b>이 기기 브라우저에만</b> 저장되며, 이 웹앱이 서버로 보내는 학생 정보는 없어요. 이름·학교·반 정보를 입력받지 않아요(로봇 이름만 입력).</li>
<li>교사 설정: 시작 화면 제목 「DMZ 탐험대」를 3초 안에 5번 누르고 PIN을 넣으면 스테이지 열기, 수업/자유 모드, 연구 포인트, 퍼즐 정답 버튼, 모범답안을 쓸 수 있어요.</li></ul></div>
<div class="btns">${fromTeacher ? '<button class="btn" data-k="back">◀ 선생님 모드</button>' : ''}<button class="btn primary" data-k="close" data-focus>닫기</button></div>`, 'tch-dlg set-dlg');
  $('#overlay [data-k=close]').onclick = () => closeOverlay();
  const b = $('#overlay [data-k=back]'); if (b) b.onclick = () => { closeOverlay(); teacherOverlay(); };
}
function helpOverlay() {
  overlay(`<h2>🎮 조작 방법</h2>
    <div class="help">
      <div class="hcard"><div class="hpic keys"><b>↑</b><span><b>←</b><b>↓</b><b>→</b></span></div><p>방향키 · WASD<br><small>로봇 움직이기</small></p></div>
      <div class="hcard"><div class="hpic"><span class="mini-joy"><i></i></span></div><p>왼쪽 동그라미<br><small>태블릿에서 움직이기</small></p></div>
      <div class="hcard"><div class="hpic"><span class="mini-act">🗑️</span></div><p>Space · 오른쪽 큰 버튼<br><small>쓰레기 줍기</small></p></div>
      <div class="hcard"><div class="hpic"><span class="mini-act sm">⚡</span></div><p>Shift · 번개 버튼<br><small>잠깐 빨리 달리기</small></p></div>
    </div>
    <div class="btns"><button class="btn primary" data-focus onclick="closeOverlay()">알겠어요!</button></div>`);
}

Screens.add('title', {
  enter(app, sc) {
    const r = Store.data.robot || SHOWCASE, has = Store.hasGame();
    app.innerHTML = `
      <div class="bgimg" style="background-image:url(${Assets.url('bg-title')})"></div>
      <div class="title-sky"><img class="t-fly" src="${Assets.url('dragonfly')}" alt=""><img class="t-fly t2" src="${Assets.url('dragonfly')}" alt=""></div>
      <div class="corner">${soundBtnHTML()}<button class="iconbtn" data-k="set" aria-label="설정">⚙️</button></div>
      <div class="title-box">
        <div class="logo"><span class="l1" data-k="logo">DMZ 탐험대</span><span class="l2">로봇과 함께 생명의 땅을 구하라!</span></div>
        <p class="story">쓰레기와 위험 때문에 DMZ의 생명들이 힘들어해요.<br><b>나만의 로봇</b>을 만들어 지켜 주세요!</p>
        <div class="title-btns">
          <button class="btn primary huge" data-k="new">${has ? '🔧 새 게임' : '▶ 게임 시작'}</button>
          ${has ? '<button class="btn huge" data-k="cont">⏩ 이어하기</button>' : ''}
          <div class="t-sub"><button class="btn ghost" data-k="help">🎮 조작 방법</button><button class="btn ghost" data-k="guide">📘 교사용 안내</button></div>
        </div>
        <div class="dmzinfo"><b>🧭 DMZ 탐험 안내</b><p>비무장 지대(DMZ)는 분단의 역사와 아픔을 간직한 곳이자 다양한 생물이 살아가는 소중한 자연환경입니다. 이 게임은 평화와 생명 존중의 가치를 배우기 위해 만든 가상 체험 활동입니다. 실제 DMZ는 출입이 제한되어 있으며 위험한 지역이 있으므로 허가 없이 들어가서는 안 됩니다.</p></div>
      </div>
      <div class="title-robot"><canvas width="460" height="460" aria-label="로봇 그림"></canvas></div>
      <img class="t-fish" src="${Assets.url('fish')}" alt="">
      <div class="savestate ${Store.canSave ? 'ok' : 'no savewarn'}">${Store.canSave ? '💾 이 기기에 기록이 저장돼요' : '⚠️ 이 브라우저는 기록을 저장하지 못해요 · ⚙️ 설정에서 기록 코드로 옮겨 둘 수 있어요'}</div>`;
    const g = app.querySelector('.title-robot canvas').getContext('2d'); RobotArt.draw(g, r);
    let taps = [];
    sc.on(app, 'click', e => {
      const k = e.target.closest('[data-k]'); if (!k) return;
      const v = k.dataset.k;
      if (v === 'logo') { const t = now(); taps = taps.filter(x => t - x < 3).concat(t); if (taps.length >= 5) { taps = []; teacherPin(); } return; }   // 제목 5번 → 선생님 PIN
      SFX.play('click');
      if (v === 'sound') { Store.data.settings.sound = !Store.data.settings.sound; SFX.vol(); Store.save(); k.outerHTML = soundBtnHTML(); }
      if (v === 'set') settingsOverlay();
      if (v === 'help') helpOverlay();
      if (v === 'guide') guideOverlay();
      if (v === 'cont') Screens.go(Store.data.last && Store.data.last !== 'title' && Store.data.last !== 'garage' ? Store.data.last : 'map');
      if (v === 'new') {
        if (!has) { Screens.go('garage', { fresh: true }); return; }
        overlay(`<h2>새 게임을 시작할까요?</h2><p>지금까지 만든 로봇과 복원한 자연이 지워져요.</p>
          <div class="btns"><button class="btn" data-focus onclick="closeOverlay()">아니요</button><button class="btn warn" id="yesNew">새로 시작</button></div>`, 'small');
        $('#yesNew').onclick = () => { Store.reset(); Screens.go('garage', { fresh: true }); };
      }
    });
  }
});
