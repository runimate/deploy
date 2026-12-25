/* 런말정산 — DROP·BURST (PACK·THREAD는 시안 단계라 화면에는 아직 없음). routes.js와 같은 규격
   var R = RMW_PLAY(기록들, { u, noun, lastMonth, year }); R.draw(c, p, V, style, light)
   style: 'burst' 불꽃놀이 | 'drop' 쏟아지는 공 | 'pack' 올해의 나 전원 동시 출발 | 'thread' 코스로 쓰는 총거리
   기록: { d, t, km, sec, elev, sport, ride, p:[[x,y]..] 지름 1짜리 코스 모양 또는 null }  경로가 없는 기록(가민)도 모두 그려짐 */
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
  function mix(a, b, k) { return 'rgb(' + [1, 3, 5].map(function (i) { var x = parseInt(a.substr(i, 2), 16), y = parseInt(b.substr(i, 2), 16); return Math.round(x + (y - x) * k); }).join() + ')'; }
  var RING = []; for (var q0 = 0; q0 <= 40; q0++) RING.push([Math.cos(q0 / 40 * TAU) / 2, Math.sin(q0 / 40 * TAU) / 2]);
  function thin(p, n) { // 코스를 일정한 간격의 점 n개로
    var L = [0], i, o = []; for (i = 1; i < p.length; i++) L.push(L[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
    var all = L[L.length - 1], j = 1;
    for (i = 0; i < n; i++) { var g = all * i / (n - 1); while (j < p.length - 1 && L[j] < g) j++; var u = cl((g - L[j - 1]) / (L[j] - L[j - 1] || 1)); o.push([p[j - 1][0] + (p[j][0] - p[j - 1][0]) * u, p[j - 1][1] + (p[j][1] - p[j - 1][1]) * u]); }
    return o;
  }

  var SIMS = {};
  window.RMW_PLAY = function (recs, opt) {
    var u = opt.u, runs = recs.map(function (r) { return { m: +r.d.slice(5, 7) - 1, day: +r.d.slice(8, 10), k: r.d + (r.t || ''), km: r.km, sec: Math.max(60, r.sec), elev: r.elev || 0, sport: r.sport, ride: !!r.ride, p: r.p || null }; })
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
    function burst(c, t, V, FG, BG, light) {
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
        for (var y = 1; y < sky.length; y++) if (sky[y].f % FIRE.length === sky[y - 1].f % FIRE.length) sky[y].f += 3; // 같은 색이 연달아 터지지 않게
        sky.push({ r: best, x: 270, y: 306, s: 440, at: end + 1.15, P: thin(best.p || RING, 150), hero: true });
      }
      c.save(); c.beginPath(); c.rect(V.x, V.y, V.w, V.h); c.clip(); c.lineCap = c.lineJoin = 'round';
      var UP = 0.62;
      sky.forEach(function (o, j) {
        var a = t - o.at, fire = (light ? FIRE_W : FIRE)[(o.f || 0) % FIRE.length], col = o.hero ? OR : fire[0], core = o.hero ? (light ? '#F2A100' : '#FFC247') : fire[1], LIFE = o.hero ? 99 : 1.75; if (a < -UP || a > LIFE) return;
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

    /* ---------- DROP: 기록 하나가 공 하나, 숫자 위로 쏟아짐 ---------- */
    var FLOOR = 556, FPS = 60;
    function newSim(V) {
      var W = V.w, sum = 0, pw = 1.15, L = V.x, k;
      runs.forEach(function (r) { sum += Math.PI * Math.pow(r.ride ? r.km / 3 : r.km, pw); });
      k = Math.sqrt(W * (FLOOR - 70) * 0.53 / sum);
      var B = runs.map(function (r, j) { return { r: r, R: r === best ? cl(k * Math.pow(r.ride ? r.km / 3 : r.km, pw / 2) * 1.7, 34, 84) : cl(k * Math.pow(r.ride ? r.km / 3 : r.km, pw / 2), 5, 62), at: r === best ? START + DRAW + 0.1 : r.at, x: 0, y: 0, vx: 0, vy: 0, a: rnd(j) * TAU, on: false }; });
      return { V: V.x + ',' + V.w, B: B, L: L, W: W, f: [], hit: -1, hitF: 1e9 };
    }
    function step(S, n) { // 1/60초 한 번. 항상 같은 순서로 계산해서 미리보기와 저장 영상이 똑같음
      var B = S.B, t = n / FPS, many = B.length > 320, sub = many ? 3 : 4, passes = many ? 2 : 3, h = 1 / FPS / sub, G = 1500, max = 0, on = [], i;
      B.forEach(function (b, j) { if (!b.on && t >= b.at) { b.on = true; b.x = b.r.i === best.i ? S.L + S.W * 0.5 : S.L + b.R + (S.W - 2 * b.R) * (0.5 + 0.5 * Math.sin(t * 1.9 + rnd(j) * 1.6)); b.y = -b.R - 30 - 60 * rnd(j + 0.4); b.vy = b.r.i === best.i ? 900 : 260; b.vx = 160 * (rnd(j + 0.8) - 0.5); } if (b.on) { on.push(b); max = Math.max(max, b.R); } });
      for (var s = 0; s < sub; s++) {
        on.forEach(function (b) { b.vy += G * h; b.ox = b.x; b.oy = b.y; b.x += b.vx * h; b.y += b.vy * h; });
        var cs = max * 2 + 1, GW = Math.ceil(S.W / cs) + 4, grid = [], top = 1e9; on.forEach(function (b) { top = Math.min(top, b.y); }); var gx0 = Math.floor(S.L / cs) - 1, gy0 = Math.floor(top / cs) - 1;
        on.forEach(function (b, id) { var key = (Math.floor(b.y / cs) - gy0) * GW + cl(Math.floor(b.x / cs) - gx0, 1, GW - 2); b.key = key; (grid[key] = grid[key] || []).push(id); });
        for (var pass = 0; pass < passes; pass++) {
          for (i = 0; i < on.length; i++) {
            var b = on[i];
            for (var ax = -1; ax < 2; ax++) for (var ay = -1; ay < 2; ay++) { var g = grid[b.key + ax + ay * GW]; if (g) for (var z = 0; z < g.length; z++) { if (g[z] <= i) continue; var o = on[g[z]], dx = o.x - b.x, dy = o.y - b.y, rr = b.R + o.R, d2 = dx * dx + dy * dy; if (d2 >= rr * rr) continue;
              var d = Math.sqrt(d2) || 0.01, mb = b.R * b.R, mm = o.R * o.R, pen = (rr - d) * 0.85, kb = mm / (mb + mm); dx /= d; dy /= d; b.x -= dx * pen * kb; b.y -= dy * pen * kb; o.x += dx * pen * (1 - kb); o.y += dy * pen * (1 - kb);
              if (S.hit < 0 && (b.r.i === best.i || o.r.i === best.i)) S.hit = n; } }
            if (b.x < S.L + b.R) b.x = S.L + b.R; if (b.x > S.L + S.W - b.R) b.x = S.L + S.W - b.R; if (b.y > FLOOR - b.R) { b.y = FLOOR - b.R; if (S.hit < 0 && b.r.i === best.i) S.hit = n; }
          }
        }
        on.forEach(function (b) { b.vx = (b.x - b.ox) / h * 0.9985; b.vy = (b.y - b.oy) / h * 0.9985; var v = Math.hypot(b.vx, b.vy); if (v > 1500) { b.vx *= 1500 / v; b.vy *= 1500 / v; } if (v < 9) { b.vx *= 0.8; b.vy *= 0.8; } b.a += (b.x - b.ox) / b.R; });
      }
      if (S.hit === n && S.hitF > n) { S.hitF = n; on.forEach(function (b, j) { if (b.r.i === best.i) { b.vy *= 0.35; return; } var q = 1 - cl(Math.abs(b.x - (S.L + S.W / 2)) / S.W); b.vy -= 260 + 900 * q * (0.35 + rnd(j + 0.33)); b.vx += (b.x - S.L - S.W / 2) * 1.1 * rnd(j + 0.6); }); }
      var out = new Float32Array(B.length * 3); B.forEach(function (b, j) { out[j * 3] = b.on ? b.x : NaN; out[j * 3 + 1] = b.y; out[j * 3 + 2] = b.a; }); S.f[n] = out;
    }
    function simFor(V) {
      var id = V.x + ',' + V.w + '|' + N + '|' + km + '|' + sec; // 썸네일·미리보기·저장이 같은 계산을 나눠 씀
      if (!SIMS[id]) { var ks = Object.keys(SIMS); if (ks.length > 2) delete SIMS[ks[0]]; SIMS[id] = newSim(V); }
      return SIMS[id];
    }
    // 완성 장면을 그리기 전에 계산을 조금씩 나눠 해서 화면이 멈추지 않게 함 (썸네일용)
    function ready(V, style, go) {
      if (style !== 'drop') return go();
      var S = simFor(tallV(V)), end = Math.round(TOTAL * FPS);
      (function some() { var a = performance.now(); while (S.f.length <= end && performance.now() - a < 12) step(S, S.f.length); if (S.f.length <= end) setTimeout(some, 12); else go(); })();
    }
    function drop(c, t, V, FG, BG, light) {
      var sim = simFor(V);
      var n = Math.round(t * FPS); while (sim.f.length <= n) step(sim, sim.f.length);
      var F = sim.f[n], shake = n >= sim.hitF ? 9 * Math.exp(-(n - sim.hitF) / 9) * Math.sin((n - sim.hitF) * 1.7) : 0, DK = light ? '#D2D2D2' : BG === TONES.black ? '#3F3F3F' : '#747474';
      c.save(); c.beginPath(); c.rect(V.x, V.y, V.w, V.h); c.clip(); c.translate(0, shake); c.lineJoin = c.lineCap = 'round';
      sim.B.forEach(function (b, j) {
        var x = F[j * 3]; if (x !== x) return; var y = F[j * 3 + 1], hero = b.r.i === best.i, off = mixed && (b.r.ride || (b.r.sport && b.r.sport !== 'Run')); // 트레일·하이킹·자전거는 어두운 공
        c.save(); c.translate(x, y); c.fillStyle = hero ? OR : off ? DK : FG; c.beginPath(); c.arc(0, 0, b.R - 0.7, 0, TAU); c.fill();
        c.rotate(F[j * 3 + 2]); c.strokeStyle = hero ? (light ? '#111111' : '#FFFFFF') : off ? FG : BG; c.lineWidth = cl(b.R / 13, 0.9, 3.6);
        var P = b.q || (b.q = b.r.p ? thin(b.r.p, Math.round(cl(b.R * 2.2, 24, 120))) : null);
        c.beginPath(); if (P) P.forEach(function (q, i) { var X = q[0] * b.R * 1.42, Y = q[1] * b.R * 1.42; if (i) c.lineTo(X, Y); else c.moveTo(X, Y); }); else { c.moveTo(0, 0); c.lineTo(0, -b.R * 0.62); } c.stroke(); c.restore();
      });
      c.restore();
      // 숫자는 공이 떨어진 만큼. 가장 긴 기록은 부딪히는 순간 더해짐
      var K = 0, Sx = 0, E = 0, I = 0; runs.forEach(function (r) { var q = r === best ? (n >= sim.hitF ? cl((n - sim.hitF) / 26) : 0) : cl((t - r.at - 0.3) / 0.25); K += r.km * q; Sx += r.sec * q; E += r.elev * q; if (q > 0) I++; });
      return { n: [K, I, Sx, E], full: n > sim.hitF + 26 ? (n - sim.hitF - 26) / FPS : 0, head: n >= sim.hitF ? [label(best), OR] : null, dy: shake };
    }

    /* ---------- PACK: 올해의 모든 내가 한 출발선에서. 그날의 실제 페이스로 그날의 거리만큼 ---------- */
    var sheets = {}, field = null, H = 220, FR = 28;
    function man(c, ph, col, line) { // 키 1짜리 러너 (발바닥이 0,0). ph가 null이면 서 있는 자세
      var tired = ph === 'T', stand = ph == null || tired, bob = stand ? 0 : 0.022 * Math.cos(2 * ph + 0.6), lean = tired ? 0.98 : stand ? 0.02 : 0.17, hip = [0, -0.5 - bob], sh = [Math.sin(lean) * 0.3, hip[1] - Math.cos(lean) * 0.3];
      function leg(f) { var th = tired ? (f ? 0.3 : 0.12) : stand ? (f ? 0.1 : -0.1) : 0.2 + 0.74 * Math.sin(f), kn = tired ? 0.36 : stand ? 0.05 : 0.22 + 1.6 * Math.pow(Math.max(0, Math.cos(f + 0.55)), 1.5), k = [hip[0] + Math.sin(th) * 0.24, hip[1] + Math.cos(th) * 0.24], sa = th - kn, a = [k[0] + Math.sin(sa) * 0.235, k[1] + Math.cos(sa) * 0.235], fa = sa + 1.35 - (stand ? 0 : 0.35 * Math.max(0, Math.cos(f + 0.55))); return [hip, k, a, [a[0] + Math.sin(fa) * 0.085, a[1] + Math.cos(fa) * 0.085]]; }
      function arm(f) { var th = tired ? -0.5 + (f ? 0.08 : 0) : stand ? (f ? 0.12 : -0.12) : -0.12 + 0.8 * Math.sin(f), el = tired ? 0.3 : stand ? 0.15 : 1.62, e = [sh[0] + Math.sin(th) * 0.155, sh[1] + 0.02 + Math.cos(th) * 0.155]; return [[sh[0], sh[1] + 0.02], e, [e[0] + Math.sin(th + el) * 0.14, e[1] + Math.cos(th + el) * 0.14]]; }
      var A = stand ? 1 : ph, Bp = stand ? 0 : ph + Math.PI, parts = [[arm(A), [0.052, 0.042]], [leg(Bp), [0.1, 0.066, 0.05]], [[hip, sh], [0.135]], [leg(A), [0.105, 0.068, 0.05]], [arm(Bp), [0.055, 0.044]]];
      function all(extra, color) { c.strokeStyle = c.fillStyle = color; c.lineCap = c.lineJoin = 'round'; parts.forEach(function (p) { for (var i = 1; i < p[0].length; i++) { c.lineWidth = p[1][i - 1] + extra; c.beginPath(); c.moveTo(p[0][i - 1][0], p[0][i - 1][1]); c.lineTo(p[0][i][0], p[0][i][1]); c.stroke(); } }); c.beginPath(); c.ellipse(sh[0] + Math.sin(lean) * 0.115 + 0.012, sh[1] - 0.115, 0.058 + extra / 2, 0.07 + extra / 2, lean, 0, TAU); c.fill(); }
      all(0.04, line); all(0, col);
    }
    function sheet(col, line) {
      var key = col + line; if (sheets[key]) return sheets[key];
      var cv = document.createElement('canvas'); cv.width = H * 7; cv.height = H * 1.12 * 5; var x = cv.getContext('2d');
      for (var i = 0; i <= FR + 1; i++) { x.setTransform(H * 0.98, 0, 0, H * 0.98, H * ((i % 7) + 0.48), H * 1.12 * (Math.floor(i / 7) + 1) - H * 0.05); man(x, i > FR ? 'T' : i === FR ? null : i / FR * TAU, col, line); }
      return sheets[key] = cv;
    }
    function pack(c, t, V, FG, BG, light) {
      if (!field) {
        var last = runs.reduce(function (a, b) { return !a || b.sec > a.sec ? b : a; }, null);
        field = runs.map(function (r, j) { return { r: r, y: r === last ? 0.93 : 0.88 * Math.pow(rnd(j + 0.15), 0.85), back: r === last ? 0 : 330 * rnd(j + 0.45), ph: rnd(j + 0.75) * TAU, hero: r === last }; }).sort(function (a, b) { return a.y - b.y; });
        field.last = last; field.far = runs.reduce(function (a, r) { return Math.max(a, r.km); }, 0);
      }
      var L = field.last, T0 = 1.1, T1 = START + DRAW + 0.2, x = cl((t - T0) / (T1 - T0)), clock = L.sec * Math.pow(x, 1.9), e = t - T1, z = io((e - 0.35) / 1.5);
      var P0 = 3500 / L.km, fit = 430 / field.far, pk = P0 + (fit - P0) * z, lead = L.km * cl(clock / L.sec), cam = lead + (0 - lead) * z, ax = 322 + (52 - 322) * z;
      var sx = function (k) { return ax + (k - cam) * pk; }, gy = function (y) { return 232 + 312 * y; };
      c.save(); c.beginPath(); c.rect(V.x, V.y, V.w, V.h); c.clip();
      // 바닥의 거리 표시
      var every = pk * u.d > 0 ? [1, 2, 5, 10, 20, 50, 100].filter(function (s) { return s / u.d * pk > 92; })[0] || 100 : 1;
      for (var k = 0; k <= field.far * u.d + every; k += every) { var X = sx(k / u.d); if (X < V.x - 40 || X > V.x + V.w + 40) continue; var top = gy(0) - 14, bot = gy(1) + 8, sk = 46 * (1 - 0.6 * z); c.globalAlpha = k ? 0.3 : 0.9; c.strokeStyle = FG; c.lineWidth = k ? 1 : 3; c.beginPath(); c.moveTo(X + sk, top); c.lineTo(X - sk, bot); c.stroke(); c.globalAlpha = k ? 0.65 : 1; text(c, k ? k + '' : 'START', X + sk, top - 9, mo(13), FG, 'center'); }
      var left = 0, K = 0, Sx = 0, E = 0;
      field.forEach(function (o) {
        var r = o.r, f = cl(clock / r.sec), on = f < 1 && t > T0; if (f < 1) left++; K += r.km * f; Sx += r.sec * f; E += r.elev * f;
        var y = gy(o.y), hgt = (74 + 96 * o.y) * (1 - 0.48 * z) * (o.hero ? 1.12 : 1), sk = 46 * (1 - 0.6 * z) * (1 - 2 * o.y), X = sx(r.km * f) + sk - o.back * (1 - z) * (1 - 0.7 * sm(x * 3)) - (o.hero ? 0 : 14);
        if (X < V.x - 80 || X > V.x + V.w + 80) return;
        var cv = sheet(tone0(o, on || t <= T0 ? 1 : 0.42 + 0.3 * Math.round(z * 2) / 2), BG);
        var fr = on ? Math.floor((o.ph + (t - T0) * TAU * (2.1 + 0.5 * x)) / TAU * FR) % FR : t <= T0 ? FR : FR + 1;
        c.globalAlpha = 1;
        c.drawImage(cv, H * (fr % 7), H * 1.12 * Math.floor(fr / 7), H, H * 1.12, X - hgt * 0.48, y - hgt * 1.07, hgt, hgt * 1.12);
      });
      c.restore(); c.globalAlpha = 1;
      function tone0(o, v) { if (o.hero) return OR; var b = Math.round(o.y * 5) / 5; return mix(BG, FG, (light ? 0.35 + 0.65 * b : 0.3 + 0.7 * b) * v); } // 색 여섯 단계만 써서 그림 장수를 줄임
      return { n: [K, N, Sx, E], full: e > 0 ? e : 0, head: e > 0 ? [label(L), OR] : [t <= T0 ? 'READY' : left + ' LEFT', left <= 3 ? OR : FG] };
    }

    /* ---------- THREAD: 코스들이 한 줄로 이어져 총거리를 씀 ---------- */
    var th = null;
    function digit(ch, w, h) {
      var r = w / 2, a = function (s, x, y) { return 'A' + r + ' ' + r + ' 0 0 ' + s + ' ' + x + ' ' + y; }, m = 0.47 * h;
      return { '0': 'M0 ' + r + a(1, w, r) + 'L' + w + ' ' + (h - r) + a(1, 0, h - r) + 'Z', '1': 'M' + 0.1 * w + ' ' + 0.13 * h + 'L' + 0.62 * w + ' 0L' + 0.62 * w + ' ' + h,
        '2': 'M0 ' + r + a(1, w, r) + 'L' + w + ' ' + 0.32 * h + 'C' + w + ' ' + 0.55 * h + ' 0 ' + 0.68 * h + ' 0 ' + h + 'L' + w + ' ' + h,
        '3': 'M0 ' + r + a(1, w, r) + 'L' + w + ' ' + (m - r) + a(1, r, m) + a(1, w, m + r) + 'L' + w + ' ' + (h - r) + a(1, 0, h - r),
        '4': 'M' + w + ' ' + 0.7 * h + 'L0 ' + 0.7 * h + 'L' + 0.7 * w + ' 0L' + 0.7 * w + ' ' + h, '5': 'M' + w + ' 0L0 0L0 ' + (m) + a(1, w, m) + 'L' + w + ' ' + (h - r) + a(1, 0, h - r),
        '6': 'M' + w + ' ' + r + a(0, 0, r) + 'L0 ' + (h - r) + a(0, w, h - r) + 'L' + w + ' ' + (m + r) + a(0, 0, m + r), '7': 'M0 0L' + w + ' 0L' + 0.28 * w + ' ' + h,
        '8': 'M' + r + ' ' + m + a(1, 0, m - r) + 'L0 ' + r + a(1, w, r) + 'L' + w + ' ' + (m - r) + a(1, r, m) + a(1, w, m + r) + 'L' + w + ' ' + (h - r) + a(1, 0, h - r) + 'L0 ' + (m + r) + a(1, r, m),
        '9': 'M' + w + ' ' + (0.53 * h - r) + a(1, 0, 0.53 * h - r) + 'L0 ' + r + a(1, w, r) + 'L' + w + ' ' + (h - r) + a(1, 0, h - r) }[ch];
    }
    function newThread() {
      var ds = FULL.replace(/\D/g, '').split(''), n = ds.length, gap = n > 1 ? cl(150 / n, 26, 54) : 0, X = 56, Y = 88, W = 428, HH = 480, w = Math.min(190, (W - gap * (n - 1)) / n), x0 = X + (W - w * n - gap * (n - 1)) / 2, parts = [], len = 0;
      ds.forEach(function (d, i) { var p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', digit(d, w, HH)); var l = p.getTotalLength(); parts.push({ p: p, x: x0 + i * (w + gap), l: l, a: len }); len += l; });
      function at(s) { var k = parts.length - 1; while (k > 0 && parts[k].a > s) k--; var q = parts[k].p.getPointAtLength(cl(s - parts[k].a, 0, parts[k].l)); return [parts[k].x + q.x, Y + q.y, k]; }
      var spc = len / N, beads = runs.map(function (r, j) { var q = at((j + 0.5) * spc), s = cl(spc * 2.1, 26, 84) * (0.75 + 0.5 * Math.sqrt(cl((r.ride ? r.km / 3 : r.km) / 25))), P = thin(r.p || RING, 60);
        var a = at((j + 0.5) * spc - 3), b = at((j + 0.5) * spc + 3), dir = a[2] === b[2] ? Math.atan2(b[1] - a[1], b[0] - a[0]) : 0, xx = 0, yy = 0, xy = 0; P.forEach(function (v) { xx += v[0] * v[0]; yy += v[1] * v[1]; xy += v[0] * v[1]; });
        var turn = dir - 0.5 * Math.atan2(2 * xy, xx - yy), co = Math.cos(turn), si = Math.sin(turn); P = P.map(function (v) { return [v[0] * co - v[1] * si, v[0] * si + v[1] * co]; });
        return { x: q[0], y: q[1], s: s, r: r, P: P }; });
      var M = 700, line = []; for (var i = 0; i <= M; i++) line.push(at(len * i / M));
      return { beads: beads, line: line, M: M };
    }
    function thread(c, t, V, FG, BG, light) {
      if (!th) th = newThread();
      var prog = warp(cl((t - START) / (DRAW - 0.5))), e = t - START - DRAW + 0.3, out = io(e / 1.7), Z = (1.35 + 3 * Math.pow(1 - cl((t - START) / DRAW), 2.4)) * (1 - out) + out;
      function pen(p) { var x = cl(p) * th.M, i = Math.min(th.M - 1, Math.floor(x)), a = th.line[i], b = th.line[i + 1]; return a[2] !== b[2] ? a : [a[0] + (b[0] - a[0]) * (x - i), a[1] + (b[1] - a[1]) * (x - i), a[2]]; }
      var cx = 0, cy = 0, W = 0; for (var s = -8; s <= 8; s++) { var w = 9 - Math.abs(s), q = pen(prog + s * 0.0035); cx += q[0] * w; cy += q[1] * w; W += w; } cx /= W; cy /= W; // 카메라는 펜을 부드럽게 따라감
      cx += (270 - cx) * out; cy += (328 - cy) * out; var sy = 300 + 28 * out;
      c.save(); c.beginPath(); c.rect(V.x, V.y, V.w, V.h); c.clip(); c.translate(270, sy); c.scale(Z, Z); c.translate(-cx, -cy); c.lineJoin = c.lineCap = 'round';
      var end = Math.floor(prog * th.M), pk = null; c.strokeStyle = FG; c.globalAlpha = 0.16; c.lineWidth = 15; c.beginPath();
      for (var i = 0; i <= end; i++) { var a = th.line[i]; if (a[2] !== pk) c.moveTo(a[0], a[1]); else c.lineTo(a[0], a[1]); pk = a[2]; } c.stroke(); c.globalAlpha = 0.6; c.lineWidth = 1.6 / Math.sqrt(Z); c.stroke();
      var pw = prog * N, dens = cl(1.6 * Math.sqrt(186 / N), 0.8, 1.7), hero = null;
      function one(b, k, color, lw) { c.strokeStyle = color; c.lineWidth = lw; var m = Math.max(1, Math.floor(k * (b.P.length - 1))); c.beginPath(); for (var i = 0; i <= m; i++) { var x = b.x + b.P[i][0] * b.s, y = b.y + b.P[i][1] * b.s; if (i) c.lineTo(x, y); else c.moveTo(x, y); } c.stroke(); }
      th.beads.forEach(function (b, j) {
        var k = cl((pw - j) / Math.max(1.6, N / 60)); if (k <= 0) return; if (b.r === best) hero = b;
        var hot = 1 - cl((pw - j - N / 60) / (N / 14)); c.globalAlpha = 0.92; one(b, eo(k), hot > 0.02 && prog < 1 ? mix(FG, OR, hot) : FG, dens / Math.pow(Z, 0.35));
      });
      if (hero && out > 0.5) { var g = sm((out - 0.5) * 2); [[9, 0.12], [2.8, 1]].forEach(function (w) { c.globalAlpha = w[1] * g; one(hero, 1, OR, w[0]); }); }
      if (prog < 1) { var p = pen(prog); c.globalAlpha = 1; c.fillStyle = OR; c.beginPath(); c.arc(p[0], p[1], 5.5 / Math.sqrt(Z), 0, TAU); c.fill(); }
      c.restore(); c.globalAlpha = 1;
      if (out < 1) veil(c, V, BG, 1 - out, 1 - sm((out - 0.75) / 0.25));
      return { hide: sm(e / 0.7), km: sm((e - 1.5) / 0.7), head: out > 0.7 ? [label(best), OR] : null };
    }
    function veil(c, V, BG, a, top) { // 글자 자리를 배경색으로 부드럽게 비움
      c.globalAlpha = a; var z0 = BG + '00', g = c.createLinearGradient(0, 480, 0, 570); g.addColorStop(0, z0); g.addColorStop(1, BG); c.fillStyle = g; c.fillRect(V.x, 480, V.w, V.y + V.h - 480);
      c.globalAlpha = top; g = c.createLinearGradient(0, 52, 0, 96); g.addColorStop(0, BG); g.addColorStop(1, z0); c.fillStyle = g; c.fillRect(V.x, V.y, V.w, 96 - V.y); c.globalAlpha = 1;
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
      if (style === 'burst') { o = burst(c, t, V, FG, BG, light); if (o) head = o; }
      else { o = (style === 'drop' ? drop : style === 'pack' ? pack : thread)(c, t, V, FG, BG, light); if (o.n) { v = o.n; full = o.full; } if (o.head) head = o.head; hide = o.hide || 0; kmA = o.km; dy = o.dy || 0; }
      c.globalAlpha = 1; text(c, String(opt.year), 32, 45, mo(17), FG); text(c, head[0], 508, 45, mo(17), head[1], 'right');
      var KM = 0.27; c.font = ex(100); var px = Math.min(118, 476 / ((c.measureText(FULL).width + c.measureText(u.dl).width * KM) / 100 + 0.09)), s = n0(v[0] * u.d);
      if (hide < 1) { c.globalAlpha = 1 - hide; text(c, s, 30, 652 + dy * 0.6, ex(px), FG); }
      if (kmA != null) { c.globalAlpha = kmA; text(c, u.dl, 508, 646, ex(px * 0.4), FG, 'right'); }
      else { var ka = sm(full / 0.7); if (ka > 0) { c.font = ex(px); var kx = 30 + c.measureText(s).width + px * 0.09; c.globalAlpha = ka; text(c, u.dl, kx, 652 + dy * 0.6, ex(px * KM), FG); } }
      c.globalAlpha = 1; text(c, v[1] + ' ' + opt.noun.toUpperCase(), 32, 692, mo(14), FG); text(c, n0(v[2] / 3600) + ' HOURS', 270, 692, mo(14), FG, 'center'); text(c, '+' + n0(v[3] * u.e) + ' ' + u.el, 508, 692, mo(14), FG, 'right');
    }
    return { count: N, draw: draw, ready: ready, ms: TOTAL * 1000 };
  };
  window.RMW_PLAY.MS = TOTAL * 1000;
})();
