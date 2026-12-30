window.initAQHomeFX = function() {

const RM = matchMedia('(prefers-reduced-motion:reduce)').matches;

const $ = (s, r = document) => r.querySelector(s);

const $$ = (s, r = document) => [...r.querySelectorAll(s)];

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

const ss = x => { x = clamp(x); return x * x * (3 - 2 * x); };

// --- Block 3 ---
try {

(function(){const cv=document.getElementById('bg3d');if(!cv||getComputedStyle(cv).display==='none'||!window.THREE)return;if(cv._aq3d){if(cv._aqRestart)cv._aqRestart();return}cv._aq3d=1;let ok=false;try{ok=!RM&&window.THREE&&!!document.createElement('canvas').getContext('webgl')}catch(e){}
if(!ok){document.body.classList.add('static');return}
const T=THREE,M=innerWidth<700,R=(a,b)=>a+Math.random()*(b-a);
const sc=new T.Scene();sc.fog=new T.FogExp2(0x050f1d,.014);const cam=new T.PerspectiveCamera(55,1,.1,300);
const rd=new T.WebGLRenderer({canvas:cv,antialias:!M,powerPreference:'high-performance'});rd.setPixelRatio(Math.min(devicePixelRatio,1.25));rd.setClearColor(0x050f1d,0);
const AD=T.AdditiveBlending;const DOT=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.45,'rgba(255,255,255,.6)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return new T.CanvasTexture(c)})();
// ZONE A: circuit board + data skyline
const A=new T.Group();sc.add(A);
const D8=[[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]].map(([x,z])=>{const l=Math.hypot(x,z);return[x/l,z/l]});
const sp=[],tr=[];for(let i=0;i<(M?100:190);i++){const sd=i%4,ln=R(-2.2,2.2);let x,z,d;if(!sd){x=2.4;z=ln;d=0}else if(sd==1){x=ln;z=2.4;d=2}else if(sd==2){x=-2.4;z=ln;d=4}else{x=ln;z=-2.4;d=6}
const p=[new T.Vector3(x,0,z)];for(let k=0,n=3+Math.floor(Math.random()*3);k<n;k++){const L=R(2,7);x+=D8[d][0]*L;z+=D8[d][1]*L;p.push(new T.Vector3(x,0,z));d=(d+(Math.random()<.5?1:7))%8}
const ln2=[0];let c=0;for(let k=1;k<p.length;k++){sp.push(p[k-1].x,0,p[k-1].z,p[k].x,0,p[k].z);c+=p[k].distanceTo(p[k-1]);ln2.push(c)}tr.push({p,l:ln2,t:c})}
const tg=new T.BufferGeometry();tg.setAttribute('position',new T.BufferAttribute(new Float32Array(sp),3));A.add(new T.LineSegments(tg,new T.LineBasicMaterial({color:0x2f6bff,transparent:true,opacity:.55})));
const gh=new T.GridHelper(90,90,0x16396b,0x0c2244);gh.position.y=-.05;gh.material.transparent=true;gh.material.opacity=.45;
const chip=new T.Mesh(new T.BoxGeometry(4,.3,4),new T.MeshBasicMaterial({color:0x0b2347}));A.add(chip);
const chipE=new T.LineSegments(new T.EdgesGeometry(chip.geometry),new T.LineBasicMaterial({color:0x7dd3fc}));A.add(chipE);const cg=new T.GridHelper(2.6,13,0x38bdf8,0x1d4f91);cg.position.y=.2;A.add(cg);
const PN=M?40:90,pu=[...Array(PN)].map(()=>({t:tr[Math.floor(Math.random()*tr.length)],s:0,v:R(2.5,6)}));pu.forEach(q=>q.s=R(0,q.t.t));
const pg=new T.BufferGeometry(),pa=new Float32Array(PN*3);pg.setAttribute('position',new T.BufferAttribute(pa,3));const pp=new T.Points(pg,new T.PointsMaterial({map:DOT,color:0x8be9ff,size:.5,transparent:true,blending:AD,depthWrite:false}));pp.frustumCulled=false;A.add(pp);
const bars=[];for(let x=-19;x<=19;x+=2.4)for(let z=-27;z<=-8;z+=2.4){if(M&&(bars.length%2))continue;const h=1+5.5*Math.exp(-((x-5)**2+(z+16)**2)/38)+3.5*Math.exp(-((x+9)**2+(z+14)**2)/26)+R(0,1.4);bars.push({x,z,h,ph:R(0,6),c:new T.Color().setHSL(.64-Math.min(1,(x+19)/38)*.08,.8,.55)})}
const bm=new T.InstancedMesh(new T.BoxGeometry(1,1,1).translate(0,.5,0),new T.MeshBasicMaterial({transparent:true,opacity:.2,depthWrite:false}),bars.length);bars.forEach((b,i)=>bm.setColorAt(i,b.c));bm.frustumCulled=false;
const ep=new Float32Array(bars.length*72),eg=new T.BufferGeometry();eg.setAttribute('position',new T.BufferAttribute(ep,3));const el=new T.LineSegments(eg,new T.LineBasicMaterial({color:0x7dd3fc,transparent:true,opacity:.5}));el.frustumCulled=false;
const EI=[0,1,1,2,2,3,3,0,4,5,5,6,6,7,7,4,0,4,1,5,2,6,3,7],dm=new T.Object3D();
// ZONE B: data canyon + falling streams
const B=new T.Group();B.position.z=-52;sc.add(B);
const bxm=new T.MeshBasicMaterial({color:0x061a33}),bxl=new T.LineBasicMaterial({color:0x22b8e6,transparent:true,opacity:.5});
for(let i=0;i<0;i++){const w=R(2,5),h=R(3,12),d=R(2,5),side=i%2?1:-1,m=new T.Mesh(new T.BoxGeometry(w,h,d),bxm);m.position.set(side*(R(4,30)),h/2-6,R(-16,14));B.add(m);const e=new T.LineSegments(new T.EdgesGeometry(m.geometry),bxl);e.position.copy(m.position);B.add(e)}
const FB=[];for(let x=-46;x<=46;x+=M?3.6:2.6)for(let z=-30;z<=22;z+=M?3.6:2.6)FB.push({x,z,h:.8+2.6*Math.abs(Math.sin(x*.21)*Math.cos(z*.27))+R(0,1.8),ph:R(0,6)});
const fbm=new T.InstancedMesh(new T.BoxGeometry(1,1,1).translate(0,.5,0),new T.MeshBasicMaterial({color:0x2f6bff,transparent:true,opacity:0,depthWrite:false}),FB.length);fbm.frustumCulled=false;fbm.visible=false;
const fbp=new Float32Array(FB.length*72),fbg=new T.BufferGeometry();fbg.setAttribute('position',new T.BufferAttribute(fbp,3));const fbl=new T.LineSegments(fbg,new T.LineBasicMaterial({color:0x7dd3fc,transparent:true,opacity:0}));fbl.frustumCulled=false;fbl.visible=false;
function fbUpd(t){const s=M?3:2.2;FB.forEach((b,k)=>{const h=b.h*(.8+.2*Math.sin(t*.6+b.ph));dm.position.set(b.x,-6,b.z);dm.scale.set(s*.82,h,s*.82);dm.updateMatrix();fbm.setMatrixAt(k,dm.matrix);const w=s*.41,x0=b.x-w,x1=b.x+w,z0=b.z-w,z1=b.z+w,y1=-6+h,C8=[[x0,-6,z0],[x1,-6,z0],[x1,-6,z1],[x0,-6,z1],[x0,y1,z0],[x1,y1,z0],[x1,y1,z1],[x0,y1,z1]];for(let e=0;e<24;e++){const v=C8[EI[e]],o=k*72+e*3;fbp[o]=v[0];fbp[o+1]=v[1];fbp[o+2]=v[2]}});fbm.instanceMatrix.needsUpdate=true;fbg.attributes.position.needsUpdate=true}fbUpd(0);
const RC=M?180:360,RN=14,rp=new Float32Array(RC*RN*3),rs=[];for(let c=0;c<RC;c++){const x=R(-46,46),z=R(-40,14);rs.push({v:R(2,6),y:R(0,18)});for(let k=0;k<RN;k++)rp.set([x,0,z],(c*RN+k)*3)}
const rg=new T.BufferGeometry();rg.setAttribute('position',new T.BufferAttribute(rp,3));const rn=new T.Points(rg,new T.PointsMaterial({map:DOT,color:0x4de2ff,size:.2,transparent:true,blending:AD,depthWrite:false}));rn.frustumCulled=false;B.add(rn);
const RX=[];for(let c=0;c<RC;c++)RX.push(rp[c*RN*3],rp[c*RN*3+2]);
// ZONE C: vortex + equations
const C=new T.Group();C.position.set(0,-3,-100);sc.add(C);const tilt=new T.Group();tilt.rotation.x=.55;C.add(tilt);const spin=new T.Group();tilt.add(spin);
const VN=M?2500:5000,vp=new Float32Array(VN*3),vc=new Float32Array(VN*3),c1=new T.Color(0xffffff),c2=new T.Color(0x38bdf8),c3=new T.Color(0x4f46e5),tc=new T.Color();
for(let i=0;i<VN;i++){const r=Math.pow(Math.random(),1.4)*16,an=(i%3)/3*6.283+r*.55+R(-.25,.25)*(1+r*.05);vp.set([Math.cos(an)*r,R(-.4,.4)*(1.2-r/18),Math.sin(an)*r],i*3);const k=r/16;if(k<.25)tc.copy(c1).lerp(c2,k/.25);else tc.copy(c2).lerp(c3,(k-.25)/.75);vc.set([tc.r,tc.g,tc.b],i*3)}
const vg=new T.BufferGeometry();vg.setAttribute('position',new T.BufferAttribute(vp,3));vg.setAttribute('color',new T.BufferAttribute(vc,3));spin.add(new T.Points(vg,new T.PointsMaterial({map:DOT,size:.14,vertexColors:true,transparent:true,opacity:.9,blending:AD,depthWrite:false})));
const gc=document.createElement('canvas');gc.width=gc.height=128;const gx=gc.getContext('2d'),gr=gx.createRadialGradient(64,64,0,64,64,64);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.25,'rgba(120,200,255,.5)');gr.addColorStop(1,'rgba(40,100,255,0)');gx.fillStyle=gr;gx.fillRect(0,0,128,128);
const gl=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(gc),blending:AD,depthWrite:false}));gl.scale.set(11,11,1);tilt.add(gl);
const eq=['∑','∫','π','√x','Δ','∞','E=mc²','f(x)','θ','λ','≈','∂','x²+y²','sin θ'];const eqs=eq.map((t,i)=>{const c=document.createElement('canvas');c.width=256;c.height=96;const x=c.getContext('2d');x.fillStyle='rgba(190,220,255,.9)';x.font='500 52px Inter,system-ui,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(t,128,48);const s=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(c),transparent:true,opacity:.55,depthWrite:false}));s.scale.set(3.4,1.3,1);const a=i/eq.length*6.283,r=R(8,18);s.position.set(Math.cos(a)*r,R(-1,5),Math.sin(a)*r);s.userData={a,r,y:s.position.y};return s});
// stars
const SN=M?500:1200,sa=new Float32Array(SN*3);for(let i=0;i<SN;i++)sa.set([R(-80,80),R(-30,40),R(-130,30)],i*3);const sg=new T.BufferGeometry();sg.setAttribute('position',new T.BufferAttribute(sa,3));sc.add(new T.Points(sg,new T.PointsMaterial({map:DOT,color:0x9ec5ff,size:.18,transparent:true,opacity:.7,depthWrite:false})));
// camera path
const ss=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)};
const K=[[[0,9.5,16],[0,0,-6]],[[0,5.5,-26],[0,-1,-52]],[[0,2.5,-80],[0,-3,-100]],[[0,4,-90],[0,-3,-100]]].map(([p,l])=>({p:new T.Vector3(...p),l:new T.Vector3(...l)}));
const BR=document.getElementById('browse'),FE=document.getElementById('featured');let hb=0,he=1,fh=0,BH=110;function pf(y){const f0=ss(y/tops[1]);if(y<=hb)return f0;if(y<=he)return fh+(y-hb)/(he-hb)*.05;return fh+.05+(1-fh-.05)*ss((y-he)/(tops[1]-he))}
const RK=document.getElementById('rankings');const HP=document.getElementById('help');const BU=document.getElementById('budget');let bk0=0,bkH=1,hk0=0,hkH=1,rk0=0,rkH=1,rkf=-1,fr=0;let tops=[0,1,2,3];function mt(){if(!RK||!HP||!BU||!BR||!FE)return;rk0=RK.offsetTop;rkH=RK.offsetHeight;hk0=HP.offsetTop;hkH=HP.offsetHeight;bk0=BU.offsetTop;bkH=BU.offsetHeight;const b=document.getElementById('budget'),h=document.getElementById('help');if(!b||!h)return;tops=[0,b.offsetTop,Math.max(b.offsetTop+50,h.offsetTop-innerHeight*.25),Math.max(h.offsetTop+100,document.documentElement.scrollHeight-innerHeight)];hb=Math.min(BR.offsetTop,tops[1]-200);he=Math.min(FE.offsetTop+FE.offsetHeight,tops[1]-60);if(he<hb+100)he=hb+100;fh=ss(hb/tops[1]);{const nv=document.getElementById('nv'),jt=document.querySelector('.jt');BH=Math.round((nv?nv.getBoundingClientRect().bottom:60)+(jt&&getComputedStyle(jt).display!=='none'?jt.getBoundingClientRect().height:0))}}
function rz(){rd.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();mt()}rz();addEventListener('resize',rz);addEventListener('load',mt);addEventListener('aq-relayout',mt);
rn.material.transparent=true;rn.visible=false;function rkSet(f){if(f===rkf)return;rkf=f;const on=f>.01;rn.visible=on;rn.material.opacity=f}
const cm=[];C.traverse(o=>{const m=o.material;if(m&&!cm.some(q=>q.m===m)){m.transparent=true;cm.push({m,o:m.opacity==null?1:m.opacity})}});let cgf=-1;function cSet(g){if(g===cgf)return;cgf=g;C.visible=false;cm.forEach(q=>q.m.opacity=q.o*g)}cSet(0);cam.position.copy(K[0].p);const lk=K[0].l.clone(),tp=new T.Vector3(),tl=new T.Vector3();let mx=0,my=0,last=0,lastRaf=0;addEventListener('mousemove',e=>{mx=e.clientX/innerWidth-.5;my=e.clientY/innerHeight-.5},{passive:true});
function a(n){if(!cv.isConnected){cv._aqLoopRunning=false;return}cv._aqLoopRunning=true;requestAnimationFrame(a);if(document.hidden||document.documentElement.classList.contains('bgwait'))return;if(scrollY>innerHeight*1.2)return;if(n-lastRaf<32)return;lastRaf=n;const t=n/1000,dt=Math.min(t-last,.05);last=t;
const y=scrollY;let i=0;while(i<2&&y>=tops[i+1])i++;let f=ss((y-tops[i])/(tops[i+1]-tops[i]));if(i===0)f=pf(y);tp.lerpVectors(K[i].p,K[i+1].p,f);tl.lerpVectors(K[i].l,K[i+1].l,f);tp.x+=mx*3+Math.sin(t*.2)*.8;tp.y-=my*1.4;cam.position.lerp(tp,.06);lk.lerp(tl,.06);cam.lookAt(lk);
// pulses
pu.forEach((q,k)=>{q.s+=q.v*dt;if(q.s>q.t.t){q.t=tr[Math.floor(Math.random()*tr.length)];q.s=0}let j=1;while(j<q.t.l.length-1&&q.s>q.t.l[j])j++;const u=(q.s-q.t.l[j-1])/(q.t.l[j]-q.t.l[j-1]||1),P=q.t.p;pa[k*3]=P[j-1].x+(P[j].x-P[j-1].x)*u;pa[k*3+1]=.08;pa[k*3+2]=P[j-1].z+(P[j].z-P[j-1].z)*u});pg.attributes.position.needsUpdate=true;
// bars
0&&bars.forEach((b,k)=>{const h=b.h*(.75+.25*Math.sin(t*.7+b.ph));dm.position.set(b.x,0,b.z);dm.scale.set(1.8,h,1.8);dm.updateMatrix();bm.setMatrixAt(k,dm.matrix);const x0=b.x-.9,x1=b.x+.9,z0=b.z-.9,z1=b.z+.9,C8=[[x0,0,z0],[x1,0,z0],[x1,0,z1],[x0,0,z1],[x0,h,z0],[x1,h,z0],[x1,h,z1],[x0,h,z1]];for(let e=0;e<24;e++){const v=C8[EI[e]],o=k*72+e*3;ep[o]=v[0];ep[o+1]=v[1];ep[o+2]=v[2]}});bm.instanceMatrix.needsUpdate=true;eg.attributes.position.needsUpdate=true;
// rain (skip forced layout reflows when hero-only)
chip.visible=chipE.visible=cg.visible=false;bm.visible=el.visible=false;
// vortex
spin.rotation.y=t*.07;eqs.forEach((s,k)=>{s.position.y=s.userData.y+Math.sin(t*.6+k)*.5});
rd.render(sc,cam)}
cv._aqRestart=()=>{rz();if(!cv._aqLoopRunning){cv._aqLoopRunning=true;requestAnimationFrame(a)}};
cv._aqLoopRunning=true;requestAnimationFrame(a)})();

} catch(e) { console.warn('FX block 3:', e); }

