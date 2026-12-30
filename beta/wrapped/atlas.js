/* 런말정산 EARTH (만들 때 이름은 ATLAS) — 내가 가장 많이 뛴 동네를 어두운 3D 지도로 그리고, 1년 코스를 날짜순으로 쌓음 (나중에 월말정산에서도 그대로 쓸 수 있게 기간에 기대지 않음)
   사용: var A = RMW_ATLAS(기록들, { u, noun, lastMonth, year, demo:예시인지, hide:출발·도착 가리기(기본 켬) });
        A.ready(V, style, cb)  지도를 받고 나면 cb(성공 여부)   A.loaded()  지도가 준비됐는지
        A.draw(c, p, V, style, 배경)  p: 0~1, 배경: 'black'|'gray'|'white'   A.thumb(c, V, 배경)  지도 없이 그리는 작은 그림
   기록: routes.js와 같음 (ll: [[위도,경도],...]). 좌표는 540 기준, 15초
   지도 재료(모두 무료, 출처 표기 필수): 도로·건물·물 = OpenFreeMap(OpenMapTiles, OpenStreetMap) / 높낮이 = Terrain Tiles(Mapzen, AWS 공개 데이터)
   routes.js(RMW_ROUTES.foot)와 lib/earcut.js를 먼저 불러야 함. WebGL2 필요 */
