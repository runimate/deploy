/* 런말정산 — DROP·BURST. routes.js와 같은 규격
   var R = RMW_PLAY(기록들, { u, noun, lastMonth, year }); R.draw(c, p, V, style, light)
   style: 'drop' 쏟아지는 공 | 'burst' 불꽃놀이
   기록: { d, t, km, sec, elev, sport, ride, p:[[x,y]..] 지름 1짜리 코스 모양 또는 null }  경로가 없는 기록(가민)도 모두 그려짐 */
(function () {
  'use strict';
  var OR = '#FC4C02', TAU = Math.PI * 2, START = 0.4, DRAW = 11, END = 3.6, TOTAL = START + DRAW + END, BURST = START + DRAW + 7.1, TALL = 0.9;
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

  var SIMS = {};
  window.RMW_PLAY = function (recs, opt) {
    var MO = opt.month != null, DRAW = MO ? 4.2 : 11, END = MO ? 3.4 : 3.6, TOTAL = START + DRAW + END, u = opt.u, runs = recs.map(function (r) { return { m: +r.d.slice(5, 7) - 1, day: +r.d.slice(8, 10), k: r.d + (r.t || ''), km: r.km, sec: Math.max(60, r.sec), elev: r.elev || 0, sport: r.sport, ride: !!r.ride, p: r.p || null }; })
      .sort(function (a, b) { return a.k < b.k ? -1 : a.k > b.k ? 1 : 0; });
    var N = runs.length, km = 0, sec = 0, elev = 0, best = null;
    function warp(x) { return 0.1 * x + 0.9 * x * x * (3 - 2 * x); }
    function inv(y) { var a = 0, b = 1; for (var i = 0; i < 24; i++) { var m = (a + b) / 2; if (warp(m) < y) a = m; else b = m; } return a; }
    runs.forEach(function (r, i) { r.i = i; r.at = START + inv(i / N) * (DRAW - 0.5); r.km0 = km; r.sec0 = sec; r.elev0 = elev; km += r.km; sec += r.sec; elev += r.elev; if (!best || r.km > best.km) best = r; });
    var FULL = n0(km * u.d), mixed = runs.some(function (r) { return !r.ride && (!r.sport || r.sport === 'Run'); }); // 러닝이 섞여 있을 때만 다른 종목을 어두운 공으로
    function label(r) { return MON[r.m] + ' ' + r.day + ', ' + (r.km * u.d).toFixed(1) + ' ' + u.dl; }

    /* ---------- BURST: 코스가 불꽃으로 터짐 ---------- */
    var sky = null;
    // 불꽃 색: [끝, 살]. 두 색이 섞인 불꽃도 있음. 화이트 배경에서는 묻히지 않게 진한 색으로
    var FIRE = [['#FF3B3B', '#FFC247'], ['#FFC93C', '#FFC93C'], ['#3FE08A', '#D9FFE8'], ['#4C8DFF', '#9CC2FF'], ['#C26BFF', '#FF7AC6'], ['#FF5FA8', '#FFD1E6'], ['#35E3EA', '#4C8DFF'], ['#FFFFFF', '#FFC247'], ['#FF7A1A', '#FFD65C'], ['#B8F23C', '#3FE08A']];
    var FIRE_W = [['#E3122B', '#F59A00'], ['#F2A100', '#F2A100'], ['#00A85A', '#6CCB3F'], ['#1557F0', '#5B9BFF'], ['#8A2BE2', '#E84BA6'], ['#EC2F86', '#FF8FC0'], ['#00A9BD', '#1557F0'], ['#111111', '#F2A100'], ['#F26200', '#F2A100'], ['#6FAE00', '#00A85A']];
    function shells(c, t, V, FG, BG, light, only) { // only: 0 불꽃들 | 1 마지막 가장 긴 코스
      if (!sky) {
        var px = 270, py = 250;
        sky = runs.map(function (r, j) {
          var size = 100 + 130 * Math.sqrt(cl((r.km - 3) / (r.ride ? 120 : 34))), x, y, n = 0;
          do { x = 70 + 400 * rnd(j * 3.1 + n); y = 120 + 330 * rnd(j * 5.7 + n + 0.5); n++; } while (n < 8 && Math.hypot(x - px, y - py) < 190);
          px = x; py = y; return { r: r, x: x, y: y, s: size, at: r.at + 0.1, P: thin(r.p || RING, Math.round(34 + size / 5)), f: Math.floor(rnd(j * 2.7 + 0.9) * FIRE.length) };
        });
        var end = START + DRAW, pick = sky.slice().sort(function (a, b) { return b.r.km - a.r.km; }).slice(1, 23); // 피날레: 가장 멀리 간 스물두 번이 한꺼번에
        pick.forEach(function (b, j) { var a = j / 22 * TAU + 0.2, R = 1 - 0.3 * (j % 2); sky.push({ r: b.r, x: 270 + 225 * R * Math.cos(a), y: 300 + 225 * R * Math.sin(a), s: b.s * 0.85, at: end + 0.05 + 1.0 * j / 22, P: b.P, f: j }); });
        for (var z = 0; z < 9; z++) { var bb = pick[z] || sky[0], sd = z % 2; sky.push({ r: bb.r, x: sd ? 440 + 60 * rnd(z) : 40 + 60 * rnd(z), y: z % 3 ? 455 + 60 * rnd(z + 0.5) : 90 + 40 * rnd(z + 0.5), s: 90, at: end + 1.9 + z * 0.22, P: bb.P, f: z * 3 }); }
        for (z = 0; z < 13; z++) { bb = pick[z % Math.max(1, pick.length)] || sky[0]; sky.push({ r: bb.r, x: 50 + 440 * ((z * 0.618 + 0.1) % 1), y: z % 2 ? 505 + 24 * rnd(z + 0.1) : 88 + 22 * rnd(z + 0.3), s: 74, at: end + 3.9 + z * 0.24, P: bb.P, f: z * 3 + 1 }); } // 문구 위아래에서 계속 터지는 작은 불꽃
        for (var y = 1; y < sky.length; y++) if (sky[y].f % FIRE.length === sky[y - 1].f % FIRE.length) sky[y].f += 3; // 같은 색이 연달아 터지지 않게
        sky.push({ r: best, x: 270, y: 306, s: 440, at: end + 1.15, P: thin(best.p || RING, 150), hero: true });
      }
      c.save(); c.beginPath(); c.rect(V.x, V.y, V.w, V.h); c.clip(); c.lineCap = c.lineJoin = 'round';
      var UP = 0.62;
      sky.forEach(function (o, j) {
        var a = t - o.at, fire = (light ? FIRE_W : FIRE)[(o.f || 0) % FIRE.length], col = o.hero ? OR : fire[0], core = o.hero ? (light ? '#F2A100' : '#FFC247') : fire[1], LIFE = o.hero ? 99 : 1.75; if (a < -UP || a > LIFE || (o.hero ? 1 : 0) !== only) return;
        if (a < 0) { // 솟아오르기
          var x0 = o.x + (270 - o.x) * 0.35, f = function (k) { k = eo(k); return [x0 + (o.x - x0) * k + 3 * Math.sin(k * 9 + j), 575 + (o.y - 575) * k]; }, k = 1 + a / UP, pts = 9;
          for (var s = 0; s < pts; s++) { var A = f(Math.max(0, k - s * 0.028)), B = f(Math.max(0, k - (s + 1) * 0.028)); c.globalAlpha = (1 - s / pts) * 0.8; c.strokeStyle = core; c.lineWidth = (o.hero ? 4 : 2.2) * (1 - s / pts); c.beginPath(); c.moveTo(A[0], A[1]); c.lineTo(B[0], B[1]); c.stroke(); }
          return;
        }
        var grow = eo(a / 0.6), out = o.hero ? 1 : 1 - sm((a - 0.6) / (LIFE - 0.6)), w = o.hero ? 3.6 : 1.5 + o.s / 200, n = o.P.length;
        if (a < 0.3) { c.fillStyle = col; [[0.34, 0.12], [0.16, 0.3], [0.06, 1]].forEach(function (g) { c.globalAlpha = (1 - a / 0.3) * g[1]; c.beginPath(); c.arc(o.x, o.y, o.s * g[0] * (0.4 + a * 2), 0, TAU); c.fill(); }); }
        c.strokeStyle = c.fillStyle = col;
        var tail = o.hero ? 0.55 * (1 - sm((a - 0.5) / 1.2)) + 0.1 : 0.62 * out, near = cl(eo((a - 0.16) / 0.95), 0, 0.93), rays = new Path2D(), tips = new Path2D(), fine = new Path2D();
        o.P.forEach(function (q, i) {
          var g = rnd(i * 1.7 + j), G = (o.hero ? 0 : 1) * (20 + 34 * g) * a * a, X = o.x + q[0] * o.s * grow, Y = o.y + q[1] * o.s * grow + G;
          if (i % (o.hero ? 2 : 1) === 0) { rays.moveTo(o.x + q[0] * o.s * near, o.y + q[1] * o.s * near + G * 0.7); rays.lineTo(X, Y); }
          var d = w * (0.75 + 0.55 * g) * (a > 0.8 && !o.hero ? 0.55 + 0.45 * Math.sin(a * 24 + g * 30) : 1); tips.moveTo(X + d, Y); tips.arc(X, Y, Math.max(0.2, d), 0, TAU);
          var far = 1.12 + 0.55 * g, k = eo(a / 0.8), fx = o.x + q[0] * o.s * far * k, fy = o.y + q[1] * o.s * far * k + (30 + 50 * g) * a * a; if (i % 2) fine.rect(fx, fy, w * 0.6, w * 0.6);
        });
        c.globalAlpha = tail * 0.75; c.lineWidth = w * 0.5; c.strokeStyle = core; c.stroke(rays); c.strokeStyle = col; c.fillStyle = core;
        c.globalAlpha = 0.8 * (o.hero ? 1 - sm((a - 0.8) / 1.4) : out); c.fill(fine); c.fillStyle = col;
        if (o.hero) { // 마지막 코스는 또렷한 선으로 남고, 불티가 계속 떨어짐
          c.beginPath(); o.P.forEach(function (q, i) { var x = o.x + q[0] * o.s * grow, y = o.y + q[1] * o.s * grow; if (i) c.lineTo(x, y); else c.moveTo(x, y); });
          [[16, 0.07], [8, 0.13], [w, 1]].forEach(function (k) { c.globalAlpha = k[1] * sm((a - 0.2) / 0.5); c.lineWidth = k[0]; c.stroke(); });
          for (var h = 0; h < 120; h++) { var life = (a * 0.55 + rnd(h + 0.1)) % 1, q = o.P[Math.floor(rnd(h * 2.3) * n)]; if (a < 0.6) break; c.fillStyle = h % 3 ? core : (light ? FIRE_W : FIRE)[h % FIRE.length][0]; c.globalAlpha = (1 - life) * 0.9 * sm((a - 0.6) / 0.6); c.fillRect(o.x + q[0] * o.s + 16 * (rnd(h + 0.6) - 0.5) * life, o.y + q[1] * o.s + 120 * life * life + 14 * life, 2.2, 2.2); }
        } else { c.globalAlpha = 0.16 * out; c.lineWidth = w * 3.4; c.beginPath(); o.P.forEach(function (q, i) { var x = o.x + q[0] * o.s * grow, y = o.y + q[1] * o.s * grow + 28 * a * a; if (i) c.lineTo(x, y); else c.moveTo(x, y); }); if (grow > 0.7) c.stroke(); c.globalAlpha = cl(out * 1.15); c.fill(tips); }
      });
      c.restore(); c.globalAlpha = 1;
      return t > START + DRAW + 1.6 ? [label(best), OR] : null;
    }

    /* ---------- BURST 마지막 문구: 내년 + KEEP RUNNING ---------- */
    var T2 = START + DRAW + 3.35, msg = null, tmp = null, NEXT = String(+opt.year + 1), LINES = [NEXT, 'KEEP', 'RUNNING'];
    function burst(c, t, V, FG, BG, light) {
      var head = shells(c, t, V, FG, BG, light, 0);
      var fade = 1 - sm((t - T2 + 0.15) / 0.8);
      if (fade >= 1) shells(c, t, V, FG, BG, light, 1);
      else if (fade > 0) { // 가장 긴 코스가 서서히 사라짐
        var cv = c.canvas, m = c.getTransform(); tmp = tmp || document.createElement('canvas'); if (tmp.width !== cv.width || tmp.height !== cv.height) { tmp.width = cv.width; tmp.height = cv.height; }
        var x = tmp.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, tmp.width, tmp.height); x.setTransform(m); shells(x, t, V, FG, BG, light, 1);
        c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = fade; c.drawImage(tmp, 0, 0); c.restore();
      }
      if (t > T2 - 0.7) { c.save(); c.beginPath(); c.rect(V.x, V.y, V.w, V.h); c.clip(); c.lineCap = c.lineJoin = 'round'; letters(c, t - T2, FG, light); c.restore(); c.globalAlpha = 1; }
      return t > T2 ? [NEXT, OR] : head;
    }
    // 글자 테두리를 따라 일정한 간격의 점 (바깥선과 E·P·R 안쪽 선을 따로)
    function outline(im, gap, k) {
      var W = im.width, H = im.height, on = function (x, y) { return x >= 0 && y >= 0 && x < W && y < H && im.data[(y * W + x) * 4 + 3] > 128; }, seen = {}, out = [], D = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
      for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) {
        if (!on(x, y) || on(x - 1, y) || seen[y * W + x]) continue;
        var px = x, py = y, d = 6, path = [], n = 0; // 테두리를 한 바퀴 따라감
        do { path.push([px, py]); seen[py * W + px] = 1; var i = 0, q; for (d = (d + 5) % 8; i < 8; i++, d = (d + 1) % 8) { q = D[d]; if (on(px + q[0], py + q[1])) break; } if (i === 8) break; px += q[0]; py += q[1]; } while ((px !== x || py !== y) && ++n < 20000);
        if (path.length < 40) continue;
        var P = path.map(function (_, i) { var a = 0, b = 0; for (var s = -2; s <= 2; s++) { var o = path[(i + s + path.length) % path.length]; a += o[0]; b += o[1]; } return [a / 5 / k, b / 5 / k]; }); P.push(P[0]);
        var len = 0; for (i = 1; i < P.length; i++) len += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); var m = Math.round(len / gap); out.push(thin(P, m + 1).slice(0, m));
      }
      return out;
    }
    // 글자마다 불꽃 한 발: 가운데서 터진 불티가 글자 테두리를 따라 멈춤 (제이에스 결정: 점 아웃라인)
    function letters(c, t, FG, light) {
      c.font = ex(100); var fw = c.measureText('RUNNING').width; if (!msg || msg.fw !== fw) { // 글꼴이 늦게 도착하면 다시 만듦
        var k = 3, cv = document.createElement('canvas'), x = cv.getContext('2d', { willReadFrequently: true }), y = 0, n = 0; msg = []; msg.fw = fw; cv.width = 540 * k; cv.height = 160 * k; x.scale(k, k);
        var rows = LINES.map(function (w) { x.font = ex(100); var px = Math.min(150, 452 / (x.measureText(w).width / 100)); x.font = ex(px); return { w: w, px: px, cap: x.measureText('E').actualBoundingBoxAscent }; }), all = rows.reduce(function (a, r) { return a + r.cap; }, 0) + 24 * 2; y = 312 - all / 2;
        rows.forEach(function (r, li) {
          x.font = ex(r.px); var X = 270 - x.measureText(r.w).width / 2; y += r.cap;
          r.w.split('').forEach(function (ch, i) {
            x.font = ex(r.px); var w = x.measureText(ch).width, P = []; x.clearRect(0, 0, 540, 160); x.fillStyle = '#000'; x.textAlign = 'left'; x.fillText(ch, 4, 150);
            var im = x.getImageData(0, 0, Math.ceil((w + 8) * k), 160 * k); outline(im, 4.1, k).forEach(function (l) { l.forEach(function (q) { P.push([X + q[0] - 4, y + q[1] - 150]); }); });
            msg.push({ P: P, x: X + w / 2, y: y - r.cap / 2, at: 0.55 * li + 0.13 * i, f: n++ }); X += w;
          }); y += 24;
        });
      }
      msg.forEach(function (m, j) {
        var a = t - m.at, F = (light ? FIRE_W : FIRE)[(m.f * 3 + 1) % FIRE.length], col = F[0]; if (j === 2) col = light ? '#EC2F86' : '#FF5FA8'; if (a < -0.55) return;
        if (a < 0) { var k = eo(1 + a / 0.55); c.strokeStyle = F[1]; for (var s = 0; s < 7; s++) { c.globalAlpha = (1 - s / 7) * 0.8; c.lineWidth = 2.4 * (1 - s / 7); c.beginPath(); c.moveTo(m.x, 575 + (m.y - 575) * Math.max(0, k - s * 0.03)); c.lineTo(m.x, 575 + (m.y - 575) * Math.max(0, k - (s + 1) * 0.03)); c.stroke(); } return; }
        var g = eo(a / 0.55), tail = Math.max(0, 1 - a / 0.8), near = eo((a - 0.12) / 0.7); c.strokeStyle = F[1]; c.fillStyle = col;
        if (a < 0.25) { c.globalAlpha = (1 - a / 0.25) * 0.3; c.beginPath(); c.arc(m.x, m.y, 40 * (0.4 + a * 3), 0, TAU); c.fill(); }
        var ray = new Path2D(), dot = new Path2D(), fl = new Path2D();
        m.P.forEach(function (p, i) {
          var q = rnd(i * 1.3 + j * 7), over = 1 + 0.5 * q * Math.sin(Math.PI * cl(a / 0.55)), X = m.x + (p[0] - m.x) * g * over, Y = m.y + (p[1] - m.y) * g * over;
          if (tail > 0 && i % 3 === 0) { ray.moveTo(m.x + (p[0] - m.x) * near, m.y + (p[1] - m.y) * near); ray.lineTo(X, Y); }
          var z = 1.15 * (1 + 0.28 * Math.sin(t * 7 + q * 40)); dot.moveTo(X + z, Y); dot.arc(X, Y, z, 0, TAU);
          if (i % 9 === 0 && a > 0.4) { var L = (a * 0.6 + q) % 1; fl.rect(X + 10 * (q - 0.5) * L, Y + 70 * L * L + 10 * L, 1.8 * (1 - L), 1.8 * (1 - L)); }
        });
        if (tail > 0) { c.globalAlpha = 0.45 * tail; c.lineWidth = 1; c.stroke(ray); }
        c.globalAlpha = 0.8; c.fill(fl); c.globalAlpha = 1; c.fill(dot);
      });
    }

    /* ---------- DROP: 기록 하나가 공 하나, 숫자 위로 쏟아짐 ---------- */
    var fit = MO ? window.RMW_ROUTES.monthFit(opt.month, FULL, u.dl) : null, FLOOR = MO ? fit.mart + 4 : 556, FPS = 60; // 월말정산은 달 이름이 바닥이 되어 공이 그 위에 쌓임
    function newSim(V) {
      var W = V.w, L = V.x, k = 1, aim = W * (FLOOR - V.y) * (MO ? (V.y < -50 ? 0.7 : 0.58) : 0.85), first = {};
      if (!MO) runs.forEach(function (r) { if (r !== best && first[r.m] == null) first[r.m] = r.i; }); // 그 달의 첫 공에는 월 이름
      function size(r) { var R = cl(k, 6, W * 0.17); return r === best ? cl(R * 3.6, 100, MO ? 112 : 124) : r !== best && first[r.m] === r.i ? Math.max(23, R * 1.35) : R * (0.95 + 0.1 * rnd(r.i + 0.17)); } // 모두 같은 크기(기둥처럼 쌓이지 않게 ±5%만 흔듦), 월 이름 공만 조금 크게, 마지막에 떨어지는 가장 긴 기록은 아주 크게
      for (var q = 0; q < 14; q++) { var A = 0; runs.forEach(function (r) { A += Math.PI * Math.pow(size(r), 2); }); k *= Math.sqrt(aim / A); } // 기록 수에 맞춰 화면을 꽉 채우는 크기
      var B = runs.map(function (r, j) { return { r: r, R: size(r), tag: r !== best && first[r.m] === r.i, at: r === best ? START + DRAW + 0.1 : r.at, x: 0, y: 0, vx: 0, vy: 0, a: rnd(j) * TAU, on: false }; });
      return { top: V.y, V: V.x + ',' + V.w, B: B, L: L, W: W, f: [], q: [], hit: -1, hitF: 1e9 };
    }
    function top0(S) { return S.top; }
    function step(S, n) { // 1/60초 한 번. 항상 같은 순서로 계산해서 미리보기와 저장 영상이 똑같음
      var B = S.B, t = n / FPS, many = B.length > 320, sub = many ? 3 : 4, passes = many ? 2 : 3, h = 1 / FPS / sub, G = 1500, max = 0, on = [], i;
      B.forEach(function (b, j) { if (!b.on && t >= b.at) { b.on = true; b.x = b.r.i === best.i ? S.L + S.W * 0.5 : S.L + b.R + (S.W - 2 * b.R) * (0.07 + 0.86 * ((j * 0.618034 + 0.22 * rnd(j)) % 1)); b.y = top0(S) - b.R - 30 - 60 * rnd(j + 0.4); b.vy = b.r.i === best.i ? 900 : 260; b.vx = 160 * (rnd(j + 0.8) - 0.5); } if (b.on) on.push(b); });
      var rs = on.map(function (b) { return b.R; }).sort(function (a, b) { return a - b; }); max = rs.length ? rs[Math.floor((rs.length - 1) * 0.85)] : 1; on.forEach(function (b) { b.big = b.R > max; }); // 유난히 큰 공 15%는 모두와 비교하고, 나머지는 가까운 것끼리만
      // 월말 결산: 부딪히면 튕기고(되튐), 살짝 눌렸다 펴짐. 아주 느린 부딪힘은 무시해서 쌓인 뒤에는 가만히 있음
      var first = false, E = 0.52, hits = [];
      function press(b, v) { if (v > 140) b.sv = Math.min(5.5, (b.sv || 0) + v * 0.0042); }
      function bounce(b, o, dx, dy, kb) { var v = (b.pvx - o.pvx) * dx + (b.pvy - o.pvy) * dy; if (v < 90) return; hits.push([b, o, dx, dy, kb, v]); press(b, v * kb); press(o, v * (1 - kb)); }
      function hit(b, o) {
        var dx = o.x - b.x, dy = o.y - b.y, rr = b.R + o.R, d2 = dx * dx + dy * dy; if (d2 >= rr * rr) return;
        var d = Math.sqrt(d2) || 0.01, mb = b.R * b.R * (b.r.i === best.i ? 3.5 : 1), mm = o.R * o.R * (o.r.i === best.i ? 3.5 : 1), pen = (rr - d) * 0.85, kb = mm / (mb + mm); dx /= d; dy /= d; b.x -= dx * pen * kb; b.y -= dy * pen * kb; o.x += dx * pen * (1 - kb); o.y += dy * pen * (1 - kb);
        if (MO && first) bounce(b, o, dx, dy, kb);
        if (S.hit < 0 && (b.r.i === best.i || o.r.i === best.i)) S.hit = n;
      }
      for (var s = 0; s < sub; s++) {
        on.forEach(function (b) { b.vy += G * h; b.pvx = b.vx; b.pvy = b.vy; b.up = 0; b.ox = b.x; b.oy = b.y; b.x += b.vx * h; b.y += b.vy * h; });
        var cs = max * 2 + 1, GW = Math.ceil(S.W / cs) + 4, grid = [], top = 1e9; on.forEach(function (b) { top = Math.min(top, b.y); }); var gx0 = Math.floor(S.L / cs) - 1, gy0 = Math.floor(top / cs) - 1;
        on.forEach(function (b, id) { var key = (Math.floor(b.y / cs) - gy0) * GW + cl(Math.floor(b.x / cs) - gx0, 1, GW - 2); b.key = key; if (!b.big) (grid[key] = grid[key] || []).push(id); });
        for (var pass = 0; pass < passes; pass++) { first = pass === 0;
          for (i = 0; i < on.length; i++) {
            var b = on[i];
            if (b.big) { for (var y = 0; y < on.length; y++) if (y !== i && (!on[y].big || y > i)) hit(b, on[y]); }
            else for (var ax = -1; ax < 2; ax++) for (var ay = -1; ay < 2; ay++) { var g = grid[b.key + ax + ay * GW]; if (g) for (var z = 0; z < g.length; z++) if (g[z] > i) hit(b, on[g[z]]); }
            if (b.x < S.L + b.R) b.x = S.L + b.R; if (b.x > S.L + S.W - b.R) b.x = S.L + S.W - b.R; if (b.y > FLOOR - b.R) { b.y = FLOOR - b.R; if (MO && first && b.pvy > 90) { b.up = b.pvy * E; press(b, b.pvy); } if (S.hit < 0 && b.r.i === best.i) S.hit = n; }
          }
        }
        on.forEach(function (b) { b.vx = (b.x - b.ox) / h * 0.9985; b.vy = (b.y - b.oy) / h * 0.9985; if (b.up) b.vy = -b.up; var v = Math.hypot(b.vx, b.vy); if (v > 1500) { b.vx *= 1500 / v; b.vy *= 1500 / v; } if (v < 9) { b.vx *= 0.8; b.vy *= 0.8; } b.a += (b.x - b.ox) / b.R; });
        hits.forEach(function (q) { var b = q[0], o = q[1], vr = (b.vx - o.vx) * q[2] + (b.vy - o.vy) * q[3], j = vr + E * q[5]; if (j <= 0) return; b.vx -= q[2] * j * q[4]; b.vy -= q[3] * j * q[4]; o.vx += q[2] * j * (1 - q[4]); o.vy += q[3] * j * (1 - q[4]); }); hits.length = 0; // 되튐: 부딪히기 전 속도의 절반쯤으로 서로 멀어짐
      }
      if (S.hit === n && S.hitF > n) { S.hitF = n; on.forEach(function (b, j) { if (b.r.i === best.i) { b.vy = 420; return; } var q = 1 - cl(Math.abs(b.x - (S.L + S.W / 2)) / S.W); b.vy -= 260 + 900 * q * (0.35 + rnd(j + 0.33)); b.vx += (b.x - S.L - S.W / 2) * 1.1 * rnd(j + 0.6); }); }
      if (MO) { var sq = new Float32Array(B.length); B.forEach(function (b, j) { for (var k = 0; k < 4; k++) { b.sv = (b.sv || 0) + (-900 * (b.sq || 0) - 13 * (b.sv || 0)) / 240; b.sq = (b.sq || 0) + b.sv / 240; } sq[j] = b.sq; }); S.q[n] = sq; } var out = new Float32Array(B.length * 3); B.forEach(function (b, j) { out[j * 3] = b.on ? b.x : NaN; out[j * 3 + 1] = b.y; out[j * 3 + 2] = b.a; }); S.f[n] = out;
    }
    function simFor(V) {
      var id = (MO ? 'mo' + opt.month : 'month') + V.y + ',' + V.w + '|' + N + '|' + km + '|' + sec; // 썸네일·미리보기·저장이 같은 계산을 나눠 씀
      if (!SIMS[id]) { var ks = Object.keys(SIMS); if (ks.length > 2) delete SIMS[ks[0]]; SIMS[id] = newSim(V); }
      return SIMS[id];
    }
    // 완성 장면을 그리기 전에 계산을 조금씩 나눠 해서 화면이 멈추지 않게 함 (썸네일용)
    function ready(V, style, go) {
      if (style !== 'drop') return go();
      var S = simFor(tallV(V)), end = Math.round(TOTAL * FPS);
      (function some() { var a = performance.now(); while (S.f.length <= end && performance.now() - a < 12) step(S, S.f.length); if (S.f.length <= end) setTimeout(some, 12); else go(); })();
    }
    // 달마다 다른 색. 오렌지·빨강은 마지막에 떨어지는 가장 긴 기록을 위해 비워 둠
    var MONTH = ['#1557F0', '#4C8DFF', '#35D6E3', '#14B39A', '#1FBF6B', '#A8DB2F', '#FFD02E', '#FFB3D6', '#FF7AC6', '#E23FA8', '#A64DFF', '#6A3DF0'];
    function dark(h) { return parseInt(h.substr(1, 2), 16) * 0.3 + parseInt(h.substr(3, 2), 16) * 0.59 + parseInt(h.substr(5, 2), 16) * 0.11 < 140; }
    // 3D 공에 입힐 그림: 월 이름 | 마지막 큰 공(날짜 · 코스 · 거리) | 거리(코스 없음) | 코스(한 달은 날짜도)
    function face(x, R, b, hero, ink) {
      x.lineJoin = x.lineCap = 'round'; x.strokeStyle = ink; var r = b.r;
      function path(P, k, dy) { x.beginPath(); P.forEach(function (q, i) { var X = q[0] * R * k, Y = q[1] * R * k + dy; if (i) x.lineTo(X, Y); else x.moveTo(X, Y); }); x.stroke(); }
      function wide(s, max, w) { x.font = ex(100); return Math.min(max, w / (x.measureText(s).width / 100)); }
      if (b.tag) { var f = wide(MON[r.m], R, R * 1.5); text(x, MON[r.m], 0, f * 0.36, ex(f), ink, 'center'); return; }
      if (hero) { var s = (r.km * u.d).toFixed(1), y = R * (r.p ? 0.52 : 0.16), z = wide(s, R * (r.p ? 0.32 : 0.5), R * (r.p ? 1.2 : 1.5)); text(x, MON[r.m] + ' ' + r.day + ', ' + opt.year, 0, -R * 0.6, mo(R * 0.115), ink, 'center'); text(x, s, 0, y, ex(z), ink, 'center'); text(x, u.dl, 0, y + R * (r.p ? 0.2 : 0.27), ex(R * (r.p ? 0.145 : 0.19)), ink, 'center'); if (r.p) { x.lineWidth = R * 0.05; path(thin(r.p, 160), 0.88, -R * 0.14); } return; }
      if (!r.p) { var g = (r.km * u.d).toFixed(1), e = wide(g, R * 0.5, R * 1.2); text(x, g, 0, e * 0.36, ex(e), ink, 'center'); return; }
      var day = MO && b.R > 30; if (day) text(x, String(r.day), 0, R * 0.74, mo(R * 0.26), ink, 'center'); x.lineWidth = Math.max(R / 13, R * 1.1 / b.R); path(thin(r.p, 120), day ? 1.08 : 1.3, day ? -R * 0.13 : 0);
    }
    function drop(c, t, V, FG, BG, light) {
      var sim = simFor(V);
      var n = Math.round(t * FPS); while (sim.f.length <= n) step(sim, sim.f.length);
      var F = sim.f[n], shake = n >= sim.hitF ? 9 * Math.exp(-(n - sim.hitF) / 9) * Math.sin((n - sim.hitF) * 1.7) : 0, DK = light ? '#D2D2D2' : BG === TONES.black ? '#3F3F3F' : '#747474';
      c.save(); c.beginPath(); c.rect(V.x, V.y, V.w, V.h); c.clip(); c.translate(0, shake); c.lineJoin = c.lineCap = 'round';
      // 3D 공 (ball3d.js). WebGL2가 없는 기기에서는 아래의 평면 공으로
      var L3 = sim.L3 || (sim.L3 = sim.B.map(function (b, j) { var hero = b.r.i === best.i, h = hero ? OR : MONTH[MO ? (b.r.i * 5 + opt.month) % 12 : b.r.m]; return { id: j, hero: hero, b: b, word: b.tag || hero || !b.r.p || (MO && b.R > 30), dir: (rnd(j + 0.7) > 0.5 ? 1 : -1) * 7.5, R: b.R - 0.4, col: [1, 3, 5].map(function (i) { return parseInt(h.substr(i, 2), 16) / 255; }), decal: function (x, R) { face(x, R, b, hero, hero || dark(h) ? '#FFFFFF' : '#111111'); } }; })), on3 = [];
      L3.forEach(function (o, j) { var x = F[j * 3], a = F[j * 3 + 2]; if (x !== x) return; o.x = x; o.y = F[j * 3 + 1]; o.ang = o.word ? (o.hero ? 0.2 : 0.42) * Math.sin(a) : a; o.tilt = o.dir * Math.exp(-Math.max(0, t - o.b.at) * (o.hero ? 2.6 : 1.9)); o.sq = MO && sim.q[n] ? cl(sim.q[n][j], -0.13, 0.16) : 0; on3.push(o); }); // 떨어질 때 앞으로 구르다가 코스가 정면을 보며 멈춤
      c.font = ex(100); var fw = Math.round(c.measureText('RUNNING').width); // 글꼴이 늦게 도착하면 공 그림을 다시 만듦
      if (!(window.RMW_BALL3D && window.RMW_BALL3D.draw(c, { x: V.x, y: V.y, w: V.w, h: V.h }, L3, on3, { tone: light ? 'white' : BG === TONES.black ? 'black' : 'gray', floor: FLOOR, key: [N, km, sec, opt.month, opt.year, u.dl, fw, V.w].join() }))) sim.B.forEach(function (b, j) {
        var x = F[j * 3]; if (x !== x) return; var y = F[j * 3 + 1], hero = b.r.i === best.i; // 트레일·하이킹·자전거는 어두운 공
        c.save(); c.translate(x, y); if (MO && sim.q[n]) { var sq = cl(sim.q[n][j], -0.13, 0.16); c.translate(0, b.R); c.scale(1 + sq * 0.8, 1 - sq); c.translate(0, -b.R); } var tint = MONTH[MO ? (b.r.i * 5 + opt.month) % 12 : b.r.m], line = hero || dark(tint) ? '#FFFFFF' : '#111111'; c.fillStyle = hero ? OR : tint; c.beginPath(); c.arc(0, 0, b.R - 0.7, 0, TAU); c.fill();
        c.rotate(F[j * 3 + 2]); if (b.tag) { c.rotate(-F[j * 3 + 2] + 0.42 * Math.sin(F[j * 3 + 2])); c.font = ex(100); var f = b.R * 1.62 / (c.measureText(MON[b.r.m]).width / 100); text(c, MON[b.r.m], 0, f * 0.36, ex(f), line, 'center'); c.restore(); return; }
        if (hero) { // 마지막 큰 공: 날짜 · 코스 · 거리 · KM. 경로가 없으면 거리를 크게
          c.rotate(-F[j * 3 + 2] + 0.2 * Math.sin(F[j * 3 + 2])); var R = b.R, hp = b.r.p, hk = (b.r.km * u.d).toFixed(1), base = R * (hp ? 0.52 : 0.16); c.font = ex(100); var hf = Math.min(R * (hp ? 0.32 : 0.5), R * (hp ? 1.2 : 1.5) / (c.measureText(hk).width / 100));
          text(c, MON[b.r.m] + ' ' + b.r.day + ', ' + opt.year, 0, -R * 0.62, mo(R * 0.12), line, 'center'); text(c, hk, 0, base, ex(hf), line, 'center'); text(c, u.dl, 0, base + R * (hp ? 0.2 : 0.27), ex(R * (hp ? 0.145 : 0.19)), line, 'center');
          if (hp) { c.beginPath(); (b.q || (b.q = thin(hp, 120))).forEach(function (q, i) { var X = q[0] * R * 0.88, Y = q[1] * R * 0.88 - R * 0.14; if (i) c.lineTo(X, Y); else c.moveTo(X, Y); }); c.strokeStyle = line; c.lineWidth = R * 0.055; c.stroke(); } c.restore(); return;
        }
        if (!b.r.p) { // 경로가 없는 기록(가민)은 그날 거리를 작게
          c.rotate(-F[j * 3 + 2] + 0.42 * Math.sin(F[j * 3 + 2])); var kn = (b.r.km * u.d).toFixed(1); c.font = ex(100); var fk = Math.min(b.R * 0.5, b.R * 1.25 / (c.measureText(kn).width / 100)); text(c, kn, 0, fk * 0.36, ex(fk), line, 'center'); c.restore(); return;
        }
        c.strokeStyle = line; c.lineWidth = cl(b.R / 13, 0.9, 3.6);
        var P = b.q || (b.q = thin(b.r.p, Math.round(cl(b.R * 2.2, 24, 120))));
        var ds = 1.42, dy = 0; if (MO && b.R > 30) { c.rotate(-F[j * 3 + 2] + 0.42 * Math.sin(F[j * 3 + 2])); ds = 1.12; dy = -b.R * 0.13; text(c, String(b.r.day), 0, b.R * 0.76, mo(b.R * 0.27), line, 'center'); } // 한 달은 공이 커서 날짜도 넣음
        c.beginPath(); P.forEach(function (q, i) { var X = q[0] * b.R * ds, Y = q[1] * b.R * ds + dy; if (i) c.lineTo(X, Y); else c.moveTo(X, Y); }); c.stroke(); c.restore();
      });
      c.restore();
      // 숫자는 공이 떨어진 만큼. 가장 긴 기록은 부딪히는 순간 더해짐
      var K = 0, Sx = 0, E = 0, I = 0; runs.forEach(function (r) { var q = r === best ? (n >= sim.hitF ? cl((n - sim.hitF) / 26) : 0) : cl((t - r.at - 0.3) / 0.25); K += r.km * q; Sx += r.sec * q; E += r.elev * q; if (q > 0) I++; });
      return { n: [K, I, Sx, E], full: n > sim.hitF + 26 ? (n - sim.hitF - 26) / FPS : 0, head: n >= sim.hitF ? [label(best), OR] : null, dy: shake };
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
      var t = p * (style === 'burst' ? BURST : TOTAL), FG = light ? '#111111' : '#FFFFFF', BG = TONES[tone]; c.globalAlpha = 1; c.fillStyle = BG; c.fillRect(V.x, V.y, V.w, V.h);
      var i = 0; while (i < N && runs[i].at <= t) i++;
      var r = runs[Math.max(0, i - 1)], f = i ? cl((t - r.at) / ((i < N ? runs[i].at : r.at + 0.35) - r.at)) : 0, v = i ? [r.km0 + r.km * f, i, r.sec0 + r.sec * f, r.elev0 + r.elev * f] : [0, 0, 0, 0];
      var full = cl(t - runs[N - 1].at - 0.4, 0, 9), head = [i ? MON[r.m] + (MO ? ' ' + r.day : '') : '', FG], hide = 0, kmA = null, dy = 0, o;
      if (style !== 'burst' && !MO) bigYear(c, V, FG);
      if (style !== 'burst' && V.y > -50) text(c, head[0], 508, 45, mo(17), head[1], 'right'); // DROP의 글자는 모두 공 뒤에 깔림
      if (style === 'burst') { o = burst(c, t, V, FG, BG, light); if (o) head = o; }
      else { o = drop(c, t, V, FG, BG, light); if (o.n) { v = o.n; full = o.full; } if (o.head) head = o.head; hide = o.hide || 0; kmA = o.km; dy = o.dy || 0; }
      if (MO) window.RMW_ROUTES.monthName(c, opt.month, FG, dy * 0.6, fit);
      c.globalAlpha = 1; if (style === 'burst') { text(c, String(opt.year), 32, 45, mo(17), FG); text(c, head[0], 508, 45, mo(17), head[1], 'right'); }
      var KM = MO ? fit.kr : 0.27, nf = MO ? fit.nf : ex; c.font = nf(100); var px = MO ? fit.npx : Math.min(118, 476 / ((c.measureText(FULL).width + c.measureText(u.dl).width * KM) / 100 + 0.09)), s = n0(v[0] * u.d);
      if (hide < 1) { c.globalAlpha = 1 - hide; text(c, s, 30, 652 + dy * 0.6, nf(px), FG); }
      if (MO) { c.font = nf(px); c.textAlign = 'left'; if (30 + c.measureText(FULL).width + px * 0.09 + c.measureText(u.dl).width * KM < 440) text(c, String(opt.year), 508, 652, mo(17), FG, 'right'); } // 위쪽은 공이 덮으니 연도는 숫자 줄 오른쪽에
      if (kmA != null) { c.globalAlpha = kmA; text(c, u.dl, 508, 646, nf(px * 0.4), FG, 'right'); }
      else { var ka = sm(full / 0.7); if (ka > 0) { c.font = nf(px); var kx = 30 + c.measureText(s).width + px * 0.09; c.globalAlpha = ka; text(c, u.dl, kx, 652 + dy * 0.6, nf(px * KM), FG); } }
      c.globalAlpha = 1; window.RMW_ROUTES.foot(c, [v[1] + ' ' + opt.noun.toUpperCase(), n0(v[2] / 3600) + ' HOURS', '+' + n0(v[3] * u.e) + ' ' + u.el], FG);
    }
    return { count: N, draw: draw, ready: ready, ms: TOTAL * 1000 };
  };
  window.RMW_PLAY.MS = TOTAL * 1000; window.RMW_PLAY.LEN = { burst: BURST * 1000 }; // 템플릿마다 다른 길이
})();
