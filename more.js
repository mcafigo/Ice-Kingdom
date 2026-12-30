// Build an ice castle, feed the reindeer, snowy hide and seek
const el = (cls, parent) => { const d = document.createElement('div'); d.className = cls; parent?.append(d); return d; };
const again = (e, c) => { e.classList.remove(c); void e.offsetWidth; e.classList.add(c); };
let turn = 0; // goes up each time a screen opens
const later = (n, ms, f) => { const v = turn; setTimeout(() => { if (scene === n && turn === v) f(); }, ms); }; // only if still on that visit

// pick something up: it follows the finger; done(point, tapped) is called on letting go
const lifts = new Map();
function lift(e, node, w, h, done) {
  e.preventDefault(); if (lifts.has(e.pointerId)) return;
  node.classList.add('drag'); node.style.width = w + 'px'; node.style.height = h + 'px'; stage.append(node);
  const p = pt(e), d = { node, w, h, done, p, p0: p, moved: 0, scene }; lifts.set(e.pointerId, d); carry(d); Sound.pop();
}
function carry(d) { d.node.style.left = d.p.x - d.w / 2 + 'px'; d.node.style.top = d.p.y - d.h * .62 + 'px'; }
addEventListener('pointermove', e => { const d = lifts.get(e.pointerId); if (!d) return; d.p = pt(e); d.moved = Math.max(d.moved, Math.hypot(d.p.x - d.p0.x, d.p.y - d.p0.y)); carry(d); if (Math.random() < .3) emit(d.p.x, d.p.y, { col: '#fff', r: H * .016 }); });
function putDown(e) {
  const d = lifts.get(e.pointerId); if (!d) return; lifts.delete(e.pointerId);
  if (d.scene !== scene) { d.node.remove(); return; }
  d.done(d.p, d.moved < H * .035, e.type === 'pointercancel', d);
}
addEventListener('pointerup', putDown); addEventListener('pointercancel', putDown);
function fly(d, x, y, ms, end, shrink = 1) { // glide a carried thing to a place, then finish
  const a = d.node.animate([{ left: d.node.style.left, top: d.node.style.top }, { left: x - d.w / 2 + 'px', top: y - d.h / 2 + 'px', transform: `scale(${shrink})` }], { duration: ms, easing: 'cubic-bezier(.3,.8,.4,1)' });
  a.onfinish = () => { d.node.remove(); end(); };
}

