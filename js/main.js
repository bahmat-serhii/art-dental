const menu = document.querySelector('#mobile-menu');
const burger = document.querySelector('.header__burger');
const desktop = window.matchMedia('(min-width: 1100px)');

// <dialog> сам утримує фокус усередині й закривається по Escape
burger.addEventListener('click', () => {
  menu.showModal();
  burger.setAttribute('aria-expanded', 'true');
});

menu.addEventListener('close', () => burger.setAttribute('aria-expanded', 'false'));
menu.querySelector('.menu__close').addEventListener('click', () => menu.close());

// Закриваємо до переходу за якорем, щоб сторінка знову прокручувалась
menu.addEventListener('click', (event) => {
  if (event.target.closest('a[href^="#"]')) menu.close();
});

desktop.addEventListener('change', (event) => {
  if (event.matches && menu.open) menu.close();
});

// Підкреслення в меню показує поточну секцію
const links = [...menu.querySelectorAll('.menu__list a')];
const sections = links.map((link) => document.querySelector(link.hash));

function markCurrent() {
  const line = window.innerHeight / 3;
  const current = sections.findLastIndex((section) => section.getBoundingClientRect().top <= line);

  links.forEach((link, index) => {
    if (index === Math.max(current, 0)) link.setAttribute('aria-current', 'true');
    else link.removeAttribute('aria-current');
  });
}

window.addEventListener('scroll', markCurrent, { passive: true });
markCurrent();

// Відео в About Us: вантажиться біля екрана, кнопка ставить на паузу й запускає.
// При prefers-reduced-motion саме не запускається — тільки по кнопці.
const video = document.querySelector('.about__video video');
const playButton = document.querySelector('.about__play');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let near = false;
let wanted = !reducedMotion.matches;

function updateButton() {
  const playing = !video.paused;
  playButton.setAttribute('aria-label', playing ? 'Pause video' : 'Play video');
  playButton.classList.toggle('is-playing', playing);
  playButton.querySelector('img').src = `assets/icons/${playing ? 'pause' : 'play'}.svg`;
}

function updateVideo() {
  if (!wanted) {
    video.pause();
    return;
  }
  if (!video.getAttribute('src')) video.src = video.dataset.src;
  video.play().catch(() => {}); // браузер може заборонити автозапуск
}

playButton.hidden = false;
playButton.addEventListener('click', () => {
  wanted = video.paused;
  updateVideo();
});
video.addEventListener('play', updateButton);
video.addEventListener('pause', updateButton);

reducedMotion.addEventListener('change', () => {
  wanted = !reducedMotion.matches;
  if (near || !wanted) updateVideo();
});

new IntersectionObserver(([entry], observer) => {
  if (!entry.isIntersecting) return;
  near = true;
  observer.disconnect();
  updateVideo();
}, { rootMargin: '200px' }).observe(video);
