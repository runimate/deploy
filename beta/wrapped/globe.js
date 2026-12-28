/* EARTH 지도 로딩: 지도를 받는 동안 미리보기 칸 안에서 선으로 그린 지구가 돌고, 뛴 곳으로 줌인해 실제 EARTH 지도의 첫 장면으로 이어짐 (제이에스 결정: 스트라바·가민 불러오기에는 쓰지 않음)
   RMW_GLOBE.start({text, title, box: 미리보기 칸, cv: 미리보기 캔버스}) 시작 · arrive({lat, lon, runs}) 줌인할 곳 · land({A, V, tone, stage}, cb) 지도 준비됨 · close() 실패나 취소
   선 자료는 /lib/globe/ 폴더 (Natural Earth, 공개 자료) */
(function () {
  var OR = '#FC4C02', PI = Math.PI, D = PI / 180, KM = 6371, V0 = 48, TILT = 18, T1 = 2.7, TZ = 1.75, DZ = 3.4, RS = 1.95, HOLD = 1.25; // 지도가 준비돼 있으면 도착점으로 돈 순간(TZ)부터 DZ초 동안 멈추지 않고 도시까지 한 번에 다가감. 그 RS초째, 아직 다가가는 중에 달리기(지도 시계)가 시작됨
  // HOLD: 나라가 보이는 크기(1km에 몇 px)에서 지도를 기다림
  var BASE = '/lib/globe/';
  function cl(x, a, b) { a = a == null ? 0 : a; b = b == null ? 1 : b; return Math.max(a, Math.min(b, x)); } function P(t, a, b) { return cl((t - a) / (b - a)); } function mix(a, b, p) { return a + (b - a) * p; }
  function ss(p) { p = cl(p); return p * p * (3 - 2 * p); } function io(p) { p = cl(p); return p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; } function out(p) { return 1 - Math.pow(1 - cl(p), 4); }
  function unit(lon, lat) { var a = lon * D, b = lat * D, c = Math.cos(b); return [c * Math.sin(a), Math.sin(b), c * Math.cos(a)]; }

  var worldData = null; // 지구 전체 선은 한 번만 받음
  function bin(name) { return fetch(BASE + name + '.bin').then(function (r) { if (!r.ok) throw new Error('globe ' + r.status); return r.arrayBuffer(); }); }
  function world() { return worldData || (worldData = bin('world').then(function (b) { return lines(b, 3, 90, 0, 0, [[0.95, 0, 2], [0.42, 0, 3], [0.2, 0, 3]], true); }).catch(function (e) { worldData = null; throw e; })); }
  function lines(buf, parts, k, o0, o1, look, grid) { // 점 묶음 → 선분 [x, y, z, 밝기, 종류]
    var H = new Uint32Array(buf, 0, parts), at = parts * 4, o = [];
    function push(a, b, al, kd) { o.push(a[0], a[1], a[2], al, kd, b[0], b[1], b[2], al, kd); }
    for (var p = 0; p < parts; p++) { var A = new Int16Array(buf, at, H[p]), i = 0, L = look[p]; at += H[p] * 2;
      while (i < A.length) { var n = A[i++], q = null, x = 0, y = 0; for (var j = 0; j < n; j++, i += 2) { var lo = A[i] / k + o0, la = A[i + 1] / k + o1; if (j) { var m = L[2] ? Math.max(1, Math.ceil(Math.max(Math.abs(lo - x), Math.abs(la - y)) / L[2])) : 1; for (var z = 1; z <= m; z++) { var r = unit(mix(x, lo, z / m), mix(y, la, z / m)); push(q, r, L[0], L[1]); q = r; } } else q = unit(lo, la); x = lo; y = la; } } }
    if (grid) { for (var a = -75; a <= 75; a += 15) for (var b = -180; b < 180; b += 3) push(unit(b, a), unit(b + 3, a), 0.13, 0); for (b = -180; b < 180; b += 15) for (a = -75; a < 75; a += 3) push(unit(b, a), unit(b, a + 3), 0.13, 0); }
    return new Float32Array(o);
  }

  var VS = 'precision highp float;attribute vec4 p;attribute float k;uniform mat3 M;uniform float R,F;uniform vec2 pit,bea,off,hf;uniform float nud;uniform vec2 vis;varying float al;void main(){vec3 v=M*p.xyz;vec3 q=vec3(v.xy,v.z-1.)*R;q.xy=vec2(q.x*bea.x-q.y*bea.y,q.x*bea.y+q.y*bea.x);float y=q.y*pit.x+q.z*pit.y,d=q.y*pit.y-q.z*(1.-pit.x),w=1.+d/F;float s=k<.5?vis.x:vis.y;al=p.w*s*(v.z<0.?.13:mix(.3,1.,smoothstep(0.,.45,v.z)))*(1.-smoothstep(.35,1.7,d/F));if(w<.12||s<=0.){gl_Position=vec4(2.,2.,2.,1.);return;}gl_Position=vec4((vec2(q.x,y)/w+off+vec2(nud,0.))/hf,0.,1.);}';
  var FS = 'precision mediump float;varying float al;void main(){gl_FragColor=vec4(vec3(al),1.);}';
  var run = null;

  // 제목: 글자가 아래에서 올라왔다가 위로 사라짐. 떠 있는 동안 지구본은 살짝 어두워짐
  var TS = 0.45, TE = 2.7; // 나타나는 때, 사라지기 시작하는 때(초)
  var CSS = '#rmGlobe .gt{position:absolute;left:0;right:0;top:50%;transform:translateY(-50%);margin:0;text-align:center;color:#fff;pointer-events:none;font:700 calc(var(--w)*.064)/1.3 "Space Mono",ui-monospace,monospace}#rmGlobe .gt span{display:block;overflow:hidden}#rmGlobe .gt i{display:block;font-style:normal;transform:translateY(110%);transition:transform .7s cubic-bezier(.16,1,.3,1)}#rmGlobe .gt b{font:400 calc(var(--w)*.17)/1.05 RMEX,sans-serif}#rmGlobe .gt span+span i{transition-delay:.09s}#rmGlobe .gt.in i{transform:none}#rmGlobe .gt.out i{transform:translateY(-110%);transition:transform .5s cubic-bezier(.7,0,.84,0)}#rmGlobe canvas{transition:opacity .6s}#rmGlobe.dim canvas{opacity:.38}';
  function face(s) { return s && s !== s.toUpperCase() ? '700 @px RMHelv, Arial, sans-serif' : '@px RMEX, sans-serif'; } // 첫 글자만 대문자인 달 이름은 Heros 볼드
  function wide(s) { if (!s) return 1; if (s !== s.toUpperCase()) return 0.9; var x = document.createElement('canvas').getContext('2d'); x.font = '100px RMEX, sans-serif'; return Math.min(1, 0.88 / 0.17 / (x.measureText(s).width / 100)); } // 긴 달 이름이 화면을 넘지 않게
  function titleOn(el, T, color) { // T: [[숫자, 글자], [숫자, 글자]] 줄마다
    var st = document.createElement('style'), h = document.createElement('p'); st.textContent = CSS; h.className = 'gt'; h.style.color = color;
    T.forEach(function (l) { var s = document.createElement('span'), i = document.createElement('i'); if (l[0]) { var b = document.createElement('b'); b.textContent = l[0]; if (l[0] !== l[0].toUpperCase()) { b.style.fontFamily = 'RMHelv, Arial, sans-serif'; b.style.fontWeight = 700; } var bk = wide(l[0]); if (bk < 1) b.style.fontSize = 'calc(var(--w)*' + (0.17 * bk).toFixed(4) + ')'; i.appendChild(b); } i.appendChild(document.createTextNode(l[1])); s.appendChild(i); h.appendChild(s); });
    el.appendChild(st); el.appendChild(h); if (document.fonts) document.fonts.load('40px RMEX', '0123456789').catch(function () {});
    setTimeout(function () { h.className = 'gt in'; el.className = 'dim'; }, TS * 1000); setTimeout(function () { h.className = 'gt out'; el.className = ''; }, TE * 1000); setTimeout(function () { h.remove(); }, TE * 1000 + 700);
  }
  function make(text, title, box, pic, film, tone) { // film: 저장 영상용. 화면에 띄우지 않고 시각을 정해 한 장씩 그림
    tone = film ? film.land && film.land.tone : tone; var white = tone === 'white', FG = white ? '#111111' : '#ffffff', BG = white ? '#ffffff' : tone === 'gray' ? '#3D3D3D' : '#000000', bgv = white ? 1 : tone === 'gray' ? 61 / 255 : 0, rgb = [bgv, bgv, bgv].map(function (q) { return Math.round(q * 255); }).join(','); // 지구본도 고른 배경색으로
    var g = { t0: performance.now(), d: null, B: {}, dead: false }, el = document.createElement('div'), W, H, k = Math.min(2, window.devicePixelRatio || 1);
    el.id = 'rmGlobe'; el.setAttribute('role', 'status'); el.style.cssText = 'position:absolute;z-index:2;background:' + BG + ';cursor:pointer;opacity:0;transition:opacity .35s;overflow:hidden';
    var cv = document.createElement('canvas'), top = document.createElement('canvas'), msg = document.createElement('p'); cv.style.cssText = top.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block';
    msg.style.cssText = 'position:absolute;left:20px;right:20px;bottom:18px;margin:0;color:' + FG + ';text-align:center;font:700 12px/1.5 "Space Mono",ui-monospace,monospace;transition:opacity .4s'; msg.textContent = text;
    el.appendChild(cv); el.appendChild(top); el.appendChild(msg); var MT = title && title.y ? title : null; if (title && !film && !MT) titleOn(el, title, FG); // MT: 월말 결산 제목은 캔버스에 직접 (달 이름이 지도 화면까지 그대로 이어짐)
    var gl = cv.getContext('webgl', { antialias: true, alpha: false }); if (!gl) return null;
    var pr = gl.createProgram(); [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]].forEach(function (s) { var o = gl.createShader(s[0]); gl.shaderSource(o, s[1]); gl.compileShader(o); gl.attachShader(pr, o); }); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null; gl.useProgram(pr);
    var U = {}; ['M', 'R', 'F', 'pit', 'bea', 'off', 'hf', 'nud', 'vis'].forEach(function (n) { U[n] = gl.getUniformLocation(pr, n); }); gl.bindAttribLocation(pr, 0, 'p'); var ap = gl.getAttribLocation(pr, 'p'), ak = gl.getAttribLocation(pr, 'k'); gl.enableVertexAttribArray(ap); gl.enableVertexAttribArray(ak);
    function buf(n, a) { if (g.dead) return; var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, a, gl.STATIC_DRAW); g.B[n] = { b: b, n: a.length / 5 }; }
    function dl(n) { var b = g.B[n]; if (!b) return; gl.bindBuffer(gl.ARRAY_BUFFER, b.b); gl.vertexAttribPointer(ap, 4, gl.FLOAT, false, 20, 0); gl.vertexAttribPointer(ak, 1, gl.FLOAT, false, 20, 16); [0, 0.5].forEach(function (x) { gl.uniform1f(U.nud, x); gl.drawArrays(gl.LINES, 0, b.n); }); }
    function size() { if (film) { W = film.V.w; H = film.V.h; k = 2; cv.width = top.width = W * k; cv.height = top.height = H * k; return; } var q = pic.getBoundingClientRect(), z = box.getBoundingClientRect(); W = q.width; H = q.height; el.style.left = (q.left - z.left - box.clientLeft) + 'px'; el.style.top = (q.top - z.top - box.clientTop) + 'px'; el.style.width = W + 'px'; el.style.height = H + 'px'; el.style.setProperty('--w', W + 'px'); cv.width = top.width = Math.round(W * k); cv.height = top.height = Math.round(H * k); }
    if (!film) { box.style.position = 'relative'; window.addEventListener('resize', size); } size();
    el.addEventListener('click', function () { if (g.d != null && g.cb) finish(); }); // 도착한 뒤에는 누르면 바로 건너뜀
    var c = top.getContext('2d'); if (!film) box.appendChild(el); if (!film) requestAnimationFrame(function () { el.style.opacity = 1; });
    g.got = world().then(function (a) { buf('world', a); g.tw = film ? 0 : (performance.now() - g.t0) / 1000; }).catch(function (e) { console.warn(e); g.tw = 0; });
    var slow = setTimeout(function () { if (g.d == null) msg.textContent = g.slow || text; }, 20000);

    function finish(fade) { // 화면을 걷어냄
      if (g.dead) return; g.dead = true; clearTimeout(slow); window.removeEventListener('resize', size); if (run === g) run = null; var cb = g.cb; g.cb = null; if (cb) cb(g.tau || 0);
      el.style.pointerEvents = 'none'; el.style.transition = 'opacity ' + (fade || 0.25) + 's'; el.style.opacity = 0; setTimeout(function () { el.remove(); var x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); }, (fade || 0.25) * 1000 + 60);
    }
    g.finish = finish;
    g.arrive = function (o) {
      if (g.d != null) return; if (o) g.prep(o); g.d = film ? 0.9 : (performance.now() - g.t0) / 1000; g.to = o; msg.style.opacity = 0;
    };
    g.prep = function (o) { // 다가갈 곳 둘레의 자세한 선을 미리 받아 둠
      if (g.got2) return;
      var L = []; for (var i = Math.floor((o.lon - 6 + 180) / 10); i <= Math.floor((o.lon + 6 + 180) / 10); i++) for (var j = Math.max(0, Math.floor((o.lat - 9 + 90) / 10)); j <= Math.min(17, Math.floor((o.lat + 9 + 90) / 10)); j++) L.push([(i + 36) % 36, j]);
      g.got2 = Promise.all(L.map(function (q, n) { return bin(q[0] + '_' + q[1]).then(function (b) { buf('near' + n, lines(b, 2, 2500, q[0] * 10 - 175, q[1] * 10 - 85, [[1, 1, 0], [0.5, 1, 0]])); return 1; }).catch(function () { return 0; }); })).then(function (r) { g.near = r.length; g.nearAt = film ? 0 : (performance.now() - g.t0) / 1000; });
    };

    function orbit(t, R, cx, cy, al) { if (al <= 0) return; var n = 70, hd = t * 2.3, len = 2.1 * P(t, 0, 0.9), I = 0.4; c.lineCap = 'butt'; c.strokeStyle = OR; c.lineWidth = 3;
      function f(u) { var x = Math.sin(u), z = Math.cos(u), y = z * 0.3, q = 1.012 / Math.sqrt(1 + y * y); return [cx + R * q * (x * Math.cos(I) - y * Math.sin(I)), cy + R * q * (x * Math.sin(I) + y * Math.cos(I)), z]; }
      [false, true].forEach(function (front) { for (var i = n - 1; i >= 0; i--) { var p = f(hd - len * i / n), q = f(hd - len * (i + 1) / n); if ((p[2] >= 0) !== front) continue; c.globalAlpha = al * (1 - i / n) * (front ? 1 : 0.22); c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); c.stroke(); if (!i) { c.fillStyle = FG; c.beginPath(); c.arc(p[0], p[1], 4.5, 0, 7); c.fill(); } } }); c.globalAlpha = 1; }

    // 우주: 지구 뒤로 별과, 지도처럼 얇은 선으로 그린 행성. 다가가면 바깥으로 흩어지며 사라짐
    var SKY = null;
    function sky(t, R, R0, cx, cy, al) {
      if (al <= 0) return; var s = W / 540, i, z = Math.pow(R / R0, 0.55), hw = W / 2, hh = H / 2;
      if (!SKY) { SKY = []; var sd = 7, rn = function () { sd = (sd * 16807) % 2147483647; return sd / 2147483647; }; for (i = 0; i < Math.round(150 * H / W); i++) { var m = rn(); SKY.push([rn(), rn(), 0.45 + 0.95 * m * m * m, 0.22 + 0.6 * m * m, rn() * 6.28, 0.6 + 1.6 * rn(), 1 + 2.5 * m]); } }
      function at(x, y) { return [cx + (x - hw) * z, cy + (y - hh) * z]; }
      function free(p, pad) { return Math.hypot(p[0] - cx, p[1] - cy) > R + pad; } // 지구에 가려지는 것은 그리지 않음
      c.fillStyle = FG; SKY.forEach(function (q) { var p = at(((q[0] * W * 1.1 + t * q[6] * s) % (W * 1.1)) - W * 0.05, q[1] * H); if (!free(p, 3 * s)) return; c.globalAlpha = al * q[3] * (0.72 + 0.28 * Math.sin(t * q[5] * 1.7 + q[4])); c.beginPath(); c.arc(p[0], p[1], q[2] * s, 0, 7); c.fill(); });
      function planet(x, y, r, draw) { var p = at(x * W + t * 1.6 * s, y); if (!free(p, r * 2.1 * s)) return; c.save(); c.translate(p[0], p[1]); c.scale(s * Math.sqrt(z), s * Math.sqrt(z)); c.strokeStyle = FG; c.lineWidth = 0.9; c.globalAlpha = al * 0.62; draw(r); c.restore(); }
      var edge = Math.min(0.13 * H, hh - R0 * 0.78);
      planet(0.86, edge * 0.62, 11, function (r) { // 고리 행성
        c.rotate(-0.38); c.beginPath(); c.arc(0, 0, r, 0, 7); c.stroke(); c.save(); c.clip(); c.globalAlpha *= 0.55; [-0.45, 0.1, 0.5].forEach(function (k) { c.beginPath(); c.ellipse(0, r * k, r * 1.1, r * 0.16, 0, 0, Math.PI); c.stroke(); }); c.restore(); c.strokeStyle = FG; c.lineWidth = 0.9; c.globalAlpha = al * 0.62;
        [1.62, 1.95].forEach(function (k) { c.beginPath(); c.ellipse(0, 0, r * k, r * k * 0.3, 0, -0.62 + (k > 1.7 ? 0.1 : 0), Math.PI + 0.62 - (k > 1.7 ? 0.1 : 0)); c.stroke(); }); });
      planet(0.09, edge * 1.02, 5.5, function (r) { c.beginPath(); c.arc(0, 0, r, 0, 7); c.stroke(); c.globalAlpha *= 0.5; [0.35, 0.72].forEach(function (k) { c.beginPath(); c.ellipse(0, 0, r * k, r, 0.35, -1.57, 1.57); c.stroke(); }); }); // 달
      planet(0.2, edge * 0.3, 2.6, function (r) { c.fillStyle = OR; c.globalAlpha = al * 0.85; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); }); // 붉은 행성
      c.globalAlpha = 1;
    }

    function frame(at) {
      if (g.dead) return; if (!film) requestAnimationFrame(frame); var t = film ? at : (performance.now() - g.t0) / 1000, m = g.d == null ? 0 : t - g.d, to = g.to, Ld = g.land, R0 = Math.min(W * 0.44, H * 0.3), cx = W / 2, cy = H / 2;
      if (g.d != null && !to) { finish(0.6); return; } // 위치가 하나도 없는 기록
      var lon = 150 - V0 * t, lat = TILT, R = R0 * out(P(t, 0, 0.8)), pit = 0, bea = 0, F = 2.3 * Math.min(W, H * 0.75) / 2, u = 0, kk = 99;
      if (to) {
        var l0 = 150 - V0 * g.d, x = to.lon; while (x > l0 - 60) x -= 360; var h = P(m, 0, 1.7), hh = 3 * h * h - 2 * h * h * h; lon = l0 * (1 - hh) + x * hh - V0 * 1.7 * (h * h * h - 2 * h * h + h); lat = mix(TILT, to.lat, ss(h));
        var r1 = KM * HOLD; R = R0 * Math.exp(Math.log(r1 / R0) * ss(P(m, 0.8, T1))) * (1 + 0.02 * Math.max(0, m - T1)); // 기다리는 동안에도 아주 천천히 다가감
        if (m >= TZ && Ld !== undefined) {
          if (g.t2 == null) {
            var tz = film ? g.d + TZ : t, L1 = Math.log(r1 / R0), at0 = function (z) { return Math.log(R0) + L1 * ss(P(z, 0.8, T1)) + Math.log(1 + 0.02 * Math.max(0, z - T1)); };
            if (!Ld) { g.t2 = t; finish(0.7); return; }
            g.t2 = tz; g.tl = tz + DZ - 2.1; g.rs = tz + RS; g.x0 = at0(tz - g.d); g.v0 = (g.x0 - at0(tz - g.d - 0.02)) / 0.02; prepLand(); // 지금 속도를 그대로 이어받음
          }
          u = t - g.tl; var S = g.S, z1 = P(t, g.t2, g.t2 + DZ), q = ss(z1), x1 = Math.log(S.R); F = mix(F, S.F, q);
          R = Math.exp(g.x0 * (1 + z1 * z1 * (2 * z1 - 3)) + g.v0 * DZ * z1 * (1 - z1) * (1 - z1) + x1 * z1 * z1 * (3 - 2 * z1)); kk = Math.max(1, S.R / R);
          var el0 = mix(S.pit, PI / 2, ss(Math.log(Math.max(1, kk)) / Math.log(9))); pit = PI / 2 - el0; bea = S.yaw * ss(q); cx = mix(W / 2, S.x, q); cy = mix(H / 2, S.y, q); lon = mix(lon, x + S.dlon, q); lat = mix(lat, to.lat + S.dlat, q);
        }
      }
      var px = R / KM, ma = Ld ? ss(P(Math.log(kk), Math.log(6.5), Math.log(2.6))) : 0, a = lon * D, b = lat * D, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), app = out(P(t, g.tw || 0, (g.tw || 0) + 0.8));
      c.setTransform(k, 0, 0, k, 0, 0); c.clearRect(0, 0, W, H);
      if (ma < 1) {
        gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(bgv, bgv, bgv, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(white ? gl.ZERO : gl.ONE, gl.ONE_MINUS_SRC_COLOR); // 화이트에서는 선이 어둡게
        gl.uniformMatrix3fv(U.M, false, [ca, -sb * sa, cb * sa, 0, cb, sb, -sa, -sb * ca, cb * ca]); gl.uniform1f(U.R, R); gl.uniform1f(U.F, F); gl.uniform2f(U.pit, Math.cos(pit), Math.sin(pit)); gl.uniform2f(U.bea, Math.cos(bea), Math.sin(bea)); gl.uniform2f(U.off, cx - W / 2, H / 2 - cy); gl.uniform2f(U.hf, W / 2, H / 2);
        var nr = g.near ? P(Math.log(R), Math.log(2700), Math.log(4600)) * P(t, g.nearAt, g.nearAt + 0.4) : 0, far = 1 - 0.5 * P(Math.log(px), Math.log(5), Math.log(40)); gl.uniform2f(U.vis, app * (1 - nr) * far, nr * far); if (nr < 1) dl('world'); if (nr > 0) for (var i = 0; i < g.near; i++) dl('near' + i);
        sky(t, R, R0, cx, cy, P(t, 0.1, 1) * (1 - ss(P(R / R0, 1.15, 3))));
        if (R < 1200) { c.globalAlpha = 0.5 * P(t, 0, 0.8) * (1 - P(R, 500, 1200)); c.strokeStyle = FG; c.lineWidth = 0.8; c.beginPath(); c.arc(cx, cy, R, 0, 7); c.stroke(); c.globalAlpha = 1; }
        orbit(t, R0, W / 2, H / 2, (g.d == null ? app : 1 - P(m, 0, 0.7)));
      }
      if (!to) { if (MT) { monthTitle(t, 0, true); monthTitle(t, 0); } return; }
      function pj(kx, ky) { var p = unit(to.lon + kx / (111.19 * Math.cos(to.lat * D)), to.lat + ky / 111.19), X = (p[0] * ca - p[2] * sa) * R, Y = (-p[0] * sb * sa + p[1] * cb - p[2] * sb * ca) * R, Z = p[0] * cb * sa + p[1] * sb + p[2] * cb * ca, z = (Z - 1) * R, x2 = X * Math.cos(bea) - Y * Math.sin(bea), y2 = X * Math.sin(bea) + Y * Math.cos(bea), w = Math.max(0.15, 1 + (y2 * Math.sin(pit) - z * (1 - Math.cos(pit))) / F); return [cx + x2 / w, cy - (y2 * Math.cos(pit) + z * Math.sin(pit)) / w, Z]; }
      var dot = out(P(m, 0.95, 1.35)) * (1 - P(px, 3, 9)), o = pj(0, 0); if (dot > 0 && o[2] > 0.1) { var w = (m * 1.1) % 1; c.globalAlpha = dot; c.fillStyle = FG; c.beginPath(); c.arc(o[0], o[1], 4.5, 0, 7); c.fill(); c.globalAlpha = dot * (1 - w); c.strokeStyle = OR; c.lineWidth = 2; c.beginPath(); c.arc(o[0], o[1], 6 + w * 24, 0, 7); c.stroke(); c.globalAlpha = 1; }
      if (ma > 0) landing(u, kk, ma, pit, t);
      if (MT) { monthTitle(t, ma, true); monthTitle(t, ma); }
    }

    // 월말 결산: 2026 / October / Recap이 올라왔다가, 지도로 줌인되는 끝에 2026과 Recap만 사라지면서 거리가 나옴. 달 이름은 제자리에 남음
    function monthTitle(t, ma, back) {
      var s = W / (film ? film.V.w : MT.w), lv = g.rs == null ? 0 : P(t, g.rs + 0.1, g.rs + 0.6), gone = lv * lv * lv, i;
      if (back) { var up = MT.step, a = ss(P(t, TS - 0.2, TS + 0.5)) * (1 - ss(lv)); if (a <= 0) return; var gr = c.createLinearGradient(0, (MT.ga - up) * s, 0, (MT.gb - up) * s); gr.addColorStop(0, 'rgba(' + rgb + ',0)'); gr.addColorStop(1, 'rgba(' + rgb + ',.95)'); c.globalAlpha = a; c.fillStyle = gr; c.fillRect(0, (MT.ga - up) * s, W, H); c.globalAlpha = 1; return; }
      c.fillStyle = FG; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.globalAlpha = 1;
      if (MT.rows) { MT.rows().forEach(function (w, i) { var o = 1 - out(P(t, TS + i * 0.09, TS + 0.7 + i * 0.09)) - gone, z = w.px * s, y = w.y * s; if (o >= 1 || o <= -1) return; c.save(); c.beginPath(); c.rect(0, y - z * 0.86, W, z * 1.12); c.clip(); c.font = w.f.replace('@', z); c.fillText(w.s, w.x * s, y + o * z * 1.15); c.restore(); }); return; } // 연말: 모두 사라지고 같은 자리에 거리
      c.font = '700 ' + MT.px * s + 'px RMHelv, Arial, sans-serif';
      [MT.year, window.RMW_ROUTES.LONG[MT.m], 'Recap'].forEach(function (w, i) { var q = 1 - out(P(t, TS + i * 0.09, TS + 0.7 + i * 0.09)), y = MT.y[i] * s, z = MT.px * s, o = i === 1 ? q : q - gone; if (q >= 1 || o <= -1) return; c.save(); c.beginPath(); c.rect(0, y - z * 0.86, W, z * 1.12); c.clip(); c.fillText(w, i === 1 ? MT.mx * s : MT.x * s + c.measureText(w).actualBoundingBoxLeft, y + o * z * 1.15); c.restore(); });
    }

    // 실제 EARTH 지도의 첫 장면과 크기·기울기·방향을 맞춤
    function prepLand() {
      var L = g.land, V = L.V, w = Math.min(W, H * V.w / V.h), s = w / V.w, x0 = (W - w) / 2, y0 = (H - V.h * s) / 2, o = L.A.where(L.V);
      var top = y0 / s, VV = { x: V.x, w: V.w, y: V.y - top, h: V.h + 2 * top, off: 0, ay: o.ay, tall: V.h / V.w >= 1.5 }; // 위아래를 화면 끝까지 넓힌 자리
      g.S = { F: o.F * w / 2, R: o.F * w / 2 / o.dist * KM * 1000, pit: o.pit, yaw: o.yaw, x: W / 2, y: y0 + ((o.ay || 300) - V.y) * s, dlat: o.y / 111190, dlon: o.x / (111190 * Math.cos(g.to.lat * D)), s: s, x0: x0, y0: y0, VV: VV };
      g.off = document.createElement('canvas'); g.off.width = Math.round(VV.w * 2); g.off.height = Math.round(VV.h * 2); g.last = document.createElement('canvas'); g.last.width = Math.round(V.w * 2); g.last.height = Math.round(V.h * 2);
    }
    function landing(u, kk, ma, pit, now) {
      var L = g.land, S = g.S, V = L.V, VV = S.VV, oc = g.off.getContext('2d'), e = io(P(u, 2.35, 3.15));
      // 지도는 매 장면 새로 그림: 줌인이 끝나기 전에 달리기가 시작됨
      oc.setTransform(2, 0, 0, 2, -VV.x * 2, -VV.y * 2); var tau = Math.max(0, now - g.rs), info = L.A.intro(oc, VV, L.tone, kk, PI / 2 - pit - S.pit, tau); g.tau = tau;
      var r = { left: 0, top: 0, width: W, height: H }, s = mix(S.s, r.width / V.w, e), x = mix(S.x0, r.left, e), y = mix(S.y0, r.top, e), wide = S.x0 > 2;
      if (e > 0) { el.style.background = 'none'; cv.style.display = 'none'; } // 뒤의 화면이 드러남
      c.save(); c.globalAlpha = ma; c.beginPath(); c.rect(mix(0, r.left, e), mix(0, r.top, e), mix(W, r.width, e), mix(H, V.h * r.width / V.w, e)); c.clip();
      if (ma >= 1) { c.fillStyle = BG; c.fillRect(0, 0, W, H); }
      c.drawImage(g.off, x, y - (V.y - VV.y) * s, VV.w * s, VV.h * s);
      if (wide && e < 1) { var fw = V.w * s * 0.2; [[x - 1, x + fw], [x + V.w * s + 1, x + V.w * s - fw]].forEach(function (q) { var gr = c.createLinearGradient(q[0], 0, q[1], 0); gr.addColorStop(0, 'rgba(' + rgb + ',' + (1 - e) + ')'); gr.addColorStop(1, 'rgba(' + rgb + ',0)'); c.fillStyle = gr; c.fillRect(Math.min(q[0], q[1]) - 1, 0, fw + 2, H); }); } // PC: 지도 양옆이 잘려 보이지 않게
      var f = P(now, g.rs + 0.5, g.rs + 0.85); if (f > 0) { var lc = g.last.getContext('2d'); lc.setTransform(1, 0, 0, 1, 0, 0); lc.clearRect(0, 0, g.last.width, g.last.height); lc.setTransform(2, 0, 0, 2, -V.x * 2, -V.y * 2); L.A.over(lc, V, info); c.globalAlpha = f; c.drawImage(g.last, x, y, V.w * s, V.h * s); } c.restore();
      if (u > 2.5 && !film) finish(0.12);
    }
    if (!film) { requestAnimationFrame(frame); return g; }
    g.arrive(film.to); g.land = film.land;
    g.draw = function (x, t) { // x: 540 기준 화면
      var V = film.V, dim = MT ? 1 : mix(1, 0.38, ss(P(t, TS, TS + 0.6)) * (1 - ss(P(t, TE, TE + 0.6)))); frame(t); x.save(); x.fillStyle = BG; x.fillRect(V.x, V.y, V.w, V.h); x.globalAlpha = dim; if (!(g.land && t > g.d + T1 + 2.1)) x.drawImage(cv, V.x, V.y, V.w, V.h); x.drawImage(top, V.x, V.y, V.w, V.h); x.globalAlpha = 1;
      if (!MT && t > TS && t < TE + 0.6) { var y = V.y + V.h / 2, a = [V.w * 0.18, V.w * 0.085], fz = [V.w * 0.17, V.w * 0.064]; y -= (a[0] + a[1]) / 2; x.fillStyle = FG; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; // 제목: 아래에서 올라왔다가 위로
        title.forEach(function (l, i) { var q = 1 - out(P(t, TS + i * 0.09, TS + 0.7 + i * 0.09)), w = Math.pow(P(t, TE, TE + 0.5), 3); x.save(); x.beginPath(); x.rect(V.x, y, V.w, a[i]); x.clip(); x.font = i ? '700 ' + fz[1] + 'px "Space Mono", ui-monospace, monospace' : face(l[0]).replace('@', fz[0] * wide(l[0])); x.fillText(l[0] || l[1], V.x + V.w / 2, y + a[i] * (i ? 0.72 : 0.86) + (q - w) * a[i] * 1.1); x.restore(); y += a[i]; }); }
      x.restore(); };
    g.close = function () { if (g.dead) return; g.dead = true; var x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); };
    return g;
  }

  var api = window.RMW_GLOBE = {
    ok: function () { return !(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); }, // 움직임 줄이기를 켠 기기에서는 쓰지 않음
    on: function () { return !!run; },
    start: function (o) { if (run || !api.ok()) return false; try { run = make(o.text, o.title, o.box, o.cv, null, o.tone); if (run) run.slow = o.slow; } catch (e) { console.warn('globe', e); var x = document.getElementById('rmGlobe'); if (x) x.remove(); run = null; } return !!run; },
    // 지도가 준비될 때까지 지구본은 계속 돌고, 준비되면 지구 → 나라 → 도시로 멈춤 없이 한 번에 다가감 (중간에서 기다리지 않음)
    arrive: function (o) { if (!run) return; if (!o || run.land !== undefined) { run.arrive(o); return; } run.dest = o; run.prep(o); },
    land: function (L, cb) { if (!run) { cb(); return; } if (run.land !== undefined) return; run.cb = cb; run.land = L; if (run.dest) run.arrive(run.dest); },
    FILM: 6100, LEAD: 4600, // 저장 영상: FILM까지 지구본 장면, 지도 시계는 LEAD부터 감 (1.5초 겹침). 전체 길이 = LEAD + 지도 길이
    film: function (o) { // o: { V, to: {lat, lon, runs}, land: {A, V, tone}, title } → 준비되면 { draw(c, 초), close() }, 안 되면 null
      if (!api.ok()) return Promise.resolve(null); var g; try { g = make('', o.title, null, null, o); } catch (e) { console.warn('globe film', e); } if (!g) return Promise.resolve(null);
      return Promise.race([Promise.all([g.got, g.got2]).then(function () { return true; }), new Promise(function (r) { setTimeout(r, 12000, false); })]).then(function (ok) { if (ok && g.B.world) return g; g.close(); return null; });
    },
    close: function () { if (run) { run.cb = null; run.finish(0.3); } },
    warm: function () { if (api.ok()) world().catch(function () {}); }
  };
})();
