/* Lorenzo Mangini — interazioni del sito (nessuna libreria esterna) */
(function () {
  'use strict';

  var doc = document;
  var html = doc.documentElement;
  var $ = function (s, c) { return (c || doc).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || doc).querySelectorAll(s)); };
  var reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var canHover = matchMedia('(hover: hover) and (pointer: fine)').matches;
  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };

  /* ---------- video di sfondo ----------
     Senza audio e in loop. Con "riduci movimento" o risparmio dati resta l'immagine ferma. */
  var bgv = $('.bgvideo video');
  if (bgv) {
    var saveData = navigator.connection && navigator.connection.saveData;
    if (reduced || saveData) {
      bgv.removeAttribute('autoplay');
      bgv.preload = 'none';
      try { bgv.pause(); } catch (e) {}
    } else {
      bgv.muted = true;
      bgv.defaultMuted = true;
      var tryPlay = function () { if (!bgv.paused) return; var pr = bgv.play(); if (pr && pr.catch) pr.catch(function () {}); };
      tryPlay();
      // si riprova appena il browser ha i primi fotogrammi, quando la pagina torna visibile
      // (anche tornando indietro dalla cronologia) e al primo gesto: alcuni telefoni avviano i video solo dopo un tocco
      ['loadedmetadata', 'loadeddata', 'canplay'].forEach(function (ev) { bgv.addEventListener(ev, tryPlay); });
      doc.addEventListener('visibilitychange', function () { if (!doc.hidden) tryPlay(); });
      addEventListener('pageshow', tryPlay);
      ['touchstart', 'pointerdown', 'scroll', 'keydown'].forEach(function (ev) { addEventListener(ev, tryPlay, { once: true, passive: true }); });
      if (bgv.readyState === 0) bgv.load();
    }
  }

  /* ---------- testo gigante che riempie la riga ---------- */

  function fit() {
    $$('[data-fit]').forEach(function (el) {
      var inner = el.querySelector('.fit');
      if (!inner) {
        inner = doc.createElement('span');
        inner.className = 'fit';
        while (el.firstChild) inner.appendChild(el.firstChild);
        el.appendChild(inner);
      }
      el.style.fontSize = '200px';
      var w = inner.getBoundingClientRect().width;
      var avail = el.clientWidth;
      if (w > 0 && avail > 0) el.style.fontSize = (200 * avail / w * 0.995).toFixed(2) + 'px';
    });
  }
  fit();
  addEventListener('resize', fit);
  if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(fit);

  /* ---------- wordmark: le lettere reagiscono al cursore ---------- */

  var word = $('.hero__word .fit');
  if (word && canHover && !reduced) {
    var text = word.textContent;
    word.textContent = '';
    var chars = text.split('').map(function (c) {
      var s = doc.createElement('span');
      s.className = 'ch';
      s.textContent = c;
      s.setAttribute('aria-hidden', 'true');
      word.appendChild(s);
      return s;
    });
    var hero = word.parentNode;
    hero.addEventListener('pointermove', function (e) {
      chars.forEach(function (s) {
        var r = s.getBoundingClientRect();
        var d = Math.abs(e.clientX - (r.left + r.width / 2)) / r.width;
        var k = Math.max(0, 1 - d / 2.2);
        s.style.transform = 'translateY(' + (-k * k * 7).toFixed(2) + '%) scaleY(' + (1 + k * k * 0.08).toFixed(3) + ')';
      });
    });
    hero.addEventListener('pointerleave', function () {
      chars.forEach(function (s) { s.style.transform = ''; });
    });
  }

  /* ---------- header + menu mobile ---------- */

  var header = $('.header');
  var menu = $('#menu');
  var toggle = $('.nav__toggle');
  // la barra si nasconde scorrendo verso il basso e torna scorrendo verso l'alto.
  // Si ignorano i piccoli movimenti (rimbalzo elastico di iOS, inerzia): erano loro a farla sfarfallare.
  var lastY = Math.max(0, scrollY), hidden = false, ticking = false;
  function onScroll() {
    ticking = false;
    var y = Math.max(0, scrollY);
    var maxY = doc.documentElement.scrollHeight - innerHeight;
    if (menu && !menu.hidden) { lastY = y; return; }
    if (y < 120) { if (hidden) { hidden = false; header.classList.remove('is-hidden'); } lastY = y; return; }
    if (y > maxY - 2) { lastY = y; return; } // rimbalzo in fondo alla pagina
    var d = y - lastY;
    if (Math.abs(d) < 14) return;
    if (d > 0 !== hidden) { hidden = d > 0; header.classList.toggle('is-hidden', hidden); }
    lastY = y;
  }
  // in home lo scorrimento "a scatti" fa piccoli ritorni: lì si decide solo a movimento finito,
  // confrontando la posizione con quella del lavoro precedente (un cambio per ogni lavoro, niente sfarfallio)
  var settleTimer = null, settledY = lastY;
  function onSettle() {
    var y = Math.max(0, scrollY);
    if (menu && !menu.hidden) { settledY = y; return; }
    var show = y < 120 ? true : y > settledY + 24 ? false : y < settledY - 24 ? true : !hidden;
    if (show === hidden) { hidden = !show; header.classList.toggle('is-hidden', hidden); }
    settledY = y; lastY = y;
  }
  addEventListener('scroll', function () {
    if (html.classList.contains('snap-home')) { clearTimeout(settleTimer); settleTimer = setTimeout(onSettle, 140); return; }
    if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
  }, { passive: true });

  function setMenu(open) {
    menu.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
    toggle.textContent = open ? 'Close' : 'Menu';
    // con il menu aperto la barra resta visibile e la pagina sotto non scorre
    if (open) { hidden = false; header.classList.remove('is-hidden'); }
    html.classList.toggle('is-locked', open);
  }
  if (toggle && menu) {
    toggle.addEventListener('click', function () { setMenu(menu.hidden); });
    addEventListener('keydown', function (e) { if (e.key === 'Escape' && !menu.hidden) setMenu(false); });
  }

  $$('[data-top]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      e.preventDefault();
      scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
    });
  });
  $$('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });

  /* ---------- comparsa allo scorrimento ---------- */

  var revealItems = $$('.card:not(.grid--reel .card), .project__body > *, .gallery__item, .about__text > *');
  if ('IntersectionObserver' in window && !reduced) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        en.target.classList.add('is-in');
        io.unobserve(en.target);
      });
    }, { rootMargin: '0px 0px -6% 0px' });
    revealItems.forEach(function (el, i) {
      el.classList.add('reveal');
      el.style.transitionDelay = (i % 2) * 80 + 'ms';
      io.observe(el);
    });
  }

  /* ---------- selettore lingua (English / Italiano) ---------- */

  $$('[data-lang]').forEach(function (box) {
    var tabs = $$('[data-lang-tab]', box);
    var panels = $$('[data-lang-panel]', box);
    var codes = tabs.map(function (t) { return t.getAttribute('data-lang-tab'); });
    function show(code, save) {
      tabs.forEach(function (t) {
        var on = t.getAttribute('data-lang-tab') === code;
        t.classList.toggle('is-active', on);
        t.setAttribute('aria-pressed', String(on));
      });
      panels.forEach(function (p) { p.classList.toggle('is-off', p.getAttribute('data-lang-panel') !== code); });
      if (save) store.set('lm-lang', code);
    }
    // Prima visita: italiano se il browser è in italiano, altrimenti la prima lingua.
    var saved = store.get('lm-lang');
    var browser = (navigator.language || '').slice(0, 2).toLowerCase();
    show(codes.indexOf(saved) > -1 ? saved : codes.indexOf(browser) > -1 ? browser : codes[0], false);
    tabs.forEach(function (t) {
      t.addEventListener('click', function () { show(t.getAttribute('data-lang-tab'), true); });
    });
  });

  /* ---------- Vertical ADV: lingua della pagina, telefono 3D, fila dei reel ---------- */

  $$('[data-vadv]').forEach(function (page) {
    // lingua: tutta la pagina in italiano o in inglese
    var tabs = $$('[data-vlang]', page);
    function setLang(code, save) {
      page.setAttribute('data-l', code);
      tabs.forEach(function (t) {
        var on = t.getAttribute('data-vlang') === code;
        t.classList.toggle('is-active', on);
        t.setAttribute('aria-pressed', String(on));
      });
      if (save) store.set('lm-lang', code);
    }
    var saved = store.get('lm-lang');
    var browser = (navigator.language || '').slice(0, 2).toLowerCase();
    setLang(saved === 'it' || saved === 'en' ? saved : browser === 'it' ? 'it' : 'en', false);
    tabs.forEach(function (t) { t.addEventListener('click', function () { setLang(t.getAttribute('data-vlang'), true); }); });

    // loghi: velocità costante (pixel al secondo), così tutte le collaborazioni passano in pochi secondi
    var mq = $('.marquee__track', page);
    function mqSpeed() {
      if (!mq) return;
      mq.style.setProperty('--mq-dur', Math.max(8, mq.scrollWidth / 2 / (innerWidth < 720 ? 70 : 110)).toFixed(1) + 's');
    }
    mqSpeed();
    addEventListener('resize', mqSpeed);
    if (mq) $$('img', mq).forEach(function (im) { if (!im.complete) im.addEventListener('load', mqSpeed); });

    // fila dei reel: frecce su desktop, swipe su telefono
    var track = $('[data-vreels-track]', page);
    $$('[data-vreels]', page).forEach(function (b) {
      b.addEventListener('click', function () {
        track.scrollBy({ left: Number(b.getAttribute('data-vreels')) * track.clientWidth * 0.8, behavior: reduced ? 'auto' : 'smooth' });
      });
    });

    // palco: scorrendo, il telefono ruota, i reel scorrono sullo schermo e i testi si alternano
    var stage = $('[data-vstage]', page);
    var phone = $('[data-phone]', page);
    if (!stage || !phone || reduced) return;
    var panels = $$('[data-vpanel]', stage);
    var dots = $$('.vstage__dots i', stage);
    var strip = $('.phone__strip', phone);
    var screen = $('.phone__screen', phone);
    var ticking = false, active = -1;
    var shaded = $$('[data-n]', phone).map(function (el) { return { el: el, n: el.getAttribute('data-n').split(',').map(Number) }; });
    stage.classList.add('is-live');

    function update() {
      ticking = false;
      var r = stage.getBoundingClientRect();
      var total = r.height - innerHeight;
      var p = total > 0 ? Math.min(1, Math.max(0, -r.top / total)) : 0;
      // il giro completo avviene nella parte centrale dello scorrimento: a "Riprese" si vede il retro con le fotocamere
      var t = Math.min(1, Math.max(0, (p - 0.26) / 0.62));
      var s = t * t * (3 - 2 * t);
      var ry = -22 + 368 * s; // da -22° a 346° (di nuovo quasi di fronte)
      phone.style.setProperty('--ry', ry.toFixed(2) + 'deg');
      phone.style.setProperty('--rx', (4 * (1 - p)).toFixed(2) + 'deg');
      // luce da sinistra, in alto, davanti: ogni faccia e ogni striscia del bordo si schiarisce o si scurisce
      var ay = ry * Math.PI / 180, ax = 4 * (1 - p) * Math.PI / 180;
      var cy = Math.cos(ay), sy = Math.sin(ay), cx = Math.cos(ax), sx = Math.sin(ax);
      shaded.forEach(function (it) {
        var n = it.n;
        var y1 = n[1] * cx - n[2] * sx, z1 = n[1] * sx + n[2] * cx;
        var x2 = n[0] * cy + z1 * sy, z2 = -n[0] * sy + z1 * cy;
        var lit = Math.max(0, x2 * -0.36 + y1 * -0.28 + z2 * 0.89);
        it.el.style.setProperty('--b', (0.5 + 0.62 * lit).toFixed(3));
      });
      var room = Math.max(0, strip.scrollHeight - screen.clientHeight);
      phone.style.setProperty('--shift', (p * room).toFixed(1));
      var idx = Math.min(panels.length - 1, Math.floor(p * panels.length * 0.999));
      if (idx !== active) {
        active = idx;
        panels.forEach(function (el, n) { el.classList.toggle('is-on', n === idx); });
        dots.forEach(function (el, n) { el.classList.toggle('is-on', n === idx); });
      }
    }
    function request() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
    addEventListener('scroll', request, { passive: true });
    addEventListener('resize', request);
    $$('img', strip).forEach(function (im) { im.addEventListener('load', request); });
    update();
  });

  /* ---------- home: lavori a tutto schermo ----------
     Lo scorrimento si ferma su un lavoro alla volta; chi si allontana dal centro dello schermo si attenua. */
  var reel = $('.grid--reel');
  if (reel) {
    var reelCards = $$('.card', reel);
    // lo scatto si attiva quando l'intro è finita (aggiungere la classe solo se manca: altrimenti si riattiva all'infinito)
    var snapOn = function () {
      if (html.classList.contains('has-intro') || reduced || html.classList.contains('snap-home')) return;
      html.classList.add('snap-home');
      if (snapObs) snapObs.disconnect();
    };
    var snapObs = null;
    snapOn();
    if (!html.classList.contains('snap-home') && !reduced) { snapObs = new MutationObserver(snapOn); snapObs.observe(html, { attributes: true, attributeFilter: ['class'] }); }
    var reelTick = false;
    var focusCards = function () {
      reelTick = false;
      var vh = innerHeight;
      reelCards.forEach(function (card) {
        if (card.classList.contains('is-out')) return;
        var r = card.getBoundingClientRect();
        if (r.bottom < -vh || r.top > vh * 2) return;
        var d = Math.abs(r.top + r.height / 2 - vh / 2) / vh;
        card.style.setProperty('--f', Math.max(0, Math.min(1, 1 - d * 1.5)).toFixed(3));
      });
    };
    addEventListener('scroll', function () { if (!reelTick) { reelTick = true; requestAnimationFrame(focusCards); } }, { passive: true });
    addEventListener('resize', focusCards);
    focusCards();
  }

  /* ---------- filtri ---------- */

  var filters = $$('.filter');
  filters.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var f = btn.getAttribute('data-filter');
      filters.forEach(function (b) {
        var on = b === btn;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', String(on));
      });
      $$('#grid .card').forEach(function (card) {
        var cats = (card.getAttribute('data-category') || '').split(' ');
        var show = f === 'all' || cats.indexOf(f) > -1;
        card.classList.toggle('is-out', !show);
        card.style.setProperty('--f', '1');
        if (show) card.classList.add('is-in');
      });
    });
  });

  /* ---------- etichetta che segue il cursore ---------- */

  if (canHover) {
    var cursor = doc.createElement('div');
    cursor.className = 'cursor';
    cursor.setAttribute('aria-hidden', 'true');
    doc.body.appendChild(cursor);
    addEventListener('pointermove', function (e) {
      var t = e.target.closest ? e.target.closest('[data-cursor]') : null;
      if (t && !t.closest('.is-playing')) {
        cursor.textContent = '[ ' + t.getAttribute('data-cursor') + ' ]';
        cursor.style.transform = 'translate(' + (e.clientX + 14) + 'px,' + (e.clientY + 16) + 'px)';
        cursor.classList.add('is-on');
      } else {
        cursor.classList.remove('is-on');
      }
    }, { passive: true });
    doc.addEventListener('pointerleave', function () { cursor.classList.remove('is-on'); });
    addEventListener('scroll', function () { cursor.classList.remove('is-on'); }, { passive: true });
  }

  /* ---------- cookie + video ---------- */

  var COOKIE = 'lm-cookie';
  var banner = $('#cookie');
  if (banner) {
    if (!store.get(COOKIE)) banner.hidden = false;
    $$('[data-cookie]', banner).forEach(function (b) {
      b.addEventListener('click', function () {
        store.set(COOKIE, b.getAttribute('data-cookie'));
        banner.hidden = true;
      });
    });
  }

  // I player partono solo al click: prima non viene caricato nulla da YouTube/Vimeo.
  // Se i cookie sono stati rifiutati, il video si apre sulla piattaforma in una nuova scheda.
  $$('.video__frame[data-embed]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      if (store.get(COOKIE) === 'no') return;
      e.preventDefault();
      var frame = doc.createElement('iframe');
      frame.src = a.getAttribute('data-embed');
      frame.allow = 'autoplay; fullscreen; picture-in-picture; encrypted-media';
      frame.allowFullscreen = true;
      frame.title = a.getAttribute('aria-label') || 'Video';
      var holder = doc.createElement('div');
      holder.className = 'video__frame';
      holder.appendChild(frame);
      a.parentNode.classList.add('is-playing');
      a.parentNode.replaceChild(holder, a);
    });
  });

  /* ---------- lightbox per le gallery ---------- */

  $$('[data-gallery]').forEach(function (gallery) {
    var items = $$('.gallery__item', gallery);
    var box, img, counter, index = 0, opener;

    function show(i) {
      index = (i + items.length) % items.length;
      img.src = items[index].href;
      counter.textContent = pad(index + 1) + ' / ' + pad(items.length);
    }
    function close() {
      box.hidden = true;
      html.classList.remove('is-locked');
      removeEventListener('keydown', onKey);
      if (opener) opener.focus();
    }
    function onKey(e) {
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowRight') show(index + 1);
      if (e.key === 'ArrowLeft') show(index - 1);
    }
    function build() {
      box = doc.createElement('div');
      box.className = 'lightbox';
      box.setAttribute('role', 'dialog');
      box.setAttribute('aria-modal', 'true');
      box.setAttribute('aria-label', 'Photo viewer');
      box.innerHTML =
        '<div class="lightbox__bar"><span class="lightbox__count"></span><button type="button" class="lightbox__close">[ Close ]</button></div>' +
        '<img alt="">' +
        '<button type="button" class="lightbox__nav lightbox__nav--prev" aria-label="Previous photo"><span>← Prev</span></button>' +
        '<button type="button" class="lightbox__nav lightbox__nav--next" aria-label="Next photo"><span>Next →</span></button>';
      doc.body.appendChild(box);
      img = $('img', box);
      counter = $('.lightbox__count', box);
      $('.lightbox__close', box).addEventListener('click', close);
      $('.lightbox__nav--prev', box).addEventListener('click', function () { show(index - 1); });
      $('.lightbox__nav--next', box).addEventListener('click', function () { show(index + 1); });
      var startX = null;
      box.addEventListener('touchstart', function (e) { startX = e.touches[0].clientX; }, { passive: true });
      box.addEventListener('touchend', function (e) {
        if (startX === null) return;
        var dx = e.changedTouches[0].clientX - startX;
        if (Math.abs(dx) > 50) show(index + (dx < 0 ? 1 : -1));
        startX = null;
      });
    }
    items.forEach(function (a, i) {
      a.addEventListener('click', function (e) {
        e.preventDefault();
        if (!box) build();
        opener = a;
        box.hidden = false;
        html.classList.add('is-locked');
        show(i);
        addEventListener('keydown', onKey);
        $('.lightbox__close', box).focus();
      });
    });
  });

  function pad(n) { return (n < 10 ? '0' : '') + n; }

  /* ---------- contatti: scrivi email ----------
     Il link mailto apre il programma di posta solo se sul computer ce n'è uno configurato.
     Se la pagina resta in primo piano (cioè non si è aperto nulla) copiamo l'indirizzo e lo diciamo. */

  $$('[data-mail]').forEach(function (link) {
    link.addEventListener('click', function () {
      var email = link.getAttribute('data-mail');
      var status = $('.contact__status');
      var left = false;
      var onBlur = function () { left = true; };
      addEventListener('blur', onBlur);
      setTimeout(function () {
        removeEventListener('blur', onBlur);
        if (left || doc.hidden) return;
        var say = function (copied) {
          if (status) status.textContent = 'No mail app opened? ' + (copied ? 'The address ' + email + ' has been copied — paste it in your email, or use Gmail.' : 'Write to ' + email + ' or use the Gmail button.');
        };
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(email).then(function () { say(true); }, function () { say(false); });
        else say(false);
      }, 900);
    });
  });

  /* ---------- contatti: copia email ---------- */

  $$('[data-copy]').forEach(function (btn) {
    var label = btn.textContent;
    var status = $('.contact__status');
    btn.addEventListener('click', function () {
      var email = btn.getAttribute('data-copy');
      var ok = function () {
        btn.textContent = 'Copied ✓';
        if (status) status.textContent = email + ' copied to clipboard';
        setTimeout(function () { btn.textContent = label; }, 2200);
      };
      var fallback = function () {
        var t = doc.createElement('textarea');
        t.value = email;
        t.style.position = 'fixed';
        t.style.opacity = '0';
        doc.body.appendChild(t);
        t.select();
        try { doc.execCommand('copy'); ok(); } catch (e) { if (status) status.textContent = email; }
        doc.body.removeChild(t);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(email).then(ok, fallback);
      else fallback();
    });
  });

  /* ---------- intro: l'otturatore ----------
     Pellicola che tremola (otturatore velocissimo), il logo per un attimo, poi "Lorenzo / MANGINI / Director · DoP".
     Alla fine il nome scivola esattamente dove sta nella home e si scambia con quello vero, senza scatti.
     Solo alla prima visita (sessionStorage) e mai per chi chiede meno movimento. Un clic o un tasto la salta. */

  if (html.classList.contains('has-intro')) intro();

  function intro() {
    var srcV = $('.bgvideo video');
    var src = srcV ? (srcV.currentSrc || (srcV.querySelector('source') || {}).src || '') : '';
    var el = doc.createElement('div');
    el.className = 'intro intro--c';
    el.setAttribute('role', 'presentation');
    var letters = 'MANGINI'.split('').map(function (c, i) { return '<span style="transition-delay:' + (0.06 * i).toFixed(2) + 's">' + c + '</span>'; }).join('');
    var roles = 'DIRECTOR · DOP'.split('').map(function (c) { return '<span>' + (c === ' ' ? '&nbsp;' : c) + '</span>'; }).join('');
    el.innerHTML =
      '<div class="ic-back" aria-hidden="true">' + (src ? '<video muted playsinline webkit-playsinline loop autoplay preload="auto" src="' + src + '"></video>' : '') +
      '<div class="ic-veil"></div><div class="ic-shutter"></div></div>' +
      '<div class="ic-mark" aria-hidden="true"></div>' +
      '<div class="ic-name" aria-hidden="true"><div><div class="ic-first">Lorenzo</div><div class="ic-last">' + letters + '</div><div class="ic-roles">' + roles + '</div></div></div>';
    doc.body.appendChild(el);
    var v = $('video', el), sh = $('.ic-shutter', el), mark = $('.ic-mark', el), name = $('.ic-name', el);
    var parts = ['.ic-first', '.ic-last', '.ic-roles'].map(function (s) { return $(s, el); });
    var targets = [$('.hero__meta span'), $('.hero__word .fit'), $('.hero__ghost .fit')];
    if (v) { v.muted = true; var pr = v.play(); if (pr && pr.catch) pr.catch(function () {}); }

    var textRect = function (node) { var r = doc.createRange(); r.selectNodeContents(node); return r.getBoundingClientRect(); };
    function fitName() {
      var w = innerWidth * 0.9;
      [parts[1], parts[2]].forEach(function (p) {
        p.style.fontSize = '100px';
        p.style.fontSize = (100 * w / textRect(p).width * 0.99).toFixed(2) + 'px';
      });
    }
    fitName();
    // le lettere dei ruoli si accendono in ordine sparso
    $$('.ic-roles span', el).map(function (s) { return [s, Math.random()]; }).sort(function (x, y) { return x[1] - y[1]; })
      .forEach(function (p, i) { p[0].style.setProperty('--d', (i * 0.055).toFixed(3) + 's'); });

    var T = { logo: 0.25, logoOff: 0.8, name: 1.0, roles: 1.55, move: 3.35 };
    var t0 = performance.now(), step = 0, moving = false, done = false;
    function frame(now) {
      if (done) return;
      var t = (now - t0) / 1000;
      if (t > T.logo && step === 0) { mark.classList.add('is-on'); step = 1; }
      if (t > T.logoOff && step === 1) { mark.classList.add('is-off'); step = 2; }
      if (t > T.name && step === 2) { name.classList.add('is-on'); step = 3; }
      if (t > T.roles && step === 3) { name.classList.add('is-roles'); step = 4; }
      if (t > T.move && !moving) toHome();
      var k = Math.max(0, 1 - Math.max(0, t - 0.4) / 2.8);
      sh.style.opacity = t < 0.12 ? 1 : Math.min(1, 0.12 + 0.18 * (1 - k) + Math.random() * 0.75 * k * k + (Math.random() < 0.2 * k ? 0.5 : 0)).toFixed(3);
      requestAnimationFrame(frame);
    }
    function toHome() {
      if (moving) return;
      moving = true;
      if (step < 4) { mark.classList.add('is-off'); name.classList.add('is-on', 'is-roles', 'is-quick'); }
      // il sito compare sotto (con il suo nome ancora nascosto), lo sfondo dell'intro si dissolve
      html.classList.add('intro-landing');
      html.classList.remove('has-intro');
      fit();
      el.classList.add('is-move');
      parts.forEach(function (p, i) {
        var tg = targets[i];
        if (!tg) return;
        var s = textRect(p), d = textRect(tg), k = d.width / s.width;
        if (i === 2) p.style.webkitTextStrokeWidth = (1 / k).toFixed(3) + 'px';
        p.animate([{ transform: 'none' }, { transform: 'translate(' + (d.left - s.left) + 'px,' + (d.top - s.top) + 'px) scale(' + k + ')' }],
          { duration: 950, easing: 'cubic-bezier(0.65, 0, 0.35, 1)', fill: 'forwards' });
      });
      // arrivato: compare il nome vero sotto, poi svanisce quello dell'intro sopra (il nome resta sempre pieno)
      setTimeout(function () { html.classList.remove('intro-landing'); el.classList.add('is-land'); }, 960);
      setTimeout(close, 1950);
    }
    function close() {
      if (done) return;
      done = true;
      try { sessionStorage.setItem('lm-intro', '1'); } catch (e) {}
      html.classList.remove('has-intro', 'intro-landing');
      removeEventListener('keydown', onKey);
      if (el.parentNode) el.parentNode.removeChild(el);
      fit();
    }
    function onKey(e) { if (e.key === 'Enter' || e.key === 'Escape' || e.key === ' ') { e.preventDefault(); toHome(); } }
    el.addEventListener('click', toHome);
    addEventListener('keydown', onKey);
    addEventListener('resize', function () { if (!moving) fitName(); });
    if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(function () { if (!moving) fitName(); });
    requestAnimationFrame(frame);
    setTimeout(close, 9000); // rete di sicurezza: non si resta mai bloccati nell'intro
  }
})();


