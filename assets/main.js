(function () {
  'use strict';
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var temIO = 'IntersectionObserver' in window;

  // ---------- Topo: fundo e progresso da leitura ----------
  var topo = $('.topo'), barra = $('.progresso'), pedido = false;
  function aoRolar() {
    pedido = false;
    var total = document.documentElement.scrollHeight - innerHeight;
    topo.classList.toggle('solido', scrollY > 20 || $('.abrir').getAttribute('aria-expanded') === 'true');
    if (!calmo && scrollY < innerHeight * 1.2) document.documentElement.style.setProperty('--rola', innerWidth >= 768 ? Math.round(scrollY) : 0);
    if (barra) barra.style.transform = 'scaleX(' + (total > 0 ? Math.min(1, scrollY / total) : 0) + ')';
  }
  addEventListener('scroll', function () { if (!pedido) { pedido = true; requestAnimationFrame(aoRolar); } }, { passive: true });

  // ---------- Menu do celular ----------
  var abrir = $('.abrir'), painel = $('.painel');
  function menu(v) {
    abrir.setAttribute('aria-expanded', String(v));
    abrir.setAttribute('aria-label', v ? 'Fechar menu' : 'Abrir menu');
    painel.classList.toggle('aberto', v);
    aoRolar();
  }
  abrir.addEventListener('click', function () { menu(abrir.getAttribute('aria-expanded') !== 'true'); });
  painel.addEventListener('click', function (e) { if (e.target.closest('a')) menu(false); });
  addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && painel.classList.contains('aberto')) { menu(false); abrir.focus(); }
  });
  aoRolar();

  // ---------- Item ativo do menu, com marcador que desliza ----------
  var nav = $('.menu'), marcador = $('.marcador'), secoes = $$('section[id]'), ativo = null;
  function posicionar() {
    var a = ativo && $('a[href="#' + ativo + '"]', nav);
    marcador.style.transform = a ? 'translateX(' + (a.offsetLeft + 14) + 'px) scaleX(' + (a.offsetWidth - 28) + ')' : 'scaleX(0)';
  }
  if (temIO && secoes.length) {
    var espia = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        ativo = e.target.id;
        $$('.menu a, .painel a').forEach(function (a) {
          if (a.getAttribute('href') === '#' + ativo) a.setAttribute('aria-current', 'location');
          else a.removeAttribute('aria-current');
        });
        posicionar();
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    secoes.forEach(function (s) { espia.observe(s); });
    addEventListener('resize', posicionar);
    if (document.fonts) document.fonts.ready.then(posicionar);
  }

  // ---------- Títulos de seção: a palavra sobe de trás da linha ----------
  if (temIO && !calmo) {
    var revela = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting || e.boundingClientRect.top < 0) { e.target.classList.remove('espera'); revela.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -10% 0px' });
    $$('h2[data-sobe]').forEach(function (h) {
      var palavras = h.textContent.trim().split(/\s+/);
      h.textContent = '';
      palavras.forEach(function (w, i) {
        var m = document.createElement('span'), s = document.createElement('span');
        m.className = 'm'; s.textContent = w; s.style.setProperty('--i', i);
        m.appendChild(s); h.appendChild(m); h.appendChild(document.createTextNode(' '));
      });
      h.classList.add('espera');
      revela.observe(h);
    });
    var entrar = function (sel, classe, passo) {
      $$(sel).forEach(function (el) {
        var irmaos = Array.prototype.indexOf.call(el.parentElement.children, el);
        el.style.setProperty('--d', (passo ? irmaos * passo : 0) + 's');
        el.classList.add(classe, 'espera');
        revela.observe(el);
      });
    };
    entrar('.cabeca .apoio, .carrossel, .modalidade h3, .modalidade p, .modalidade ul, .sobre .apoio, .sobre .registro, .sobre .elo, .final .apoio, .final .chamadas', 'entra', 0);
    entrar('.passos li', 'entra', 0.16);
    entrar('.modalidade > img, .sobre > img', 'cortina', 0);
  }

  // ---------- Efeito ímã, só no botão principal e só com mouse ----------
  var ima = $('.principal');
  if (ima && !calmo && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    ima.addEventListener('pointermove', function (e) {
      var r = ima.getBoundingClientRect();
      ima.style.transform = 'translate(' + ((e.clientX - r.left - r.width / 2) * 0.12).toFixed(1) + 'px,' + ((e.clientY - r.top - r.height / 2) * 0.2).toFixed(1) + 'px)';
    });
    ima.addEventListener('pointerleave', function () { ima.style.transform = ''; });
  }

  // ---------- WhatsApp flutuante: some onde já existe outro botão igual ----------
  var zap = $('.zap'), vistos = [];
  if (zap && temIO) {
    zap.classList.add('oculto');
    var olho = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        vistos = vistos.filter(function (x) { return x !== e.target; });
        if (e.isIntersecting) vistos.push(e.target);
      });
      zap.classList.toggle('oculto', vistos.length > 0);
    });
    $$('.inicio .chamadas, .controles, .modalidade .botao, .final, .rodape').forEach(function (el) { olho.observe(el); });
  }

  // ---------- Carrossel ----------
  var car = $('.carrossel');
  if (!car) return;
  var slides = $$('.slide', car), pontos = $$('.ponto', car), n = slides.length, atual = 0, toque = null, arrastou = false;
  function mostrar() {
    slides.forEach(function (el, i) {
      var d = i - atual;
      if (d > n / 2) d -= n;
      if (d < -n / 2) d += n;
      var on = d === 0, longe = Math.abs(d) > 1;
      el.classList.toggle('ativo', on);
      el.setAttribute('aria-label', (on ? 'Ampliar foto ' : 'Ir para a foto ') + (i + 1) + ' de ' + n + ': ' + $('img', el).alt);
      el.setAttribute('aria-hidden', String(!on));
      el.tabIndex = on ? 0 : -1;
      el.style.transform = 'translateX(' + d * 72 + '%) scale(' + (on ? 1 : 0.84) + ')';
      el.style.opacity = longe ? 0 : on ? 1 : 0.35;
      el.style.visibility = longe ? 'hidden' : 'visible';
      el.style.zIndex = 10 - Math.abs(d);
    });
    pontos.forEach(function (p, i) { p.setAttribute('aria-current', String(i === atual)); });
  }
  function ir(i) { atual = (i + n) % n; mostrar(); }
  slides.forEach(function (el, i) {
    var img = $('img', el);
    if (!img.complete) {
      el.classList.add('carregando');
      ['load', 'error'].forEach(function (t) { img.addEventListener(t, function () { el.classList.remove('carregando'); }); });
    }
    el.addEventListener('click', function () {
      if (arrastou) { arrastou = false; return; }
      i === atual ? ampliar(i) : ir(i);
    });
  });
  pontos.forEach(function (p, i) { p.addEventListener('click', function () { ir(i); }); });
  $('.anterior', car).addEventListener('click', function () { ir(atual - 1); });
  $('.proxima', car).addEventListener('click', function () { ir(atual + 1); });
  car.addEventListener('keydown', function (e) {
    var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!d) return;
    var noSlide = document.activeElement.classList.contains('slide');
    ir(atual + d);
    if (noSlide) slides[atual].focus({ preventScroll: true });
  });
  car.addEventListener('touchstart', function (e) { arrastou = false; toque = e.touches[0].clientX; }, { passive: true });
  car.addEventListener('touchend', function (e) {
    if (toque === null) return;
    var dx = e.changedTouches[0].clientX - toque;
    toque = null;
    if (Math.abs(dx) > 40) { arrastou = true; ir(atual + (dx < 0 ? 1 : -1)); setTimeout(function () { arrastou = false; }, 400); }
  });

  // ---------- Foto ampliada: <dialog> nativo prende e devolve o foco ----------
  var caixa = $('.ampliada'), foto = $('img', caixa);
  function pintar() {
    var o = $('img', slides[atual]), nova = foto.cloneNode();
    nova.src = o.getAttribute('src'); nova.alt = o.alt;
    foto.replaceWith(nova); foto = nova;
  }
  function ampliar() { caixa.classList.remove('volta'); pintar(); caixa.showModal(); document.documentElement.style.overflow = 'hidden'; }
  caixa.addEventListener('click', function (e) { if (e.target !== foto) caixa.close(); });
  caixa.addEventListener('close', function () { document.documentElement.style.overflow = ''; slides[atual].focus({ preventScroll: true }); });
  caixa.addEventListener('keydown', function (e) {
    var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!d) return;
    caixa.classList.toggle('volta', d < 0);
    ir(atual + d); pintar();
  });
  mostrar();

  // ---------- Passagem automática: só com o carrossel à vista; para de vez no primeiro toque, mouse ou foco ----------
  if (!calmo && temIO) {
    var relogio = null, parou = false;
    var tocar = function (v) { clearInterval(relogio); relogio = v && !parou ? setInterval(function () { if (!document.hidden) ir(atual + 1); }, 5000) : null; };
    new IntersectionObserver(function (es) { tocar(es[es.length - 1].isIntersecting); }, { threshold: 0.4 }).observe(car);
    ['pointerenter', 'touchstart', 'focusin', 'keydown'].forEach(function (t) {
      car.addEventListener(t, function () { parou = true; tocar(false); }, { passive: true });
    });
  }
})();
