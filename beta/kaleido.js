/* 데일리 KALEIDO (만화경, 시안 이름 CRYSTAL): 오늘 코스가 먼저 그려지고, 한 바퀴 돌며 자취를 남겨 무늬가 되고, 사방으로 퍼져 만화경처럼 돎
   var R = RMD_KALEIDO({ d, km, sec, elev, p:[[x,y]..] 지름 1짜리 코스 모양 }); R.draw(c, p, V, style, tone)
   style: 1 흑백 + 오렌지 | 2 컬러 유리.  좌표는 540 기준, 15초
   run.u = { dl:'KM', el:'M' } 단위 글자, V.up = 글자를 위로 올릴 만큼(릴스에서 가려지지 않게), V.k = 글자 크기 */
(function () {
  'use strict';
  var OR = '#FC4C02', TAU = Math.PI * 2, TOTAL = 15, TONES = { gray: '#3D3D3D', black: '#000000', white: '#FFFFFF' }, MON = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  function cl(x, a, b) { a = a == null ? 0 : a; b = b == null ? 1 : b; return Math.min(b, Math.max(a, x)); }
  function eo(x) { return 1 - Math.pow(1 - cl(x), 3); }
  function io(x) { x = cl(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
  function sm(x) { x = cl(x); return x * x * (3 - 2 * x); }
  function rnd(n) { var x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  // PULSE TO BEAT의 RIPPLE과 같은 글꼴: 큰 숫자는 Instrument Serif 이탤릭, 작은 정보는 Heros
  function mo(px) { return '400 ' + px + 'px RMHelv, Arial, sans-serif'; }
  function ex(px) { return 'italic ' + px + 'px RMSerif, Georgia, serif'; }
  function text(c, s, x, y, font, color, al) { c.font = font; c.fillStyle = color; c.textAlign = al || 'left'; c.textBaseline = 'alphabetic'; c.fillText(s, x, y); }
  function two(n) { return (n < 10 ? '0' : '') + n; }
  function hms(s) { s = Math.round(s); var h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return (h ? h + ':' + two(m) : m) + ':' + two(s % 60); }
  function thin(p, n) { var L = [0], i, o = [], j = 1; for (i = 1; i < p.length; i++) L.push(L[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); for (i = 0; i < n; i++) { var g = L[L.length - 1] * i / (n - 1); while (j < p.length - 1 && L[j] < g) j++; var u = cl((g - L[j - 1]) / (L[j] - L[j - 1] || 1)); o.push([p[j - 1][0] + (p[j][0] - p[j - 1][0]) * u, p[j - 1][1] + (p[j][1] - p[j - 1][1]) * u]); } return o; }

  window.RMD_KALEIDO = function (run) {
    var Q = thin(run.p, Math.min(260, Math.max(110, run.p.length))), o = Q[0], far = 0, ang = 0;
    Q.forEach(function (q) { var d = Math.hypot(q[0] - o[0], q[1] - o[1]); if (d > far) { far = d; ang = Math.atan2(q[1] - o[1], q[0] - o[0]); } });
    var A = Q.map(function (q) { var x = (q[0] - o[0]) / far, y = (q[1] - o[1]) / far; return [x * Math.cos(ang) + y * Math.sin(ang), -x * Math.sin(ang) + y * Math.cos(ang)]; }); // 출발점이 가운데, 가장 먼 곳이 바깥
    var len = 0; Q.forEach(function (q, i) { if (i) len += Math.hypot(q[0] - Q[i - 1][0], q[1] - Q[i - 1][1]); }); len /= far; // 코스가 얼마나 빽빽한지
    var slim = cl(Math.sqrt(5 / len), 0.42, 1), echo = len < 2.6; // 트랙처럼 겹치는 코스는 얇게, 곧은 코스는 안쪽에 작은 결정을 하나 더
    var seed = run.d.split('-').reduce(function (a, b) { return a * 31 + +b; }, 7) + Math.round(run.km * 100);
    var HUES = ['#1557F0', '#35D6E3', '#8A4DFF', '#FF7AC6', '#FFD02E', '#1FBF6B', '#E23FA8', '#A8DB2F'], PAL = [0, 3, 1, 6].map(function (k) { return HUES[(k + Math.floor(rnd(seed) * 8)) % 8]; }); // 네 가지 색. 기록마다 조합이 다름 (오렌지는 오늘 코스용으로 비움)
    var turn = -Math.PI / 2 - ang; while (turn < -Math.PI) turn += TAU; while (turn > Math.PI) turn -= TAU; var dir = turn < 0 ? -1 : 1, lean = Math.abs(turn); // 실제 방향에서 위쪽을 볼 때까지 도는 방향과 각도
    var cell = null;

    // 0.2~2.5 실제 코스만 그려짐 → 3.2~5.4 한 바퀴 돌며 60도마다 자취를 남겨 무늬 하나가 됨 → 5.4 사방으로 퍼지며 바로 돌기 시작 → 12초까지 천천히 줌아웃 → 15초까지 계속 돎. 거울 속 무늬도 천천히 변함
    function draw(c, p, V, style, tone) {
      var t = p * TOTAL, FG = tone === 'white' ? '#111111' : '#FFFFFF', BG = TONES[tone], tall = V.h / V.w > 1.5, color = style === 2, i;
      c.globalAlpha = 1; c.fillStyle = BG; c.fillRect(V.x, V.y, V.w, V.h);
      var R = 205, CX = 270, UP = V.up || 0, TK = V.k || 1, U = run.u || { dl: 'KM', el: 'M' }, CY = (tall ? 235 : 300) - UP * 0.6, x = cl((t - 0.2) / 2.3), draws = 0.35 * x + 0.65 * x * x * (3 - 2 * x), dr = 1, T1 = 5.45, go = sm((t - T1) / 0.7), live = Math.max(0, t - T1);
      var mv = io((t - 2.55) / 0.85), q0 = cl((t - 3.1) / 2.3), phi = (lean + TAU) * (0.2 * q0 + 0.8 * q0 * q0 * (3 - 2 * q0)), sw = (phi - lean) / (Math.PI / 3), on = sm((t - 5.3) / 0.55); // sw: 지나온 60도 칸 수, on: 무늬가 완성되며 켜짐
      function flip(n) { return 1 - 2 * io((sw - n) / 1.1); } // 자취 옆에 거울상이 펼쳐짐 (1 → -1)
      var spin = 0.2 * live * go, morph = 0.42 * Math.sin(live * 0.62) * go, zoom = 1 - 0.56 * sm((t - T1) / (12 - T1));
      var W = (color ? 1.7 : 2.1) * slim / Math.pow(zoom, 0.55), SZ = (R + 26) * 2, K = Math.min(2, c.getTransform().a);

      // 무늬 하나를 따로 그려 두고 도장처럼 찍음 (폰에서도 가볍게)
      if (!cell) cell = document.createElement('canvas'); var px = Math.round(SZ * K); if (cell.width !== px) cell.width = cell.height = px;
      var g = cell.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, px, px); g.setTransform(K, 0, 0, K, px / 2, px / 2); g.lineCap = g.lineJoin = 'round';
      function arm(n, m, sc, off) { // n: 60도씩 여섯 방향, m: 1 그대로 / -1 거울
        var th = dir * n * Math.PI / 3 - Math.PI / 2 + m * morph + (off || 0), co = Math.cos(th) * R * sc, si = Math.sin(th) * R * sc, v = m > 0 ? 1 : flip(n); g.beginPath();
        A.forEach(function (q, i) { var X = q[0] * co - q[1] * v * si, Y = q[0] * si + q[1] * v * co; if (i) g.lineTo(X, Y); else g.moveTo(X, Y); });
      }
      var n, m, some = sw > 0;
      function all(m, sc, off) { var B = g.beginPath; g.beginPath(); g.beginPath = function () {}; for (var n = 0; n < 6 && sw > n; n++) { arm(n, m, sc, off); if (on) g.closePath(); } g.beginPath = B; }
      if (some && color) { // 도는 동안은 색 리본, 완성되면 스테인드글라스처럼 겹치는 조각마다 색이 켜짐
        [[1, 1, 0, PAL[0], PAL[1]], [-1, 1, 0, PAL[2], PAL[3]], [1, 0.6, Math.PI / 6, PAL[3], PAL[0]], [-1, 0.6, Math.PI / 6, PAL[1], PAL[2]]].forEach(function (o, i) {
          var gr = g.createRadialGradient(0, 0, R * 0.1, 0, 0, R * o[1]), strip = len < 2.6; gr.addColorStop(0, o[3]); gr.addColorStop(1, o[4]); g.fillStyle = g.strokeStyle = gr; if (i > 1 && !on) return; all(o[0], o[1], o[2]);
          if (i < 2) { g.globalAlpha = strip ? 0.9 : 0.85 * (1 - on); g.lineWidth = (strip ? 13 : 8) * Math.max(0.5, slim); if (g.globalAlpha > 0.01) g.stroke(); } if (!on) return;
          g.globalAlpha = (i < 2 ? 0.92 : 0.8) * on; g.globalCompositeOperation = i === 1 ? (tone === 'white' ? 'multiply' : 'lighten') : i === 3 ? 'overlay' : 'source-over'; g.fill('evenodd');
        }); g.globalCompositeOperation = 'source-over';
      } else if (some && on) for (m = -1; m < 2; m += 2) for (n = 0; n < 6; n++) { arm(n, m, 1); g.closePath(); g.fillStyle = FG; g.globalAlpha = (tone === 'white' ? 0.045 : 0.07) * on; g.fill('evenodd'); }
      g.strokeStyle = FG;
      if (echo && on) for (m = -1; m < 2; m += 2) for (n = 0; n < 6; n++) { arm(n, m, 0.62, Math.PI / 6); g.globalAlpha = 0.75 * on; g.lineWidth = W * 0.8; g.stroke(); arm(n, m, 0.3); g.globalAlpha = 0.5 * on; g.stroke(); }
      for (m = -1; m < 2; m += 2) for (n = 0; n < 6 && sw > n; n++) { arm(n, m, 1); var hot = Math.exp(-(sw - n) * 2.2); g.globalAlpha = 0.1 + 0.25 * hot; g.lineWidth = W * 4.5; g.stroke(); g.globalAlpha = 0.95; g.lineWidth = W; g.stroke(); }
      function orange(x, line, a) { // 오늘 달린 코스
        x.lineCap = x.lineJoin = 'round'; if (color && some) { x.strokeStyle = tone === 'white' ? '#FFFFFF' : '#000000'; x.globalAlpha = 0.85 * a; x.lineWidth = line + 5; x.stroke(); }
        x.strokeStyle = OR; x.globalAlpha = 0.14 * a; x.lineWidth = line * 3.2; x.stroke(); x.globalAlpha = a; x.lineWidth = line; x.stroke();
      }
      var fat = W + (color ? 2.4 : 1.1), solo = t < T1; if (!solo) { arm(0, 1, 1); orange(g, fat, 1); }

      c.save(); c.beginPath(); c.rect(V.x, V.y, V.w, V.h); c.clip(); c.translate(CX, CY); c.rotate(spin); c.scale(zoom, zoom);
      var D = R * Math.sqrt(3), SEE = Math.hypot(V.w / 2, Math.max(CY - V.y, 600 - UP - CY)) / zoom + R, list = [];
      for (var a = -5; a <= 5; a++) for (var b = -5; b <= 5; b++) { var X = D * (a + b / 2), Y = D * b * Math.sqrt(3) / 2, d = Math.hypot(X, Y); if (d < SEE) list.push([X, Y, d, Math.max(Math.abs(a), Math.abs(b), Math.abs(a + b)), a + b * 2]); }
      list.sort(function (a, b) { return b[2] - a[2]; }).forEach(function (o) {
        var k = o[3] ? cl((t - T1 - 0.45 * (o[3] - 1)) / 1.15) : 1; if (k <= 0) return; var e = eo(k), from = o[3] ? (o[3] - 1) / o[3] : 0, f = from + (1 - from) * e; // 바로 안쪽 무늬에서 갈라져 나옴
        c.save(); c.translate(o[0] * f, o[1] * f); c.rotate((1 - e) * -1.05); var z = 0.25 + 0.75 * e; c.scale(z, z); c.globalAlpha = o[3] ? sm(k * 1.6) * (1 - 0.06 * o[3]) : 1; c.drawImage(cell, -SZ / 2, -SZ / 2, SZ, SZ); c.restore();
      });
      c.restore(); c.globalAlpha = 1;
      if (solo) { // 그려지고, 가운데로 옮겨 와 한 바퀴 도는 코스
        var S0 = 380, sc = S0 + (R / far - S0) * mv, x0 = 270 + o[0] * S0, y0 = CY + o[1] * S0; x0 += (CX - x0) * mv; y0 += (CY - y0) * mv;
        var path = function (th, k) { var co = Math.cos(th) * sc, si = Math.sin(th) * sc, n = (Q.length - 1) * k, m = Math.floor(n), e; c.beginPath(); for (var i = 0; i <= m + 1 && i < Q.length; i++) { var q = Q[i]; if (i > m) { var u = n - m, a = Q[m]; q = [a[0] + (q[0] - a[0]) * u, a[1] + (q[1] - a[1]) * u]; } var X = q[0] - o[0], Y = q[1] - o[1]; e = [x0 + X * co - Y * si, y0 + X * si + Y * co]; if (i) c.lineTo(e[0], e[1]); else c.moveTo(e[0], e[1]); } return e; };
        c.lineCap = c.lineJoin = 'round'; if (q0 > 0 && q0 < 1) for (i = 7; i > 0; i--) { var back = phi - i * 0.07; if (back < 0) continue; path(dir * back, 1); c.strokeStyle = OR; c.globalAlpha = 0.3 * (1 - i / 8) * Math.sin(Math.PI * q0); c.lineWidth = fat; c.stroke(); } // 도는 동안의 잔상
        if (draws > 0) { var tip = path(dir * phi, draws); orange(c, 5 + (fat - 5) * mv, 1); if (draws < 1) { c.globalAlpha = 1; c.fillStyle = FG; c.beginPath(); c.arc(tip[0], tip[1], 6, 0, TAU); c.fill(); } } c.globalAlpha = 1;
      }
      // 글자 자리는 배경색으로 부드럽게 비움
      var gr = c.createLinearGradient(0, 480 - UP, 0, 578 - UP); gr.addColorStop(0, BG + '00'); gr.addColorStop(1, BG); c.fillStyle = gr; c.fillRect(V.x, 480 - UP, V.w, V.y + V.h - 480 + UP);
      if (!tall) { gr = c.createLinearGradient(0, 38, 0, 92); gr.addColorStop(0, BG); gr.addColorStop(1, BG + '00'); c.globalAlpha = go; c.fillStyle = gr; c.fillRect(V.x, V.y, V.w, 92 - V.y); c.globalAlpha = 1; }
      // 글자
      var cnt = draws, km = (run.km * cnt).toFixed(2), full = run.km.toFixed(2), ka = sm((t - 2.7) / 0.7), day = MON[+run.d.slice(5, 7) - 1] + ' ' + +run.d.slice(8, 10) + ', ' + run.d.slice(0, 4), pace = run.sec / run.km, st = [hms(run.sec * cnt), Math.floor(pace / 60) + '\'' + two(Math.round(pace % 60) % 60) + '"/' + U.dl, '+' + Math.round(run.elev * cnt).toLocaleString('en-US') + ' ' + U.el, 'RUNIMATE\u00AE'];
      function foot(y) { c.font = mo(14); var w = st.map(function (s) { return c.measureText(s).width; }), gap = (476 - w.reduce(function (a, b) { return a + b; }, 0)) / 3, x = 32; st.forEach(function (s, i) { text(c, s, x, y, mo(14), FG); x += w[i] + gap; }); }
      c.save(); if (UP) { c.translate(32, 722 - UP); c.scale(TK, TK); c.translate(-32, -722); }
      if (tall) text(c, day, 32, 722, mo(14), FG); else text(c, day, 32, 45, mo(17), FG); // 9:16은 무늬가 맨 위까지 차서 날짜를 아래로
      c.font = ex(100); var need = (c.measureText(full).width + c.measureText(U.dl).width * 0.34) / 100 + 0.1, px = Math.min(168, 464 / need); c.font = ex(px); c.textAlign = 'left'; var nx = 32 + Math.max.apply(null, '0123456789'.split('').map(function (q) { return c.measureText(q).actualBoundingBoxLeft; })); text(c, km, nx, 652, ex(px), FG); // 이탤릭 꼬리가 왼쪽 여백을 넘지 않게
      if (ka > 0) { c.font = ex(px); var kx = nx + c.measureText(km).width + px * 0.1; c.globalAlpha = ka; text(c, U.dl, kx, 652, ex(px * 0.34), FG); c.globalAlpha = 1; } foot(692); c.restore();
    }
    return { draw: draw, ms: TOTAL * 1000 };
  };
  window.RMD_KALEIDO.MS = TOTAL * 1000;
})();
