// Слайдери (лікарі, випадки до/після). Свайп — нативне прокручування зі scroll-snap,
// тут лише стрілки клавіатури, лічильник та індикатор прогресу.
document.querySelectorAll('[data-slider]').forEach((slider) => {
  const track = slider.querySelector('[data-track]');
  const slides = [...track.children];
  const numbers = [...slider.querySelectorAll('[data-pager] button')];
  const progress = slider.querySelector('[data-progress] span');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  let current = Number(slider.dataset.start) - 1; // активний слайд, як у макеті
  let timer;

  const position = (index) => {
    const offset = slides[index].offsetLeft - parseFloat(getComputedStyle(track).paddingLeft);
    return Math.max(0, Math.min(offset, track.scrollWidth - track.clientWidth));
  };

  function render() {
    numbers.forEach((button, index) => {
      if (index === current) button.setAttribute('aria-current', 'true');
      else button.removeAttribute('aria-current');
    });
    progress.style.width = `${((current + 1) / slides.length) * 100}%`;
  }

  function go(index, instant = false) {
    current = Math.max(0, Math.min(index, slides.length - 1));
    track.scrollTo({
      left: position(current),
      behavior: instant || reducedMotion.matches ? 'instant' : 'smooth',
    });
    render();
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

  // Після свайпу чи прокрутки беремо найближчу позицію
  track.addEventListener('scroll', () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      const distance = (index) => Math.abs(position(index) - track.scrollLeft);
      if (distance(current) < 2) return;
      current = slides.reduce((best, _, index) => (distance(index) < distance(best) ? index : best), 0);
      render();
    }, 100);
  }, { passive: true });

  // Спрацьовує і на старті, і при зміні ширини вікна
  new ResizeObserver(() => {
    // Коли гортати нічого (усі слайди видно), стрічка не потрібна в порядку Tab
    track.tabIndex = track.scrollWidth > track.clientWidth + 1 ? 0 : -1;
    go(current, true);
  }).observe(track);
});
