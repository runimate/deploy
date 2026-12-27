// 스트라바 하루 한도 공지: 화면 맨 위(로고보다 위)에 띄움. 한도가 풀리는 때(매일 오전 9시)가 지나면 저절로 사라짐
//  - 모두에게 띄우기: 아래 LIMIT_UNTIL에 풀리는 시각을 적음 (한국 시간 +09:00). 끄려면 빈 칸 ''
//  - 하루 한도 오류를 직접 만난 사람에게는 날짜와 상관없이 자동으로 뜸
var LIMIT_UNTIL = '2026-12-28T09:00:00+09:00';
function nextReset() { var d = new Date(); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 1); }
window.RM_STRAVA_LIMIT = function (until) {
  var left = until - Date.now(), wrap = document.querySelector('.wrap'); if (!(left > 0) || !wrap || document.getElementById('limitTop')) return;
  var b = document.createElement('div'); b.id = 'limitTop'; b.setAttribute('role', 'status'); b.setAttribute('translate', 'no');
  b.style.cssText = 'margin:0 0 14px;padding:14px;background:#111;color:#EFEBE3;border-left:6px solid #FC4C02;word-break:keep-all';
  [['ko', '오늘 스트라바 이용 한도를 다 썼어요. 매일 오전 9시(한국 시간)에 다시 열려요.', '700 15px/1.45', '#EFEBE3', '0'], ['en', 'Today\'s Strava limit is used up. It resets at 00:00 UTC (9:00 AM KST).', '500 12px/1.45', '#BDB8AE', '5px']].forEach(function (t) {
    var p = document.createElement('p'); p.lang = t[0]; p.textContent = t[1]; p.style.cssText = 'margin:' + t[4] + ' 0 0;color:' + t[3] + ';font:' + t[2] + ' RMInter,-apple-system,sans-serif'; b.appendChild(p);
  });
  wrap.insertBefore(b, wrap.firstChild);
  var old = document.querySelector('.notice'), was = old && old.hidden; if (old) old.hidden = true; // 접속 안내 배너와 겹치지 않게
  setTimeout(function () { b.remove(); if (old) old.hidden = was; }, Math.min(left, 2e9));
};
if (LIMIT_UNTIL) window.RM_STRAVA_LIMIT(Date.parse(LIMIT_UNTIL));

/* 기록 불러오기 로그인 화면 — 스트라바·가민·코로스가 같은 모양과 순서를 씀 (메인 앱과 런말정산 공용)
   로그인 칸/연결 버튼 → (가민 2단계 인증이면 인증번호) → "○○ 로그인 완료" 표시 + 다시 불러오기 + 다른 계정으로 로그인
   - 비밀번호·인증번호는 저장하지 않음. 로그인 유지 값은 이 탭(sessionStorage)에만 보관

   RM_LOGIN: 아이디·비밀번호로 로그인하는 가민·코로스
   opt: { id: 'g'|'c', btn: 'Garmin'|'Coros', url, body() → 함께 보낼 값, done(json), err(문구), busy(버튼, 켜기/끄기), t(한국어, 영어) } */
