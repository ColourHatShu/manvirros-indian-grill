import { MENU } from './menu-data.js';

const { gsap, ScrollTrigger, Lenis } = window;
gsap.registerPlugin(ScrollTrigger);
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const FINE_POINTER = matchMedia('(hover: hover) and (pointer: fine)').matches;

document.body.classList.add('is-loading');
$('#year').textContent = new Date().getFullYear();

// ---------------- smooth scroll ----------------
let lenis = null;
if (!REDUCED) {
  lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}
const scrollTo = (target) => (lenis ? lenis.scrollTo(target, { offset: 0, duration: 1.4 }) : $(target)?.scrollIntoView({ behavior: 'smooth' }));
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]');
  if (!a || a.getAttribute('href').length < 2) return;
  const el = $(a.getAttribute('href'));
  if (!el) return;
  e.preventDefault();
  closeDrawer();
  scrollTo(el);
});

// ---------------- shared 3D state ----------------
const pointer = { mx: 0, my: 0 };
const heroState = { intro: 0, scroll: 0, ...pointer };
const flipState = { p: 0, mx: 0 };
addEventListener('pointermove', (e) => {
  const mx = (e.clientX / innerWidth) * 2 - 1, my = (e.clientY / innerHeight) * 2 - 1;
  heroState.mx = flipState.mx = mx;
  heroState.my = my;
}, { passive: true });

// ---------------- real footage ----------------
// Play a video only while it's on screen — saves battery and bandwidth.
function playWhenVisible(v, margin = '0px') {
  new IntersectionObserver(([e]) => { e.isIntersecting ? v.play().catch(() => {}) : v.pause(); }, { rootMargin: margin }).observe(v);
}

// Hero: crossfade through a reel of real kitchen footage.
const reel = $$('.hero__reel video');
let reelI = 0;
const heroOnScreen = { v: true };
new IntersectionObserver(([e]) => {
  heroOnScreen.v = e.isIntersecting;
  e.isIntersecting ? reel[reelI].play().catch(() => {}) : reel.forEach((v) => v.pause());
}).observe($('.hero'));
reel.forEach((v) => v.addEventListener('loadedmetadata', () => { if (v.dataset.start) v.currentTime = +v.dataset.start; }, { once: true }));
reel[0].play().catch(() => {});
if (!REDUCED) {
  setInterval(() => {
    if (!heroOnScreen.v || document.hidden) return;
    const prev = reel[reelI];
    reelI = (reelI + 1) % reel.length;
    const next = reel[reelI];
    next.preload = 'auto';
    next.currentTime = +(next.dataset.start || 0);
    next.play().catch(() => {});
    next.classList.add('is-on');
    prev.classList.remove('is-on');
    setTimeout(() => prev.pause(), 1600);
  }, 7000);
}

// The Flip: real slow-motion footage, scrubbed by scroll. Seeks are chained (never more
// than one in flight) so fast scrolling stays smooth instead of queueing up stale frames.
const flipVideo = (() => {
  const src = $('#flip').dataset.video;
  if (!src) return null;
  const v = Object.assign(document.createElement('video'), { src, muted: true, playsInline: true, preload: 'auto', className: 'flip__video' });
  $('#flip3d').before(v);
  let busy = false, want = 0;
  const seek = () => {
    if (busy || !v.duration) return;
    const t = want * (v.duration - 0.05);
    if (Math.abs(v.currentTime - t) < 0.02) return;
    busy = true;
    v.currentTime = t;
  };
  v.addEventListener('seeked', () => { busy = false; seek(); });
  v.addEventListener('loadedmetadata', seek);
  v.scrubTo = (p) => { want = p; seek(); };
  return v;
})();

