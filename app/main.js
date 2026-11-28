import { COUNTRIES } from './data.js';

const $ = (id) => document.getElementById(id);

const METRICS = {
  population: { label: 'Population', fmt: (v) => v >= 1000 ? (v / 1000).toFixed(2) + 'B' : v + 'M' },
  gdp: { label: 'GDP', fmt: (v) => '$' + (v / 1000).toFixed(2) + 'T' },
  gdpPerCapita: { label: 'GDP per capita', fmt: (v) => '$' + Math.round(v).toLocaleString('en-US') },
  lifeExpectancy: { label: 'Life expectancy', fmt: (v) => v.toFixed(1) + ' yrs' },
  area: { label: 'Land area', fmt: (v) => v.toLocaleString('en-US') + ' km²' },
};

const rows = COUNTRIES.map((c) => ({ ...c, gdpPerCapita: (c.gdp * 1e9) / (c.population * 1e6) }));

let metric = 'population';
let selected = 'Japan';
const compared = new Set(['Japan', 'Germany', 'Brazil']);
let sortKey = 'population';
let sortDir = -1;

const regionSel = $('region');
for (const r of [...new Set(rows.map((c) => c.region))].sort()) regionSel.add(new Option(r, r));

function byName(name) { return rows.find((c) => c.name === name); }

function renderHighlights() {
  const pop = [...rows].sort((a, b) => b.population - a.population)[0];
  const gdp = [...rows].sort((a, b) => b.gdpPerCapita - a.gdpPerCapita)[0];
  const life = [...rows].sort((a, b) => b.lifeExpectancy - a.lifeExpectancy)[0];
  $('h-count').textContent = rows.length;
  $('h-pop').textContent = pop.name;
  $('h-pop-note').textContent = METRICS.population.fmt(pop.population) + ' people';
  $('h-gdp').textContent = gdp.name;
  $('h-gdp-note').textContent = METRICS.gdpPerCapita.fmt(gdp.gdpPerCapita) + ' per person';
  $('h-life').textContent = life.name;
  $('h-life-note').textContent = METRICS.lifeExpectancy.fmt(life.lifeExpectancy);
}

function renderChart() {
  const top = [...rows].sort((a, b) => b[metric] - a[metric]).slice(0, 10);
  const max = top[0][metric];
  $('chart-title').textContent = METRICS[metric].label + ' by country';
  $('chart').innerHTML = top.map((c) => `
    <div class="bar-row ${c.name === selected ? 'selected' : ''}" data-name="${c.name}">
      <span class="bar-name">${c.flag} ${c.name}</span>
      <div class="bar-track"><div class="bar-fill" style="width:${Math.max(2, (c[metric] / max) * 100).toFixed(1)}%"></div></div>
      <span class="bar-val">${METRICS[metric].fmt(c[metric])}</span>
    </div>`).join('');
  document.querySelectorAll('.bar-row').forEach((el) =>
    el.addEventListener('click', () => { selected = el.dataset.name; renderAll(); }));
}

function renderDetail() {
  const c = byName(selected);
  if (!c) return;
  $('d-name').textContent = c.flag + ' ' + c.name;
  $('d-region').textContent = c.region + ' · capital ' + c.capital;
  const facts = [
    ['Population', METRICS.population.fmt(c.population)],
    ['GDP', METRICS.gdp.fmt(c.gdp)],
    ['GDP per capita', METRICS.gdpPerCapita.fmt(c.gdpPerCapita)],
    ['Life expectancy', METRICS.lifeExpectancy.fmt(c.lifeExpectancy)],
    ['Land area', METRICS.area.fmt(c.area)],
    ['Density', Math.round((c.population * 1e6) / c.area).toLocaleString('en-US') + ' / km²'],
  ];
  $('d-facts').innerHTML = facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
  $('d-note').textContent = 'Ranked #' + ([...rows].sort((a, b) => b[metric] - a[metric]).findIndex((x) => x.name === c.name) + 1) + ' by ' + METRICS[metric].label.toLowerCase() + ' among ' + rows.length + ' countries.';
}

