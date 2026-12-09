// Боковое меню: раскрывающиеся списки, текущий раздел с оранжевым квадратом. Почта копируется по клику.
(function () {
  const sidebar = document.querySelector('.sidebar');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Строка «Кейсы» и «Контакты» раскрывает и сворачивает список. «Кейсы» на главной при каждом клике ещё и ведёт к кейсам.
  // Как у Мартина: стрелка схлопывается в точку и вырастает в другую сторону (точка → 3 пикселя → 5),
  // список при открытии вырастает по высоте и проявляется, при закрытии гаснет и схлопывается.
  const PX = (pts) => pts.map(([x, y]) => 'M' + x + ' ' + y + 'h2v2h-2z').join('');
  const CHEV = {
    up: [PX([[7, 7]]), PX([[5, 8], [7, 6], [9, 8]]), PX([[3, 9], [5, 7], [7, 5], [9, 7], [11, 9]])],
    down: [PX([[7, 7]]), PX([[5, 6], [7, 8], [9, 6]]), PX([[3, 5], [5, 7], [7, 9], [9, 7], [11, 5]])],
  };
  function drawChev(svg, dir, animate) {
    const path = svg.querySelector('path');
    clearTimeout(svg._t1); clearTimeout(svg._t2);
    if (!animate || reduce) { path.setAttribute('d', CHEV[dir][2]); return; }
    path.setAttribute('d', CHEV[dir][0]);
    svg._t1 = setTimeout(() => path.setAttribute('d', CHEV[dir][1]), 40);
    svg._t2 = setTimeout(() => path.setAttribute('d', CHEV[dir][2]), 90);
  }
  document.querySelectorAll('.nav-fold').forEach((fold) => {
    const btn = fold.querySelector('[aria-expanded]');
    const list = fold.querySelector('.nav-sub');
    const chev = btn.querySelector('.chev');
    drawChev(chev, fold.classList.contains('is-closed') ? 'down' : 'up', false);
    btn.addEventListener('click', () => {
      const closing = !fold.classList.contains('is-closed');
      btn.setAttribute('aria-expanded', String(!closing));
      drawChev(chev, closing ? 'down' : 'up', true);
      if (list._anim) list._anim.cancel();
      if (reduce) { fold.classList.toggle('is-closed', closing); return; }
      if (closing) {
        const h = list.offsetHeight;
        list.style.overflow = 'hidden';
        list._anim = list.animate([{ height: h + 'px', opacity: 1 }, { height: '0px', opacity: 0 }],
          { duration: 220, easing: 'ease-in' });
        list._anim.onfinish = () => { fold.classList.add('is-closed'); list.style.overflow = ''; list._anim = null; };
      } else {
        fold.classList.remove('is-closed');
        const h = list.offsetHeight;
        list.style.overflow = 'hidden';
        list._anim = list.animate([{ height: '0px', opacity: 0 }, { height: h + 'px', opacity: 1 }],
          { duration: 220, easing: 'ease-out' });
        list._anim.onfinish = () => { list.style.overflow = ''; list._anim = null; };
      }
    });
  });

  // ---------- Квадрат текущего раздела ----------
  // Квадрат 8×8 из 16 пикселей 2×2: на новом пункте собирается по пикселям в случайном порядке,
  // на старом через мгновение так же рассыпается.
  if (sidebar) {
    sidebar.classList.add('js-marks');
    const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    function markOf(item) {
      let m = item.querySelector(':scope > .mark');
      if (!m) {
        m = document.createElement('span');
        m.className = 'mark';
        m.setAttribute('aria-hidden', 'true');
        for (let k = 0; k < 16; k++) {
          const i = document.createElement('i');
          i.style.left = (k % 4) * 2 + 'px';
          i.style.top = Math.floor(k / 4) * 2 + 'px';
          m.appendChild(i);
        }
        item.appendChild(m);
      }
      return m;
    }
    function run(cells, on, total, delay) {
      if (reduce) { cells.forEach((c) => c.classList.toggle('on', on)); return; }
      const step = total / cells.length;
      shuffle(cells.slice()).forEach((c, k) => {
        clearTimeout(c._t);
        c._t = setTimeout(() => c.classList.toggle('on', on), delay + k * step);
      });
    }
    let active = sidebar.querySelector('.nav-item[aria-current="page"]');
    if (active) run(Array.from(markOf(active).children), true, 0, 0);
    function setActive(item) {
      if (!item || item === active) return;
      const old = active;
      if (old) old.removeAttribute('aria-current');
      item.setAttribute('aria-current', 'page');
      active = item;
      run(Array.from(markOf(item).children), true, 320, 0);
      if (old) run(Array.from(markOf(old).children), false, 420, 140);
    }

    // На главной: квадрат у раздела, к которому перешли или до которого докрутили
    const onHome = !!document.getElementById('cases');
    if (onHome) {
      const items = Array.from(sidebar.querySelectorAll('[data-section]'));
      const byId = (id) => items.find((i) => i.dataset.section === id);
      items.forEach((i) => i.addEventListener('click', (e) => {
        // «Кейсы» — кнопка-строка: каждый клик и раскрывает/сворачивает список, и ведёт к блоку кейсов
        if (i.tagName === 'BUTTON') {
          const target = document.getElementById(i.dataset.section);
          if (target) target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
          history.replaceState(null, '', '#' + i.dataset.section);
        }
        if (i.dataset.section === 'top') { e.preventDefault(); window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); history.replaceState(null, '', './'); }
        setActive(i);
        lock = Date.now() + 1500; // пока страница плавно доезжает, квадрат не перескакивает по пути
      }));
      let lock = 0;
      const sections = ['cases', 'concepts', 'experience'].map((id) => document.getElementById(id)).filter(Boolean);
      function spy() {
        if (Date.now() < lock) return;
        const line = window.innerHeight * 0.4;
        let id = 'top';
        sections.forEach((sec) => { if (sec.getBoundingClientRect().top < line) id = sec.id; });
        if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) id = sections.length ? sections[sections.length - 1].id : id;
        setActive(byId(id));
      }
      window.addEventListener('scroll', () => window.requestAnimationFrame(spy), { passive: true });
      window.addEventListener('scrollend', () => { lock = 0; });
      if (location.hash) setTimeout(spy, 50);
    }
  }

  // Звук внизу меню: включить / выключить. По умолчанию включён (решение Максата 01.12), выбор запоминается.
  // Браузер всё равно молчит до первого клика или касания на странице — это его правило, обойти нельзя.
  // Звуки — assets/js/sound.js (window.sfx); он слушает событие soundchange и читает html[data-sound].
  const root = document.documentElement;
  let soundOn = true;
  try { soundOn = localStorage.getItem('sound') !== 'off'; } catch (e) {}
  root.dataset.sound = soundOn ? 'on' : 'off';
  document.querySelectorAll('.js-sound').forEach((btn) => {
    btn.setAttribute('aria-pressed', String(soundOn));
    btn.addEventListener('click', () => {
      soundOn = !soundOn;
      root.dataset.sound = soundOn ? 'on' : 'off';
      document.querySelectorAll('.js-sound').forEach((b) => b.setAttribute('aria-pressed', String(soundOn)));
      try { localStorage.setItem('sound', soundOn ? 'on' : 'off'); } catch (e) {}
      document.dispatchEvent(new CustomEvent('soundchange', { detail: soundOn }));
    });
  });

  // Кнопка внизу меню: день ↔ ночь. Выбор запоминается, без него тема идёт по времени устройства.
  document.querySelectorAll('.js-theme').forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
      root.dataset.theme = next;
      try { localStorage.setItem('theme', next); } catch (e) {}
      document.dispatchEvent(new CustomEvent('themechange', { detail: next }));
    });
  });

  document.querySelectorAll('.js-copy').forEach((btn) => {
    // На 1,6 с адрес меняется на «Скопировано», значок — на галочку, как у почты в меню.
    // Слово короче адреса, поэтому строки не переносятся и текст ниже не прыгает.
    const hint = btn.querySelector('.copy-hint');
    let timer;
    btn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(btn.dataset.copy);
        if (hint) hint.textContent = 'Скопировано';
        btn.classList.add('is-copied');
        clearTimeout(timer);
        timer = setTimeout(() => btn.classList.remove('is-copied'), 1600);
      } catch (e) {
        window.location.href = 'mailto:' + btn.dataset.copy;
      }
    });
  });
})();

