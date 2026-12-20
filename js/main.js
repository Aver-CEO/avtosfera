(function () {
  'use strict';
  var d = window.SITE, R = window.RENDER;
  if (!d || !R) return;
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

  var panel = $('#recommendation');
  var info = $('.panel__info', panel);
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

  function recommend(input, animate) {
    var item = d.issues[input.dataset.issue];
    var previous = panel.getBoundingClientRect().height;
    panel.hidden = false;
    panel.classList.toggle('panel--warning', !!item.warning);
    $('.panel__icon', panel).replaceChildren(input.nextElementSibling.cloneNode(true));
    var link = $('.panel__link', panel);
    link.hidden = !item.destination;
    if (item.destination) {
      var tyres = item.destination === 'tyres';
      link.href = (tyres ? '' : 'prices.html') + '#' + item.destination;
      link.textContent = tyres ? 'О шиномонтаже' : 'Смотреть цены';
    } else link.removeAttribute('href');
    $('.panel__title', panel).textContent = item.title;
    $('.panel__text', panel).textContent = item.text;
    $('#recommendation-status').textContent = item.title + '. ' + item.text;

    if (!animate || reduced.matches || !panel.animate) return;
    panel.getAnimations().forEach(function (a) { a.cancel(); });
    info.getAnimations().forEach(function (a) { a.cancel(); });
    var height = panel.getBoundingClientRect().height;
    // На узком экране верхние плитки могут находиться на целый экран выше ответа.
    // При управлении стрелками оставляем фокус и область просмотра на плитках.
    var below = panel.getBoundingClientRect().bottom - window.innerHeight + 16;
    if (below > 0 && !input.matches(':focus-visible')) {
      window.scrollBy({ top: below, behavior: 'smooth' });
    }
    panel.animate([{ height: previous + 'px', opacity: previous ? 1 : 0 },
      { height: height + 'px', opacity: 1 }], { duration: 220, easing: 'ease-out' });
    info.animate([{ opacity: 0, transform: 'translateY(5px)' },
      { opacity: 1, transform: 'none' }], { duration: 200, easing: 'ease-out' });
  }

  section.addEventListener('change', function (e) {
    if (e.target.matches('[data-issue]:checked')) recommend(e.target, true);
  });
  window.addEventListener('pageshow', function () {
    var selected = $('[data-issue]:checked', section);
    if (selected) recommend(selected, false);
    else panel.hidden = true;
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

  root.classList.add('js');
})();
