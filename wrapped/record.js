/* 템플릿마다 다른 기록 구성 (2026-12-30): EARTH = 종이 지도의 테두리·범례·축척 막대 / PEAKS = 표본 라벨과 마지막 Highest / GLYPH = 서체 견본(베타만)
   atlas.js(EARTH), summit.js(PEAKS), routes.js(GLYPH, 베타)가 글자 자리에서 부름. 숫자는 모두 영상과 함께 올라감. 좌표는 540 기준 */
(function () {
  'use strict';
  var OR = '#FC4C02', TAU = Math.PI * 2;
  function cl(x, a, b) { a = a == null ? 0 : a; b = b == null ? 1 : b; return Math.min(b, Math.max(a, x)); }
  function eo(x) { return 1 - Math.pow(1 - cl(x), 3); }
  function io(x) { x = cl(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
  function sm(x) { x = cl(x); return x * x * (3 - 2 * x); }
  function mix(a, b, k) { return a + (b - a) * k; }
  function n0(x) { return Math.round(x).toLocaleString('en-US'); }
  function mo(p) { return '700 ' + p + 'px "Space Mono", ui-monospace, monospace'; }
  function ex(p) { return p + 'px RMEX, RMHelv, Arial, sans-serif'; }
  function he(p) { return '700 ' + p + 'px RMHelv, Arial, sans-serif'; }
  function hr(p) { return '400 ' + p + 'px RMHelv, Arial, sans-serif'; }
  function se(p) { return p + 'px RCSerif, Georgia, serif'; }
  function si(p) { return 'italic ' + p + 'px RCSerifI, Georgia, serif'; }
  function T(c, s, x, y, f, col, al) { c.font = f; c.fillStyle = col; c.textAlign = al || 'left'; c.textBaseline = 'alphabetic'; c.fillText(s, x, y); }
  function wd(c, s, f) { c.font = f; return c.measureText(s).width; }
  function cap(c, f, s) { c.font = f; return c.measureText(s || 'H').actualBoundingBoxAscent; }
  function one(n, w) { return n + ' ' + (String(n) === '1' ? w.replace(/ies$/, 'y').replace(/s$/, '') : w); }
  var ready = window.FontFace ? Promise.all([['RCSerif', 'iserif'], ['RCSerifI', 'iserif-italic']].map(function (q) { var f = new FontFace(q[0], 'url(/fonts/' + q[1] + '.woff2)', q[1] === 'iserif-italic' ? { style: 'italic' } : {}); document.fonts.add(f); return f.load(); })).catch(function (e) { console.warn('record font', e); }) : Promise.resolve();

  /* ---------- GLYPH: 서체 견본. 숫자가 조판되듯 안내선 위에서 늘어남 ---------- */
  var MONTHS = { JAN: 'January', FEB: 'February', MAR: 'March', APR: 'April', MAY: 'May', JUN: 'June', JUL: 'July', AUG: 'August', SEP: 'September', OCT: 'October', NOV: 'November', DEC: 'December' };
  function specimen(c, d) {
    var G = d.light ? 'rgba(17,17,17,.45)' : 'rgba(255,255,255,.45)', L = d.V.x, R = d.V.x + d.V.w, base = 648, on = io(d.t / 0.9);
    T(c, d.month ? d.month + ' ' + d.year : 'Runimate ' + d.year, 31, 54, he(30), d.FG); T(c, d.n < d.N && d.head ? (d.month ? d.head.charAt(0) + d.head.slice(1).toLowerCase() : MONTHS[d.head] || '') : 'Regular', 508, 54, hr(30), d.FG, 'right');
    var u = wd(c, d.dl, ex(100)) * 0.27, px = Math.min(114, 476 / ((wd(c, d.KM, ex(100)) + u) / 100 + 0.08)), F = ex(px), H = cap(c, F, '0'), up = Math.round(base - H) + 0.5;
    T(c, d.km, 30, base, F, d.FG); T(c, d.dl, 30 + wd(c, d.km, F) + px * 0.08, base, ex(px * 0.27), d.FG);
    c.strokeStyle = G; c.lineWidth = 1; function line(y, a) { c.beginPath(); c.moveTo(L, y); c.lineTo(mix(L, R, a), y); c.stroke(); } line(base + 0.5, on); line(up, on); c.setLineDash([3, 3]); line(Math.round(base - H * 0.52) + 0.5, on); c.setLineDash([]);
    c.strokeStyle = OR; for (var i = 0; i <= d.km.length; i++) { var x = 30 + wd(c, d.km.slice(0, i), F), h = 9 * on; c.beginPath(); c.moveTo(x, up - h); c.lineTo(x, mix(up, base + 9, on)); c.stroke(); }
    c.globalAlpha = on; T(c, 'Ascender +' + d.el + ' ' + d.eu.toLowerCase(), 508, up - 9, hr(14), d.FG, 'right'); T(c, 'Baseline 0 ' + d.eu.toLowerCase(), 508, base + 18, hr(14), d.FG, 'right'); T(c, one(d.n, d.noun.toLowerCase()) + ', set in ' + one(d.hrs, 'hours'), 31, 688, he(16), d.FG); T(c, 'RUNIMATE\u00AE', 508, 692, mo(14), d.FG, 'right'); c.globalAlpha = 1;
  }

  /* ---------- EARTH: 종이 지도의 테두리 · 범례 · 축척 막대(= 달린 거리) ---------- */
  function sheet(c, d) { // d.R: 화면 전체(이 좌표에서), d.yaw: 지도가 돌아간 각도, d.place, d.fin: 0~1 가장 긴 코스가 나온 뒤, d.credit
    var W = d.FG, R = d.R, Q = d.F, tall = R.h > 800, a = 20.5, i, b = 7, x0 = Q ? Q.x : R.x + a, y0 = Q ? Q.y : R.y + a, x1 = Q ? Q.x + Q.w : R.x + R.w - a, y1 = Q ? Q.y + Q.h : R.y + R.h - a, ty = Q ? -40 : 0, yb = 150 + ty; // Q: 릴스에서는 화면 끝이 아니라 안전 영역에 테두리를 두고, 바깥 지도는 어둡게
    c.save(); c.fillStyle = d.BG; if (Q) c.globalAlpha = 0.72; c.fillRect(R.x - 2, R.y - 2, R.w + 4, y0 + b - R.y + 2); c.fillRect(R.x - 2, y1 - b, R.w + 4, R.y + R.h - y1 + b + 2); c.fillRect(R.x - 2, y0 + b, x0 + b - R.x + 2, y1 - y0 - 2 * b); c.fillRect(x1 - b, y0 + b, R.x + R.w - x1 + b + 2, y1 - y0 - 2 * b); c.restore();
    c.strokeStyle = c.fillStyle = W; c.lineWidth = 1; c.strokeRect(x0, y0, x1 - x0, y1 - y0); c.strokeRect(x0 + b, y0 + b, x1 - x0 - 2 * b, y1 - y0 - 2 * b);
    var nx = 8, ny = 2 * Math.round(((y1 - y0) / 60) / 2) + 1, wx = (x1 - x0 - 2 * b) / nx, wy = (y1 - y0 - 2 * b) / ny; for (i = 0; i < nx; i += 2) { c.fillRect(x0 + b + i * wx, y0, wx, b); c.fillRect(x0 + b + (i + 1) * wx, y1 - b, wx, b); } for (i = 0; i < ny; i += 2) { c.fillRect(x0, y0 + b + i * wy, b, wy); if (i + 1 < ny) c.fillRect(x1 - b, y0 + b + (i + 1) * wy, b, wy); }
    // 제목. 지도 위에서도 읽히게 뒤를 살짝 비움
    var g = c.createLinearGradient(0, y0 + b, 0, yb); g.addColorStop(0, d.BG + (tall ? 'D9' : 'E6')); g.addColorStop(tall ? 0.7 : 0.45, d.BG + 'B3'); g.addColorStop(1, d.BG + '00'); c.fillStyle = g; c.fillRect(x0 + b, y0 + b, x1 - x0 - 2 * b, yb - y0 - b);
    if (d.place && d.place === d.place.toUpperCase()) d.place = d.place.toLowerCase().replace(/(^|[\s-])\S/g, function (m) { return m.toUpperCase(); });
    var big = d.month || d.place || String(d.year), sub = d.month ? (d.place ? d.place + ', ' : '') + d.year : d.place ? 'Running sheet ' + d.year : 'Running sheet', px = Math.min(46, 46 * 360 / wd(c, big, se(46))); T(c, big, 44, 78 + ty, se(px), W); T(c, sub, 46, 100 + ty, si(20), W);
    c.save(); c.translate(482, 74 + ty); c.save(); c.rotate(-(d.yaw || 0)); c.fillStyle = c.strokeStyle = W; c.lineWidth = 1; c.beginPath(); c.moveTo(0, -20); c.lineTo(6.5, 10); c.lineTo(0, 5); c.closePath(); c.fill(); c.beginPath(); c.moveTo(0, -20); c.lineTo(-6.5, 10); c.lineTo(0, 5); c.closePath(); c.stroke(); T(c, 'N', 0, -25, se(15), W, 'center'); c.restore(); c.restore();
    // 범례
    function key(x, y, k, s, al) { if (al <= 0) return; c.globalAlpha = al; c.strokeStyle = k === 'b' ? OR : k === 'r' ? (d.light ? '#8C8C8C' : '#F6CDB6') : W; c.lineWidth = k === 'b' ? 3.6 : k === 'e' ? 0.9 : 1.8; c.lineCap = 'round'; c.setLineDash(k === 'h' ? [3, 4] : []); c.beginPath(); if (k === 'e') for (var j = 0; j < 3; j++) { c.moveTo(x + j * 5, y - 1); c.quadraticCurveTo(x + 16, y - 17 + j * 5, x + 32 - j * 5, y - 1); } else { c.moveTo(x, y - 5); c.bezierCurveTo(x + 10, y - 13, x + 20, y + 4, x + 32, y - 5); } c.stroke(); c.setLineDash([]); T(c, s, x + 42, y, se(18), W); c.globalAlpha = 1; }
    c.save(); key(46, 562, 'r', one(d.n, d.noun.toLowerCase()), 1); key(258, 562, 'h', one(d.hrs, 'hours'), 1); key(46, 587, 'e', '+' + d.el + ' ' + d.eu.toLowerCase(), 1); if (d.long) key(258, 587, 'b', d.long, d.fin); c.restore();
    // 축척 막대: 전체 길이 = 총거리, 달린 만큼 채워짐
    var X = 46, Lw = 448, y = 611, f = d.KMN ? cl(d.kmN / d.KMN) : 0; c.save(); c.beginPath(); c.rect(X, y - 1, Lw * f, 13); c.clip(); c.fillStyle = W; for (i = 0; i < 4; i++) c.fillRect(X + i * Lw / 4, y + (i % 2 ? 5.5 : 0), Lw / 4, 5.5); c.restore(); c.strokeStyle = W; c.lineWidth = 1; c.strokeRect(X, y, Lw, 11); if (f < 1) { c.fillStyle = OR; c.beginPath(); c.moveTo(X + Lw * f, y - 2); c.lineTo(X + Lw * f - 5, y - 10); c.lineTo(X + Lw * f + 5, y - 10); c.closePath(); c.fill(); }
    var pn = 46, nw = wd(c, d.KM + ' ' + d.dl.toLowerCase(), se(pn)); [0, 1, 2].forEach(function (i) { if (i === 2 && nw > 205 || i === 1 && nw > 310) return; T(c, n0(d.KMN * i / 4), X + i * Lw / 4, y + 27, se(15), W, i ? 'center' : 'left'); }); T(c, d.km + ' ' + d.dl.toLowerCase(), X + Lw, y + 51, se(pn), W, 'right');
    T(c, 'RUNIMATE\u00AE', X, 672, mo(12), W); if (d.credit) { c.globalAlpha = 0.6; T(c, d.credit, X, 684, '400 7px "Space Mono", ui-monospace, monospace', W); c.globalAlpha = 1; }
  }

  /* ---------- PEAKS: 박물관 표본 라벨처럼. 카드 없이 왼쪽 정렬 ---------- */
  var SEAS = ['spring blossom', 'summer green', 'autumn leaves', 'snow'], ON = { diorama: 'on paper terrain', block: 'in small blocks', globe: 'under glass', range: 'on one ridgeline' };
  function label(c, d) { if (d.acg) { labelA(c, d); return; } // d: { k, all, B(숫자 줄), W, when(오른쪽 윗줄: 달), wide(그 줄의 가장 긴 글자), year, style, seasons:[0~3], km, dl, up, eu, ever, msg(기다릴 때), busy, FG }
    var x = 32, R = d.W - 32, b = d.B - 14, w1 = wd(c, 'Peaks', si(36)), w2 = Math.max(wd(c, d.when, si(36)), wd(c, d.wide || '', si(36))), px = Math.min(106, 106 * (d.W - 64 - 12 - w1 - 22 - w2) / wd(c, String(d.all), se(106)));
    T(c, String(d.k), x - 3, b, se(px), d.FG); T(c, String(d.k) === '1' ? 'Peak' : 'Peaks', x + wd(c, String(d.k), se(px)) + 10, b, si(36), d.FG); T(c, d.when, R, b - 34, si(36), d.FG, 'right'); T(c, String(d.year), R, b, si(36), d.FG, 'right');
    c.save(); c.globalAlpha = 0.55; c.fillStyle = d.FG; c.fillRect(x, d.B - 0.5, d.W - 64, 1); if (d.busy) { var q = performance.now() / 1500 % 1, a = Math.max(0, q * 1.3 - 0.3), e = Math.min(1, q * 1.3); c.globalAlpha = 1; c.fillStyle = OR; c.fillRect(x + a * (d.W - 64), d.B - 1, (e - a) * (d.W - 64), 2); } c.restore();
    var S = d.seasons.map(function (i) { return SEAS[i]; }), s = d.msg || (S.length > 1 ? S.slice(0, -1).join(', ') + ' and ' + S[S.length - 1] : S[0] || ''); if (!d.msg) s = s.charAt(0).toUpperCase() + s.slice(1) + ' ' + (ON[d.style] || ON.diorama); var p2 = Math.min(16, 16 * (d.W - 64) / wd(c, s, se(16)));
    T(c, s, x, d.B + 17, se(p2), d.FG); if (!d.msg) T(c, d.km + ' ' + d.dl.toLowerCase() + ' on foot, +' + d.up + ' ' + d.eu.toLowerCase() + (d.ever ? ', Everest \u00D7' + d.ever : ''), x, d.B + 35, se(16), d.FG); T(c, 'RUNIMATE\u00AE', R, d.B + 34, mo(13), d.FG, 'right');
  }
  // SUMMIT ACG 버전: 자리는 그대로, 큰 글자는 Heros, 줄 아래는 Space Mono (제이에스 12-31)
  function m4(p) { return '400 ' + p + 'px "Space Mono", ui-monospace, monospace'; }
  function labelA(c, d) {
    var x = 32, R = d.W - 32, b = d.B - 14, q = 29, w1 = wd(c, 'Peaks', he(q)), w2 = Math.max(wd(c, d.when, he(q)), wd(c, d.wide || '', he(q))), px = Math.min(98, 98 * (d.W - 64 - 10 - w1 - 20 - w2) / wd(c, String(d.all), he(98)));
    T(c, String(d.k), x - px * 0.045, b, he(px), d.FG); T(c, String(d.k) === '1' ? 'Peak' : 'Peaks', x + wd(c, String(d.k), he(px)) + 6, b, he(q), d.FG); T(c, d.when, R, b - 31, he(q), d.FG, 'right'); T(c, String(d.year), R, b, he(q), d.FG, 'right');
    c.save(); c.globalAlpha = 0.55; c.fillStyle = d.FG; c.fillRect(x, d.B - 0.5, d.W - 64, 1); if (d.busy) { var z = performance.now() / 1500 % 1, a = Math.max(0, z * 1.3 - 0.3), e = Math.min(1, z * 1.3); c.globalAlpha = 1; c.fillStyle = OR; c.fillRect(x + a * (d.W - 64), d.B - 1, (e - a) * (d.W - 64), 2); } c.restore();
    var S = d.seasons.map(function (i) { return SEAS[i]; }), s = d.msg || (S.length > 1 ? S.slice(0, -1).join(', ') + ' and ' + S[S.length - 1] : S[0] || ''); if (!d.msg) s = s.charAt(0).toUpperCase() + s.slice(1) + ' ' + (ON[d.style] || ON.diorama);
    T(c, s, x, d.B + 17, m4(Math.min(12, 12 * (d.W - 64) / wd(c, s, m4(12)))), d.FG); if (!d.msg) { s = d.km + ' ' + d.dl.toLowerCase() + ' on foot, +' + d.up + ' ' + d.eu.toLowerCase() + (d.ever ? ', Everest \u00D7' + d.ever : ''); T(c, s, x, d.B + 34, m4(Math.min(12, 12 * (d.W - 64 - 96) / wd(c, s, m4(12)))), d.FG); } T(c, 'RUNIMATE\u00AE', R, d.B + 34, mo(13), d.FG, 'right');
  }
  function highest(c, d) { // 마지막 장면: 산 아래 가운데. { W, y, a, name, serif, KO, ele, sub, FG, OR }
    var A = d.acg, x = d.W / 2, up = (1 - eo(d.a)) * 10; c.save(); c.globalAlpha = d.a; T(c, 'Highest', x, d.y + 26 + up, A ? he(19) : si(24), d.OR, 'center');
    var f = A ? '700 36px RMHelv, ' + d.KO : d.serif ? se(44) : '700 34px ' + d.KO, fe = A ? he(36) : se(d.serif ? 44 : 42), gap = 12, w1 = wd(c, d.name, f), w2 = wd(c, d.ele, fe), k = Math.min(1, (d.W - 70) / (w1 + gap + w2)); c.save(); c.translate(x, d.y + 66 + up); c.scale(k, k); T(c, d.name, -(w1 + gap + w2) / 2, d.serif ? 0 : -1, f, d.FG); T(c, d.ele, (w1 + gap + w2) / 2, 0, fe, d.FG, 'right'); c.restore();
    T(c, d.sub, x, d.y + 90 + up, A ? m4(12.5) : se(17), d.FG, 'center'); c.restore();
  }

  window.RMW_REC = {
    on: true, ready: ready, glyph: /^\/beta\//.test(location.pathname), // GLYPH 새 구성은 베타에서만 시험 중
    has: function (style) { return this.on && (style === 'earth' || (style === 'sheet' && this.glyph)); }, // PEAKS는 summit.js가 바로 부름. STACK·INCURSION·WARP는 예전 구성 (제이에스 결정 12-30)
    specimen: specimen, sheet: sheet, label: label, highest: highest
  };
})();
