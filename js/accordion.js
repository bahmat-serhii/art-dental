// Акордеон (кроки Dental Journey та FAQ): відкритий щонайбільше один пункт.
// Enter і пробіл працюють самі (це кнопки), тут додано стрілки, Home та End.
document.querySelectorAll('[data-accordion]').forEach((list) => {
  const toggles = [...list.querySelectorAll('button[aria-expanded]')];

  // Єдине місце, де анімується висота: без цього сусідні пункти стрибали б
  const set = (toggle, open) => {
    if ((toggle.getAttribute('aria-expanded') === 'true') === open) return;

    const item = toggle.closest('li');
    const panel = document.getElementById(toggle.getAttribute('aria-controls'));
    const from = item.offsetHeight; // поточна висота, навіть посеред попередньої анімації
    item.getAnimations().forEach((animation) => animation.cancel());
    panel.getAnimations().forEach((animation) => animation.cancel());

    toggle.setAttribute('aria-expanded', String(open));
    panel.hidden = !open;
    panel.inert = false;
    if (!document.documentElement.classList.contains('motion')) return;

    const to = item.offsetHeight;
    const style = getComputedStyle(document.documentElement);
    const timing = {
      duration: parseFloat(style.getPropertyValue('--dur-base')) * 1000,
      easing: style.getPropertyValue('--ease-in-out').trim(),
    };

    panel.hidden = false; // під час згортання текст ще видно і він тане
    panel.inert = !open;
    const fade = panel.animate({ opacity: open ? [0, 1] : [1, 0] }, { ...timing, fill: open ? 'none' : 'forwards' });
    item.animate({ height: [`${from}px`, `${to}px`], overflow: ['clip', 'clip'] }, timing);
    // перерване перемикання відхиляє finished — стан виставить наступний виклик
    fade.finished.then(() => {
      panel.hidden = !open;
      fade.cancel();
    }).catch(() => {});
  };

  list.addEventListener('click', (event) => {
    const toggle = event.target.closest('button[aria-expanded]');
    if (!toggle) return;
    const open = toggle.getAttribute('aria-expanded') !== 'true';
    toggles.forEach((other) => set(other, open && other === toggle));
  });

  list.addEventListener('keydown', (event) => {
    const index = toggles.indexOf(event.target);
    if (index < 0 || event.altKey || event.ctrlKey || event.metaKey) return;
    const next = {
      ArrowUp: index - 1,
      ArrowDown: index + 1,
      Home: 0,
      End: toggles.length - 1,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    toggles[(next + toggles.length) % toggles.length].focus();
  });
});
