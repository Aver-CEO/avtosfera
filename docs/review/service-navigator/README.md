# Навигатор услуг · проверка DEVELOPMENT

Chrome 158.0.8127.109, Playwright, локальный HTTP. Снимки с отключённым движением. Анимация дополнительно проверена при обычных настройках.

| Ширина | Первый экран | До выбора | Ходовая | Перегрев | Другое |
|---|---|---|---|---|---|
| 320 | [hero](320-hero.png) | [empty](320-empty.png) | [standard](320-standard.png) | [warning](320-warning.png) | [other](320-other.png) |
| 375 | [hero](375-hero.png) | [empty](375-empty.png) | [standard](375-standard.png) | [warning](375-warning.png) | [other](375-other.png) |
| 768 | [hero](768-hero.png) | [empty](768-empty.png) | [standard](768-standard.png) | [warning](768-warning.png) | [other](768-other.png) |
| 1280 | [hero](1280-hero.png) | [empty](1280-empty.png) | [standard](1280-standard.png) | [warning](1280-warning.png) | [other](1280-other.png) |
| 1440 | [hero](1440-hero.png) | [empty](1440-empty.png) | [standard](1440-standard.png) | [warning](1440-warning.png) | [other](1440-other.png) |

- PASS. 45 сочетаний ширины и варианта. Выделена одна плитка, иконка совпадает с выбранной, заголовок и текст соответствуют рекомендации, для перегрева есть предупреждение. До выбора панель скрыта.
- PASS. Переход с первого экрана, из меню на мобильных ширинах и из блока «Как обратиться». Стрелки, Tab, быстрое переключение, плавное появление, reduced motion. При отключённом JavaScript доступен телефон.
- PASS. На всех страницах проверены tel-ссылки и noindex. Перехвачены нажатия кнопок звонка в шапке и во всех девяти состояниях. Выбор не вызвал сетевых запросов. Нет горизонтальной прокрутки и ошибок JavaScript.
- PASS. node tools/sync.mjs и node tools/check-preview.mjs. Коммерческий выпуск заблокирован.
- PASS. [Lighthouse Mobile 13.9.0](mobile.html) на главной. Производительность 99, доступность 100, лучшие практики 100, SEO 69 при noindex. LCP 2,11 с, CLS 0,0000265, передано 217 198 байт.
- NOT TESTED. Физические устройства и реальные звонки. Публикация не выполнялась.
