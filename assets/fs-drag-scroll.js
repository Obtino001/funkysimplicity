/*
  Native horizontal scrolling for homepage carousels (client video 11):
  touch swipe on phone and iPad, trackpad scroll and click-and-drag with a mouse,
  momentum, snapping to the nearest card, and no accidental clicks after a drag.
  Usage: FSDragScroll.attach(scrollerElement, { prev, next, item: '.card-selector' })
*/
(function () {
  if (window.FSDragScroll) return;

  function stepOf(scroller, itemSel) {
    var item = itemSel ? scroller.querySelector(itemSel) : scroller.firstElementChild;
    var track = item ? item.parentElement : scroller;
    var gap = parseFloat(getComputedStyle(track).columnGap || getComputedStyle(track).gap) || 0;
    return item ? item.getBoundingClientRect().width + gap : scroller.clientWidth * 0.8;
  }

  function attach(scroller, opts) {
    if (!scroller || scroller.dataset.fsDrag) return;
    scroller.dataset.fsDrag = 'true';
    opts = opts || {};
    var prev = opts.prev, next = opts.next, itemSel = opts.item;

    function update() {
      var max = scroller.scrollWidth - scroller.clientWidth;
      var canPrev = scroller.scrollLeft > 2;
      var canNext = scroller.scrollLeft < max - 2;
      if (prev) prev.disabled = !canPrev;
      if (next) next.disabled = !canNext;
      if (opts.arrowsWrap) opts.arrowsWrap.hidden = max <= 2;
    }

    function go(dir) {
      scroller.scrollBy({ left: dir * stepOf(scroller, itemSel), behavior: 'smooth' });
    }
    if (prev) prev.addEventListener('click', function (e) { e.preventDefault(); go(-1); });
    if (next) next.addEventListener('click', function (e) { e.preventDefault(); go(1); });

    /* Mouse drag (touch and trackpad use native scrolling) */
    var down = false, moved = false, startX = 0, startLeft = 0, lastX = 0, lastT = 0, vel = 0, raf = 0;
    scroller.addEventListener('dragstart', function (e) { e.preventDefault(); });
    scroller.addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      if (scroller.scrollWidth <= scroller.clientWidth + 2) return;
      if (e.target.closest('button, input, select, label, .tcc-quick-shop, .tcc-swatch-item')) return;
      cancelAnimationFrame(raf);
      /* stop the browser's own image/link drag so the carousel gets the gesture */
      if (e.target.closest('img, a, picture')) e.preventDefault();
      down = true; moved = false;
      startX = lastX = e.clientX; startLeft = scroller.scrollLeft; lastT = performance.now(); vel = 0;
    });
    window.addEventListener('pointermove', function (e) {
      if (!down) return;
      var dx = e.clientX - startX;
      if (!moved && Math.abs(dx) > 6) {
        moved = true;
        scroller.classList.add('fs-dragging');
      }
      if (!moved) return;
      var now = performance.now();
      vel = (e.clientX - lastX) / Math.max(1, now - lastT);
      lastX = e.clientX; lastT = now;
      scroller.scrollLeft = startLeft - dx;
      e.preventDefault();
    }, { passive: false });
    window.addEventListener('pointercancel', function () { down = false; scroller.classList.remove('fs-dragging'); });
    window.addEventListener('pointerup', function () {
      if (!down) return;
      down = false;
      if (!moved) return;
      /* short momentum glide, then let CSS snapping settle on a card */
      var v = vel * 16;
      function glide() {
        if (Math.abs(v) < 0.5) {
          scroller.classList.remove('fs-dragging');
          return;
        }
        scroller.scrollLeft -= v;
        v *= 0.92;
        raf = requestAnimationFrame(glide);
      }
      glide();
      setTimeout(function () { moved = false; }, 0);
    });
    /* a drag must not open the card underneath */
    scroller.addEventListener('click', function (e) {
      if (scroller.classList.contains('fs-dragging') || moved) {
        e.preventDefault();
        e.stopPropagation();
      }
    }, true);

    scroller.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    update();
    return { update: update, go: go };
  }

  window.FSDragScroll = { attach: attach };
})();
