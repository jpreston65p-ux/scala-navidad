/* =====================================================================
   SCALA Navidad · Página de inicio · «Noche de cuento» (versión 5)
   No toca el catálogo, el carrito ni los pedidos: eso lo hace app.js.

   Librerías (copias locales en assets/vendor):
     GSAP + ScrollTrigger  animaciones al cargar y al bajar (gsap.com, licencia estándar sin costo)
     Lenis                 desplazamiento suave con mouse (MIT, darkroom.engineering)
     canvas-confetti       lluvia de estrellas al abrir el regalo o añadir una tarjeta (ISC)
   Si alguna no carga, la página funciona igual, solo que sin ese efecto.

   Índice
     1. Ayudantes
     2. Cuenta regresiva
     3. Sonidos: campanitas y cascabeles («Noche de Paz»)
     4. Las 20 tarjetas (cordel y cuadrícula) y sus precios
     5. Cordel con luces que suenan
     6. Nieve suave, chispas y trineo
     7. Pestañas «Animadas» y «Con imagen»
     8. El regalo de la portada que se abre
     9. Cabecera, menú y barra de celulares
    10. Ventanas: foco, tecla Escape y bloqueo del fondo
    11. El carrito salta (y llueven estrellas) al añadir
    12. Animaciones con GSAP: entrada, paralaje, cordel y sendero
   ===================================================================== */
