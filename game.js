'use strict';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const stage = $('#stage');
const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0];

// ---------------------------------------------------------------- saved state
const KEY = 'ice-kingdom-1';
const state = {
  look: { dress: 'teal', hair: 'waves-plum', crown: 'ice', cape: 'lilac' },
  snowman: {},           // part name -> true
  brush: 'flake',
};
try { const s = JSON.parse(localStorage.getItem(KEY)); if (s) { Object.assign(state.look, s.look); state.snowman = s.snowman || {}; state.brush = s.brush || 'flake'; } } catch (e) {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} };

// ------------------------------------------- stage: always landscape, any size
let W = 0, H = 0, turned = false;
function fit() {
  const iw = innerWidth, ih = innerHeight;
  turned = ih > iw;
  W = Math.max(iw, ih); H = Math.min(iw, ih);
  stage.style.setProperty('--w', W); stage.style.setProperty('--h', H);
  stage.style.setProperty('--gw', Math.min(W * .27, H * .372));
  stage.style.setProperty('--tw', Math.min(H * .152, (W * .94) / TRAY.length / 1.12));
  stage.style.transform = turned ? `translateX(${iw}px) rotate(90deg)` : 'none';
  stage.classList.toggle('wide', W / H > 1.78);
  stage.style.setProperty('--bw', Math.min(H * .145, (W * .94) / 11.4));
  for (const c of [fx, ice, snowC]) { const d = Math.min(devicePixelRatio || 1, 1.5); c.width = W * d; c.height = H * d; c.d = d; }
}
const pt = e => turned ? { x: e.clientY, y: innerWidth - e.clientX } : { x: e.clientX, y: e.clientY };
function box(el) { // element's box in stage coordinates
  const r = el.getBoundingClientRect();
  return turned ? { x: r.top, y: innerWidth - r.right, w: r.height, h: r.width } : { x: r.left, y: r.top, w: r.width, h: r.height };
}

// ------------------------------------------------------------------- pictures
const img = n => { const i = new Image(); i.src = `a/${n}.webp`; i.alt = ''; i.draggable = false; return i; };
const HOME = '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M8 50L46 14Q50 10 54 14L92 50Q96 56 88 57H82V84Q82 90 76 90H62V68Q62 58 50 58Q38 58 38 68V90H24Q18 90 18 84V57H12Q4 56 8 50Z" fill="#4a68d8"/></svg>';
const NOTE = '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M36 74V24L82 14V64" fill="none" stroke="#fff" stroke-width="10" stroke-linejoin="round"/><ellipse cx="25" cy="76" rx="15" ry="12" fill="#fff"/><ellipse cx="71" cy="66" rx="15" ry="12" fill="#fff"/></svg>';
const RAINBOW = '<svg viewBox="0 0 100 100" aria-hidden="true">' + ['#ff4f7b', '#ff9f3f', '#ffd23f', '#4fcf7f', '#4fa8ff', '#a070ff'].map((c, i) => `<path d="M${8 + i * 6} 72a${42 - i * 6} ${42 - i * 6} 0 0 1 ${84 - i * 12} 0" fill="none" stroke="${c}" stroke-width="6.6"/>`).join('') + '</svg>';
const speaker = off => `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M12 38H30L54 16V84L30 62H12Z" fill="#4a68d8"/>${off ? '<path d="M66 38L90 62M90 38L66 62" stroke="#ec3f88" stroke-width="9" stroke-linecap="round"/>' : '<path d="M66 36Q76 50 66 64M78 24Q98 50 78 76" fill="none" stroke="#4a68d8" stroke-width="8" stroke-linecap="round"/>'}</svg>`;
$$('.home').forEach(b => { b.innerHTML = HOME; });
$('#dance').innerHTML = NOTE;
$('#mute').innerHTML = speaker(Sound.muted);

