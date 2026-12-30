/* 산 수집 (테스트) — 트레일러닝·하이킹으로 다녀온 산을 실제 지형대로 등고선을 쌓은 미니어처로 만들어 나열
   RM_PEAKS.load(기록들, { small, say }) → Promise<산 목록>   기록: { d: '2026-12-13', km, up, sec, ll: [[위도, 경도], ...] } 또는 예시 { d, at: [위도, 경도] }
   var P = RM_PEAKS.scene(canvas, 산 목록, { runs, year, month }); P.draw(초, 화면비율 자리, { mat, tone }) → 글자 자리 / RM_PEAKS.words(...)
   지도 재료(무료, 출처 표기 필수): 산 이름 = OpenFreeMap(OpenMapTiles, OpenStreetMap) / 높낮이 = Terrain Tiles(Mapzen, AWS). 코스 자체는 이 기기 밖으로 나가지 않음 */
(function () {
  'use strict';
  var SRC = window.RM3_SRC || { tiles: 'https://tiles.openfreemap.org/planet', dem: 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png' };
  function cl(x, a, b) { a = a == null ? 0 : a; b = b == null ? 1 : b; return Math.min(b, Math.max(a, x)); }
  function mix(a, b, u) { return a + (b - a) * u; }
  function sm(x) { x = cl(x); return x * x * (3 - 2 * x); }
  function out(x) { return 1 - Math.pow(1 - cl(x), 3); }
  function rnd(n) { var x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  function mx(lon) { return (lon + 180) / 360; }
  function my(lat) { var r = lat * Math.PI / 180; return (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2; }
  function dist(a, b) { return 111195 * Math.hypot(a[0] - b[0], (a[1] - b[1]) * Math.cos(a[0] * Math.PI / 180)); }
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

  var tileURL = null, TX = {}, DZ = 12;
  function getURL() { return tileURL || (tileURL = SRC.url ? Promise.resolve(SRC.url) : fetch(SRC.tiles).then(function (r) { if (!r.ok) throw new Error('tilejson ' + r.status); return r.json(); }).then(function (j) { return j.tiles[0]; }).catch(function (e) { tileURL = null; throw e; })); }
  function fill(u, z, x, y) { return u.replace('{z}', z).replace('{x}', x).replace('{y}', y); }
  function pool(list, n, fn) { var i = 0; function next() { if (i >= list.length) return Promise.resolve(); var k = i++; return Promise.resolve(fn(list[k], k)).then(next); } return Promise.all(list.slice(0, n).map(next)); }
  /* ---------- 높낮이 ---------- */
  function demTile(k) { // 'x,y' → 256×256 높이
    if (TX[k]) return TX[k].p; var o = TX[k] = { h: null }, q = k.split(','); return o.p = new Promise(function (res) { var im = new Image(), t = setTimeout(res, 14000); im.crossOrigin = 'anonymous'; im.onload = function () { clearTimeout(t); try { var c = document.createElement('canvas'); c.width = c.height = 256; var g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0); var d = g.getImageData(0, 0, 256, 256).data, h = new Float32Array(65536); for (var i = 0; i < 65536; i++) h[i] = d[i * 4] * 256 + d[i * 4 + 1] + d[i * 4 + 2] / 256 - 32768; o.h = h; } catch (e) { console.warn(e); } res(); }; im.onerror = function () { clearTimeout(t); delete TX[k]; res(); }; im.src = fill(SRC.dem, DZ, q[0], q[1]); });
  }
  function px1(X, Y) { var a = Math.floor(X / 256), b = Math.floor(Y / 256), t = TX[a + ',' + b]; return t && t.h ? t.h[(Y - b * 256) * 256 + X - a * 256] : 0; }
  function elev(lat, lon) { var n = Math.pow(2, DZ) * 256, u = mx(lon) * n - 0.5, v = my(lat) * n - 0.5, a = Math.floor(u), b = Math.floor(v); u -= a; v -= b; return mix(mix(px1(a, b), px1(a + 1, b), u), mix(px1(a, b + 1), px1(a + 1, b + 1), u), v); }
  function need(set, lat, lon, m) { var n = Math.pow(2, DZ), r = m / (40075016 * Math.cos(lat * Math.PI / 180)) * n, x = mx(lon) * n, y = my(lat) * n; for (var i = Math.floor(x - r); i <= Math.floor(x + r); i++) for (var j = Math.floor(y - r); j <= Math.floor(y + r); j++) set.add(i + ',' + j); }
  function getDem(set, say, word) { var L = Array.from(set), n = 0; return pool(L, 12, function (k) { return demTile(k).then(function () { n++; say(word + ' ' + n + '/' + L.length); }); }); }
  /* ---------- 산 이름 ---------- */
  var PK = {}; function peaksIn(k) { // z14 조각 하나에 든 봉우리
    if (PK[k]) return PK[k]; var q = k.split(',').map(Number), n = 16384; return PK[k] = getURL().then(function (url) { return fetch(fill(url, 14, q[0], q[1])); }).then(function (r) { if (r.status === 204 || r.status === 404) return null; if (!r.ok) throw new Error('tile ' + r.status); return r.arrayBuffer(); }).then(function (b) { var L = []; if (b && b.byteLength) readTile(b, { mountain_peak: 1 }, function (l, p, type, g, ext) { if (type !== 1 || !g[0]) return; if (p.class && !/peak|volcano/.test(p.class)) return; var nm = p['name:ko'] || p.name; if (!nm) return; var X = (q[0] + g[0][0][0] / ext) / n, Y = (q[1] + g[0][0][1] / ext) / n; L.push({ raw: String(nm), name: proper({ name: String(nm), at: [Math.atan(Math.sinh(Math.PI * (1 - 2 * Y))) * 180 / Math.PI, X * 360 - 180] }), en: p['name:en'] || p.name_en || p['name:latin'] || '', ele: +p.ele || 0, at: [Math.atan(Math.sinh(Math.PI * (1 - 2 * Y))) * 180 / Math.PI, X * 360 - 180] }); }); return L; }).catch(function (e) { console.warn(e); delete PK[k]; return []; });
  }
  function around(at, m) { var n = 16384, r = m / (40075016 * Math.cos(at[0] * Math.PI / 180)) * n, x = mx(at[1]) * n, y = my(at[0]) * n, L = []; for (var i = Math.floor(x - r); i <= Math.floor(x + r); i++) for (var j = Math.floor(y - r); j <= Math.floor(y + r); j++) L.push(i + ',' + j); return Promise.all(L.map(peaksIn)).then(function (a) { return [].concat.apply([], a.map(function (q) { return q || []; })); }); }
  // 봉우리 이름 → 산 이름: '북한산(백운대)'·'도봉산신선대'는 앞의 산 이름만, 봉우리 이름만 있는 유명한 산은 표에서
  var FAMED = [['청계산', 37.4283, 127.0455], ['설악산', 38.1191, 128.4654], ['지리산', 35.337, 127.7306], ['북한산', 37.6587, 126.9779], ['도봉산', 37.6988, 127.0154], ['관악산', 37.4446, 126.9638], ['한라산', 33.3617, 126.5292], ['덕유산', 35.8602, 127.7464], ['오대산', 37.7946, 128.5432], ['소백산', 36.9576, 128.4847], ['계룡산', 36.3427, 127.2059], ['속리산', 36.5431, 127.8706], ['치악산', 37.3650, 128.0556], ['월악산', 36.8868, 128.1056], ['가야산', 35.8232, 128.1227], ['내장산', 35.4779, 126.8893], ['무등산', 35.1342, 126.9888]];
  function proper(p) { var s = p.name.replace(/\s*[(（].*$/, '').trim(), m = /^(.{1,6}?(?:산|악산))\s*(.{2,})$/.exec(s); if (m && !/^(산성|성|장)/.test(m[2])) s = m[1]; if (!/(산|악)$/.test(s)) FAMED.forEach(function (f) { if (dist([f[1], f[2]], p.at) < 1600) s = f[0]; }); return s; }
  function off(at, dx, dy) { return [at[0] + dy / 111195, at[1] + dx / (111195 * Math.cos(at[0] * Math.PI / 180))]; }
  function climb(at, max) { var p = at, e = elev(p[0], p[1]); for (var s = 0; s < 80; s++) { var b = null, be = e; for (var k = 0; k < 8; k++) { var q = off(p, Math.cos(k * 0.785) * 35, Math.sin(k * 0.785) * 35), h = elev(q[0], q[1]); if (h > be) { be = h; b = q; } } if (!b || dist(b, at) > max) break; p = b; e = be; } return p; }
  function ridge(at) { // 예시용: 정상에서 능선을 따라 양쪽으로 내려가는 길
    var arms = [], a0 = 0, best = -1; for (var k = 0; k < 24; k++) { var q = off(at, Math.cos(k / 24 * 6.283) * 500, Math.sin(k / 24 * 6.283) * 500), h = elev(q[0], q[1]); if (h > best) { best = h; a0 = k / 24 * 6.283; } }
    [a0, null].forEach(function (a) { if (a === null) { var m = -1; for (var k = 0; k < 24; k++) { var g = k / 24 * 6.283; if (Math.cos(g - a0) > 0.2) continue; var q = off(at, Math.cos(g) * 500, Math.sin(g) * 500), h = elev(q[0], q[1]); if (h > m) { m = h; a = g; } } } var p = at, P = [at]; for (var s = 0; s < 70; s++) { var b = null, bh = -1, ba = a; for (var j = -5; j <= 5; j++) { var g2 = a + j * 0.16, q2 = off(p, Math.cos(g2) * 90, Math.sin(g2) * 90), h2 = elev(q2[0], q2[1]) - Math.abs(j) * 1.2; if (h2 > bh) { bh = h2; b = q2; ba = g2; } } a = mix(a, ba, 0.7); p = b; P.push(p); if (dist(p, at) > 3800) break; } arms.push(P); });
    return arms[0].slice().reverse().concat(arms[1].slice(1));
  }

  function load(runs, opt) {
    var say = opt.say || function () {}, set = new Set(); runs.forEach(function (r) { if (r.at) need(set, r.at[0], r.at[1], 4200); else r.ll.forEach(function (p, i) { if (i % 4 === 0) need(set, p[0], p[1], 60); }); });
    say('TERRAIN'); var found = [];
    return getDem(set, say, 'TERRAIN').then(function () {
      if (!Object.keys(TX).some(function (k) { return TX[k].h; })) throw new Error('dem');
      var jobs = []; runs.forEach(function (r) {
        if (r.at) { jobs.push({ r: r, at: climb(r.at, 500), h: 0, demo: true }); return; }
        var P = [], a = null; r.ll.forEach(function (p) { if (a) { var L = dist(a, p), n = Math.max(1, Math.round(L / 60)); if (L < 3000) for (var k = 1; k <= n; k++) P.push([mix(a[0], p[0], k / n), mix(a[1], p[1], k / n)]); } a = p; }); if (P.length < 10) return;
        var H = P.map(function (p) { return elev(p[0], p[1]); }), hi = [], i, lo = H[0], top = 0, up = false; // 앞뒤로 70m 넘게 솟은 곳
        for (i = 1; i < H.length; i++) { if (up) { if (H[i] > H[top]) top = i; else if (H[i] < H[top] - 70) { hi.push(top); up = false; lo = H[i]; } } else { if (H[i] < lo) lo = H[i]; if (H[i] > lo + 70) { up = true; top = i; } } } if (up) hi.push(top);
        hi.sort(function (x, y) { return H[y] - H[x]; }).slice(0, 6).forEach(function (i) { jobs.push({ r: r, at: P[i], h: H[i], P: P }); });
      });
      var n = 0; return pool(jobs, 6, function (j) { return around(j.at, 420).then(function (L) { n++; say('PEAKS ' + n + '/' + jobs.length); var b = null, bs = 1e9; L.forEach(function (p) { var d = dist(p.at, j.at); if (d > (j.demo ? 700 : 380)) return; var s = d - (/(산|악)$/.test(p.name) ? 260 : 0) - (p.ele || 0) * 0.15; if (s < bs) { bs = s; b = p; } }); if (b) found.push({ p: b, r: j.r }); else if (j.demo) found.push({ p: { name: j.r.name || '', at: j.at, ele: 0 }, r: j.r }); }); });
    }).then(function () {
      // 같은 산은 하나로: 1.3km 안의 봉우리는 '산'으로 끝나는 이름과 높은 쪽을 남김
      var G = []; found.sort(function (a, b) { var A = /(산|악)$/.test(a.p.name) ? 1 : 0, B = /(산|악)$/.test(b.p.name) ? 1 : 0; return B - A || (b.p.ele || elev(b.p.at[0], b.p.at[1])) - (a.p.ele || elev(a.p.at[0], a.p.at[1])); });
      found.forEach(function (f) { var g = G.filter(function (g) { return dist(g.at, f.p.at) < 1300; })[0]; if (!g) G.push(g = { name: f.p.name, en: f.p.en, at: f.p.at, ele: Math.round(f.p.ele || elev(f.p.at[0], f.p.at[1])), runs: [] }); if (g.runs.indexOf(f.r) < 0) g.runs.push(f.r); });
      G.forEach(function (g) { g.runs.sort(function (a, b) { return a.d < b.d ? -1 : 1; }); g.d = g.runs[0].d; }); var all = G.length; G.sort(function (a, b) { return b.runs.length - a.runs.length || b.ele - a.ele; }); var keep = G.slice().sort(function (a, b) { return b.ele - a.ele; }).slice(0, 14); G.forEach(function (g) { if (keep.length < 24 && keep.indexOf(g) < 0) keep.push(g); }); G = keep.sort(function (a, b) { return a.d < b.d ? -1 : a.d > b.d ? 1 : a.ele - b.ele; });
      if (!G.length) throw new Error('none'); var s2 = new Set(); G.forEach(function (g) { need(s2, g.at[0], g.at[1], 3900); }); return getDem(s2, say, 'MODEL').then(function () { say('STACKING'); return new Promise(function (k) { setTimeout(k, 30); }); }).then(function () { G.forEach(function (g) { model(g, opt.small); }); G.all = all; return G; });
    });
  }

  /* ---------- 등고선을 한 장씩 오려 쌓기 ---------- */
  function rings(F, n, iso) { // F: (n+1)² 값. iso보다 높은 곳의 테두리 (높은 쪽이 왼쪽)
    var seg = new Map(), W = n + 1; function id(i, j, v) { return (j * W + i) * 2 + v; } function pt(e) { var v = e & 1, k = e >> 1, i = k % W, j = (k - i) / W, a = F[k] - iso, b = F[v ? k + W : k + 1] - iso, t = cl(a / (a - b), 0.001, 0.999); return v ? [i, j + t] : [i + t, j]; }
    for (var j = 0; j < n; j++) for (var i = 0; i < n; i++) { var k = j * W + i, c = (F[k] > iso ? 1 : 0) | (F[k + 1] > iso ? 2 : 0) | (F[k + W + 1] > iso ? 4 : 0) | (F[k + W] > iso ? 8 : 0); if (!c || c === 15) continue; var b = id(i, j, 0), r = id(i + 1, j, 1), t = id(i, j + 1, 0), l = id(i, j, 1);
      ({ 1: [[b, l]], 2: [[r, b]], 3: [[r, l]], 4: [[t, r]], 5: [[b, r], [t, l]], 6: [[t, b]], 7: [[t, l]], 8: [[l, t]], 9: [[b, t]], 10: [[l, b], [r, t]], 11: [[r, t]], 12: [[l, r]], 13: [[b, r]], 14: [[l, b]] })[c].forEach(function (s) { seg.set(s[0], s[1]); }); }
    var R = []; while (seg.size) { var s0 = seg.keys().next().value, e = s0, P = []; while (seg.has(e)) { P.push(pt(e)); var nx = seg.get(e); seg.delete(e); e = nx; } if (P.length > 7) R.push(P); } return R;
  }
  function soft(P) { var o = [], n = P.length; for (var i = 0; i < n; i++) { var a = P[(i + n - 1) % n], b = P[i], c = P[(i + 1) % n]; o.push([(a[0] + 2 * b[0] + c[0]) / 4, (a[1] + 2 * b[1] + c[1]) / 4]); } return o; }
  function area(P) { var A = 0; for (var i = 0, j = P.length - 1; i < P.length; j = i++) A += P[j][0] * P[i][1] - P[i][0] * P[j][1]; return A / 2; }
  function has(P, x, y) { for (var i = 0, j = P.length - 1, c = false; i < P.length; j = i++) if ((P[i][1] > y) !== (P[j][1] > y) && x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; }
  function model(g, small) {
    var top = elev(g.at[0], g.at[1]), lo = 1e9, k; for (k = 0; k < 60; k++) { var q = off(g.at, Math.cos(k * 2.4) * 2500 * Math.sqrt(k / 60), Math.sin(k * 2.4) * 2500 * Math.sqrt(k / 60)); lo = Math.min(lo, elev(q[0], q[1])); }
    var Rm = cl((top - lo) * 4.2, 1000, 3600), n = small ? 80 : 112, W = n + 1, H = new Float32Array(W * W), i, j, h0 = 1e9, h1 = -1e9; g.Rm = Rm;
    for (j = 0; j <= n; j++) for (i = 0; i <= n; i++) { var x = (i / n * 2 - 1) * 1.04, y = (j / n * 2 - 1) * 1.04, p = off(g.at, x * Rm, y * Rm), h = elev(p[0], p[1]); H[j * W + i] = h; if (Math.hypot(x, y) < 0.99) { h0 = Math.min(h0, h); h1 = Math.max(h1, h); } }
    var B = new Float32Array(W * W); for (j = 0; j <= n; j++) for (i = 0; i <= n; i++) { var s = 0, w = 0; for (var a = -1; a <= 1; a++) for (var b = -1; b <= 1; b++) { var I = cl(i + a, 0, n), J = cl(j + b, 0, n), m = (2 - Math.abs(a)) * (2 - Math.abs(b)); s += H[J * W + I] * m; w += m; } B[j * W + i] = s / w; } h1 = Math.max(h1 * 0.4 + 0.6 * B.reduce(function (a, b) { return Math.max(a, b); }, -1e9), h0 + 20);
    var NL = 15, step = (h1 - h0) / NL, nice = [5, 8, 10, 15, 20, 25, 30, 40, 50, 60, 80, 100, 120, 150].reduce(function (a, b) { return Math.abs(b - step) < Math.abs(a - step) ? b : a; }), base = Math.floor(h0 / nice) * nice, zs = cl(1.02 * Math.pow((h1 - h0) / 900, 0.3), 0.5, 1.15) / (h1 - h0), dz = nice * zs, V = [], E = [], L = 0; g.step = nice; g.P = [];
    function add(x, y, z, a, b, c, l, e) { V.push(x, y, z, a, b, c, l, e); }
    for (var lv = base; lv < h1; lv += nice, L++) {
      var F = new Float32Array(W * W); for (j = 0; j <= n; j++) for (i = 0; i <= n; i++) { var X = (i / n * 2 - 1) * 1.04, Y = (j / n * 2 - 1) * 1.04, rim = (1 - Math.hypot(X, Y)) * n * 0.9; F[j * W + i] = L === 0 ? rim : Math.min((B[j * W + i] - lv) / nice * 3, rim); }
      var R = rings(F, n, 0).map(function (P) { return soft(P).map(function (p) { return [(p[0] / n * 2 - 1) * 1.04, (p[1] / n * 2 - 1) * 1.04]; }); }), OUTR = [], HO = []; R.forEach(function (P) { var A = area(P); if (Math.abs(A) < 0.0007) return; (A > 0 ? OUTR : HO).push(P); }); if (!OUTR.length && HO.length) { OUTR = HO; HO = []; }
      var z0 = L === 0 ? -0.07 : L * dz, z1 = (L + 1) * dz;
      g.P.push({ z0: z0, z1: z1, r: OUTR.concat(HO) });
      OUTR.concat(HO).forEach(function (P) { for (var i = 0; i < P.length; i++) { var a = P[i], b = P[(i + 1) % P.length], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = dy / l, ny = -dx / l; add(a[0], a[1], z0, nx, ny, 0, L, 0); add(b[0], b[1], z0, nx, ny, 0, L, 0); add(b[0], b[1], z1, nx, ny, 0, L, 1); add(a[0], a[1], z0, nx, ny, 0, L, 0); add(b[0], b[1], z1, nx, ny, 0, L, 1); add(a[0], a[1], z1, nx, ny, 0, L, 1); E.push(a[0], a[1], z1, L, b[0], b[1], z1, L); } });
      OUTR.forEach(function (P) { var fl = [], hs = []; P.forEach(function (p) { fl.push(p[0], p[1]); }); HO.forEach(function (Q) { if (!has(P, Q[0][0], Q[0][1])) return; hs.push(fl.length / 2); Q.forEach(function (p) { fl.push(p[0], p[1]); }); }); window.earcut(fl, hs).forEach(function (v) { add(fl[v * 2], fl[v * 2 + 1], z1, 0, 0, 1, L, 1); }); });
    }
    g.V = new Float32Array(V); g.E = new Float32Array(E); g.L = L; g.dz = dz; g.top = L * dz;
    function zAt(x, y) { var u = cl((x / 1.04 + 1) / 2 * n, 0, n - 0.001), v = cl((y / 1.04 + 1) / 2 * n, 0, n - 0.001), a = Math.floor(u), b = Math.floor(v); u -= a; v -= b; var k = b * W + a, h = mix(mix(B[k], B[k + 1], u), mix(B[k + W], B[k + W + 1], u), v); return (cl(Math.floor((h - base) / nice), 0, L - 1) + 1) * dz; }
    // 코스: 층을 계단처럼 오르내림
    var T = [], len = 0; g.runs.slice(0, 8).forEach(function (r) { if (r.at && !r.ll) r.ll = ridge(g.at); var pv = null; r.ll.forEach(function (p) { var x = (p[1] - g.at[1]) * 111195 * Math.cos(g.at[0] * Math.PI / 180) / Rm, y = (p[0] - g.at[0]) * 111195 / Rm, q = [x, y]; if (pv && Math.hypot(x - pv[0], y - pv[1]) < 1.5) { var m = Math.max(1, Math.ceil(Math.hypot(x - pv[0], y - pv[1]) / 0.018)), a = pv; for (var k = 1; k <= m; k++) { var b = [mix(pv[0], x, k / m), mix(pv[1], y, k / m)]; if (Math.hypot(b[0], b[1]) < 0.975 && Math.hypot(a[0], a[1]) < 0.975) { var za = zAt(a[0], a[1]) + 0.012, zb = zAt(b[0], b[1]) + 0.012; T.push([a[0], a[1], za, b[0], b[1], za, len]); if (Math.abs(za - zb) > 1e-4) T.push([b[0], b[1], za, b[0], b[1], zb, len]); len += Math.hypot(b[0] - a[0], b[1] - a[1]); } a = b; } } pv = q; }); });
    g.T = T; g.Tl = len || 1;
  }

  /* ---------- 그리기 ---------- */
  var HEAD = '#version 300 es\nprecision highp float;precision highp int;precision highp sampler2DShadow;\n';
  var MOVE = 'uniform mat4 M;uniform vec4 at;uniform float gr,nl;vec3 mv(vec3 p,float l){float t=clamp(gr*(nl+5.)-l,0.,5.)/5.;float e=1.-pow(1.-t,3.);float c=cos(at.w),s=sin(at.w);p.xy=vec2(p.x*c-p.y*s,p.x*s+p.y*c);p*=at.z;p.xy+=at.xy;p.z+=(1.-e)*1.1;return p;}bool hid(float l){return gr*(nl+5.)-l<=0.;}\n';
  var MATS = { // 층 색 두 가지, 옆면 어둡기, 선, 나뭇결
    paper: { a: [0.97, 0.965, 0.95], b: [0.91, 0.905, 0.885], line: 0, wood: 0 }, wood: { a: [0.90, 0.74, 0.54], b: [0.74, 0.55, 0.36], line: 0, wood: 1 }, black: { a: [0.17, 0.17, 0.175], b: [0.12, 0.12, 0.125], line: 0.85, wood: 0 }
  }, BG = { black: [0.055, 0.055, 0.06], gray: [0.24, 0.24, 0.24], white: [0.93, 0.925, 0.91] }, BGH = { black: '#0E0E0F', gray: '#3D3D3D', white: '#EDECE8' };
  var LIGHT = (function () { var v = [-0.62, 0.42, 0.78], l = Math.hypot(v[0], v[1], v[2]); return v.map(function (x) { return x / l; }); })();

  function scene(cv, G, opt) {
    var gl = opt.flat ? null : cv.getContext('webgl2', { antialias: true, alpha: false, preserveDrawingBuffer: true }), pr = {}, SMS = 2048, flat = null, stex, sfb, quad; if (!gl) { flat = cv.getContext('2d'); if (!flat) return null; }
    if (gl) (function () {
    function prog(n, vs, fs) { var p = gl.createProgram();[[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(function (q) { var s = gl.createShader(q[0]); gl.shaderSource(s, q[1]); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(n + gl.getShaderInfoLog(s)); gl.attachShader(p, s); }); gl.linkProgram(p); var u = {}, m = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); while (m--) { var q = gl.getActiveUniform(p, m).name; u[q] = gl.getUniformLocation(p, q); } pr[n] = { p: p, u: u }; }
    var SH = 'uniform mat4 SM;uniform sampler2DShadow sh;float shadow(vec3 w,vec3 n){vec4 q=SM*vec4(w+n*.012,1.);vec3 p=q.xyz*.5+.5;if(max(abs(q.x),abs(q.y))>.99)return 1.;float s=0.;for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)s+=texture(sh,vec3(p.xy+vec2(i,j)*1.3/2048.,p.z-.0006));return s/9.;}\n';
    prog('m', HEAD + MOVE + 'layout(location=0)in vec3 p;layout(location=1)in vec3 q;layout(location=2)in vec2 e;out vec3 w,n,o;out float l,h;void main(){o=p;w=mv(p,e.x);float c=cos(at.w),s=sin(at.w);n=vec3(q.x*c-q.y*s,q.x*s+q.y*c,q.z);l=e.x;h=e.y;gl_Position=hid(e.x)?vec4(2.,2.,2.,1.):M*vec4(w,1.);}',
      HEAD + SH + 'in vec3 w,n,o;in float l,h;uniform vec3 A,B,Lt;uniform float wood,dark,nl;out vec4 c;float h1(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}void main(){float alt=mod(l,2.);vec3 a=mix(A,B,wood>.5?alt*.55+.12*l/nl:.10+.30*(1.-l/nl));if(wood>.5){float r=l*1.7;vec2 g=mat2(cos(r),-sin(r),sin(r),cos(r))*o.xy;float gr=ns(vec2(g.x*3.,g.y*46.)+l*9.)*.6+ns(vec2(g.x*9.,g.y*130.)+l)*.4;a*=.90+.18*gr;}vec3 N=normalize(n);float s=shadow(w,N),d=max(0.,dot(N,Lt))*s;float sky=.5+.5*N.z;float ao=N.z>.5?1.:mix(.62,.95,h);vec3 k=a*ao*(vec3(.40,.42,.46)*sky+vec3(.80,.76,.70)*d);c=vec4(pow(k,vec3(.94)),1.);}');
    prog('d', HEAD + MOVE + 'layout(location=0)in vec3 p;layout(location=2)in vec2 e;void main(){gl_Position=hid(e.x)?vec4(2.,2.,2.,1.):M*vec4(mv(p,e.x),1.);}', HEAD + 'void main(){}');
    prog('e', HEAD + MOVE + 'layout(location=0)in vec4 p;void main(){gl_Position=hid(p.w)?vec4(2.,2.,2.,1.):M*vec4(mv(p.xyz,p.w)+vec3(0.,0.,.003),1.);gl_Position.z-=.0008;}', HEAD + 'uniform vec4 C;out vec4 c;void main(){c=C;}');
    prog('f', HEAD + 'layout(location=0)in vec2 p;uniform mat4 M;uniform vec4 R;out vec3 w;void main(){w=vec3(R.xy+p*R.z,-.07);gl_Position=M*vec4(w,1.);}', HEAD + SH + 'in vec3 w;uniform vec3 G;uniform vec3 S[24];uniform int ns;uniform float dk;out vec4 c;void main(){float a=0.;for(int i=0;i<ns;i++){float d=length(w.xy-S[i].xy)/S[i].z;a=max(a,(1.-smoothstep(.86,1.45,d))*step(.001,S[i].z));}float s=shadow(w,vec3(0,0,1));c=vec4(G*(1.-dk*(1.-s))*(1.-dk*.55*a),1.);}');
    prog('t', HEAD + MOVE + 'layout(location=0)in vec2 k;layout(location=1)in vec3 a;layout(location=2)in vec3 b;layout(location=3)in float s;uniform vec2 px;uniform float W,up;out float u;out float e;void main(){vec4 A=M*vec4(mv(a,0.),1.),B=M*vec4(mv(b,0.),1.);vec2 d=(B.xy-A.xy)*px;float l=length(d);d=l<1e-4?vec2(1.,0.):d/l;gl_Position=k.x<.5?A:B;gl_Position.xy+=(vec2(-d.y,d.x)*k.y+d*(k.x<.5?-1.:1.)*.8)*W/px;gl_Position.z-=up;u=s;e=k.y;}', HEAD + 'in float u,e;uniform float S;uniform vec4 C;out vec4 c;void main(){if(u>S)discard;c=vec4(C.rgb,C.a*(1.-smoothstep(.75,1.,abs(e))));}');
    function buf(d, z, st, loc, dv) { gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); var o = 0; z.forEach(function (n, i) { gl.enableVertexAttribArray(loc + i); gl.vertexAttribPointer(loc + i, n, gl.FLOAT, false, st * 4, o); gl.vertexAttribDivisor(loc + i, dv || 0); o += n * 4; }); }
    function vao(f) { var v = gl.createVertexArray(); gl.bindVertexArray(v); f(); gl.bindVertexArray(null); return v; }
    var KQ = new Float32Array([0, -1, 1, -1, 1, 1, 0, -1, 1, 1, 0, 1]); quad = vao(function () { buf(new Float32Array([-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1]), [2], 2, 0); });
    G.forEach(function (g) { g.va = vao(function () { buf(g.V, [3, 3, 2], 8, 0); }); g.ve = vao(function () { buf(g.E, [4], 4, 0); }); g.vt = vao(function () { buf(KQ, [2], 2, 0); buf(new Float32Array([].concat.apply([], g.T)), [3, 3, 1], 7, 1, 1); }); g.nv = g.V.length / 8; g.ne = g.E.length / 4; g.nt = g.T.length; });
    stex = gl.createTexture(); sfb = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, stex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, SMS, SMS, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);[[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]].forEach(function (q) { gl.texParameteri(gl.TEXTURE_2D, q[0], q[1]); }); gl.bindFramebuffer(gl.FRAMEBUFFER, sfb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, stex, 0); gl.drawBuffers([gl.NONE]); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    })();

    // 자리: 날짜순으로 왼쪽 위부터. 하나가 놓일 때마다 카메라가 조금씩 물러남
    var n = G.length, cols = 1, PX = 2.35, PY = 3.0, best = 0; for (var q = 1; q <= 6; q++) { var rw = Math.ceil(n / q), sc = Math.min(504 / (q * PX - 0.11), (opt.room || 456) / ((rw * PY + 0.3) * 0.787)); if (sc > best * 1.02) { best = sc; cols = q; } } var START = 0.5, each = cl(9.5 / n, 0.4, 1.15), END = 3.6, T = START + each * n + 1.1 + END, TILT = 0.66;
    G.forEach(function (g, i) { var r = Math.floor(i / cols), inRow = Math.min(cols, n - r * cols); g.x = (i % cols - (inRow - 1) / 2) * PX; g.y = -r * PY; g.t = START + i * each; });
    function boxTo(i) { var b = [1e9, -1e9, 1e9, -1e9]; for (var k = 0; k <= Math.min(i, n - 1); k++) { var g = G[k]; b[0] = Math.min(b[0], g.x - 1.12); b[1] = Math.max(b[1], g.x + 1.12); b[2] = Math.min(b[2], g.y - 1.85); b[3] = Math.max(b[3], g.y + 1.0 + g.top * 0.9); } return b; }
    var BX = G.map(function (_, i) { return boxTo(i); });
    function boxAt(t) { var o = [0, 0, 0, 0], w = 0; for (var k = 0; k <= 14; k++) { var i = cl(Math.floor((t - 0.7 + k * 0.1 + 0.3 - START) / each), 0, n - 1), q = 1 + 2 * Math.sin(k / 14 * Math.PI); for (var j = 0; j < 4; j++) o[j] += BX[i][j] * q; w += q; } return o.map(function (v) { return v / w; }); }

    function draw(t, V, o) { // V: { w: 540, h, top, bot } 글자를 뺀 자리
      t = cl(t, 0, T); var m = MATS[o.mat] || MATS.paper, bg = BG[o.tone] || BG.black, b = boxAt(t), ct = Math.cos(TILT), st = Math.sin(TILT), W = cv.width, H = cv.height, sy = Math.sin(0.905), bw = b[1] - b[0], bh = (b[3] - b[2]) * sy, S = Math.min((V.w - 36) / bw, (V.bot - V.top) / bh) * (1 + 0.05 * (1 - out(t / 1.5))), cx = (b[0] + b[1]) / 2, cy = (b[2] + b[3]) / 2, py = (V.top + V.bot) / 2, sp = sy, cp = Math.cos(0.905);
      // 위에서 비스듬히 보는 직교 투영: 화면 x = x, 화면 y = y·sin + z·cos
      var kx = 2 * S / V.w, ky = 2 * S / V.h, oy = 1 - 2 * py / V.h, D = 60, M = new Float32Array([kx, 0, 0, 0, 0, ky * sp, cp / D, 0, 0, ky * cp, -sp / D, 0, -cx * kx, oy - cy * sp * ky, -cy * cp / D, 1]);
      var L = LIGHT, x = [L[1], -L[0], 0], l = Math.hypot(x[0], x[1]); x = [x[0] / l, x[1] / l, 0]; var y = [L[1] * x[2] - L[2] * x[1], L[2] * x[0] - L[0] * x[2], L[0] * x[1] - L[1] * x[0]], R = Math.max(bw / 2 + 1, V.h / S / sp / 2 + 0.6), Z = 30, SM = new Float32Array([x[0] / R, y[0] / R, -L[0] / Z, 0, x[1] / R, y[1] / R, -L[1] / Z, 0, x[2] / R, y[2] / R, -L[2] / Z, 0, -(cx * x[0] + cy * x[1]) / R, -(cx * y[0] + cy * y[1]) / R, (cx * L[0] + cy * L[1]) / Z, 1]);
      if (flat) { // 3D 그래픽이 없는 기기: 층을 아래부터 차례로 겹쳐 그림
        var c = flat, kk = W / V.w; c.setTransform(kk, 0, 0, kk, 0, 0); c.fillStyle = BGH[o.tone] || BGH.black; c.fillRect(0, 0, V.w, V.h); function css(v, f) { return 'rgb(' + v.map(function (x) { return Math.round(cl(x * f) * 255); }).join() + ')'; }
        G.forEach(function (g) { if (t <= g.t) return; var a = 0.35 * Math.sin(t * 0.55 + g.x * 0.5) + 0.1 - 1.6 * (1 - out((t - g.t) / 1.3)), ca = Math.cos(a), sa = Math.sin(a), gr = cl((t - g.t) / 0.95) * (g.L + 5); function pj(x, y, z) { var X = x * ca - y * sa + g.x, Y = x * sa + y * ca + g.y; return [V.w / 2 + (X - cx) * S, py - ((Y - cy) * sp + z * cp) * S]; }
          c.fillStyle = 'rgba(0,0,0,.22)'; c.beginPath(); var sh = pj(0, 0, -0.07); c.ellipse(sh[0] + 0.12 * S, sh[1] + 0.06 * S, S * 1.04, S * 1.04 * sp, 0, 0, 7); c.fill();
          g.P.forEach(function (l, i) { var e = out(cl(gr - i, 0, 5) / 5); if (gr <= i) return; var up = (1 - e) * 1.1, alt = m.wood ? (i % 2) * 0.6 : 0.6 * (1 - i / g.L), col = m.a.map(function (v, k) { return mix(v, m.b[k], alt); }); function path(z) { c.beginPath(); l.r.forEach(function (P) { P.forEach(function (p, k) { var q = pj(p[0], p[1], z + up); k ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); }); c.closePath(); }); } var hh = (l.z1 - l.z0) * cp * S, nn = Math.max(1, Math.ceil(hh)); c.fillStyle = css(col, 0.52); for (var k = 0; k < nn; k++) { path(mix(l.z0, l.z1, k / nn)); c.fill('evenodd'); } path(l.z1); c.fillStyle = css(col, 0.97); c.fill('evenodd'); if (m.line) { c.strokeStyle = 'rgba(245,242,235,.6)'; c.lineWidth = 0.6; c.stroke(); } });
          var u = sm((t - g.t - 0.8) / 1.0) * g.Tl; if (u > 0) { c.strokeStyle = '#FC4C02'; c.lineWidth = cl(S * 0.021, 1.1, 3.2); c.lineCap = 'round'; c.beginPath(); g.T.forEach(function (s) { if (s[6] > u) return; var a = pj(s[0], s[1], s[2]), b = pj(s[3], s[4], s[5]); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); }); c.stroke(); } });
        return tell(); }
      function tell() { return { S: S, at: G.map(function (g) { return { g: g, a: cl((t - g.t - 0.55) / 0.35), x: V.w / 2 + (g.x - cx) * S, y: py - ((g.y - 1.0) * sp - cy * sp) * S + 0.09 * S }; }) }; }
      function set(U, g, Mx) { gl.uniformMatrix4fv(U.M, false, Mx); gl.uniform4f(U.at, g.x, g.y, 1, 0.35 * Math.sin(t * 0.55 + g.x * 0.5) + 0.1 + (1 - out((t - g.t) / 1.3)) * -1.6); gl.uniform1f(U.gr, cl((t - g.t) / 0.95)); gl.uniform1f(U.nl, g.L); }
      function vis(g) { return t > g.t; }
      gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.disable(gl.BLEND); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, null); gl.bindFramebuffer(gl.FRAMEBUFFER, sfb); gl.viewport(0, 0, SMS, SMS); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(2, 3); gl.useProgram(pr.d.p); G.forEach(function (g) { if (!vis(g)) return; set(pr.d.u, g, SM); gl.bindVertexArray(g.va); gl.drawArrays(gl.TRIANGLES, 0, g.nv); }); gl.disable(gl.POLYGON_OFFSET_FILL);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.clearColor(bg[0], bg[1], bg[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.bindTexture(gl.TEXTURE_2D, stex);
      var U = pr.f.u; gl.useProgram(pr.f.p); gl.uniformMatrix4fv(U.M, false, M); gl.uniformMatrix4fv(U.SM, false, SM); gl.uniform1i(U.sh, 0); gl.uniform4f(U.R, cx, cy, 60, 0); gl.uniform3fv(U.G, bg); gl.uniform1f(U.dk, o.tone === 'white' ? 0.22 : 0.5); var sp3 = new Float32Array(72); G.forEach(function (g, i) { sp3[i * 3] = g.x + 0.05; sp3[i * 3 + 1] = g.y - 0.05; sp3[i * 3 + 2] = vis(g) ? out((t - g.t) / 0.4) : 0; }); gl.uniform3fv(U['S[0]'], sp3); gl.uniform1i(U.ns, n); gl.bindVertexArray(quad); gl.drawArrays(gl.TRIANGLES, 0, 6);
      U = pr.m.u; gl.useProgram(pr.m.p); gl.uniformMatrix4fv(U.SM, false, SM); gl.uniform1i(U.sh, 0); gl.uniform3fv(U.A, m.a); gl.uniform3fv(U.B, m.b); gl.uniform3fv(U.Lt, L); gl.uniform1f(U.wood, m.wood); G.forEach(function (g) { if (!vis(g)) return; set(U, g, M); gl.bindVertexArray(g.va); gl.drawArrays(gl.TRIANGLES, 0, g.nv); });
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); U = pr.e.u; gl.useProgram(pr.e.p); if (m.line) gl.uniform4f(U.C, 0.96, 0.95, 0.92, m.line * 0.75); else gl.uniform4f(U.C, m.wood ? 0.35 : 0.3, m.wood ? 0.2 : 0.3, m.wood ? 0.1 : 0.32, 0.28); G.forEach(function (g) { if (!vis(g)) return; set(U, g, M); gl.bindVertexArray(g.ve); gl.drawArrays(gl.LINES, 0, g.ne); });
      U = pr.t.u; gl.useProgram(pr.t.p); gl.uniform2f(U.px, W / 2, H / 2); G.forEach(function (g) { var a = (t - g.t - 0.8) / 1.0; if (a <= 0 || !g.nt) return; set(U, g, M); gl.uniform1f(U.gr, 1); gl.uniform1f(U.S, g.Tl * sm(a)); gl.bindVertexArray(g.vt); var wd = cl(S * 0.021, 1.1, 3.2) * W / 540; gl.uniform1f(U.W, wd); gl.uniform1f(U.up, 0.0012); gl.uniform4f(U.C, 0.988, 0.298, 0.008, 1); gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, g.nt); });
      gl.depthMask(true); gl.disable(gl.BLEND); gl.bindVertexArray(null);
      return tell();
    }
    return { draw: draw, T: T, G: G, fin: START + each * n + 1.1, n: n, all: G.all || n, free: function () { var e = gl && gl.getExtension('WEBGL_lose_context'); if (e) e.loseContext(); } };
  }

  var FULL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  function words(c, P, L, t, W, H, o) { // o: { tone, year, month, runs }
    var fg = o.tone === 'white' ? '#111111' : '#FFFFFF', bg = BGH[o.tone] || BGH.black, tall = H > 800, B = H - (tall ? 146 : 68), KO = '"Pretendard Variable", Pretendard, "Apple SD Gothic Neo", sans-serif'; function mono(p) { return '700 ' + p + 'px "Space Mono", ui-monospace, monospace'; }
    c.textBaseline = 'alphabetic'; c.textAlign = 'center'; L.at.forEach(function (q) { if (q.a <= 0) return; var s = cl(L.S * 0.2, 9, 24); c.globalAlpha = q.a; c.fillStyle = fg; c.font = '700 ' + s + 'px ' + KO; c.fillText(q.g.name, q.x, q.y + s); c.font = mono(Math.max(6.5, s * 0.6)); c.globalAlpha = q.a * 0.75; c.fillText(q.g.ele.toLocaleString('en-US') + 'M' + (q.g.runs.length > 1 ? ' ×' + q.g.runs.length : ''), q.x, q.y + s * 1.82); }); c.globalAlpha = 1;
    var g = c.createLinearGradient(0, B - 190, 0, B - 60); g.addColorStop(0, bg + '00'); g.addColorStop(1, bg); c.fillStyle = g; c.fillRect(0, B - 190, W, H - B + 190);
    var k = 0, up = 0, km = 0, fin = sm((t - P.fin) / 0.4), u = cl((t - 0.5) / (P.fin - 0.8)); P.G.forEach(function (g) { if (t > g.t + 0.5) k++; }); if (k === P.n) k = P.all; o.runs.forEach(function (r) { up += r.up || 0; km += r.km || 0; });
    c.fillStyle = fg; c.textAlign = 'left'; var yr = o.month == null; c.font = yr ? '122px RMEX, sans-serif' : '700 134px RMHelv, Arial, sans-serif'; c.fillText(String(k), 27, B); var w = c.measureText(String(k)).width; c.font = '700 40px ' + KO; c.fillText('산', 31 + w, B); if (!yr) { c.font = '700 40px RMHelv, Arial, sans-serif'; c.fillText(FULL[o.month], 30, B - 112); }
    c.font = mono(15); c.fillText((km * u).toFixed(1) + ' KM', 32, B + 32); c.fillText('+' + Math.round(up * u).toLocaleString('en-US') + ' M', 150, B + 32); c.textAlign = 'right'; c.fillText('RUNIMATE®', W - 32, B + 32); c.textAlign = 'left'; c.globalAlpha = 0.55; c.font = '400 7.5px "Space Mono", monospace'; c.fillText('TERRAIN Mapzen  PEAKS OpenFreeMap © OpenMapTiles © OpenStreetMap', 32, B + 50); c.globalAlpha = 1;
    function pill(s, x, right, b, f, al) { c.globalAlpha = al; c.font = '700 15px "Space Mono", ' + KO; var w = c.measureText(s).width + 26, X = right ? x - w : x, y = tall ? 84 : 46; c.fillStyle = b; c.beginPath(); c.roundRect(X, y - 20, w, 30, 15); c.fill(); c.fillStyle = f; c.fillText(s, X + 13, y); c.globalAlpha = 1; }
    pill(String(o.year), 32, false, fg, bg, 1); var now = P.G.filter(function (g) { return t > g.t; }).pop(), hi = P.G.reduce(function (a, b) { return b.ele > a.ele ? b : a; }); if (now && fin < 1) pill(now.d.slice(5).replace('-', '.'), W - 32, true, fg, bg, 1 - fin); if (fin > 0) pill('최고 ' + hi.name + ' ' + hi.ele.toLocaleString('en-US') + 'M', W - 32, true, '#FC4C02', '#111111', fin);
  }
  window.RM_PEAKS = { load: load, scene: scene, words: words };
})();