(() => {
'use strict';

/* ---------- 1. Ayudantes ---------- */
const byId = id => document.getElementById(id);
const put = (id, html) => { const n = byId(id); if (n) n.innerHTML = html; };
const rand = (a, b) => a + Math.random() * (b - a);
const root = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
const G = window.gsap, ST = window.ScrollTrigger;
const motion = !reduced && !!G && !!ST;
let lenis = null;
function toast(msg){ // usa el mismo aviso que app.js
  const t = byId('toast'); if (!t) return;
  t.textContent = msg; t.classList.add('visible');
  clearTimeout(toast.timer); toast.timer = setTimeout(() => t.classList.remove('visible'), 3400);
}
function burst(x, y, o = {}){ // lluvia de estrellas de colores
  if (reduced || typeof window.confetti !== 'function') return;
  window.confetti(Object.assign({
    origin: { x: x / innerWidth, y: y / innerHeight }, particleCount: 60, spread: 80, startVelocity: 32,
    gravity: .9, ticks: 220, scalar: 1, zIndex: 350, disableForReducedMotion: true,
    colors: ['#ffc44d', '#ffffff', '#e5243b', '#36c27a', '#56b2ff'], shapes: ['star', 'circle']
  }, o));
}
function scrollToEl(el){
  if (!el) return;
  if (lenis) lenis.scrollTo(el, { offset: -80 });
  else el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
}
if (!motion) { root.classList.remove('intro'); root.classList.add('no-motion'); }

/* ---------- 2. Cuenta regresiva a Nochebuena ---------- */
function updateCountdown(){
  const now = new Date(), y = now.getFullYear(), m = now.getMonth(), d = now.getDate();
  let text;
  if (m === 11 && d === 24) text = '¡Hoy es Nochebuena!';
  else if (m === 11 && d === 25) text = '¡Feliz Navidad!';
  else if (m === 11 && d > 25) text = `¡Ya casi llega el ${y + 1}!`;
  else if (m === 0 && d <= 6) text = `¡Feliz año nuevo ${y}!`;
  else { const days = Math.round((new Date(y, 11, 24) - new Date(y, m, d)) / 864e5); text = days === 1 ? '¡Mañana es Nochebuena!' : `Faltan ${days} días para Nochebuena`; }
  const n = byId('countdownText'); if (n) n.textContent = text;
  put('nextYear', String(m === 0 ? y : y + 1));
}
updateCountdown(); setInterval(updateCountdown, 36e5);

/* ---------- 3. Sonidos: campanitas («Noche de Paz») y cascabeles ---------- */
const NOTAS = [392, 440, 392, 329.63, 392, 440, 392, 329.63, 587.33, 587.33, 493.88, 523.25, 523.25, 392, 440, 440, 523.25, 493.88, 440, 392, 440, 392, 329.63];
let audio = null, nota = 0, tocado = false;
function audioCtx(){ audio = audio || new (window.AudioContext || window.webkitAudioContext)(); if (audio.state === 'suspended') audio.resume(); return audio; }
function campanita(freq){
  try {
    const a = audioCtx(), t = a.currentTime, out = a.createGain();
    out.gain.setValueAtTime(.0001, t); out.gain.exponentialRampToValueAtTime(.2, t + .012); out.gain.exponentialRampToValueAtTime(.0001, t + 1.8); out.connect(a.destination);
    for (const [m, g] of [[1, 1], [2.01, .32], [3.03, .12], [4.2, .05]]) { const o = a.createOscillator(), gg = a.createGain(); o.type = 'sine'; o.frequency.value = freq * m; gg.gain.value = g; o.connect(gg).connect(out); o.start(t); o.stop(t + 1.9); }
  } catch {}
}
function cascabeles(){
  try {
    const a = audioCtx(), t0 = a.currentTime;
    for (let i = 0; i < 12; i++) { const t = t0 + i * .075 + Math.random() * .03;
      for (const fq of [2637, 3136, 3951]) { const o = a.createOscillator(), g = a.createGain(); o.type = 'triangle'; o.frequency.value = fq * (1 + Math.random() * .03);
        g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.045, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + .22); o.connect(g).connect(a.destination); o.start(t); o.stop(t + .25); } }
  } catch {}
}
function siguienteNota(){
  campanita(NOTAS[nota]); nota++;
  if (!tocado) { tocado = true; byId('lineHint')?.classList.add('hide'); }
  if (nota === NOTAS.length) { nota = 0; setTimeout(() => toast('¡Tocaste «Noche de Paz» completa! Qué buen oído.'), 500); }
}

/* ---------- 4. Las 20 tarjetas (se generan desde esta lista) ---------- */
const TARJETAS = [
  [2001, 'navidad_magica', 'Navidad Mágica'], [2002, 'navidad_dorada', 'Navidad Dorada'], [2003, 'feliz_navidad_pueblo', 'Feliz Navidad Gamer'],
  [2004, 'feliz_navidad_aldea', 'Aldea Nevada'], [2005, 'feliz_navidad_aldea2', 'Noche de Regalos'], [2006, 'aldea_regalo', 'Regalo Mágico'],
  [2007, 'jengibre', 'Dulce Jengibre'], [2008, 'reno', 'Reno Navideño'], [2009, 'muneco', 'Muñeco de Nieve'], [2010, 'gamer', 'Aventura Gamer'],
  [2011, 'feliz_navidad_nieve', 'Navidad de Fantasía'], [2012, 'navidad_nieve', 'Navidad de Nieve'], [2013, 'dulce_navidad', 'Dulce Navidad'],
  [2014, 'reno_alegria', 'Reno de la Alegría'], [2015, 'navidad_gigante', 'Navidad Gigante'], [2016, 'magia_traviesa', 'Magia Traviesa'],
  [2017, 'brisa_invierno', 'Brisa de Invierno'], [2018, 'noche_esperanza', 'Noche de Esperanza'], [2019, 'regalo_villa', 'Regalo de la Villa'],
  [2020, 'aventura_2', 'Aventura en la Nieve']
];
const thumb = slug => `gamer20/miniaturas/${slug}.webp`;

// Cordel: una selección variada (personajes distintos, uno junto a otro)
const LINE_PICKS = [8, 6, 7, 1, 15, 13, 9, 12, 2, 16, 4, 19, 10, 17];
const lineTrack = byId('lineTrack'), lineCord = byId('lineCord');
if (lineTrack) lineTrack.insertAdjacentHTML('beforeend', LINE_PICKS.map((i, k) => {
  const [id, slug, name] = TARJETAS[i], tilt = [-2, 1.5, -1, 2.5, -1.5, 1][k % 6];
  return `<button type="button" class="line-card" data-g20-view="${id}" style="--d:${(-k * .7).toFixed(1)}s;--s:${(4.2 + (k % 3) * .7).toFixed(1)}s;--r:${tilt}deg" aria-label="Ver la tarjeta ${name}"><img src="${thumb(slug)}" alt="" width="320" height="427" loading="lazy" decoding="async"><span class="line-name">${name}</span></button>`;
}).join(''));

// Cuadrícula de la sección «Elige tu tarjeta»
const grid = byId('cardsGrid');
const VISIBLES = 8; // al inicio se ven 8; el botón «Ver las 20» muestra el resto
if (grid) grid.innerHTML = TARJETAS.map(([id, slug, name], i) => `
  <button type="button" class="card${i >= VISIBLES ? ' is-extra' : ''}" data-g20-view="${id}" aria-label="Ver y personalizar ${name}">
    <span class="card-photo"><img src="${thumb(slug)}" alt="" width="320" height="427" loading="lazy" decoding="async">
      <span class="card-price" data-price="${id}">Bs 22</span>
      <span class="card-play"><svg class="icon"><use href="#i-play"/></svg>Verla en movimiento</span></span>
    <span class="card-name">${name}</span>
    <span class="card-cta">Personalizar</span>
  </button>`).join('');
const moreCards = byId('cardsMore');
moreCards?.addEventListener('click', () => {
  const open = grid.classList.toggle('show-all');
  moreCards.textContent = open ? 'Ver menos' : 'Ver las 20 tarjetas';
  moreCards.setAttribute('aria-expanded', String(open));
  if (open) grid.querySelector('.is-extra')?.focus({ preventScroll: true });
  else scrollToEl(byId('tarjetas'));
  if (motion) ST.refresh();
});

// Precios reales del catálogo (del servidor si está activo; si no, de la copia local)
function fillPrices(){
  const list = (typeof state !== 'undefined' && state.products && state.products.length) ? state.products : (window.SCALA_CATALOG || []);
  if (!list.length) return;
  document.querySelectorAll('[data-price]').forEach(n => { const p = list.find(x => x.id === Number(n.dataset.price)); if (p && p.price) n.textContent = 'Bs ' + Math.round(p.price); });
  const live = list.find(x => x.id === 2001), prices = list.map(x => Number(x.price)).filter(x => x > 0);
  if (live && live.price) { const t = 'Bs ' + Math.round(live.price); put('heroPrice', t); put('livePrice', t); }
  if (prices.length) put('minPrice', 'Bs ' + Math.round(Math.min(...prices)));
  const conImagen = list.filter(p => !(p.id >= 2001 && p.id <= 2020)).length; // antes decía «155» fijo
  if (conImagen) put('catalogTotal', String(conImagen));
}
fillPrices(); setTimeout(fillPrices, 1500); setTimeout(fillPrices, 5000);

/* ---------- 5. Cordel con luces: cada foco toca la siguiente nota ---------- */
const FOCOS = [['#fff1b8', '#ffc44d', '#c98a16'], ['#ffc2c9', '#ff4a5f', '#b3132a'], ['#bdf7d9', '#3ad08a', '#14824f'], ['#cfe8ff', '#56b2ff', '#1f63c4'], ['#ffd6ee', '#ff8fd0', '#c43c8f']];
const FOCO_DEFS = '<defs>' + FOCOS.map((c, i) =>
  `<radialGradient id="fg${i}" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="${c[0]}"/><stop offset=".5" stop-color="${c[1]}"/><stop offset="1" stop-color="${c[2]}"/></radialGradient>` +
  `<radialGradient id="fh${i}"><stop offset="0" stop-color="${c[1]}" stop-opacity=".9"/><stop offset=".4" stop-color="${c[1]}" stop-opacity=".35"/><stop offset="1" stop-color="${c[1]}" stop-opacity="0"/></radialGradient>`).join('') + '</defs>';
let cordW = 0;
function drawCord(){
  if (!lineTrack || !lineCord) return;
  const cards = [...lineTrack.querySelectorAll('.line-card')]; if (!cards.length) return;
  const W = lineTrack.scrollWidth; if (W === cordW) return; cordW = W;
  const pinY = cards[0].offsetTop - 12, xs = cards.map(c => c.offsetLeft + c.offsetWidth / 2), bulbs = [];
  let d = `M0 ${pinY - 18}`;
  const seg = (x0, y0, x1, y1, sag) => { const cy = Math.max(y0, y1) + sag; d += `Q${((x0 + x1) / 2).toFixed(1)} ${cy.toFixed(1)} ${x1.toFixed(1)} ${y1.toFixed(1)}`; return { x: (x0 + x1) / 2, y: .25 * y0 + .5 * cy + .25 * y1 }; };
  seg(0, pinY - 18, xs[0], pinY, 22);
  for (let i = 1; i < xs.length; i++) bulbs.push(seg(xs[i - 1], pinY, xs[i], pinY, 34));
  seg(xs[xs.length - 1], pinY, W, pinY - 18, 22);
  lineCord.setAttribute('viewBox', `0 0 ${W} 130`); lineCord.style.width = W + 'px';
  lineCord.innerHTML = FOCO_DEFS + `<path class="cord" d="${d}"/>` + bulbs.map((b, i) => {
    const c = i % FOCOS.length;
    return `<g transform="translate(${b.x.toFixed(1)} ${(b.y - 1).toFixed(1)})"><g class="bulb" style="--d:${rand(-3, 0).toFixed(2)}s;--t:${rand(1.6, 3.2).toFixed(2)}s"><g class="bulb-in"><circle class="glow" cx="0" cy="17" r="24" fill="url(#fh${c})"/><rect x="-4" y="0" width="8" height="7.5" rx="1.6" fill="#3c4566"/><ellipse cx="0" cy="17" rx="7" ry="10" fill="url(#fg${c})"/><ellipse cx="-2.4" cy="13" rx="1.7" ry="3.4" fill="#fff" opacity=".75"/></g></g></g>`;
  }).join('');
}
drawCord();
lineCord?.addEventListener('pointerdown', e => {
  const b = e.target.closest('.bulb'); if (!b) return;
  b.classList.remove('pop'); void b.getBBox(); b.classList.add('pop'); setTimeout(() => b.classList.remove('pop'), 600);
  siguienteNota();
});

/* ---------- 6. Nieve de fondo, chispas y trineo ---------- */
const sky = byId('sky'), ctx = sky && sky.getContext('2d');
const sleigh = byId('sleigh');
let W = 0, H = 0, dpr = 1, flakes = [], sparks = [], lastW = 0, rafId = 0, last = 0, paused = false;
const copoSuave = (() => { const s = document.createElement('canvas'); s.width = s.height = 64; const g = s.getContext('2d'); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.3, 'rgba(255,255,255,.9)'); gr.addColorStop(.6, 'rgba(255,255,255,.28)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return s; })();
const copoCristal = (() => { const s = document.createElement('canvas'); s.width = s.height = 64; const g = s.getContext('2d'); g.translate(32, 32); g.strokeStyle = '#fff'; g.lineCap = 'round'; g.lineWidth = 3.4; g.shadowColor = 'rgba(255,255,255,.9)'; g.shadowBlur = 5; for (let i = 0; i < 6; i++) { g.rotate(Math.PI / 3); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -25); g.moveTo(0, -14); g.lineTo(-7, -21); g.moveTo(0, -14); g.lineTo(7, -21); g.moveTo(0, -6); g.lineTo(-4, -10); g.moveTo(0, -6); g.lineTo(4, -10); g.stroke(); } return s; })();
const makeFlake = () => { const z = Math.random(); return { x: Math.random() * W, y: Math.random() * H, z, r: .7 + z * z * 2.4, vy: 12 + z * 34 + rand(0, 8), sw: rand(4, 14), sp: rand(.5, 1.4), ph: rand(0, 6.28), a: .3 + z * .55, c: Math.random() < .2, rot: rand(0, 6.28), vr: rand(-1.2, 1.2) }; };
function sizeSky(){
  if (!sky) return;
  dpr = Math.min(1.5, devicePixelRatio || 1);
  const w = Math.round(innerWidth * dpr), h = Math.round(innerHeight * dpr);
  if (w === W && h === H) return;
  W = w; H = h; sky.width = W; sky.height = H;
  // En celulares la barra del navegador cambia la altura al bajar: solo se rehace la nieve si cambia el ancho
  if (!flakes.length || Math.abs(innerWidth - lastW) > 40) { lastW = innerWidth; flakes = Array.from({ length: Math.round(Math.min(70, innerWidth / 16)) }, makeFlake); }
}
function estrella(x, y, r){ ctx.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, rr = i % 2 ? r * .32 : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } ctx.closePath(); ctx.fill(); }
function spark(x, y, o = {}){ sparks.push({ x, y, vx: o.vx ?? rand(-30, 30), vy: o.vy ?? rand(-20, 50), life: 0, max: o.max ?? rand(.6, 1.1), r: o.r ?? rand(3, 7), c: o.c ?? (Math.random() < .55 ? '#ffe27a' : '#ffffff'), star: o.star ?? Math.random() < .6 }); }
function frame(ts){
  rafId = 0; if (paused) return;
  const dt = Math.min(.05, last ? (ts - last) / 1000 : .016); last = ts; const t = ts / 1000;
  const wind = (Math.sin(t * .17) * 6 + Math.sin(t * .051) * 4) * .6;
  ctx.clearRect(0, 0, W, H);
  for (const p of flakes) {
    p.y += p.vy * dpr * dt; p.x += (wind * (.4 + p.z) + Math.sin(t * p.sp + p.ph) * p.sw) * dpr * dt;
    if (p.y > H + 20) { p.y = -20; p.x = Math.random() * W; }
    if (p.x < -20) p.x = W + 20; else if (p.x > W + 20) p.x = -20;
    ctx.globalAlpha = p.a;
    if (p.c) { const s = p.r * dpr * 5.2; p.rot += p.vr * dt; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.drawImage(copoCristal, -s / 2, -s / 2, s, s); ctx.restore(); }
    else { const s = p.r * dpr * 2.5; ctx.drawImage(copoSuave, p.x - s / 2, p.y - s / 2, s, s); }
  }
  if (sleigh && sleigh.classList.contains('fly') && Math.random() < .7) {
    const r = sleigh.getBoundingClientRect();
    if (r.right > 0 && r.left < innerWidth && r.bottom > 0 && r.top < innerHeight) spark((r.left + r.width * .08) * dpr, (r.top + r.height * .8) * dpr, { vx: rand(-60, -20), vy: rand(-10, 30), max: rand(.8, 1.4) });
  }
  for (let i = sparks.length - 1; i >= 0; i--) {
    const p = sparks[i]; p.life += dt; if (p.life > p.max) { sparks.splice(i, 1); continue; }
    p.vy += 60 * dt; p.x += p.vx * dt * dpr; p.y += p.vy * dt * dpr; const k = 1 - p.life / p.max;
    ctx.globalAlpha = k; ctx.fillStyle = p.c;
    if (p.star) estrella(p.x, p.y, p.r * dpr * (.6 + k * .6)); else { ctx.beginPath(); ctx.arc(p.x, p.y, p.r * dpr * .35, 0, 6.283); ctx.fill(); }
  }
  ctx.globalAlpha = 1;
  rafId = requestAnimationFrame(frame);
}
function setSnowPaused(v){
  if (!ctx || reduced) return;
  paused = v;
  if (v) { cancelAnimationFrame(rafId); rafId = 0; }
  else if (!rafId) { last = 0; rafId = requestAnimationFrame(frame); }
}
if (ctx && !reduced) { sizeSky(); addEventListener('resize', sizeSky, { passive: true }); rafId = requestAnimationFrame(frame); }
else if (sky) sky.hidden = true;

// Papá Noel cruza delante de la luna cada ~40 segundos; si lo tocas, suenan cascabeles
if (sleigh && !reduced) {
  const volar = () => { if (document.hidden || paused || sleigh.classList.contains('fly')) return; void sleigh.offsetWidth; sleigh.classList.add('fly'); };
  sleigh.addEventListener('animationend', e => { if (e.animationName === 'volar') sleigh.classList.remove('fly'); });
  sleigh.addEventListener('click', () => {
    cascabeles(); toast('¡Jo, jo, jo! ¡Feliz Navidad!');
    const r = sleigh.getBoundingClientRect();
    for (let i = 0; i < 30; i++) spark((r.left + r.width * .3) * dpr, (r.top + r.height * .5) * dpr, { vx: rand(-200, 200), vy: rand(-220, 60), max: rand(.8, 1.5), r: rand(4, 8) });
  });
  setTimeout(volar, 3500); setInterval(volar, 40000);
}

/* ---------- 7. Pestañas «Animadas» y «Con imagen» ---------- */
const tabs = [...document.querySelectorAll('.tab[data-tab]')];
function showTab(id){
  tabs.forEach(t => {
    const on = t.dataset.tab === id;
    t.classList.toggle('is-active', on); t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1;
    const panel = byId(t.dataset.tab); if (panel) panel.hidden = !on;
  });
  if (motion) ST.refresh();
}
tabs.forEach((t, i) => {
  t.addEventListener('click', () => showTab(t.dataset.tab));
  t.addEventListener('keydown', e => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    const n = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
    showTab(n.dataset.tab); n.focus();
  });
});
// Un enlace a #tienda abre directamente la pestaña «Con imagen»
function tabFromHash(){ if (location.hash === '#tienda') { showTab('tienda'); byId('tarjetas')?.scrollIntoView(); } }
addEventListener('hashchange', tabFromHash); tabFromHash();

