/* 런말정산 베타: SNOW(snow) 눈 결정 | STICKER(sticker) 스티커. play.js와 같은 규격 */
(function () {
  'use strict';
  var OR = '#FC4C02', TAU = Math.PI * 2, START = 0.4, DRAW = 11, END = 3.6, TOTAL = START + DRAW + END, TALL = 0.9;
  var MON = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  // 배경 세 가지: black | gray | white (예전 값 true=라이트, false=다크도 받음)
  var TONES = { black: '#000000', gray: '#3D3D3D', white: '#FFFFFF' };
  function toneOf(t) { return t === true ? 'white' : TONES[t] ? t : 'black'; }
  function cl(x, a, b) { a = a == null ? 0 : a; b = b == null ? 1 : b; return Math.min(b, Math.max(a, x)); }
  function eo(x) { return 1 - Math.pow(1 - cl(x), 3); }
  function io(x) { x = cl(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
  function sm(x) { x = cl(x); return x * x * (3 - 2 * x); }
  function rnd(n) { var x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  function n0(x) { return Math.round(x).toLocaleString('en-US'); }
  function mo(px) { return '700 ' + px + 'px "Space Mono", ui-monospace, monospace'; }
  function ex(px) { return px + 'px RMEX, RMHelv, Arial, sans-serif'; }
  function text(c, s, x, y, font, color, align) { c.font = font; c.fillStyle = color; c.textAlign = align || 'left'; c.textBaseline = 'alphabetic'; c.fillText(s, x, y); }
  var RING = []; for (var q0 = 0; q0 <= 40; q0++) RING.push([Math.cos(q0 / 40 * TAU) / 2, Math.sin(q0 / 40 * TAU) / 2]);
  function thin(p, n) { // 코스를 일정한 간격의 점 n개로
    var L = [0], i, o = []; for (i = 1; i < p.length; i++) L.push(L[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
    var all = L[L.length - 1], j = 1;
    for (i = 0; i < n; i++) { var g = all * i / (n - 1); while (j < p.length - 1 && L[j] < g) j++; var u = cl((g - L[j - 1]) / (L[j] - L[j - 1] || 1)); o.push([p[j - 1][0] + (p[j][0] - p[j - 1][0]) * u, p[j - 1][1] + (p[j][1] - p[j - 1][1]) * u]); }
    return o;
  }

  window.RMW_NEXT = function (recs, opt) {
    var u = opt.u, runs = recs.map(function (r) { return { m: +r.d.slice(5, 7) - 1, day: +r.d.slice(8, 10), k: r.d + (r.t || ''), km: r.km, sec: Math.max(60, r.sec), elev: r.elev || 0, sport: r.sport, ride: !!r.ride, p: r.p || null }; })
      .sort(function (a, b) { return a.k < b.k ? -1 : a.k > b.k ? 1 : 0; });
    var N = runs.length, km = 0, sec = 0, elev = 0, best = null;
    function warp(x) { return 0.1 * x + 0.9 * x * x * (3 - 2 * x); }
    function inv(y) { var a = 0, b = 1; for (var i = 0; i < 24; i++) { var m = (a + b) / 2; if (warp(m) < y) a = m; else b = m; } return a; }
    runs.forEach(function (r, i) { r.i = i; r.at = START + inv(i / N) * (DRAW - 0.5); r.km0 = km; r.sec0 = sec; r.elev0 = elev; km += r.km; sec += r.sec; elev += r.elev; if (!best || r.km > best.km) best = r; });
    var FULL = n0(km * u.d), mixed = runs.some(function (r) { return !r.ride && (!r.sport || r.sport === 'Run'); }); // 러닝이 섞여 있을 때만 다른 종목을 어두운 공으로
    function label(r) { return MON[r.m] + ' ' + r.day + ', ' + (r.km * u.d).toFixed(1) + ' ' + u.dl; }

    var memo = {}, seen = {};
    function board(c, id, tone, t) { // 한 번 놓인 것은 다시 그리지 않도록 쌓아 두는 판. 처음으로 되감으면 비움
      var b = memo[id]; if (!b) { var cv = document.createElement('canvas'); var z = c.getTransform().a < 1.2 ? 1 : 2; cv.width = 660 * z; cv.height = 1100 * z; b = memo[id] = { z: z, cv: cv, x: cv.getContext('2d'), n: 0, last: -1, tone: tone }; }
      if (t < b.last || b.tone !== tone) { b.x.setTransform(1, 0, 0, 1, 0, 0); b.x.clearRect(0, 0, b.cv.width, b.cv.height); b.fresh = true; b.n = 0; b.tone = tone; } b.last = t; b.x.setTransform(b.z, 0, 0, b.z, 60 * b.z, 200 * b.z); return b;
    }
    function put(c, b) { c.drawImage(b.cv, -60, -200, 660, 1100); }

    /* ---------- SNOW: 코스를 여섯 방향으로 접은 눈 결정 ---------- */
    var flakes = null;
    function crystal(r, j) { // 출발점을 가운데에 두고 가장 먼 곳이 바깥을 보게 돌림. 반지름 1
      var P;
      if (r.p) { var q = thin(r.p, N > 400 ? 26 : 44), o = q[0], far = 0, a = 0; q.forEach(function (v) { var d = Math.hypot(v[0] - o[0], v[1] - o[1]); if (d > far) { far = d; a = Math.atan2(v[1] - o[1], v[0] - o[0]); } }); P = [q.map(function (v) { var x = (v[0] - o[0]) / (far || 1), y = (v[1] - o[1]) / (far || 1); return [x * Math.cos(-a) - y * Math.sin(-a), x * Math.sin(-a) + y * Math.cos(-a)]; })]; }
      else { P = [[[0, 0], [1, 0]]]; for (var i = 1; i < 5; i++) { var x0 = 0.18 * i + 0.1 * rnd(j + i), l = 0.12 + 0.26 * rnd(j * 2 + i); P.push([[x0, 0], [x0 + l * 0.5, l * 0.86]]); } }
      return P;
    }
    function flake(c, P, R, k) { for (var s = 0; s < 6; s++) for (var m = -1; m < 2; m += 2) { var a = s * Math.PI / 3, co = Math.cos(a) * R, si = Math.sin(a) * R; P.forEach(function (L) { var n = Math.max(1, Math.round((L.length - 1) * k)); for (var i = 0; i <= n; i++) { var x = L[i][0], y = L[i][1] * m, X = x * co - y * si, Y = x * si + y * co; if (i) c.lineTo(X, Y); else c.moveTo(X, Y); } }); } }
    function snow(c, t, V, FG, BG, light) {
      var ICE = light ? ['#1557F0', '#5B9BFF', '#0B2A7A', '#00A9BD', '#8FB8FF'] : ['#FFFFFF', '#CFE4FF', '#8FC1FF', '#FFFFFF', '#A9F0FF'];
      if (!flakes) flakes = runs.map(function (r, j) {
        var R = 13 + 40 * Math.pow(cl((r.ride ? r.km / 3 : r.km) / 34), 0.8), f = (r.i + 0.5) / N, x = 540 * ((j * 0.618034 + 0.13 * rnd(j)) % 1);
        return { r: r, P: crystal(r, j), R: R, x: x, y: 546 - 185 * f * (0.82 + 0.18 * Math.cos((x - 270) / 120)) - 14 * rnd(j + 0.3) + R * 0.1, d: 1.5 + 0.9 * rnd(j + 0.6), sw: 14 + 30 * rnd(j + 0.8), a: rnd(j) * TAU, c: j % 5 };
      });
      var b = board(c, 'snow', BG, t), e = t - START - DRAW, dim = sm((e - 0.7) / 0.8);
      function one(g, o, x, y, a, al, sc) { // 결정은 한 번만 그려 두고 그림처럼 옮겨 다님. 쌓이고 나면 바로 비움
        var h = o.R + 3, k = 1.3 * b.z; if (!o.im) { var m = o.im = document.createElement('canvas'); m.width = m.height = Math.ceil(h * 2 * k); var x2 = m.getContext('2d'); x2.setTransform(k, 0, 0, k, h * k, h * k); x2.strokeStyle = ICE[o.c]; x2.lineWidth = cl(o.R / 26, 0.8, 1.9); x2.lineJoin = x2.lineCap = 'round'; x2.beginPath(); flake(x2, o.P, o.R, 1); x2.stroke(); }
        g.save(); g.translate(x, y); g.rotate(a); g.scale(sc, sc); g.globalAlpha = al; g.drawImage(o.im, -h, -h, h * 2, h * 2); g.restore(); }
      if (b.fresh) { b.fresh = false; flakes.forEach(function (o) { o.im = null; }); }
      while (b.n < N && flakes[b.n].r.at + 2.4 <= t) { var o = flakes[b.n]; one(b.x, o, o.x, o.y, o.a + 1.6, 0.92, 1); o.im.width = 0; o.im = null; b.n++; }
      c.globalAlpha = 1 - 0.58 * dim; put(c, b);
      for (var i = b.n; i < N; i++) { var q = flakes[i], u = (t - q.r.at) / q.d; if (u < 0) break; u = Math.min(1, u); var k = u * (1.12 - 0.12 * u), y0 = V.y - q.R; one(c, q, q.x + q.sw * Math.sin(u * 5 + q.a) * (1 - u), y0 + (q.y - y0) * k, q.a + 1.6 * u, (1 - 0.58 * dim) * 0.95 * (0.22 + 0.78 * cl((Math.abs(y0 + (q.y - y0) * k - 38) - 26) / 34)), 1 + 0.35 * (1 - u)); }
      // 계속 흩날리는 작은 눈
      c.fillStyle = ICE[1]; for (i = 0; i < 90; i++) { var sp = 34 + 60 * rnd(i + 0.2), yy = V.y + ((rnd(i) * V.h + sp * t) % V.h); if (yy > 566) continue; c.globalAlpha = (0.25 + 0.5 * rnd(i + 0.5)) * cl((566 - yy) / 60); c.beginPath(); c.arc(V.x + ((rnd(i + 0.7) * V.w + 14 * Math.sin(t * 0.8 + i)) % V.w), yy, 0.8 + 1.5 * rnd(i + 0.9), 0, TAU); c.fill(); }
      if (e > 0.6) { var H = memo.hero || (memo.hero = crystal(best, best.i)), g = io((e - 0.6) / 1.9); c.save(); c.translate(270, 300); c.rotate(-0.5 + 0.5 * eo((e - 0.6) / 3) + Math.PI / 6); c.lineJoin = c.lineCap = 'round'; c.strokeStyle = OR; c.beginPath(); flake(c, H, 212 * (0.8 + 0.2 * eo((e - 0.6) / 2)), g); [[13, 0.07], [7, 0.13], [2.6, 1]].forEach(function (w) { c.globalAlpha = w[1]; c.lineWidth = w[0]; c.stroke(); }); c.restore(); }
      return e > 1.4 ? { head: [label(best), OR] } : {};
    }

    /* ---------- STICKER: 스티커를 탁탁 붙여 2026을 덮음 ---------- */
    // 색은 제이에스가 준 스티커 이미지에서 뽑음: [바탕, 그림, 테두리]
    var stk = null, POP = [['#F1D813', '#111110'], ['#F8020E', '#F9A8D4'], ['#FDFCFD', '#22283C'], ['#0660BA', '#FDFCFD'], ['#EBACDE', '#111110'], ['#017B18', '#FDFCFD'], ['#E8D9B2', '#F8020E'], ['#111118', '#46BCEB'], ['#F1D813', '#0660BA'], ['#46BCEB', '#111110'], ['#F8020E', '#111110'], ['#FDFCFD', '#0660BA'], ['#E8D9B2', '#111110'], ['#017B18', '#F1D813']];
    function outline(c, kind, R) { // 스티커 모양
      var i, a, r; c.beginPath();
      if (kind === 0) c.arc(0, 0, R, 0, TAU);
      else if (kind === 1) { var w = R * 0.88, q = R * 0.26; c.moveTo(-w + q, -w); c.arcTo(w, -w, w, w, q); c.arcTo(w, w, -w, w, q); c.arcTo(-w, w, -w, -w, q); c.arcTo(-w, -w, w, -w, q); c.closePath(); }
      else if (kind === 2) { for (i = 0; i < 36; i++) { a = i / 36 * TAU; r = i % 2 ? R * 1.06 : R * 0.9; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); }
      else if (kind === 3) { for (i = 0; i <= 96; i++) { a = i / 96 * TAU; r = R * (0.93 + 0.11 * Math.cos(a * 8)); c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); }
      else if (kind === 4) { var W = R * 1.25, H = R * 0.52; c.moveTo(-W + H, -H); c.lineTo(W - H, -H); c.arc(W - H, 0, H, -Math.PI / 2, Math.PI / 2); c.lineTo(-W + H, H); c.arc(-W + H, 0, H, Math.PI / 2, -Math.PI / 2); c.closePath(); }
      else { for (i = 0; i < 6; i++) { a = i / 6 * TAU + Math.PI / 6; c.lineTo(Math.cos(a) * R, Math.sin(a) * R); } c.closePath(); }
    }
    function sticker(c, o, lift, light) {
      var R = o.R, km1 = (o.r.km * u.d).toFixed(1); c.lineJoin = c.lineCap = 'round';
      c.save(); c.shadowColor = 'rgba(0,0,0,' + (light ? 0.34 : 0.6) + ')'; c.shadowBlur = 6 + 40 * lift; c.shadowOffsetY = 3 + 50 * lift; outline(c, o.k, R); c.fillStyle = c.strokeStyle = o.hero || o.w || o.c[0] === '#111118' ? '#FFFFFF' : o.c[0]; c.lineWidth = cl(R * 0.14, 4, 14); c.stroke(); c.restore();
      outline(c, o.k, R); c.fillStyle = o.c[0]; c.fill(); if (o.c[0] === '#FDFCFD') { c.strokeStyle = o.c[1]; c.lineWidth = 1.6; c.save(); c.scale(0.93, 0.93); outline(c, o.k, R); c.restore(); c.stroke(); }
      if (o.k === 4) { var f = R * 0.62; c.font = ex(100); f = Math.min(f, R * 1.95 / (c.measureText(km1).width / 100)); text(c, km1, 0, f * 0.35, ex(f), o.c[1], 'center'); return; }
      if (!o.P) { text(c, km1, 0, R * 0.2, ex(R * 0.5), o.c[1], 'center'); return; }
      var s = R * (o.hero ? 1.2 : 1.12), dy = o.tag ? -R * 0.12 : 0; c.beginPath(); o.P.forEach(function (p, i) { if (i) c.lineTo(p[0] * s, p[1] * s + dy); else c.moveTo(p[0] * s, p[1] * s + dy); }); c.strokeStyle = o.c[1]; c.lineWidth = cl(R * 0.075, 2, 9); c.stroke();
      if (o.tag) text(c, o.hero ? km1 : MON[o.r.m] + ' ' + o.r.day, 0, R * (o.hero ? 0.72 : 0.74), o.hero ? ex(R * 0.27) : mo(R * 0.21), o.c[1], 'center');
    }
    function stickers(c, t, V, FG, BG, light) {
      if (!stk || stk.V !== V.y) {
        // 화면 맨 위부터 숫자 바로 위까지 빈틈없이. 기록이 적으면 스티커를 키움
        var size = function (r) { return 32 + 34 * Math.pow(cl((r.ride ? r.km / 3 : r.km) / 34), 0.8); }, sum = 0; runs.forEach(function (r) { sum += Math.PI * Math.pow(size(r), 2); });
        var big = cl(Math.sqrt(2.6 * V.w * (550 - V.y) / sum), 0.8, 2.6), used = []; stk = runs.map(function (r, j) { // 비어 있는 자리부터 채워 화면을 고르게 덮음
          var R = size(r) * big, b = null; for (var i = 0; i < 34; i++) { var x = V.x + V.w * rnd(j * 3.3 + i), y = V.y + (552 - R - V.y) * rnd(j * 7.1 + i + 0.5), d = 1e9; used.slice(-60).forEach(function (q, n, a) { d = Math.min(d, Math.hypot(q[0] - x, q[1] - y) + (a.length - n) * 1.6); }); if (!b || d > b[2]) b = [x, y, d]; } used.push(b);
          var k = [0, 1, 2, 3, 4, 5, 0, 4][Math.floor(rnd(j + 0.21) * 8)]; return { r: r, x: b[0], y: b[1], R: R, k: k, a: (rnd(j + 0.77) - 0.5) * 0.75, c: POP[(j * 4 + Math.floor(rnd(j) * 3)) % POP.length], w: rnd(j + 0.63) < 0.3, P: r.p ? thin(r.p, 70) : null, tag: R > 42 * big && rnd(j + 0.44) < 0.6, at: r.at };
        });
        stk.V = V.y; stk.hero = { r: best, x: 270, y: (V.y + 552) / 2 + 6, R: 172, k: 2, a: -0.12, c: [OR, '#FFFFFF'], P: best.p ? thin(best.p, 140) : null, tag: true, hero: true, at: START + DRAW + 0.35 };
      }
      var b = board(c, 'sticker', BG, t), D = 0.17, H = stk.hero, hit = H.at + D, sh = t > hit ? 9 * Math.exp(-(t - hit) * 9) * Math.sin((t - hit) * 80) : 0;
      function place(g, o, u, lf) { g.save(); g.translate(o.x, o.y); g.rotate(o.a + (1 - u) * 0.35); var z = 1 + (o.hero ? 1.5 : 1.1) * (1 - u) * (1 - u); g.scale(z, z); g.globalAlpha = cl(u * 40); sticker(g, o, lf, light); g.restore(); }
      while (b.n < N && stk[b.n].at + D + 0.12 <= t) { place(b.x, stk[b.n], 1, 0); b.n++; }
      c.save(); c.beginPath(); c.rect(V.x, V.y, V.w, V.h); c.clip(); c.translate(sh, sh * 0.6); put(c, b);
      for (var i = b.n; i < N && stk[i].at <= t; i++) { var o = stk[i], q = (t - o.at) / D, sq = q > 1 ? 1 - 0.07 * Math.sin((q - 1) / 0.7 * Math.PI) : 1; c.save(); if (sq !== 1) { c.translate(o.x, o.y); c.scale(sq, sq); c.translate(-o.x, -o.y); } place(c, o, cl(q), 1 - cl(q)); c.restore(); }
      if (t > H.at) { var w = (t - H.at) / D, s2 = w > 1 ? 1 - 0.08 * Math.exp(-(w - 1) * 0.9) * Math.cos((w - 1) * 2.4) : 1; c.translate(H.x, H.y); c.scale(s2, s2); c.translate(-H.x, -H.y); place(c, H, cl(w), 1 - cl(w)); }
      c.restore(); c.globalAlpha = 1;
      return { head: t > hit ? [label(best), OR] : null, dy: sh };
    }


    // 가운데 크게 깔리는 연도. 공과 스티커가 그 위를 덮음
    function bigYear(c, V, FG) {
      var y = String(opt.year), rows = [y.slice(0, 2), y.slice(2)], mid = (V.y + 556) / 2; c.font = ex(100); var w = Math.max(c.measureText(rows[0]).width, c.measureText(rows[1]).width) / 100, px = 476 / w, cap = px * 0.72, gap = px * 0.1;
      text(c, rows[0], 270, mid - gap / 2, ex(px), FG, 'center'); text(c, rows[1], 270, mid + gap / 2 + cap, ex(px), FG, 'center');
    }
    function tallV(V) { if (V.h / V.w < 1.5) return V; var ox = 270 * (1 - TALL), oy = 360 * (1 - TALL); return { x: (V.x - ox) / TALL, y: (V.y - oy) / TALL, w: V.w / TALL, h: V.h / TALL }; }
    function draw(c, p, V, style, light) {
      light = toneOf(light);
      if (V.h / V.w < 1.5) { scene(c, p, V, style, light); return; }
      var ox = 270 * (1 - TALL), oy = 360 * (1 - TALL); c.save(); c.translate(ox, oy); c.scale(TALL, TALL);
      scene(c, p, tallV(V), style, light); c.restore();
    }
    function scene(c, p, V, style, tone) {
      var light = tone === 'white';
      var t = p * TOTAL, FG = light ? '#111111' : '#FFFFFF', BG = TONES[tone]; c.globalAlpha = 1; c.fillStyle = BG; c.fillRect(V.x, V.y, V.w, V.h);
      var i = 0; while (i < N && runs[i].at <= t) i++;
      var r = runs[Math.max(0, i - 1)], f = i ? cl((t - r.at) / ((i < N ? runs[i].at : r.at + 0.35) - r.at)) : 0, v = i ? [r.km0 + r.km * f, i, r.sec0 + r.sec * f, r.elev0 + r.elev * f] : [0, 0, 0, 0];
      var full = cl(t - runs[N - 1].at - 0.4, 0, 9), head = [i ? MON[r.m] : '', FG], hide = 0, kmA = null, dy = 0, o;
      if (style === 'sticker') { if (V.y > -50) text(c, head[0], 508, 45, mo(17), head[1], 'right'); bigYear(c, V, FG); } // 글자는 모두 스티커 뒤에 깔림
      o = ({ snow: snow, sticker: stickers })[style](c, t, V, FG, BG, light) || {}; if (o.n) { v = o.n; full = o.full; } if (o.head) head = o.head; dy = o.dy || 0;
      c.globalAlpha = 1; if (style !== 'sticker') { text(c, String(opt.year), 32, 45, mo(17), FG); text(c, head[0], 508, 45, mo(17), head[1], 'right'); }
      var KM = 0.27; c.font = ex(100); var px = Math.min(118, 476 / ((c.measureText(FULL).width + c.measureText(u.dl).width * KM) / 100 + 0.09)), s = n0(v[0] * u.d);
      if (hide < 1) { c.globalAlpha = 1 - hide; text(c, s, 30, 652 + dy * 0.6, ex(px), FG); }
      if (kmA != null) { c.globalAlpha = kmA; text(c, u.dl, 508, 646, ex(px * 0.4), FG, 'right'); }
      else { var ka = sm(full / 0.7); if (ka > 0) { c.font = ex(px); var kx = 30 + c.measureText(s).width + px * 0.09; c.globalAlpha = ka; text(c, u.dl, kx, 652 + dy * 0.6, ex(px * KM), FG); } }
      c.globalAlpha = 1; text(c, v[1] + ' ' + opt.noun.toUpperCase(), 32, 692, mo(14), FG); text(c, n0(v[2] / 3600) + ' HOURS', 270, 692, mo(14), FG, 'center'); text(c, '+' + n0(v[3] * u.e) + ' ' + u.el, 508, 692, mo(14), FG, 'right');
    }
    return { count: N, draw: draw, ms: TOTAL * 1000 };
  };
  window.RMW_NEXT.MS = TOTAL * 1000;
})();
