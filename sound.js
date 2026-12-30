// All sound is made in code: no audio files. The tunes are original.
const Sound = (() => {
  let ac, master, musicBus, wet, muted = false, mode = null, next = 0, step = 0;
  try { muted = localStorage.getItem('ik-muted') === '1'; } catch (e) {}
  const hz = m => 440 * 2 ** ((m - 69) / 12);
  const penta = [60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84, 86, 88, 91];

  function unlock() {
    if (ac) { ac.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ac = new AC();
    master = ac.createGain(); master.gain.value = muted ? 0 : .8;
    const lim = ac.createDynamicsCompressor(); master.connect(lim); lim.connect(ac.destination);
    // soft icy echo
    wet = ac.createDelay(1); wet.delayTime.value = .23;
    const fb = ac.createGain(); fb.gain.value = .34;
    const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3200;
    wet.connect(lp); lp.connect(fb); fb.connect(wet); lp.connect(master);
    musicBus = ac.createGain(); musicBus.gain.value = .5; musicBus.connect(master);
    ac.resume();
    setInterval(tick, 60);
  }
  function tone(f, t, len, vol, type = 'sine', bus = master, slide) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + len);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .008);
    g.gain.exponentialRampToValueAtTime(.0004, t + len);
    o.connect(g); g.connect(bus); o.start(t); o.stop(t + len + .05);
    return g;
  }
  function bell(m, t = ac.currentTime, vol = .16, bus = master) {
    const f = hz(m);
    tone(f, t, 1.3, vol, 'sine', bus).connect(wet);
    tone(f * 2.76, t, .5, vol * .28, 'sine', bus);
    tone(f * 5.4, t, .22, vol * .12, 'sine', bus);
  }
  function noise(t, len, vol, freq, bus = master) {
    const b = ac.createBuffer(1, ac.sampleRate * len | 0, ac.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2;
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    f.type = 'bandpass'; f.frequency.value = freq; g.gain.value = vol;
    s.buffer = b; s.connect(f); f.connect(g); g.connect(bus); s.start(t);
  }
  // music: a slow music box, and a bouncy tune for dancing
  const chords = [[48, 55, 60, 64], [45, 52, 60, 64], [41, 53, 57, 60], [43, 50, 59, 62]];
  const calm = [76, 0, 79, 0, 84, 0, 83, 79, 76, 0, 72, 0, 74, 0, 0, 0, 77, 0, 76, 0, 72, 0, 69, 0, 71, 0, 74, 0, 79, 0, 0, 0];
  const party = [72, 76, 79, 76, 81, 79, 76, 0, 72, 76, 79, 84, 83, 79, 0, 0, 77, 81, 84, 81, 79, 76, 72, 0, 74, 77, 79, 83, 84, 0, 84, 0];
  function tick() {
    if (!mode || ac.state !== 'running') return;
    const len = mode === 'dance' ? .165 : .34;
    if (next < ac.currentTime - .5) next = ac.currentTime + .05;
    while (next < ac.currentTime + .2) {
      const s = step % 32, c = chords[(step >> 3) % 4];
      if (mode === 'dance') {
        if (party[s]) bell(party[s], next, .15, musicBus);
        if (s % 4 === 0) tone(130, next, .16, .5, 'sine', musicBus, 48);
        if (s % 4 === 2) noise(next, .07, .28, 6500, musicBus);
        if (s % 2 === 0) tone(hz(c[0] + (s % 4 ? 12 : 0)), next, .15, .2, 'triangle', musicBus);
      } else {
        if (calm[s]) bell(calm[s], next, .07, musicBus);
        if (s % 2 === 0) tone(hz(c[(s >> 1) % 4] + 12), next, .9, .045, 'triangle', musicBus);
      }
      next += len; step++;
    }
  }
  const on = f => (...a) => { if (ac && ac.state === 'running') f(...a); };
  // spoken numbers use the device's own voice, where it has one
  function say(text) {
    const S = window.speechSynthesis; if (!S || muted || !window.SpeechSynthesisUtterance) return;
    try { S.cancel(); const u = new SpeechSynthesisUtterance(text), v = S.getVoices().filter(v => /^en/i.test(v.lang)); u.voice = v.find(x => /AU/.test(x.lang)) || v.find(x => /GB/.test(x.lang)) || v[0] || null; u.lang = u.voice ? u.voice.lang : 'en-AU'; u.rate = .9; u.pitch = 1.35; S.speak(u); } catch (e) {}
  }
  const hush = () => { try { window.speechSynthesis?.cancel(); } catch (e) {} };
  return {
    unlock, say,
    count: on(n => { const t = ac.currentTime, m = [0, 72, 74, 76, 79, 84][n]; bell(m, t, .2); bell(m + 12, t + .07, .08); }),
    crunch: on(() => { const t = ac.currentTime; noise(t, .07, .5, 1900); noise(t + .05, .05, .35, 3200); }),
    jingle: on(() => { const t = ac.currentTime; [0, .09, .18, .3].forEach((d, i) => { tone(2350 + i % 2 * 310, t + d, .22, .05); tone(3700, t + d, .12, .025); }); }),
    rise: on(() => { const t = ac.currentTime; tone(180, t, .5, .22, 'triangle', master, 720); noise(t, .5, .2, 900); [60, 64, 67, 72, 76].forEach((m, i) => bell(m + 12, t + .1 + i * .07, .08)); }),
    boom: on(() => { const t = ac.currentTime; tone(150, t, .3, .22, 'sine', master, 50); noise(t + .03, .45, .2, 3400); bell(84 + (Math.random() * 3 | 0) * 4, t + .05, .06); }),
    puff: on(() => { const t = ac.currentTime; noise(t, .28, .5, 700); noise(t, .16, .25, 2600); }),
    get muted() { return muted; },
    toggle() { muted = !muted; if (muted) hush(); if (master) master.gain.value = muted ? 0 : .8; try { localStorage.setItem('ik-muted', muted ? '1' : '0'); } catch (e) {} return muted; },
    music(m) { if (m !== mode) { mode = m; step = 0; if (ac) next = ac.currentTime + .15; } },
    pause(p) { if (p) hush(); if (ac) p ? ac.suspend() : ac.resume(); },
    chime: on(x => bell(penta[Math.max(0, Math.min(13, x * 14 | 0))] + 12, undefined, .11)),
    pop: on(() => { const t = ac.currentTime; tone(330, t, .13, .3, 'sine', master, 760); noise(t, .06, .15, 2400); }),
    tap: on(() => { bell(79); bell(84, ac.currentTime + .08); }),
    off: on(() => tone(620, ac.currentTime, .16, .2, 'sine', master, 280)),
    whoosh: on(() => { const t = ac.currentTime; noise(t, .6, .35, 1500); [72, 76, 79, 84, 88].forEach((m, i) => bell(m, t + i * .055, .1)); }),
    sparkle: on(() => { const t = ac.currentTime; [84, 88, 91, 96].forEach((m, i) => bell(m, t + i * .06, .09)); }),
    giggle: on(() => { const t = ac.currentTime; [0, .11, .22, .33].forEach((d, i) => tone(620 + i % 2 * 120, t + d, .1, .16, 'triangle', master, 820 + i % 2 * 120)); }),
  };
})();
