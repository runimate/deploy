/* 3D 달리기 — 실제 지도. 달린 코스(위도·경도) 둘레의 지도 조각을 받아 run3d.js가 그릴 도시 자료로 바꿈
   RM3_MAP.load({ ll: [[위도, 경도], ...] 또는 way: 대충 찍은 지점들(예시용, 실제 길을 따라 이음), small: 휴대폰 여부, say(진행 글자) }) → Promise<도시 자료>
   지도 재료(무료, 출처 표기 필수): 도로·건물·물·숲 = OpenFreeMap(OpenMapTiles, OpenStreetMap) / 높낮이 = Terrain Tiles(Mapzen, AWS)
   받는 곳에는 동네 위치(지도 조각 번호)만 가고 코스 자체는 이 기기 밖으로 나가지 않음 */
(function () {
  'use strict';
  var SRC = window.RM3_SRC || { tiles: 'https://tiles.openfreemap.org/planet', dem: 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png' };
  function cl(x, a, b) { return Math.min(b, Math.max(a, x)); }
  function mix(a, b, u) { return a + (b - a) * u; }
  function sm(x) { x = cl(x, 0, 1); return x * x * (3 - 2 * x); }
  function rnd(a, b) { var x = Math.sin(a * 127.1 + (b || 0) * 311.7 + 13.7) * 43758.5453; return x - Math.floor(x); }
  function mx(lon) { return (lon + 180) / 360; }
  function my(lat) { var r = lat * Math.PI / 180; return (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2; }
  function Pbf(b) { this.b = b; this.p = 0; this.e = b.length; this.d = new DataView(b.buffer, b.byteOffset, b.byteLength); }
  Pbf.prototype.v = function () { var r = 0, m = 1, x; do { x = this.b[this.p++]; r += (x & 127) * m; m *= 128; } while (x > 127); return r; };
  Pbf.prototype.skip = function (w) { if (w === 0) this.v(); else if (w === 1) this.p += 8; else if (w === 5) this.p += 4; else if (w === 2) { var n = this.v(); this.p += n; } else throw new Error('pbf'); };
  function utf(b, a, e) { return new TextDecoder().decode(b.subarray(a, e)); }
  function readTile(buf, want, cb) {
    var P = new Pbf(new Uint8Array(buf)), b = P.b;
    while (P.p < P.e) {
      var t = P.v(); if (t !== 26) { P.skip(t & 7); continue; }
      var end = P.v() + P.p, name = '', keys = [], vals = [], feats = [], ext = 4096;
      while (P.p < end) {
        var k = P.v(), f = k >> 3, n;
        if (f === 1) { n = P.v(); name = utf(b, P.p, P.p + n); P.p += n; if (!want[name] && P.p < end) { /* 이름이 먼저 오면 바로 건너뜀 */ P.p = end; } }
        else if (f === 2) { n = P.v(); feats.push([P.p, P.p + n]); P.p += n; }
        else if (f === 3) { n = P.v(); keys.push(utf(b, P.p, P.p + n)); P.p += n; }
        else if (f === 4) {
          var ve = P.v() + P.p, val = null;
          while (P.p < ve) { var q = P.v(), g = q >> 3; if (g === 1) { n = P.v(); val = utf(b, P.p, P.p + n); P.p += n; } else if (g === 2) { val = P.d.getFloat32(P.p, true); P.p += 4; } else if (g === 3) { val = P.d.getFloat64(P.p, true); P.p += 8; } else if (g === 6) { n = P.v(); val = n % 2 ? -(n + 1) / 2 : n / 2; } else val = P.v(); }
          vals.push(val);
        } else if (f === 5) ext = P.v(); else P.skip(k & 7);
      }
      if (!want[name]) continue;
      feats.forEach(function (F) {
        var props = {}, type = 0, geo = null; P.p = F[0];
        while (P.p < F[1]) { var k = P.v(), f = k >> 3; if (f === 2) { var e2 = P.v() + P.p; while (P.p < e2) { var a = P.v(), v = P.v(); props[keys[a]] = vals[v]; } } else if (f === 3) type = P.v(); else if (f === 4) { geo = P.v() + P.p; geo = [P.p, geo]; P.p = geo[1]; } else P.skip(k & 7); }
        if (!geo) return;
        var rings = [], cur = null, x = 0, y = 0; P.p = geo[0];
        while (P.p < geo[1]) {
          var c = P.v(), id = c & 7, m = c >> 3;
          if (id === 7) { if (cur) cur.push([cur[0][0], cur[0][1]]); continue; }
          while (m--) { var dx = P.v(), dy = P.v(); x += dx % 2 ? -(dx + 1) / 2 : dx / 2; y += dy % 2 ? -(dy + 1) / 2 : dy / 2; if (id === 1) { cur = [[x, y]]; rings.push(cur); } else cur.push([x, y]); }
        }
        cb(name, props, type, rings, ext);
      });
      P.p = end;
    }
  }

  /* ---------- 받기 ---------- */
  var tileURL = null;
  function getURL() { return tileURL || (tileURL = SRC.url ? Promise.resolve(SRC.url) : fetch(SRC.tiles).then(function (r) { if (!r.ok) throw new Error('tilejson ' + r.status); return r.json(); }).then(function (j) { return j.tiles[0]; }).catch(function (e) { tileURL = null; throw e; })); }
  function pool(list, n, fn) { var i = 0; function next() { if (i >= list.length) return Promise.resolve(); var k = i++; return fn(list[k], k).then(next); } return Promise.all(list.slice(0, n).map(next)); }
  function fill(u, z, x, y) { return u.replace('{z}', z).replace('{x}', x).replace('{y}', y); }
  function demOf(G, z, box) { // 높낮이 조각 → 미터 좌표로 해발을 묻는 함수
    var n = Math.pow(2, z), x0 = Math.floor((box[0] / G.M + G.cx) * n), x1 = Math.floor((box[1] / G.M + G.cx) * n), y0 = Math.floor((G.cy - box[3] / G.M) * n), y1 = Math.floor((G.cy - box[2] / G.M) * n), nx = x1 - x0 + 1, ny = y1 - y0 + 1, W = nx * 256, H = ny * 256, cv = document.createElement('canvas'), ok = 0, list = [];
    cv.width = W; cv.height = H; var c = cv.getContext('2d', { willReadFrequently: true }); for (var j = 0; j < ny; j++) for (var i = 0; i < nx; i++) list.push([i, j]);
    return Promise.all(list.map(function (q) { return new Promise(function (res) { var im = new Image(), done = false, fin = function (g) { if (done) return; done = true; if (g) { c.drawImage(im, q[0] * 256, q[1] * 256); ok++; } res(); }; im.crossOrigin = 'anonymous'; im.onload = function () { fin(true); }; im.onerror = function () { fin(false); }; setTimeout(function () { fin(false); }, 12000); im.src = fill(SRC.dem, z, ((x0 + q[0]) % n + n) % n, y0 + q[1]); }); })).then(function () {
      if (ok < list.length) return null; var d = c.getImageData(0, 0, W, H).data;
      return function (x, y) { var u = cl(((x / G.M + G.cx) * n - x0) * 256 - 0.5, 0, W - 1.001), v = cl(((G.cy - y / G.M) * n - y0) * 256 - 0.5, 0, H - 1.001), a = Math.floor(u), b = Math.floor(v); u -= a; v -= b; function h(i, j) { var k = ((b + j) * W + a + i) * 4; return d[k] * 256 + d[k + 1] + d[k + 2] / 256 - 32768; } return mix(mix(h(0, 0), h(1, 0), u), mix(h(0, 1), h(1, 1), u), v); };
    }).catch(function () { return null; });
  }
  function nameOf(lat, lon) { // 가장 가까운 도시 이름
    return getURL().then(function (url) { var n = 256, x = mx(lon) * n, y = my(lat) * n; return fetch(fill(url, 8, Math.floor(x), Math.floor(y))).then(function (r) { return r.arrayBuffer(); }).then(function (b) {
      var best = null, km = 40075 / n * Math.cos(lat * Math.PI / 180); readTile(b, { place: 1 }, function (name, p, type, g, ext) { var w = { city: 1, town: 2.2, village: 5 }[p.class]; if (!w || !g[0]) return; var d = Math.hypot(Math.floor(x) + g[0][0][0] / ext - x, Math.floor(y) + g[0][0][1] / ext - y) * km * w + 2 * w; if (!best || d < best.d) best = { d: d, n: p['name:en'] || p.name_en || p['name:latin'] || p.name }; });
      return best && best.d < 90 ? String(best.n || '').replace(/-(si|gun|gu)$/i, '').toUpperCase().slice(0, 14) : '';
    }); }).catch(function () { return ''; });
  }

  /* ---------- 칸 나눠 찾기 ---------- */
  function Grid(s) { this.s = s; this.m = new Map(); }
  Grid.prototype.key = function (i, j) { return i * 65536 + j; };
  Grid.prototype.add = function (x0, y0, x1, y1, o) { for (var i = Math.floor(x0 / this.s); i <= Math.floor(x1 / this.s); i++) for (var j = Math.floor(y0 / this.s); j <= Math.floor(y1 / this.s); j++) { var k = this.key(i, j), a = this.m.get(k); if (a) a.push(o); else this.m.set(k, [o]); } };
  Grid.prototype.near = function (x, y, r, fn) { var seen = r > 0 ? new Set() : null; for (var i = Math.floor((x - r) / this.s); i <= Math.floor((x + r) / this.s); i++) for (var j = Math.floor((y - r) / this.s); j <= Math.floor((y + r) / this.s); j++) { var a = this.m.get(this.key(i, j)); if (a) for (var k = 0; k < a.length; k++) { if (seen) { if (seen.has(a[k])) continue; seen.add(a[k]); } fn(a[k]); } } };
  function inside(p, x, y) { for (var i = 0, j = p.length - 1, c = false; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; }
  function toSeg(x, y, a, b) { var dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy, t = l ? cl(((x - a[0]) * dx + (y - a[1]) * dy) / l, 0, 1) : 0; return [a[0] + dx * t, a[1] + dy * t, t, Math.hypot(a[0] + dx * t - x, a[1] + dy * t - y)]; }
  function even(P, st) { var L = [0], i; for (i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); var len = L[P.length - 1], n = Math.max(2, Math.round(len / st)), o = [], j = 1; for (i = 0; i <= n; i++) { var s = len * i / n; while (j < P.length - 1 && L[j] < s) j++; var u = cl((s - L[j - 1]) / (L[j] - L[j - 1] || 1), 0, 1), a = P[j - 1], b = P[j]; o.push(a.map(function (v, k) { return mix(v, b[k], u); })); } return o; }
  function blur(P, r, times) { for (var t = 0; t < times; t++) P = P.map(function (p, i) { var o = p.map(function () { return 0; }), w = 0; for (var j = -r; j <= r; j++) { var q = P[cl(i + j, 0, P.length - 1)], k = r + 1 - Math.abs(j); w += k; for (var d = 0; d < o.length; d++) o[d] += q[d] * k; } return o.map(function (v) { return v / w; }); }); return P; }

  var CLS = { motorway: 15, trunk: 14, primary: 14, secondary: 12, tertiary: 9, minor: 6, service: 4, track: 3, path: 3, busway: 7, raceway: 8 };

  function load(opt) {
    var say = opt.say || function () {}, small = !!opt.small, src = opt.ll || opt.way, la = 0, lo = 0; src.forEach(function (q) { la += q[0] / src.length; lo += q[1] / src.length; });
    var G = { cx: mx(lo), cy: my(la), M: 40075016.68 * Math.cos(la * Math.PI / 180) }, raw = src.map(function (q) { return [(mx(q[1]) - G.cx) * G.M, (G.cy - my(q[0])) * G.M]; });
    raw = raw.filter(function (p, i) { return !i || Math.hypot(p[0] - raw[i - 1][0], p[1] - raw[i - 1][1]) > 0.5; });
    var len = 0; raw.forEach(function (p, i) { if (i) len += Math.hypot(p[0] - raw[i - 1][0], p[1] - raw[i - 1][1]); }); if (!(len > 300)) return Promise.reject(new Error('short'));
    var Z = 14, n = Math.pow(2, Z), T = G.M / n, along = even(raw, 150), tiles = {}, PAD = small ? 950 : 1500;
    along.forEach(function (p) { var tx = (p[0] / G.M + G.cx) * n, ty = (G.cy - p[1] / G.M) * n, r = PAD / T; for (var i = Math.floor(tx - r); i <= Math.floor(tx + r); i++) for (var j = Math.floor(ty - r); j <= Math.floor(ty + r); j++) { var d = Math.hypot(Math.max(i - tx, 0, tx - i - 1), Math.max(j - ty, 0, ty - j - 1)) * T, k = i + ',' + j; if (d < PAD && (!tiles[k] || tiles[k][2] > d)) tiles[k] = [i, j, d]; } });
    var list = Object.keys(tiles).map(function (k) { return tiles[k]; }).sort(function (a, b) { return a[2] - b[2]; }).slice(0, small ? 40 : 72), B = [1e9, -1e9, 1e9, -1e9]; // 지도 범위
    list.forEach(function (q) { var x0 = (q[0] / n - G.cx) * G.M, y1 = (G.cy - q[1] / n) * G.M; B = [Math.min(B[0], x0), Math.max(B[1], x0 + T), Math.min(B[2], y1 - T), Math.max(B[3], y1)]; });
    var got = 0, bufs = [], zN = Math.max(B[1] - B[0], B[3] - B[2]) > 26000 ? 11 : 12;
    say('MAP 0/' + list.length);
    return Promise.all([
      getURL().then(function (url) { return pool(list, 8, function (q, k) { return fetch(fill(url, Z, q[0], q[1])).then(function (r) { if (r.status === 204 || r.status === 404) return null; if (!r.ok) throw new Error('tile ' + r.status); return r.arrayBuffer(); }).then(function (b) { got++; say('MAP ' + got + '/' + list.length); if (b && b.byteLength) bufs[k] = b; }).catch(function (e) { console.warn(e); }); }); }),
      demOf(G, zN, [B[0] - 400, B[1] + 400, B[2] - 400, B[3] + 400]), demOf(G, 9, [B[0] - 14000, B[1] + 14000, B[2] - 14000, B[3] + 14000]), nameOf(la, lo)
    ]).then(function (r) { if (got < list.length * 0.6 || !bufs.some(Boolean)) throw new Error('map tiles ' + got + '/' + list.length); say('BUILDING CITY'); return new Promise(function (ok) { setTimeout(ok, 30); }).then(function () { return build(opt, G, raw, list, bufs, r[1], r[2], B, T, n, r[3], small); }); });
  }

  function build(opt, G, raw, list, bufs, dem, far, B, T, n, name, small) {
    var t0 = performance.now(), blds = [], lines = [], water = [], green = [], wood = [], i, j, k;
    list.forEach(function (q, ti) {
      if (!bufs[ti]) return;
      function px(p, e) { return [((q[0] + p[0] / e) / n - G.cx) * G.M, (G.cy - (q[1] + p[1] / e) / n) * G.M]; }
      function cut(a, b, e) { var t0 = 0, t1 = 1, dx = b[0] - a[0], dy = b[1] - a[1], P = [-dx, dx, -dy, dy], Q = [a[0], e - a[0], a[1], e - a[1]]; for (var i = 0; i < 4; i++) { if (P[i] === 0) { if (Q[i] < 0) return null; } else { var r = Q[i] / P[i]; if (P[i] < 0) { if (r > t1) return null; if (r > t0) t0 = r; } else { if (r < t0) return null; if (r < t1) t1 = r; } } } return [[a[0] + dx * t0, a[1] + dy * t0], [a[0] + dx * t1, a[1] + dy * t1]]; }
      try {
        readTile(bufs[ti], { building: 1, transportation: 1, water: 1, landcover: 1, park: 1 }, function (layer, pr, type, rings, ext) {
          if (layer === 'building') {
            var o = rings[0]; if (type !== 3 || !o || o.length < 4 || pr.hide_3d) return; if (o[0][0] < 0 || o[0][1] < 0 || o[0][0] >= ext || o[0][1] >= ext) return;
            rings.forEach(function (o) { var A = 0, p = [], a; for (var i = 0; i < o.length - 1; i++) { A += o[i][0] * o[i + 1][1] - o[i + 1][0] * o[i][1]; a = px(o[i], ext); if (p.length && Math.hypot(a[0] - p[p.length - 1][0], a[1] - p[p.length - 1][1]) < 1.2) continue; p.push(a); } if (A <= 0 || p.length < 3) return; // 구멍은 건너뜀
              A = 0; for (i = 0; i < p.length; i++) { a = p[(i + 1) % p.length]; A += p[i][0] * a[1] - a[0] * p[i][1]; } if (A < 0) { p.reverse(); A = -A; } A /= 2; if (A < 18) return; var h = +(pr.render_height != null ? pr.render_height : pr.height) || 0, m = +(pr.render_min_height || 0); if (h <= 5.01) h = 5.5 + 5 * rnd(p[0][0], p[0][1]) + Math.min(5, A / 250); blds.push({ p: p, h: Math.max(3, h - m), m: m, A: A, x: p[0][0], y: p[0][1] }); }); return;
          }
          if (layer === 'transportation') {
            if (type !== 2) return; var c = String(pr.class || '').replace('_construction', ''), w = CLS[c]; if (!w || pr.brunnel === 'tunnel') return; if (pr.ramp) w = Math.min(w, 7); var cyc = pr.subclass === 'cycleway' || pr.bicycle === 'designated';
            rings.forEach(function (r) { var cur = null; for (var i = 0; i < r.length - 1; i++) { var s = cut(r[i], r[i + 1], ext); if (!s) { cur = null; continue; } var a = px(s[0], ext), b = px(s[1], ext); if (!cur || Math.hypot(cur[cur.length - 1][0] - a[0], cur[cur.length - 1][1] - a[1]) > 0.6) { cur = [a]; lines.push({ p: cur, w: w, c: c, br: pr.brunnel === 'bridge', cyc: cyc, steps: pr.subclass === 'steps' }); } cur.push(b); } }); return;
          }
          if (type !== 3) return; var polys = rings.map(function (r) { return r.map(function (p) { return px(p, ext); }); });
          if (layer === 'water') { if (pr.brunnel !== 'tunnel') water.push(polys); } else if (pr.class === 'wood' || pr.class === 'forest') wood.push(polys); else if (layer === 'park' || /grass|farmland|wetland/.test(pr.class || '')) green.push(polys);
        });
      } catch (e) { console.warn('tile', e); }
    }); bufs.length = 0;

    /* 물·풀·숲을 한 장의 그림으로 (땅 색과 물가를 가르는 데 씀) */
    var SX = B[1] - B[0], SY = B[3] - B[2], res = Math.max(small ? 3 : 2, Math.max(SX, SY) / (small ? 2048 : 4096)), MW = Math.ceil(SX / res), MH = Math.ceil(SY / res), mc = document.createElement('canvas'); mc.width = MW; mc.height = MH;
    var c = mc.getContext('2d', { willReadFrequently: true }); c.fillStyle = '#000'; c.fillRect(0, 0, MW, MH);
    function draw(L, col) { c.fillStyle = col; L.forEach(function (P) { c.beginPath(); P.forEach(function (r) { r.forEach(function (p, i) { var x = (p[0] - B[0]) / res, y = (B[3] - p[1]) / res; if (i) c.lineTo(x, y); else c.moveTo(x, y); }); c.closePath(); }); c.fill('evenodd'); }); }
    draw(green, '#00ff00'); draw(wood, '#00ffff'); draw(water, '#ff0000'); var md = c.getImageData(0, 0, MW, MH).data;
    function cover(x, y, ch) { var a = Math.floor((x - B[0]) / res), b = Math.floor((B[3] - y) / res); return a >= 0 && b >= 0 && a < MW && b < MH && md[(b * MW + a) * 4 + ch] > 127; }
    function wet(x, y) { return cover(x, y, 0); }

    /* 땅 높이: 그물 하나로 통일해서 길과 건물이 땅에 정확히 붙게 */
    var st = Math.max(24, Math.max(SX, SY) / (small ? 260 : 380)), NX = Math.ceil(SX / st) + 1, NY = Math.ceil(SY / st) + 1, H = new Float32Array(NX * NY), W = new Uint8Array(NX * NY), LV = null;
    for (j = 0; j < NY; j++) for (i = 0; i < NX; i++) { var X = B[0] + i * st, Y = B[2] + j * st; H[j * NX + i] = dem ? dem(X, Y) : 0; W[j * NX + i] = wet(X, Y) ? 1 : 0; }
    function box(A, r) { var o = new Float32Array(A.length), i, j, s, a; for (j = 0; j < NY; j++) { s = 0; for (i = -r; i < NX; i++) { if (i + r < NX) s += A[j * NX + i + r]; if (i - r - 1 >= 0) s -= A[j * NX + i - r - 1]; if (i >= 0) { a = Math.min(NX - 1, i + r) - Math.max(0, i - r) + 1; o[j * NX + i] = s / a; } } } var q = new Float32Array(A.length); for (i = 0; i < NX; i++) { s = 0; for (j = -r; j < NY; j++) { if (j + r < NY) s += o[(j + r) * NX + i]; if (j - r - 1 >= 0) s -= o[(j - r - 1) * NX + i]; if (j >= 0) { a = Math.min(NY - 1, j + r) - Math.max(0, j - r) + 1; q[j * NX + i] = s / a; } } } return q; }
    var rb = Math.max(1, Math.round(38 / st)); H = box(box(H, rb), rb); // 위성 높이의 건물 자국을 폄
    var wa = [], anyW = W.some(Boolean); // 물 높이: 둘레 물의 낮은 쪽으로 고르게
    if (anyW) { var num = new Float32Array(H.length), den = new Float32Array(H.length); for (k = 0; k < H.length; k++) if (W[k]) { num[k] = H[k]; den[k] = 1; } var rw = Math.max(2, Math.round(260 / st)); num = box(box(num, rw), rw); den = box(box(den, rw), rw); LV = new Float32Array(H.length); for (k = 0; k < H.length; k++) LV[k] = den[k] > 1e-4 ? num[k] / den[k] - 1.2 : -999; for (k = 0; k < H.length; k++) if (LV[k] > -900 && H[k] < LV[k] + 1.4 && den[k] > 0.004) H[k] = LV[k] + 1.4; }
    var base = 1e9; even(raw, 60).forEach(function (p) { base = Math.min(base, at0(H, p[0], p[1])); }); for (k = 0; k < H.length; k++) { H[k] -= base; if (LV && LV[k] > -900) LV[k] -= base; }
    function at0(A, x, y) { var u = cl((x - B[0]) / st, 0, NX - 1.001), v = cl((y - B[2]) / st, 0, NY - 1.001), a = Math.floor(u), b = Math.floor(v), k = b * NX + a; u -= a; v -= b; return u > v ? A[k] + (A[k + 1] - A[k]) * u + (A[k + NX + 1] - A[k + 1]) * v : A[k] + (A[k + NX + 1] - A[k + NX]) * u + (A[k + NX] - A[k]) * v; }
    function hAt(x, y) { return at0(H, x, y); }
    function lvAt(x, y) { var v = LV ? at0(LV, x, y) : -999; return v > -900 ? v : hAt(x, y) - 1.5; }

    /* 다리: 이어진 조각을 하나로 잇고 가운데를 들어 올림 */
    var ends = {}, brs = lines.filter(function (l) { return l.br; }), roads = lines.filter(function (l) { return !l.br; }); function ek(p, c) { return c + Math.round(p[0] / 2) + ',' + Math.round(p[1] / 2); }
    brs.forEach(function (l) { [0, 1].forEach(function (e) { var k = ek(e ? l.p[l.p.length - 1] : l.p[0], l.c); (ends[k] = ends[k] || []).push(l); }); });
    var used = new Set(), chains = []; brs.forEach(function (l) { if (used.has(l)) return; used.add(l); var p = l.p.slice(); [0, 1].forEach(function (e) { for (var g = 0; g < 200; g++) { var tip = e ? p[p.length - 1] : p[0], L = (ends[ek(tip, l.c)] || []).filter(function (o) { return !used.has(o); }); if (L.length !== 1) break; var o = L[0], q = o.p.slice(); used.add(o); if (Math.hypot(q[0][0] - tip[0], q[0][1] - tip[1]) > Math.hypot(q[q.length - 1][0] - tip[0], q[q.length - 1][1] - tip[1])) q.reverse(); if (e) p = p.concat(q.slice(1)); else p = q.slice(1).reverse().concat(p); } }); chains.push({ p: p, w: l.w, c: l.c, cyc: l.cyc }); });
    chains.forEach(function (l) { var P = even(l.p, 14), n = P.length - 1, L = 0, hA = hAt(P[0][0], P[0][1]), hB = hAt(P[n][0], P[n][1]), over = 0; for (var i = 1; i <= n; i++) L += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); P.forEach(function (p) { if (wet(p[0], p[1])) over++; }); var ramp = Math.min(130, L * 0.35), up = L < 45 ? 0.4 : cl(L * 0.03, 2, over > 6 ? 12 : 7.5); l.L = L; l.wet = over / (n + 1); l.p = P.map(function (p, i) { var s = L * i / n, g = mix(hA, hB, i / n) + up * sm(Math.min(s, L - s) / ramp); return [p[0], p[1], Math.max(g, over > 6 && Math.min(s, L - s) > ramp ? lvAt(p[0], p[1]) + 9 : -99)]; }); });

    /* 길 조각 찾기표 */
    var SG = new Grid(50), segs = []; function addSeg(a, b, l, br, za, zb) { var o = { a: a, b: b, w: l.w, c: l.c, br: br, za: za, zb: zb, cyc: l.cyc, id: segs.length }; segs.push(o); SG.add(Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1]), o); }
    roads.forEach(function (l) { for (var i = 0; i < l.p.length - 1; i++) addSeg(l.p[i], l.p[i + 1], l, false, 0, 0); }); chains.forEach(function (l) { for (var i = 0; i < l.p.length - 1; i++) addSeg(l.p[i], l.p[i + 1], l, true, l.p[i][2], l.p[i + 1][2]); });
    if (opt.way) raw = follow(raw, segs) || raw;

    /* 코스를 길에 맞춤: 가까움·방향·이어짐을 함께 봐서 가장 그럴듯한 길을 고름 (비터비) */
    var len = 0; raw.forEach(function (p, i) { if (i) len += Math.hypot(p[0] - raw[i - 1][0], p[1] - raw[i - 1][1]); });
    var step = Math.max(10, len / 5000), S = even(raw, step), RAD = 34, prev = null, back = [];
    S.forEach(function (p, i) {
      var a = S[Math.max(0, i - 2)], b = S[Math.min(S.length - 1, i + 2)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, C = [{ x: p[0], y: p[1], s: null, e: wet(p[0], p[1]) ? 16 : 7 }]; dx /= l; dy /= l;
      SG.near(p[0], p[1], RAD, function (g) { var q = toSeg(p[0], p[1], g.a, g.b); if (q[3] > RAD) return; var gx = g.b[0] - g.a[0], gy = g.b[1] - g.a[1], gl = Math.hypot(gx, gy) || 1, cs = Math.abs(gx * dx + gy * dy) / gl; C.push({ x: q[0], y: q[1], t: q[2], s: g, e: q[3] * q[3] / 220 + 5 * (1 - cs) + (g.c === 'motorway' ? 9 : g.c === 'trunk' ? 2 : g.w >= 9 ? 0.5 : g.c === 'service' ? 0.5 : 0) }); });
      C.sort(function (a, b) { return a.e - b.e; }); if (C.length > 9) C.length = 9;
      if (!prev) C.forEach(function (o) { o.v = o.e; o.f = -1; }); else C.forEach(function (o) { o.v = 1e12; prev.forEach(function (q, k) { var d = Math.hypot(o.x - q.x, o.y - q.y), t = Math.min(30, Math.pow((d - step) / 7, 2) * 0.5); if (o.s !== q.s) { if (!o.s || !q.s) t += 2; else { t += touch(o.s, q.s) ? 0.15 : 1.6; if (o.s.br !== q.s.br) t += touch(o.s, q.s) ? 0.2 : 5; } } var v = q.v + t + o.e; if (v < o.v) { o.v = v; o.f = k; } }); });
      back.push(C); prev = C;
    });
    function touch(a, b) { return [[a.a, b.a], [a.a, b.b], [a.b, b.a], [a.b, b.b]].some(function (q) { return Math.abs(q[0][0] - q[1][0]) + Math.abs(q[0][1] - q[1][1]) < 3; }); }
    var m = [], bi = 0; back[back.length - 1].forEach(function (o, k, C) { if (o.v < C[bi].v) bi = k; }); for (i = back.length - 1; i >= 0; i--) { var o = back[i][bi]; m[i] = o; bi = o.f; }
    var side = m.map(function (o, i) { if (!o.s) return 0; var p = S[i], a = m[Math.max(0, i - 1)], b = m[Math.min(m.length - 1, i + 1)]; return Math.sign((b.x - a.x) * (p[1] - o.y) - (b.y - a.y) * (p[0] - o.x)); }), hit = m.filter(function (o) { return o.s; }).length / m.length;
    var Q = m.map(function (o, i) { var x = o.x, y = o.y, z = -999, kind = 0; if (o.s) { kind = o.s.br ? 2 : o.s.c === 'path' || o.s.c === 'track' ? 1 : 0; if (o.s.br) z = mix(o.s.za, o.s.zb, o.t); if (o.s.w >= 9) { var v = 0; for (var j = -12; j <= 12; j++) v += side[cl(i + j, 0, m.length - 1)]; var a = m[Math.max(0, i - 1)], b = m[Math.min(m.length - 1, i + 1)], dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1, f = (o.s.br ? o.s.w / 2 - 2 : o.s.w / 2 + 2) * (v > 0 ? 1 : -1); x -= dy / l * f; y += dx / l * f; } } if (z < -900) z = Math.max(hAt(x, y), wet(x, y) ? lvAt(x, y) + 2 : -99); return [x, y, z, kind === 2 ? 1 : 0, kind === 1 ? 1 : 0]; });
    Q = blur(Q, 2, 2);
    // 출발·도착 가리기: 처음과 끝을 180~320m 잘라 냄
    if (!opt.way) { var tr = Math.min(len * 0.15, 180 + 140 * rnd(raw[0][0], raw[0][1])), ct = Math.round(tr / step); Q = Q.slice(ct, Q.length - ct); }
    var R = blur(even(Q, 3), 3, 1), tag = []; R.forEach(function (p) { if (p[3] < 0.5) p[2] = Math.max(p[2], hAt(p[0], p[1])); p[2] += 0; });
    var RG = new Grid(120); R.forEach(function (p, i) { p.i = i; if (i % 6 === 0) RG.add(p[0], p[1], p[0], p[1], p); }); function toRoute(x, y, r) { var d = 1e9; RG.near(x, y, r, function (p) { d = Math.min(d, Math.hypot(p[0] - x, p[1] - y)); }); return d; }

    /* 코스와 겹치는 다리: 머리 위로 너무 낮으면 들어 올리고, 같은 높이로 나란하면 코스에 맞춤 */
    chains.forEach(function (l) {
      l.p = even(l.p, 7); for (var pass = 0; pass < 2; pass++) { var P = l.p, H0 = P.map(function (p) { var b = null, bd = l.w / 2 + 5; RG.near(p[0], p[1], bd, function (q) { var d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (d < bd) { bd = d; b = p[2] - q[2]; } }); return b; });
      var off = H0.map(function (h, i) { if (h === null) return null; var v = []; for (var j = Math.max(0, i - 8); j <= Math.min(H0.length - 1, i + 8); j++) if (H0[j] !== null) v.push(H0[j]); v.sort(function (a, b) { return a - b; }); var md = v[v.length >> 1]; return md > 2.6 ? Math.max(0, 5.6 - h) : md > -2.6 ? -0.12 - h : Math.min(0, -4.5 - h); });
      if (!off.some(function (o) { return o; })) return;
      l.p = P.map(function (p, i) { if (off[i] !== null) return [p[0], p[1], p[2] + off[i]]; var best = 0, bj = 99; for (var j = Math.max(0, i - 24); j <= Math.min(P.length - 1, i + 24); j++) if (off[j] !== null && Math.abs(j - i) < bj) { bj = Math.abs(j - i); best = off[j]; } return [p[0], p[1], p[2] + best * sm(1 - bj / 24)]; }); } });

    /* 건물: 코스 가까운 것부터, 먼 곳은 큰 것만. 코스가 지나가는 자리의 건물은 뺌 */
    var seenB = new Set(), cand = []; blds.forEach(function (o) { var key = Math.round(o.x) + ',' + Math.round(o.y) + ',' + o.p.length; if (seenB.has(key)) return; seenB.add(key); var d = Math.min(900, toRoute(o.x, o.y, 900)); o.d = d; o.v = o.h * Math.sqrt(o.A) / (1 + Math.pow(Math.max(0, d - 120) / 200, 2)); cand.push(o); });
    cand.sort(function (a, b) { return b.v - a.v; }); var budget = small ? 700000 : 1700000, nv = 0, BG = new Grid(60), out = [], hole = 0;
    cand.forEach(function (o) { var c = o.p.length * 9; if (nv + c > budget) return; var x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z = 1e9; o.p.forEach(function (p) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); z = Math.min(z, hAt(p[0], p[1])); }); o.b = [x0, x1, y0, y1]; o.z = z + o.m; if (o.d < 200) BG.add(x0, y0, x1, y1, o); nv += c; out.push(o); });
    var drop = new Set(); R.forEach(function (p, i) { if (i % 2) return; [[0, 0], [1.3, 0], [-1.3, 0], [0, 1.3], [0, -1.3]].forEach(function (e) { BG.near(p[0] + e[0], p[1] + e[1], 0, function (o) { if (!drop.has(o) && p[2] + 2.5 > o.z && p[2] < o.z + o.h && inside(o.p, p[0] + e[0], p[1] + e[1])) drop.add(o); }); }); });
    out = out.filter(function (o) { return !drop.has(o); }); function inB(x, y, r) { var h = false; BG.near(x, y, r || 0, function (o) { if (h || drop.has(o)) return; if (x > o.b[0] - r && x < o.b[1] + r && y > o.b[2] - r && y < o.b[3] + r) h = true; }); return h; }

    /* 나무·가로등: 지도에 없어서 풀밭·숲·큰길을 따라 채움 */
    var trees = [], lamps = [], TM = small ? 2600 : 6000; function onRoad(x, y) { var h = false; SG.near(x, y, 9, function (g) { if (!h && !g.br && toSeg(x, y, g.a, g.b)[3] < g.w / 2 + 0.8) h = true; }); return h; }
    var tk = new Set(); for (i = 0; i < R.length && trees.length < TM; i += 8) for (var e = 0; e < 14; e++) { var ang = rnd(i, e) * 6.283, d = 7 + 130 * Math.pow(rnd(i, e + 50), 1.6), gx = Math.floor((R[i][0] + Math.cos(ang) * d) / 8), gy = Math.floor((R[i][1] + Math.sin(ang) * d) / 8), key = gx + ',' + gy; if (tk.has(key)) continue; tk.add(key); var x = (gx + 0.2 + 0.6 * rnd(gx, gy)) * 8, y = (gy + 0.2 + 0.6 * rnd(gy, gx)) * 8, wd = cover(x, y, 2), gr = cover(x, y, 1); if (wet(x, y) || rnd(gx + 3, gy) > (wd ? 0.85 : gr ? 0.24 : 0.035) || onRoad(x, y) || toRoute(x, y, 6) < 4.5 || inB(x, y, 2)) continue; trees.push([x, y, hAt(x, y), (wd ? 0.95 : 0.75) + 0.6 * rnd(gx, gy + 9)]); }
    for (i = 0; i < segs.length && trees.length < TM * 1.4; i++) { var g = segs[i]; if (g.br || g.w < 9 || toRoute(g.a[0], g.a[1], 260) > 250) continue; var L = Math.hypot(g.b[0] - g.a[0], g.b[1] - g.a[1]), ux = (g.b[0] - g.a[0]) / L, uy = (g.b[1] - g.a[1]) / L; for (d = 6; d < L; d += 13) for (e = -1; e <= 1; e += 2) { x = g.a[0] + ux * d - uy * e * (g.w / 2 + 1); y = g.a[1] + uy * d + ux * e * (g.w / 2 + 1); if (wet(x, y) || inB(x, y, 1.5) || onRoad(x, y) || toRoute(x, y, 5) < 1.8) continue; trees.push([x, y, hAt(x, y), 0.6 + 0.2 * rnd(i, d)]); } }
    for (i = 6; i < R.length - 6; i += 11) { var p = R[i], q = R[i + 1], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, nx = -(q[1] - p[1]) / l, ny = (q[0] - p[0]) / l, br = p[3] > 0.5; if (!br && cover(p[0], p[1], 2)) continue; x = p[0] - nx * 3.3; y = p[1] - ny * 3.3; if (toRoute(x, y, 5) < 2.4 && false || !br && (inB(x, y, 0.5) || wet(x, y))) continue; lamps.push([x, y, br ? p[2] : hAt(x, y), Math.atan2(q[1] - p[1], q[0] - p[0]) + Math.PI]); }
    trees = trees.map(function (t) { return [t[0], t[1], t[2] - 0.1, t[3]]; });

    /* 하이라이트: 다리 위 → 다리 밑·물가 → 건물 숲 → 높은 곳 → 숲 가운데 서로 다른 세 곳 */
    var CG = new Grid(60); chains.forEach(function (l) { if (l.w >= 6) l.p.forEach(function (p) { CG.add(p[0], p[1], p[0], p[1], p); }); });
    var N = R.length, LEN = 0, D = R.map(function (p, i) { return i ? LEN += Math.hypot(p[0] - R[i - 1][0], p[1] - R[i - 1][1]) : 0; }), sc = { bridge: [], under: [], water: [], city: [], high: [], wood: [] }, zs = R.map(function (p) { return p[2]; }), zr = Math.max.apply(null, zs) - Math.min.apply(null, zs);
    for (i = 10; i < N - 24; i += 5) { p = R[i]; q = R[Math.min(N - 1, i + 8)]; var w = 0, cy = 0, wo = 0, un = 0, a8 = R[Math.max(0, i - 8)], b2 = R[Math.min(N - 1, i + 22)], str = Math.cos(Math.atan2(b2[1] - q[1], b2[0] - q[0]) - Math.atan2(q[1] - a8[1], q[0] - a8[0])); for (e = 0; e < 16; e++) { ang = e / 16 * 6.283; [25, 60, 110].forEach(function (r) { if (wet(q[0] + Math.cos(ang) * r, q[1] + Math.sin(ang) * r)) w++; if (cover(q[0] + Math.cos(ang) * r * 0.5, q[1] + Math.sin(ang) * r * 0.5, 2)) wo++; }); } BG.near(q[0], q[1], 45, function (o) { cy += Math.min(80, o.h) * (o.h > 14 ? 1 : 0.3); }); CG.near(q[0], q[1], 14, function (c) { if (p[3] < 0.5 && c[2] > q[2] + 5 && Math.hypot(c[0] - q[0], c[1] - q[1]) < 14) un = 1; }); str = Math.max(0, str) * 0.6 + 0.4;
      sc.bridge.push([i, p[3] > 0.5 && w > 12 ? w * str : 0]); sc.under.push([i, un * (6 + w) * str]); sc.water.push([i, p[3] < 0.5 && w > 5 ? w * str : 0]); sc.city.push([i, cy > 120 ? cy * str : 0]); sc.high.push([i, zr > 45 ? Math.max(0, p[2] - (Math.max.apply(null, [0]) + zr * 0.75)) + 0.01 : 0]); sc.wood.push([i, wo > 20 ? wo * str : 0]); }
    var hl = [], gap = Math.max(260, LEN * 0.09); function free(s) { return hl.every(function (h) { return Math.abs(h.s - s) > gap; }); }
    ['bridge', 'under', 'city', 'high', 'water', 'wood'].forEach(function (kn) { if (hl.length >= 3 || kn === 'water' && hl.some(function (h) { return h.k === 'under'; })) return; var b = null; sc[kn].forEach(function (o) { if (o[1] > 0 && (!b || o[1] > b[1]) && D[o[0]] < LEN - 60 && free(D[o[0]])) b = o; }); if (b) hl.push({ s: Math.max(0, D[b[0]] - (kn === 'under' ? 34 : 18)), k: kn }); });
    [0.12, 0.45, 0.78, 0.3, 0.62].forEach(function (f) { if (hl.length < 3 && free(LEN * f)) hl.push({ s: LEN * f, k: 'route' }); }); hl.sort(function (a, b) { return a.s - b.s; }); while (hl.length < 3) hl.push({ s: LEN * (hl.length + 0.5) / 3, k: 'route' });

    // 그래도 길을 막는 다리 조각은 잘라 냄
    function blocks(a, b, w) { var bad = false; for (var t = 0; t <= 1.01; t += 0.25) { var x = mix(a[0], b[0], t), y = mix(a[1], b[1], t), z = mix(a[2], b[2], t); RG.near(x, y, w / 2 + 11, function (q) { if (bad) return; var h = z - q[2]; if (h > 0.2 && h < 3.7 && toSeg(q[0], q[1], a, b)[3] < w / 2 + 0.8) bad = true; }); } return bad; }
    var cutN = 0, cut2 = []; chains.forEach(function (l) { var cur = []; for (var i = 0; i < l.p.length - 1; i++) { if (blocks(l.p[i], l.p[i + 1], l.w)) { cutN++; if (cur.length > 1) cut2.push(Object.assign({}, l, { p: cur })); cur = []; } else { if (!cur.length) cur.push(l.p[i]); cur.push(l.p[i + 1]); } } if (cur.length > 1) cut2.push(Object.assign({}, l, { p: cur })); }); chains = cut2;
    function clear(x, y, z) { var ok = true; RG.near(x, y, 12, function (q) { if (!ok) return; var h = z - q[2]; if (h < -1.5 || h > 3) return; var i = q.i, a = R[Math.max(0, i - 4)], b = R[Math.min(N - 1, i + 4)]; if (toSeg(x, y, a, q)[3] < 1.25 || toSeg(x, y, q, b)[3] < 1.25) ok = false; }); return ok; }

    /* 그릴 자료 */
    var rl = roads.map(function (l) { var d = 1e9; l.p.forEach(function (p) { d = Math.min(d, toRoute(p[0], p[1], 600)); }); return { d: d, r: { p: even(l.p, d < 300 ? 12 : 40).map(function (p) { return [p[0], p[1], 0]; }), w: l.cyc && l.c === 'path' ? 4 : l.w, c: l.w >= 9 ? 'main' : 'lane', g: true, far: d > 300 } }; }).filter(function (o) { return o.d < 600 || o.r.c === 'main'; }).map(function (o) { return o.r; });
    var parts = [], cur = null; R.forEach(function (p, i) { var kd = p[3] > 0.5 ? 2 : p[4] > 0.5 ? 1 : 0; if (!cur || cur.k !== kd) { if (cur) cur.p.push(p); cur = { k: kd, p: [p] }; parts.push(cur); } else if (i % 3 === 0 || i === N - 1) cur.p.push(p); });
    parts.forEach(function (o) { if (o.p.length > 1 && o.k !== 2) rl.push({ p: o.p.map(function (p) { return [p[0], p[1], 0]; }), w: o.k === 1 ? 5 : 3.6, c: o.k === 1 ? 'path' : 'walk', g: true, top: true }); });
    function ground(add) {
      for (var j = 0; j < NY - 1; j++) for (var i = 0; i < NX - 1; i++) { var k = j * NX + i, X = B[0] + i * st, Y = B[2] + j * st; add([X, Y, H[k]], [X + st, Y, H[k + 1]], [X + st, Y + st, H[k + NX + 1]], [X, Y + st, H[k + NX]], 0);
        if (LV) { var w = false; for (var a = -2; a <= 3 && !w; a++) for (var b = -2; b <= 3; b++) { var I = i + a, J = j + b; if (I >= 0 && J >= 0 && I < NX && J < NY && W[J * NX + I]) { w = true; break; } } if (!w) w = wet(X + st / 2, Y + st / 2) || wet(X + st * 0.2, Y + st * 0.8) || wet(X + st * 0.8, Y + st * 0.2); if (w && LV[k] > -900 && LV[k + 1] > -900 && LV[k + NX] > -900 && LV[k + NX + 1] > -900) add([X, Y, LV[k]], [X + st, Y, LV[k + 1]], [X + st, Y + st, LV[k + NX + 1]], [X, Y + st, LV[k + NX]], 1); } }
      var fs = 420; function fh(x, y) { return far ? far(x, y) - base - 5 : -5; } var fx0 = Math.floor((B[0] - 13500) / fs), fx1 = Math.ceil((B[1] + 13500) / fs), fy0 = Math.floor((B[2] - 13500) / fs), fy1 = Math.ceil((B[3] + 13500) / fs);
      for (i = fx0; i < fx1; i++) for (j = fy0; j < fy1; j++) { X = i * fs; Y = j * fs; if (X > B[0] + 30 && X + fs < B[1] - 30 && Y > B[2] + 30 && Y + fs < B[3] - 30) continue; add([X, Y, fh(X, Y)], [X + fs, Y, fh(X + fs, Y)], [X + fs, Y + fs, fh(X + fs, Y + fs)], [X, Y + fs, fh(X, Y + fs)], 2); }
    }
    return { real: true, blds: out, roads: rl, decks: chains.map(function (l) { var d = 1e9; l.p.forEach(function (p) { d = Math.min(d, toRoute(p[0], p[1], 400)); }); return { p: l.p, w: Math.max(3.4, l.w), near: d < 120, L: l.L }; }), trees: trees, lamps: lamps, ground: ground, hAt: hAt, clear: clear, route: R.map(function (p) { return [p[0], p[1], p[2]]; }), hl: hl, name: name, mask: { cv: mc, x: B[0], y: B[2], w: MW * res, h: MH * res, top: B[3] },
      stat: { tiles: list.length, blds: out.length, all: cand.length, dropped: drop.size, cut: cutN, roads: roads.length, bridges: chains.length, matched: Math.round(hit * 100), dem: !!dem, far: !!far, zr: Math.round(zr), len: Math.round(LEN), trees: trees.length, ms: Math.round(performance.now() - t0) } };
  }

  // 예시용: 찍어 둔 지점들을 실제 길(산책로 우선)로 이음
  function follow(way, segs) {
    var id = new Map(), N = []; function node(p) { var k = Math.round(p[0] / 4) + ',' + Math.round(p[1] / 4), v = id.get(k); if (v == null) { v = N.length; id.set(k, v); N.push({ p: p, e: [], f: 0 }); } return v; }
    segs.forEach(function (g) { if (g.c === 'motorway' || g.c === 'trunk' && !g.br) return; var a = node(g.a), b = node(g.b), L = Math.hypot(g.a[0] - g.b[0], g.a[1] - g.b[1]) * (g.cyc ? 0.5 : g.c === 'path' ? 0.6 : g.w >= 9 ? 1 : 1.4); if (a !== b) { N[a].e.push([b, L]); N[b].e.push([a, L]); } if (g.c === 'path') N[a].f = N[b].f = 1; });
    var comp = new Int32Array(N.length).fill(-1), big = 0, cnt = []; N.forEach(function (_, s) { if (comp[s] >= 0) return; var c = cnt.length, q = [s], m = 0; comp[s] = c; while (q.length) { var v = q.pop(); m++; N[v].e.forEach(function (e) { if (comp[e[0]] < 0) { comp[e[0]] = c; q.push(e[0]); } }); } cnt.push(m); if (m > cnt[big]) big = c; });
    var W = way.map(function (w) { var b = -1, bd = 1e12; N.forEach(function (n, i) { if (comp[i] !== big) return; var d = Math.hypot(n.p[0] - w[0], n.p[1] - w[1]) + (n.f ? 0 : 250); if (d < bd) { bd = d; b = i; } }); return b; }), out = [];
    for (var k = 0; k < W.length - 1; k++) { var D = new Float64Array(N.length).fill(1e15), F = new Int32Array(N.length).fill(-1), h = [[0, W[k]]]; D[W[k]] = 0; var end = W[k + 1];
      while (h.length) { var o = h[0], z = h.pop(); if (h.length) { h[0] = z; for (var i = 0; ;) { var l = 2 * i + 1, m = i; if (l < h.length && h[l][0] < h[m][0]) m = l; if (l + 1 < h.length && h[l + 1][0] < h[m][0]) m = l + 1; if (m === i) break; var t = h[m]; h[m] = h[i]; h[i] = t; i = m; } } if (o[1] === end) break; if (o[0] > D[o[1]]) continue; N[o[1]].e.forEach(function (e) { var d = o[0] + e[1]; if (d < D[e[0]]) { D[e[0]] = d; F[e[0]] = o[1]; h.push([d, e[0]]); var i = h.length - 1; while (i) { var p = (i - 1) >> 1; if (h[p][0] <= h[i][0]) break; var t = h[p]; h[p] = h[i]; h[i] = t; i = p; } } }); }
      var P = []; for (var v = end; v >= 0; v = F[v]) P.push(N[v].p); if (P.length < 2) return null; P.reverse(); out = out.concat(k ? P.slice(1) : P); }
    return out.map(function (p) { return [p[0], p[1]]; });
  }
  window.RM3_MAP = { load: load };
})();
