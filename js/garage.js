/* ROBOT GARAGE — ① 자유 조립: 실제 부품을 끌어다(또는 눌러서) 장착 · ② 테마 로봇: 완성형 스킨 고르기 */
'use strict';
const FREE_STEPS = [
  { k: 'body', n: '몸체', say: '먼저 <b>몸체</b>를 골라 가운데로 끌어다 놓아요!' },
  { k: 'head', n: '머리', say: '<b>머리</b>를 달아 줘요!' },
  { k: 'move', n: '이동', say: '어떻게 움직일까요? <b>이동 장치</b>를 달아요.' },
  { k: 'tool', n: '도구', say: '일할 때 쓸 <b>도구</b>를 골라요.' },
  { k: 'color', n: '색칠', say: '좋아하는 <b>색</b>을 칠해요. 흰 외장만 바뀌어요.' },
  { k: 'name', n: '이름', say: '로봇 <b>이름</b>을 지어 줘요!' }
];
const SKIN_STEPS = [
  { k: 'skin', n: '로봇', say: '마음에 드는 <b>로봇</b>을 골라요!' },
  { k: 'perf', n: '성능', say: '어떻게 움직일까요? <b>성능</b>을 골라요.' },
  { k: 'abil', n: '능력', say: '하천에서 쓸 <b>능력</b>을 골라요.' },
  { k: 'name', n: '이름', say: '로봇 <b>이름</b>을 지어 줘요!' }
];
const SLOT_ORDER = ['move', 'body', 'tool', 'head'];   // 그리는 순서(뒤 → 앞)
const PART_KEYS = ['body', 'head', 'move', 'tool'];