/* ---------- chicche ---------- */
(function () {
  var reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // parentesi che scivolano tra i filtri + dissolvenza dei lavori
  var bar = document.querySelector('.filters');
  var grid = document.querySelector('.grid');
  if (bar) {
    var ind = document.createElement('span');
    ind.className = 'filters__ind';
    ind.setAttribute('aria-hidden', 'true');
    bar.appendChild(ind);
    var place = function () {
      var a = bar.querySelector('.filter.is-active');
      if (!a) return;
      ind.style.width = a.offsetWidth + 'px';
      ind.style.transform = 'translateX(' + a.offsetLeft + 'px)';
    };
    bar.addEventListener('click', function (e) {
      if (!e.target.closest('.filter')) return;
      requestAnimationFrame(place);
      if (grid && !reduced) { grid.classList.remove('is-flash'); void grid.offsetWidth; grid.classList.add('is-flash'); }
    });
    addEventListener('resize', place);
    place();
    if (document.fonts) document.fonts.ready.then(place);
  }
  // immagini che compaiono morbide
  document.querySelectorAll('.card__img, .video__frame img, .next__media img').forEach(function (img) {
    if (img.complete && img.naturalWidth) return;
    img.classList.add('is-loading');
    var done = function () { img.classList.remove('is-loading'); };
    img.addEventListener('load', done, { once: true });
    img.addEventListener('error', done, { once: true });
  });
})();


