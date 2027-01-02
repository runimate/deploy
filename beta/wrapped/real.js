/* REAL: 실제 산처럼 그리는 셰이더. range3d.js가 씀. 분위기(mood): day 맑은 낮 · dusk 노을 · snow 설산 */
window.RM_REAL = (function () {
  'use strict';
  var COM = `#version 300 es
precision highp float;precision highp sampler2D;
uniform sampler2D T;uniform vec3 E,L,Cs,Ca,Ch,Cz,Cg;uniform float far,tm,yc,snow;
vec3 tone(vec3 c){c*=.60;float y=dot(c,vec3(.3,.59,.11));c=max(mix(vec3(y),c,1.14),0.);c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);return pow(clamp(c,0.,1.),vec3(1./2.2));}
// 하늘빛: 위쪽 Cz, 지평선 Ch, 해 둘레 Cg
vec3 sky(vec3 d){float h=max(d.y,0.),s=max(dot(d,L),0.);vec3 c=mix(Ch,Cz,1.-exp(-h*3.6));c+=Cg*(pow(s,5.)*.35+pow(s,40.)*.5)*exp(-h*1.5);return c;}
vec3 haze(vec3 d){float s=max(dot(normalize(vec3(d.x,0.,d.z)+1e-5),normalize(vec3(L.x,0.,L.z))),0.);return Ch*.94+Cg*pow(s,4.)*.32;}
// 구름바다: 한 점의 두께와 빛
const mat2 R1=mat2(.80,.60,-.60,.80),R2=mat2(.28,.96,-.96,.28),R3=mat2(-.52,.854,-.854,-.52);
float cn(vec2 p){p+=(texture(T,R3*p*.021).rg-.5)*1.3;return texture(T,p*.047+tm*.0009).b*.42+texture(T,R1*p*.113-tm*.0014).b*.30+texture(T,R2*p*.31+tm*.0022).b*.18+texture(T,R3*p*.83+tm*.003).b*.10;}
vec3 sea(vec2 p){float a=cn(p*1.5),b=cn(p*1.5+normalize(L.xz)*.13),k=clamp(.48+(a-b)*9.5,0.,1.);k*=mix(.50,1.,smoothstep(.36,.60,a));float q=clamp(L.y*2.6,.55,1.);return mix(Ca*.74*q,Cs*.33*q+Ca*.60,k);}
`;
  var SV = `#version 300 es
precision highp float;out vec2 q;void main(){q=vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.;gl_Position=vec4(q,.9999,1.);}`;
  var SF = COM + `in vec2 q;uniform vec3 f,r,u;uniform vec3 lens;out vec4 o;
void main(){vec3 d=normalize(f+r*q.x*lens.x+u*(q.y-lens.z)*lens.y),c=sky(d);float hz=abs(d.y);
 if(d.y>0.){ // 높은 구름, 먼 산줄기
  float s=dot(d,L);c+=Cs*.9*smoothstep(.99955,.99985,s);
  vec2 p=d.xz/(d.y+.16);float w=texture(T,p*.05+tm*.0006).b*.6+texture(T,p*vec2(.16,.11)+.3).b*.4;c=mix(c,Cs*.30+Ca*.9,smoothstep(.52,.80,w)*.55*smoothstep(.02,.22,d.y));
  float az=atan(d.x,d.z);for(int i=0;i<3;i++){float k=float(i),n=texture(T,vec2(az*(.16+.05*k)+k*.31,.13+k*.27)).b*.7+texture(T,vec2(az*(.62+.1*k),.7+k*.11)).b*.3,h=(n-.34)*(.17-.035*k);c=mix(c,mix(haze(d),Ca*.42,.16+.15*k),smoothstep(-.0012,.0012,h-d.y)*.85);}
 }else{float t=(E.y-yc)/max(-d.y,1e-4);vec2 p=E.xz+d.xz*t;c=mix(sea(p),haze(d),1.-exp(-t/(far*2.6)));}
 o=vec4(tone(c),1.);}`;
  var TV = `#version 300 es
precision highp float;layout(location=0)in vec3 a;layout(location=1)in vec2 b;layout(location=2)in float tp;layout(location=3)in vec4 c;layout(location=4)in vec4 s;layout(location=5)in vec4 s5;out vec4 S5;uniform mat4 M;uniform vec3 E;out vec3 P;out vec2 G;out vec4 K,S;out float R,D;
void main(){P=vec3(a.x,a.z,a.y);G=b;R=tp;K=c;S=s;S5=s5;D=distance(P,E);gl_Position=M*vec4(P,1.);}`;
  var TF = COM + `in vec3 P;in vec2 G;in vec4 K,S,S5;uniform vec4 LK,SW;uniform float S0,SO;in float R,D;uniform float pull,wide,zend;out vec4 o;
void main(){
 vec3 V=(P-E)/D,N0=normalize(vec3(-G.x,1.,-G.y));float sl=length(G),alt=K.x,aut=K.y,win=max(K.z,snow),spr=K.w;
 vec4 n1=texture(T,P.xz*.9),n2=texture(T,R1*P.xz*3.1+.37),n3=texture(T,R2*P.xz*9.7+.11),n4=texture(T,R3*P.xz*.37+.6);
 vec4 n5=mix(texture(T,R3*P.xz*23.+.53),texture(T,R1*P.xz*17.3+.19),smoothstep(.44,.56,n2.a*.3+n3.b*.7));
 // 비탈을 타고 내리는 골: 가파른 곳은 옆면에서 본 무늬
 vec3 w=pow(abs(N0),vec3(3.));w/=w.x+w.y+w.z;
 vec4 ra=texture(T,vec2(P.z*2.6,P.y*1.5))*w.x+texture(T,vec2(P.x*2.6,P.y*1.5))*w.z+n2*w.y;
 vec4 rb=texture(T,vec2(P.z*8.3,P.y*5.1))*w.x+texture(T,vec2(P.x*8.3,P.y*5.1))*w.z+n3*w.y;
 float n=n1.b*.5+n2.b*.3+n3.b*.2;
 float hi=smoothstep(1.35,1.85,alt+(n-.5)*.5);
 float rk=S.z*smoothstep(.38,1.0,sl+max(R,0.)*6.),soil=SO*.95*(1.-smoothstep(.16,.50,S.z))*(1.-.6*hi),rock=smoothstep(1.05-.72*rk+soil,1.75-.86*rk+soil,sl+(ra.b-.5)*1.5+max(R,0.)*(3.2+7.*rk)+hi*.45+rk*(n2.b-.5)*1.3);
 // 지도에 그려진 드러난 바위: 비탈이 완만해도 바위. 가장자리는 나무가 파고듦
 float mk=S.w>.37?0.:smoothstep(.07,.21,S.w+(n3.b-.5)*.13+(n5.b-.5)*.09);rock=max(rock,mk);rk=max(rk,mk);
 // 잔 굴곡
 vec2 bf=(n2.rg-.5)*.7+(n3.rg-.5)*1.3+(n5.rg-.5)*1.1,br=((ra.rg-.5)*1.7+(rb.rg-.5)*1.5)*(1.+.5*rk);
 vec2 g=G+mix(bf*mix(1.,.45,hi),br,rock);vec3 N=normalize(vec3(-g.x,1.,-g.y));
 // 숲: 나무 머리(a)마다 밝기가 다르고 사이는 어두움
 float near=1.-smoothstep(1.2,3.2,D),cr=mix(n3.a,n5.a,.55*near+.15),v0=texture(T,R2*P.xz*2.3+.7).b,v=v0*.45+n3.b*.30+n5.b*.25,v2=texture(T,R3*P.xz*6.1+.2).b*.6+n5.g*.4;
 vec3 pine=vec3(.026,.050,.024),leaf=mix(vec3(.050,.076,.027),vec3(.104,.122,.044),v2);
 vec3 fall=mix(mix(vec3(.27,.060,.022),vec3(.34,.145,.030),smoothstep(.36,.56,v)),vec3(.34,.235,.055),smoothstep(.50,.72,v2));
 vec3 bud=mix(mix(vec3(.085,.13,.035),vec3(.15,.19,.06),v2),vec3(.34,.23,.215),smoothstep(.56,.66,v)*.75);
 leaf=mix(leaf,fall,aut*.92);leaf=mix(leaf,bud,spr);leaf=mix(leaf,mix(mix(vec3(.085,.066,.05),vec3(.13,.10,.075),v2),mix(vec3(.050,.038,.029),vec3(.082,.062,.046),v2),SO),win*.9);
 vec3 tree=mix(pine,leaf,smoothstep(.36,.58,n4.b*.35+v0*.35+n5.b*.30));tree*=mix(.34,1.5,cr);
 vec3 mead=mix(vec3(.10,.115,.035),vec3(.20,.155,.07),clamp(aut+win+n2.b*.5-.1,0.,1.));
 vec3 stone=mix(vec3(.17,.155,.135),vec3(.36,.33,.29),ra.b*.6+rb.b*.4);stone=mix(stone,mix(vec3(.25,.235,.21),vec3(.58,.545,.49),ra.b*.55+rb.b*.45),rk*.85);stone*=1.+.30*mk;stone*=mix(.55,1.1,smoothstep(.3,.6,rb.a));
 stone*=1.-rk*.55*max(1.-smoothstep(.0,.030,abs(ra.b-.5)),.8*(1.-smoothstep(.0,.035,abs(rb.b-.47)))); // 화강암의 갈라진 금
 vec3 c=mix(mix(tree,mead,hi*.85),stone,rock);
 // 눈: 평평한 곳과 높은 곳에 쌓이고, 절벽과 나무 사이로 바탕이 드러남
 float sn=win*smoothstep(.42,.70,N.y*.75+(n-.5)*.7+alt*.07+snow*.16);sn*=mix(1.,mix(.22,1.,smoothstep(.55,.18,cr)),(1.-hi)*(1.-rock)*.92);sn*=1.-rock*smoothstep(.40,.66,rb.b*.5+ra.b*.5+sl*.10)*.85;float fw=(1.-hi)*(1.-rock)*smoothstep(.02,.12,P.y);sn*=1.-fw*(.12+.70*smoothstep(.60,.40,n4.b*.3+v0*.4+n3.b*.3))*smoothstep(.10,.55,cr+.2)*.9;sn*=mix(.70,1.,snow);sn*=1.-SO*(1.-snow)*.45*(1.-rock)*(1.-hi);
 c=mix(c,vec3(.72,.75,.80),sn);N=normalize(mix(N,N0,sn*.35));
 // 빛: 해(그림자) + 하늘 + 땅에서 되비친 빛
 float nl=dot(N,L),sh=S.x*S0+dot(S5,SW),ao=mix(.38,1.,clamp(S.y,0.,1.))*clamp(1.+R*2.2,.55,1.2);
 float di=clamp(mix(nl,nl*.8+.2,(1.-rock)*.5),0.,1.)*sh;
 vec3 lit=Cs*di*mix(ao,1.,.5)+Ca*(.55+.45*N.y)*ao*1.15+Cs*vec3(.9,.85,.7)*.045*max(0.,-N.x*L.x+.4)*ao;
 c*=lit;c+=Cs*pow(max(dot(reflect(V,N),L),0.),18.)*.05*sh*(rock*.6+sn*1.5);
 c+=c*pow(clamp(1.+dot(N0,V),0.,1.),4.)*pow(max(dot(V,L),0.),3.)*3.*sh;
 // 백록담: 물빛과 하늘 되비침, 겨울에는 살얼음
 if(LK.z>0.&&S.w>.4&&P.y<LK.w+.0022&&distance(P.xz,LK.xy)<LK.z){vec3 W=normalize(vec3((n5.rg-.5)*.10+(n3.rg-.5)*.06,1.).xzy),rf=reflect(V,W);rf.y=abs(rf.y);float fr=.04+.96*pow(1.-clamp(dot(-V,W),0.,1.),5.);vec3 wa=mix(vec3(.010,.085,.105)*(Cs*.55*(.4+.6*sh)+Ca*1.3),sky(rf),clamp(fr*.9+.10,0.,1.));wa+=Cs*pow(max(dot(rf,L),0.),260.)*1.6*sh;
  float fr2=smoothstep(.38,.74,texture(T,R2*P.xz*1.7+.3).b*.6+n2.b*.4);vec3 ic=mix(vec3(.045,.095,.125),vec3(.34,.46,.53),fr2)*(Cs*max(L.y,.2)*(.35+.65*sh)+Ca);c=mix(wa,ic,win*.62);}
 // 공기: 멀수록 하늘빛. 골짜기엔 옅은 안개, 가장자리는 구름바다로 잠김
 float fo=1.-exp(-pow(D/(far*1.22),1.7)*exp(-max(P.y-.2,0.)*.55));c=mix(c,haze(V),fo);
 float m=(cn(P.xz*3.+7.)-.5)*.34,ex=smoothstep(mix(2.35,1.35,pull)+wide,mix(3.15,2.5,pull)+wide,abs(P.x)+m*2.2),ez=max(smoothstep(zend-1.5,zend-.3,P.z+m*2.),1.-smoothstep(-1.3,-.3,P.z+m*2.)),e=max(ex,ez);
 float lv=yc+e*1.15+mix(.015,.030,pull),mi=smoothstep(lv+.11,lv-.06,P.y+m*.55)*mix(smoothstep(.9,3.4,D)*.72,1.,max(pull*.80,e));
 float t=(E.y-yc)/max(-V.y,1e-3);vec2 cp=t>0.&&t<80.?mix(P.xz,E.xz+V.xz*t,.5):P.xz;c=mix(c,mix(sea(cp),haze(V),1.-exp(-D/(far*2.6))),mi);
 o=vec4(tone(c),1.);}`;
  var BV = `#version 300 es
precision highp float;layout(location=0)in vec3 a;layout(location=1)in vec3 b;layout(location=2)in vec3 c;uniform mat4 M;out vec3 P,N,C;void main(){P=a;N=b;C=c;gl_Position=M*vec4(a,1.);}`;
  var BF = COM + `in vec3 P,N,C;out vec4 o;void main(){vec3 n=normalize(N),d=P-E;float D=length(d);vec3 V=d/D;float ro=texture(T,P.xy*9.+P.z*7.).b*.5+texture(T,P.zy*31.).b*.5,sn=snow*smoothstep(.55,.85,n.y);float mn=min(C.r,min(C.g,C.b));vec3 k=mix(C*mix(mix(.72,.93,smoothstep(.3,.5,mn)),mix(1.22,1.05,smoothstep(.3,.5,mn)),ro),vec3(.72,.75,.80),sn);vec3 c=k*(Cs*max(dot(n,L),0.)+Ca*(.62+.38*n.y)+Cs*.07*max(0.,-dot(n,L)));float fo=1.-exp(-pow(D/(far*1.22),1.7));o=vec4(tone(mix(c,haze(V),fo)),1.);}`;
  // 구조물: 돌린 기둥(lathe)·상자·기와지붕. 좌표는 x 동쪽, y 위, z 북쪽
  function Solid() { this.v = []; }
  Solid.prototype.tri = function (a, b, c, col, n) { if (!n) { var u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]; n = n3([u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]); } [a, b, c].forEach(function (p) { this.v.push(p[0], p[1], p[2], n[0], n[1], n[2], col[0], col[1], col[2]); }, this); };
  Solid.prototype.quad = function (a, b, c, d, col, n) { this.tri(a, b, c, col, n); this.tri(a, c, d, col, n); };
  Solid.prototype.ring = function (x, z, y0, y1, r0, r1, col, N, tw) { for (var i = 0; i < N; i++) { var a = i / N * 6.2832 + (tw || 0), b = (i + 1) / N * 6.2832 + (tw || 0), m = (a + b) / 2, k = (r0 - r1) / Math.max(1e-6, y1 - y0), n = n3([Math.cos(m), k, Math.sin(m)]), A = [x + Math.cos(a) * r0, y0, z + Math.sin(a) * r0], B = [x + Math.cos(b) * r0, y0, z + Math.sin(b) * r0], C = [x + Math.cos(b) * r1, y1, z + Math.sin(b) * r1], D = [x + Math.cos(a) * r1, y1, z + Math.sin(a) * r1]; this.quad(A, B, C, D, col, n); this.tri(D, C, [x, y1, z], col, [0, 1, 0]); } };
  Solid.prototype.box = function (x, z, y0, y1, w, d, col) { var X = [x - w, x + w], Z = [z - d, z + d]; this.quad([X[0], y0, Z[0]], [X[1], y0, Z[0]], [X[1], y1, Z[0]], [X[0], y1, Z[0]], col, [0, 0, -1]); this.quad([X[0], y0, Z[1]], [X[1], y0, Z[1]], [X[1], y1, Z[1]], [X[0], y1, Z[1]], col, [0, 0, 1]); this.quad([X[0], y0, Z[0]], [X[0], y0, Z[1]], [X[0], y1, Z[1]], [X[0], y1, Z[0]], col, [-1, 0, 0]); this.quad([X[1], y0, Z[0]], [X[1], y0, Z[1]], [X[1], y1, Z[1]], [X[1], y1, Z[0]], col, [1, 0, 0]); this.quad([X[0], y1, Z[0]], [X[1], y1, Z[0]], [X[1], y1, Z[1]], [X[0], y1, Z[1]], col, [0, 1, 0]); };
  // 가는 막대 (철탑 살)
  Solid.prototype.beam = function (a, b, w, col) { var d = n3([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), u = Math.abs(d[1]) > 0.9 ? n3([d[1], -d[0], 0]) : n3([d[2], 0, -d[0]]), v = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]], P = [], i; function at(p, s, t) { return p.map(function (c, i) { return c + (u[i] * s + v[i] * t) * w; }); } [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (q) { P.push([at(a, q[0], q[1]), at(b, q[0], q[1])]); }); for (i = 0; i < 4; i++) { var A = P[i], B = P[(i + 1) % 4], m = i % 2 ? u : v, s = i === 0 || i === 3 ? -1 : 1; this.quad(A[0], B[0], B[1], A[1], col, m.map(function (c) { return c * s; })); } };
  // 사각 철탑: 네 기둥, 가로대, 엇갈린 살. cols는 마디마다 번갈아 씀
  Solid.prototype.lattice = function (x, z, y0, y1, r0, r1, n, w, cols) { function p(c, k) { var r = r0 + (r1 - r0) * k, a = c * Math.PI / 2 + Math.PI / 4; return [x + Math.cos(a) * r, y0 + (y1 - y0) * k, z + Math.sin(a) * r]; } for (var i = 0; i < n; i++) { var k0 = i / n, k1 = (i + 1) / n, col = cols[Math.floor(i * cols.length / n) % cols.length]; for (var c = 0; c < 4; c++) { this.beam(p(c, k0), p(c, k1), w, col); this.beam(p(c, k1), p(c + 1, k1), w * 0.7, col); this.beam(p(i % 2 ? c : c + 1, k0), p(i % 2 ? c + 1 : c, k1), w * 0.6, col); } } };
  // 유리와 창살이 번갈아 있는 띠
  Solid.prototype.band = function (x, z, y0, y1, r, a, b, N) { for (var i = 0; i < N; i++) { var t = [i, i + 0.68, i + 1].map(function (q) { return q / N * 6.2832; }), me = this; [[t[0], t[1], a, r], [t[1], t[2], b, r * 1.025]].forEach(function (q) { var m = (q[0] + q[1]) / 2, c0 = Math.cos(q[0]) * q[3], s0 = Math.sin(q[0]) * q[3], c1 = Math.cos(q[1]) * q[3], s1 = Math.sin(q[1]) * q[3]; me.quad([x + c0, y0, z + s0], [x + c1, y0, z + s1], [x + c1, y1, z + s1], [x + c0, y1, z + s0], q[2], [Math.cos(m), 0, Math.sin(m)]); }); } };
  // 남산서울타워: 실제 높이(236.7m)를 산과 같은 배율로, 굵기는 작은 화면에서 보이게 1.25배. 사진의 층 구성을 따름
  function tower(S, x, y, z, h, hAt) {
    var W = [0.80, 0.79, 0.75], G = [0.42, 0.43, 0.41], K = [0.20, 0.21, 0.19], D = [0.035, 0.05, 0.06], R = [0.56, 0.085, 0.05], q = 1.25 * h, N = 28;
    function r(a, b, ra, rb, c, n) { S.ring(x, z, y + a * h, y + b * h, ra * q, rb * q, c, n || N); } function g(a, b, ra, m) { S.band(x, z, y + a * h, y + b * h, ra * q, D, G, m || 32); }
    // 아래 건물: 층마다 흰 바닥판과 어두운 유리
    [[-0.07, 0.165, 0.095], [-0.035, 0.165, 0.095], [0.0, 0.165, 0.095], [0.035, 0.15, 0.085], [0.07, 0.13, 0.07]].forEach(function (f) { var a = y + f[0] * h; S.box(x, z, a, a + 0.026 * h, f[1] * h * 0.96, f[2] * h * 0.94, D); S.box(x, z, a + 0.026 * h, a + 0.035 * h, f[1] * h, f[2] * h, [0.62, 0.60, 0.56]); for (var i = -6; i <= 6; i++) S.box(x + i / 6 * f[1] * h * 0.95, z - f[2] * h * 0.95, a, a + 0.026 * h, 0.004 * h, 0.004 * h, W); });
    r(0.105, 0.125, 0.060, 0.050, [0.25, 0.42, 0.36]); r(0.125, 0.435, 0.0255, 0.0225, W);
    [0.155, 0.178, 0.201].forEach(function (a) { r(a, a + 0.006, 0.041, 0.041, K); r(a + 0.006, a + 0.016, 0.031, 0.031, G); });
    r(0.418, 0.442, 0.024, 0.056, W); r(0.442, 0.448, 0.061, 0.061, K); g(0.448, 0.466, 0.060); r(0.466, 0.473, 0.065, 0.065, W); g(0.473, 0.494, 0.064); r(0.494, 0.501, 0.067, 0.067, W); g(0.501, 0.522, 0.065); r(0.522, 0.529, 0.066, 0.066, W); g(0.529, 0.543, 0.060); r(0.543, 0.552, 0.061, 0.050, G);
    g(0.552, 0.574, 0.040, 20); r(0.574, 0.579, 0.043, 0.043, G); g(0.579, 0.592, 0.036, 20); r(0.592, 0.600, 0.037, 0.022, K);
    S.lattice(x, z, y + 0.60 * h, y + 0.80 * h, 0.021 * q, 0.014 * q, 12, 0.0028 * h, [R, R, W, R, R, W]); r(0.60, 0.80, 0.008, 0.006, R, 8); [0.64, 0.68, 0.72, 0.76].forEach(function (a) { r(a, a + 0.005, 0.021, 0.021, K, 12); }); r(0.80, 0.806, 0.016, 0.016, W, 12); S.lattice(x, z, y + 0.806 * h, y + 0.91 * h, 0.010 * q, 0.007 * q, 8, 0.0022 * h, [W, R]); r(0.91, 0.96, 0.0045, 0.0035, R, 8); r(0.96, 1, 0.003, 0.002, W, 6);
    // 옆 봉우리의 송신탑
    var tx = x - 0.40 * h, tz = z + 0.06 * h, ty = (hAt ? hAt(tx, tz) : y) - 0.02 * h; S.box(tx + 0.02 * h, tz - 0.03 * h, ty - 0.05 * h, ty + 0.035 * h, 0.045 * h, 0.028 * h, [0.55, 0.53, 0.49]); S.lattice(tx, tz, ty, ty + 0.30 * h, 0.044 * h, 0.015 * h, 12, 0.0026 * h, [R, R, W, R, R, W]); S.lattice(tx, tz, ty + 0.30 * h, ty + 0.47 * h, 0.011 * h, 0.006 * h, 9, 0.0022 * h, [R, W, R]);
  }
  // 둥근 레이더 덮개: 삼각 판을 이어 붙인 흰 공
  function radome(S, x, y, z, r) { var g = (1 + Math.sqrt(5)) / 2, V = [[-1, g, 0], [1, g, 0], [-1, -g, 0], [1, -g, 0], [0, -1, g], [0, 1, g], [0, -1, -g], [0, 1, -g], [g, 0, -1], [g, 0, 1], [-g, 0, -1], [-g, 0, 1]].map(n3), F = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]], T = []; function md(a, b) { return n3([a[0] + b[0], a[1] + b[1], a[2] + b[2]]); }
    F.forEach(function (f) { var a = V[f[0]], b = V[f[1]], c = V[f[2]], ab = md(a, b), bc = md(b, c), ca = md(c, a); T.push([a, ab, ca], [ab, b, bc], [ca, bc, c], [ab, bc, ca]); });
    T.forEach(function (t) { var m = n3([0, 1, 2].map(function (i) { return t[0][i] + t[1][i] + t[2][i]; })), d = t[0][0] * m[0] + t[0][1] * m[1] + t[0][2] * m[2]; function P(v, k, o) { return v.map(function (c, i) { return [x, y, z][i] + (m[i] * d * (1 - k) + c * k + m[i] * o) * r; }); } S.tri(P(t[0], 1, 0), P(t[1], 1, 0), P(t[2], 1, 0), [0.40, 0.41, 0.42], m); S.tri(P(t[0], 0.90, 0.02), P(t[1], 0.90, 0.02), P(t[2], 0.90, 0.02), [0.88, 0.88, 0.86], m); }); }
  // 관악산 정상: 바위 기둥 위 기상관측소의 흰 공, 그 뒤 송신탑, 절벽 끝의 연주대
  function gwanak(S, Y, hAt) { var D = Y.D, x = Y.x, y = Y.y, z = Y.z, ST = [0.34, 0.31, 0.26], MT = [0.20, 0.23, 0.26], i;
    S.ring(x, z, y - D * 0.7, y + D * 0.95, D * 0.43, D * 0.37, ST, 18); for (i = 0; i < 12; i++) { var a = i / 12 * 6.2832; S.beam([x + Math.cos(a) * D * 0.44, y - D * 0.6, z + Math.sin(a) * D * 0.44], [x + Math.cos(a) * D * 0.40, y + D * 0.95, z + Math.sin(a) * D * 0.40], D * 0.035, [0.50, 0.47, 0.41]); }
    S.ring(x, z, y + D * 0.95, y + D * 1.06, D * 0.56, D * 0.58, [0.30, 0.34, 0.36], 20); for (i = 0; i < 20; i++) { a = i / 20 * 6.2832; var b = (i + 1) / 20 * 6.2832, c0 = [x + Math.cos(a) * D * 0.57, y + D * 1.20, z + Math.sin(a) * D * 0.57]; S.beam([c0[0], y + D * 1.05, c0[2]], c0, D * 0.012, MT); S.beam(c0, [x + Math.cos(b) * D * 0.57, y + D * 1.20, z + Math.sin(b) * D * 0.57], D * 0.012, MT); }
    radome(S, x, y + D * 1.48, z, D * 0.50);
    var mx = x - D * 0.62, mz = z + D * 0.5, my = Math.min(y, hAt(mx, mz)) - D * 0.2; S.lattice(mx, mz, my, y + D * 4.0, D * 0.20, D * 0.14, 17, D * 0.020, [MT]); S.ring(mx, mz, my, y + D * 4.0, D * 0.05, D * 0.05, [0.28, 0.30, 0.32], 6); for (i = 0; i < 9; i++) [-1, 1].forEach(function (s) { var yy = y + D * (1.5 + i * 0.30), X = mx + s * D * 0.34; S.beam([mx, yy, mz], [X, yy, mz], D * 0.012, MT); S.ring(X, mz, yy - D * 0.05, yy + D * 0.05, D * 0.03, D * 0.03, [0.55, 0.42, 0.38], 6); }); S.ring(mx, mz, y + D * 4.0, y + D * 4.9, D * 0.045, D * 0.035, [0.42, 0.44, 0.46], 8); S.ring(mx, mz, y + D * 4.9, y + D * 5.5, D * 0.018, D * 0.008, MT, 6);
    hall(S, Y.hx, Y.hy, Y.hz, D * 0.34); }
  // 연주대: 깎아지른 바위 기둥 위의 작은 기와집(응진전). 실제로는 아주 작아서 크게 키움
  function hall(S, x, y, z, u) {
    var i; function rn(n) { var v = Math.sin(n * 91.7 + 3.1) * 4375.85; return v - Math.floor(v); }
    for (i = 0; i < 22; i++) { var a = i * 2.4, r = u * 0.34 * Math.sqrt(i), h = u * (i < 5 ? 1.50 + 0.14 * rn(i) : Math.max(0.05, 1.50 - r / u * 0.80 + 1.0 * (rn(i) - 0.45))), g = 0.30 + 0.20 * rn(i + 40), px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r, w = u * (0.34 + 0.14 * rn(i + 9)); g *= 0.95; S.ring(px, pz, y - u * 3.2, y + h * 0.62, w * 1.35, w * 1.02, [g, g * 0.95, g * 0.87], 5, rn(i) * 6); S.ring(px, pz, y + h * 0.62, y + h, w * 1.02, w * (i < 5 ? 0.8 : 0.34), [g * 1.1, g * 1.05, g * 0.96], 5, rn(i) * 6); }
    var b = y + u * 1.62, L = u * 0.78, M = u * 0.50, ST = [0.46, 0.44, 0.40], RD = [0.30, 0.075, 0.045], GN = [0.06, 0.20, 0.16], TL = [0.44, 0.075, 0.035]; S.box(x, z, b - u * 0.5, b + u * 0.10, L * 1.15, M * 1.2, ST); S.box(x, z, b + u * 0.10, b + u * 0.56, L * 0.86, M * 0.84, [0.55, 0.48, 0.38]);
    [-0.86, -0.3, 0.3, 0.86].forEach(function (k) { [-1, 1].forEach(function (s) { S.ring(x + L * k, z + s * M * 0.9, b + u * 0.10, b + u * 0.58, u * 0.05, u * 0.05, RD, 6); }); }); S.box(x, z, b + u * 0.55, b + u * 0.66, L * 0.95, M * 0.96, GN);
    // 처마 끝이 살짝 들린 지붕
    var e0 = b + u * 0.64, top = b + u * 1.22, N = 10, X = L * 1.34, Z = M * 1.55, rx = L * 0.72; function eave(t) { return e0 + u * 0.16 * Math.pow(Math.abs(t), 3); }
    [-1, 1].forEach(function (s) { for (var k = 0; k < N; k++) { var t0 = k / N * 2 - 1, t1 = (k + 1) / N * 2 - 1, A = [x + X * t0, eave(t0), z + s * Z], B = [x + X * t1, eave(t1), z + s * Z], m0 = [x + mix(X, rx, 0.5) * t0, mix(e0, top, 0.42), z + s * Z * 0.5], m1 = [x + mix(X, rx, 0.5) * t1, mix(e0, top, 0.42), z + s * Z * 0.5], C = [x + rx * t1, top, z], D = [x + rx * t0, top, z]; S.quad(A, B, m1, m0, TL, n3([0, 1, s * 0.55])); S.quad(m0, m1, C, D, TL, n3([0, 0.8, s])); S.quad(A, B, [B[0], e0 - u * 0.04, z + s * Z * 0.6], [A[0], e0 - u * 0.04, z + s * Z * 0.6], GN, [0, -1, 0]); } var q = s * X; S.tri([x + q, eave(1), z - Z], [x + q, eave(1), z + Z], [x + s * rx, top, z], TL, n3([s, 0.9, 0])); });
    S.box(x, z, top - u * 0.02, top + u * 0.09, rx * 1.05, u * 0.05, [0.30, 0.30, 0.30]);
  }
  function mix(a, b, k) { return a + (b - a) * k; }
  // 바위산: 이름으로 아는 산은 정해 두고, 나머지는 실제 비탈이 얼마나 가파른지로 정함
  var ROCKY = { '설악산': 1, '북한산': 1, '백운대': 1, '인수봉': 1, '만경대': 1, '도봉산': 1, '월출산': 1, '대둔산': 1, '마이산': 1, '인왕산': 0.95, '관악산': 0.9, '불암산': 0.9, '주왕산': 0.9, '수락산': 0.85, '속리산': 0.85, '월악산': 0.8, '가야산': 0.8, '청량산': 0.8, '황석산': 0.8, '희양산': 0.9, '도락산': 0.8, '계룡산': 0.7, '천관산': 0.7, '금정산': 0.65, '팔공산': 0.6, '감악산': 0.55, '북악산': 0.5, '한라산': 0.3, '지리산': 0.2, '남산': 0.1, '태백산': 0.15, '소백산': 0.1, '덕유산': 0.15, '오대산': 0.1, '청계산': 0.1, '아차산': 0.35 };
  function rocky(g, steep, m) { var k = ROCKY[g.name];
    // 지도에 바위가 그려진 산은 그 자리를 따르고, 나머지 비탈은 약하게. 안 그려진 산은 목록, 목록에도 없으면 경사를 절반만 믿음
    if (m) return k == null ? Math.max(0.12, Math.min(0.5, (steep - 0.05) / 0.25 * 0.5)) * (1 - 0.3 * m.lev) : k * (1 - 0.35 * m.lev - 0.25 * Math.min(1, m.pct / 4)); return k == null ? Math.max(0.2, Math.min(1, (steep - 0.05) / 0.25)) : k; }
  function n3(v) { var l = Math.hypot(v[0], v[1], v[2]); return v.map(function (x) { return x / l; }); }
  // L 해의 방향, Cs 햇빛, Ca 하늘에서 오는 빛, Ch 지평선, Cz 하늘 꼭대기, Cg 해 둘레
  var MOOD = {
    day: { L: n3([-0.72, 0.60, -0.10]), Cs: [3.1, 2.85, 2.45], Ca: [0.42, 0.56, 0.78], Ch: [0.52, 0.72, 0.95], Cz: [0.045, 0.17, 0.50], Cg: [0.55, 0.45, 0.30], snow: 0, bg: '#0F1B22' },
    dusk: { L: n3([-0.86, 0.235, 0.34]), Cs: [4.3, 2.0, 0.82], Ca: [0.52, 0.47, 0.74], Ch: [0.95, 0.44, 0.25], Cz: [0.06, 0.08, 0.25], Cg: [1.5, 0.55, 0.14], snow: 0, bg: '#171019' },
    snow: { L: n3([-0.80, 0.40, 0.05]), Cs: [3.9, 3.5, 2.95], Ca: [0.34, 0.52, 0.90], Ch: [0.42, 0.62, 0.90], Cz: [0.018, 0.075, 0.28], Cg: [0.40, 0.34, 0.28], snow: 1, bg: '#0B1624' }
  };
  // 하루: 해가 오른쪽(동쪽)에서 떠서 왼쪽(서쪽)으로 짐. 산맥을 북쪽으로 날아가는 카메라 기준 실제 방향
  var SUNS = [n3([0.90, 0.17, 0.36]), n3([0.66, 0.50, -0.10]), n3([-0.66, 0.46, -0.08]), n3([-0.88, 0.20, 0.36])], DAYL = null;
  var AIR = [
    { k: 0.00, L: SUNS[0], Cs: [2.5, 1.45, 1.05], Ca: [0.42, 0.44, 0.78], Ch: [0.92, 0.56, 0.52], Cz: [0.07, 0.11, 0.34], Cg: [1.3, 0.60, 0.32], w: [1, 0, 0, 0, 0], bg: [22, 22, 38] },
    { k: 0.17, L: SUNS[0], Cs: [3.7, 2.35, 1.5], Ca: [0.46, 0.52, 0.80], Ch: [0.86, 0.68, 0.62], Cz: [0.06, 0.14, 0.42], Cg: [1.1, 0.62, 0.34], w: [1, 0, 0, 0, 0], bg: [20, 24, 36] },
    { k: 0.33, L: SUNS[1], Cs: [3.3, 2.95, 2.4], Ca: [0.42, 0.56, 0.80], Ch: [0.55, 0.72, 0.93], Cz: [0.045, 0.17, 0.48], Cg: [0.6, 0.48, 0.32], w: [0, 1, 0, 0, 0], bg: [15, 27, 34] },
    { k: 0.50, L: [-0.72, 0.60, -0.10], Cs: [3.1, 2.85, 2.45], Ca: [0.42, 0.56, 0.78], Ch: [0.52, 0.72, 0.95], Cz: [0.045, 0.17, 0.50], Cg: [0.55, 0.45, 0.30], w: [0, 0, 0, 0, 1], bg: [15, 27, 34] },
    { k: 0.68, L: SUNS[2], Cs: [3.5, 2.75, 2.0], Ca: [0.44, 0.52, 0.76], Ch: [0.66, 0.68, 0.78], Cz: [0.05, 0.15, 0.44], Cg: [0.9, 0.55, 0.28], w: [0, 0, 1, 0, 0], bg: [20, 24, 32] },
    { k: 0.86, L: SUNS[3], Cs: [4.3, 2.0, 0.82], Ca: [0.52, 0.47, 0.74], Ch: [0.95, 0.44, 0.25], Cz: [0.06, 0.08, 0.25], Cg: [1.5, 0.55, 0.14], w: [0, 0, 0, 1, 0], bg: [23, 16, 25] },
    { k: 1.00, L: SUNS[3], Cs: [1.7, 0.72, 0.55], Ca: [0.34, 0.36, 0.68], Ch: [0.56, 0.30, 0.36], Cz: [0.03, 0.04, 0.16], Cg: [0.9, 0.30, 0.16], w: [0, 0, 0, 1, 0], bg: [14, 12, 26] }];
  function air(k) { k = Math.max(0, Math.min(1, k)); for (var i = 0; i < AIR.length - 2 && k > AIR[i + 1].k; i++); var a = AIR[i], b = AIR[i + 1], u = (k - a.k) / (b.k - a.k); u = u * u * (3 - 2 * u); function m(n) { return a[n].map(function (v, j) { return v + (b[n][j] - v) * u; }); } var w = m('w'); return { L: n3(m('L')), Cs: m('Cs'), Ca: m('Ca'), Ch: m('Ch'), Cz: m('Cz'), Cg: m('Cg'), sw: w.slice(0, 4), s0: w[4], snow: 0, bg: m('bg') }; }
  // 이어 붙는 무늬: rg 기울기, b 높낮이, a 나무 머리
  function noise(n) {
    var h = new Float32Array(n * n), a = new Uint8Array(n * n * 4), sd = 7, i, j, k; function rn() { sd = (sd * 16807) % 2147483647; return sd / 2147483647; }
    for (var f = 4, am = 0.5; f <= 128; f *= 2, am *= 0.56) { var g = new Float32Array(f * f); for (k = 0; k < g.length; k++) g[k] = rn(); for (j = 0; j < n; j++) for (i = 0; i < n; i++) { var x = i / n * f, y = j / n * f, a0 = x | 0, b0 = y | 0, u = x - a0, v = y - b0, a1 = (a0 + 1) % f, b1 = (b0 + 1) % f; u = u * u * u * (u * (u * 6 - 15) + 10); v = v * v * v * (v * (v * 6 - 15) + 10); var p = g[b0 * f + a0], q = g[b0 * f + a1], r = g[b1 * f + a0], s = g[b1 * f + a1]; h[j * n + i] += am * (p + (q - p) * u + (r - p) * v + (p - q - r + s) * u * v); } }
    var lo = 1e9, hi = -1e9; h.forEach(function (v) { lo = Math.min(lo, v); hi = Math.max(hi, v); }); for (k = 0; k < h.length; k++) h[k] = (h[k] - lo) / (hi - lo);
    var m = 40, pt = []; for (k = 0; k < m * m; k++) pt.push([rn(), rn(), 0.55 + 0.45 * rn()]);
    for (j = 0; j < n; j++) for (i = 0; i < n; i++) { k = j * n + i; var X = i / n * m, Y = j / n * m, cx = X | 0, cy = Y | 0, best = 0; for (var dj = -1; dj <= 1; dj++) for (var di = -1; di <= 1; di++) { var c = pt[((cy + dj + m) % m) * m + (cx + di + m) % m], d = Math.hypot(cx + di + c[0] - X, cy + dj + c[1] - Y); best = Math.max(best, (1 - d * 1.15) * c[2]); }
      var gx = h[j * n + (i + 1) % n] - h[j * n + (i + n - 1) % n], gy = h[((j + 1) % n) * n + i] - h[((j + n - 1) % n) * n + i]; a[k * 4] = Math.max(0, Math.min(255, 127.5 + gx * 1500)); a[k * 4 + 1] = Math.max(0, Math.min(255, 127.5 + gy * 1500)); a[k * 4 + 2] = h[k] * 255; a[k * 4 + 3] = Math.max(0, Math.min(1, best)) * 255; }
    return a;
  }
  return { SUNS: SUNS, air: air, BV: BV, BF: BF, Solid: Solid, tower: tower, hall: hall, gwanak: gwanak, rocky: rocky, SV: SV, SF: SF, TV: TV, TF: TF, MOOD: MOOD, noise: noise };
})();