// ---------------------------------------------------------------- ice castle
const TOWERS = ['plum', 'pink', 'teal', 'gold', 'blue'];
const TNAME = { plum: 'Purple tower', pink: 'Pink tower', teal: 'Green tower', gold: 'Orange tower', blue: 'Crystal tower' };
// where towers can stand: x in castle units from the middle, foot as part of screen height, scale, layer
const SLOTS = [[0, .685, 1.2, 1], [-3.35, .775, .92, 6], [3.35, .775, .92, 6], [-1.85, .70, 1, 2], [1.85, .70, 1, 2], [-5.5, .735, .78, 3], [5.5, .735, .78, 3]];
const castle = { slots: [], deco: [], bow: false };
try { const s = JSON.parse(localStorage.getItem('ice-kingdom-castle')); if (s) { castle.slots = SLOTS.map((_, i) => TOWERS.includes(s.slots?.[i]) ? s.slots[i] : null); castle.deco = (s.deco || []).filter(d => PIC[d[0]]).slice(-30); castle.bow = !!s.bow; } } catch (e) {}
if (castle.slots.length !== SLOTS.length) castle.slots = SLOTS.map(() => null);
const saveCastle = () => { try { localStorage.setItem('ice-kingdom-castle', JSON.stringify(castle)); } catch (e) {} };
const fort = $('#fort'), bricks = $('#bricks'), bow = $('#bow');
$('#lights').innerHTML = '<svg viewBox="0 0 100 100" aria-hidden="true"><g stroke="#fff" stroke-width="9" stroke-linecap="round">' + [0, 45, 90, 135, 180, 225, 270, 315].map(a => `<path d="M50 32V${a % 90 ? 18 : 8}" transform="rotate(${a} 50 50)"/>`).join('') + '</g><circle cx="50" cy="50" r="9" fill="#ffe27a"/></svg>';
$('#again').innerHTML = '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M78 34A34 34 0 1 0 84 56" fill="none" stroke="#4a68d8" stroke-width="11" stroke-linecap="round"/><path d="M84 12V40H56Z" fill="#4a68d8" stroke="#4a68d8" stroke-width="5" stroke-linejoin="round"/></svg>';
bow.innerHTML = '<svg viewBox="0 0 200 104" aria-hidden="true">' + COL.rainbow.map((c, i) => `<path d="M${6 + i * 6} 104a${94 - i * 6} ${94 - i * 6} 0 0 1 ${188 - i * 12} 0" fill="none" stroke="${c}" stroke-width="6.4"/>`).join('') + '</svg>';
function piece(k, x, foot, s, z) { // a tower or the gate, with its lights-on picture on top
  const d = el('piece', fort), [w, h] = SIZE[k];
  d.style.cssText = `left:calc(var(--w)*.5px + var(--cu)*${x - w * s / 2});top:calc(var(--h)*${foot}px - var(--cu)*${h * s});width:calc(var(--cu)*${w * s});height:calc(var(--cu)*${h * s});z-index:${z}`;
  d.append(img('c_' + k), img(`c_${k}_lit`)); d.lastChild.className = 'on'; return d;
}
piece('gate', 0, .765, 1, 4).addEventListener('pointerdown', e => { e.stopPropagation(); again(e.currentTarget, 'wob'); Sound.tap(); const p = pt(e); burst(p.x, p.y, 12, 'heart', .5); });
const slotEl = SLOTS.map(([x, foot, s, z], i) => { const m = el('spot', fort); m.style.cssText = `left:calc(var(--w)*.5px + var(--cu)*${x - .8 * s});top:calc(var(--h)*${foot}px - var(--cu)*${.55 * s});width:calc(var(--cu)*${1.6 * s});height:calc(var(--cu)*${.7 * s});z-index:${z}`; return { m, t: null }; });
function drawTower(i, grow) {
  const s = slotEl[i], k = castle.slots[i]; s.t?.remove(); s.t = null; s.m.style.display = k ? 'none' : '';
  if (!k) return; const [x, foot, sc, z] = SLOTS[i]; s.t = piece(k, x, foot, sc, z); if (grow) s.t.classList.add(grow);
  s.t.addEventListener('pointerdown', e => { e.stopPropagation(); setTower(i, TOWERS[(TOWERS.indexOf(castle.slots[i]) + 1) % 5], 'swap'); });
}
function setTower(i, k, how = 'grow') {
  castle.slots[i] = k; saveCastle(); drawTower(i, how); const b = slotPoint(i);
  if (how === 'grow') { Sound.rise(); burst(b.x, b.y, 22, 'flake', .8); later('castle', 420, () => { burst(b.x, b.y - H * .45 * SLOTS[i][2], 16, 'star', .6); Sound.sparkle(); }); }
  else { Sound.pop(); Sound.sparkle(); burst(b.x, b.y - H * .25, 14, 'star', .6); }
  readyLights();
}
const cu = () => H * .074;
const slotPoint = i => ({ x: W / 2 + SLOTS[i][0] * cu(), y: SLOTS[i][1] * H });
function nearest(p, empty) { let b = -1, bd = 1e9; SLOTS.forEach((_, i) => { if (empty && castle.slots[i]) return; const q = slotPoint(i), d = Math.abs(q.x - p.x) + .3 * Math.abs(q.y - p.y); if (d < bd) { bd = d; b = i; } }); return b; }
const readyLights = () => $('#lights').classList.toggle('ready', castle.slots.filter(Boolean).length >= 4);
function drawDeco() {
  fort.querySelectorAll('.deco').forEach(d => d.remove());
  castle.deco.forEach(d => { const [k, x, y] = d, n = el('deco', fort); n.append(img(k)); n.style.left = `calc(var(--w)*.5px + var(--cu)*${x - .45})`; n.style.top = `calc(var(--h)*${y}px - var(--cu)*.45)`; d.n = n; n.addEventListener('pointerdown', e => { e.stopPropagation(); castle.deco = castle.deco.filter(o => o !== d); n.remove(); saveCastle(); Sound.off(); const p = pt(e); burst(p.x, p.y, 8, k, .5); }); });
}
function addDeco(k, x, y) { castle.deco.push([k, +((x - W / 2) / cu()).toFixed(2), +(y / H).toFixed(3)]); if (castle.deco.length > 30) castle.deco.shift(); saveCastle(); drawDeco(); castle.deco.at(-1).n.classList.add('new'); Sound.pop(); Sound.sparkle(); burst(x, y, 10, k, .5); }
function drawBow() { bow.classList.toggle('on', castle.bow); $('#bricks [data-n=rainbow]').classList.toggle('used', castle.bow); }
[...TOWERS, 'star', 'heart', 'flower', 'flake', 'rainbow'].forEach(n => {
  const b = document.createElement('button'), tower = TOWERS.includes(n); b.dataset.n = n; bricks.append(b);
  b.setAttribute('aria-label', tower ? TNAME[n] : { star: 'Star', heart: 'Heart', flower: 'Flower', flake: 'Snowflake', rainbow: 'Rainbow' }[n]);
  if (n === 'rainbow') { b.innerHTML = RAINBOW; tap(b, () => { castle.bow = !castle.bow; saveCastle(); drawBow(); castle.bow ? Sound.whoosh() : Sound.off(); if (castle.bow) burst(W / 2, H * .3, 40, 'rainbow', 1.2); }); return; }
  b.append(img(tower ? 'c_' + n : n));
  const auto = p => { // a plain tap finds a place by itself
    if (tower) { const free = SLOTS.findIndex((_, i) => !castle.slots[i]); return free < 0 ? Math.random() * SLOTS.length | 0 : free; }
    const built = SLOTS.map((_, i) => i).filter(i => castle.slots[i]), i = built.length ? pick(built) : -1;
    return i < 0 ? { x: W / 2 + rnd(-2.4, 2.4) * cu(), y: H * rnd(.62, .7) } : { x: slotPoint(i).x + rnd(-.4, .4) * cu(), y: slotPoint(i).y - rnd(.8, 3.6) * SLOTS[i][2] * cu() };
  };
  b.addEventListener('keydown', e => { if (e.key !== 'Enter' && e.key !== ' ') return; e.preventDefault(); const a = auto(); tower ? setTower(a, n) : addDeco(n, a.x, a.y); });
  b.addEventListener('pointerdown', e => {
    e.stopPropagation(); const [w, h] = tower ? SIZE[n].map(v => v * cu() * .8) : [cu() * 1.1, cu() * 1.1];
    lift(e, img(tower ? 'c_' + n : n), w, h, (p, tapped, cancelled, d) => {
      if (cancelled || (!tapped && p.y > box(bricks).y)) { d.node.remove(); Sound.off(); return; }
      if (tower) { const i = tapped ? auto() : nearest(p), q = slotPoint(i); fly(d, q.x, q.y - h / 2, tapped ? 320 : 160, () => setTower(i, n)); }
      else { const q = tapped ? auto() : p; fly(d, q.x, q.y, tapped ? 320 : 60, () => addDeco(n, q.x, q.y)); }
    });
  });
});
$('#castle').addEventListener('pointerdown', e => { // tapping the snow or sky grows a tower there
  if (e.target.closest('button,.tray')) return; const p = pt(e), i = nearest(p, true);
  if (i < 0) { burst(p.x, p.y, 16, 'rainbow', .8); Sound.chime(p.x / W); return; }
  const last = SLOTS.map((_, j) => castle.slots[j]).filter(Boolean); setTower(i, pick(TOWERS.filter(t => !last.includes(t)).length ? TOWERS.filter(t => !last.includes(t)) : TOWERS));
});
let showT, boomT;
function lights(on) {
  clearTimeout(showT); clearInterval(boomT); $('#castle').classList.toggle('lit', on);
  if (scene === 'castle' || on) Sound.music(on ? 'dance' : 'calm');
  if (!on) return; Sound.whoosh();
  const boom = () => { const x = rnd(.1, .9) * W, y = rnd(.08, .4) * H; burst(x, y, 34, pick(['rainbow', 'star', 'heart', 'flower']), 1.1); Sound.boom(); };
  boom(); boomT = setInterval(boom, 620); showT = setTimeout(() => { lights(false); Sound.sparkle(); }, 11000);
}
tap($('#lights'), () => lights(!$('#castle').classList.contains('lit')));
tap($('#again'), () => { lights(false); castle.slots = SLOTS.map(() => null); castle.deco = []; castle.bow = false; saveCastle(); SLOTS.forEach((_, i) => drawTower(i)); drawDeco(); drawBow(); readyLights(); Sound.whoosh(); for (let i = 0; i < 60; i++) emit(rnd(.15, .85) * W, rnd(.2, .75) * H, { r: rnd(.02, .05) * H, pic: pick(['flake', 'flake2']) }); });
SLOTS.forEach((_, i) => drawTower(i)); drawDeco(); drawBow(); readyLights();
leave.castle = () => lights(false);

