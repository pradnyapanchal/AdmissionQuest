window.initAQHomeFX = function() {

const RM = matchMedia('(prefers-reduced-motion:reduce)').matches;

const $ = (s, r = document) => r.querySelector(s);

const $$ = (s, r = document) => [...r.querySelectorAll(s)];

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

const ss = x => { x = clamp(x); return x * x * (3 - 2 * x); };

// --- Block 3 ---
try {

(function(){const cv=document.getElementById('bg3d');if(!cv)return;if(cv._aq3d){if(cv._aqRestart)cv._aqRestart();return}cv._aq3d=1;let ok=false;try{ok=!RM&&window.THREE&&!!document.createElement('canvas').getContext('webgl')}catch(e){}
if(!ok){document.body.classList.add('static');return}
const T=THREE,M=innerWidth<700,R=(a,b)=>a+Math.random()*(b-a);
const sc=new T.Scene();sc.fog=new T.FogExp2(0x050f1d,.014);const cam=new T.PerspectiveCamera(55,1,.1,300);
const rd=new T.WebGLRenderer({canvas:cv,antialias:!M});rd.setPixelRatio(Math.min(devicePixelRatio,M?1.25:1.5));rd.setClearColor(0x050f1d,0);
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
const RC=M?320:700,RN=18,rp=new Float32Array(RC*RN*3),rs=[];for(let c=0;c<RC;c++){const x=R(-46,46),z=R(-40,14);rs.push({v:R(2,6),y:R(0,18)});for(let k=0;k<RN;k++)rp.set([x,0,z],(c*RN+k)*3)}
const rg=new T.BufferGeometry();rg.setAttribute('position',new T.BufferAttribute(rp,3));const rn=new T.Points(rg,new T.PointsMaterial({map:DOT,color:0x4de2ff,size:.2,transparent:true,blending:AD,depthWrite:false}));rn.frustumCulled=false;B.add(rn);
const RX=[];for(let c=0;c<RC;c++)RX.push(rp[c*RN*3],rp[c*RN*3+2]);
// ZONE C: vortex + equations
const C=new T.Group();C.position.set(0,-3,-100);sc.add(C);const tilt=new T.Group();tilt.rotation.x=.55;C.add(tilt);const spin=new T.Group();tilt.add(spin);
const VN=M?5000:10000,vp=new Float32Array(VN*3),vc=new Float32Array(VN*3),c1=new T.Color(0xffffff),c2=new T.Color(0x38bdf8),c3=new T.Color(0x4f46e5),tc=new T.Color();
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
const cm=[];C.traverse(o=>{const m=o.material;if(m&&!cm.some(q=>q.m===m)){m.transparent=true;cm.push({m,o:m.opacity==null?1:m.opacity})}});let cgf=-1;function cSet(g){if(g===cgf)return;cgf=g;C.visible=false;cm.forEach(q=>q.m.opacity=q.o*g)}cSet(0);cam.position.copy(K[0].p);const lk=K[0].l.clone(),tp=new T.Vector3(),tl=new T.Vector3();let mx=0,my=0,last=0;addEventListener('mousemove',e=>{mx=e.clientX/innerWidth-.5;my=e.clientY/innerHeight-.5});
function a(n){if(!cv.isConnected){cv._aqLoopRunning=false;return}cv._aqLoopRunning=true;requestAnimationFrame(a);if(document.hidden||document.documentElement.classList.contains('bgwait'))return;const t=n/1000,dt=Math.min(t-last,.05);last=t;
const y=scrollY;let i=0;while(i<2&&y>=tops[i+1])i++;let f=ss((y-tops[i])/(tops[i+1]-tops[i]));if(i===0)f=pf(y);tp.lerpVectors(K[i].p,K[i+1].p,f);tl.lerpVectors(K[i].l,K[i+1].l,f);tp.x+=mx*3+Math.sin(t*.2)*.8;tp.y-=my*1.4;cam.position.lerp(tp,.06);lk.lerp(tl,.06);cam.lookAt(lk);
// pulses
pu.forEach((q,k)=>{q.s+=q.v*dt;if(q.s>q.t.t){q.t=tr[Math.floor(Math.random()*tr.length)];q.s=0}let j=1;while(j<q.t.l.length-1&&q.s>q.t.l[j])j++;const u=(q.s-q.t.l[j-1])/(q.t.l[j]-q.t.l[j-1]||1),P=q.t.p;pa[k*3]=P[j-1].x+(P[j].x-P[j-1].x)*u;pa[k*3+1]=.08;pa[k*3+2]=P[j-1].z+(P[j].z-P[j-1].z)*u});pg.attributes.position.needsUpdate=true;
// bars
0&&bars.forEach((b,k)=>{const h=b.h*(.75+.25*Math.sin(t*.7+b.ph));dm.position.set(b.x,0,b.z);dm.scale.set(1.8,h,1.8);dm.updateMatrix();bm.setMatrixAt(k,dm.matrix);const x0=b.x-.9,x1=b.x+.9,z0=b.z-.9,z1=b.z+.9,C8=[[x0,0,z0],[x1,0,z0],[x1,0,z1],[x0,0,z1],[x0,h,z0],[x1,h,z0],[x1,h,z1],[x0,h,z1]];for(let e=0;e<24;e++){const v=C8[EI[e]],o=k*72+e*3;ep[o]=v[0];ep[o+1]=v[1];ep[o+2]=v[2]}});bm.instanceMatrix.needsUpdate=true;eg.attributes.position.needsUpdate=true;
// rain
{const top=rk0-scrollY,vh=innerHeight,vA=Math.max(1,vh-BH),vf=Math.max(0,Math.min(top+rkH,vh)-Math.max(top,BH))/Math.min(vA,rkH);{const t3=bk0-scrollY,vb=Math.max(0,Math.min(t3+bkH,vh)-Math.max(t3,BH))/Math.min(vA,bkH);rkSet(Math.round(ss(Math.max(vf,vb)*1.6-.1)*50)/50)}{const t2=hk0-scrollY,vf2=Math.max(0,Math.min(t2+hkH,vh)-Math.max(t2,0))/Math.min(vh,hkH);{const brEl=document.getElementById('blogs');const br=brEl?brEl.getBoundingClientRect():{top:99999,bottom:99999,height:1},vf3=brEl?Math.max(0,Math.min(br.bottom,vh)-Math.max(br.top,0))/Math.min(vh,br.height||1):0;cSet(Math.round(ss(Math.max(vf2,vf3)*1.6-.1)*50)/50)}}}if(rkf>0)for(let c=0;c<RC;c++){const r=rs[c];r.y-=r.v*dt;if(r.y<-8)r.y=R(14,22);for(let k=0;k<RN;k++){rp[(c*RN+k)*3+1]=r.y+k*.5}}rg.attributes.position.needsUpdate=true;
// vortex
spin.rotation.y=t*.07;eqs.forEach((s,k)=>{s.position.y=s.userData.y+Math.sin(t*.6+k)*.5});
{const hv=scrollY<innerHeight*.7;chip.visible=chipE.visible=cg.visible=false;bm.visible=el.visible=false}rd.render(sc,cam)}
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
const cv=document.getElementById('hc2');if(!cv)return;const box=cv.parentNode,RM=matchMedia('(prefers-reduced-motion:reduce)').matches;
const IW=736,IH=1130,OFY=100;
const ov=document.createElement('canvas');box.appendChild(ov);const ox2=ov.getContext('2d');
let gl=null;try{gl=cv.getContext('webgl',{antialias:false,alpha:true,premultipliedAlpha:true})}catch(e){}
let c2=null;if(!gl)c2=cv.getContext('2d');
const img=new Image();let ready=false;
let W=0,H=0,dpr=1,sc=1,ofx=0,ofy=0,vis=true,mx=0,my=0,sx=0,sy=0,T0=performance.now(),prog,U={},tex;
function size(){if(!box.isConnected)return;const r=box.getBoundingClientRect();dpr=Math.min(devicePixelRatio||1,2);W=Math.max(1,r.width);H=Math.max(1,r.height);[cv,ov].forEach(c=>{c.width=Math.round(W*dpr);c.height=Math.round(H*dpr)});ox2.setTransform(dpr,0,0,dpr,0,0);sc=Math.min(W/IW,H/IH);ofx=(W-IW*sc)/2;ofy=(H-IH*sc)/2;if(gl)gl.viewport(0,0,cv.width,cv.height)}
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
img.src='data:image/webp;base64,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';
})();

} catch(e) { console.warn('FX block 6:', e); }

// --- Block 7 ---
try {
(function(){const nv=document.getElementById('nv');function f(){const jt=document.querySelector('.jt'),r=document.documentElement.style;r.setProperty('--nvh',nv.offsetHeight+'px');r.setProperty('--jh',(jt?jt.offsetHeight:46)+'px')}f();addEventListener('resize',f);addEventListener('load',f)})();
} catch(e) { console.warn('FX block 7:', e); }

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
size();addEventListener('resize',size);addEventListener('aq-relayout',size);
sec.addEventListener('pointermove',e=>{const r=sec.getBoundingClientRect();mx=e.clientX-r.left;my=e.clientY-r.top});sec.addEventListener('pointerleave',()=>{mx=my=-999});
if(!rm)new IntersectionObserver(es=>{vis=es[0].isIntersecting;if(vis&&!run){run=true;requestAnimationFrame(step)}}).observe(sec);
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
if(location.hash==='#why')addEventListener('load',function(){setTimeout(go,400)});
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
function set(){if(!nv||!nv.isConnected)return;var a=nv.getBoundingClientRect().height,b=jt?jt.getBoundingClientRect().height:46;
 root.style.setProperty('--nvh',a+'px');root.style.setProperty('--jh',b+'px')}
set();if(window.ResizeObserver&&nv){var ro=new ResizeObserver(set);ro.observe(nv);if(jt)ro.observe(jt)}
addEventListener('resize',set);addEventListener('load',set);document.fonts&&document.fonts.ready.then(set);
/* gentle snap only while the visitor is inside the three route panels */
var P=document.getElementById('paths'),B=document.getElementById('browse'),on=false;
function sn(){if(!P||!B)return;var y=scrollY,a=P.offsetTop-120,b=B.offsetTop-innerHeight*.4,v=y>=a&&y<=b;if(v!==on){on=v;root.classList.toggle('snap-on',v)}}
addEventListener('scroll',sn,{passive:true});addEventListener('resize',sn);sn();
})();
} catch(e) { console.warn('FX block 12:', e); }