/* ---------- 8. El regalo de la portada se abre ---------- */
const heroWrap = byId('heroWrap'), heroRewrap = byId('heroRewrap');
let heroTimer = 0;
heroWrap?.addEventListener('click', () => {
  heroWrap.classList.add('opening'); cascabeles(); byId('heroCaption')?.classList.add('hide');
  const r = heroWrap.getBoundingClientRect();
  burst(r.left + r.width / 2, r.top + r.height * .4, { particleCount: 110, spread: 110, startVelocity: 40 });
  clearTimeout(heroTimer); heroTimer = setTimeout(() => { heroWrap.classList.add('gone'); heroRewrap.hidden = false; }, 1500);
});
heroRewrap?.addEventListener('click', () => {
  clearTimeout(heroTimer); heroWrap.classList.remove('gone'); void heroWrap.offsetWidth; heroWrap.classList.remove('opening'); heroRewrap.hidden = true;
  byId('heroCaption')?.classList.remove('hide'); heroWrap.focus();
});

/* ---------- 9. Cabecera, menú y barra de celulares ---------- */
const header = byId('header');
const onScroll = () => header?.classList.toggle('is-scrolled', scrollY > 8);
addEventListener('scroll', onScroll, { passive: true }); onScroll();

const mobileNav = byId('mobileNav'), menuBtn = byId('menuToggle');
function closeMenu(focus){ if (!mobileNav || mobileNav.hidden) return; mobileNav.hidden = true; menuBtn?.setAttribute('aria-expanded', 'false'); if (focus) menuBtn?.focus(); }
document.addEventListener('click', e => { if (mobileNav && !mobileNav.hidden && !e.target.closest('.header')) closeMenu(false); });
mobileNav?.querySelectorAll('a').forEach(a => a.addEventListener('click', () => menuBtn?.setAttribute('aria-expanded', 'false')));

