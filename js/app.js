import { SITE } from './content.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement;

function el(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
}

export function links(site = SITE) {
  const wa = (text) => `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(text)}`;
  return {
    tel: `tel:${site.phone}`,
    wa: wa(site.whatsappText),
    waIdea: wa(site.whatsappIdeaText),
    maps: site.mapsUrl,
  };
}

function fillBindings() {
  for (const node of $$('[data-bind]')) {
    const value = SITE[node.dataset.bind];
    if (value != null && value !== '') node.textContent = value;
  }
  const L = links();
  for (const a of $$('a[data-link]')) {
    const href = L[a.dataset.link];
    if (!href) continue;
    a.href = href;
    if (!href.startsWith('tel:')) { a.target = '_blank'; a.rel = 'noopener'; }
  }
  const year = $('#year');
  if (year) year.textContent = new Date().getFullYear();
}

function vegMark(isVeg) {
  const m = el('span', `veg-mark ${isVeg ? 'is-veg' : 'is-nonveg'}`);
  m.setAttribute('role', 'img');
  m.setAttribute('aria-label', isVeg ? 'Vegetarian' : 'Non-vegetarian');
  return m;
}

export function renderMenu(container = $('#menu-list'), menu = SITE.menu) {
  const empty = $('.menu-empty');
  const has = Array.isArray(menu) && menu.some((c) => c.items && c.items.length);
  container.replaceChildren();
  container.hidden = !has;
  if (empty) empty.hidden = has;
  if (!has) return;
  for (const cat of menu) {
    if (!cat.items || !cat.items.length) continue;
    const block = el('section', 'menu-cat');
    block.append(el('h3', 'menu-cat-title', cat.category));
    const list = el('ul', 'menu-items');
    for (const item of cat.items) {
      const row = el('li', 'menu-item');
      const name = el('span', 'menu-name');
      if (typeof item.veg === 'boolean') name.append(vegMark(item.veg));
      name.append(document.createTextNode(item.name));
      if (item.note) name.append(el('small', 'menu-note', item.note));
      row.append(name, el('span', 'menu-leader'), el('span', 'menu-price', item.price || ''));
      list.append(row);
    }
    block.append(list);
    container.append(block);
  }
}

export function renderGallery(strip = $('#gallery-strip'), photos = SITE.gallery) {
  const section = $('#gallery');
  const has = Array.isArray(photos) && photos.length > 0;
  if (section) section.hidden = !has;
  strip.replaceChildren();
  for (const p of has ? photos : []) {
    const fig = el('figure', 'shot');
    const img = el('img');
    img.src = p.src;
    img.alt = p.alt || '';
    img.loading = 'lazy';
    img.decoding = 'async';
    if (p.w && p.h) { img.width = p.w; img.height = p.h; }
    fig.append(img);
    if (p.caption) fig.append(el('figcaption', null, p.caption));
    strip.append(fig);
  }
}

const ideaState = { index: -1, onFocus: null };

export function selectIdea(i) {
  ideaState.index = i;
  $$('.idea-card').forEach((b, j) => b.setAttribute('aria-pressed', String(j === i)));
  if (ideaState.onFocus) ideaState.onFocus(i);
}

export function renderIdeas(container = $('#ideas'), ideas = SITE.ideas) {
  container.replaceChildren();
  ideas.forEach((idea, i) => {
    const b = el('button', 'idea-card');
    b.type = 'button';
    b.dataset.idea = idea.id;
    b.setAttribute('aria-pressed', 'false');
    b.append(el('span', 'idea-lamp'), el('span', 'idea-title', idea.title), el('span', 'idea-text', idea.text));
    b.addEventListener('click', () => selectIdea(i));
    container.append(b);
  });
}

function lazyMap() {
  const frame = $('.map-frame iframe');
  if (!frame || !SITE.mapsEmbed) return;
  const load = () => { if (!frame.src) frame.src = SITE.mapsEmbed; };
  if (!('IntersectionObserver' in window)) return load();
  const io = new IntersectionObserver((entries) => {
    if (entries.some((e) => e.isIntersecting)) { load(); io.disconnect(); }
  }, { rootMargin: '200px' });
  io.observe(frame);
}

function topbarState() {
  const bar = $('#topbar');
  const hero = $('.hero');
  const update = () => bar.classList.toggle('solid', hero.getBoundingClientRect().bottom < 80);
  addEventListener('scroll', update, { passive: true });
  update();
}

export async function boot() {
  fillBindings();
  renderMenu();
  renderGallery();
  renderIdeas();
  lazyMap();
  topbarState();
  root.dataset.ready = '1';
}

boot();
