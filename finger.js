// Палец по стеклу: мягкое шуршание без нот и скрипа. Настоящая запись «Glass / window cleaning with cloth»,
// автор peqdavid5, freesound.org/s/580554, лицензия CC0. Всё выше 1 кГц срезано, громкость ведёт сам палец.
const fingerFile = fetch('finger.mp3').then(r => r.ok ? r.arrayBuffer() : null).catch(() => null);
function createFinger(ac, dest) {
  const gain = ac.createGain(); gain.gain.value = 0; gain.connect(dest); let ready = false;
  fingerFile.then(b => b && ac.decodeAudioData(b.slice(0))).then(clip => {
    if (!clip) return; const s = ac.createBufferSource(); s.buffer = clip; s.loop = true; s.loopStart = .05; s.loopEnd = clip.duration - .08; s.connect(gain); s.start(0, Math.random() * (clip.duration - .2)); ready = true;
  }).catch(() => {});
  const to = (v, t, k) => gain.gain.setTargetAtTime(v, t, k);
  return {
    move(dx, dy, dt) {
      const speed = Math.hypot(dx, dy) / Math.max(.004, dt); if (!ready || speed < 40) return; const t = ac.currentTime;
      gain.gain.cancelScheduledValues(t); to(.09 * Math.min(1, speed / 1300) ** .7, t, .05); to(0, t + .09, .07); // палец встал, и шорох сразу стихает
    },
    lift() { const t = ac.currentTime; gain.gain.cancelScheduledValues(t); to(0, t, .06); },
  };
}