// Barra «Elegir mi tarjeta» en celulares (aparece al bajar de la portada)
const bar = byId('mobileBar'), portada = byId('portada');
if (bar && portada && 'IntersectionObserver' in window) {
  new IntersectionObserver(([en]) => bar.classList.toggle('show', !en.isIntersecting), { threshold: 0 }).observe(portada);
}
// El enlace al panel del vendedor solo se ve en tu computadora
if (['localhost', '127.0.0.1', ''].includes(location.hostname)) document.querySelectorAll('[data-local-only]').forEach(n => n.hidden = false);
// Menú que marca la sección visible
const links = [...document.querySelectorAll('.nav a[href^="#"]')];
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver(entries => {
    for (const en of entries) if (en.isIntersecting) links.forEach(a => { const on = a.getAttribute('href') === '#' + en.target.id; a.classList.toggle('is-active', on); if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
  }, { rootMargin: '-45% 0px -50% 0px' });
  links.forEach(a => { const s = document.querySelector(a.getAttribute('href')); if (s) io.observe(s); });
}

/* ---------- 10. Ventanas: foco, tecla Escape y bloqueo del fondo ----------
   app.js abre y cierra las ventanas; aquí se cuida que el teclado y los lectores
   de pantalla las usen bien, y que el fondo no se mueva mientras están abiertas. */
const dialogs = [...document.querySelectorAll('.overlay, .scala-studio-overlay')];
const studio = byId('scalaStudioOverlay');
const topDialog = () => (studio && !studio.hidden) ? studio : dialogs.filter(d => !d.hidden).pop();
const focusables = el => [...el.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]),select,textarea,iframe,[tabindex]:not([tabindex="-1"])')].filter(n => !n.closest('[hidden]') && n.getClientRects().length);
let returnFocus = null;
function syncLock(){
  const open = dialogs.some(d => !d.hidden);
  if (lenis) open ? lenis.stop() : lenis.start();
  setSnowPaused(open);
}
if ('MutationObserver' in window) {
  const mo = new MutationObserver(muts => {
    const top = topDialog();
    if (top) {
      // Se recuerda desde dónde se abrió la primera ventana, para volver ahí al cerrar
      if (!returnFocus && muts.some(m => !m.target.hidden) && !dialogs.some(d => d.contains(document.activeElement))) returnFocus = document.activeElement;
      if (!top.contains(document.activeElement)) requestAnimationFrame(() => (top.querySelector('.modal-close,#scalaStudioClose') || focusables(top)[0])?.focus({ preventScroll: true }));
    } else if (returnFocus) { if (document.contains(returnFocus)) returnFocus.focus?.({ preventScroll: true }); returnFocus = null; }
    syncLock();
  });
  dialogs.forEach(d => mo.observe(d, { attributes: true, attributeFilter: ['hidden'] }));
}
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    if (studio && !studio.hidden) { byId('scalaStudioClose')?.click(); e.stopImmediatePropagation(); return; } // antes Escape no cerraba el estudio
    if (mobileNav && !mobileNav.hidden) { closeMenu(true); return; }
  }
  if (e.key !== 'Tab') return;
  const d = topDialog(); if (!d) return;
  const f = focusables(d); if (!f.length) return;
  const first = f[0], lastF = f[f.length - 1];
  if (!d.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
  else if (e.shiftKey && document.activeElement === first) { e.preventDefault(); lastF.focus(); }
  else if (!e.shiftKey && document.activeElement === lastF) { e.preventDefault(); first.focus(); }
}, true);