// Tandoor + dish cards
playWhenVisible($('.tandoor__frame video'), '200px');
$$('.dish[data-video]').forEach((card) => {
  let v;
  card.addEventListener('pointerenter', () => {
    if (!v) {
      v = Object.assign(document.createElement('video'), { src: card.dataset.video, muted: true, playsInline: true, loop: true, className: 'dish__video' });
      card.querySelector('img').after(v);
    }
    v.play().catch(() => {});
    card.classList.add('is-playing');
  });
  card.addEventListener('pointerleave', () => { v?.pause(); card.classList.remove('is-playing'); });
});

async function boot3D() {
  const test = document.createElement('canvas');
  if (!(test.getContext('webgl2') || test.getContext('webgl'))) return false;
  try {
    const [{ initHero }, { initFlip }] = await Promise.all([import('./hero3d.js'), import('./flip3d.js')]);
    initHero($('#hero3d'), heroState);
    initFlip($('#flip3d'), flipState);
    return true;
  } catch (err) {
    console.warn('3D disabled:', err);
    return false;
  }
}

// ---------------- loader → intro ----------------
$$('.loader__petals path').forEach((p, i) => p.style.setProperty('--i', i));
const counter = { v: 0 };
const countTo = (v, d) => gsap.to(counter, { v, duration: d, ease: 'power2.out', onUpdate: () => { $('#loaderCount').textContent = Math.round(counter.v); } });
countTo(70, 1.6);

const ready = Promise.all([
  boot3D().then((ok) => { if (!ok) document.documentElement.classList.add('no-webgl'); }),
  document.fonts?.ready,
  new Promise((r) => setTimeout(r, 900)),
]);
ready.then(() => {
  countTo(100, 0.5);
  const tl = gsap.timeline({ delay: 0.5, onComplete: () => document.body.classList.remove('is-loading') });
  tl.to('#loader', { clipPath: 'inset(0 0 100% 0)', duration: 1.1, ease: 'expo.inOut' })
    .set('#loader', { display: 'none' })
    .to(heroState, { intro: 1, duration: 2.4, ease: 'expo.out' }, '-=0.6')
    .from('.hero__title .word', { yPercent: 115, rotate: 6, duration: 1.3, stagger: 0.08, ease: 'expo.out' }, '<')
    .from('.hero .reveal-up', { y: 30, opacity: 0, duration: 1, stagger: 0.12, ease: 'power3.out' }, '<0.3')
    // children, not .nav itself — .nav has a CSS transform transition for hide-on-scroll
    .from('.nav > *', { y: -30, opacity: 0, duration: 0.9, stagger: 0.08, ease: 'power3.out' }, '<0.2');
  ScrollTrigger.refresh();
});
$('#loader').style.clipPath = 'inset(0 0 0% 0)';

// ---------------- nav ----------------
const nav = $('#nav');
let lastY = 0;
ScrollTrigger.create({
  start: 0, end: 'max',
  onUpdate: (self) => {
    const y = self.scroll();
    nav.classList.toggle('is-scrolled', y > 40);
    nav.classList.toggle('is-hidden', y > lastY && y > 600 && !$('#drawer').classList.contains('is-open'));
    lastY = y;
  },
});
$$('.nav__links a').forEach((a) => {
  const sec = $(a.getAttribute('href'));
  if (sec) ScrollTrigger.create({ trigger: sec, start: 'top 50%', end: 'bottom 50%', onToggle: (s) => a.classList.toggle('is-active', s.isActive) });
});
const burger = $('#burger'), drawer = $('#drawer');
function closeDrawer() {
  drawer.classList.remove('is-open');
  drawer.setAttribute('aria-hidden', 'true');
  burger.setAttribute('aria-expanded', 'false');
}
burger.addEventListener('click', () => {
  const open = !drawer.classList.contains('is-open');
  drawer.classList.toggle('is-open', open);
  drawer.setAttribute('aria-hidden', String(!open));
  burger.setAttribute('aria-expanded', String(open));
  if (open) gsap.from('#drawer > a', { y: 40, opacity: 0, stagger: 0.05, duration: 0.8, ease: 'expo.out', delay: 0.15 });
});

