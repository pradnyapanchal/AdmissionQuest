/* AdmissionQuest Homepage Exact Animations (Isometric Cube Lattice, Hero Clip, Girl Stage Fit, Orbiting Galaxy Planets, Budget Rain, Exams->Scholarships Waterfall) */
(function () {
  window.initAQGirlHomeFX = function () {
    var cleanups = [];
    var RM = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var R3 = Math.sqrt(3) / 2;

    /* 1. Isometric cube lattice background on canvas.plx */
    document.querySelectorAll('canvas.plx').forEach(function (cv) {
      if (cv.dataset.aqLatInit === '1') return;
      cv.dataset.aqLatInit = '1';
      var o = cv.dataset.plx === 'hero' ? { cols: 9, min: 80, max: 150, a: 0.18 } : { cols: 8, min: 90, max: 170, a: 0.16 };
      var x = cv.getContext('2d');
      if (!x) return;
      var W = 0, H = 0, dpr = Math.min(window.devicePixelRatio || 1, 1.5), vis = true, S = 100, P = [], E = [], T = [], rafId = 0, alive = true;
      function pt(q, r) { return { x: S * (q + r / 2), y: S * R3 * r }; }
      function size() {
        var r0 = cv.getBoundingClientRect();
        W = Math.max(r0.width, 1); H = Math.max(r0.height, 1);
        cv.width = W * dpr; cv.height = H * dpr;
        x.setTransform(dpr, 0, 0, dpr, 0, 0);
        S = Math.max(o.min, Math.min(o.max, W / o.cols));
        P = []; E = []; T = [];
        var rows = Math.ceil(H / (S * R3)) + 2;
        for (var r = -1; r < rows; r++) {
          var q0 = Math.floor(-r / 2) - 1, q1 = Math.ceil(W / S - r / 2) + 1;
          for (var q = q0; q <= q1; q++) {
            var p = pt(q, r), c = ((q - r) % 3 + 3) % 3;
            P.push({ x: p.x, y: p.y, c: c, s: Math.random() * 6.28 });
            var h = pt(q + 1, r); E.push([p.x, p.y, h.x, h.y]);
            var d1 = pt(q, r + 1), d2 = pt(q - 1, r + 1);
            var c1 = ((q - (r + 1)) % 3 + 3) % 3, c2 = ((q - 1 - (r + 1)) % 3 + 3) % 3;
            if (c === 0 || c1 === 0) E.push([p.x, p.y, d1.x, d1.y]);
            if (c === 0 || c2 === 0) E.push([p.x, p.y, d2.x, d2.y]);
            T.push([p.x, p.y, h.x, h.y, d1.x, d1.y, ((q + r) & 1) ? 1 : 0]);
            T.push([h.x, h.y, d1.x, d1.y, pt(q + 1, r + 1).x, pt(q + 1, r + 1).y, ((q + r) & 1) ? 0 : 1]);
          }
        }
      }
      function draw(t) {
        x.clearRect(0, 0, W, H);
        var i, e, sw = ((t * 0.00006) % 1) * (W + H) * 1.6 - H * 0.3;
        for (i = 0; i < T.length; i++) {
          var f = T[i];
          x.fillStyle = f[6] ? 'rgba(60,120,240,.05)' : 'rgba(255,255,255,.18)';
          x.beginPath(); x.moveTo(f[0], f[1]); x.lineTo(f[2], f[3]); x.lineTo(f[4], f[5]); x.closePath(); x.fill();
        }
        x.lineWidth = 1; x.strokeStyle = 'rgba(37,99,235,' + o.a + ')';
        x.beginPath(); for (i = 0; i < E.length; i++) { e = E[i]; x.moveTo(e[0], e[1]); x.lineTo(e[2], e[3]); } x.stroke();
        var g = x.createLinearGradient(sw - 260, 0, sw + 260, 260);
        g.addColorStop(0, 'rgba(60,140,255,0)'); g.addColorStop(0.5, 'rgba(60,140,255,.6)'); g.addColorStop(1, 'rgba(60,140,255,0)');
        x.strokeStyle = g; x.lineWidth = 1.2;
        x.beginPath(); for (i = 0; i < E.length; i++) { e = E[i]; x.moveTo(e[0], e[1]); x.lineTo(e[2], e[3]); } x.stroke();
        for (i = 0; i < P.length; i++) {
          var p = P[i]; if (p.c) continue;
          var tw = 0.5 + 0.5 * Math.sin(t * 0.0017 + p.s), rr = 5 + 9 * tw;
          var gr = x.createRadialGradient(p.x, p.y, 0, p.x, p.y, rr);
          gr.addColorStop(0, 'rgba(90,160,255,' + (0.55 * tw + 0.15) + ')'); gr.addColorStop(1, 'rgba(90,160,255,0)');
          x.fillStyle = gr; x.beginPath(); x.arc(p.x, p.y, rr, 0, 6.3); x.fill();
          x.strokeStyle = 'rgba(255,255,255,' + (0.5 + 0.45 * tw) + ')'; x.lineWidth = 1;
          var L = 6 + 10 * tw; x.beginPath(); x.moveTo(p.x - L, p.y); x.lineTo(p.x + L, p.y); x.moveTo(p.x, p.y - L); x.lineTo(p.x, p.y + L); x.stroke();
          x.fillStyle = 'rgba(37,99,235,' + (0.6 + 0.35 * tw) + ')'; x.beginPath(); x.arc(p.x, p.y, 1.8, 0, 6.3); x.fill();
        }
      }
      var lastPlx = 0;
      function loop(t) {
        if (!alive || !vis) return;
        if (!document.hidden && t - lastPlx >= 36) { lastPlx = t; draw(t); }
        if (!RM) rafId = requestAnimationFrame(loop);
      }
      var onResize = function () { requestAnimationFrame(function () { size(); draw(2000); }); };
      requestAnimationFrame(function () { if (!alive) return; size(); draw(2000); if (!RM) rafId = requestAnimationFrame(loop); });
      window.addEventListener('resize', onResize);
      var io = null;
      if ('IntersectionObserver' in window && cv.parentNode) {
        io = new IntersectionObserver(function (en) {
          var nextVis = en[0].isIntersecting;
          if (nextVis === vis) return;
          vis = nextVis;
          if (vis && !RM && alive) {
            cancelAnimationFrame(rafId);
            rafId = requestAnimationFrame(loop);
          } else if (!vis) {
            cancelAnimationFrame(rafId);
          }
        });
        io.observe(cv.parentNode);
      }
      cleanups.push(function () {
        alive = false; cancelAnimationFrame(rafId); window.removeEventListener('resize', onResize);
        if (io) io.disconnect(); cv.dataset.aqLatInit = '';
      });
    });

    /* 2. Clip fixed 3D canvas to hero area only */
    (function () {
      var h = document.getElementById('top'), r = document.documentElement, q = 0;
      function u() {
        q = 0; if (!h) return;
        var b = h.getBoundingClientRect().bottom;
        var cut = Math.min(window.innerHeight, Math.max(0, window.innerHeight - b));
        r.style.setProperty('--hcut', cut + 'px');
      }
      function t() { if (!q) q = requestAnimationFrame(u); }
      window.addEventListener('scroll', t, { passive: true });
      window.addEventListener('resize', t);
      t();
      cleanups.push(function () {
        window.removeEventListener('scroll', t); window.removeEventListener('resize', t);
        r.style.removeProperty('--hcut');
      });
    })();

    /* 3. Orbiting solar-system planets inside reading-girl galaxy hair */
    (function () {
      var NS = 'http://www.w3.org/2000/svg';
      var svg = document.querySelector('.girl-art');
      var mg = svg && svg.querySelector('g[mask]');
      if (!svg || !mg || svg.dataset.aqPlanetsInit === '1') return;
      svg.dataset.aqPlanetsInit = '1';
      function E(t, a, h) {
        var e = document.createElementNS(NS, t);
        for (var k in a) e.setAttribute(k, a[k]);
        if (h) e.innerHTML = h;
        return e;
      }
      var defs = E('defs', {}); svg.insertBefore(defs, svg.firstChild);
      function grad(id, c0, c1) {
        defs.appendChild(E('radialGradient', { id: id, cx: '.35', cy: '.3', r: '.85' }, '<stop offset="0" stop-color="' + c0 + '"/><stop offset="1" stop-color="' + c1 + '"/>'));
      }
      defs.appendChild(E('radialGradient', { id: 'pShade', cx: '.34', cy: '.3', r: '.8' }, '<stop offset=".45" stop-color="#0b0630" stop-opacity="0"/><stop offset="1" stop-color="#0b0630" stop-opacity=".62"/>'));
      var PL = [
        { n: 'Mercury', r: 0.42, sp: 11, c: ['#cfcac4', '#6d6862'], d: '<circle cx="-12" cy="-8" r="6" fill="#8a847d" opacity=".6"/><circle cx="10" cy="10" r="8" fill="#8a847d" opacity=".55"/>' },
        { n: 'Venus', r: 0.7, sp: 9, c: ['#fbe3a8', '#c58a38'], d: '<path d="M-40-14q20-12 40 0t40 0M-40 2q20-12 40 0t40 0" fill="none" stroke="#e9b765" stroke-width="7" opacity=".55"/>' },
        { n: 'Earth', r: 0.75, sp: 10, c: ['#5db2ff', '#14459b'], d: '<path d="M-26-18Q-14-30 0-22 8-14-4-6-10 4-22 0-30-6-26-18Z" fill="#4caf50"/><path d="M8 0Q22-6 30 6 32 20 20 30 10 26 12 12 6 8 8 0Z" fill="#43a047"/>' },
        { n: 'Mars', r: 0.55, sp: 12, c: ['#f08a5d', '#8c2f17'], d: '<ellipse cx="0" cy="-37" rx="14" ry="5" fill="#fff" opacity=".85"/>' },
        { n: 'Jupiter', r: 1.25, sp: 6, c: ['#f3dcb8', '#b8844f'], d: '<rect x="-40" y="-30" width="80" height="9" fill="#c98f5a" opacity=".75"/><rect x="-40" y="2" width="80" height="10" fill="#b8703f" opacity=".7"/><ellipse cx="14" cy="14" rx="9" ry="5.5" fill="#c0482a"/>' },
        { n: 'Saturn', r: 1.05, sp: 7, ring: 1, c: ['#f7e6b6', '#b9964f'], d: '<rect x="-40" y="-26" width="80" height="8" fill="#d9bd7c" opacity=".7"/><rect x="-40" y="10" width="80" height="9" fill="#c4a05c" opacity=".7"/>' },
        { n: 'Uranus', r: 0.8, sp: 8, ring: 2, c: ['#c8f6f4', '#4fb0c2'], d: '<ellipse cx="-8" cy="-12" rx="22" ry="8" fill="#fff" opacity=".18"/>' },
        { n: 'Neptune', r: 0.8, sp: 8, c: ['#6c9bff', '#1b32a0'], d: '<path d="M-38-8q20-10 40 0t38-2" fill="none" stroke="#bcd3ff" stroke-width="5" opacity=".55"/>' }
      ];
      PL = PL.concat(PL.map(function (p) { var q = Object.assign({}, p); q.r = p.r * 0.72; q.sp = p.sp * 1.15; return q; }));
      var S = 36, P = [], BX = [170, 850], BY = [70, 390], WX = [-140, 1150], WY = [-60, 520];
      PL.forEach(function (p, i) {
        var id = 'pg' + i, R = S * p.r; grad(id, p.c[0], p.c[1]);
        var g = E('g', {}), k = R / 40;
        var inner = '<circle r="40" fill="url(#' + id + ')"/><g clip-path="url(#pc' + i + ')">' + p.d + '</g><circle r="40" fill="url(#pShade)"/>';
        defs.appendChild(E('clipPath', { id: 'pc' + i }, '<circle r="40"/>'));
        var back = '', front = '';
        if (p.ring === 1) {
          back = '<path d="M-82 0A82 20 0 0 1 82 0" fill="none" stroke="#d8c08a" stroke-width="7" opacity=".9"/>';
          front = '<path d="M-82 0A82 20 0 0 0 82 0" fill="none" stroke="#e6d09a" stroke-width="7"/>';
        }
        if (p.ring === 2) { back = '<ellipse rx="12" ry="62" fill="none" stroke="#aee6ea" stroke-width="3" opacity=".6"/>'; }
        g.innerHTML = '<g transform="scale(' + k + ')"><g transform="' + (p.ring === 1 ? 'rotate(-18)' : '') + '">' + back + inner + front + '</g></g>';
        mg.appendChild(g);
        var a = Math.random() * 6.283, v = p.sp * 5.5 * (0.8 + Math.random() * 0.4);
        var rr = R * (p.ring === 1 ? 2 : 1.05);
        P.push({ g: g, R: rr, r: R, x: BX[0] + rr + Math.random() * (BX[1] - BX[0] - 2 * rr), y: BY[0] + rr + Math.random() * (BY[1] - BY[0] - 2 * rr), vx: Math.cos(a) * v, vy: Math.sin(a) * v });
      });
      function drawP() { P.forEach(function (p) { p.g.setAttribute('transform', 'translate(' + p.x.toFixed(1) + ' ' + p.y.toFixed(1) + ')'); }); }
      drawP();
      if (RM) return;
      var last = performance.now(), lastDraw = 0, alive = true, vis = true, rafId = 0;
      function step(now) {
        if (!alive || !vis) return;
        rafId = requestAnimationFrame(step);
        if (document.hidden || now - lastDraw < 33) return;
        lastDraw = now;
        var dt = Math.min(0.05, (now - last) / 1000); last = now;
        P.forEach(function (p) {
          p.x += p.vx * dt; p.y += p.vy * dt;
          if (p.x < WX[0] - p.R) p.x = WX[1] + p.R; else if (p.x > WX[1] + p.R) p.x = WX[0] - p.R;
          if (p.y < WY[0] - p.R) p.y = WY[1] + p.R; else if (p.y > WY[1] + p.R) p.y = WY[0] - p.R;
        });
        drawP();
      }
      var girlIo = null;
      if ('IntersectionObserver' in window) {
        girlIo = new IntersectionObserver(function (en) {
          var nextVis = en[0].isIntersecting;
          if (nextVis === vis) return;
          vis = nextVis;
          if (vis && alive) {
            last = performance.now();
            cancelAnimationFrame(rafId);
            rafId = requestAnimationFrame(step);
          } else if (!vis) {
            cancelAnimationFrame(rafId);
          }
        });
        girlIo.observe(svg);
      }
      rafId = requestAnimationFrame(step);
      cleanups.push(function () { alive = false; cancelAnimationFrame(rafId); if (girlIo) girlIo.disconnect(); });
    })();

    /* 4. Exact waterfall/rain animation ONLY on Popular entrance exams (#exams) and Scholarships (#scholarships) */
    (function () {
      var ex = document.getElementById('exams'), sc = document.getElementById('scholarships');
      if (!ex || !sc || document.getElementById('aq-wf')) return;
      function rng(a) {
        return function () {
          a |= 0; a = (a + 0x6D2B79F5) | 0;
          var t = Math.imul(a ^ (a >>> 15), 1 | a);
          t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
          return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
      }
      function geo() {
        var a = ex.getBoundingClientRect(), b = sc.getBoundingClientRect();
        topY = a.top + window.scrollY; botY = b.bottom + window.scrollY; y0 = b.top + window.scrollY + b.height * 0.45;
      }
      var cv = document.createElement('canvas'); cv.id = 'aq-wf'; cv.setAttribute('aria-hidden', 'true');
      var cx = cv.getContext('2d'); if (!cx) return;
      var W = 0, H = 0, D = 1, S = [], topY = 0, botY = 0, y0 = 0, t0 = performance.now(), lastWf = 0, exVis = false, scVis = false, wfRun = false, alive = true, rafId = 0, initRaf = 0;
      function size() {
        geo();
        D = Math.min(window.devicePixelRatio || 1, 1.25);
        W = window.innerWidth; H = window.innerHeight;
        cv.width = Math.round(W * D); cv.height = Math.round(H * D);
        var R = rng(7), n = Math.round(Math.min(130, Math.max(60, W / 10))); S = [];
        for (var i = 0; i < n; i++) {
          var c = (R() + R() + R()) / 3;
          S.push({ x: 0.5 + (c - 0.5) * 0.85, w: 0.6 + R() * 1.15, a: 0.07 + R() * 0.11, p: [topY - 280 + R() * (botY - topY + 280), topY - 280 + R() * (botY - topY + 280)], v: 220 + R() * 480, l: 130 + R() * 300 });
        }
      }
      function xAt(a, y) {
        if (y <= y0) return a.x * W;
        var u = Math.min(1, (y - y0) / Math.max(1, botY - y0)), m = 0.5 * W, e = 1.1 * Math.pow(u, 2.3);
        return m + (a.x * W - m) * (1 + 4 * e);
      }
      function seg(a, y1) {
        var y0_ = y1 - a.l; if (y1 < topY || y0_ > botY) return;
        var g = cx.createLinearGradient(0, y0_, 0, y1);
        g.addColorStop(0, 'rgba(96,165,250,0)'); g.addColorStop(0.68, 'rgba(59,130,246,.32)'); g.addColorStop(1, 'rgba(14,165,233,.72)');
        cx.strokeStyle = g; cx.lineWidth = a.w * 0.85 + 0.35; cx.beginPath();
        var N = Math.max(14, Math.ceil((y1 - y0_) / 8));
        for (var i = 0; i <= N; i++) { var y = y0_ + (y1 - y0_) * i / N; if (i) cx.lineTo(xAt(a, y), y); else cx.moveTo(xAt(a, y), y); }
        cx.stroke();
        cx.fillStyle = 'rgba(14,165,233,.65)'; cx.beginPath(); cx.arc(xAt(a, y1), y1, a.w * 0.75 + 0.35, 0, 6.283); cx.fill();
      }
      function frame(t) {
        if (!alive || (!exVis && !scVis)) { wfRun = false; return; }
        rafId = requestAnimationFrame(frame);
        if (document.hidden || t - lastWf < 34) return;
        lastWf = t;
        var sy = window.scrollY;
        var ra = ex.getBoundingClientRect(), rb = sc.getBoundingClientRect();
        topY = ra.top + sy; botY = rb.bottom + sy; y0 = rb.top + sy + rb.height * 0.45;
        if (sy + H > topY && sy < botY) {
          var dt = Math.min(0.05, (t - t0) / 1000 || 0.034); t0 = t;
          var clipTop = Math.max(0, topY - sy), clipBot = Math.min(H, botY - sy);
          cx.setTransform(D, 0, 0, D, 0, 0); cx.clearRect(0, 0, W, H);
          if (clipBot > clipTop) {
            cx.save();
            cx.beginPath();
            cx.rect(0, clipTop, W, clipBot - clipTop);
            cx.clip();
            cx.save(); cx.translate(0, -sy); cx.lineCap = 'round'; cx.lineJoin = 'round';
            var ya = Math.max(topY, sy - 20), yb = Math.min(botY, sy + H + 20);
            for (var i = 0; i < S.length; i++) {
              var a = S[i];
              cx.strokeStyle = 'rgba(59,130,246,' + a.a.toFixed(3) + ')'; cx.lineWidth = a.w; cx.beginPath();
              var first = true;
              for (var y = Math.floor(ya / 18) * 18; y <= yb + 18; y += 18) {
                var yy = Math.min(y, yb), xx = xAt(a, yy);
                if (first) { cx.moveTo(xx, yy); first = false; } else cx.lineTo(xx, yy);
              }
              cx.stroke();
            }
            for (var j = 0; j < S.length; j++) {
              var b = S[j];
              for (var k = 0; k < 2; k++) {
                if (!RM) { b.p[k] += b.v * dt; if (b.p[k] - b.l > botY) b.p[k] = topY - 40 - Math.random() * 140; }
                if (b.p[k] - b.l < sy + H + 50 && b.p[k] > sy - 50) seg(b, b.p[k]);
              }
            }
            cx.restore();
            var len = Math.max(1, botY - topY), g = cx.createLinearGradient(0, topY - sy, 0, botY - sy);
            g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(Math.min(0.18, 90 / len), '#000');
            g.addColorStop(Math.max(0.75, 1 - 160 / len), '#000'); g.addColorStop(1, 'rgba(0,0,0,0)');
            cx.globalCompositeOperation = 'destination-in'; cx.fillStyle = g; cx.fillRect(0, 0, W, H);
            cx.globalCompositeOperation = 'source-over';
            cx.restore();
          }
        } else {
          cx.setTransform(D, 0, 0, D, 0, 0); cx.clearRect(0, 0, W, H);
        }
      }
      var wfIo = null;
      function syncWfRun() {
        if ((exVis || scVis) && alive) {
          if (!wfRun) { wfRun = true; t0 = performance.now(); rafId = requestAnimationFrame(frame); }
        } else {
          wfRun = false; cancelAnimationFrame(rafId);
          cx.setTransform(D, 0, 0, D, 0, 0); cx.clearRect(0, 0, W, H);
        }
      }
      var onWfResize = function () { requestAnimationFrame(size); };
      window.addEventListener('resize', onWfResize);
      initRaf = requestAnimationFrame(function () {
        if (!alive) return;
        size();
        document.body.insertBefore(cv, document.body.firstChild);
        if ('IntersectionObserver' in window) {
          wfIo = new IntersectionObserver(function (en) {
            for (var n = 0; n < en.length; n++) {
              if (en[n].target === ex) exVis = en[n].isIntersecting;
              if (en[n].target === sc) scVis = en[n].isIntersecting;
            }
            syncWfRun();
          }, { rootMargin: '120px 0px' });
          wfIo.observe(ex);
          wfIo.observe(sc);
        } else {
          exVis = true; syncWfRun();
        }
      });
      cleanups.push(function () {
        alive = false; cancelAnimationFrame(initRaf); cancelAnimationFrame(rafId); window.removeEventListener('resize', onWfResize);
        if (wfIo) wfIo.disconnect();
        if (cv.parentNode) cv.parentNode.removeChild(cv);
      });
    })();

    /* 5. Exact 3D Hexagonal Tunnel + Glowing Tiles + Streaks + Particles on Latest Blogs (#blogs) from zip SCRIPT 16 */
    (function () {
      var sec = document.getElementById('blogs');
      var cv = document.getElementById('aq-blogs-hex');
      if (!sec || !cv || cv.dataset.aqHexInit === '1') return;
      cv.dataset.aqHexInit = '1';
      var cx = cv.getContext('2d');
      if (!cx) return;
      var W = 0, H = 0, dpr = 1, vis = true, alive = true, rafId = 0;
      function rs() {
        var r = sec.getBoundingClientRect();
        dpr = Math.min(window.devicePixelRatio || 1, 1.25);
        W = Math.max(r.width, 1);
        H = Math.max(r.height, 1);
        cv.width = Math.round(W * dpr);
        cv.height = Math.round(H * dpr);
        cx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      var onHexResize = function () { requestAnimationFrame(function () { rs(); draw(2); }); };
      window.addEventListener('resize', onHexResize);
      var R = 85, CW = 1.5 * R, RH = Math.sqrt(3) * R;
      function hs(a, b, c) {
        var h = (a * 374761393 + b * 668265263 + c * 2147483) | 0;
        h = Math.imul(h ^ (h >>> 13), 1274126177) | 0;
        return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
      }
      var ST = [];
      for (var i = 0; i < 6; i++) ST.push({ x: Math.random(), l: 0.16 + Math.random() * 0.22, s: 0.03 + Math.random() * 0.05, o: Math.random() });
      var PR = [];
      for (var j = 0; j < 28; j++) PR.push({ x: Math.random(), y: Math.random(), s: 0.008 + Math.random() * 0.015, p: Math.random() * 6.28, r: 0.7 + Math.random() * 1.2 });
      function plane(t, sg) {
        var k = W / 1000, dz = t * 55, sh = Math.floor(dz / RH), off = dz % RH;
        for (var r = 0; r < 16; r++) {
          var zb = 300 + r * RH - off;
          for (var q = -14; q <= 14; q++) {
            var z = zb + ((q & 1) ? RH / 2 : 0), x = q * CW;
            if (z < 230) continue;
            var f = 700 / z;
            if (Math.abs(x) * f * k > W * 0.65) continue;
            var id = hs(q, r + sh, sg), fa = Math.max(0, 1 - (z - 300) / 3400) * (sg > 0 ? 1 : 0.65);
            if (fa < 0.02) continue;
            cx.beginPath();
            for (var v = 0; v < 6; v++) {
              var a = (v / 6) * 6.283, zz = z + Math.sin(a) * R * 0.93, xx = x + Math.cos(a) * R * 0.93, ff = 700 / Math.max(zz, 60);
              var X = W / 2 + xx * ff * k, Y = H * 0.5 + sg * 310 * ff * k;
              if (v) cx.lineTo(X, Y); else cx.moveTo(X, Y);
            }
            cx.closePath();
            var lit = id > 0.82, tw = 0.5 + 0.5 * Math.sin(t * 0.9 + id * 40);
            if (lit) {
              cx.fillStyle = 'rgba(15,38,96,' + (fa * (0.14 + 0.18 * tw)).toFixed(3) + ')';
              cx.fill();
            }
            cx.strokeStyle = lit
              ? 'rgba(11,34,73,' + (fa * (0.55 + 0.3 * tw)).toFixed(3) + ')'
              : (id > 0.5 ? 'rgba(23,58,150,' + (fa * 0.42).toFixed(3) + ')' : 'rgba(37,99,235,' + (fa * 0.28).toFixed(3) + ')');
            cx.lineWidth = lit ? 1.45 : 1.0;
            cx.stroke();
          }
        }
      }
      function draw(t) {
        cx.clearRect(0, 0, W, H);
        var g = cx.createRadialGradient(W / 2, H * 0.5, 10, W / 2, H * 0.5, W * 0.55);
        g.addColorStop(0, 'rgba(37,99,235,0.14)');
        g.addColorStop(1, 'rgba(37,99,235,0)');
        cx.fillStyle = g;
        cx.fillRect(0, 0, W, H);
        plane(t, 1);
        plane(t, -1);
        ST.forEach(function (s) {
          var x = s.x * W, h = s.l * H, y = H - ((t * s.s + s.o) % 1.3) * H * 1.2 + h * 0.2;
          var gr = cx.createLinearGradient(0, y, 0, y + h);
          gr.addColorStop(0, 'rgba(37,99,235,0)');
          gr.addColorStop(1, 'rgba(13,148,136,0.45)');
          cx.fillStyle = gr;
          cx.fillRect(x, y, 1.5, h);
          cx.fillStyle = '#0d9488';
          cx.fillRect(x - 0.8, y + h - 2, 2.8, 3.2);
        });
        PR.forEach(function (p) {
          var y = ((p.y - t * p.s) % 1 + 1) % 1, a = 0.25 + 0.5 * Math.sin(t * 1.4 + p.p);
          cx.fillStyle = 'rgba(37,99,235,' + (Math.max(0, a) * 0.55).toFixed(3) + ')';
          cx.beginPath();
          cx.arc(p.x * W, y * H, p.r, 0, 6.283);
          cx.fill();
        });
      }
      var io = null, lastHexT = 0;
      function loop(n) {
        if (!alive || !vis) return;
        if (!document.hidden && n - lastHexT >= 45) { lastHexT = n; draw(n / 1000); }
        if (!RM) rafId = requestAnimationFrame(loop);
      }
      if ('IntersectionObserver' in window) {
        io = new IntersectionObserver(function (en) {
          var nextVis = en[0].isIntersecting;
          if (nextVis === vis) return;
          vis = nextVis;
          if (vis && alive) {
            if (!W || !H) { rs(); draw(2); }
            if (!RM) {
              cancelAnimationFrame(rafId);
              rafId = requestAnimationFrame(loop);
            }
          } else if (!vis) {
            cancelAnimationFrame(rafId);
          }
        });
        io.observe(sec);
      } else {
        requestAnimationFrame(function () { rs(); draw(2); if (!RM) rafId = requestAnimationFrame(loop); });
      }
      cleanups.push(function () {
        alive = false; cancelAnimationFrame(rafId); window.removeEventListener('resize', onHexResize);
        if (io) io.disconnect(); cv.dataset.aqHexInit = '';
      });
    })();

    return function () {
      cleanups.forEach(function (fn) { try { fn(); } catch (_) {} });
    };
  };
})();