// -------------------------------------------------------------- the snow queen
const queens = [];
class Queen {
  constructor(el) {
    this.el = el; this.i = {};
    for (const k of ['cape', 'skin', 'dress', 'trim', 'hair', 'crown']) { const i = document.createElement('img'); i.alt = ''; i.draggable = false; el.append(i); this.i[k] = i; }
    this.i.trim.src = 'a/q_trim.webp';
    el.setAttribute('role', 'img'); el.setAttribute('aria-label', 'Snow queen');
    queens.push(this); this.draw(); this.blinkLater();
  }
  draw(blink) {
    const l = state.look, set = (k, n) => { const u = n ? `a/${n}.webp` : ''; if (this.i[k].dataset.u !== u) { this.i[k].dataset.u = u; if (u) this.i[k].src = u; this.i[k].style.display = u ? '' : 'none'; } };
    set('skin', `q_skin_${blink ? 'blink' : 'open'}${l.hair.startsWith('buns') ? 'b' : ''}`);
    set('dress', 'q_dress_' + l.dress); set('hair', 'q_hair_' + l.hair);
    set('crown', l.crown && 'q_crown_' + l.crown); set('cape', l.cape && 'q_cape_' + l.cape);
  }
  blink(ms = 140) { this.draw(true); clearTimeout(this.b); this.b = setTimeout(() => this.draw(), ms); }
  blinkLater() { setTimeout(() => { if (!document.hidden) this.blink(); this.blinkLater(); }, rnd(2200, 5200)); }
  move(name, ms) { this.el.classList.remove('hop', 'cheer'); void this.el.offsetWidth; this.el.classList.add(name); clearTimeout(this.m); this.m = setTimeout(() => this.el.classList.remove(name), ms); }
  hop() { this.move('hop', 620); }
  cheer() { this.move('cheer', 1250); this.blink(700); }
}
const redrawQueens = () => queens.forEach(q => q.draw());

// ----------------------------------------------------------- floating sparkles
const fx = $('#fx'), ice = $('#ice'), snowC = $('.snow');
const PIC = {}; ['flake', 'flake2', 'star', 'flower', 'heart'].forEach(n => { PIC[n] = img(n); });
const COL = { flake: ['#fff', '#bff2ff'], star: ['#ffd84f', '#fff3b8'], flower: ['#d9a8ff', '#fff'], heart: ['#ff7fb0', '#ffd6e6'], rainbow: ['#ff4f7b', '#ff9f3f', '#ffd23f', '#4fcf7f', '#4fa8ff', '#a070ff'] };
const stamp = (c, i, ...a) => { if (i.naturalWidth) c.drawImage(i, ...a); };
let parts = [];
function glint(c, x, y, r) { // four-pointed twinkle
  const q = r * .16; c.beginPath(); c.moveTo(x, y - r); c.quadraticCurveTo(x + q, y - q, x + r, y); c.quadraticCurveTo(x + q, y + q, x, y + r); c.quadraticCurveTo(x - q, y + q, x - r, y); c.quadraticCurveTo(x - q, y - q, x, y - r); c.fill();
}
function emit(x, y, o = {}) {
  if (parts.length > 260) parts.splice(0, 20);
  parts.push({ x, y, vx: rnd(-.08, .08) * H, vy: rnd(-.12, .03) * H, g: .10 * H, r: H * .02, a: rnd(0, 6), va: rnd(-2, 2), life: rnd(1, 1.9), t: 0, ...o });
}
const kinds = b => b === 'flake' ? ['flake', 'flake2'] : b === 'rainbow' ? ['flake', 'star', 'flower', 'heart'] : [b];
function burst(x, y, n = 14, brush = 'flake', power = 1) {
  for (let i = 0; i < n; i++) {
    const a = rnd(0, 6.283), v = rnd(.15, .62) * H * power;
    emit(x, y, { vx: Math.cos(a) * v, vy: Math.sin(a) * v - .1 * H, g: .35 * H, r: rnd(.018, .05) * H, pic: Math.random() < .55 ? pick(kinds(brush)) : null, col: pick(COL[brush]), drag: 1.6 });
  }
}
function drawParts(c, dt) {
  parts = parts.filter(p => (p.t += dt) < p.life);
  for (const p of parts) {
    const k = p.drag ? Math.exp(-p.drag * dt) : 1; p.vx *= k; p.vy = p.vy * k + p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.va * dt;
    const f = p.t / p.life, s = Math.min(1, p.t * 9) * (f > .6 ? (1 - f) / .4 : 1), r = p.r * s;
    if (r < .5) continue;
    c.save(); c.translate(p.x, p.y);
    if (p.pic) { c.rotate(p.a); stamp(c, PIC[p.pic], -r, -r, r * 2, r * 2); } else { c.rotate(Math.sin(p.a) * .3); c.fillStyle = p.col || '#fff'; glint(c, 0, 0, r * .8); }
    c.restore();
  }
}

