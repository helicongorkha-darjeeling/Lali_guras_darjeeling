import { SITE } from './content.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement;
// The site's own folder, so photo paths work wherever the files are hosted.
const SITE_ROOT = new URL('../', import.meta.url);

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
  const intro = $('.menu-intro');
  container.replaceChildren();
  container.hidden = !has;
  if (empty) empty.hidden = has;
  if (intro) intro.hidden = !has || !SITE.menuNote;
  if (!has) return;
  for (const cat of menu) {
    if (!cat.items || !cat.items.length) continue;
    const block = el('section', 'menu-cat');
    if (cat.items.some((i) => i.price)) block.classList.add('has-prices');
    block.append(el('h3', 'menu-cat-title', cat.category));
    const list = el('ul', 'menu-items');
    for (const item of cat.items) {
      const row = el('li', 'menu-item');
      const name = el('span', 'menu-name');
      if (typeof item.veg === 'boolean') name.append(vegMark(item.veg));
      const label = el('span', 'menu-label', item.name);
      if (item.note) label.append(el('small', 'menu-note', item.note));
      name.append(label);
      row.append(name);
      if (item.price) row.append(el('span', 'menu-leader'), el('span', 'menu-price', item.price));
      list.append(row);
    }
    block.append(list);
    container.append(block);
  }
}

export function renderFacts(list = $('#facts'), facts = SITE.facts) {
  if (!list) return;
  list.replaceChildren(...(facts || []).map((f) => {
    const li = el('li');
    li.append(el('span', 'lamp'), document.createTextNode(f));
    li.firstChild.setAttribute('aria-hidden', 'true');
    return li;
  }));
  list.hidden = !(facts && facts.length);
}

export function renderGallery(strip = $('#gallery-strip'), photos = SITE.gallery) {
  const section = $('#gallery');
  const has = Array.isArray(photos) && photos.length > 0;
  if (section) section.hidden = !has;
  strip.replaceChildren();
  for (const p of has ? photos : []) {
    const fig = el('figure', 'shot');
    const img = el('img');
    img.src = new URL(p.src.replace(/^\//, ''), SITE_ROOT).href;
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

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

function hasWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch { return false; }
}

function noWebGL(reason) {
  if (reason) console.warn('3D scenes are off:', reason);
  root.classList.add('no-webgl');
  root.classList.remove('webgl-on');
}

/** Run start/stop as an element enters and leaves the screen, and when the tab hides. */
function whileVisible(element, scene) {
  let onScreen = false;
  const sync = () => (onScreen && !document.hidden ? scene.start() : scene.stop());
  new IntersectionObserver((entries) => { onScreen = entries[0].isIntersecting; sync(); }).observe(element);
  document.addEventListener('visibilitychange', sync);
}

async function startHero() {
  const hero = $('.hero');
  const canvas = $('#hero-canvas');
  if (!hasWebGL()) return noWebGL('no WebGL');
  let scene;
  try {
    const { initHero } = await import('./hero.js');
    scene = initHero(canvas, { reducedMotion });
  } catch (err) {
    return noWebGL(err && err.message);
  }
  root.classList.add('webgl-on');
  whileVisible(hero, scene);

  let queued = false;
  const progress = () => {
    queued = false;
    const r = hero.getBoundingClientRect();
    const run = r.height - innerHeight;
    const p = run > 0 ? Math.min(1, Math.max(0, -r.top / run)) : 0;
    hero.style.setProperty('--p', p.toFixed(4));
    scene.setScroll(p);
  };
  addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(progress); } }, { passive: true });
  addEventListener('resize', progress);
  progress();
  addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse') scene.setPointer(e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1);
  }, { passive: true });
}

function startRoomWhenNear() {
  const stage = $('.room-stage');
  const canvas = $('#room-canvas');
  if (!stage || !canvas || root.classList.contains('no-webgl')) return;
  const io = new IntersectionObserver(async (entries) => {
    if (!entries.some((e) => e.isIntersecting)) return;
    io.disconnect();
    try {
      const { initRoom } = await import('./room.js');
      const room = initRoom(canvas, SITE.ideas, { reducedMotion });
      ideaState.onFocus = (i) => room.focus(i);
      if (ideaState.index >= 0) room.focus(ideaState.index);
      whileVisible(stage, room);
    } catch (err) {
      console.warn('3D room is off:', err && err.message);
      stage.hidden = true;
    }
  }, { rootMargin: '400px 0px' });
  io.observe(stage);
}

export async function boot() {
  if (reducedMotion) root.classList.add('reduce-motion');
  fillBindings();
  renderFacts();
  renderMenu();
  renderGallery();
  renderIdeas();
  lazyMap();
  topbarState();
  await startHero();
  startRoomWhenNear();
  root.dataset.ready = '1';
}

boot();