// --------------------------------------------------------- feed the reindeer
const deer = $('#deer'), bubble = $('#bubble'), patch = $('#patch');
const face = {}; ['open', 'chew', 'blink'].forEach(k => { face[k] = img('r_' + k); deer.append(face[k]); });
deer.style.aspectRatio = SIZE.reindeer.join('/');
const NUM = ['', 'One', 'Two', 'Three', 'Four', 'Five'], NUMCOL = ['', '#ec3f88', '#e8820c', '#1f9d57', '#2c6fe0', '#7a45d8'];
let want = 1, fed = 0, onWay = 0, feast = false, chewT;
const look = k => { for (const f in face) face[f].style.visibility = f === k ? '' : 'hidden'; };
look('open');
(function blinkDeer() { setTimeout(() => { if (scene === 'feed' && !chewing) { look('blink'); setTimeout(() => chewing || look('open'), 150); } blinkDeer(); }, rnd(2000, 4800)); })();
let chewing = false;
function chew() { chewing = true; clearInterval(chewT); let n = 0; look('chew'); Sound.crunch(); chewT = setInterval(() => { n++; look(n % 2 ? 'open' : 'chew'); if (n % 2 === 0) Sound.crunch(); if (n >= 5) { clearInterval(chewT); chewing = false; look('open'); } }, 170); }
const PATCH = [[.10, .70], [.245, .66], [.39, .70], [.155, .87], [.315, .87], [.46, .885]];
function drawBubble() {
  bubble.firstChild.textContent = feast || fed ? Math.max(1, fed) : want; bubble.firstChild.style.color = NUMCOL[feast || fed ? Math.max(1, fed) : want];
  const row = bubble.lastChild; row.replaceChildren(...Array.from({ length: want }, (_, i) => { const c = img('carrot'); c.className = i < fed ? 'ate' : ''; return c; }));
  bubble.setAttribute('aria-label', `The reindeer would like ${want}. Eaten so far: ${fed}.`);
}
function newRound(n) {
  want = n; fed = 0; onWay = 0; feast = false; drawBubble(); again(bubble, 'pop');
  patch.replaceChildren(...PATCH.map(([x, y], i) => {
    const b = document.createElement('button'); b.className = 'carrot'; b.setAttribute('aria-label', 'Carrot'); b.append(img('carrot')); b.style.left = `calc(var(--w)*${x}px - var(--h)*.1px)`; b.style.top = `calc(var(--h)*${y}px - var(--h)*.1px)`; b.style.animationDelay = i * 70 + 'ms';
    b.addEventListener('pointerdown', e => { e.stopPropagation(); offer(e, b); });
    b.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && !feast && fed + onWay < want) { onWay++; b.classList.add('gone'); eat(); } });
    return b;
  }));
  later('feed', 350, () => { Sound.jingle(); Sound.say(n === 1 ? 'One carrot please!' : `${NUM[n]} carrots please!`); });
}
const mouth = () => { const b = box(deer); return { x: b.x + b.w * .555, y: b.y + b.h * .455 }; };
function offer(e, b) {
  if (feast || fed + onWay >= want || b.classList.contains('gone')) { again(b.firstChild, 'wob'); Sound.tap(); return; }
  if (lifts.has(e.pointerId)) return;
  onWay++; b.classList.add('gone'); const s = H * .2;
  lift(e, img('carrot'), s, s * SIZE.carrot[1] / SIZE.carrot[0], (p, tapped, cancelled, d) => {
    const r = box(deer), near = p.x > r.x - r.w * .15 && p.x < r.x + r.w * 1.1 && p.y < r.y + r.h * .85;
    if (cancelled || (!tapped && !near)) { const q = box(b); fly(d, q.x + q.w / 2, q.y + q.h / 2, 220, () => { b.classList.remove('gone'); onWay--; Sound.off(); }); return; }
    const m = mouth(); fly(d, m.x, m.y, tapped ? 480 : 200, () => { if (scene === 'feed') eat(); }, .45);
  });
}
function eat() {
  onWay--; fed++; chew(); drawBubble(); again(bubble.firstChild, 'big'); const m = mouth();
  for (let i = 0; i < 12; i++) emit(m.x, m.y, { vx: rnd(-.3, .3) * H, vy: rnd(-.3, .05) * H, g: .7 * H, r: rnd(.008, .02) * H, col: pick(['#ff8a2a', '#ffb066', '#59b85a']), life: .8 });
  Sound.count(fed); Sound.say(NUM[fed]);
  if (fed < want) return;
  feast = true; const top = want === 5;
  later('feed', 1050, () => { again(deer, 'cheer'); Sound.sparkle(); Sound.jingle(); Sound.say(top ? 'Yum! My tummy is full. Thank you!' : pick(['Yum yum! Thank you!', 'Yummy!', 'Thank you!'])); const q = mouth(); burst(q.x, q.y, 34, 'heart', 1); if (top) { Sound.music('dance'); deer.classList.add('dancing'); party('feed', 6000); } });
  later('feed', top ? 7600 : 3900, () => { deer.classList.remove('dancing'); Sound.music('calm'); newRound(top ? 1 : want + 1); });
}
function party(n, ms) { const t0 = performance.now(), f = () => { if (scene !== n || performance.now() - t0 > ms) return; for (let i = 0; i < 2; i++) emit(rnd(0, W), -H * .03, { vy: H * .2, g: .06 * H, life: 3, r: rnd(.02, .04) * H, pic: pick(['flake', 'star', 'heart', 'flower']) }); setTimeout(f, 180); }; f(); }
deer.addEventListener('pointerdown', e => { const p = pt(e); again(deer, 'hop'); Sound.jingle(); burst(p.x, p.y, 10, 'heart', .5); });
enter.feed = () => { deer.classList.remove('dancing', 'cheer', 'hop'); newRound(1); };
leave.feed = () => { clearInterval(chewT); chewing = false; look('open'); };