// --- Block 5 ---
try {
(function(){const b=document.getElementById("mb"),n=document.querySelector(".nl");if(!b||!n)return;b.addEventListener("click",()=>setTimeout(()=>b.setAttribute("aria-expanded",n.classList.contains("open")),0));n.addEventListener("click",e=>{if(e.target.closest("a"))setTimeout(()=>b.setAttribute("aria-expanded","false"),0)})})();
} catch(e) { console.warn('FX block 5:', e); }

// --- Block 6 ---
try {

/* v53: hero face = the supplied reference image, animated (depth parallax, tile shimmer, scan, glowing eye, data pulses) */
(function(){
const cv=document.getElementById('hc2');if(!cv)return;if(cv._aqHc2)return;cv._aqHc2=1;const box=cv.parentNode,RM=matchMedia('(prefers-reduced-motion:reduce)').matches;
const IW=736,IH=1130,OFY=100;
const ov=document.createElement('canvas');box.appendChild(ov);const ox2=ov.getContext('2d');
let gl=null;try{gl=cv.getContext('webgl',{antialias:false,alpha:true,premultipliedAlpha:true})}catch(e){}
let c2=null;if(!gl)c2=cv.getContext('2d');
const img=new Image();let ready=false;
let W=0,H=0,dpr=1,sc=1,ofx=0,ofy=0,vis=true,mx=0,my=0,sx=0,sy=0,T0=performance.now(),prog,U={},tex;
function size(){if(!box.isConnected)return;const r=box.getBoundingClientRect();if(!r.width||!r.height)return;dpr=Math.min(devicePixelRatio||1,1.5);W=Math.max(1,r.width);H=Math.max(1,r.height);[cv,ov].forEach(c=>{c.width=Math.round(W*dpr);c.height=Math.round(H*dpr)});ox2.setTransform(dpr,0,0,dpr,0,0);sc=Math.min(W/IW,H/IH);ofx=(W-IW*sc)/2;ofy=(H-IH*sc)/2;if(gl)gl.viewport(0,0,cv.width,cv.height)}
if('ResizeObserver'in window){new ResizeObserver(()=>{if(ready)size()}).observe(box)}
const FS=`precision highp float;uniform sampler2D uT;uniform vec2 uR;uniform vec4 uB;uniform vec2 uM;uniform float uT0,uEnt,uFl0,uFl[6];
const vec2 IS=vec2(736.,1130.);
float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1.,0.)),f.x),mix(hs(i+vec2(0.,1.)),hs(i+vec2(1.,1.)),f.x),f.y);}
float bx(vec2 p,vec4 b){vec2 d=abs(p-b.xy)-b.zw;return smoothstep(0.,5.,max(d.x,d.y));}
float lm(vec3 c){return dot(c,vec3(.25,.45,.5));}
void main(){
 vec2 fp=vec2(gl_FragCoord.x,uR.y-gl_FragCoord.y);
 vec2 p=(fp-uB.xy)/uB.z;
 float t=uT0;
 float hm=smoothstep(440.,520.,p.y)*(1.-smoothstep(900.,990.,p.y))*smoothstep(130.,200.,p.x)*(1.-smoothstep(540.,600.,p.x));
 float d=0.;
 for(int i=0;i<8;i++){float a=float(i)*.785;d+=lm(texture2D(uT,(p+vec2(cos(a),sin(a))*10.)/IS).rgb);}
 d=smoothstep(.08,.4,d/8.)*hm;
 vec2 sh=vec2(sin(t*.55)*9.+uM.x*26.,sin(t*.8)*2.5+uM.y*12.+sin(t*1.1)*1.8)*d;
 vec2 io=vec2(0.);
 vec3 col=texture2D(uT,(p-sh-io)/IS).rgb;
 float er=bx(p,vec4(217.,99.,24.,34.))*bx(p,vec4(371.,51.,38.,24.))*bx(p,vec4(515.,75.,36.,25.))*bx(p,vec4(289.,183.,31.,35.))*bx(p,vec4(339.,292.,38.,34.))*bx(p,vec4(452.,238.,42.,41.));
 col=mix(min(texture2D(uT,(p+vec2(-85.,0.))/IS).rgb,texture2D(uT,(p+vec2(85.,0.))/IS).rgb),col,er);
 float l=lm(col);
 float br=smoothstep(.3,.75,l);
 // light flowing over the tiles
 float fl=vn(p/60.+vec2(t*.12,-t*.3));
 col*=1.+hm*(fl-.5)*.7;
 // tile sparkle
 vec2 cell=floor(p/9.);float h=hs(cell);float tw=pow(.5+.5*sin(t*2.4+h*60.),12.);
 col+=hm*br*tw*vec3(.12,.42,.6)*.5;
 // scan band sweeping the face
 float sy=450.+mod(t*95.,620.);
 float bd=(p.y-sy)/20.;float band=exp(-bd*bd);
 col+=hm*band*vec3(.08,.3,.6)*(.15+l*1.3);
 // eyes
 vec2 e1=vec2(285.,665.),e2=vec2(200.,682.);
 float g1=exp(-dot(p-e1,p-e1)/(2.*26.*26.)),g2=exp(-dot(p-e2,p-e2)/(2.*30.*30.));
 float pulse=.1+.06*sin(t*3.1)+uFl0*.28;
 col+=vec3(.2,.95,.9)*g1*pulse+vec3(.1,.7,1.)*g2*(pulse*.8);
 col*=1.+uFl0*.14*hm;
 // streaks along the vertical lines
 float outer=smoothstep(190.,235.,abs(p.x-360.));
 float st=pow(.5+.5*sin(p.y*.011-t*.9+p.x*.045),14.);
 col+=outer*st*smoothstep(.2,.55,l)*vec3(.1,.35,.85)*.9;
 col*=uEnt;
 float al=smoothstep(.19,.34,max(col.r,max(col.g,col.b)));
 gl_FragColor=vec4(col*al,al);
}`;
function initGL(){
 const sh=(ty,src)=>{const s=gl.createShader(ty);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw gl.getShaderInfoLog(s);return s};
 prog=gl.createProgram();gl.attachShader(prog,sh(gl.VERTEX_SHADER,'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'));gl.attachShader(prog,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw gl.getProgramInfoLog(prog);gl.useProgram(prog);
 const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);const a=gl.getAttribLocation(prog,'a');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
 ['uT','uR','uB','uM','uT0','uEnt','uFl0','uFl'].forEach(n=>U[n]=gl.getUniformLocation(prog,n));
 tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,img);
 [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]].forEach(q=>gl.texParameteri(gl.TEXTURE_2D,q[0],q[1]));
 gl.uniform1i(U.uT,0);
}
/* circuit paths, in the reference image's own pixel coordinates */
const PA=[
 [[217,248],[217,322],[272,377],[272,452],[325,502],[356,530],[362,551]],
 [[291,326],[291,418],[327,455],[327,502],[362,551]],
 [[368,181],[368,312],[389,332],[389,472],[367,495],[362,551]],
 [[467,201],[424,245],[424,300],[394,329],[389,332]],
 [[452,386],[452,419],[367,495],[362,551]],
 [[341,436],[341,470],[367,495],[362,551]]].map(P=>{const L=[0];for(let i=1;i<P.length;i++)L.push(L[i-1]+Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]));return{P,L,T:L[L.length-1]}});