// ----------------------------------------------------------------- ice magic
let trails = [], held = new Map();
function frost(c, dt) { // glowing ribbons that linger, then melt away
  trails = trails.filter(t => t.live || (t.fade -= dt / 5) > 0);
  c.lineCap = c.lineJoin = 'round';
  for (const t of trails) {
    const p = t.p; if (p.length < 2) continue;
    const path = () => { c.beginPath(); c.moveTo(p[0].x, p[0].y); for (let i = 1; i < p.length - 1; i++) c.quadraticCurveTo(p[i].x, p[i].y, (p[i].x + p[i + 1].x) / 2, (p[i].y + p[i + 1].y) / 2); c.lineTo(p.at(-1).x, p.at(-1).y); };
    path();
    if (t.brush === 'rainbow') {
      const cs = COL.rainbow; c.globalAlpha = .8 * t.fade;
      cs.forEach((col, i) => { c.save(); c.translate(0, (i - 2.5) * H * .013); path(); c.strokeStyle = col; c.lineWidth = H * .0145; c.stroke(); c.restore(); });
    } else {
      const col = { flake: '#7fdcff', star: '#ffc93d', flower: '#c08cff', heart: '#ff6fa5' }[t.brush];
      c.strokeStyle = col; c.globalAlpha = .22 * t.fade; c.lineWidth = H * .11; c.stroke();
      c.globalAlpha = .38 * t.fade; c.lineWidth = H * .055; c.stroke();
      c.strokeStyle = '#fff'; c.globalAlpha = .95 * t.fade; c.lineWidth = H * .016; c.stroke();
    }
  }
  c.globalAlpha = 1;
  for (const t of trails) for (const s of t.s) { // crystals that grow along the ribbon
    s.t += dt; const r = s.r * Math.min(1, 1.15 - Math.exp(-s.t * 7)) * Math.min(1, t.fade * 2.2); if (r < 1) continue;
    c.save(); c.translate(s.x, s.y); c.rotate(s.a + s.t * .25); c.globalAlpha = Math.min(1, t.fade * 2); stamp(c, PIC[s.pic], -r, -r, r * 2, r * 2); c.restore();
  }
  for (const h of held.values()) { // hold still and a big one grows
    h.still += dt; if (h.still < .28) continue;
    h.grow = Math.min(1, h.grow + dt / 1.6); const r = H * (.05 + .15 * h.grow);
    const g = c.createRadialGradient(h.x, h.y, 0, h.x, h.y, r * 1.5); g.addColorStop(0, 'rgba(190,240,255,.75)'); g.addColorStop(1, 'rgba(120,200,255,0)');
    c.fillStyle = g; c.fillRect(h.x - r * 1.5, h.y - r * 1.5, r * 3, r * 3);
    c.save(); c.translate(h.x, h.y); c.rotate(h.still * 1.4); stamp(c, PIC[h.pic], -r, -r, r * 2, r * 2); c.restore();
    if (Math.random() < dt * 14) emit(h.x + rnd(-r, r), h.y + rnd(-r, r), { col: pick(COL[state.brush]) });
    if ((h.ring = (h.ring || 0) + dt) > .2) { h.ring = 0; Sound.chime(h.grow); }
  }
}
let lastChime = 0;
const magic = $('#magic'), qm = new Queen($('#queenMagic'));
magic.addEventListener('pointerdown', e => {
  if (e.target.closest('button')) return;
  const p = pt(e), t = { p: [p], s: [], brush: state.brush, fade: 1, live: true };
  trails.push(t); if (trails.length > 9) trails.shift();
  held.set(e.pointerId, { ...p, t, still: 0, grow: 0, dist: 0, pic: pick(kinds(state.brush)) });
  burst(p.x, p.y, 9, state.brush, .6); Sound.chime(p.x / W);
  const q = box(qm.el);
  if (p.x < q.x + q.w * .72 && p.x > q.x + q.w * .2 && p.y > q.y + q.h * .05) queenSpell();
});
let spellAt = 0;
function queenSpell() { // tap the queen: she sends snow across the whole sky
  if (performance.now() - spellAt < 1300) return; spellAt = performance.now();
  qm.cheer(); Sound.whoosh();
  for (let i = 0; i < 70; i++) emit(W * .2, H * .45, { vx: rnd(.1, 1.5) * W * .7, vy: rnd(-.95, .25) * H, g: .28 * H, drag: .9, life: rnd(1.6, 3), r: rnd(.02, .065) * H, pic: Math.random() < .7 ? pick(kinds(state.brush)) : null, col: pick(COL[state.brush]) });
}
magic.addEventListener('pointermove', e => {
  const h = held.get(e.pointerId); if (!h) return;
  for (const ev of (e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e])) {
    const p = pt(ev), d = Math.hypot(p.x - h.x, p.y - h.y); if (d < H * .012) continue;
    h.x = p.x; h.y = p.y; h.dist += d; if (d > H * .015) { h.still = 0; h.grow = 0; }
    h.t.p.push(p); if (h.t.p.length > 160) h.t.p.shift();
    if (h.dist > H * .11) { h.dist = 0; h.t.s.push({ x: p.x + rnd(-.03, .03) * H, y: p.y + rnd(-.03, .03) * H, r: rnd(.028, .058) * H, a: rnd(0, 6), t: 0, pic: pick(kinds(state.brush)) }); if (h.t.s.length > 40) h.t.s.shift(); }
    if (Math.random() < .5) emit(p.x + rnd(-.03, .03) * H, p.y, { col: pick(COL[state.brush]), pic: Math.random() < .25 ? pick(kinds(state.brush)) : null, r: rnd(.012, .026) * H });
  }
  if (performance.now() - lastChime > 105 && !h.still) { lastChime = performance.now(); Sound.chime(h.x / W); }
});
const letGo = e => { const h = held.get(e.pointerId); if (!h) return; held.delete(e.pointerId); h.t.live = false; if (h.grow > .12) { burst(h.x, h.y, 14 + h.grow * 40 | 0, state.brush, .7 + h.grow); Sound.whoosh(); qm.hop(); } };
addEventListener('pointerup', letGo); addEventListener('pointercancel', letGo);
const brushes = $('#brushes');
['flake', 'star', 'flower', 'heart', 'rainbow'].forEach(b => {
  const el = document.createElement('button'); el.setAttribute('aria-label', { flake: 'Snowflakes', star: 'Stars', flower: 'Flowers', heart: 'Hearts', rainbow: 'Rainbow' }[b]);
  if (b === 'rainbow') el.innerHTML = RAINBOW; else el.append(img(b));
  el.dataset.b = b; brushes.append(el);
  tap(el, () => { state.brush = b; save(); markBrush(); Sound.tap(); const r = box(el); burst(r.x + r.w / 2, r.y, 10, b, .7); });
});
const markBrush = () => [...brushes.children].forEach(b => b.classList.toggle('sel', b.dataset.b === state.brush));

