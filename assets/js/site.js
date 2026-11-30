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

  // Звук внизу меню: включить / выключить. По умолчанию выключен, выбор запоминается.
  // Самих звуков пока нет — другие скрипты слушают событие soundchange и читают html[data-sound].
  const root = document.documentElement;
  let soundOn = false;
  try { soundOn = localStorage.getItem('sound') === 'on'; } catch (e) {}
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
    const hint = btn.parentElement.querySelector('.copy-hint');
    let timer;
    btn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(btn.dataset.copy);
        if (hint) {
          hint.textContent = 'Скопировано';
          hint.classList.add('is-on');
          clearTimeout(timer);
          timer = setTimeout(() => hint.classList.remove('is-on'), 1600);
        }
      } catch (e) {
        window.location.href = 'mailto:' + btn.dataset.copy;
      }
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

// Картинки в кейсе увеличиваются по клику: тёмная подложка, картинка во всю ширину, длинные листаются.
// Закрыть — клик, Esc или кнопка; фокус возвращается на картинку.
(() => {
  const imgs = document.querySelectorAll('.case .case-img');
  if (!imgs.length) return;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const box = document.createElement('div');
  box.className = 'zoom';
  box.hidden = true;
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-modal', 'true');
  box.setAttribute('aria-label', 'Увеличенная картинка');
  box.innerHTML = '<button class="zoom__close" type="button" aria-label="Закрыть"><svg viewBox="0 0 16 16" aria-hidden="true" fill="currentColor" shape-rendering="crispEdges"><path d="M1 1h2v2H1zM3 3h2v2H3zM5 5h2v2H5zM7 7h2v2H7zM9 9h2v2H9zM11 11h2v2h-2zM13 13h2v2h-2zM13 1h2v2h-2zM11 3h2v2h-2zM9 5h2v2H9zM5 9h2v2H5zM3 11h2v2H3zM1 13h2v2H1z"/></svg></button><img class="zoom__img" alt="">';
  document.body.appendChild(box);
  const big = box.querySelector('.zoom__img');
  let opener = null;
  function open(img) {
    opener = img;
    big.src = img.currentSrc || img.src;
    big.alt = img.alt;
    box.hidden = false;
    box.scrollTop = 0;
    document.documentElement.classList.add('is-zoomed');
    requestAnimationFrame(() => box.classList.add('is-open'));
    box.querySelector('.zoom__close').focus({ preventScroll: true });
  }
  function close() {
    if (box.hidden) return;
    box.classList.remove('is-open');
    document.documentElement.classList.remove('is-zoomed');
    setTimeout(() => { box.hidden = true; big.removeAttribute('src'); }, reduce ? 0 : 180);
    if (opener) opener.focus({ preventScroll: true });
  }
  imgs.forEach((img) => {
    img.tabIndex = 0;
    img.setAttribute('role', 'button');
    img.setAttribute('aria-label', 'Увеличить: ' + img.alt);
    img.addEventListener('click', () => open(img));
    img.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(img); } });
  });
  box.addEventListener('click', close);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
})();

// Мобилка: меню в липкой строке. «Меню» открывает его на весь экран, переход по ссылке, Esc
// или переход на широкий экран — закрывают.
(() => {
  const btn = document.querySelector('.menu-btn');
  const bar = document.querySelector('.sidebar');
  if (!btn || !bar) return;
  const wide = window.matchMedia('(min-width: 1024px)');
  function set(open) {
    bar.classList.toggle('is-open', open);
    btn.setAttribute('aria-expanded', String(open));
    btn.querySelector('.menu-btn__label').textContent = open ? 'Закрыть' : 'Меню';
    document.documentElement.classList.toggle('is-menu', open);
  }
  btn.addEventListener('click', () => set(!bar.classList.contains('is-open')));
  bar.addEventListener('click', (e) => {
    const a = e.target.closest('a[href]');
    if (a && bar.classList.contains('is-open')) set(false);
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && bar.classList.contains('is-open')) { set(false); btn.focus(); } });
  wide.addEventListener('change', (e) => { if (e.matches) set(false); });
})();
