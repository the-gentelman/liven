// Настоящая запись: палец водит по окну. «window finger rub», автор damsur, freesound.org/s/443241, лицензия CC0.
// В файле несколько движений подряд, здесь их начало и длина в секундах.
const STROKES = [[0.12, 0.64], [0.88, 0.47], [1.47, 0.59], [2.18, 1.04]];
const fingerFile = fetch('finger.mp3').then(r => r.ok ? r.arrayBuffer() : null).catch(() => null);
function createFinger(ac, dest) {
  let clip = null, now = null, prev = -1, vx = 0, vy = 0;
  fingerFile.then(b => b && ac.decodeAudioData(b.slice(0))).then(b => { clip = b; }).catch(() => {});
  function stop(fade) { if (!now) return; const { gain, src } = now, t = ac.currentTime; gain.gain.cancelScheduledValues(t); gain.gain.setTargetAtTime(0, t, fade); src.stop(t + fade * 6); clearTimeout(now.idle); now = null; }
  function start(loud) {
    let i; do i = Math.random() * STROKES.length | 0; while (i === prev); prev = i;
    const src = ac.createBufferSource(), gain = ac.createGain(), [at, len] = STROKES[i], mine = now = { src, gain, idle: 0 };
    src.buffer = clip; gain.gain.value = 0; gain.gain.setTargetAtTime(loud, ac.currentTime, .012); src.connect(gain).connect(dest); src.start(0, at, len); src.onended = () => { if (now === mine) { clearTimeout(mine.idle); now = null; } };
  }
  return {
    // Один звук на одно движение: повёл обратно, начинается новый; остановился, звук стихает
    move(dx, dy, dt) {
      const speed = Math.hypot(dx, dy) / Math.max(.004, dt); if (!clip || speed < 60) return;
      const loud = .18 + .2 * Math.min(1, speed / 1400); if (vx * dx + vy * dy < 0) stop(.03); vx = dx; vy = dy;
      if (now) now.gain.gain.setTargetAtTime(loud, ac.currentTime, .06); else start(loud);
      clearTimeout(now.idle); now.idle = setTimeout(() => stop(.04), 110);
    },
    lift() { stop(.04); vx = vy = 0; },
  };
}
