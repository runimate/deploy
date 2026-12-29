// PULSE TO BEAT에서 2026-12-29에 뺀 3_SILK 비주얼 백업

  VIS.silk3 = function (c) { // 3_LINES의 3D 배치·카메라 + SILK의 빛나는 실 다발
    colorBg();
    var u = c.u, cx = 540, cy = 860, live = c.live, tt = live ? c.tl : 0, t = c.time, kp = c.kp;
    var zin = live ? smooth01(tt / 3.5) : 0;
    var ry = -0.5 + Math.sin(t * 0.22) * 0.38, rx = 0.32 + Math.sin(t * 0.17) * 0.1, S = (0.7 + 0.6 * zin) + 0.08 * zin * Math.sin(t * 0.13);
    var MONO = '"JetBrains Mono", "Space Mono", monospace';
    var LAY = [['HEART RATE', c.I, 180, 0.5], ['PACE', c.P, 0, 0.72], ['ELEVATION', c.E, -180, 0.17]];
    var X = function (uu) { return (uu - 0.5) * 700; }, H = 340, P = function (x, y, z) { return proj(x, y, z, ry, rx, cx, cy, S); };
    g.globalCompositeOperation = 'lighter'; g.lineWidth = 1.7;
    for (var gx = -360; gx <= 360; gx += 72) { var a = P(gx, 160, -260), b = P(gx, 160, 260); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.strokeStyle = 'rgba(255,255,255,0.05)'; g.stroke(); }
    var done = live ? u : 1;
    LAY.slice().reverse().forEach(function (ly) {
      var z0 = ly[2], f = ly[1], hue = ly[3];
      for (var k = 0; k < 18; k++) {
        var dz = (k - 8.5) * 5, ph = k * 0.17;
        var Y = function (uu) { return 160 - f(uu) * H + (k - 8.5) * 2.2 + Math.sin(uu * 7 + t * 0.9 + ph) * (6 + k * 0.7) + Math.sin(uu * 17 - t * 1.4 + ph * 2) * 3 * (1 + kp); };
        for (var pass = 0; pass < 2; pass++) {
          g.beginPath(); var st = false;
          for (var j = 0; j <= 200; j++) { var uu = j / 200; if (pass === 0 ? uu > done : uu < done) continue; var q = P(X(uu), Y(uu), z0 + dz); if (!st) { g.moveTo(q[0], q[1]); st = true; } else g.lineTo(q[0], q[1]); }
          g.strokeStyle = cpal(hue + k * 0.008 + (pass ? 0 : 0.06), pass === 0 ? 0.4 + 0.2 * kp : 0.07); g.stroke();
        }
      }
      var hd = P(X(done), 160 - f(done) * H, z0), rr = z0 > 0 ? 10 + 6 * kp : 8;
      var hg = g.createRadialGradient(hd[0], hd[1], 0, hd[0], hd[1], rr * 5); hg.addColorStop(0, cpal(hue + 0.06, 0.55)); hg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = hg; g.fillRect(hd[0] - rr * 5, hd[1] - rr * 5, rr * 10, rr * 10);
      g.globalCompositeOperation = 'source-over'; g.fillStyle = '#FFFFFF'; g.beginPath(); g.arc(hd[0], hd[1], rr * 0.5, 0, Math.PI * 2); g.fill();
      var lb = P(X(0) - 16, 160 - f(0) * H, z0); g.textAlign = 'right'; g.fillStyle = cpal(hue + 0.06, 0.95); g.font = '500 18px ' + MONO; g.fillText(ly[0], lb[0], lb[1] - 8);
      g.globalCompositeOperation = 'lighter';
    });
    if (live) { var p1 = P(X(u), 160, -220), p2 = P(X(u), 160, 220), p3 = P(X(u), -180, 220), p4 = P(X(u), -180, -220);
      g.beginPath(); g.moveTo(p1[0], p1[1]); g.lineTo(p2[0], p2[1]); g.lineTo(p3[0], p3[1]); g.lineTo(p4[0], p4[1]); g.closePath(); g.fillStyle = 'rgba(255,255,255,0.03)'; g.fill(); g.strokeStyle = 'rgba(255,255,255,0.25)'; g.lineWidth = 1; g.stroke(); }
    g.globalCompositeOperation = 'source-over';
    g.textAlign = 'left'; g.fillStyle = 'rgba(255,255,255,0.92)'; g.font = '700 26px RMHelv, Arial, sans-serif'; g.fillText('PULSE TO BEAT', 72, 262);
    g.fillStyle = 'rgba(255,255,255,0.55)'; g.font = '400 24px RMHelv, Arial, sans-serif'; g.fillText(c.sub, 72, 300);
    [[72, 'left', String(c.st.hr), 'BPM', 0.5], [540, 'center', c.st.pace, '/KM', 0.72], [1008, 'right', String(c.st.el), 'M', 0.17]].forEach(function (v) {
      g.textAlign = v[1]; g.fillStyle = cpal(v[4] + 0.06, 1); g.font = '500 64px ' + MONO; g.fillText(v[2], v[0], 1560);
      g.fillStyle = 'rgba(255,255,255,0.55)'; g.font = '500 20px ' + MONO; g.fillText(v[3], v[0], 1594);
    });
  };
  VIS.silk3.own = true; VIS.silk3.dark = true;
