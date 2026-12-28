// Слайдери (лікарі, випадки до/після, відгуки). Свайп на тачскрині — нативне прокручування
// зі scroll-snap (з інерцією браузера). Тут — плавний перехід, перетягування мишею,
// кросфейд, стрілки клавіатури, лічильник та смуга прогресу.
document.querySelectorAll('[data-slider]').forEach((slider) => {
  const track = slider.querySelector('[data-track]');
  const slides = [...track.children];
  const numbers = [...slider.querySelectorAll('[data-pager] button')];
  const progress = slider.querySelector('[data-progress] span');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const root = document.documentElement;

  let current = Number(slider.dataset.start) - 1; // активний слайд, як у макеті
  let timer;
  let animation = 0; // id кадру програмного переходу
  let painting = 0;
  let drag = null;
  let dragged = false;

  const positions = () => {
    const padding = parseFloat(getComputedStyle(track).paddingLeft);
    const end = track.scrollWidth - track.clientWidth;
    return slides.map((slide) => Math.max(0, Math.min(slide.offsetLeft - padding, end)));
  };

  const nearest = (left, list = positions()) =>
    list.reduce((best, x, index) => (Math.abs(x - left) < Math.abs(list[best] - left) ? index : best), 0);

  // Дробовий номер слайда за поточною прокруткою: 1.5 — посередині між другим і третім
  function exact(list) {
    const left = track.scrollLeft;
    if (Math.abs(list[current] - left) < 2) return current;
    for (let i = 0; i < list.length - 1; i += 1) {
      if (list[i + 1] > list[i] && left <= list[i + 1]) {
        return i + Math.max(0, (left - list[i]) / (list[i + 1] - list[i]));
      }
    }
    return list.length - 1;
  }

  function render(value = current) {
    numbers.forEach((button, index) => {
      if (index === current) button.setAttribute('aria-current', 'true');
      else button.removeAttribute('aria-current');
    });
    progress.style.transform = `scaleX(${(value + 1) / slides.length})`;
  }

  // Кросфейд: дві картки, між якими рухаємось, посередині шляху пригасають
  // і знову проявляються. У спокої всі непрозорі, як у макеті.
  function paint() {
    painting = 0;
    const value = exact(positions());
    const from = Math.floor(value);
    const dip = Math.sin(Math.PI * (value - from));
    const fade = root.classList.contains('motion');

    slides.forEach((slide, index) => {
      const moving = index === from || index === from + 1;
      slide.style.opacity = fade && moving && dip > 0.02 ? String(1 - 0.65 * dip) : '';
    });
    current = Math.round(value);
    render(value);
  }

  function stop() {
    cancelAnimationFrame(animation);
    animation = 0;
    track.classList.remove('is-animating');
  }

  function go(index, instant = false) {
    stop();
    current = Math.max(0, Math.min(index, slides.length - 1));
    const target = positions()[current];
    const start = track.scrollLeft;

    if (instant || !root.classList.contains('motion') || reducedMotion.matches || Math.abs(target - start) < 2) {
      track.scrollTo({ left: target, behavior: 'instant' });
      paint();
      return;
    }

    const style = getComputedStyle(root);
    const duration = parseFloat(style.getPropertyValue('--dur-base')) * 1000;
    // easeInOut для scrollLeft (аналог --ease-in-out)
    const ease = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
    let begin;

    track.classList.add('is-animating'); // snap не заважає проміжним кадрам
    const step = (now) => {
      begin ??= now;
      const t = Math.min((now - begin) / duration, 1);
      track.scrollLeft = start + (target - start) * ease(t);
      if (t < 1) {
        animation = requestAnimationFrame(step);
        return;
      }
      stop();
      paint();
    };
    animation = requestAnimationFrame(step);
    render(); // номер перемикається одразу, смуга їде за прокруткою
  }

  slider.addEventListener('click', (event) => {
    const button = event.target.closest('[data-slide]');
    if (button) go(Number(button.dataset.slide) - 1);
  });

  slider.addEventListener('keydown', (event) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!step || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    go(current + step);
  });

  /* ---------- Свайп мишею з інерцією ---------- */

  track.addEventListener('pointerdown', (event) => {
    stop();
    dragged = false;
    if (event.pointerType !== 'mouse' || event.button !== 0 || event.target.closest('button')) return;
    if (track.scrollWidth <= track.clientWidth + 1) return;
    drag = {
      x: event.clientX,
      left: track.scrollLeft,
      index: nearest(track.scrollLeft),
      samples: [[event.clientX, event.timeStamp]],
    };
  });

  track.addEventListener('pointermove', (event) => {
    if (!drag) return;
    const moved = event.clientX - drag.x;
    if (!dragged) {
      if (Math.abs(moved) < 6) return;
      dragged = true;
      track.setPointerCapture(event.pointerId);
      track.classList.add('is-dragging');
    }
    track.scrollLeft = drag.left - moved;
    drag.samples.push([event.clientX, event.timeStamp]);
    if (drag.samples.length > 4) drag.samples.shift();
  });

  const release = (event) => {
    if (!drag) return;
    const { samples, index, left } = drag;
    drag = null;
    if (!dragged) return;

    // швидкість за останні кадри: куди стрічка «докотилася б» сама
    const [x, time] = samples[0];
    const speed = (event.clientX - x) / Math.max(event.timeStamp - time, 16);
    const projected = track.scrollLeft - speed * 250;
    const list = positions();
    let target = nearest(projected, list);
    // короткий різкий рух теж гортає; за один свайп — щонайбільше один слайд
    if (target === index && Math.abs(speed) > 0.3) target = index + Math.sign(track.scrollLeft - left);

    track.classList.add('is-animating');
    track.classList.remove('is-dragging');
    go(Math.max(index - 1, Math.min(target, index + 1)));
  };

  track.addEventListener('pointerup', release);
  track.addEventListener('pointercancel', release);
  track.addEventListener('dragstart', (event) => event.preventDefault()); // не тягнути саме фото
  track.addEventListener('wheel', stop, { passive: true });

  // Під час прокрутки оновлюємо кросфейд і прогрес щокадру
  track.addEventListener('scroll', () => {
    painting ||= requestAnimationFrame(paint);
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (!animation && !drag) paint();
    }, 120);
  }, { passive: true });

  progress.style.width = '100%';

  // Спрацьовує і на старті, і при зміні ширини вікна
  new ResizeObserver(() => {
    // Коли гортати нічого (усі слайди видно), стрічка не потрібна в порядку Tab
    const scrollable = track.scrollWidth > track.clientWidth + 1;
    track.tabIndex = scrollable ? 0 : -1;
    track.classList.toggle('is-draggable', scrollable);
    go(current, true);
  }).observe(track);
});
