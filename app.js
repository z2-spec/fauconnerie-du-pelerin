/* ==========================================================================
   Fauconnerie du Pèlerin — comportements
   splash → curseur → projecteur d'encre → carnet 3D → lettre → révélations
   ========================================================================== */
(() => {
  'use strict';

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  /* ---------------------------------------------------------------- 1. SPLASH */
  const splash = $('#splash');
  let liveTimer = 0;
  let live = false;

  function goLive() {
    if (live) return;
    live = true;
    clearTimeout(liveTimer);
    document.body.classList.add('is-live');
    if (splash) splash.setAttribute('aria-hidden', 'true');
  }

  if (reduce || !splash) {
    goLive();
  } else {
    splash.classList.add('is-running');
    liveTimer = window.setTimeout(goLive, 2150);

    const skip = () => {
      goLive();
      window.removeEventListener('keydown', skip);
      window.removeEventListener('pointerdown', skip);
      window.removeEventListener('wheel', skip, { passive: true });
    };
    window.addEventListener('keydown', skip);
    window.addEventListener('pointerdown', skip);
    window.addEventListener('wheel', skip, { passive: true });
  }

  /* ---------------------------------------------------------------- 2. CURSEUR */
  if (finePointer && !reduce) {
    const cursor = $('#cursor');
    const dot = $('#cursor-dot');
    const trail = $('#cursor-trail');

    if (cursor && dot && trail) {
      document.body.classList.add('has-cursor');

      let mx = window.innerWidth / 2;
      let my = window.innerHeight / 2;
      let tx = mx;
      let ty = my;
      let cursorRaf = 0;
      let seen = false;

      const renderCursor = () => {
        tx += (mx - tx) * 0.18;
        ty += (my - ty) * 0.18;
        dot.style.transform = `translate3d(${mx}px, ${my}px, 0)`;
        trail.style.transform = `translate3d(${tx}px, ${ty}px, 0)`;
        if (Math.abs(mx - tx) > 0.2 || Math.abs(my - ty) > 0.2) {
          cursorRaf = requestAnimationFrame(renderCursor);
        } else {
          cursorRaf = 0;
        }
      };

      const wakeCursor = () => {
        if (!cursorRaf) cursorRaf = requestAnimationFrame(renderCursor);
      };

      window.addEventListener('pointermove', (e) => {
        mx = e.clientX;
        my = e.clientY;
        if (!seen) {
          seen = true;
          cursor.classList.add('is-on');
        }
        wakeCursor();
      }, { passive: true });

      window.addEventListener('pointerdown', () => cursor.classList.add('is-down'));
      window.addEventListener('pointerup', () => cursor.classList.remove('is-down'));

      document.addEventListener('pointerover', (e) => {
        const target = e.target instanceof Element ? e.target : null;
        if (!target) {
          cursor.classList.remove('is-link', 'is-open');
          return;
        }
        const opener = target.closest('[data-full], .book__frame');
        const hit = target.closest('a, button');
        cursor.classList.toggle('is-open', Boolean(opener));
        cursor.classList.toggle('is-link', Boolean(hit || opener));
      });

      document.addEventListener('pointerleave', () => cursor.classList.remove('is-on'));
      document.addEventListener('pointerenter', () => {
        if (seen) cursor.classList.add('is-on');
      });
    }
  }

  /* ------------------------------------------------------- 3. ENCRE / PARALLAXE */
  const canvas = $('#canvas');
  const plate = $('#plate');

  if (canvas && finePointer && !reduce) {
    const state = {
      x: 50, y: 50, r: 0,
      tx: 50, ty: 50, tr: 0,
      raf: 0,
    };

    const targetRadius = () => {
      const rect = canvas.getBoundingClientRect();
      return Math.max(rect.width, rect.height) * 0.36;
    };

    const renderInk = () => {
      state.x += (state.tx - state.x) * 0.17;
      state.y += (state.ty - state.y) * 0.17;
      state.r += (state.tr - state.r) * 0.09;

      canvas.style.setProperty('--spot-x', state.x.toFixed(2) + '%');
      canvas.style.setProperty('--spot-y', state.y.toFixed(2) + '%');
      canvas.style.setProperty('--spot-r', state.r.toFixed(1) + 'px');

      const settled =
        Math.abs(state.tx - state.x) < 0.08 &&
        Math.abs(state.ty - state.y) < 0.08 &&
        Math.abs(state.tr - state.r) < 0.4;

      if (settled && state.tr === 0) {
        state.raf = 0;
        return;
      }
      state.raf = requestAnimationFrame(renderInk);
    };

    const kick = () => {
      if (!state.raf) state.raf = requestAnimationFrame(renderInk);
    };

    canvas.addEventListener('pointermove', (e) => {
      const rect = canvas.getBoundingClientRect();
      state.tx = ((e.clientX - rect.left) / rect.width) * 100;
      state.ty = ((e.clientY - rect.top) / rect.height) * 100;
      state.tr = targetRadius();
      kick();

      if (plate) {
        const dx = (e.clientX - rect.left) / rect.width - 0.5;
        const dy = (e.clientY - rect.top) / rect.height - 0.5;
        plate.style.translate = `${(dx * 14).toFixed(2)}px ${(dy * 10).toFixed(2)}px`;
      }
    }, { passive: true });

    canvas.addEventListener('pointerleave', () => {
      state.tr = 0;
      kick();
      if (plate) plate.style.translate = '0px 0px';
    });
  }

  /* ------------------------------------------------------------- 4. CARNET 3D */
  const book = $('#book');
  const bookFrame = $('#book-frame');
  const bookLabel = $('#book-label');
  const bookTopics = $('#book-topics');

  if (book && bookFrame) {
    const slots = $$('.book__slot', book);
    const CARNETS = [
      { name: 'Le Haut-Vol', label: 'Le carnet du haut-vol', topics: ['Pèlerin', 'Piqué', 'Leurre'] },
      { name: 'Le Bas-Vol', label: 'Le carnet du bas-vol', topics: ['Autour', 'Futaie', 'Poing'] },
      { name: 'Les Rapaces', label: 'Le carnet des rapaces', topics: ['Pèlerin', 'Autour', 'Grand-duc'] },
      { name: 'Notes de vol', label: 'Le carnet de notes', topics: ['Poids', 'Mue', 'Cahier'] },
    ];

    let index = 0;
    let open = false;
    let hovered = false;
    let cycle = 0;
    let advanceTimer = 0;

    const renderCaption = (i) => {
      const data = CARNETS[i];
      if (!data) return;
      if (bookLabel) bookLabel.textContent = data.label;
      if (bookTopics) {
        bookTopics.replaceChildren();
        data.topics.forEach((topic, n) => {
          if (n > 0) {
            const sep = document.createElement('i');
            sep.textContent = '/';
            bookTopics.append(sep);
          }
          const span = document.createElement('span');
          span.textContent = topic;
          bookTopics.append(span);
        });
      }
      bookFrame.setAttribute(
        'aria-label',
        (open ? 'Fermer le carnet « ' : 'Ouvrir le carnet « ') + data.name + ' »'
      );
    };

    const show = (next, dir = 1) => {
      const total = slots.length;
      const clean = ((next % total) + total) % total;
      if (clean === index) return;

      slots.forEach((slot, i) => {
        slot.classList.remove('is-current', 'is-leaving');
        if (i === clean) slot.classList.add('is-current');
        else if (i === index) slot.classList.add('is-leaving');
      });

      index = clean;
      renderCaption(index);
      if (dir === 0) return;
    };

    const advance = () => {
      show(index + 1);
    };

    const schedule = () => {
      clearInterval(cycle);
      if (reduce) return;
      cycle = window.setInterval(() => {
        if (open || hovered || document.hidden) return;
        advance();
      }, 4200);
    };

    const setOpen = (next) => {
      open = next;
      book.classList.toggle('is-open', open);
      bookFrame.setAttribute('aria-expanded', String(open));
      renderCaption(index);
    };

    bookFrame.addEventListener('click', () => {
      clearTimeout(advanceTimer);
      if (open) {
        setOpen(false);
        advanceTimer = window.setTimeout(() => {
          if (!open) advance();
        }, 780);
      } else {
        setOpen(true);
      }
    });

    book.addEventListener('pointerenter', () => { hovered = true; });
    book.addEventListener('pointerleave', () => { hovered = false; });
    book.addEventListener('focusin', () => { hovered = true; });
    book.addEventListener('focusout', () => { hovered = false; });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && open) setOpen(false);
    });

    document.addEventListener('pointerdown', (e) => {
      if (!open) return;
      if (e.target instanceof Element && e.target.closest('#book')) return;
      setOpen(false);
    });

    slots[0]?.classList.add('is-current');
    renderCaption(0);
    schedule();
  }

  /* ---------------------------------------------------------------- 5. LETTRE */
  const pad = $('#pad');
  const sheet = $('#sheet');
  const stamp = $('#stamp');
  const letterText = $('#letter-text');
  const letterBody = $('#letter-body');
  const letterIndex = $('#letter-index');
  const envelopeView = $('#envelope-view');
  const envDate = $('#env-date');
  const postmarkDate = $('#postmark-date');

  if (pad && sheet && letterText && letterBody && envelopeView) {
    const LETTRES = [
      "Le vent a tourné au nord cette nuit. Demain, nous montons au Rocher Blanc avant l'aube — le pèlerin vole mieux quand la falaise est encore froide.",
      "La femelle a repris cent grammes. Je la garde au bloc deux jours de plus ; un oiseau trop vif se perd, un oiseau trop gras ne monte pas.",
      "Le jeune autour a fait sa première ligne sans longe. Trois cents mètres dans les hêtres, et il est revenu sur le poing comme s'il n'avait jamais rien fait d'autre.",
      "La mue touche à sa fin. Deux rémiges encore en gaine. Nous serons prêts pour l'ouverture, et le carnet aura une page de plus.",
    ];

    const dateFmt = new Intl.DateTimeFormat('fr-FR', { day: '2-digit', month: 'short' });
    const demain = new Date(Date.now() + 86400000);
    const dateLabel = dateFmt.format(demain).replace('.', '');

    let token = 0;
    let skipping = false;

    const setDates = () => {
      if (envDate) envDate.textContent = dateLabel;
      if (postmarkDate) postmarkDate.textContent = dateLabel;
    };

    const typeOut = async (text, myToken) => {
      letterText.textContent = '';
      letterBody.classList.add('is-typing');
      skipping = false;

      for (let i = 0; i < text.length; i += 1) {
        if (myToken !== token) return false;
        if (skipping) {
          letterText.textContent = text;
          break;
        }
        letterText.textContent += text[i];
        const ch = text[i];
        const pause = ch === '.' || ch === ',' ? 90 : ch === ' ' ? 12 : 16;
        await sleep(reduce ? 0 : pause);
      }

      letterBody.classList.remove('is-typing');
      return myToken === token;
    };

    const cycleLetter = async () => {
      token += 1;
      const myToken = token;
      const n = (myToken - 1) % LETTRES.length;

      envelopeView.hidden = true;
      sheet.classList.remove('is-gone');
      if (letterIndex) letterIndex.textContent = String(n + 1).padStart(2, '0');
      if (stamp) {
        stamp.textContent = 'Cacheter';
        stamp.classList.remove('is-sealing');
      }
      setDates();

      const typed = await typeOut(LETTRES[n], myToken);
      if (!typed) return;

      await sleep(reduce ? 200 : 1600);
      if (myToken !== token) return;

      if (stamp) {
        stamp.textContent = 'Scellée';
        stamp.classList.add('is-sealing');
      }
      await sleep(reduce ? 120 : 620);
      if (myToken !== token) return;

      sheet.classList.add('is-gone');
      await sleep(reduce ? 120 : 420);
      if (myToken !== token) return;

      envelopeView.hidden = false;
      setDates();

      await sleep(reduce ? 2200 : 4600);
      if (myToken !== token) return;

      cycleLetter();
    };

    pad.addEventListener('click', (e) => {
      if (e.target instanceof Element && e.target.closest('a')) return;
      skipping = true;
    });

    const letterObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting && token === 0) {
          letterObserver.disconnect();
          cycleLetter();
        }
      });
    }, { threshold: 0.25 });

    letterObserver.observe(pad);

    // Filet de sécurité : la lettre démarre même si l'observateur ne se déclenche pas.
    window.setTimeout(() => {
      if (token === 0) {
        letterObserver.disconnect();
        cycleLetter();
      }
    }, reduce ? 600 : 2800);
  }

  /* ------------------------------------------------------------ 6. RÉVÉLATIONS */
  const revealables = $$('.reveal');
  if (revealables.length) {
    if (reduce || !('IntersectionObserver' in window)) {
      revealables.forEach((el) => el.classList.add('is-in'));
    } else {
      let ioFired = false;

      const io = new IntersectionObserver((entries) => {
        ioFired = true;
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-in');
            io.unobserve(entry.target);
          }
        });
      }, { threshold: 0.14, rootMargin: '0px 0px -6% 0px' });

      revealables.forEach((el) => io.observe(el));

      // Filet de sécurité si l'observateur reste muet (rendu suspendu, onglet caché).
      window.setTimeout(() => {
        if (ioFired) return;
        const sweep = () => {
          revealables.forEach((el) => {
            if (el.classList.contains('is-in')) return;
            const box = el.getBoundingClientRect();
            if (box.top < window.innerHeight * 0.94 && box.bottom > 0) el.classList.add('is-in');
          });
        };
        sweep();
        window.addEventListener('scroll', sweep, { passive: true });
        window.addEventListener('resize', sweep);
      }, 2500);
    }
  }

  /* ------------------------------------------------------------- 7. NAV ACTIVE */
  const navLinks = $$('.nav__link');
  const sections = $$('main .sec, .hero');

  if (navLinks.length && sections.length && 'IntersectionObserver' in window) {
    const linkFor = (id) => navLinks.find((a) => a.getAttribute('href') === '#' + id) || null;
    const visible = new Map();

    const sync = () => {
      let bestId = 'top';
      let bestRatio = 0;
      visible.forEach((ratio, id) => {
        if (ratio > bestRatio) {
          bestRatio = ratio;
          bestId = id;
        }
      });
      navLinks.forEach((a) => a.classList.toggle('is-active', a === linkFor(bestId)));
    };

    const navIo = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        const id = entry.target.id;
        if (!id) return;
        if (entry.isIntersecting) visible.set(id, entry.intersectionRatio);
        else visible.delete(id);
      });
      sync();
    }, { threshold: [0.08, 0.3, 0.6, 0.9] });

    sections.forEach((s) => navIo.observe(s));
  }

  /* ------------------------------------------------------------ 9. VISIONNEUSE */
  const lb = $('#lb');
  const shots = $$('[data-full]');

  if (lb && shots.length) {
    const lbImg = $('#lb-img');
    const lbCap = $('#lb-cap');
    const lbCount = $('#lb-count');
    const lbClose = $('#lb-close');
    const lbPrev = $('#lb-prev');
    const lbNext = $('#lb-next');
    const lbStage = lb.querySelector('.lb__stage');
    let index = 0;
    let lastFocus = null;
    let open = false;

    const render = () => {
      const shot = shots[index];
      lbImg.src = shot.getAttribute('data-full');
      lbImg.alt = shot.getAttribute('data-cap') || '';
      lbCap.textContent = shot.getAttribute('data-cap') || '';
      lbCount.textContent = (index + 1) + ' / ' + shots.length;
      lbPrev.disabled = index === 0;
      lbNext.disabled = index === shots.length - 1;
    };

    const show = (i) => {
      index = Math.max(0, Math.min(shots.length - 1, i));
      render();
      if (open) return;
      open = true;
      lastFocus = document.activeElement;
      lb.hidden = false;
      document.body.classList.add('is-locked');
      lbClose.focus();
    };

    const hide = () => {
      if (!open) return;
      open = false;
      lb.hidden = true;
      document.body.classList.remove('is-locked');
      lbImg.removeAttribute('src');
      if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus();
    };

    /* Délégation : le clic fonctionne même si le DOM est reconstruit,
       et si la visionneuse échoue on laisse le lien s'ouvrir tout seul. */
    document.addEventListener('click', (e) => {
      const trigger = e.target instanceof Element ? e.target.closest('[data-full]') : null;
      if (!trigger) return;
      const i = shots.indexOf(trigger);
      if (i < 0) return;
      try {
        show(i);
        e.preventDefault();
      } catch (err) {
        /* on ne bloque pas : le href de l'ancre ouvre la photo dans un onglet */
      }
    });

    /* Si le grand format ne charge pas, on ouvre l'original plutôt que du noir. */
    lbImg.addEventListener('error', () => {
      if (!open) return;
      const url = lbImg.getAttribute('src');
      if (url) window.open(url, '_blank', 'noopener');
      hide();
    });

    lbClose.addEventListener('click', hide);
    lbPrev.addEventListener('click', () => show(index - 1));
    lbNext.addEventListener('click', () => show(index + 1));

    lbStage.addEventListener('click', (e) => {
      if (e.target === lbStage) hide();
    });

    document.addEventListener('keydown', (e) => {
      if (!open) return;
      if (e.key === 'Escape') { e.preventDefault(); hide(); return; }
      if (e.key === 'ArrowLeft' && index > 0) { e.preventDefault(); show(index - 1); return; }
      if (e.key === 'ArrowRight' && index < shots.length - 1) { e.preventDefault(); show(index + 1); return; }
      if (e.key === 'Tab') {
        const focusables = [lbClose, lbPrev, lbNext].filter((el) => !el.disabled);
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
  }

  /* ------------------------------------------------------------ 8. LIENS INTERNES */
  $$('a[href^="#"]').forEach((a) => {
    a.addEventListener('click', (e) => {
      const id = a.getAttribute('href');
      if (!id || id === '#') return;
      const target = document.querySelector(id);
      if (!target) return;
      e.preventDefault();
      target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
      try {
        history.replaceState(null, '', id);
      } catch (err) {
        /* file:// refuse l'historique modifié — sans conséquence */
      }
    });
  });
})();
