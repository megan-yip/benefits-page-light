/**
 * Sliders ([data-carousel]): the Global Impact Day / ERC photo sliders and the spotlight story sliders.
 *
 * The track is a native scroll-snap container, so touch swiping, trackpads and
 * keyboard arrows (when the track is focused) work with no JS. This script adds
 * the prev/next buttons and page dots on top.
 *
 * Photo slots: each slide's <img> points at e.g. images/global-impact-day/gid-1.jpg.
 * If that file doesn't exist yet, we try .jpeg / .png / .webp, and if none load the
 * slide shows a "Photo coming soon" placeholder. So adding a photo is just dropping a
 * file with the right name into the folder; no HTML edits needed.
 */
(function () {
  var roots = Array.prototype.slice.call(document.querySelectorAll('[data-carousel]'));
  if (!roots.length) return;

  document.documentElement.classList.add('js');

  var EXTENSIONS = ['jpg', 'jpeg', 'png', 'webp'];
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ── Photo slots: try other extensions, then fall back to the placeholder ── */
  function watchImage(img) {
    var media = img.closest('.slide-media');
    var match = img.getAttribute('src').match(/^(.*)\.([a-z0-9]+)$/i);
    var base = match ? match[1] : null;
    var tried = 0;

    function giveUp() {
      if (media) media.classList.add('is-empty');
      img.removeAttribute('alt');
    }

    function next() {
      tried += 1;
      if (!base || tried >= EXTENSIONS.length) return giveUp();
      img.src = base + '.' + EXTENSIONS[tried];
    }

    img.addEventListener('error', next);
    // Already failed before this script ran
    if (img.complete && img.naturalWidth === 0 && img.getAttribute('src')) next();
  }

  /* ── Slider behaviour ── */
  function setup(root) {
    var track = root.querySelector('.carousel-track');
    var slides = Array.prototype.slice.call(root.querySelectorAll('.carousel-slide'));
    var prev = root.querySelector('.carousel-prev');
    var next = root.querySelector('.carousel-next');
    var dotsWrap = root.querySelector('.carousel-dots');
    if (!track || !slides.length) return;

    var dots = [];
    var pages = 1;

    function stride() {
      return slides.length > 1
        ? slides[1].offsetLeft - slides[0].offsetLeft
        : slides[0].offsetWidth;
    }

    function maxScroll() {
      return Math.max(0, track.scrollWidth - track.clientWidth);
    }

    function currentPage() {
      if (track.scrollLeft >= maxScroll() - 2) return pages - 1;
      return Math.min(pages - 1, Math.round(track.scrollLeft / stride()));
    }

    function goTo(page) {
      var left = Math.min(page * stride(), maxScroll());
      track.scrollTo({ left: left, behavior: reduceMotion ? 'auto' : 'smooth' });
    }

    function buildDots() {
      var s = stride();
      pages = s > 0 ? Math.round(maxScroll() / s) + 1 : 1;
      dotsWrap.innerHTML = '';
      dots = [];
      for (var i = 0; i < pages; i++) {
        (function (index) {
          var b = document.createElement('button');
          b.type = 'button';
          b.className = 'carousel-dot';
          b.setAttribute('aria-label', 'Go to page ' + (index + 1) + ' of ' + pages);
          b.addEventListener('click', function () { goTo(index); });
          dotsWrap.appendChild(b);
          dots.push(b);
        })(i);
      }
      // Nothing to scroll (all slides fit): hide the controls
      root.classList.toggle('is-static', pages <= 1);
    }

    function update() {
      var page = currentPage();
      dots.forEach(function (d, i) {
        if (i === page) d.setAttribute('aria-current', 'true');
        else d.removeAttribute('aria-current');
      });
      if (prev) prev.disabled = track.scrollLeft <= 2;
      if (next) next.disabled = track.scrollLeft >= maxScroll() - 2;
    }

    if (prev) prev.addEventListener('click', function () { goTo(Math.max(0, currentPage() - 1)); });
    if (next) next.addEventListener('click', function () { goTo(Math.min(pages - 1, currentPage() + 1)); });

    var ticking = false;
    track.addEventListener('scroll', function () {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(function () { update(); ticking = false; });
    }, { passive: true });

    window.addEventListener('resize', function () { buildDots(); update(); });

    buildDots();
    update();
  }

  roots.forEach(function (root) {
    Array.prototype.forEach.call(root.querySelectorAll('.carousel-slide img'), watchImage);
    setup(root);
  });
})();