window.RM_LOGIN = function (opt) {
  var $ = function (id) { return document.getElementById(id); };
  var t = opt.t || function (ko) { return ko; };
  var P = opt.id, B = 'btn' + opt.btn, mfa = opt.btn === 'Garmin'; // g + Garmin, c + Coros
  var KEY = 'rm_' + opt.btn.toLowerCase() + '_session', KEEP = 5.5 * 3600 * 1000, ticket = null, who = '';

  function saved() {
    try { var o = JSON.parse(sessionStorage.getItem(KEY) || 'null'); if (o && o.s && o.exp > Date.now()) return o; } catch (e) {}
    return null;
  }
  function keep(s, email) {
    try { if (s) sessionStorage.setItem(KEY, JSON.stringify({ s: s, email: email, exp: Date.now() + KEEP })); else sessionStorage.removeItem(KEY); } catch (e) {}
  }
  function step(name) { // login = 로그인 칸, mfa = 인증번호 칸, done = 로그인 완료 표시
    $(P + 'Login').classList.toggle('hidden', name !== 'login');
    if (mfa) $('gMfa').classList.toggle('hidden', name !== 'mfa');
    $(P + 'Done').classList.toggle('hidden', name !== 'done');
    if (name === 'mfa') { $('gCode').value = ''; $('gCode').focus(); }
    if (name === 'done') { $(P + 'Pw').value = ''; $(P + 'Who').textContent = who; }
  }
  function message(code) {
    if (code === 'mfa_invalid') return t('인증번호가 맞지 않아요. 다시 확인해주세요.', 'That code didn\'t work. Please check it and try again.');
    if (code === 'mfa_expired') return t('인증 시간이 지났어요. 다시 로그인해주세요.', 'The code step timed out. Please sign in again.');
    if (code === 'session_expired') return t('로그인이 만료됐어요. 비밀번호를 다시 입력해주세요.', 'Your sign-in expired. Please enter your password again.');
    if (code === 'rate_limited') return t('가민 로그인 시도가 많아 잠시 막혔어요. 몇 분 뒤에 다시 시도해주세요.', 'Garmin is limiting sign-ins right now. Please try again in a few minutes.');
    if (code === 'login_failed') return t('로그인에 실패했어요. 이메일·비밀번호를 확인해주세요.', 'Sign-in failed. Check your email and password.');
    return t('서버 연결에 실패했어요. 잠시 후 다시 시도해주세요.', 'Could not reach the server. Please try again shortly.');
  }
  async function send(btn, login) {
    opt.busy(btn, true); opt.err('');
    try {
      var body = Object.assign(mfa ? { mfa: true } : { keep: true }, opt.body(), login);
      var res = await fetch(opt.url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      var json = await res.json().catch(function () { return {}; });
      if (json.needsMfa) { ticket = json.ticket; keep(null); $(P + 'Pw').value = ''; step('mfa'); return; }
      if (!res.ok || !json.success) {
        if (json.code === 'session_expired') { keep(null); step('login'); }
        if (json.code === 'mfa_expired') { ticket = null; step('login'); }
        opt.err(message(json.code)); return;
      }
      ticket = null; keep(json.session, who); step('done');
      delete json.session;
      opt.done(json);
    } catch (e) { console.error(e); opt.err(message()); }
    finally { opt.busy(btn, false); }
  }
  $(B).addEventListener('click', function () {
    var email = $(P + 'Email').value.trim(), pw = $(P + 'Pw').value;
    if (!email || !pw) { opt.err(t('이메일과 비밀번호를 입력해주세요.', 'Enter your email and password.')); return; }
    who = email; send(this, { email: email, password: pw });
  });
  if (mfa) {
    $('btnMfa').addEventListener('click', function () {
      var code = $('gCode').value.replace(/\s/g, '');
      if (!code) { opt.err(t('인증번호를 입력해주세요.', 'Enter the code.')); return; }
      send(this, { ticket: ticket, code: code });
    });
    $('gCode').addEventListener('keydown', function (e) { if (e.key === 'Enter' && !$('btnMfa').disabled) $('btnMfa').click(); });
    $('btnMfaBack').addEventListener('click', function () { ticket = null; opt.err(''); step('login'); });
  }
  $(B + 'Re').addEventListener('click', function () {
    var o = saved();
    if (!o) { keep(null); step('login'); opt.err(message('session_expired')); return; }
    who = o.email; send(this, { session: o.s });
  });
  $(B + 'Out').addEventListener('click', function () { keep(null); who = ''; $(P + 'Email').value = ''; opt.err(''); step('login'); $(P + 'Email').focus(); });
  var first = saved(); // 새로고침하거나 런말정산으로 넘어와도 로그인 상태를 그대로 보여줌
  if (first) { who = first.email; step('done'); } else step('login');
};

/* RM_STRAVA: 스트라바 사이트에서 승인하고 돌아오는 방식
   opt: { url, body(), done(json), err, busy, t, auth() → 스트라바 승인 화면으로 이동 }
   돌려주는 값: { code(승인코드) → 돌아온 뒤 불러오기, token() } */
window.RM_STRAVA = function (opt) {
  var $ = function (id) { return document.getElementById(id); };
  var t = opt.t || function (ko) { return ko; }, KEY = 'runimate_strava_token';
  // 연말 결산은 1년 기록을 한 번에 다 받으므로, 받은 뒤 서버가 스트라바 연결을 바로 끊음 (앱의 최대 연결 인원을 아끼려고)
  var once = /\/api\/year$/.test(opt.url), REL = 'runimate_strava_released';
  function rel(name) { // 끊은 뒤에도 '로그인 완료' 표시는 유지. 인자 없이 부르면 읽기, null이면 지움
    try { if (name === undefined) return once ? sessionStorage.getItem(REL) : null; if (name === null) sessionStorage.removeItem(REL); else sessionStorage.setItem(REL, name); } catch (e) {}
    return null;
  }
  function saved() {
    try { var o = JSON.parse(sessionStorage.getItem(KEY) || 'null'); if (o && o.t && (!o.exp || o.exp * 1000 > Date.now() + 60000)) return o; } catch (e) {}
    return null;
  }
  function keep(o) { try { if (o) sessionStorage.setItem(KEY, JSON.stringify(o)); else sessionStorage.removeItem(KEY); } catch (e) {} }
  // 단위(km/마일)는 이 브라우저에 30일 기억해서 스트라바를 한 번 덜 부름. 다른 계정으로 로그인하면 지움
  function units(v) {
    try { if (v === null) localStorage.removeItem('rm_strava_units'); else if (v) localStorage.setItem('rm_strava_units', JSON.stringify([v, Date.now()]));
      else { var a = JSON.parse(localStorage.getItem('rm_strava_units') || 'null'); if (a && Date.now() - a[1] < 30 * 864e5) return { units: a[0] }; } } catch (e) {}
    return {};
  }
  function show() {
    var o = saved(), r = rel(), on = !!o || r !== null;
    $('sLogin').classList.toggle('hidden', on); $('sDone').classList.toggle('hidden', !on);
    $('sWho').textContent = o && o.name || r || '';
  }
  function expired() { keep(null); show(); opt.err(t('스트라바 연결이 만료됐어요. 다시 연결해주세요.', 'Your Strava connection expired. Please reconnect.')); }
  async function send(btn, login) {
    opt.busy(btn, true); opt.err('');
    try {
      var res = await fetch(opt.url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.assign({}, opt.body(), once ? { release: true } : {}, units(), login)) });
      var json = await res.json().catch(function () { return {}; });
      if (res.status === 401 && login.token) { expired(); return; }
      if (!res.ok || !json.success) throw new Error(json.message || 'server ' + res.status);
      var o = json.token ? { t: json.token, exp: json.tokenExpiresAt || 0 } : saved();
      if (json.released) { keep(null); rel(json.name || ''); }
      else if (o) { o.name = json.name || o.name || ''; keep(o); }
      if (json.units) units(json.units);
      show(); opt.done(json);
    } catch (e) {
      console.error(e);
      // 스트라바가 앱 전체에 거는 호출 한도(429). 재시도할수록 한도를 더 쓰므로 기다리라고 안내
      if (/429 daily/.test(String(e && e.message))) { window.RM_STRAVA_LIMIT(nextReset()); opt.err('오늘 스트라바 이용 한도를 다 썼어요. 매일 오전 9시(한국 시간)에 다시 열려요. / Today\'s Strava limit is used up. It resets at 00:00 UTC (9:00 AM KST).'); }
      else if (/\b429\b/.test(String(e && e.message))) opt.err('지금 이용자가 많아 스트라바 호출 한도에 도달했어요. 15분쯤 뒤에 다시 시도해주세요. / Strava request limit reached due to high traffic. Please try again in about 15 minutes.');
      else opt.err(t('스트라바 기록을 불러오지 못했어요. 다시 연결해주세요.', 'Could not load Strava activities. Please reconnect.'));
    }
    finally { opt.busy(btn, false); }
  }
  $('btnStrava').addEventListener('click', function () { opt.auth(); });
  $('btnStravaRe').addEventListener('click', function () { var o = saved(); if (!o) { if (rel() !== null) opt.auth(); else expired(); return; } send(this, { token: o.t }); }); // 끊은 뒤 다시 불러오기는 스트라바 승인부터
  $('btnStravaOut').addEventListener('click', function () { keep(null); rel(null); units(null); opt.err(''); show(); });
  show();
  return { code: function (c) { keep(null); rel(null); show(); return send($('btnStrava'), { code: c }); }, token: function () { var o = saved(); return o ? o.t : null; } };
};

/* 사용량 집계(stat.js)는 모든 화면이 함께 쓰는 이 파일에서 불러옴. 베타와 로컬에서는 세지 않음 */
if (location.hostname === 'runimate.vercel.app' && !/^\/(beta|test)\//.test(location.pathname)) {
  var statJs = document.createElement('script'); statJs.src = '/stat.js'; statJs.async = true; document.head.appendChild(statJs);
}
