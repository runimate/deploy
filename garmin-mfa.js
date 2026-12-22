/* 가민 로그인 + 2단계 인증(2FA) 인증번호 단계 — 메인 앱과 런말정산이 함께 씀
   - 비밀번호·인증번호는 저장하지 않음. 인증을 마친 로그인만 암호화된 값으로 이 탭(sessionStorage)에 보관
   - opt: { url, body() → 함께 보낼 값, done(json), err(문구), busy(버튼, 켜기/끄기), t(한국어, 영어) } */
window.RM_GARMIN = function (opt) {
  var $ = function (id) { return document.getElementById(id); };
  var t = opt.t || function (ko) { return ko; };
  var KEY = 'rm_garmin_session', KEEP = 5.5 * 3600 * 1000, ticket = null, who = '';

  function saved() {
    try { var o = JSON.parse(sessionStorage.getItem(KEY) || 'null'); if (o && o.s && o.exp > Date.now()) return o; } catch (e) {}
    return null;
  }
  function keep(s, email) {
    try { if (s) sessionStorage.setItem(KEY, JSON.stringify({ s: s, email: email, exp: Date.now() + KEEP })); else sessionStorage.removeItem(KEY); } catch (e) {}
  }
  function step(name) { // login = 로그인 칸, mfa = 인증번호 칸, done = 로그인 완료 표시
    $('gLogin').classList.toggle('hidden', name !== 'login');
    $('gMfa').classList.toggle('hidden', name !== 'mfa');
    $('gDone').classList.toggle('hidden', name !== 'done');
    if (name === 'mfa') { $('gCode').value = ''; $('gCode').focus(); }
    if (name === 'done') { $('gPw').value = ''; $('gWho').textContent = who; }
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
      var body = Object.assign({ mfa: true }, opt.body(), login);
      var res = await fetch(opt.url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      var json = await res.json().catch(function () { return {}; });
      if (json.needsMfa) { ticket = json.ticket; keep(null); $('gPw').value = ''; step('mfa'); return; }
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
  $('btnGarmin').addEventListener('click', function () {
    var email = $('gEmail').value.trim(), pw = $('gPw').value;
    if (!email || !pw) { opt.err(t('이메일과 비밀번호를 입력해주세요.', 'Enter your email and password.')); return; }
    who = email; send(this, { email: email, password: pw });
  });
  $('btnMfa').addEventListener('click', function () {
    var code = $('gCode').value.replace(/\s/g, '');
    if (!code) { opt.err(t('인증번호를 입력해주세요.', 'Enter the code.')); return; }
    send(this, { ticket: ticket, code: code });
  });
  $('gCode').addEventListener('keydown', function (e) { if (e.key === 'Enter' && !$('btnMfa').disabled) $('btnMfa').click(); });
  $('btnMfaBack').addEventListener('click', function () { ticket = null; opt.err(''); step('login'); });
  $('btnGarminRe').addEventListener('click', function () {
    var o = saved();
    if (!o) { keep(null); step('login'); opt.err(message('session_expired')); return; }
    who = o.email; send(this, { session: o.s });
  });
  $('btnGarminOut').addEventListener('click', function () { keep(null); who = ''; $('gEmail').value = ''; opt.err(''); step('login'); $('gEmail').focus(); });
  var first = saved(); // 새로고침하거나 런말정산으로 넘어와도 로그인 상태를 그대로 보여줌
  if (first) { who = first.email; step('done'); } else step('login');
};