// ---------------- cursor, magnetic buttons, 3D tilt ----------------
if (FINE_POINTER && !REDUCED) {
  const cur = $('.cursor');
  const xTo = gsap.quickTo(cur, 'x', { duration: 0.35, ease: 'power3' });
  const yTo = gsap.quickTo(cur, 'y', { duration: 0.35, ease: 'power3' });
  addEventListener('pointermove', (e) => { xTo(e.clientX); yTo(e.clientY); });
  document.addEventListener('pointerover', (e) => cur.classList.toggle('is-hover', !!e.target.closest('a, button, .tilt, input, label')));

  $$('.magnetic').forEach((el) => {
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      gsap.to(el, { x: (e.clientX - r.left - r.width / 2) * 0.3, y: (e.clientY - r.top - r.height / 2) * 0.4, duration: 0.4 });
    });
    el.addEventListener('pointerleave', () => gsap.to(el, { x: 0, y: 0, duration: 0.8, ease: 'elastic.out(1, 0.4)' }));
  });

  document.addEventListener('pointermove', (e) => {
    const el = e.target.closest('.tilt');
    if (!el) return;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
    el.style.transform = `perspective(900px) rotateY(${(px - 0.5) * 12}deg) rotateX(${(0.5 - py) * 10}deg) scale(1.02)`;
    el.style.setProperty('--gx', `${px * 100}%`);
    el.style.setProperty('--gy', `${py * 100}%`);
  });
  document.addEventListener('pointerout', (e) => {
    const el = e.target.closest('.tilt');
    if (el && !el.contains(e.relatedTarget)) el.style.transform = '';
  });
}

// ---------------- generic reveals ----------------
if (!REDUCED) {
  // split headings into words that rise into place
  $$('.split').forEach((h) => {
    const walk = (node) => [...node.childNodes].forEach((n) => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach((w) => {
          if (!w.trim()) return frag.append(w);
          const o = document.createElement('span'), i = document.createElement('span');
          o.style.cssText = 'display:inline-block;overflow:hidden;vertical-align:top;padding-bottom:.08em';
          i.style.display = 'inline-block';
          i.className = 'w';
          i.textContent = w;
          o.append(i);
          frag.append(o);
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1) walk(n);
    });
    walk(h);
    gsap.from($$('.w', h), { yPercent: 110, duration: 1.1, stagger: 0.04, ease: 'expo.out', scrollTrigger: { trigger: h, start: 'top 85%' } });
  });
  $$('.h2:not(.split)').forEach((h) => {
    if (h.closest('.flip, .hero')) return;
    gsap.from(h, { y: 50, opacity: 0, duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: h, start: 'top 88%' } });
  });
  $$('.fade, .eyebrow').forEach((el) => {
    if (el.closest('.hero, .flip, .tandoor')) return;
    gsap.from(el, { y: 24, opacity: 0, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 90%' } });
  });
  $$('[data-parallax]').forEach((el) => {
    const k = parseFloat(el.dataset.parallax);
    gsap.fromTo(el, { yPercent: -k * 50 }, { yPercent: k * 50, ease: 'none', scrollTrigger: { trigger: el.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } });
  });
  gsap.from('.flipcard', { y: 80, rotateX: -25, opacity: 0, stagger: 0.12, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: '.qual__grid', start: 'top 80%' } });
  gsap.from('.catering__card', { y: 80, opacity: 0, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: '.catering', start: 'top 60%' } });
  gsap.from('.visit__map', { rotateY: -18, rotateX: 8, opacity: 0, duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: '.visit', start: 'top 70%' } });
  gsap.from('.footer__big', { yPercent: 40, opacity: 0, duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: '.footer', start: 'top 95%' } });
}

