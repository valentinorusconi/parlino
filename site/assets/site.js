// Parlino marketing page. No dependencies, no requests beyond this site's own files.
(() => {
  'use strict';
  const root = document.documentElement;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const APP = 'https://app.parlino.valentinorusconi.com/';
  const SITE = 'https://parlino.valentinorusconi.com/';

  const dataEl = $('#course-data');
  const DATA = dataEl ? JSON.parse(dataEl.textContent) : null;

  const TEXT = {
    de: {
      title: 'Parlino – Sprachen lernen mit Pino dem Fuchs',
      description: 'Gratis und Open Source: fünf Anfängerkurse für Italienisch, Deutsch, Englisch und Spanisch, mit kurzen Lektionen, echten Gesprächen und Audio. Ohne Konto, auch offline.',
      ask: (p) => ['Was heisst «', p, '»?'],
      tell: (p, a) => ['«', p, '» heisst «' + a + '»'],
    },
    en: {
      title: 'Parlino – learn languages with Pino the fox',
      description: 'Free and open source: five beginner courses in Italian, German, English and Spanish, with short lessons, real conversations and audio. No account needed, works offline.',
      ask: (p) => ['What does “', p, '” mean?'],
      tell: (p, a) => ['“', p, '” means “' + a + '”'],
    },
  };

  const pageLang = () => (root.lang.startsWith('de') ? 'de' : 'en');
  let course = null;          // the course shown in the live exercise and the line-up
  let pickedByHand = false;   // once a visitor picks a course, a language switch keeps it

  /* ---------- language ---------- */
  function applyLang(lang, { remember = false } = {}) {
    root.lang = lang === 'de' ? 'de-CH' : 'en';
    document.title = TEXT[lang].title;
    const desc = $('meta[name="description"]');
    if (desc) desc.setAttribute('content', TEXT[lang].description);
    const canon = $('link[rel="canonical"]');
    if (canon) canon.setAttribute('href', `${SITE}?lang=${lang}`);
    $$('[data-set-lang]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.setLang === lang)));
    $$('[data-alt-de]').forEach((el) => el.setAttribute('alt', el.dataset[lang === 'de' ? 'altDe' : 'altEn']));
    $$('[data-label-de]').forEach((el) => el.setAttribute('aria-label', el.dataset[lang === 'de' ? 'labelDe' : 'labelEn']));
    if (remember) {
      try { localStorage.setItem('parlino-lang', lang); } catch {}
      try {
        const url = new URL(location.href);
        url.searchParams.set('lang', lang);
        history.replaceState(null, '', url);
      } catch {}
    }
    if (DATA && !pickedByHand) selectCourse(DATA.defaults[lang], { quiet: true });
    else if (DATA) renderHeading();
    fitAll();
    syncClips();
  }
  $$('[data-set-lang]').forEach((b) => b.addEventListener('click', () => applyLang(b.dataset.setLang, { remember: true })));

  /* ---------- display lines fitted to the width by measurement ---------- */
  const fitters = [
    { el: $('.hero-title'), max: 240, ratio: 1 },
    { el: $('.reacts-title'), max: 230, ratio: 1 },
    { el: $('.cta-word'), max: 520, ratio: 1, shares: '--mega' },   // the price figure takes the same size
    { el: $('.foot-mark'), max: 640, ratio: 1.05 },
  ].filter((f) => f.el);
  function fitAll() {
    for (const { el, max, ratio, shares } of fitters) {
      const lines = $$('.fit', el).filter((l) => l.getClientRects().length);
      if (!lines.length) continue;
      el.style.setProperty('--fit-size', '100px');
      const cs = getComputedStyle(el);
      const avail = el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      const widest = Math.max(...lines.map((l) => l.getBoundingClientRect().width));
      if (!widest || !avail) continue;
      const size = `${Math.min(max, (100 * avail * ratio) / widest).toFixed(2)}px`;
      el.style.setProperty('--fit-size', size);
      if (shares) root.style.setProperty(shares, size);
    }
  }
  let lastWidth = innerWidth;
  addEventListener('resize', () => { if (innerWidth !== lastWidth) { lastWidth = innerWidth; fitAll(); } });
  if (document.fonts) document.fonts.ready.then(fitAll);

  /* ---------- the live exercise ---------- */
  const section = $('#try');
  const lesson = $('.lesson');
  const audio = lesson && $('.voice', lesson);
  let choice = -1;
  let checked = false;

  function wrapPhrase(parts, phrase, lang) {
    const frag = document.createDocumentFragment();
    parts.forEach((part) => {
      if (part === phrase) {
        const s = document.createElement('span');
        s.lang = lang;
        s.textContent = phrase;
        frag.append(s);
      } else frag.append(part);
    });
    return frag;
  }
  function renderHeading() {
    if (!course || !section) return;
    const c = DATA.courses[course];
    for (const lang of ['de', 'en']) {
      const h = $(`.try-h-${lang}`, section);
      const parts = checked ? TEXT[lang].tell(c.phrase, c.answer) : TEXT[lang].ask(c.phrase);
      h.replaceChildren(wrapPhrase(parts, c.phrase, c.to));
    }
  }
  function renderLesson() {
    const c = DATA.courses[course];
    const ui = DATA.ui[c.ui];
    lesson.dataset.course = course;
    lesson.lang = c.ui;
    $('.js-lesson', lesson).textContent = c.lesson;
    $('.js-task', lesson).textContent = ui.task;
    const phrase = $('.js-phrase', lesson);
    phrase.textContent = c.phrase;
    phrase.lang = c.to;
    $('.js-listen', lesson).textContent = ui.listen;
    $('.slow', lesson).setAttribute('aria-label', ui.slow);
    $('.js-hint', lesson).textContent = ui.hint;
    $('.js-check', lesson).textContent = ui.check;
    $('.hint-text', lesson).textContent = c.tip;
    $('.choices', lesson).setAttribute('aria-label', ui.answers);
    $$('.choice', lesson).forEach((b, i) => { b.textContent = c.options[i]; });
    $('.fb-next', lesson).textContent = ui.next;
    $('.fb-again', lesson).textContent = ui.again;
    if (audio) { audio.removeAttribute('src'); audio.load(); }
    reset();
  }
  function reset() {
    choice = -1;
    checked = false;
    section.dataset.state = 'idle';
    lesson.classList.remove('is-checked', 'is-right', 'is-wrong');
    $$('.choice', lesson).forEach((b, i) => {
      b.disabled = false;
      b.classList.remove('is-right', 'is-wrong');
      b.setAttribute('aria-checked', 'false');
      b.tabIndex = i === 0 ? 0 : -1;
    });
    $('.check', lesson).disabled = true;
    $('.meter i', lesson).style.width = '16.7%';
    $('.hearts b', lesson).textContent = '5';
    const hint = $('.hint', lesson);
    hint.setAttribute('aria-expanded', 'false');
    $('.hint-text', lesson).hidden = true;
    $('.feedback-in', lesson).querySelectorAll('.fb-title, .fb-answer, .fb-why').forEach((p) => { p.textContent = ''; });
    renderHeading();
  }
  function select(i, focus = true) {
    if (checked) return;
    choice = i;
    $$('.choice', lesson).forEach((b, k) => {
      b.setAttribute('aria-checked', String(k === i));
      b.tabIndex = k === i ? 0 : -1;
    });
    $('.check', lesson).disabled = false;
    if (focus) $$('.choice', lesson)[i].focus();
  }
  function check() {
    if (checked || choice < 0) return;
    const c = DATA.courses[course];
    const ui = DATA.ui[c.ui];
    const buttons = $$('.choice', lesson);
    const right = c.options[choice] === c.answer;
    checked = true;
    buttons.forEach((b, k) => {
      b.disabled = true;
      if (c.options[k] === c.answer) b.classList.add('is-right');
      else if (k === choice) b.classList.add('is-wrong');
    });
    lesson.classList.add('is-checked', right ? 'is-right' : 'is-wrong');
    section.dataset.state = right ? 'right' : 'wrong';
    $('.check', lesson).disabled = true;
    $('.meter i', lesson).style.width = right ? '33.4%' : '16.7%';
    if (!right) $('.hearts b', lesson).textContent = '4';
    $('.hint-text', lesson).hidden = true;
    $('.fb-title', lesson).textContent = right ? ui.right : ui.solution;
    $('.fb-answer', lesson).textContent = c.answer;
    $('.fb-why', lesson).textContent = c.tip;
    renderHeading();
    setTimeout(() => $('.fb-next', lesson).focus({ preventScroll: true }), 60);
  }
  function play(slow) {
    if (!audio) return;
    if (!audio.getAttribute('src')) audio.src = `assets/audio/${course}.mp3`;
    audio.playbackRate = slow ? 0.7 : 1;
    try { audio.preservesPitch = true; } catch {}
    audio.currentTime = 0;
    const bubble = $('.bubble', lesson);
    bubble.classList.add('is-playing');
    audio.play().catch(() => bubble.classList.remove('is-playing'));
  }
  if (lesson && DATA) {
    audio.addEventListener('ended', () => $('.bubble', lesson).classList.remove('is-playing'));
    audio.addEventListener('pause', () => $('.bubble', lesson).classList.remove('is-playing'));
    $('.bubble', lesson).addEventListener('click', () => play(false));
    $('.slow', lesson).addEventListener('click', () => play(true));
    $$('.choice', lesson).forEach((b, i) => b.addEventListener('click', () => select(i, false)));
    $('.check', lesson).addEventListener('click', check);
    $('.fb-again', lesson).addEventListener('click', () => { reset(); $$('.choice', lesson)[0].focus(); });
    $('.hint', lesson).addEventListener('click', (e) => {
      const open = e.currentTarget.getAttribute('aria-expanded') !== 'true';
      e.currentTarget.setAttribute('aria-expanded', String(open));
      $('.hint-text', lesson).hidden = !open;
    });
    // Like the app: number keys choose, Enter checks; arrows move between the answers.
    lesson.addEventListener('keydown', (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      const buttons = $$('.choice', lesson);
      if (/^[1-3]$/.test(e.key) && !checked) { e.preventDefault(); select(Number(e.key) - 1); return; }
      const inGroup = e.target.classList.contains('choice');
      if (inGroup && ['ArrowDown', 'ArrowRight', 'ArrowUp', 'ArrowLeft'].includes(e.key) && !checked) {
        e.preventDefault();
        const step = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : -1;
        const from = choice < 0 ? buttons.indexOf(e.target) : choice;
        select((from + step + buttons.length) % buttons.length);
        return;
      }
      if (e.key === 'Enter' && inGroup && !checked) {
        e.preventDefault();
        if (choice !== buttons.indexOf(e.target)) select(buttons.indexOf(e.target));
        else check();
      }
    });
  }

  /* ---------- one course choice for the exercise and the line-up ---------- */
  function selectCourse(id, { quiet = false, focusTab = false } = {}) {
    if (!DATA || !DATA.courses[id]) return;
    course = id;
    $$('.course-pick [data-course]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.course === id)));
    $$('.course-tabs [role="tab"]').forEach((t) => {
      const on = t.dataset.course === id;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      if (on && focusTab) t.focus();
    });
    $$('.lineup').forEach((l) => { l.toggleAttribute('data-on', l.dataset.course === id); });
    if (lesson) renderLesson();
    if (!quiet) pickedByHand = true;
  }
  $$('.course-pick [data-course]').forEach((b) => b.addEventListener('click', () => selectCourse(b.dataset.course)));
  const tabs = $$('.course-tabs [role="tab"]');
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => selectCourse(t.dataset.course));
    t.addEventListener('keydown', (e) => {
      const keys = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
      if (e.key in keys) { e.preventDefault(); selectCourse(tabs[(i + keys[e.key] + tabs.length) % tabs.length].dataset.course, { focusTab: true }); }
      else if (e.key === 'Home') { e.preventDefault(); selectCourse(tabs[0].dataset.course, { focusTab: true }); }
      else if (e.key === 'End') { e.preventDefault(); selectCourse(tabs[tabs.length - 1].dataset.course, { focusTab: true }); }
    });
  });

  /* ---------- the one moving picture: the real lesson, only while in view ---------- */
  const clipBox = $('.band-phone');
  let clipInView = false;
  function syncClips() {
    $$('video.clip').forEach((v) => {
      const shown = v.getClientRects().length > 0;
      if (shown && clipInView && !calm.matches) { v.play().catch(() => {}); }
      else if (!v.paused) v.pause();
    });
  }
  if (clipBox && 'IntersectionObserver' in window) {
    new IntersectionObserver((entries) => {
      for (const e of entries) clipInView = e.isIntersecting;
      syncClips();
    }, { threshold: 0.2 }).observe(clipBox);
  }
  calm.addEventListener('change', syncClips);
  document.addEventListener('visibilitychange', () => { if (document.hidden) $$('video.clip').forEach((v) => v.pause()); else syncClips(); });

  /* ---------- entrances ----------
     Content is visible by default. A part only takes its hidden state while it is still below the
     screen, about one screen before it arrives; when it enters, the parts arriving together rise in
     reading order, 70ms apart. Anything already on screen (a jump to an anchor, a reload half-way
     down) is simply shown. */
  if ('IntersectionObserver' in window && !calm.matches) {
    const byOrder = (a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1);
    let near = null;
    const enter = new IntersectionObserver((entries) => {
      entries.filter((e) => e.isIntersecting).map((e) => e.target).sort(byOrder).forEach((el, i) => {
        el.style.setProperty('--d', `${Math.min(i, 8) * 70}ms`);
        el.classList.remove('is-pre');
        el.classList.add('is-in');
        enter.unobserve(el);
        near.unobserve(el);
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0 });
    near = new IntersectionObserver((entries) => {
      for (const e of entries) {
        const el = e.target;
        if (el.classList.contains('is-in')) { near.unobserve(el); continue; }
        if (e.isIntersecting) {
          if (e.boundingClientRect.top > innerHeight * 0.94) { el.classList.add('is-pre'); enter.observe(el); }
          else { el.classList.add('is-in'); near.unobserve(el); }            // already on screen: just show it
        } else if (el.classList.contains('is-pre')) {
          el.classList.remove('is-pre'); enter.unobserve(el);                // left without arriving: show it again
        }
      }
    }, { rootMargin: '0px 0px 100% 0px', threshold: 0 });
    $$('[data-reveal]').forEach((el) => near.observe(el));
  }

  /* ---------- start ---------- */
  applyLang(pageLang());
  addEventListener('load', fitAll);
})();