function renderCompare() {
  const list = [...compared].map(byName).filter(Boolean);
  if (!list.length) { $('compare').innerHTML = '<p class="note">Nothing pinned yet.</p>'; return; }
  const lines = [
    ['Population', (c) => METRICS.population.fmt(c.population)],
    ['GDP', (c) => METRICS.gdp.fmt(c.gdp)],
    ['GDP / capita', (c) => METRICS.gdpPerCapita.fmt(c.gdpPerCapita)],
    ['Life exp.', (c) => METRICS.lifeExpectancy.fmt(c.lifeExpectancy)],
    ['Area', (c) => METRICS.area.fmt(c.area)],
  ];
  $('compare').innerHTML = `<table class="compare-table"><thead><tr><th></th>${list.map((c) => `<th>${c.flag} ${c.name}</th>`).join('')}</tr></thead>
    <tbody>${lines.map(([k, f]) => `<tr><td>${k}</td>${list.map((c) => `<td>${f(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
}

function renderTable() {
  const q = $('search').value.trim().toLowerCase();
  const region = regionSel.value;
  const list = rows
    .filter((c) => (!region || c.region === region) && (!q || c.name.toLowerCase().includes(q)))
    .sort((a, b) => {
      const va = a[sortKey], vb = b[sortKey];
      return (typeof va === 'string' ? va.localeCompare(vb) : va - vb) * sortDir;
    });
  $('tbody').innerHTML = list.map((c) => `<tr class="${c.name === selected ? 'selected' : ''}" data-name="${c.name}">
    <td><span class="flag">${c.flag}</span>${c.name}</td>
    <td class="num">${METRICS.population.fmt(c.population)}</td>
    <td class="num">${METRICS.gdp.fmt(c.gdp)}</td>
    <td class="num">${METRICS.gdpPerCapita.fmt(c.gdpPerCapita)}</td>
    <td class="num">${c.lifeExpectancy.toFixed(1)}</td>
    <td class="num">${c.area.toLocaleString('en-US')}</td>
    <td><input type="checkbox" data-compare="${c.name}" ${compared.has(c.name) ? 'checked' : ''} aria-label="Compare ${c.name}"></td>
  </tr>`).join('');
  $('empty').hidden = list.length > 0;
  document.querySelectorAll('#tbody tr').forEach((tr) =>
    tr.addEventListener('click', (e) => {
      if (e.target.type === 'checkbox') return;
      selected = tr.dataset.name;
      renderAll();
    }));
  document.querySelectorAll('[data-compare]').forEach((cb) =>
    cb.addEventListener('change', () => {
      if (cb.checked) compared.add(cb.dataset.compare); else compared.delete(cb.dataset.compare);
      renderCompare();
    }));
}

function renderAll() {
  renderHighlights();
  renderChart();
  renderDetail();
  renderCompare();
  renderTable();
}

$('metric').addEventListener('change', (e) => { metric = e.target.value; renderChart(); renderDetail(); });
$('search').addEventListener('input', renderTable);
regionSel.addEventListener('change', renderTable);
document.querySelectorAll('.stats th[data-key]').forEach((th) =>
  th.addEventListener('click', () => {
    const k = th.dataset.key;
    if (sortKey === k) sortDir *= -1; else { sortKey = k; sortDir = k === 'name' ? 1 : -1; }
    renderTable();
  }));

// Screenshot poses: ?shot=main|gdp|detail
const shot = new URLSearchParams(location.search).get('shot');
if (shot === 'gdp') { metric = 'gdpPerCapita'; $('metric').value = 'gdpPerCapita'; selected = 'Switzerland'; }
if (shot === 'detail') { selected = 'Japan'; metric = 'lifeExpectancy'; $('metric').value = 'lifeExpectancy'; }
renderAll();