// Почта в меню: нажатие копирует адрес, значок на пару секунд становится галочкой.
// Без буфера обмена — обычная ссылка mailto.
(() => {
  document.querySelectorAll('.js-copy-label').forEach((a) => {
    let timer;
    a.addEventListener('click', async (e) => {
      if (!navigator.clipboard) return;
      e.preventDefault();
      try {
        await navigator.clipboard.writeText(a.dataset.copy);
        a.classList.add('is-copied');
        clearTimeout(timer);
        timer = setTimeout(() => a.classList.remove('is-copied'), 1800);
      } catch (err) { window.location.href = a.href; }
    });
  });
})();

// Видео концептов играют, только пока видны на экране. При «уменьшить движение» остаётся постер.
(() => {
  const vids = document.querySelectorAll('video.js-autoplay');
  if (!vids.length || window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
  const io = new IntersectionObserver((entries) => {
    entries.forEach(({ target: v, isIntersecting }) => {
      if (isIntersecting) { if (v.preload === 'none') v.preload = 'auto'; v.play().catch(() => {}); }
      else v.pause();
    });
  }, { rootMargin: '200px 0px' });
  vids.forEach((v) => io.observe(v));
})();

// Видео-обложки кейсов: грузим и играем только то, что видно в текущей теме и на экране.
// Видимость считаем по положению на экране при каждой проверке: так видео стартует и в фоновой вкладке, и после «Назад».
(() => {
  const vids = [...document.querySelectorAll('video.case-video')];
  if (!vids.length) return;
  vids.forEach((v) => v.addEventListener('playing', () => v.classList.add('is-ready'), { once: true }));
  const still = window.matchMedia('(prefers-reduced-motion: reduce)');
  const near = (v) => {
    if (v.offsetParent === null) return false;
    const r = v.getBoundingClientRect(), h = window.innerHeight || document.documentElement.clientHeight;
    return r.bottom > -200 && r.top < h + 200;
  };
  const sync = () => vids.forEach((v) => {
    if (!document.hidden && !still.matches && near(v)) {
      if (!v.getAttribute('src')) { v.src = v.dataset.src; v.load(); }
      if (v.paused) { const p = v.play(); if (p) p.catch(() => {}); }
    } else if (!v.paused) v.pause();
  });
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(sync, { rootMargin: '200px 0px' });
    vids.forEach((v) => io.observe(v));
  }
  let raf = 0;
  window.addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; sync(); }); }, { passive: true });
  ['resize', 'load', 'pageshow', 'focus'].forEach((e) => window.addEventListener(e, sync));
  document.addEventListener('visibilitychange', sync);
  new MutationObserver(sync).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  sync();
})();