const TR=PA.map((p,i)=>({u:Math.random(),sp:.2+Math.random()*.1}));
const MO=[...Array(22)].map(()=>({x:150+Math.random()*430,y:600+Math.random()*460,v:12+Math.random()*22,s:.6+Math.random()*1.3,ph:Math.random()*6}));
function at(pa,u){const r=u*pa.T;let k=1;while(k<pa.P.length-1&&r>pa.L[k])k++;const f=(r-pa.L[k-1])/((pa.L[k]-pa.L[k-1])||1),a=pa.P[k-1],b=pa.P[k];return[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f]}
const X=x=>ofx+x*sc,Y=y=>ofy+(y-OFY)*sc;

/* education + management icons: each slot flips between an education icon and a management icon */
const GP=(d)=>new Path2D(d);
const GL=[
 /* cap */ c=>{c.fill(GP('M0-13L21-4 0 5-21-4Z'));c.stroke(GP('M0-13L21-4 0 5-21-4Z'));c.stroke(GP('M-12 1V10Q0 17 12 10V1M21-4V9'))},
 /* briefcase */ c=>{const p=GP('M-19-8H19V14H-19Z');c.fill(p);c.stroke(p);c.stroke(GP('M-7-8V-13H7V-8M-19 1H19'));c.fill(GP('M-3-2H3V4H-3Z'))},
 /* book */ c=>{const p=GP('M0-8Q-10-14-21-10V11Q-10 7 0 13Q10 7 21 11V-10Q10-14 0-8Z');c.fill(p);c.stroke(p);c.stroke(GP('M0-8V13'))},
 /* calendar */ c=>{const p=GP('M-17-12H17V16H-17Z');c.fill(p);c.stroke(p);c.stroke(GP('M-17-4H17M-8-17V-9M8-17V-9'));[[-9,3],[0,3],[9,3],[-9,10],[0,10]].forEach(q=>c.fillRect(q[0]-2.5,q[1]-2,5,4))},
 /* trophy */ c=>{const p=GP('M-10-14H10V-4Q10 7 0 9Q-10 7-10-4Z');c.fill(p);c.stroke(p);c.stroke(GP('M-10-10H-18Q-18-1-9 1M10-10H18Q18-1 9 1M0 9V15M-8 17H8'))},
 /* target */ c=>{[17,11,5].forEach((r,i)=>{c.beginPath();c.arc(0,0,r,0,7);i==2?c.fill():c.stroke()});c.stroke(GP('M0 0L16-16M10-16H16V-10'))},
 /* school */ c=>{const p=GP('M-21-4L0-18 21-4Z');c.fill(p);c.stroke(p);const q=GP('M-16-4V15H16V-4');c.stroke(q);c.stroke(GP('M-4 15V6H4V15'));c.fillRect(-12,2,5,5);c.fillRect(7,2,5,5)},
 /* growth chart */ c=>{c.fillRect(-17,2,7,13);c.fillRect(-4,-4,7,19);c.fillRect(9,-11,7,26);c.stroke(GP('M-19-4L-6-12 2-6 17-17M10-17H17V-10'))},
 /* certificate */ c=>{const p=GP('M-21-14H21V10H-21Z');c.fill(p);c.stroke(p);c.stroke(GP('M-14-6H6M-14 0H0'));c.beginPath();c.arc(12,5,6,0,7);c.fill();c.stroke();c.stroke(GP('M9 10L8 18 12 15 16 18 15 10'))},
 /* org chart */ c=>{c.fillRect(-7,-17,14,9);c.fillRect(-20,6,13,10);c.fillRect(7,6,13,10);c.stroke(GP('M0-8V-1M-13-1H13M-13-1V6M13-1V6'))},
 /* team */ c=>{[[0,-9,6],[-14,-5,4.5],[14,-5,4.5]].forEach(q=>{c.beginPath();c.arc(q[0],q[1],q[2],0,7);c.fill();c.stroke()});c.fill(GP('M-9 14Q0 0 9 14Z'));c.stroke(GP('M-9 14Q0 0 9 14Z'));c.stroke(GP('M-20 10Q-14 2-8 6M20 10Q14 2 8 6'))},
 /* clipboard */ c=>{const p=GP('M-13-14H13V17H-13Z');c.fill(p);c.stroke(p);c.fill(GP('M-6-18H6V-11H-6Z'));c.stroke(GP('M-7-3L-4 0 1-5M-7 7L-4 10 1 5M5-2H9M5 8H9'))}];