Screens.add('garage', {
  enter(app, sc, params) {
    const saved = Store.data.robot;
    const blank = { mode: 'free', skin: '', body: '', head: '', move: '', tool: '', color: '', name: '' };
    const r = params.fresh || !saved ? Object.assign({}, blank, params.fresh ? {} : Store.data.draft || {}) : Object.assign({}, blank, saved);
    if (params.tab) { r.mode = params.tab; }
    if (r.mode === 'skin' && !r.skin) { r.move = r.move || ''; r.tool = r.tool || ''; }
    const hist = []; let step = 0, sel = null, done = false, powered = false;
    const STEPS = () => r.mode === 'skin' ? SKIN_STEPS : FREE_STEPS;
    const freeReady = () => PART_KEYS.every(k => r[k]);
    const skinReady = () => !!r.skin && Store.skinOpen(r.skin) && !!r.move && !!r.tool;
    const ready = () => r.mode === 'skin' ? skinReady() : freeReady();
    const saveDraft = () => { Store.data.draft = Object.assign({}, r); Store.save(); };
    function firstStep() {
      if (r.mode === 'skin') return !r.skin ? 0 : !r.move ? 1 : !r.tool ? 2 : saved && !params.fresh ? 0 : 3;
      if (saved && !params.fresh && freeReady()) return 0;
      const i = FREE_STEPS.findIndex(s => PART_KEYS.includes(s.k) && !r[s.k]); return i < 0 ? 4 : i;
    }
    step = firstStep();

    app.innerHTML = `
      <div class="bgimg dim" style="background-image:url(${Assets.url('bg-garage')})"></div>
      <header class="topbar">
        <button class="iconbtn" data-k="back" aria-label="뒤로">◀</button>
        <div class="steps" role="tablist"></div>
        <div class="tb-right"><span class="rname"></span><button class="btn primary" data-k="finish" disabled>완성!</button></div>
      </header>
      <main class="g-main">
        <section class="g-stagewrap">
          <div class="g-stage" id="stage">
            <div class="platform"></div>
            <div class="g-robot"></div>
            <canvas class="fx"></canvas>
          </div>
          <div class="guide"><img src="${Assets.url('guide')}" alt="안내하는 탐험대원"><div class="bubble"></div></div>
        </section>
        <aside class="tray" aria-label="부품 보관함">
          <div class="modetabs" role="tablist"><button class="mtab" data-mode="free">🔧 자유 조립</button><button class="mtab" data-mode="skin">✨ 테마 로봇</button></div>
          <div class="tray-body"></div>
        </aside>
      </main>`;
    const stage = $('#stage', app), robotEl = $('.g-robot', app), fx = $('.fx', app), fg = fx.getContext('2d'), tray = $('.tray-body', app);
    let unit = 1;
    const fit = () => { const b = stage.getBoundingClientRect(); unit = Math.min(b.width, b.height * 0.96) / RobotArt.S; fx.width = b.width; fx.height = b.height;
      const pf = $('.platform', app), pw = RobotArt.S * unit * 0.92; Object.assign(pf.style, { left: b.width / 2 + 'px', top: (b.height - 22 * unit) + 'px', width: pw + 'px', height: pw * 0.3 + 'px' }); renderRobot(); };

    /* ----- 로봇 그리기 ----- */
    function origin() { const b = stage.getBoundingClientRect(); return { ox: (b.width - RobotArt.S * unit) / 2, oy: b.height - RobotArt.S * unit - 10 * unit, b }; }
    function slotRect(k) { const L = RobotArt.layout(r)[k], o = origin(); return { x: o.ox + L.x * unit, y: o.oy + L.y * unit, w: L.w * unit, h: L.h * unit }; }
    function skinRect() { const o = origin(), k = RobotArt.SKIN_SIZE / 512, S = RobotArt.S; return { x: o.ox + (S - RobotArt.SKIN_SIZE) / 2 * unit, y: o.oy + (S - 18 - (512 - 16) * k) * unit, w: RobotArt.SKIN_SIZE * unit, h: RobotArt.SKIN_SIZE * unit }; }
    function renderRobot() {
      robotEl.innerHTML = '';
      if (r.mode === 'skin') {
        if (r.skin) { const o = origin(), S = RobotArt.S, c = document.createElement('canvas'); c.width = c.height = S; RobotArt.draw(c.getContext('2d'), r, { noShadow: true }); const R = { x: o.ox, y: o.oy, w: S * unit, h: S * unit };   // 게임과 같은 합성(고른 이동 장치 · 그림 실패 시 기본 로봇)
          c.className = 'part p-skin'; c.dataset.slot = 'skin'; c.setAttribute('role', 'img'); c.setAttribute('aria-label', skinOf(r.skin).n);
          Object.assign(c.style, { left: R.x + 'px', top: R.y + 'px', width: R.w + 'px', height: R.h + 'px' }); robotEl.appendChild(c); }
        else { const R = skinRect(), s = document.createElement('div'); s.className = 'slot'; Object.assign(s.style, { left: R.x + R.w * 0.2 + 'px', top: R.y + R.h * 0.25 + 'px', width: R.w * 0.6 + 'px', height: R.h * 0.72 + 'px' }); s.innerHTML = '<span>로봇을 골라요</span>'; robotEl.appendChild(s); }
        return;
      }
      const cur = FREE_STEPS[step].k;
      SLOT_ORDER.forEach(k => {
        const R = slotRect(k), has = !!r[k];
        if (has) {
          const im = RobotArt.partEl(RobotArt.layout(r)[k].img, r.color); im.className = 'part p-' + k; im.dataset.slot = k; im.setAttribute('role', 'img'); im.setAttribute('aria-label', partOf(k, r[k]).n);
          Object.assign(im.style, { left: R.x + 'px', top: R.y + 'px', width: R.w + 'px', height: R.h + 'px' }); robotEl.appendChild(im);
        }
        if (k === cur && !done) {
          const s = document.createElement('div'); s.className = 'slot' + (has ? ' swap' : '') + (sel ? ' wait' : ''); s.dataset.slot = k;
          Object.assign(s.style, { left: R.x - 8 + 'px', top: R.y - 8 + 'px', width: R.w + 16 + 'px', height: R.h + 16 + 'px' });
          s.innerHTML = has ? '' : `<span>${FREE_STEPS[step].n}</span>`; robotEl.appendChild(s);
        }
      });
    }
    /* ----- 위쪽 단계 표시 ----- */
    function stepOk(s, i) {
      if (PART_KEYS.includes(s.k)) return !!r[s.k];
      if (s.k === 'skin') return !!r.skin && Store.skinOpen(r.skin);
      if (s.k === 'perf') return !!r.move; if (s.k === 'abil') return !!r.tool;
      if (s.k === 'color') return i < step || !!r.color; return !!r.name;
    }
    function renderTop() {
      const L = STEPS();
      $('.steps', app).innerHTML = L.map((s, i) => { const ok = stepOk(s, i), can = i <= step || ready() || L.slice(0, i).every((t, j) => stepOk(t, j) || ['color', 'name'].includes(t.k));
        return `<button class="stp ${i === step ? 'cur' : ''} ${ok ? 'ok' : ''}" data-k="step" data-i="${i}" ${can ? '' : 'disabled'}><i>${ok ? '✔' : i + 1}</i>${s.n}</button>`; }).join('');
      $('.rname', app).textContent = r.name ? '🤖 ' + r.name : '';
      $('[data-k=finish]', app).disabled = !ready();
      $('.bubble', app).innerHTML = L[step].say;
      $$('.mtab', app).forEach(t => t.classList.toggle('on', t.dataset.mode === r.mode));
    }
    /* ----- 보관함 ----- */
    const fill = el => $$('.pimg[data-img]', el).forEach(sp => sp.appendChild(RobotArt.partEl(sp.dataset.img, r.color)));
    function renderTray() {
      const k = STEPS()[step].k;
      if (k === 'skin') {
        const card = s => { const open = Store.skinOpen(s.id);
          return `<button class="skcard ${r.skin === s.id ? 'on' : ''} ${open ? '' : 'locked'}" data-skin="${s.id}" aria-label="${s.n}${open ? '' : ' (잠김: ' + s.hint + ')'}">
            <img src="${Assets.url('skin-' + s.id)}" alt="" draggable="false"><b>${s.n}</b>${open ? (s.d ? `<small>${s.d}</small>` : '') : `<small class="lk">🔒 ${s.hint}</small>`}</button>`; };
        tray.innerHTML = `<div class="tray-h">테마 로봇 고르기</div>
          <div class="sk-sub">🎨 색깔 로봇</div><div class="skgrid">${SKINS.filter(s => s.g === 'color').map(card).join('')}</div>
          <div class="sk-sub">🛡️ 환경 수호대</div><div class="skgrid">${SKINS.filter(s => s.g === 'theme').map(card).join('')}</div>
          <p class="sk-note">테마 로봇은 모습이 정해져 있어요. 다음 단계에서 <b>성능</b>과 <b>능력</b>을 골라요.</p>
          <div class="tray-f">${r.skin && Store.skinOpen(r.skin) ? '<button class="btn primary sm" data-k="next">다음 ▶</button>' : ''}</div>`;
      } else if (k === 'perf' || k === 'abil') {
        const T = k === 'perf' ? PERF : ABIL, key = k === 'perf' ? 'move' : 'tool';
        tray.innerHTML = `<div class="tray-h">${k === 'perf' ? '성능' : '능력'} 고르기</div><div class="cards">${Object.entries(T).map(([id, v]) => `<button class="pcard txt ${r[key] === id ? 'on' : ''}" data-opt="${key}" data-v="${id}"><span class="bigic">${v.ic}</span><b>${v.n}</b><small>${v.t}</small>${r[key] === id ? '<em>선택됨</em>' : ''}</button>`).join('')}</div>
          <div class="tray-f">${r[key] ? '<button class="btn primary sm" data-k="next">다음 ▶</button>' : ''}</div>`;
      } else if (PARTS[k]) {
        tray.innerHTML = `<div class="tray-h">${FREE_STEPS[step].n} 고르기</div>
          <div class="cards">${PARTS[k].map(p => `<button class="pcard ${r[k] === p.id ? 'on' : ''} ${sel === p.id ? 'sel' : ''}" data-part="${p.id}" aria-label="${p.n}: ${p.t}">
            <span class="pimg" data-img="${p.img}"></span><b>${p.n}</b><small>${p.t}</small>${r[k] === p.id ? '<em>장착됨</em>' : ''}</button>`).join('')}</div>
          <div class="tray-f"><button class="btn sm" data-k="undo" ${hist.length ? '' : 'disabled'}>↶ 되돌리기</button>${r[k] ? '<button class="btn primary sm" data-k="next">다음 ▶</button>' : ''}</div>`;
        fill(tray);
      } else if (k === 'color') {
        tray.innerHTML = `<div class="tray-h">색칠하기</div><div class="swatches">${COLORS.map(c => `<button class="sw ${r.color === c.id ? 'on' : ''}" data-color="${c.id}" style="--c:${c.id || '#f4f7fb'}" aria-label="${c.n}"><i></i><small>${c.n}</small></button>`).join('')}
          ${SPECIAL_COLORS.map(c => { const open = Store.colorOpen(c.id); return `<button class="sw sp ${c.legend ? 'legend' : ''} ${open ? '' : 'locked'} ${r.color === c.id ? 'on' : ''}" ${open ? `data-color="${c.id}"` : `data-lockc="${c.hint}"`} style="--c:${c.id}" aria-label="${c.n}${open ? '' : ' (잠김: ' + c.hint + ')'}"><i></i><small>${open ? c.n : '🔒 ' + c.n}</small></button>`; }).join('')}</div>
          <p class="sk-note">눈·렌즈·새싹 무늬는 그대로, 흰 외장만 물들어요.</p>
          <div class="tray-f"><button class="btn sm" data-k="undo" ${hist.length ? '' : 'disabled'}>↶ 되돌리기</button><button class="btn primary sm" data-k="next">다음 ▶</button></div>`;
      } else {
        tray.innerHTML = `<div class="tray-h">이름 짓기</div>
          <div class="namebox"><input id="rname" maxlength="8" placeholder="예: ${pick(NAME_IDEAS)}" value="${esc(r.name)}" autocomplete="off" aria-label="로봇 이름"><button class="iconbtn" data-k="dice" aria-label="이름 추천">🎲</button></div>
          <div class="chips">${NAME_IDEAS.slice(0, 6).map(n => `<button class="chip" data-name="${n}">${n}</button>`).join('')}</div>
          <button class="btn primary huge go" data-k="power" ${ready() ? '' : 'disabled'}>⚡ 로봇 작동 시작!</button>`;
        const inp = $('#rname', app); sc.on(inp, 'input', () => { r.name = inp.value.trim().slice(0, 8); renderTop(); saveDraft(); });
      }
    }
    const renderAll = () => { renderTop(); renderRobot(); renderTray(); };

    /* ----- 장착 (자유 조립) ----- */
    function install(k, id, from) {
      if (done || r.mode !== 'free' || !PARTS[k] || !partOf(k, id)) return;
      if (r[k] === id) { SFX.play('click'); demo(k); return; }
      const first = !r[k]; hist.push({ k, v: r[k] }); r[k] = id; sel = null;
      const L = RobotArt.layout(r)[k], to = slotRect(k), b = stage.getBoundingClientRect();
      const fly = RobotArt.partEl(L.img, r.color); fly.className = 'fly';
      const sx = from ? from.x - b.left - to.w / 2 : to.x, sy = from ? from.y - b.top - to.h / 2 : to.y - 160 * unit;
      Object.assign(fly.style, { left: to.x + 'px', top: to.y + 'px', width: to.w + 'px', height: to.h + 'px', transform: `translate(${sx - to.x}px, ${sy - to.y}px) scale(1.1)` });
      stage.appendChild(fly); renderTray(); renderTop();
      requestAnimationFrame(() => requestAnimationFrame(() => { fly.style.transform = 'translate(0,0) scale(1)'; }));
      sc.timeout(() => { fly.remove(); renderRobot(); SFX.play('clank'); sparks(to.x + to.w / 2, to.y + to.h / 2, 26); badge(to); demo(k); saveDraft();
        if (first) sc.timeout(() => { if (STEPS()[step].k === k) { step = Math.min(step + 1, STEPS().length - 1); renderAll(); } }, 900); }, 320);
    }
    /* ----- 테마 로봇 고르기 ----- */
    function chooseSkin(id) {
      const s = skinOf(id); if (!s || done) return;
      if (!Store.skinOpen(id)) { SFX.play('miss'); toast(`🔒 ${s.n}: ${s.hint}하면 열려요`, 2400); return; }
      const first = !r.skin; hist.push({ k: 'skin', v: r.skin }); r.skin = id;
      if (s.move && (first || !r.move)) r.move = s.move; if (s.tool && (first || !r.tool)) r.tool = s.tool;
      if (!r.move) r.move = 'wheel'; if (!r.tool) r.tool = 'claw';
      renderAll(); const R = skinRect(); SFX.play('power-up'); sparks(R.x + R.w / 2, R.y + R.h * 0.55, 34); robotEl.classList.remove('alive'); void robotEl.offsetWidth; robotEl.classList.add('pop-in'); sc.timeout(() => robotEl.classList.remove('pop-in'), 700); saveDraft();
    }
    function badge(R) { const d = document.createElement('div'); d.className = 'okbadge'; d.textContent = '✔'; d.style.left = R.x + R.w / 2 + 'px'; d.style.top = R.y + 'px'; stage.appendChild(d); sc.timeout(() => d.remove(), 900); }
    function demo(k) {
      const mv = r.move, tl = r.tool, map = { body: 'wiggle', head: 'nod', move: 'mv-' + mv, tool: 'tl-' + tl, perf: 'mv-' + mv, abil: 'tl-' + tl };
      robotEl.classList.remove(...[...robotEl.classList].filter(c => c !== 'g-robot')); void robotEl.offsetWidth; robotEl.classList.add(map[k]);
      const R = r.mode === 'skin' ? skinRect() : slotRect(k === 'abil' ? 'tool' : k === 'perf' ? 'move' : k);
      if (k === 'move' || k === 'perf') dust(R.x + R.w / 2, R.y + R.h * (r.mode === 'skin' ? 0.97 : 1), mv === 'wheel' ? 18 : 10);
      if ((k === 'tool' || k === 'abil') && tl !== 'claw') { const d = document.createElement('div'); d.className = tl === 'camera' ? 'flash' : 'radar'; d.style.left = R.x + R.w * (r.mode === 'skin' ? 0.75 : 0.85) + 'px'; d.style.top = R.y + R.h * (r.mode === 'skin' ? 0.55 : 0.4) + 'px'; stage.appendChild(d); sc.timeout(() => d.remove(), 1300); SFX.play(tl === 'camera' ? 'spark' : 'beep'); }
      sc.timeout(() => robotEl.classList.remove(map[k]), 1300);
    }
    /* ----- 입자 ----- */
    const P = [];
    function sparks(x, y, n) { for (let i = 0; i < n; i++) { const a = rand(0, 6.28), s = rand(120, 380); P.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 80, life: rand(0.35, 0.7), t: 0, c: pick(['#fff6a8', '#ffd84a', '#9ff3ff', '#ffffff']), r: rand(2, 4.5) }); } }
    function dust(x, y, n) { for (let i = 0; i < n; i++) P.push({ x: x + rand(-60, 60) * unit, y, vx: rand(-90, 90), vy: rand(-60, -10), life: rand(0.4, 0.8), t: 0, c: 'rgba(210,200,180,.8)', r: rand(4, 9), dust: 1 }); }
    sc.loop(dt => {
      fg.clearRect(0, 0, fx.width, fx.height); if (!P.length) return;
      for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; p.t += dt; if (p.t > p.life) { P.splice(i, 1); continue; }
        p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.dust ? 20 : 500) * dt; const a = 1 - p.t / p.life;
        fg.globalAlpha = a; fg.fillStyle = p.c; fg.beginPath(); fg.arc(p.x, p.y, p.r * (p.dust ? 1 + p.t : 1), 0, 6.283); fg.fill(); }
      fg.globalAlpha = 1;
    });

    /* ----- 끌어다 놓기 · 눌러서 고르기 (자유 조립) ----- */
    let drag = null;
    sc.on(app, 'pointerdown', e => { const card = e.target.closest('.pcard[data-part]'); if (!card || done) return; drag = { id: card.dataset.part, card, sx: e.clientX, sy: e.clientY, moved: false, el: null, pid: e.pointerId }; });
    sc.on(window, 'pointermove', e => {
      if (!drag || e.pointerId !== drag.pid) return;
      if (!drag.moved && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 10) { drag.moved = true; const g = RobotArt.partEl(drag.card.querySelector('.pimg').dataset.img, r.color); g.className = 'dragghost'; document.body.appendChild(g); drag.el = g; drag.card.classList.add('lift'); SFX.play('pick'); }
      if (drag.moved) { drag.el.style.left = e.clientX + 'px'; drag.el.style.top = e.clientY + 'px'; const b = stage.getBoundingClientRect(); stage.classList.toggle('near', e.clientX > b.left - 40 && e.clientX < b.right + 40 && e.clientY > b.top - 40 && e.clientY < b.bottom + 40); }
    });
    const endDrag = e => {
      if (!drag || (e.pointerId !== undefined && e.pointerId !== drag.pid)) return;
      const d = drag; drag = null; stage.classList.remove('near'); d.card.classList.remove('lift'); const k = FREE_STEPS[step].k;
      if (!d.moved) { if (e.type === 'pointercancel') return; if (sel === d.id) { install(k, d.id, null); return; } sel = d.id; SFX.play('pick'); renderTray(); renderRobot(); return; }
      const b = stage.getBoundingClientRect(), inStage = e.clientX > b.left - 40 && e.clientX < b.right + 40 && e.clientY > b.top - 40 && e.clientY < b.bottom + 40;
      if (inStage && e.type !== 'pointercancel') { d.el.remove(); install(k, d.id, { x: e.clientX, y: e.clientY }); }
      else { const cb = d.card.getBoundingClientRect(); d.el.classList.add('back'); d.el.style.left = cb.left + cb.width / 2 + 'px'; d.el.style.top = cb.top + cb.height / 2 + 'px'; sc.timeout(() => d.el.remove(), 260); }
    };
    sc.on(window, 'pointerup', endDrag); sc.on(window, 'pointercancel', endDrag);
    sc.on(stage, 'click', e => {
      if (done) return;
      if (r.mode === 'free') { const k = FREE_STEPS[step].k;
        if (sel && PARTS[k]) { const c = $(`.pcard[data-part="${sel}"]`, app), cb = c && c.getBoundingClientRect(); install(k, sel, cb ? { x: cb.left + cb.width / 2, y: cb.top + cb.height / 2 } : null); return; }
        const p = e.target.closest('.part'); if (p) { const i = FREE_STEPS.findIndex(s => s.k === p.dataset.slot); if (i >= 0) { step = i; SFX.play('click'); renderAll(); demo(p.dataset.slot); } } }
      else if (e.target.closest('.part')) { step = 0; renderAll(); }
    });
    sc.on(app, 'keydown', e => { if (e.key === 'Enter' && e.target.classList.contains('pcard') && e.target.dataset.part) { e.preventDefault(); install(FREE_STEPS[step].k, e.target.dataset.part, null); } });

    /* ----- 버튼들 ----- */
    sc.on(app, 'click', e => {
      const t = e.target.closest('[data-k],[data-color],[data-lockc],[data-name],[data-mode],[data-skin],[data-opt]'); if (!t || done && !['map', 'back'].includes(t.dataset.k)) return;
      if (t.dataset.lockc) { SFX.play('miss'); toast(`🔒 ${t.dataset.lockc}를 클리어하면 열려요`, 2400); return; }
      if (t.dataset.mode) { if (r.mode === t.dataset.mode) return; r.mode = t.dataset.mode; sel = null; hist.length = 0; step = firstStep(); SFX.play('click'); renderAll(); saveDraft(); return; }
      if (t.dataset.skin) { chooseSkin(t.dataset.skin); return; }
      if (t.dataset.opt) { const key = t.dataset.opt; if (r[key] !== t.dataset.v) { hist.push({ k: key, v: r[key] }); r[key] = t.dataset.v; } SFX.play('click'); renderAll(); demo(key === 'move' ? 'perf' : 'abil'); saveDraft(); return; }
      if (t.dataset.color !== undefined) { if (r.color !== t.dataset.color) { hist.push({ k: 'color', v: r.color }); r.color = t.dataset.color; SFX.play('spark'); renderRobot(); renderTray(); const R = slotRect('body'); sparks(R.x + R.w / 2, R.y + R.h / 2, 18); robotEl.classList.add('shine'); sc.timeout(() => robotEl.classList.remove('shine'), 700); saveDraft(); } return; }
      if (t.dataset.name) { r.name = t.dataset.name; SFX.play('click'); renderTop(); renderTray(); saveDraft(); return; }
      const k = t.dataset.k;
      if (k === 'step') { if (t.disabled) return; step = +t.dataset.i; sel = null; SFX.play('click'); renderAll(); }
      if (k === 'next') { step = Math.min(step + 1, STEPS().length - 1); sel = null; SFX.play('click'); renderAll(); }
      if (k === 'undo' && hist.length) { const h = hist.pop(); r[h.k] = h.v; SFX.play('click'); const i = STEPS().findIndex(s => s.k === h.k); if (i >= 0 && !r[h.k] && i < step) step = i; renderAll(); saveDraft(); }
      if (k === 'dice') { r.name = pick(NAME_IDEAS.filter(n => n !== r.name)); SFX.play('click'); renderTop(); renderTray(); saveDraft(); }
      if (k === 'finish') { if (!ready()) return; step = STEPS().length - 1; renderAll(); SFX.play('click'); }
      if (k === 'power') powerOn();
      if (k === 'back') { SFX.play('click'); Screens.go(Store.hasGame() ? 'map' : 'title'); }
      if (k === 'map') Screens.go('map');
    });

    /* ----- 완성: 전원이 켜지고 로봇이 살아 움직여요 ----- */
    function powerOn() {
      if (!ready() || powered) return; powered = true; done = true;
      if (!r.name) r.name = pick(NAME_IDEAS);
      Store.data.robot = r.mode === 'skin' ? { mode: 'skin', skin: r.skin, move: r.move, tool: r.tool, name: r.name, body: r.body, head: r.head, color: r.color }
        : { mode: 'free', skin: '', body: r.body, head: r.head, move: r.move, tool: r.tool, color: r.color, name: r.name };
      delete Store.data.draft; Store.save();
      renderAll(); stage.classList.add('powering'); SFX.play('power');
      sc.timeout(() => { const R = r.mode === 'skin' ? skinRect() : slotRect('head'); const glow = document.createElement('div'); glow.className = 'eyeglow';
        Object.assign(glow.style, r.mode === 'skin' ? { left: R.x + R.w * 0.47 + 'px', top: R.y + R.h * 0.38 + 'px', width: R.w * 0.4 + 'px' } : { left: R.x + R.w / 2 + 'px', top: R.y + R.h * 0.5 + 'px', width: R.w + 'px' }); stage.appendChild(glow); SFX.play('beep'); }, 600);
      sc.timeout(() => { stage.classList.remove('powering'); robotEl.classList.add('alive'); const R = r.mode === 'skin' ? skinRect() : slotRect('body'); sparks(R.x + R.w / 2, R.y + R.h * 0.4, 60); SFX.play('clear'); }, 1100);
      sc.timeout(() => {
        tray.innerHTML = `<div class="done-card"><div class="big">🎉</div><h2>${esc(r.name)} 작동 시작!</h2><p>이제 DMZ를 지키러 가요.</p>
          <button class="btn primary huge" data-k="map" data-focus>🗺️ 임무 지도로 ▶</button></div>`;
        $('.bubble', app).innerHTML = `<b>${esc(r.name)}</b>, 반가워! 같이 하천을 깨끗하게 만들자!`;
        const b = $('[data-k=map]', app); b && b.focus();
      }, 1700);
    }
    sc.on(window, 'resize', fit);
    renderTop(); renderTray(); requestAnimationFrame(fit);
    window.__garage = { r, get step() { return STEPS()[step].k; }, slotRect, install, chooseSkin };
  }
});
