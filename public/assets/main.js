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

  /* Hero slideshow: 5 real campus photos, swap every 3000 ms.
     Pauses on hover/focus and when the user prefers reduced motion.
     The thin dashed bars move manually and restart the timer.
     No Prev/Next buttons, no dots, no Play/Pause button. */
  var hero = document.querySelector(".hero-slides");
  if (hero) {
    var slides = Array.prototype.slice.call(hero.querySelectorAll(".slide"));
    var dots = Array.prototype.slice.call(document.querySelectorAll(".hero-bars button"));
    var idx = 0, timer = null, paused = false;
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
      var cnt = document.getElementById("hero-count");
      if (cnt) cnt.textContent = (idx + 1) + " / " + slides.length;
    }
    function start() {
      if (paused || reduced || slides.length < 2) return;
      stop();
      timer = setInterval(function () { show(idx + 1); }, 3000);
    }
    function stop() { if (timer) { clearInterval(timer); timer = null; } }
    dots.forEach(function (d, i) { d.addEventListener("click", function () { show(i); start(); }); });
    var heroEl = hero.closest(".hero");
    if (heroEl) {
      heroEl.addEventListener("mouseenter", stop);
      heroEl.addEventListener("mouseleave", start);
      heroEl.addEventListener("focusin", stop);
      heroEl.addEventListener("focusout", start);
    }
    show(0);
    start();
  }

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
      /* The Read more button lives inside the card: it must only expand
         the text, never open the detail dialog on top of it. */
      if (e.target.closest("[data-readmore]")) return;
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

  // Read more / Read less: cards on /news and /achievements show a 2-line
  // preview; the button expands the full description in place.
  document.querySelectorAll("[data-readmore]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var card = btn.closest("[data-readmore-card]");
      var txt = card && card.querySelector(".clamp-2");
      if (!txt) return;
      var open = txt.classList.toggle("expanded");
      btn.textContent = open ? "Read less" : "Read more";
      btn.setAttribute("aria-expanded", open ? "true" : "false");
    });
  });
  // A card opened from the home page (/news#a-3, /achievements#ach-2) is
  // highlighted briefly so it is easy to spot.
  if (location.hash) {
    var target = document.getElementById(location.hash.slice(1));
    if (target) {
      target.classList.add("anchor-highlight");
      target.scrollIntoView({ block: "center" });
      setTimeout(function () { target.classList.remove("anchor-highlight"); }, 4000);
    }
  }

  // Alumni registration form: same rules as the server (name/batch/
  // last class/qualification/current work required; phone 7-20 if given;
  // story max 500). Nothing is posted until every field passes.
  var reg = document.getElementById("alumni-register-form");
  if (reg) {
    var rErrBox = document.getElementById("form-errors"),
      rErrList = document.getElementById("form-errors-list");
    var rChecks = [
      { id: "reg-name", err: "err-name", label: "Full name", ok: function (v) { return v.length >= 2 && v.length <= 100; } },
      { id: "reg-batch", err: "err-batch", label: "Batch / years at IPS Kuro", ok: function (v) { return v.length >= 2 && v.length <= 50; } },
      { id: "reg-last-class", err: "err-last-class", label: "Last class attended", ok: function (v) { return v.length >= 1 && v.length <= 50; } },
      { id: "reg-qualification", err: "err-qualification", label: "Current qualification", ok: function (v) { return v.length >= 2 && v.length <= 100; } },
      { id: "reg-work", err: "err-work", label: "Current job / study", ok: function (v) { return v.length >= 2 && v.length <= 100; } },
      { id: "reg-phone", err: "err-phone", label: "Phone number", ok: function (v) { return !v || (v.length >= 7 && v.length <= 20); } },
      { id: "reg-story", err: "err-story", label: "Short success story", ok: function (v) { return v.length <= 500; } }
    ];
    function rSetErr(c, bad) {
      var input = document.getElementById(c.id), msg = document.getElementById(c.err);
      if (input) input.setAttribute("aria-invalid", bad ? "true" : "false");
      if (msg) msg.hidden = !bad;
    }
    reg.addEventListener("submit", function (e) {
      var bad = [];
      rChecks.forEach(function (c) {
        var input = document.getElementById(c.id);
        var isBad = !input || !c.ok(input.value.trim());
        rSetErr(c, isBad);
        if (isBad) bad.push(c);
      });
      if (!bad.length) return;
      e.preventDefault();
      if (rErrBox && rErrList) {
        rErrList.innerHTML = "";
        bad.forEach(function (c) {
          var li = document.createElement("li");
          li.textContent = "Please fix: " + c.label;
          rErrList.appendChild(li);
        });
        rErrBox.hidden = false;
        rErrBox.scrollIntoView({ block: "nearest" });
      }
      var first = document.getElementById(bad[0].id);
      if (first) first.focus();
    });
    rChecks.forEach(function (c) {
      var input = document.getElementById(c.id);
      if (input) input.addEventListener("input", function () { rSetErr(c, false); });
    });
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
