/* Собирает сообщение мастеру. Без обращения к странице, поэтому легко проверить отдельно. */
(function (root) {
  'use strict';

  // Убираем переносы, лишние пробелы и обрезанные половинки символов (иначе ссылка СМС сломается).
  function clean(s) {
    return String(s || '')
      .replace(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(^|[^\uD800-\uDBFF])[\uDC00-\uDFFF]/g, '$1')
      .replace(/[\s\u0000-\u001F]+/g, ' ').trim();
  }
  function upper(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function sentence(s) {
    s = upper(s);
    if (/[!?…]["»”')]*$/.test(s)) return s;
    return s.replace(/[\s.,;:]+$/, '') + '.';
  }
  function hasWords(s) { return /[0-9A-Za-zА-Яа-яЁё]/.test(s); }

  // issues: отмеченные пункты из data.js; other: текст «Другое»; car: марка и год
  function build(issues, other, car) {
    other = clean(other); car = clean(car);
    if (!hasWords(other)) other = '';
    if (!hasWords(car)) car = '';
    var pick = function (own) {
      return issues.filter(function (i) { return !!i.own === own; }).map(function (i) { return i.text; }).join(', ');
    };
    var body = [pick(false), pick(true), other].filter(Boolean).map(sentence);
    if (!body.length) return '';
    return ['Здравствуйте!'].concat(car ? sentence(car) : [], body, 'Когда можно подъехать?').join(' ');
  }

  // iPhone ждёт & перед текстом, Android - ?
  function smsUrl(tel, text, isApple) {
    return 'sms:' + tel + (text ? (isApple ? '&' : '?') + 'body=' + encodeURIComponent(text) : '');
  }

  root.MESSAGE = { build: build, smsUrl: smsUrl };
})(typeof window !== 'undefined' ? window : globalThis);