$$('[data-count]').forEach((el) => {
  const end = +el.dataset.count;
  ScrollTrigger.create({
    trigger: el, start: 'top 90%', once: true,
    onEnter: () => gsap.to({ v: 0 }, { v: end, duration: 2, ease: 'power2.out', onUpdate() { el.textContent = Math.round(this.targets()[0].v); } }),
  });
});

// hero scroll-away
ScrollTrigger.create({ trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true, onUpdate: (s) => { heroState.scroll = s.progress; } });
gsap.to('.hero__content', { y: -120, opacity: 0, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: '80% top', scrub: true } });

// ---------------- THE FLIP: scroll-scrubbed slow-mo "video" ----------------
const caps = $$('.flip__cap');
const capRanges = [[0, 0.13], [0.13, 0.36], [0.36, 0.78], [0.8, 1.01]];
const tcEl = $('#flipTc'), bar = $('#flipBar');
ScrollTrigger.create({
  trigger: '#flip', start: 'top top', end: 'bottom bottom', scrub: true,
  onUpdate: (s) => {
    const p = s.progress;
    flipState.p = p;
    flipVideo?.scrubTo(p);
    bar.style.transform = `scaleX(${p})`;
    // camera-style timecode of the footage position
    const frames = Math.floor(p * (flipVideo?.duration || 8) * 24);
    const pad = (n) => String(n).padStart(2, '0');
    tcEl.textContent = `00:00:${pad(Math.floor(frames / 24))}:${pad(frames % 24)}`;
    caps.forEach((c, i) => {
      const [a, b] = capRanges[i];
      const on = p >= a && p < b;
      if (on !== c._on) {
        c._on = on;
        gsap.to(c, { opacity: on ? 1 : 0, y: on ? 0 : (p < a ? 30 : -30), duration: 0.6, ease: 'power3.out', overwrite: true });
      }
    });
  },
});

// ---------------- signatures: horizontal scroll ----------------
const track = $('.sig__track');
const trackShift = () => -(track.scrollWidth - innerWidth);
gsap.to(track, {
  x: trackShift, ease: 'none',
  scrollTrigger: { trigger: '.sig', pin: '.sig__pin', start: 'top top', end: () => `+=${-trackShift()}`, scrub: 1, invalidateOnRefresh: true },
});

// ---------------- tandoor chapter ----------------
// the footage starts as a tilted 3D card and swings flat to fill the screen
if (!REDUCED) {
  gsap.fromTo('.tandoor__frame',
    { rotateX: 32, rotateY: -14, scale: 0.62, borderRadius: 32, yPercent: 6 },
    { rotateX: 0, rotateY: 0, scale: 1, borderRadius: 0, yPercent: 0, ease: 'power2.inOut',
      scrollTrigger: { trigger: '#tandoor', start: 'top bottom', end: '35% bottom', scrub: 1 } });
}
const steps = $$('.step');
ScrollTrigger.create({
  trigger: '#tandoor', start: 'top top', end: 'bottom bottom', scrub: true,
  onUpdate: (s) => {
    const p = s.progress;
    const idx = Math.min(2, Math.floor(p * 3.2));
    steps.forEach((st, i) => {
      const on = i === idx;
      if (on !== st._on) {
        st._on = on;
        gsap.to(st, { opacity: on ? 1 : 0, y: on ? 0 : (i < idx ? -40 : 40), rotateX: on ? 0 : (i < idx ? 12 : -12), duration: 0.7, ease: 'expo.out', overwrite: true });
      }
    });
  },
});

