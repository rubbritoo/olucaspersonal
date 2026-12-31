(function () {
  // ---------- Header: fundo ao rolar + menu mobile ----------
  var header = document.querySelector('header');
  var menuBtn = header.querySelector('button[aria-label]');
  var ICON_MENU = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-menu" aria-hidden="true"><path d="M4 5h16"></path><path d="M4 12h16"></path><path d="M4 19h16"></path></svg>';
  var ICON_X = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-x" aria-hidden="true"><path d="M18 6 6 18"></path><path d="m6 6 12 12"></path></svg>';
  var links = [['#inicio', 'Início'], ['#resultados', 'Resultados'], ['#acompanhamento', 'Acompanhamento'], ['#sobre', 'Sobre']];
  var scrolled = false, open = false, mobileNav = null;

  function paintHeader() {
    var solid = scrolled || open;
    header.className = 'fixed inset-x-0 top-0 z-50 transition-all ' +
      (solid ? 'border-b border-border bg-background/85 backdrop-blur-md' : 'border-b border-transparent');
  }
  function setOpen(v) {
    open = v;
    menuBtn.innerHTML = v ? ICON_X : ICON_MENU;
    menuBtn.setAttribute('aria-label', v ? 'Fechar menu' : 'Abrir menu');
    menuBtn.setAttribute('aria-expanded', String(v));
    if (v && !mobileNav) {
      mobileNav = document.createElement('nav');
      mobileNav.className = 'border-t border-border px-5 py-3 md:hidden';
      mobileNav.setAttribute('aria-label', 'Mobile');
      links.forEach(function (l) {
        var a = document.createElement('a');
        a.href = l[0]; a.textContent = l[1];
        a.className = 'block py-3 font-display text-2xl';
        a.addEventListener('click', function () { setOpen(false); });
        mobileNav.appendChild(a);
      });
      header.appendChild(mobileNav);
    } else if (!v && mobileNav) {
      mobileNav.remove(); mobileNav = null;
    }
    paintHeader();
  }
  menuBtn.addEventListener('click', function () { setOpen(!open); });
  function onScroll() { scrolled = window.scrollY > 20; paintHeader(); }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // ---------- Carrossel de resultados ----------
  var region = document.querySelector('[aria-roledescription="carrossel"]');
  var slides = Array.prototype.slice.call(region.querySelector('.max-w-5xl').children);
  var dots = Array.prototype.slice.call(region.querySelectorAll('button[aria-label^="Slide "]'));
  var prev = region.querySelector('button[aria-label="Anterior"]');
  var next = region.querySelector('button[aria-label="Próximo"]');
  var n = slides.length, current = 0, paused = false, lightbox = null, timer = null, touchX = null;
  var expandIcon = slides[0].querySelector('span');
  var data = slides.map(function (s) { var img = s.querySelector('img'); return { src: img.getAttribute('src'), alt: img.alt }; });

  function render() {
    slides.forEach(function (el, i) {
      var a = i - current;
      if (a > n / 2) a -= n;
      if (a < -n / 2) a += n;
      var active = a === 0, far = Math.abs(a) > 1;
      el.setAttribute('aria-label', active ? 'Ampliar ' + data[i].alt : 'Ir para slide ' + (i + 1));
      el.setAttribute('aria-hidden', String(far));
      el.tabIndex = active ? 0 : -1;
      el.style.transform = 'translateX(calc(-50% + ' + (a * 62) + '%)) scale(' + (active ? 1 : 0.82) + ')';
      el.style.opacity = far ? 0 : active ? 1 : 0.35;
      el.style.zIndex = 10 - Math.abs(a);
      el.style.pointerEvents = far ? 'none' : 'auto';
      var box = el.firstElementChild;
      box.className = 'relative h-full overflow-hidden rounded-xl border bg-background ' +
        (active ? 'border-primary-glow/60 shadow-[var(--shadow-glow)]' : 'border-border');
      if (active) box.appendChild(expandIcon);
    });
    dots.forEach(function (d, i) {
      var on = i === current;
      d.setAttribute('aria-current', String(on));
      d.className = 'h-1.5 rounded-full transition-all ' + (on ? 'w-10 bg-primary-glow' : 'w-5 bg-border hover:bg-muted-foreground');
    });
  }
  function go(i) { current = (i + n) % n; render(); }
  function step(d) { go(current + d); }
  function pause() { paused = true; syncTimer(); }
  function syncTimer() {
    clearInterval(timer); timer = null;
    if (!paused && lightbox === null) timer = setInterval(function () { step(1); }, 7000);
  }

  slides.forEach(function (el, i) {
    el.addEventListener('click', function () { i === current ? openLightbox(i) : go(i); });
  });
  dots.forEach(function (d, i) { d.addEventListener('click', function () { pause(); go(i); }); });
  prev.addEventListener('click', function () { pause(); step(-1); });
  next.addEventListener('click', function () { pause(); step(1); });
  region.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight') { pause(); step(1); }
    if (e.key === 'ArrowLeft') { pause(); step(-1); }
  });
  region.addEventListener('mouseenter', pause);
  region.addEventListener('touchstart', function (e) { pause(); touchX = e.touches[0] ? e.touches[0].clientX : 0; }, { passive: true });
  region.addEventListener('touchend', function (e) {
    if (touchX === null) return;
    var dx = (e.changedTouches[0] ? e.changedTouches[0].clientX : 0) - touchX;
    if (Math.abs(dx) > 40) step(dx < 0 ? 1 : -1);
    touchX = null;
  });

  // ---------- Lightbox ----------
  var dialog = null, dialogImg = null;
  function openLightbox(i) {
    lightbox = i;
    if (!dialog) {
      dialog = document.createElement('div');
      dialog.setAttribute('role', 'dialog');
      dialog.setAttribute('aria-modal', 'true');
      dialog.setAttribute('aria-label', 'Imagem ampliada');
      dialog.className = 'fixed inset-0 z-[60] flex items-center justify-center bg-background/95 p-4 backdrop-blur';
      dialog.innerHTML = '<button class="absolute right-4 top-4 grid size-12 place-items-center rounded-full border border-border" aria-label="Fechar">' + ICON_X + '</button><img class="max-h-[90vh] max-w-full rounded-lg object-contain">';
      dialogImg = dialog.querySelector('img');
      dialogImg.addEventListener('click', function (e) { e.stopPropagation(); });
      dialog.addEventListener('click', closeLightbox);
    }
    showLightbox();
    region.parentElement.appendChild(dialog);
    dialog.querySelector('button').focus();
    syncTimer();
  }
  function showLightbox() { dialogImg.src = data[lightbox].src; dialogImg.alt = data[lightbox].alt; }
  function closeLightbox() { lightbox = null; if (dialog) dialog.remove(); syncTimer(); }
  window.addEventListener('keydown', function (e) {
    if (lightbox === null) return;
    if (e.key === 'Escape') closeLightbox();
    if (e.key === 'ArrowRight') { lightbox = (lightbox + 1) % n; showLightbox(); }
    if (e.key === 'ArrowLeft') { lightbox = (lightbox - 1 + n) % n; showLightbox(); }
  });

  render();
  syncTimer();
})();
