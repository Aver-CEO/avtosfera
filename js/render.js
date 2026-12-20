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
    return String(s || '').replace(/\{hours\}/g, function () { return d.hours || ''; }).replace(/\{short\}/g, function () { return d.address.short; })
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
    if (d.site) { o.url = d.site.replace(/\/$/, '') + '/'; o.image = o.url + d.shareImage; o.logo = o.url + 'img/brand/logo-dark.svg'; }
    o.description = fill(d, d.description);
    if (d.hoursSchema) o.openingHours = d.hoursSchema;
    if (d.email) o.email = d.email;
    o.makesOffer = d.services.map(function (s) {
      return { '@type': 'Offer', itemOffered: { '@type': 'Service', name: s.title } };
    });
    return JSON.stringify(o).replace(/</g, '\\u003c');
  }

  var issueIcons = {
    "other": "M5 12h.1m6.9 0h.1m6.9 0h.1",
    "shock": "M20 2l-3 4m-9 12-4 4M14 5l5 4M5 15l5 4M14 7l-7 9m10-7-7 9M10 8l7 3m-9 0 7 3m-9 0 7 3",
    "pull": "M8 3 3 21M16 3l5 18M12 21v-4m0-4V9m0-4V3M7 14l-4-4 4-4M3 10h6",
    "wheel": "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM2 11Q12 6 22 11M3 13q7-1 7 9m4 0q0-10 7-9M14 12a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z",
    "engine": "M4 10h2l2-3h8l2 3h2l1-2h2v10h-2l-1-2h-2v3H9l-3-3H4ZM1 9v8m0-4h3m8-6V4M8 4h8",
    "smoke": "M2 14h6l2 3h5v4H8l-3-3H2zM12 13c-4-4 4-5 0-10m4 10c-4-4 4-5 0-10m4 10c-4-4 4-5 0-10",
    "temp": "M10 4a2 2 0 0 1 4 0v9a4 4 0 1 1-4 0ZM12 9v8m5-12h3m-3 4h2M2 21q2-2 5 0t5 0q2-2 5 0t5 0",
    "oil": "M2 10h3l3-3h5l4 4 5-2v3l-6 3-2 3H5v-6H2zM10 7V4M7 4h6M21 15q-3 5 0 5t0-5Z",
    "tyre": "M14 2H8C1 2 1 22 8 22h6M20 12a6 10 0 1 1-12 0 6 10 0 1 1 12 0ZM17 12a3 6 0 1 1-6 0 3 6 0 1 1 6 0ZM4 8h4m-5 4h5m-4 4h4"
};

  // Общая проверка для статической сборки и страницы с включённым JS.
  function missingFields(d) {
    var required = ['site', 'owner', 'ownerStatus', 'inn', 'email', 'operatorAddress', 'hours'];
    return required.filter(function (key) {
      return typeof d[key] !== 'string' || !d[key].trim();
    });
  }

  function ownerName(d) {
    return [d.owner, d.ownerStatus].filter(Boolean).join(', ');
  }

  var parts = {
    hours: function (d) { return esc(d.hours); },
    directions: function (d) { return esc(d.directions); },
    phone: function (d) { return phone(d); },
    price: function (d) { return typo(d.priceNote); },
    lead: function (d) { return typo(fill(d, d.lead)); },
    short: function (d) { return esc(d.address.short); },
    place: function (d) { return esc(d.address.place); },
    address: function (d) { return typo(fullAddress(d)); },

    email: function (d) {
      return d.email ? '<a href="mailto:' + esc(d.email) + '">' + esc(d.email) + '</a>' : '';
    },
    extras: function (d) {
      return [d.landmark, d.hours].filter(Boolean).map(function (t) {
        return '<p class="place__extra">' + esc(t) + '</p>';
      }).join('');
    },

    issues: function (d) {
      return d.issues.map(function (it, i) {
        var wide = it.icon === 'other' ? ' class="other"' : '';
        return '<li' + wide + '><label class="check"><input type="radio" name="issue" autocomplete="off" aria-controls="recommendation" data-issue="' + i + '">' +
          '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + issueIcons[it.icon] + '"/></svg><span>' + esc(it.label) + '</span></label></li>';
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
            var start = s.priceId && d.startPrices && d.startPrices[s.priceId];
            var amount = start ? (s.icon === 'maslo' ? 'Замена масла в двигателе · ' : '') + start : 'Уточняйте стоимость';
            return '<li class="service"' + (s.icon === 'shiny' ? ' id="tyres"' : '') + '><img loading="lazy" decoding="async" class="service__icon" src="img/icons/' + esc(s.icon) + '.svg" alt="" width="104" height="58">' +
              '<div><h4 class="service__title">' + typo(s.title) + '</h4><p class="service__text">' + typo(s.text) + '</p><p class="service__price">' + esc(amount) + '</p></div></li>';
          }).join('') + '</ul></div>';
      }).join('');
    },

    workshop: function (d) { return typo(d.workshop); },
    entrance: function (d) {
      var photo = d.entrance;
      if (!photo || !photo.src || !photo.alt) return '';
      return '<img loading="lazy" src="' + esc(photo.src) + '" alt="' + esc(photo.alt) + '">';
    },
    route: function (d) {
      return hasPoint(d) ? '<a class="btn btn--line" data-route href="' + esc(routeUrl(d)) +
        '" target="_blank" rel="noopener noreferrer">Построить маршрут</a>' : '';
    },

    footer: function (d) {
      var items = [esc(d.name + ', ' + d.type), esc(d.address.village.replace(/^./, function (c) { return c.toUpperCase(); }) + ', ' + d.address.short),
        '<a href="tel:' + esc(d.phone.tel) + '">' + phone(d) + '</a>'];
      if (d.hours) items.push(esc(d.hours));
      if (ownerName(d)) items.push(esc(ownerName(d)));
      if (d.operatorAddress) items.push('Адрес для обращений: ' + esc(d.operatorAddress));
      if (d.inn) items.push('ИНН ' + esc(d.inn));
      if (d.email) items.push('<a href="mailto:' + esc(d.email) + '">' + esc(d.email) + '</a>');
      return items.map(function (t) { return '<li>' + t + '</li>'; }).join('');
    },

    // Для политики и согласия
    operator: function (d) {
      var o = [ownerName(d), d.inn && 'ИНН ' + d.inn].filter(Boolean).join(', ');
      var identity = o ? 'Оператор: ' + o + '. ' : 'Данные оператора уточняются. ';
      var contact = d.operatorAddress ? ' Адрес для обращений: ' + d.operatorAddress + '.' : '';
      return esc(identity + d.type + ' «' + d.name + '». Адрес СТО: ' + fullAddress(d) + '.' + contact).replace(/, (\d)/g, ',&nbsp;$1') +
        ' Телефон: <a href="tel:' + esc(d.phone.tel) + '">' + phone(d) + '</a>.' +
        (d.email ? ' Почта: <a href="mailto:' + esc(d.email) + '">' + esc(d.email) + '</a>.' : '');
    },
    draft: function (d) {
      return '<p class="doc__draft">Проект документа. Требуется проверка владельцем и юристом.</p>';
    }
  };

  root.RENDER = { missingFields: missingFields, parts: parts, jsonLd: jsonLd, routeUrl: routeUrl, mapUrl: mapUrl, esc: esc, fill: fill };
})(typeof window !== 'undefined' ? window : globalThis);