// Мобилка: меню в липкой строке. «Меню» открывает его на весь экран, переход по ссылке, Esc
// или переход на широкий экран — закрывают.
(() => {
  const btn = document.querySelector('.menu-btn');
  const bar = document.querySelector('.sidebar');
  if (!btn || !bar) return;
  const wide = window.matchMedia('(min-width: 1024px)');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const label = btn.querySelector('.menu-btn__label');
  const veil = document.createElement('div');
  veil.className = 'menu-veil';
  bar.after(veil);
  // Иконка — один svg, кадры меняются как у стрелок разделов: сетка 4×3 сжимается
  // в точку и вырастает в крестик (и обратно). Пиксели 2×2, как у крестика.
  const PX = (pts) => pts.map(([x, y]) => 'M' + x + ' ' + y + 'h2v2h-2z').join('');
  const F = {
    grid: PX([1, 5, 9, 13].flatMap((x) => [[x, 2], [x, 7], [x, 12]])),
    gridMid: PX([[5, 5], [9, 5], [5, 9], [9, 9]]),
    dot: PX([[7, 7]]),
    xMid: PX([[5, 5], [9, 5], [7, 7], [5, 9], [9, 9]]),
    x9: PX([[3, 3], [5, 5], [7, 7], [9, 9], [11, 11], [11, 3], [9, 5], [5, 9], [3, 11]]),
    x: PX([[1, 1], [3, 3], [5, 5], [7, 7], [9, 9], [11, 11], [13, 13], [13, 1], [11, 3], [9, 5], [5, 9], [3, 11], [1, 13]]),
  };
  const ico = btn.querySelector('.menu-btn__ico--open');
  const icoPath = ico.querySelector('path');
  btn.classList.add('js-ico');
  let timers = [];
  function drawIco(open, animate) {
    timers.forEach(clearTimeout); timers = [];
    const seq = open ? ['gridMid', 'dot', 'xMid', 'x9', 'x'] : ['x9', 'xMid', 'dot', 'gridMid', 'grid'];
    if (!animate) { icoPath.setAttribute('d', F[seq[seq.length - 1]]); return; }
    seq.forEach((k, i) => timers.push(setTimeout(() => icoPath.setAttribute('d', F[k]), i * 35)));
  }
  let anim = null, labelAnim = null;
  function set(open) {
    if (bar.classList.contains('is-open') === open && !anim) return;
    const animate = !reduce.matches && !wide.matches;
    btn.setAttribute('aria-expanded', String(open));
    drawIco(open, animate);
    // Подпись гаснет, меняется и проявляется
    if (labelAnim) labelAnim.cancel();
    if (animate) {
      labelAnim = label.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 90, easing: 'ease-in' });
      labelAnim.onfinish = () => {
        label.textContent = open ? 'Закрыть' : 'Меню';
        labelAnim = label.animate([{ opacity: 0, transform: 'translateY(3px)' }, { opacity: 1, transform: 'none' }], { duration: 140, easing: 'ease-out' });
      };
    } else label.textContent = open ? 'Закрыть' : 'Меню';
    // Панель: под строкой проявляется фон (отдельный слой, анимируется только прозрачность),
    // пункты меню по очереди проявляются со сдвигом сверху — как список раздела. Закрытие — обратно.
    // Только opacity и transform: их браузер считает на видеокарте, поэтому без рывков на телефоне.
    if (anim) { anim.finish(); }
    document.documentElement.style.setProperty('--bar-h', Math.round(bar.querySelector('.sidebar__top').getBoundingClientRect().bottom + 8) + 'px');
    const items = [...bar.querySelectorAll('.sidebar__menu > *, .sidebar__tools')];
    if (open) {
      bar.classList.add('is-open');
      veil.classList.add('is-on');
      document.documentElement.classList.add('is-menu');
      if (!animate) return;
      anim = veil.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: 'ease-out' });
      items.forEach((el, i) => el.animate(
        [{ opacity: 0, transform: 'translateY(-8px)' }, { opacity: 1, transform: 'none' }],
        { duration: 240, delay: 40 + i * 25, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'backwards' }));
      anim.onfinish = () => { anim = null; };
    } else {
      const done = () => {
        bar.classList.remove('is-open'); veil.classList.remove('is-on');
        document.documentElement.classList.remove('is-menu');
        fades.forEach((f) => f.cancel()); anim = null;
      };
      let fades = [];
      if (!animate) { done(); return; }
      fades = items.map((el) => el.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-6px)' }],
        { duration: 150, easing: 'ease-in', fill: 'forwards' }));
      fades.push(veil.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, delay: 60, easing: 'ease-in', fill: 'forwards' }));
      anim = fades[fades.length - 1];
      anim.onfinish = done;
    }
  }
  drawIco(false, false);
  btn.addEventListener('click', () => set(!bar.classList.contains('is-open')));
  bar.addEventListener('click', (e) => {
    // Почта в меню копирует адрес и остаётся на месте — меню при этом не закрываем
    const a = e.target.closest('a[href]:not(.js-copy-label)');
    if (!a || !bar.classList.contains('is-open')) return;
    // Раздел на этой же странице: сначала закрываем меню, потом едем к разделу.
    // Открытое меню выпадает из потока страницы, и если ехать сразу, после закрытия
    // всё сдвигается на высоту строки и заголовок раздела уходит под неё.
    const url = new URL(a.href, location.href);
    const target = url.pathname === location.pathname && url.hash && document.getElementById(url.hash.slice(1));
    if (target) {
      e.preventDefault();
      set(false);
      const go = () => {
        target.scrollIntoView({ behavior: reduce.matches ? 'auto' : 'smooth' });
        history.replaceState(null, '', url.hash);
      };
      if (anim) anim.addEventListener('finish', go, { once: true }); else go();
      return;
    }
    set(false);
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && bar.classList.contains('is-open')) { set(false); btn.focus(); } });
  wide.addEventListener('change', (e) => { if (e.matches) set(false); });
})();