// --- Block 13 ---
try {
(function(){
/* anchors: no scroll-snap interference while jumping; Journey lands exactly where its stage locks (step 1) */
var root=document.documentElement,st=document.createElement('style');st.textContent='html.no-snap,html.no-snap.snap-on{scroll-snap-type:none!important}';document.head.appendChild(st);
function target(){var s=document.getElementById('journey');return s?Math.round(s.getBoundingClientRect().top+scrollY)+1:0}
function watch(fix){root.classList.add('no-snap');var last=-1,still=0,t0=performance.now();
 (function f(){var y=scrollY;if(Math.abs(y-last)<1)still++;else{still=0;last=y}
  if(still>12||performance.now()-t0>4000){
   if(fix){var ty=target();if(Math.abs(scrollY-ty)>2){root.style.scrollBehavior='auto';scrollTo(0,ty);root.style.scrollBehavior=''}}
   setTimeout(function(){root.classList.remove('no-snap')},200);return}
  requestAnimationFrame(f)})()}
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
  if(!watching||!cur)return;
  var c=scrollY;if(Math.abs(c-lastY)<1)still++;else{still=0;lastY=c}
  var elapsed=performance.now()-t0;
  if(still>=6||elapsed>4500){
    var ty=yFor(cur);
    if(Math.abs(scrollY-ty)>1&&fixes<6){fixes++;jump(ty);still=0;lastY=-1;setTimeout(check,120);return}
    if(elapsed>900&&fixes>=0&&Math.abs(scrollY-ty)<=1){setTimeout(function(){if(cur){var t2=yFor(cur);if(Math.abs(scrollY-t2)>1)jump(t2);stop()}},450);return}
  }
  requestAnimationFrame(check);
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
addEventListener('load',function(){var h=location.hash.slice(1);if(h&&h!=='journey'&&h!=='why'){var el=tgt(h);if(el)setTimeout(function(){go(el,true)},1500)}});
})();
} catch(e) { console.warn('FX block 14:', e); }

