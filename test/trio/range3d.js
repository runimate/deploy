/* RANGE 3D 시안 (2026-12-31, 제이에스 요청): 다녀온 산들을 하나로 이어진 산맥으로 만들고, 카메라가 그 사이를 앞으로 날아가는 동안 산이 선으로 솟아남
   var R = RM_R3(canvas, 산 목록, { ratio }); R.draw(초, { tone, style, w, h }) → { k: 지금까지 솟은 산 수, labels: [...], hero: 0~1 }
   산: { name, ele, d, Rm: 산 반지름(m), E: 받은 지형의 폭(반지름의 몇 배), grid: Float32Array((n+1)²) 기준 높이 위로 몇 m(남→북, 서→동), n, tr: [[[x,y],…]] 코스(산 중심 0, 반지름 1) }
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
precision highp float;layout(location=0)in vec3 a;layout(location=1)in vec2 b;layout(location=2)in float tp;uniform mat4 M;uniform vec3 E;uniform float F,HS;out vec3 P;out vec2 G;out float R;out float D;
float ez(float x){x=clamp(x,0.,1.);return 1.-pow(1.-x,3.);}
void main(){float g=ez((F-a.y)/1.7);vec3 p=vec3(a.x,a.z*g,a.y);P=p;G=b*g;R=tp;p.y*=HS;D=distance(p,E);gl_Position=M*vec4(p,1.);}`;
  var FS = `#version 300 es
precision highp float;in vec3 P;in vec2 G;in float D,R;uniform vec3 E,bg,fg;uniform float px,sty,F,far,zend,pull,wide,inv,HS,MX;out vec4 o;
float ln(float v,float f,float w){float d=abs(fract(v+.5)-.5)/f;return clamp(w*.5+.5-d,0.,1.);}
// 화면에서 늘 비슷한 간격이 되도록 거리마다 선을 솎아냄 (sp: 화면 간격 px)
float lod(float v,float w,float sp){float f=max(fwidth(v),1e-6),l=max(log2(f*sp),0.),i=floor(l),k=exp2(i);float a=ln(v/k,f/k,w),b=ln(v/(k*2.),f/(k*2.),w);return mix(a,b,smoothstep(.25,.95,l-i));}
float hs(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*41.7);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}
void main(){vec3 N=normalize(vec3(-G.x*HS,1.,-G.y*HS)),V=normalize(E-vec3(P.x,P.y*HS,P.z));float nv=dot(N,V),L=dot(normalize(vec3(-G.x,1.,-G.y)),normalize(vec3(-.80,.42,-.22)));
 float slope=length(G.xy),flat0=smoothstep(.02,.16,slope),a=0.,hh=smoothstep(.0,.5,P.y);
 float rim=(1.-smoothstep(0.,1.,abs(nv)/(fwidth(nv)*1.6+.015)))*smoothstep(.05,.25,slope);
 float shade=smoothstep(-.35,.95,L);
 if(sty<.5){float v=P.y/.011;a=max(lod(v,1.05*px,7.*px)*mix(.42,.8,shade),lod(v/8.,1.9*px,22.*px))*flat0;a=max(a,rim*.8);}
 else if(sty<1.5){float v=P.z/.012;a=lod(v,1.25*px,6.5*px)*mix(.30,1.,max(hh,shade*flat0*.8));a=max(a,rim*.75);}
 else if(sty<2.5){float v=P.y/.0065;float w=mix(-.6,2.35,pow(shade,1.25))*px;a=lod(v,w,4.*px)*flat0;
  float c=P.x*.8+P.z*.6;a=max(a,lod(c/.008,.75*px,5.*px)*(1.-smoothstep(.10,.40,shade))*flat0*.42);a=max(a,rim*.9);if(MX<1.){float v2=P.y/.014,a2=max(lod(v2,1.*px,8.*px)*.55,lod(v2/5.,1.7*px,22.*px))*flat0;a=mix(a2,a,MX);}}
 else if(sty<3.5){a=lod(P.y/.011,.85*px,11.*px)*mix(.10,.55,pow(1.-shade,1.5))*flat0;a=max(a,rim);}
 float mist=1.;
 float fog=exp(-pow(D/far,2.2))*(1.-smoothstep(mix(2.3,1.45,pull)+wide,mix(3.2,2.45,pull)+wide,abs(P.x)))*(1.-smoothstep(zend-1.1,zend-.1,P.z))*smoothstep(-1.4,-.5,P.z)*smoothstep(.12,.5,D);
 if(sty>3.5){ // 수묵: 산마루는 짙고 산자락은 안개로 풀림. 번짐과 붓결은 노이즈로
  float n=vn(P.xz*3.1)*.5+vn(P.xz*8.3+4.)*.3+vn(P.xz*21.)*.2,c=P.x*.83+P.z*.56;
  float rg=smoothstep(-.045,.085,R+(n-.5)*.035),up=smoothstep(.0,.16+.10*n,P.y),dark=1.-shade; // rg: 산마루 쪽
  float st=vn(vec2(c*64.,P.y*9.+n*2.)),st2=vn(vec2((P.x*.5-P.z*.86)*38.,P.y*13.));
  float cun=smoothstep(.50,.84,st*.65+st2*.35)*smoothstep(.14,.5,slope); // 준법: 비탈을 타고 내리는 붓결
  float edge=(1.-smoothstep(0.,.34,abs(nv)))*smoothstep(.06,.3,slope);
  float t=(.05+.40*rg*rg*(.55+.8*n)+.34*dark*(.4+.7*n)+.30*edge+.30*cun*(.35+dark))*mix(.22,1.,rg);
  float s3=t*5.,q=(floor(s3)+smoothstep(.25,.75,fract(s3)+(n-.5)*.7))/5.; // 농담이 층지게
  t=mix(t,q,.5)*mix(.35,1.,up)*1.12; float g=vn(gl_FragCoord.xy/px*.55)*.5+vn(gl_FragCoord.xy/px*1.7)*.5; t*=.88+.26*g; // 종이 결
  float air=mix(.30,1.,exp(-pow(D/far,1.5)*1.6));
  o=vec4(mix(bg,fg,clamp(t*air*fog*(inv>.5?.95:1.12),0.,.92)),1.);return;}
 float body=sty>1.5&&sty<2.5?.05:.028;vec3 base=mix(bg,fg,body*shade*fog*flat0);
 o=vec4(mix(base,fg,clamp(a*fog,0.,1.)),1.);}`;
  var VR = `#version 300 es
precision highp float;layout(location=0)in vec2 q;layout(location=1)in vec4 a;layout(location=2)in vec4 b;uniform mat4 M;uniform vec3 E;uniform float F,FH,asp,w,cap,HS;out float S,Z,U,W,X;
float ez(float x){x=clamp(x,0.,1.);return 1.-pow(1.-x,3.);}
void main(){vec3 A=vec3(a.x,a.y*HS*ez((FH-a.z)/1.7)+.007,a.z),B=vec3(b.x,b.y*HS*ez((FH-b.z)/1.7)+.007,b.z);A+=(E-A)*.013;B+=(E-B)*.013;vec4 p=M*vec4(A,1.),r=M*vec4(B,1.);vec2 d=(r.xy/max(r.w,.01)-p.xy/max(p.w,.01))*vec2(asp,1.);d=length(d)>1e-6?normalize(d):vec2(1,0);vec2 n=vec2(-d.y,d.x);
 vec4 c=mix(p,r,q.x);float near=clamp(2.2/c.w,.34,1.35);c.xy+=(n*q.y+d*(q.x*2.-1.)*cap)*w*mix(a.w,b.w,q.x)*near*vec2(1./asp,1.)*c.w;W=c.w;X=mix(a.x,b.x,q.x);U=q.y;S=mix(a.w,b.w,q.x);Z=mix(a.z,b.z,q.x);gl_Position=(p.w<.05||r.w<.05)?vec4(2.,2.,2.,1.):c;}`;
  var FR = `#version 300 es
precision highp float;in float S,Z,U,W,X;uniform float F,al,far,pull,wide,ink;uniform vec3 col;out vec4 o;float hk(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*41.7);}float vk(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hk(i),hk(i+vec2(1,0)),f.x),mix(hk(i+vec2(0,1)),hk(i+vec2(1,1)),f.x),f.y);}void main(){float on=clamp((F-Z-.7)/1.4,0.,1.)*mix(1.,exp(-pow(W/max(far,.1),2.2)),step(.1,far))*mix(1.,1.-smoothstep(1.45+wide,2.45+wide,abs(X)),pull);if(on<=0.)discard;float e=1.-smoothstep(.55,1.,abs(U)),dry=1.;if(ink>.5){vec2 v=vec2(U*3.2,(X+Z)*26.);float n=vk(v)*.6+vk(v*vec2(2.3,3.1))*.4;e=1.-smoothstep(.35+.5*n,.62+.5*n,abs(U));dry=mix(.55,1.,smoothstep(.22,.55,n+S*.16));dry*=mix(.55,1.,clamp(S*.6,0.,1.))*exp(-pow(W/max(far,.1),1.35)*.8);}float a=al*e*on*dry;o=vec4(col*a,a);}`;
  function prog(gl, v, f) { var p = gl.createProgram();[[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].forEach(function (q) { var s = gl.createShader(q[0]); gl.shaderSource(s, q[1]); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); }); gl.linkProgram(p); p.u = p.u || {}; var n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (var i = 0; i < n; i++) { var k = gl.getActiveUniform(p, i).name; p.u[k] = gl.getUniformLocation(p, k); } return p; }

  /* 실제 산세 (제이에스 요청 12-31): 산마다 가로·세로를 같은 배율로 줄이고, 높이는 모든 산에 똑같이 EX배만 키움. 산자락과 바깥 언덕도 모두 그 산 둘레의 실제 지형이고, 산과 산 사이는 두 지형을 거리에 따라 섞음 */
  var EX = 1.8;
  window.RM_R3 = function (cv, list, opt) {
    opt = opt || {}; var gl = cv.getContext('webgl2', { antialias: true, alpha: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' }); if (!gl && !opt.soft) return null; var ex = opt.ex || EX;
    /* ---- 산 배치: 날짜순으로 길 양쪽에 번갈아, 가장 높은 산은 길 끝 정면에 ---- */
    var hero = list.reduce(function (a, b) { return b.ele > a.ele ? b : a; }), G = list.filter(function (g) { return g !== hero; }).sort(function (a, b) { return a.d < b.d ? -1 : 1; }), N = G.length, tight = Math.min(1, 15 / Math.max(1, N + 1)), z = 1.3;
    list.forEach(function (g) { g.s = g === hero ? 2.1 : 0.86 * Math.pow(g.Rm / 1000, 0.36) * Math.max(0.8, tight); g.k = g.s / g.Rm * ex; });
    var deep = N > 15; G.forEach(function (g, i) { if (i) z += (G[i - 1].s + g.s) * (deep ? 0.34 * Math.max(0.42, Math.sqrt(tight) * 0.72) : 0.34); var lane = deep && i % 4 > 1; g.x = (i % 2 ? 1 : -1) * (0.36 + 0.42 * g.s + 0.10 * rnd(i + 2) + (lane ? 0.86 : 0)); g.z = z; }); // 산이 많으면 길 양쪽에 두 겹씩
    hero.x = 0; hero.z = N ? z + G[N - 1].s * 0.5 + 1.75 : 3.2; G.push(hero);
    var Z0 = -1.4, Z1 = hero.z + 3.4, XW = deep ? 4.0 : 3.4, C = opt.lite ? 0.0205 : 0.0140, nx = Math.round(XW * 2 / C), nz = Math.round((Z1 - Z0) / C), W = nx + 1, H = new Float32Array(W * (nz + 1)), WS = new Float32Array(H.length).fill(0.0015), KK = new Float32Array(H.length * 4), RK = new Float32Array(H.length), HH = H, H2 = null, LK = [0, 0, 0, 0], LIFT = 0;
    G.forEach(function (g) {
      var mo = ((+String(g.d).slice(5, 7) + (g.at && g.at[0] < 0 ? 5 : 11)) % 12) + 1, se = mo > 8 && mo < 12 ? 1 : mo > 11 || mo < 3 ? 2 : mo < 5 ? 3 : 0; // 달린 달의 계절
      var st0 = 0, st1 = 0; for (var q0 = g.n + 3; q0 < g.grid.length - g.n - 3; q0 += 7) { st1++; if (Math.hypot(g.grid[q0 + 1] - g.grid[q0 - 1], g.grid[q0 + g.n + 1] - g.grid[q0 - g.n - 1]) / (4 * g.E * g.Rm / g.n) > 0.72) st0++; } g.rk = window.RM_REAL ? window.RM_REAL.rocky(g, st0 / Math.max(1, st1)) : 0;
      var E = g.E, rr = g.s * E, n = g.n, L = n + 1, D = g.grid, i0 = Math.max(0, Math.ceil((g.x - rr + XW) / C)), i1 = Math.min(nx, Math.floor((g.x + rr + XW) / C)), j0 = Math.max(0, Math.ceil((g.z - rr - Z0) / C)), j1 = Math.min(nz, Math.floor((g.z + rr - Z0) / C));
      for (var j = j0; j <= j1; j++) for (var i = i0; i <= i1; i++) { var u = (-XW + i * C - g.x) / g.s, v = (Z0 + j * C - g.z) / g.s, q = Math.sqrt(u * u + v * v); if (q >= E) continue; var a = (u / E + 1) / 2 * n, b = (v / E + 1) / 2 * n, p = Math.min(n - 1, a | 0), o = Math.min(n - 1, b | 0), k = o * L + p; a -= p; b -= o; var h = ((D[k] * (1 - a) + D[k + 1] * a) * (1 - b) + (D[k + L] * (1 - a) + D[k + L + 1] * a) * b) * g.k, f = 1 - q / E, w = f * f / (q * q * q * q + 0.004); k = j * W + i; H[k] += h * w; WS[k] += w; KK[k * 4] += (h / g.k + (g.base || 0)) / 1000 * w; if (se) KK[k * 4 + se] += w; RK[k] += g.rk * w; }
    });
    var i, j, k; for (k = 0; k < H.length; k++) { for (i = 0; i < 4; i++) KK[k * 4 + i] /= WS[k]; RK[k] /= WS[k]; H[k] = H[k] / WS[k] + 0.006; } WS = null; G.forEach(function (g) { g.grid = null; });
    function hAt(x, z) { var a = cl((x + XW) / C, 0, nx - 0.001), b = cl((z - Z0) / C, 0, nz - 0.001), i = Math.floor(a), j = Math.floor(b), k = j * W + i; a -= i; b -= j; return mix(mix(HH[k], HH[k + 1], a), mix(HH[k + W], HH[k + W + 1], a), b); }
    G.forEach(function (g) { var b = -1, R = Math.min(0.30, 420 / g.Rm); for (var u = -R; u <= R; u += R / 14) for (var v = -R; v <= R; v += R / 14) { var h = hAt(g.x + u * g.s, g.z + v * g.s); if (h > b) { b = h; g.top = [g.x + u * g.s, h, g.z + v * g.s]; } } });
    /* ---- 카메라 길: 땅을 깎지 않고, 산 사이의 낮은 곳(실제 골짜기)을 찾아 이어감 ---- */
    var PN = Math.round((hero.z - Z0) / 0.05), PX = [], PY = []; (function () {
      var M = 25, cost = [], from = [], j, i, k; function xo(i) { return (i / (M - 1) * 2 - 1) * 0.62; }
      for (j = 0; j <= PN; j++) { cost.push([]); from.push([]); var zz = Z0 + j * 0.05; for (i = 0; i < M; i++) { var h = Math.max(hAt(xo(i), zz), hAt(xo(i) - 0.07, zz), hAt(xo(i) + 0.07, zz)), c = h + 0.05 * Math.abs(xo(i)), b = 0, m = 1e9; if (j) for (k = 0; k < M; k++) { var d = xo(i) - xo(k), q = cost[j - 1][k] + d * d * 26; if (q < m) { m = q; b = k; } } cost[j].push(c + (j ? m : 0)); from[j].push(b); } }
      i = cost[PN].indexOf(Math.min.apply(null, cost[PN])); for (j = PN; j >= 0; j--) { PX[j] = xo(i); i = from[j][i]; }
      function soft(A, n) { while (n--) A = A.map(function (v, i) { return (A[Math.max(0, i - 1)] + 2 * v + A[Math.min(A.length - 1, i + 1)]) / 4; }); return A; } PX = soft(PX, 90);
      for (j = 0; j <= PN; j++) { var t = 0; for (k = -7; k <= 9; k++) { var J = cl(j + k, 0, PN); t = Math.max(t, hAt(PX[J], Z0 + J * 0.05)); } PY[j] = t + 0.24; } PY = soft(PY, 110);
    })();
    function along(A, z) { var a = cl((z - Z0) / 0.05, 0, PN - 0.001), i = Math.floor(a); return mix(A[i], A[i + 1], a - i); }
    function path(z) { return along(PX, z); }
    /* ---- 꼭짓점: 위치 · 기울기 ---- */
    var ST = 6, A = new Float32Array(W * (nz + 1) * ST), B = new Float32Array(H.length), tmp = new Float32Array(H.length); // B: 살짝 뭉갠 높이(산마루 선이 잔주름마다 생기지 않게)
    B.set(H); for (var ps = 0; ps < 3; ps++) { for (j = 0; j <= nz; j++) for (i = 0; i <= nx; i++) { var k = j * W + i; tmp[k] = (B[k - (i > 0 ? 1 : 0)] + 2 * B[k] + B[k + (i < nx ? 1 : 0)]) / 4; } for (j = 0; j <= nz; j++) for (i = 0; i <= nx; i++) { k = j * W + i; B[k] = (tmp[k - (j > 0 ? W : 0)] + 2 * tmp[k] + tmp[k + (j < nz ? W : 0)]) / 4; } }
    for (j = 0; j <= nz; j++) for (i = 0; i <= nx; i++) { var k = j * W + i, q = k * ST, l = Math.max(i - 1, 0), r = Math.min(i + 1, nx), d = Math.max(j - 1, 0), up = Math.min(j + 1, nz); A[q] = -XW + i * C; A[q + 1] = Z0 + j * C; A[q + 2] = H[k]; A[q + 3] = (H[j * W + r] - H[j * W + l]) / ((r - l) * C); A[q + 4] = (H[up * W + i] - H[d * W + i]) / ((up - d) * C); }
    var REL = new Float32Array(H.length); (function () { var q = Math.round(0.26 / C), n = H.length, a = new Float32Array(n), b = new Float32Array(n), i, j, k, t; // 상자 흐림 두 방향
      for (j = 0; j <= nz; j++) { t = 0; for (i = -q; i <= nx; i++) { if (i + q <= nx) t += H[j * W + i + q]; if (i - q - 1 >= 0) t -= H[j * W + i - q - 1]; if (i >= 0) a[j * W + i] = t / (Math.min(nx, i + q) - Math.max(0, i - q) + 1); } }
      for (i = 0; i <= nx; i++) { t = 0; for (j = -q; j <= nz; j++) { if (j + q <= nz) t += a[(j + q) * W + i]; if (j - q - 1 >= 0) t -= a[(j - q - 1) * W + i]; if (j >= 0) b[j * W + i] = t / (Math.min(nz, j + q) - Math.max(0, j - q) + 1); } }
      for (k = 0; k < n; k++) A[k * ST + 5] = REL[k] = H[k] - b[k]; })();
    /* 능선·골 선: 물길 찾기와 같은 방법(뒤집으면 능선). 칸마다 가장 가파른 이웃으로 흘려 모인 양이 많은 길만 남기고, 부드럽게 이어서 펜 선으로 */
    function flow(sg, thr, wmin, wmax, brush) {
      var n = H.length, ord = new Uint32Array(n), to = new Int32Array(n), ac = new Float32Array(n), up = new Int32Array(n).fill(-1), out = [], i, j, k; for (k = 0; k < n; k++) { ord[k] = k; ac[k] = 1; }
      ord.sort(function (a, b) { return sg * (B[b] - B[a]); });
      for (j = 0; j <= nz; j++) for (i = 0; i <= nx; i++) { k = j * W + i; var bs = 1e-7, bt = -1; for (var dj = -1; dj <= 1; dj++) for (var di = -1; di <= 1; di++) { if (!di && !dj) continue; var a = i + di, b = j + dj; if (a < 0 || b < 0 || a > nx || b > nz) continue; var q = sg * (B[k] - B[b * W + a]) / Math.hypot(di, dj); if (q > bs) { bs = q; bt = b * W + a; } } to[k] = bt; }
      for (var m = 0; m < n; m++) { k = ord[m]; if (to[k] >= 0) ac[to[k]] += ac[k]; }
      var big = new Float32Array(n); for (k = 0; k < n; k++) if (ac[k] >= thr && to[k] >= 0 && ac[k] > big[to[k]]) { big[to[k]] = ac[k]; up[to[k]] = k; } // 가장 큰 줄기가 이어지고 나머지는 갈래
      for (k = 0; k < n; k++) { if (ac[k] < thr || up[k] >= 0) continue; var c = [], u = k; while (u >= 0) { c.push([-XW + (u % W) * C, Z0 + Math.floor(u / W) * C, ac[u]]); if (to[u] < 0 || (up[to[u]] !== u)) { if (to[u] >= 0) { u = to[u]; c.push([-XW + (u % W) * C, Z0 + Math.floor(u / W) * C, ac[c.length > 1 ? k : u]]); } break; } u = to[u]; }
        if (c.length < 7) continue; for (var s = 0; s < 5; s++) { var o = c.map(function (q) { return q.slice(); }); for (var e = 1; e < c.length - 1; e++) { o[e][0] = (c[e - 1][0] + 2 * c[e][0] + c[e + 1][0]) / 4; o[e][1] = (c[e - 1][1] + 2 * c[e][1] + c[e + 1][1]) / 4; } c = o; }
        var pv = null; c.forEach(function (q, e) { var y = hAt(q[0], q[1]), w = mix(wmin, wmax, cl(Math.log(q[2] / thr) / 3.2)) * Math.min(1, (e + 1) / 7) * sm((y - 0.03) / 0.12) * (brush ? (0.25 + 1.25 * vn(q[0] * 5 + 3, q[1] * 5)) * Math.min(1, (c.length - e) / 9) * sm((y - 0.05) / 0.22) : 1); if (pv && (w > 0.02 || pv[3] > 0.02)) out.push(pv[0], pv[1], pv[2], pv[3], q[0], y, q[1], w); pv = [q[0], y, q[1], w]; }); }
      return out;
    }
    var U2 = Math.pow(0.0165 / C, 2), RL = new Float32Array(flow(-1, 30 * U2, 0.45, 1.6).concat(flow(1, 60 * U2, 0.26, 0.65)));
    var vb = gl && gl.createBuffer(); if (!gl) { gl = new Proxy({}, { get: function (o, k) { return k === 'getProgramParameter' ? function () { return 0; } : k === 'getShaderParameter' ? function () { return 1; } : function () { return {}; }; } }); opt.fake = true; } gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, A, gl.STATIC_DRAW); A = null;
    var IX = new Uint32Array(nx * nz * 6), p = 0; for (j = 0; j < nz; j++) for (i = 0; i < nx; i++) { var a = j * W + i, b = a + 1, c = a + W, e = c + 1; IX[p++] = a; IX[p++] = c; IX[p++] = b; IX[p++] = b; IX[p++] = c; IX[p++] = e; }
    var va = gl.createVertexArray(); gl.bindVertexArray(va); [[3, 0], [2, 12], [1, 20]].forEach(function (q, l) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, q[0], gl.FLOAT, false, ST * 4, q[1]); }); var ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, IX, gl.STATIC_DRAW); IX = null; gl.bindVertexArray(null); var RL3 = null;
    function lines() { var T = []; G.forEach(function (g) { (g.tr || []).forEach(function (L) { var pv = null; L.forEach(function (q) { if (Math.hypot(q[0], q[1]) > 1.05) { pv = null; return; } var x = g.x + q[0] * g.s, z = g.z + q[1] * g.s; if (RL3) { var wq = wp(x, z); x = wq[0]; z = wq[1]; } if (pv) { var m = Math.max(1, Math.ceil(Math.hypot(x - pv[0], z - pv[1]) / 0.02)); for (var k = 0; k < m; k++) { var ax = mix(pv[0], x, k / m), az = mix(pv[1], z, k / m), bx = mix(pv[0], x, (k + 1) / m), bz = mix(pv[1], z, (k + 1) / m); T.push(ax, hAt(ax, az), az, 1, bx, hAt(bx, bz), bz, 1); } } pv = [x, z]; }); }); }); return T; } var T = lines();
    function rib(arr) { var v = gl.createVertexArray(); gl.bindVertexArray(v); var qb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, qb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, -1, 1, -1, 0, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); var tb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, tb); gl.bufferData(gl.ARRAY_BUFFER, arr, gl.STATIC_DRAW); [1, 2].forEach(function (l) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 4, gl.FLOAT, false, 32, (l - 1) * 16); gl.vertexAttribDivisor(l, 1); }); gl.bindVertexArray(null); return v; }
    var rv = rib(new Float32Array(T)), rgv = rib(RL), IL = new Float32Array(flow(-1, 75 * U2, 0.7, 3.4, 1)), igv = rib(IL);
    var P1 = prog(gl, VS, FS), P2 = prog(gl, VR, FR), STY = ['contour', 'section', 'engrave', 'ridge', 'ink'], zs = -1.15, ze = hero.z - 3.35, TR = cl((ze - zs) / 0.68 + 1.6, 6, 22), OS = TR - 0.6, OD = 6.8, PS = OS + OD - 0.9, PD = 4.8, TOTAL = PS + PD + 2.6;
    function mul(a, b) { var o = new Float32Array(16); for (var i = 0; i < 4; i++) for (var j = 0; j < 4; j++) { var s = 0; for (var k = 0; k < 4; k++) s += a[k * 4 + j] * b[i * 4 + k]; o[i * 4 + j] = s; } return o; }
    var CX = hero.top[0], CZ = hero.top[2], HA = hero.top[1], OY = HA + 0.42; (function () { for (var a = 0; a < 6.283; a += 0.05) for (var q = 2.2; q < 2.9; q += 0.1) OY = Math.max(OY, hAt(CX - Math.sin(a) * q, CZ - Math.cos(a) * q) + 0.26); })();
    function look(e, l, roll) { var f = [l[0] - e[0], l[1] - e[1], l[2] - e[2]], fl = Math.hypot(f[0], f[1], f[2]); f = f.map(function (v) { return v / fl; }); var rl = Math.hypot(f[0], f[2]), r = [f[2] / rl, 0, -f[0] / rl], u = [f[1] * r[2], f[2] * r[0] - f[0] * r[2], -f[1] * r[0]], cr = Math.cos(roll), sr = Math.sin(roll); return { f: f, r: r.map(function (v, i) { return v * cr + u[i] * sr; }), u: u.map(function (v, i) { return v * cr - r[i] * sr; }) }; }
    // 모든 산이 라벨 위쪽 자리에 들어오는 가장 가까운 자리를 찾음
    var FIT = {}; function fit(asp, sy, yb, hx, yt) {
      var key = [asp, sy, yb, yt].join(); if (FIT[key]) return FIT[key]; var ph = 0.42, T = [0, 0.2, (G[0].z + hero.z) / 2], P = []; G.forEach(function (g) { P.push([g.top[0], g.top[1] + 0.05, g.top[2]], [g.x - 0.45 * g.s, 0, g.z - 0.35 * g.s], [g.x + 0.45 * g.s, 0, g.z - 0.35 * g.s]); });
      var best = null; for (var D = 70; D > 3; D *= 0.97) { var ok = false; for (var it = 0; it < 8; it++) { var e = [T[0], T[1] + D * Math.sin(ph), T[2] - D * Math.cos(ph)], v = look(e, T, 0), x0 = 9, x1 = -9, y0 = 9, y1 = -9; P.forEach(function (p) { var d = [p[0] - e[0], p[1] - e[1], p[2] - e[2]], w = Math.max(0.1, d[0] * v.f[0] + d[1] * v.f[1] + d[2] * v.f[2]), X = (d[0] * v.r[0] + d[1] * v.r[1] + d[2] * v.r[2]) / w / hx, Y = (d[0] * v.u[0] + d[1] * v.u[1] + d[2] * v.u[2]) / w * asp / hx + sy; x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y); }); ok = x0 > -0.80 && x1 < 0.80 && y1 - y0 < yt - yb; T[0] += (x0 + x1) / 2 * hx * D * 0.9; T[2] += ((y0 + y1) / 2 - (yt + yb) / 2) * hx / asp * D / Math.sin(ph) * 0.8; } if (!ok) break; best = { e: [T[0], T[1] + D * Math.sin(ph), T[2] - D * Math.cos(ph)], l: T.slice(), D: D }; }
      return FIT[key] = best;
    }
    var RON = false; function cam(t, o) { var LKON = RON && LIFT, cX = LKON ? LK[0] : CX, cZ = LKON ? LK[1] : CZ; // 골짜기를 날다가 → 가장 높은 산을 한 바퀴 → 뒤로 빠지며 전체
      var u = cl(t / TR), k = (function (x) { var a = 0.12, b = 0.30, v = 1 / (1 - a / 2 - b / 2); return x < a ? v * x * x / (2 * a) : x > 1 - b ? 1 - v * (1 - x) * (1 - x) / (2 * b) : v * (x - a / 2); })(u), z = mix(zs, ze, k), end = sm((u - 0.72) / 0.28);
      var x = mix(path(z), CX, end), y0 = along(PY, z), y = mix(y0, Math.max(y0, HA * 0.62 + 0.30), end), fw = 2.1, l = [mix(path(z + fw), CX, end), mix(y0 - 0.16, HA * 0.42, end), mix(z + fw, CZ, end)];
      var q = { zc: z, th: 0, e: [x, y, z], l: l, roll: (path(z + 0.8) - path(z)) * 0.35 * (1 - end), end: end, pull: 0, turn: 0, far: mix(5.6, 6.6, end), F: z + mix(3.3, 7, end) - 2.6 * (1 - sm(t / 1.6)) + Math.max(0, t - OS) * 3 };
      if (t > OS) { var w = cl((t - OS) / OD), a = 0.22, v = 1 / (1 - a), h = w < a ? v * w * w / (2 * a) : w > 1 - a ? 1 - v * (1 - w) * (1 - w) / (2 * a) : v * (w - a / 2), th = h * Math.PI * 2, s = sm((t - OS) / 1.8), R = mix(cZ - z, RON && LIFT ? 1.85 : 2.75, s); q.turn = w; q.th = th; q.e = [cX - Math.sin(th) * R + (x - cX) * (1 - s), mix(y, OY + (RON ? LIFT : 0), s), cZ - Math.cos(th) * R]; q.l = [mix(l[0], cX, s), mix(l[1], HA * (RON && LIFT ? 0.80 : 0.36), s), mix(l[2], cZ, s)]; q.far = mix(q.far, 7.5, s); }
      if (t > PS && o) { var p = cl((t - PS) / PD), g = p * p * p * (p * (6 * p - 15) + 10), f = fit(o.asp, o.sy, o.yb, 0.56, o.yt), dr = 1 + 0.012 * Math.max(0, t - PS - PD * 0.8), fe = f.e.map(function (c, i) { return f.l[i] + (c - f.l[i]) * dr; }); q.pull = g; q.e = q.e.map(function (c, i) { return mix(c, fe[i], g); }); q.l = q.l.map(function (c, i) { return mix(c, f.l[i], Math.min(1, g * 1.15)); }); q.far = mix(q.far, f.D * 2.4, g); }
      return q;
    }
    /* 달리는 사진 핀: 골짜기에서는 카메라 앞을 달리고, 마지막 산에서는 카메라와 같은 쪽으로 돌며 올라가 늘 앞에서 보임 */
    var UP = OS + OD * 0.66, MV = null; // UP: 정상에 닿는 때
    function spot(t) { var hT = RON && hero.tp, tX = hT ? hT[0] : CX, tZ = hT ? hT[1] : CZ;
      var q = cam(t), z = q.zc + mix(1.45, 2.15, q.end), k = cl((t - OS) / (UP - OS)), g = mix(k, sm(k), 0.6), rho = (tZ - z) * (1 - g), ph = q.th + 0.42 * Math.sin(Math.PI * k), s = sm((t - OS + 1.2) / 1.2), x = mix(mix(path(z), tX, sm((z - tZ + 3.2) / 1.2)), tX - Math.sin(ph) * rho, s), zz = mix(z, tZ - Math.cos(ph) * rho, s); if (k >= 1) { x = tX; zz = tZ; }
      return [x, (k >= 1 ? HA + (RON ? hero.dy || 0 : 0) : hAt(x, zz)) * (MV && MV.F > 900 ? 1 : 1 - Math.pow(1 - cl((q.F - zz) / 1.7), 3)) + 0.012, zz];
    }
    function proj(p) { var M = MV.M, w = M[3] * p[0] + M[7] * p[1] + M[11] * p[2] + M[15]; return w < 0.08 ? null : [(M[0] * p[0] + M[4] * p[1] + M[8] * p[2] + M[12]) / w * 0.5 + 0.5, 0.5 - (M[1] * p[0] + M[5] * p[1] + M[9] * p[2] + M[13]) / w * 0.5, w]; }
    function seen(p) { var e = MV.e; for (var s = 1; s < 16; s++) { var m = s / 16 * 0.97, x = mix(e[0], p[0], m), z = mix(e[2], p[2], m); if (hAt(x, z) * (1 - Math.pow(1 - cl((MV.F - z) / 1.7), 3)) > mix(e[1], p[1] + 0.02, m)) return false; } return true; }
    function mark(t) { // 방금 그린 화면 기준 (0~1). tail: 지나온 길 [x, y, 보임, 나이 0~1]
      if (!MV) return null; var p = spot(t), a = proj(p); if (!a) return null; var b = spot(Math.max(0, t - 0.06)), v = Math.hypot(p[0] - b[0], p[1] - b[1], p[2] - b[2]) / 0.06, tail = [], N = 44; for (var i = 0; i < N; i++) { var tt = t - i * 0.042; if (tt < 0) break; var s = spot(tt), r = proj(s); if (!r) break; tail.push([r[0], r[1], seen(s), i / N]); }
      return { x: a[0], y: a[1], d: a[2], run: cl(v / 0.25), top: t - UP, tail: tail, dx: tail.length > 3 ? a[0] - tail[3][0] : 0 };
    }
    /* ---- REAL의 땅: 바위산은 암봉을 세우고, 백록담에는 물을 채움. 선 스타일의 땅은 그대로 둠 ---- */
    function at(g, la, lo) { return [g.x + (lo - g.at[1]) * 111195 * Math.cos(g.at[0] * Math.PI / 180) / g.Rm * g.s, g.z + (la - g.at[0]) * 111195 / g.Rm * g.s]; }
    function away(g, la, lo) { return 111195 * Math.hypot(la - g.at[0], (lo - g.at[1]) * Math.cos(la * Math.PI / 180)); }
    function dome(x, z, c) { var i0 = Math.floor(x / c), j0 = Math.floor(z / c), b = 0; for (var i = -1; i <= 1; i++) for (var j = -1; j <= 1; j++) { var a = i0 + i, d = j0 + j, r = rnd(a * 1.7 + d * 31.3), dx = (a + 0.15 + 0.7 * rnd(a * 3.1 + d * 7.7) - x / c), dz = (d + 0.15 + 0.7 * rnd(a * 5.3 + d * 11.9) - z / c), q = 1 - (dx * dx + dz * dz) * (1.5 + r); b = Math.max(b, sm(q * 1.5) * (0.35 + 0.65 * r)); } return b; }
    var BIG = 1.55, LM = null, WARP = null, REL2 = null; function src(d) { return mix(d / BIG, d, sm((d - 800) / 1400)); } // 넓힌 땅의 거리 → 원래 거리
    function wp(x, z) { var w = WARP; if (!w || !RON) return [x, z]; var dx = x - w.x, dz = z - w.z, d = Math.hypot(dx, dz) / w.m; if (d > 2450 || d < 1) return [x, z]; var a = d, b = d * BIG + 1; for (var i = 0; i < 18; i++) { var c = (a + b) / 2; if (src(c) < d) a = c; else b = c; } return [w.x + dx * a / d, w.z + dz * a / d]; }
    function rough() {
      H2 = new Float32Array(H); var i, j, k; for (j = 1; j < nz; j++) for (i = 1; i < nx; i++) { k = j * W + i; if (RK[k] < 0.3) continue; var sl = Math.hypot(H[k + 1] - H[k - 1], H[k + W] - H[k - W]) / (2 * C), m = sm((RK[k] - 0.3) / 0.6) * Math.min(1, sm((REL[k] - 0.005) / 0.07) * sm((H[k] - 0.16) / 0.3) + 0.45 * sm((sl - 0.55) / 0.6)); if (m < 0.02) continue; var x = -XW + i * C, z = Z0 + j * C; H2[k] += m * (0.046 * dome(x, z, 0.105) + 0.024 * dome(x + 3.3, z + 1.7, 0.052)); }
      // 백록담: 실제 분화구 모양 그대로, 작은 화면에서 보이게 둘레를 BIG배로 넓히고 물을 채움
      REL2 = REL; G.forEach(function (g) { if (!g.at || away(g, 33.3622, 126.5328) > 1500) return; var p = at(g, 33.3622, 126.5328), m = g.s / g.Rm, lo = 1e9, rim, lv;
        function each(R, fn) { var q = R * m; for (var j = Math.max(0, Math.ceil((p[1] - q - Z0) / C)); j <= Math.min(nz, (p[1] + q - Z0) / C); j++) for (var i = Math.max(0, Math.ceil((p[0] - q + XW) / C)); i <= Math.min(nx, (p[0] + q + XW) / C); i++) { var x = -XW + i * C - p[0], z = Z0 + j * C - p[1], d = Math.hypot(x, z) / m; if (d < R) fn(j * W + i, d, x, z); } }
        WARP = { x: p[0], z: p[1], m: m }; REL2 = new Float32Array(REL); HH = H; var D2 = new Float32Array(H2); each(2500, function (k, d, x, z) { var f = d > 1 ? src(d) / d : 1 / BIG; var hh = hAt(p[0] + x * f, p[1] + z * f), bs = (1690 - g.base) * g.k, vf = 1 + 0.35 * (1 - sm((d - 850) / 1100)); if (hh > bs) hh = bs + (hh - bs) * vf; H2[k] = hh + (D2[k] - H[k]) * sm((d - 900) / 500); REL2[k] = REL[k] * sm((d - 900) / 700); });
        // 위치와 바깥 벽은 실제 지형. 안쪽은 실제처럼 가파른 바위 벽과 바닥의 작은 물로 다듬음 (높이 자료에는 뭉개져 있음)
        each(130 * BIG, function (k) { lo = Math.min(lo, H2[k]); }); LM = {}; lv = lo - 46 * g.k;
        each(640 * BIG, function (k, d, x, z) { var X = x / m / BIG, Y = z / m / BIG, e = Math.hypot(X * 0.90, Y * 1.08) * (1 + 0.34 * (fbm(X / 190 + 5, Y / 190) - 0.5)), cr = dome(X / 1000 + 9, Y / 1000, 0.17) * 0.6 + fbm(X / 70 + 3, Y / 70) * 0.5;
          var y = lo + g.k * (-62 + 22 * sm((e - 40) / 130) + 120 * sm((e - 150) / 120)), h = H2[k]; h = mix(h, Math.min(h, y), 1 - sm((e - 250) / 50));
          var ring = sm((e - 185) / 65) * sm((520 - e) / 230); h = mix(h, Math.max(h, lo + (34 + 22 * fbm(X / 130, Y / 130 + 8)) * g.k), ring); h += ring * g.k * (46 * cr - 20); H2[k] = h; RK[k] = Math.max(RK[k], 0.95 * sm((e - 130) / 60) * sm((620 - e) / 200)); REL2[k] += 0.03 * ring * cr;
          if (e < 185) { if (h < lv + 7 * g.k) LM[k] = 1; H2[k] = Math.max(h, lv); } });
        LK = [p[0], p[1], 400 * BIG * m, lv]; if (g === hero) { LIFT = 1.02; var b = -1; each(700 * BIG, function (k, d, x, z) { if (d > 150 * BIG && H2[k] > b) { b = H2[k]; g.rt = [p[0] + x, p[1] + z]; } }); } });
      // 연주대가 설 암벽
      G.forEach(function (g) { if (!g.at || away(g, 37.4446, 126.9638) > 900) return; var u = 0.036 * g.s, hx = g.top[0] + u * 1.1, hz = g.top[2] - u * 1.3, y = hAt(g.top[0], g.top[2]); g.yj = [hx, hz, u, y]; for (var j = Math.max(1, Math.floor((hz - u * 5 - Z0) / C)); j < Math.min(nz, (hz + u * 5 - Z0) / C); j++) for (var i = Math.max(1, Math.floor((hx - u * 5 + XW) / C)); i < Math.min(nx, (hx + u * 5 + XW) / C); i++) { var x = -XW + i * C - hx, z = Z0 + j * C - hz, d = Math.hypot(x, z) / u * (1 + 0.35 * (rnd(i * 3.3 + j) - 0.5)), k = j * W + i, w = 1 - sm((d - 1.0) / 2.2); if (w <= 0) continue; H2[k] = Math.max(H2[k], mix(H2[k], y + u * (0.75 + 0.5 * rnd(i + j * 7.1)), w)); RK[k] = Math.max(RK[k], Math.min(1, w * 1.6)); } });
      HH = H2; G.forEach(function (g) { if (g.rt) { g.tp = g.rt; } var q = g.tp || [g.top[0], g.top[2]]; g.dy = hAt(q[0], q[1]) - g.top[1]; });
      var X = window.RM_REAL, S = new X.Solid(); G.forEach(function (g) { if (!g.at) return; var p;
        if (away(g, 37.55125, 126.98822) < 900) { p = at(g, 37.55125, 126.98822); X.tower(S, p[0], hAt(p[0], p[1]), p[1], 236.7 * g.k); g.up = 242 * g.k; }
        if (away(g, 37.4446, 126.9638) < 900) { var Y = g.yj; if (!Y) return; g.up = Y[2] * 3.4; g.tp = [Y[0], Y[1]]; X.hall(S, Y[0], Y[3] - Y[2] * 0.15, Y[1], Y[2]); } });
      var A2 = new Float32Array(H.length * ST); for (j = 0; j <= nz; j++) for (i = 0; i <= nx; i++) { k = j * W + i; var q = k * ST, l = Math.max(i - 1, 0), r = Math.min(i + 1, nx), d = Math.max(j - 1, 0), up = Math.min(j + 1, nz); A2[q] = -XW + i * C; A2[q + 1] = Z0 + j * C; A2[q + 2] = H2[k]; A2[q + 3] = (H2[j * W + r] - H2[j * W + l]) / ((r - l) * C); A2[q + 4] = (H2[up * W + i] - H2[d * W + i]) / ((up - d) * C); A2[q + 5] = REL2[k] + Math.min(0.05, Math.max(0, H2[k] - H[k])) * (WARP && Math.hypot(A2[q] - WARP.x, A2[q + 1] - WARP.z) < 1900 * WARP.m ? 0 : 0.8); }
      RL3.vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, RL3.vb); gl.bufferData(gl.ARRAY_BUFFER, A2, gl.STATIC_DRAW); RON = true; var TR2 = lines(); RL3.nt = TR2.length / 8; RL3.rv = rib(new Float32Array(TR2));
      RL3.ns = S.v.length / 9; if (RL3.ns) { RL3.sv = gl.createVertexArray(); gl.bindVertexArray(RL3.sv); var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(S.v), gl.STATIC_DRAW); [0, 1, 2].forEach(function (l) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 3, gl.FLOAT, false, 36, l * 12); }); gl.bindVertexArray(null); RL3.bld = prog(gl, X.BV, X.BF); }
    }
    /* ---- REAL: 햇빛 그림자를 미리 계산해 두고, 하늘 → 땅 순서로 그림 ---- */
    function real(mood) {
      var X = window.RM_REAL; if (!RL3) { RL3 = { sky: prog(gl, X.SV, X.SF), land: prog(gl, X.TV, X.TF), tex: gl.createTexture(), va: {}, none: gl.createVertexArray(), kb: gl.createBuffer() }; var n = opt.lite ? 512 : 1024; gl.bindTexture(gl.TEXTURE_2D, RL3.tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, n, n, 0, gl.RGBA, gl.UNSIGNED_BYTE, X.noise(n)); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); var ax = gl.getExtension('EXT_texture_filter_anisotropic'); if (ax) gl.texParameterf(gl.TEXTURE_2D, ax.TEXTURE_MAX_ANISOTROPY_EXT, 4); gl.bindBuffer(gl.ARRAY_BUFFER, RL3.kb); gl.bufferData(gl.ARRAY_BUFFER, KK, gl.STATIC_DRAW); rough(); }
      if (RL3.va[mood]) return RL3; var L = X.MOOD[mood].L, hl = Math.hypot(L[0], L[2]), dx = L[0] / hl, dz = L[2] / hl, tn = L[1] / hl, top = 0, SH = new Uint8Array(H.length * 4), i, j, k; for (k = 0; k < H.length; k++) top = Math.max(top, H2[k]);
      for (j = 0; j <= nz; j++) for (i = 0; i <= nx; i++) { k = j * W + i; var h0 = H2[k] + 0.004, m = 1, d = C * 1.3; while (m > 0) { var y = h0 + d * tn; if (y > top) break; var a = i + dx * d / C, b = j + dz * d / C, p = Math.round(a), q = Math.round(b); if (p < 0 || q < 0 || p > nx || q > nz) break; m = Math.min(m, 0.5 + (y - H2[q * W + p]) / (d * 0.10 + 0.006)); d = d * 1.07 + C * 0.55; } SH[k * 4] = Math.max(0, m) * 255; }
      var sky = new Float32Array(H.length); [[0, 1], [0.87, 0.5], [0.87, -0.5], [0, -1], [-0.87, -0.5], [-0.87, 0.5]].forEach(function (v) { for (var j = 0; j <= nz; j++) for (var i = 0; i <= nx; i++) { var k = j * W + i, mx = 0; [3, 7, 14, 26].forEach(function (s) { var a = Math.round(i + v[0] * s), b = Math.round(j + v[1] * s); if (a < 0 || b < 0 || a > nx || b > nz) return; mx = Math.max(mx, (H2[b * W + a] - H2[k]) / (s * C)); }); sky[k] += 1 - mx / Math.sqrt(1 + mx * mx); } });
      for (k = 0; k < H.length; k++) { SH[k * 4 + 1] = sky[k] / 6 * 255; SH[k * 4 + 2] = RK[k] * 255; SH[k * 4 + 3] = LM && LM[k] ? 255 : 0; }
      var va2 = gl.createVertexArray(), sb = gl.createBuffer(); gl.bindVertexArray(va2); gl.bindBuffer(gl.ARRAY_BUFFER, RL3.vb); [[3, 0], [2, 12], [1, 20]].forEach(function (q, l) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, q[0], gl.FLOAT, false, ST * 4, q[1]); }); gl.bindBuffer(gl.ARRAY_BUFFER, RL3.kb); gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 4, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ARRAY_BUFFER, sb); gl.bufferData(gl.ARRAY_BUFFER, SH, gl.STATIC_DRAW); gl.enableVertexAttribArray(4); gl.vertexAttribPointer(4, 4, gl.UNSIGNED_BYTE, true, 0, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bindVertexArray(null); RL3.va[mood] = va2; return RL3;
    }
    function cast(L) { var hl = Math.hypot(L[0], L[2]), dx = L[0] / hl, dz = L[2] / hl, tn = L[1] / hl, top = 0, O = new Uint8Array(H.length), i, j, k; for (k = 0; k < H.length; k++) top = Math.max(top, H2[k]); for (j = 0; j <= nz; j++) for (i = 0; i <= nx; i++) { k = j * W + i; var h0 = H2[k] + 0.004, m = 1, d = C * 1.3; while (m > 0) { var y = h0 + d * tn; if (y > top) break; var p = Math.round(i + dx * d / C), q = Math.round(j + dz * d / C); if (p < 0 || q < 0 || p > nx || q > nz) break; m = Math.min(m, 0.5 + (y - H2[q * W + p]) / (d * 0.10 + 0.006)); d = d * 1.10 + C * 0.7; } O[k] = Math.max(0, m) * 255; } return O; }
    function air() { var X3 = real('day'); if (X3.air) return X3; var K = window.RM_REAL.SUNS.map(cast), S4 = new Uint8Array(H.length * 4); for (var k = 0; k < H.length; k++) for (var i = 0; i < 4; i++) S4[k * 4 + i] = K[i][k]; gl.bindVertexArray(X3.va.day); var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, S4, gl.STATIC_DRAW); gl.enableVertexAttribArray(5); gl.vertexAttribPointer(5, 4, gl.UNSIGNED_BYTE, true, 0, 0); gl.bindVertexArray(null); X3.air = true; return X3; }
    function altAt(x, z) { var i = Math.round(cl((x + XW) / C, 0, nx)), j = Math.round(cl((z - Z0) / C, 0, nz)); return KK[(j * W + i) * 4] * 1000; }
    function draw(t, o) {
      var RE = o.style === 'real' && window.RM_REAL && !opt.flatOnly, mood = window.RM_REAL && window.RM_REAL.MOOD[o.mood] ? o.mood : 'day'; if (RE) { try { real(mood); } catch (er) { console.warn('real', er); opt.flatOnly = true; RE = false; } } HH = RE ? H2 : H; RON = RE; // 이 기기에서 안 되면 선 그림으로
      var w = o.w, h = o.h, asp = w / h, sy = o.cy == null ? 0.17 : o.cy, q = o.q || cam(t, { asp: asp, sy: sy, yb: o.yb == null ? -0.42 : o.yb, yt: o.yt == null ? 0.72 : o.yt }), F = q.F, e = q.e; if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
      var vw = look(e, q.l, q.roll), f = vw.f, r2 = vw.r, u2 = vw.u;
      function dt(a) { return a[0] * e[0] + a[1] * e[1] + a[2] * e[2]; }
      var VM = new Float32Array([r2[0], u2[0], -f[0], 0, r2[1], u2[1], -f[1], 0, r2[2], u2[2], -f[2], 0, -dt(r2), -dt(u2), dt(f), 1]), nn = 0.06, ff = q.pull > 0 || q.ff ? 90 : 16, hx = q.hx || mix(0.60, 0.56, q.end), PM = new Float32Array([1 / hx, 0, 0, 0, 0, asp / hx, 0, 0, 0, -sy, -(ff + nn) / (ff - nn), -1, 0, 0, -2 * ff * nn / (ff - nn), 0]), M = mul(PM, VM); var FH = RE || q.up ? 1e3 : F; [P1, P2].forEach(function (P) { gl.useProgram(P); gl.uniform1f(P.u.HS, q.hs == null ? 1 : q.hs); }); gl.useProgram(P1); gl.uniform1f(P1.u.MX, q.mx == null ? 1 : q.mx); MV = { M: M, e: e, F: FH };
      var bg = o.paper || BG[o.tone] || BG.black, fg = FG[o.tone] || FG.black; gl.viewport(0, 0, w, h); gl.clearColor(bg[0], bg[1], bg[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
      var all = t > OS || !!o.q, j0 = all ? 0 : cl(Math.floor((e[2] - 0.3 - Z0) / C), 0, nz), j1 = all || RE ? nz : cl(Math.ceil((e[2] + 9 - Z0) / C), 0, nz); if (all && q.pull < 0.02 && !o.q) j0 = cl(Math.floor((CZ - 9.5 - Z0) / C), 0, nz);
      if (RE) { var X3 = o.sun == null ? real(mood) : air(), MO = o.sun == null ? window.RM_REAL.MOOD[mood] : window.RM_REAL.air(o.sun); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, X3.tex);
        [X3.sky, X3.land].forEach(function (P, n) { var U = P.u; gl.useProgram(P); gl.uniform1i(U.T, 0); gl.uniform3fv(U.E, e); ['L', 'Cs', 'Ca', 'Ch', 'Cz', 'Cg'].forEach(function (k) { if (U[k]) gl.uniform3fv(U[k], MO[k]); }); gl.uniform1f(U.far, q.far); gl.uniform1f(U.tm, t); gl.uniform1f(U.yc, 0.05); if (U.snow) gl.uniform1f(U.snow, MO.snow); if (U.LK) gl.uniform4fv(U.LK, LK); if (U.SW) { gl.uniform4fv(U.SW, MO.sw || [0, 0, 0, 0]); gl.uniform1f(U.S0, MO.sw ? MO.s0 : 1); }
          if (!n) { gl.uniform3fv(U.f, f); gl.uniform3fv(U.r, r2); gl.uniform3fv(U.u, u2); gl.uniform3f(U.lens, hx, hx / asp, sy); gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(X3.none); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.enable(gl.DEPTH_TEST); return; }
          gl.uniformMatrix4fv(U.M, false, M); gl.uniform1f(U.pull, q.pull); gl.uniform1f(U.wide, deep ? 0.75 : 0); gl.uniform1f(U.zend, mix(Z1, hero.z + 2.4, q.pull)); gl.bindVertexArray(X3.va[mood]); gl.drawElements(gl.TRIANGLES, (j1 - j0) * nx * 6, gl.UNSIGNED_INT, j0 * nx * 24); });
        if (X3.ns) { var B = X3.bld; gl.useProgram(B); gl.uniformMatrix4fv(B.u.M, false, M); gl.uniform1i(B.u.T, 0); gl.uniform3fv(B.u.E, e); ['L', 'Cs', 'Ca', 'Ch', 'Cz', 'Cg'].forEach(function (k) { if (B.u[k]) gl.uniform3fv(B.u[k], MO[k]); }); gl.uniform1f(B.u.far, q.far); gl.uniform1f(B.u.snow, MO.snow); gl.bindVertexArray(X3.sv); gl.drawArrays(gl.TRIANGLES, 0, X3.ns); }
      } else {
      gl.useProgram(P1); gl.uniformMatrix4fv(P1.u.M, false, M); gl.uniform3fv(P1.u.E, e); gl.uniform1f(P1.u.F, q.up ? 1e3 : F); gl.uniform3fv(P1.u.bg, bg); gl.uniform3fv(P1.u.fg, fg); gl.uniform1f(P1.u.px, w / 720); gl.uniform1f(P1.u.sty, Math.max(0, STY.indexOf(o.style))); gl.uniform1f(P1.u.far, q.far); gl.uniform1f(P1.u.zend, mix(Z1, hero.z + 1.9, q.pull)); gl.uniform1f(P1.u.pull, q.pull); gl.uniform1f(P1.u.wide, deep ? 0.75 : 0); gl.uniform1f(P1.u.inv, o.tone === 'white' ? 0 : 1);
      gl.bindVertexArray(va); gl.drawElements(gl.TRIANGLES, (j1 - j0) * nx * 6, gl.UNSIGNED_INT, j0 * nx * 24); }
      var pen = o.style === 'ink' ? IL : RL; if ((o.style === 'ridge' || o.style === 'ink') && pen.length) { gl.useProgram(P2); gl.uniform3fv(P2.u.E, e); gl.uniformMatrix4fv(P2.u.M, false, M); gl.uniform1f(P2.u.F, q.up ? 1e3 : F + 0.5); gl.uniform1f(P2.u.FH, q.up ? 1e3 : F + 0.5); gl.uniform1f(P2.u.asp, asp); gl.uniform1f(P2.u.far, q.far); gl.uniform1f(P2.u.pull, q.pull); gl.uniform1f(P2.u.wide, deep ? 0.75 : 0); gl.uniform1f(P2.u.ink, o.style === 'ink' ? 1 : 0); gl.uniform3fv(P2.u.col, fg); gl.uniform1f(P2.u.w, 0.0034 * asp); gl.uniform1f(P2.u.al, o.style === 'ink' ? 0.8 : 0.95); gl.uniform1f(P2.u.cap, o.style === 'ink' ? 0.06 : 0.3); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.bindVertexArray(pen === IL ? igv : rgv); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, pen.length / 8); gl.depthMask(true); gl.disable(gl.BLEND); }
      if (T.length) { gl.useProgram(P2); gl.uniform3fv(P2.u.E, e); gl.uniform1f(P2.u.far, 0); gl.uniform1f(P2.u.pull, 0); gl.uniform1f(P2.u.ink, 0); gl.uniformMatrix4fv(P2.u.M, false, M); gl.uniform1f(P2.u.F, F); gl.uniform1f(P2.u.FH, FH); gl.uniform1f(P2.u.asp, asp); gl.uniform3fv(P2.u.col, OR); gl.uniform1f(P2.u.cap, 0.5); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.bindVertexArray(RE ? RL3.rv : rv); (o.style === 'ink' ? [[0.0046, 1]] : o.tone === 'white' ? [[0.0034, 1]] : [[0.012, 0.15], [0.0032, 1]]).forEach(function (s) { gl.uniform1f(P2.u.w, s[0] / Math.max(asp, 0.0001) * 0.75 * asp); gl.uniform1f(P2.u.al, s[1]); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, RE ? RL3.nt : T.length / 8); }); gl.depthMask(true); gl.disable(gl.BLEND); }
      gl.bindVertexArray(null);
      function grow(z) { return 1 - Math.pow(1 - cl((F - z) / 1.7), 3); }
      var k = 0, labels = []; G.forEach(function (g, gi) {
        var g1 = grow(g.top[2]); if (g1 > 0.6) k++; if (g === hero && !q.pull) return; var tq = RE && g.tp || [g.top[0], g.top[2]], p = [tq[0], RE ? g.top[1] + (g.dy || 0) + (g.up || 0) : g.top[1] * g1, tq[1]], d = g.top[2] - e[2], a = cl((g1 - 0.5) / 0.25) * cl((d - 0.6) / 0.35) * cl((5 - d) / 0.6) * (t > OS ? cl(1 - (t - OS) / 0.4) : 1); if (q.pull) { a = cl((q.pull - 0.55) / 0.3); d = Math.hypot(p[0] - e[0], p[1] - e[1], p[2] - e[2]); } if (a <= 0) return;
        var X = M[0] * p[0] + M[4] * p[1] + M[8] * p[2] + M[12], Y = M[1] * p[0] + M[5] * p[1] + M[9] * p[2] + M[13], Wc = M[3] * p[0] + M[7] * p[1] + M[11] * p[2] + M[15]; if (!q.pull) for (var s = 1; s < 26; s++) { var m = s / 26 * 0.97, qx = mix(e[0], p[0], m), qz = mix(e[2], p[2], m); if (hAt(qx, qz) * (RE ? 1 : grow(qz)) > mix(e[1], p[1] + 0.03, m)) { a = 0; break; } }
        g.la = g.la == null ? a : g.la + (a - g.la) * 0.25; if (a > 0) labels.push({ g: g, x: (X / Wc * 0.5 + 0.5), y: (0.5 - Y / Wc * 0.5), a: a, d: d });
      });
      return { k: k, labels: labels, hero: cl((t - OS - 0.2) / 0.6) * cl(1 - (t - PS - 0.1) / 0.7), pull: q.pull, F: F };
    }
    G.forEach(function (g) { for (var t = 0; t < TOTAL; t += 0.04) { var F = cam(t).F; if ((F - g.top[2]) / 1.7 > 0.3) break; } g.t = t; });
    return { altAt: altAt, air: air, spot: spot, proj: function (p) { return MV && proj(p); }, TOT: TOTAL, OD: OD, LK: LK, real: real, mark: mark, cam: cam, hAt: hAt, look: look, ex: ex, box: [XW, Z0, Z1], draw: draw, free: function () { var e = gl.getExtension('WEBGL_lose_context'); if (e) e.loseContext(); }, T: TOTAL, TR: TR, OS: OS, PS: PS, hero: hero, G: G, n: N + 1, tris: nx * nz * 2 };
  };
})();
