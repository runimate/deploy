/* 스트라바 파일로 1년 기록 만들기 — 스트라바에서 받은 보관함(ZIP)이나 기록 파일(GPX·FIT·TCX) 여러 개를 이 기기 안에서만 읽음. 서버로 보내지 않고 스트라바 연결 자리·한도도 쓰지 않음
   RM_STRAVA_FILE.read(파일 목록, 연도, { progress(읽은 수, 전체), stop() → 멈출지 }) → /api/year 응답과 같은 모양 { data, units, name }
   ZIP 안에서 읽는 것: activities.csv(기록 목록), 그 해 기록의 코스 파일(.fit .gpx .tcx, .gz 포함), profile.csv의 이름. 사진·메시지는 읽지 않음
   기록 파일만 올리면 거리·시간·고도를 파일에서 직접 계산함 (FIT·TCX는 적힌 값, GPX는 위치로 계산해서 스트라바와 조금 다를 수 있음)
   못 읽으면 Error.message가 nozip(쓸 수 있는 파일이 아님) · nofile(그 해 기록이 없음) · nocsv(기록 목록 없음) · stop(멈춤) */
/* 가민 전체 내보내기 ZIP도 읽음: ZIP 안의 ZIP(DI-Connect-Fitness-Uploaded-Files)을 열어 활동 파일만, 고른 해의 것만 씀. 걸음·수면 같은 파일은 앞부분만 보고 건너뜀 */
window.RM_STRAVA_FILE = (function () {
  'use strict';
  var LIB = '/lib/fflate.js', PTS = 200, MAX = 80 * 1048576, DAY = 864e5;
  var dec = new TextDecoder('utf-8');
  function lib() {
    if (window.fflate) return Promise.resolve();
    return new Promise(function (ok, no) { var s = document.createElement('script'); s.src = LIB; s.onload = ok; s.onerror = function () { no(new Error('lib')); }; document.head.appendChild(s); });
  }
  async function bytes(blob, a, b) { return new Uint8Array(await blob.slice(a, b).arrayBuffer()); }
  function dv(u) { return new DataView(u.buffer, u.byteOffset, u.byteLength); }

  // ---------- ZIP: 목차만 읽고 필요한 파일만 꺼냄 (몇 GB짜리도 메모리에 다 올리지 않음) ----------
  async function openZip(f) {
    var size = f.size, from = Math.max(0, size - 66000), t = await bytes(f, from, size), v = dv(t), i = t.length - 22;
    while (i >= 0 && v.getUint32(i, true) !== 0x06054b50) i--;
    if (i < 0) throw new Error('nozip');
    var len = v.getUint32(i + 12, true), off = v.getUint32(i + 16, true);
    if ((off === 0xffffffff || len === 0xffffffff || v.getUint16(i + 10, true) === 0xffff) && i >= 20 && v.getUint32(i - 20, true) === 0x07064b50) {
      var at = Number(v.getBigUint64(i - 12, true)), z = dv(await bytes(f, at, at + 56));
      len = Number(z.getBigUint64(40, true)); off = Number(z.getBigUint64(48, true));
    }
    var c = await bytes(f, off, off + len), d = dv(c), p = 0, map = new Map();
    while (p + 46 <= c.length && d.getUint32(p, true) === 0x02014b50) {
      var how = d.getUint16(p + 10, true), cs = d.getUint32(p + 20, true), us = d.getUint32(p + 24, true), nl = d.getUint16(p + 28, true), xl = d.getUint16(p + 30, true), cl = d.getUint16(p + 32, true), lo = d.getUint32(p + 42, true);
      var name = dec.decode(c.subarray(p + 46, p + 46 + nl)), x = p + 46 + nl, xe = x + xl;
      while (x + 4 <= xe) {
        var id = d.getUint16(x, true), n = d.getUint16(x + 2, true), q = x + 4;
        if (id === 1) {
          if (us === 0xffffffff) { us = Number(d.getBigUint64(q, true)); q += 8; }
          if (cs === 0xffffffff) { cs = Number(d.getBigUint64(q, true)); q += 8; }
          if (lo === 0xffffffff) lo = Number(d.getBigUint64(q, true));
        }
        x += 4 + n;
      }
      if (name.indexOf('__MACOSX') !== 0) map.set(name, { how: how, cs: cs, us: us, at: lo });
      p = xe + cl;
    }
    return { names: Array.from(map.keys()), get: async function (name) {
      var e = map.get(name); if (!e || e.us > MAX || e.cs > MAX) return null;
      var h = dv(await bytes(f, e.at, e.at + 30)), s = e.at + 30 + h.getUint16(26, true) + h.getUint16(28, true), raw = await bytes(f, s, s + e.cs);
      return e.how === 0 ? raw : e.how === 8 ? window.fflate.inflateSync(raw, { out: new Uint8Array(e.us) }) : null;
    }, sub: async function (name) { // ZIP 안의 ZIP. 메모리에 다 올리지 않고 조각으로 다룸
      var e = map.get(name), h = dv(await bytes(f, e.at, e.at + 30)), s = e.at + 30 + h.getUint16(26, true) + h.getUint16(28, true), part = f.slice(s, s + e.cs);
      if (e.how === 0) return part;
      if (e.how !== 8) throw new Error('nozip');
      if (window.DecompressionStream) { try { return await new Response(part.stream().pipeThrough(new DecompressionStream('deflate-raw'))).blob(); } catch (x) {} }
      return new Blob([window.fflate.inflateSync(new Uint8Array(await part.arrayBuffer()), { out: new Uint8Array(e.us) })]);
    } };
  }
  function join(boxes) { // 여러 ZIP을 하나처럼
    var map = new Map(); boxes.forEach(function (b, i) { b.names.forEach(function (n) { map.set(boxes.length > 1 ? i + '/' + n : n, [b, n]); }); });
    return { names: Array.from(map.keys()), get: function (n) { var q = map.get(n); return q[0].get(q[1]); }, sub: function (n) { var q = map.get(n); return q[0].sub(q[1]); } };
  }
  async function mixed(zips, files) { // 활동마다 받은 ZIP 여러 개와 GPX·FIT를 섞어 골라도 됨
    var L = []; for (var i = 0; i < zips.length; i++) { try { L.push(await openZip(zips[i])); } catch (e) { if (zips.length === 1 && files.length === 1) throw e; console.warn('zip skipped', zips[i].name); } }
    var loose = files.filter(function (f) { return ONE.test(f.name); }); if (loose.length) L.push(openFiles(loose));
    if (!L.length) throw new Error('nozip'); return join(L);
  }
  async function inner(box, opt) { // 기록 파일이 든 안쪽 ZIP들
    var z = box.names.filter(function (n) { return /\.zip$/i.test(n); }), up = z.filter(function (n) { return /upload/i.test(n); }), out = []; if (up.length) z = up;
    for (var i = 0; i < z.length; i++) { if (opt.stop && opt.stop()) throw new Error('stop'); try { out.push(await openZip(await box.sub(z[i]))); } catch (e) { console.warn('inner zip skipped', z[i], e && e.message); } }
    return out.length ? join(out.concat(box.names.some(function (n) { return ONE.test(n); }) ? [box] : [])) : box;
  }
  function openFiles(list) { // 압축이 이미 풀린 폴더, 또는 activities.csv 하나만
    var map = new Map(); list.forEach(function (f) { map.set(f.webkitRelativePath || f.name, f); });
    return { names: Array.from(map.keys()), get: async function (n) { var f = map.get(n); return f && f.size <= MAX ? bytes(f, 0, f.size) : null; } };
  }

  // ---------- 기록 목록(CSV) ----------
  function csv(s) {
    var rows = [], row = [], cell = '', q = false, i = s.charCodeAt(0) === 0xfeff ? 1 : 0;
    for (; i < s.length; i++) {
      var c = s[i];
      if (q) { if (c === '"') { if (s[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
      else if (c === '"') q = true;
      else if (c === ',') { row.push(cell); cell = ''; }
      else if (c === '\n') { row.push(cell.replace(/\r$/, '')); rows.push(row); row = []; cell = ''; }
      else cell += c;
    }
    if (cell || row.length) { row.push(cell); rows.push(row); }
    return rows;
  }
  function num(s) {
    s = String(s == null ? '' : s).trim(); if (!s) return null;
    if (/^-?\d+,\d{1,2}$/.test(s)) s = s.replace(',', '.'); // 10,5 = 10.5로 쓰는 언어
    var n = parseFloat(s.replace(/[,\s]/g, '')); return isFinite(n) ? n : null;
  }
  var MON = null;
  function months() { // 여러 언어의 달 이름 → 1~12
    if (MON) return MON; MON = {};
    ['en', 'de', 'fr', 'es', 'pt', 'it', 'nl', 'id', 'sv', 'da', 'nb', 'pl', 'ru', 'tr'].forEach(function (l) {
      for (var m = 0; m < 12; m++) ['short', 'long'].forEach(function (w) {
        try { new Intl.DateTimeFormat(l, { month: w, day: 'numeric', timeZone: 'UTC' }).formatToParts(Date.UTC(2026, m, 5)).forEach(function (p) { if (p.type === 'month') { var k = p.value.toLowerCase().replace(/\./g, ''); if (!(k in MON)) MON[k] = m + 1; } }); } catch (e) {}
      });
    });
    return MON;
  }
  // 날짜(UTC) → { ms, sure }. 날짜 순서가 헷갈리는 언어면 sure가 false → 코스 파일의 시각을 우선
  function when(s) {
    s = String(s || '').replace(/[\u202f\u00a0\u200e]/g, ' ');
    var t = /(\d{1,2}):(\d\d)(?::(\d\d))?/.exec(s) || /\b(\d{1,2})\.(\d\d)\.(\d\d)\b(?!.*\b20\d\d)/.exec(s), h = 0, mi = 0, se = 0, rest = s;
    if (t) {
      h = +t[1]; mi = +t[2]; se = +(t[3] || 0); rest = s.slice(0, t.index) + ' ' + s.slice(t.index + t[0].length);
      if (/p\.? ?m|오후|午後|下午/i.test(rest)) { if (h < 12) h += 12; } else if (/a\.? ?m\b|오전|午前|上午/i.test(rest) && h === 12) h = 0;
    }
    var n = (rest.match(/\d+/g) || []).map(Number), yi = n.findIndex(function (v) { return v > 1990 && v < 2100; }); if (yi < 0) return null;
    var y = n[yi], o = n.filter(function (_, i) { return i !== yi; }), mo = 0, sure = true, d;
    (rest.toLowerCase().match(/[^\d\s.,/:-]+/g) || []).some(function (w) { mo = months()[w] || 0; return mo; });
    if (mo) d = o[0]; else if (yi === 0) { mo = o[0]; d = o[1]; } else { d = o[0]; mo = o[1]; if (mo > 12) { d = o[1]; mo = o[0]; } sure = d > 12; }
    if (!(mo >= 1 && mo <= 12 && d >= 1 && d <= 31)) return null;
    return { ms: Date.UTC(y, mo - 1, d, h, mi, se), sure: sure };
  }
  // 종목 이름을 화면이 아는 말로. 목록이 다른 언어면 한국어·일본어 등도 알아봄. undefined = 모름(코스 파일에 적힌 종목으로 판단), null = 쓰지 않는 종목
  function sport(s, english) {
    var v = String(s || '').toLowerCase().trim();
    if (/motor/.test(v)) return null;
    if (/ride|cycl|bik|bmx|velomobile|라이딩|자전거|사이클|ライド|サイクル|自転車|骑行|騎|fahrt|\brad|ciclis|vélo|sortie|bici|pedal|bersepeda/.test(v)) return 'Ride';
    if (/trail|트레일|トレイル|越野|traillauf/.test(v)) return 'TrailRun';
    if (/hik|하이킹|등산|ハイキング|徒步|遠足|健行|wander|randonn|senderis|caminhada em trilha|escursion|mendaki/.test(v)) return 'Hike';
    if (/run|러닝|달리기|런$|ランニング|ラン$|跑|lauf|course à pied|carrera|corrida|corsa|hardlo|lari/.test(v)) return 'Run';
    return english ? null : undefined;
  }

  // ---------- 코스 파일 ----------
  var SEMI = 180 / 2147483648, FIT0 = Date.UTC(1989, 11, 31);
  function fit(u) { // → { ll, t0(ms), off(현지 시각 차이 ms), sport }
    var v = dv(u), p = u[0], end = Math.min(u.length, p + v.getUint32(4, true)), defs = {}, r = { ll: [], t0: null, t1: null, off: null, sport: '', m: 0, sec: 0, up: 0, hi: null };
    if (u[8] !== 0x2e || u[9] !== 0x46) return null; // ".F"IT
    while (p < end) {
      var h = u[p++], id, k;
      if (h & 0x80) id = (h >> 5) & 3;
      else {
        id = h & 15;
        if (h & 0x40) {
          var le = u[p + 1] === 0, g = v.getUint16(p + 2, le), n = u[p + 4], f = {}, size = 0; p += 5;
          for (k = 0; k < n; k++, p += 3) { f[u[p]] = [size, u[p + 1]]; size += u[p + 1]; }
          if (h & 0x20) { n = u[p++]; for (k = 0; k < n; k++, p += 3) size += u[p + 1]; }
          defs[id] = { g: g, le: le, f: f, size: size }; continue;
        }
      }
      var m = defs[id]; if (!m) break;
      if (p + m.size > u.length) break;
      var at = function (no, len) { var a = m.f[no]; return a && a[1] === len ? p + a[0] : -1; };
      if (m.g === 20) {
        var a = at(0, 4), b = at(1, 4), c = at(253, 4);
        if (c >= 0) { r.t1 = FIT0 + v.getUint32(c, m.le) * 1000; if (r.t0 === null) r.t0 = r.t1; }
        if (a >= 0 && b >= 0) { var la = v.getInt32(a, m.le), lo = v.getInt32(b, m.le); if (la !== 0x7fffffff && lo !== 0x7fffffff && (la || lo)) r.ll.push([la * SEMI, lo * SEMI]); }
      } else if (m.g === 34) {
        var x = at(5, 4), y = at(253, 4); // 현지 시각 - UTC
        if (x >= 0 && y >= 0) { var o = (v.getUint32(x, m.le) - v.getUint32(y, m.le)) * 1000; if (Math.abs(o) <= 14 * 36e5) r.off = Math.round(o / 9e5) * 9e5; }
      } else if (m.g === 18) {
        var s1 = at(5, 1), s2 = at(6, 1), a1 = s1 >= 0 ? u[s1] : 255, a2 = s2 >= 0 ? u[s2] : 255;
        var big = function (no, k) { var q = at(no, 4), n = q < 0 ? 0xffffffff : v.getUint32(q, m.le); return n === 0xffffffff ? 0 : n / k; }, up = at(22, 2), hi = at(50, 2);
        var st = at(2, 4), sv = st < 0 ? 0xffffffff : v.getUint32(st, m.le); if (r.t0 === null) { var se = at(253, 4); if (sv === 0xffffffff && se >= 0) sv = v.getUint32(se, m.le); if (sv !== 0xffffffff) r.t0 = FIT0 + sv * 1000; } // 위치·심박 기록이 없는 활동은 요약의 시작 시각으로
        r.m += big(9, 100); r.sec += big(59, 1000) || big(8, 1000); // 거리, 움직인 시간(없으면 기록 시간)
        if (up >= 0 && v.getUint16(up, m.le) !== 0xffff) r.up += v.getUint16(up, m.le);
        if (hi >= 0 && v.getUint16(hi, m.le) !== 0xffff) r.hi = Math.max(r.hi === null ? -1e9 : r.hi, v.getUint16(hi, m.le) / 5 - 500);
        if (!r.sport) r.sport = a1 === 1 ? a2 === 3 ? 'trail run' : 'run' : a1 === 2 || a1 === 21 ? 'ride' : a1 === 17 ? 'hike' : 'other';
      }
      p += m.size;
    }
    return r;
  }
  function other(u, year) { // FIT 앞부분만 보고 활동 파일이 아니거나 다른 해면 true (전체를 읽지 않아 빠름)
    if (u.length < 40 || u[8] !== 0x2e || u[9] !== 0x46) return false; var v = dv(u), p = u[0], h = u[p]; if ((h & 0xc0) !== 0x40) return false;
    var le = u[p + 2] === 0; if (v.getUint16(p + 3, le) !== 0) return false; var n = u[p + 5], q = p + 6, o = 0, ty = -1, at = -1;
    for (var i = 0; i < n; i++, q += 3) { if (u[q] === 0) ty = o; if (u[q] === 4 && u[q + 1] === 4) at = o; o += u[q + 1]; }
    if (h & 0x20) q += 1 + u[q] * 3; q += 1; if (q + o > u.length) return false;
    if (ty >= 0 && u[q + ty] !== 4) return true;
    var t = at < 0 ? 0xffffffff : v.getUint32(q + at, le); if (t === 0xffffffff || t < 0x10000000) return false; var y = new Date(FIT0 + t * 1000); return y < Date.UTC(year, 0, 1) - 3 * DAY || y > Date.UTC(year + 1, 0, 1) + 3 * DAY;
  }
  function xml(u) {
    var s = dec.decode(u), r = { ll: [], t0: null, off: null, sport: '' }, re, m;
    if (/<trkpt/.test(s)) {
      re = /<trkpt\b([^>]*)>/g;
      while ((m = re.exec(s))) { var a = /\blat=["']([^"']+)/.exec(m[1]), b = /\blon=["']([^"']+)/.exec(m[1]); if (a && b) r.ll.push([+a[1], +b[1]]); }
      m = /<trkpt[\s\S]*?<time>([^<]+)/.exec(s); if (m) r.t0 = Date.parse(m[1]) || null;
      m = /<type>([^<]+)/.exec(s.slice(0, 4000)); if (m && /[a-z]/i.test(m[1])) r.sport = m[1];
    } else {
      re = /<LatitudeDegrees>\s*([-\d.eE]+)\s*<\/LatitudeDegrees>\s*<LongitudeDegrees>\s*([-\d.eE]+)/g;
      while ((m = re.exec(s))) r.ll.push([+m[1], +m[2]]);
      m = /<Id>([^<]+)/.exec(s); if (m) r.t0 = Date.parse(m[1]) || null;
      m = /<Activity\s+Sport="([^"]+)/.exec(s); if (m) r.sport = m[1];
    }
    r.ll = r.ll.filter(function (q) { return isFinite(q[0]) && isFinite(q[1]) && (q[0] || q[1]); });
    return r;
  }
  function hav(a, b) { var R = Math.PI / 180, x = Math.sin((b[0] - a[0]) * R / 2), y = Math.sin((b[1] - a[1]) * R / 2); return 12742000 * Math.asin(Math.min(1, Math.sqrt(x * x + Math.cos(a[0] * R) * Math.cos(b[0] * R) * y * y))); }
  // 목록(CSV) 없이 기록 파일 하나만 있을 때: 거리·시간·고도까지 구함
  function whole(u, name) {
    u = gun(u); if (!u) return null; name = name.replace(/\.gz$/i, '');
    if (/\.fit$/i.test(name)) {
      var f = fit(u); if (!f) return null;
      if (!f.m) for (var i = 1; i < f.ll.length; i++) f.m += hav(f.ll[i - 1], f.ll[i]);
      if (!f.sec && f.t1) f.sec = (f.t1 - f.t0) / 1000;
      return f;
    }
    var s = dec.decode(u), r = xml(u), m, re; r.m = r.sec = r.up = 0; r.hi = null;
    if (/<trkpt/.test(s)) {
      m = /<type>\s*([^<]+?)\s*</.exec(s.slice(0, 4000)); if (m) r.sport = { 1: 'ride', 4: 'hike', 9: 'run', 10: 'walk' }[m[1]] || m[1]; // 예전 스트라바 GPX는 종목을 숫자로 적음
      re = /<trkpt\b([^>]*)>([\s\S]*?)<\/trkpt>/g; var a = null, base = null;
      while ((m = re.exec(s))) {
        var la = /\blat=["']([^"']+)/.exec(m[1]), lo = /\blon=["']([^"']+)/.exec(m[1]), e = /<ele>([^<]+)/.exec(m[2]), t = /<time>([^<]+)/.exec(m[2]); if (!la || !lo) continue;
        var b = [+la[1], +lo[1], t ? Date.parse(t[1]) : NaN], h = e ? +e[1] : NaN;
        if (a) { var d = hav(a, b), dt = (b[2] - a[2]) / 1000; r.m += d; if (dt > 0 && d / dt > 0.4) r.sec += dt; }
        a = b;
        if (isFinite(h)) { if (r.hi === null || h > r.hi) r.hi = h; if (base === null || h < base) base = h; else if (h - base >= 3) { r.up += h - base; base = h; } } // 3m보다 작은 흔들림은 오르막으로 세지 않음
      }
    } else {
      re = /<Lap\b[\s\S]*?<TotalTimeSeconds>([\d.]+)[\s\S]*?<DistanceMeters>([\d.]+)/g;
      while ((m = re.exec(s))) { r.sec += +m[1]; r.m += +m[2]; }
    }
    return r;
  }
  function gun(u) {
    if (u[0] !== 0x1f || u[1] !== 0x8b) return u;
    return dv(u).getUint32(u.length - 4, true) > MAX ? null : window.fflate.gunzipSync(u); // 풀린 크기는 마지막 4바이트
  }
  function course(u, name) {
    u = gun(u); if (!u) return null; name = name.replace(/\.gz$/i, '');
    return /\.fit$/i.test(name) ? fit(u) : xml(u);
  }
  function thin(ll) {
    var step = Math.max(1, Math.ceil(ll.length / PTS)), out = ll.filter(function (_, i) { return i % step === 0; });
    if (ll.length > 1 && out[out.length - 1] !== ll[ll.length - 1]) out.push(ll[ll.length - 1]);
    return out.map(function (q) { return [+q[0].toFixed(5), +q[1].toFixed(5)]; });
  }
  // 현지 시각 차이: 파일에 적힌 값 → 이 기기의 시간대. 기기와 3시간 넘게 떨어진 곳에서 뛴 기록은 경도로 어림
  function offset(c, ms) {
    if (c && c.off !== null) return c.off;
    var here = -new Date(ms).getTimezoneOffset() * 6e4;
    if (c && c.ll.length) { var there = Math.round(c.ll[0][1] / 15) * 36e5, gap = Math.abs(here - there); if (Math.min(gap, DAY - gap) > 3 * 36e5) return there; }
    return here;
  }

  // 기록 파일 여러 개(GPX·FIT·TCX). 같은 기록을 GPX와 FIT로 두 번 올려도 한 번만 셈
  var ONE = /\.(fit|gpx|tcx)(\.gz)?$/i;
  async function singles(box, year, opt) {
    var names = box.names.filter(function (n) { return ONE.test(n) && !/(^|\/)\._/.test(n); }), out = [], seen = [], bad = 0, last = 0; if (!names.length) throw new Error('nocsv');
    for (var i = 0; i < names.length; i++) {
      if (opt.stop && opt.stop()) throw new Error('stop');
      if (Date.now() - last > 60) { if (opt.progress) opt.progress(i + 1, names.length); await new Promise(function (ok) { setTimeout(ok, 0); }); last = Date.now(); }
      var c = null; try { var u = await box.get(names[i]); if (u && /\.fit$/i.test(names[i]) && other(u, year)) continue; c = u && whole(u, names[i]); } catch (e) { console.warn('file skipped', e && e.message); }
      if (!c || !c.t0) { bad++; continue; }
      var s = c.sport ? sport(c.sport.replace(/_/g, ' '), true) : 'Run', d = new Date(c.t0 + offset(c, c.t0)).toISOString();
      if (!s || +d.slice(0, 4) !== +year || !(c.m > 0) || seen.some(function (x) { return Math.abs(x - c.t0) < 12e4; })) continue;
      seen.push(c.t0); var ll = c.ll.length > 1 ? thin(c.ll) : null;
      out.push({ d: d.slice(0, 10), t: d.slice(11, 16), km: +(c.m / 1000).toFixed(3), sec: Math.round(c.sec), elev: Math.round(c.up), sport: s, start: ll ? ll[0] : null, maxEl: c.hi === null ? null : Math.round(c.hi), race: false, poly: null, track: ll });
    }
    if (opt.stop && opt.stop()) throw new Error('stop');
    if (!out.length) throw new Error(bad === names.length ? 'nozip' : 'nofile');
    out.sort(function (x, y) { return x.d + x.t < y.d + y.t ? 1 : -1; });
    return { data: out, units: 'km', name: '', files: out.length };
  }

  async function read(files, year, opt) {
    opt = opt || {}; files = Array.from(files); await lib();
    var zips = files.filter(function (f) { return /\.zip$/i.test(f.name) || /^application\/(x-)?zip(-compressed)?$/.test(f.type); }), zip = zips[0];
    var box = zip ? await mixed(zips, files) : files.some(function (f) { return /\.csv$/i.test(f.name) || ONE.test(f.name); }) ? openFiles(files) : null;
    if (!box) throw new Error('nozip');
    var list = box.names.filter(function (n) { return /(^|\/)activities(\s?\(\d+\))?\.csv$/i.test(n); }).sort(function (a, b) { return a.length - b.length; })[0];
    if (!list && zip) box = await inner(box, opt);
    if (!list) return singles(box, year, opt);
    var base = list.slice(0, list.lastIndexOf('/') + 1), has = new Set(box.names), raw = await box.get(list);
    var rows = raw ? csv(dec.decode(raw)) : [], head = rows.shift() || [];
    if (head.length < 7) throw new Error('nocsv');
    // 칸 위치: 영어면 이름으로, 다른 언어면 '파일 이름' 칸을 찾아 거기서부터 세어 봄 (스트라바의 칸 순서는 언어와 상관없이 같음)
    var english = head.indexOf('Activity Type') >= 0, F = english ? head.indexOf('Filename') : -1;
    if (F < 0) rows.some(function (r) { F = r.findIndex(function (c) { return /^activities\/[^/]+\.(fit|gpx|tcx)(\.gz)?$/i.test(c); }); return F >= 0; });
    var col = function (name, last) { return last ? head.lastIndexOf(name) : head.indexOf(name); }, C;
    if (english) C = { d: col('Activity Date'), s: col('Activity Type'), el: col('Elapsed Time'), mv: col('Moving Time'), km: col('Distance'), m: col('Distance', 1), up: col('Elevation Gain'), hi: col('Elevation High'), race: col('Competition') };
    else C = { d: 1, s: 3, el: 5, km: 6, mv: F < 0 ? -1 : F + 4, m: F < 0 ? -1 : F + 5, up: F < 0 ? -1 : F + 8, hi: F < 0 ? -1 : F + 11, race: -1 };
    if (C.m === C.km) C.m = -1;

    var a = Date.UTC(year, 0, 1) - DAY, b = Date.UTC(year + 1, 0, 1) + DAY, todo = [], km1 = 0, mi1 = 0;
    rows.forEach(function (r) {
      var s = sport(r[C.s], english); if (s === null || r.length < 7) return;
      var w = when(r[C.d]);
      if (w && w.sure ? w.ms < a || w.ms > b : String(r[C.d]).indexOf(year) < 0 && !(String(r[C.d]).indexOf(year - 1) >= 0 && /31/.test(r[C.d]))) return;
      var short = num(r[C.km]), m = C.m >= 0 ? num(r[C.m]) : null;
      if (short > 0.5 && m > 0) { var q = m / short; if (Math.abs(q - 1000) < 40) km1++; else if (Math.abs(q - 1609) < 60) mi1++; } // 앞의 거리 칸이 계정 단위(km/마일)
      todo.push({ r: r, s: s, w: w, short: short, m: m });
    });
    var mi = mi1 > km1, out = [], last = Date.now();
    for (var i = 0; i < todo.length; i++) {
      if (opt.stop && opt.stop()) throw new Error('stop');
      if (Date.now() - last > 60 || !i) { if (opt.progress) opt.progress(i, todo.length); await new Promise(function (ok) { setTimeout(ok, 0); }); last = Date.now(); }
      var t = todo[i], r = t.r, name = F >= 0 ? r[F] : '', c = null;
      if (name && has.has(base + name)) { try { var u = await box.get(base + name); if (u) c = course(u, name); } catch (e) { console.warn('course skipped', e && e.message); } }
      var s = t.s === undefined ? c && c.sport ? sport(c.sport, true) : null : t.s; if (!s) continue;
      var ms = t.w && t.w.sure ? t.w.ms : c && c.t0 || (t.w && t.w.ms); if (!ms) continue;
      var d = new Date(ms + offset(c, ms)).toISOString(); if (+d.slice(0, 4) !== +year) continue;
      var dist = t.m != null ? t.m / 1000 : (t.short || 0) * (mi ? 1.609344 : 1), get = function (k) { return C[k] >= 0 ? num(r[C[k]]) : null; };
      var ll = c && c.ll.length > 1 ? thin(c.ll) : null, hi = get('hi');
      out.push({ d: d.slice(0, 10), t: d.slice(11, 16), km: +dist.toFixed(3), sec: Math.round(get('mv') || get('el') || 0), elev: Math.round(get('up') || 0), sport: s,
        start: ll ? ll[0] : null, maxEl: hi === null ? null : Math.round(hi), race: /^(1|1\.0|true)$/i.test(C.race >= 0 ? r[C.race] || '' : ''), poly: null, track: ll });
    }
    if (opt.stop && opt.stop()) throw new Error('stop');
    out.sort(function (x, y) { return x.d + x.t < y.d + y.t ? 1 : -1; }); // 스트라바처럼 최신순
    var who = '';
    try { if (has.has(base + 'profile.csv')) { var p = csv(dec.decode(await box.get(base + 'profile.csv'))), k = p[0].indexOf('First Name'); if (k >= 0 && p[1]) who = p[1][k].trim(); } } catch (e) {}
    return { data: out, units: mi ? 'mi' : 'km', name: who };
  }
  return { read: read, one: function (n) { return ONE.test(n); }, _test: { when: when, sport: sport, whole: whole } };
})();
