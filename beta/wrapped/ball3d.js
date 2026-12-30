/* DROP의 공을 유광 3D 구로 그림 (제이에스 결정: GLOSS). 떨어지고 부딪히는 움직임은 play.js의 계산을 그대로 받음
   RMW_BALL3D.draw(c, V, 모든 공, 지금 보이는 공, { tone, floor, key }) → 그렸으면 true, WebGL2가 없으면 false(평면 공으로 그림)
   공: { id, hero, x, y, R, ang(굴러간 각), tilt(앞으로 구른 각), sq(눌림), col:[r,g,b], decal(ctx, 반지름) }  코스·글자 그림은 한 장(아틀라스)에 모아 구에 입힘. key가 바뀌면 다시 만듦 */
(function () {
  'use strict';
  var S = null, dead = false, NB = 6;
  var VS = `#version 300 es
precision highp float;layout(location=0)in vec2 q;layout(location=1)in vec4 a;layout(location=2)in vec4 b;layout(location=3)in vec4 col;layout(location=4)in vec4 uv;
layout(location=5)in vec3 n0;layout(location=6)in vec3 n1;layout(location=7)in vec3 n2;layout(location=8)in vec3 n3;layout(location=9)in vec3 n4;layout(location=10)in vec3 n5;
uniform vec4 view;uniform float shade;out vec2 p;flat out vec4 B,C,U;flat out vec3 N0,N1,N2,N3,N4,N5;flat out float px;
void main(){float k=shade>.5?1.9:1.04;p=q*k;B=b;C=col;U=uv;N0=n0;N1=n1;N2=n2;N3=n3;N4=n4;N5=n5;vec2 s=vec2(1.+b.z*.8,1.-b.z);vec2 w=a.xy+vec2(0.,a.z*(1.-s.y))+p*vec2(1.,-1.)*a.z*s;if(shade>.5)w+=vec2(.32,.42)*a.z;px=1.5/(a.z*view.z*.5*a.w);gl_Position=vec4((w.x-view.x)*view.z-1.,1.-(w.y-view.y)*view.w,0.,1.);}`;
  var FS = `#version 300 es
precision highp float;in vec2 p;flat in vec4 B,C,U;flat in vec3 N0,N1,N2,N3,N4,N5;flat in float px;uniform sampler2D T;uniform float shade,tone;out vec4 o;
const vec3 L=normalize(vec3(-.46,.72,.62));
float box(vec3 r,vec3 c,vec3 u,vec3 v,vec2 s,float e){float d=dot(r,c);if(d<=0.)return 0.;vec3 h=r/d;vec2 q=abs(vec2(dot(h,u),dot(h,v)))-s;return smoothstep(e,-e,max(q.x,q.y));}
vec3 env(vec3 r,float e,float a){float y=r.y;vec3 k=mix(vec3(.10,.10,.12),vec3(.62,.66,.74),smoothstep(-.5,1.,y));k=mix(k,vec3(.03),smoothstep(-.1,-.7,y)*.8)*a;
 vec3 c1=normalize(vec3(-.52,.70,.55)),u1=normalize(cross(vec3(0,1,0),c1)),v1=cross(c1,u1);k+=vec3(2.6)*box(r,c1,u1,v1,vec2(.36,.24),e);
 vec3 c2=normalize(vec3(.85,.12,.38)),u2=normalize(cross(vec3(0,1,0),c2)),v2=cross(c2,u2);k+=vec3(.9,.95,1.05)*box(r,c2,u2,v2,vec2(.10,.52),e);
 return k;}
float occ(vec3 n,vec3 b){if(b.z<=0.)return 0.;vec3 d=vec3(b.xy,0.)-n;float l=length(d);return clamp(dot(n,d/l)*.5+.32,0.,1.)*min(1.,b.z*b.z/(l*l))*.62;}
float shd(vec3 n,vec3 b){if(b.z<=0.)return 1.;vec3 d=vec3(b.xy,0.)-n;float t=dot(d,L);if(t<=0.)return 1.;return mix(1.,smoothstep(b.z*.72,b.z*1.12,length(d-L*t)),.8);}
vec4 dec(vec3 n){float ang=acos(clamp(abs(n.z),0.,1.));vec2 d=length(n.xy)>1e-4?normalize(n.xy):vec2(0.);if(n.z<0.)d.x=-d.x;vec2 u=d*ang/1.28;if(abs(u.x)>.99||abs(u.y)>.99)return vec4(0.);vec2 t=U.xy+(u*vec2(1.,-1.)*.5+.5)*U.zw;return texture(T,t);}
vec3 rot(vec3 v){float c=cos(B.y),s=sin(B.y);v=vec3(v.x,v.y*c-v.z*s,v.y*s+v.z*c);c=cos(B.x);s=sin(B.x);return vec3(v.x*c-v.y*s,v.x*s+v.y*c,v.z);}
void main(){float r=length(p);
 if(shade>.5){float s=smoothstep(1.55,.55,r);o=vec4(0.,0.,0.,s*s*(tone>.5&&tone<1.5?.30:.55));return;}
 float A=smoothstep(1.+px*.5,1.-px*.5,r);if(A<=0.)discard;vec2 q=p/max(1.,r+1e-4);float z=sqrt(max(0.,1.-dot(q,q)));vec3 n=vec3(q,z),V=vec3(0,0,1);
 vec3 bn=n;vec4 d=dec(rot(n));float ink=d.a;vec3 ic=d.rgb/max(d.a,.001);
 {float e=max(.012,px*.9);float dx=dec(rot(normalize(n+vec3(e,0,0)))).a-ink,dy=dec(rot(normalize(n+vec3(0,e,0)))).a-ink;bn=normalize(n+vec3(dx,dy,0.)*.18);}
 float ao=1.-min(.86,occ(n,N0)+occ(n,N1)+occ(n,N2)+occ(n,N3)+occ(n,N4)+occ(n,N5));float sh=shd(n,N0)*shd(n,N1)*shd(n,N2)*shd(n,N3)*shd(n,N4)*shd(n,N5);
 vec3 base=pow(C.rgb,vec3(2.2));ic=pow(ic,vec3(2.2));float nl=dot(bn,L),fr=pow(1.-z,4.);vec3 R=reflect(-V,bn),k;
 float up=.5+.5*bn.y;vec3 amb=mix(vec3(.20,.19,.22),vec3(.62,.66,.74),up)*ao;
 vec3 al=mix(base,ic,ink);float df=max(0.,nl)*sh;k=al*(amb*.85+vec3(1.28,1.22,1.13)*df)+al*base*.12;
 k+=(env(R,.05,.16)*.05+env(R,.05,1.)*.62*fr)*mix(.35,1.,ao)+vec3(1.)*pow(max(0.,dot(R,L)),220.)*sh*1.5;
 k=k*(1.+k*.10)/(1.+k*.32);o=vec4(pow(max(k,0.),vec3(1./2.2)),1.)*A;}`;
  function init() {
    var cv = document.createElement('canvas'), gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'high-performance' }); if (!gl) return null;
    var pr = gl.createProgram();[[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]].forEach(function (q) { var s = gl.createShader(q[0]); gl.shaderSource(s, q[1]); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(pr, s); }); gl.linkProgram(pr);
    var U = {};['view', 'shade', 'tone', 'T'].forEach(function (k) { U[k] = gl.getUniformLocation(pr, k); }); var va = gl.createVertexArray(); gl.bindVertexArray(va); var q = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, q); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    var ib = gl.createBuffer(), F = 16 + NB * 3; gl.bindBuffer(gl.ARRAY_BUFFER, ib); var off = 0;[4, 4, 4, 4].concat(Array(NB).fill(3)).forEach(function (n, i) { gl.enableVertexAttribArray(i + 1); gl.vertexAttribPointer(i + 1, n, gl.FLOAT, false, F * 4, off * 4); gl.vertexAttribDivisor(i + 1, 1); off += n; });
    return { cv: cv, gl: gl, pr: pr, U: U, va: va, ib: ib, F: F, tex: null, key: '' };
  }
  function atlas(L, key) { // 공마다 코스·날짜 그림을 한 장에 모음. 큰 공은 크게
    if (S.key === key) return; S.key = key; var W = 2048, big = L.filter(function (b) { return b.hero; }).length ? 640 : 0, n = L.length, cell = 320; function fits(c) { var x = 0, y = 0, k = 0; var cols = Math.floor(W / c), rows = Math.floor((W - big) / c); return cols * rows >= n; } while (cell > 24 && !fits(cell)) cell -= 4;
    var cv = document.createElement('canvas'); cv.width = cv.height = W; var x = cv.getContext('2d'), cols = Math.floor(W / cell), i = 0; S.rect = {}; L.forEach(function (b) { var s, X, Y; if (b.hero) { s = big; X = 0; Y = W - big; } else { s = cell; X = i % cols * cell; Y = Math.floor(i / cols) * cell; i++; } x.save(); x.beginPath(); x.rect(X, Y, s, s); x.clip(); x.translate(X + s / 2, Y + s / 2); b.decal(x, s / 2 / 1.095); x.restore(); S.rect[b.id] = [X / W, Y / W, s / W, s / W]; });
    var gl = S.gl; if (S.tex) gl.deleteTexture(S.tex); S.tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, S.tex); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }
  function draw(c, V, all, on, o) { // all: 모든 공(그림을 미리 만듦), on: 지금 나와 있는 공
    if (dead) return false; try { if (S && S.gl.isContextLost()) S = null; if (!S) S = init(); } catch (e) { console.warn('ball3d', e); S = null; } if (!S) { dead = true; return false; } if (!all.length) return true; var gl = S.gl, m = c.getTransform(), W = Math.min(2160, Math.round(V.w * m.a)), H = Math.round(W * V.h / V.w); if (S.cv.width !== W || S.cv.height !== H) { S.cv.width = W; S.cv.height = H; }
    atlas(all, o.key); var F = S.F, D = new Float32Array(on.length * F);
    on.forEach(function (b, i) {
      var k = i * F, r = S.rect[b.id]; D.set([b.x, b.y, b.R, W, b.ang, b.tilt, b.sq || 0, 0, b.col[0], b.col[1], b.col[2], 1, r[0], r[1], r[2], r[3]], k);
      var N = []; for (var j = 0; j < on.length; j++) { var p = on[j], far = b.R * 1.9 + p.R; if (j === i || Math.abs(p.x - b.x) > far || Math.abs(p.y - b.y) > far) continue; var dx = (p.x - b.x) / b.R, dy = (b.y - p.y) / b.R, q = p.R / b.R, g = Math.hypot(dx, dy) - q; if (g < 1.9) N.push([g - 1 - (dy > 0 ? 0.35 : 0), dx, dy, q]); } if (o.floor != null) { var fy = (o.floor - b.y) / b.R; if (fy < 1.6) N.push([fy - 1, 0, -(fy + 2.4), 2.4]); }
      N.sort(function (a, b) { return a[0] - b[0]; }).slice(0, NB).forEach(function (q, j) { D.set([q[1], q[2], q[3]], k + 16 + j * 3); });
    });
    gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.useProgram(S.pr); gl.bindVertexArray(S.va); gl.bindBuffer(gl.ARRAY_BUFFER, S.ib); gl.bufferData(gl.ARRAY_BUFFER, D, gl.DYNAMIC_DRAW); gl.bindTexture(gl.TEXTURE_2D, S.tex); gl.uniform1i(S.U.T, 0); gl.uniform4f(S.U.view, V.x, V.y, 2 / V.w, 2 / V.h); gl.uniform1f(S.U.tone, o.tone === 'white' ? 1 : o.tone === 'gray' ? 2 : 0); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    [1, 0].forEach(function (s) { gl.uniform1f(S.U.shade, s); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, on.length); }); c.drawImage(S.cv, V.x, V.y, V.w, V.h); return true;
  }
  window.RMW_BALL3D = { draw: draw };
})();