const SL=[[217,199,0,1],[371,143,2,3],[515,175,4,5],[289,283,6,7],[339,392,8,9],[452,338,10,11]];
function drawIcons(t,ent,FLraw){
 SL.forEach((s,i)=>{
  const per=7,ph=((t+i*1.15)%per)/per,fq=ph<.07?ph/.07:-1;let which=Math.floor((t+i*1.15)/per)%2,sxk=1;
  if(fq>=0){sxk=Math.abs(Math.cos(fq*Math.PI));if(fq>.5)which=1-which}
  const g=GL[s[2+(which?1:0)]],fy=Math.sin(t*1.2+i*1.3)*5,fl=FLraw[i]||0,pu=.5+.5*Math.sin(t*2+i);
  ox2.save();ox2.translate(X(s[0]),Y(s[1]+fy));ox2.scale(sc,sc);ox2.globalAlpha=ent;
  if(fl>0){const q=1-fl;ox2.strokeStyle='rgba(130,210,255,'+(.8*fl)+')';ox2.lineWidth=2.4;ox2.beginPath();ox2.arc(0,0,33+q*34,0,7);ox2.stroke()}
  ox2.shadowColor='#3d8bff';ox2.shadowBlur=(14+18*fl+6*pu)*Math.max(.7,sc*1.6);
  ox2.fillStyle='rgba(8,34,92,.82)';ox2.strokeStyle='rgba(110,185,255,'+(.65+.3*fl)+')';ox2.lineWidth=2.2;ox2.beginPath();ox2.arc(0,0,33,0,7);ox2.fill();ox2.stroke();
  ox2.shadowBlur=0;ox2.save();ox2.scale(.82*sxk,.82);
  ox2.fillStyle='rgba(60,140,255,'+(.4+.25*fl)+')';ox2.strokeStyle='rgb('+(165+80*fl|0)+','+(215+30*fl|0)+',255)';ox2.lineWidth=2.8;ox2.lineCap='round';ox2.lineJoin='round';
  g(ox2);ox2.restore();ox2.restore()})}
let last=0;
function frame(now){
 const t=RM?3.4:Math.max(0,(now-T0)/1000),dt=Math.max(0,Math.min(.05,t-last));last=t;
 sx+=(mx-sx)*.06;sy+=(my-sy)*.06;
 const ent=RM?1:Math.min(1,t/0.45);
 /* overlay: pulses, hub, ripples, motes */
 ox2.clearRect(0,0,W,H);ox2.globalCompositeOperation='lighter';
 const FL=[];let hubF=0;
 PA.forEach((pa,i)=>{const u=RM?.5:(t*TR[i].sp+TR[i].u)%1;FL[i]=RM?0:Math.max(0,1-u*6);if(u>.9)hubF+=(u-.9)*10;
  for(let k=0;k<18;k++){const q=Math.max(0,u-k*.014),p=at(pa,q),a=(1-k/18);ox2.fillStyle='rgba(120,215,255,'+(.75*a*a*ent)+')';ox2.beginPath();ox2.arc(X(p[0]),Y(p[1]),(1.8+(k?0:1.6))*Math.max(.7,sc*1.6),0,7);ox2.fill()}
  const p=at(pa,u);ox2.save();ox2.shadowColor='#8fe8ff';ox2.shadowBlur=20;ox2.fillStyle='rgba(240,253,255,'+ent+')';ox2.beginPath();ox2.arc(X(p[0]),Y(p[1]),3.2*Math.max(.8,sc*1.6),0,7);ox2.fill();ox2.restore()});
 hubF=Math.min(1,hubF);
 {const hx=X(362),hy=Y(551),p=(t*.6)%1;ox2.save();ox2.shadowColor='#7fe3ff';ox2.shadowBlur=14+16*hubF;ox2.fillStyle='rgba(214,247,255,'+(.8*ent)+')';ox2.beginPath();ox2.arc(hx,hy,(3+hubF*2.5)*Math.max(.8,sc*1.5),0,7);ox2.fill();ox2.restore();
  ox2.strokeStyle='rgba(127,227,255,'+(.45*(1-p)*ent)+')';ox2.lineWidth=1.2;ox2.beginPath();ox2.arc(hx,hy,(5+p*26)*Math.max(.8,sc*1.5),0,7);ox2.stroke()}
 for(let k=0;k<2;k++){const p=((t*.33+k*.5)%1);ox2.strokeStyle='rgba(100,185,255,'+(.42*(1-p)*ent)+')';ox2.lineWidth=1.4;ox2.beginPath();ox2.ellipse(X(368),Y(1135),(40+p*190)*sc,(40+p*190)*sc*.16,0,0,7);ox2.stroke()}
 MO.forEach(m=>{if(!RM){m.y-=m.v*dt;if(m.y<540)m.y=1080+Math.random()*30}const a=Math.min(1,(1080-m.y)/90,(m.y-540)/90);if(a<=0)return;ox2.fillStyle='rgba(140,215,255,'+(.55*a*ent)+')';ox2.beginPath();ox2.arc(X(m.x+Math.sin(t*.8+m.ph)*6),Y(m.y),m.s*Math.max(.8,sc*1.6),0,7);ox2.fill()});
 ox2.globalCompositeOperation='source-over';drawIcons(t,ent,FL);
 if(gl){gl.uniform2f(U.uR,cv.width,cv.height);gl.uniform4f(U.uB,ofx*dpr,ofy*dpr,sc*dpr,0);gl.uniform2f(U.uM,sx,sy);gl.uniform1f(U.uT0,t);gl.uniform1f(U.uEnt,ent);gl.uniform1f(U.uFl0,hubF);gl.uniform1fv(U.uFl,new Float32Array(FL.length?FL:[0,0,0,0,0,0]));gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}
 else if(c2){c2.setTransform(dpr,0,0,dpr,0,0);c2.clearRect(0,0,W,H);c2.globalAlpha=ent;c2.drawImage(img,ofx,ofy,IW*sc,IH*sc);c2.globalAlpha=1}
 if(!RM)requestAnimationFrame(loop)}
function loop(n){if(!box.isConnected)return;if(vis&&!document.hidden)frame(n);else requestAnimationFrame(loop)}
box.addEventListener('pointermove',e=>{const r=box.getBoundingClientRect();mx=(e.clientX-r.left)/r.width-.5;my=(e.clientY-r.top)/r.height-.5});
box.addEventListener('pointerleave',()=>{mx=0;my=0});
if('IntersectionObserver'in window)new IntersectionObserver(e=>{vis=e[0].isIntersecting}).observe(box);
img.onload=()=>{try{if(gl)initGL()}catch(e){console.warn(e);gl=null;c2=null;try{cv.getContext('2d')}catch(_){}}
 size();addEventListener('resize',size);ready=true;if(!gl&&!c2){c2=cv.getContext('2d')}T0=performance.now();if(RM)frame(0);else requestAnimationFrame(loop)};
img.src='/images/fx-map.webp';
})();

} catch(e) { console.warn('FX block 6:', e); }

// --- Block 7 (handled without forced reflow in Block 12) ---

