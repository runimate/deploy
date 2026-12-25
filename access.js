/* 비밀 키 — 서버(garmin-server/access.py)가 잠겨 있을 때만 키 입력 화면을 띄움. 서버를 쓰는 모든 화면의 <head> 맨 앞에서 불러옴.
   실제로 막는 곳은 서버. 이 파일은 키를 받아 이 브라우저에 기억하고, 기록을 부를 때 함께 보내는 역할.
   DM용 링크: https://runimate.vercel.app/#key=비밀키  → 누르면 입력 없이 바로 열림 (# 뒤는 서버 기록에 남지 않음) */
(function () {
  'use strict';
  var API = 'https://runimate-production.up.railway.app/api/', KEY = 'rm_access', real = window.fetch.bind(window), mem = '', box = null;
  function get() { try { return localStorage.getItem(KEY) || mem; } catch (e) { return mem; } }
  function set(k) { mem = k || ''; try { if (k) localStorage.setItem(KEY, k); else localStorage.removeItem(KEY); } catch (e) {} }

  // 기록을 부르는 요청에 키를 붙이고, 키가 바뀌었거나 없으면 입력 화면을 띄움
  window.fetch = function (url, o) {
    var u = typeof url === 'string' ? url : url && url.url || '';
    if (u.indexOf(API) !== 0 || /\/api\/(access|hit|stats)$/.test(u)) return real(url, o);
    o = Object.assign({}, o); var h = new Headers(o.headers || {}); if (get()) h.set('X-Access-Key', encodeURIComponent(get())); o.headers = h;
    return real(url, o).then(function (r) {
      if (r.status === 403) r.clone().json().then(function (j) { if (j && j.code === 'access_required') { var had = get(); set(''); open_(had ? 'changed' : ''); } }).catch(function () {});
      return r;
    });
  };
  function check(k) {
    return real(API + 'access', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key: k }) })
      .then(function (r) { return r.ok ? 'ok' : r.status === 429 ? 'many' : r.status === 401 ? 'wrong' : 'down'; }, function () { return 'down'; });
  }
  var MSG = {
    wrong: ['키가 맞지 않아요. 다시 확인해주세요.', 'That key isn’t right. Please check it.'],
    changed: ['키가 바뀌었어요. 새 키를 입력해주세요.', 'The key has changed. Please enter the new one.'],
    many: ['여러 번 틀려서 잠시 막혔어요. 10분 뒤에 다시 해주세요.', 'Too many tries. Please wait 10 minutes.'],
    down: ['서버에 연결하지 못했어요. 잠시 후 다시 해주세요.', 'Couldn’t reach the server. Please try again soon.']
  };
  function say(m) { var e = box.querySelector('#rmaErr'), t = MSG[m]; e.textContent = ''; if (!t) return; e.append(t[0], document.createElement('br')); var s = document.createElement('span'); s.lang = 'en'; s.textContent = t[1]; e.append(s); }
  function open_(m) {
    if (!document.body) { document.addEventListener('DOMContentLoaded', function () { open_(m); }); return; }
    if (box) { say(m); return; }
    var css = document.createElement('style');
    css.textContent = '@font-face{font-family:RMAnton;src:url(/fonts/Anton.woff2) format("woff2")}@font-face{font-family:RMInter;src:url(/fonts/Inter.woff2) format("woff2");font-weight:100 900}' +
      '#rma{position:fixed;inset:0;z-index:2147483000;overflow:auto;background:#EFEBE3;color:#111;font:500 16px/1.55 RMInter,-apple-system,"Apple SD Gothic Neo",sans-serif;word-break:keep-all;text-align:left}' +
      '#rma *{box-sizing:border-box;margin:0;letter-spacing:0}#rma .w{max-width:420px;min-height:100%;margin:0 auto;padding:32px 20px 28px;display:flex;flex-direction:column}' +
      '#rma h1{font:400 clamp(64px,21vw,92px)/1 RMAnton,sans-serif;margin:0 0 auto;padding-bottom:36px}#rma h2{font-size:26px;line-height:1.3;font-weight:800;margin-bottom:10px}#rma .en{color:#5E5A52;font-size:14px;margin-top:6px}' +
      '#rma form{margin-top:24px}#rma label{display:block;font-weight:700;font-size:14px;margin-bottom:8px}#rma input{display:block;width:100%;height:56px;padding:0 14px;border:2px solid #111;border-radius:0;background:#fff;color:#111;font:700 18px RMInter,sans-serif;text-transform:uppercase;-webkit-appearance:none}' +
      '#rma button,#rma a{display:flex;align-items:center;justify-content:center;width:100%;height:56px;margin-top:10px;border:2px solid #111;border-radius:0;font:800 16px RMInter,sans-serif;text-decoration:none;cursor:pointer}#rma button{background:#FC4C02;color:#111}#rma button[disabled]{opacity:.5}#rma a{background:none;color:#111}' +
      '#rma input:focus-visible,#rma button:focus-visible,#rma a:focus-visible{outline:3px solid #FC4C02;outline-offset:3px}#rmaErr{color:#B3261E;font-weight:700;font-size:14px;margin-top:10px!important}#rmaErr span{font-weight:500}';
    document.head.appendChild(css);
    box = document.createElement('div'); box.id = 'rma'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-labelledby', 'rmaT'); box.setAttribute('translate', 'no');
    box.innerHTML = '<div class="w"><h1 lang="en">RUNIMATE</h1><div><h2 id="rmaT">비밀 키가 있는 분만<br>사용할 수 있어요</h2><p>인스타그램 @runarchive.js로 DM을 보내면 키를 알려드려요.</p><p class="en" lang="en">RUNIMATE is open to key holders only. DM @runarchive.js on Instagram to get a key.</p></div>' +
      '<form><label for="rmaK">비밀 키 / Access key</label><input id="rmaK" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="40" required><p id="rmaErr" role="alert"></p><button>들어가기 / Enter</button><a href="https://www.instagram.com/runarchive.js" target="_blank" rel="noopener">DM 보내러 가기 / Open Instagram</a></form></div>';
    document.body.appendChild(box); document.documentElement.style.overflow = 'hidden'; say(m);
    var input = box.querySelector('input'), btn = box.querySelector('button');
    box.querySelector('form').addEventListener('submit', function (ev) {
      ev.preventDefault(); var k = input.value.trim(); if (!k) return; btn.disabled = true; say('');
      check(k).then(function (r) { btn.disabled = false; if (r === 'ok') { set(k); close_(); } else { say(r); input.focus(); } });
    });
  }
  function close_() { if (box) { box.remove(); box = null; document.documentElement.style.overflow = ''; } }

  var m = /[#&]key=([^&]+)/.exec(location.hash), link = '';
  if (m) { try { link = decodeURIComponent(m[1]).trim(); } catch (e) {} history.replaceState(history.state, '', location.pathname + location.search); }
  if (link) check(link).then(function (r) { if (r === 'ok') set(link); else if (!get()) open_(r); });
  else if (!get()) real(API + 'access').then(function (r) { return r.json(); }).then(function (j) { if (j.locked) open_(''); }).catch(function () {}); // 서버가 느리면 화면은 열어 두고, 기록을 부를 때 서버가 막음
})();
