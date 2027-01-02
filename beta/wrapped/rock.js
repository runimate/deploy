/* 지도(OpenStreetMap)에 그려진 드러난 바위(natural=bare_rock 등)를 산마다 받아 옴.
   RM_ROCK.load(산 목록) → 각 산에 g.rock = { n, d: 바위가 덮은 정도 0~1, hal: 둘레 250m의 바위 밀도, cnt: 구역 수 } */
window.RM_ROCK = (function () {
  'use strict';
  var Z = 14, URL_ = null, TILE = {};
  function url() { var s = window.RM3_SRC; if (s && s.url) return Promise.resolve(s.url); return URL_ || (URL_ = fetch('https://tiles.openfreemap.org/planet').then(function (r) { return r.json(); }).then(function (j) { return j.tiles[0]; })); }
  // 벡터 타일에서 landcover의 바위 구역만 꺼냄 → [[고리…]…], 좌표는 타일 안 0~1
  function parse(buf) {
    var b = new Uint8Array(buf), p = 0, td = new TextDecoder(), out = []; function v() { var r = 0, m = 1, x; do { x = b[p++]; r += (x & 127) * m; m *= 128; } while (x > 127); return r; } function skip(w) { if (w === 0) v(); else if (w === 1) p += 8; else if (w === 5) p += 4; else { var n = v(); p += n; } } function zz(w) { return w % 2 ? -(w + 1) / 2 : w / 2; }
    while (p < b.length) { var t = v(); if (t !== 26) { skip(t & 7); continue; } var n = v(), end = p + n, name = '', F = [], K = [], V = [], ext = 4096;
      while (p < end) { t = v(); var f = t >> 3, q; if (f === 1 || f === 3) { n = v(); var s = td.decode(b.subarray(p, p + n)); p += n; if (f === 1) { name = s; if (s !== 'landcover') p = end; } else K.push(s); } else if (f === 2) { n = v(); F.push([p, p + n]); p += n; } else if (f === 5) ext = v(); else if (f === 4) { n = v(); q = p + n; s = null; while (p < q) { t = v(); if (t >> 3 === 1) { n = v(); s = td.decode(b.subarray(p, p + n)); p += n; } else skip(t & 7); } V.push(s); } else skip(t & 7); }
      if (name !== 'landcover') continue; var back = p;
      F.forEach(function (r) { var rock = false, g = null; p = r[0]; while (p < r[1]) { var t = v(), f = t >> 3, n; if (f === 2) { n = v() + p; while (p < n) { var a = v(), c = v(); if (K[a] === 'class' && V[c] === 'rock') rock = true; } } else if (f === 4) { n = v(); g = [p, p + n]; p += n; } else skip(t & 7); } if (!rock || !g) return;
        var R = [], cur = null, x = 0, y = 0; p = g[0]; while (p < g[1]) { var cm = v(), id = cm & 7, m = cm >> 3; if (id === 7) continue; while (m--) { x += zz(v()); y += zz(v()); if (id === 1) R.push(cur = []); cur.push([x / ext, y / ext]); } } out.push(R); });
      p = back; }
    return out;
  }
  function tile(x, y) { var k = x + ',' + y; return TILE[k] || (TILE[k] = url().then(function (u) { return fetch(u.replace('{z}', Z).replace('{x}', x).replace('{y}', y)); }).then(function (r) { return r.ok && r.status !== 204 ? r.arrayBuffer() : null; }).then(function (b) { return b ? parse(b) : []; }).catch(function () { delete TILE[k]; return []; })); }
  function blur(A, n, r) { for (var pass = 0; pass < 2; pass++) for (var ax = 0; ax < 2; ax++) { var B = new Float32Array(A.length), s0 = ax ? n : 1, s1 = ax ? 1 : n; for (var j = 0; j < n; j++) { var sum = 0, o = j * s1, i; for (i = -r; i <= r; i++) sum += A[o + Math.max(0, Math.min(n - 1, i)) * s0]; for (i = 0; i < n; i++) { B[o + i * s0] = sum / (2 * r + 1); sum += A[o + Math.min(n - 1, i + r + 1) * s0] - A[o + Math.max(0, i - r) * s0]; } } A = B; } return A; }
  function one(g) {
    var R = g.rockR || Math.min(g.Rm, 3600), N = Math.pow(2, Z), la = g.at[0] * Math.PI / 180, X = (g.at[1] + 180) / 360 * N, Y = (1 - Math.log(Math.tan(la) + 1 / Math.cos(la)) / Math.PI) / 2 * N, m = 40075017 * Math.cos(la) / N, r = R / m, P = [], n = g.rockN || 256;
    for (var x = Math.floor(X - r); x <= Math.floor(X + r); x++) for (var y = Math.floor(Y - r); y <= Math.floor(Y + r); y++) if (!g.near || g.near[x + ',' + y]) P.push((function (x, y) { return tile(x, y).then(function (T) { return [x, y, T]; }); })(x, y));
    return Promise.all(P).then(function (T) { var cv = document.createElement('canvas'), c = cv.getContext('2d', { willReadFrequently: true }), cnt = 0; cv.width = cv.height = n; c.lineJoin = 'round'; c.lineWidth = n / (2 * R) * 22; // 작은 바위도 보이게 둘레로 11m씩
      T.forEach(function (q) { q[2].forEach(function (rings) { var hit = false; c.beginPath(); rings.forEach(function (g2) { g2.forEach(function (p, i) { var a = ((q[0] + p[0] - X) / r + 1) / 2 * n, b = ((Y - q[1] - p[1]) / r + 1) / 2 * n; if (g.rockR || Math.hypot(a / n - 0.5, b / n - 0.5) < 0.5) hit = true; if (i) c.lineTo(a, b); else c.moveTo(a, b); }); c.closePath(); }); if (hit) { cnt++; c.fill('evenodd'); c.stroke(); } }); });
      var I = c.getImageData(0, 0, n, n).data, D = new Float32Array(n * n), i, s = 0; for (i = 0; i < D.length; i++) { D[i] = I[i * 4 + 3] / 255; s += D[i]; } g.rock = { n: n, R: R, cnt: cnt, lev: Math.min(1, cnt / 14) * Math.min(1, s / D.length * 100 / 0.35), pct: s / D.length * 100, d: blur(D, n, 1), hal: blur(D, n, Math.round(180 / (2 * R) * n)) }; });
  }
  // u, v: 산 가운데에서 동쪽·북쪽으로 몇 m
  function at(g, u, v) { var k = g.rock; if (!k) return null; var a = (u / k.R + 1) / 2 * k.n - 0.5, b = (v / k.R + 1) / 2 * k.n - 0.5, i = Math.floor(a), j = Math.floor(b); if (i < 0 || j < 0 || i >= k.n - 1 || j >= k.n - 1) return null; a -= i; b -= j; var o = j * k.n + i; function s(A) { return (A[o] * (1 - a) + A[o + 1] * a) * (1 - b) + (A[o + k.n] * (1 - a) + A[o + k.n + 1] * a) * b; } return [s(k.d), s(k.hal)]; }
  return { load: function (L) { return Promise.all(L.map(function (g) { return g.at ? one(g).catch(function () {}) : null; })).then(function () { return L; }); }, at: at, one: one, setZ: function (z) { Z = z; TILE = {}; } };
})();
