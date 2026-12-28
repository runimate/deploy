/* 월말 결산 STICKER: 다이컷 스티커 모음. 모두 직접 그린 도형·글자 (이미지 파일 없음) */
(function () {
  'use strict';
  var TAU = Math.PI * 2, PI = Math.PI, MON = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'], FULL = ['JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE', 'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER'], DAY = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
  var LIME = '#C9F73A', CYAN = '#19CFE0', PURP = '#43168C', ORNG = '#FF6B2C', MAG = '#FF4FE3', BLUE = '#1650FF', YEL = '#FFE52B', PINK = '#FFB2F2', GRN = '#0FB858', RED = '#FF3A20', INK = '#0C0C0C', CRM = '#FFF3E0', WH = '#FFFFFF', TEAL = '#35A79C', SKY = '#8FD8FF';
  function cl(x, a, b) { a = a == null ? 0 : a; b = b == null ? 1 : b; return Math.min(b, Math.max(a, x)); }
  function rnd(n) { var x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  var F = { ex: 'SKEX', anton: 'SKAnton', gothic: 'SKGothic', marker: 'SKMarker', speed: 'SKSpeed', toma: 'SKToma', pace: 'SKPace', futura: 'SKFutura', bebas: 'SKBebas', russo: 'SKRusso', lcd: 'SKLCD', dots: 'SKDots', opera: 'SKOpera', mono: 'SKMono' };
  function font(f, s) { if (f === 'mono') return '700 ' + s + 'px "Space Mono", ui-monospace, monospace'; return s + 'px ' + F[f] + ', sans-serif'; }

  /* ---- 그리기 도구 ---- */
  // 글자: (x, y)가 글자의 한가운데. o.w 최대 폭, o.h 글자 높이, o.sk 기울기
  function box(c, s, f) { c.font = font(f, 100); c.textAlign = 'left'; c.textBaseline = 'alphabetic'; var m = c.measureText(s); return { l: m.actualBoundingBoxLeft, w: m.actualBoundingBoxLeft + m.actualBoundingBoxRight, a: m.actualBoundingBoxAscent, h: m.actualBoundingBoxAscent + m.actualBoundingBoxDescent }; }
  function T(c, s, x, y, f, h, col, o) {
    o = o || {}; var b = box(c, s, f), cap = box(c, 'H', f).a, z = h / cap * 100; if (o.w && b.w * z / 100 > o.w) z = o.w / b.w * 100; c.save(); c.translate(x, y); if (o.r) c.rotate(o.r); if (o.sk) c.transform(1, o.sky || 0, -o.sk, 1, 0, 0);
    c.font = font(f, z); c.textAlign = 'left'; var X = o.al === 'l' ? 0 : -b.w * z / 200, Y = cap * z / 200; X += b.l * z / 100; c.lineJoin = 'round';
    if (o.ex) { for (var i = o.ex; i > 0; i--) { c.fillStyle = c.strokeStyle = o.exc || INK; c.lineWidth = o.ol || 0; if (o.ol) c.strokeText(s, X + i * (o.dx == null ? 1 : o.dx), Y + i * (o.dy == null ? 1 : o.dy)); c.fillText(s, X + i * (o.dx == null ? 1 : o.dx), Y + i * (o.dy == null ? 1 : o.dy)); } }
    if (o.ol) { c.strokeStyle = o.olc || o.exc || INK; c.lineWidth = o.ol; c.strokeText(s, X, Y); }
    c.fillStyle = col; c.fillText(s, X, Y); c.restore(); return b.w * z / 100;
  }
  function arc(c, s, r, f, h, col, bottom, spread, cy) { // 원을 따라 도는 글자
    var cap = box(c, 'H', f).a, z = h / cap * 100, W = [], sum = 0, sp = h * 0.16 * (spread == null ? 1 : spread); c.font = font(f, z); s.split('').forEach(function (ch) { var w = c.measureText(ch).width + sp; W.push(w); sum += w; }); if (sum / r > 5.9) return arc(c, s, r, f, h * 5.9 * r / sum, col, bottom, spread, cy);
    var a = (bottom ? 1 : -1) * sum / r / 2; c.save(); c.translate(0, cy || 0); c.fillStyle = col; c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    s.split('').forEach(function (ch, i) { var d = W[i] / r; a += (bottom ? -1 : 1) * d / 2; c.save(); c.rotate(a); c.translate(0, bottom ? r + h : -r); c.fillText(ch, 0, 0); c.restore(); a += (bottom ? -1 : 1) * d / 2; }); c.restore();
  }
  function poly(c, P) { c.beginPath(); P.forEach(function (p, i) { if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); }); c.closePath(); }
  function round(c, P, r) { c.beginPath(); var n = P.length, a = P[n - 1], b = P[0]; c.moveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); for (var i = 0; i < n; i++) { var p = P[i], q = P[(i + 1) % n]; c.arcTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, r); } c.closePath(); }
  function reg(n, R, a0, k) { var o = []; for (var i = 0; i < n; i++) { var a = i / n * TAU + (a0 || 0), r = k && i % 2 ? R * k : R; o.push([Math.cos(a) * r, Math.sin(a) * r]); } return o; }
  function wavy(c, R, n, d) { c.beginPath(); for (var i = 0; i <= 180; i++) { var a = i / 180 * TAU, r = R * (1 - d + d * Math.cos(a * n)); c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); }
  function rr(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }
  // 모양: 이름과 크기(k)만 바꿔 바깥 모양과 안쪽 선을 함께 그림
  var SH = {
    circle: function (c, k) { c.beginPath(); c.arc(0, 0, 96 * k, 0, TAU); },
    burst: function (c, k) { poly(c, reg(32, 104 * k, 0.1, 0.8)); },
    spike: function (c, k) { poly(c, reg(40, 104 * k, 0, 0.88)); },
    scallop: function (c, k) { wavy(c, 102 * k, 12, 0.055); },
    flower: function (c, k) { wavy(c, 108 * k, 8, 0.1); },
    hex: function (c, k) { round(c, reg(6, 104 * k, PI / 6), 12 * k); },
    penta: function (c, k) { round(c, reg(5, 108 * k, -PI / 2), 12 * k); },
    tri: function (c, k) { round(c, [[0, -122 * k], [118 * k, 82 * k], [-118 * k, 82 * k]], 26 * k); },
    arch: function (c, k) { var w = 78 * k, h = 104 * k; c.beginPath(); c.moveTo(-w, h); c.lineTo(-w, -h + w); c.arc(0, -h + w, w, PI, 0); c.lineTo(w, h); c.closePath(); },
    sq: function (c, k) { rr(c, -88 * k, -88 * k, 176 * k, 176 * k, 22 * k); },
    wide: function (c, k) { rr(c, -118 * k - (k - 1) * 0, -70 * k, 236 * k, 140 * k, 16 * k); },
    pill: function (c, k) { var g = (1 - k) * 90; rr(c, -122 + g, -50 + g, 244 - 2 * g, 100 - 2 * g, 60); },
    plate: function (c, k) { var w = 82 * k, h = 104 * k, q = 24 * k; c.beginPath(); c.moveTo(-w + q, -h); c.lineTo(w - q, -h); c.arc(w, -h, q, PI, PI / 2, true); c.lineTo(w, h - q); c.arc(w, h, q, -PI / 2, PI, true); c.lineTo(-w + q, h); c.arc(-w, h, q, 0, -PI / 2, true); c.lineTo(-w, -h + q); c.arc(-w, -h, q, PI / 2, 0, true); c.closePath(); },
    ticket: function (c, k) { var g = (1 - k) * 80, w = 124 - g, h = 62 - g, q = 14; c.beginPath(); c.moveTo(-w, -h); c.lineTo(w, -h); c.lineTo(w, -q); c.arc(w, 0, q, -PI / 2, PI / 2, true); c.lineTo(w, h); c.lineTo(-w, h); c.lineTo(-w, q); c.arc(-w, 0, q, PI / 2, -PI / 2, true); c.closePath(); },
    shield: function (c, k) { c.beginPath(); c.moveTo(0, -104 * k); c.bezierCurveTo(30 * k, -88 * k, 62 * k, -84 * k, 88 * k, -84 * k); c.bezierCurveTo(94 * k, 10 * k, 70 * k, 74 * k, 0, 108 * k); c.bezierCurveTo(-70 * k, 74 * k, -94 * k, 10 * k, -88 * k, -84 * k); c.bezierCurveTo(-62 * k, -84 * k, -30 * k, -88 * k, 0, -104 * k); c.closePath(); },
    wave: function (c, k) { var g = (1 - k) * 80, w = 126 - g, h = 52 - g, i; c.beginPath(); for (i = 0; i <= 40; i++) c.lineTo(-w + 2 * w * i / 40, -h + Math.sin(i / 40 * TAU) * 18); for (i = 40; i >= 0; i--) c.lineTo(-w + 2 * w * i / 40, h + Math.sin(i / 40 * TAU) * 18); c.closePath(); },
    bubble: function (c, k) { var g = (1 - k) * 80, x = -106 + g, y = -84 + g, X = 106 - g, Y = 48 - g, r = 34 - g; c.beginPath(); c.moveTo(x + r, y); c.arcTo(X, y, X, Y, r); c.arcTo(X, Y, x, Y, r); c.lineTo(66, Y); c.quadraticCurveTo(70, Y + 24, 88, Y + 40); c.quadraticCurveTo(46, Y + 32, 26, Y); c.arcTo(x, Y, x, y, r); c.arcTo(x, y, X, y, r); c.closePath(); }, // 몸통과 꼬리를 한 선으로 이음 (겹치면 겹친 곳이 뚫림)
    stamp: function (c, k) { var w = 84, h = 100, n = 7, m = 9, i, r = 7; if (k < 0.99) { c.beginPath(); c.rect(-w * k, -h * k, 2 * w * k, 2 * h * k); return; } c.beginPath(); c.moveTo(-w, -h); for (i = 0; i < n; i++) c.arc(-w + 2 * w * (i + 0.5) / n, -h, r, PI, 0, true); c.lineTo(w, -h); for (i = 0; i < m; i++) c.arc(w, -h + 2 * h * (i + 0.5) / m, r, -PI / 2, PI / 2, true); c.lineTo(w, h); for (i = n - 1; i >= 0; i--) c.arc(-w + 2 * w * (i + 0.5) / n, h, r, 0, PI, true); c.lineTo(-w, h); for (i = m - 1; i >= 0; i--) c.arc(-w, -h + 2 * h * (i + 0.5) / m, r, PI / 2, -PI / 2, true); c.closePath(); }
  };
  function base(c, sh, col, line, k, lw) { SH[sh](c, 1); c.fillStyle = col; c.fill(); if (line) { c.lineJoin = 'round'; SH[sh](c, k || 0.89); c.strokeStyle = line; c.lineWidth = lw || 4; c.stroke(); } }
  function route(c, P, x, y, s, col, w, dots) { if (!P) return; c.beginPath(); P.forEach(function (p, i) { if (i) c.lineTo(x + p[0] * s, y + p[1] * s); else c.moveTo(x + p[0] * s, y + p[1] * s); }); c.strokeStyle = col; c.lineWidth = w; c.lineJoin = c.lineCap = 'round'; c.stroke(); if (dots) [P[0], P[P.length - 1]].forEach(function (p) { c.beginPath(); c.arc(x + p[0] * s, y + p[1] * s, w * 1.25, 0, TAU); c.fillStyle = dots; c.fill(); c.strokeStyle = col; c.lineWidth = w * 0.7; c.stroke(); }); }
  function line(c, P, col, w) { c.beginPath(); P.forEach(function (p, i) { if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); }); c.strokeStyle = col; c.lineWidth = w; c.lineJoin = c.lineCap = 'round'; c.stroke(); }
  function rays(c, n, r0, r1, col, w, a0, a1) { for (var i = 0; i < n; i++) { var a = a0 == null ? i / n * TAU : a0 + (a1 - a0) * i / (n - 1), q = i % 2 ? 0.9 : 1; line(c, [[Math.cos(a) * r0, Math.sin(a) * r0], [Math.cos(a) * r1 * q, Math.sin(a) * r1 * q]], col, w); } }
  function spark(c, x, y, r, col) { c.beginPath(); for (var i = 0; i < 4; i++) { var a = i * PI / 2 - PI / 2; if (!i) c.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); var b = a + PI / 2; c.quadraticCurveTo(x + Math.cos(a + PI / 4) * r * 0.12, y + Math.sin(a + PI / 4) * r * 0.12, x + Math.cos(b) * r, y + Math.sin(b) * r); } c.closePath(); c.fillStyle = col; c.fill(); }
  function face(c, x, y, r, col, m) { [-1, 1].forEach(function (s) { c.beginPath(); c.ellipse(x + s * r * 0.33, y - r * 0.2, r * 0.1, r * 0.19, 0, 0, TAU); c.fillStyle = col; c.fill(); }); c.beginPath(); c.arc(x, y + r * 0.04, r * 0.56, 0.18 * PI, 0.82 * PI); c.strokeStyle = col; c.lineWidth = r * 0.11; c.lineCap = 'round'; c.stroke(); }

  /* ---- 매일 러닝 스티커 ----  o: { P 코스, km, u 'KM', dt 'DEC 14', wd 'MON', d 14 } */
  var DIST = [ // 거리만
    { n: 'burst', b: WH, d: function (c, o) { base(c, 'burst', RED); T(c, o.dt, 0, -38, 'futura', 15, YEL); T(c, o.km, 0, 2, 'ex', 44, WH, { w: 140 }); T(c, o.u, 0, 42, 'ex', 16, YEL); } },
    { n: 'extrude', b: WH, bw: 11, d: function (c, o) { T(c, o.km, -6, -12, 'anton', 92, LIME, { w: 200, sk: 0.12, sky: -0.08, ex: 17, ol: 6 }); c.save(); c.rotate(-0.08); rr(c, -62, 52, 124, 34, 17); c.fillStyle = INK; c.fill(); T(c, o.dt + ' · ' + o.u, 0, 69, 'anton', 16, LIME, { w: 100 }); c.restore(); } },
    { n: 'beads', b: WH, bw: 8, d: function (c, o) { var s = (o.km + o.u).split(''), n = s.length, r = Math.min(27, 220 / n / 1.75); s.forEach(function (ch, i) { var x = (i - (n - 1) / 2) * r * 1.8, y = Math.sin(i * 1.5) * 13 - 8; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = INK; c.fill(); if (ch === '.') { c.beginPath(); c.arc(x, y + r * 0.3, r * 0.17, 0, TAU); c.fillStyle = YEL; c.fill(); } else T(c, ch, x, y, 'russo', r * 0.95, YEL); }); rr(c, -44, 32, 88, 28, 14); c.fillStyle = YEL; c.fill(); T(c, o.dt, 0, 46, 'russo', 13, INK); } },
    { n: 'ticket', b: WH, d: function (c, o) { base(c, 'ticket', CYAN); T(c, o.dt, -46, -36, 'pace', 17, PURP); T(c, o.km, -46, 6, 'ex', 42, PURP, { w: 128 }); T(c, 'ADMIT ONE RUN', -46, 44, 'mono', 8, PURP); line(c, [[30, -54], [30, 54]], PURP, 2); for (var i = 0, y = -46; y < 44; i++) { var h = 2 + 5 * rnd(i + o.d); c.fillStyle = PURP; c.fillRect(44, y, 40, h); y += h + 2 + 3 * rnd(i + 0.5); } T(c, o.u, 100, 0, 'pace', 17, PURP, { r: PI / 2 }); } },
    { n: 'bubble', b: WH, d: function (c, o) { base(c, 'bubble', INK); T(c, o.dt + ',', 0, -56, 'marker', 17, WH); T(c, o.km, 0, -16, 'marker', 48, '#2BFF88', { w: 180 }); T(c, 'KILOMETERS!'.replace('KILOMETERS', o.u === 'KM' ? 'KILOMETERS' : 'MILES'), 0, 28, 'marker', 15, WH); } },
    { n: 'watch', b: WH, d: function (c, o) { c.fillStyle = INK; rr(c, -38, -112, 76, 224, 14); c.fill(); rr(c, -76, -76, 152, 152, 34); c.fill(); rr(c, 74, -16, 12, 32, 5); c.fill(); rr(c, -62, -62, 124, 124, 22); c.fillStyle = LIME; c.fill(); T(c, o.wd + ' ' + o.dt, 0, -38, 'lcd', 14, INK, { w: 104 }); T(c, o.km, 0, 0, 'lcd', 40, INK, { w: 108 }); T(c, o.u, 0, 39, 'lcd', 15, INK); } },
    { n: 'wave', b: INK, bw: 7, d: function (c, o) { base(c, 'wave', PINK); var s = o.km + ' ' + o.u; c.save(); c.transform(1, -0.12, 0, 1, 0, 0); T(c, s, 0, 12, 'toma', 32, INK, { w: 158 }); T(c, o.dt, 0, -18, 'toma', 12, INK); c.restore(); } },
    { n: 'sign', b: WH, d: function (c, o) { base(c, 'tri', YEL, INK, 0.87, 7); T(c, o.dt, 0, -44, 'anton', 14, INK); T(c, o.km, 0, 2, 'anton', 50, INK, { w: 96 }); T(c, o.u + ' AHEAD', 0, 44, 'anton', 15, INK); } },
    { n: 'cards', b: WH, d: function (c, o) { rr(c, -112, -72, 224, 144, 18); c.fillStyle = ORNG; c.fill(); T(c, o.dt, -94, -48, 'gothic', 14, INK, { al: 'l' }); T(c, o.u, 80, -48, 'gothic', 14, INK); var ch = o.km.split(''), dw = 0.42, sum = 0, W = 188, gap = 5; ch.forEach(function (q) { sum += q === '.' ? dw : 1; }); var w = Math.min(54, (W - gap * (ch.length - 1)) / sum), x = -(w * sum + gap * (ch.length - 1)) / 2;
      ch.forEach(function (q) { var k = q === '.' ? w * dw : w; rr(c, x, -30, k, 88, 8); c.fillStyle = INK; c.fill(); if (q === '.') { c.beginPath(); c.arc(x + k / 2, 40, 6, 0, TAU); c.fillStyle = YEL; c.fill(); } else T(c, q, x + k / 2, 14, 'anton', 62, CRM, { w: k - 9 }); c.fillStyle = INK; c.fillRect(x, 12.5, k, 3); x += k + gap; }); } }
  ];
  // 육상 트랙: 붉은 레인과 흰 선, 초록 잔디
  DIST.push({ n: 'track', b: WH, d: function (c, o) { function st(g) { var h = 80 - g, w = 124 - g; rr(c, -w, -h, 2 * w, 2 * h, h); } st(0); c.fillStyle = '#D9482B'; c.fill(); [8, 16].forEach(function (g) { st(g); c.strokeStyle = WH; c.lineWidth = 2; c.stroke(); }); st(25); c.fillStyle = '#17A35A'; c.fill(); c.strokeStyle = WH; c.lineWidth = 3; c.stroke();
    c.save(); c.beginPath(); st(1); c.clip(); c.fillStyle = WH; for (var i = 0; i < 6; i++) for (var j = 0; j < 2; j++) if ((i + j) % 2 === 0) c.fillRect(30 + j * 6, 56 + i * 6, 6, 6); c.restore(); // 결승선
    T(c, o.dt, 0, -35, 'anton', 15, WH); T(c, o.km, 0, 1, 'anton', 44, WH, { w: 130 }); T(c, o.u, 0, 38, 'anton', 14, WH); } });
  var MAPS = [ // 코스만 (날짜는 항상)
    { n: 'ring', b: WH, d: function (c, o) { base(c, 'circle', BLUE, WH, 0.68, 3); arc(c, o.dt, 74, 'gothic', 13, WH); arc(c, 'I RAN THIS', 74, 'gothic', 13, WH, true); route(c, o.P, 0, 0, 92, LIME, 7); } },
    { n: 'arch', b: PINK, bw: 8, d: function (c, o) { base(c, 'arch', PINK, INK, 0.92, 4); route(c, o.P, 0, -22, 112, INK, 6.5, WH); T(c, o.dt, 0, 72, 'gothic', 19, INK, { w: 120 }); } },
    { n: 'line', b: LIME, bw: 15, d: function (c, o) { route(c, o.P, 0, -12, 170, PURP, 12); c.save(); c.rotate(-0.06); rr(c, -48, 58, 96, 32, 16); c.fillStyle = PURP; c.fill(); T(c, o.dt, 0, 74, 'marker', 17, LIME); c.restore(); } },
    { n: 'stamp', b: null, d: function (c, o) { base(c, 'stamp', CRM); c.fillStyle = GRN; c.fillRect(-68, -84, 136, 130); route(c, o.P, 0, -19, 102, CRM, 6); T(c, o.dt, -66, 70, 'opera', 17, INK, { al: 'l' }); T(c, String(o.d), 52, 70, 'opera', 24, RED); } },
    { n: 'hex', b: WH, d: function (c, o) { base(c, 'hex', TEAL, PURP, 0.89, 4); base2(c, 'hex', PURP, 0.8, 2.5); route(c, o.P, 0, -18, 88, PURP, 7); T(c, o.dt, 0, 46, 'speed', 17, PURP); } },
    { n: 'pin', b: WH, d: function (c, o) { c.beginPath(); c.arc(0, -26, 74, 0.82 * PI, 0.18 * PI); c.quadraticCurveTo(40, 54, 0, 108); c.quadraticCurveTo(-40, 54, -60, 17); c.closePath(); c.fillStyle = MAG; c.fill(); c.beginPath(); c.arc(0, -26, 56, 0, TAU); c.fillStyle = INK; c.fill(); route(c, o.P, 0, -30, 74, MAG, 6); T(c, o.dt, 0, 52, 'anton', 18, INK); } },
    { n: 'penta', b: ORNG, bw: 7, d: function (c, o) { base(c, 'penta', ORNG, YEL, 0.88, 4); route(c, o.P, 0, -14, 88, YEL, 7); T(c, o.dt, 0, 48, 'opera', 18, YEL, { w: 92 }); } }
  ];
  function base2(c, sh, col, k, lw) { SH[sh](c, k); c.strokeStyle = col; c.lineWidth = lw; c.stroke(); }
  var BOTH = [ // 코스 + 거리
    { n: 'bib', b: null, d: function (c, o) { rr(c, -108, -84, 216, 168, 8); c.fillStyle = WH; c.fill(); c.fillStyle = BLUE; rr(c, -108, -84, 216, 40, [8, 8, 0, 0]); c.fill(); c.fillRect(-108, 58, 216, 26); [[-96, -74], [96, -74], [-96, 72], [96, 72]].forEach(function (p) { c.beginPath(); c.arc(p[0], p[1], 5, 0, TAU); c.fillStyle = INK; c.fill(); }); T(c, o.dt, 0, -64, 'anton', 18, WH); T(c, o.km, -28, 6, 'anton', 66, INK, { w: 134 }); route(c, o.P, 72, 4, 56, RED, 5); T(c, o.u === 'KM' ? 'KILOMETERS' : 'MILES', 0, 71, 'anton', 12, WH); } },
    { n: 'scallop', b: WH, d: function (c, o) { base(c, 'scallop', PURP, LIME, 0.86, 3.5); route(c, o.P, 0, -30, 78, LIME, 6); T(c, o.km, 0, 30, 'gothic', 30, WH, { w: 124 }); T(c, o.u + ' · ' + o.dt, 0, 60, 'gothic', 11, LIME); } },
    { n: 'plate', b: WH, d: function (c, o) { base(c, 'plate', PINK); T(c, 'I WAS HERE', 0, -76, 'toma', 13, RED, { w: 104 }); route(c, o.P, 0, -14, 96, RED, 6); T(c, o.km + ' ' + o.u, 0, 62, 'toma', 22, RED, { w: 124 }); T(c, o.dt, 0, 90, 'mono', 10, RED); } },
    { n: 'shield', b: INK, bw: 7, d: function (c, o) { base(c, 'shield', YEL, INK, 0.88, 5); T(c, o.dt, 0, -60, 'bebas', 18, INK); T(c, o.km, 0, -20, 'bebas', 46, INK, { w: 130 }); route(c, o.P, 0, 42, 62, INK, 5); } },
    { n: 'rays', b: WH, d: function (c, o) { base(c, 'sq', LIME); rays(c, 36, 66, 84, INK, 4); c.beginPath(); c.arc(0, 0, 58, 0, TAU); c.fillStyle = LIME; c.fill(); T(c, o.dt, 0, -42, 'bebas', 14, INK); T(c, o.km, 0, -14, 'bebas', 38, INK, { w: 100 }); route(c, o.P, 0, 32, 42, INK, 4.5); } },
    { n: 'card', b: null, d: function (c, o) { rr(c, -86, -104, 172, 208, 10); c.fillStyle = WH; c.fill(); c.fillStyle = INK; c.fillRect(-74, -92, 148, 140); route(c, o.P, 0, -22, 112, ORNG, 6); T(c, o.km + o.u.toLowerCase(), 0, 68, 'marker', 24, INK, { w: 140 }); T(c, o.dt, 0, 92, 'marker', 11, ORNG); } },
    { n: 'flower', b: CYAN, bw: 6, d: function (c, o) { base(c, 'flower', CYAN); c.beginPath(); c.arc(0, 0, 72, 0, TAU); c.fillStyle = YEL; c.fill(); route(c, o.P, 0, -30, 46, PURP, 5); T(c, o.km, 0, 14, 'futura', 32, PURP, { w: 112 }); T(c, o.dt, 0, 45, 'futura', 13, PURP); } }
  ];
  /* ---- 빈 곳을 채우는 스티커 ---- */
  function boltP(k) { return [[14 * k, -104 * k], [-54 * k, 14 * k], [-8 * k, 14 * k], [-26 * k, 104 * k], [56 * k, -26 * k], [10 * k, -26 * k], [40 * k, -104 * k]]; }
  var FILL = [
    { n: 'SMILE', b: WH, d: function (c) { c.beginPath(); c.arc(0, 0, 90, 0, TAU); c.fillStyle = YEL; c.fill(); face(c, 0, 0, 90, INK); } },
    { n: 'BOLT', b: BLUE, bw: 14, d: function (c) { poly(c, boltP(1)); c.fillStyle = YEL; c.fill(); } },
    { n: 'SNOWMAN', b: WH, d: function (c) { var BR = '#8A5A3C'; [-1, 1].forEach(function (m) { line(c, [[m * 44, 22], [m * 84, -14]], BR, 9); line(c, [[m * 74, -5], [m * 76, -32]], BR, 8); line(c, [[m * 74, -5], [m * 103, -6]], BR, 8); });
      function ball(y, R) { c.save(); c.beginPath(); c.arc(0, y, R, 0, TAU); c.fillStyle = '#D3E4F0'; c.fill(); c.clip(); c.beginPath(); c.arc(-R * 0.24, y - R * 0.06, R, 0, TAU); c.fillStyle = '#F7FBFF'; c.fill(); c.restore(); } ball(46, 58); ball(-42, 41);
      c.save(); c.translate(0, -82); c.rotate(0.12); rr(c, -34, -8, 68, 17, 8); c.fillStyle = BLUE; c.fill(); c.beginPath(); c.arc(0, -6, 28, PI, 0); c.closePath(); c.fill(); c.beginPath(); c.arc(0, -35, 9, 0, TAU); c.fillStyle = YEL; c.fill(); c.restore(); // 털모자
      [[-17, -48], [15, -48]].forEach(function (q) { c.beginPath(); c.arc(q[0], q[1], 5.5, 0, TAU); c.fillStyle = INK; c.fill(); }); c.beginPath(); c.moveTo(-2, -42); c.quadraticCurveTo(-22, -34, -37, -24); c.quadraticCurveTo(-14, -26, -1, -29); c.arc(-1, -35.5, 6.5, PI / 2, -PI / 2, true); c.closePath(); c.fillStyle = ORNG; c.fill();
      [22, 48, 74].forEach(function (y) { c.beginPath(); c.arc(0, y, 6, 0, TAU); c.fillStyle = RED; c.fill(); }); } },
    { n: 'UMBRELLA', b: YEL, bw: 11, d: function (c) { line(c, [[0, -70], [0, 72]], INK, 8); c.beginPath(); c.arc(17, 72, 17, PI, 0, true); c.strokeStyle = INK; c.lineWidth = 8; c.lineCap = 'round'; c.stroke(); c.beginPath(); c.arc(0, 6, 92, PI, 0); [61, 0, -61].forEach(function (x) { c.arc(x, 6, 30.6, 0, PI, true); }); c.closePath(); c.fillStyle = BLUE; c.fill(); c.strokeStyle = INK; c.lineWidth = 7; c.lineJoin = 'round'; c.stroke(); [-1, 1].forEach(function (s) { c.beginPath(); c.moveTo(0, -86); c.quadraticCurveTo(s * 34, -46, s * 31, -20); c.stroke(); }); } },
    { n: 'SUN', b: WH, d: function (c) { for (var i = 0; i < 8; i++) { var a = i / 8 * TAU + PI / 8; line(c, [[Math.cos(a) * 78, Math.sin(a) * 78], [Math.cos(a) * 95, Math.sin(a) * 95]], ORNG, 17); } c.beginPath(); c.arc(0, 0, 57, 0, TAU); c.fillStyle = YEL; c.fill(); c.save(); c.clip(); c.beginPath(); c.arc(-12, -10, 57, 0, TAU); c.rect(70, -70, -140, 140); c.fillStyle = '#FFC21A'; c.fill('evenodd'); c.restore(); } },
    { n: 'RAIN', b: WH, d: function (c) { [[-44, 74], [-4, 96], [38, 74]].forEach(function (q) { line(c, [[q[0] + 9, q[1] - 30], [q[0] - 3, q[1]]], '#3FC1FF', 12); }); function cloud(dx, dy, col) { c.beginPath(); [[-52, 0, 33], [-14, -32, 45], [34, -20, 36], [60, 6, 27]].forEach(function (q) { c.moveTo(q[0] + dx + q[2], q[1] + dy); c.arc(q[0] + dx, q[1] + dy, q[2], 0, TAU); }); c.rect(-52 + dx, -4 + dy, 112, 37); c.fillStyle = col; c.fill(); } cloud(0, 0, '#AEBBC6'); c.save(); c.beginPath(); [[-52, 0, 33], [-14, -32, 45], [34, -20, 36], [60, 6, 27]].forEach(function (q) { c.moveTo(q[0] + q[2], q[1]); c.arc(q[0], q[1], q[2], 0, TAU); }); c.rect(-52, -4, 112, 37); c.clip(); cloud(-7, -12, '#E3E9EE'); c.restore(); } },
    { n: 'RAINBOW', b: WH, d: function (c) { [[RED, 92], [ORNG, 78], [YEL, 64], [GRN, 50], [BLUE, 36], ['#8A3FFC', 22]].forEach(function (q) { c.beginPath(); c.arc(0, 34, q[1], PI, 0); c.strokeStyle = q[0]; c.lineWidth = 14.6; c.lineCap = 'butt'; c.stroke(); }); [-1, 1].forEach(function (m) { c.beginPath(); [[m * 82, 40, 21], [m * 56, 32, 25], [m * 32, 42, 18]].forEach(function (q) { c.moveTo(q[0] + q[2], q[1]); c.arc(q[0], q[1], q[2], 0, TAU); }); c.rect(m > 0 ? 32 : -82, 40, 50, 20); c.fillStyle = '#DCEBF7'; c.fill(); }); } },
    { n: 'HEART', b: WH, d: function (c) { c.beginPath(); c.moveTo(0, 84); c.bezierCurveTo(-120, 4, -92, -84, -42, -80); c.bezierCurveTo(-16, -78, -4, -60, 0, -44); c.bezierCurveTo(4, -60, 16, -78, 42, -80); c.bezierCurveTo(92, -84, 120, 4, 0, 84); c.closePath(); c.fillStyle = RED; c.fill(); line(c, [[-62, -8], [-32, -8], [-18, -38], [2, 26], [18, -8], [62, -8]], WH, 9); } },
    { n: 'FLAME', b: WH, d: function (c) { c.beginPath(); c.moveTo(6, -106); c.bezierCurveTo(20, -58, 84, -28, 74, 38); c.bezierCurveTo(68, 84, 34, 102, 0, 102); c.bezierCurveTo(-38, 102, -74, 78, -74, 32); c.bezierCurveTo(-74, 0, -54, -18, -44, -44); c.bezierCurveTo(-34, -28, -26, -24, -20, -22); c.bezierCurveTo(-26, -54, -14, -86, 6, -106); c.closePath(); c.fillStyle = RED; c.fill(); c.beginPath(); c.moveTo(4, -8); c.bezierCurveTo(10, 16, 42, 26, 38, 58); c.bezierCurveTo(34, 82, 16, 90, 0, 90); c.bezierCurveTo(-20, 90, -40, 78, -38, 52); c.bezierCurveTo(-36, 28, -4, 22, 4, -8); c.closePath(); c.fillStyle = YEL; c.fill(); } },
    { n: 'MOON', b: '#1D2F8F', bw: 12, d: function (c) { c.save(); c.rotate(-0.35); c.beginPath(); c.arc(-4, 0, 88, 0, TAU); c.fillStyle = '#FFE98A'; c.fill(); c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.arc(40, 0, 72, 0, TAU); c.fill(); c.restore(); poly(c, reg(10, 34, -PI / 2 + 0.2, 0.46).map(function (q) { return [q[0] + 38, q[1] - 4]; })); c.fillStyle = WH; c.fill(); } },
    { n: 'MOUNTAIN', b: WH, d: function (c) { c.beginPath(); c.arc(50, -44, 34, 0, TAU); c.fillStyle = '#FFB52E'; c.fill();
      function peak(x, y, w, hh, a, b, sn) { var L = [x - w, y + hh], Q = [x + w, y + hh], m = 0.36; poly(c, [L, [x, y], Q]); c.fillStyle = a; c.fill(); c.save(); c.clip(); poly(c, [[x, y], Q, [x + w * 0.12, y + hh], [x - w * 0.1, y + hh * 0.62], [x + w * 0.1, y + hh * 0.36]]); c.fillStyle = b; c.fill(); poly(c, [[x, y - 4], [x + w * m, y + hh * m], [x + w * 0.19, y + hh * 0.29], [x + w * 0.07, y + hh * 0.42], [x - w * 0.08, y + hh * 0.29], [x - w * 0.21, y + hh * 0.41], [x - w * m, y + hh * m]]); c.fillStyle = sn; c.fill(); poly(c, [[x, y - 4], [x + w * m, y + hh * m], [x + w * 0.19, y + hh * 0.29], [x + w * 0.1, y + hh * 0.36]]); c.fillStyle = 'rgba(70,110,190,.28)'; c.fill(); c.restore(); }
      peak(56, -34, 62, 104, '#7C8FE8', '#5B6ED0', WH); peak(-22, -86, 90, 156, '#3E57D6', '#2A3CA6', WH);
      c.beginPath(); c.moveTo(-116, 74); c.bezierCurveTo(-100, 40, -62, 38, -34, 50); c.bezierCurveTo(0, 62, 26, 32, 62, 38); c.bezierCurveTo(94, 42, 114, 56, 118, 74); c.closePath(); c.fillStyle = GRN; c.fill();
      [[-74, 26, 1], [-52, 36, 0.8], [78, 30, 0.95]].forEach(function (q) { c.fillStyle = '#0A6B3A'; [[0, 17], [13, 21], [27, 25]].forEach(function (z) { poly(c, [[q[0], q[1] + (z[0] - 16) * q[2]], [q[0] - z[1] * 0.72 * q[2], q[1] + (z[0] + 12) * q[2]], [q[0] + z[1] * 0.72 * q[2], q[1] + (z[0] + 12) * q[2]]]); c.fill(); }); }); } },
    { n: 'BOTTLE', b: WH, d: function (c) { c.save(); c.rotate(0.1); var BD = CYAN; rr(c, -11, -112, 22, 26, 7); c.fillStyle = INK; c.fill(); rr(c, -17, -96, 34, 18, 5); c.fill(); rr(c, -36, -82, 72, 26, 8); c.fillStyle = MAG; c.fill(); [-24, -12, 0, 12, 24].forEach(function (x) { line(c, [[x, -76], [x, -63]], '#C41FAE', 3); });
      c.beginPath(); c.moveTo(-36, -56); c.lineTo(36, -56); c.bezierCurveTo(50, -46, 50, -30, 50, -20); c.bezierCurveTo(50, -8, 40, -4, 40, 8); c.bezierCurveTo(40, 20, 50, 24, 50, 36); c.lineTo(50, 90); c.quadraticCurveTo(50, 104, 36, 104); c.lineTo(-36, 104); c.quadraticCurveTo(-50, 104, -50, 90); c.lineTo(-50, 36); c.bezierCurveTo(-50, 24, -40, 20, -40, 8); c.bezierCurveTo(-40, -4, -50, -8, -50, -20); c.bezierCurveTo(-50, -30, -50, -46, -36, -56); c.closePath(); c.fillStyle = BD; c.fill(); c.save(); c.clip(); c.fillStyle = '#0FA6BA'; c.fillRect(24, -60, 30, 170); c.fillStyle = INK; c.fillRect(-60, 36, 120, 46); line(c, [[-34, -34], [-34, -18]], WH, 7); line(c, [[-34, 92], [-34, 93]], WH, 6); c.restore();
      [-2, 9, 20].forEach(function (y) { line(c, [[-24, y], [24, y]], '#0B7E8E', 4); }); T(c, 'RUN', 0, 59, 'anton', 29, LIME, { sk: 0.12 }); c.restore(); } },
    { n: 'STAR', b: WH, d: function (c) { round(c, reg(10, 104, -PI / 2, 0.52), 9); c.fillStyle = PINK; c.fill(); face(c, 0, -6, 48, INK); } },
    { n: 'SPARK', b: WH, d: function (c) { spark(c, -10, 6, 96, '#22EE7A'); spark(c, 66, -58, 36, INK); } },
    { n: 'RUNIMATE', b: WH, d: function (c) { rr(c, -122, -44, 244, 88, 44); c.fillStyle = ORNG; c.fill(); T(c, 'RUNIMATE', 0, 0, 'anton', 50, INK, { w: 194 }); } },
    { n: 'RUNIMATE 3D', b: WH, bw: 10, d: function (c) { var A = 'RUNI', B = 'MATE'; [A, B].forEach(function (w, j) { w.split('').forEach(function (ch, i) { T(c, ch, -72 + i * 46 + j * 12, -38 + j * 72 + (i % 2 ? -7 : 7), 'anton', 56, PINK, { ex: 13, ol: 5, exc: BLUE, r: (i % 2 ? 1 : -1) * 0.07 }); }); }); } },
    { n: 'GOOD RUN', b: LIME, bw: 13, d: function (c) { T(c, 'GOOD', 0, -30, 'marker', 58, PURP, { w: 190, r: -0.07 }); T(c, 'RUN!', 8, 38, 'marker', 58, PURP, { w: 190, r: -0.07 }); } },
    { n: '+1 KM', b: WH, d: function (c) { c.beginPath(); c.roundRect(-104, -38, 208, 84, 20); c.fillStyle = '#0A8F4C'; c.fill(); c.beginPath(); c.roundRect(-104, -52, 208, 84, 20); c.fillStyle = '#22EE7A'; c.fill(); T(c, '+1 KM', 0, -10, 'gothic', 38, INK, { w: 172 }); } },
    { n: 'EASY PACE', b: null, d: function (c) { base(c, 'wide', GRN, INK, 0.9, 4); T(c, 'EASY', 0, -26, 'opera', 38, CRM); T(c, 'DOES IT', 0, 28, 'opera', 30, CRM); } },
    { n: 'SEE YOU OUT THERE', b: WH, d: function (c) { base(c, 'circle', SKY); T(c, 'SEE YOU', 0, -30, 'pace', 32, PURP, { r: -0.05 }); T(c, 'OUT THERE', 0, 12, 'pace', 32, PURP, { w: 156, r: -0.05 }); T(c, 'RAIN OR SHINE', 0, 54, 'gothic', 9, PURP, { r: -0.05 }); } }
  ];
  // 그 달에 실제로 달성했을 때만 나오는 스티커
  var EARN = [
    { n: '10K', need: 10, b: WH, bw: 10, d: function (c) { T(c, '10K', -8, -4, 'futura', 96, PINK, { w: 188, ex: 18, ol: 5, exc: '#083B1E' }); } },
    { n: '20K', need: 20, b: INK, bw: 8, d: function (c) { base(c, 'burst', MAG); T(c, '20K', 0, 0, 'marker', 62, BLUE, { w: 142, r: -0.12 }); } },
    { n: 'HALF', need: 21, to: 42, b: WH, d: function (c) { base(c, 'arch', ORNG, INK, 0.92, 4); arc(c, 'HALF', 37, 'anton', 25, INK, false, 1.2, -20); T(c, '21.1', 0, 18, 'anton', 58, INK, { w: 118 }); T(c, 'MARATHON', 0, 72, 'anton', 24, INK, { w: 118 }); } },
    { n: 'MARATHON', need: 42, to: 45, b: WH, d: function (c) { poly(c, [[-60, -116], [-20, -116], [22, -24], [-20, -10]]); c.fillStyle = CYAN; c.fill(); poly(c, [[60, -116], [20, -116], [-22, -24], [20, -10]]); c.fillStyle = PURP; c.fill(); c.save(); c.translate(0, 36); wavy(c, 82, 16, 0.035); c.fillStyle = YEL; c.fill(); c.beginPath(); c.arc(0, 0, 65, 0, TAU); c.strokeStyle = INK; c.lineWidth = 4; c.stroke(); T(c, 'MARATHON', 0, -29, 'anton', 17, INK, { w: 82 }); T(c, '42', 0, 6, 'ex', 38, INK, { w: 100 }); T(c, '.195', 0, 41, 'ex', 15, INK); c.restore(); } },
    { n: 'ULTRA RUNNER', need: 45, b: WH, d: function (c) { base(c, 'hex', INK, ORNG, 0.89, 4); round(c, [[-60, -16], [-18, -74], [6, -42], [22, -60], [60, -16]], 5); c.fillStyle = ORNG; c.fill(); T(c, 'ULTRA', 0, 10, 'speed', 30, WH, { w: 126 }); T(c, 'RUNNER', 0, 44, 'speed', 18, ORNG, { w: 92 }); } }
  ];
  /* ---- 마지막 총거리 스티커: 모양은 매번 다르게, 색은 사용자가 고름 ---- */
  function lum(h) { return parseInt(h.substr(1, 2), 16) * 0.3 + parseInt(h.substr(3, 2), 16) * 0.59 + parseInt(h.substr(5, 2), 16) * 0.11; }
  // 입체 글자 모양들. a: 글자색, e: 옆면 색
  var LET = {
    letters: function (c, o, a, e) { T(c, 'TOTAL', -52, -56, 'anton', 24, a, { ex: 7, ol: 4, sk: 0.1, exc: e }); T(c, o.total, -8, -2, 'ex', 62, a, { w: 206, ex: 16, ol: 5, sky: -0.05, sk: 0.05, exc: e }); T(c, o.u, 66, 58, 'ex', 24, a, { ex: 8, ol: 4, exc: e }); }
  };
  var TOTAL = ['letters', 'spike', 'pill'].map(function (sh) {
    return { n: sh, b: WH, bw: LET[sh] ? 13 : 9, d: function (c, o) {
      var bg = o.color, ink = lum(bg) > 135 ? INK : WH;
      if (LET[sh]) { LET[sh](c, o, bg, lum(bg) < 60 ? '#9A9A9A' : INK); return; }
      if (sh === 'pill') { var tx = o.total + ' ' + o.u, th = 66, tw = box(c, tx, 'anton').w / box(c, 'H', 'anton').a * th; if (tw > 206) { th *= 206 / tw; tw = 206; } var ph = th * 1.72, pw = tw + ph * 0.72; rr(c, -pw / 2, -ph / 2, pw, ph, ph / 2); c.fillStyle = bg; c.fill(); T(c, tx, 0, 0, 'anton', th, lum(bg) > 170 ? INK : WH); return; }
      base(c, sh, bg, sh === 'burst' || sh === 'spike' ? null : ink, 0.88, 3); var up = 0;
      T(c, 'TOTAL', 0, -44 + up, 'anton', 20, ink); T(c, o.total, 0, 0 + up, 'ex', 46, ink, { w: 138 }); T(c, o.u, 0, 42 + up, 'ex', 19, ink); } };
  });

  /* ---- 내 사진 한 장: 폴라로이드 ---- */
  var PHOTO = { n: 'PHOTO', b: null, d: function (c, o) { rr(c, -92, -112, 184, 224, 7); c.fillStyle = '#FFFFFF'; c.fill(); var im = o.im, w = im.width, h = im.height, q = Math.min(w, h * 160 / 162), z = q * 162 / 160; c.imageSmoothingQuality = 'high'; c.drawImage(im, (w - q) / 2, (h - z) / 2, q, z, -80, -100, 160, 162); T(c, o.cap, 0, 86, 'marker', 23, INK, { w: 150 }); } };

  /* ---- 스티커 한 장 만들기: 그림 → 바깥 모양대로 테두리(칼선) → 그림자 ---- */
  function make(spec, o, R, zz) { var Z = zz || 2; // R: 반지름(540 기준 px)
    var k = R / 100 * Z, M = 150, W = Math.ceil(M * 2 * k), a = document.createElement('canvas'); a.width = a.height = W; var c = a.getContext('2d'); c.setTransform(k, 0, 0, k, W / 2, W / 2); spec.d(c, o || {});
    var cv = a; if (spec.b) { var bw = (spec.bw || 9) * k; cv = document.createElement('canvas'); cv.width = cv.height = W; var x = cv.getContext('2d'), n = 72; for (var i = 0; i < n; i++) x.drawImage(a, Math.cos(i / n * TAU) * bw, Math.sin(i / n * TAU) * bw); x.drawImage(a, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = spec.b; x.fillRect(0, 0, W, W); x.globalCompositeOperation = 'source-over'; x.drawImage(a, 0, 0); }
    var cut = document.createElement('canvas'); cut.width = cut.height = W; var e = cut.getContext('2d'); for (var h = 0; h < 12; h++) e.drawImage(cv, Math.cos(h / 12 * TAU) * 0.8 * Z, Math.sin(h / 12 * TAU) * 0.8 * Z); e.globalCompositeOperation = 'source-in'; e.fillStyle = 'rgba(0,0,0,.3)'; e.fillRect(0, 0, W, W); e.globalCompositeOperation = 'source-over'; e.drawImage(cv, 0, 0); cv = cut;
    var s = document.createElement('canvas'), q = 0.25; s.width = s.height = Math.ceil(W * q); var y = s.getContext('2d'); y.filter = 'blur(' + Math.max(1, 2.2 * Z * q) + 'px)'; y.drawImage(cv, 0, 0, s.width, s.height); y.filter = 'none'; y.globalCompositeOperation = 'source-in'; y.fillStyle = '#000'; y.fillRect(0, 0, s.width, s.height);
    return { cv: cv, sh: s, w: W / Z };
  }
  function put(c, k, x, y, a, z, lift, al) { // lift: 떠 있는 정도
    c.save(); c.translate(x, y); c.rotate(a); c.scale(z, z); var w = k.w; c.globalAlpha = (al == null ? 1 : al) * (0.42 - 0.2 * lift); var off = 3 + 46 * lift; c.save(); c.rotate(-a); c.translate(off * 0.35, off); c.rotate(a); c.drawImage(k.sh, -w / 2, -w / 2, w, w); c.restore(); c.globalAlpha = al == null ? 1 : al; c.drawImage(k.cv, -w / 2, -w / 2, w, w); c.restore();
  }

  /* ---- 월말 결산 장면 ---- */
  var TOT_MS = 10000;
  function scene(recs, opt) { // recs: [{ d:'2026-12-14', km, sec, elev, p 코스(지름 1) }]  opt: { year, month, u:{d,dl,e,el}, color, shape, seed, noun }
    var u = opt.u, S0 = opt.seed || 1, runs = recs.slice().sort(function (a, b) { return a.d < b.d ? -1 : 1; }), N = runs.length, km = 0, sec = 0, elev = 0, far = 0; runs.forEach(function (r) { km += r.km; sec += r.sec; elev += r.elev; r.kk = r.km * (opt.half || 1); far = Math.max(far, r.kk); });
    var name = FULL[opt.month], L = null;
    function monthPx(c) { var b = box(c, name, 'ex'); return Math.min(476 / b.w, 90 / b.a) * 100; }
    function layout(c, V) {
      var b = box(c, name, 'ex'), px = monthPx(c), bot = 652 - b.a * px / 100 - 26, A = V.w * (bot - V.y), want = Math.max(N + 6, Math.round(A / 13800)), nf = Math.min(20, want - N), R = Math.sqrt(A * 1.12 / PI / (N + nf)) ; R = cl(R, 44, 92);
      function F1(n) { return FILL.concat(EARN).filter(function (f) { return f.n === n; })[0]; }
      // 꼭 붙는 것: 처음 하프·마라톤·울트라를 뛴 날 바로 다음, 비 온 날 바로 다음에 우산, 겨울엔 눈사람, 저녁 러닝이 많으면(40% 이상) 달
      var pair = {}, taken = 0; EARN.forEach(function (e) { if (e.need < 21) return; for (var j = 0; j < N; j++) if (runs[j].kk >= e.need && !(runs[j].kk >= e.to)) { (pair[j] = pair[j] || []).push(e); taken++; break; } });
      for (var w = 0; w < N; w++) if (runs[w].rain) { (pair[w] = pair[w] || []).push(F1('UMBRELLA')); taken++; break; }
      var night = runs.filter(function (r) { var h = parseInt(r.t, 10); return h >= 18 || h < 4; }).length / Math.max(1, N) >= 0.4, wet = runs.some(function (r) { return r.rain; }), winter = opt.south ? opt.month > 4 && opt.month < 8 : opt.month === 11 || opt.month < 2, must = [];
      if (winter) must.push(F1('SNOWMAN')); if (night) must.push(F1('MOON')); if (far >= 20 && far < 21) must.push(F1('20K')); else if (far >= 10) must.push(F1('10K')); must.push(F1(rnd(S0) < 0.5 ? 'RUNIMATE' : 'RUNIMATE 3D'));
      var no = { UMBRELLA: 1, SNOWMAN: 1, MOON: 1 }; if (!wet) no.RAIN = 1; must.forEach(function (f) { no[f.n] = 1; }); // 날씨·계절·시간 스티커는 해당할 때만
      var pool = FILL.map(function (f, i) { return [rnd(i * 3.7 + S0 * 1.3), f]; }).filter(function (q) { return !no[q[1].n]; }).sort(function (a, b) { return a[0] - b[0]; }).map(function (q) { return q[1]; }), fill = must.concat(pool).slice(0, Math.max(must.length, nf - taken)), nm = must.length;
      var P = [], MX = 270, MY = (V.y + bot) / 2; function spot(j, r, o) { o = o || {}; var best = null, pad = o.in ? 0.95 : 0.55; for (var i = 0; i < 320; i++) { var x = V.x + r * pad + (V.w - r * 2 * pad) * rnd(j * 3.3 + i * 1.01 + S0), y = V.y + r * (o.in ? 1.15 : 0.5) + (bot - V.y - r * (o.in ? 2.1 : 1.45)) * rnd(j * 7.1 + i * 0.77 + S0 + 0.5), d = 1e9; if (o.by) { var g = Math.hypot(x - o.by[0], y - o.by[1]) / (r + o.by[2]); if (g < 0.86 || g > 1.05) continue; } P.forEach(function (q) { if (q !== o.by) d = Math.min(d, Math.hypot(q[0] - x, q[1] - y) - (q[2] - R) * 0.6 - (q.photo ? R * 1.15 : q.keep ? R * 0.75 : 0)); }); d = Math.min(d, 400) - Math.max(0, (o.in ? 160 + r * 0.9 : 185) - Math.hypot(x - MX, y - MY)) * (o.in ? 7 : o.run ? 0.25 : 0.9); if (!best || d > best[2]) best = [x, y, d]; } if (!best) return spot(j, r, { in: o.in }); var q = [best[0], best[1], r]; q.keep = !!o.in; P.push(q); return q; }
      var kinds = [DIST, MAPS, BOTH], used = {}, items = [], at = {}; var photoAt = opt.photo ? spot(777, Math.min(100, R * 1.55), { in: 1 }) : null; if (photoAt) photoAt.photo = true; Object.keys(pair).forEach(function (j) { j = +j; var a = at[j] = spot(j + 1, R * 1.05, { in: 1 }); a.p = pair[j].map(function (f, k) { return spot(j + 200 + k * 9, R, { in: 1, by: a }); }); });
      var ms0 = fill.slice(0, nm).map(function (f, j) { return /10K|20K|RUNIMATE/.test(f.n) ? null : spot(j + 50, R * 0.95, { in: 1 }); });
      runs.forEach(function (r, j) { var g = !r.p ? DIST : r.kk >= 21 ? BOTH : kinds[(j + Math.floor(rnd(S0) * 3)) % 3], key = kinds.indexOf(g), n = used[key] = (used[key] == null ? Math.floor(rnd(S0 + key) * g.length) : used[key] + 1), sp = g[n % g.length], rr2 = at[j] ? R * 1.05 : R * (1.0 + 0.1 * rnd(j + 0.3)), q = at[j] || spot(j + 1, rr2, { run: 1 }); var day = +r.d.slice(8, 10), o = { P: r.p, km: (r.km * u.d).toFixed(1), u: u.dl, dt: MON[opt.month] + ' ' + day, d: day, wd: DAY[new Date(opt.year, opt.month, day).getDay()] }; items.push({ run: true, sp: sp, o: o, R: rr2, x: q[0], y: q[1], a: (rnd(j + 0.77 + S0) - 0.5) * 0.5, ord: (j + 0.5) / N });
        (pair[j] || []).forEach(function (f, k) { items.push({ sp: f, o: {}, R: R, x: at[j].p[k][0], y: at[j].p[k][1], a: (rnd(j + k + 0.4 + S0) - 0.5) * 0.4, ord: (j + 0.5) / N + 1e-4 * (k + 1) }); }); });
      fill.forEach(function (f, j) { var ms = !!ms0[j], r = R * (ms ? 0.95 : 0.76 + 0.14 * rnd(j + 0.9)), q = ms0[j] || spot(j + 50, r); items.push({ sp: f, o: {}, R: r, x: q[0], y: q[1], a: (rnd(j + 0.17 + S0) - 0.5) * (ms ? 0.3 : 0.6), ord: (((j * 0.618 + 0.3 + rnd(S0)) % 1) * N + 0.01) / N * 0.97 }); });
      if (photoAt) items.push({ sp: PHOTO, o: { im: opt.photo, cap: name }, R: photoAt[2], x: photoAt[0], y: photoAt[1], a: (rnd(S0 + 0.6) < 0.5 ? -1 : 1) * 0.1, ord: 0.3 }); // 사진은 초반(약 2초)에 붙음. 뒤에 붙는 스티커는 사진을 가리지 않는 자리로 (spot의 q.photo)
      items.sort(function (a, b) { return a.ord - b.ord; }); items.forEach(function (it, i) { it.at = 0.35 + 5.6 * i / items.length; });
      L = { V: V.y + ',' + V.h, items: items, bot: bot, px: px, b: b, hero: null }; return L;
    }
    function draw(c, p, V, tone) {
      var t = p * TOT_MS / 1000, BG = { black: '#000000', gray: '#3D3D3D', white: '#FFFFFF' }[tone] || '#000000', FG = tone === 'white' ? '#111111' : '#FFFFFF'; if (!L || L.V !== V.y + ',' + V.h) layout(c, V);
      c.fillStyle = BG; c.fillRect(V.x, V.y, V.w, V.h); c.save(); c.beginPath(); c.rect(V.x, V.y, V.w, V.h); c.clip(); var H = 6.5, D = 0.17, hit = H + D, sh = t > hit ? 9 * Math.exp(-(t - hit) * 9) * Math.sin((t - hit) * 80) : 0; c.translate(sh, sh * 0.6);
      L.items.forEach(function (o) { var q = (t - o.at) / D; if (q <= 0) return; if (!o.k) o.k = make(o.sp, o.o, o.R, opt.z); var w = cl(q), z = 1 + 1.1 * (1 - w) * (1 - w), s = q > 1 && q < 1.7 ? 1 - 0.07 * Math.sin((q - 1) / 0.7 * PI) : 1; put(c, o.k, o.x, o.y, o.a + (1 - w) * 0.35, z * s, 1 - w, cl(q * 6)); });
      if (t > H) { var hk = opt.shape + '|' + opt.color; if (!L.hero || L.hk !== hk) { L.hk = hk; L.hero = make(TOTAL[opt.shape % TOTAL.length], { color: opt.color, total: Math.round(km * u.d).toLocaleString('en-US'), u: u.dl }, 152, opt.z); } var w2 = (t - H) / D, u2 = cl(w2), z2 = 1 + 1.5 * (1 - u2) * (1 - u2), s2 = w2 > 1 ? 1 - 0.08 * Math.exp(-(w2 - 1) * 0.9) * Math.cos((w2 - 1) * 2.4) : 1; put(c, L.hero, 270, (V.y + L.bot) / 2 + 4, -0.1 + (1 - u2) * 0.35, z2 * s2, 1 - u2, cl(w2 * 6)); }
      c.restore(); c.globalAlpha = 1; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillStyle = FG; c.font = font('ex', L.px); c.fillText(name, 32 + L.b.l * L.px / 100, 652 + sh * 0.6);
      var done = N * cl((t - 0.35) / 5.6), i = Math.min(N, Math.round(done)), S = 0, E = 0; runs.forEach(function (r, j) { if (j < i) { S += r.sec; E += r.elev; } }); foot(c, [String(opt.year), i + ' ' + (opt.noun || 'RUNS'), Math.round(S / 3600) + ' HOURS', '+' + Math.round(E * u.e).toLocaleString('en-US') + ' ' + u.el, 'RUNIMATE\u00AE'], FG);
    }
    function foot(c, L, col) { var px = 14, w, sum; do { c.font = font('mono', px); w = L.map(function (s) { return c.measureText(s).width; }); sum = w.reduce(function (a, b) { return a + b; }, 0); } while (sum > 476 - 12 * (L.length - 1) && --px > 8); var x = 32, g = (476 - sum) / (L.length - 1); c.fillStyle = col; c.textAlign = 'left'; L.forEach(function (s, i) { c.fillText(s, x, 692); x += w[i] + g; }); }
    return { draw: draw, ms: TOT_MS, set: function (o) { if ('photo' in o) L = null; Object.assign(opt, o); }, count: function () { return L ? L.items.length : 0; } };
  }
  window.RM_STICKERS = { scene: scene, make: make, put: put, DIST: DIST, MAPS: MAPS, BOTH: BOTH, FILL: FILL, EARN: EARN, TOTAL: TOTAL, FONTS: F, FULL: FULL };
})();
