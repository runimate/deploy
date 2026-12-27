/* 사용량 집계 — 횟수만 보냄. 이름·이메일·운동 기록·기기 번호는 보내지 않음.
   visitor: 이 브라우저의 오늘 첫 방문 (localStorage에 날짜만 남김) · visit: 탭을 열 때마다 화면별 한 번 · save: 저장 버튼과 고른 템플릿
   기록 불러오기 성공/실패는 서버가 직접 셈 (garmin-server/stats.py). 보기: /stats/ */
(function () {
  'use strict';
  var URL_ = 'https://runimate-production.up.railway.app/api/hit';
  var page = location.pathname.indexOf('/wrapped') === 0 ? 'WRAPPED' : /^\/key(\/|$)/.test(location.pathname) ? 'KEY' : 'MAIN'; // KEY: 비밀 키 안내 페이지
  function hit(e, k) {
    k = String(k).replace(/[^A-Za-z0-9 .+_-]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 40); if (!k) return;
    var body = JSON.stringify({ e: e, k: k });
    try { if (navigator.sendBeacon && navigator.sendBeacon(URL_, body)) return; } catch (x) {}
    try { fetch(URL_, { method: 'POST', body: body, keepalive: true }).catch(function () {}); } catch (x) {}
  }
  function once(store, key, val, fn) { // 저장 공간을 못 쓰는 브라우저에서는 세지 않음
    try { if (store.getItem(key) === val) return; store.setItem(key, val); fn(); } catch (x) {}
  }
  var today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10); // 한국 날짜
  try { // 키 페이지 방문자는 따로 셈 (전체 방문자에는 앱에 들어왔을 때만 포함)
    if (page === 'KEY') once(localStorage, 'rm_stat_key', today, function () { hit('visitor', 'KEY'); });
    else once(localStorage, 'rm_stat_day', today, function () { hit('visitor', 'ALL'); });
  } catch (x) {}
  try { once(sessionStorage, 'rm_stat_' + page, today, function () { hit('visit', page); }); } catch (x) {}

  if (page === 'KEY') { // 키 복사 · 바로 열기를 누른 횟수
    document.addEventListener('click', function (ev) {
      var b = ev.target.closest && ev.target.closest('#copy,#go'); if (b) hit('visit', b.id === 'copy' ? 'KEY COPY' : 'KEY OPEN');
    }, true);
    return;
  }

  function pressed(sel) { var b = document.querySelector(sel); return b ? b.textContent.trim() : ''; }
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest && ev.target.closest('button'); if (!b) return;
    var kind = { btnVideo: 'video', btnImage: 'image', btnTplVid: 'video', btnTplImg: 'image', btnVideoCarousel: 'video', btnVideoAll: 'video', svVid: 'video', btnSaveAll: 'image', svImg: 'image' }[b.id];
    if (!kind) return;
    if (page === 'WRAPPED') {
      var seg = document.getElementById('sportSeg'); if (seg && seg.classList.contains('hidden')) return; // 예시 기록은 저장되지 않음
      hit('save', 'WRAPPED ' + pressed('[data-tpl][aria-pressed="true"]') + ' ' + kind);
    } else {
      var free = document.querySelector('#feModeWrap [data-em="free"][aria-pressed="true"]');
      hit('save', 'MAIN ' + (free ? 'FREE MODE' : pressed('#layoutChips [aria-pressed="true"]').replace(/\s*CUTOUT$/, '')) + ' ' + kind);
    }
  }, true);
})();