/* ---------- 11. El carrito salta (y llueven estrellas) cuando añades una tarjeta ---------- */
const count = byId('cartCount'), cartBtn = byId('openCart');
if (count && cartBtn && 'MutationObserver' in window) {
  let prev = count.textContent;
  new MutationObserver(() => {
    if (Number(count.textContent) > Number(prev)) {
      cartBtn.classList.remove('bump'); void cartBtn.offsetWidth; cartBtn.classList.add('bump');
      const r = cartBtn.getBoundingClientRect();
      burst(r.left + r.width / 2, r.top + r.height / 2, { particleCount: 50, spread: 70, startVelocity: 26, angle: 270, gravity: 1.1, scalar: .9 });
    }
    prev = count.textContent;
  }).observe(count, { childList: true, characterData: true, subtree: true });
}

/* ---------- 12. Animaciones con GSAP ---------- */
let resizeT = 0;
addEventListener('resize', () => { clearTimeout(resizeT); resizeT = setTimeout(() => { cordW = 0; drawCord(); }, 180); }, { passive: true });

if (!motion) return;
G.registerPlugin(ST);

// Desplazamiento suave solo con mouse o trackpad (en celulares se deja el natural)
if (window.Lenis && finePointer) {
  lenis = new window.Lenis({ lerp: .12, anchors: { offset: -80 }, prevent: n => !!(n.closest && n.closest('[data-lenis-prevent]')) });
  lenis.on('scroll', ST.update);
  G.ticker.add(t => lenis.raf(t * 1000));
  G.ticker.lagSmoothing(0);
}

