# ART’DENTAL

Лендинг стоматології. HTML, CSS і JavaScript без фреймворків та без збірки.

Макет: [Figma](https://www.figma.com/design/TLMLaQ5QTgMBBLgIVzGwoE/), сторінка Page 1.

## Запуск

Відкрийте `index.html` у браузері або підніміть локальний сервер:

```
npx serve .
```

## Структура

```
index.html
css/     fonts, variables (кольори, шрифти, відступи, радіуси), base, header, hero, why, care, about, team, journey, smiles, reviews, faq, footer, modal
js/      main.js — мобільне меню, slider.js — слайдери (лікарі, випадки до/після, відгуки), accordion.js — акордеони (кроки, FAQ), modal.js — вікна запису й запитання
assets/  fonts, icons, images
```

## Брейкпоінти

| Ширина      | Макет                                          |
| ----------- | ---------------------------------------------- |
| від 1100 px | десктоп 1920, пропорційно зменшується          |
| 600–1099 px | планшет (окремого макета немає, адаптація)     |
| до 599 px   | мобільний 375                                  |

## Стан

- [x] Header, Home, мобільне меню
- [x] Why Choose Us
- [x] Dental Care
- [x] About Us
- [x] Our Team
- [x] Your Dental Journey
- [x] Smile Transformations
- [x] Testimonials
- [x] FAQ
- [x] Footer
- [x] Модальні вікна (демо: форми нічого не надсилають і не зберігають)

## Що треба замінити перед публікацією

- посилання на WhatsApp, Telegram, Instagram (зараз `#`);
- форми у модальних вікнах: підключити бекенд і прибрати демо-повідомлення;
- відповіді FAQ на питання 01, 03, 04, 05 (у макеті їх немає, панелі порожні);
- телефон та email із макета (`hello@artdental.example` — приклад);
- у макеті описка «Monday – Fri:day», на сайті виправлено на «Monday – Friday».

Шрифти Ysabeau SC, Onest та Inter — з Google Fonts (SIL Open Font License), лежать локально.
