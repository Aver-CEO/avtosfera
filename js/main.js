(function () {
  'use strict';
  var d = window.SITE, R = window.RENDER, M = window.MESSAGE;
  if (!d || !R || !M) return;
  var root = document.documentElement;
  var $ = function (s, p) { return (p || document).querySelector(s); };
  var $$ = function (s, p) { return Array.prototype.slice.call((p || document).querySelectorAll(s)); };

  /* ---- данные из data.js поверх того, что уже стоит в HTML ---- */
  $$('[data-bind]').forEach(function (el) {
    var html = R.parts[el.dataset.bind](d);
    var now = el.innerHTML.replace(/<!--[\s\S]*?-->/g, '');
    var box = document.createElement('div');
    box.innerHTML = html;
    if (now !== box.innerHTML) el.innerHTML = html;
  });
  $$('a[href^="tel:"]').forEach(function (a) { a.href = 'tel:' + d.phone.tel; });
  $$('[data-route]').forEach(function (a) { a.href = R.routeUrl(d); });
  var robots = $('meta[name="robots"]');
  // Снимать noindex может только успешная синхронизация HTML.
  if (d.preview !== false || R.missingFields(d).length) {
    if (!robots) {
      robots = document.createElement('meta');
      robots.name = 'robots';
      document.head.appendChild(robots);
    }
    robots.content = 'noindex';
  }
  var ld = $('#ld');
  if (ld) ld.textContent = R.jsonLd(d);

  /* ---- меню на телефоне ---- */
  var menu = $('.menu');
  if (menu) {
    menu.addEventListener('focusout', function (e) {
      if (e.relatedTarget && !menu.contains(e.relatedTarget)) menu.open = false;
    });
    menu.addEventListener('click', function (e) { if (e.target.closest('a')) menu.open = false; });
    document.addEventListener('click', function (e) { if (menu.open && !menu.contains(e.target)) menu.open = false; });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && menu.open) { menu.open = false; $('summary', menu).focus(); }
    });
  }

  /* ---- карта: только по нажатию ---- */
  var showMap = $('[data-map]');
  if (showMap) showMap.addEventListener('click', function () {
    var f = document.createElement('iframe');
    f.src = R.mapUrl(d);
    f.title = 'Яндекс Карта: ' + d.address.short;
    f.allowFullscreen = true;
    f.referrerPolicy = 'no-referrer';
    f.tabIndex = 0;
    var box = $('.map');
    box.textContent = '';
    box.appendChild(f);
    f.focus({ preventScroll: true });
    box.scrollIntoView({ block: 'nearest' });
  });

  /* ---- «Что с машиной?» ---- */
  var section = $('#polomka');
  if (!section) return;

  var boxes = $$('[data-issue]', section);
  var otherBox = $('#other'), otherWrap = $('#other-wrap'), otherText = $('#other-text');
  var carText = $('#car');
  var out = $('#message'), error = $('#error');
  var sms = $('#sms'), copy = $('#copy'), copied = $('#copied');
  var isApple = /iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent);
  var EMPTY = out.textContent;
  var text = '';

  var narrow = window.matchMedia('(max-width: 359px)');
  function updateCarHint() {
    carText.placeholder = narrow.matches ? 'Лада Гранта, 2016' : 'Например, Лада Гранта, 2016';
  }
  updateCarHint();
  if (narrow.addEventListener) narrow.addEventListener('change', updateCarHint);

  var otherError = $('#other-error');
  function setError(msg) {
    var target = otherBox.checked ? otherError : error;
    [error, otherError].forEach(function (el) {
      el.textContent = el === target ? msg : '';
      el.hidden = !el.textContent;
    });
    otherText.setAttribute('aria-invalid', String(!otherError.hidden));
  }

  function update() {
    var picked = boxes.filter(function (b) { return b.checked; }).map(function (b) { return d.issues[+b.dataset.issue]; });
    otherWrap.hidden = !otherBox.checked;
    text = M.build(picked, otherBox.checked ? otherText.value : '', carText.value);
    var shown = text || EMPTY;
    if (out.textContent !== shown) out.textContent = shown;
    out.classList.toggle('is-empty', !text);
    section.classList.toggle('has-text', !!text);
    sms.href = M.smsUrl(d.phone.tel, text, isApple);
    if (text || (otherBox.checked && !error.hidden) || (!otherBox.checked && !otherError.hidden)) setError('');
    copy.textContent = 'Скопировать текст';
    copied.textContent = '';
  }

  function ask() {
    if (text) return true;
    var field;
    if (otherBox.checked) { setError('Напишите в поле «Другое», что случилось.'); field = otherText; }
    else { setError('Выберите симптом или заполните «Другое».'); field = boxes[0]; }
    field.focus({ preventScroll: true });
    (otherBox.checked ? otherWrap : error).scrollIntoView({ block: 'center' });
    return false;
  }

  section.addEventListener('change', function (e) {
    if (e.target.type !== 'checkbox') return;
    update();
    if (e.target === otherBox && otherBox.checked) otherText.focus();
  });
  [otherText, carText].forEach(function (f) {
    f.addEventListener('input', update);
    f.addEventListener('keydown', function (e) { if (e.key === 'Enter') f.blur(); });
    // Пока открыта клавиатура, закреплённые панели убираем.
    f.addEventListener('focus', function () { root.classList.add('typing'); });
    f.addEventListener('blur', function () { root.classList.remove('typing'); });
  });
  window.addEventListener('pageshow', update);

  sms.addEventListener('click', function (e) { if (!ask()) e.preventDefault(); });

  function copyOld(t) {
    var a = document.createElement('textarea');
    a.value = t; a.readOnly = true; a.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
    document.body.appendChild(a); a.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { /* ниже покажем подсказку */ }
    a.remove(); copy.focus({ preventScroll: true });
    return ok;
  }
  function copyDone(ok) {
    if (ok) { copy.textContent = 'Текст скопирован'; copied.textContent = 'Текст скопирован'; return; }
    var r = document.createRange(); r.selectNodeContents(out);
    var s = getSelection(); s.removeAllRanges(); s.addRange(r);
    copy.textContent = 'Скопируйте выделенный текст';
    copied.textContent = 'Скопируйте выделенный текст';
  }
  copy.addEventListener('click', function () {
    if (!ask()) return;
    var t = text;
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(t).then(function () { if (text === t) copyDone(true); }, function () { if (text === t) copyDone(copyOld(t)); });
    } else copyDone(copyOld(t));
  });

  // Скрываем панель, когда видны действия в самой странице.
  if ('IntersectionObserver' in window) {
    function hideBarAt(element, state) {
      new IntersectionObserver(function (entries) {
        root.classList.toggle(state, entries[entries.length - 1].isIntersecting);
      }, { rootMargin: '-2px 0px 0px' }).observe(element);
    }
    hideBarAt(section, 'in-polomka');
    hideBarAt($('.hero__buttons'), 'in-hero');
    hideBarAt($('.steps'), 'in-steps');
    hideBarAt($('#kontakty'), 'in-contacts');
  }

  update();
  root.classList.add('js');
})();
