/* ══════════════════════════════════════════
   INVITING EVENTS: Fireworks
   Champagne gold fireworks on a canvas, for <canvas data-fireworks>. Runs only while on screen,
   has a pause button, and draws one still frame under reduced motion.
   ══════════════════════════════════════════ */
(function () {
  const canvas = document.querySelector('canvas[data-fireworks]');
  const ctx = canvas && canvas.getContext('2d', { alpha: false });
  if (!ctx) return;
  const host = canvas.parentElement;
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const STEP = 1 / 60;
  const rand = (a, b) => a + Math.random() * (b - a);

  let W = 0, H = 0, unit = 1, sparks = [], rockets = [], wait = 0, turn = 0;

  // Bursts stay off the words: above them on a phone, to either side on a wide screen
  function aim() {
    turn++;
    if (W < 760) return { x: W * [0.3, 0.74, 0.5][turn % 3] + rand(-16, 16), y: H * rand(0.15, 0.27) };
    const side = turn % 2 ? rand(0.12, 0.24) : rand(0.76, 0.88);
    return { x: W * (turn % 5 === 0 ? rand(0.42, 0.58) : side), y: H * (turn % 5 === 0 ? rand(0.14, 0.2) : rand(0.2, 0.44)) };
  }

  function launch() {
    const to = aim(), g = 260 * unit, rise = H * 1.02 - to.y;
    rockets.push({ x: to.x + rand(-40, 40) * unit, y: H * 1.02, tx: to.x, vy: -Math.sqrt(2 * g * rise), g: g, t: 0, life: Math.sqrt(2 * rise / g) });
  }

  // Sparks leave on a sphere, so the burst is dense at the rim like a real shell
  function burst(x, y) {
    const willow = turn % 3 === 0;
    const n = Math.round((willow ? 190 : 230) * (W < 760 ? 0.55 : 1));
    const power = (willow ? 400 : rand(480, 620)) * (W < 760 ? 0.72 : 1) * unit;
    for (let i = 0; i < n; i++) {
      const z = rand(-1, 1), a = rand(0, Math.PI * 2), r = Math.sqrt(1 - z * z), v = power * rand(0.9, 1.06);
      sparks.push({
        x: x, y: y, px: x, py: y, vx: Math.cos(a) * r * v, vy: Math.sin(a) * r * v,
        t: 0, life: willow ? rand(2.4, 3.6) : rand(1.5, 2.5), drag: willow ? 1.7 : 2.1, g: (willow ? 62 : 46) * unit,
        size: rand(0.8, W < 760 ? 1.7 : 2.3) * Math.max(unit, 0.75), twinkle: Math.random() < 0.4
      });
    }
    const glow = ctx.createRadialGradient(x, y, 0, x, y, 230 * unit);
    glow.addColorStop(0, 'rgba(255,240,208,0.5)');
    glow.addColorStop(0.12, 'rgba(233,200,140,0.2)');
    glow.addColorStop(1, 'rgba(201,169,120,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - 230 * unit, y - 230 * unit, 460 * unit, 460 * unit);
  }

  function line(x1, y1, x2, y2, color, width) {
    ctx.strokeStyle = color; ctx.lineWidth = width;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  }

  function step() {
    // Fade what is there, which leaves the trails. The fade alone stalls just above black, so
    // "difference" takes one more level off and old bursts leave no grey ghost. CSS screens out the black.
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = 'rgba(0,0,0,0.065)';
    ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'difference';
    ctx.fillStyle = 'rgb(1,1,1)';
    ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';

    wait -= STEP;
    if (wait <= 0) { launch(); wait = rand(1.3, 2.3); }

    rockets = rockets.filter(r => {
      const x = r.x, y = r.y;
      r.t += STEP; r.vy += r.g * STEP; r.y += r.vy * STEP; r.x += (r.tx - r.x) * 0.02;
      line(x, y, r.x, r.y, 'rgba(236,208,156,' + (0.5 * (1 - r.t / r.life) + 0.08).toFixed(3) + ')', 1.3 * Math.max(unit, 0.75));
      if (r.t < r.life) return true;
      burst(r.x, r.y);
      return false;
    });

    sparks = sparks.filter(s => {
      s.t += STEP;
      const k = s.t / s.life;
      if (k >= 1) return false;
      const d = Math.exp(-s.drag * STEP);
      s.px = s.x; s.py = s.y;
      s.vx *= d; s.vy = s.vy * d + s.g * STEP;
      s.x += s.vx * STEP; s.y += s.vy * STEP;
      let a = Math.pow(1 - k, 1.3);
      if (s.twinkle && k > 0.45) a *= Math.random() < 0.35 ? 1.5 : 0.25;
      // White hot, then champagne, then ember
      const c = k < 0.12 ? '255,246,224' : k < 0.5 ? '236,205,148' : k < 0.78 ? '208,164,100' : '160,104,58';
      line(s.px, s.py, s.x, s.y, 'rgba(' + c + ',' + Math.min(a, 1).toFixed(3) + ')', s.size);
      return true;
    });
  }

  function size() {
    const w = host.clientWidth, h = host.clientHeight;
    if (w === W && Math.abs(h - H) < 120) return false;
    W = w; H = h;
    unit = Math.min(1.15, Math.max(0.5, Math.min(W / 1300, H / 760) + (W < 760 ? 0.22 : 0)));
    const dpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(2600000 / (W * H)));
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    canvas.style.height = H + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    sparks = []; rockets = []; wait = 0;
    return true;
  }
  // Open mid-show: two shells already in the sky
  function open() {
    [0.95, 0.35].forEach(age => {
      const to = aim();
      ctx.globalCompositeOperation = 'lighter';
      burst(to.x, to.y);
      wait = 99;
      for (let i = 0; i < age * 60 * 0.62; i++) step();
    });
    wait = 0.2;
  }

  size(); open();
  window.addEventListener('resize', () => { if (size()) open(); });
  if (calm) return;

  let raf = 0, last = 0, owed = 0, visible = false, paused = false;
  function frame(now) {
    raf = requestAnimationFrame(frame);
    owed = Math.min(owed + (now - last) / 1000, STEP * 3); last = now;
    while (owed >= STEP) { step(); owed -= STEP; }
  }
  function sync() {
    const run = visible && !paused && !document.hidden;
    if (run && !raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
    if (!run && raf) { cancelAnimationFrame(raf); raf = 0; }
  }
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'video-toggle';
  btn.setAttribute('aria-label', 'Pause fireworks');
  btn.addEventListener('click', () => {
    paused = !paused;
    btn.classList.toggle('is-paused', paused);
    btn.setAttribute('aria-label', paused ? 'Play fireworks' : 'Pause fireworks');
    sync();
  });
  host.appendChild(btn);
  document.addEventListener('visibilitychange', sync);
  if ('IntersectionObserver' in window) new IntersectionObserver(e => { visible = e[0].isIntersecting; sync(); }).observe(host);
  else { visible = true; sync(); }
})();
