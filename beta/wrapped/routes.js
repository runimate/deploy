/* 런말정산 — 코스 장 (한 해 동안 달린 GPS 경로를 애니메이션으로)
   사용: var R = RMW_ROUTES(기록들, { u: 단위, noun: 'runs', lastMonth: 11, year: 2026 });
        R.count = 경로가 있는 기록 수
        R.draw(c, p, V, style, 배경)  p: 0~1, 배경: 'black'|'gray'|'white', style: 'stack' STACK(겹치기) | 'months' INCURSION(열두 달 → 지구) | 'sheet' GLYPH(글자처럼) | 'rush' WARP(뚫고 달리기)
   기록: { d:'2026-03-05', t:'06:10', km, sec, elev, ride:true(자전거), ll:[[위도,경도],...] 또는 null }
   좌표는 다른 장과 같은 540 기준. 거리 숫자와 단위(KM)는 EX, 나머지 글자는 REPORT와 같은 Space Mono. */
(function () {
  'use strict';
  var OR = '#FC4C02', TAU = Math.PI * 2, S = 2;
  var START = 0.4, DRAW = 11, END = 3.6, TOTAL = START + DRAW + END; // 초
  var LIVE = 0.42, COOL = 0.3; // 코스 하나가 그려지는 시간, 식는 시간
  var MON = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  // 배경 세 가지: black | gray | white (예전 값 true=라이트, false=다크도 받음)
  var TONES = { black: '#000000', gray: '#3D3D3D', white: '#FFFFFF' };
  function toneOf(t) { return t === true ? 'white' : TONES[t] ? t : 'black'; }
  function cl(x, a, b) { a = a == null ? 0 : a; b = b == null ? 1 : b; return Math.min(b, Math.max(a, x)); }
  function eo(x) { return 1 - Math.pow(1 - cl(x), 3); }
  function io(x) { x = cl(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
  function n0(x) { return Math.round(x).toLocaleString('en-US'); }
  function mo(px) { return '700 ' + px + 'px "Space Mono", ui-monospace, monospace'; }
  function ex(px) { return px + 'px RMEX, RMHelv, Arial, sans-serif'; }

  // 위도·경도 → 지름 1짜리 원 안에 맞춘 모양. 실제 위치는 버려서 어디인지 드러나지 않음
  function shape(ll) {
    if (!ll || ll.length < 2) return null;
    var step = Math.max(1, Math.ceil(ll.length / 400)), k = Math.cos(ll[0][0] * Math.PI / 180), p = [], i;
    for (i = 0; i < ll.length; i += step) p.push([ll[i][1] * k, -ll[i][0]]);
    var a = 1e9, b = 1e9, c = -1e9, d = -1e9, r = 0;
    p.forEach(function (q) { a = Math.min(a, q[0]); b = Math.min(b, q[1]); c = Math.max(c, q[0]); d = Math.max(d, q[1]); });
    p.forEach(function (q) { q[0] -= (a + c) / 2; q[1] -= (b + d) / 2; r = Math.max(r, Math.hypot(q[0], q[1])); });
    if (r < 0.0003) return null; // 30m 안에서만 움직인 기록은 경로로 보지 않음
    var L = [0];
    p.forEach(function (q, j) { q[0] *= 0.5 / r; q[1] *= 0.5 / r; if (j) L.push(L[j - 1] + Math.hypot(q[0] - p[j - 1][0], q[1] - p[j - 1][1])); });
    p.len = L; return p;
  }
  function path(c, p, x, y, s, f) {
    var L = p.len, goal = L[L.length - 1] * (f == null ? 1 : f), i = 1, e = p[0];
    c.beginPath(); c.moveTo(x + e[0] * s, y + e[1] * s);
    for (; i < p.length && L[i] <= goal; i++) { e = p[i]; c.lineTo(x + e[0] * s, y + e[1] * s); }
    if (i < p.length) { var u = (goal - L[i - 1]) / (L[i] - L[i - 1] || 1), o = p[i - 1]; e = [o[0] + (p[i][0] - o[0]) * u, o[1] + (p[i][1] - o[1]) * u]; c.lineTo(x + e[0] * s, y + e[1] * s); }
    return [x + e[0] * s, y + e[1] * s];
  }

  function text(c, s, x, y, font, color, align) { c.font = font; c.fillStyle = color; c.textAlign = align || 'left'; c.textBaseline = 'alphabetic'; c.fillText(s, x, y); }
  // 맨 아래 한 줄: 횟수 · 시간 · 획득고도 · RUNIMATE® (모든 템플릿 공통, 양 끝에 맞춰 고르게)
  function foot(c, list, color) {
    list = list.concat('RUNIMATE\u00AE'); var px = 14, w, sum; do { c.font = mo(px); w = list.map(function (s) { return c.measureText(s).width; }); sum = w.reduce(function (a, b) { return a + b; }, 0); } while (sum > 476 - 14 * (list.length - 1) && --px > 9);
    var x = 32, gap = (476 - sum) / (list.length - 1); list.forEach(function (s, i) { text(c, s, x, 692, mo(px), color); x += w[i] + gap; });
  }

  // 월말 결산: 달 이름은 Heros 볼드, 첫 글자만 대문자, 모든 달이 같은 크기 (가장 긴 September가 폭에 가득 차는 크기). 그래서 그림 자리도 달마다 같음
  // 숫자도 Heros 볼드, 달 이름과 같은 크기
  var LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'], FIT = {}, fc = null;
  function hero(px) { return '700 ' + px + 'px RMHelv, Arial, sans-serif'; }
  function monthFit(m, total, unit, k) { // k: 글자 크기 배율 (EARTH·GLYPH 0.85)
    // 글꼴을 불러온 뒤에 불러야 함 → { px, x, base: 달 이름, npx, nf, kr: 숫자 크기·글꼴·단위 비율, mart: 그림 자리의 아래 끝 }
    k = k || 1; var id = m + total + unit + k; if (FIT[id]) return FIT[id]; fc = fc || document.createElement('canvas').getContext('2d'); fc.textAlign = 'left'; fc.font = hero(100);
    var px = 47600 * k / fc.measureText('September').width, cap = fc.measureText('H').actualBoundingBoxAscent * px / 100, tall = fc.measureText('b').actualBoundingBoxAscent * px / 100, deep = fc.measureText('p').actualBoundingBoxDescent * px / 100, x = 32 + fc.measureText(LONG[m]).actualBoundingBoxLeft * px / 100;
    var nf = hero, kr = k < 1 ? 0.442 : 0.34; /* EARTH·GLYPH는 KM을 30% 크게 */ fc.font = nf(100); var need = (fc.measureText(total).width + fc.measureText(unit).width * kr) / 100 + 0.09, npx = Math.min(cap / fc.measureText('0').actualBoundingBoxAscent * 100, 476 / need), base = 652 - cap - deep - 11;
    return (FIT[id] = { px: px, x: x, base: base, npx: npx, nf: nf, kr: kr, mart: Math.round(base - Math.max(cap, tall) - 18) });
  }
  function monthName(c, m, color, dy, fit) { c.globalAlpha = 1; text(c, LONG[m], fit.x, fit.base + (dy || 0), hero(fit.px), color); }
  function monthRange(opt) { return MON[opt.month] + ' 1 \u2013 ' + (opt.lastDay || new Date(opt.year, opt.month + 1, 0).getDate()); }

  window.RMW_ROUTES = function (recs, opt) {
    var MO = opt.month != null, DRAW = MO ? 4.8 : 11, END = MO ? 2.8 : 3.6, TOTAL = START + DRAW + END; // 월말 결산은 8초
    var u = opt.u, runs = recs.map(function (r) {
      return { m: +r.d.slice(5, 7) - 1, day: +r.d.slice(8, 10), k: r.d + (r.t || ''), km: r.km, sec: r.sec, elev: r.elev, ride: !!r.ride, p: r.p || shape(r.ll) };
    }).sort(function (a, b) { return a.k < b.k ? -1 : a.k > b.k ? 1 : 0; });
    var N = runs.length, km = 0, sec = 0, elev = 0, geo = [], perM = new Array(12).fill(0);
    // 처음엔 하나씩, 가운데는 빠르게, 끝에서 다시 천천히
    function warp(x) { return 0.1 * x + 0.9 * x * x * (3 - 2 * x); }
    function inv(y) { var a = 0, b = 1; for (var i = 0; i < 24; i++) { var m = (a + b) / 2; if (warp(m) < y) a = m; else b = m; } return a; }
    runs.forEach(function (r, i) {
      r.km0 = km; r.sec0 = sec; r.elev0 = elev; km += r.km; sec += r.sec; elev += r.elev;
      r.at = START + inv(i / N) * (DRAW - 0.5);
      r.i = i;
      if (r.p) { geo.push(r); perM[r.m]++; }
    });
    var G = geo.length, best = geo.reduce(function (a, b) { return !a || b.km > a.km ? b : a; }, null);
    var fit = MO ? monthFit(opt.month, n0(runs.reduce(function (a, r) { return a + r.km; }, 0) * opt.u.d), opt.u.dl, 0.85) : null, range = MO ? monthRange(opt) : 'JAN \u2013 ' + MON[opt.lastMonth == null ? 11 : opt.lastMonth];
    var layers = {}, key = '', done = 0, last = -1;

    function layer(id, w, h) {
      var l = layers[id];
      if (!l) { var cv = document.createElement('canvas'); cv.width = w * S; cv.height = h * S; l = layers[id] = cv.getContext('2d'); l.setTransform(S, 0, 0, S, 0, 0); l.lineJoin = 'round'; l.lineCap = 'round'; }
      return l;
    }
    function ink(l, r, x, y, s, color, a, w) { l.globalAlpha = a; l.strokeStyle = color; l.lineWidth = w; path(l, r.p, x, y, s); l.stroke(); }
    function glow(c, r, x, y, s, f, a, w, light) {
      c.save(); c.lineJoin = c.lineCap = 'round'; c.strokeStyle = OR;
      var e = path(c, r.p, x, y, s, f);
      if (!light) c.globalCompositeOperation = 'lighter';
      [[5, 0.07], [2.6, 0.13]].forEach(function (k) { c.globalAlpha = a * k[1]; c.lineWidth = w * k[0]; c.stroke(); });
      c.globalCompositeOperation = 'source-over'; c.globalAlpha = a; c.lineWidth = w; c.stroke();
      if (f < 1) { c.fillStyle = light ? '#111111' : '#FFFFFF'; c.beginPath(); c.arc(e[0], e[1], w * 1.25, 0, TAU); c.fill(); }
      c.restore();
    }

    // ---- 지구: 달마다 모인 코스들이 날아와 구 표면에 감기고, 기울어진 축으로 천천히 돎 ----
    var ball = null, SPIN = 0.42, TILT = 0.41; // 초당 약 24도, 지구처럼 23.5도 기울임
    function buildBall() {
      var gold = Math.PI * (3 - Math.sqrt(5)), ord = geo.map(function (_, j) { return j; }).sort(function (a, b) { return rnd(a + 0.35) - rnd(b + 0.35); }); // 구 전체에 고르게, 순서는 섞어서
      ball = geo.map(function (r, j) {
        var n = (ord[j] + 0.5) / G, y = 1 - 2 * n, lat = Math.asin(y), lon = ord[j] * gold, step = Math.max(1, Math.ceil(r.p.length / 110)), P = [];
        var sz = 1.15 + 0.5 * rnd(j + 0.7);
        if (r === best) { lat = 0.05; lon = -SPIN * 5.5; sz = 1.45; } // 가장 길게 뛴 코스는 마지막에 정면으로 돌아오는 자리에
        var sl = Math.sin(lat), co = Math.cos(lat), so = Math.sin(lon), cn = Math.cos(lon);
        for (var i = 0; i < r.p.length; i += step) {
          var u = r.p[i][0] * sz, v = r.p[i][1] * sz, d = Math.hypot(u, v), k = d < 1e-6 ? 1 : Math.sin(d) / d, a = u * k, b = v * k, w = Math.cos(d); // 표면을 따라 감기
          var h = w * co - b * sl; // 경도 방향으로 돌리기 전 앞쪽 성분
          P.push([r.p[i][0], r.p[i][1], h * so + a * cn, w * sl + b * co, h * cn - a * so]);
        }
        return { m: r.m, best: r === best, P: P, lag: 0.35 * (r.m / 11) + 0.15 * rnd(j + 0.9) };
      });
    }
    function globe(c, s, cell, MS, FG, CX, CY) {
      if (!ball) buildBall();
      var R = 236, th = s * SPIN, ct = Math.cos(th), st = Math.sin(th), cT = Math.cos(TILT), sT = Math.sin(TILT);
      var aa = cl(0.62 * Math.sqrt(186 / Math.max(1, G)), 0.28, 0.95);
      c.save(); c.strokeStyle = FG; c.lineJoin = c.lineCap = 'round';
      var hero = null, back = new Path2D(); // 다 감긴 뒤 뒷면은 한 번에 그려 폰 부담을 줄임
      ball.forEach(function (o) {
        var k = io((s - o.lag) / 1.35), a = cell(o.m), F = new Path2D(), B = k >= 1 && !o.best ? back : new Path2D(), was = 0, px = 0, py = 0;
        for (var i = 0; i < o.P.length; i++) {
          var q = o.P[i], x = q[2] * ct + q[4] * st, z = q[4] * ct - q[2] * st, y = q[3];
          var x2 = x * cT - y * sT, y2 = x * sT + y * cT, per = 1 + z * 0.12; // 축 기울기, 약한 원근
          var X = a[0] + q[0] * MS, Y = a[1] + q[1] * MS;
          X += (CX + x2 * R * per / 1.06 - X) * k; Y += (CY + y2 * R * per / 1.06 - Y) * k;
          var side = z >= 0 ? 1 : 2, T = side === 1 ? F : B;
          if (side !== was) { if (was) T.moveTo(px, py); else T.moveTo(X, Y); was = side; }
          T.lineTo(X, Y); px = X; py = Y;
        }
        if (o.best) { hero = [F, B, k]; return; }
        c.globalAlpha = 0.55 + (aa - 0.55) * k; c.lineWidth = 0.9 + 0.25 * k; c.stroke(F);
        if (k < 1) { c.globalAlpha = 0.55 + (0.13 - 0.55) * k; c.lineWidth = 0.9 - 0.2 * k; c.stroke(B); }
      });
      c.globalAlpha = 0.2; c.lineWidth = 0.7; c.stroke(back);
      if (hero) { // 가장 길게 뛴 코스: 뒤에 있을 땐 옅게, 앞으로 오면 빛나게
        var on = hero[2]; c.strokeStyle = OR;
        c.globalAlpha = 0.45; c.lineWidth = 1.6; c.stroke(hero[1]);
        [[15, 0.07], [8, 0.14], [1.2 + 2 * on, 1]].forEach(function (w) { c.globalAlpha = w[1]; c.lineWidth = w[0]; c.stroke(hero[0]); });
      }
      c.restore();
    }

    // ---- 질주: 날짜순으로 공중에 놓인 코스들 사이를 1인칭으로 뚫고 달림 ----
    var LEN = MO ? cl(N * 270, 3200, 16500) : 16500, SP = LEN / Math.max(1, N), FAR = 2600, SEE = 250, air = null; // SEE: 코스가 이만큼 앞에 왔을 때 숫자가 올라감
    function rnd(n) { var x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
    function wayX(z) { return 150 * Math.sin(z / 900) + 55 * Math.sin(z / 370); }
    function wayY(z) { return 50 * Math.sin(z / 700 + 1); }
    function build() {
      var echo = MO && G ? Math.min(16, Math.ceil(FAR / SP)) : 0, list = geo.slice(); for (var e0 = 0; e0 < echo; e0++) list.push(geo[e0 % G]); // 월말: 기록이 적어 앞이 비지 않게 같은 코스를 멀리 한 번 더 놓음
      air = list.map(function (r, j) {
        var flat = rnd(j) < 0.42, size = 560 + 340 * rnd(j + 0.3) , z0 = (j < G ? r.i : N + j - G) * SP + SEE, step = Math.max(1, Math.ceil(r.p.length / 220)), P = [];
        var pitch = flat ? Math.PI / 2 + (rnd(j + 0.1) - 0.5) * 0.5 : (rnd(j + 0.1) - 0.5) * 1.3, yaw = flat ? rnd(j + 0.2) * TAU : (rnd(j + 0.2) - 0.5) * 1.5;
        var a = rnd(j + 0.4) * TAU, o = 130 * rnd(j + 0.5), ox = Math.cos(a) * o, oy = flat ? (rnd(j + 0.6) < 0.78 ? 150 : -190) : Math.sin(a) * o;
        var cp = Math.cos(pitch), sp = Math.sin(pitch), cy = Math.cos(yaw), sy = Math.sin(yaw);
        for (var i = 0; i < r.p.length; i += step) {
          var x = r.p[i][0] * size, y = r.p[i][1] * size, q;
          if (flat) { q = x * cy - y * sy; y = x * sy + y * cy; x = q; P.push([x + ox, y * cp + oy, y * sp]); }
          else { q = y * sp; P.push([x * cy + q * sy + ox, y * cp + oy, q * cy - x * sy]); }
        }
        return { z: z0, P: P, r: r, echo: j >= G };
      });
    }
    function rush(c, t, e, V, FG, BG, light, CX, CY, RC, d) {
      if (!air) build();
      var end = e > 0.3 ? io((e - 0.3) / 1.7) : 0; // 다 달리고 나면 뒤로 빠지며 1년 전체를 한 줄로 봄
      var run = warp(cl((t - START) / (DRAW - 0.5))) * LEN + 40 * Math.min(t, START + DRAW), cam = run + (-520 - run) * end, sq = 1 - 0.72 * end, far = FAR + 3600 * end;
      var X0 = wayX(cam) * (1 - end), Y0 = wayY(cam) * (1 - end), yaw = (wayX(cam + 420) - wayX(cam)) / 420 * (1 - end), tilt = (wayY(cam + 420) - wayY(cam)) / 420 * (1 - end), roll = -yaw * 0.75, F = 420;
      function pr(x, y, z) { return z < 14 ? null : [(x - X0 - yaw * z) * F / z, (y - Y0 - tilt * z) * F / z]; }
      if (RC) { d.run = run; RC.room(c, d, roll, -yaw * 90, -tilt * 60); }
      c.save(); c.beginPath(); c.rect(V.x, V.y, V.w, V.h); c.clip(); c.translate(CX, CY); c.rotate(roll); c.lineJoin = c.lineCap = 'round';
      for (var j = air.length - 1; j >= 0; j--) {
        var A = air[j], zc = A.z * sq - cam; if (zc > far || zc < -480) continue;
        var bx = wayX(A.z), by = wayY(A.z), lit = end < 0.01 && zc < SEE + 120 && !A.echo, base = cl((far - zc) / (far * 0.55)), P = A.P;
        base *= (end > 0 ? 1 - 0.55 * end : 1) * cl(Math.sqrt(400 / N), 0.45, 1); if (A.echo) base *= 0.75 * (1 - end);
        c.strokeStyle = lit ? OR : FG;
        var chunk = zc < 900 ? 3 : 400; // 가까운 코스는 조각마다 굵기를 다르게 해서 원근을 살림
        for (var i = 0; i < P.length - 1; i += chunk) {
          var zz = P[i][2] * sq + zc; if (chunk < 400 && zz < 6 && (P[Math.min(P.length - 1, i + chunk)][2] * sq + zc) < 6) continue;
          c.beginPath(); var on = false, z1 = chunk < 400 ? Math.max(14, zz) : zc;
          for (var k = i; k <= Math.min(P.length - 1, i + chunk); k++) { var q = pr(P[k][0] + bx, P[k][1] + by, P[k][2] * sq + zc); if (!q) { on = false; continue; } if (on) c.lineTo(q[0], q[1]); else { c.moveTo(q[0], q[1]); on = true; } }
          var w = cl(560 / z1, 0.7, 7), al = base * cl(0.25 + 260 / z1, 0.25, 1) * cl(z1 / 90, 0.15, 1);
          if (lit) { c.globalAlpha = al * 0.16; c.lineWidth = w * 3.4; c.stroke(); }
          c.globalAlpha = al; c.lineWidth = w; c.stroke();
        }
      }
      // 앞에서 이끄는 오렌지 선
      var lead = (1 - end * 4) * cl(t / 0.6);
      if (lead > 0) {
        c.strokeStyle = OR; var M = 34, prev = null;
        for (var m = 0; m <= M; m++) {
          var dz = 46 + Math.pow(m / M, 1.5) * 640, zz2 = cam + dz, pt = pr(wayX(zz2) + 26 * Math.sin(zz2 / 210), wayY(zz2) + 58, dz);
          if (prev && pt) { c.globalAlpha = lead * cl(m / 6, 0, 1); c.lineWidth = cl(1500 / dz, 2.2, 15); c.beginPath(); c.moveTo(prev[0], prev[1]); c.lineTo(pt[0], pt[1]); c.stroke(); }
          prev = pt;
        }
        if (prev) { c.globalAlpha = lead; c.fillStyle = FG; c.beginPath(); c.arc(prev[0], prev[1], 5, 0, TAU); c.fill(); }
      }
      c.restore();
      // 글자 자리는 배경색으로 부드럽게 비워 둠
      if (!RC) { var ga = MO ? 325 : 470, g1 = c.createLinearGradient(0, ga, 0, MO ? 425 : 590), z0 = BG + '00'; g1.addColorStop(0, z0); g1.addColorStop(1, BG); c.fillStyle = g1; c.fillRect(V.x, ga, V.w, V.y + V.h - ga);
      var g2 = c.createLinearGradient(0, V.y, 0, 90); g2.addColorStop(0, BG); g2.addColorStop(cl((50 - V.y) / (90 - V.y)), BG + 'D9'); g2.addColorStop(1, z0); c.fillStyle = g2; c.fillRect(V.x, V.y, V.w, 90 - V.y); }
      if (e > 1.4 && best) glow(c, best, CX, CY, MO ? 330 : 430, io((e - 1.4) / 1.3), 1, 3.8, light);
    }

    // 9:16은 릴스·스토리 버튼에 닿지 않게 내용을 90%로 줄여 좌우 여백을 넓힘 (32 → 56). 배경과 WARP의 코스는 화면 끝까지 채움
    var TALL = 0.9;
    function draw(c, p, V, style, light) {
      light = toneOf(light);
      if (V.h / V.w < 1.5) { scene(c, p, V, style, light); return; }
      var ox = 270 * (1 - TALL), oy = 360 * (1 - TALL);
      c.save(); c.translate(ox, oy); c.scale(TALL, TALL);
      scene(c, p, { x: (V.x - ox) / TALL, y: (V.y - oy) / TALL, w: V.w / TALL, h: V.h / TALL }, style, light);
      c.restore();
    }
    function scene(c, p, V, style, tone) {
      if (style === 'stack' && opt.photo && opt.photo.dark()) tone = 'black'; // 배경 사진 위에서는 항상 흰 글자
      var light = tone === 'white';
      var t = p * TOTAL, QUICK = 8.4;
      if (style === 'months') t = t < START + QUICK ? START + (t - START) * DRAW / QUICK : t + DRAW - QUICK; // 지구가 도는 시간을 벌려고 앞부분을 조금 빠르게
      var FG = light ? '#111111' : '#FFFFFF', BG = TONES[tone];
      var RC = window.RMW_REC && window.RMW_REC.has(style, MO, style === 'stack' && opt.photo && opt.photo.on()) ? window.RMW_REC : null, kid = style + tone + (RC ? 'R' : ''); // 템플릿마다 다른 기록 구성 (record.js)
      if (kid !== key || t < last) { // 처음부터 다시 쌓기 (안 쓰는 캔버스는 바로 비워 아이폰 메모리를 아낌)
        Object.keys(layers).forEach(function (i) { layers[i].canvas.width = 0; }); layers = {}; key = kid; done = 0;
      }
      last = t;
      var PH = style === 'stack' && opt.photo && opt.photo.on() ? opt.photo : null; // 사진 배경·컷아웃 (cutphoto.js)
      c.fillStyle = BG; c.fillRect(V.x, V.y, V.w, V.h); if (PH) { c.save(); PH.back(c, V); c.restore(); }

      // 지금까지 센 만큼
      var i = 0; while (i < N && runs[i].at <= t) i++;
      var r = runs[Math.max(0, i - 1)], f = i ? cl((t - r.at) / ((i < N ? runs[i].at : r.at + 0.35) - r.at)) : 0;
      var kmN = i ? r.km0 + r.km * f : 0, secN = i ? r.sec0 + r.sec * f : 0, elN = i ? r.elev0 + r.elev * f : 0;
      var g = 0; while (g < G && geo[g].at <= t) g++;
      var CX = 270, CY = MO ? fit.mart / 2 + 33 : 306, D = MO ? 336 : 478, e = t - START - DRAW, headR = i ? MON[r.m] + (MO ? ' ' + r.day : '') : '', headC = FG;
      var fade = function (q) { return Math.pow(1 - cl((q - 1) * LIVE / COOL), 2); };
      var aAll = cl(0.27 * Math.sqrt(186 / Math.max(1, G)), light ? 0.13 : 0.1, 0.9);
      var j, q, l, RD = RC && { t: t, e: e, km: n0(kmN * u.d), KM: n0(km * u.d), dl: u.dl, n: i, N: N, noun: opt.noun.toUpperCase(), hrs: n0(secN / 3600), HRS: n0(sec / 3600), el: n0(elN * u.e), EL: n0(elev * u.e), eu: u.el, year: opt.year, month: MO ? LONG[opt.month] : '', head: headR, best: best ? bestText() : '', last: N ? runs[N - 1].at : 0, FG: FG, BG: BG, light: light, V: V };

      if (style === 'months') {
        var cell = function (m) { return [32 + 79 + (m % 3) * 159, 122 + Math.floor(m / 3) * 122]; }, MS = 104, k = cl((e - 0.25) / 0.05), lab = 1 - cl((e - 0.25) / 0.3);
        while (done < G && geo[done].at + LIVE <= t) { q = geo[done]; ink(layer('m' + q.m, 200, 200), q, 100, 100, 194, FG, cl(0.5 * Math.sqrt(16 / Math.max(1, perM[q.m])), 0.2, 0.95), 1.7); done++; }
        for (var m = 0; m < 12; m++) {
          var xy = cell(m), z = MS * 200 / 194;
          if (k <= 0 && layers['m' + m]) c.drawImage(layers['m' + m].canvas, xy[0] - z / 2, xy[1] - z / 2, z, z);
          if (lab > 0) { c.globalAlpha = lab * (i && m <= r.m ? 1 : 0.3); text(c, MON[m], xy[0] - 79, xy[1] - 40, mo(11), i && m === r.m && i < N ? OR : FG); c.globalAlpha = 1; }
        }
        if (RC && k > 0) { // 지구를 조금 작게 해서 글자 고리가 둘레를 돌게 함
          var zk = io((e - 0.25) / 1.4), zs = 1 + (RC.SC - 1) * zk; RC.rings(c, RD, false); c.save(); c.translate(270, CY + (RC.CY - CY) * zk); c.scale(zs, zs); c.translate(-270, -CY); globe(c, e - 0.25, cell, MS, FG, CX, CY); c.restore();
        } else if (k > 0) globe(c, e - 0.25, cell, MS, FG, CX, CY);
        c.globalAlpha = 1;
        for (j = 0; j < g; j++) { q = (t - geo[j].at) / LIVE; if (q < 1 + COOL / LIVE) { var a = cell(geo[j].m); glow(c, geo[j], a[0], a[1], MS, q < 1 ? io(q) : 1, q < 1 ? 1 : fade(q) * 0.8, 2, light); } }
        headR = e > 1.6 && best ? bestText() : ''; if (headR) headC = OR;
      } else if (style === 'sheet' && MO) {
        // 월말정산 GLYPH: 달력. 뛴 날 자리에 그날의 코스가 글자처럼 놓임 (일요일부터)
        var dn = new Date(opt.year, opt.month + 1, 0).getDate(), d0 = new Date(opt.year, opt.month, 1).getDay(), wk = Math.ceil((d0 + dn) / 7), cw = 476 / 7, ch = (fit.mart - 73) / wk, gs = Math.min(cw, ch) - 4;
        var slot = function (d) { var n = d0 + d - 1; return [32 + cw * (n % 7 + 0.5), 70 + ch * (Math.floor(n / 7) + 0.5)]; };
        var gz = function (r) { return gs * (0.78 + 0.22 * Math.sqrt(r.ride ? cl((r.km - 15) / 85) : cl((r.km - 4) / 22))); }, ran = {}; runs.forEach(function (r) { if (r.at <= t) ran[r.day] = r.p ? 2 : ran[r.day] || 1; });
        while (done < G && geo[done].at + LIVE <= t) { q = geo[done]; var b2 = slot(q.day); ink(layer('all', 540, 640), q, b2[0], b2[1], gz(q), q === best ? OR : FG, 1, 1.9); done++; }
        for (var dd = 1; dd <= dn; dd++) { var s2 = slot(dd); if (ran[dd] === 2) continue; if (ran[dd]) { c.globalAlpha = 1; var kd = runs.reduce(function (a, r) { return a + (r.day === dd && r.at <= t ? r.km : 0); }, 0); text(c, (kd * u.d).toFixed(1), s2[0], s2[1] + 6, ex(17), FG, 'center'); continue; } c.globalAlpha = 0.32; text(c, String(dd), s2[0], s2[1] + 4.5, mo(13), FG, 'center'); } c.globalAlpha = 1; // 안 뛴 날은 옅은 날짜, 코스 없는 기록은 거리
        if (layers.all) c.drawImage(layers.all.canvas, 0, 0, 540, 640);
        for (j = 0; j < g; j++) { q = (t - geo[j].at) / LIVE; if (q < 1 + COOL / LIVE) { var d2 = slot(geo[j].day); glow(c, geo[j], d2[0], d2[1], gz(geo[j]) * (q < 1 ? 1 + 1.4 * (1 - eo(q)) : 1), q < 1 ? eo(q * 1.3) : 1, q < 1 ? 1 : fade(q), 2.2, light); } }
        headR = i < N ? (i ? MON[r.m] + ' ' + r.day : '') : range;
      } else if (style === 'sheet') {
        // 코스 수에 맞춰 칸 수를 정함
        var AW = 476, AH = RC ? 456 : 470, top0 = RC ? 82 : 70, cols = Math.max(4, Math.ceil(Math.sqrt(G * AW / AH))), cs = AW / cols, rows = Math.ceil(G / cols), rh = Math.min(cs, AH / rows), lw = cl(cs / 28, 0.7, 2.6);
        var pos = function (n) { return [32 + cs * (n % cols + 0.5), top0 + rh * (Math.floor(n / cols) + 0.5)]; };
        var size = function (r) { return Math.min(cs, rh) * (0.55 + 0.45 * Math.sqrt(r.ride ? cl((r.km - 15) / 85) : cl((r.km - 4) / 22))); };
        while (done < G && geo[done].at + LIVE <= t) { q = geo[done]; var b = pos(done); ink(layer('all', 540, 640), q, b[0], b[1], size(q), q.km >= (q.ride ? 100 : 21) || q === best ? OR : FG, 1, lw); done++; }
        if (layers.all) c.drawImage(layers.all.canvas, 0, 0, 540, 640);
        for (j = 0; j < g; j++) { q = (t - geo[j].at) / LIVE; if (q < 1 + COOL / LIVE) { var d = pos(j); glow(c, geo[j], d[0], d[1], size(geo[j]) * (q < 1 ? 1 + 1.4 * (1 - eo(q)) : 1), q < 1 ? eo(q * 1.3) : 1, q < 1 ? 1 : fade(q), lw * 1.2, light); } }
        headR = i < N ? (i ? MON[r.m] + ' ' + r.day : '') : range;
      } else if (style === 'rush') {
        rush(c, t, e, V, FG, BG, light, CX, CY, RC, RD);
        if (e > 1.4 && best) { headR = bestText(); headC = OR; }
      } else if (RC) {
        // 글자 위에 코스를 반전으로 겹침: 바탕에서는 옅은 선, 글자 위에서는 긁힌 자국
        RC.stackType(c, RD); D = 700; CY = 358; var LW = Math.ceil(V.w), LH = Math.ceil(V.h), la = layer('rec', LW, LH);
        while (done < G && geo[done].at + LIVE <= t) { la.setTransform(S, 0, 0, S, -V.x * S, -V.y * S); ink(la, geo[done], CX, CY, D, '#FFFFFF', cl(0.24 * Math.sqrt(186 / Math.max(1, G)), 0.13, 0.7), 1.1); done++; }
        c.save(); c.globalCompositeOperation = 'difference'; c.globalAlpha = 1 - 0.45 * eo((e - 0.2) / 0.6); c.drawImage(la.canvas, V.x, V.y, LW, LH); c.restore();
        for (j = 0; j < g; j++) { q = (t - geo[j].at) / LIVE; if (q < 1 + COOL / LIVE) glow(c, geo[j], CX, CY, D, q < 1 ? io(q) : 1, q < 1 ? 1 : fade(q) * 0.8, 2, true); }
        if (e > 0.2 && best) { c.save(); c.lineJoin = c.lineCap = 'round'; c.strokeStyle = BG; c.lineWidth = 11; path(c, best.p, CX, CY, D * 0.84, io((e - 0.2) / 1.5)); c.stroke(); c.restore(); glow(c, best, CX, CY, D * 0.84, io((e - 0.2) / 1.5), 1, 5, true); }
      } else {
        while (done < G && geo[done].at + LIVE <= t) { ink(layer('all', 540, 640), geo[done], CX, CY, D, FG, aAll, 1); done++; }
        c.globalAlpha = 1 - 0.45 * eo((e - 0.2) / 0.6);
        if (layers.all) c.drawImage(layers.all.canvas, 0, 0, 540, 640);
        c.globalAlpha = 1;
        for (j = 0; j < g; j++) { q = (t - geo[j].at) / LIVE; if (q < 1 + COOL / LIVE) glow(c, geo[j], CX, CY, D, q < 1 ? io(q) : 1, q < 1 ? 1 : fade(q) * 0.8, 3, light); }
        if (e > 0.2 && best) { glow(c, best, CX, CY, D, io((e - 0.2) / 1.5), 1, 3.8, light); headR = bestText(); headC = OR; }
      }

      // 글자
      if (PH) { c.save(); PH.front(c, V, tone === 'gray' && !PH.dark() ? '61,61,61' : light ? '255,255,255' : '0,0,0'); c.restore(); }
      if (RC) {
        c.globalAlpha = 1; if (style === 'sheet') { RD.head = i ? MON[r.m] + (MO ? ' ' + r.day : '') : ''; RC.specimen(c, RD); return; }
        if (style === 'months') { RC.rings(c, RD, true); if (!(e > 0.25)) foot(c, [i + ' ' + RD.noun, RD.hrs + ' HOURS', '+' + RD.el + ' ' + RD.eu], FG); else text(c, 'RUNIMATE\u00AE', 508, 692, mo(14), FG, 'right'); text(c, String(opt.year), 32, 45, mo(17), FG); if (headR) text(c, headR, 508, 45, mo(17), light ? '#D93F00' : headC, 'right'); return; }
        var fin = e > (style === 'rush' ? 1.6 : 0.6); RC.low(c, RD, fin ? RD.best : i < N ? MON[r.m] : '', fin ? (light ? '#D93F00' : OR) : FG); return;
      }
      c.globalAlpha = 1; if (MO) monthName(c, opt.month, FG, 0, fit);
      text(c, String(opt.year), 32, 45, mo(17), FG); text(c, headR, 508, 45, mo(17), headC, 'right');
      var full = n0(km * u.d), px = 118, KM = 0.27, need; // 숫자 + 단위가 476 안에 들어오게
      var nf = MO ? fit.nf : ex, kr = MO ? fit.kr : KM;
      c.font = nf(100); need = (c.measureText(full).width + c.measureText(u.dl).width * kr) / 100 + 0.09; px = MO ? fit.npx : Math.min(118, 476 / need);
      var s = n0(kmN * u.d); text(c, s, 30, 652, nf(px), FG);
      // 단위는 숫자가 다 올라간 뒤에 스며들듯 나타남
      var ka = MO || !N ? 1 : cl((t - runs[N - 1].at - 0.4) / 0.7); // 월말 결산은 숫자가 올라갈 때부터
      if (ka > 0) { c.font = nf(px); var kx = 30 + c.measureText(s).width + px * 0.09; c.globalAlpha = ka * ka * (3 - 2 * ka); text(c, u.dl, kx, 652, nf(px * kr), FG); c.globalAlpha = 1; }
      foot(c, [i + ' ' + opt.noun.toUpperCase(), n0(secN / 3600) + ' HOURS', '+' + n0(elN * u.e) + ' ' + u.el], FG);
    }
    function bestText() { return MON[best.m] + ' ' + best.day + ', ' + (best.km * u.d).toFixed(1) + ' ' + u.dl; }
    return { count: G, draw: draw, ms: TOTAL * 1000 };
  };
  window.RMW_ROUTES.MS = TOTAL * 1000; window.RMW_ROUTES.shape = shape; window.RMW_ROUTES.foot = foot; window.RMW_ROUTES.monthName = monthName; window.RMW_ROUTES.monthRange = monthRange; window.RMW_ROUTES.monthFit = monthFit; window.RMW_ROUTES.LONG = LONG; window.RMW_ROUTES.BG = function (t) { return TONES[toneOf(t)]; };
})();
