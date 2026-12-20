// Данные нужны только при синхронизации. В браузере остаётся готовый HTML.
export function startPrices(groups) {
  const starts = {};
  for (const job of groups.flatMap(group => group.items)) {
    if (job.status !== 'preliminary' || !job.domestic || !job.foreign) continue;
    const low = amount => Number(amount.replace(/^от /, '').split('–')[0].replace(/[ ₽]/g, ''));
    const min = Math.min(low(job.domestic), low(job.foreign));
    if (!Number.isFinite(min) || min <= 0) throw new Error('Проверьте цену ' + job.id);
    starts[job.id] = 'от ' + min.toLocaleString('ru-RU') + ' ₽';
  }
  return starts;
}

export function renderCatalog(groups, esc) {
  const ids = new Set();
  function unique(id) {
    if (!/^[a-z][a-z0-9-]*$/.test(id) || ids.has(id)) throw new Error('Проверьте ID ' + id);
    ids.add(id);
    return id;
  }
  const cell = (job, key, label) => {
    const price = job.status === 'conflict' ? null : job[key];
    return `<div class="${key}"><dt>${label}</dt><dd>${esc(price || 'Уточняйте стоимость')}</dd></div>`;
  };
  return groups.map((group, i) => {
    const rows = group.items.map(job => {
      const unit = job.unit ? ' <small>• ' + esc(job.unit) + '</small>' : '';
      return `<li id="${unique(job.id)}"><span>${esc(job.name)}${unit}</span><dl>${cell(job, 'domestic', 'Отечественные')}${cell(job, 'foreign', 'Иномарки')}</dl></li>`;
    });
    return `<details class="category" id="${unique(group.id)}">
<summary><h3><span aria-hidden="true">${String(i+1).padStart(2,'0')}</span>${esc(group.title)}</h3><span class="quantity" aria-label="Количество услуг">${rows.length}</span></summary>
<ul>${rows.join('\n')}</ul>
</details>`;
  }).join('\n');
}