/* ---------- "Director" e "DoP" dietro al nome: filtri grandi, legati a quelli sotto ---------- */
(function () {
  var ghosts = document.querySelectorAll('[data-ghost]');
  if (!ghosts.length) return;
  var sync = function () {
    var a = document.querySelector('.filter.is-active');
    var f = a ? a.getAttribute('data-filter') : 'all';
    ghosts.forEach(function (g) {
      var on = g.getAttribute('data-ghost') === f;
      g.classList.toggle('is-active', on);
      g.setAttribute('aria-pressed', on);
    });
  };
  ghosts.forEach(function (g) {
    g.addEventListener('click', function () {
      var f = g.getAttribute('data-ghost');
      var target = g.classList.contains('is-active') ? 'all' : f; // un secondo clic torna a tutti i lavori
      var btn = document.querySelector('.filter[data-filter="' + target + '"]');
      if (btn) btn.click();
      sync();
    });
  });
  var bar = document.querySelector('.filters');
  if (bar) bar.addEventListener('click', function () { setTimeout(sync, 0); });
  sync();
})();


/* ---------- easter egg: tre clic su "MANGINI" = False Color per 10 secondi ---------- */
(function () {
  var word = document.querySelector('.hero__word');
  if (!word) return;
  // scala False Color (come sui monitor da set): luminosità 0..1 -> colore
  var ZONES = [
    [0.025, [0.45, 0.15, 0.6]],   // nero chiuso: viola
    [0.1, [0.13, 0.33, 0.85]],    // ombre profonde: blu
    [0.38, null],                 // ombre: grigio
    [0.44, [0.25, 0.75, 0.25]],   // grigio medio 18%: verde
    [0.52, null],                 // grigio
    [0.6, [0.95, 0.55, 0.7]],     // incarnato: rosa
    [0.92, null],                 // luci: grigio
    [0.98, [1, 0.85, 0.1]],       // quasi bruciato: giallo
    [1.01, [0.95, 0.1, 0.1]]      // bruciato: rosso
  ];
  var N = 64, R = [], G = [], B = [];
  for (var i = 0; i < N; i++) {
    var v = (i + 0.5) / N, col = null;
    for (var z = 0; z < ZONES.length; z++) if (v < ZONES[z][0]) { col = ZONES[z][1]; break; }
    col = col || [v * 0.92, v * 0.92, v * 0.92];
    R.push(col[0].toFixed(3)); G.push(col[1].toFixed(3)); B.push(col[2].toFixed(3));
  }
  var ns = 'http://www.w3.org/2000/svg';
  var svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('style', 'position:absolute;width:0;height:0');
  svg.innerHTML = '<filter id="fc-filter" color-interpolation-filters="sRGB">' +
    '<feColorMatrix type="matrix" values="0.2126 0.7152 0.0722 0 0  0.2126 0.7152 0.0722 0 0  0.2126 0.7152 0.0722 0 0  0 0 0 1 0"/>' +
    '<feComponentTransfer><feFuncR type="discrete" tableValues="' + R.join(' ') + '"/><feFuncG type="discrete" tableValues="' + G.join(' ') +
    '"/><feFuncB type="discrete" tableValues="' + B.join(' ') + '"/></feComponentTransfer></filter>';
  document.body.appendChild(svg);

  var bars = document.createElement('div');
  bars.className = 'fc-bars';
  bars.setAttribute('aria-hidden', 'true');
  var hud = document.createElement('div');
  hud.className = 'fc-hud';
  hud.setAttribute('role', 'status');
  var scale = ZONES.map(function (z, k) { var lo = k ? ZONES[k - 1][0] : 0; var c = z[1] ? 'rgb(' + z[1].map(function (x) { return Math.round(x * 255); }) + ')' : 'linear-gradient(90deg,rgb(' + [lo, lo, lo].map(function (x) { return Math.round(x * 235); }) + '),rgb(' + [z[0], z[0], z[0]].map(function (x) { return Math.round(Math.min(1, x) * 235); }) + '))'; return '<span style="flex:' + Math.max(0.6, (Math.min(1, z[0]) - lo) * 20).toFixed(2) + ';background:' + c + '"></span>'; }).join('');
  hud.innerHTML = '<div><div class="fc-tag"><i></i>False Color</div><div class="fc-time">00:00:10:00</div></div>' +
    '<div class="fc-legend"><div class="fc-keys"><span><b style="background:#7326a0"></b>Crush</span><span><b style="background:#40bf40"></b>18% Grey</span><span><b style="background:#f28cb3"></b>Skin</span><span><b style="background:#f21a1a"></b>Clip</span></div><div class="fc-scale">' + scale + '</div></div>';
  document.body.appendChild(bars);
  document.body.appendChild(hud);

  var html = document.documentElement, timer = null, tick = null;
  var reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function flash(then) {
    if (reduced) return then();
    bars.classList.remove('is-flash'); void bars.offsetWidth; bars.classList.add('is-flash');
    setTimeout(then, 130); // il cambio avviene mentre le barre coprono lo schermo
  }
  function stop() {
    clearTimeout(timer); clearInterval(tick);
    flash(function () { html.classList.remove('fc'); });
  }
  function start() {
    if (html.classList.contains('fc')) return stop();
    flash(function () { html.classList.add('fc'); });
    var end = Date.now() + 10000, t = hud.querySelector('.fc-time');
    tick = setInterval(function () {
      var ms = Math.max(0, end - Date.now()), s = Math.floor(ms / 1000), f = Math.floor((ms % 1000) / 40);
      t.textContent = '00:00:' + String(s).padStart(2, '0') + ':' + String(f).padStart(2, '0');
    }, 40);
    timer = setTimeout(stop, 10000);
  }
  // tre clic (o tocchi) ravvicinati sulla scritta "MANGINI"; non conta i clic su Director / DoP
  var hits = [];
  document.addEventListener('click', function (e) {
    if (e.target.closest && e.target.closest('[data-ghost], a, button')) return;
    var fit = word.querySelector('.fit');
    if (!fit) return;
    var r = document.createRange(); r.selectNodeContents(fit);
    var b = r.getBoundingClientRect();
    if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) return;
    var now = Date.now();
    hits = hits.filter(function (h) { return now - h < 900; });
    hits.push(now);
    if (hits.length >= 3) { hits = []; start(); }
  });
})();
