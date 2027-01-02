/* 메인 MONTHLY의 월말 결산 디자인 (STICKER · EARTH · PEAKS · GLYPH · DROP). 그림은 연말 결산 엔진(wrapped/ 폴더)을 month 옵션으로 함께 씀
   파일이 커서 MONTHLY를 처음 누를 때 받음. index.html의 Lay.mdrop / mglyph / mearth 가 이 파일을 부름 */
(function () {
  'use strict';
  var HERE = document.currentScript.src.replace(/[^\/]*$/, ''), ready = false, going = null, BG = { black: '#000000', white: '#FFFFFF', gray: '#3D3D3D' }, FULL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  function js(src) { return new Promise(function (ok, no) { var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = function () { s.remove(); no(new Error(src)); }; document.head.appendChild(s); }); }
  function load() {
    if (going) return going; var W = HERE + 'wrapped/';
    going = Promise.all([js(W + 'record.js?v=8').then(function () { return window.RMW_REC.ready; }), js(W + 'routes.js?v=22')]).then(function () { return Promise.all([js(W + 'ball3d.js?v=1'), js(W + 'play.js?v=3'), js(W + 'demo.js'), js('/lib/earcut.js').then(function () { return js(W + 'atlas.js?v=25'); }), js(W + 'globe.js'), js(W + 'face.js?v=2'), js(W + 'summit.js?v=40').then(function () { return window.RMW_SUMMIT.pics(); }), js(HERE + 'stickers.js?v=4').then(faces), document.fonts.load('40px RMEX', 'KM0123456789'), document.fonts.load('700 40px RMHelv', 'September0123456789'), document.fonts.load('400 12px "Space Mono"', 'ABC0123').catch(function () {}), document.fonts.load('700 17px "Space Mono"', 'ABC0123').catch(function () {})]); })
      .then(function () { ready = true; }).catch(function (e) { going = null; throw e; });
    return going;
  }
  // 스티커마다 다른 글꼴
  function faces() { var F = { SKEX: 'EX', SKAnton: 'Anton', SKGothic: 'Gothic', SKMarker: 'Marker', SKSpeed: 'Speed', SKToma: 'toma', SKPace: 'paceon', SKFutura: 'futura', SKBebas: 'n-bebas', SKRusso: 'n-russo', SKLCD: 'LCD', SKOpera: 'Opera' }; return Promise.all(Object.keys(F).map(function (k) { var f = new FontFace(k, 'url(/fonts/' + F[k] + '.woff2)'); document.fonts.add(f); return f.load(); })); }
  // 화면 자리: 540 기준. 릴스는 아래 프로필과 오른쪽 버튼에 가리지 않게 왼쪽 위로 조금 옮김
  function view(f) { return f.id === 'F' ? { x: 0, y: 0, w: 540, h: 720 } : f.id === 'R' ? { x: 19, y: -98, w: 540, h: 960 } : { x: 0, y: -120, w: 540, h: 960 }; }
  function sample(recs) { // 기록을 불러오기 전 예시: 코스 모양만 빌려 씀
    var T = window.RMW_DEMO(2026).data.filter(function (r) { return r.track; }); return recs.map(function (r, i) { return Object.assign({}, r, { ll: T[(i * 7 + 3) % T.length].track }); });
  }
  function rows(M, demo) { return (demo ? sample(M.recs) : M.recs).map(function (r) { var ll = r.ll && r.ll.length > 1 ? r.ll : null; return { d: String(r.date).replace(/\./g, '-'), t: r.startTime || '', km: r.km, sec: r.timeSec, elev: r.elevGain || 0, sport: r.type === 'run' ? 'Run' : r.type, ride: false, ll: ll, p: ll ? window.RMW_ROUTES.shape(ll) : null }; }); }
  function opts(M, o) { // 기록은 이미 사용자 단위(마일이면 마일·피트)로 바뀌어 있음
    var n = new Date(), hike = M.recs.some(function (r) { return r.type === 'hike'; }), run = M.recs.some(function (r) { return r.type !== 'hike'; });
    return { u: o.mi ? { d: 1, dl: 'MI', e: 1, el: 'FT' } : { d: 1, dl: 'KM', e: 1, el: 'M' }, noun: hike ? (run ? 'activities' : 'hikes') : 'runs', year: M.y, month: M.m - 1, lastDay: !o.demo && M.y === n.getFullYear() && M.m === n.getMonth() + 1 ? n.getDate() : 0 };
  }
  function keyOf(M, o) { var a = 0; M.recs.forEach(function (r) { a = (a * 31 + Math.round(r.km * 1000) + r.timeSec) % 1e9; }); return [M.key, M.recs.length, a, o.mi, o.demo].join('|'); }
  function inV(c, f, V, fn) { c.save(); c.scale(f.W / 540, f.W / 540); c.translate(-V.x, -V.y); c.beginPath(); c.rect(V.x, V.y, V.w, V.h); c.clip(); fn(); c.restore(); }
  function plain(c, V, tone, name, msg) { var fg = tone === 'white' ? '#111111' : '#FFFFFF', x = V.x + V.w / 2, y = V.y + V.h / 2; c.fillStyle = BG[tone] || BG.black; c.fillRect(V.x, V.y, V.w, V.h); c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.font = '700 80px RMHelv, Arial, sans-serif'; c.fillText(name.charAt(0) + name.slice(1).toLowerCase(), x, y); c.font = '700 15px "Space Mono", ui-monospace, monospace'; c.fillText(msg, x, y + 34); }

  // DROP · GLYPH: 화면용과 썸네일용을 따로 두어 서로 다시 그리지 않게 함
  var made = {};
  function get(id, M, o, slot) { var k = id + slot, key = keyOf(M, o); if (!made[k] || made[k].key !== key) made[k] = { key: key, A: (id === 'mdrop' ? window.RMW_PLAY : window.RMW_ROUTES)(rows(M, o.demo), opts(M, o)) }; return made[k].A; }
  function draw(id, c, f, t, M, o) {
    var V = view(f), tone = BG[o.tone] ? o.tone : 'black'; t = Math.max(0, t || 0); // 막 바꾼 순간에는 시간이 0보다 살짝 작을 수 있음
    inV(c, f, V, function () {
      if (!ready) { if (/^m(peaks|summit)$/.test(id)) { c.fillStyle = BG[tone]; c.fillRect(V.x, V.y, V.w, V.h); } else plain(c, V, tone, M.name, 'LOADING'); return; }
      if (!M.recs.length) { plain(c, V, tone, M.name, 'NO ACTIVITIES'); return; }
      if (/^m(peaks|summit)$/.test(id)) { peaksDraw(c, V, t, M, o, tone); return; }
      if (id === 'mearth') { earthDraw(c, V, t, M, o, tone); return; }
      if (id === 'msticker') { stick(c, V, t, M, o, tone); return; }
      var A = get(id, M, o, o.thumb ? 't' : 'v'); A.draw(c, Math.min(1, t / A.ms), V, id === 'mdrop' ? 'drop' : 'sheet', tone);
    });
  }

  // STICKER: 뛴 날마다 한 장씩, 마지막에 총거리. 세로 화면은 다른 디자인처럼 90%로 줄임
  var ST = {};
  function stick(c, V, t, M, o, tone) {
    var sl = o.thumb ? 't' : 'v', wet = M.recs.map(function (r) { return o.rain[o.key(r)] ? 1 : 0; }).join(''), k = keyOf(M, o) + '|' + o.seed + wet, s = ST[sl], p = opts(M, o);
    if (!s || s.k !== k) { var R = rows(M, o.demo); R.forEach(function (r, i) { r.rain = !!+wet[i]; }); s = ST[sl] = { k: k, ph: o.photo, A: window.RM_STICKERS.scene(R, { year: p.year, month: p.month, u: p.u, noun: p.noun.toUpperCase(), seed: o.seed, shape: o.seed, color: o.color, photo: o.photo, z: o.thumb ? 0.5 : 2, half: o.mi ? 1.609344 : 1, south: M.recs.filter(function (r) { return r.start && r.start[0] < 0; }).length > M.recs.length / 2 }) }; }
    if (s.ph !== o.photo) { s.ph = o.photo; s.A.set({ photo: o.photo }); } s.A.set({ color: o.color });
    if (V.h > 800) { var a = 0.9, x = 27, y = 36, W = { x: (V.x - x) / a, y: (V.y - y) / a, w: V.w / a, h: V.h / a }; c.save(); c.translate(x, y); c.scale(a, a); s.A.draw(c, Math.min(1, t / s.A.ms), W, tone); c.restore(); } else s.A.draw(c, Math.min(1, t / s.A.ms), V, tone);
  }

  // EARTH: 고를 때만 지도를 받음. 받는 동안 지구본 → 준비되면 지구본 줌인(6.1초) + 지도(15초)
  var E = { key: '', fk: '', A: null, film: null, state: '', n: 0 };
  function atlas(M, o) { var key = keyOf(M, o); if (E.key !== key) { if (E.film) E.film.close(); E = { key: key, fk: '', A: window.RMW_ATLAS(rows(M, o.demo), Object.assign(opts(M, o), { demo: !!o.demo, hide: true, region: -1 })), film: null, state: '', n: E.n + 1 }; } return E.A; }
  function earthDraw(c, V, t, M, o, tone) {
    var A = atlas(M, o); if (o.thumb) { if (E.state === 'ok') A.draw(c, 1, V, 'earth', tone); else A.thumb(c, V, tone); return; }
    if (E.state !== 'ok') { plain(c, V, tone, M.name, E.state === 'fail' ? 'MAP NOT LOADED' : 'LOADING MAP'); return; }
    var G = window.RMW_GLOBE; if (G.on()) { plain(c, V, tone, '', ''); return; } // 지구본이 위를 덮고 있는 동안은 아래를 그리지 않음
    if (E.film && t < G.FILM) E.film.draw(c, t / 1000); else A.draw(c, Math.min(1, (t - (E.film ? G.LEAD : 0)) / A.ms), V, 'earth', tone);
  }
  // PEAKS: 트레일러닝·하이킹 전용. EARTH처럼 고를 때만 지형을 받고, 다 받은 뒤에 처음부터 재생·저장
  var PKS = { key: '', S: null };
  function peakSet(M, o, make) { var key = keyOf(M, o); if (PKS.key !== key) { if (!make) return null; if (PKS.S) PKS.S.free(); var p = opts(M, o); PKS = { key: key, S: window.RMW_SUMMIT.make(o.demo ? [] : rows(M), { u: p.u, year: p.year, month: p.month, demo: o.demo }) }; } return PKS.S; }
  function look(o, tone) { return { tone: tone, style: o.peak, lay: o.lay, lang: o.lang, hq: o.hq, thumb: o.thumb }; }
  function peaksDraw(c, V, t, M, o, tone) { // PEAKS와 SUMMIT(선으로 그린 3D 산맥)이 같은 산 자료를 나눠 씀
    var S = peakSet(M, o), ok = S && S.state === 'ok' && !S.need(o.peak), G3 = window.RMW_SUMMIT.TONE3[o.peak]; if (o.thumb) { if (ok) S.draw(c, 1e9, V, look(o, tone)); else if (G3) window.RMW_SUMMIT.thumb3(c, V, o.peak, true); else window.RMW_SUMMIT.thumb(c, V, tone); return; }
    if (ok) S.draw(c, t, V, look(o, tone)); else { var p = opts(M, o); window.RMW_SUMMIT.wait(c, V, { acg: !!G3, style: o.peak, tone: tone, u: p.u, year: p.year, month: p.month, msg: S && S.state === 'none' ? 'No peaks found' : S && S.state === 'fail' ? 'The terrain did not load' : '' }); }
  }
  function peaks(o) { // o.ui(상태, 길이ms, 정보, 방금 준비됨)
    if (!ready || !o.M.recs.length) return; var S = peakSet(o.M, o, true); PKS.o = o; // 받는 동안 다른 디자인을 골랐으면 마지막에 고른 쪽에 알림
    function tell(now) { if (PKS.S !== S) return; var q = PKS.o; q.ui(S.state, S.state === 'ok' ? S.len(q.peak, q.lay) : S.ms, S.info(), now); }
    function step(now) { if (PKS.S !== S) return; if (S.state === 'ok' && S.need(PKS.o.peak)) { S.prep(PKS.o.peak).then(function () { if (PKS.S === S && S.state === 'ok') tell(true); }); } tell(now && S.state === 'ok'); }
    if (S.state === 'ok') { step(false); return; } if (S.state === 'wait') { tell(false); return; } S.first = o.peak; S.load(function () {}, function () { step(true); }); tell(false);
  }
  // o: { f, M, mi, demo, tone, box, cv, ui(상태, 길이ms, 앞의 지구본ms, 정보) }
  function earth(o) {
    if (!ready || !o.M.recs.length) return; var A = atlas(o.M, o), V = view(o.f), fk = o.f.id + o.tone + window.RMW_REC.on, me; if (E.state && E.fk === fk) { tell(o); return; } E.fk = fk; me = ++E.n; var G = window.RMW_GLOBE, was = A.loaded(), GL = null, now = E;
    var to = A.area && { lat: A.area.lat, lon: A.area.lon, runs: o.demo ? [] : (A.area.runs || []).map(function (r) { return r.ll; }).filter(Boolean) }, title = Object.assign(A.title(V), { w: V.w });
    function stale() { return now !== E || me !== E.n; }
    E.state = 'wait'; tell(o); G.close(); if (!was && to && G.start({ box: o.box, cv: o.cv, title: title, text: 'LOADING MAP', tone: o.tone })) { GL = G; setTimeout(function () { if (!stale()) G.arrive(to); }, 900); }
    A.ready(V, 'earth', function (ok) {
      if (stale()) return; if (!ok) { G.close(); E.state = 'fail'; tell(o); return; }
      G.film({ V: V, to: to, title: title, land: { A: A, V: V, tone: o.tone } }).then(function (fl) {
        if (stale()) { if (fl) fl.close(); return; } if (E.film) E.film.close(); E.film = fl; E.state = 'ok';
        if (GL) GL.land({ A: A, V: V, tone: o.tone, stage: o.cv }, function (tau) { if (!stale()) tell(o, tau); }); else tell(o);
      });
    });
  }
  function tell(o, landed) { var g = E.film ? window.RMW_GLOBE.LEAD : 0; o.ui(E.state, g + 15000, landed != null ? g + landed * 1000 : 0, E.A.info()); }
  function leave() { if (window.RMW_GLOBE) window.RMW_GLOBE.close(); if (E.state === 'wait') { E.n++; E.state = ''; E.fk = ''; } }

  window.RM_MONTH = { load: load, ok: function () { return ready; }, draw: draw, earth: earth, peaks: peaks, peakPrep: function (st) { return PKS.S ? PKS.S.prep(st) : Promise.resolve(); }, leave: leave, busy: function (id) { return /^m(peaks|summit)$/.test(id) ? !PKS.S || PKS.S.state !== 'ok' : E.state !== 'ok'; }, LEN: { mpeaks: 15000, msummit: 20000, msticker: 10000, mdrop: 8000, mglyph: 8000, mearth: 19600 } };
})();
