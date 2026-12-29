// Все звуки синтезируются на месте через Web Audio, без единого аудиофайла.
function createSound(onThunder) {
  const ac = new (window.AudioContext || webkitAudioContext)(), rate = ac.sampleRate, out = ac.createGain(), gains = {};
  const squash = ac.createDynamicsCompressor(); out.connect(squash).connect(ac.destination); out.gain.value = 0;
  function buffer(sec, fill) { const b = ac.createBuffer(2, rate * sec, rate); for (let c = 0; c < 2; c++) fill(b.getChannelData(c), c); return b; }
  // Склеивает конец с началом, чтобы петля не щёлкала
  const SEAM = .25, seam = d => { const n = rate * SEAM | 0, L = d.length; for (let i = 0; i < n; i++) { const k = i / n; d[i] = d[i] * k + d[L - n + i] * (1 - k); } };
  const white = buffer(4, d => { for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; });
  const brown = buffer(7, d => { let v = 0; for (let i = 0; i < d.length; i++) { v = (v + .02 * (Math.random() * 2 - 1)) / 1.02; d[i] = v * 3.5; } seam(d); });
  const loop = (buf, speed = 1) => { const s = ac.createBufferSource(); s.buffer = buf; s.loop = true; if (buf === brown) s.loopEnd = buf.duration - SEAM; s.playbackRate.value = speed; s.start(); return s; };
  const filter = (type, f, q = .7) => { const n = ac.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; return n; };
  const vol = v => { const g = ac.createGain(); g.gain.value = v; return g; };
  const lfo = (hz, depth, param) => { const o = ac.createOscillator(); o.frequency.value = hz; o.connect(vol(depth)).connect(param); o.start(); };
  function channel(name) { const g = vol(0); g.connect(out); gains[name] = g; return g; }
  function chain(...n) { n.reduce((a, b) => a.connect(b)); }

  const rain = channel('rain');
  chain(loop(white), filter('highpass', 900), filter('lowpass', 7500), vol(.16), rain); chain(loop(brown), filter('lowpass', 420), vol(.55), rain);
  chain(loop(buffer(5, d => { for (let k = 0; k < 420; k++) { const at = Math.random() * (d.length - 2600) | 0, f = 900 + Math.random() * 2600, a = Math.random() ** 3 * .5; for (let i = 0; i < 2400; i++) d[at + i] += Math.sin(i / rate * 6.283 * f) * a * Math.exp(-i / 260); } })), vol(.35), rain);
  const wind = channel('wind'), wf = filter('bandpass', 420, 1.6), wg = vol(1.1); chain(loop(brown, 1.3), wf, wg, wind); lfo(.07, 210, wf.frequency); lfo(.13, .5, wg.gain); lfo(.031, 120, wf.frequency);
  const fire = channel('fire'); chain(loop(brown, .8), filter('lowpass', 260), vol(.7), fire);
  chain(loop(buffer(9, d => { for (let k = 0; k < 130; k++) { const at = Math.random() * (d.length - 3000) | 0, a = .1 + Math.random() ** 4, len = 60 + Math.random() * 500; for (let i = 0; i < len * 5; i++) d[at + i] += (Math.random() * 2 - 1) * a * Math.exp(-i / len); } })), filter('highpass', 700), vol(.55), fire);
  const train = channel('train'); chain(loop(brown), filter('lowpass', 300), vol(.8), train);
  chain(loop(buffer(1.7, d => { [0, .17, .62, .79].forEach((s, j) => { const at = s * rate | 0; for (let i = 0; i < rate * .15; i++) d[at + i] += ((Math.random() * 2 - 1) * .5 + Math.sin(i / rate * 6.283 * (92 - j * 4))) * Math.exp(-i / (rate * .025)); }); })), filter('lowpass', 900), vol(.5), train);
  const crickets = channel('crickets'); chain(loop(buffer(4, (d, c) => { [[4250, .55, 0], [4680, .8, .3], [3900, 1, .1]].forEach(([f, gap, o], j) => { for (let s = o + c * .02; s < 3.7; s += gap) for (let p = 0; p < 3; p++) { const at = (s + p * .045) * rate | 0, n = rate * .032 | 0; for (let i = 0; i < n; i++) d[at + i] += Math.sin(i / rate * 6.283 * f) * Math.sin(i / n * Math.PI) * (.3 - .06 * j) * (c ? 1 - j * .3 : .4 + j * .3); } }); })), vol(.35), crickets);

  const thunder = channel('thunder'); let level = 0, timer = 0, live = false, idle = 0;
  const rest = () => { clearTimeout(idle); if (!live) idle = setTimeout(() => ac.suspend(), 8000); }; // тишина не должна тратить батарею
  function strike() {
    if (level > 0 && live && ac.state === 'running') {
      onThunder(); const s = loop(brown, .6 + Math.random() * .5), f = filter('lowpass', 900), g = vol(0), t = ac.currentTime + .4 + Math.random() * 1.2;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(3, t + .06); g.gain.exponentialRampToValueAtTime(.9, t + .8); g.gain.linearRampToValueAtTime(1.4, t + 1.3); g.gain.exponentialRampToValueAtTime(.001, t + 6);
      f.frequency.setValueAtTime(900, t); f.frequency.exponentialRampToValueAtTime(90, t + 4); chain(s, f, g, thunder); s.stop(t + 6.2);
    }
    clearTimeout(timer); timer = setTimeout(strike, (26 - 16 * level + Math.random() * 14) * 1000);
  }
  timer = setTimeout(strike, 5000);
  const finger = createFinger(ac, squash);
  return {
    set(name, v) { if (name === 'thunder') level = v; gains[name].gain.setTargetAtTime(v * v, ac.currentTime, .12); },
    play(on) { live = on; rest(); if (on) ac.resume(); out.gain.setTargetAtTime(on ? .9 : 0, ac.currentTime, on ? .5 : .25); },
        touch() { ac.resume(); rest(); },
    rub(dx, dy, dt) { rest(); if (ac.state === 'running') finger.move(dx, dy, dt); else ac.resume(); },
    lift() { finger.lift(); },
    bell() { ac.resume(); rest(); [523, 784, 1046].forEach((f, i) => { const o = ac.createOscillator(), g = vol(0), t = ac.currentTime + i * .22; o.frequency.value = f; chain(o, g, ac.destination); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.18, t + .02); g.gain.exponentialRampToValueAtTime(.001, t + 2.4); o.start(t); o.stop(t + 2.5); }); },
  };
}
