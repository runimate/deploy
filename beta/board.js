/* 데일리 BOARD: 안내판처럼 기록을 한 줄에 하나씩, 그림도 살아 움직임. 좌표는 540 기준, 10초
   var R = RMD_BOARD(run); R.draw(c, p, V, tone, photo)
   run: { d, start:'08:10', type:'run|trail|hike', km, sec, elev, wx:{code,temp:'12°C'}, p:지름 1짜리 코스, hr:평균 심박, peak:최고 고도, u:{dl,el} }  없는 값은 그 줄을 뺌
   V.box = { x, w, y0, y1, foot } 글자가 들어갈 자리 (릴스처럼 가려지는 곳이 있을 때)
   V.align: 'left' | 'center'(기본) | 'right' 줄 정렬
   photo: function (c) 배경 사진을 그리는 함수. 있으면 글자는 항상 흰색 */
(function () {
  'use strict';
  var OR = '#FC4C02', TAU = Math.PI * 2, TOTAL = 10, TONES = { black: '#000000', white: '#FFFFFF', gray: '#3D3D3D' }, MON = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  function cl(x, a, b) { a = a == null ? 0 : a; b = b == null ? 1 : b; return Math.min(b, Math.max(a, x)); }
  function eo(x) { return 1 - Math.pow(1 - cl(x), 3); }
  function io(x) { x = cl(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
  function sm(x) { x = cl(x); return x * x * (3 - 2 * x); }
  function two(n) { return (n < 10 ? '0' : '') + n; }
  function mo(px) { return '700 ' + px + 'px "Space Mono", ui-monospace, monospace'; }
  function cn(px) { return '700 ' + px + 'px RMHerosCn, "Arial Narrow", sans-serif'; }
  function text(c, s, x, y, font, color, al) { c.font = font; c.fillStyle = color; c.textAlign = al || 'left'; c.textBaseline = 'alphabetic'; c.fillText(s, x, y); }
  function hms(s) { s = Math.round(s); var h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return (h ? h + ':' + two(m) : m) + ':' + two(s % 60); }
  function ps(s) { s = Math.round(s); return Math.floor(s / 60) + '\'' + two(s % 60) + '"'; }
  function n0(x) { return Math.round(x).toLocaleString('en-US'); }

  window.RMD_BOARD = function (r) {
    var KM = r.km, pace = r.sec / KM, hrA = r.hr || 0, U = r.u || { dl: 'KM', el: 'M' };
    var day = MON[+r.d.slice(5, 7) - 1] + ' ' + +r.d.slice(8, 10) + ', ' + r.d.slice(0, 4), LAB = { run: 'RUN', trail: 'TRAIL RUN', hike: 'HIKE' }[r.type];

    function foot(c, B, st, FG) { var y = B.foot; c.font = mo(14); var w = st.map(function (s) { return c.measureText(s).width; }), gap = (B.w - w.reduce(function (a, b) { return a + b; }, 0)) / (st.length - 1), x = B.x; st.forEach(function (s, i) { text(c, s, x, y, mo(14), FG); x += w[i] + gap; }); }

    /* ---------- BOARD: 안내판처럼 한 줄에 하나씩, 그림도 살아 움직임 ---------- */
    var BX = (function () { // 코스를 줄 높이에 꽉 차게(가로가 길면 높이의 1.25배까지), 폭은 코스 모양만큼
      if (!r.p) return null; var X = r.p.map(function (q) { return q[0]; }), Y = r.p.map(function (q) { return q[1]; }), a = Math.min.apply(null, X), b = Math.max.apply(null, X), d = Math.min.apply(null, Y), e = Math.max.apply(null, Y), k = Math.min(1 / (e - d || 1e-6), 1.3 / (b - a || 1e-6));
      return { p: r.p.map(function (q) { return [(q[0] - (a + b) / 2) * k, (q[1] - (d + e) / 2) * k]; }), w: (b - a) * k * 0.88 + 0.12 };
    })();
    function cloud(c, g) { // 동그라미 셋과 평평한 바닥으로 된 구름 테두리. g만큼 바깥으로 넓힘
      var A = [-23, 8, 21 + g], B = [3, -8, 28 + g], C = [28, 11, 18 + g];
      function hit(p, q) { var dx = q[0] - p[0], dy = q[1] - p[1], d = Math.hypot(dx, dy), a = (d * d + p[2] * p[2] - q[2] * q[2]) / (2 * d), h = Math.sqrt(p[2] * p[2] - a * a); return [p[0] + (a * dx + h * dy) / d, p[1] + (a * dy - h * dx) / d]; } // 위쪽 만나는 점
      function an(p, q) { return Math.atan2(q[1] - p[1], q[0] - p[0]); } var u = hit(A, B), v = hit(B, C);
      c.moveTo(A[0], A[1] + A[2]); c.arc(A[0], A[1], A[2], Math.PI / 2, an(A, u)); c.arc(B[0], B[1], B[2], an(B, u), an(B, v)); c.arc(C[0], C[1], C[2], an(C, v), Math.PI / 2); c.closePath();
    }
    function sun(c, x, y, k, t, half) { // half: 구름에 가리는 쪽 햇살은 빼고 살짝만 흔들림
      c.save(); c.translate(x, y); c.scale(k, k); c.beginPath(); c.arc(0, 0, 21, 0, TAU); c.fill(); c.rotate(t * 0.35); for (var j = 0; j < 8; j++) { c.rotate(TAU / 8); if (!half || Math.cos((j - 4) * TAU / 8) < 0.1) c.fillRect(-4.5 / Math.sqrt(k), -49, 9 / Math.sqrt(k), 18); } c.restore(); }
    function icon(c, k, x, y, h, t, FG) { // (x, y)에서 시작하는 칸. 코스만 폭이 다름
      c.save(); c.translate(x + h * (k === 'route' ? BX.w : 1) / 2, y + h / 2); c.scale(h / 100, h / 100); c.strokeStyle = c.fillStyle = FG; c.lineWidth = 9; c.lineCap = 'butt'; c.lineJoin = 'miter'; var a, j;
      if (k === 'route') { var P = BX.p, n = Math.floor((P.length - 1) * io((t - 0.6) / 2)); c.lineJoin = c.lineCap = 'round'; c.lineWidth = 8.5; c.strokeStyle = AC; c.beginPath(); for (j = 0; j <= n; j++) c.lineTo(P[j][0] * 88, P[j][1] * 88); if (n) c.stroke(); var q = P[t < 2.6 ? n : Math.floor(((t - 2.6) / 5 % 1) * (P.length - 1))]; c.beginPath(); c.arc(q[0] * 88, q[1] * 88, 8.5, 0, TAU); if (solo) { c.lineWidth = 6; c.stroke(); c.fillStyle = BG; } c.fill(); }
      if (k === 'pace') { c.beginPath(); c.arc(0, 5, 40.5, 0, TAU); c.stroke(); c.fillRect(-13, -50, 26, 9); c.fillRect(-4.5, -44, 9, 12); a = t * TAU / 3; c.lineWidth = 9; c.beginPath(); c.moveTo(0, 5); c.lineTo(Math.sin(a) * 27, 5 - Math.cos(a) * 27); c.stroke(); }
      if (k === 'heart') { a = (t * hrA / 60) % 1; var s = 1 + 0.13 * Math.exp(-a * 7) * Math.sin(Math.min(1, a * 9) * Math.PI / 2 + 0.2); c.scale(s, s); c.beginPath(); c.moveTo(0, 44); c.bezierCurveTo(-30, 20, -50, 4, -50, -17); c.bezierCurveTo(-50, -34, -38, -44, -25, -44); c.bezierCurveTo(-13, -44, -4, -37, 0, -27); c.bezierCurveTo(4, -37, 13, -44, 25, -44); c.bezierCurveTo(38, -44, 50, -34, 50, -17); c.bezierCurveTo(50, 4, 30, 20, 0, 44); c.fill(); }
      if (k === 'climb') { c.beginPath(); c.moveTo(-50, 48); c.lineTo(-12, -44); c.lineTo(8, 2); c.lineTo(20, -20); c.lineTo(50, 48); c.closePath(); c.fill(); a = (t / 4) % 1; c.fillStyle = solo ? BG : AC; c.beginPath(); c.arc(-46 + 32 * a, 36 - 76 * a, 8, 0, TAU); c.fill(); }
      if (k === 'peak') { c.fillRect(-34, -48, 9, 96); c.beginPath(); c.moveTo(-28, -47); for (j = 0; j <= 20; j++) c.lineTo(-25 + j * 3.4, -46 + 5 * Math.sin(j * 0.45 - t * 4) * j / 20); for (j = 20; j >= 0; j--) c.lineTo(-25 + j * 3.4, 2 + 5 * Math.sin(j * 0.45 - t * 4) * j / 20); c.lineTo(-28, 2); c.closePath(); c.fill(); }
      if (k === 'sun') { sun(c, 0, 0, 1, t); }
      if (/cloud|partly|rain|snow/.test(k)) c.lineWidth = 11; // 옆의 굵은 숫자와 무게를 맞춤
      if (k === 'cloud') { c.translate(2.5 * Math.sin(t * 1.3), 3); c.beginPath(); cloud(c, 0); c.stroke(); }
      if (k === 'partly') { // 해는 구름 뒤. 구름 둘레를 조금 띄워서 겹쳐도 또렷하게
        var dx = 2.5 * Math.sin(t * 1.3); c.save(); c.beginPath(); c.rect(-80, -80, 160, 160); c.translate(-9 + dx, 17); c.scale(0.8, 0.8); cloud(c, 15); c.scale(1.25, 1.25); c.translate(9 - dx, -17); c.clip('evenodd'); sun(c, 20, -17, 0.78, 0.45 * Math.sin(t * 1.1), 1); c.restore();
        c.save(); c.translate(-9 + dx, 17); c.scale(0.8, 0.8); c.beginPath(); cloud(c, 0); c.restore(); c.stroke();
      }
      if (k === 'rain' || k === 'snow') {
        c.save(); c.translate(0, -17); c.scale(0.92, 0.88); c.beginPath(); cloud(c, 0); c.restore(); c.stroke(); c.beginPath(); c.rect(-60, 18, 120, 33); c.clip(); c.lineWidth = 10;
        for (j = 0; j < 3; j++) for (var z = 0; z < 2; z++) {
          if (k === 'rain') { a = ((t * 1.5 + j * 0.31) % 1 + z - 1) * 44; c.beginPath(); c.moveTo(-14 + j * 22 - a * 0.4, 16 + a); c.lineTo(-26 + j * 22 - a * 0.4, 46 + a); c.stroke(); }
          else { a = ((t * 0.5 + [0, 0.5, 0.25][j]) % 1 + z - 1) * 50; c.beginPath(); c.arc(-24 + j * 24 + 3 * Math.sin(t * 2 + j * 2), 34 + a, 6.8, 0, TAU); c.fill(); }
        }
      }
      c.restore();
    }
    function rows() {
      var hm = (r.start || '').split(':').map(Number), st = r.start ? [{ t: (hm[0] % 12 || 12) + ':' + two(hm[1]) }, { s: hm[0] < 12 ? 'AM' : 'PM' }] : null, dist = [r.p && { i: 'route' }, { t: KM.toFixed(2) }, { s: U.dl }].filter(Boolean), tm = r.sec > 0 && [{ t: hms(r.sec) }], hr = hrA > 0 && [{ i: 'heart' }, { t: String(Math.round(hrA)) }], wx = r.wx && [{ i: r.wx.code }, { t: r.wx.temp }];
      var up = [{ i: 'climb' }, { t: '+' + n0(r.elev) }, { s: U.el }], pk = r.peak > 0 && [{ i: 'peak' }, { t: n0(r.peak) }, { s: U.el }], pc = r.sec > 0 && [{ i: 'pace' }, { t: ps(pace) }];
      return (r.type === 'run' ? [dist, pc, tm, hr, wx, st] : r.type === 'trail' ? [dist, up, tm, pk, hr, wx] : [up, dist, pk, tm, wx, st]).filter(Boolean);
    }
    function board(c, t, V, E) {
      var L = rows(), B = V.box || (E.tall ? { x: 32, w: 476, y0: -6, y1: 690, foot: 726 } : { x: 32, w: 476, y0: 34, y1: 664, foot: 692 }), Y0 = B.y0, Y1 = B.y1, g = E.tall ? 17 : 13, H = (Y1 - Y0 - g * (L.length - 1)) / L.length, FG = E.FG;
      var wide = L.map(function (row) { return measure(row, H); }), k = Math.min(1, B.w / Math.max.apply(null, wide)); if (k < 1) { H *= k; g = Math.min(H * 0.3, (Y1 - Y0 - H * L.length) / Math.max(1, L.length - 1)); Y0 += (Y1 - Y0 - H * L.length - g * (L.length - 1)) / 2; } // 줄이 적으면 가운데로 모음
      function part(o, h) { if (o.i) return h * (o.i === 'route' ? BX.w : 1.02); c.font = cn(100); if (o.s) return c.measureText(o.s).width / 100 * (h / 0.73) * 0.5; return Array.from(o.t).reduce(function (a, s) { return a + c.measureText(s).width; }, 0) / 100 * (h / 0.73) * 0.985; }
      function measure(row, h) { return row.reduce(function (a, o) { return a + part(o, h) + h * 0.085; }, -h * 0.085); }
      // 글자와 그림마다 다른 옆 여백을 빼서, 왼쪽·오른쪽 끝선이 눈으로도 똑바로 맞게
      function gapL(o, h) { if (o.i) return h * ({ peak: 0.16, pace: 0.05, route: 0.02 }[o.i] || 0.01); c.font = cn(100); c.textAlign = 'left'; var s = o.s || o.t; return -c.measureText(s[0]).actualBoundingBoxLeft / 100 * h / 0.73 * (o.s ? 0.5 : 1); }
      function gapR(o, h) { if (o.i) return 0; c.font = cn(100); c.textAlign = 'left'; var s = o.s || o.t, m = c.measureText(s[s.length - 1]); return (m.width - m.actualBoundingBoxRight) / 100 * h / 0.73 * (o.s ? 0.5 : 1); }
      L.forEach(function (row, n) {
        var y = Y0 + n * (H + g), x = V.align === 'left' ? B.x + 1 - gapL(row[0], H) : V.align === 'right' ? B.x + B.w - 1 - measure(row, H) + gapR(row[row.length - 1], H) : B.x + B.w / 2 - measure(row, H) / 2, t0 = 0.15 + n * 0.16, a = eo((t - t0) / 0.5); if (a <= 0) return;
        row.forEach(function (o) {
          var w = part(o, H), px = H / 0.73, j = 0;
          if (o.i) { c.save(); c.beginPath(); c.rect(x - 8, y - 6, w + 16, H + 12); c.clip(); icon(c, o.i, x + w * 0.01, y + H * (1 - a) * 1.1, H, t, FG); c.restore(); }
          else if (o.s) { c.globalAlpha = sm((t - t0 - 1.1) / 0.4); text(c, o.s, x, y + H, cn(H * 0.5 / 0.73), FG); c.lineJoin = 'round'; c.lineWidth = H * 0.018; c.strokeStyle = FG; c.strokeText(o.s, x, y + H); c.globalAlpha = 1; }
          else { // 숫자마다 릴처럼 굴러서 멈춤
            c.save(); var X = x; c.lineJoin = 'round'; c.lineWidth = px * 0.026; c.strokeStyle = FG;
            Array.from(o.t).forEach(function (s) {
              c.font = cn(px); var cw = c.measureText(s).width * 0.985, dig = /\d/.test(s), u = eo((t - t0 - 0.05 * j) / (dig ? 1.1 + 0.12 * j : 0.5)), roll = dig ? (1 - u) * (6 + j) : 1 - u, m = Math.floor(roll), f = roll - m, step = H * 1.3; if (s === ':' && t > 3 && t < 9.4 && row.length > 1) { c.globalAlpha = t % 1 < 0.5 ? 1 : 0; }
              c.save(); if (roll > 0.001) { c.beginPath(); c.rect(X - 4, y - H * 0.045, cw + 8, H * (s === ',' ? 1.26 : 1.09)); c.clip(); } // 둥근 글자는 위아래로 조금 튀어나와서 여유를 두고, 멈추면 틀을 없앰
             
              [0, 1].forEach(function (z) { if (z && roll <= 0.001) return; var ch = dig ? String((+s + 20 - m - z) % 10) : z && !dig ? '' : s, yy = y + H + (f - z) * step - (s === ',' ? H * 0.12 : 0); if (!ch) return; text(c, ch, X + cw / 2, yy, cn(px), FG, 'center'); c.strokeText(ch, X + cw / 2, yy); }); c.restore(); c.globalAlpha = 1; X += cw; j++;
            }); c.restore();
          }
          x += w + H * 0.085;
        });
      });
      c.globalAlpha = sm((t - 1.6) / 0.6); foot(c, B, [day, LAB, 'RUNIMATE\u00AE'], FG); c.globalAlpha = 1;
    }

    function pale(h) { var v = [1, 3, 5].map(function (i) { var x = parseInt(h.substr(i, 2), 16) / 255; return x <= 0.04045 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2] > 0.5; }
    var AC = OR, BG = '#000000', solo = false; // solo: 배경 컬러를 골랐을 때. 코스까지 글자와 같은 색(화이트) 하나로
    function draw(c, p, V, tone, photo) { // tone: black | white | gray | '#RRGGBB'
      if (photo) tone = 'black'; BG = TONES[tone] || tone; solo = !TONES[tone]; var E = { FG: tone === 'white' || (solo && pale(BG)) ? '#111111' : '#FFFFFF', tall: V.h / V.w > 1.5 };
      c.save(); c.globalAlpha = 1; c.beginPath(); c.rect(V.x, V.y, V.w, V.h); c.clip(); AC = solo ? E.FG : OR; c.fillStyle = BG; c.fillRect(V.x, V.y, V.w, V.h); if (photo) photo(c); board(c, p * TOTAL, V, E); c.restore();
    }
    return { draw: draw };
  };
  window.RMD_BOARD.MS = TOTAL * 1000;
})();
