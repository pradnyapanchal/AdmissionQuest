'use client';

import React, { useEffect, useRef } from 'react';

/**
 * Exact 3D Animation Background copied from listing_v2.html:
 * Zone A: 3D Data Skyline (glowing wireframe skyscrapers & circuit grid)
 * Floating starfield & smooth perspective camera tracking
 * High-performance, lightweight, zero lag.
 */
export default function ThreeCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv) return;

    let isMounted = true;
    let animId = 0;
    let removeListeners: (() => void) | null = null;

    if (typeof document !== 'undefined') {
      document.documentElement.classList.remove('bgwait');
    }

    const startAnimation = () => {
      const THREE = (window as any).THREE;
      if (!THREE || !isMounted) return;

      const T = THREE;
      const M = window.innerWidth < 700;
      const R = (a: number, b: number) => a + Math.random() * (b - a);

      const sc = new T.Scene();
      sc.fog = new T.FogExp2(0x050f1d, 0.014);
      const cam = new T.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 300);

      const rd = new T.WebGLRenderer({ canvas: cv, antialias: !M });
      rd.setPixelRatio(Math.min(window.devicePixelRatio || 1, M ? 1.25 : 1.5));
      rd.setSize(window.innerWidth, window.innerHeight, false);
      rd.setClearColor(0x050f1d, 0);

      const AD = T.AdditiveBlending;

      // ZONE A: circuit board + data skyline
      const A = new T.Group();
      sc.add(A);

      const D8 = [
        [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]
      ].map(([x, z]) => {
        const l = Math.hypot(x, z);
        return [x / l, z / l];
      });

      const sp: number[] = [];
      const tr: { p: any[]; l: number[]; t: number }[] = [];
      for (let i = 0; i < (M ? 100 : 190); i++) {
        const sd = i % 4;
        const ln = R(-2.2, 2.2);
        let x: number, z: number, d: number;
        if (!sd) { x = 2.4; z = ln; d = 0; }
        else if (sd === 1) { x = ln; z = 2.4; d = 2; }
        else if (sd === 2) { x = -2.4; z = ln; d = 4; }
        else { x = ln; z = -2.4; d = 6; }

        const p = [new T.Vector3(x, 0, z)];
        for (let k = 0, n = 3 + Math.floor(Math.random() * 3); k < n; k++) {
          const L = R(2, 7);
          x += D8[d][0] * L;
          z += D8[d][1] * L;
          p.push(new T.Vector3(x, 0, z));
          d = (d + (Math.random() < 0.5 ? 1 : 7)) % 8;
        }
        const ln2 = [0];
        let c = 0;
        for (let k = 1; k < p.length; k++) {
          sp.push(p[k - 1].x, 0, p[k - 1].z, p[k].x, 0, p[k].z);
          c += p[k].distanceTo(p[k - 1]);
          ln2.push(c);
        }
        tr.push({ p, l: ln2, t: c });
      }

      const tg = new T.BufferGeometry();
      tg.setAttribute('position', new T.BufferAttribute(new Float32Array(sp), 3));
      A.add(
        new T.LineSegments(
          tg,
          new T.LineBasicMaterial({ color: 0x2f6bff, transparent: true, opacity: 0.55 })
        )
      );

      const gh = new T.GridHelper(90, 90, 0x16396b, 0x0c2244);
      gh.position.y = -0.05;
      (gh.material as any).transparent = true;
      (gh.material as any).opacity = 0.55;
      A.add(gh);

      const chip = new T.Mesh(new T.BoxGeometry(4, 0.3, 4), new T.MeshBasicMaterial({ color: 0x0b2347 }));
      A.add(chip);
      const chipE = new T.LineSegments(
        new T.EdgesGeometry(chip.geometry),
        new T.LineBasicMaterial({ color: 0x7dd3fc })
      );
      A.add(chipE);
      const cg = new T.GridHelper(2.6, 13, 0x38bdf8, 0x1d4f91);
      cg.position.y = 0.2;
      A.add(cg);

      const PN = M ? 40 : 90;
      const pu = [...Array(PN)].map(() => ({
        t: tr[Math.floor(Math.random() * tr.length)],
        s: 0,
        v: R(2.5, 6)
      }));
      pu.forEach(q => (q.s = R(0, q.t.t)));

      const pg = new T.BufferGeometry();
      const pa = new Float32Array(PN * 3);
      pg.setAttribute('position', new T.BufferAttribute(pa, 3));
      const pp = new T.Points(
        pg,
        new T.PointsMaterial({
          color: 0x8be9ff,
          size: 0.32,
          transparent: true,
          blending: AD,
          depthWrite: false
        })
      );
      pp.frustumCulled = false;
      A.add(pp);

      // Data Skyline Bars (3D Wireframe Towers)
      const bars: { x: number; z: number; h: number; ph: number; c: any }[] = [];
      for (let x = -19; x <= 19; x += 2.4) {
        for (let z = -56; z < -8; z += 2.4) {
          if (M && bars.length % 2) continue;
          const h =
            1 +
            5.5 * Math.exp(-((x - 5) ** 2 + (z + 16) ** 2) / 38) +
            3.5 * Math.exp(-((x + 9) ** 2 + (z + 14) ** 2) / 26) +
            2.6 * Math.max(0, Math.sin(x * 0.35) * Math.cos(z * 0.29)) +
            R(0, 1.4);
          bars.push({
            x,
            z,
            h,
            ph: R(0, 6),
            c: new T.Color().setHSL(0.64 - Math.min(1, (x + 19) / 38) * 0.08, 0.8, 0.55)
          });
        }
      }

      const bm = new T.InstancedMesh(
        new T.BoxGeometry(1, 1, 1).translate(0, 0.5, 0),
        new T.MeshBasicMaterial({ transparent: true, opacity: 0.28, depthWrite: false }),
        bars.length
      );
      bars.forEach((b, i) => bm.setColorAt(i, b.c));
      bm.frustumCulled = false;
      A.add(bm);

      const ep = new Float32Array(bars.length * 72);
      const eg = new T.BufferGeometry();
      eg.setAttribute('position', new T.BufferAttribute(ep, 3));
      const el = new T.LineSegments(
        eg,
        new T.LineBasicMaterial({ color: 0x62c1ff, transparent: true, opacity: 0.75, blending: AD })
      );
      el.frustumCulled = false;
      A.add(el);

      const EI = [
        0, 1, 1, 2, 2, 3, 3, 0, 4, 5, 5, 6, 6, 7, 7, 4, 0, 4, 1, 5, 2, 6, 3, 7
      ];
      const dm = new T.Object3D();
      const SPN = 48;
      const wz = (b: { z: number }) =>
        b.z + SPN * Math.floor((cam.position.z - 14 - b.z) / SPN);

      // Stars
      const SN = M ? 500 : 1200;
      const sa = new Float32Array(SN * 3);
      for (let i = 0; i < SN; i++) {
        sa.set([R(-80, 80), R(-30, 40), R(-130, 30)], i * 3);
      }
      const sg = new T.BufferGeometry();
      sg.setAttribute('position', new T.BufferAttribute(sa, 3));
      const stp = new T.Points(
        sg,
        new T.PointsMaterial({
          color: 0x9ec5ff,
          size: 0.12,
          transparent: true,
          opacity: 0.7,
          depthWrite: false
        })
      );
      sc.add(stp);

      // Camera Path & Mouse Tracking
      cam.position.set(0, 9.5, 16);
      const lk = new T.Vector3(0, 0, -6);
      const tp = new T.Vector3();
      const tl = new T.Vector3();
      let mx = 0, my = 0, last = 0;

      const onMouseMove = (e: MouseEvent) => {
        mx = e.clientX / window.innerWidth - 0.5;
        my = e.clientY / window.innerHeight - 0.5;
      };
      window.addEventListener('mousemove', onMouseMove, { passive: true });

      const onResize = () => {
        if (!isMounted) return;
        rd.setSize(window.innerWidth, window.innerHeight, false);
        cam.aspect = window.innerWidth / window.innerHeight;
        cam.updateProjectionMatrix();
      };
      window.addEventListener('resize', onResize, { passive: true });

      removeListeners = () => {
        window.removeEventListener('mousemove', onMouseMove);
        window.removeEventListener('resize', onResize);
      };

      // Render Loop
      const animate = (n: number) => {
        if (!isMounted) return;
        animId = requestAnimationFrame(animate);
        if (document.hidden) return;

        const t = n / 1000;
        const dt = Math.min(t - last, 0.05);
        last = t;

        const y = window.scrollY;
        tp.set(mx * 3 + Math.sin(t * 0.2) * 0.8, 9.5 - my * 1.4, 16 - y * 0.03 - t * 0.7);
        tl.set(0, -1, tp.z - 22);
        gh.position.z = Math.round(cam.position.z) - 24;
        stp.position.z = cam.position.z;
        cam.position.lerp(tp, 0.06);
        lk.lerp(tl, 0.06);
        cam.lookAt(lk);

        // Pulses
        pu.forEach((q, k) => {
          q.s += q.v * dt;
          if (q.s > q.t.t) {
            q.t = tr[Math.floor(Math.random() * tr.length)];
            q.s = 0;
          }
          let j = 1;
          while (j < q.t.l.length - 1 && q.s > q.t.l[j]) j++;
          const u = (q.s - q.t.l[j - 1]) / (q.t.l[j] - q.t.l[j - 1] || 1);
          const P = q.t.p;
          pa[k * 3] = P[j - 1].x + (P[j].x - P[j - 1].x) * u;
          pa[k * 3 + 1] = 0.08;
          pa[k * 3 + 2] = P[j - 1].z + (P[j].z - P[j - 1].z) * u;
        });
        pg.attributes.position.needsUpdate = true;

        // Bars (Wireframe Skyline City Blocks)
        bars.forEach((b, k) => {
          const h = b.h * (0.75 + 0.25 * Math.sin(t * 0.7 + b.ph));
          const bz = wz(b);
          dm.position.set(b.x, 0, bz);
          dm.scale.set(1.8, h, 1.8);
          dm.updateMatrix();
          bm.setMatrixAt(k, dm.matrix);
          const x0 = b.x - 0.9, x1 = b.x + 0.9, z0 = bz - 0.9, z1 = bz + 0.9;
          const C8 = [
            [x0, 0, z0], [x1, 0, z0], [x1, 0, z1], [x0, 0, z1],
            [x0, h, z0], [x1, h, z0], [x1, h, z1], [x0, h, z1]
          ];
          for (let e = 0; e < 24; e++) {
            const v = C8[EI[e]];
            const o = k * 72 + e * 3;
            ep[o] = v[0];
            ep[o + 1] = v[1];
            ep[o + 2] = v[2];
          }
        });
        bm.instanceMatrix.needsUpdate = true;
        eg.attributes.position.needsUpdate = true;

        chip.visible = chipE.visible = cg.visible = false;
        bm.visible = el.visible = true;

        rd.render(sc, cam);
      };

      animate(0);
    };

    // Ensure Three.js script is loaded and ready
    const ensureThree = (cb: () => void) => {
      if ((window as any).THREE) {
        cb();
        return;
      }
      let script = document.querySelector('script[src="/three.min.js"]') as HTMLScriptElement;
      if (!script) {
        script = document.createElement('script');
        script.src = '/three.min.js';
        script.async = false;
        document.head.appendChild(script);
      }
      script.addEventListener('load', () => {
        if (isMounted) cb();
      });
      const interval = setInterval(() => {
        if ((window as any).THREE) {
          clearInterval(interval);
          if (isMounted) cb();
        }
      }, 50);
      setTimeout(() => clearInterval(interval), 5000);
    };

    ensureThree(() => {
      if (isMounted) startAnimation();
    });

    return () => {
      isMounted = false;
      if (animId) cancelAnimationFrame(animId);
      if (removeListeners) removeListeners();
    };
  }, []);

  return (
    <canvas
      id="bg3d"
      ref={canvasRef}
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        width: '100%',
        height: '100%',
        zIndex: 0,
        display: 'block',
        pointerEvents: 'none',
      }}
    />
  );
}
