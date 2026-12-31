/* RANGE 3D 시안 (2026-12-31, 제이에스 요청): 다녀온 산들을 하나로 이어진 산맥으로 만들고, 카메라가 그 사이를 앞으로 날아가는 동안 산이 선으로 솟아남
   var R = RM_R3(canvas, 산 목록, { ratio }); R.draw(초, { tone, style, w, h }) → { k: 지금까지 솟은 산 수, labels: [...], hero: 0~1 }
   산: { name, ele, d, grid: Float32Array((n+1)²) 0~1 높이(남→북, 서→동), n, tr: [[[x,y],…]] 코스(산 중심 0, 가장자리 1) }
   선 방식: contour(등고선) · section(단면) · engrave(동판화) · ridge(능선 드로잉) */
(function () {
  'use strict';
  function cl(x, a, b) { a = a == null ? 0 : a; b = b == null ? 1 : b; return Math.min(b, Math.max(a, x)); }
  function mix(a, b, k) { return a + (b - a) * k; }
  function sm(x) { x = cl(x); return x * x * (3 - 2 * x); }
  function io(x) { x = cl(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
  function rnd(n) { var x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  function vn(x, y) { var i = Math.floor(x), j = Math.floor(y), u = sm(x - i), v = sm(y - j); function h(a, b) { return rnd(a * 1.37 + b * 57.31); } return mix(mix(h(i, j), h(i + 1, j), u), mix(h(i, j + 1), h(i + 1, j + 1), u), v); }
  function fbm(x, y) { return vn(x, y) * 0.55 + vn(x * 2.1 + 7, y * 2.1) * 0.28 + vn(x * 4.3, y * 4.3 + 3) * 0.17; }
  var BG = { black: [0, 0, 0], gray: [0.239, 0.239, 0.239], white: [1, 1, 1] }, FG = { black: [1, 1, 1], gray: [1, 1, 1], white: [0.067, 0.067, 0.067] }, OR = [0.988, 0.298, 0.008];
  var VS = `#version 300 es
precision highp float;layout(location=0)in vec3 a;layout(location=1)in vec2 b;uniform mat4 M;uniform vec3 E;uniform float F;out vec3 P;out vec2 G;out float D;
float ez(float x){x=clamp(x,0.,1.);return 1.-pow(1.-x,3.);}
void main(){float g=ez((F-a.y)/1.7);vec3 p=vec3(a.x,a.z*g,a.y);P=p;G=b*g;D=distance(p,E);gl_Position=M*vec4(p,1.);}`;
  var FS = `#version 300 es
precision highp float;in vec3 P;in vec2 G;in float D;uniform vec3 E,bg,fg;uniform float px,sty,F,far;out vec4 o;
float ln(float v,float f,float w){float d=abs(fract(v+.5)-.5)/f;return clamp(w*.5+.5-d,0.,1.);}
// 화면에서 늘 비슷한 간격이 되도록 거리마다 선을 솎아냄 (sp: 화면 간격 px)
float lod(float v,float w,float sp){float f=max(fwidth(v),1e-6),l=max(log2(f*sp),0.),i=floor(l),k=exp2(i);float a=ln(v/k,f/k,w),b=ln(v/(k*2.),f/(k*2.),w);return mix(a,b,smoothstep(.25,.95,l-i));}
void main(){vec3 N=normalize(vec3(-G.x,1.,-G.y)),V=normalize(E-P);float nv=dot(N,V),L=dot(N,normalize(vec3(-.80,.42,-.22)));
 float slope=length(G.xy),flat0=smoothstep(.02,.16,slope),a=0.,hh=smoothstep(.0,.5,P.y);
 float rim=(1.-smoothstep(0.,1.,abs(nv)/(fwidth(nv)*1.6+.015)))*smoothstep(.05,.25,slope);
 float shade=smoothstep(-.35,.95,L);
 if(sty<.5){float v=P.y/.011;a=max(lod(v,1.05*px,7.*px)*mix(.42,.8,shade),lod(v/8.,1.9*px,22.*px))*flat0;a=max(a,rim*.8);}
 else if(sty<1.5){float v=P.z/.012;a=lod(v,1.25*px,6.5*px)*mix(.30,1.,max(hh,shade*flat0*.8));a=max(a,rim*.75);}
 else if(sty<2.5){float v=P.y/.0065;float w=mix(-.6,2.35,pow(shade,1.25))*px;a=lod(v,w,4.*px)*flat0;
  float c=P.x*.8+P.z*.6;a=max(a,lod(c/.008,.75*px,5.*px)*(1.-smoothstep(.10,.40,shade))*flat0*.42);a=max(a,rim*.9);}
 else{a=lod(P.y/.011,.85*px,11.*px)*mix(.10,.55,pow(1.-shade,1.5))*flat0;a=max(a,rim);}
 float fog=exp(-pow(D/far,2.2))*(1.-smoothstep(2.3,3.1,abs(P.x)))*smoothstep(.12,.5,D);
 float body=sty>1.5&&sty<2.5?.05:.028;vec3 base=mix(bg,fg,body*shade*fog*flat0);
 // 막 솟아나는 앞머리는 오렌지 빛이 살짝 돎
 float edge=smoothstep(1.5,0.,F-P.z)*smoothstep(-.1,.1,F-P.z)*.0;
 o=vec4(mix(base,mix(fg,vec3(.988,.298,.008),edge),clamp(a*fog,0.,1.)),1.);}`;
  var VR = `#version 300 es
precision highp float;layout(location=0)in vec2 q;layout(location=1)in vec4 a;layout(location=2)in vec4 b;uniform mat4 M;uniform float F,asp,w;out float S,Z,U,W;
float ez(float x){x=clamp(x,0.,1.);return 1.-pow(1.-x,3.);}
void main(){vec3 A=vec3(a.x,a.y*ez((F-a.z)/1.7)+.004,a.z),B=vec3(b.x,b.y*ez((F-b.z)/1.7)+.004,b.z);vec4 p=M*vec4(A,1.),r=M*vec4(B,1.);vec2 d=(r.xy/max(r.w,.01)-p.xy/max(p.w,.01))*vec2(asp,1.);d=length(d)>1e-6?normalize(d):vec2(1,0);vec2 n=vec2(-d.y,d.x);
 vec4 c=mix(p,r,q.x);float near=clamp(2.2/c.w,.45,1.35);c.xy+=(n*q.y+d*(q.x*2.-1.))*w*mix(a.w,b.w,q.x)*near*vec2(1./asp,1.)*c.w;c.z-=.0016*c.w;W=c.w;U=q.y;S=mix(a.w,b.w,q.x);Z=mix(a.z,b.z,q.x);gl_Position=(p.w<.05||r.w<.05)?vec4(2.,2.,2.,1.):c;}`;
  var FR = `#version 300 es
precision highp float;in float S,Z,U,W;uniform float F,al,far;uniform vec3 col;out vec4 o;void main(){float on=clamp((F-Z-.7)/1.4,0.,1.)*mix(1.,exp(-pow(W/max(far,.1),2.2)),step(.1,far));if(on<=0.)discard;float e=1.-smoothstep(.55,1.,abs(U));float a=al*e*on;o=vec4(col*a,a);}`;
  function prog(gl, v, f) { var p = gl.createProgram();[[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].forEach(function (q) { var s = gl.createShader(q[0]); gl.shaderSource(s, q[1]); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); }); gl.linkProgram(p); p.u = {}; var n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (var i = 0; i < n; i++) { var k = gl.getActiveUniform(p, i).name; p.u[k] = gl.getUniformLocation(p, k); } return p; }

  window.RM_R3 = function (cv, list, opt) {
    opt = opt || {}; var gl = cv.getContext('webgl2', { antialias: true, alpha: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' }); if (!gl) return null;
    /* ---- 산 배치: 날짜순으로 길 양쪽에 번갈아, 가장 높은 산은 길 끝 정면에 ---- */
    var hero = list.reduce(function (a, b) { return b.ele > a.ele ? b : a; }), G = list.filter(function (g) { return g !== hero; }).sort(function (a, b) { return a.d < b.d ? -1 : 1; }), N = G.length, DZ = 0.80, z = 1.5;
    G.forEach(function (g, i) { var r = g.ele <= 500 ? 0 : g.ele < 1000 ? 1 : 2; g.s = [0.80, 1.0, 1.25][r]; g.amp = [0.42, 0.70, 1.05][r] * mix(0.94, 1.08, rnd(i + 5)); g.x = (i % 2 ? 1 : -1) * (0.70 + 0.16 * rnd(i + 2) + (r === 2 ? 0.10 : 0) + (i > N - 3 ? 0.06 : 0)); if (r === 2) z += 0.3; g.z = z; z += DZ; });
    hero.s = 1.9; hero.amp = 1.62; hero.z = z + 1.75; (function () { var n = hero.n, b = -1, bx = 0; for (var k = 0; k < hero.grid.length; k++) { var u = (k % (n + 1)) / n * 2 - 1, v = Math.floor(k / (n + 1)) / n * 2 - 1; if (Math.hypot(u, v) < 0.4 && hero.grid[k] > b) { b = hero.grid[k]; bx = u; } } hero.x = -bx * hero.s + 0.0; })(); G.push(hero);
    var Z0 = -1.4, Z1 = hero.z + 1.9, XW = 3.1, C = opt.lite ? 0.022 : 0.0165, nx = Math.round(XW * 2 / C), nz = Math.round((Z1 - Z0) / C), W = nx + 1, H = new Float32Array(W * (nz + 1));
    function path(z) { return 0.13 * Math.sin(z * 1.55 + 0.6) * (1 - sm((z - hero.z + 4) / 2)); }
    function samp(g, u, v) { var n = g.n, a = cl((u / 1.04 + 1) / 2 * n, 0, n - 0.001), b = cl((v / 1.04 + 1) / 2 * n, 0, n - 0.001), i = Math.floor(a), j = Math.floor(b), k = j * (n + 1) + i; a -= i; b -= j; return mix(mix(g.grid[k], g.grid[k + 1], a), mix(g.grid[k + n + 1], g.grid[k + n + 2], a), b); }
    for (var j = 0; j <= nz; j++) for (var i = 0; i <= nx; i++) { var x = -XW + i * C, zz = Z0 + j * C, ax = Math.abs(x); H[j * W + i] = 0.012 + 0.085 * Math.pow(fbm(x * 1.5 + 11, zz * 1.5), 1.6) * sm((ax - 0.05) / 0.9) + 0.95 * Math.pow(1 - Math.abs(fbm(x * 0.8 + 3, zz * 0.8 + 9) * 2 - 1), 2) * (0.55 + 0.45 * fbm(x * 3, zz * 3 + 4)) * sm((ax - 1.35) / 1.1); }
    G.forEach(function (g) {
      var i0 = Math.max(0, Math.floor((g.x - g.s + XW) / C)), i1 = Math.min(nx, Math.ceil((g.x + g.s + XW) / C)), j0 = Math.max(0, Math.floor((g.z - g.s - Z0) / C)), j1 = Math.min(nz, Math.ceil((g.z + g.s - Z0) / C));
      for (var j = j0; j <= j1; j++) for (var i = i0; i <= i1; i++) { var x = -XW + i * C, zz = Z0 + j * C, u = (x - g.x) / g.s, v = (zz - g.z) / g.s, r = Math.hypot(u, v); if (r >= 1) continue; var h = samp(g, u, v) * (1 - sm((r - 0.46) / 0.54)) * g.amp; if (g !== hero) h *= mix(0.04, 1, sm((Math.abs(x - path(zz)) - 0.07) / 0.42)); var k = j * W + i, o = H[k]; H[k] = Math.pow(o * o * o + h * h * h, 1 / 3); }
    });
    function hAt(x, z) { var a = cl((x + XW) / C, 0, nx - 0.001), b = cl((z - Z0) / C, 0, nz - 0.001), i = Math.floor(a), j = Math.floor(b), k = j * W + i; a -= i; b -= j; return mix(mix(H[k], H[k + 1], a), mix(H[k + W], H[k + W + 1], a), b); }
    G.forEach(function (g) { var b = 0, R = 0.34; for (var u = -R; u <= R; u += 0.03) for (var v = -R; v <= R; v += 0.03) { var h = hAt(g.x + u * g.s, g.z + v * g.s); if (h > b) { b = h; g.top = [g.x + u * g.s, h, g.z + v * g.s]; } } });
    /* ---- 꼭짓점: 위치 · 기울기 · 능선 정도(두 굵기의 볼록함) ---- */
    var ST = 5, A = new Float32Array(W * (nz + 1) * ST), B = new Float32Array(H.length), tmp = new Float32Array(H.length); // B: 살짝 뭉갠 높이(산마루 선이 잔주름마다 생기지 않게)
    B.set(H); for (var ps = 0; ps < 3; ps++) { for (j = 0; j <= nz; j++) for (i = 0; i <= nx; i++) { var k = j * W + i; tmp[k] = (B[k - (i > 0 ? 1 : 0)] + 2 * B[k] + B[k + (i < nx ? 1 : 0)]) / 4; } for (j = 0; j <= nz; j++) for (i = 0; i <= nx; i++) { k = j * W + i; B[k] = (tmp[k - (j > 0 ? W : 0)] + 2 * tmp[k] + tmp[k + (j < nz ? W : 0)]) / 4; } }
    for (j = 0; j <= nz; j++) for (i = 0; i <= nx; i++) { var k = j * W + i, q = k * ST, l = Math.max(i - 1, 0), r = Math.min(i + 1, nx), d = Math.max(j - 1, 0), up = Math.min(j + 1, nz); A[q] = -XW + i * C; A[q + 1] = Z0 + j * C; A[q + 2] = H[k]; A[q + 3] = (H[j * W + r] - H[j * W + l]) / ((r - l) * C); A[q + 4] = (H[up * W + i] - H[d * W + i]) / ((up - d) * C); }
    /* 능선·골 선: 물길 찾기와 같은 방법(뒤집으면 능선). 칸마다 가장 가파른 이웃으로 흘려 모인 양이 많은 길만 남기고, 부드럽게 이어서 펜 선으로 */
    function flow(sg, thr, wmin, wmax) {
      var n = H.length, ord = new Uint32Array(n), to = new Int32Array(n), ac = new Float32Array(n), up = new Int32Array(n).fill(-1), out = [], i, j, k; for (k = 0; k < n; k++) { ord[k] = k; ac[k] = 1; }
      ord.sort(function (a, b) { return sg * (B[b] - B[a]); });
      for (j = 0; j <= nz; j++) for (i = 0; i <= nx; i++) { k = j * W + i; var bs = 1e-7, bt = -1; for (var dj = -1; dj <= 1; dj++) for (var di = -1; di <= 1; di++) { if (!di && !dj) continue; var a = i + di, b = j + dj; if (a < 0 || b < 0 || a > nx || b > nz) continue; var q = sg * (B[k] - B[b * W + a]) / Math.hypot(di, dj); if (q > bs) { bs = q; bt = b * W + a; } } to[k] = bt; }
      for (var m = 0; m < n; m++) { k = ord[m]; if (to[k] >= 0) ac[to[k]] += ac[k]; }
      var big = new Float32Array(n); for (k = 0; k < n; k++) if (ac[k] >= thr && to[k] >= 0 && ac[k] > big[to[k]]) { big[to[k]] = ac[k]; up[to[k]] = k; } // 가장 큰 줄기가 이어지고 나머지는 갈래
      for (k = 0; k < n; k++) { if (ac[k] < thr || up[k] >= 0) continue; var c = [], u = k; while (u >= 0) { c.push([-XW + (u % W) * C, Z0 + Math.floor(u / W) * C, ac[u]]); if (to[u] < 0 || (up[to[u]] !== u)) { if (to[u] >= 0) { u = to[u]; c.push([-XW + (u % W) * C, Z0 + Math.floor(u / W) * C, ac[c.length > 1 ? k : u]]); } break; } u = to[u]; }
        if (c.length < 7) continue; for (var s = 0; s < 5; s++) { var o = c.map(function (q) { return q.slice(); }); for (var e = 1; e < c.length - 1; e++) { o[e][0] = (c[e - 1][0] + 2 * c[e][0] + c[e + 1][0]) / 4; o[e][1] = (c[e - 1][1] + 2 * c[e][1] + c[e + 1][1]) / 4; } c = o; }
        var pv = null; c.forEach(function (q, e) { var y = hAt(q[0], q[1]), w = mix(wmin, wmax, cl(Math.log(q[2] / thr) / 3.2)) * Math.min(1, (e + 1) / 7) * sm((y - 0.03) / 0.12); if (pv && (w > 0.02 || pv[3] > 0.02)) out.push(pv[0], pv[1], pv[2], pv[3], q[0], y, q[1], w); pv = [q[0], y, q[1], w]; }); }
      return out;
    }
    var RL = new Float32Array(flow(-1, 34, 0.5, 1.7).concat(flow(1, 60, 0.28, 0.7)));
    var vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, A, gl.STATIC_DRAW); A = null;
    var IX = new Uint32Array(nx * nz * 6), p = 0; for (j = 0; j < nz; j++) for (i = 0; i < nx; i++) { var a = j * W + i, b = a + 1, c = a + W, e = c + 1; IX[p++] = a; IX[p++] = c; IX[p++] = b; IX[p++] = b; IX[p++] = c; IX[p++] = e; }
    var va = gl.createVertexArray(); gl.bindVertexArray(va); [[3, 0], [2, 12]].forEach(function (q, l) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, q[0], gl.FLOAT, false, ST * 4, q[1]); }); var ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, IX, gl.STATIC_DRAW); IX = null; gl.bindVertexArray(null);
    var T = []; G.forEach(function (g) { (g.tr || []).forEach(function (L) { var pv = null; L.forEach(function (q) { if (Math.hypot(q[0], q[1]) > 0.8) { pv = null; return; } var x = g.x + q[0] * g.s, z = g.z + q[1] * g.s; if (pv) { var m = Math.max(1, Math.ceil(Math.hypot(x - pv[0], z - pv[1]) / 0.02)); for (var k = 0; k < m; k++) { var ax = mix(pv[0], x, k / m), az = mix(pv[1], z, k / m), bx = mix(pv[0], x, (k + 1) / m), bz = mix(pv[1], z, (k + 1) / m); T.push(ax, hAt(ax, az), az, 1, bx, hAt(bx, bz), bz, 1); } } pv = [x, z]; }); }); });
    function rib(arr) { var v = gl.createVertexArray(); gl.bindVertexArray(v); var qb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, qb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, -1, 1, -1, 0, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); var tb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, tb); gl.bufferData(gl.ARRAY_BUFFER, arr, gl.STATIC_DRAW); [1, 2].forEach(function (l) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 4, gl.FLOAT, false, 32, (l - 1) * 16); gl.vertexAttribDivisor(l, 1); }); gl.bindVertexArray(null); return v; }
    var rv = rib(new Float32Array(T)), rgv = rib(RL);
    var P1 = prog(gl, VS, FS), P2 = prog(gl, VR, FR), STY = ['contour', 'section', 'engrave', 'ridge'], TR = Math.min(12, 4.6 + N * 0.66), TOTAL = TR + 3.6, zs = -1.15, ze = hero.z - 3.35;
    function mul(a, b) { var o = new Float32Array(16); for (var i = 0; i < 4; i++) for (var j = 0; j < 4; j++) { var s = 0; for (var k = 0; k < 4; k++) s += a[k * 4 + j] * b[i * 4 + k]; o[i * 4 + j] = s; } return o; }
    function cam(t) { // 천천히 출발해서 일정하게 날다가, 마지막 산 앞에서 부드럽게 멈추며 떠오름
      var u = cl(t / TR), k = (function (x) { var a = 0.12, b = 0.30, v = 1 / (1 - a / 2 - b / 2); return x < a ? v * x * x / (2 * a) : x > 1 - b ? 1 - v * (1 - x) * (1 - x) / (2 * b) : v * (x - a / 2); })(u), z = mix(zs, ze, k), end = sm((u - 0.72) / 0.28), late = Math.max(0, t - TR);
      z += 0.10 * (1 - Math.exp(-late * 0.8)); var x = path(z) * 1.1, y = mix(0.50 + 0.07 * Math.sin(z * 0.9), 0.92, end), fw = 2.1, tx = mix(path(z + fw) * 1.2, hero.top[0] * 0.8, end), ty = mix(0.30, 0.66, end); y = Math.max(y, hAt(x, z) + 0.12);
      return { e: [x, y, z], l: [tx, ty, z + fw], roll: (path(z + 0.8) - path(z)) * 0.5 * (1 - end), end: end };
    }
    function draw(t, o) {
      var w = o.w, h = o.h, q = cam(t), F = q.e[2] + mix(3.3, 7, q.end) - 2.6 * (1 - sm(t / 1.6)), e = q.e, asp = w / h, tall = h / w > 1.5; if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
      var f = [q.l[0] - e[0], q.l[1] - e[1], q.l[2] - e[2]], fl = Math.hypot(f[0], f[1], f[2]); f = f.map(function (v) { return v / fl; }); var rx = f[2], rz = -f[0], rl = Math.hypot(rx, rz); rx /= rl; rz /= rl; var r = [rx, 0, rz], u = [f[1] * r[2] - 0, f[2] * r[0] - f[0] * r[2], -f[1] * r[0]]; var cr = Math.cos(q.roll), sr = Math.sin(q.roll), r2 = r.map(function (v, i) { return v * cr + u[i] * sr; }), u2 = u.map(function (v, i) { return v * cr - r[i] * sr; });
      function dt(a) { return a[0] * e[0] + a[1] * e[1] + a[2] * e[2]; }
      var VM = new Float32Array([r2[0], u2[0], -f[0], 0, r2[1], u2[1], -f[1], 0, r2[2], u2[2], -f[2], 0, -dt(r2), -dt(u2), dt(f), 1]), nn = 0.05, ff = 14, hx = mix(0.60, 0.56, q.end), sy = o.cy == null ? 0.17 : o.cy, PM = new Float32Array([1 / hx, 0, 0, 0, 0, asp / hx, 0, 0, 0, -sy, -(ff + nn) / (ff - nn), -1, 0, 0, -2 * ff * nn / (ff - nn), 0]), M = mul(PM, VM);
      var bg = BG[o.tone] || BG.black, fg = FG[o.tone] || FG.black; gl.viewport(0, 0, w, h); gl.clearColor(bg[0], bg[1], bg[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
      gl.useProgram(P1); gl.uniformMatrix4fv(P1.u.M, false, M); gl.uniform3fv(P1.u.E, e); gl.uniform1f(P1.u.F, F); gl.uniform3fv(P1.u.bg, bg); gl.uniform3fv(P1.u.fg, fg); gl.uniform1f(P1.u.px, w / 720); gl.uniform1f(P1.u.sty, Math.max(0, STY.indexOf(o.style))); gl.uniform1f(P1.u.far, mix(5.6, 6.6, q.end));
      gl.bindVertexArray(va); var j0 = cl(Math.floor((e[2] - 0.3 - Z0) / C), 0, nz), j1 = cl(Math.ceil((e[2] + 9 - Z0) / C), 0, nz); gl.drawElements(gl.TRIANGLES, (j1 - j0) * nx * 6, gl.UNSIGNED_INT, j0 * nx * 24);
      if (o.style === 'ridge' && RL.length) { gl.useProgram(P2); gl.uniformMatrix4fv(P2.u.M, false, M); gl.uniform1f(P2.u.F, F + 0.5); gl.uniform1f(P2.u.asp, asp); gl.uniform1f(P2.u.far, mix(5.6, 6.6, q.end)); gl.uniform3fv(P2.u.col, fg); gl.uniform1f(P2.u.w, 0.0034 * asp); gl.uniform1f(P2.u.al, 0.95); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.bindVertexArray(rgv); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, RL.length / 8); gl.depthMask(true); gl.disable(gl.BLEND); }
      if (T.length) { gl.useProgram(P2); gl.uniform1f(P2.u.far, 0); gl.uniformMatrix4fv(P2.u.M, false, M); gl.uniform1f(P2.u.F, F); gl.uniform1f(P2.u.asp, asp); gl.uniform3fv(P2.u.col, OR); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.bindVertexArray(rv); (o.tone === 'white' ? [[0.0034, 1]] : [[0.012, 0.15], [0.0032, 1]]).forEach(function (s) { gl.uniform1f(P2.u.w, s[0] / Math.max(asp, 0.0001) * 0.75 * asp); gl.uniform1f(P2.u.al, s[1]); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, T.length / 8); }); gl.depthMask(true); gl.disable(gl.BLEND); }
      gl.bindVertexArray(null);
      function grow(z) { return 1 - Math.pow(1 - cl((F - z) / 1.7), 3); }
      var k = 0, labels = []; G.forEach(function (g, gi) {
        var g1 = grow(g.top[2]); if (g1 > 0.6) k++; if (g === hero) return; var p = [g.top[0], g.top[1] * g1, g.top[2]], d = g.top[2] - e[2], a = cl((g1 - 0.5) / 0.25) * cl((d - 0.6) / 0.35) * cl((5 - d) / 0.6); if (a <= 0) return;
        var X = M[0] * p[0] + M[4] * p[1] + M[8] * p[2] + M[12], Y = M[1] * p[0] + M[5] * p[1] + M[9] * p[2] + M[13], Wc = M[3] * p[0] + M[7] * p[1] + M[11] * p[2] + M[15]; for (var s = 1; s < 26; s++) { var m = s / 26 * 0.97, qx = mix(e[0], p[0], m), qz = mix(e[2], p[2], m); if (hAt(qx, qz) * grow(qz) > mix(e[1], p[1] + 0.03, m)) { a = 0; break; } }
        g.la = g.la == null ? a : g.la + (a - g.la) * 0.25; if (a > 0) labels.push({ g: g, x: (X / Wc * 0.5 + 0.5), y: (0.5 - Y / Wc * 0.5), a: a, d: d });
      });
      return { k: k, labels: labels, hero: cl((t - TR + 0.7) / 0.7), F: F };
    }
    G.forEach(function (g) { for (var t = 0; t < TOTAL; t += 0.04) { var q = cam(t), F = q.e[2] + mix(3.3, 7, q.end) - 2.6 * (1 - sm(t / 1.6)); if ((F - g.top[2]) / 1.7 > 0.3) break; } g.t = t; });
    return { draw: draw, free: function () { var e = gl.getExtension('WEBGL_lose_context'); if (e) e.loseContext(); }, T: TOTAL, TR: TR, hero: hero, G: G, n: N + 1, tris: nx * nz * 2 };
  };
})();