// --- Block 8 ---
try {

/* hearts, FAQ accordion, constellation background */
document.addEventListener('click',e=>{const h=e.target.closest('.tk-h');if(h){e.preventDefault();h.classList.toggle('on')}});
(function(){const all=[...document.querySelectorAll('#faq details')];all.forEach(d=>d.addEventListener('toggle',()=>{if(d.open)all.forEach(o=>{if(o!==d)o.open=false})}))})();
(function(){const sec=document.getElementById('about'),cv=document.getElementById('net');if(!sec||!cv)return;const cx=cv.getContext('2d'),rm=matchMedia('(prefers-reduced-motion:reduce)').matches;let W=0,H=0,N=[],vis=false,run=false,mx=-999,my=-999;
function size(){if(!sec.isConnected)return;const r=sec.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2);W=r.width;H=r.height;cv.width=Math.round(W*d);cv.height=Math.round(H*d);cx.setTransform(d,0,0,d,0,0);const n=Math.round(Math.min(90,Math.max(24,W*H/17000)));N=[];for(let i=0;i<n;i++)N.push({x:Math.random()*W,y:Math.random()*H,vx:(Math.random()-.5)*.28,vy:(Math.random()-.5)*.28,r:Math.random()*1.5+1,g:Math.random()<.18});draw()}
function draw(){cx.clearRect(0,0,W,H);const L=Math.min(160,Math.max(90,W/8));cx.lineWidth=1;for(let i=0;i<N.length;i++){const a=N[i];for(let j=i+1;j<N.length;j++){const b=N[j],dx=a.x-b.x,dy=a.y-b.y,d=dx*dx+dy*dy;if(d<L*L){cx.strokeStyle='rgba(120,165,240,'+((1-Math.sqrt(d)/L)*.4).toFixed(3)+')';cx.beginPath();cx.moveTo(a.x,a.y);cx.lineTo(b.x,b.y);cx.stroke()}}}
for(const a of N){const c=a.g?'216,179,106':'110,210,255',g=cx.createRadialGradient(a.x,a.y,0,a.x,a.y,a.r*4);g.addColorStop(0,'rgba('+c+',.8)');g.addColorStop(1,'rgba('+c+',0)');cx.fillStyle=g;cx.beginPath();cx.arc(a.x,a.y,a.r*4,0,6.283);cx.fill();cx.fillStyle='rgb('+c+')';cx.beginPath();cx.arc(a.x,a.y,a.r*.8,0,6.283);cx.fill()}}
function step(){if(!vis){run=false;return}for(const a of N){a.x+=a.vx;a.y+=a.vy;if(a.x<0||a.x>W)a.vx*=-1;if(a.y<0||a.y>H)a.vy*=-1;const dx=a.x-mx,dy=a.y-my,d=dx*dx+dy*dy;if(d<16000){const f=1-d/16000;a.x+=dx/(Math.sqrt(d)+1)*f*1.2;a.y+=dy/(Math.sqrt(d)+1)*f*1.2}}draw();requestAnimationFrame(step)}
addEventListener('resize',()=>requestAnimationFrame(size));addEventListener('aq-relayout',()=>requestAnimationFrame(size));
sec.addEventListener('pointermove',e=>{const r=sec.getBoundingClientRect();mx=e.clientX-r.left;my=e.clientY-r.top});sec.addEventListener('pointerleave',()=>{mx=my=-999});
new IntersectionObserver(es=>{vis=es[0].isIntersecting;if(vis){if(!W||!H)size();if(!rm&&!run){run=true;requestAnimationFrame(step)}}}).observe(sec);
})();

} catch(e) { console.warn('FX block 8:', e); }

// --- Block 9 ---
try {
(function(){
/* v24: centre the Find-your-path block between the sticky nav and the bottom of the screen */
function centre(e){
 var a=e.target.closest('a[href="#eligibility"]');if(!a)return;
 if(innerWidth<=900)return;
 var box=document.querySelector('#eligibility .el');if(!box)return;
 e.preventDefault();
 var nv=document.getElementById('nv'),jt=document.querySelector('.jt');
 var top=(nv?nv.offsetHeight:60)+(jt?jt.offsetHeight:46);
 var r=box.getBoundingClientRect(),vis=innerHeight-top;
 var y=scrollY+r.top-top-Math.max(0,(vis-r.height)/2);
 scrollTo({top:Math.max(0,y),behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});
}
document.addEventListener('click',centre);
})();
} catch(e) { console.warn('FX block 9:', e); }

// --- Block 10 ---
try {
(function(){
/* v24b: "Why us" reveals on scroll progress, so jump links must land where the content is fully shown */
function go(){
 var z=document.getElementById('why');if(!z)return;
 if(document.body.classList.contains('nopin')){z.scrollIntoView({behavior:'smooth'});return}
 var nv=document.getElementById('nv'),jt=document.querySelector('.jt');
 var y=z.getBoundingClientRect().top+scrollY+(z.offsetHeight-innerHeight)*0.78;
 scrollTo({top:Math.max(0,y),behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});
}
document.addEventListener('click',function(e){var a=e.target.closest('a[href="#why"]');if(!a)return;e.preventDefault();go()});
if(location.hash==='#why')addEventListener('load',function(){if(!window.__aqRestoredReloadScroll)setTimeout(go,400)});
})();
} catch(e) { console.warn('FX block 10:', e); }

// --- Block 11 ---
try {
(function(){
/* v25: second nav — drag to slide on desktop, highlight + auto-centre the current section */
var jt=document.querySelector('.jt');if(!jt)return;
var down=false,sx=0,sl=0,moved=false;
jt.addEventListener('pointerdown',function(e){if(e.pointerType!=='mouse')return;down=true;moved=false;sx=e.clientX;sl=jt.scrollLeft});
addEventListener('pointermove',function(e){if(!down)return;var d=e.clientX-sx;if(Math.abs(d)>4){moved=true;jt.classList.add('drag')}if(moved)jt.scrollLeft=sl-d});
addEventListener('pointerup',function(){down=false;setTimeout(function(){jt.classList.remove('drag')},0)});
jt.addEventListener('click',function(e){if(moved){e.preventDefault();e.stopPropagation();moved=false}},true);
var links=[].slice.call(jt.querySelectorAll('a')),secs=links.map(function(a){return document.querySelector(a.getAttribute('href'))}),cur=-1;
function spy(){var mid=innerHeight*.4,idx=-1;for(var i=0;i<secs.length;i++){var s=secs[i];if(!s)continue;var r=s.getBoundingClientRect();if(r.top<=mid&&r.bottom>mid)idx=i}
 if(idx===cur)return;cur=idx;links.forEach(function(a,i){a.classList.toggle('on',i===idx)});
 if(idx>-1&&!down){var a=links[idx];jt.scrollTo({left:a.offsetLeft-(jt.clientWidth-a.offsetWidth)/2,behavior:'smooth'})}}
addEventListener('scroll',spy,{passive:true});addEventListener('load',spy);spy();
})();
} catch(e) { console.warn('FX block 11:', e); }

// --- Block 12 ---
try {
(function(){
/* v27: keep --nvh / --jh equal to the real bar heights at all times (fixes the gap between the two navs) */
var nv=document.getElementById('nv'),jt=document.querySelector('.jt'),root=document.documentElement;
var nvhTimer=0;
function set(){if(!nv||!nv.isConnected)return;var a=nv.getBoundingClientRect().height,b=jt?jt.getBoundingClientRect().height:46;
 root.style.setProperty('--nvh',a+'px');root.style.setProperty('--jh',b+'px')}
function schedSet(){if(!nvhTimer)nvhTimer=requestAnimationFrame(function(){nvhTimer=0;set()})}
schedSet();if(window.ResizeObserver&&nv){var ro=new ResizeObserver(schedSet);ro.observe(nv);if(jt)ro.observe(jt)}
addEventListener('resize',schedSet);addEventListener('load',schedSet);document.fonts&&document.fonts.ready.then(schedSet);
/* gentle snap only while the visitor is inside the three route panels */
var P=document.getElementById('paths'),B=document.getElementById('browse'),on=false;
function sn(){if(!P||!B)return;var y=scrollY,a=P.offsetTop-120,b=B.offsetTop-innerHeight*.4,v=y>=a&&y<=b;if(v!==on){on=v;root.classList.toggle('snap-on',v)}}
addEventListener('scroll',sn,{passive:true});addEventListener('resize',function(){requestAnimationFrame(sn)});requestAnimationFrame(sn);
})();
} catch(e) { console.warn('FX block 12:', e); }

// --- Block 13 ---
try {
(function(){
/* anchors: no scroll-snap interference while jumping; Journey lands exactly where its stage locks (step 1) */
var root=document.documentElement,st=document.createElement('style');st.textContent='html.no-snap,html.no-snap.snap-on{scroll-snap-type:none!important}';document.head.appendChild(st);
function target(){var s=document.getElementById('journey');return s?Math.round(s.getBoundingClientRect().top+scrollY)+1:0}
function watch(fix){root.classList.add('no-snap');setTimeout(function(){root.classList.remove('no-snap')},200)}
document.addEventListener('click',function(e){var a=e.target.closest('a[href^="#"]');if(!a||a.getAttribute('href')==='#')return;
 var nl=document.getElementById('nl');
 if(a.getAttribute('href')==='#journey'){e.preventDefault();if(nl)nl.classList.remove('open');root.classList.add('no-snap');
  scrollTo({top:target(),behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});watch(true)}
 else watch(false)},true)})();
} catch(e) { console.warn('FX block 13:', e); }

// --- Block 14 ---
try {
(function(){
/* v43: every navigation link lands with its section starting exactly under the two bars, and re-checks until the page stops shifting */
var root=document.documentElement,RMQ=matchMedia('(prefers-reduced-motion:reduce)'),st=document.createElement('style');
st.textContent='html.aq-go,html.aq-go.snap-on{scroll-snap-type:none!important}';document.head.appendChild(st);
var cur=null,timer=0,t0=0,lastY=-1,still=0,fixes=0,watching=false;
function bars(){var nv=document.getElementById('nv'),jt=document.querySelector('.jt');return Math.round((nv?nv.getBoundingClientRect().bottom:60)+(jt&&getComputedStyle(jt).display!=='none'?jt.getBoundingClientRect().height:0))}
function yFor(el){if(el.id==='top')return 0;var r=Math.round(el.getBoundingClientRect().top+scrollY);return Math.max(0,el.classList.contains('hz')?r:r-bars())}
function tgt(id){return id==='faq'?(document.getElementById('about')||document.getElementById(id)):document.getElementById(id)}
function jump(y){root.style.scrollBehavior='auto';scrollTo(0,y);root.style.scrollBehavior=''}
function stop(){watching=false;cur=null;root.classList.remove('aq-go')}
function check(){
  stop();
}
function go(el,instant){
  cur=el;fixes=0;still=0;lastY=-1;t0=performance.now();watching=true;root.classList.add('aq-go');
  var y=yFor(el);
  if(instant||RMQ.matches)jump(y);else scrollTo({top:y,behavior:'smooth'});
  requestAnimationFrame(check);
}
['wheel','touchstart','keydown'].forEach(function(ev){addEventListener(ev,function(e){if(watching&&(ev!=='keydown'||[32,33,34,35,36,38,40].indexOf(e.keyCode)>-1))stop()},{passive:true})});
addEventListener('aq-relayout',function(){if(watching&&cur){var ty=yFor(cur);if(Math.abs(scrollY-ty)>1&&still>2)jump(ty)}});
document.addEventListener('click',function(e){
  var a=e.target.closest&&e.target.closest('a[href^="#"]');if(!a)return;
  var h=a.getAttribute('href');if(!h||h==='#'||h==='#journey'||h==='#why')return;
  var el=tgt(h.slice(1));if(!el)return;
  e.preventDefault();e.stopPropagation();
  var nl=document.getElementById('nl'),mb=document.getElementById('mb');
  if(nl)nl.classList.remove('open');if(mb)mb.setAttribute('aria-expanded','false');
  go(el);try{history.replaceState(null,'',h)}catch(x){}
},true);
addEventListener('load',function(){if(window.__aqRestoredReloadScroll)return;var h=location.hash.slice(1);if(h&&h!=='journey'&&h!=='why'){var el=tgt(h);if(el)setTimeout(function(){go(el,true)},1500)}});
})();
} catch(e) { console.warn('FX block 14:', e); }

