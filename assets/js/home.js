/* Rust Blade — home page */
(function () {
  const { reduce } = window.RBfx;
  const RB = window.RB;
  const $ = (s) => document.querySelector(s);

  /* ---------- reading progress (shared with reader) ---------- */
  function progress(n) {
    try { return JSON.parse(localStorage.getItem("rb-progress-" + n) || "null"); } catch { return null; }
  }

  /* ---------- hero embers + hammer-strike sparks ---------- */
  const hero = $("#hero");
  const field = window.RBfx.embers($("#embers"), { density: 80 });

  /* ---------- opening strike (once per visit) ---------- */
  const loader = $("#loader");
  if (reduce || sessionStorage.getItem("rb-seen")) {
    loader.classList.add("skip");
  } else {
    document.body.classList.add("loading");
    const start = () => {
      loader.classList.add("go");
      setTimeout(() => {
        document.body.classList.add("shake");
        const r = hero.getBoundingClientRect();
        field.burst(r.width * 0.5, r.height * 0.55, 140, 1.4);
      }, 600);
      setTimeout(() => {
        document.body.classList.remove("loading", "shake");
        sessionStorage.setItem("rb-seen", "1");
      }, 1650);
      setTimeout(() => loader.classList.add("skip"), 2300);
    };
    const img = loader.querySelector("img");
    if (img.complete) start(); else { img.onload = start; img.onerror = start; }
    loader.addEventListener("click", () => { loader.classList.add("skip"); document.body.classList.remove("loading"); sessionStorage.setItem("rb-seen", "1"); });
  }

  // click / tap anywhere in the hero = strike sparks
  hero.addEventListener("pointerdown", (e) => {
    if (e.target.closest("a")) return;
    const r = hero.getBoundingClientRect();
    field.burst(e.clientX - r.left, e.clientY - r.top, 50, 1);
  });

  /* ---------- hero parallax ---------- */
  const art = $("#heroArt");
  let mx = 0, my = 0, sy = 0, ticking = false;
  function paint() {
    ticking = false;
    art.style.transform = `translate3d(${mx * -14}px, ${sy * 0.25 + my * -10}px, 0) scale(1.04)`;
  }
  if (!reduce) {
    window.addEventListener("pointermove", (e) => {
      mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5;
      if (!ticking) { ticking = true; requestAnimationFrame(paint); }
    });
  }

  /* ---------- nav: solid after hero, hides on scroll down ---------- */
  const nav = $("#nav");
  let lastY = 0;

  /* ---------- prologue: one line at a time while it is pinned ---------- */
  const pro = $("#story"), lines = [...document.querySelectorAll("#prologueLines li")];
  const proBg = $("#prologueBg"), proNum = $("#prologueNum");
  function prologue() {
    const r = pro.getBoundingClientRect();
    const total = r.height - innerHeight;
    const t = Math.min(1, Math.max(0, -r.top / total));
    const idx = Math.min(lines.length - 1, Math.floor(t * lines.length * 1.0001));
    lines.forEach((li, i) => {
      li.classList.toggle("on", i === idx && r.top < innerHeight * 0.5 && r.bottom > innerHeight * 0.5);
      li.classList.toggle("past", i < idx);
    });
    proBg.style.transform = `scale(${1.05 + t * 0.25}) translateY(${t * -4}%)`;
    proNum.textContent = String(Math.max(0, 99 - Math.round(t * 99))).padStart(2, "0");
  }

  /* ---------- Sabimaru slides in with sparks ---------- */
  const blade = $("#blade"), bladeImg = $("#bladeImg");
  const sparkField = reduce ? null : window.RBfx.embers($("#bladeSparks"), { density: 0 });
  let sparked = false;
  function bladeScroll() {
    const r = blade.getBoundingClientRect();
    const t = Math.min(1, Math.max(0, (innerHeight - r.top) / (innerHeight * 0.9)));
    const e = 1 - Math.pow(1 - t, 3);
    bladeImg.style.setProperty("--bx", `${(1 - e) * -70}%`);
    bladeImg.style.setProperty("--br", `${-4 + (1 - e) * -10}deg`);
    bladeImg.style.setProperty("--bo", Math.min(1, t * 1.6));
    if (sparkField && t > 0.92 && !sparked) {
      sparked = true;
      const c = $("#bladeSparks").getBoundingClientRect(), b = bladeImg.getBoundingClientRect();
      for (let k = 0; k < 6; k++) setTimeout(() => sparkField.burst(b.left - c.left + b.width * (0.3 + k * 0.12), b.top - c.top + b.height * 0.8, 30, 0.8), k * 60);
    }
    if (t < 0.2) sparked = false;
  }

  function onScroll() {
    const y = scrollY;
    nav.classList.toggle("solid", y > innerHeight * 0.6);
    nav.classList.toggle("hide", y > lastY && y > innerHeight * 1.2);
    lastY = y;
    if (!reduce) { sy = Math.min(y, innerHeight); paint(); prologue(); bladeScroll(); }
  }
  window.addEventListener("scroll", () => requestAnimationFrame(onScroll), { passive: true });
  onScroll();

  /* ---------- chapter cards ---------- */
  const grid = $("#chapterGrid");
  let resume = null;
  RB.chapters.forEach((ch) => {
    const p = progress(ch.n);
    const out = ch.status === "out";
    const el = document.createElement(out ? "a" : "div");
    el.className = "ch-card reveal" + (out ? "" : " soon");
    if (out) { el.href = `read.html?c=${ch.n}` + (p && p.page > 1 && !p.done ? `&p=${p.page}` : ""); el.setAttribute("data-slash", ""); }
    const pct = p ? Math.round((p.done ? 1 : (p.page - 1) / Math.max(1, ch.pages - 1)) * 100) : 0;
    let state = out ? `<span class="go">Read now →</span>` : `<span>Coming soon</span>`;
    if (out && p && p.done) state = `<span class="go">Read again →</span>`;
    else if (out && p && p.page > 1) { state = `<span class="go">Continue from page ${p.page} →</span>`; resume = resume || { ch, p }; }
    el.innerHTML = `
      <div class="ch-cover"><img src="${ch.cover}" alt="" loading="lazy"></div>
      <div class="ch-body">
        <div class="ch-num">${String(ch.n).padStart(2, "0")}</div>
        <h3>${ch.title}</h3>
        <p>${ch.blurb}</p>
        <div class="ch-meta">${out ? `<span>${ch.pages} pages</span>` : ""}${state}</div>
      </div>
      ${out && pct ? `<i class="ch-progress" style="width:${pct}%"></i>` : ""}`;
    el.addEventListener("pointermove", (e) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty("--mx", e.clientX - r.left + "px"); el.style.setProperty("--my", e.clientY - r.top + "px");
    });
    grid.appendChild(el);
  });
  if (resume) {
    const n = $("#continueNote");
    n.hidden = false;
    n.innerHTML = `Welcome back. <a href="read.html?c=${resume.ch.n}&p=${resume.p.page}" data-slash>Continue Chapter ${resume.ch.n}, page ${resume.p.page}</a>`;
    const heroBtn = $("#heroRead");
    heroBtn.href = `read.html?c=${resume.ch.n}&p=${resume.p.page}`;
    heroBtn.querySelector("span").textContent = `Continue · page ${resume.p.page}`;
  }

  /* ---------- page reel (first half of chapter 1 only, no ending spoilers) ---------- */
  const ch1 = RB.chapters[0];
  function fill(row, from, to) {
    let html = "";
    for (let i = from; i <= to; i++) {
      const n = String(i).padStart(3, "0");
      const r = ((i * 37) % 7) - 3;
      html += `<a href="read.html?c=1&p=${i}" data-slash style="--r:${r * 0.6}deg" aria-label="Open page ${i}"><img src="${ch1.dir}/t${n}.webp" alt="" loading="lazy"></a>`;
    }
    row.innerHTML = html + html; // doubled for a seamless loop
    row.querySelectorAll("a").forEach((a, k) => { if (k >= to - from + 1) { a.setAttribute("aria-hidden", "true"); a.tabIndex = -1; } });
  }
  fill($("#reelA"), 3, 16);
  fill($("#reelB"), 17, 30);


  /* ---------- duel video: big play button, native controls once playing ---------- */
  const dv = $("#duelVideo"), dp = $("#duelPlay"), df = $("#duelFrame");
  if (dv && dp) {
    dp.addEventListener("click", () => { dv.controls = true; df.classList.add("playing"); dv.play().catch(() => {}); });
    dv.addEventListener("ended", () => { df.classList.remove("playing"); dv.controls = false; dv.load(); });
  }

  window.RBfx.reveal();
  window.RBfx.tilt();
})();
