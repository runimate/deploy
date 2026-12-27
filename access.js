/* 비밀 키 — 연말 결산만 잠금. 메인의 연말 결산 버튼을 누르거나 /wrapped/ 주소로 바로 들어오면 키 창을 띄움.
   실제로 막는 곳은 서버(garmin-server/access.py). 이 파일은 키를 받아 이 브라우저에 기억하고, 기록을 부를 때 함께 보내는 역할.
   DM용 링크: https://runimate.vercel.app/wrapped/#key=비밀키  → 누르면 입력 없이 바로 열림 (# 뒤는 서버 기록에 남지 않음) */
(function () {
  'use strict';
  var API = 'https://runimate-production.up.railway.app/api/', KEY = 'rm_access', real = window.fetch.bind(window), mem = '', box = null, next = '', want = false;
  var inside = /\/wrapped\//.test(location.pathname); // 연말 결산 페이지 안인지 (아니면 메인)
  function get() { try { return localStorage.getItem(KEY) || mem; } catch (e) { return mem; } }
  function set(k) { mem = k || ''; try { if (k) localStorage.setItem(KEY, k); else localStorage.removeItem(KEY); } catch (e) {} }

  // 기록을 부르는 요청에 키를 붙이고, 키가 바뀌었거나 없으면 입력 화면을 띄움
  window.fetch = function (url, o) {
    var u = typeof url === 'string' ? url : url && url.url || '';
    if (u.indexOf(API) !== 0 || !/\/api\/year$/.test(u)) return real(url, o);
    o = Object.assign({}, o); var h = new Headers(o.headers || {}); if (get()) h.set('X-Access-Key', encodeURIComponent(get())); o.headers = h;
    return real(url, o).then(function (r) {
      if (r.status === 403) r.clone().json().then(function (j) { if (j && j.code === 'access_required') { var had = get(); set(''); open_(had ? 'changed' : ''); } }).catch(function () {});
      return r;
    });
  };
  var OLD = ['RUNBWSPPGDJ']; // 예전 키 (기호 빼고 대문자). 키를 바꿀 때마다 여기에 추가하면 '키가 변경되었어요' 안내가 뜸. 서버에 묻지 않아 틀린 횟수에도 안 들어감
  function check(k) {
    if (OLD.indexOf(String(k).toUpperCase().replace(/[^A-Z0-9]/g, '')) >= 0) return Promise.resolve('changed');
    return real(API + 'access', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key: k }) })
      .then(function (r) { return r.ok ? 'ok' : r.status === 429 ? 'many' : r.status === 401 ? 'wrong' : 'down'; }, function () { return 'down'; });
  }
  var MSG = {
    wrong: ['키가 맞지 않아요. 다시 확인해주세요.', 'That key isn’t right. Please check it.'],
    changed: ['키가 변경되었어요. @runarchive.js 프로필에서 새 키를 확인해주세요.', 'The key has changed. Check the @runarchive.js profile for the new one.'],
    many: ['여러 번 틀려서 잠시 막혔어요. 10분 뒤에 다시 해주세요.', 'Too many tries. Please wait 10 minutes.'],
    down: ['서버에 연결하지 못했어요. 잠시 후 다시 해주세요.', 'Couldn’t reach the server. Please try again soon.']
  };
  function say(m) { var e = box.querySelector('#rmaErr'), t = MSG[m]; e.textContent = ''; if (!t) return; e.append(t[0], document.createElement('br')); var s = document.createElement('span'); s.lang = 'en'; s.textContent = t[1]; e.append(s); }
  function open_(m) {
    want = true;
    if (!document.body) { document.addEventListener('DOMContentLoaded', function () { if (want) open_(m); }); return; } // 그 사이 닫혔으면 띄우지 않음
    if (box) { say(m); return; }
    var css = document.createElement('style');
    css.textContent = '@font-face{font-family:RMAnton;src:url(/fonts/Anton.woff2) format("woff2")}@font-face{font-family:RMInter;src:url(/fonts/Inter.woff2) format("woff2");font-weight:100 900}' +
      '#rma{position:fixed;inset:0;z-index:2147483000;overflow:auto;background:#EFEBE3;color:#111;font:500 16px/1.55 RMInter,-apple-system,"Apple SD Gothic Neo",sans-serif;word-break:keep-all;text-align:left}' +
      '#rma *{box-sizing:border-box;margin:0;letter-spacing:0}#rma .w{max-width:420px;min-height:100%;margin:0 auto;padding:32px 20px 28px;display:flex;flex-direction:column}' +
      '#rma h1{font:400 clamp(64px,21vw,92px)/1 RMAnton,sans-serif;margin:0 0 auto;padding-bottom:36px}#rma h2{font-size:26px;line-height:1.3;font-weight:800;margin-bottom:10px}#rma .en{color:#5E5A52;font-size:14px;margin-top:6px}' +
      '#rma form{margin-top:24px}#rma label{display:block;font-weight:700;font-size:14px;margin-bottom:8px}#rma input{display:block;width:100%;height:56px;padding:0 14px;border:2px solid #111;border-radius:0;background:#fff;color:#111;font:700 18px RMInter,sans-serif;text-transform:uppercase;-webkit-appearance:none}' +
      '#rma button,#rma a{display:flex;align-items:center;justify-content:center;width:100%;height:56px;margin-top:10px;border:2px solid #111;border-radius:0;font:800 16px RMInter,sans-serif;text-decoration:none;cursor:pointer}#rma button{background:#FC4C02;color:#111}#rma button[disabled]{opacity:.5}#rma a{background:none;color:#111}#rma .dm{margin-top:20px}#rma a{margin-top:14px}#rma a.back{height:44px;margin-top:6px;border:0;font-size:14px;text-decoration:underline;text-underline-offset:3px}' +
      '#rma input:focus-visible,#rma button:focus-visible,#rma a:focus-visible{outline:3px solid #FC4C02;outline-offset:3px}#rmaErr{color:#B3261E;font-weight:700;font-size:14px;margin-top:10px!important}#rmaErr span{font-weight:500}';
    document.head.appendChild(css);
    box = document.createElement('div'); box.id = 'rma'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-labelledby', 'rmaT'); box.setAttribute('translate', 'no');
    box.innerHTML = '<div class="w"><h1 lang="en">RUNIMATE</h1><div><h2 id="rmaT">연말 결산을 열려면<br>비밀 키가 필요해요</h2><p class="en" lang="en">Year in Running needs an access key.</p></div>' +
      '<form><label for="rmaK">비밀 키 / Access key</label><input id="rmaK" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="40" required><p id="rmaErr" role="alert"></p><button>들어가기 / Enter</button><p class="dm"><b>@runarchive.js</b>를 팔로우하고 프로필에서 비밀 키를 확인해주세요.</p><p class="en" lang="en">Follow @runarchive.js on Instagram and check the profile for the access key.</p><a href="https://www.instagram.com/runarchive.js" target="_blank" rel="noopener">@runarchive.js 열기 / Open Instagram</a><a class="back" href="' + (location.pathname.indexOf('/beta/') === 0 ? '/beta/' : '/') + '">메인으로 / Back</a></form></div>';
    document.body.appendChild(box); document.documentElement.style.overflow = 'hidden'; say(m);
    box.querySelector('.back').addEventListener('click', function (ev) { if (!inside) { ev.preventDefault(); close_(); } }); // 메인에서 띄운 창은 닫기만
    var input = box.querySelector('input'), btn = box.querySelector('button');
    box.querySelector('form').addEventListener('submit', function (ev) {
      ev.preventDefault(); var k = input.value.trim(); if (!k) return; btn.disabled = true; say('');
      check(k).then(function (r) { btn.disabled = false; if (r === 'ok') { set(k); if (next) location.href = next; else close_(); } else { say(r); input.focus(); } });
    });
  }
  function close_() { want = false; if (box) { box.remove(); box = null; document.documentElement.style.overflow = ''; } }

  var m = /[#&]key=([^&]+)/.exec(location.hash), link = '';
  if (m) { try { link = decodeURIComponent(m[1]).trim(); } catch (e) {} history.replaceState(history.state, '', location.pathname + location.search); }
  function gate() { // 잠겨 있으면 키 창을 유지하고, 전체 공개 상태면 바로 닫음
    open_('');
    real(API + 'access').then(function (r) { return r.json(); }).then(function (j) { if (!j.locked) close_(); }).catch(function () {});
  }
  if (link) check(link).then(function (r) { if (r === 'ok') { set(link); close_(); } else if (inside && !get()) open_(r); });
  else if (inside && !get()) gate();

  // 메인: 연말 결산 버튼을 누르면 이동하기 전에 키 창
  if (!inside) document.addEventListener('click', function (ev) {
    var a = ev.target.closest && ev.target.closest('a[href*="/wrapped/"]'); if (!a || get()) return;
    ev.preventDefault(); next = a.href;
    open_('');
    real(API + 'access').then(function (r) { return r.json(); }).then(function (j) { if (!j.locked) location.href = next; }).catch(function () {});
  });
  if (!inside) document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') close_(); });
})();
