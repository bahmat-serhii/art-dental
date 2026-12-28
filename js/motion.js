// Поява блоків, лічильники та паралакс. Працює лише з класом .motion на <html>:
// без нього (зменшений рух) увесь контент видно одразу.
(() => {
  const root = document.documentElement;
  window.motionReady = true;
  if (!root.classList.contains('motion')) return;

  const style = getComputedStyle(root);
  const ms = (name) => parseFloat(style.getPropertyValue(name)) * (style.getPropertyValue(name).includes('ms') ? 1 : 1000);
  const stagger = ms('--stagger');
  const base = ms('--dur-base');
  const slow = ms('--dur-slow');
  const desktop = window.matchMedia('(min-width: 1100px)');

  const pending = new Set(document.querySelectorAll('[data-reveal]'));
  const counters = new Set(document.querySelectorAll('[data-count]'));
  let parallax = [...document.querySelectorAll('[data-parallax]')];

  /* ---------- Заголовки по рядках ---------- */

  // Кожне слово — окремий span, затримка залежить від рядка, на який слово потрапило.
  // Переноси лишаються природними; після анімації повертаємо початкову розмітку.
  function splitLines(element, delay) {
    const nodes = [...element.childNodes];
    element.textContent = '';
    nodes.forEach((node) => {
      if (node.nodeType !== Node.TEXT_NODE) {
        element.append(node);
        return;
      }
      node.textContent.split(/(\s+)/).forEach((part) => {
        if (!part.trim()) {
          element.append(part);
          return;
        }
        const word = document.createElement('span');
        word.className = 'line-word';
        word.textContent = part;
        element.append(word);
      });
    });

    let line = -1;
    let top = -Infinity;
    element.querySelectorAll('.line-word').forEach((word) => {
      if (word.offsetTop > top + 4) {
        line += 1;
        top = word.offsetTop;
      }
      word.style.setProperty('--delay', `${delay + line * stagger}ms`);
    });
    return line;
  }

  function show(element, delay) {
    pending.delete(element);
    const lines = element.dataset.reveal === 'lines';
    const original = lines ? element.innerHTML : '';
    let extra = 0;

    element.style.setProperty('--delay', `${delay}ms`);
    if (lines) extra = splitLines(element, delay) * stagger;
    element.getBoundingClientRect(); // зафіксувати початковий стан перед переходом
    element.classList.add('is-in');

    setTimeout(() => {
      if (lines) element.innerHTML = original;
      element.removeAttribute('data-reveal');
      element.classList.remove('is-in');
      element.style.removeProperty('--delay');
    }, delay + extra + slow + 100);
  }

  /* ---------- Лічильники 5,300+ / 15+ / 430+ ---------- */

  function count(element, delay) {
    counters.delete(element);
    const text = element.textContent;
    const target = Number(text.replace(/\D/g, ''));
    const format = (value) => text.replace(/[\d,]+/, value.toLocaleString('en-US'));
    const { display, minWidth, fontVariantNumeric } = element.style;

    // ширина фіксується, щоб сусідній текст не сіпався
    if (getComputedStyle(element).display === 'inline') element.style.display = 'inline-block';
    element.style.minWidth = `${element.offsetWidth}px`;
    element.style.fontVariantNumeric = 'tabular-nums';
    element.textContent = format(0);

    let start;
    const tick = (now) => {
      start ??= now + delay;
      const progress = Math.min(Math.max((now - start) / slow, 0), 1);
      element.textContent = format(Math.round(target * (1 - (1 - progress) ** 3)));
      if (progress < 1) {
        requestAnimationFrame(tick);
        return;
      }
      element.textContent = text;
      Object.assign(element.style, { display, minWidth, fontVariantNumeric });
    };
    requestAnimationFrame(tick);
  }

  /* ---------- Що вже на екрані ---------- */

  function reveal() {
    const limit = window.innerHeight * 0.92;
    // у самому низу сторінки нижні рядки вже не піднімуться вище межі
    const atEnd = window.scrollY + window.innerHeight >= root.scrollHeight - 2;
    const reached = (element) => element.getClientRects().length
      && (atEnd || element.getBoundingClientRect().top < limit);

    let order = 0;
    [...pending].filter(reached).forEach((element) => {
      const onScreen = element.getBoundingClientRect().bottom > 0;
      show(element, onScreen ? Math.min(order++, 5) * stagger : 0);
    });
    [...counters].filter(reached).forEach((element) => count(element, stagger * 2));
  }

  /* ---------- Паралакс (тільки десктоп) ---------- */

  function shift() {
    parallax.forEach((image) => {
      if (!desktop.matches) {
        image.style.translate = '';
        return;
      }
      const box = image.parentElement.getBoundingClientRect();
      if (box.bottom < 0 || box.top > window.innerHeight) return;
      if (image.dataset.parallax === 'scroll') {
        image.style.translate = `0 ${Math.max(window.scrollY, 0) * 0.1}px`;
        return;
      }
      // -1 … 1: від появи знизу до зникнення вгорі
      const position = (box.top + box.height / 2 - window.innerHeight / 2)
        / ((window.innerHeight + box.height) / 2);
      image.style.translate = `0 ${(Math.max(-1, Math.min(position, 1)) * -2.5).toFixed(3)}%`;
    });
  }

  let frame = 0;
  const update = () => {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      reveal();
      shift();
    });
  };

  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  // Перехід Tab-ом до ще прихованого блока показує його одразу
  document.addEventListener('focusin', ({ target }) => {
    for (let element = target.closest('[data-reveal]'); element; element = element.parentElement.closest('[data-reveal]')) {
      if (pending.has(element)) show(element, 0);
    }
  });

  // Користувач увімкнув зменшений рух уже на відкритій сторінці
  window.matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', ({ matches }) => {
    if (!matches) return;
    root.classList.remove('motion');
    parallax.forEach((image) => { image.style.translate = ''; });
    parallax = [];
  });

  // Чекаємо шрифти (щоб рядки рахувались правильно), але не довше пів секунди
  Promise.race([document.fonts.ready, new Promise((resolve) => setTimeout(resolve, 500))]).then(() => {
    // Перший екран з’являється весь, навіть те, що біля нижнього краю
    if (window.scrollY < window.innerHeight / 2) {
      [...document.querySelectorAll('.hero [data-reveal]')]
        .filter((element) => element.getClientRects().length)
        .forEach((element, index) => show(element, index * stagger));
    }
    update();
  });
})();
