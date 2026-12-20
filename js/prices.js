(() => {
  'use strict';
  const list = document.querySelector('#catalog-list');
  const search = document.querySelector('#query');
  const filters = document.querySelector('.filters');
  const clear = document.querySelector('.lookup .reset');
  const empty = document.querySelector('.nothing');
  const counter = document.querySelector('#count');
  // Окончания в поисковых запросах отличаются от формы слова после «замена».
  const normalize = value => value.toLowerCase().replace(/ё/g, 'е').replace(/колодок/g, 'колодк').trim();
  const groups = Array.from(list.children, section => ({
    section,
    count: section.querySelector('.quantity'),
    rows: Array.from(section.querySelectorAll('li'), el => ({
      el, name: normalize(el.firstElementChild.textContent)
    }))
  }));
  let searching = false;
  function update() {
    const words = normalize(search.value).split(/\s+/).filter(Boolean).map(word =>
      word.length > 4 ? word.replace(/(ами|ями|ов|ей|ы|и|а|я|о|у|е)$/, '') : word);
    const active = words.length > 0;
    let total = 0;
    for (const group of groups) {
      const { section, rows } = group;
      if (active && !searching) group.wasOpen = section.open;
      let visible = 0;
      for (const row of rows) {
        row.el.hidden = !words.every(word => row.name.includes(word));
        if (!row.el.hidden) ++visible;
      }
      group.count.textContent = visible;
      section.hidden = !visible;
      if (active) section.open = !!visible;
      else if (searching) section.open = group.wasOpen;
      total += visible;
    }
    searching = active;
    clear.hidden = !search.value;
    empty.hidden = !!total;
    counter.textContent = 'Услуг: ' + total;
  }
  function selectVehicle() {
    list.dataset.vehicle = filters.querySelector('input:checked').value;
  }
  function followLink() {
    const target = document.getElementById(location.hash.slice(1));
    if (!target || !target.matches('details.category')) return;
    if (searching) { search.value = ''; update(); }
    target.open = true;
    if (target.id === 'front' || target.id === 'steering') document.querySelector('#rear').open = true;
    if (target.id === 'steering') document.querySelector('#front').open = true;
    target.scrollIntoView({ block: 'start', behavior: 'instant' });
  }
  document.querySelectorAll('.reset').forEach(button => button.addEventListener('click', () => {
    search.value = '';
    update();
    search.focus();
  }));
  search.addEventListener('input', update);
  filters.addEventListener('change', selectVehicle);
  filters.hidden = false;
  document.documentElement.classList.add('js');
  window.addEventListener('hashchange', followLink);
  window.addEventListener('pageshow', event => {
    if (!event.persisted) { selectVehicle(); update(); followLink(); }
  });
})();