// ---------------- menu ----------------
const tabsEl = $('#menuTabs'), panel = $('#menuPanel'), search = $('#menuSearch'), vegOnly = $('#vegOnly');
let activeCat = 'all';
const total = MENU.reduce((n, c) => n + c.items.length, 0);
const tabDefs = [{ id: 'all', name: 'All', count: total }, ...MENU.map((c) => ({ id: c.id, name: c.name, count: c.items.length }))];
tabsEl.innerHTML = tabDefs.map((t) => `<button class="menu__tab" role="tab" data-cat="${t.id}" aria-selected="${t.id === activeCat}">${t.name}<small>${t.count}</small></button>`).join('');
tabsEl.addEventListener('click', (e) => {
  const b = e.target.closest('.menu__tab');
  if (!b) return;
  activeCat = b.dataset.cat;
  $$('.menu__tab', tabsEl).forEach((t) => t.setAttribute('aria-selected', String(t === b)));
  renderMenu(true);
});
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const hl = (text, q) => (q ? esc(text).replace(new RegExp(`(${q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'ig'), '<mark>$1</mark>') : esc(text));

function renderMenu(animate) {
  const q = search.value.trim().toLowerCase();
  const cats = MENU.filter((c) => q || activeCat === 'all' || c.id === activeCat);
  let html = '', shown = 0;
  for (const c of cats) {
    const items = c.items.filter(([name, , desc, flags = '']) =>
      (!vegOnly.checked || flags.includes('v')) && (!q || name.toLowerCase().includes(q) || desc.toLowerCase().includes(q)));
    if (!items.length) continue;
    shown += items.length;
    html += `<div class="menu__cat"><div class="menu__cat-head"><h3>${c.name}</h3><p>${c.blurb}</p></div><ul class="menu__list">`;
    for (const [name, price, desc, flags = ''] of items) {
      const tags = (flags.includes('v') ? '<span class="tag tag--v" title="Vegetarian">V</span>' : '')
        + (flags.includes('h') ? '<span class="tag tag--h" title="Hot">🌶</span>' : '')
        + (flags.includes('s') ? '<span class="tag tag--s" title="House favourite">★</span>' : '');
      html += `<li class="item"><div class="item__row"><span class="item__name">${hl(name, q)}${tags}</span><span class="item__dots"></span><span class="item__price">$${price.toFixed(2)}</span></div>${desc ? `<p class="item__desc">${hl(desc, q)}</p>` : ''}</li>`;
    }
    html += '</ul></div>';
  }
  panel.innerHTML = shown ? html : `<p class="menu__empty">Nothing matches “${esc(search.value)}” — but ask us, we might make it anyway.</p>`;
  if (animate && shown && !REDUCED) gsap.from($$('.item', panel).slice(0, 24), { y: 18, opacity: 0, duration: 0.6, stagger: 0.02, ease: 'power3.out' });
  ScrollTrigger.refresh();
}
let searchT;
search.addEventListener('input', () => { clearTimeout(searchT); searchT = setTimeout(() => renderMenu(true), 120); });
vegOnly.addEventListener('change', () => renderMenu(true));
renderMenu(false);

// ---------------- qualities: tap to flip on touch ----------------
$$('.flipcard').forEach((c) => c.addEventListener('click', () => c.classList.toggle('is-flipped')));

// ---------------- gallery + lightbox ----------------
// Free stock photography from Unsplash (Unsplash License — free for commercial use, hotlinking
// from images.unsplash.com is the officially supported way to use them). Swap in the
// restaurant's own photos any time: replace the id with a full URL and adjust `src()`.
const src = (id, w) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=75`;
const photos = [
  ['1610057099431-d73a1c9d2f2f', 'Tandoori chicken'], ['1603894584373-5ac82b2ae398', 'Butter chicken'],
  ['1655979284091-eea0e93405ee', 'Fresh naan'], ['1765360024331-25b63e85272e', 'Golden pakoras'],
  ['1728910107534-e04e261768ae', 'Curry in a copper handi'], ['1585937421612-70a008356fbe', 'Curries with rice'],
  ['1619581073186-5b4ae1b0caad', 'Masala chai in clay cups'], ['1589302168068-964664d93dc0', 'Chicken biryani'],
  ['1601050690597-df0568f70950', 'Samosas with green chilli'], ['1779474989201-fe2d22ff3f79', 'Tikka skewers on the grill'],
  ['1788601988466-9f361c34c6cb', 'Dal makhani with rice and flatbread'], ['1692620609860-be6717812f71', 'Rose lassi'],
  ['1705174427925-744646e72117', 'A table of curries, rice and naan'], ['1631452180539-96aca7d48617', 'Curry spread'],
  ['1565557623262-b51c2513a641', 'Curry with roti'], ['1763951718950-c536b1295213', 'Baking flatbread in a tandoor'],
  ['1626323109252-0adb3b46692b', 'Kebabs over the coals'], ['1675062521103-2163d664643d', 'Prawn curry'],
  ['1716816211590-c15a328a5ff0', 'Whole spices'], ['1751200503125-d8cb239f95ba', 'An Indian dining room'],
];
$('#galleryGrid').innerHTML = photos.map(([id, alt], i) =>
  `<button class="gallery__item" data-i="${i}" aria-label="Open photo: ${alt}"><img src="${src(id, 600)}" alt="${alt}" loading="lazy"></button>`).join('');
if (!REDUCED) gsap.from('.gallery__item', { y: 60, opacity: 0, duration: 1, stagger: 0.05, ease: 'expo.out', scrollTrigger: { trigger: '#galleryGrid', start: 'top 85%' } });

const lb = $('#lightbox'), lbImg = $('img', lb);
let lbI = 0;
const showPhoto = (i) => {
  lbI = (i + photos.length) % photos.length;
  lbImg.src = src(photos[lbI][0], 1600);
  lbImg.alt = photos[lbI][1];
  if (!REDUCED) gsap.fromTo(lbImg, { scale: 0.92, opacity: 0, rotateY: 8 }, { scale: 1, opacity: 1, rotateY: 0, duration: 0.6, ease: 'expo.out' });
};
$('#galleryGrid').addEventListener('click', (e) => {
  const b = e.target.closest('.gallery__item');
  if (!b) return;
  showPhoto(+b.dataset.i);
  lb.showModal();
  lenis?.stop();
});
lb.addEventListener('close', () => lenis?.start());
$('.lightbox__close', lb).addEventListener('click', () => lb.close());
$('.lightbox__prev', lb).addEventListener('click', () => showPhoto(lbI - 1));
$('.lightbox__next', lb).addEventListener('click', () => showPhoto(lbI + 1));
lb.addEventListener('click', (e) => { if (e.target === lb) lb.close(); });
lb.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowLeft') showPhoto(lbI - 1);
  if (e.key === 'ArrowRight') showPhoto(lbI + 1);
});

// ---------------- open / closed right now (Nanaimo time) ----------------
function updateOpen() {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Vancouver', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' })
    .formatToParts(new Date()).map((x) => [x.type, x.value]));
  const m = +parts.hour * 60 + +parts.minute;
  const LUNCH = [660, 870], DINNER = [960, 1380];
  let open = false, text, row = null;
  if (m >= LUNCH[0] && m < LUNCH[1]) { open = true; row = 'lunch'; text = 'Open now · lunch until 2:30 pm'; }
  else if (m >= DINNER[0] && m < DINNER[1]) { open = true; row = 'dinner'; text = 'Open now · until 11:00 pm'; }
  else if (m >= LUNCH[1] && m < DINNER[0]) text = 'Between services · dinner from 4:00 pm';
  else text = 'Closed now · opens 11:00 am';
  $$('[data-open-dot]').forEach((d) => d.classList.toggle('is-open', open));
  $$('[data-open-text]').forEach((t, i) => { t.textContent = i === 0 ? `${open ? 'Open now' : 'Closed now'} · Terminal Ave, Nanaimo` : text; });
  $$('.hours tr').forEach((tr) => tr.classList.toggle('is-now', tr.dataset.day === row));
}
updateOpen();
setInterval(updateOpen, 60_000);

addEventListener('load', () => ScrollTrigger.refresh());
