// Full-menu page (menu.html). One category at a time so the page stays short;
// search and the veg filter look across every category.
import { MENU } from './menu-data.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

$('#year').textContent = new Date().getFullYear();

// mobile drawer
const burger = $('#burger'), drawer = $('#drawer');
burger.addEventListener('click', () => {
  const open = !drawer.classList.contains('is-open');
  drawer.classList.toggle('is-open', open);
  drawer.setAttribute('aria-hidden', String(!open));
  burger.setAttribute('aria-expanded', String(open));
});

const tabsEl = $('#menuTabs'), panel = $('#menuPanel'), search = $('#menuSearch'), vegOnly = $('#vegOnly');
const total = MENU.reduce((n, c) => n + c.items.length, 0);
const tabDefs = [...MENU.map((c) => ({ id: c.id, name: c.name, count: c.items.length })), { id: 'all', name: 'Everything', count: total }];

// deep links from the home page, e.g. menu.html#tandoori
let activeCat = MENU.some((c) => c.id === location.hash.slice(1)) ? location.hash.slice(1) : MENU[0].id;

tabsEl.innerHTML = tabDefs.map((t) =>
  `<button class="menu__tab" role="tab" data-cat="${t.id}" aria-selected="${t.id === activeCat}">${t.name}<small>${t.count}</small></button>`).join('');
$(`[data-cat="${activeCat}"]`, tabsEl).scrollIntoView({ inline: 'center', block: 'nearest' });

tabsEl.addEventListener('click', (e) => {
  const b = e.target.closest('.menu__tab');
  if (!b) return;
  activeCat = b.dataset.cat;
  history.replaceState(null, '', activeCat === 'all' ? location.pathname : `#${activeCat}`);
  $$('.menu__tab', tabsEl).forEach((t) => t.setAttribute('aria-selected', String(t === b)));
  render();
  const top = $('#menuTop').getBoundingClientRect().top + scrollY - 80;
  if (scrollY > top) scrollTo({ top, behavior: 'smooth' });
});

const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const hl = (text, q) => (q ? esc(text).replace(new RegExp(`(${q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'ig'), '<mark>$1</mark>') : esc(text));

function render() {
  const q = search.value.trim().toLowerCase();
  const filtering = q || vegOnly.checked;
  tabsEl.classList.toggle('is-muted', !!q);
  const cats = MENU.filter((c) => q || activeCat === 'all' || c.id === activeCat);
  let html = '', shown = 0;
  for (const c of cats) {
    const items = c.items.filter(([name, , desc, flags = '']) =>
      (!vegOnly.checked || flags.includes('v')) && (!q || name.toLowerCase().includes(q) || desc.toLowerCase().includes(q)));
    if (!items.length) continue;
    shown += items.length;
    html += `<div class="menu__cat"><div class="menu__cat-head"><h2>${c.name}</h2><p>${c.blurb}</p></div><ul class="menu__list">`;
    items.forEach(([name, price, desc, flags = ''], i) => {
      const tags = (flags.includes('v') ? '<span class="tag tag--v" title="Vegetarian">V</span>' : '')
        + (flags.includes('h') ? '<span class="tag tag--h" title="Hot">🌶</span>' : '')
        + (flags.includes('s') ? '<span class="tag tag--s" title="House favourite">★</span>' : '');
      html += `<li class="item" style="--d:${Math.min(i, 16) * 25}ms"><div class="item__row"><span class="item__name">${hl(name, q)}${tags}</span><span class="item__dots"></span><span class="item__price">$${price.toFixed(2)}</span></div>${desc ? `<p class="item__desc">${hl(desc, q)}</p>` : ''}</li>`;
    });
    html += '</ul></div>';
  }
  panel.innerHTML = shown ? html : `<p class="menu__empty">Nothing matches “${esc(search.value)}” — but ask us, we might make it anyway.</p>`;
  $('#menuCount').textContent = filtering ? `${shown} dish${shown === 1 ? '' : 'es'} found` : '';
}

let t;
search.addEventListener('input', () => { clearTimeout(t); t = setTimeout(render, 120); });
vegOnly.addEventListener('change', render);
render();
