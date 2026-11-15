/* PaisaSaathi AI — tiny vanilla behaviour (replaces the 80 KB Bootstrap JS bundle) */
(function () {
  'use strict';

  /* Local preview (double-click / file://): root links like "/" would point to the computer's root folder. */
  if (location.protocol === 'file:') {
    document.querySelectorAll('a[href^="/"]').forEach(function (a) {
      var h = a.getAttribute('href');
      if (h.indexOf('//') === 0) return;
      a.setAttribute('href', h === '/' ? 'index.html' : h.charAt(1) === '#' ? 'index.html' + h.slice(1) : h.slice(1));
    });
  }

  /* Collapse / accordion — supports Bootstrap's data-bs-toggle="collapse" markup */
  function setOpen(panel, trigger, open) {
    panel.classList.toggle('show', open);
    if (trigger) {
      trigger.setAttribute('aria-expanded', String(open));
      trigger.classList.toggle('collapsed', !open);
    }
  }
  document.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-bs-toggle="collapse"]');
    if (!btn) return;
    var panel = document.querySelector(btn.getAttribute('data-bs-target'));
    if (!panel) return;
    var open = !panel.classList.contains('show');
    var parentSel = panel.getAttribute('data-bs-parent');
    if (open && parentSel) {
      document.querySelectorAll(parentSel + ' .accordion-collapse.show').forEach(function (p) {
        setOpen(p, document.querySelector('[data-bs-target="#' + p.id + '"]'), false);
      });
    }
    setOpen(panel, btn, open);
  });

  /* Close mobile menu after tapping a link */
  document.querySelectorAll('.navbar .nav-link').forEach(function (link) {
    link.addEventListener('click', function () {
      var nav = document.getElementById('mainNav');
      if (nav && nav.classList.contains('show')) {
        setOpen(nav, document.querySelector('[data-bs-target="#mainNav"]'), false);
      }
    });
  });

  /* Navbar shadow + mobile sticky download bar after some scrolling */
  var bar = document.querySelector('.navbar');
  var cta = document.querySelector('.sticky-cta');
  var ticking = false;
  function onScroll() {
    ticking = false;
    var y = window.scrollY;
    if (bar) bar.classList.toggle('scrolled', y > 8);
    if (cta) cta.classList.toggle('visible', y > 520);
  }
  window.addEventListener('scroll', function () {
    if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
  }, { passive: true });
  onScroll();

  /* Play Store click tracking hook (works with GA4/gtag if you add it later) */
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[data-cta="play"]');
    if (a && typeof window.gtag === 'function') window.gtag('event', 'play_store_click', { link_url: a.href });
  });
})();
