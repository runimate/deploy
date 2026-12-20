// TRACK 비주얼 백업 (2026-12-21) — heartbeat/index.html 안 VIS 객체에 다시 붙이면 됨
// 의존: proj 없음 / data, num, clamp, fmtPace, DEMO_ROUTE, ACC, g, halo, c.kicks, c.P, c.kp
// 버튼: <button type="button" data-vis="track" aria-pressed="false">TRACK</button>
  VIS.track = function (c) {
    var u = c.u, cx = 540, hz = 640, LW = 1.22, CAM = 1.25, d = data, KM = num(d.rec.km) || 10;
    // 실제 코스 모양을 따라 휘는 5레인 (고도 제외). 기록 전체를 화면용 길이 LAP(m)로 줄여서 달림
    var LAP = clamp(KM * 110, 600, 2200), rt = d.route || DEMO_ROUTE;
    if (!d._trk || d._trk.L !== LAP) {
      var raw = [], ln = 0; for (var ti = 0; ti <= 800; ti++) { var rp = rt(ti / 800); raw.push(rp); if (ti) ln += Math.hypot(rp[0] - raw[ti - 1][0], rp[1] - raw[ti - 1][1]); }
      var scl = LAP / (ln || 1), TPs = raw.map(function (q) { return [q[0] * scl, q[1] * scl]; });
      // 커브를 최대한 부드럽게: 넓은 창으로 여러 번 평균 (급커브가 완만한 곡선이 됨)
      for (var ps = 0; ps < 6; ps++) { var nx2 = []; for (var pi = 0; pi <= 800; pi++) { var ax = 0, ay = 0, aw = 0; for (var pk = -24; pk <= 24; pk++) { var pj2 = clamp(pi + pk, 0, 800), pw = Math.exp(-pk * pk / 200); ax += TPs[pj2][0] * pw; ay += TPs[pj2][1] * pw; aw += pw; } nx2.push([ax / aw, ay / aw]); } TPs = nx2; }
      d._trk = { L: LAP, p: TPs };
    }
    var TP = d._trk.p;
    var ctr = function (dd) { // 거리 dd(m) → [x, y, 방향]. 끝을 넘으면 마지막 방향으로 곧게
      var f = dd / LAP * 800, i0 = clamp(Math.floor(f), 0, 799), t = f - i0, A = TP[i0], B = TP[i0 + 1], hd = Math.atan2(B[1] - A[1], B[0] - A[0]);
      return [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, hd];
    };
    // 빨리 달린 구간은 화면도 빨리 지나가게: 페이스로 적분
    var spd = function (uu) { var pv = d.pace ? d.pace(uu) : 0; return pv > 0 ? 1000 / pv : 3; }, tot = 0, cur = 0;
    for (var i = 0; i < 200; i++) { var sv = spd((i + 0.5) / 200); tot += sv; if ((i + 0.5) / 200 <= u) cur += sv; }
    var dist = cur / tot * LAP * 0.98, vN = c.P(u), v = spd(u), distReal = cur / tot * KM * 1000;
    var F = 640 - vN * 200 + 16 * c.kp;
    var me = ctr(dist), m2 = ctr(dist + 12), mh = Math.atan2(m2[1] - me[1], m2[0] - me[0]), ch = Math.cos(mh), sh = Math.sin(mh); // 시선은 12m 앞을 향해 부드럽게
    var loc = function (dd, off) { var q = ctr(dd), nx = -Math.sin(q[2]), ny = Math.cos(q[2]); var wx = q[0] + nx * off - me[0], wy = q[1] + ny * off - me[1]; return [wx * ch + wy * sh, -(-wx * sh + wy * ch)]; };
    var pj = function (dd, off, h) { var L2 = loc(dd, off); if (L2[0] < 0.8) return null; return [cx + L2[1] * F / L2[0], hz + (CAM - (h || 0)) * F / L2[0], L2[0]]; };
    // 달리는 시점: 실제 케이던스로 한 걸음마다 위아래로 들썩, 걸음마다 좌우로 살짝 흔들리고 기울어짐
    var cv = d.cad ? d.cad(u) : 0, cadNow = cv > 0 ? (cv < 120 ? cv * 2 : cv) : (150 + vN * 35), stepPh = c.time * cadNow / 60 * Math.PI, bob = Math.abs(Math.sin(stepPh));
    g.save(); g.translate(540 + Math.sin(stepPh / 2) * 7, 900 + (0.5 - bob) * 18 * (0.6 + vN * 0.6)); g.rotate(Math.sin(stepPh / 2) * 0.007); g.translate(-540, -900);
    g.fillStyle = c.fg(0.25); g.fillRect(-200, hz, 1480, 1.5);
    for (var s2 = 0; s2 < 120; s2++) {
      var sd = Math.sin(s2 * 91.7) * 43758.5, fr = sd - Math.floor(sd), ang = (s2 / 120) * Math.PI * 2;
      if (Math.sin(ang) > 0.55) continue;
      var zz = Math.max(1, 60 - ((dist * 9 + fr * 60) % 60)), r0 = 2.6 + fr * 3, len = 1 + v * 0.9;
      var ex = Math.cos(ang) * r0 * 2.4, ey = Math.sin(ang) * r0 + CAM;
      g.beginPath(); g.moveTo(cx + ex * F / zz, hz + (CAM - ey) * F / zz); g.lineTo(cx + ex * F / (zz + len), hz + (CAM - ey) * F / (zz + len));
      g.strokeStyle = c.fg(0.08 + vN * 0.4 * (1 - zz / 60)); g.lineWidth = 1.2; g.stroke();
    }
    for (var l = 0; l <= 5; l++) {
      var off = (l - 2.5) * LW; g.beginPath(); var st = false;
      for (var z = 0.5; z < 95; z *= 1.05) { var P = pj(dist + z, off); if (!P) { st = false; continue; } if (st) g.lineTo(P[0], P[1]); else { g.moveTo(P[0], P[1]); st = true; } }
      g.strokeStyle = c.fg(l === 2 || l === 3 ? 0.9 : 0.5); g.lineWidth = 1.6; g.stroke();
    }
    for (var m = 0; m < 90; m++) { var dm = Math.floor(dist) + m, A = pj(dm, -1.5 * LW), B = pj(dm, 1.5 * LW); if (!A || !B) continue; g.beginPath(); g.moveTo(A[0], A[1]); g.lineTo(B[0], B[1]); g.strokeStyle = c.fg(Math.min(0.5, 0.7 / Math.sqrt(A[2]))); g.lineWidth = 1.2; g.stroke(); }
    for (var k = 1; k <= 4; k++) {
      var dg = k * LAP / 4; if (dg - dist < 0.8 || dg - dist > 140) continue;
      var a1 = pj(dg, -3.4 * LW), a2 = pj(dg, -3.4 * LW, 3.4), b1 = pj(dg, 3.4 * LW), b2 = pj(dg, 3.4 * LW, 3.4); if (!a1 || !b1 || !a2 || !b2) continue;
      var al = Math.min(1, 6 / a1[2]); g.beginPath(); g.moveTo(a1[0], a1[1]); g.lineTo(a2[0], a2[1]); g.lineTo(b2[0], b2[1]); g.lineTo(b1[0], b1[1]);
      g.strokeStyle = k === 4 ? ACC : c.fg(0.15 + 0.75 * al); g.lineWidth = 1 + 2 * al; g.stroke();
      var fs = Math.max(10, Math.min(240, 1.1 * F / a1[2])); g.font = '500 ' + fs.toFixed(0) + 'px "JetBrains Mono", monospace'; g.textAlign = 'center';
      g.fillStyle = k === 4 ? ACC : c.fg(0.2 + 0.7 * al); g.fillText(k === 4 ? 'FINISH' : (KM * k / 4).toFixed(1) + ' KM', (a2[0] + b2[0]) / 2, a2[1] - fs * 0.3);
    }
    c.kicks(0.9).forEach(function (b) { var A = pj(dist + 1.2 + b.age * (30 + 30 * b.int), -0.5 * LW), B = pj(dist + 1.2 + b.age * (30 + 30 * b.int), 0.5 * LW); if (!A || !B) return; g.beginPath(); g.moveTo(A[0], A[1]); g.lineTo(B[0], B[1]); g.strokeStyle = ACC; g.globalAlpha = (1 - b.age / 0.9) * (0.4 + 0.6 * b.v); g.lineWidth = 3; g.stroke(); g.globalAlpha = 1; });
    g.restore();
    g.fillStyle = c.bg; g.fillRect(0, 1440, 1080, 480);
    // 메인 숫자: Heros (본 앱 결산과 같은 히어로 숫자)
    g.textAlign = 'left'; g.fillStyle = c.fg(1); g.font = '700 180px RMHelv, Arial, sans-serif';
    try { g.letterSpacing = '-8px'; } catch (e) {}
    g.fillText(c.st.pace, 60, 1636);
    try { g.letterSpacing = '0px'; } catch (e) {}
    g.fillStyle = ACC; g.font = '700 28px RMHelv, Arial, sans-serif'; g.fillText('/KM', 72, 1686);
    var mx = 860, my = 1520, sc = 0.085; g.strokeStyle = c.fg(0.5); g.lineWidth = 1.5; g.beginPath();
    for (var q = 0; q <= 160; q++) { var R5 = rt(q / 160), x5 = mx + R5[0] * 100 * sc * 10, y5 = my + R5[1] * 100 * sc * 10; if (q) g.lineTo(x5, y5); else g.moveTo(x5, y5); } g.stroke();
    var R6 = rt(clamp(dist / LAP, 0, 1)); g.fillStyle = ACC; g.beginPath(); g.arc(mx + R6[0] * 85, my + R6[1] * 85, 7, 0, Math.PI * 2); g.fill();
    g.textAlign = 'right'; g.fillStyle = c.fg(1); g.font = '500 56px "JetBrains Mono", monospace'; g.fillText(String(c.st.hr), 1008, 1660);
    g.fillStyle = c.fg(0.55); g.font = '300 22px "JetBrains Mono", monospace'; g.fillText('BPM · ' + c.st.km + ' KM', 1008, 1694);
    g.textAlign = 'left'; g.fillStyle = c.fg(1); g.font = '700 26px RMHelv, Arial, sans-serif'; g.fillText('MY HEART MADE THIS BEAT', 72, 262);
    g.fillStyle = c.fg(0.55); g.font = '400 24px RMHelv, Arial, sans-serif'; g.fillText(c.sub, 72, 300);
  };
  VIS.track.own = true;
