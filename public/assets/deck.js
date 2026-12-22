document.querySelectorAll('.deck').forEach(function (deck) {
  var imgs = deck.querySelectorAll('img'), dots = deck.querySelectorAll('.dot'), n = imgs.length, i = 0, timer;
  var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function show(k) {
    i = (k + n) % n;
    imgs.forEach(function (el, j) { el.className = j === i ? 'is-front' : j === (i + 1) % n ? 'is-next' : j === (i + n - 1) % n ? 'is-prev' : ''; });
    dots.forEach(function (d, j) { j === i ? d.setAttribute('aria-current', 'true') : d.removeAttribute('aria-current'); });
  }
  function stop() { clearInterval(timer); }
  function play() { stop(); if (!still) timer = setInterval(function () { if (!document.hidden) show(i + 1); }, 3000); }
  deck.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    show(b.dataset.step ? i + Number(b.dataset.step) : Number(b.dataset.go)); play();
  });
  deck.addEventListener('mouseenter', stop); deck.addEventListener('mouseleave', play);
  play();
});
