/* Rust Blade — shared effects (embers, sparks, slash transitions, tilt, reveal) */
(function () {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const RBfx = (window.RBfx = { reduce });

  /* ---------- Ember / spark field on a canvas ---------- */
  RBfx.embers = function (canvas, opts = {}) {
    const ctx = canvas.getContext("2d");
    const o = Object.assign({ density: 70, rise: 1, burstOnClick: null }, opts);
    let w = 0, h = 0, dpr = 1, parts = [], running = true, visible = true;
    const mouse = { x: -999, y: -999 };

    function size() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      const r = canvas.getBoundingClientRect();
      w = r.width; h = r.height;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    function ember(fromBottom) {
      return {
        x: Math.random() * w,
        y: fromBottom ? h + Math.random() * 40 : Math.random() * h,
        vx: (Math.random() - 0.5) * 0.4,
        vy: -(0.35 + Math.random() * 1.1) * o.rise,
        r: 0.6 + Math.random() * 2.2,
        life: 1, decay: 0.0015 + Math.random() * 0.004,
        wob: Math.random() * Math.PI * 2, spark: false
      };
    }
    function spark(x, y, power = 1) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.6;
      const s = (3 + Math.random() * 9) * power;
      return { x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, r: 0.8 + Math.random() * 1.6,
               life: 1, decay: 0.012 + Math.random() * 0.02, wob: 0, spark: true, px: x, py: y };
    }
    RBfx.burst = RBfx.burst || null;
    const api = {
      burst(x, y, n = 60, power = 1) { if (reduce) return; for (let i = 0; i < n; i++) parts.push(spark(x, y, power)); },
      stop() { running = false; }
    };

    function frame() {
      if (!running) return;
      requestAnimationFrame(frame);
      if (!visible) return;
      ctx.clearRect(0, 0, w, h);
      ctx.globalCompositeOperation = "lighter";
      const target = reduce ? 0 : Math.round(o.density * (w / 1400 + 0.3));
      let embersNow = 0;
      for (const p of parts) if (!p.spark) embersNow++;
      if (embersNow < target && Math.random() < 0.6) parts.push(ember(true));
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i];
        if (p.spark) {
          p.px = p.x; p.py = p.y;
          p.vy += 0.25; p.vx *= 0.985; p.vy *= 0.985;
          p.x += p.vx; p.y += p.vy;
        } else {
          p.wob += 0.03;
          p.x += p.vx + Math.sin(p.wob) * 0.35;
          p.y += p.vy;
          const dx = p.x - mouse.x, dy = p.y - mouse.y, d2 = dx * dx + dy * dy;
          if (d2 < 12000) { const f = (12000 - d2) / 12000; p.x += dx * 0.03 * f; p.y += dy * 0.03 * f; }
        }
        p.life -= p.decay;
        if (p.life <= 0 || p.y < -20 || p.y > h + 60) { parts.splice(i, 1); continue; }
        const flick = p.spark ? 1 : 0.6 + Math.random() * 0.4;
        const a = Math.max(0, p.life) * flick;
        if (p.spark) {
          ctx.strokeStyle = `rgba(255,${180 + Math.random() * 60 | 0},120,${a})`;
          ctx.lineWidth = p.r; ctx.lineCap = "round";
          ctx.beginPath(); ctx.moveTo(p.px, p.py); ctx.lineTo(p.x, p.y); ctx.stroke();
        } else {
          const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 4);
          g.addColorStop(0, `rgba(255,210,150,${a})`);
          g.addColorStop(0.3, `rgba(233,131,58,${a * 0.7})`);
          g.addColorStop(1, "rgba(181,82,10,0)");
          ctx.fillStyle = g;
          ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 4, 0, Math.PI * 2); ctx.fill();
        }
      }
      ctx.globalCompositeOperation = "source-over";
    }
    size();
    if (!reduce) for (let i = 0; i < o.density * 0.6; i++) parts.push(ember(false));
    window.addEventListener("resize", size);
    canvas.parentElement.addEventListener("pointermove", (e) => {
      const r = canvas.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top;
    });
    new IntersectionObserver((es) => { visible = es[0].isIntersecting; }).observe(canvas);
    requestAnimationFrame(frame);
    return api;
  };

  /* ---------- Slash page transition ---------- */
  const slash = document.getElementById("slash");
  RBfx.leave = function (href) {
    if (reduce || !slash) { location.href = href; return; }
    slash.classList.remove("open");
    void slash.offsetWidth;
    slash.classList.add("go");
    setTimeout(() => (location.href = href), 560);
  };
  document.addEventListener("click", (e) => {
    const a = e.target.closest("a[data-slash]");
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    RBfx.leave(a.getAttribute("href"));
  });
  // arriving after a slash: open the curtain
  if (slash && sessionStorage.getItem("rb-slash") === "1" && !reduce) {
    slash.classList.add("open");
    setTimeout(() => slash.classList.remove("open"), 700);
  }
  window.addEventListener("pagehide", () => sessionStorage.setItem("rb-slash", "1"));
  window.addEventListener("pageshow", (e) => { if (e.persisted && slash) slash.classList.remove("go"); });

  /* ---------- Reveal on scroll ---------- */
  RBfx.reveal = function () {
    const io = new IntersectionObserver((es) => {
      es.forEach((en) => { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } });
    }, { threshold: 0.15, rootMargin: "0px 0px -8% 0px" });
    document.querySelectorAll(".reveal").forEach((el) => io.observe(el));
  };

  /* ---------- 3D tilt on hover ---------- */
  RBfx.tilt = function (root = document) {
    if (reduce || matchMedia("(hover: none)").matches) return;
    root.querySelectorAll("[data-tilt]").forEach((el) => {
      el.addEventListener("pointermove", (e) => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        el.style.transform = `perspective(900px) rotateY(${x * 8}deg) rotateX(${-y * 8}deg) translateY(-4px)`;
      });
      el.addEventListener("pointerleave", () => { el.style.transform = ""; });
    });
  };
})();