// ------------------------------------------------------------------- snowman
// each part sits in the place it was drawn; "slot" parts replace each other
const TRAY = [['eyes'], ['nose'], ['arms'], ['buttons'], ['beanie', 'hat'], ['tophat', 'hat'], ['party', 'hat'], ['scarf1', 'scarf'], ['scarf2', 'scarf'], ['glasses']];
const LABEL = { eyes: 'Eyes', nose: 'Carrot nose', arms: 'Stick arms', buttons: 'Buttons', beanie: 'Woolly hat', tophat: 'Top hat', party: 'Party hat', scarf1: 'Blue scarf', scarf2: 'Pink scarf', glasses: 'Star glasses' };
const ORDER = ['body', 'buttons', 'arms', 'scarf1', 'scarf2', 'eyes', 'glasses', 'nose', 'beanie', 'tophat', 'party'];
const sm = $('#sm'), tray = $('#tray'), smImg = {};
function place(i, n) { const s = SPRITES[n]; i.style.cssText = `left:${s[0] * 100}%;top:${s[1] * 100}%;width:${s[2] * 100}%;height:${s[3] * 100}%`; }
function buildSnowman() {
  ORDER.forEach((n, z) => { const i = img('s_' + n); place(i, n); i.style.zIndex = z; smImg[n] = i; sm.append(i); });
  TRAY.forEach(([n]) => { const b = document.createElement('button'); b.setAttribute('aria-label', LABEL[n]); b.append(img(n === 'arms' ? 't_arms' : 's_' + n)); b.dataset.n = n; tray.append(b); b.addEventListener('pointerdown', e => grab(e, n, b)); b.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') toggle(n); }); });
  drawSnowman();
}
function drawSnowman() {
  for (const n of ORDER) smImg[n].style.display = n === 'body' || state.snowman[n] ? '' : 'none';
  [...tray.children].forEach(b => b.classList.toggle('used', !!state.snowman[b.dataset.n]));
  $('#dance').classList.toggle('ready', Object.keys(state.snowman).length >= 4);
}
function centre(n) { const b = box(sm), s = SPRITES[n]; return { x: b.x + (s[0] + s[2] / 2) * b.w, y: b.y + (s[1] + s[3] / 2) * b.h }; }
function wear(n) {
  const slot = TRAY.find(t => t[0] === n)[1];
  if (slot) TRAY.forEach(t => { if (t[1] === slot) delete state.snowman[t[0]]; });
  state.snowman[n] = true; save(); drawSnowman();
  const i = smImg[n]; i.classList.remove('new'); void i.offsetWidth; i.classList.add('new');
  const c = centre(n); burst(c.x, c.y, 16, pick(['flake', 'star']), .7); Sound.pop(); setTimeout(Sound.sparkle, 120); wiggle();
}
function toggle(n) { if (state.snowman[n]) { delete state.snowman[n]; save(); drawSnowman(); Sound.off(); } else wear(n); }
function wiggle() { if (sm.classList.contains('dancing')) return; sm.classList.remove('wig'); void sm.offsetWidth; sm.classList.add('wig'); }
const drags = new Map();
function grab(e, n, b) {
  e.preventDefault(); if (drags.has(e.pointerId)) return;
  const p = pt(e), had = !!state.snowman[n];
  const bb = box(sm), s = SPRITES[n], f = img('s_' + n); f.className = 'drag';
  // offsetHeight ignores any dance or wiggle in progress
  const sw = sm.offsetWidth * s[2], sh = sm.offsetHeight * s[3];
  f.style.width = sw + 'px'; f.style.height = sh + 'px'; stage.append(f);
  const ghost = smImg[n]; if (!had) { ghost.style.display = ''; ghost.classList.remove('new'); ghost.classList.add('ghost'); }
  const d = { n, f, sw, sh, p0: p, p, had, ghost, moved: 0, t: performance.now() }; drags.set(e.pointerId, d); follow(d); Sound.pop();
}
function follow(d) { d.f.style.left = d.p.x - d.sw / 2 + 'px'; d.f.style.top = d.p.y - d.sh * .62 + 'px'; }
addEventListener('pointermove', e => { const d = drags.get(e.pointerId); if (!d) return; d.p = pt(e); d.moved = Math.max(d.moved, Math.hypot(d.p.x - d.p0.x, d.p.y - d.p0.y)); follow(d); if (Math.random() < .3) emit(d.p.x, d.p.y, { col: '#fff', r: H * .016 }); });
function drop(e) {
  const d = drags.get(e.pointerId); if (!d) return; drags.delete(e.pointerId);
  d.ghost.classList.remove('ghost'); drawSnowman();
  const tapped = d.moved < H * .035, onHim = d.p.y < box(tray).y;
  if (tapped && d.had) { d.f.remove(); toggle(d.n); return; }
  if (e.type === 'pointercancel' || (!tapped && !onHim)) { d.f.remove(); Sound.off(); return; }
  if (d.had) { d.f.remove(); wear(d.n); return; }
  const c = centre(d.n); // fly into place from wherever it was let go
  const a = d.f.animate([{ left: d.f.style.left, top: d.f.style.top }, { left: c.x - d.sw / 2 + 'px', top: c.y - d.sh / 2 + 'px' }], { duration: tapped ? 380 : 190, easing: 'cubic-bezier(.3,.8,.4,1)' });
  a.onfinish = () => { d.f.remove(); wear(d.n); };
}
addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
sm.addEventListener('pointerdown', e => { const p = pt(e); wiggle(); Sound.giggle(); burst(p.x, p.y, 8, 'flake', .5); });
let danceT;
function dance(on) {
  clearTimeout(danceT); sm.classList.remove('wig'); sm.classList.toggle('dancing', on); Sound.music(on ? 'dance' : 'calm');
  if (on) { danceT = setTimeout(() => { dance(false); Sound.sparkle(); }, 10500); }
}
tap($('#dance'), () => dance(!sm.classList.contains('dancing')));

// ------------------------------------------------------------------- dress up
const WARDROBE = {
  dress: ['teal', 'rose', 'lilac', 'gold', 'night', 'rainbow'],
  hair: ['waves-plum', 'braids-ice', 'buns-pink', 'braids-gold', 'waves-brown', 'buns-brown'],
  crown: ['ice', 'star', 'heart', 'flower'],
  cape: ['lilac', 'teal', 'pink', 'gold'],
};
const NAMES = { dress: 'Dresses', hair: 'Hair', crown: 'Crowns', cape: 'Capes' };
let tab = 'dress';
const qd = new Queen($('#queenDress')), tabs = $('#tabs'), options = $('#options');
for (const k of ['dress', 'crown', 'hair', 'cape']) {
  const b = document.createElement('button'); b.dataset.k = k; b.setAttribute('aria-label', NAMES[k]); b.append(img(`t_${k}_${{ dress: 'rose', crown: 'star', hair: 'braids-gold', cape: 'lilac' }[k]}`)); tabs.append(b);
  tap(b, () => { tab = k; Sound.tap(); drawWardrobe(); });
}
function drawWardrobe() {
  [...tabs.children].forEach(b => b.classList.toggle('sel', b.dataset.k === tab));
  options.replaceChildren(...WARDROBE[tab].map(v => {
    const b = document.createElement('button'); b.setAttribute('aria-label', `${NAMES[tab]}: ${v.replace('-', ' ')}`); b.append(img(`t_${tab}_${v}`)); b.dataset.v = v;
    b.classList.toggle('sel', state.look[tab] === v);
    tap(b, () => choose(v)); return b;
  }));
  options.classList.toggle('four', WARDROBE[tab].length === 4);
}
function choose(v) {
  const off = state.look[tab] === v && (tab === 'crown' || tab === 'cape'); // tap again to take it off
  state.look[tab] = off ? '' : v; save(); redrawQueens();
  [...options.children].forEach(b => b.classList.toggle('sel', b.dataset.v === state.look[tab]));
  qd.hop(); off ? Sound.off() : Sound.sparkle();
  const q = box(qd.el), y = { dress: .62, crown: .1, hair: .2, cape: .55 }[tab];
  for (let i = 0; i < (off ? 0 : 26); i++) emit(q.x + q.w * rnd(.2, .8), q.y + q.h * (y + rnd(-.14, .14)), { vy: rnd(-.22, 0) * H, r: rnd(.014, .036) * H, col: pick(['#fff', '#ffe27a', '#bff2ff', '#ffb3d1']), pic: Math.random() < .25 ? pick(['star', 'flake']) : null });
}
$('#queenDress').addEventListener('pointerdown', e => { const p = pt(e); qd.cheer(); Sound.giggle(); burst(p.x, p.y, 16, 'rainbow', .7); });

// ---------------------------------------------------------------------- home
function buildGlobes() {
  const [a, b, c, d, e, f] = $$('.globe');
  a.innerHTML = '<div class="in" style="--a:#5f8cff;--b:#1b2a86"><div class="mound"></div></div>';
  const ia = a.firstChild;
  [['flake', 22, 12, 56, 'spin 16s linear infinite'], ['star', 70, 18, 18, 'twinkle 2.2s infinite'], ['heart', 10, 46, 17, 'twinkle 2.7s infinite'], ['flower', 72, 60, 19, 'twinkle 3.1s infinite']].forEach(([n, l, t, w, an]) => { const i = img(n); i.style.cssText = `left:${l}%;top:${t}%;width:${w}%;animation:${an}`; ia.append(i); });
  b.innerHTML = '<div class="in" style="--a:#c9ecff;--b:#4aa3e8"><div class="mound"></div></div>';
  const i = img('s_full'); i.style.cssText = 'left:7%;top:8%;width:86%'; b.firstChild.append(i);
  c.innerHTML = '<div class="in" style="--a:#ffe3f0;--b:#f08bbb"><div class="mound"></div></div>';
  const q = document.createElement('div'); q.className = 'queen'; q.style.cssText = 'width:128%;left:-15%;top:3%'; c.firstChild.append(q); new Queen(q);
  d.innerHTML = '<div class="in" style="--a:#7f8dff;--b:#1c2f9a"><div class="mound"></div></div>';
  const k = img('t_castle'); k.style.cssText = 'left:9%;top:9%;width:82%'; d.firstChild.append(k);
  e.innerHTML = '<div class="in" style="--a:#ffe6c9;--b:#f59ab5"><div class="mound"></div></div>';
  const r = img('f_reindeer'); r.style.cssText = 'left:9%;top:5%;width:82%'; e.firstChild.append(r);
  f.innerHTML = '<div class="in" style="--a:#d5f6ff;--b:#58b7dd"><div class="mound"></div></div>';
  const n = img('f_bunny'); n.className = 'boo'; const v = img('drift'); v.style.cssText = 'left:-2%;top:62%;width:104%;filter:brightness(1.06)'; f.firstChild.append(n, v);
  [[a, 'P'], [b, 'T'], [c, 'R'], [d, 'B'], [e, 'O'], [f, 'G']].forEach(([el, k]) => { const base = img('globe' + k); el.prepend(base); el.append(img('globeglass')); });
}
let snow = [];
function drawSnow(c, dt) {
  if (!snow.length) snow = Array.from({ length: 60 }, () => ({ x: Math.random(), y: Math.random(), r: rnd(.003, .008), v: rnd(.03, .08), p: rnd(0, 6), pic: Math.random() < .25 }));
  c.fillStyle = '#fff';
  for (const s of snow) {
    s.y += s.v * dt; s.p += dt; if (s.y > 1.05) s.y = -.05;
    const x = (s.x + Math.sin(s.p * .7) * .01) * W, y = s.y * H, r = s.r * H; c.globalAlpha = .85;
    if (s.pic) stamp(c, PIC.flake, x - r * 3, y - r * 3, r * 6, r * 6); else { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
  }
  c.globalAlpha = 1;
}

// ------------------------------------------------------------ moving around
let scene = '', busy = false;
const enter = {}, leave = {}; // filled in by more.js
function show(n) {
  leave[scene]?.(); turn++; scene = n; $$('.scene').forEach(s => s.classList.toggle('on', s.id === n));
  parts = []; trails = []; held.clear();
  Sound.music('calm'); if (n !== 'snowman') dance(false);
  if (n === 'dress') drawWardrobe(); if (n === 'magic') { markBrush(); setTimeout(() => scene === 'magic' && queenSpell(), 500); }
  $$('.globe').forEach(g => g.classList.remove('shake'));
  enter[n]?.();
}
function go(n, wait = 0) {
  if (busy) return; busy = true;
  setTimeout(() => { $('#wipe').classList.add('on'); setTimeout(() => { show(n); $('#wipe').classList.remove('on'); busy = false; }, 300); }, wait);
}
// small hands press, slide and let go anywhere, so act on touch, not on click
function tap(el, f) {
  el.addEventListener('pointerdown', e => { e.stopPropagation(); f(e); });
  el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); f(e); } });
}
$$('.globe').forEach(g => tap(g, () => { if (busy) return; g.classList.add('shake'); Sound.whoosh(); const r = box(g); burst(r.x + r.w / 2, r.y + r.h * .4, 30, 'rainbow', 1); go(g.dataset.go, 480); }));
$$('.home').forEach(b => tap(b, () => { Sound.tap(); go('home'); }));
tap($('#mute'), () => { $('#mute').innerHTML = speaker(Sound.toggle()); Sound.tap(); });

// --------------------------------------------------------------- draw loop
let last = 0;
function clear(c) { const x = c.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height); x.scale(c.d, c.d); return x; }
let dirty = false;
function frame(t) {
  requestAnimationFrame(frame);
  const dt = Math.min(.05, (t - last) / 1000 || 0); last = t;
  if (scene === 'magic') frost(clear(ice), dt);
  if (scene === 'home') drawSnow(clear(snowC), dt);
  if (sm.classList.contains('dancing') && Math.random() < dt * 9) emit(rnd(0, W), -H * .03, { vy: H * .2, g: .06 * H, life: 3, r: rnd(.02, .04) * H, pic: pick(['flake', 'star', 'heart', 'flower']) });
  if (parts.length || dirty) { drawParts(clear(fx), dt); dirty = parts.length > 0; }
}

