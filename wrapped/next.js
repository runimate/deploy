/* 런말정산 베타: STICKER(sticker) 스티커. play.js와 같은 규격, routes.js가 먼저 있어야 함 */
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
    var MO = opt.month != null, FLR = MO ? window.RMW_ROUTES.MART : 552, u = opt.u, runs = recs.map(function (r) { return { m: +r.d.slice(5, 7) - 1, day: +r.d.slice(8, 10), k: r.d + (r.t || ''), km: r.km, sec: Math.max(60, r.sec), elev: r.elev || 0, sport: r.sport, ride: !!r.ride, p: r.p || null }; })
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

    /* ---------- STICKER: 스티커를 탁탁 붙여 2026을 덮음 ---------- */
    var stk = null, POP = [['#FF3B2F', '#FFFFFF'], ['#FFD02E', '#111111'], ['#1557F0', '#FFFFFF'], ['#111111', '#FFD02E'], ['#FF7AC6', '#111111'], ['#1FBF6B', '#FFFFFF'], ['#FFFFFF', '#1557F0'], ['#8A4DFF', '#FFFFFF'], ['#C6F135', '#111111'], ['#35D6E3', '#111111'], ['#FFFFFF', '#FF3B2F']]; // [바탕, 그림]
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
      c.save(); c.shadowColor = 'rgba(0,0,0,' + (light ? 0.34 : 0.6) + ')'; c.shadowBlur = 6 + 40 * lift; c.shadowOffsetY = 3 + 50 * lift; outline(c, o.k, R); c.fillStyle = c.strokeStyle = '#FFFFFF'; c.lineWidth = cl(R * 0.14, 4, 14); c.stroke(); c.restore();
      outline(c, o.k, R); c.fillStyle = o.c[0]; c.fill(); if (o.c[0] === '#FFFFFF') { c.strokeStyle = o.c[1]; c.lineWidth = 1.6; c.save(); c.scale(0.93, 0.93); outline(c, o.k, R); c.restore(); c.stroke(); }
      if (o.k === 4) { var word = o.mon ? MON[o.r.m] : km1, f = R * (o.mon ? 0.74 : 0.62); c.font = ex(100); f = Math.min(f, R * 1.95 / (c.measureText(word).width / 100)); text(c, word, 0, f * 0.35, ex(f), o.c[1], 'center'); return; }
      if (o.hero) { // 마지막 큰 스티커: 날짜 · 코스 · 거리 KM. 경로가 없으면 거리를 크게
        text(c, MON[o.r.m] + ' ' + o.r.day + ', ' + opt.year, 0, -R * 0.62, mo(R * 0.1), o.c[1], 'center');
        var N1 = R * (o.P ? 0.3 : 0.5), base = R * (o.P ? 0.54 : 0.16); c.font = ex(100); N1 = Math.min(N1, R * (o.P ? 1.15 : 1.5) / (c.measureText(km1).width / 100));
        text(c, km1, 0, base, ex(N1), o.c[1], 'center'); text(c, u.dl, 0, base + R * (o.P ? 0.18 : 0.26), ex(R * (o.P ? 0.13 : 0.19)), o.c[1], 'center');
        if (o.P) { c.beginPath(); o.P.forEach(function (p, i) { var X = p[0] * R * 0.86, Y = p[1] * R * 0.86 - R * 0.13; if (i) c.lineTo(X, Y); else c.moveTo(X, Y); }); c.strokeStyle = o.c[1]; c.lineWidth = cl(R * 0.07, 2, 9); c.stroke(); } return;
      }
      if (!o.P) { text(c, km1, 0, R * 0.2, ex(R * 0.5), o.c[1], 'center'); return; }
      var s = R * 1.12, dy = o.tag ? -R * 0.12 : 0; c.beginPath(); o.P.forEach(function (p, i) { if (i) c.lineTo(p[0] * s, p[1] * s + dy); else c.moveTo(p[0] * s, p[1] * s + dy); }); c.strokeStyle = o.c[1]; c.lineWidth = cl(R * 0.075, 2, 9); c.stroke();
      if (o.tag) text(c, MON[o.r.m] + ' ' + o.r.day, 0, R * 0.74, mo(R * 0.21), o.c[1], 'center');
    }
    function stickers(c, t, V, FG, BG, light) {
      if (!stk || stk.V !== V.y) {
        // 화면 맨 위부터 숫자 바로 위까지 빈틈없이. 기록이 적으면 스티커를 키움
        var size = function (r) { return 32 + 34 * Math.pow(cl((r.ride ? r.km / 3 : r.km) / 34), 0.8); }, sum = 0; runs.forEach(function (r) { sum += Math.PI * Math.pow(size(r), 2); });
        var big = cl(Math.sqrt(2.6 * V.w * (FLR - 2 - V.y) / sum), 0.8, 2.6), used = [], months = [], first = {}, HY = (V.y + FLR) / 2 + (MO ? 2 : 6); if (!MO) runs.forEach(function (r) { if (r !== best && first[r.m] == null) first[r.m] = r.i; }); /* 그 달의 첫 스티커에는 월 이름 */ stk = runs.map(function (r, j) { // 비어 있는 자리부터 채워 화면을 고르게 덮음
          var mon = r !== best && first[r.m] === r.i, R = mon ? cl(56 * big, 46, 78) : size(r) * big, b = null; for (var i = 0; i < (mon ? 160 : 60); i++) { var x = V.x + V.w * rnd(j * 3.3 + i), y = V.y + (FLR - R - V.y) * rnd(j * 7.1 + i + 0.5), d = 1e9; used.slice(-60).forEach(function (q, n, a) { d = Math.min(d, Math.hypot(q[0] - x, q[1] - y) + (a.length - n) * 1.6); });
            months.forEach(function (q) { var g = Math.hypot((q[0] - x) / 1.25, (q[1] - y) / 0.62) - R * 0.9 - q[2] * 0.8; if (g < 0) d += g * 25; }); // 월 스티커는 되도록 덮지 않음
            if (mon) { d -= 6 * Math.max(0, 172 + R * 0.7 - Math.hypot(x - 270, y - HY)); x < V.x + R * 1.3 && (d -= 6 * (V.x + R * 1.3 - x)); x > V.x + V.w - R * 1.3 && (d -= 6 * (x - V.x - V.w + R * 1.3)); y < V.y + R * 0.7 && (d -= 6 * (V.y + R * 0.7 - y)); } if (!b || d > b[2]) b = [x, y, d]; } used.push(b); if (mon) months.push([b[0], b[1], R * 0.6]);
          var k = [0, 1, 2, 3, 4, 5, 0, 4][Math.floor(rnd(j + 0.21) * 8)]; if (mon) k = 4; return { r: r, mon: mon, x: b[0], y: b[1], R: R, k: k, a: (rnd(j + 0.77) - 0.5) * (mon ? 0.4 : 0.75), c: POP[(j * 4 + Math.floor(rnd(j) * 3)) % POP.length], P: r.p ? thin(r.p, 70) : null, tag: MO || (R > 42 * big && rnd(j + 0.44) < 0.6), at: r.at };
        });
        stk.V = V.y; stk.hero = { r: best, x: 270, y: (V.y + FLR) / 2 + (MO ? 2 : 6), R: 172, k: 2, a: -0.12, c: [OR, '#FFFFFF'], P: best.p ? thin(best.p, 140) : null, tag: true, hero: true, at: START + DRAW + 0.35 };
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
      c.globalAlpha = 0.6; text(c, rows[0], 270, mid - gap / 2, ex(px), FG, 'center'); text(c, rows[1], 270, mid + gap / 2 + cap, ex(px), FG, 'center'); c.globalAlpha = 1;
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
      var full = cl(t - runs[N - 1].at - 0.4, 0, 9), head = [i ? MON[r.m] + (MO ? ' ' + r.day : '') : '', FG], hide = 0, kmA = null, dy = 0, o;
      if (style === 'sticker') { if (V.y > -50) text(c, head[0], 508, 45, mo(17), head[1], 'right'); if (!MO) bigYear(c, V, FG); } // 글자는 모두 스티커 뒤에 깔림
      o = ({ sticker: stickers })[style](c, t, V, FG, BG, light) || {}; if (o.n) { v = o.n; full = o.full; } if (o.head) head = o.head; dy = o.dy || 0;
      if (MO) window.RMW_ROUTES.monthName(c, opt.month, FG, dy * 0.6);
      c.globalAlpha = 1; if (style !== 'sticker') { text(c, String(opt.year), 32, 45, mo(17), FG); text(c, head[0], 508, 45, mo(17), head[1], 'right'); }
      var KM = 0.27; c.font = ex(100); var px = Math.min(118, 476 / ((c.measureText(FULL).width + c.measureText(u.dl).width * KM) / 100 + 0.09)), s = n0(v[0] * u.d);
      if (hide < 1) { c.globalAlpha = 1 - hide; text(c, s, 30, 652 + dy * 0.6, ex(px), FG); }
      if (MO) { c.font = ex(px); c.textAlign = 'left'; if (30 + c.measureText(FULL).width + px * 0.09 + c.measureText(u.dl).width * KM < 440) text(c, String(opt.year), 508, 652, mo(17), FG, 'right'); }
      if (kmA != null) { c.globalAlpha = kmA; text(c, u.dl, 508, 646, ex(px * 0.4), FG, 'right'); }
      else { var ka = sm(full / 0.7); if (ka > 0) { c.font = ex(px); var kx = 30 + c.measureText(s).width + px * 0.09; c.globalAlpha = ka; text(c, u.dl, kx, 652 + dy * 0.6, ex(px * KM), FG); } }
      c.globalAlpha = 1; window.RMW_ROUTES.foot(c, [v[1] + ' ' + opt.noun.toUpperCase(), n0(v[2] / 3600) + ' HOURS', '+' + n0(v[3] * u.e) + ' ' + u.el], FG);
    }
    return { count: N, draw: draw, ms: TOTAL * 1000 };
  };
  window.RMW_NEXT.MS = TOTAL * 1000;
})();
