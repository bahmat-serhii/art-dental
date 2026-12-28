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

// Відео в About Us: при prefers-reduced-motion лишається тільки обкладинка
const video = document.querySelector('.about__video video');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

function updateVideo() {
  if (reducedMotion.matches) {
    video.removeAttribute('src');
    video.load(); // повертає обкладинку
  } else {
    video.src = video.dataset.src;
    video.play().catch(() => {}); // браузер може заборонити автозапуск
  }
}

reducedMotion.addEventListener('change', updateVideo);
updateVideo();
