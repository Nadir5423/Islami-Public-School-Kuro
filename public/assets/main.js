/* IPS Kuro — main.js | Small, deferred, no external requests.
   Menu toggle + photo lightbox + hero slideshow (2s) + poster detail dialog.
   The contact form is a real server POST to /api/contact — this script
   first checks it on the page (same rules as the server) and shows an
   on-page message under each bad field; a valid form posts normally. */
(function () {
  "use strict";
  var y = document.getElementById("year");
  if (y) y.textContent = new Date().getFullYear();

  var btn = document.querySelector(".menu-btn"),
    nav = document.querySelector("nav.main");
  if (btn && nav) {
    btn.addEventListener("click", function () {
      var open = nav.classList.toggle("open");
      btn.setAttribute("aria-expanded", open ? "true" : "false");
    });
  }

  /* Hero slideshow: 5 real campus photos, swap every 2000 ms.
     Pauses on hover/focus, on the Pause button, and when the user prefers
     reduced motion. Dots move manually and restart the timer. */
  var hero = document.querySelector(".hero-slides");
  if (hero) {
    var slides = Array.prototype.slice.call(hero.querySelectorAll(".slide"));
    var dots = Array.prototype.slice.call(document.querySelectorAll(".dots button"));
    var pauseBtn = document.getElementById("hero-pause"),
      idx = 0, timer = null, paused = false;
    var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    /* Low bandwidth: slides 2-5 are never downloaded on first paint —
       their src/srcset live in data-* attributes (see index.astro) and are
       restored only when that slide is shown. On Data Saver / 2G the
       slideshow also never auto-swaps. */
    var conn = (navigator && navigator.connection) || null;
    var saveData = !!(conn && (conn.saveData || /^(slow-2g|2g)$/.test(conn.effectiveType || "")));
    if (saveData) paused = true;
    function loadSlide(i) {
      var fig = slides[i]; if (!fig) return;
      var pic = fig.querySelector("picture");
      if (pic) {
        var src = pic.querySelector("source");
        if (src && src.getAttribute("data-srcset")) { src.setAttribute("srcset", src.getAttribute("data-srcset")); src.removeAttribute("data-srcset"); }
      }
      var im = fig.querySelector("img");
      if (im && im.getAttribute("data-src")) { im.setAttribute("src", im.getAttribute("data-src")); im.removeAttribute("data-src"); }
      if (im && im.getAttribute("data-srcset")) { im.setAttribute("srcset", im.getAttribute("data-srcset")); im.removeAttribute("data-srcset"); }
    }
    if (true) {
      slides.forEach(function (s, i) {
        if (i === 0) return;
        var pic = s.querySelector("picture");
        if (pic) { var src = pic.querySelector("source"); if (src && src.getAttribute("srcset")) { src.setAttribute("data-srcset", src.getAttribute("srcset") || ""); src.removeAttribute("srcset"); } }
        var im = s.querySelector("img");
        if (im && im.getAttribute("src")) { im.setAttribute("data-src", im.getAttribute("src") || ""); im.removeAttribute("src"); }
        if (im && im.getAttribute("srcset")) { im.setAttribute("data-srcset", im.getAttribute("srcset") || ""); im.removeAttribute("srcset"); }
      });
    }
    function show(n) {
      idx = (n + slides.length) % slides.length;
      loadSlide(idx);
      slides.forEach(function (s, i) { s.classList.toggle("active", i === idx); });
      dots.forEach(function (d, i) { d.setAttribute("aria-current", i === idx ? "true" : "false"); });
      /* Caption lives in the solid navy controls bar, never over the photo —
         update it here from the slide's (hidden) figcaption. */
      var cap = document.getElementById("hero-caption");
      if (cap) { var fc = slides[idx].querySelector("figcaption"); if (fc) cap.textContent = fc.textContent; }
    }
    function start() {
      if (paused || reduced || slides.length < 2) return;
      stop();
      timer = setInterval(function () { show(idx + 1); }, 2000);
    }
    function stop() { if (timer) { clearInterval(timer); timer = null; } }
    function setPaused(p) {
      paused = p;
      if (pauseBtn) pauseBtn.textContent = p ? "Play slideshow" : "Pause slideshow";
      if (p) stop(); else start();
    }
    dots.forEach(function (d, i) { d.addEventListener("click", function () { show(i); start(); }); });
    if (pauseBtn) pauseBtn.addEventListener("click", function () { setPaused(!paused); });
    var heroEl = hero.closest(".hero");
    if (heroEl) {
      heroEl.addEventListener("mouseenter", stop);
      heroEl.addEventListener("mouseleave", start);
      heroEl.addEventListener("focusin", stop);
      heroEl.addEventListener("focusout", start);
    }
    show(0);
    if (paused && pauseBtn) pauseBtn.textContent = "Play slideshow";
    start();
  }

  // Home sliders: alumni / founders / faculty / campus / news / achievements.
  // Horizontal scroll-snap track — swipe on touch, arrows and dots move one
  // card, auto-advance every 3.5s (pauses on hover/focus/touch and for
  // reduced motion). Loops back to the start at the end.
  document.querySelectorAll("[data-slider]").forEach(function (root) {
    var track = root.querySelector(".slider-track");
    if (!track || !track.children.length) return;
    var cards = Array.prototype.slice.call(track.children);
    var dots = Array.prototype.slice.call(root.querySelectorAll(".slider-dots button"));
    var prevBtn = root.querySelector("[data-slide-prev]"),
      nextBtn = root.querySelector("[data-slide-next]");
    var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var timer = null;
    function cardW() {
      var c = cards[0]; if (!c) return 300;
      return c.getBoundingClientRect().width + 16; // card + 1rem gap
    }
    function maxScroll() { return Math.max(0, track.scrollWidth - track.clientWidth); }
    function updateDots() {
      var i = Math.round(track.scrollLeft / cardW());
      dots.forEach(function (d, j) { d.setAttribute("aria-current", j === i ? "true" : "false"); });
    }
    function go(dir) {
      if (dir > 0 && track.scrollLeft >= maxScroll() - 4) track.scrollTo({ left: 0, behavior: "smooth" });
      else track.scrollBy({ left: dir * cardW(), behavior: "smooth" });
    }
    function start() {
      if (reduced || cards.length < 2 || maxScroll() <= 0) return;
      stop();
      timer = setInterval(function () { go(1); }, 3500);
    }
    function stop() { if (timer) { clearInterval(timer); timer = null; } }
    dots.forEach(function (d, i) {
      d.addEventListener("click", function () { track.scrollTo({ left: i * cardW(), behavior: "smooth" }); start(); });
    });
    if (prevBtn) prevBtn.addEventListener("click", function () { go(-1); start(); });
    if (nextBtn) nextBtn.addEventListener("click", function () { go(1); start(); });
    track.addEventListener("scroll", updateDots, { passive: true });
    root.addEventListener("mouseenter", stop);
    root.addEventListener("mouseleave", start);
    root.addEventListener("focusin", stop);
    root.addEventListener("focusout", start);
    root.addEventListener("touchstart", stop, { passive: true });
    root.addEventListener("touchend", start, { passive: true });
    start();
  });

  // Lightbox: any [data-lightbox] button opens the shared <dialog> with the
  // full-size photo (object-fit:contain), so the whole image is visible.
  var dlg = document.getElementById("lightbox");
  if (dlg && dlg.showModal) {
    var lbImg = document.getElementById("lightbox-img"),
      lbCap = document.getElementById("lightbox-cap");
    document.addEventListener("click", function (e) {
      var t = e.target.closest("[data-lightbox]");
      if (!t) return;
      var full = t.getAttribute("data-full") || t.getAttribute("data-src") || "";
      var alt = t.getAttribute("data-alt") || "";
      var cap = t.getAttribute("data-caption") || "";
      if (!full) return;
      lbImg.src = full;
      lbImg.alt = alt;
      lbCap.textContent = cap;
      dlg.showModal();
    });
    dlg.addEventListener("click", function (e) {
      if (e.target === dlg) dlg.close();
    });
    var closeBtn = document.getElementById("lightbox-close");
    if (closeBtn) closeBtn.addEventListener("click", function () { dlg.close(); });
  }

  // Poster detail dialog: any [data-detail] card opens a poster view —
  // big photo with the title over it, then the full text. Data comes from
  // data-* attributes written by the server (already escaped by Astro).
  var det = document.getElementById("detail-dialog");
  if (det && det.showModal) {
    var dImg = document.getElementById("detail-img"),
      dTitle = document.getElementById("detail-title"),
      dMeta = document.getElementById("detail-meta"),
      dBody = document.getElementById("detail-body");
    document.addEventListener("click", function (e) {
      var t = e.target.closest("[data-detail]");
      if (!t || e.target.closest("[data-lightbox]")) return;
      var img = t.getAttribute("data-detail-img") || "";
      var title = t.getAttribute("data-detail-title") || "";
      var meta = t.getAttribute("data-detail-meta") || "";
      var body = t.getAttribute("data-detail-body") || "";
      if (!title && !body) return;
      if (img) { dImg.src = img; dImg.alt = title; dImg.style.display = ""; }
      else { dImg.removeAttribute("src"); dImg.style.display = "none"; }
      dTitle.textContent = title;
      dMeta.textContent = meta;
      dBody.textContent = body;
      det.showModal();
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") {
        var t = document.activeElement;
        if (t && t.hasAttribute && t.hasAttribute("data-detail")) { e.preventDefault(); t.click(); }
      }
    });
    det.addEventListener("click", function (e) {
      if (e.target === det) det.close();
    });
    var dClose = document.getElementById("detail-close");
    if (dClose) dClose.addEventListener("click", function () { det.close(); });
  }

  // Contact form: check on the page BEFORE posting, with the same rules
  // as the server (name 2–100, phone 7–20, message 3–2000 characters).
  // A bad field gets a red message under it + a summary at the top of the
  // form, and the first bad field gets the focus. Nothing is posted until
  // every field passes; the server still rejects bad posts on its own.
  var enq = document.getElementById("enquiry-form");
  if (enq) {
    var errBox = document.getElementById("form-errors"),
      errList = document.getElementById("form-errors-list");
    var checks = [
      { id: "enq-name", err: "err-name", label: "Your name", ok: function (v) { return v.length >= 2 && v.length <= 100; } },
      { id: "enq-phone", err: "err-phone", label: "Phone number", ok: function (v) { return v.length >= 7 && v.length <= 20; } },
      { id: "enq-message", err: "err-message", label: "Your message", ok: function (v) { return v.length >= 3 && v.length <= 2000; } }
    ];
    function setErr(c, bad) {
      var input = document.getElementById(c.id), msg = document.getElementById(c.err);
      if (input) input.setAttribute("aria-invalid", bad ? "true" : "false");
      if (msg) msg.hidden = !bad;
    }
    enq.addEventListener("submit", function (e) {
      var bad = [];
      checks.forEach(function (c) {
        var input = document.getElementById(c.id);
        var isBad = !input || !c.ok(input.value.trim());
        setErr(c, isBad);
        if (isBad) bad.push(c);
      });
      if (!bad.length) return; // valid — let the form post normally
      e.preventDefault();
      if (errBox && errList) {
        errList.innerHTML = "";
        bad.forEach(function (c) {
          var li = document.createElement("li");
          li.textContent = "Please fix: " + c.label;
          errList.appendChild(li);
        });
        errBox.hidden = false;
        errBox.scrollIntoView({ block: "nearest" });
      }
      var first = document.getElementById(bad[0].id);
      if (first) first.focus();
    });
    checks.forEach(function (c) {
      var input = document.getElementById(c.id);
      if (input) input.addEventListener("input", function () { setErr(c, false); });
    });
  }
})();