// --- Block 15 ---
try {
(function(){if(document.body.classList.contains('aq-home-light'))return;const cv=document.getElementById('zc3');if(!cv||getComputedStyle(cv).display==='none')return;const cx=cv.getContext('2d'),RM=matchMedia('(prefers-reduced-motion:reduce)').matches;
let W=0,H=0,dpr=1,op=0;function rs(){dpr=Math.min(devicePixelRatio||1,1.5);W=innerWidth;H=innerHeight;cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);cx.setTransform(dpr,0,0,dpr,0,0)}rs();addEventListener('resize',rs);
const R=85,CW=1.5*R,RH=Math.sqrt(3)*R;
function hs(a,b,c){let h=(a*374761393+b*668265263+c*2147483)|0;h=(h^(h>>>13))*1274126177|0;return((h^(h>>>16))>>>0)/4294967295}
const ST=[];for(let i=0;i<16;i++)ST.push({x:Math.random(),l:.2+Math.random()*.35,s:.05+Math.random()*.08,o:Math.random()});
const PR=[];for(let i=0;i<70;i++)PR.push({x:Math.random(),y:Math.random(),s:.01+Math.random()*.02,p:Math.random()*6.28,r:.8+Math.random()*1.6});
function plane(t,sg){const k=W/1000,dz=t*55,sh=Math.floor(dz/RH),off=dz%RH;
for(let r=0;r<30;r++){const zb=300+r*RH-off;for(let q=-30;q<=30;q++){const z=zb+(q&1?RH/2:0),x=q*CW;if(z<230)continue;const f=700/z;if(Math.abs(x)*f*k>W*.62)continue;const id=hs(q,r+sh,sg),fa=Math.max(0,1-(z-300)/3400)*(sg>0?1:.55);if(fa<.02)continue;
cx.beginPath();for(let i=0;i<6;i++){const a=i/6*6.283,zz=z+Math.sin(a)*R*.93,xx=x+Math.cos(a)*R*.93,ff=700/Math.max(zz,60);const X=W/2+xx*ff*k,Y=H*.5+sg*330*ff*k;i?cx.lineTo(X,Y):cx.moveTo(X,Y)}cx.closePath();
const lit=id>.84,tw=.5+.5*Math.sin(t*.9+id*40);
if(lit){cx.fillStyle='rgba(40,110,255,'+(fa*(.16+.22*tw))+')';cx.fill()}
cx.strokeStyle=lit?'rgba(120,210,255,'+(fa*(.5+.4*tw))+')':(id>.5?'rgba(77,141,255,'+fa*.34+')':'rgba(110,170,255,'+fa*.22+')');cx.lineWidth=lit?1.4:1;cx.stroke()}}}
function draw(t){cx.clearRect(0,0,W,H);const g=cx.createRadialGradient(W/2,H*.5,10,W/2,H*.5,W*.55);g.addColorStop(0,'rgba(60,130,255,.22)');g.addColorStop(1,'rgba(60,130,255,0)');cx.fillStyle=g;cx.fillRect(0,0,W,H);
plane(t,1);plane(t,-1);
ST.forEach(s=>{const x=s.x*W,h=s.l*H,y=H-((t*s.s+s.o)%1.3)*H*1.2+h*.2;const gr=cx.createLinearGradient(0,y,0,y+h);gr.addColorStop(0,'rgba(77,170,255,0)');gr.addColorStop(1,'rgba(77,170,255,.35)');cx.fillStyle=gr;cx.fillRect(x,y,1.3,h);cx.save();cx.shadowColor='#7fe3d6';cx.shadowBlur=10;cx.fillStyle='#bff5ee';cx.fillRect(x-.6,y+h-2,2.4,3);cx.restore()});
PR.forEach(p=>{const y=((p.y-t*p.s)%1+1)%1,a=.25+.5*Math.sin(t*1.4+p.p);cx.fillStyle='rgba(150,220,255,'+Math.max(0,a)*.8+')';cx.beginPath();cx.arc(p.x*W,y*H,p.r,0,7);cx.fill()})}
const ss=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
function ov(id){const e=document.getElementById(id);if(!e)return 0;const r=e.getBoundingClientRect(),vh=innerHeight;return Math.max(0,Math.min(r.bottom,vh)-Math.max(r.top,0))/vh}
let loopActive=false,lastHex=0;
function upd(){const g=Math.round(ss(Math.max(ov('help'),ov('blogs'))*1.6-.1)*50)/50;if(g!==op){op=g;cv.style.opacity=g}if(op>.01&&!RM&&!loopActive){loopActive=true;requestAnimationFrame(loop)}}
function loop(n){if(op<=.01){loopActive=false;return}if(n-lastHex>=32&&!document.hidden&&!document.documentElement.classList.contains('bgwait')){lastHex=n;draw(n/1000)}requestAnimationFrame(loop)}
addEventListener('scroll',upd,{passive:true});addEventListener('resize',upd,{passive:true});
upd();if(RM)draw(2);
})();

} catch(e) { console.warn('FX block 15:', e); }

// --- Block 16 ---
try {
(function(){
var q=function(s){return document.querySelector(s)},qa=function(s){return document.querySelectorAll(s)};
qa('#exams .xc').forEach(function(e,i){e.style.setProperty('--i',i)});
qa('#journey .dots li').forEach(function(e,i){e.style.setProperty('--i',i)});
qa('#journey .jr>div:first-child>*').forEach(function(e,i){e.style.setProperty('--k',i)});
function watch(el,sec,th){if(!el||!sec)return;if(!('IntersectionObserver' in window)){sec.classList.add('aq-in');return}
 new IntersectionObserver(function(es,o){if(es[0].isIntersecting){sec.classList.add('aq-in');o.disconnect()}},{threshold:th}).observe(el)}
watch(q('#exams .hz-vp'),q('#exams'),.3);
watch(q('#journey .jr'),q('#journey'),.3);
})();
} catch(e) { console.warn('FX block 16:', e); }