// ------------------------------------------------------- snowy hide and seek
const FRIENDS = { bunny: 'bunny', fox: 'fox', penguin: 'penguin', reindeer: 'reindeer' };
// x, foot (parts of the screen), width as part of screen height
const DRIFTS = [[.24, .60, .40], [.51, .57, .38], [.78, .60, .40], [.165, .93, .52], [.5, .945, .54], [.835, .93, .52]];
const drifts = $('#drifts'), foundEl = $('#found'), D = []; let hiding = [], resting = false, lastPeek = -1;
DRIFTS.forEach(([x, y, w], i) => {
  const d = el('den', drifts), h = w * SIZE.drift[1] / SIZE.drift[0];
  d.style.cssText = `left:calc(var(--w)*${x}px - var(--h)*${w / 2}px);top:calc(var(--h)*${y - h}px);width:calc(var(--h)*${w}px);height:calc(var(--h)*${h}px);z-index:${i}`;
  const f = document.createElement('img'); f.alt = ''; f.className = 'pal'; const g = img('drift'); g.className = 'heap'; const c = el('clip', d); c.append(f); d.append(g);
  d.setAttribute('role', 'button'); d.setAttribute('aria-label', 'Snowdrift'); d.tabIndex = 0;
  D.push({ d, f, x, y, h, who: null, out: false }); tap(d, () => dig(i));
});
for (const k in FRIENDS) { const i = img('f_' + k); i.dataset.k = k; foundEl.append(i); }
function hideAll() {
  resting = false; const order = Object.keys(FRIENDS), spots = [0, 1, 2, 3, 4, 5].sort(() => Math.random() - .5);
  D.forEach(o => { o.who = null; o.out = false; o.d.classList.remove('up', 'peek', 'party'); o.f.style.visibility = 'hidden'; });
  order.forEach((k, n) => { const o = D[spots[n]]; o.who = k; o.f.src = `a/f_${k}.webp`; later('hide', 450, () => { o.f.style.visibility = ''; }); });
  [...foundEl.children].forEach(i => i.classList.remove('got'));
  later('hide', 500, () => Sound.say('Where is everyone hiding?')); planPeek(1500);
}
let peekT;
function planPeek(ms = rnd(900, 1900)) {
  clearTimeout(peekT); peekT = setTimeout(() => {
    if (scene !== 'hide' || resting) return;
    let left = D.map((o, i) => i).filter(i => D[i].who && !D[i].out); if (left.length > 1) left = left.filter(i => i !== lastPeek);
    if (left.length) { const i = lastPeek = pick(left), o = D[i]; again(o.d, 'peek'); Sound.giggle(); setTimeout(() => o.d.classList.remove('peek'), 1500); }
    planPeek(rnd(2300, 3200));
  }, ms);
}
function dig(i) {
  const o = D[i], x = o.x * W, y = (o.y - o.h) * H; again(o.d, 'puff'); if (o.out) { again(o.f, 'jig'); Sound.giggle(); burst(x, y - H * .1, 10, 'heart', .5); return; }
  for (let n = 0; n < 26; n++) emit(x + rnd(-.12, .12) * H, y + rnd(0, .08) * H, { vx: rnd(-.45, .45) * H, vy: rnd(-.7, -.1) * H, g: 1.1 * H, r: rnd(.012, .035) * H, col: '#fff', pic: Math.random() < .3 ? 'flake' : null, life: 1.1 });
  Sound.puff();
  if (!o.who || resting) { const k = pick(['star', 'flower', 'heart']); emit(x, y, { vy: -.75 * H, g: 1.1 * H, r: .075 * H, pic: k, life: 1.5, va: 5 }); Sound.sparkle(); return; }
  o.out = true; o.d.classList.remove('peek'); o.d.classList.add('up'); foundEl.querySelector(`[data-k=${o.who}]`).classList.add('got');
  Sound.whoosh(); burst(x, y - H * .1, 24, 'rainbow', .9); Sound.say(`You found the ${FRIENDS[o.who]}!`);
  if (D.some(q => q.who && !q.out)) return;
  resting = true;
  later('hide', 1900, () => { Sound.say('Hooray! You found everyone!'); Sound.music('dance'); D.forEach(q => q.out && q.d.classList.add('party')); party('hide', 7000); });
  later('hide', 9600, () => { if (!resting) return; Sound.music('calm'); hideAll(); });
}
enter.hide = () => { hideAll(); };
leave.hide = () => clearTimeout(peekT);

