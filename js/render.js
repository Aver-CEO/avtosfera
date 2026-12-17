/* Превращает data.js в куски HTML. Один и тот же код работает
   в браузере (js/main.js) и при записи в HTML (tools/sync.mjs). */
(function (root) {
  'use strict';

  var esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };

  // Короткие слова не остаются в конце строки
  var typo = function (s) { return esc(s).replace(/(^|\s)([А-Яа-яЁё]{1,2}) /g, '$1$2&nbsp;').replace(/, (\d)/g, ',&nbsp;$1'); };

  var phone = function (d) { return esc(d.phone.text).replace(/ /g, '&nbsp;'); };

  // Подставляет адрес и телефон в тексты из data.js
  function fill(d, s) {
    return String(s || '').replace(/\{short\}/g, function () { return d.address.short; })
      .replace(/\{phone\}/g, function () { return d.phone.text; });
  }
  function street(d) { return [d.address.streetType, d.address.short].filter(Boolean).join(' '); }

  function fullAddress(d) {
    var a = d.address;
    return [a.region, a.district, a.village, street(d)].filter(Boolean).join(', ');
  }
  function hasPoint(d) { return !!(d.point && d.point.lat && d.point.lon); }

  function routeUrl(d) {
    return hasPoint(d)
      ? 'https://yandex.ru/maps/?rtext=~' + d.point.lat + '%2C' + d.point.lon + '&rtt=auto'
      : 'https://yandex.ru/maps/?text=' + encodeURIComponent(fullAddress(d));
  }
  function mapUrl(d) {
    var p = hasPoint(d) && d.point.lon + '%2C' + d.point.lat;
    return 'https://yandex.ru/map-widget/v1/?' +
      (p ? 'll=' + p + '&z=16&pt=' + p + '%2Cpm2rdm' : 'mode=search&text=' + encodeURIComponent(fullAddress(d)));
  }

  function photos(d) {
    return (d.photos || []).filter(function (p) { return d.preview || !p.primer; });
  }

  function jsonLd(d) {
    var a = d.address;
    var o = {
      '@context': 'https://schema.org',
      '@type': 'AutoRepair',
      name: d.name,
      telephone: d.phone.tel,
      address: {
        '@type': 'PostalAddress',
        addressCountry: 'RU',
        addressRegion: a.region,
        addressLocality: a.village,
        streetAddress: street(d)
      }
    };
    if (hasPoint(d)) o.geo = { '@type': 'GeoCoordinates', latitude: +d.point.lat, longitude: +d.point.lon };
    if (d.site) { o.url = d.site.replace(/\/$/, '') + '/'; o.image = o.url + 'img/og.jpg'; }
    if (d.hoursSchema) o.openingHours = d.hoursSchema;
    if (d.email) o.email = d.email;
    o.makesOffer = d.services.map(function (s) {
      return { '@type': 'Offer', itemOffered: { '@type': 'Service', name: s.title } };
    });
    return JSON.stringify(o).replace(/</g, '\\u003c');
  }

  var parts = {
    phone: function (d) { return phone(d); },
    lead: function (d) { return typo(fill(d, d.lead)); },
    short: function (d) { return esc(d.address.short); },
    place: function (d) { return esc(d.address.place); },
    address: function (d) { return typo(fullAddress(d)); },

    extras: function (d) {
      return [d.landmark, d.hours].filter(Boolean).map(function (t) {
        return '<p class="place__extra">' + esc(t) + '</p>';
      }).join('');
    },

    issues: function (d) {
      return d.issues.map(function (it, i) {
        return '<li><label class="check"><input type="checkbox" data-issue="' + i + '"><span>' + esc(it.label) + '</span></label></li>';
      }).join('');
    },

    services: function (d) {
      return Object.keys(d.groups).map(function (key) {
        var list = d.services.filter(function (s) { return s.group === key; });
        if (!list.length) return '';
        var g = d.groups[key];
        return '<div class="group"><h3 class="group__title">' + typo(g.title) + '</h3>' +
          '<p class="group__note">' + typo(g.note) + '</p><ul class="group__list">' +
          list.map(function (s) {
            return '<li class="service"><img class="service__icon" src="img/icons/' + esc(s.icon) + '.svg" alt="" width="104" height="58">' +
              '<div><h4 class="service__title">' + typo(s.title) + '</h4><p class="service__text">' + typo(s.text) + '</p></div></li>';
          }).join('') + '</ul></div>';
      }).join('');
    },

    photos: function (d) {
      var list = photos(d);
      if (!list.length) return '';
      var sample = list.some(function (p) { return p.primer; });
      return '<div class="photos__row photos__row--' + Math.min(list.length, 3) + '">' + list.map(function (p) {
        return '<img src="' + esc(p.src) + '" alt="' + esc(p.alt) + '" width="900" height="600" loading="lazy" decoding="async"' +
          (p.focus ? ' style="object-position:' + esc(p.focus) + ' 50%"' : '') + '>';
      }).join('') + '</div>' +
      (d.preview && sample && d.photosNote ? '<p class="photos__note">' + esc(d.photosNote) + '</p>' : '');
    },

    footer: function (d) {
      var items = [esc(d.name + ', ' + d.type), esc(d.address.village.replace(/^./, function (c) { return c.toUpperCase(); }) + ', ' + d.address.short),
        '<a href="tel:' + esc(d.phone.tel) + '">' + phone(d) + '</a>'];
      if (d.hours) items.push(esc(d.hours));
      if (d.owner) items.push(esc(d.owner));
      if (d.inn) items.push('ИНН ' + esc(d.inn));
      if (d.ogrnip) items.push('ОГРНИП ' + esc(d.ogrnip));
      if (d.email) items.push('<a href="mailto:' + esc(d.email) + '">' + esc(d.email) + '</a>');
      return items.map(function (t) { return '<li>' + t + '</li>'; }).join('');
    },

    // Для страницы политики
    operator: function (d) {
      var o = [d.owner, d.inn && 'ИНН ' + d.inn, d.ogrnip && 'ОГРНИП ' + d.ogrnip].filter(Boolean).join(', ');
      return esc(d.type + ' «' + d.name + '»' + (o ? ', ' + o : '') + '. Адрес: ' + fullAddress(d) + '.').replace(/, (\d)/g, ',&nbsp;$1') +
        ' Телефон: <a href="tel:' + esc(d.phone.tel) + '">' + phone(d) + '</a>.' +
        (d.email ? ' Почта: <a href="mailto:' + esc(d.email) + '">' + esc(d.email) + '</a>.' : '');
    },
    draft: function (d) {
      return d.preview ? '<p class="doc__draft">Черновик. До запуска сайта текст проверит юрист.</p>' : '';
    }
  };

  root.RENDER = { parts: parts, jsonLd: jsonLd, routeUrl: routeUrl, mapUrl: mapUrl, esc: esc, fill: fill };
})(typeof window !== 'undefined' ? window : globalThis);