// --- Block 17: Core Parallax, Pin (#journey), Horizontal (#exams), Clip-Path Zoom (#why), Counters & Tilt ---
try {
(function(){
  const RM=matchMedia('(prefers-reduced-motion:reduce)').matches;
  const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
  const clamp=x=>Math.max(0,Math.min(1,x)),ss=x=>{x=clamp(x);return x*x*(3-2*x)};

  function tilt(){$$('.tk,.xc,#eligibility .res').forEach(e=>{if(e._t)return;e._t=1;e.onmousemove=ev=>{if(RM)return;const r=e.getBoundingClientRect(),x=(ev.clientX-r.left)/r.width-.5,y=(ev.clientY-r.top)/r.height-.5;e.style.transform=`rotateY(${x*4}deg) rotateX(${-y*4}deg)`};e.onmouseleave=()=>e.style.transform=''})}
  function hxTilt(){if(RM)return;$$('.hx-card').forEach(e=>{if(e._ht)return;e._ht=1;e.addEventListener('pointermove',ev=>{const r=e.getBoundingClientRect(),x=(ev.clientX-r.left)/r.width-.5,y=(ev.clientY-r.top)/r.height-.5;e.style.transform=`perspective(900px) rotateY(${x*5}deg) rotateX(${-y*5}deg) translateY(-4px)`});e.addEventListener('pointerleave',()=>{e.style.transform=''})})}

  function count(el){if(el._c)return;el._c=1;const t=+el.dataset.n;if(isNaN(t))return;if(window.__aqRestoredReloadScroll){el.textContent=t.toLocaleString();return;}const startVal=Math.round(t*0.55);const s=performance.now();(function f(n){const p=Math.min((n-s)/900,1);const val=Math.round(startVal+(t-startVal)*(1-Math.pow(1-p,3)));el.textContent=val.toLocaleString();if(p<1)requestAnimationFrame(f)})(s)}
  const cio=new IntersectionObserver(es=>es.forEach(e=>{if(!e.isIntersecting)return;cio.unobserve(e.target);count(e.target)}));
  $$('b[data-n]').forEach(e=>{cio.observe(e)});

  const px=$$('[data-px]').map(e=>(e._k=+e.dataset.px,e._p=e.classList.contains('sym')?e.closest('section,.hero'):e.parentElement,e));
  const mq=$$('[data-mq]').map(e=>{if(!e._mqInit){e._mqInit=1;e.innerHTML+=e.innerHTML}const item={e,d:+e.dataset.mq,o:0,h:0,vis:true};if('IntersectionObserver'in window){new IntersectionObserver(es=>{item.vis=es[0].isIntersecting}).observe(e.closest('.mqs')||e)}return item});
  const pins=$$('[data-pin]'),hz=$('[data-hz]'),zm=$('[data-zoom]');
  let docDenom=1,hzTrack=hz?$('.hz-track',hz):null;

  function layout(){
    const vw=innerWidth,vh=innerHeight;
    const np=RM;
    const hzf=np||vw<=860;
    const tWidth=hzTrack?hzTrack.scrollWidth:0;
    const mqWidths=mq.map(m=>m.e.scrollWidth/2);
    const pinHeights=pins.map(s=>s.offsetHeight-vh);
    const hzH=hz?hz.offsetHeight-vh:0;
    const zmH=zm?zm.offsetHeight-vh:0;
    docDenom=(document.documentElement.scrollHeight-vh)||1;

    document.body.classList.toggle('nopin',np);
    document.body.classList.toggle('hzflat',hzf);
    mq.forEach((m,idx)=>{m.h=mqWidths[idx]});
    pins.forEach((s,idx)=>{s._denom=pinHeights[idx]});
    if(hz){
      hz._denom=hzH;
      if(hzTrack){
        if(hzf){hz.style.height='';hzTrack.style.transform=''}
        else{hz._tr=Math.max(0,tWidth-vw);hz.style.height=(hz._tr+vh)+'px'}
      }
    }
    if(zm&&np){const zb=$('#zbg'),zc=$('#zc');if(zb){zb.style.clipPath='';zb.style.transform=''}if(zc)zc.style.opacity=''}
    dispatchEvent(new Event('aq-relayout'));
  }
  addEventListener('resize',()=>requestAnimationFrame(layout));
  addEventListener('load',()=>requestAnimationFrame(layout));
  setTimeout(()=>requestAnimationFrame(layout),800);
  document.fonts&&document.fonts.ready.then(()=>requestAnimationFrame(layout));
  requestAnimationFrame(layout);

  let lastY=-1,prevFrameY=scrollY,rafScheduled=false;
  function tick(){
    rafScheduled=false;
    const sp=$('#sp');if(!sp||!sp.isConnected){if(sp)sp._aqTickRunning=false;return}
    sp._aqTickRunning=true;
    const y=scrollY,vh=innerHeight,dv=Math.abs(y-prevFrameY);prevFrameY=y;
    const scrolled=(y!==lastY);

    if(scrolled){
      lastY=y;
      const np=document.body.classList.contains('nopin');
      const hzf=document.body.classList.contains('hzflat');
      const pxRects=!RM?px.map(e=>e._p?e._p.getBoundingClientRect():null):[];
      const pinRects=!np?pins.map(s=>s._denom>0?s.getBoundingClientRect():null):[];
      const hzRect=(!np&&!hzf&&hz&&hz._denom>0&&hzTrack)?hz.getBoundingClientRect():null;
      if(!np&&zm&&!(zm._denom>0))zm._denom=Math.max(1,zm.offsetHeight-vh);
      const zmRect=(!np&&zm&&zm._denom>0)?zm.getBoundingClientRect():null;
      const zmCountTops=(np&&zm)?$$('b[data-n]',zm).map(b=>({b,top:b.getBoundingClientRect().top})):[];

      sp.style.transform=`scaleX(${clamp(y/docDenom)})`;
      if(!RM){
        px.forEach((e,idx)=>{const r=pxRects[idx];if(!r||r.bottom<-300||r.top>vh+300)return;const d=r.top+r.height/2-vh/2;e.style.transform=`translate3d(0,${(-d*e._k).toFixed(1)}px,0)`});
      }
      if(!np){
        pins.forEach((s,idx)=>{
          const r=pinRects[idx];if(!r)return;
          const p=clamp(-r.top/s._denom),st=$$('.st',s),n=st.length,i=Math.min(n-1,Math.floor(p*n));
          const rf=$('#railf');if(rf)rf.style.transform=`scaleX(${p})`;
          const jrn=$('#jrn');
          if(s._i!==i){s._i=i;st.forEach((x,k)=>{x.classList.toggle('on',k==i);x.classList.toggle('p',k<i)});$$('.dots li',s).forEach((x,k)=>x.classList.toggle('on',k<=i));if(jrn)jrn.textContent='0'+(i+1)}
          if(jrn)jrn.style.transform=`translateY(${(p-.5)*-80}px)`;
        });
        if(hzRect){
          const p=clamp(-hzRect.top/hz._denom);hzTrack.style.transform=`translate3d(${-p*(hz._tr||0)}px,0,0)`;
        }
        if(zmRect){
          const zb=$('#zbg'),zc=$('#zc');
          if(zb&&zc){
            const p=clamp((vh*.35-zmRect.top)/Math.max(1,zm._denom)),e=ss(p/.45),ci=14*(1-e);
            zb.style.clipPath=`inset(${ci}% ${ci*.6}% round ${(ci*1.1).toFixed(1)}px)`;
            zb.style.transform=`scale(${(1+(1-e)*.08).toFixed(3)})`;
            zc.style.opacity=String(Math.max(.92,ss(p/.35)));
            if(p>.15)$$('b[data-n]',zm).forEach(count);
          }
        }
      } else {
        zmCountTops.forEach(({b,top})=>{if(top<vh)count(b)});
      }
    }

    if(!RM&&mq.length>0){
      mq.forEach(m=>{if(!m.h||!m.vis)return;const host=m.e.closest('.mqs');if(host&&(host.classList.contains('is-paused')||host.matches(':hover')))return;m.o=(m.o+.6+dv*.35)%m.h;m.e.style.transform=`translate3d(${m.d>0?-m.o:m.o-m.h}px,0,0)`});
      requestAnimationFrame(tick);
    }
  }
  function scheduleTick(){if(!rafScheduled){rafScheduled=true;requestAnimationFrame(tick)}}
  tilt();hxTilt();
  addEventListener('scroll',scheduleTick,{passive:true});
  addEventListener('resize',scheduleTick,{passive:true});
  const spEl=$('#sp');if(spEl&&!spEl._aqTickRunning){spEl._aqTickRunning=true;scheduleTick()}
})();
} catch(e) { console.warn('FX block 17:', e); }

