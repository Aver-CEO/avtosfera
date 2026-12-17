(function () {
  'use strict';
  var d = window.SITE, R = window.RENDER, M = window.MESSAGE;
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
  if (d.preview && !robots) {
    robots = document.createElement('meta');
    robots.name = 'robots'; robots.content = 'noindex';
    document.head.appendChild(robots);
  } else if (!d.preview && robots && !robots.hasAttribute('data-always')) robots.remove();
  var ld = $('#ld');
  if (ld) ld.textContent = R.jsonLd(d);

  /* ---- фара: свет появляется один раз, когда картинка готова ---- */
  var car = $('.hero__car img');
  if (car) {
    var light = function () { requestAnimationFrame(function () { root.classList.add('lit'); }); };
    if (car.complete) light();
    else { car.addEventListener('load', light); car.addEventListener('error', light); }
  }

  /* ---- меню на телефоне ---- */
  var menu = $('.menu');
  if (menu) {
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
  });

  /* ---- «Что с машиной?» ---- */
  var section = $('#polomka');
  if (!section) return;

  var boxes = $$('[data-issue]', section);
  var otherBox = $('#other'), otherWrap = $('#other-wrap'), otherText = $('#other-text');
  var carText = $('#car');
  var out = $('#message'), error = $('#error'), panel = $('.panel');
  var rows = $('[data-checks]');
  rows.style.setProperty('--rows', Math.ceil(d.issues.length / 2));
  var sms = $('#sms'), copy = $('#copy'), copied = $('#copied');
  var isApple = /iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent);
  var phoneLayout = window.matchMedia('(max-width: 899px)');
  var EMPTY = out.textContent;
  var text = '';

  var placeholder = function () {
    carText.placeholder = phoneLayout.matches ? 'Марка и год' : 'Например, Лада Гранта, 2016';
  };
  placeholder();
  if (phoneLayout.addEventListener) phoneLayout.addEventListener('change', placeholder);

  function setError(msg) { error.textContent = msg; error.hidden = !msg; }

  function update() {
    var picked = boxes.filter(function (b) { return b.checked; }).map(function (b) { return d.issues[+b.dataset.issue]; });
    otherWrap.hidden = !otherBox.checked;
    text = M.build(picked, otherBox.checked ? otherText.value : '', carText.value);
    var shown = text || EMPTY;
    if (out.textContent !== shown) out.textContent = shown;
    out.classList.toggle('is-empty', !text);
    section.classList.toggle('has-text', !!text);
    sms.href = M.smsUrl(d.phone.tel, text, isApple);
    if (text) setError('');
    copy.textContent = 'Скопировать текст';
    copied.textContent = '';
  }

  function ask() {
    if (text) return true;
    var field;
    if (otherBox.checked) { setError('Напишите в поле «Другое», что случилось.'); field = otherText; }
    else { setError('Отметьте хотя бы одну поломку.'); field = boxes[0]; }
    field.focus({ preventScroll: true });
    (otherBox.checked ? otherWrap : error).scrollIntoView({ block: 'center' });
    return false;
  }

  // Нижняя панель с сообщением не должна накрывать строку, которую только что отметили.
  function keepVisible(row) {
    if (!phoneLayout.matches || !text) return;
    requestAnimationFrame(function () {
      var over = row.getBoundingClientRect().bottom - panel.getBoundingClientRect().top;
      if (over > 0 && getComputedStyle(panel).position === 'sticky') window.scrollBy(0, over);
    });
  }

  section.addEventListener('change', function (e) {
    if (e.target.type !== 'checkbox') return;
    update();
    if (e.target === otherBox && otherBox.checked) otherText.focus();
    else if (e.target.checked) keepVisible(e.target.closest('label'));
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
    copy.textContent = 'Нажмите Ctrl+C';
    copied.textContent = 'Текст выделен, нажмите Ctrl+C';
  }
  copy.addEventListener('click', function () {
    if (!ask()) return;
    var t = text;
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(t).then(function () { copyDone(true); }, function () { copyDone(copyOld(t)); });
    } else copyDone(copyOld(t));
  });

  /* ---- нижние кнопки скрыты, пока на экране блок «Что с машиной?» ---- */
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) {
      root.classList.toggle('in-polomka', es[es.length - 1].isIntersecting);
    }, { rootMargin: '-2px 0px -84px 0px' }).observe(section);
  }

  update();
})();
