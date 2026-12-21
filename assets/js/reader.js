/* Rust Blade — chapter reader */
(function () {
  const { reduce } = window.RBfx;
  const RB = window.RB;
  const $ = (s) => document.querySelector(s);
  const body = document.body;

  /* ---------- which chapter / page ---------- */
  const q = new URLSearchParams(location.search);
  const chapters = RB.chapters.filter((c) => c.status === "out");
  let ch = chapters.find((c) => c.n === +q.get("c")) || chapters[0];
  const total = ch.pages;
  const saved = load();
  let page = clamp(+q.get("p") || (saved && !saved.done ? saved.page : 1));
  const src = (i) => `${ch.dir}/${String(i).padStart(3, "0")}.webp`;
  const thumb = (i) => `${ch.dir}/t${String(i).padStart(3, "0")}.webp`;
  function clamp(n) { return Math.min(total, Math.max(1, n | 0)); }

  document.title = `Chapter ${ch.n}: ${ch.title} — Rust Blade`;
  $("#rChNum").textContent = `Chapter ${ch.n}`;
  $("#rChTitle").textContent = ch.title;
  $("#pageTotal").textContent = total;
  $("#gridNum").textContent = ch.n;
  const scrub = $("#scrub"); scrub.max = total;

  /* ---------- settings ---------- */
  let mode = localStorage.getItem("rb-mode") || (matchMedia("(max-width: 640px)").matches ? "scroll" : "page");
  let dir = localStorage.getItem("rb-dir") || RB.direction || "rtl";

  /* ---------- progress ---------- */
  function load() { try { return JSON.parse(localStorage.getItem("rb-progress-" + ch.n) || "null"); } catch { return null; } }
  function save(done) {
    const prev = load() || {};
    localStorage.setItem("rb-progress-" + ch.n, JSON.stringify({ page, done: done || prev.done || false, t: Date.now() }));
  }
  function setUrl() { history.replaceState(null, "", `?c=${ch.n}&p=${page}`); }

  /* ---------- image cache ---------- */
  const cache = new Map();
  function getImg(i) {
    if (!cache.has(i)) {
      const im = new Image(); im.decoding = "async"; im.src = src(i);
      im.alt = `Chapter ${ch.n}, page ${i}`;
      cache.set(i, im);
    }
    return cache.get(i);
  }
  function preload(i) { for (let k = 1; k <= 3; k++) { if (i + k <= total) getImg(i + k); } if (i > 1) getImg(i - 1); }

  /* ================= PAGED MODE ================= */
  const pagesEl = $("#pages");
  const ambient = document.createElement("div"); ambient.className = "r-ambient"; pagesEl.prepend(ambient);
  let current = null, busy = false, endFx = null;

  function makeLayer(i) {
    const layer = document.createElement("div"); layer.className = "r-page";
    const im = getImg(i).cloneNode(); im.draggable = false;
    layer.appendChild(im);
    if (!getImg(i).complete) {
      const sp = document.createElement("div"); sp.className = "r-loading"; layer.appendChild(sp);
      im.addEventListener("load", () => sp.remove(), { once: true });
    }
    return layer;
  }

  function show(i, how = 0) {
    i = clamp(i);
    resetZoom();
    const next = makeLayer(i);
    pagesEl.insertBefore(next, $("#zoneLeft"));
    ambient.style.backgroundImage = `url(${src(i)})`;
    const old = current; current = next;
    if (old && how && !reduce) {
      busy = true;
      // forward in RTL = the new page sweeps in from the left; in LTR from the right
      const fromLeft = (how > 0) === (dir === "rtl");
      const start = fromLeft ? "polygon(0 0,0 0,-20% 100%,-20% 100%)" : "polygon(100% 0,100% 0,120% 100%,120% 100%)";
      const end = "polygon(0 0,120% 0,100% 100%,-20% 100%)";
      const fullL = "polygon(0 0,100% 0,120% 100%,-20% 100%)";
      const cut = document.createElement("i"); cut.className = "cut"; next.appendChild(cut);
      next.animate([{ clipPath: start }, { clipPath: fromLeft ? end : fullL }], { duration: 480, easing: "cubic-bezier(.7,0,.2,1)" });
      cut.animate([
        { left: fromLeft ? "-5%" : "105%", opacity: 1 },
        { left: fromLeft ? "105%" : "-5%", opacity: 1 }
      ], { duration: 480, easing: "cubic-bezier(.7,0,.2,1)" });
      old.animate([{ transform: "none", filter: "brightness(1)" }, { transform: `translateX(${fromLeft ? 6 : -6}%) scale(.96)`, filter: "brightness(.3)" }], { duration: 480, easing: "cubic-bezier(.7,0,.2,1)" });
      setTimeout(() => { old.remove(); cut.remove(); busy = false; }, 470);
    } else if (old) { old.remove(); }
    page = i; after();
  }

  function go(delta) {
    if (busy) return;
    if (page + delta > total) { return endCard(true); }
    if (page + delta < 1) return;
    show(page + delta, delta);
  }

  /* left/right on screen → back/forward depending on direction */
  function screenStep(side) { go((side === "left") === (dir === "rtl") ? 1 : -1); }
  // the two arrow buttons sit on screen left / right
  $("#btnPrev").addEventListener("click", () => mode === "page" ? screenStep("left") : scrollToPage(page - 1));
  $("#btnNext").addEventListener("click", () => mode === "page" ? screenStep("right") : scrollToPage(page + 1));

  /* swipe + pinch zoom + pan */
  let zoom = 1, zx = 0, zy = 0;
  const pts = new Map(); let gesture = null;
  function applyZoom() {
    const im = current && current.querySelector("img"); if (!im) return;
    im.style.transform = zoom > 1 ? `translate(${zx}px,${zy}px) scale(${zoom})` : "";
    body.classList.toggle("zoomed", zoom > 1);
  }
  function resetZoom() { zoom = 1; zx = zy = 0; applyZoom(); }
  function zoomAt(x, y, z) {
    const im = current.querySelector("img"); const r = im.getBoundingClientRect();
    // keep the point under the finger fixed
    const lx = (x - r.left) / zoom, ly = (y - r.top) / zoom;
    const baseL = r.left - zx, baseT = r.top - zy;
    zoom = Math.min(4, Math.max(1, z));
    zx = x - baseL - lx * zoom; zy = y - baseT - ly * zoom;
    if (zoom === 1) zx = zy = 0;
    applyZoom();
  }
  pagesEl.addEventListener("pointerdown", (e) => {
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 1) gesture = { x0: e.clientX, y0: e.clientY, t0: Date.now(), zx0: zx, zy0: zy, moved: false };
    if (pts.size === 2) { const [a, b] = [...pts.values()]; gesture = { pinch: Math.hypot(a.x - b.x, a.y - b.y), z0: zoom }; }
  });
  pagesEl.addEventListener("pointermove", (e) => {
    if (!pts.has(e.pointerId) || !gesture) return;
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 2 && gesture.pinch) {
      const [a, b] = [...pts.values()];
      zoomAt((a.x + b.x) / 2, (a.y + b.y) / 2, gesture.z0 * Math.hypot(a.x - b.x, a.y - b.y) / gesture.pinch);
    } else if (pts.size === 1 && !gesture.pinch) {
      const dx = e.clientX - gesture.x0, dy = e.clientY - gesture.y0;
      if (Math.abs(dx) + Math.abs(dy) > 8) gesture.moved = true;
      if (zoom > 1) { zx = gesture.zx0 + dx; zy = gesture.zy0 + dy; applyZoom(); }
    }
  });
  let lastTap = 0;
  function up(e) {
    if (!pts.has(e.pointerId)) return;
    pts.delete(e.pointerId);
    if (!gesture) return;
    if (gesture.pinch) { if (pts.size === 0) gesture = null; return; }
    const dx = e.clientX - gesture.x0, dy = e.clientY - gesture.y0, dt = Date.now() - gesture.t0;
    if (zoom === 1 && gesture.moved && Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.3 && dt < 700) {
      // swipe: finger moving right = page from the left side
      screenStep(dx > 0 ? "left" : "right");
    } else if (!gesture.moved) {
      const now = Date.now();
      if (now - lastTap < 300) { zoomAt(e.clientX, e.clientY, zoom > 1 ? 1 : 2.2); lastTap = 0; }
      else {
        const x = e.clientX / innerWidth;
        if (zoom === 1 && x <= 0.3) screenStep("left");
        else if (zoom === 1 && x >= 0.7) screenStep("right");
        else { lastTap = now; setTimeout(() => { if (lastTap === now) toggleUi(); }, 300); }
      }
    }
    gesture = null;
  }
  pagesEl.addEventListener("pointerup", up);
  pagesEl.addEventListener("pointercancel", up);
  pagesEl.addEventListener("wheel", (e) => {
    if (mode !== "page") return;
    if (e.ctrlKey) { e.preventDefault(); zoomAt(e.clientX, e.clientY, zoom * (e.deltaY < 0 ? 1.15 : 0.87)); }
  }, { passive: false });

  /* ================= SCROLL MODE ================= */
  const strip = $("#strip"); let built = false, stripIo = null;
  function buildStrip() {
    if (built) return; built = true;
    const lazy = new IntersectionObserver((es) => es.forEach((en) => {
      if (!en.isIntersecting) return;
      const im = en.target.querySelector("img");
      if (!im.src) { im.src = src(+en.target.dataset.p); im.onload = () => im.classList.add("ok"); }
      lazy.unobserve(en.target);
    }), { rootMargin: "150% 0px" });
    stripIo = new IntersectionObserver((es) => es.forEach((en) => {
      if (en.isIntersecting && mode === "scroll") { page = +en.target.dataset.p; after(true); }
    }), { rootMargin: "-50% 0px -50% 0px" });
    for (let i = 1; i <= total; i++) {
      const f = document.createElement("figure"); f.dataset.p = i; f.id = "p" + i;
      f.innerHTML = `<img alt="Chapter ${ch.n}, page ${i}"><figcaption>${i}</figcaption>`;
      strip.appendChild(f); lazy.observe(f); stripIo.observe(f);
    }
  }
  strip.addEventListener("click", () => toggleUi());
  function scrollToPage(i, smooth = true) {
    i = clamp(i);
    const f = document.getElementById("p" + i);
    if (f) f.scrollIntoView({ behavior: smooth && !reduce ? "smooth" : "auto", block: "start" });
  }

  /* ================= SHARED ================= */
  const fill = $("#scrubFill");
  function after(fromScroll) {
    $("#pageNow").textContent = page;
    scrub.value = page;
    fill.style.width = `${((page - 1) / Math.max(1, total - 1)) * 100}%`;
    preload(page);
    save(page === total);
    setUrl();
    if (!fromScroll) { $("#btnPrev").disabled = false; $("#btnNext").disabled = false; }
    document.querySelectorAll(".r-grid-list button").forEach((b) => b.classList.toggle("cur", +b.dataset.p === page));
  }

  function setMode(m) {
    mode = m; localStorage.setItem("rb-mode", m);
    body.classList.toggle("scroll-mode", m === "scroll");
    $("#modeLabel").textContent = m === "scroll" ? "Scroll" : "Pages";
    endCard(false);
    setDir(dir);
    if (m === "scroll") {
      buildStrip(); strip.after($("#endCard"));
      requestAnimationFrame(() => scrollToPage(page, false));
      $("#endCard").hidden = false;
      if (!endFx) endFx = window.RBfx.embers($("#endEmbers"), { density: 60 });
      setUi(true);
    } else {
      $("#stage").appendChild($("#endCard"));
      window.scrollTo(0, 0);
      show(page, 0);
    }
  }
  function setDir(d) {
    dir = d; localStorage.setItem("rb-dir", d);
    body.classList.toggle("dir-rtl", d === "rtl" && mode === "page");
    $("#dirLabel").textContent = matchMedia("(max-width: 640px)").matches ? (d === "rtl" ? "R→L" : "L→R") : (d === "rtl" ? "Right → left" : "Left → right");
    // arrows mirror the direction: in RTL the left arrow is "next"
    const flip = d === "rtl" && mode === "page";
    $("#btnPrev").setAttribute("aria-label", flip ? "Next page" : "Previous page");
    $("#btnNext").setAttribute("aria-label", flip ? "Previous page" : "Next page");
    $("#hint p").innerHTML = d === "rtl"
      ? "<b>Manga reads right to left.</b> Tap the left side of the page, swipe right, or press ← for the next page."
      : "Tap the right side of the page, swipe left, or press → for the next page.";
  }
  $("#btnMode").addEventListener("click", () => setMode(mode === "page" ? "scroll" : "page"));
  $("#btnDir").addEventListener("click", () => setDir(dir === "rtl" ? "ltr" : "rtl"));

  scrub.addEventListener("input", () => {
    const i = +scrub.value; previewAt(i);
    fill.style.width = `${((i - 1) / Math.max(1, total - 1)) * 100}%`;
  });
  scrub.addEventListener("change", () => {
    $("#scrubPreview").classList.remove("on");
    const i = +scrub.value;
    if (mode === "page") show(i, i > page ? 1 : -1); else scrollToPage(i);
  });
  function previewAt(i) {
    const pv = $("#scrubPreview"), r = scrub.getBoundingClientRect();
    let t = (i - 1) / Math.max(1, total - 1); if (dir === "rtl") t = 1 - t;
    pv.style.left = `${8 + t * (r.width - 16)}px`;
    pv.querySelector("img").src = thumb(i); pv.querySelector("span").textContent = i;
    pv.classList.add("on");
  }
  scrub.addEventListener("pointerup", () => $("#scrubPreview").classList.remove("on"));

  /* end of chapter */
  const endEl = $("#endCard");
  function endCard(on) {
    if (mode === "scroll") return;
    endEl.hidden = !on;
    if (on) {
      save(true);
      if (!endFx) endFx = window.RBfx.embers($("#endEmbers"), { density: 60 });
      setUi(true);
    }
  }
  $("#endNum").textContent = ch.n;
  $("#endTitle").textContent = ch.title;
  const nextCh = RB.chapters.find((c) => c.n === ch.n + 1);
  $("#endNext").innerHTML = !nextCh ? "More chapters are on the way."
    : nextCh.status === "out"
      ? `Next up<b><a href="read.html?c=${nextCh.n}" data-slash>Chapter ${nextCh.n}: ${nextCh.title} →</a></b>`
      : `Next: Chapter ${nextCh.n}<b>${nextCh.title}</b>Coming soon.`;
  $("#btnRestart").addEventListener("click", () => { localStorage.removeItem("rb-progress-" + ch.n); if (mode === "page") { endCard(false); show(1, -1); } else scrollToPage(1); });
  endEl.addEventListener("click", (e) => { if (mode === "page" && e.target === endEl) { endCard(false); } });

  /* page grid */
  const gridList = $("#gridList");
  for (let i = 1; i <= total; i++) {
    const b = document.createElement("button"); b.type = "button"; b.dataset.p = i;
    b.innerHTML = `<img src="${thumb(i)}" alt="" loading="lazy"><span>${i}</span>`;
    b.setAttribute("aria-label", `Go to page ${i}`);
    b.addEventListener("click", () => { closeGrid(); endCard(false); if (mode === "page") show(i, i >= page ? 1 : -1); else scrollToPage(i, false); });
    gridList.appendChild(b);
  }
  function openGrid() { $("#gridPanel").hidden = false; const c = gridList.querySelector(".cur"); if (c) c.scrollIntoView({ block: "center" }); $("#gridClose").focus(); }
  function closeGrid() { $("#gridPanel").hidden = true; }
  $("#btnGrid").addEventListener("click", openGrid);
  $("#gridClose").addEventListener("click", closeGrid);

  /* fullscreen */
  $("#btnFull").addEventListener("click", toggleFull);
  function toggleFull() {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
    else document.exitFullscreen?.();
  }
  if (!document.documentElement.requestFullscreen) $("#btnFull").hidden = true;

  /* UI show/hide */
  let uiTimer = 0;
  function setUi(on) { body.classList.toggle("ui-off", !on); }
  function toggleUi() { setUi(body.classList.contains("ui-off")); }
  function poke() {
    if (mode !== "page") return;
    setUi(true); clearTimeout(uiTimer);
    uiTimer = setTimeout(() => { if (mode === "page" && endEl.hidden && $("#gridPanel").hidden && !matchMedia("(hover: none)").matches) setUi(false); }, 2600);
  }
  window.addEventListener("mousemove", poke);
  let lastSY = 0;
  window.addEventListener("scroll", () => { if (mode === "scroll") { setUi(scrollY < lastSY || scrollY < 80); lastSY = scrollY; } }, { passive: true });

  /* keyboard */
  window.addEventListener("keydown", (e) => {
    if (e.target.matches("input")) return;
    if (!$("#gridPanel").hidden) { if (e.key === "Escape") closeGrid(); return; }
    const k = e.key.toLowerCase();
    if (k === "m") setMode(mode === "page" ? "scroll" : "page");
    else if (k === "f") toggleFull();
    else if (k === "g") openGrid();
    else if (mode === "page") {
      if (k === "arrowleft" || k === "a") screenStep("left");
      else if (k === "arrowright" || k === "d") screenStep("right");
      else if (k === " " || k === "pagedown") { e.preventDefault(); go(e.shiftKey ? -1 : 1); }
      else if (k === "pageup") go(-1);
      else if (k === "home") show(1, -1);
      else if (k === "end") show(total, 1);
      else if (k === "escape") { endCard(false); resetZoom(); }
    }
  });

  /* first-visit hint about reading direction */
  if (!localStorage.getItem("rb-hint") && mode === "page") {
    $("#hint").hidden = false;
    $("#hintOk").addEventListener("click", () => { $("#hint").hidden = true; localStorage.setItem("rb-hint", "1"); });
  }

  /* go */
  setMode(mode);
  poke();
})();
