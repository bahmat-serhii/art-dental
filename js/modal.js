// Модальні вікна запису та запитання. Бекенду немає: дані нікуди не надсилаються й не зберігаються.
const modal = document.querySelector('#appointment');
const tabs = [...modal.querySelectorAll('[data-tab]')];
const forms = [...modal.querySelectorAll('.modal__form')];
const done = modal.querySelector('.modal__done');
const dateInput = modal.querySelector('#book-date');
const dentist = modal.querySelector('#book-dentist');
const wide = window.matchMedia('(min-width: 1100px)');

const pad = (number) => String(number).padStart(2, '0');
const today = () => {
  const now = new Date();
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
};

function setMode(mode) {
  modal.dataset.mode = mode;
  tabs.forEach((tab) => {
    const selected = tab.dataset.tab === mode;
    tab.setAttribute('aria-selected', String(selected));
    tab.tabIndex = selected ? 0 : -1;
  });
}

/* ---------- Відкриття та закриття ---------- */

function openModal(mode) {
  setMode(mode);
  // На десктопі в макеті лікаря вже вибрано (поруч його портрет), на мобільному — ні
  if (!dentist.dataset.touched) dentist.value = wide.matches ? 'olivia' : '';
  dateInput.min = today();
  // Скролбар зникає разом із прокручуванням: компенсуємо його ширину, щоб сторінка не стрибала
  document.body.style.paddingRight = `${window.innerWidth - document.documentElement.clientWidth}px`;
  modal.showModal();
  modal.scrollTop = 0;
  modal.querySelector('.modal__title').focus();
}

document.addEventListener('click', (event) => {
  const trigger = event.target.closest('[data-modal]');
  if (trigger) openModal(trigger.dataset.modal);
});

modal.querySelector('.modal__close').addEventListener('click', () => modal.close());
done.querySelector('[data-close]').addEventListener('click', () => modal.close());

// Клік по фону: і натискання, і відпускання мають бути поза вікном,
// щоб виділення тексту мишею не закривало його
const outside = (event) => {
  const box = modal.getBoundingClientRect();
  return event.target === modal && (event.clientX < box.left || event.clientX > box.right
    || event.clientY < box.top || event.clientY > box.bottom);
};
let pressedOutside = false;
modal.addEventListener('pointerdown', (event) => { pressedOutside = outside(event); });
modal.addEventListener('click', (event) => {
  if (pressedOutside && outside(event)) modal.close();
});

// Escape обробляє сам <dialog>; тут фокус по колу, щоб Tab не виходив з вікна
modal.addEventListener('keydown', (event) => {
  if (event.key !== 'Tab') return;
  const items = [...modal.querySelectorAll('button, input, select, textarea')]
    .filter((item) => item.tabIndex >= 0 && item.getClientRects().length);
  const first = items[0];
  const last = items[items.length - 1];
  if (event.shiftKey && (document.activeElement === first || !items.includes(document.activeElement))) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
});

// Після демо-повідомлення вікно відкривається з чистими формами
modal.addEventListener('close', () => {
  document.body.style.paddingRight = '';
  if (done.hidden) return;
  done.hidden = true;
  modal.classList.remove('is-done');
});

/* ---------- Перемикач Book a visit / Ask a question ---------- */

tabs.forEach((tab, index) => {
  tab.addEventListener('click', () => setMode(tab.dataset.tab));
  tab.addEventListener('keydown', (event) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    const next = tabs[(index + 1) % tabs.length];
    setMode(next.dataset.tab);
    next.focus();
  });
});

/* ---------- Поля ---------- */

dentist.addEventListener('change', () => { dentist.dataset.touched = 'true'; });
dateInput.addEventListener('input', () => dateInput.classList.toggle('has-value', dateInput.value !== ''));
dateInput.addEventListener('click', () => {
  try {
    dateInput.showPicker();
  } catch {
    // старі браузери: дату можна ввести з клавіатури
  }
});

/* ---------- Перевірка ---------- */

const messages = {
  service: 'Please select a service.',
  dentist: 'Please select a dentist.',
  date: 'Please choose a date.',
  name: 'Please enter your full name.',
  phone: 'Please enter your phone number.',
  email: 'Please enter your email address.',
  question: 'Please type your question.',
};

function problem(control) {
  const value = control.value.trim();
  // Неповна дата дає порожнє value, тому перевіряємо її окремо
  if (control.validity.badInput && control.type === 'date') return 'Please enter a complete date.';
  if (!value) return messages[control.name];
  if (control.name === 'date' && value < today()) return 'Please choose today or a later date.';
  if (control.name === 'name' && value.length < 2) return 'Please enter at least 2 characters.';
  if (control.name === 'phone') {
    const digits = value.replace(/\D/g, '').length;
    if (!/^\+?[\d\s().-]+$/.test(value) || digits < 7 || digits > 15) {
      return 'Enter 7–15 digits, e.g. +48 123 456 789.';
    }
  }
  if (control.name === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)) {
    return 'Enter an email like you@example.com.';
  }
  return '';
}

function showError(control, message) {
  control.setAttribute('aria-invalid', String(Boolean(message)));
  document.getElementById(`${control.id}-error`).textContent = message;
}

forms.forEach((form) => {
  const controls = [...form.querySelectorAll('.field__control')];

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    controls.forEach((control) => showError(control, problem(control)));
    const invalid = controls.find((control) => control.getAttribute('aria-invalid') === 'true');
    if (invalid) {
      invalid.focus();
      return;
    }
    // Введене одразу стираємо: заявка нікуди не йде
    form.reset();
    delete dentist.dataset.touched;
    done.hidden = false;
    modal.classList.add('is-done');
    modal.scrollTop = 0;
    done.querySelector('h3').focus();
  });

  // Показану помилку прибираємо, щойно поле виправлено
  ['input', 'change'].forEach((type) => form.addEventListener(type, ({ target }) => {
    if (target.getAttribute('aria-invalid') === 'true') showError(target, problem(target));
  }));

  form.addEventListener('reset', () => {
    controls.forEach((control) => {
      showError(control, '');
      control.removeAttribute('aria-invalid');
    });
    if (form.contains(dateInput)) dateInput.classList.remove('has-value');
  });
});
