/* 템플릿마다 다른 기록 구성 (2026-12-30, 베타 시험 중). RMW_REC.on = false 면 예전 구성(왼쪽 아래 큰 숫자 + 한 줄)
   routes.js(STACK·INCURSION·WARP·GLYPH)와 atlas.js(EARTH)가 글자 자리에서 부름. 숫자는 모두 영상과 함께 올라감
   d: { t, e(다 센 뒤 흐른 초), km·KM(지금·최종 거리 글자), kmN·KMN(숫자), dl, n·N(횟수), noun, hrs·HRS, el·EL, eu, year, month(이름), head(지금 달), best('OCT 3, 108.5 KM'), FG, BG, light, V } 좌표는 540 기준 */
(function () {
  'use strict';
  var OR = '#FC4C02', TAU = Math.PI * 2, cache = {};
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
  function an(p) { return p + 'px RCAnton, Impact, sans-serif'; }
  function se(p) { return p + 'px RCSerif, Georgia, serif'; }
  function si(p) { return 'italic ' + p + 'px RCSerifI, Georgia, serif'; }
  function T(c, s, x, y, f, col, al) { c.font = f; c.fillStyle = col; c.textAlign = al || 'left'; c.textBaseline = 'alphabetic'; c.fillText(s, x, y); }
  function wd(c, s, f) { c.font = f; return c.measureText(s).width; }
  function cap(c, f, s) { c.font = f; return c.measureText(s || 'H').actualBoundingBoxAscent; }
  function one(n, w) { return n + ' ' + (String(n) === '1' ? w.replace(/ies$/, 'y').replace(/s$/, '') : w); }
  var ready = window.FontFace ? Promise.all([['RCAnton', 'Anton'], ['RCSerif', 'iserif'], ['RCSerifI', 'iserif-italic']].map(function (q) { var f = new FontFace(q[0], 'url(/fonts/' + q[1] + '.woff2)', q[1] === 'iserif-italic' ? { style: 'italic' } : {}); document.fonts.add(f); return f.load(); })).catch(function (e) { console.warn('record font', e); }) : Promise.resolve();

  /* ---------- STACK: 기록 네 줄도 층층이, 코스가 쌓일수록 글자가 긁힘 ---------- */
  var BOX = { x: 24, w: 492, y: 26, gap: 12, h: [214, 150, 150, 118] };
  function stackType(c, d) { // 왼쪽 숫자는 늘어나고 단위는 오른쪽에 고정. 마지막 숫자가 폭에 꼭 맞는 비율로 처음부터 그려 세는 동안 흔들리지 않음
    var y = BOX.y, f = an(100), hh = cap(c, f), L = [[d.km, d.KM, d.dl], [String(d.n), String(d.N), d.noun], [d.hrs, d.HRS, 'HOURS'], ['+' + d.el, '+' + d.EL, d.eu]];
    L.forEach(function (l, i) {
      var k = eo((d.t - 0.05 - i * 0.1) / 0.6), all = wd(c, l[1] + ' ' + l[2], f), sx = BOX.w / all, sy = BOX.h[i] / hh; y += BOX.h[i];
      if (k > 0) { c.save(); c.beginPath(); c.rect(d.V.x, y - BOX.h[i] - 4, d.V.w, BOX.h[i] + (i < 3 ? BOX.gap + 4 : 24)); c.clip(); c.translate(BOX.x, y + (1 - k) * BOX.h[i] * 1.05); c.scale(sx, sy); T(c, l[0], 0, 0, f, d.FG); T(c, l[2], all, 0, f, d.FG, 'right'); c.restore(); }
      y += BOX.gap;
    });
  }
  function low(c, d, right, col) { T(c, String(d.year), 24, 713, mo(11), d.FG); T(c, right, 270, 713, mo(11), col || d.FG, 'center'); T(c, 'RUNIMATE\u00AE', 516, 713, mo(11), d.FG, 'right'); }

  /* ---------- INCURSION: 아래 있던 숫자가 떠올라 지구를 감싸는 고리가 됨 ---------- */
  var CY = 352, SC = 0.86, TL = -0.2;
  function glyphs(c, s, f) { c.font = f; var x = 0; return s.split('').map(function (ch, i) { var a = c.measureText(s.slice(0, i)).width, w = c.measureText(ch).width; x = a + w / 2; return { ch: ch, x: x }; }); }
  function onRing(R, u, px) { // 고리 위 한 글자의 자리: u = 둘레를 따라간 거리 → [a,b,c,d,e,f, 앞쪽 성분]
    var a = u / R.rx, S = Math.sin(a), Z = Math.cos(a), p = 1 + 0.16 * Z, ct = Math.cos(TL), st = Math.sin(TL), X = R.rx * S, Y = R.ry * Z + R.oy, a1 = Z * p, b1 = -R.ry / R.rx * S * p;
    return [ct * a1 - st * b1, st * a1 + ct * b1, -st * p, ct * p, 270 + ct * X - st * Y, CY + st * X + ct * Y, Z];
  }
  function put(c, g, m, px, f, d, a, edge) {
    c.save(); c.transform(m[0], m[1], m[2], m[3], m[4], m[5]); c.font = f; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.globalAlpha = a;
    if (edge > 0) { c.lineJoin = 'round'; c.strokeStyle = d.BG; c.lineWidth = edge; c.strokeText(g.ch, 0, px * 0.36); } c.fillStyle = d.col || d.FG; c.fillText(g.ch, 0, px * 0.36); c.restore();
  }
  function bigRing(c, d, front) {
    var s = d.e - 0.25, num = d.km, full = d.KM + ' ' + d.dl, px1 = 84, f1 = ex(px1), W = wd(c, full, f1); if (W > 600) { px1 *= 600 / W; f1 = ex(px1); W = 600; }
    var k100 = (wd(c, d.KM, ex(100)) + wd(c, d.dl, ex(100)) * 0.27) / 100 + 0.09, px0 = Math.min(118, 476 / k100), f0 = ex(px0), spin = TAU * 236 * (1 - io((s - 1.5) / 3)) * (s > 1.5 ? 1 : 0);
    if (s <= 0) { if (!front) return; T(c, num, 30, 652, f0, d.FG); var ka = cl((d.t - d.last - 0.4) / 0.7); if (ka > 0) { var kx = 30 + wd(c, num, f0) + px0 * 0.09; c.globalAlpha = sm(ka); T(c, d.dl, kx, 652, ex(px0 * 0.27), d.FG); c.globalAlpha = 1; } return; }
    var G = glyphs(c, full, f1), G0 = glyphs(c, d.KM, f0), KX = 30 + wd(c, d.KM, f0) + px0 * 0.09, GU = glyphs(c, d.dl, ex(px0 * 0.27)), R = { rx: 236, ry: 62, oy: 14 }, nn = d.KM.length;
    G.forEach(function (g, i) {
      if (g.ch === ' ') return; var m = onRing(R, g.x - W / 2 - spin, px1), k = io((s - 0.045 * i) / 1.15), z = m[6];
      if (k < 1) { if (!front) return; var o = i < nn ? { x: 30 + G0[i].x, r: px0 / px1 } : { x: KX + GU[i - nn - 1].x, r: px0 * 0.27 / px1 }, y0 = 652 - px1 * 0.36 * o.r; m = [mix(o.r, m[0], k), mix(0, m[1], k), mix(0, m[2], k), mix(o.r, m[3], k), mix(o.x, m[4], k), mix(y0, m[5], k)  - 40 * Math.sin(Math.PI * k), 1]; put(c, g, m, px1, f1, d, 1, 9 * k); return; }
      if ((z > 0) !== front) return; put(c, g, m, px1, f1, d, front ? cl(0.2 + z * 3) : 0.16 - 0.1 * z, front ? 9 : 0);
    });
  }
  function smallRing(c, d, front, words, oy, ph, dir, col) {
    var s = d.e - 1.1; if (s <= 0) return; var px = 25, f = ex(px), R = { rx: 176, ry: 44, oy: oy }, per = TAU * R.rx, str = '', gap = '    ', one = words.join(gap) + gap, W0 = wd(c, one, f), rep = Math.max(1, Math.floor(per / W0)); for (var i = 0; i < rep; i++) str += one;
    if (W0 > per) { px *= per / W0; f = ex(px); } var W = wd(c, str, f), sp = (per - W) / (str.length - str.replace(/ /g, '').length || 1), spn = 0, sh = ph + dir * 620 * (1 - eo(s / 5.2)), q = { FG: d.FG, BG: d.BG, col: col };
    glyphs(c, str, f).forEach(function (g, i) { if (g.ch === ' ') { spn++; return; } var u = g.x + sp * spn + sh, m = onRing(R, u, px), z = m[6], in0 = cl((s - 0.5 * ((((u / per) % 1) + 1) % 1)) / 0.4); if ((z > 0) !== front || in0 <= 0) return; put(c, g, m, px, f, q, in0 * (front ? cl(0.2 + z * 3) : 0.3), front ? 5 : 0); });
  }
  function rings(c, d, front) {
    var A = [d.N + '\u00A0' + d.noun, d.HRS + '\u00A0HOURS'], B = ['+' + d.EL + '\u00A0' + d.eu, String(d.year)]; c.save();
    if (front) bigRing(c, d, true); smallRing(c, d, front, A, -128, -wd(c, A[0], ex(25)) / 2 - 40, 1, null); smallRing(c, d, front, B, 146, -wd(c, B[0], ex(25)) / 2 - 8, -1, d.light ? '#D93F00' : OR); if (!front) bigRing(c, d, false); c.restore();
  }

  /* ---------- WARP: 달리는 터널의 네 벽에 붙은 글자 ---------- */
  function rgb(h) { return [1, 3, 5].map(function (i) { return parseInt(h.substr(i, 2), 16); }); }
  function tex(id, s, full, FG, BG, n0, n1, a0) { // 벽에 붙일 글자 한 장. 마지막 글자 폭을 기준으로 잡아 세는 동안 크기가 그대로
    var q = cache[id] || (cache[id] = { cv: document.createElement('canvas') }), k = s + '|' + full + FG + BG + document.fonts.status; if (q.k === k) return q; q.k = k;
    var x = q.cv.getContext('2d'), f = ex(100), W = Math.ceil(wd(x, full, f)) + 6, H = Math.ceil(cap(x, f)) + 9, z = Math.min(2, 1200 / W); if (q.cv.width !== Math.ceil(W * z) || q.cv.height !== Math.ceil(H * z)) { q.cv.width = Math.ceil(W * z); q.cv.height = Math.ceil(H * z); }
    x.setTransform(z, 0, 0, z, 0, 0); x.clearRect(0, 0, W, H); T(x, s, W / 2, H - 6, f, FG, 'center');
    var side = id === 'l' || id === 'r', g = side ? x.createLinearGradient(id === 'l' ? W : 0, 0, id === 'l' ? 0 : W, 0) : x.createLinearGradient(0, id === 'c' ? H : 0, 0, id === 'c' ? 0 : H), A = rgb(BG), B = rgb(FG); // 먼 쪽은 배경색에 가깝게. 겹쳐 그려도 줄무늬가 생기지 않게 투명도 대신 색으로
    for (var i = 0; i <= 8; i++) { var y = mix(n0, n1, i / 8), v = (1 / y - 1 / n0) / (1 / n1 - 1 / n0), m = mix(a0, 1, i / 8); g.addColorStop(cl(v), 'rgb(' + A.map(function (o, j) { return Math.round(mix(o, B[j], m)); }).join() + ')'); }
    x.globalCompositeOperation = 'source-in'; x.fillStyle = g; x.fillRect(0, 0, W, H); x.globalCompositeOperation = 'source-over'; return q;
  }
  function room(c, d, roll, sx, sy) {
    var vx = 270 + sx, vy = 338 + sy, go = io((d.t - 0.1) / 1.1), out = d.e > 0.3 ? io((d.e - 0.3) / 1.7) : 0; if (go <= 0) return;
    c.save(); c.translate(270, 338); c.rotate(roll * 0.5); c.translate(-270, -338);
    // 모서리 선과 앞으로 지나가는 틀
    c.strokeStyle = d.FG; c.lineWidth = 1.1; [[-1, -338 / 270], [1, -338 / 270], [-1, 382 / 270], [1, 382 / 270]].forEach(function (q) { c.globalAlpha = 0.5 * go; c.beginPath(); c.moveTo(vx + q[0] * 80, vy + q[1] * 80); c.lineTo(vx + q[0] * 640, vy + q[1] * 640); c.stroke(); });
    if (out < 1) for (var i = 0; i < 7; i++) { var z = 1 - (((d.run || 0) / 1500 + i / 7) % 1), r = 60 / (0.09 + z); if (r > 640) continue; c.globalAlpha = 0.34 * (1 - out) * cl((1 - z) * 4) * go; c.lineWidth = cl(r / 170, 0.6, 3); c.strokeRect(vx - r, vy - r * 338 / 270, r * 2, r * 720 / 270); }
    c.globalAlpha = 1;
    function flat(q, side, y0, y1, half) { var a = 1 / y0, b = 1 / y1, H = q.cv.height, far = y1 * go; if (y1 * go <= y0) return; for (var y = y0; y < far; y++) { var v = (1 / y - a) / (b - a); c.drawImage(q.cv, 0, cl((side > 0 ? v : 1 - v) * H - 0.5, 0, H - 2), q.cv.width, 2, vx - half * y / y1, vy + side * y, 2 * half * y / y1, 1.3); } }
    function wall(q, side, x0, x1, up, dn) { var a = 1 / x0, b = 1 / x1, W = q.cv.width, far = x1 * go; for (var x = x0; x < far; x++) { var v = (1 / x - a) / (b - a), k = x / x1; c.drawImage(q.cv, cl((side < 0 ? 1 - v : v) * W - 0.5, 0, W - 2), 0, 2, q.cv.height, vx + side * x - (side < 0 ? 1.3 : 0), vy - up * k, 1.3, (up + dn) * k); } }
    flat(tex('f', d.km + ' ' + d.dl, d.KM + ' ' + d.dl, d.FG, d.BG, 128, 360, 0.42), 1, 128, 360, 256); flat(tex('c', d.n + ' ' + d.noun, d.N + ' ' + d.noun, d.FG, d.BG, 150, 312, 0.42), -1, 150, 312, 240);
    wall(tex('l', d.hrs + ' HOURS', d.HRS + ' HOURS', d.FG, d.BG, 92, 262, 0.25), -1, 92, 262, 118, 108); wall(tex('r', '+' + d.el + ' ' + d.eu, '+' + d.EL + ' ' + d.eu, d.FG, d.BG, 92, 262, 0.25), 1, 92, 262, 118, 108);
    c.restore(); c.globalAlpha = 1;
  }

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
    var W = d.FG, R = d.R, tall = R.h > 800, a = 20.5, i, x0 = R.x + a, y0 = R.y + a, x1 = R.x + R.w - a, y1 = R.y + R.h - a, b = 7; c.fillStyle = d.BG; c.fillRect(R.x - 2, R.y - 2, R.w + 4, a + b + 2); c.fillRect(R.x - 2, y1 - b, R.w + 4, a + b + 2); c.fillRect(R.x - 2, R.y, a + b + 2, R.h); c.fillRect(x1 - b, R.y, a + b + 2, R.h);
    c.strokeStyle = c.fillStyle = W; c.lineWidth = 1; c.strokeRect(x0, y0, x1 - x0, y1 - y0); c.strokeRect(x0 + b, y0 + b, x1 - x0 - 2 * b, y1 - y0 - 2 * b);
    var nx = 8, ny = 2 * Math.round((R.h / 60) / 2) + 1, wx = (x1 - x0 - 2 * b) / nx, wy = (y1 - y0 - 2 * b) / ny; for (i = 0; i < nx; i += 2) { c.fillRect(x0 + b + i * wx, y0, wx, b); c.fillRect(x0 + b + (i + 1) * wx, y1 - b, wx, b); } for (i = 0; i < ny; i += 2) { c.fillRect(x0, y0 + b + i * wy, b, wy); if (i + 1 < ny) c.fillRect(x1 - b, y0 + b + (i + 1) * wy, b, wy); }
    // 제목. 지도 위에서도 읽히게 뒤를 살짝 비움
    var g = c.createLinearGradient(0, y0 + b, 0, 150); g.addColorStop(0, d.BG + (tall ? 'D9' : 'E6')); g.addColorStop(tall ? 0.7 : 0.45, d.BG + 'B3'); g.addColorStop(1, d.BG + '00'); c.fillStyle = g; c.fillRect(x0 + b, y0 + b, x1 - x0 - 2 * b, 150 - y0 - b);
    if (d.place && d.place === d.place.toUpperCase()) d.place = d.place.toLowerCase().replace(/(^|[\s-])\S/g, function (m) { return m.toUpperCase(); });
    var big = d.month || d.place || String(d.year), sub = d.month ? (d.place ? d.place + ', ' : '') + d.year : d.place ? 'Running sheet ' + d.year : 'Running sheet', px = Math.min(46, 46 * 360 / wd(c, big, se(46))); T(c, big, 44, 78, se(px), W); T(c, sub, 46, 100, si(20), W);
    c.save(); c.translate(482, 74); c.save(); c.rotate(-(d.yaw || 0)); c.fillStyle = c.strokeStyle = W; c.lineWidth = 1; c.beginPath(); c.moveTo(0, -20); c.lineTo(6.5, 10); c.lineTo(0, 5); c.closePath(); c.fill(); c.beginPath(); c.moveTo(0, -20); c.lineTo(-6.5, 10); c.lineTo(0, 5); c.closePath(); c.stroke(); T(c, 'N', 0, -25, se(15), W, 'center'); c.restore(); c.restore();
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
  function label(c, d) { // d: { k, all, B(숫자 줄), W, when(오른쪽 윗줄: 달), wide(그 줄의 가장 긴 글자), year, style, seasons:[0~3], km, dl, up, eu, ever, msg(기다릴 때), busy, FG }
    var x = 32, R = d.W - 32, b = d.B - 14, w1 = wd(c, 'Peaks', si(36)), w2 = Math.max(wd(c, d.when, si(36)), wd(c, d.wide || '', si(36))), px = Math.min(106, 106 * (d.W - 64 - 12 - w1 - 22 - w2) / wd(c, String(d.all), se(106)));
    T(c, String(d.k), x - 3, b, se(px), d.FG); T(c, String(d.k) === '1' ? 'Peak' : 'Peaks', x + wd(c, String(d.k), se(px)) + 10, b, si(36), d.FG); T(c, d.when, R, b - 34, si(36), d.FG, 'right'); T(c, String(d.year), R, b, si(36), d.FG, 'right');
    c.save(); c.globalAlpha = 0.55; c.fillStyle = d.FG; c.fillRect(x, d.B - 0.5, d.W - 64, 1); if (d.busy) { var q = performance.now() / 1500 % 1, a = Math.max(0, q * 1.3 - 0.3), e = Math.min(1, q * 1.3); c.globalAlpha = 1; c.fillStyle = OR; c.fillRect(x + a * (d.W - 64), d.B - 1, (e - a) * (d.W - 64), 2); } c.restore();
    var S = d.seasons.map(function (i) { return SEAS[i]; }), s = d.msg || (S.length > 1 ? S.slice(0, -1).join(', ') + ' and ' + S[S.length - 1] : S[0] || ''); if (!d.msg) s = s.charAt(0).toUpperCase() + s.slice(1) + ' ' + (ON[d.style] || ON.diorama); var p2 = Math.min(16, 16 * (d.W - 64) / wd(c, s, se(16)));
    T(c, s, x, d.B + 17, se(p2), d.FG); if (!d.msg) T(c, d.km + ' ' + d.dl.toLowerCase() + ' on foot, +' + d.up + ' ' + d.eu.toLowerCase() + (d.ever ? ', Everest \u00D7' + d.ever : ''), x, d.B + 35, se(16), d.FG); T(c, 'RUNIMATE\u00AE', R, d.B + 34, mo(13), d.FG, 'right');
  }
  function highest(c, d) { // 마지막 장면: 산 아래 가운데. { W, y, a, name, serif, KO, ele, sub, FG, OR }
    var x = d.W / 2, up = (1 - eo(d.a)) * 10; c.save(); c.globalAlpha = d.a; T(c, 'Highest', x, d.y + 26 + up, si(24), d.OR, 'center');
    var f = d.serif ? se(44) : '700 34px ' + d.KO, fe = se(d.serif ? 44 : 42), gap = 12, w1 = wd(c, d.name, f), w2 = wd(c, d.ele, fe), k = Math.min(1, (d.W - 70) / (w1 + gap + w2)); c.save(); c.translate(x, d.y + 66 + up); c.scale(k, k); T(c, d.name, -(w1 + gap + w2) / 2, d.serif ? 0 : -1, f, d.FG); T(c, d.ele, (w1 + gap + w2) / 2, 0, fe, d.FG, 'right'); c.restore();
    T(c, d.sub, x, d.y + 90 + up, se(17), d.FG, 'center'); c.restore();
  }

  window.RMW_REC = {
    on: true, ready: ready, box: BOX, CY: CY, SC: SC,
    has: function (style) { return this.on && (style === 'earth' || style === 'sheet'); }, // PEAKS는 새 라벨만 씀 (summit.js). STACK·INCURSION·WARP는 예전 구성으로 되돌림 (제이에스 결정 12-30)
    stackType: stackType, low: low, rings: rings, room: room, specimen: specimen, sheet: sheet, label: label, highest: highest
  };
})();
