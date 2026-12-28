// PULSE TO BEAT에서 2026-12-28에 뺀 비주얼 (RIPPLE·RAIN·WALL·FLUID) 백업
// 되살리려면 index.html의 VIS 정의 사이에 붙여넣고 버튼(data-vis)을 다시 추가

  VIS.ripple = function (c) {
    var cx = 540, cy = 900, sp = 40, LIFE = 3, waves = c.kicks(LIFE);
    for (var y = 120; y <= 1800; y += sp) for (var x = 20; x <= 1060; x += sp) {
      var dx = x - cx, dy = y - cy, dist = Math.sqrt(dx * dx + dy * dy) || 1, push = 0, glow = 0;
      for (var k = 0; k < waves.length; k++) {
        var w = waves[k], dd = dist - w.age * (260 + 440 * w.int), wd = 30 + 30 * w.int;
        var kk = Math.exp(-dd * dd / (2 * wd * wd)) * (1 - w.age / LIFE) * w.v * (0.45 + 0.75 * w.int);
        push += kk * 26; glow += kk;
      }
      var s = 2.2 + Math.min(1.4, glow) * 4;
      g.fillStyle = glow > 0.04 ? c.fg(0.3 + Math.min(0.7, glow)) : c.fg(0.2);
      g.fillRect(x + dx / dist * push - s / 2, y + dy / dist * push - s / 2, s, s);
    }
    serifType(c, false); // 배경 박스 없이 글자 테두리만
  };
  VIS.ripple.own = true;

  VIS.rain = function (c) {
    var u = c.u, sp = 26, LIFE = 2.8, D2 = score ? score.D : 30, waves = c.kicks(LIFE);
    // 킥마다 물방울 하나: 가로 = 그 순간 페이스, 세로 = 기록 진행(위→아래), 크기 = 킥 세기 × 심박
    var drops = waves.map(function (w) { var t = c.live ? clamp(w.t / D2, 0, 1) : ((w.t % 12) + 12) % 12 / 12, n = Math.sin(w.t * 977.13) * 43758.5, r = n - Math.floor(n); return { x: 160 + c.P(t) * 760 + (r - 0.5) * 160, y: 360 + t * 1100 + (r - 0.5) * 200, age: w.age, a: (w.int + 0.3) * w.v }; });
    for (var y = 140; y <= 1800; y += sp) for (var x = 14; x <= 1066; x += sp) {
      var glow = 0, px = 0, py = 0;
      for (var k = 0; k < drops.length; k++) { var dp = drops[k], dx = x - dp.x, dy = y - dp.y, dist = Math.sqrt(dx * dx + dy * dy) || 1, dd = dist - dp.age * 300, kk = Math.exp(-dd * dd / 700) * (1 - dp.age / LIFE) * dp.a; px += dx / dist * kk * 9; py += dy / dist * kk * 9; glow += kk; }
      var sz = 1.8 + Math.min(1.4, glow) * 4;
      g.fillStyle = glow > 0.6 ? ACC : c.fg(0.15 + Math.min(0.7, glow));
      g.fillRect(x + px - sz / 2, y + py - sz / 2, sz, sz);
    }
    g.textAlign = 'right'; g.fillStyle = c.fg(1); g.font = 'italic 220px "Instrument Serif", Georgia, serif'; halo(String(c.st.hr), 1010, 1600, c.bg, 14);
    g.font = 'italic 40px "Instrument Serif", Georgia, serif'; g.fillStyle = ACC; halo('beats, falling like rain', 1010, 1650, c.bg);
    g.textAlign = 'left'; g.fillStyle = c.fg(1); g.font = '400 60px "Instrument Serif", Georgia, serif'; halo('Pulse to beat', 72, 290, c.bg);
    g.fillStyle = c.fg(0.6); g.font = '400 24px RMHelv, Arial, sans-serif'; halo(c.sub, 72, 336, c.bg);
  };
  VIS.rain.own = true;

  VIS.routewall = function (c) {
    var u = c.u, d = data, rt = d.route || DEMO_ROUTE, ry = c.time * 0.15, rx = 0.62, S = 500;
    // 바닥 = 코스, 세로선 높이 = 그 지점 심박. 지나온 구간만 벽이 서고, 지금 위치는 킥마다 솟음
    var Pg = function (s, h) { var r = rt(clamp(s, 0, 1)); return proj(r[0] * S, -h, r[1] * S, ry, rx, 540, 930, 1); };
    // 심박이 센 구간에서는 벽 끝(지금 위치)으로 다가가 크게, 지나가면 다시 물러남
    // 부드러운 카메라: 시간에 따라 천천히 다가갔다 물러남(약 24초 주기), 지금 위치 쪽으로 살짝만 따라감
    var Zw = 1.22 + 0.16 * Math.sin(c.time * 0.26), fh = Pg(u, 40 + c.I(u) * 160), fol = 0.28;
    camZoom(Zw, lerp(540, fh[0], fol), lerp(900, fh[1], fol), 540, 900);
    g.beginPath(); for (var i = 0; i <= 300; i++) { var q = Pg(i / 300, 0); if (i) g.lineTo(q[0], q[1]); else g.moveTo(q[0], q[1]); } g.strokeStyle = c.fg(0.3); g.lineWidth = 1.5 / Zw; g.stroke();
    var top = [];
    for (var j = 0; j <= 260 * u; j++) { var s2 = j / 260, h = 40 + c.I(s2) * 320 + (Math.abs(s2 - u) < 0.012 ? 70 * c.kp : 0), a = Pg(s2, 0), b = Pg(s2, h); top.push(b); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.strokeStyle = c.fg(0.12 + 0.5 * c.I(s2)); g.lineWidth = 1 / Zw; g.stroke(); }
    g.beginPath(); top.forEach(function (q, k) { if (k) g.lineTo(q[0], q[1]); else g.moveTo(q[0], q[1]); }); g.strokeStyle = ACC; g.lineWidth = 2.5 / Math.sqrt(Zw); g.stroke();
    if (top.length) { var t = top[top.length - 1]; g.fillStyle = ACC; g.beginPath(); g.arc(t[0], t[1], (9 + 6 * c.kp) / Zw, 0, Math.PI * 2); g.fill(); }
    g.restore();
    var MONO = '"JetBrains Mono", "Space Mono", monospace';
    g.textAlign = 'center'; g.fillStyle = c.fg(1); g.font = '700 26px RMHelv, Arial, sans-serif'; g.fillText('PULSE TO BEAT', 540, 262);
    g.fillStyle = c.fg(0.6); g.font = '400 24px RMHelv, Arial, sans-serif'; g.fillText(c.sub, 540, 300);
    g.fillStyle = c.fg(1); g.font = '200 150px ' + MONO; halo(String(c.st.hr), 540, 1590, c.bg, 12); g.fillStyle = ACC; g.font = '500 24px ' + MONO; g.fillText((c.live ? 'BPM · ' : 'AVG BPM · ') + c.st.km + ' KM', 540, 1636);
  };
  VIS.routewall.own = true;

  VIS.fluid = function (c) { // 심박 높이로 출렁이는 3D 점 수면, 박동마다 링 물결
    colorBg(); var t = c.time, hrN = c.I(c.u), ry = 0.6 + t * 0.06, rx = 0.62, waves = c.kicks(2.4), amp = 40 + 110 * hrN;
    g.globalCompositeOperation = 'lighter';
    var NX = 64, NZ = 64, SP = 15;
    for (var ix = 0; ix < NX; ix++) for (var iz = 0; iz < NZ; iz++) {
      var x = (ix - NX / 2) * SP, z = (iz - NZ / 2) * SP, r = Math.sqrt(x * x + z * z);
      var h = Math.sin(x * 0.012 + t * 0.9) * Math.cos(z * 0.010 - t * 0.7) * amp + Math.sin((x + z) * 0.006 + t * 0.5) * amp * 0.6;
      for (var w = 0; w < waves.length; w++) { var dd = r - waves[w].age * 380; h += Math.exp(-dd * dd / 1800) * (1 - waves[w].age / 2.4) * 70 * waves[w].v; }
      var q = proj(x, -h, z, ry, rx, 540, 900, 1.05); if (q[3] < 0.2) continue;
      var tc = 0.55 - h / 400 + (x / 960) * 0.35 + t * 0.03, s = (1.6 + 2.6 * q[3]) * (1 + Math.max(0, h) / 200);
      g.fillStyle = cpal(tc, 0.35 + 0.35 * q[3]); g.fillRect(q[0] - s / 2, q[1] - s / 2, s, s);
    }
    var hg = g.createRadialGradient(540, 900, 10, 540, 900, 620); hg.addColorStop(0, cpal(0.6 + hrN * 0.3, 0.16 + 0.12 * c.kp)); hg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = hg; g.fillRect(0, 200, 1080, 1400);
    colorType(c, hrN);
  };
  VIS.fluid.own = true; VIS.fluid.dark = true;