// Оглавление кейса: подсвечивает раздел, который сейчас наверху экрана; по нажатию — плавно к разделу.
(() => {
  const toc = document.querySelector('.case-toc');
  if (!toc) return;
  const links = [...toc.querySelectorAll('a[href^="#"]')];
  const secs = links.map((a) => document.getElementById(a.hash.slice(1))).filter(Boolean);
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let lock = 0;
  // Квадрат — как в меню слева: на новом пункте собирается из 16 пикселей 2×2 в случайном порядке,
  // на старом через мгновение так же рассыпается.
  const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const marks = links.map((a) => {
    const m = document.createElement('span');
    m.className = 'mark'; m.setAttribute('aria-hidden', 'true');
    for (let k = 0; k < 16; k++) {
      const i = document.createElement('i');
      i.style.left = (k % 4) * 2 + 'px'; i.style.top = Math.floor(k / 4) * 2 + 'px';
      m.appendChild(i);
    }
    a.appendChild(m);
    return [...m.children];
  });
  function run(cells, on, total, delay) {
    if (reduce || !total) { cells.forEach((c) => { clearTimeout(c._t); c.classList.toggle('on', on); }); return; }
    const step = total / cells.length;
    shuffle(cells.slice()).forEach((c, k) => {
      clearTimeout(c._t);
      c._t = setTimeout(() => c.classList.toggle('on', on), delay + k * step);
    });
  }
  let cur = -1;
  const set = (i, instant) => {
    if (i === cur) return;
    const old = cur; cur = i;
    links.forEach((a, k) => { if (k === i) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current'); });
    run(marks[i], true, instant ? 0 : 320, 0);
    if (old >= 0) run(marks[old], false, 420, 140);
  };
  function spy() {
    if (Date.now() < lock) return;
    const line = window.innerHeight * 0.3;
    let cur = 0;
    secs.forEach((s, k) => { if (s.getBoundingClientRect().top <= line) cur = k; });
    // Долистали до низа — последний раздел, даже если он короткий
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) cur = secs.length - 1;
    set(cur);
  }
  links.forEach((a, k) => a.addEventListener('click', (e) => {
    e.preventDefault();
    // «Введение» — в самое начало страницы, остальные разделы — к своему заголовку
    if (k === 0) { window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); history.replaceState(null, '', location.pathname); }
    else { secs[k].scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }); history.replaceState(null, '', a.hash); }
    set(k); lock = Date.now() + 900;
  }));
  window.addEventListener('scroll', spy, { passive: true });
  window.addEventListener('resize', spy);
  // Первый раз — без анимации, квадрат сразу на месте
  const first = () => { const before = cur; spy(); if (before === -1 && cur >= 0) run(marks[cur], true, 0, 0); };
  first();
})();