// ------------------------------------------------------------------- start
fit(); addEventListener('resize', fit);
buildSnowman(); buildGlobes(); drawWardrobe();
for (const n of ['contextmenu', 'dragstart', 'selectstart', 'gesturestart']) document.addEventListener(n, e => e.preventDefault());
document.addEventListener('visibilitychange', () => Sound.pause(document.hidden));
const list = [...FILES], bar = $('#bar i'), kept = []; let done = 0;
Promise.all(list.map(u => new Promise(r => { const i = new Image(); kept.push(i); i.onload = i.onerror = () => { bar.style.width = 4 + 96 * ++done / list.length + '%'; r(); }; i.src = 'a/' + u; }))).then(() => {
  // decode the queen's layers so outfits change without a flicker
  $('#start').classList.add('ready');
});
let started = false;
$('#play').addEventListener('click', () => {
  if (started) return; started = true;
  Sound.unlock(); show('home'); $('#start').classList.add('gone'); Sound.whoosh(); burst(W / 2, H / 2, 40, 'rainbow', 1.2);
  const el = document.documentElement;
  try { el.requestFullscreen?.({ navigationUI: 'hide' }).then(() => screen.orientation?.lock?.('landscape').catch(() => {})).catch(() => {}); } catch (e) {}
  try { navigator.wakeLock?.request('screen').catch(() => {}); } catch (e) {}
});
requestAnimationFrame(frame);
