/* 런말정산 — 기록을 불러오기 전 미리보기에 쓰는 예시 1년 기록 (실제 사람의 기록이 아님, 모양은 계산으로 만든 것)
   window.RMW_DEMO(연도) → /api/year 응답과 같은 모양 { data: [...], units: 'km' } */
window.RMW_DEMO = function (year) {
const TAU=Math.PI*2;
let seed=20261224;const R=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
const rr=(a,b)=>a+(b-a)*R(), cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const ez=x=>1-(1-cl(x))**3, io=x=>{x=cl(x);return x<.5?4*x*x*x:1-(-2*x+2)**3/2};

/* ---------- 예시 코스 만들기 ---------- */
// 강변·하천: 완만하게 휘는 길. 같은 길을 거리만 다르게 반복
function road(len,wig,h0){const p=[[0,0]];let h=h0,v=0;for(let i=0;i<len;i++){v=v*.93+rr(-1,1)*wig;h+=v;h+=(h0-h)*.03;const q=p[p.length-1];p.push([q[0]+Math.cos(h),q[1]+Math.sin(h)])}return p}
const rivers=[road(130,.022,-.25),road(130,.03,1.15),road(110,.035,-2.5)];
const blobs=[0,1,2].map(()=>{const a=[2,3,4,5].map(k=>[k,rr(.05,.2)/Math.sqrt(k-1),rr(0,TAU)]);const sq=rr(.6,.9),ro=rr(0,3);return Array.from({length:91},(_,i)=>{const t=i/90*TAU;let r=1;for(const[k,m,f]of a)r+=m*Math.cos(k*t+f);const x=r*Math.cos(t),y=r*Math.sin(t)*sq;return[x*Math.cos(ro)-y*Math.sin(ro),x*Math.sin(ro)+y*Math.cos(ro)]})});
const jit=(p,a)=>{let x=0,y=0;return p.map(q=>{x=x*.8+rr(-a,a);y=y*.8+rr(-a,a);return[q[0]+x,q[1]+y]})};
function river(km){const b=rivers[R()<.55?0:R()<.6?1:2],n=Math.round(cl(km/22,.25,1)*(b.length-1)),o=jit(b.slice(0,n+1),.12),k=jit(b.slice(0,n+1),.12).reverse().map(q=>[q[0]+.5,q[1]+.7]);return o.concat(k)}
function track(){const p=[],L=5+Math.floor(R()*4);for(let l=0;l<L;l++){const d=rr(0,.07);for(let i=0;i<44;i++){const t=i/44*TAU,c=Math.cos(t),s=Math.sin(t);p.push([(.5+d)*c,(s>0?.55:-.55)*Math.min(1,Math.abs(s)*4)+(.5+d)*s])}}return jit(p,.008)}
function city(){const g=.42,n=5+Math.floor(R()*3),c=[];for(let i=0;i<n;i++){const t=i/n*TAU,r=rr(1.6,4);c.push([Math.round(Math.cos(t)*r),Math.round(Math.sin(t)*r)])}
 const v=[];c.forEach((a,i)=>{const b=c[(i+1)%n];v.push(a);v.push(R()<.5?[a[0],b[1]]:[b[0],a[1]])});v.push(v[0]);
 const p=[];for(let i=0;i<v.length-1;i++){const a=v[i],b=v[i+1],m=Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])*4));for(let k=0;k<m;k++)p.push([a[0]+(b[0]-a[0])*k/m,a[1]+(b[1]-a[1])*k/m])}
 p.push(v[0]);const ro=p.map(q=>[q[0]*Math.cos(g)-q[1]*Math.sin(g),q[0]*Math.sin(g)+q[1]*Math.cos(g)]);return jit(ro,.02)}
function park(){const b=blobs[Math.floor(R()*3)],L=1+Math.floor(R()*3);let p=[];for(let i=0;i<L;i++)p=p.concat(jit(b,.008));return p}
function trail(){const n=130,p=[],a=rr(0,TAU),m=[1,2,3,5,8].map(k=>[k,rr(.1,.42)/Math.sqrt(k),rr(0,TAU),rr(0,TAU)]);for(let i=0;i<=n;i++){const t=i/n*TAU;let x=Math.cos(t+a),y=.7*Math.sin(t+a);for(const[k,r,f,g]of m){x+=r*Math.cos(k*t+f);y+=r*Math.sin(k*t+g)}p.push([x,y])}return jit(p,.035)}
function norm(p){let a=1e9,b=1e9,c=-1e9,d=-1e9;for(const[x,y]of p){a=Math.min(a,x);b=Math.min(b,y);c=Math.max(c,x);d=Math.max(d,y)}let z=0;for(const[x,y]of p)z=Math.max(z,Math.hypot(x-(a+c)/2,y-(b+d)/2));const s=.5/z;return p.map(([x,y])=>[(x-(a+c)/2)*s,(y-(b+d)/2)*s])}
const per=[13,12,16,18,17,15,13,14,18,20,17,13],runs=[];
per.forEach((n,m)=>{for(let i=0;i<n;i++){const u=R();let k,km,el,p;
 if(m===10&&i===2){k='race';km=42.2;el=210;p=river(22).concat(jit(rivers[1],.1).map(q=>[q[0]+4,q[1]-18]))}
 else if(m===3&&i===9){k='race';km=21.1;el=90;p=river(21)}
 else if(u<.42){km=rr(6,20);el=km*3;p=river(km)}
 else if(u<.49){km=rr(6,11);el=4;p=track()}
 else if(u<.73){km=rr(5,13);el=km*8;p=city()}
 else if(u<.87){km=rr(5,12);el=km*11;p=park()}
 else{km=rr(10,29);el=km*42;p=trail()}
 runs.push({m,day:Math.round((i+.5)/n*28)+1,km,el,sec:km*(el>km*30?540:338),p:norm(p)})}});
{const f=(2473-63.3)/(runs.reduce((s,r)=>s+r.km,0)-63.3);for(const r of runs)if(r.km!==42.2&&r.km!==21.1){r.km*=f;r.sec*=f;r.el*=f}}
const N=runs.length,best=runs.reduce((a,b)=>b.km>a.km?b:a);

// 시작 위치: 대부분 서울, 가끔 다른 지역 (지역 지도 미리보기용)
const spots=[[37.52,126.99],[37.52,126.99],[37.53,127.07],[37.52,126.93],[37.39,127.12],[37.52,126.99],[37.66,126.99],[35.16,129.16],[37.52,126.99],[33.36,126.53],[37.52,126.99],[37.75,128.88],[37.51,127.1]];
const hours=[6,6,7,6,19,6,8,20,6,7,19,6];
const p2=n=>String(n).padStart(2,'0');
return{units:'km',name:'',data:runs.map((r,i)=>{const c=spots[i*7%spots.length],s=r.km/300,k=Math.cos(c[0]*Math.PI/180);
 return{d:year+'-'+p2(r.m+1)+'-'+p2(Math.min(28,r.day)),t:p2(hours[i*5%hours.length])+':10',km:r.km,sec:Math.round(r.sec),elev:Math.round(r.el),sport:r.el>r.km*30?'trail_running':'running',start:c,maxEl:null,race:false,poly:null,track:r.p.map(q=>[c[0]-q[1]*s,c[1]+q[0]*s/k])}})};
};
