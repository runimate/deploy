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
precision highp float;layout(location=0)in vec3 a;layout(location=1)in vec2 b;layout(location=2)in float tp;layout(location=3)in vec4 c;layout(location=4)in vec2 s;uniform mat4 M;uniform vec3 E;out vec3 P;out vec2 G,S;out vec4 K;out float R,D;
void main(){P=vec3(a.x,a.z,a.y);G=b;R=tp;K=c;S=s;D=distance(P,E);gl_Position=M*vec4(P,1.);}`;
  var TF = COM + `in vec3 P;in vec2 G,S;in vec4 K;in float R,D;uniform float pull,wide,zend;out vec4 o;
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
 float rock=smoothstep(1.05,1.75,sl+(ra.b-.5)*1.5+max(R,0.)*3.2+hi*.45);
 // 잔 굴곡
 vec2 bf=(n2.rg-.5)*.7+(n3.rg-.5)*1.3+(n5.rg-.5)*1.1,br=(ra.rg-.5)*1.7+(rb.rg-.5)*1.5;
 vec2 g=G+mix(bf*mix(1.,.45,hi),br,rock);vec3 N=normalize(vec3(-g.x,1.,-g.y));
 // 숲: 나무 머리(a)마다 밝기가 다르고 사이는 어두움
 float near=1.-smoothstep(1.2,3.2,D),cr=mix(n3.a,n5.a,.55*near+.15),v0=texture(T,R2*P.xz*2.3+.7).b,v=v0*.45+n3.b*.30+n5.b*.25,v2=texture(T,R3*P.xz*6.1+.2).b*.6+n5.g*.4;
 vec3 pine=vec3(.026,.050,.024),leaf=mix(vec3(.050,.076,.027),vec3(.104,.122,.044),v2);
 vec3 fall=mix(mix(vec3(.27,.060,.022),vec3(.34,.145,.030),smoothstep(.36,.56,v)),vec3(.34,.235,.055),smoothstep(.50,.72,v2));
 vec3 bud=mix(mix(vec3(.085,.13,.035),vec3(.15,.19,.06),v2),vec3(.34,.23,.215),smoothstep(.56,.66,v)*.75);
 leaf=mix(leaf,fall,aut*.92);leaf=mix(leaf,bud,spr);leaf=mix(leaf,mix(vec3(.085,.066,.05),vec3(.13,.10,.075),v2),win*.9);
 vec3 tree=mix(pine,leaf,smoothstep(.36,.58,n4.b*.35+v0*.35+n5.b*.30));tree*=mix(.34,1.5,cr);
 vec3 mead=mix(vec3(.10,.115,.035),vec3(.20,.155,.07),clamp(aut+win+n2.b*.5-.1,0.,1.));
 vec3 stone=mix(vec3(.17,.155,.135),vec3(.36,.33,.29),ra.b*.6+rb.b*.4);stone*=mix(.55,1.1,smoothstep(.3,.6,rb.a));
 vec3 c=mix(mix(tree,mead,hi*.85),stone,rock);
 // 눈: 평평한 곳과 높은 곳에 쌓이고, 절벽과 나무 사이로 바탕이 드러남
 float sn=win*smoothstep(.42,.70,N.y*.75+(n-.5)*.7+alt*.07+snow*.16);sn*=mix(1.,mix(.22,1.,smoothstep(.55,.18,cr)),(1.-hi)*(1.-rock)*.92);sn*=1.-rock*smoothstep(.40,.66,rb.b*.5+ra.b*.5+sl*.10)*.85;float fw=(1.-hi)*(1.-rock)*smoothstep(.02,.12,P.y);sn*=1.-fw*(.12+.70*smoothstep(.60,.40,n4.b*.3+v0*.4+n3.b*.3))*smoothstep(.10,.55,cr+.2)*.9;sn*=mix(.70,1.,snow);
 c=mix(c,vec3(.72,.75,.80),sn);N=normalize(mix(N,N0,sn*.35));
 // 빛: 해(그림자) + 하늘 + 땅에서 되비친 빛
 float nl=dot(N,L),sh=S.x,ao=mix(.38,1.,clamp(S.y,0.,1.))*clamp(1.+R*2.2,.55,1.2);
 float di=clamp(mix(nl,nl*.8+.2,(1.-rock)*.5),0.,1.)*sh;
 vec3 lit=Cs*di*mix(ao,1.,.5)+Ca*(.55+.45*N.y)*ao*1.15+Cs*vec3(.9,.85,.7)*.045*max(0.,-N.x*L.x+.4)*ao;
 c*=lit;c+=Cs*pow(max(dot(reflect(V,N),L),0.),18.)*.05*sh*(rock*.6+sn*1.5);
 c+=c*pow(clamp(1.+dot(N0,V),0.,1.),4.)*pow(max(dot(V,L),0.),3.)*3.*sh;
 // 공기: 멀수록 하늘빛. 골짜기엔 옅은 안개, 가장자리는 구름바다로 잠김
 float fo=1.-exp(-pow(D/(far*1.22),1.7)*exp(-max(P.y-.2,0.)*.55));c=mix(c,haze(V),fo);
 float m=(cn(P.xz*3.+7.)-.5)*.34,ex=smoothstep(mix(2.35,1.35,pull)+wide,mix(3.15,2.5,pull)+wide,abs(P.x)+m*2.2),ez=max(smoothstep(zend-1.5,zend-.3,P.z+m*2.),1.-smoothstep(-1.3,-.3,P.z+m*2.)),e=max(ex,ez);
 float lv=yc+e*1.15+mix(.015,.030,pull),mi=smoothstep(lv+.11,lv-.06,P.y+m*.55)*mix(smoothstep(.9,3.4,D)*.72,1.,max(pull*.80,e));
 float t=(E.y-yc)/max(-V.y,1e-3);vec2 cp=t>0.&&t<80.?mix(P.xz,E.xz+V.xz*t,.5):P.xz;c=mix(c,mix(sea(cp),haze(V),1.-exp(-D/(far*2.6))),mi);
 o=vec4(tone(c),1.);}`;
  function n3(v) { var l = Math.hypot(v[0], v[1], v[2]); return v.map(function (x) { return x / l; }); }
  // L 해의 방향, Cs 햇빛, Ca 하늘에서 오는 빛, Ch 지평선, Cz 하늘 꼭대기, Cg 해 둘레
  var MOOD = {
    day: { L: n3([-0.72, 0.60, -0.10]), Cs: [3.1, 2.85, 2.45], Ca: [0.42, 0.56, 0.78], Ch: [0.52, 0.72, 0.95], Cz: [0.045, 0.17, 0.50], Cg: [0.55, 0.45, 0.30], snow: 0, bg: '#0F1B22' },
    dusk: { L: n3([-0.86, 0.235, 0.34]), Cs: [4.3, 2.0, 0.82], Ca: [0.52, 0.47, 0.74], Ch: [0.95, 0.44, 0.25], Cz: [0.06, 0.08, 0.25], Cg: [1.5, 0.55, 0.14], snow: 0, bg: '#171019' },
    snow: { L: n3([-0.80, 0.40, 0.05]), Cs: [3.9, 3.5, 2.95], Ca: [0.34, 0.52, 0.90], Ch: [0.42, 0.62, 0.90], Cz: [0.018, 0.075, 0.28], Cg: [0.40, 0.34, 0.28], snow: 1, bg: '#0B1624' }
  };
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
  return { SV: SV, SF: SF, TV: TV, TF: TF, MOOD: MOOD, noise: noise };
})();