// 12a. Entrada de la portada: una sola escena orquestada
const title = document.querySelector('.hero-title');
if (title) {
  const text = title.textContent.trim();
  title.setAttribute('aria-label', text);
  title.innerHTML = text.split(/\s+/).map(w => `<span class="w" aria-hidden="true"><span>${w}</span></span>`).join(' ');
}
const words = G.utils.toArray('.hero-title .w > span');
const intro = ['.hero-lead', '.hero-buttons', '.hero-chips'];
G.set(words, { yPercent: 118, rotate: 5 });
G.set(intro, { y: 26, autoAlpha: 0 });
G.set('.hero-gift-area', { y: -46, rotate: -5, autoAlpha: 0 });
G.set('.moon', { y: 60, autoAlpha: 0 });
G.set('.float-3d', { '--pop': 0 });
root.classList.remove('intro');
G.timeline({ defaults: { ease: 'power3.out' }, delay: .05 })
  .to('.moon', { y: 0, autoAlpha: 1, duration: 1.8, ease: 'power2.out' }, 0)
  .to(words, { yPercent: 0, rotate: 0, duration: 1.05, stagger: .055 }, .12)
  .to('.hero-gift-area', { y: 0, rotate: 0, autoAlpha: 1, duration: 1.3, ease: 'elastic.out(1,.6)' }, .4)
  .to(intro, { y: 0, autoAlpha: 1, duration: .8, stagger: .1 }, .55)
  .to('.float-3d', { '--pop': 1, duration: .7, stagger: .12, ease: 'back.out(2.4)' }, 1);