// --- Block 15 ---
try {
(function(){const cv=document.getElementById('zc3');if(!cv)return;const cx=cv.getContext('2d'),RM=matchMedia('(prefers-reduced-motion:reduce)').matches;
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
function upd(){const g=Math.round(ss(Math.max(ov('help'),ov('blogs'))*1.6-.1)*50)/50;if(g!==op){op=g;cv.style.opacity=g}}
function loop(n){upd();if(op>.01&&!document.hidden&&!document.documentElement.classList.contains('bgwait'))draw(n/1000);requestAnimationFrame(loop)}
if(RM){upd();draw(2)}else requestAnimationFrame(loop);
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

  function count(el){if(el._c)return;el._c=1;const t=+el.dataset.n;if(isNaN(t))return;const s=performance.now();(function f(n){const p=Math.min((n-s)/1500,1);el.textContent=Math.round(t*(1-Math.pow(1-p,3))).toLocaleString();if(p<1)requestAnimationFrame(f)})(s)}
  const cio=new IntersectionObserver(es=>es.forEach(e=>{if(!e.isIntersecting)return;cio.unobserve(e.target);count(e.target)}));
  $$('b[data-n]').forEach(e=>{if(!e.closest('.zm'))cio.observe(e)});

  const px=$$('[data-px]').map(e=>(e._k=+e.dataset.px,e._p=e.classList.contains('sym')?e.closest('section,.hero'):e.parentElement,e));
  const mq=$$('[data-mq]').map(e=>{if(!e._mqInit){e._mqInit=1;e.innerHTML+=e.innerHTML}return{e,d:+e.dataset.mq,o:0}});
  const pins=$$('[data-pin]'),hz=$('[data-hz]'),zm=$('[data-zoom]');

  function layout(){
    const np=RM;document.body.classList.toggle('nopin',np);
    const hzf=np||matchMedia('(max-width:860px)').matches;document.body.classList.toggle('hzflat',hzf);
    if(zm){const zb=$('#zbg'),zc=$('#zc');if(np){if(zb){zb.style.clipPath='';zb.style.transform=''}if(zc)zc.style.opacity=''}}
    if(hz){const t=$('.hz-track',hz);if(t){if(hzf){hz.style.height='';t.style.transform=''}else{hz._tr=Math.max(0,t.scrollWidth-innerWidth);hz.style.height=(hz._tr+innerHeight)+'px'}}}
    mq.forEach(m=>m.h=m.e.scrollWidth/2);
    dispatchEvent(new Event('aq-relayout'));
  }
  addEventListener('resize',layout);addEventListener('load',layout);setTimeout(layout,800);document.fonts&&document.fonts.ready.then(layout);layout();

  let lastY=scrollY;
  function tick(){
    const sp=$('#sp');if(!sp||!sp.isConnected){if(sp)sp._aqTickRunning=false;return}
    sp._aqTickRunning=true;
    const y=scrollY,vh=innerHeight,dv=Math.abs(y-lastY);lastY=y;
    const np=document.body.classList.contains('nopin');
    sp.style.transform=`scaleX(${clamp(y/((document.documentElement.scrollHeight-vh)||1))})`;
    if(!RM)px.forEach(e=>{if(!e._p)return;const r=e._p.getBoundingClientRect();if(r.bottom<-300||r.top>vh+300)return;const d=r.top+r.height/2-vh/2;e.style.transform=`translate3d(0,${(-d*e._k).toFixed(1)}px,0)`});
    mq.forEach(m=>{if(RM||!m.h)return;m.o=(m.o+.6+dv*.35)%m.h;m.e.style.transform=`translate3d(${m.d>0?-m.o:m.o-m.h}px,0,0)`});
    if(!np){
      pins.forEach(s=>{
        const denom=s.offsetHeight-vh;if(denom<=0)return;
        const r=s.getBoundingClientRect(),p=clamp(-r.top/denom),st=$$('.st',s),n=st.length,i=Math.min(n-1,Math.floor(p*n));
        const rf=$('#railf');if(rf)rf.style.transform=`scaleX(${p})`;
        const jrn=$('#jrn');
        if(s._i!==i){s._i=i;st.forEach((x,k)=>{x.classList.toggle('on',k==i);x.classList.toggle('p',k<i)});$$('.dots li',s).forEach((x,k)=>x.classList.toggle('on',k<=i));if(jrn)jrn.textContent='0'+(i+1)}
        if(jrn)jrn.style.transform=`translateY(${(p-.5)*-80}px)`;
      });
      if(hz&&!document.body.classList.contains('hzflat')){
        const denom=hz.offsetHeight-vh,tr=$('.hz-track',hz);
        if(denom>0&&tr){const r=hz.getBoundingClientRect(),p=clamp(-r.top/denom);tr.style.transform=`translate3d(${-p*(hz._tr||0)}px,0,0)`}
      }
      if(zm){
        const denom=zm.offsetHeight-vh,zb=$('#zbg'),zc=$('#zc');
        if(denom>0&&zb&&zc){
          const r=zm.getBoundingClientRect(),p=clamp(-r.top/denom),e=ss(p/.5),ci=24*(1-e);
          zb.style.clipPath=`inset(${ci}% ${ci*.6}% round ${(ci*1.1).toFixed(1)}px)`;
          zb.style.transform=`scale(${(1+(1-e)*.12).toFixed(3)})`;
          zc.style.opacity=ss((p-.38)/.25);
          if(p>.5)$$('b[data-n]',zm).forEach(count);
        }
      }
    } else if(zm) $$('b[data-n]',zm).forEach(b=>{if(b.getBoundingClientRect().top<vh)count(b)});
    requestAnimationFrame(tick);
  }
  tilt();hxTilt();
  const spEl=$('#sp');if(spEl&&!spEl._aqTickRunning){spEl._aqTickRunning=true;tick()}
})();
} catch(e) { console.warn('FX block 17:', e); }

