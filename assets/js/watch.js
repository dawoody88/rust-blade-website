/* Rust Blade — watch page: custom video player + share */
(function () {
  "use strict";
  const $ = (s) => document.querySelector(s);
  const list = window.RB_VIDEOS || [];
  if (!list.length) return;

  const qs = new URLSearchParams(location.search);
  const cur = list.find((v) => v.id === qs.get("v")) || list[0];
  const startAt = Math.max(0, parseFloat(qs.get("t")) || 0);

  const player = $("#player"), vid = $("#vid");
  const fmt = (s) => {
    s = Math.max(0, Math.floor(s || 0));
    return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
  };
  const base = location.href.split(/[?#]/)[0].replace(/index\.html$/, "");
  const linkFor = (v, t) => base + "?v=" + encodeURIComponent(v.id) + (t ? "&t=" + Math.floor(t) : "");

  /* ---------- page text ---------- */
  document.title = cur.title + " — Rust Blade";
  $("#wKicker").textContent = cur.kicker || "Rust Blade";
  $("#wTitle").textContent = cur.title;
  $("#wDesc").textContent = cur.description || "";
  vid.poster = cur.poster || "";
  vid.src = cur.src;
  vid.setAttribute("aria-label", cur.title);

  /* ---------- list ---------- */
  $("#wGrid").innerHTML = list.map((v) => `
    <a class="w-card${v.id === cur.id ? " cur" : ""}" href="?v=${encodeURIComponent(v.id)}">
      <div class="w-thumb"><img src="${v.poster}" alt="" loading="lazy">${v.id === cur.id ? "<b>Now playing</b>" : ""}<span>${v.duration || ""}</span></div>
      <h3>${v.title}</h3><p>${v.kicker || ""}</p>
    </a>`).join("");

  /* ---------- state classes ---------- */
  const set = (c, on) => player.classList.toggle(c, on);
  const play = () => { vid.play().catch(() => {}); };
  const toggle = () => (vid.paused || vid.ended ? play() : vid.pause());

  vid.addEventListener("play", () => { set("playing", true); set("started", true); set("ended", false); $("#pEnd").hidden = true; wake(); });
  vid.addEventListener("pause", () => { set("playing", false); wake(); });
  vid.addEventListener("waiting", () => set("waiting", true));
  ["playing", "canplay", "seeked"].forEach((e) => vid.addEventListener(e, () => set("waiting", false)));
  vid.addEventListener("ended", () => { set("playing", false); set("ended", true); $("#pEnd").hidden = false; });
  vid.addEventListener("loadedmetadata", () => {
    $("#tDur").textContent = fmt(vid.duration);
    if (startAt && startAt < vid.duration) vid.currentTime = startAt;
    paint();
  });

  $("#pBig").addEventListener("click", (e) => { e.stopPropagation(); play(); });
  $("#bPlay").addEventListener("click", toggle);
  $("#pReplay").addEventListener("click", () => { vid.currentTime = 0; play(); });
  const seek = (d) => { vid.currentTime = Math.min(Math.max(0, vid.currentTime + d), vid.duration || 0); wake(); };
  $("#bBack").addEventListener("click", () => seek(-10));
  $("#bFwd").addEventListener("click", () => seek(10));

  /* ---------- progress ---------- */
  const track = $("#pTrack"), fill = $("#pFill"), knob = $("#pKnob"), buf = $("#pBuf"), tip = $("#pTip");
  function paint() {
    const d = vid.duration || 0, p = d ? (vid.currentTime / d) * 100 : 0;
    fill.style.width = p + "%"; knob.style.left = p + "%";
    $("#tCur").textContent = fmt(vid.currentTime);
    track.setAttribute("aria-valuenow", Math.round(p));
    track.setAttribute("aria-valuetext", fmt(vid.currentTime) + " of " + fmt(d));
    if (vid.buffered.length && d) buf.style.width = (vid.buffered.end(vid.buffered.length - 1) / d) * 100 + "%";
  }
  vid.addEventListener("timeupdate", paint);
  vid.addEventListener("progress", paint);
  let raf;
  vid.addEventListener("play", function loop() { paint(); if (!vid.paused) raf = requestAnimationFrame(loop); });

  const ratio = (e) => { const r = track.getBoundingClientRect(); return Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)); };
  let dragging = false, wasPlaying = false;
  track.addEventListener("pointerdown", (e) => {
    dragging = true; wasPlaying = !vid.paused; vid.pause();
    track.setPointerCapture(e.pointerId); track.classList.add("drag");
    vid.currentTime = ratio(e) * (vid.duration || 0); paint();
  });
  track.addEventListener("pointermove", (e) => {
    const r = ratio(e); tip.style.left = r * 100 + "%"; tip.textContent = fmt(r * (vid.duration || 0));
    if (dragging) { vid.currentTime = r * (vid.duration || 0); paint(); }
  });
  const end = () => { if (!dragging) return; dragging = false; track.classList.remove("drag"); if (wasPlaying) play(); };
  track.addEventListener("pointerup", end);
  track.addEventListener("pointercancel", end);
  track.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") { e.preventDefault(); e.stopPropagation(); seek(e.key === "ArrowLeft" ? -5 : 5); }
  });

  /* ---------- volume ---------- */
  const vol = $("#vol");
  const syncVol = () => { set("muted", vid.muted || vid.volume === 0); vol.value = vid.muted ? 0 : vid.volume; };
  $("#bMute").addEventListener("click", () => { vid.muted = !vid.muted; if (!vid.muted && vid.volume === 0) vid.volume = 1; syncVol(); });
  vol.addEventListener("input", () => { vid.volume = +vol.value; vid.muted = +vol.value === 0; syncVol(); });
  vid.addEventListener("volumechange", syncVol);

  /* ---------- speed ---------- */
  const speeds = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2];
  const menu = $("#speedMenu"), bSpeed = $("#bSpeed");
  menu.innerHTML = speeds.map((s) => `<button type="button" role="menuitemradio" data-s="${s}" aria-checked="${s === 1}">${s === 1 ? "Normal" : s + "×"}</button>`).join("");
  bSpeed.addEventListener("click", (e) => { e.stopPropagation(); menu.hidden = !menu.hidden; wake(); });
  menu.addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    vid.playbackRate = +b.dataset.s; bSpeed.textContent = b.dataset.s + "×";
    menu.querySelectorAll("button").forEach((x) => x.setAttribute("aria-checked", x === b));
    menu.hidden = true; toast(b.dataset.s === "1" ? "Normal speed" : "Speed " + b.dataset.s + "×");
  });
  document.addEventListener("click", (e) => { if (!e.target.closest(".p-sp")) menu.hidden = true; });

  /* ---------- full screen (iPhone falls back to native video full screen) ---------- */
  const isFs = () => document.fullscreenElement === player || document.webkitFullscreenElement === player;
  $("#bFull").addEventListener("click", () => {
    if (isFs()) return (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    const req = player.requestFullscreen || player.webkitRequestFullscreen;
    if (req) {
      Promise.resolve(req.call(player)).then(() => { try { screen.orientation.lock("landscape").catch(() => {}); } catch (_) {} }).catch(() => {});
    } else if (vid.webkitEnterFullscreen) vid.webkitEnterFullscreen();
  });
  ["fullscreenchange", "webkitfullscreenchange"].forEach((ev) => document.addEventListener(ev, () => set("fs", isFs())));

  /* ---------- auto-hide controls ---------- */
  let idleT;
  function wake() {
    set("idle", false); clearTimeout(idleT);
    idleT = setTimeout(() => { if (!vid.paused && menu.hidden && !dragging) set("idle", true); }, 2600);
  }
  player.addEventListener("pointermove", wake);
  player.addEventListener("mouseleave", () => { if (!vid.paused) set("idle", true); });

  /* ---------- tap / double-tap on the video ---------- */
  let lastTap = 0, tapT;
  vid.addEventListener("pointerup", (e) => {
    const touch = e.pointerType !== "mouse", now = Date.now(), r = player.getBoundingClientRect(), x = (e.clientX - r.left) / r.width;
    if (now - lastTap < 300) {
      clearTimeout(tapT); lastTap = 0;
      if (touch && (x < 0.38 || x > 0.62)) { seek(x < 0.5 ? -10 : 10); ripple(x < 0.5 ? "#ripL" : "#ripR"); }
      else $("#bFull").click();
      return;
    }
    lastTap = now;
    tapT = setTimeout(() => {
      if (!touch) toggle();
      else if (player.classList.contains("idle") || !player.classList.contains("playing")) { player.classList.contains("playing") ? wake() : toggle(); }
      else toggle();
    }, touch ? 280 : 200);
  });
  const ripple = (id) => { const el = $(id); el.classList.remove("on"); void el.offsetWidth; el.classList.add("on"); };

  /* ---------- keyboard ---------- */
  document.addEventListener("keydown", (e) => {
    if (e.target.matches("input[type=text]") || e.metaKey || e.ctrlKey || e.altKey || !$("#share").hidden) return;
    const k = e.key.toLowerCase();
    if (k === " " || k === "k") { if (e.target.closest("button,a") && k === " ") return; e.preventDefault(); toggle(); }
    else if (k === "arrowleft" || k === "j") { e.preventDefault(); seek(k === "j" ? -10 : -5); }
    else if (k === "arrowright" || k === "l") { e.preventDefault(); seek(k === "l" ? 10 : 5); }
    else if (k === "m") $("#bMute").click();
    else if (k === "f") $("#bFull").click();
    else if (k === "s") openShare(true);
    else if (/^[0-9]$/.test(k) && vid.duration) vid.currentTime = (vid.duration * +k) / 10;
  });

  /* ---------- toast ---------- */
  let toastT;
  function toast(msg) {
    const t = $("#pToast"); t.textContent = msg; t.classList.add("on");
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("on"), 1800);
  }

  /* ---------- share ---------- */
  const sheet = $("#share"), url = $("#shareUrl"), at = $("#shareAt");
  let shareT = 0;
  const shareLink = () => linkFor(cur, at.checked ? shareT : 0);
  function fillApps() {
    const u = encodeURIComponent(shareLink()), txt = encodeURIComponent("Watch Rust Blade: " + cur.title);
    const apps = [
      ["WhatsApp", "#25d366", "W", "https://wa.me/?text=" + txt + "%20" + u],
      ["X", "#000", "X", "https://twitter.com/intent/tweet?text=" + txt + "&url=" + u],
      ["Facebook", "#1877f2", "f", "https://www.facebook.com/sharer/sharer.php?u=" + u],
      ["Reddit", "#ff4500", "r", "https://www.reddit.com/submit?url=" + u + "&title=" + txt],
      ["Email", "#5a5a5e", "@", "mailto:?subject=" + txt + "&body=" + u],
    ];
    let html = apps.map(([n, c, l, h]) => `<a href="${h}" target="_blank" rel="noopener"><i style="background:${c}">${l}</i>${n}</a>`).join("");
    if (navigator.share) html = `<button type="button" id="shareNative"><i style="background:var(--rust)">⋯</i>More</button>` + html;
    $("#shareApps").innerHTML = html;
    const n = $("#shareNative");
    if (n) n.addEventListener("click", () => navigator.share({ title: cur.title + " — Rust Blade", text: "Watch Rust Blade: " + cur.title, url: shareLink() }).catch(() => {}));
    url.value = shareLink();
  }
  function openShare(fromPlayer) {
    shareT = vid.currentTime || 0;
    $("#shareAtTime").textContent = fmt(shareT);
    at.checked = !!fromPlayer && shareT >= 1;
    at.parentElement.style.display = shareT >= 1 ? "" : "none";
    fillApps();
    sheet.hidden = false;
    $("#shareCopy").focus();
  }
  const closeShare = () => { sheet.hidden = true; player.focus({ preventScroll: true }); };
  $("#bShare").addEventListener("click", () => {
    // Phones: open the system share sheet straight away (WhatsApp, Messages, etc.)
    if (navigator.share && matchMedia("(pointer:coarse)").matches) {
      const t = vid.currentTime >= 1 ? vid.currentTime : 0;
      navigator.share({ title: cur.title + " — Rust Blade", text: "Watch Rust Blade: " + cur.title, url: linkFor(cur, t) }).catch(() => {});
      return;
    }
    openShare(true);
  });
  $("#wShare").addEventListener("click", () => openShare(false));
  $("#shareClose").addEventListener("click", closeShare);
  sheet.addEventListener("click", (e) => { if (e.target === sheet) closeShare(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !sheet.hidden) closeShare(); });
  at.addEventListener("change", fillApps);
  url.addEventListener("focus", () => url.select());
  $("#shareCopy").addEventListener("click", async () => {
    const text = shareLink();
    let ok = false;
    try { await navigator.clipboard.writeText(text); ok = true; } catch (_) {
      url.select(); try { ok = document.execCommand("copy"); } catch (__) {}
    }
    const b = $("#shareCopy span"); b.textContent = ok ? "Copied!" : "Select + copy";
    setTimeout(() => (b.textContent = "Copy"), 1800);
    if (ok) toast("Link copied");
  });

  syncVol(); paint(); wake();
  if (window.RBfx && RBfx.reveal) RBfx.reveal();
})();