// 12b. Paralaje: luna, estrellas y colinas se mueven a distinta velocidad
const scene = byId('scene'), line = document.querySelector('.clothesline');
const along = (trigger, start, end) => ({ trigger, start, end, scrub: true });
G.to('.moon', { yPercent: 70, ease: 'none', scrollTrigger: along(scene, 'top top', 'bottom top') });
G.to('.stars', { yPercent: 14, ease: 'none', scrollTrigger: along(scene, 'top top', 'bottom top') });
if (line) {
  G.fromTo('.hill-far', { yPercent: 16 }, { yPercent: 0, ease: 'none', scrollTrigger: along(line, 'top bottom', 'bottom bottom') });
  G.fromTo('.hill-mid', { yPercent: 26 }, { yPercent: 0, ease: 'none', scrollTrigger: along(line, 'top bottom', 'bottom bottom') });
}

// 12c. El cordel avanza de lado mientras bajas
if (lineTrack && line) {
  const vp = lineTrack.parentElement;
  const dist = () => Math.max(0, lineTrack.scrollWidth - vp.clientWidth);
  G.fromTo(lineTrack, { x: 0 }, { x: () => -dist(), ease: 'none', scrollTrigger: { trigger: line, start: 'top bottom', end: 'bottom top', scrub: .6, invalidateOnRefresh: true } });
}

// 12d. «Cómo funciona»: el sendero se dibuja y cada paso aparece cuando llega
const reveal = byId('trailReveal');
if (reveal) G.fromTo(reveal, { strokeDasharray: 1, strokeDashoffset: 1 }, { strokeDashoffset: 0, ease: 'none', scrollTrigger: { trigger: '.steps', start: 'top 88%', end: 'top 40%', scrub: .5 } });
G.from('.step-icon img', { scale: .3, rotate: -24, autoAlpha: 0, duration: .8, stagger: .18, ease: 'back.out(2.2)', scrollTrigger: { trigger: '.steps', start: 'top 85%', once: true } });

// Recalcular cuando cargan fuentes e imágenes
document.fonts?.ready.then(() => { cordW = 0; drawCord(); ST.refresh(); });
addEventListener('load', () => { cordW = 0; drawCord(); ST.refresh(); });
})();