// --- Block 18: .hx-net Canvas Particle / Waterfall Backgrounds ---
try {
(function(){
  const RM=matchMedia('(prefers-reduced-motion:reduce)').matches;
  const $$=(s,r=document)=>[...r.querySelectorAll(s)];
  function bg(sec){if(!sec)return;const cv=sec.querySelector('.hx-net');if(!cv||cv._bgInit)return;cv._bgInit=1;const host=cv.parentElement,m=cv.dataset.m,wt=m=='water'||m=='flow',cx=cv.getContext('2d'),mxp={x:-999,y:-999};let W=0,H=0,P=[],vis=false,run=false;
   function size(){if(!host||!host.isConnected)return;const r=host.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2);if(!r.width||!r.height)return;W=r.width;H=r.height;cv.width=Math.round(W*d);cv.height=Math.round(H*d);cx.setTransform(d,0,0,d,0,0);P=[];if(wt){wf();draw(0);return}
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
   function step(t){if(!vis){run=false;return}
    if(wt){for(const d of P.dust){d.y+=d.v;d.x+=Math.sin(t/1200+d.p)*.15;if(d.y>H){d.y=-5;d.x=Math.random()*W}}draw(t);requestAnimationFrame(step);return}
    for(const a of P){if(m=='rise'){a.y+=a.vy;a.x+=Math.sin(t/900+a.p)*.25;if(a.y<-10){a.y=H+10;a.x=Math.random()*W}}else{a.x+=a.vx;a.y+=a.vy;if(a.x<0||a.x>W)a.vx*=-1;if(a.y<0||a.y>H)a.vy*=-1;
      if(m=='net'){const dx=a.x-mxp.x,dy=a.y-mxp.y,d=dx*dx+dy*dy;if(d<16000){const f=1-d/16000;a.x+=dx/(Math.sqrt(d)+1)*f*1.2;a.y+=dy/(Math.sqrt(d)+1)*f*1.2}}}}
    draw(t);requestAnimationFrame(step)}
   host.addEventListener('pointermove',e=>{const r=host.getBoundingClientRect();mxp.x=e.clientX-r.left;mxp.y=e.clientY-r.top});host.addEventListener('pointerleave',()=>{mxp.x=mxp.y=-999});
   addEventListener('resize',size);addEventListener('aq-relayout',size);
   new IntersectionObserver(es=>{vis=es[0].isIntersecting;if(!vis)return;const r=host.getBoundingClientRect();if(!W||Math.abs(r.width-W)>2||Math.abs(r.height-H)>2)size();if(!RM&&!run){run=true;P.lt=0;requestAnimationFrame(step)}}).observe(host)}
  $$('.hxs').forEach(bg);bg(document.getElementById('exams'));
  if('IntersectionObserver'in window)$$('.hx-fallw').forEach(w=>{w.classList.add('off');new IntersectionObserver(es=>w.classList.toggle('off',!es[0].isIntersecting)).observe(w.parentElement)});
})();
} catch(e) { console.warn('FX block 18:', e); }

};