# АвтоСфера · приёмка каталога

База 83e89f1. Локальный HTTP, Playwright и Chrome. Проверены семь ширин. Снимки показывают начальное состояние, открытый раздел ТО, поиск по маслу, главную и предупреждение о перегреве.

| Ширина | Каталог | ТО | Поиск | Услуги | Навигатор |
|---|---|---|---|---|---|
| 320 | [prices](320-prices.png) | [open](320-open.png) | [search](320-search.png) | [services](320-services.png) | [navigator](320-navigator.png) |
| 375 | [prices](375-prices.png) | [open](375-open.png) | [search](375-search.png) | [services](375-services.png) | [navigator](375-navigator.png) |
| 390 | [prices](390-prices.png) | [open](390-open.png) | [search](390-search.png) | [services](390-services.png) | [navigator](390-navigator.png) |
| 768 | [prices](768-prices.png) | [open](768-open.png) | [search](768-search.png) | [services](768-services.png) | [navigator](768-navigator.png) |
| 1024 | [prices](1024-prices.png) | [open](1024-open.png) | [search](1024-search.png) | [services](1024-services.png) | [navigator](1024-navigator.png) |
| 1440 | [prices](1440-prices.png) | [open](1440-open.png) | [search](1440-search.png) | [services](1440-services.png) | [navigator](1440-navigator.png) |
| 1920 | [prices](1920-prices.png) | [open](1920-open.png) | [search](1920-search.png) | [services](1920-services.png) | [navigator](1920-navigator.png) |

## Проверки

- PASS. Из 221 строки услуг отобраны 175 уникальных в 12 категориях. Повторно сравнены 350 ячеек статического HTML с извлечёнными строками, включая единицы, диапазоны, нижние границы, отсутствие цен и скрытие расхождений. Исключённые работы и чужое оформление не перенесены.
- PASS. На каждой ширине проверены раскрытие 12 категорий с клавиатуры, счётчики, семь поисковых запросов, отсутствие результатов, сброс и три режима автомобиля. Ввод не вызвал запросов к серверу. Без JavaScript все 175 услуг доступны в раскрывающихся списках.
- PASS. Проверены все девять состояний навигатора, ссылки из рекомендаций, меню, кнопка «Смотреть все цены», предупреждение о перегреве, адреса tel и mailto, внутренняя навигация, ресурсы и noindex на пяти страницах. Горизонтальной прокрутки, ошибок JS и ответов с ошибкой при обходе страниц не выявлено.
- PASS. Синхронизация и проверка защиты выпуска. Локальный просмотр не меняет хостинг.
- NOT TESTED. Реальные звонки, отправка писем, физические устройства, внешние карты и коммерческая публикация.

## Lighthouse Mobile 13.9.0

| Страница | Performance | Accessibility | Best Practices | SEO | LCP | CLS | Передано |
|---|---|---|---|---|---|---|---|
| [Главная](home-mobile.html) | 99 | 100 | 100 | 69 | 2,11 с | 0,00003 | 219 863 Б |
| [Прайс](catalog-mobile.html) | 97 | 100 | 100 | 69 | 2,26 с | 0,0204 | 172 335 Б |

Оба замера выше цели 90. Индексируемость FAIL ожидаемо при noindex. Для просмотра скачайте HTML-отчёты и откройте локально.
