// Физика капель: у каждой своя масса, кривой путь и столкновения. Без рисования.
// Капля никогда не останавливается и не едет вверх: чем тяжелее, тем быстрее.
function createDrops(W, H, rnd = Math.random) {
  let list = [], owed = 0; const CELL = 48, MAXR = 21, stats = { merges: 0 };
  const speed = r => Math.min(420, 34 + 1.15 * r * r), cube = Math.cbrt;
  const make = (x, y, r) => ({ x, y, r, show: 0, vx: 0, vy: speed(r) * .6, lean: 0, pace: 1, turn: rnd() * 30, bead: 20 + rnd() * 30, wob: 0 });
  function add(top) { const big = rnd() < .06, r = big ? 10 + rnd() * 4.5 : 2.3 + rnd() ** 2 * 5.2; list.push(make(rnd() * W, top && big ? -22 : rnd() * H, r)); }
  function step(dt, rain) {
    const area = W * H / 921600, limit = area * (80 + 560 * rain); owed += dt * area * (20 + 420 * rain); while (owed >= 1) { owed--; if (list.length < limit) add(true); }
    const grid = new Map(), key = (x, y) => Math.floor(x / CELL) * 4096 + Math.floor(y / CELL);
    for (const d of list) { const k = key(d.x, d.y); (grid.get(k) || grid.set(k, []).get(k)).push(d); }
    const born = [];
    for (const d of list) {
      if (d.dead) continue;
      // Путь: через каждые несколько сантиметров стекло «сбивает» каплю вбок, а темп чуть меняется
      d.turn -= d.vy * dt; if (d.turn <= 0) { d.turn = 12 + rnd() * 60; d.lean = (rnd() - .5) * (d.r > 6 ? .95 : .6) - d.lean * .25; d.pace = .6 + rnd() * .65; }
      let pull = 0, near = 1e9; const gx = Math.floor(d.x / CELL), gy = Math.floor(d.y / CELL);
      const R = d.r > 5 ? 1 : 0; for (let i = -R; i <= R; i++) for (let j = -R; j <= R; j++) for (const o of grid.get((gx + i) * 4096 + gy + j) || []) {
        if (o === d || o.dead || o.r > d.r) continue; const dx = o.x - d.x, dy = o.y - d.y, q = Math.hypot(dx, dy);
        if (q < (d.r + o.r) * .92) { // слились: массы складываются, большая остаётся на своём месте
          d.r = Math.min(MAXR, cube(d.r ** 3 + o.r ** 3)); d.wob = Math.min(1, d.wob + o.r / d.r); d.vx += dx * o.r / d.r * 1.5; o.dead = true; stats.merges++;
        } else if (d.r > 6 && dy > 0 && q < d.r * 2.4 + 8 && q < near) { near = q; pull = dx / Math.max(6, dy); } // вода тянется к воде
      }
      const vy = speed(d.r) * d.pace, slope = near < 1e9 ? d.lean * .4 + Math.max(-1.1, Math.min(1.1, pull)) * .75 : d.lean;
      d.vy += (vy - d.vy) * Math.min(1, dt * 4.5); d.vx += (slope * d.vy - d.vx) * Math.min(1, dt * 7); d.x += d.vx * dt; d.y += d.vy * dt;
      d.show += (d.r - d.show) * Math.min(1, dt * 9); d.wob *= Math.exp(-dt * 5);
      if (d.r > 7.5) { d.bead -= d.vy * dt; if (d.bead <= 0) { // за крупной каплей остаётся цепочка мелких, она понемногу худеет
        d.bead = d.r * (1.8 + rnd() * 4); const r = d.r * (.12 + rnd() * .17); if (r > .9 && list.length + born.length < limit * 1.25) { const b = make(d.x + (rnd() - .5) * d.r * .5, d.y - d.r * 1.9, r); b.show = r * .6; b.vy = speed(r); born.push(b); } d.r = cube(Math.max(420, d.r ** 3 - (r * 1.25) ** 3)); } }
      if (d.y > H + 45 || d.x < -30 || d.x > W + 30) d.dead = true;
    }
    list = list.filter(d => !d.dead).concat(born);
  }
  return { step, stats, get list() { return list; }, size(w, h) { W = w; H = h; } };
}