(function () {
  'use strict';
  var OR = [252 / 255, 76 / 255, 2 / 255], ORC = '#FC4C02', S = 2, START = 0.4, DRAW = 11, END = 3.6, TOTAL = START + DRAW + END, LIVE = 0.55, TALL = 0.9;
  var MON = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'], TONES = { black: '#000000', gray: '#3D3D3D', white: '#FFFFFF' };
  var SRC = window.RMW_ATLAS_SRC || { tiles: 'https://tiles.openfreemap.org/planet', dem: 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png' };
  var CREDIT = 'MAP OpenFreeMap © OpenMapTiles  DATA © OpenStreetMap  TERRAIN Mapzen';
  function cl(x, a, b) { a = a == null ? 0 : a; b = b == null ? 1 : b; return Math.min(b, Math.max(a, x)); }
  function io(x) { x = cl(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
  function sm(x) { x = cl(x); return x * x * (3 - 2 * x); }
  function mix(a, b, u) { return a + (b - a) * u; }
  function n0(x) { return Math.round(x).toLocaleString('en-US'); }
  function mo(px) { return '700 ' + px + 'px "Space Mono", ui-monospace, monospace'; }
  function ex(px) { return px + 'px RMEX, RMHelv, Arial, sans-serif'; }
  function text(c, s, x, y, font, color, al) { c.font = font; c.fillStyle = color; c.textAlign = al || 'left'; c.textBaseline = 'alphabetic'; c.fillText(s, x, y); }
  function rgb(h) { return [1, 3, 5].map(function (i) { return parseInt(h.substr(i, 2), 16) / 255; }); }
  function rnd(n) { var x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  function mx(lon) { return (lon + 180) / 360; }
  function my(lat) { var r = lat * Math.PI / 180; return (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2; }

  /* ---------- 벡터 타일(MVT) 읽기 ---------- */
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

  /* ---------- 어느 동네를 그릴지 ---------- */
  // 가장 많이 뛴 곳: 1km 칸마다 지나간 거리를 더하고, 화면에 담을 범위 안의 합이 가장 큰 자리
  function pickArea(runs) {
    var cell = {}, lat0 = null;
    runs.forEach(function (r) {
      if (!r.ll || r.ll.length < 2) return; if (lat0 == null) lat0 = r.ll[0][0];
      var P = r.ll, st = Math.max(1, Math.floor(P.length / 120)), w = r.km / (P.length / st);
      for (var i = 0; i < P.length; i += st) { var k = Math.round(P[i][0] / 0.009) + ',' + Math.round(P[i][1] * Math.cos(P[i][0] * Math.PI / 180) / 0.009), c = cell[k] || (cell[k] = [0, 0, 0]); c[0] += w; c[1] += P[i][0] * w; c[2] += P[i][1] * w; }
    });
    var C = Object.keys(cell).map(function (k) { var c = cell[k]; return { w: c[0], lat: c[1] / c[0], lon: c[2] / c[0] }; }); if (!C.length) return null;
    C.sort(function (a, b) { return b.w - a.w; });
    function near(c, R) { var s = 0, la = 0, lo = 0; C.forEach(function (o) { var dy = (o.lat - c.lat) * 111, dx = (o.lon - c.lon) * 111 * Math.cos(c.lat * Math.PI / 180); if (dx * dx + dy * dy < R * R) { s += o.w; la += o.lat * o.w; lo += o.lon * o.w; } }); return { w: s, lat: la / s, lon: lo / s }; }
    function bestAt(R) { var b = null; C.slice(0, 60).forEach(function (c) { var n = near(c, R); n = near(n, R); if (!b || n.w > b.w) b = n; }); return b; }
    var a = bestAt(3.6), b = bestAt(7.2); // 넓게 봤을 때 1.45배 넘게 더 담기면 넓게
    return b.w > a.w * 1.45 ? { lat: b.lat, lon: b.lon, z: 13 } : { lat: a.lat, lon: a.lon, z: 14 };
  }

  function around(r) { // 코스 하나가 다 들어오는 지도. 울트라처럼 길면 더 넓은 지도로
    var a = 90, b = -90, c = 180, d = -180; r.ll.forEach(function (q) { a = Math.min(a, q[0]); b = Math.max(b, q[0]); c = Math.min(c, q[1]); d = Math.max(d, q[1]); });
    var la = (a + b) / 2, rad = Math.max((b - a) * 111, (d - c) * 111 * Math.cos(la * Math.PI / 180)) / 2; return { lat: la, lon: (c + d) / 2, z: rad < 3.6 ? 14 : rad < 7.2 ? 13 : rad < 14.5 ? 12 : rad < 29 ? 11 : 10 };
  }
  // 뛴 지역 여러 곳: 가장 많이 뛴 곳을 하나 찾고, 거기 들어간 코스를 뺀 나머지로 다시 찾기를 되풀이 (자주 뛴 순)
  function pickAreas(runs) {
    var left = runs.filter(function (r) { return r.ll; }), out = [];
    while (left.length && out.length < 6) {
      var a = pickArea(left); if (!a) break; var R = a.z < 14 ? 9 : 4.6, k = Math.cos(a.lat * Math.PI / 180), mine = [], rest = [];
      left.forEach(function (r) { var st = Math.max(1, Math.floor(r.ll.length / 60)), n = 0, m = 0; for (var i = 0; i < r.ll.length; i += st) { n++; if (Math.hypot((r.ll[i][0] - a.lat) * 111, (r.ll[i][1] - a.lon) * 111 * k) < R) m++; } (m / n > 0.4 ? mine : rest).push(r); });
      if (!mine.length) { var far = left.reduce(function (p, q) { return q.km > p.km ? q : p; }); a = around(far); mine = [far]; rest = left.filter(function (r) { return r !== far; }); } // 한 화면에 안 들어가는 아주 긴 코스는 그 코스에 맞춘 넓은 지도로
      a.runs = mine; a.km = mine.reduce(function (q, r) { return q + r.km; }, 0); out.push(a); left = rest;
    }
    return out.sort(function (a, b) { return b.runs.length - a.runs.length || b.km - a.km; });
  }
  // 지역 이름: 같은 지도의 넓은 타일에서 가장 가까운 도시
  function nameOf(a) {
    return getURL().then(function (url) { var n = 256, x = mx(a.lon) * n, y = my(a.lat) * n; return fetch(url.replace('{z}', 8).replace('{x}', Math.floor(x)).replace('{y}', Math.floor(y))).then(function (r) { if (!r.ok) throw new Error('name'); return r.arrayBuffer(); }).then(function (b) {
      var best = null, km = 40075 / n * Math.cos(a.lat * Math.PI / 180); readTile(b, { place: 1 }, function (name, p, type, g, ext) { var w = { city: 1, town: 2.2, village: 5 }[p.class]; if (!w || !g[0]) return; var d = Math.hypot(Math.floor(x) + g[0][0][0] / ext - x, Math.floor(y) + g[0][0][1] / ext - y) * km * w + 2 * w; if (!best || d < best.d) best = { d: d, en: p['name:en'] || p.name_en || p['name:latin'] || p.name, ko: p['name:ko'] || p.name }; });
      if (best && best.d < 90) { a.en = String(best.en || '').replace(/-(si|gun|gu)$/i, '').toUpperCase(); a.ko = String(best.ko || best.en || '').replace(/(특별시|광역시|특별자치시|시)$/, ''); }
    }); }).catch(function () {});
  }

  /* ---------- 지도 재료 받아서 도형으로 ---------- */
  var MAIN = { motorway: [15, 0.42], trunk: [13, 0.4], primary: [11, 0.36], secondary: [9, 0.3], tertiary: [7, 0.24] }, tileURL = null;
  function getURL() { return tileURL || (tileURL = SRC.url ? Promise.resolve(SRC.url) : fetch(SRC.tiles).then(function (r) { if (!r.ok) throw new Error('tilejson ' + r.status); return r.json(); }).then(function (j) { return j.tiles[0]; }).catch(function (e) { tileURL = null; throw e; })); }
  function pool(list, n, fn) { var i = 0; function next() { if (i >= list.length) return Promise.resolve(); var k = i++; return fn(list[k], k).then(next); } return Promise.all(list.slice(0, n).map(next)); }
  function loadDem(Z, cx, cy, M, E) { // 높낮이: 넓은 타일 9장 → 높이를 물어보는 함수
    var z = Math.max(0, Z - 3), n = Math.pow(2, z), x0 = Math.floor(cx * n - 1), y0 = Math.floor(cy * n - 1), cv = document.createElement('canvas'), W = 768; cv.width = cv.height = W;
    var c = cv.getContext('2d', { willReadFrequently: true }), ok = 0, list = []; for (var i = 0; i < 9; i++) list.push([x0 + i % 3, y0 + Math.floor(i / 3), i % 3, Math.floor(i / 3)]);
    return Promise.all(list.map(function (q) {
      return new Promise(function (res) { var im = new Image(), done = false, fin = function (g) { if (done) return; done = true; if (g) { c.drawImage(im, q[2] * 256, q[3] * 256); ok++; } res(); }; im.crossOrigin = 'anonymous'; im.onload = function () { fin(true); }; im.onerror = function () { fin(false); }; setTimeout(function () { fin(false); }, 9000); im.src = SRC.dem.replace('{z}', z).replace('{x}', ((q[0] % n) + n) % n).replace('{y}', q[1]); });
    })).then(function () {
      if (ok < 9) return null; var d = c.getImageData(0, 0, W, W).data;
      return function (x, y) { // 미터 좌표 → 해발(m)
        var u = cl(((x / M + cx) * n - x0) * 256 - 0.5, 0, W - 2), v = cl(((cy - y / M) * n - y0) * 256 - 0.5, 0, W - 2), a = Math.floor(u), b = Math.floor(v); u -= a; v -= b;
        function h(i, j) { var k = ((b + j) * W + a + i) * 4; return d[k] * 256 + d[k + 1] + d[k + 2] / 256 - 32768; }
        return mix(mix(h(0, 0), h(1, 0), u), mix(h(0, 1), h(1, 1), u), v);
      };
    }).catch(function () { return null; });
  }
  var cache = {}; // 같은 동네는 다시 받지 않음
  function loadScene(area) {
    var key = [area.lat.toFixed(3), area.lon.toFixed(3), area.z].join(); if (cache[key]) return cache[key];
    var cx = mx(area.lon), cy = my(area.lat), n = Math.pow(2, area.z), M = 40075016.68 * Math.cos(area.lat * Math.PI / 180), size = M / n, R = size * 2.35, E = R * 2.5;
    var list = [], tx = cx * n, ty = cy * n;
    for (var j = -3; j <= 3; j++) for (var i = -3; i <= 3; i++) { var X = Math.floor(tx) + i, Y = Math.floor(ty) + j, d = Math.hypot(X + 0.5 - tx, Y + 0.5 - ty); if (d < 2.75) list.push([X, Y, d]); }
    list.sort(function (a, b) { return a[2] - b[2]; });
    var raw = [], got = 0;
    var p = Promise.all([loadDem(area.z, cx, cy, M, E), getURL().then(function (url) {
      return pool(list, 6, function (q, k) { return fetch(url.replace('{z}', area.z).replace('{x}', q[0]).replace('{y}', q[1])).then(function (r) { if (r.status === 204 || r.status === 404) return null; if (!r.ok) throw new Error('tile ' + r.status); return r.arrayBuffer(); }).then(function (b) { if (b && b.byteLength) { raw[k] = b; got++; } }).catch(function () {}); });
    })]).then(function (r) { if (got < list.length * 0.6) throw new Error('map tiles ' + got + '/' + list.length); return build(area, list, raw, r[0], { cx: cx, cy: cy, n: n, M: M, size: size, R: R, E: E }); });
    var ks = Object.keys(cache); if (ks.length >= 5) delete cache[ks[0]]; cache[key] = p; p.catch(function () { delete cache[key]; }); return p;
  }
  function build(area, list, raw, dem, G) {
    var GN = 150, E = G.E, H = new Float32Array((GN + 1) * (GN + 1)), i, j, base = 0, all = [];
    for (j = 0; j <= GN; j++) for (i = 0; i <= GN; i++) { var h0 = dem ? dem(-E + 2 * E * i / GN, -E + 2 * E * j / GN) : 0; H[j * (GN + 1) + i] = h0; if (Math.abs(i - GN / 2) < GN * 0.2 && Math.abs(j - GN / 2) < GN * 0.2) all.push(h0); }
    all.sort(function (a, b) { return a - b; }); base = all[Math.floor(all.length * 0.12)] || 0; for (i = 0; i < H.length; i++) H[i] = Math.max(-15, H[i] - base) * 1.7;
    function hAt(x, y) { var u = cl((x + E) / (2 * E) * GN, 0, GN - 0.001), v = cl((y + E) / (2 * E) * GN, 0, GN - 0.001), a = Math.floor(u), b = Math.floor(v); u -= a; v -= b; var k = b * (GN + 1) + a; return mix(mix(H[k], H[k + 1], u), mix(H[k + GN + 1], H[k + GN + 2], u), v); }
    var roads = [], thin = [], water = [], shore = [], B = [], graph = [];
    list.forEach(function (q, k) {
      if (!raw[k]) return;
      function px(p, ext) { return [((q[0] + p[0] / ext) / G.n - G.cx) * G.M, (G.cy - (q[1] + p[1] / ext) / G.n) * G.M]; }
      function cut(a, b, e) { // 타일 밖으로 삐져나온 부분을 잘라 옆 타일과 겹치지 않게
        var t0 = 0, t1 = 1, dx = b[0] - a[0], dy = b[1] - a[1], P = [-dx, dx, -dy, dy], Q = [a[0], e - a[0], a[1], e - a[1]];
        for (var i = 0; i < 4; i++) { if (P[i] === 0) { if (Q[i] < 0) return null; } else { var r = Q[i] / P[i]; if (P[i] < 0) { if (r > t1) return null; if (r > t0) t0 = r; } else { if (r < t0) return null; if (r < t1) t1 = r; } } }
        return [[a[0] + dx * t0, a[1] + dy * t0], [a[0] + dx * t1, a[1] + dy * t1]];
      }
      try {
        readTile(raw[k], { transportation: 1, road: 1, building: 1, water: 1 }, function (name, pr, type, rings, ext) {
          if (name === 'building') {
            var o = rings[0]; if (!o || o.length < 4 || type !== 3) return; var c0 = o[0]; if (c0[0] < 0 || c0[1] < 0 || c0[0] >= ext || c0[1] >= ext) return;
            var h = +(pr.render_height != null ? pr.render_height : pr.height) || 6, lo = +(pr.render_min_height || pr.min_height) || 0, pts = [], ar = 0; if (pr.hide_3d) return;
            for (var i = 0; i < o.length - 1; i++) { var a = px(o[i], ext); if (i && Math.hypot(a[0] - pts[pts.length - 1][0], a[1] - pts[pts.length - 1][1]) < 1.5) continue; pts.push(a); }
            if (pts.length < 3) return; for (i = 0; i < pts.length; i++) { var b = pts[(i + 1) % pts.length]; ar += pts[i][0] * b[1] - b[0] * pts[i][1]; } ar = Math.abs(ar / 2); if (ar < 25) return;
            if (rings.length > 1 && ar < 900) rings.length = 1; B.push({ p: pts, h: h, lo: lo, ar: ar, s: h * Math.sqrt(ar) }); return;
          }
          if (name === 'water') {
            if (type !== 3 || !window.earcut) return; var flat = [], holes = [], tri = function () { if (flat.length < 6) return; var ix = window.earcut(flat, holes); ix.forEach(function (v) { water.push(flat[v * 2], flat[v * 2 + 1], hAt(flat[v * 2], flat[v * 2 + 1]) + 0.5); }); flat = []; holes = []; };
            rings.forEach(function (r) {
              var A = 0; for (var i = 0; i < r.length - 1; i++) A += r[i][0] * r[i + 1][1] - r[i + 1][0] * r[i][1];
              if (A > 0) tri(); else if (flat.length) holes.push(flat.length / 2); else return;
              for (i = 0; i < r.length - 1; i++) { var p = px(r[i], ext); flat.push(p[0], p[1]); var s = cut(r[i], r[i + 1], ext); if (s && !(r[i][0] === r[i + 1][0] && (r[i][0] <= 0 || r[i][0] >= ext)) && !(r[i][1] === r[i + 1][1] && (r[i][1] <= 0 || r[i][1] >= ext))) { var u = px(s[0], ext), w = px(s[1], ext); shore.push(u[0], u[1], hAt(u[0], u[1]) + 1, 0.3, w[0], w[1], hAt(w[0], w[1]) + 1, 0.3); } }
            }); tri(); return;
          }
          if (type !== 2) return; var cls = String(pr.class || '').replace('_construction', ''), m = MAIN[cls]; if (/ferry|aerialway|pier/.test(cls) || pr.brunnel === 'tunnel') return;
          var rail = /rail|transit/.test(cls), foot = cls === 'path' || cls === 'track', al = rail ? 0.13 : foot ? 0.15 : 0.19;
          rings.forEach(function (r) {
            for (var i = 0; i < r.length - 1; i++) {
              var s = cut(r[i], r[i + 1], ext); if (!s) continue; var a = px(s[0], ext), b = px(s[1], ext), L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.5) continue;
              var ha = hAt(a[0], a[1]) + 2, hb = hAt(b[0], b[1]) + 2;
              if (m) roads.push(a[0], a[1], ha, b[0], b[1], hb, m[0] * (area.z < 14 ? 1.5 * Math.pow(2, 13 - area.z) : 1), m[1]); else thin.push(a[0], a[1], ha, al, b[0], b[1], hb, al);
              if (!rail && cls !== 'motorway') graph.push([a, b, L, foot ? 0.55 : m ? 0.9 : 1.5]);
            }
          });
        });
      } catch (e) { console.warn('atlas tile', e); }
    });
    // 건물: 크고 높은 것부터 입체로, 나머지는 바닥 선으로
    B.sort(function (a, b) { return b.s - a.s; }); var bld = [], used = 0, big = B.length ? B[Math.floor(B.length * 0.02)].h : 30, LX = 0.55, LY = -0.83;
    B.forEach(function (o) {
      var P = o.p, n = P.length, z = 1e9; P.forEach(function (p) { z = Math.min(z, hAt(p[0], p[1])); }); var top = z + Math.max(6, o.h * 1.7), bot = z + (o.lo || 0) * 1.7 - 3, tall = cl(o.h / Math.max(30, big));
      if (used > 420000) { if (thin.length < 2400000) for (var q = 0; q < n; q++) { var a = P[q], b = P[(q + 1) % n]; thin.push(a[0], a[1], z + 1, 0.12, b[0], b[1], z + 1, 0.12); } return; }
      var area2 = 0; for (var i = 0; i < n; i++) area2 += P[i][0] * P[(i + 1) % n][1] - P[(i + 1) % n][0] * P[i][1]; var ccw = area2 > 0 ? 1 : -1;
      for (i = 0; i < n; i++) { a = P[i]; b = P[(i + 1) % n]; var dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, nx = dy / L * ccw, ny = -dx / L * ccw, sh = 0.17 + 0.16 * tall + 0.16 * (nx * LX + ny * LY), s0 = sh * 0.35; bld.push(a[0], a[1], bot, s0, b[0], b[1], bot, s0, b[0], b[1], top, sh, a[0], a[1], bot, s0, b[0], b[1], top, sh, a[0], a[1], top, sh); used += 6; }
      if (window.earcut) { var fl = []; P.forEach(function (p) { fl.push(p[0], p[1]); }); var rt = 0.3 + 0.3 * tall; window.earcut(fl).forEach(function (v) { bld.push(fl[v * 2], fl[v * 2 + 1], top, rt); used++; }); }
    });
    // 땅
    var gv = new Float32Array((GN + 1) * (GN + 1) * 3), gi = new Uint32Array(GN * GN * 6), k = 0;
    for (j = 0; j <= GN; j++) for (i = 0; i <= GN; i++) { gv[k++] = -E + 2 * E * i / GN; gv[k++] = -E + 2 * E * j / GN; gv[k++] = H[j * (GN + 1) + i]; }
    k = 0; for (j = 0; j < GN; j++) for (i = 0; i < GN; i++) { var v0 = j * (GN + 1) + i; gi[k++] = v0; gi[k++] = v0 + 1; gi[k++] = v0 + GN + 2; gi[k++] = v0; gi[k++] = v0 + GN + 2; gi[k++] = v0 + GN + 1; }
    return { id: Math.random(), area: area, G: G, hAt: hAt, gv: gv, gi: gi, water: new Float32Array(water), thin: new Float32Array(thin.concat(shore)), roads: new Float32Array(roads), bld: new Float32Array(bld), graph: graph, stat: { tiles: raw.filter(Boolean).length, build: B.length, tri: used / 3, roads: roads.length / 8, thin: thin.length / 8, dem: !!dem } };
  }

  /* ---------- 예시용: 실제 길을 따라 달린 것처럼 코스를 만듦 ---------- */
  function fakeRuns(sc, runs) {
    var id = {}, N = [], Q = 5; function node(p) { var k = Math.round(p[0] / Q) + ',' + Math.round(p[1] / Q); if (id[k] == null) { id[k] = N.length; N.push({ p: p, e: [] }); } return id[k]; }
    sc.graph.forEach(function (g) { if (Math.hypot(g[0][0], g[0][1]) > sc.G.R * 1.05) return; var a = node(g[0]), b = node(g[1]); if (a === b) return; N[a].e.push([b, g[2], g[3]]); N[b].e.push([a, g[2], g[3]]); });
    var ST = [], tries = 0, want = [[0.05, 0.05], [-0.22, 0.12], [0.25, -0.1], [0, -0.25], [0.3, 0.3], [-0.4, -0.2]];
    function tree(s) { // 다익스트라 한 번으로 그 출발점에서 어디로든 가는 길
      var D = new Float64Array(N.length).fill(1e12), L = new Float32Array(N.length), F = new Int32Array(N.length).fill(-1), h = [[0, s]]; D[s] = 0;
      function up(i) { while (i) { var p = (i - 1) >> 1; if (h[p][0] <= h[i][0]) break; var t = h[p]; h[p] = h[i]; h[i] = t; i = p; } }
      function down(i) { for (;;) { var l = 2 * i + 1, m = i; if (l < h.length && h[l][0] < h[m][0]) m = l; if (l + 1 < h.length && h[l + 1][0] < h[m][0]) m = l + 1; if (m === i) return; var t = h[m]; h[m] = h[i]; h[i] = t; i = m; } }
      while (h.length) { var o = h[0], z = h.pop(); if (h.length) { h[0] = z; down(0); } if (o[0] > D[o[1]]) continue; N[o[1]].e.forEach(function (e) { var d = o[0] + e[1] * e[2]; if (d < D[e[0]]) { D[e[0]] = d; L[e[0]] = L[o[1]] + e[1]; F[e[0]] = o[1]; h.push([d, e[0]]); up(h.length - 1); } }); }
      return { s: s, L: L, F: F, n: L.reduce(function (a, x) { return a + (x > 0 ? 1 : 0); }, 0) };
    }
    want.forEach(function (w) { var T = null; for (var k = 0; k < 6 && (!T || T.n < N.length * 0.4); k++) { var bx = 1e12, bi = 0, X = (w[0] + 0.05 * k) * sc.G.R, Y = (w[1] - 0.04 * k) * sc.G.R; N.forEach(function (n, i) { if (n.e.length < 2) return; var d = Math.hypot(n.p[0] - X, n.p[1] - Y); if (d < bx) { bx = d; bi = i; } }); T = tree(bi); } ST.push(T); });
    runs.forEach(function (r, i) {
      if (r.km > 60) return; var T = ST[rnd(i + 0.1) < 0.45 ? 0 : 1 + Math.floor(rnd(i + 0.2) * 5)], goal = Math.min(r.km * 480, sc.G.R * 1.7), best = -1, bd = 1e12, fav = rnd(i + 0.6) < 0.35 ? Math.floor(rnd(i + 0.3) * 4) * 1.7 : rnd(i + 0.4) * 6.28; // 자주 가는 방향이 있음
      N.forEach(function (n, k) { if (!T.L[k]) return; var a = Math.atan2(n.p[1] - N[T.s].p[1], n.p[0] - N[T.s].p[0]), d = Math.abs(T.L[k] - goal) + 900 * (1 - Math.cos(a - fav)) + 420 * rnd(k * 0.013 + i); if (d < bd) { bd = d; best = k; } });
      if (best < 0) return; var P = []; for (var k = best; k >= 0; k = T.F[k]) P.push(N[k].p); P.reverse(); r.xy = P.concat(P.slice(0, -1).reverse());
    });
  }

  /* ---------- WebGL ---------- */
  var gl = null, cv = null, pr = {}, bound = null;
  var HEAD = '#version 300 es\nprecision highp float;precision highp int;uniform mat4 M;uniform vec3 eye;uniform vec2 fog;uniform vec2 px;uniform float pk;\n', FOG = 'float fg(vec3 p){return smoothstep(fog.x,fog.y,distance(p,eye));}\n';
  // 두 점을 잇는 선을 화면에서 일정한 굵기의 띠로 펼침
  var BAND = 'vec4 band(vec3 a,vec3 b,vec2 k,float w,float mn,float ma,out float sd){vec4 A=M*vec4(a,1.),B=M*vec4(b,1.);float n=8.;if(A.w<n&&B.w<n){sd=0.;return vec4(2.,2.,2.,1.);}if(A.w<n)A=mix(A,B,(n-A.w)/(B.w-A.w));if(B.w<n)B=mix(B,A,(n-B.w)/(A.w-B.w));vec2 d=(B.xy/B.w-A.xy/A.w)*px;float l=length(d);d=l<1e-4?vec2(1.,0.):d/l;vec4 P=k.x<.5?A:B;float h=clamp(w*pk/P.w,mn,ma)*.5+1.;sd=k.y*h;P.xy+=(vec2(-d.y,d.x)*k.y*h+d*(k.x<.5?-1.:1.)*min(h,.8))/px*P.w;return P;}\n';
  var SH = {
    land: [HEAD + 'layout(location=0)in vec3 p;out vec3 w;void main(){w=p;gl_Position=M*vec4(p,1.);}', HEAD + FOG + 'uniform vec3 BG,FG;uniform float amp,cs;in vec3 w;out vec4 o;void main(){float h=w.z/cs,d=max(fwidth(h),1e-4);float r=1.-smoothstep(d*.7,d*1.7,abs(fract(h+.5)-.5));r*=smoothstep(16.,60.,w.z)*(1.-smoothstep(.28,.6,d));float f=smoothstep(fog.x*1.1,fog.y*1.75,distance(w,eye));o=vec4(mix(BG,FG,(.022+r*.2*amp+smoothstep(0.,500.,w.z)*.03)*(1.-f)),1.);}'],
    mesh: [HEAD + 'layout(location=0)in vec4 p;out vec4 w;void main(){w=p;gl_Position=M*vec4(p.xyz,1.);}', HEAD + FOG + 'uniform vec3 BG,FG;uniform float amp;in vec4 w;out vec4 o;void main(){o=vec4(mix(BG,FG,w.w*amp*(1.-fg(w.xyz))),1.);}'],
    thin: [HEAD + FOG + 'layout(location=0)in vec4 p;out float a;void main(){a=p.w*(1.-fg(p.xyz));gl_Position=M*vec4(p.xyz,1.);gl_Position.z-=.0006*gl_Position.w;}', HEAD + 'uniform vec3 FG;uniform float amp;in float a;out vec4 o;void main(){o=vec4(FG,a*amp);}'],
    road: [HEAD + FOG + BAND + 'layout(location=0)in vec2 k;layout(location=1)in vec3 a;layout(location=2)in vec3 b;layout(location=3)in vec2 s;out float al,sd,hw;void main(){gl_Position=band(a,b,k,s.x,1.4,16.,sd);hw=abs(sd)-1.;gl_Position.z-=.0008*gl_Position.w;al=s.y*(1.-fg(k.x<.5?a:b));}', HEAD + 'uniform vec3 FG;uniform float amp;in float al,sd,hw;out vec4 o;void main(){o=vec4(FG,al*amp*clamp(hw+.5-abs(sd)+.5,0.,1.));}'],
    run: [HEAD + FOG + BAND + 'uniform float T,W,sc,LV;uniform int only;layout(location=0)in vec2 k;layout(location=1)in vec3 a;layout(location=2)in vec3 b;layout(location=3)in vec4 s;out float u,sd,hw,at,al;void main(){if((only==1)!=(s.w>.5)){gl_Position=vec4(2.,2.,2.,1.);sd=0.;hw=0.;u=0.;at=0.;al=0.;return;}float ho=only==1?0.:exp(-max(0.,T-s.z-LV)/.35);gl_Position=band(a,b,k,(W+W*1.1*ho)*sc,(W+W*1.1*ho)*sc,(W+W*1.1*ho)*sc,sd);hw=abs(sd)-1.;gl_Position.z-=.0016*gl_Position.w;u=mix(s.x,s.y,k.x);at=s.z;al=1.-.85*fg(k.x<.5?a:b);}', HEAD + 'uniform float T,A,glow,F,LV;uniform vec3 C,HOT;uniform int only;in float u,sd,hw,at,al;out vec4 o;void main(){float f=only==1?F:clamp((T-at)/LV,0.,1.);f=only==1?f:1.-pow(1.-f,2.);if(u>f||f<=0.)discard;float ho=only==1?1.:exp(-max(0.,T-at-LV)/.35);float e=abs(sd)/max(hw,.5);float m=glow>.5?pow(max(0.,1.-e),2.):clamp(hw+.5-abs(sd)+.5,0.,1.);o=vec4(mix(C,HOT,ho*(only==1?.0:.35)),m*al*mix(A,1.,ho)*(glow>.5?.42:1.));if(glow>2.5)o=vec4(mix(vec3(1.),o.rgb,o.a),1.);else if(glow>1.5)o=vec4(o.rgb*o.a,1.);}']
  };
  function initGL() {
    if (gl && !gl.isContextLost()) return true; cv = document.createElement('canvas'); gl = cv.getContext('webgl2', { antialias: true, alpha: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' }); if (!gl) return false; pr = {}; bound = null;
    Object.keys(SH).forEach(function (n) {
      var p = gl.createProgram(); [gl.VERTEX_SHADER, gl.FRAGMENT_SHADER].forEach(function (t, i) { var s = gl.createShader(t); gl.shaderSource(s, SH[n][i]); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error('shader ' + n + ' ' + gl.getShaderInfoLog(s)); gl.attachShader(p, s); });
      gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('link ' + n + ' ' + gl.getProgramInfoLog(p)); var u = {}, m = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); while (m--) { var q = gl.getActiveUniform(p, m).name; u[q] = gl.getUniformLocation(p, q); } pr[n] = { p: p, u: u };
    });
    return true;
  }
  function vbo(data, tgt) { var b = gl.createBuffer(); gl.bindBuffer(tgt || gl.ARRAY_BUFFER, b); gl.bufferData(tgt || gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); return b; }
  function attr(i, n, st, of, dv) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, st, of); gl.vertexAttribDivisor(i, dv || 0); }
  function upload(sc, seg, key) { // 화면 카드에 도형을 올림. 한 번에 한 동네만
    if (bound && bound.key === key) return; var g = bound && bound.sc === sc ? bound : null, del = function (o) { if (!o) return; gl.deleteVertexArray(o.v); o.b.forEach(function (b) { gl.deleteBuffer(b); }); };
    function va(fn, n) { var v = gl.createVertexArray(); gl.bindVertexArray(v); var b = fn(); gl.bindVertexArray(null); return { v: v, b: b, n: n }; }
    var quad = new Float32Array([0, -1, 1, -1, 1, 1, 0, -1, 1, 1, 0, 1]);
    function inst(data, st, sizes) { return va(function () { var q = vbo(quad); attr(0, 2, 8, 0); var b = vbo(data), of = 0; sizes.forEach(function (n, i) { attr(i + 1, n, st, of, 1); of += n * 4; }); return [q, b]; }, data.length / (st / 4)); }
    if (!g) {
      if (bound) ['land', 'water', 'bld', 'thin', 'road', 'run'].forEach(function (k) { del(bound[k]); });
      g = { sc: sc, land: va(function () { var a = vbo(sc.gv); attr(0, 3, 0, 0); return [a, vbo(sc.gi, gl.ELEMENT_ARRAY_BUFFER)]; }, sc.gi.length) };
      ['bld', 'thin'].forEach(function (k) { g[k] = va(function () { var a = vbo(sc[k]); attr(0, 4, 0, 0); return [a]; }, sc[k].length / 4); });
      var w = new Float32Array(sc.water.length / 3 * 4); for (var i = 0, j = 0; i < sc.water.length; i += 3) { w[j++] = sc.water[i]; w[j++] = sc.water[i + 1]; w[j++] = sc.water[i + 2]; w[j++] = 0.085; } g.water = va(function () { var a = vbo(w); attr(0, 4, 0, 0); return [a]; }, w.length / 4);
      g.road = inst(sc.roads, 32, [3, 3, 2]);
    } else del(g.run);
    g.run = inst(seg, 40, [3, 3, 4]); g.key = key; bound = g;
  }
  function mat(eye, at, W, H, focal, shift, dist) { // focal: 가로 반폭 기준. shift: 보는 곳을 화면 위로 올림
    var f = [at[0] - eye[0], at[1] - eye[1], at[2] - eye[2]], l = Math.hypot(f[0], f[1], f[2]); f = f.map(function (x) { return x / l; });
    var r = [f[1], -f[0], 0]; l = Math.hypot(r[0], r[1]); r = [r[0] / l, r[1] / l, 0]; var u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]], n = Math.max(20, dist / 160), F = Math.max(90000, dist * 8), A = (F + n) / (F - n), B = -2 * F * n / (F - n), X = focal, Y = focal * W / H;
    function d(a) { return -(a[0] * eye[0] + a[1] * eye[1] + a[2] * eye[2]); } var rw = d(r), uw = d(u), fw = d(f), m = [];
    for (var i = 0; i < 4; i++) { var R = i < 3 ? r[i] : rw, U = i < 3 ? u[i] : uw, Q = i < 3 ? f[i] : fw; m.push(R * X, U * Y + Q * shift, Q * A + (i === 3 ? B : 0), Q); }
    return new Float32Array(m);
  }

  /* ---------- 한 해 기록 → 화면 ---------- */
  window.RMW_ATLAS = function (recs, opt) {
    var MO = opt.month != null, fit = MO ? window.RMW_ROUTES.monthFit(opt.month, n0(recs.reduce(function (a, r) { return a + r.km; }, 0) * opt.u.d), opt.u.dl, 0.85) : null, live = LIVE, u = opt.u, runs = recs.map(function (r) { return { d: r.d, k: r.d + (r.t || ''), m: +r.d.slice(5, 7) - 1, day: +r.d.slice(8, 10), km: r.km, sec: r.sec, elev: r.elev, ride: !!r.ride, ll: r.ll && r.ll.length > 1 ? r.ll : null }; }).sort(function (a, b) { return a.k < b.k ? -1 : a.k > b.k ? 1 : 0; });
    var N = runs.length, km = 0, sec = 0, elev = 0, sc = null, seg = null, cam = null, hero = null, key = '', info = null, fail = '', legs = [], L0 = 0, L1 = 1, G1 = 1, last = true, tour = false;
    // 그림 자리는 화면 맨 위부터 글자 바로 위까지. 보는 곳을 그 한가운데에 둠. low: 세로 화면에서 90%로 줄인 글자 자리
    function isTall(V) { return V.tall != null ? V.tall : V.h / V.w >= 1.5; }
    function low(V, y) { return isTall(V) ? y * TALL + 360 * (1 - TALL) : y; }
    function ayOf(V) { return V.ay != null ? V.ay : V.y + (low(V, MO ? fit.mart : 548) - V.y) * 0.5; }
    var even = 0.1; // 코스가 적으면 고르게(첫 코스 뒤에 오래 기다리지 않게), 많으면 천천히 시작해서 몰아침
    function warp(x) { return even * x + (1 - even) * x * x * (3 - 2 * x); }
    function inv(y) { var a = 0, b = 1; for (var i = 0; i < 24; i++) { var m = (a + b) / 2; if (warp(m) < y) a = m; else b = m; } return a; }
    var areas = opt.area ? [opt.area] : opt.demo ? [{ lat: 37.527, lon: 126.957, z: 14 }, { lat: 35.16, lon: 129.14, z: 14 }, { lat: 33.507, lon: 126.515, z: 14 }] : pickAreas(runs), range = MO ? window.RMW_ROUTES.monthRange(opt) : 'JAN \u2013 ' + MON[opt.lastMonth == null ? 11 : opt.lastMonth];
    // 코스가 있는 기록 중 가장 길게 뛴 것
    var top = runs.reduce(function (a, r) { return (r.ll || opt.demo) && (!a || r.km > a.km) ? r : a; }, null), most = runs.reduce(function (a, r) { return Math.max(a, r.km); }, 0);
    if (opt.demo && !opt.area) { runs.forEach(function (r) { var y = r.ll ? r.ll[0][0] : 37; r.ak = r === top ? 1 : y < 34 ? 2 : y < 36 ? 1 : 0; }); areas.forEach(function (a, k) { a.runs = runs.filter(function (r) { return r.ak === k; }); }); }
    function inside(a, r) { var R = a.z < 14 ? 8.4 : 4.3, k = Math.cos(a.lat * Math.PI / 180), n = 0; r.ll.forEach(function (q) { if (Math.hypot((q[0] - a.lat) * 111, (q[1] - a.lon) * 111 * k) < R) n++; }); return n / r.ll.length; }
    // 기본: 자주 뛰는 곳에서 1년을 쌓고 → 마지막에 가장 길게 뛴 코스가 있는 곳으로 (제이에스 결정). 지역을 고르면 그곳만. 숫자는 언제나 1년 총합
    var pickd = opt.region >= 0 && areas[opt.region] ? +opt.region : -1, area = areas[Math.max(0, pickd)] || null, far = null, DR = DRAW;
    if (area && pickd < 0 && top && !opt.area && (opt.demo ? top.ak !== 0 : inside(area, top) < 0.75)) { far = opt.demo ? areas[top.ak] : around(top); DR = 9.9; tour = true; }
    // 지도에 보이는 코스에 시간을 나눠 줌. 코스가 없거나 다른 지역인 기록은 숫자만 빠르게 세고 지나가고, 첫 코스는 시작하자마자 그려짐
    var seen = runs.map(function (r) { return !area ? false : opt.demo && !opt.area ? r.ak === 0 : opt.demo ? true : !!r.ll && inside(area, r) > 0.5; }), nv = seen.filter(Boolean).length, one = seen.indexOf(true), wt = seen.map(function (v, i) { return !nv ? 1 : v ? 1 : i < one ? 0 : 0.2; }), ws = wt.reduce(function (a, b) { return a + b; }, 0) || 1, wc = 0;
    live = cl(DR / Math.max(1, nv) * 0.5, LIVE, 2); even = mix(0.75, 0.1, cl((nv - 15) / 45));
    runs.forEach(function (r, i) { r.at = i < one ? START * i / one : START + inv(wc / ws) * (DR - 0.6); wc += wt[i]; r.km0 = km; r.sec0 = sec; r.elev0 = elev; km += r.km; sec += r.sec; elev += r.elev; });
    function copy(at) { return runs.map(function (r) { var o = Object.assign({}, r); o.top = r === top; if (at != null) o.at = at; return o; }); }
    legs.push({ area: area, runs: copy(), t0: START, g1: START + DR, t1: far ? START + DR + 0.7 : TOTAL }); if (far) legs.push({ area: far, runs: copy(-9), t0: START + DR + 0.7, g1: TOTAL, t1: TOTAL, show: true });
    function turn(k) { var l = legs[k]; sc = l.sc; seg = l.seg; cam = l.cam; hero = l.hero; key = l.key; info = l.info; L0 = l.t0; L1 = l.t1; G1 = l.g1; last = k === legs.length - 1; }
    function prep(s, leg) { // 코스를 지도 위 선으로
      var runs = leg.runs, N = runs.length;
      sc = s; var G = s.G, R = G.R, i;
      if (opt.demo) { var mine = opt.area ? runs : runs.filter(function (r) { return areas[r.ak] === leg.area; }); if (!s.fake || s.fake.length !== mine.length) { s.fake = mine.map(function (r) { return { km: r.km }; }); fakeRuns(s, s.fake); } mine.forEach(function (r, i) { r.xy = s.fake[i].xy; }); }
      else runs.forEach(function (r) { r.xy = r.ll && r.ll.map(function (q) { return [(mx(q[1]) - G.cx) * G.M, (G.cy - my(q[0])) * G.M]; }); });
      // 출발·도착 가리기: 모든 코스의 처음과 끝을 조금씩 자르고, 3번 넘게 출발하거나 도착한 곳(집)은 둘레를 통째로 지움. 지운 동그라미의 한가운데가 집이 되지 않게 중심을 옆으로 옮김
      var home = []; if (opt.hide !== false && !opt.demo) runs.forEach(function (r) { if (!r.xy) return; [r.xy[0], r.xy[r.xy.length - 1]].forEach(function (p) { var h = home.filter(function (o) { return Math.hypot(o.x - p[0], o.y - p[1]) < 180; })[0]; if (h) h.n++; else home.push({ x: p[0], y: p[1], n: 1 }); }); });
      home = home.filter(function (h) { return h.n >= 3; }); home.forEach(function (h, i) { var a = rnd(h.x * 0.01 + h.y * 0.013 + i) * 6.283, d = 60 + 90 * rnd(h.x * 0.02 + i); h.x += Math.cos(a) * d; h.y += Math.sin(a) * d; h.r = 330; });
      var out = [], inn = 0, tot = 0, box = []; hero = null;
      runs.forEach(function (r, ri) { // 모든 코스를 같은 간격으로 다시 나눔
        if (!r.xy) return; tot++; var P = r.xy, L = [0], i; for (i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); var len = L[P.length - 1]; if (len < 60) { r.q = null; return; }
        var step = Math.max(16, len / 420), trim = opt.hide === false || opt.demo ? 0 : Math.min(len * 0.2, 180 + 140 * rnd(ri + 0.7)), Q = [], j = 1, x = P[0][0], y = P[0][1];
        for (var s0 = 0; s0 <= len; s0 += step) { while (j < P.length - 1 && L[j] < s0) j++; var v = (s0 - L[j - 1]) / (L[j] - L[j - 1] || 1); x = mix(P[j - 1][0], P[j][0], v); y = mix(P[j - 1][1], P[j][1], v); Q.push([x, y, s0 / len, s0 >= trim && s0 <= len - trim && Math.hypot(x, y) < G.E * 0.8 && !home.some(function (h) { return Math.hypot(h.x - x, h.y - y) < h.r; })]); }
        var near = Q.filter(function (q) { return Math.hypot(q[0], q[1]) < R; }).length / Q.length; r.q = Q; r.in = near; if (near > 0.5) { inn++; Q.forEach(function (q, i) { if (i % 8 === 0 && Math.hypot(q[0], q[1]) < R) box.push(q); }); }
        if (leg.show ? r.top : near > 0.75 && (!hero || r.km > hero.km)) hero = r;
      });
      runs.forEach(function (r) { if (!r.q || r.in < 0.02) return; var i0 = -1, i1 = 0; r.q.forEach(function (q, i) { if (q[3]) { if (i0 < 0) i0 = i; i1 = i; } }); if (i0 < 0) { i0 = 0; i1 = r.q.length - 1; } r.i0 = i0; r.i1 = i1; var u0 = r.q[i0][2], u1 = Math.max(u0 + 1e-4, r.q[i1][2]); // 가린 구간은 건너뛰고 보이는 곳부터 바로 그림
        for (var i = 1; i < r.q.length; i++) { var a = r.q[i - 1], b = r.q[i]; if (!a[3] || !b[3]) continue; out.push(a[0], a[1], s.hAt(a[0], a[1]) + 5, b[0], b[1], s.hAt(b[0], b[1]) + 5, (a[2] - u0) / (u1 - u0), (b[2] - u0) / (u1 - u0), r.at, r === hero ? 1 : 0); } });
      seg = new Float32Array(out); key = s.id + '|' + N + '|' + out.length + '|' + Math.round(km) + '|' + (opt.hide !== false); info = { inside: inn, total: tot, all: N };
      // 카메라: 그 무렵 뛴 곳을 천천히 따라가다가, 마지막에 전체가 보이게 물러남
      var X = box.map(function (q) { return q[0]; }).sort(function (a, b) { return a - b; }), Y = box.map(function (q) { return q[1]; }).sort(function (a, b) { return a - b; }), at = function (A, f) { return A.length ? A[Math.floor((A.length - 1) * f)] : 0; };
      var C = [(at(X, 0.06) + at(X, 0.94)) / 2, (at(Y, 0.06) + at(Y, 0.94)) / 2], span = cl(Math.max(at(X, 0.95) - at(X, 0.05), (at(Y, 0.95) - at(Y, 0.05)) * 0.9), 1800, R * 1.7), K = [];
      for (i = 0; i <= 12; i++) { var tt = leg.t0 + (leg.g1 - leg.t0) * i / 12, sx = 0, sy = 0, w = 0; runs.forEach(function (r) { if (!r.q || r.in < 0.5) return; var g = Math.exp(-Math.pow((r.at - tt) / Math.max(0.3, (leg.g1 - leg.t0) * 0.12), 2)); for (var j = 0; j < r.q.length; j += 12) { sx += r.q[j][0] * g; sy += r.q[j][1] * g; w += g; } }); K.push(w > 1e-6 ? [mix(C[0], cl(sx / w, -R, R), 0.55), mix(C[1], cl(sy / w, -R, R), 0.55)] : C); }
      cam = { C: C, span: span, K: K };
      if (!leg.show) { // 카메라 길: 첫 코스를 적당히 가까이서 비추며 시작해, 지금까지 그린 코스를 모두 담으면서 끝까지 천천히 물러나기만 함 (다시 다가가지 않음)
        var tg = []; runs.forEach(function (r) { if (!r.q || r.in < 0.5) return; var x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; r.q.forEach(function (q) { if (!q[3]) return; x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); }); if (x1 < x0) return; tg.push({ at: r.at, b: [Math.max(x0, C[0] - span * 0.6), Math.min(x1, C[0] + span * 0.6), Math.max(y0, C[1] - span * 0.6), Math.min(y1, C[1] + span * 0.6)] }); });
        if (tg.length) {
          var n = 240, a0 = leg.t0 - 1.5, a1 = leg.g1 + 1, dt = (a1 - a0) / n, sg = 1.5, raw = [], P = [], k = 0, m = Math.ceil(sg * 2.6 / dt), bb = tg[0].b.slice(), j, big = 0, s0 = span * 0.5;
          for (i = 0; i <= n; i++) { var tm = a0 + dt * i; while (k < tg.length - 1 && tm >= tg[k + 1].at - 0.6) { k++; var b = tg[k].b; bb = [Math.min(bb[0], b[0]), Math.max(bb[1], b[1]), Math.min(bb[2], b[2]), Math.max(bb[3], b[3])]; } raw.push([(bb[0] + bb[1]) / 2, (bb[2] + bb[3]) / 2, Math.max(bb[1] - bb[0], (bb[3] - bb[2]) * 0.9) * 1.1]); }
          for (i = 0; i <= n; i++) { var w0 = 0, X0 = 0, Y0 = 0, Z0 = 0; for (j = -m; j <= m; j++) { var q = raw[cl(i + j, 0, n)], ww = Math.exp(-Math.pow(j * dt / sg, 2) / 2); w0 += ww; X0 += q[0] * ww; Y0 += q[1] * ww; Z0 += q[2] * ww; }
            var gg = cl((a0 + dt * i - leg.t0) / (leg.g1 - leg.t0)), mv = sm(gg); big = Math.max(big, mix(s0, span, mv), Math.min(Z0 / w0, span * 1.05)); P.push([mix(X0 / w0, C[0], mv), mix(Y0 / w0, C[1], mv), big]); }
          cam.P = P; cam.a0 = a0; cam.dt = dt;
        }
      }
      if (hero) { var hx = [1e9, -1e9, 1e9, -1e9]; hero.q.forEach(function (q) { hx[0] = Math.min(hx[0], q[0]); hx[1] = Math.max(hx[1], q[0]); hx[2] = Math.min(hx[2], q[1]); hx[3] = Math.max(hx[3], q[1]); }); cam.H = [(hx[0] + hx[1]) / 2, (hx[2] + hx[3]) / 2]; if (leg.show) { cam.span = cl(Math.max(hx[1] - hx[0], (hx[3] - hx[2]) * 0.95) * 1.12, 1500, R * 2); cam.C = cam.H; } }
      leg.sc = sc; leg.seg = seg; leg.cam = cam; leg.hero = hero; leg.key = key + '|' + leg.t0.toFixed(2); leg.info = info;
    }
    var near = null; // 지구본 로딩에서 이어질 때: { k: 몇 배 멀리서, pit: 내려다보는 각도 }
    function view(t, W, H, frac, tall) {
      var sh = tour && last, g = cl((t - L0) / (G1 - L0)), e = sh ? io((t - L0) / 3.2) : last ? io((t - START - DR + 0.9) / 2.6) : 0, x = g * 12, i = Math.min(11, Math.floor(x)), f = x - i, K = cam.K, a = K[Math.max(0, i - 1)], b = K[i], c = K[i + 1], d = K[Math.min(12, i + 2)];
      function cr(k) { return 0.5 * (2 * b[k] + (c[k] - a[k]) * f + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * f * f + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * f * f * f); }
      if (sh) { a = b = c = d = cam.H || cam.C; f = 0; }
      var end = sh ? cam.H || cam.C : cam.H ? [mix(cam.C[0], cam.H[0], 0.4), mix(cam.C[1], cam.H[1], 0.4)] : cam.C, tx = mix(cr(0), end[0], e), ty = mix(cr(1), end[1], e), F = 2.3;
      var trk = cam.span * mix(0.42, 0.6, sm(g)); if (cam.P && !sh) { var pi = cl((t - cam.a0) / cam.dt, 0, cam.P.length - 1.001), p0 = Math.floor(pi), pf = pi - p0, A0 = cam.P[p0], A1 = cam.P[p0 + 1]; tx = mix(mix(A0[0], A1[0], pf), end[0], e); ty = mix(mix(A0[1], A1[1], pf), end[1], e); trk = mix(A0[2], A1[2], pf) * 0.62; }
      // 화면 위까지 지도가 차게 조금 더 내려다봄 (세로 화면은 더)
      var dist = F * mix(trk, cam.span * 0.74, e), pit = tall ? mix(mix(0.82, 0.88, sm(g)), 0.98, e) : mix(mix(0.66, 0.74, sm(g)), 0.88, e), dv = !tour ? 1 : last ? mix(1.9, 1, io((t - L0) / 1.3)) * mix(1.5, 1, e) : mix(1, 2.2, Math.pow(cl((t - L1 + 0.55) / 0.55), 2)), yaw = mix(sh ? -0.3 : -0.4, sh ? 0.42 : 0.2, cl((t - L0) / ((last ? TOTAL : L1) - L0))) + (sh ? 0.06 * Math.sin(t * 0.7) : 0), z = sc.hAt(tx, ty) * 0.6;
      dist *= dv; if (near) { dist *= near.k; pit += near.dp || 0; } var eye = [tx - Math.sin(yaw) * Math.cos(pit) * dist, ty - Math.cos(yaw) * Math.cos(pit) * dist, z + Math.sin(pit) * dist], gr = sc.hAt(eye[0], eye[1]) + 120; if (eye[2] < gr) eye[2] = gr;
      return { at: [tx, ty], pit: pit, yaw: yaw, F: F, eye: eye, M: mat(eye, [tx, ty, z], W, H, F, 1 - 2 * frac, dist), pk: F * W / 2, dist: dist, fog: [dist * 1.1 + sc.G.R * 0.4, dist * 1.2 + sc.G.R * 1.5] };
    }
    function paintGL(t, V, tone, frac) {
      var W = Math.round(V.w * S), H = Math.round(V.h * S), o = view(t, W, H, frac, isTall(V)), BG = rgb(TONES[tone]), FG = tone === 'white' ? [0.05, 0.05, 0.05] : [1, 1, 1], amp = tone === 'white' ? 0.85 : 1;
      if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; } upload(sc, seg, key); gl.viewport(0, 0, W, H); gl.clearColor(BG[0], BG[1], BG[2], 1); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.CULL_FACE);
      function use(n, x) { var P = pr[n], U = P.u; gl.useProgram(P.p); gl.uniformMatrix4fv(U.M, false, o.M); if (U.eye) gl.uniform3fv(U.eye, o.eye); if (U.fog) gl.uniform2fv(U.fog, o.fog); if (U.px) gl.uniform2f(U.px, W / 2, H / 2); if (U.pk) gl.uniform1f(U.pk, o.pk); if (U.cs) gl.uniform1f(U.cs, 34 * Math.max(1, Math.pow(2, 13 - sc.area.z))); if (U.BG) gl.uniform3fv(U.BG, BG); if (U.FG) gl.uniform3fv(U.FG, FG); if (U.amp) gl.uniform1f(U.amp, amp * (x || 1)); return U; }
      var g = bound, normal = function () { gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE); };
      gl.disable(gl.BLEND); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(2, 4); use('land'); gl.bindVertexArray(g.land.v); gl.drawElements(gl.TRIANGLES, g.land.n, gl.UNSIGNED_INT, 0); gl.polygonOffset(-1, -2400); // 넓은 바다에서 땅이 물 위로 비치지 않게 물을 살짝 앞으로
      use('mesh'); gl.bindVertexArray(g.water.v); gl.depthMask(false); gl.drawArrays(gl.TRIANGLES, 0, g.water.n); gl.depthMask(true); gl.disable(gl.POLYGON_OFFSET_FILL);
      use('mesh'); gl.bindVertexArray(g.bld.v); gl.drawArrays(gl.TRIANGLES, 0, g.bld.n);
      gl.enable(gl.BLEND); normal(); gl.depthMask(false); use('thin'); gl.bindVertexArray(g.thin.v); gl.drawArrays(gl.LINES, 0, g.thin.n); use('road'); gl.bindVertexArray(g.road.v); gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, g.road.n);
      // 코스: 번지는 빛 → 선. 어두운 배경에서는 겹칠수록 밝아짐
      var sh = tour && last, e = sh ? 1 : last ? io((t - START - DR - 0.1) / 1.1) : 0, dense = cl(0.95 * Math.sqrt(36 / Math.max(1, info.inside)), 0.2, 0.9), dark = tone !== 'white'; gl.bindVertexArray(g.run.v);
      function pass(only, w, A, glow, C) { var U = use('run'); gl.uniform1f(U.T, t); gl.uniform1f(U.LV, live); gl.uniform1f(U.W, w); gl.uniform1f(U.sc, 1); gl.uniform1i(U.only, only); gl.uniform1f(U.A, A); gl.uniform1f(U.glow, glow); gl.uniform1f(U.F, only ? hf : 0); gl.uniform3fv(U.C, C); gl.uniform3fv(U.HOT, dark ? [1, 1, 1] : OR); gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, g.run.n); }
      var hf = hero ? cl((t - hero.at) / live) : 0, h2 = hero && last ? io((t - (sh ? L0 + 0.55 : START + DR + 0.5)) / (sh ? 2 : 1.7)) : 0, ash = OR.map(function (x, i) { return mix(x, dark ? mix(x, 1, 0.82) : 0.62, e); }), fade = 1 - 0.55 * e;
      // 번지는 빛은 겹쳐도 더 밝아지지 않게 가장 밝은 값만 남김 → 같은 길을 수십 번 뛰어도 오렌지가 유지됨
      function glow(only, w, A, C) { gl.blendEquation(dark ? gl.MAX : gl.MIN); pass(only, w, A, dark ? 2 : 3, C); gl.blendEquation(gl.FUNC_ADD); }
      normal(); glow(0, 24, fade, ash); pass(0, 3.1, dense * fade, 0, ash);
      if (hero) { hf = 1 - Math.pow(1 - hf, 2); if (e < 1) { glow(1, 24, 1 - e, OR); pass(1, 3.1, dense * (1 - e), 0, OR); } if (h2 > 0) { hf = h2; gl.disable(gl.DEPTH_TEST); glow(1, 54, 1, OR); pass(1, 8.5, 1, 0, OR); gl.enable(gl.DEPTH_TEST); } }
      gl.bindVertexArray(null); gl.depthMask(true);
      o.h2 = h2; o.W = W; o.H = H; return o;
    }
    function spot(o, V, q) { var x = q[0], y = q[1], z = sc.hAt(x, y) + 5, m = o.M, w = m[3] * x + m[7] * y + m[11] * z + m[15]; if (w < 20) return null; return [V.x + V.w * (0.5 + 0.5 * (m[0] * x + m[4] * y + m[8] * z + m[12]) / w), V.y + V.h * (0.5 - 0.5 * (m[1] * x + m[5] * y + m[9] * z + m[13]) / w)]; }

    function scene(c, p, V, tone) {
      var t = p * TOTAL, FG = tone === 'white' ? '#111111' : '#FFFFFF', BG = TONES[tone], i = 0; c.fillStyle = BG; c.fillRect(V.x, V.y, V.w, V.h);
      var K = 0; while (K < legs.length - 1 && t >= legs[K].t1) K++; turn(K);
      var yw = 0; if (sc && initGL()) {
        var frac = (ayOf(V) - V.y) / V.h, o = paintGL(t, V, tone, frac); yw = o.yaw; c.drawImage(cv, V.x, V.y, V.w, V.h);
        legs[K].runs.forEach(function (r) { if (!r.q) return; var f = (t - r.at) / live; if (f <= 0 || f > 1.25) return; f = 1 - Math.pow(1 - cl(f), 2); var q = r.q[Math.round(mix(r.i0 || 0, r.i1 || 0, f))]; if (!q[3]) return; var s = spot(o, V, q); if (!s) return; c.globalAlpha = cl((1.25 - (t - r.at) / live) * 4); c.fillStyle = tone === 'white' ? '#111111' : '#FFFFFF'; c.beginPath(); c.arc(s[0], s[1], 3.6, 0, 6.29); c.fill(); });
        if (hero && o.h2 > 0 && o.h2 < 1) { var hq = hero.q[Math.round(o.h2 * (hero.q.length - 1))], hs = hq[3] && spot(o, V, hq); if (hs) { c.globalAlpha = 1; c.fillStyle = FG; c.beginPath(); c.arc(hs[0], hs[1], 6, 0, 6.29); c.fill(); } }
        var veil = tour ? Math.max(K ? 1 - cl((t - L0) / 0.35) : 0, last ? 0 : cl((t - L1 + 0.3) / 0.3)) : 0; c.globalAlpha = 1; if (veil > 0) { c.globalAlpha = veil; c.fillStyle = BG; c.fillRect(V.x, V.y, V.w, V.h); c.globalAlpha = 1; }
      } else flat(c, V, t, FG);
      // 글자 자리는 배경색으로 부드럽게 비움
      var ga = low(V, MO ? fit.mart - 70 : 470), g1 = c.createLinearGradient(0, ga, 0, low(V, MO ? fit.mart + 23 : 580)); g1.addColorStop(0, BG + '00'); g1.addColorStop(1, BG + 'F2'); c.fillStyle = g1; c.fillRect(V.x, ga, V.w, V.y + V.h - ga);
      while (i < N && runs[i].at <= t) i++; var r = runs[Math.max(0, i - 1)], f = i ? cl((t - r.at) / ((i < N ? runs[i].at : r.at + 0.35) - r.at)) : 0, kmN = i ? r.km0 + r.km * f : 0, secN = i ? r.sec0 + r.sec * f : 0, elN = i ? r.elev0 + r.elev * f : 0, e = cl((t - START - DR + 0.1) / 0.6);
      return { t: t, i: i, r: r, K: K, km: kmN, sec: secN, el: elN, e: e, FG: FG, tone: tone, yaw: yw };
    }
    function flat(c, V, t, FG) { // 지도 없이 코스 자리만 (썸네일, 지도를 못 받았을 때)
      if (!area) return; var M = 40075016.68 * Math.cos(area.lat * Math.PI / 180), k = 470 / (area.z < 14 ? 13000 : 6800), cx = mx(area.lon), cy = my(area.lat); c.save(); c.beginPath(); c.rect(V.x, V.y, V.w, V.h); c.clip(); c.strokeStyle = ORC; c.lineWidth = 1.6; c.lineJoin = 'round'; c.globalAlpha = 0.55;
      legs[legs.length - 1].runs.forEach(function (r, n) { var P = opt.demo ? null : r.ll; if (!P) { if (!opt.demo || n % 3) return; P = null; } c.beginPath(); if (P) P.forEach(function (q, i) { if (i % 3) return; c.lineTo(270 + (mx(q[1]) - cx) * M * k, ayOf(V) + (my(q[0]) - cy) * M * k * 0.62); }); else { var a = rnd(n) * 6.28, x = 270, y = ayOf(V); c.moveTo(x, y); for (var s = 0; s < 9; s++) { a += (rnd(n + s * 0.3) < 0.4 ? 1.57 : 0) * (rnd(n + s) < 0.5 ? 1 : -1); var l = 20 + 34 * rnd(n * 3 + s); x += Math.cos(Math.round(a / 0.785) * 0.785 + 0.3) * l; y += Math.sin(Math.round(a / 0.785) * 0.785 + 0.3) * l * 0.6; c.lineTo(x, y); } } c.stroke(); }); c.restore();
    }
    function size(c) { // 아래 큰 숫자의 글꼴·크기. 연말은 로딩의 2026도 같은 크기
      var nf = MO ? fit.nf : ex, kr = MO ? fit.kr : 0.27; c.textAlign = 'left'; c.font = nf(100);
      return { nf: nf, kr: kr, px: MO ? fit.npx : Math.min(118, 476 / ((c.measureText(n0(km * u.d)).width + c.measureText(u.dl).width * kr) / 100 + 0.09)) };
    }
    // 연말 지구본의 제목 (제이에스): 2026은 거리 숫자와 같은 자리·크기, 그 위에 YEAR IN RUNNING
    function yearTitle(V) {
      var x = document.createElement('canvas').getContext('2d'), q = isTall(V) ? TALL : 1, X = function (a) { return a * q + 270 * (1 - q) - V.x; }, Y = function (a) { return low(V, a) - V.y; };
      return { rows: function () { // 글꼴을 받은 뒤의 크기로 그리도록 그릴 때마다 잼
        var z = size(x); x.font = ex(z.px); var cap = x.measureText('0').actualBoundingBoxAscent;
        if (window.RMW_REC && window.RMW_REC.has('earth')) { var bw = MO ? window.RMW_ROUTES.LONG[opt.month] : String(opt.year), hp; x.font = '100px RCSerif, Georgia, serif'; hp = Math.min(MO ? 124 : 158, 47600 / x.measureText(bw).width); return [{ s: MO ? 'Running ' + opt.year : 'Year in running', f: 'italic @px RCSerifI, Georgia, serif', px: 30 * q, x: X(33), y: Y(652 - hp * 0.66 - 27) }, { s: bw, f: '@px RCSerif, Georgia, serif', px: hp * q, x: X(29), y: Y(652) }]; } return [{ s: 'YEAR IN RUNNING', f: mo('@'), px: 22 * q, x: X(32), y: Y(652 - cap - 18) }, { s: String(opt.year), f: ex('@'), px: z.px * q, x: X(30), y: Y(652) }];
      }, y: [0], step: 40 * q, ga: Y(470), gb: Y(580) };
    }
    function words(c, s, V) { // 글자: 다른 코스 템플릿과 같은 자리·글꼴
      var RC = window.RMW_REC && window.RMW_REC.has('earth', MO) ? window.RMW_REC : null;
      if (RC) { // 종이 지도 구성 (record.js)
        var q = isTall(V) ? TALL : 1, dn = s.e >= 1 || s.i >= N && s.t > START + DR, a0 = legs[s.K].area, pl = a0 && a0.en ? a0.en.slice(0, 22) : '', f0 = hero && last ? cl((s.t - (tour ? L0 + 0.35 : START + DR + 0.6)) / 0.5) : 0, low1 = function (m) { return m.charAt(0) + m.slice(1).toLowerCase(); };
        var reel = V.x > 0; c.save(); if (reel) { c.scale(1 / q, 1 / q); c.translate(-270 * (1 - q), -360 * (1 - q)); c.translate(33.8, 49); c.scale(0.873, 0.873); } // 릴스: 지도 테두리와 글자를 안전 영역 안에
        RC.sheet(c, { F: reel ? { x: (36 + V.x - 33.8) / 0.873, y: (126 + V.y - 49) / 0.873, w: 429 / 0.873, h: 633 / 0.873 } : null, R: reel ? { x: (V.x - 33.8) / 0.873, y: (V.y - 49) / 0.873, w: V.w / 0.873, h: V.h / 0.873 } : { x: (V.x - 270 * (1 - q)) / q, y: (V.y - 360 * (1 - q)) / q, w: V.w / q, h: V.h / q }, km: n0(dn ? km * u.d : s.km * u.d), KM: n0(km * u.d), kmN: (dn ? km : s.km) * u.d, KMN: km * u.d, dl: u.dl, n: s.i, noun: String(opt.noun).toUpperCase(), hrs: n0(s.sec / 3600), el: n0(s.el * u.e), eu: u.el, year: opt.year, month: MO ? window.RMW_ROUTES.LONG[opt.month] : '', place: pl, yaw: s.yaw, fin: f0, long: hero ? (hero.km >= most - 0.01 ? 'Longest, ' : '') + low1(MON[hero.m]) + ' ' + hero.day + ', ' + (hero.km * u.d).toFixed(1) + ' ' + u.dl.toLowerCase() : '', credit: sc ? CREDIT : '', FG: s.FG, BG: TONES[s.tone], light: s.tone === 'white' });
        c.restore(); return;
      }
      var full = n0(km * u.d), num = n0(km * u.d === 0 ? 0 : s.km * u.d), px = 118, FG = s.FG; if (s.e >= 1 || s.i >= N && s.t > START + DR) num = full;
      var ar = legs[s.K].area, nm = ar && ar.en ? ar.en.slice(0, 13) : '', fin = hero && last && s.t > (tour ? L0 + 0.35 : START + DR + 0.6), hd = fin ? (nm && (tour || pickd >= 0) ? nm + ' \u00B7 ' : hero.km >= most - 0.01 ? 'LONGEST ' : '') + MON[hero.m] + ' ' + hero.day + ' \u00B7 ' + (hero.km * u.d).toFixed(1) + ' ' + u.dl : s.i && s.i < N ? (nm && pickd >= 0 ? nm + ' \u00B7 ' : '') + MON[s.r.m] + ' ' + s.r.day : range;
      if (MO) window.RMW_ROUTES.monthName(c, opt.month, FG, 0, fit);
      // 지도가 맨 위까지 차서, 위쪽 글자는 둥근 배경 위에
      var ph = isTall(V) ? 2 : 40, inkP = TONES[s.tone]; function pill(s, x, right, bg, col) { c.font = mo(15); var w = c.measureText(s).width + 26; c.fillStyle = bg; c.beginPath(); c.roundRect(right ? x - w : x, ph - 20, w, 30, 15); c.fill(); text(c, s, right ? x - 13 : x + 13, ph, mo(15), col, right ? 'right' : 'left'); }
      pill(String(opt.year), 32, false, FG, inkP); pill(hd, 508, true, fin ? ORC : FG, fin ? '#111111' : inkP);
      var z = size(c), nf = z.nf, kr = z.kr; px = z.px; text(c, num, 30, 652, nf(px), FG); if (MO || s.e > 0) { c.globalAlpha = MO ? 1 : s.e; var kx = 30 + c.measureText(num).width + px * 0.09; text(c, u.dl, kx, 652, nf(px * kr), FG); c.globalAlpha = 1; }
      window.RMW_ROUTES.foot(c, [s.i + ' ' + String(opt.noun).toUpperCase(), n0(s.sec / 3600) + ' HOURS', '+' + n0(s.el * u.e) + ' ' + u.el], FG);
      if (sc) { c.globalAlpha = 0.6; text(c, CREDIT, 32, 709, '400 7.5px "Space Mono", ui-monospace, monospace', FG); c.globalAlpha = 1; }
    }
    function draw(c, p, V, style, tone) {
      tone = TONES[tone] ? tone : 'black'; c.save(); var s = scene(c, p, V, tone);
      if (V.h / V.w >= 1.5) { c.translate(270 * (1 - TALL), 360 * (1 - TALL)); c.scale(TALL, TALL); } words(c, s, V); c.restore();
    }
    return {
      draw: draw, ms: TOTAL * 1000, loaded: function () { return !!sc; }, info: function () { var o = legs[0].info || { inside: 0 }, n = runs.filter(function (r) { return r.ll; }).length; return { inside: o.inside, total: n }; }, tour: function () { return tour; },
      areas: function () { return areas.map(function (a) { return { ko: a.ko, en: a.en, n: a.runs ? a.runs.length : 0 }; }); }, names: function () { return Promise.all(areas.map(function (a) { return a.en ? null : nameOf(a); })); }, error: function () { return fail; }, area: area,
      cam: function () { return cam; }, stat: function () { return sc && sc.stat; },
      // 지구본 로딩(globe.js)용: 첫 장면의 시점, 멀리서 다가가는 첫 장면
      where: function (V) { turn(0); var o = view(0, 1080, 1440, 0.4, V && isTall(V)); return { x: o.at[0], y: o.at[1], dist: o.dist, pit: o.pit, yaw: o.yaw, F: o.F, ay: V ? ayOf(V) : 300 }; },
      // k: 몇 배 멀리서, dp: 더 내려다보는 각도, tau: 달리기가 시작된 뒤의 시간(초). 줌인되는 동안에도 코스가 그려짐
      intro: function (c, V, tone, k, dp, tau) { near = { k: k, dp: dp }; tone = TONES[tone] ? tone : 'black'; c.save(); try { var s = scene(c, (tau || 0) / TOTAL, V, tone); } finally { near = null; c.restore(); } return s; },
      over: function (c, V, s) { c.save(); if (isTall(V)) { c.translate(270 * (1 - TALL), 360 * (1 - TALL)); c.scale(TALL, TALL); } words(c, s, V); c.restore(); }, // 글자만
      // 월말 결산 지구본의 제목 자리: 달 이름은 이어지는 지도 화면과 똑같은 자리. 540 기준, 화면 왼쪽 위가 0
      title: function (V) { if (!MO || window.RMW_REC && window.RMW_REC.has('earth', MO)) return yearTitle(V); var q = isTall(V) ? TALL : 1, X = function (x) { return x * q + 270 * (1 - q) - V.x; }, Y = function (y) { return low(V, y) - V.y; }, st = 652 - fit.base; return { year: String(opt.year), m: opt.month, x: X(32), mx: X(fit.x), y: [Y(fit.base - st), Y(fit.base), Y(652)], px: fit.px * q, step: st * q, ga: Y(fit.mart - 70), gb: Y(fit.mart + 23) }; },
      thumb: function (c, V, tone) { draw(c, 1, V, 'earth', tone); },
ready: function (V, style, cb) {
        if (sc) { cb(true); return; } if (!area) { fail = 'area'; cb(false); return; }
        try { if (!initGL()) throw new Error('webgl2'); } catch (e) { fail = String(e.message || e); console.warn(e); cb(false); return; }
        var names = areas.concat(far && areas.indexOf(far) < 0 ? [far] : []), all = loadScene(area).then(function (s) { prep(s, legs[0]); if (!far) return; // 마지막 장소의 지도를 못 받으면 자주 뛰는 곳에서 끝냄
          return loadScene(far).then(function (s) { prep(s, legs[1]); if (!legs[1].hero) throw new Error('hero'); }).catch(function (e) { console.warn('atlas far', e); legs.length = 1; legs[0].t1 = TOTAL; tour = false; }); });
        Promise.all([all, Promise.race([Promise.all(names.map(function (a) { return a.en ? null : nameOf(a); })), new Promise(function (r) { setTimeout(r, 5000); })])]).then(function () { turn(legs.length - 1); cb(true); }).catch(function (e) { fail = String(e.message || e); console.warn('atlas', e); cb(false); });
      }
    };
  };
  window.RMW_ATLAS.MS = TOTAL * 1000;
})();
