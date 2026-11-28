

(function(){const cv=document.getElementById('bg3d');let ok=false;try{ok=!RM&&window.THREE&&!!document.createElement('canvas').getContext('webgl')}catch(e){}
if(!ok){document.body.classList.add('static');return}
const T=THREE,M=innerWidth<700,R=(a,b)=>a+Math.random()*(b-a);
const sc=new T.Scene();sc.fog=new T.FogExp2(0x050f1d,.014);const cam=new T.PerspectiveCamera(55,1,.1,300);
const rd=new T.WebGLRenderer({canvas:cv,antialias:!M});rd.setPixelRatio(Math.min(devicePixelRatio,M?1.25:1.5));rd.setClearColor(0x050f1d,0);
const AD=T.AdditiveBlending;
// ZONE A: circuit board + data skyline
const A=new T.Group();sc.add(A);
const D8=[[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]].map(([x,z])=>{const l=Math.hypot(x,z);return[x/l,z/l]});
const sp=[],tr=[];for(let i=0;i<(M?100:190);i++){const sd=i%4,ln=R(-2.2,2.2);let x,z,d;if(!sd){x=2.4;z=ln;d=0}else if(sd==1){x=ln;z=2.4;d=2}else if(sd==2){x=-2.4;z=ln;d=4}else{x=ln;z=-2.4;d=6}
const p=[new T.Vector3(x,0,z)];for(let k=0,n=3+Math.floor(Math.random()*3);k<n;k++){const L=R(2,7);x+=D8[d][0]*L;z+=D8[d][1]*L;p.push(new T.Vector3(x,0,z));d=(d+(Math.random()<.5?1:7))%8}
const ln2=[0];let c=0;for(let k=1;k<p.length;k++){sp.push(p[k-1].x,0,p[k-1].z,p[k].x,0,p[k].z);c+=p[k].distanceTo(p[k-1]);ln2.push(c)}tr.push({p,l:ln2,t:c})}
const tg=new T.BufferGeometry();tg.setAttribute('position',new T.BufferAttribute(new Float32Array(sp),3));A.add(new T.LineSegments(tg,new T.LineBasicMaterial({color:0x2f6bff,transparent:true,opacity:.55})));
const gh=new T.GridHelper(90,90,0x16396b,0x0c2244);gh.position.y=-.05;gh.material.transparent=true;gh.material.opacity=.45;A.add(gh);
const chip=new T.Mesh(new T.BoxGeometry(4,.3,4),new T.MeshBasicMaterial({color:0x0b2347}));A.add(chip);
const chipE=new T.LineSegments(new T.EdgesGeometry(chip.geometry),new T.LineBasicMaterial({color:0x7dd3fc}));A.add(chipE);const cg=new T.GridHelper(2.6,13,0x38bdf8,0x1d4f91);cg.position.y=.2;A.add(cg);
const PN=M?40:90,pu=[...Array(PN)].map(()=>({t:tr[Math.floor(Math.random()*tr.length)],s:0,v:R(2.5,6)}));pu.forEach(q=>q.s=R(0,q.t.t));
const pg=new T.BufferGeometry(),pa=new Float32Array(PN*3);pg.setAttribute('position',new T.BufferAttribute(pa,3));const pp=new T.Points(pg,new T.PointsMaterial({color:0x8be9ff,size:.32,transparent:true,blending:AD,depthWrite:false}));pp.frustumCulled=false;A.add(pp);
const bars=[];for(let x=-19;x<=19;x+=2.4)for(let z=-56;z<-8;z+=2.4){if(M&&(bars.length%2))continue;const h=1+5.5*Math.exp(-((x-5)**2+(z+16)**2)/38)+3.5*Math.exp(-((x+9)**2+(z+14)**2)/26)+2.6*Math.max(0,Math.sin(x*.35)*Math.cos(z*.29))+R(0,1.4);bars.push({x,z,h,ph:R(0,6),c:new T.Color().setHSL(.64-Math.min(1,(x+19)/38)*.08,.8,.55)})}
const bm=new T.InstancedMesh(new T.BoxGeometry(1,1,1).translate(0,.5,0),new T.MeshBasicMaterial({transparent:true,opacity:.2,depthWrite:false}),bars.length);bars.forEach((b,i)=>bm.setColorAt(i,b.c));bm.frustumCulled=false;A.add(bm);
const ep=new Float32Array(bars.length*72),eg=new T.BufferGeometry();eg.setAttribute('position',new T.BufferAttribute(ep,3));const el=new T.LineSegments(eg,new T.LineBasicMaterial({color:0x7dd3fc,transparent:true,opacity:.5}));el.frustumCulled=false;A.add(el);
const EI=[0,1,1,2,2,3,3,0,4,5,5,6,6,7,7,4,0,4,1,5,2,6,3,7],dm=new T.Object3D();
const SPN=48,wz=b=>b.z+SPN*Math.floor((cam.position.z-14-b.z)/SPN);A.children.forEach(o=>{if(o!==gh&&o!==bm&&o!==el)o.visible=false});
// ZONE B: data canyon + falling streams
const B=new T.Group();B.position.z=-52;sc.add(B);
const bxm=new T.MeshBasicMaterial({color:0x061a33}),bxl=new T.LineBasicMaterial({color:0x22b8e6,transparent:true,opacity:.5});
for(let i=0;i<0;i++){const w=R(2,5),h=R(3,12),d=R(2,5),side=i%2?1:-1,m=new T.Mesh(new T.BoxGeometry(w,h,d),bxm);m.position.set(side*(R(4,30)),h/2-6,R(-16,14));B.add(m);const e=new T.LineSegments(new T.EdgesGeometry(m.geometry),bxl);e.position.copy(m.position);B.add(e)}
const FB=[];for(let x=-46;x<=46;x+=M?3.6:2.6)for(let z=-30;z<=22;z+=M?3.6:2.6)FB.push({x,z,h:.8+2.6*Math.abs(Math.sin(x*.21)*Math.cos(z*.27))+R(0,1.8),ph:R(0,6)});
const fbm=new T.InstancedMesh(new T.BoxGeometry(1,1,1).translate(0,.5,0),new T.MeshBasicMaterial({color:0x2f6bff,transparent:true,opacity:0,depthWrite:false}),FB.length);fbm.frustumCulled=false;fbm.visible=false;B.add(fbm);
const fbp=new Float32Array(FB.length*72),fbg=new T.BufferGeometry();fbg.setAttribute('position',new T.BufferAttribute(fbp,3));const fbl=new T.LineSegments(fbg,new T.LineBasicMaterial({color:0x7dd3fc,transparent:true,opacity:0}));fbl.frustumCulled=false;fbl.visible=false;B.add(fbl);
function fbUpd(t){const s=M?3:2.2;FB.forEach((b,k)=>{const h=b.h*(.8+.2*Math.sin(t*.6+b.ph));dm.position.set(b.x,-6,b.z);dm.scale.set(s*.82,h,s*.82);dm.updateMatrix();fbm.setMatrixAt(k,dm.matrix);const w=s*.41,x0=b.x-w,x1=b.x+w,z0=b.z-w,z1=b.z+w,y1=-6+h,C8=[[x0,-6,z0],[x1,-6,z0],[x1,-6,z1],[x0,-6,z1],[x0,y1,z0],[x1,y1,z0],[x1,y1,z1],[x0,y1,z1]];for(let e=0;e<24;e++){const v=C8[EI[e]],o=k*72+e*3;fbp[o]=v[0];fbp[o+1]=v[1];fbp[o+2]=v[2]}});fbm.instanceMatrix.needsUpdate=true;fbg.attributes.position.needsUpdate=true}fbUpd(0);
const RC=M?320:700,RN=18,rp=new Float32Array(RC*RN*3),rs=[];for(let c=0;c<RC;c++){const x=R(-46,46),z=R(-40,14);rs.push({v:R(2,6),y:R(0,18)});for(let k=0;k<RN;k++)rp.set([x,0,z],(c*RN+k)*3)}
const rg=new T.BufferGeometry();rg.setAttribute('position',new T.BufferAttribute(rp,3));const rn=new T.Points(rg,new T.PointsMaterial({color:0x4de2ff,size:.12,transparent:true,blending:AD,depthWrite:false}));rn.frustumCulled=false;B.add(rn);
const RX=[];for(let c=0;c<RC;c++)RX.push(rp[c*RN*3],rp[c*RN*3+2]);
// ZONE C: vortex + equations
const C=new T.Group();C.position.set(0,-3,-100);sc.add(C);const tilt=new T.Group();tilt.rotation.x=.55;C.add(tilt);const spin=new T.Group();tilt.add(spin);
const VN=M?5000:10000,vp=new Float32Array(VN*3),vc=new Float32Array(VN*3),c1=new T.Color(0xffffff),c2=new T.Color(0x38bdf8),c3=new T.Color(0x4f46e5),tc=new T.Color();
for(let i=0;i<VN;i++){const r=Math.pow(Math.random(),1.4)*16,an=(i%3)/3*6.283+r*.55+R(-.25,.25)*(1+r*.05);vp.set([Math.cos(an)*r,R(-.4,.4)*(1.2-r/18),Math.sin(an)*r],i*3);const k=r/16;if(k<.25)tc.copy(c1).lerp(c2,k/.25);else tc.copy(c2).lerp(c3,(k-.25)/.75);vc.set([tc.r,tc.g,tc.b],i*3)}
const vg=new T.BufferGeometry();vg.setAttribute('position',new T.BufferAttribute(vp,3));vg.setAttribute('color',new T.BufferAttribute(vc,3));spin.add(new T.Points(vg,new T.PointsMaterial({size:.09,vertexColors:true,transparent:true,opacity:.9,blending:AD,depthWrite:false})));
const gc=document.createElement('canvas');gc.width=gc.height=128;const gx=gc.getContext('2d'),gr=gx.createRadialGradient(64,64,0,64,64,64);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.25,'rgba(120,200,255,.5)');gr.addColorStop(1,'rgba(40,100,255,0)');gx.fillStyle=gr;gx.fillRect(0,0,128,128);
const gl=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(gc),blending:AD,depthWrite:false}));gl.scale.set(11,11,1);tilt.add(gl);
const eq=['∑','∫','π','√x','Δ','∞','E=mc²','f(x)','θ','λ','≈','∂','x²+y²','sin θ'];const eqs=eq.map((t,i)=>{const c=document.createElement('canvas');c.width=256;c.height=96;const x=c.getContext('2d');x.fillStyle='rgba(190,220,255,.9)';x.font='500 52px Inter,system-ui,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(t,128,48);const s=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(c),transparent:true,opacity:.55,depthWrite:false}));s.scale.set(3.4,1.3,1);const a=i/eq.length*6.283,r=R(8,18);s.position.set(Math.cos(a)*r,R(-1,5),Math.sin(a)*r);s.userData={a,r,y:s.position.y};spin.add(s);return s});
// stars
const SN=M?500:1200,sa=new Float32Array(SN*3);for(let i=0;i<SN;i++)sa.set([R(-80,80),R(-30,40),R(-130,30)],i*3);const sg=new T.BufferGeometry();sg.setAttribute('position',new T.BufferAttribute(sa,3));const stp=new T.Points(sg,new T.PointsMaterial({color:0x9ec5ff,size:.12,transparent:true,opacity:.7,depthWrite:false}));sc.add(stp);
// camera path
const ss=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)};
const K=[[[0,9.5,16],[0,0,-6]],[[0,5.5,-26],[0,-1,-52]],[[0,2.5,-80],[0,-3,-100]],[[0,4,-90],[0,-3,-100]]].map(([p,l])=>({p:new T.Vector3(...p),l:new T.Vector3(...l)}));
let bk0=0,bkH=1,hk0=0,hkH=1,rk0=0,rkH=1,rkf=-1,fr=0;let tops=[0,1,2,3];function mt(){const H=Math.max(document.documentElement.scrollHeight,innerHeight*2.2);tops=[0,H*.3,H*.58,H*.9];rk0=1e9;hk0=1e9;bk0=1e9}
function rz(){rd.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();mt()}rz();addEventListener('resize',rz);addEventListener('load',mt);addEventListener('aq-relayout',mt);
rn.material.transparent=true;rn.visible=false;function rkSet(f){if(f===rkf)return;rkf=f;const on=f>.01;rn.visible=on;rn.material.opacity=f}
const cm=[];C.traverse(o=>{const m=o.material;if(m&&!cm.some(q=>q.m===m)){m.transparent=true;cm.push({m,o:m.opacity==null?1:m.opacity})}});let cgf=-1;function cSet(g){if(g===cgf)return;cgf=g;C.visible=g>.01;cm.forEach(q=>q.m.opacity=q.o*g)}cSet(0);cam.position.copy(K[0].p);const lk=K[0].l.clone(),tp=new T.Vector3(),tl=new T.Vector3();let mx=0,my=0,last=0;addEventListener('mousemove',e=>{mx=e.clientX/innerWidth-.5;my=e.clientY/innerHeight-.5});
(function a(n){requestAnimationFrame(a);if(document.hidden||document.documentElement.classList.contains('bgwait'))return;const t=n/1000,dt=Math.min(t-last,.05);last=t;
const y=scrollY;tp.set(mx*3+Math.sin(t*.2)*.8,9.5-my*1.4,16-y*.03-t*.7);tl.set(0,-1,tp.z-22);gh.position.z=Math.round(cam.position.z)-24;stp.position.z=cam.position.z;cam.position.lerp(tp,.06);lk.lerp(tl,.06);cam.lookAt(lk);
// pulses
pu.forEach((q,k)=>{q.s+=q.v*dt;if(q.s>q.t.t){q.t=tr[Math.floor(Math.random()*tr.length)];q.s=0}let j=1;while(j<q.t.l.length-1&&q.s>q.t.l[j])j++;const u=(q.s-q.t.l[j-1])/(q.t.l[j]-q.t.l[j-1]||1),P=q.t.p;pa[k*3]=P[j-1].x+(P[j].x-P[j-1].x)*u;pa[k*3+1]=.08;pa[k*3+2]=P[j-1].z+(P[j].z-P[j-1].z)*u});pg.attributes.position.needsUpdate=true;
// bars
bars.forEach((b,k)=>{const h=b.h*(.75+.25*Math.sin(t*.7+b.ph));const bz=wz(b);dm.position.set(b.x,0,bz);dm.scale.set(1.8,h,1.8);dm.updateMatrix();bm.setMatrixAt(k,dm.matrix);const x0=b.x-.9,x1=b.x+.9,z0=bz-.9,z1=bz+.9,C8=[[x0,0,z0],[x1,0,z0],[x1,0,z1],[x0,0,z1],[x0,h,z0],[x1,h,z0],[x1,h,z1],[x0,h,z1]];for(let e=0;e<24;e++){const v=C8[EI[e]],o=k*72+e*3;ep[o]=v[0];ep[o+1]=v[1];ep[o+2]=v[2]}});bm.instanceMatrix.needsUpdate=true;eg.attributes.position.needsUpdate=true;
// rain
{const top=rk0-scrollY,vh=innerHeight,vf=Math.max(0,Math.min(top+rkH,vh)-Math.max(top,0))/Math.min(vh,rkH);{const t3=bk0-scrollY,vb=Math.max(0,Math.min(t3+bkH,vh)-Math.max(t3,0))/Math.min(vh,bkH);rkSet(Math.round(ss(Math.max(vf,vb)*1.6-.1)*50)/50)}{const t2=hk0-scrollY,vf2=Math.max(0,Math.min(t2+hkH,vh)-Math.max(t2,0))/Math.min(vh,hkH);cSet(Math.round(ss(vf2*1.6-.1)*50)/50)}}if(rkf>0)for(let c=0;c<RC;c++){const r=rs[c];r.y-=r.v*dt;if(r.y<-8)r.y=R(14,22);for(let k=0;k<RN;k++){rp[(c*RN+k)*3+1]=r.y+k*.5}}rg.attributes.position.needsUpdate=true;
// vortex
spin.visible=false;spin.rotation.y=t*.07;eqs.forEach((s,k)=>{s.position.y=s.userData.y+Math.sin(t*.6+k)*.5});
{const hv=true;chip.visible=chipE.visible=cg.visible=false;bm.visible=el.visible=hv}rd.render(sc,cam)})(0)})();

