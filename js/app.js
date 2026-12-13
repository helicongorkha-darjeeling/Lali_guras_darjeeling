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
    photos: site.mapsUrl,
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

const galleryState = { own: 0, google: 0 };
function syncGallery() {
  const section = $('#gallery');
  if (section) section.hidden = !(galleryState.own || galleryState.google);
}

export function renderGallery(strip = $('#gallery-strip'), photos = SITE.gallery) {
  const has = Array.isArray(photos) && photos.length > 0;
  galleryState.own = has ? photos.length : 0;
  strip.hidden = !has;
  syncGallery();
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

function loadMapsScript(key) {
  if (window.google && window.google.maps && window.google.maps.importLibrary) return Promise.resolve();
  return new Promise((resolve, reject) => {
    window.__gmReady = resolve;
    const s = document.createElement('script');
    s.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(key)}&v=weekly&loading=async&callback=__gmReady`;
    s.async = true;
    s.onerror = () => reject(new Error('Google Maps script failed to load'));
    document.head.append(s);
  });
}

/** His Google Maps photos, served by Google, each credited to the person who took it. */
export async function loadGooglePhotos(container = $('#google-photos'), { key = SITE.googleMapsKey, placeId = SITE.placeId, max = 12 } = {}) {
  if (!key || !container) return 0;
  await loadMapsScript(key);
  const { Place } = await window.google.maps.importLibrary('places');
  const place = new Place({ id: placeId });
  await place.fetchFields({ fields: ['photos'] });
  const photos = (place.photos || []).slice(0, max);
  container.replaceChildren(...photos.map((photo) => {
    const fig = el('figure', 'shot');
    const img = el('img');
    img.src = photo.getURI({ maxWidth: 1200 });
    img.alt = 'Photo of Lali Guras from Google Maps';
    img.loading = 'lazy';
    img.decoding = 'async';
    img.referrerPolicy = 'no-referrer';
    const cap = el('figcaption');
    const author = (photo.authorAttributions || [])[0];
    if (author) {
      const a = el('a', null, author.displayName);
      a.href = author.uri;
      a.target = '_blank';
      a.rel = 'noopener';
      cap.append('Photo: ', a);
    }
    fig.append(img, cap);
    return fig;
  }));
  galleryState.google = photos.length;
  container.hidden = photos.length === 0;
  const credit = $('.google-credit');
  if (credit) credit.hidden = photos.length === 0;
  syncGallery();
  return photos.length;
}

const HEX = /^#[0-9a-f]{3,8}$/i;
const hex = (v, fallback) => (HEX.test(v || '') ? v : fallback);

/** A little drawing of a room in its real colours, used until there's a photo. */
function roomDrawing(r) {
  const wall = hex(r.wall, '#7D62BE'), curtain = hex(r.curtain, '#F2C230');
  const quilt = hex(r.quilt, '#D8285A'), pillow = hex(r.pillow, '#C8202F');
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 200 140');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', `Drawing of the ${r.name || 'room'}`);
  svg.innerHTML = `
    <rect width="200" height="100" fill="${wall}"/>
    <rect y="100" width="200" height="40" fill="#8A5634"/>
    <path d="M0 112h200M0 126h200" stroke="#5E3820" stroke-width="1.5"/>
    <rect x="122" y="18" width="46" height="40" fill="#1E2758"/>
    <path d="M122 50l12-14 9 8 10-12 15 18z" fill="#E6ECFF"/>
    <circle cx="160" cy="26" r="3" fill="#FFF6D8"/>
    <rect x="112" y="12" width="14" height="56" rx="3" fill="${curtain}"/>
    <rect x="164" y="12" width="14" height="56" rx="3" fill="${curtain}"/>
    <rect x="110" y="9" width="70" height="6" rx="2" fill="${curtain}"/>
    <rect x="22" y="56" width="92" height="30" rx="4" fill="#6B3A28"/>
    <rect x="16" y="80" width="104" height="14" rx="3" fill="#FAF7F2"/>
    <rect x="16" y="86" width="104" height="18" rx="3" fill="${quilt}"/>
    <rect x="26" y="70" width="30" height="11" rx="5" fill="${pillow}"/>
    <rect x="62" y="70" width="30" height="11" rx="5" fill="${pillow}"/>
    <rect x="132" y="84" width="20" height="18" rx="2" fill="#6B3A28"/>
    <circle cx="142" cy="77" r="13" fill="#FFD27A" opacity=".25"/>
    <circle cx="142" cy="77" r="6" fill="#FFD27A"/>
    <ellipse cx="68" cy="124" rx="58" ry="8" fill="#fff" opacity=".12"/>`;
  return svg;
}

export function renderRooms(container = $('#room-cards'), rooms = SITE.rooms) {
  const section = $('#rooms');
  const has = Array.isArray(rooms) && rooms.length > 0;
  if (section) section.hidden = !has;
  if (!container) return;
  container.replaceChildren();
  for (const r of has ? rooms.filter((x) => x.wall || x.photo) : []) {
    const card = el('figure', 'room-card');
    if (r.photo) {
      const img = el('img');
      img.src = new URL(r.photo.replace(/^\//, ''), SITE_ROOT).href;
      img.alt = `${r.name} at Lali Guras`;
      img.loading = 'lazy';
      img.decoding = 'async';
      card.append(img);
    } else {
      card.append(roomDrawing(r));
    }
    const cap = el('figcaption');
    cap.append(el('strong', null, r.name), el('span', null, r.note || ''));
    card.append(cap);
    container.append(card);
  }
}

const roomState = { index: 0, onSelect: null };

export function selectRoom(i) {
  roomState.index = i;
  $$('.room-tab').forEach((b, j) => b.setAttribute('aria-pressed', String(j === i)));
  const room = SITE.rooms[i];
  if (roomState.onSelect && room) roomState.onSelect(room.id);
}

export function renderRoomTabs(container = $('#room-tabs'), rooms = SITE.rooms) {
  if (!container) return;
  container.replaceChildren();
  (rooms || []).forEach((room, i) => {
    const b = el('button', 'room-tab');
    b.type = 'button';
    b.dataset.room = room.id;
    b.setAttribute('aria-pressed', String(i === roomState.index));
    b.append(el('span', 'room-tab-name', room.name), el('span', 'room-tab-note', room.note || ''));
    b.addEventListener('click', () => selectRoom(i));
    container.append(b);
  });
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
  const stage = $('.newlook .room-stage');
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

function whenNear(element, init) {
  if (!element) return;
  const io = new IntersectionObserver((entries) => {
    if (!entries.some((e) => e.isIntersecting)) return;
    io.disconnect();
    init();
  }, { rootMargin: '400px 0px' });
  io.observe(element);
}

function startRealRoomsWhenNear() {
  if (root.classList.contains('no-webgl')) return;
  const cafeStage = $('.cafe-stage');
  const roomsStage = $('.rooms-stage');
  whenNear(cafeStage, async () => {
    try {
      const { initRealRooms } = await import('./realroom.js');
      const cafe = initRealRooms($('#cafe-canvas'), { rooms: ['cafe'], start: 'cafe', reducedMotion, apiName: '__cafe' });
      whileVisible(cafeStage, cafe);
    } catch (err) {
      console.warn('3D café is off:', err && err.message);
      cafeStage.hidden = true;
    }
  });
  whenNear(roomsStage, async () => {
    try {
      const { initRealRooms } = await import('./realroom.js');
      const ids = SITE.rooms.map((r) => r.id);
      const rooms = initRealRooms($('#rooms-canvas'), { rooms: ids, start: ids[roomState.index], reducedMotion, apiName: '__rooms' });
      roomState.onSelect = (id) => rooms.show(id);
      whileVisible(roomsStage, rooms);
    } catch (err) {
      console.warn('3D rooms are off:', err && err.message);
      noWebGL();
    }
  });
}

export async function boot() {
  if (reducedMotion) root.classList.add('reduce-motion');
  fillBindings();
  renderFacts();
  renderMenu();
  renderRooms();
  renderRoomTabs();
  renderGallery();
  renderIdeas();
  lazyMap();
  topbarState();
  await startHero();
  startRoomWhenNear();
  startRealRoomsWhenNear();
  if (SITE.googleMapsKey) {
    whenNear($('#rooms'), () => loadGooglePhotos().catch((err) => console.warn('Google photos are off:', err && err.message)));
  }
  root.dataset.ready = '1';
}

boot();
