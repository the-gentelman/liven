{
  const $ = id => document.getElementById(id), KEY = 'liven-v1', still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const NAMES = { rain: 'Дождь', thunder: 'Гром', wind: 'Ветер', fire: 'Костёр', train: 'Поезд', crickets: 'Сверчки' };
  const PRESETS = { 'Ливень': { rain: 85, thunder: 60, wind: 35 }, 'У огня': { rain: 40, fire: 85, wind: 20 }, 'Ночной поезд': { rain: 55, train: 80 }, 'Лето': { crickets: 60, wind: 25, fire: 30 } };
  const MODES = [25, 50, 15], REST = 5;
  const day = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
  const state = { mix: { rain: 85, thunder: 60, wind: 35 }, mode: 25, day: day(), done: 0 };
  try { Object.assign(state, JSON.parse(localStorage.getItem(KEY))); } catch {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {} };
  const today = () => { if (state.day !== day()) { state.day = day(); state.done = 0; } return state.done; };

  let sound = null, flash = 0, playing = false, rest = false, left = state.mode * 60, end = 0;
  const loud = k => (state.mix[k] || 0) / 100;
  $('mix').innerHTML = Object.entries(NAMES).map(([k, n]) => `<label id="l-${k}"><span data-t="${n}">${n}</span><input id="v-${k}" data-k="${k}" type="range" min="0" max="100" aria-label="${n}, громкость"></label>`).join('');
  $('presets').innerHTML = Object.keys(PRESETS).map(n => `<button type="button" data-p="${n}">${n}</button>`).join('');
  function drawMix() { for (const k in NAMES) { $('l-' + k).style.setProperty('--v', (state.mix[k] || 0) + '%'); $('v-' + k).value = state.mix[k] || 0; sound?.set(k, loud(k)); } }
  function draw() {
    const s = playing ? Math.max(0, Math.ceil((end - Date.now()) / 1000)) : left, text = `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
    if ($('clock').textContent !== text) $('clock').textContent = text;
    document.title = playing ? `${text} Ливень` : 'Ливень: звуки для учёбы';
    $('start').textContent = playing ? 'Пауза' : rest ? 'Отдыхать' : left < state.mode * 60 ? 'Продолжить' : 'Начать'; $('mode').textContent = `${state.mode} минут`; $('mode').disabled = playing;
    const line = rest ? 'Перерыв. Встань, пройдись, выпей воды' : today() ? `Сегодня в фокусе: ${today()} мин` : 'Проведи по стеклу. Громкость меняется прямо на словах внизу';
    if ($('line').textContent !== line) $('line').textContent = line;
  }
  function wake() { if (!sound) try { sound = createSound(() => { flash = 1; }); drawMix(); } catch (e) { console.warn('Звук недоступен', e); } }
  function setPlay(on) { if (on) { wake(); end = Date.now() + left * 1000; } else left = Math.max(1, Math.ceil((end - Date.now()) / 1000)); playing = on; sound?.play(on); draw(); stir(); }
  function finish() {
    sound?.bell(); if (!rest) { today(); state.done += state.mode; save(); }
    rest = !rest; left = (rest ? REST : state.mode) * 60;
    if (rest) end = Date.now() + left * 1000; else { playing = false; sound?.play(false); stir(); } // перерыв идёт сам, новый круг запускает человек
    draw();
  }
  // Пока идёт таймер, экран не гаснет, а через 8 секунд покоя кнопки прячутся
  let lock = null, quiet = 0, asking = false;
  async function awake() { if (asking) return; const want = playing && !document.hidden; if (want && !lock) { asking = true; try { lock = await navigator.wakeLock.request('screen'); lock.onrelease = () => { lock = null; }; } catch {} asking = false; if (lock && !playing) awake(); } else if (!want && lock) { lock.release().catch(() => {}); lock = null; } }
  function stir() { document.body.classList.remove('calm'); clearTimeout(quiet); if (playing) quiet = setTimeout(() => { if (playing) document.body.classList.add('calm'); }, 8000); awake(); }
  for (const n of ['pointerdown', 'pointermove', 'keydown', 'focusin']) addEventListener(n, stir); document.addEventListener('visibilitychange', stir);
  const full = () => { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(() => {}); };
  $('full').hidden = !document.fullscreenEnabled; $('full').onclick = full; document.addEventListener('fullscreenchange', () => { $('full').textContent = document.fullscreenElement ? 'Свернуть' : 'На весь экран'; });
  addEventListener('keydown', e => { if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return; if (e.code === 'Space' && !e.target.closest?.('button,input')) { e.preventDefault(); setPlay(!playing); } else if (e.code === 'KeyF' && document.fullscreenEnabled) full(); });
  $('start').onclick = () => setPlay(!playing);
  $('reset').onclick = () => { playing = false; rest = false; left = state.mode * 60; sound?.play(false); draw(); stir(); };
  $('mode').onclick = () => { state.mode = MODES[(MODES.indexOf(state.mode) + 1) % MODES.length]; rest = false; left = state.mode * 60; save(); draw(); };
  $('mix').oninput = e => { state.mix[e.target.dataset.k] = +e.target.value; save(); drawMix(); };
  $('presets').onclick = e => { const p = PRESETS[e.target.dataset.p]; if (p) { state.mix = { ...p }; save(); drawMix(); } };
  // Звук пальца: нажимать не нужно, хватает движения. Браузер пускает звук только после первого клика или касания на странице
  let spot = null; const CONTROL = 'button,label,input', unlock = () => { wake(); sound?.touch(); };
  addEventListener('pointerdown', e => { spot = null; if (e.pointerType === 'mouse') unlock(); }); addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') { spot = null; sound?.lift(); unlock(); } }); addEventListener('keydown', unlock);
  addEventListener('pointermove', e => {
    if (!e.isPrimary) return; const was = spot, now = { x: e.clientX, y: e.clientY, t: e.timeStamp }; if (e.target.closest?.(CONTROL)) { spot = null; return; }
    const dt = was ? (now.t - was.t) / 1000 : 0; if (was && dt < .004) return; spot = now; if (was && dt < .2) sound?.rub(now.x - was.x, now.y - was.y, dt);
  });
  addEventListener('pointercancel', () => { spot = null; sound?.lift(); }); document.addEventListener('pointerleave', () => { spot = null; sound?.lift(); });
  setInterval(() => { if (playing && Date.now() >= end) finish(); draw(); }, 250);
  drawMix(); draw();
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {}); // работа без интернета

  let glass = null; try { glass = createGlass($('glass')); } catch (e) { console.warn('Стекло недоступно, звук и таймер работают', e); }
  let rain = loud('rain'), warm = loud('fire');
  if (glass) requestAnimationFrame(function loop(ms) { rain += (loud('rain') - rain) * .03; warm += (loud('fire') - warm) * .03; flash *= .93; glass(ms, { rain, warm, flash: still ? 0 : flash * (.6 + .4 * Math.sin(ms * .05)), still }); requestAnimationFrame(loop); });
}