// --- Block 18: .hx-net Canvas Particle / Waterfall Backgrounds ---
try {
(function(){
  const RM=matchMedia('(prefers-reduced-motion:reduce)').matches;
  const $$=(s,r=document)=>[...r.querySelectorAll(s)];
  function bg(sec){if(!sec)return;const cv=sec.querySelector('.hx-net');if(!cv||cv._bgInit)return;if(getComputedStyle(cv).display==='none')return;cv._bgInit=1;const host=cv.parentElement,m=cv.dataset.m,wt=m=='water'||m=='flow',cx=cv.getContext('2d'),mxp={x:-999,y:-999};let W=0,H=0,P=[],vis=false,run=false;
   function size(){if(!host||!host.isConnected)return;const r=host.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,1.25);if(!r.width||!r.height)return;W=r.width;H=r.height;cv.width=Math.round(W*d);cv.height=Math.round(H*d);cx.setTransform(d,0,0,d,0,0);P=[];if(wt){wf();draw(0);return}
    const n=m=='orbs'?6:Math.round(Math.min(70,Math.max(18,W*H/(m=='net'?20000:24000))));
    for(let i=0;i<n;i++)P.push({x:Math.random()*W,y:Math.random()*H,vx:(Math.random()-.5)*(m=='orbs'?.16:.28),vy:m=='rise'?-(.25+Math.random()*.7):(Math.random()-.5)*(m=='orbs'?.16:.28),r:m=='orbs'?140+Math.random()*160:Math.random()*1.6+.9,g:false,p:Math.random()*6.28,s:.6+Math.random()*1.4});draw(0)}
   function hs(n){const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x)}
   function wf(){P=[];const fe=document.querySelector('#exams .hx-fallw'),se=document.querySelector('#scholarships .hx-fallw'),eh=(fe&&fe.getBoundingClientRect().height)||H,sh=(se&&se.getBoundingClientRect().height)||H,isEx=m=='water',
     cxm=W/2,hw=W*(W<700?.34:.25),yb=eh*.55,cy=yb+(eh-yb)*.62,N=Math.round(Math.min(190,Math.max(70,W/7))),ST=14;
    for(let k=0;k<N;k++){const u=((k+.4)/(N-1))*2-1,x=cxm+u*hw,xe=cxm+u*hw*2.2,pts=[],cum=[0];
     for(let q=0;q<=6;q++)pts.push([x,yb*q/6]);
     for(let q=1;q<=26;q++){const t=q/26,a=(1-t)*(1-t),b=2*(1-t)*t,c=t*t;pts.push([a*x+b*x+c*xe,a*yb+b*cy+c*eh])}
     for(let q=1;q<pts.length;q++)cum.push(cum[q-1]+Math.hypot(pts[q][0]-pts[q-1][0],pts[q][1]-pts[q-1][1]));
     const Lex=cum[cum.length-1],e=1-Math.abs(u)*.5,w=.5+hs(k+9)*1.1,Cyc=Lex+sh*1.3+450+hs(k+21)*500,ps=[],np=4+(hs(k+13)>.5?1:0);
     for(let z=0;z<np;z++)ps.push({f:hs(k*7+z*3+1),v:150+hs(k*5+z+2)*330,l:70+hs(k*3+z+4)*330});
     if(isEx){P.push({pts,cum,L:Lex,off:0,Cyc,e,w,ps,ph:hs(k+5)*6.28});continue}
     if(xe<-40||xe>W+40)continue;
     const th0=Math.atan2(eh-cy,xe-x),Lb=Math.min(520,H*.5)*(.75+hs(k+31)*.5),amp=.04+hs(k+41)*.05,lam=90+hs(k+51)*130,ph=hs(k+61)*6.28,sp=[[xe,0]],sc=[0];let px2=xe,py2=0,sl=0;
     for(let q=0;q<220;q++){sl+=ST;const z=Math.min(1,sl/Lb),ez=z*z*(3-2*z),th=th0+(Math.PI/2-th0)*ez+Math.sin(sl/lam+ph)*amp*ez*(1-ez)*2;px2+=Math.cos(th)*ST;py2+=Math.sin(th)*ST;sp.push([px2,py2]);sc.push(sl);if(px2<-80||px2>W+80||py2>H+60)break}
     if(sp.length<5)continue;P.push({pts:sp,cum:sc,L:sc[sc.length-1],off:Lex,Cyc,e,w,ps,ph:hs(k+5)*6.28})}
    P.dust=[];for(let k=0;k<(W<700?40:90);k++)P.dust.push({x:Math.random()*W,y:Math.random()*H,v:.15+Math.random()*.5,r:.4+Math.random()*1.1,p:Math.random()*6.28})}
   function at(a,s){const c=a.cum;if(s<=0)return a.pts[0];if(s>=a.L)return a.pts[a.pts.length-1];let lo=0,hi=c.length-1;while(hi-lo>1){const m2=(lo+hi)>>1;if(c[m2]<s)lo=m2;else hi=m2}const f=(s-c[lo])/(c[hi]-c[lo]||1),A=a.pts[lo],B=a.pts[hi];return[A[0]+(B[0]-A[0])*f,A[1]+(B[1]-A[1])*f]}
   function draw(t){cx.clearRect(0,0,W,H);
    if(wt){cx.globalCompositeOperation='lighter';
     if(m=='water'){const gl=cx.createRadialGradient(W/2,0,0,W/2,0,H*.7);gl.addColorStop(0,'rgba(60,150,255,.30)');gl.addColorStop(1,'rgba(60,150,255,0)');cx.fillStyle=gl;cx.fillRect(0,0,W,H);
      const fg=cx.createRadialGradient(W/2,H*.55,0,W/2,H*.55,Math.min(W*.45,H*.38));fg.addColorStop(0,'rgba(60,170,255,.10)');fg.addColorStop(1,'rgba(60,170,255,0)');cx.fillStyle=fg;cx.fillRect(0,0,W,H)}
     cx.lineCap='round';const ts=t/1000;
     for(const a of P){const sh=.7+.3*Math.sin(t/900+a.ph);
      cx.strokeStyle='rgba(70,150,255,'+(.3*a.e*sh).toFixed(3)+')';cx.lineWidth=a.w;cx.beginPath();cx.moveTo(a.pts[0][0],a.pts[0][1]);for(let q=1;q<a.pts.length;q++)cx.lineTo(a.pts[q][0],a.pts[q][1]);cx.stroke();
      for(const p of a.ps){const head=(p.f*a.Cyc+p.v*ts)%a.Cyc-a.off;if(head<0||head-p.l>a.L)continue;const n=7;
       for(let q=0;q<n;q++){let sa=head-p.l*q/n,sb=head-p.l*(q+1)/n;sa=Math.min(sa,a.L);sb=Math.max(sb,0);if(sa<=sb)continue;const A=at(a,sa),B=at(a,sb),al=Math.pow(1-q/n,1.3)*.8*a.e;
        cx.strokeStyle='rgba('+(q<2?'220,244,255':'110,200,255')+','+al.toFixed(3)+')';cx.lineWidth=a.w*(q<2?1.5:1.1);cx.beginPath();cx.moveTo(A[0],A[1]);cx.lineTo(B[0],B[1]);cx.stroke()}
       if(head<=a.L){const h=at(a,head);cx.fillStyle='rgba(235,248,255,'+(.5*a.e).toFixed(3)+')';cx.beginPath();cx.arc(h[0],h[1],a.w*.8,0,6.283);cx.fill()}}}
     for(const d of P.dust){cx.fillStyle='rgba(150,210,255,'+(.25+.35*Math.abs(Math.sin(t/700+d.p))).toFixed(3)+')';cx.beginPath();cx.arc(d.x,d.y,d.r,0,6.283);cx.fill()}
     cx.globalCompositeOperation='source-over';return}
    if(m=='orbs'){for(const a of P){const c=a.g?'216,179,106':'61,123,255',g=cx.createRadialGradient(a.x,a.y,0,a.x,a.y,a.r);g.addColorStop(0,'rgba('+c+',.17)');g.addColorStop(1,'rgba('+c+',0)');cx.fillStyle=g;cx.beginPath();cx.arc(a.x,a.y,a.r,0,6.283);cx.fill()}return}
    if(m=='net'){const L=Math.min(160,Math.max(90,W/8));cx.lineWidth=1;for(let i=0;i<P.length;i++){const a=P[i];for(let j=i+1;j<P.length;j++){const b=P[j],dx=a.x-b.x,dy=a.y-b.y,d=dx*dx+dy*dy;if(d<L*L){cx.strokeStyle='rgba(120,165,240,'+((1-Math.sqrt(d)/L)*.4).toFixed(3)+')';cx.beginPath();cx.moveTo(a.x,a.y);cx.lineTo(b.x,b.y);cx.stroke()}}}}
    for(const a of P){const tw=m=='twinkle'?.3+.7*Math.abs(Math.sin(t/700*a.s+a.p)):1,fd=m=='rise'?Math.min(1,Math.max(0,a.y/H*1.6)):1,al=tw*fd,c=a.g?'216,179,106':'110,210,255',g=cx.createRadialGradient(a.x,a.y,0,a.x,a.y,a.r*4);g.addColorStop(0,'rgba('+c+','+(.8*al).toFixed(3)+')');g.addColorStop(1,'rgba('+c+',0)');cx.fillStyle=g;cx.beginPath();cx.arc(a.x,a.y,a.r*4,0,6.283);cx.fill();cx.fillStyle='rgba('+c+','+al.toFixed(3)+')';cx.beginPath();cx.arc(a.x,a.y,a.r*.8,0,6.283);cx.fill();
     if(m=='twinkle'&&a.g){const L=a.r*6*tw;cx.strokeStyle='rgba('+c+','+(.7*al).toFixed(3)+')';cx.lineWidth=1;cx.beginPath();cx.moveTo(a.x-L,a.y);cx.lineTo(a.x+L,a.y);cx.moveTo(a.x,a.y-L);cx.lineTo(a.x,a.y+L);cx.stroke()}}}
   let lastNet=0;
   function step(t){if(!vis){run=false;return}requestAnimationFrame(step);if(document.hidden||t-lastNet<34)return;lastNet=t;
    if(wt){for(const d of P.dust){d.y+=d.v;d.x+=Math.sin(t/1200+d.p)*.15;if(d.y>H){d.y=-5;d.x=Math.random()*W}}draw(t);return}
    for(const a of P){if(m=='rise'){a.y+=a.vy;a.x+=Math.sin(t/900+a.p)*.25;if(a.y<-10){a.y=H+10;a.x=Math.random()*W}}else{a.x+=a.vx;a.y+=a.vy;if(a.x<0||a.x>W)a.vx*=-1;if(a.y<0||a.y>H)a.vy*=-1;
      if(m=='net'){const dx=a.x-mxp.x,dy=a.y-mxp.y,d=dx*dx+dy*dy;if(d<16000){const f=1-d/16000;a.x+=dx/(Math.sqrt(d)+1)*f*1.2;a.y+=dy/(Math.sqrt(d)+1)*f*1.2}}}}
    draw(t)}
   host.addEventListener('pointermove',e=>{const r=host.getBoundingClientRect();mxp.x=e.clientX-r.left;mxp.y=e.clientY-r.top});host.addEventListener('pointerleave',()=>{mxp.x=mxp.y=-999});
   addEventListener('resize',()=>requestAnimationFrame(size));addEventListener('aq-relayout',()=>requestAnimationFrame(size));
   new IntersectionObserver(es=>{vis=es[0].isIntersecting;if(!vis)return;const r=host.getBoundingClientRect();if(!W||Math.abs(r.width-W)>2||Math.abs(r.height-H)>2)size();if(!RM&&!run){run=true;P.lt=0;requestAnimationFrame(step)}}).observe(host)}
  var initHx=function(){$$('.hxs').forEach(bg);bg(document.getElementById('exams'))};
  if('IntersectionObserver'in window){
    $$('.hxs').forEach(function(sec){var io=new IntersectionObserver(function(es){if(es[0].isIntersecting){bg(sec);io.disconnect()}});io.observe(sec)});
    var ex=document.getElementById('exams');if(ex){var eio=new IntersectionObserver(function(es){if(es[0].isIntersecting){bg(ex);eio.disconnect()}});eio.observe(ex)}
    $$('.hx-fallw').forEach(w=>{w.classList.add('off');new IntersectionObserver(es=>w.classList.toggle('off',!es[0].isIntersecting)).observe(w.parentElement)});
  } else { setTimeout(initHx, 450); }
})();
} catch(e) { console.warn('FX block 18:', e); }

};
if(typeof document!=='undefined'&&(document.getElementById('hc2')||document.getElementById('bg3d'))){try{window.initAQHomeFX()}catch(e){}}