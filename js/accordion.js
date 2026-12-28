// Акордеон (кроки Dental Journey та FAQ): відкритий щонайбільше один пункт.
// Enter і пробіл працюють самі (це кнопки), тут додано стрілки, Home та End.
document.querySelectorAll('[data-accordion]').forEach((list) => {
  const toggles = [...list.querySelectorAll('button[aria-expanded]')];

  const set = (toggle, open) => {
    toggle.setAttribute('aria-expanded', String(open));
    document.getElementById(toggle.getAttribute('aria-controls')).hidden = !open;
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
