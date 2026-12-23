// The toys on the home page. No libraries, no requests to anyone, nothing stored: a reload starts from zero.
// Each block below is one toy. `finish(name)` hangs its plate on the bar in the header.
(() => {
  const $ = (id) => document.getElementById(id);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wait = (ms) => new Promise((r) => setTimeout(r, still ? Math.min(ms, 60) : ms));
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
  const buzz = (p) => { try { navigator.vibrate?.(p); } catch { /* not supported */ } };
  const kick = (el, cls) => { el.classList.remove(cls); void el.getBoundingClientRect(); el.classList.add(cls); };
  const fmt = (n) => (Math.round(n * 100) / 100).toLocaleString('en-US');
  const NS = 'http://www.w3.org/2000/svg';
  /** Runs `f(dt)` every frame until it returns false. */
  const loop = (f) => { let last = performance.now(); const go = (t) => { const dt = Math.min(0.04, (t - last) / 1000); last = t; if (f(Math.max(0, dt)) !== false) requestAnimationFrame(go); }; requestAnimationFrame(go); };

  // The app's plate calculator: the same colours and relative sizes.
  const PLATE = { 25: ['#D93A3A', 150], 20: ['#2F6FDB', 150], 15: ['#E8C12E', 132], 10: ['#2FA35B', 112], 5: ['#F2F2F2', 84], 2.5: ['#3A3A3A', 70], 1.25: ['#B8BCC2', 58] };

  // ---- gym noise: a clank made from a few detuned tones. Off until asked for. ----
  let audio = null;
  function clank(pitch = 1, loud = 0.12) {
    if (!audio) return;
    if (audio.state !== 'running') audio.resume().catch(() => {}); // iOS stops it after a call or a trip to another app
    const t = audio.currentTime;
    [523, 1327, 2217, 3581].forEach((f, i) => {
      const o = audio.createOscillator(), g = audio.createGain();
      o.type = i ? 'triangle' : 'sine'; o.frequency.value = f * pitch;
      g.gain.setValueAtTime(loud / (i + 1), t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.7 / (i + 1));
      o.connect(g).connect(audio.destination); o.start(t); o.stop(t + 0.8);
    });
  }
  const clankFor = (kg) => clank(1.9 - Math.sqrt(kg) * 0.26);
  // An iPhone on silent mutes web audio unless the page says it is playback. That pauses other music, so only while on.
  const session = (type) => { if (navigator.audioSession) navigator.audioSession.type = type; };
  $('noise').onclick = () => {
    const on = $('noise').getAttribute('aria-pressed') !== 'true';
    if (on) { session('playback'); audio = new (window.AudioContext || window.webkitAudioContext)(); clank(1); } else { audio.close(); audio = null; session('auto'); }
    $('noise').setAttribute('aria-pressed', on); $('noise').textContent = `Gym noise: ${on ? 'on' : 'off'}`;
  };

  /** A handful of tiny plates thrown out of an element. */
  function burst(el, n = 18) {
    buzz([30, 40, 60]);
    if (still) return;
    const r = el.getBoundingClientRect(), cols = Object.values(PLATE).slice(0, 4).map((p) => p[0]).concat('#16E29A');
    for (let i = 0; i < n; i++) {
      const b = document.createElement('i'), a = Math.random() * Math.PI * 2, d = 90 + Math.random() * 130;
      b.className = 'bit'; b.style.cssText = `left:${r.left + r.width / 2}px;top:${r.top + r.height / 2}px;background:${cols[i % cols.length]}`;
      document.body.append(b);
      const x = Math.cos(a) * d, y = Math.sin(a) * d - 60;
      b.animate([{ transform: 'none' }, { transform: `translate(${x}px,${y}px) rotate(${x * 3}deg)`, easing: 'ease-in', offset: 0.45 }, { transform: `translate(${x * 1.25}px,${y + 420}px) rotate(${x * 7}deg)`, opacity: 0 }],
        { duration: 1100 + Math.random() * 400, easing: 'cubic-bezier(.1,.7,.4,1)' }).onfinish = () => b.remove();
    }
  }

  // ---- the visit, as a workout ----
  const TOYS = { lift: 5, log: 20, plates: 25, muscles: 20, yoga: 15, iron: 15, curl: 2.5, year: 5, ring: 10, elephant: 25, month: 10, dare: 10, backup: 25, lever: 1.25 };
  const done = new Set(), t0 = Date.now();
  let lifted = 0, addToPit = () => {};
  const lift = (kg) => { lifted += kg; };
  function finish(name) {
    if (done.has(name)) return;
    done.add(name);
    const kg = TOYS[name], [col, h] = PLATE[kg];
    for (const side of ['hl', 'hr']) { const u = document.createElement('u'); u.style.cssText = `height:${Math.round(h * 0.11)}px;background:${col}`; $(side).append(u); }
    clankFor(kg); addToPit(kg); addToPit(kg);
  }

  // ---- opening: tap "lift" up to "up" ----
  {
    const hero = $('hero'), btn = $('lifter'), LOADS = [[10], [20], [25, 15], [25, 25, 10]], TOP = 140, DROP = 92;
    btn.disabled = false; // a plain picture until the script is here
    let h = 0, v = 0, rep = 0, up = false, moving = false, hands = false;
    const load = () => LOADS[Math.min(rep, LOADS.length - 1)], total = () => 20 + 2 * load().reduce((a, b) => a + b, 0);
    const plates = () => { $('hoist-plates').innerHTML = load().map((p, i) => [46 - i * 11, 345 + i * 11].map((x) => `<rect x="${x}" y="${3 - PLATE[p][1] * 0.19}" width="9" height="${PLATE[p][1] * 0.38}" rx="2.5" fill="${PLATE[p][0]}" stroke="rgba(0,0,0,.35)"/>`).join('')).join(''); };
    function draw() {
      const y = TOP + (1 - h) * DROP, shake = !up && h > 0.25 && h < 0.92 ? (Math.random() - 0.5) * 2.4 : 0;
      $('hoist').setAttribute('transform', `translate(${shake} ${y}) rotate(${Math.sin(h * Math.PI) * 3.5} 200 0)`);
      const a = y + 24;
      $('arms').setAttribute('d', `M168 ${a}V268C168 292 182 306 200 306S232 292 232 268V${a}`);
      $('noggin').setAttribute('cy', 270 - h * 14 + shake / 2);
    }
    const tapsFor = () => 2 + Math.min(rep, 3);
    const label = () => { $('lift-tap').textContent = up ? 'Drop it' : rep ? `${total()} kg: tap ${tapsFor()} times` : 'Tap to lift'; btn.setAttribute('aria-label', up ? 'Drop the bar' : `Lift ${total()} kilos`); };
    function lock() {
      up = true; h = 1; v = 0; draw();
      const r = btn.getBoundingClientRect(), H = hero.getBoundingClientRect();
      hero.style.setProperty('--fx', `${r.left - H.left + r.width / 2}px`); hero.style.setProperty('--fy', `${r.top - H.top + r.height * 0.6}px`);
      hero.classList.add('lit'); label();
      if (!hands) return;
      lift(total()); finish('lift'); burst(btn, 10); clankFor(5);
      $('lift-say').textContent = `Rep ${rep + 1}: ${total()} kilos.`;
    }
    function drop() {
      hands = true; up = false; hero.classList.remove('lit');
      const land = () => { h = v = 0; rep++; plates(); draw(); label(); if (!still) kick($('hero').firstElementChild, 'thud'); clankFor(25); buzz(80); };
      if (still) return land();
      loop((dt) => { v -= 9 * dt; h += v * dt; if (h <= 0) { land(); return false; } draw(); });
    }
    btn.onclick = () => {
      if (up) return drop();
      if (intro) { intro = false; h = Math.max(h, 0.3); }
      hands = true;
      if (still) return lock();
      v = Math.max(v, 0) + [2, 1.62, 1.4, 1.26][Math.min(rep, 3)]; buzz(15); clank(2.4, 0.04);
      if (moving) return;
      moving = true;
      loop((dt) => {
        v -= 2.5 * dt; h = Math.max(0, h + v * dt);
        if (h >= 1) { moving = false; lock(); return false; }
        draw();
        if (h === 0 && v < 0) { v = 0; moving = false; return false; }
      });
    };
    // It lifts itself once on a fresh visit: a second and a half, with everything readable throughout.
    let intro = true;
    const fresh = performance.getEntriesByType('navigation')[0]?.type === 'navigate';
    plates();
    if (still || !fresh || scrollY > 200) { intro = false; lock(); }
    else {
      let t = -0.35; draw(); label();
      loop((dt) => {
        if (!intro) return false;
        t += dt / 1.45;
        const k = clamp(t, 0, 1);
        h = k < 0.4 ? 0.55 * (1 - (1 - k / 0.4) ** 3) : k < 0.72 ? 0.55 + (k - 0.4) * 0.2 : 0.614 + 0.386 * ((k - 0.72) / 0.28) ** 2;
        draw();
        if (k >= 1) { intro = false; lock(); return false; }
      });
    }
  }

  // ---- the logo does a rep for every bit of page you scroll ----
  {
    let busy = false;
    const pose = () => {
      busy = false;
      const k = (1 - Math.cos((scrollY / 420) * Math.PI * 2)) / 2 * 34;
      $('mark-bar').setAttribute('transform', `translate(0 ${-k + 8})`);
      $('mark-u').setAttribute('d', `M62 ${84 - k}V118C62 146 80 164 100 164S138 146 138 118V${84 - k}`);
    };
    if (!still) addEventListener('scroll', () => { if (!busy) { busy = true; requestAnimationFrame(pose); } }, { passive: true });
  }

  // ---- log three sets ----
  {
    const rows = [...$('log-sets').querySelectorAll('.set')], ticks = rows.map((r) => r.querySelector('button'));
    let kg = 28, resting = 0;
    const next = () => { const i = rows.findIndex((r) => !r.classList.contains('on')); rows.forEach((r, j) => r.classList.toggle('next', j === i)); return i; };
    next();
    function use(w) {
      kg = w;
      rows.forEach((r) => { if (!r.classList.contains('on')) { const el = r.querySelector('.kg'); el.textContent = w; kick(el, 'bump'); } });
      $('log-nudge').innerHTML = `<span>${w === 30 ? 'Going for 30 kg. Nice.' : 'Try 30 kg × 10 today: +2 kg on last time.'}</span>`;
    }
    $('log-use').onclick = () => { use(30); $('log-say').textContent = 'Every set is filled in. Tick them off.'; ticks.find((t) => t.getAttribute('aria-pressed') === 'false')?.focus({ preventScroll: true }); };
    // The app rests for 1:30. Here it runs thirty times faster.
    function rest() {
      const id = ++resting; let left = 90;
      $('log-rest').classList.add('run');
      loop((dt) => {
        if (id !== resting) return false;
        left = Math.max(0, left - dt * 30);
        const s = Math.ceil(left);
        $('log-clock').textContent = s ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : 'Go';
        $('log-fill').style.transform = `scaleX(${left / 90})`;
        if (!left) { $('log-rest').classList.remove('run'); buzz([120, 60, 120]); return false; }
      });
    }
    ticks.forEach((b, i) => {
      b.onclick = () => {
        if (rows.every((r) => r.classList.contains('on'))) { // all done: start over
          rows.forEach((r, j) => { r.classList.remove('on'); ticks[j].setAttribute('aria-pressed', 'false'); });
          $('log-stamp').classList.remove('hit'); $('log-vol').textContent = '0 kg lifted'; use(30); next(); $('log-say').textContent = 'Again? Go on then.'; return;
        }
        const on = rows[i].classList.toggle('on'); b.setAttribute('aria-pressed', on);
        const sum = rows.reduce((t, r) => t + (r.classList.contains('on') ? Number(r.querySelector('.kg').textContent) * 10 : 0), 0);
        $('log-vol').textContent = `${sum} kg lifted`;
        next();
        lift(Number(rows[i].querySelector('.kg').textContent) * (on ? 10 : -10));
        if (!on) return;
        buzz(20); clankFor(10);
        if (rows.some((r) => !r.classList.contains('on'))) { rest(); $('log-say').textContent = 'Rest started. The next set is ready when you are.'; return; }
        resting++; $('log-rest').classList.remove('run'); $('log-clock').textContent = '1:30'; $('log-fill').style.transform = ''; finish('log');
        const best = rows.some((r) => r.querySelector('.kg').textContent === '30');
        if (best) { kick($('log-stamp'), 'hit'); burst($('log-stamp')); }
        $('log-say').textContent = best ? `${sum} kg, against 840 kg last time.` : '840 kg, same as last time. Next time, take the nudge.';
      };
    });
  }

  // ---- plates ----
  {
    const side = [], GOALS = [100, 142.5, 60, 187.5];
    let goal = 0, crashing = false, whip = 0, whipV = 0, whipping = false;
    const total = () => 20 + 2 * side.reduce((a, b) => a + b, 0);
    function draw(fresh = false) {
      side.sort((a, b) => b - a);
      const t = total(), b = Math.min(34, (t - 20) * 0.11) + whip, y = (x) => { const u = (x - 6) / 388; return (1 - u) ** 2 * (76 + b) + 2 * u * (1 - u) * (76 - b) + u * u * (76 + b); };
      let s = `<path d="M6 ${y(6)}Q200 ${76 - b} 394 ${y(394)}" fill="none" stroke="#9AA0A6" stroke-width="7" stroke-linecap="round"/>`;
      for (const m of [0, 1]) {
        const at = (x) => (m ? 400 - x : x);
        s += `<rect x="${at(112) - 4}" y="${y(112) - 13}" width="8" height="26" rx="3" fill="#9AA0A6"/>`;
        side.forEach((p, i) => { const x = at(101 - i * 12), h = PLATE[p][1] * 0.86; s += `<g transform="rotate(${(m ? 1 : -1) * b * 0.28} ${x} ${y(x)})"><rect class="${fresh && p === fresh && i === side.lastIndexOf(p) ? 'drop' : ''}" x="${x - 5.5}" y="${y(x) - h / 2}" width="11" height="${h}" rx="3" fill="${PLATE[p][0]}" stroke="rgba(0,0,0,.4)"/></g>`; });
      }
      $('pl-bar').innerHTML = s;
      $('pl-bar').setAttribute('aria-label', side.length ? `Each side: ${side.join(', ')} kg` : 'An empty 20 kg bar');
      $('pl-total').textContent = fmt(t); $('pl-total').style.fontWeight = Math.round(clamp(200 + (t - 20) * 3.2, 200, 900));
    }
    /** A loaded bar keeps flexing after the plate lands: a spring that swings further and slower the heavier it is. */
    function shake(p) {
      if (still) return;
      setTimeout(() => {
        whipV += 60 + p * 9; if (whipping) return; whipping = true;
        loop((dt) => {
          whipV += (-whip * 620 / (1 + total() / 160) - whipV * 5) * dt; whip += whipV * dt;
          if (Math.abs(whip) + Math.abs(whipV) / 20 < 0.15) { whip = 0; whipping = false; }
          draw(); return whipping;
        });
      }, 260);
    }
    /** Everything on screen falls to the floor, then gets put back. */
    function collapse() {
      crashing = true; clankFor(25); setTimeout(() => clankFor(20), 120); setTimeout(() => clankFor(15), 260); buzz([200, 60, 300]);
      $('pl-say').textContent = `${fmt(total())} kg. That was an ego lift. Uplift nudges you up a small step at a time for a reason.`;
      lift(0);
      if (!still) for (const el of document.querySelectorAll('header .logo, header .btn, #plates h2, #plates .split p, #pl-total, .readout span, #pl-bar, #pl-rack > *, #pl-strip, #plates .center')) {
        const r = el.getBoundingClientRect();
        if (r.bottom < 0 || r.top > innerHeight) continue;
        const fall = innerHeight - r.bottom - Math.random() * 40, rot = (Math.random() - 0.5) * 80, x = (Math.random() - 0.5) * 80, down = `translate(${x}px,${fall}px) rotate(${rot}deg)`;
        el.animate([{ transform: 'none', easing: 'cubic-bezier(.5,0,.9,.4)' }, { transform: down, offset: 0.22, easing: 'ease-out' }, { transform: `translate(${x}px,${fall - 46}px) rotate(${rot * 0.8}deg)`, offset: 0.29, easing: 'ease-in' }, { transform: down, offset: 0.36 }, { transform: down, offset: 0.68, easing: 'cubic-bezier(.2,.8,.2,1)' }, { transform: 'none' }], { duration: 3400, delay: Math.random() * 160 });
      }
      setTimeout(() => { side.length = 0; crashing = false; draw(); }, still ? 0 : 2500);
      finish('plates');
    }
    function add(p) {
      if (crashing) return;
      side.push(p); draw(p); shake(p); clankFor(p); buzz(25);
      const t = total();
      if (t >= 300) return collapse();
      if (t === GOALS[goal]) { lift(t); finish('plates'); burst($('pl-total')); goal = (goal + 1) % GOALS.length; $('pl-say').textContent = `${fmt(t)} kg: ${side.join(' + ')} on each side. Now make ${fmt(GOALS[goal])}.`; return; }
      $('pl-say').textContent = `${side.map(fmt).join(' + ')} on each side of a 20 kg bar.${t > 200 ? ' Careful now.' : ` Aim for ${fmt(GOALS[goal])}.`}`;
    }
    for (const p of [25, 20, 15, 10, 5, 2.5, 1.25]) {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'disc'; b.textContent = p; b.setAttribute('aria-label', `Add a ${p} kg plate to each side`);
      b.style.cssText = `--d:${Math.round(38 + PLATE[p][1] * 0.24)}px;background:${PLATE[p][0]};color:${[15, 10, 5, 1.25].includes(p) ? '#1D2125' : '#fff'}`;
      let g = null, from, dragged = false;
      b.onpointerdown = (e) => { from = [e.clientX, e.clientY]; dragged = false; b.setPointerCapture(e.pointerId); };
      b.onpointermove = (e) => {
        if (!from) return;
        if (!g && Math.hypot(e.clientX - from[0], e.clientY - from[1]) > 8) { g = b.cloneNode(true); g.classList.add('ghost'); document.body.append(g); b.style.opacity = 0.25; dragged = true; }
        if (g) { g.style.left = `${e.clientX - b.offsetWidth / 2}px`; g.style.top = `${e.clientY - b.offsetHeight / 2}px`; }
      };
      const end = (e) => {
        if (g) { g.remove(); g = null; b.style.opacity = ''; const r = $('pl-bar').getBoundingClientRect(); if (e.type === 'pointerup' && e.clientY < r.bottom + 14 && e.clientY > r.top - 60) add(p); }
        from = null;
      };
      b.onpointerup = end; b.onpointercancel = end;
      b.onclick = () => { if (dragged) { dragged = false; return; } add(p); };
      $('pl-rack').append(b);
    }
    $('pl-strip').onclick = () => { if (crashing) return; side.length = 0; draw(); $('pl-say').textContent = `Just the bar. Can you make ${fmt(GOALS[goal])} kg?`; };
    draw();
  }

  // ---- muscles: main muscles get the full set, helpers half, as in the app ----
  {
    const GROUP = { chest: 'Chest', 'upper-back': 'Back', 'lower-back': 'Back', trapezius: 'Back', deltoids: 'Shoulders', biceps: 'Arms', triceps: 'Arms', forearm: 'Arms', quadriceps: 'Legs', hamstring: 'Legs', gluteal: 'Legs', adductors: 'Legs', calves: 'Legs', tibialis: 'Legs', abs: 'Core', obliques: 'Core' };
    const MOVES = [['bench-press-bb', 'Bench', 'chest', 'triceps deltoids', 'Chest'], ['back-squat', 'Squat', 'quadriceps gluteal', 'adductors hamstring lower-back', 'Legs'], ['bb-bent-row', 'Row', 'upper-back', 'biceps deltoids lower-back', 'Back'], ['ohp-bb', 'Press', 'deltoids', 'triceps trapezius', 'Shoulders'],
      ['bb-curl', 'Curl', 'biceps', 'forearm', 'Arms'], ['deadlift', 'Deadlift', 'lower-back hamstring gluteal', 'upper-back trapezius forearm quadriceps', 'Back'], ['plank', 'Plank', 'abs', 'obliques', 'Core'], ['calf-raise', 'Calf raise', 'calves', '', 'Legs']];
    const sets = {}, groups = { Legs: 0, Back: 0, Shoulders: 0, Arms: 0, Core: 0, Chest: 0 };
    const buttons = [];
    const paint = () => {
      const max = Math.max(1, ...Object.values(sets));
      $('body').querySelectorAll('.mu').forEach((p) => p.style.setProperty('--l', `${sets[p.dataset.m] ? Math.ceil((sets[p.dataset.m] / max) * 4) * 25 : 0}%`));
      const [g, n] = Object.entries(groups).sort((a, b) => a[1] - b[1])[0];
      $('body-say').textContent = n ? 'Nothing skipped. That is a proper week.' : `${g} is your lightest: 0 sets.`;
      if (n && !done.has('muscles')) { finish('muscles'); burst($('body')); }
    };
    const work = ([, , main, help, g], n = 3) => { main.split(' ').forEach((m) => { sets[m] = (sets[m] || 0) + n; }); if (help) help.split(' ').forEach((m) => { sets[m] = (sets[m] || 0) + n / 2; }); groups[g] += n; };
    MOVES.forEach((m) => {
      const b = document.createElement('button'), src = (i) => `assets/illustrations/${m[0]}/${i}.svg`;
      b.type = 'button'; b.innerHTML = `<img src="${src(1)}" alt="" width="84" height="84" loading="lazy" />${m[1]}`;
      const img = b.firstChild; let busy = false;
      b.onclick = async () => {
        buttons.forEach((x) => x.classList.remove('hintme')); work(m); paint(); clank(1.6, 0.05); buzz(20);
        if (busy) return; busy = true;
        for (const i of [3, 1, 3, 1]) { img.src = src(i); await wait(260); }
        busy = false;
      };
      buttons.push(b); $('moves').append(b);
    });
    work(MOVES[0], 12); paint();
    // The body is only fetched when it comes near the screen.
    const near = new IntersectionObserver(async ([e]) => {
      if (!e.isIntersecting) return;
      near.disconnect();
      try {
        const r = await fetch('assets/body.svg'); if (!r.ok) return;
        $('body').innerHTML = await r.text(); $('body').querySelector('svg').setAttribute('aria-hidden', 'true'); paint();
      } catch { /* the plain picture stays */ }
    }, { rootMargin: '600px' });
    near.observe($('body'));
    // Run a finger over the body: muscles warm up under it, cool down behind it, and each points at an exercise.
    let hot = null;
    const warm = (e) => {
      const m = document.elementFromPoint(e.clientX, e.clientY)?.dataset?.m; if (m === hot) return;
      $('body').querySelectorAll('.hot').forEach((x) => x.classList.remove('hot')); hot = m; if (!m) return;
      $('body').querySelectorAll(`[data-m="${m}"]`).forEach((x) => x.classList.add('hot')); buzz(8); point(m);
    };
    $('body').onpointermove = $('body').onpointerdown = warm;
    $('body').onpointerleave = $('body').onpointercancel = () => { hot = null; $('body').querySelectorAll('.hot').forEach((x) => x.classList.remove('hot')); };
    const point = (m) => {
      // The move that works it most: as a main muscle, then as a helper in its own group, then as any helper. Shins have none, so they get the group's.
      const is = [(x) => x[2].split(' ').includes(m), (x) => x[3].split(' ').includes(m) && x[4] === GROUP[m], (x) => x[3].split(' ').includes(m), (x) => x[4] === GROUP[m]], i = MOVES.findIndex(is.find((f) => MOVES.some(f)));
      buttons.forEach((b, j) => b.classList.toggle('hintme', j === i));
      $('body-say').textContent = `${MOVES[i][4] === GROUP[m] || MOVES[i][2].includes(m) ? GROUP[m] : m[0].toUpperCase() + m.slice(1)}: try the ${MOVES[i][1].toLowerCase()}.`;
    };
  }

  // ---- hold ----
  {
    const b = $('hold'), SECS = 5;
    let on = false, side = 0;
    const ring = (k) => { $('hold-ring').style.strokeDasharray = `${k} 1`; };
    function start() {
      if (on) return;
      if (side > 1) { side = 0; b.classList.remove('flip'); }
      on = true; let t = 0, said = '';
      document.body.classList.add('holding'); buzz(20);
      loop((dt) => {
        if (!on) return false;
        t += dt; ring(Math.min(1, t / SECS));
        const n = String(Math.max(0, Math.ceil(SECS - t))); if (n !== said) { said = n; $('hold-n').textContent = n; }
        if (t < SECS) return;
        side++; stop(true); return false;
      });
    }
    function stop(made = false) {
      if (!on) return;
      on = false; document.body.classList.remove('holding'); ring(0);
      if (!made) { kick(b, 'wobble'); $('hold-n').textContent = 'Press and hold'; $('hold-say').textContent = 'You wobbled. Breathe, and go again.'; return; }
      buzz([120, 60, 120]); clank(0.8, 0.08);
      if (side === 1) { b.classList.add('flip'); $('hold-n').textContent = 'Switch sides'; $('hold-say').textContent = 'One side done. Now the other.'; }
      else { $('hold-n').textContent = 'Again?'; $('hold-say').textContent = 'Both sides, logged as 2 × 5 seconds.'; finish('yoga'); burst(b); }
    }
    b.onpointerdown = (e) => { if (e.button === 0) start(); };
    for (const ev of ['pointerup', 'pointercancel', 'pointerleave', 'blur']) b.addEventListener(ev, () => stop());
    let keyed = false;
    b.onkeydown = (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); keyed = true; if (!e.repeat) start(); } };
    b.onkeyup = (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); stop(); } };
    b.onclick = (e) => { if (e.detail === 0 && !keyed) (on ? stop() : start()); keyed = false; }; // screen readers "click": one to start, it ends by itself
    b.oncontextmenu = (e) => e.preventDefault();
    addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
  }

  // ---- iron: the app's own trend maths (10% a day) over made-up weigh-ins ----
  {
    const N = 43, raw = Array.from({ length: N }, (_, i) => 83 - i * 0.062 + 0.75 * Math.sin(i * 2.1 + 0.4) + 0.5 * Math.sin(i * 5.3 + 1.6) + 0.3 * Math.cos(i * 3.7));
    const trend = []; raw.forEach((w, i) => trend.push(i ? trend[i - 1] + 0.1 * (w - trend[i - 1]) : 83));
    const X = (i) => (i / (N - 1)) * 360, Y = (w) => 158 - ((w - 79) / 5.8) * 146;
    const kg = (n) => `${n.toFixed(1)} kg`, jump = raw[N - 1] - raw[N - 2], week = trend[N - 8] - trend[N - 1];
    $('ir-plan').setAttribute('d', `M0 ${Y(83)}L360 ${Y(80.6)}`);
    $('ir-raw').textContent = kg(raw[N - 1]);
    const first = `${jump > 0 ? 'Up' : 'Down'} ${kg(Math.abs(jump))} since yesterday. Panic? Drag the iron across first.`;
    $('ir-say').textContent = first;
    const box = $('ir-range').parentElement;
    function draw() {
      const p = $('ir-range').value / 100, at = p * (N + 3) - 2;
      const pt = raw.map((w, i) => { const k = clamp((at - i) / 2 + 0.5, 0, 1); return w + (trend[i] - w) * k; });
      $('ir-line').setAttribute('d', `M${pt.map((w, i) => `${X(i).toFixed(1)} ${Y(w).toFixed(1)}`).join('L')}`);
      const i = clamp(Math.round(p * (N - 1)), 0, N - 1), W = box.clientWidth, H = box.clientHeight;
      $('ir-iron').style.transform = `translate(${p * (W - 84)}px,${(Y(trend[i]) / 170) * H - 58}px) rotate(${p > 0 && p < 1 ? 4 : 0}deg)`;
      const all = p >= 0.985; $('irontoy').classList.toggle('done', all);
      $('ir-trend').textContent = p < 0.05 ? '?' : kg(trend[i]);
      $('ir-say').textContent = all ? `The trend is down ${kg(week)} this week. Carry on.` : p > 0.03 ? 'Keep ironing.' : first;
      if (all && !done.has('iron')) { finish('iron'); buzz(40); }
    }
    $('ir-range').oninput = draw; addEventListener('resize', draw); draw();
  }

  // ---- the demo clip: plays only on screen, light or dark to match the page; with reduced motion it waits for a tap ----
  {
    const v = $('demo-video'), dark = matchMedia('(prefers-color-scheme: dark)');
    const pick = () => { const s = dark.matches ? '' : '-light', src = `assets/demo/demo${s}.mp4`; if (v.getAttribute('src') === src) return; const on = !v.paused; v.poster = `assets/demo/poster${s}.jpg`; v.src = src; if (on) v.play().catch(() => {}); };
    pick(); dark.addEventListener('change', pick);
    if (!still) { v.controls = false; new IntersectionObserver(([e]) => (e.isIntersecting ? v.play().catch(() => { v.controls = true; }) : v.pause()), { threshold: 0.4 }).observe(v); }
  }

  // ---- curl your phone ----
  {
    const REPS = 10; let k = 0, n = 0, high = false, live = false;
    function pose(to) {
      k = clamp(to, 0, 1);
      $('fore').setAttribute('transform', `rotate(${64 - k * 132} 110 226)`); $('bicep').setAttribute('rx', 30 + k * 17); $('bicep').setAttribute('ry', 46 - k * 8); $('curl-range').value = k * 100;
      if (k > 0.82) high = true;
      if (high && k < 0.25) {
        high = false; n++; lift(0.2); buzz(30); clank(2, 0.06); $('curl-n').textContent = n;
        $('curl-say').textContent = n < REPS ? (live ? `${REPS - n} to go. Squeeze at the top.` : `${REPS - n} to go.`) : `Phone curls: ${n} reps at about 0.2 kg. Everyone starts somewhere.`;
        if (n === REPS) { finish('curl'); burst($('gym')); }
      }
    }
    pose(0);
    // By hand: drag the fist.
    const f = $('fist'); let y0 = null, k0 = 0;
    f.onpointerdown = (e) => { y0 = e.clientY; k0 = k; f.setPointerCapture(e.pointerId); };
    f.onpointermove = (e) => { if (y0 !== null) pose(k0 + (y0 - e.clientY) / ($('gym').clientHeight * 0.62)); };
    f.onpointerup = f.onpointercancel = () => { y0 = null; };
    $('curl-range').oninput = (e) => pose(e.target.value / 100);
    // By phone: gravity along its long side says how far it is curled. Hanging down: about -1. Curled up: about 1.
    let g = null;
    function motion(e) {
      const a = e.accelerationIncludingGravity; if (!a || a.y === null) return;
      const len = Math.hypot(a.x, a.y, a.z) || 1, sign = /iPhone|iPad/.test(navigator.userAgent) ? -1 : 1, now = (a.y / len) * sign;
      if (g === null) { g = now; live = true; $('curl-go').hidden = true; $('curl-say').textContent = 'Arm down, then curl. Ten reps.'; }
      g += (now - g) * 0.25; pose((g + 0.6) / 1.4);
    }
    if ('DeviceMotionEvent' in window && matchMedia('(pointer: coarse)').matches) {
      $('curl-go').hidden = false;
      $('curl-go').onclick = async () => {
        try { if (DeviceMotionEvent.requestPermission && (await DeviceMotionEvent.requestPermission()) !== 'granted') throw 0; addEventListener('devicemotion', motion); setTimeout(() => { if (!live) $('curl-say').textContent = 'No motion sensor here. Drag the fist instead.'; }, 1500); }
        catch { $('curl-say').textContent = 'No motion sensor, no problem. Drag the fist instead.'; }
      };
      // Stop listening once the arm is off screen.
      new IntersectionObserver(([e]) => { if (!e.isIntersecting && live) { removeEventListener('devicemotion', motion); live = false; g = null; $('curl-go').hidden = false; } }).observe($('gym'));
    }
  }

  // ---- the year: 371 days in a heap, swept back into a calendar (an example year, with a break in it) ----
  {
    const cv = $('year-cv'), cx = cv.getContext('2d'), N = 53 * 7, D = [];
    let W = 0, H = 0, cell = 0, ptr = null, seen = false, live = false, idle = 0, home = 0, colour = [];
    const rnd = (i) => { const x = Math.sin(i * 127.1) * 43758.5453; return x - Math.floor(x); }; // the same year on every visit
    for (let i = 0; i < N; i++) { const w = Math.floor(i / 7), d = i % 7; D.push({ w, d, on: !(w > 29 && w < 33) && rnd(i) < [0.86, 0.12, 0.8, 0.2, 0.74, 0.4, 0.05][d], back: false, vx: 0, vy: 0 }); }
    const days = D.filter((p) => p.on).length;
    function size() {
      const r = Math.min(2, devicePixelRatio || 1), css = getComputedStyle(cv), first = !W;
      W = cv.clientWidth; H = cv.clientHeight; cv.width = W * r; cv.height = H * r; cx.setTransform(r, 0, 0, r, 0, 0);
      colour = [css.getPropertyValue('--mint'), css.getPropertyValue('--line'), css.getPropertyValue('--muted')];
      const bands = W < 700 ? 2 : 1, per = Math.ceil(53 / bands); cell = W / per; const top = (H - (bands * 7.8 - 0.8) * cell) / 2; // a phone shows the year as two halves
      D.forEach((p, i) => {
        p.hx = (p.w % per + 0.5) * cell; p.hy = top + (Math.floor(p.w / per) * 7.8 + p.d + 0.5) * cell;
        if (!p.back) { const u = rnd(i + 900); p.x = W * (0.03 + 0.94 * u); p.y = H - cell * (0.5 + rnd(i + 400) * (1 + 6 * Math.sin(u * Math.PI))); p.a = rnd(i + 70) * 6; } else if (first || still) { p.x = p.hx; p.y = p.hy; }
      });
      wake();
    }
    function draw() {
      cx.clearRect(0, 0, W, H); const s = cell * 0.8;
      for (const p of D) {
        cx.save(); cx.translate(p.x, p.y); cx.rotate(p.a); cx.fillStyle = p.on ? colour[0] : colour[1]; cx.globalAlpha = p.back || p.on ? 1 : 0.8;
        cx.beginPath(); cx.roundRect ? cx.roundRect(-s / 2, -s / 2, s, s, s * 0.28) : cx.rect(-s / 2, -s / 2, s, s); cx.fill(); cx.restore();
      }
    }
    function step(dt) {
      let moving = false;
      for (const p of D) {
        if (!p.back) continue;
        let ax = (p.hx - p.x) * 90, ay = (p.hy - p.y) * 90;
        if (ptr) { const dx = p.x - ptr[0], dy = p.y - ptr[1], d = Math.hypot(dx, dy) || 1, R = 62; if (d < R) { const f = (1 - d / R) * 5200; ax += (dx / d) * f; ay += (dy / d) * f; } }
        p.vx = (p.vx + ax * dt) * Math.exp(-9 * dt); p.vy = (p.vy + ay * dt) * Math.exp(-9 * dt); p.x += p.vx * dt; p.y += p.vy * dt; p.a *= Math.exp(-6 * dt);
        if (Math.abs(p.vx) + Math.abs(p.vy) > 3) moving = true;
      }
      return moving;
    }
    function wake() {
      idle = 0; if (still) { D.forEach((p) => { if (p.back) { p.x = p.hx; p.y = p.hy; p.a = 0; } }); draw(); return; }
      draw(); if (live || !seen) return; live = true;
      loop((dt) => { idle = step(dt) || ptr ? 0 : idle + dt; draw(); if (!seen || idle > 0.5) { live = false; return false; } });
    }
    /** Every day in the finger's column of the heap goes home. */
    function sweep(x) {
      let n = 0;
      for (const p of D) if (!p.back && Math.abs(p.x - x) < Math.max(20, W * 0.035)) { p.back = true; p.vx = (rnd(p.w + p.d * 60) - 0.5) * 500; p.vy = -300 - rnd(p.d + p.w * 9) * 500; home += p.on; n++; }
      if (n) { buzz(6); clank(1.5 + x / W, 0.02); const all = D.every((p) => p.back);
        $('year-say').textContent = all ? `${days} training days, and the gap in the middle didn’t undo any of them. An example year.` : `${home} training days back where they belong.`;
        if (all) { finish('year'); burst($('year')); } }
      wake();
    }
    const at = (e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    let last = null;
    $('year').onpointerdown = $('year').onpointermove = (e) => { // fill in the path, so a fast swipe leaves nobody behind
      const [x, y] = at(e), from = last ?? x; ptr = [x, y]; last = x;
      const n = Math.ceil(Math.abs(x - from) / 16) || 1; for (let i = 1; i <= n; i++) sweep(from + (x - from) * i / n);
    };
    $('year').onpointerleave = $('year').onpointercancel = $('year').onpointerup = () => { ptr = null; last = null; wake(); };
    $('year').onclick = async (e) => { if (e.detail) return; for (let i = 0; i <= 40; i++) { sweep(W * i / 40); await wait(24); } }; // from the keyboard: one press sweeps it all
    addEventListener('resize', () => { if (cv.clientWidth !== W) size(); }); matchMedia('(prefers-color-scheme: dark)').addEventListener('change', size);
    size(); new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) wake(); }).observe(cv);
  }

  // ---- weekly ring ----
  {
    let was = false;
    ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].forEach((d) => {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = d[0]; b.setAttribute('aria-label', d); b.setAttribute('aria-pressed', 'false');
      b.onclick = () => {
        b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true');
        const n = $('days').querySelectorAll('[aria-pressed="true"]').length, met = n >= 3;
        $('ring-n').textContent = n; $('ring-arc').style.strokeDasharray = `${Math.min(n, 3)} 3`; buzz(15); clank(1.2 + n * 0.12, 0.06);
        $('ring-say').textContent = n === 0 ? 'Tap the days you trained.' : !met ? `${3 - n} to go. The empty days are rest, not failure.` : n === 3 ? 'Goal met.' : n === 7 ? 'Seven? Take a rest day.' : `Goal smashed: ${n} this week. Everything from here is a bonus.`;
        if (met !== was) { was = met; if (!still) kick($('flap'), 'turn'); setTimeout(() => { $('flap').textContent = met ? 8 : 7; }, still ? 0 : 250); if (met) { kick(document.querySelector('.ring'), 'burst'); burst(document.querySelector('.ring')); finish('ring'); } }
      };
      $('days').append(b);
    });
  }

  // ---- elephant ----
  {
    let n = 0, over = false;
    const arm = $('saw-arm'), COL = ['#D93A3A', '#E8C12E', '#2FA35B', '#F2F2F2', '#16E29A'];
    const tilt = (a) => arm.setAttribute('style', `transform:translate(200px,206px) rotate(${a}deg)`);
    tilt(14);
    /** Down the whole screen on a parachute. */
    function parachute() {
      if (still) return;
      const s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', '-90 -230 190 240'); s.setAttribute('class', 'para');
      s.innerHTML = '<path d="M-80-150C-74-250 86-250 92-150Q64-166 35-150Q6-166-23-150Q-51-166-80-150Z" fill="#D93A3A"/><path d="M-80-150L0-84M-23-150L4-84M35-150L14-84M92-150L20-84" stroke="#6B7278" stroke-width="2"/>';
      s.append($('saw-ele').firstElementChild.cloneNode(true)); s.lastChild.removeAttribute('transform'); document.body.append(s);
      const x = innerWidth / 2 - 85, H = innerHeight;
      s.animate([0, 0.25, 0.5, 0.75, 1].map((p, i) => ({ transform: `translate(${x + (i % 2 ? 50 : -50)}px,${-230 + p * (H + 260)}px) rotate(${i % 2 ? 9 : -9}deg)`, easing: 'ease-in-out' })), { duration: 5600 })
        .onfinish = () => { s.remove(); $('saw-ele').style.visibility = ''; $('saw-ele').classList.remove('fly'); };
    }
    $('saw-go').onclick = async () => {
      if (over) { if ($('saw-ele').classList.contains('fly')) return; over = false; n = 0; $('saw-pile').innerHTML = ''; tilt(14); $('saw-t').textContent = 0; $('saw-go').textContent = 'Do a set: 10 × 50 kg'; $('saw-say').textContent = 'The elephant is winning.'; return; }
      if (n >= 10) return;
      n++; lift(500); clankFor(20); buzz(25);
      const r = document.createElementNS(NS, 'rect');
      for (const [k, v] of Object.entries({ x: -148 + (n % 2 ? 0 : 5), y: -5 - n * 13, width: 62, height: 12, rx: 4, fill: COL[n % 5], class: 'drop' })) r.setAttribute(k, v);
      $('saw-pile').append(r); $('saw-t').textContent = n / 2;
      tilt(n < 10 ? 14 - n * 1.1 + (n % 2 ? -2 : 0) : -14);
      $('saw-say').textContent = ['', 'One set down.', '1 tonne: about a small car.', 'The elephant is still winning.', '2 tonnes. It noticed.', 'Halfway there.', '3 tonnes. It looks worried.', 'It’s getting light on its feet.', '4 tonnes. Don’t stop now.', 'One. More. Set.', '5 tonnes lifted. About an elephant.'][n];
      if (n < 10) return;
      over = true; finish('elephant'); burst($('saw')); $('saw-go').textContent = 'Put it down gently';
      if (!still) { kick($('saw-ele'), 'fly'); await wait(850); $('saw-ele').style.visibility = 'hidden'; parachute(); }
    };
  }

  // ---- tear-off month (the numbers are the demo log's, as in the screenshots) ----
  {
    const pages = [['September', '<b>30</b>Last day of the month', ''], ['September, wrapped', '<b>15</b>workouts on 15 days', ''], ['September, wrapped', '<b>137 t</b>lifted. Nearly a blue whale.', 'word'], ['September, wrapped', '<b>Leg Press</b>heaviest lift, 150 kg', 'word'], ['September, wrapped', '<b>26</b>personal bests', '']];
    const pad = $('pad'); let i = 0, from = null, dx = 0, slid = false;
    const deal = () => { i = 0; pad.innerHTML = pages.map((p, j) => `<span class="${p[2]}" data-top="${p[0]}" style="z-index:${9 - j};rotate:${j ? (j % 2 ? 0.8 : -0.8) : 0}deg" ${j ? 'aria-hidden="true"' : ''}>${p[1]}</span>`).join(''); };
    deal();
    function tear(dir) {
      if (i === pages.length - 1) { deal(); $('pad-say').textContent = 'A fresh month. Go again.'; return; }
      const el = pad.children[i++]; pad.children[i].removeAttribute('aria-hidden'); el.setAttribute('aria-hidden', 'true'); el.style.pointerEvents = 'none'; buzz(20); clank(3, 0.03);
      if (still) el.style.visibility = 'hidden';
      else el.animate([{ transform: `translate(${dx}px,0) rotate(${dx * 0.06}deg)` }, { transform: `translate(${dir * 170}px,60px) rotate(${dir * 26}deg)`, opacity: 1, offset: 0.5 }, { transform: `translate(${dir * 230}px,420px) rotate(${dir * 60}deg)`, opacity: 0 }], { duration: 620, easing: 'ease-in', fill: 'forwards' });
      const last = i === pages.length - 1;
      $('pad-say').textContent = last ? 'That was September. Ready to share.' : `${pages.length - 1 - i} more to tear.`;
      if (last) finish('month');
    }
    pad.onpointerdown = (e) => { from = e.clientX; dx = 0; slid = false; };
    pad.onpointermove = (e) => { if (from === null) return; dx = e.clientX - from; if (Math.abs(dx) > 6) { slid = true; if (!pad.hasPointerCapture(e.pointerId)) pad.setPointerCapture(e.pointerId); pad.children[i].style.transform = `translate(${dx}px,${Math.abs(dx) * 0.08}px) rotate(${dx * 0.06}deg)`; } };
    const end = (e) => { if (from === null) return; from = null; if (!slid) return; if (e.type === 'pointerup' && Math.abs(dx) > 55) tear(Math.sign(dx)); else pad.children[i].style.transform = ''; };
    pad.onpointerup = end; pad.onpointercancel = end;
    pad.onclick = () => { if (slid) { slid = false; return; } dx = 0; tear(i % 2 ? -1 : 1); };
  }

  // ---- flick a dare ----
  {
    const c = $('dare'); let from = null, track = [], moved = false, sent = false;
    const back = (x, y) => { c.style.transform = ''; if (!still) c.animate([{ transform: `translate(${x}px,${y}px)` }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.3,1.6,.5,1)' }); };
    async function send(x = 0, y = 0) {
      sent = true; const a = c.getBoundingClientRect(), b = $('pal').getBoundingClientRect();
      const tx = x + b.left + b.width / 2 - a.left - a.width / 2, ty = y + b.top + b.height / 2 - a.top - a.height / 2;
      c.style.transform = '';
      if (!still) await c.animate([{ transform: `translate(${x}px,${y}px)` }, { transform: `translate(${tx}px,${ty}px) rotate(365deg) scale(.25)`, opacity: 0.9 }], { duration: 480, easing: 'cubic-bezier(.2,.7,.4,1)' }).finished.catch(() => {});
      c.style.visibility = 'hidden'; $('pal').classList.add('got'); $('pal-in').innerHTML = 'A challenge for you: the 3-minute plank';
      $('dare-say').textContent = 'Delivered. They have 28 days to hold it.'; burst($('pal'), 12); clank(2.2); finish('dare');
      await wait(2600); c.style.visibility = ''; sent = false; back(0, 260);
    }
    c.onpointerdown = (e) => { if (sent) return; from = [e.clientX, e.clientY]; track = [[e.timeStamp, e.clientX, e.clientY]]; moved = false; c.setPointerCapture(e.pointerId); };
    c.onpointermove = (e) => { if (!from) return; const x = e.clientX - from[0], y = e.clientY - from[1]; if (Math.hypot(x, y) > 6) moved = true; c.style.transform = `translate(${x}px,${y}px) rotate(${x * 0.08}deg)`; track.push([e.timeStamp, e.clientX, e.clientY]); if (track.length > 6) track.shift(); };
    const end = (e) => {
      if (!from) return; const x = e.clientX - from[0], y = e.clientY - from[1], [t, , py] = track[0]; from = null;
      if (!moved) return;
      const vy = (e.clientY - py) / Math.max(16, e.timeStamp - t);
      if (e.type === 'pointerup' && (vy < -0.35 || y < -90)) send(x, y); else { back(x, y); $('dare-say').textContent = 'More wrist. Flick it upwards.'; }
    };
    c.onpointerup = end; c.onpointercancel = end;
    c.onclick = () => { if (moved) { moved = false; return; } if (!sent) send(); };
    // The real thing: the same link the app makes. The browser's own share sheet, or the clipboard.
    $('dare-real').onclick = async (e) => {
      const url = e.currentTarget.href, el = e.currentTarget;
      try {
        if (navigator.share) { e.preventDefault(); await navigator.share({ text: 'I dare you: the 3-minute plank.', url }); }
        else if (navigator.clipboard) { e.preventDefault(); await navigator.clipboard.writeText(url); el.textContent = 'Link copied. Paste it to a friend'; }
      } catch (err) { if (err?.name !== 'AbortError') location.href = url; }
    };
  }

  // ---- privacy and Online backup ----
  {
    const bk = $('bk'), items = [...$('bk-items').children], photo = items.at(-1), rest = items.slice(0, -1);
    let on = false, busy = false, cloud = false, dead = false, lost = false; // cloud: a copy is on the server
    const say = (t) => { $('bk-say').textContent = t; };
    const main = (t) => { $('bk-main').textContent = t; };
    const sync = () => { $('bk-switch').setAttribute('aria-checked', on); bk.dataset.on = on ? 1 : 0; $('bk-del').hidden = !cloud || dead; $('bk-cloudsay').textContent = cloud ? 'Latest backup, tied to your email' : 'Nothing here'; };
    async function fly(from, to) {
      const jobs = from.map(async (el, i) => {
        await wait(i * 90);
        const t = document.createElement('i'); t.textContent = el.textContent; t.style.visibility = 'hidden'; to.append(t);
        if (!still) {
          const a = el.getBoundingClientRect(), b = t.getBoundingClientRect(), f = document.createElement('i');
          f.className = 'flying'; f.textContent = el.textContent; f.style.left = `${a.left}px`; f.style.top = `${a.top}px`; document.body.append(f);
          await f.animate([{ transform: 'none' }, { transform: `translate(${(b.left - a.left) / 2 + 30}px,${(b.top - a.top) / 2 - 20}px) rotate(12deg) scale(1.15)` }, { transform: `translate(${b.left - a.left}px,${b.top - a.top}px)` }], { duration: 620, easing: 'ease-in-out' }).finished.catch(() => {});
          f.remove();
        }
        t.style.visibility = ''; clank(1.5 + i * 0.15, 0.05);
      });
      await Promise.all(jobs);
    }
    async function backUp() { $('bk-slots').innerHTML = ''; await fly(rest, $('bk-slots')); cloud = true; kick(photo, 'stay'); }
    $('bk-switch').onclick = async () => {
      if (busy || dead) return;
      if (on) { on = false; sync(); say(cloud ? 'Signed out. Backups stop. The online copy stays until you delete it.' : 'Off. Nothing leaves the phone.'); return; }
      busy = true; $('bk-switch').setAttribute('aria-checked', 'true');
      say('You sign in with your email. There’s no password.'); $('bk-code').hidden = false;
      const digits = [...$('bk-digits').children]; digits.forEach((d) => { d.textContent = ''; });
      await wait(500); for (const d of digits) { d.textContent = Math.floor(Math.random() * 10); buzz(8); clank(2.6, 0.03); await wait(140); }
      await wait(400); $('bk-code').hidden = true; on = true; sync(); say('Backing up…');
      await backUp(); sync(); say('Backed up, and it repeats once a day when you open Uplift. The photos stayed on the phone.'); busy = false;
    };
    const fresh = () => { dead = lost = false; $('bk-old').classList.remove('dead'); $('bk-new').classList.remove('here'); $('bk-fresh').innerHTML = ''; main('Drop the phone'); };
    $('bk-main').onclick = async () => {
      if (busy) return;
      if (dead === 'over') { fresh(); sync(); say(on ? 'Back to the start, with Online backup on.' : 'Back to the start. Flip the switch this time?'); return; }
      busy = true;
      if (!dead) {
        dead = true; lost = !cloud; $('bk-old').classList.add('dead'); clankFor(25); buzz([200, 80, 120]); sync();
        await wait(900); $('bk-new').classList.add('here');
        if (lost) { dead = 'over'; say('Gone. No Online backup, and no backup file saved. Rewind and try it with the switch on.'); main('Rewind'); }
        else { say('Crunch. New phone, same email, another 6-digit code.'); main('Sign in and restore'); }
      } else {
        await fly([...$('bk-slots').children], $('bk-fresh')); dead = 'over'; burst($('bk-new')); finish('backup');
        say('Everything is back except the photos, which were never uploaded. A backup file you save yourself can keep those too.'); main('Rewind');
      }
      busy = false;
    };
    $('bk-del').onclick = () => { if (busy) return; cloud = on = false; $('bk-slots').innerHTML = ''; sync(); buzz(60); say('Deleted from our server, history and all. Your phone keeps everything.'); };
    sync();
  }

  // ---- lever: a random guide ----
  {
    const POOL = [['deadlift', 'conventional-deadlift', 'the deadlift'], ['back-squat', 'barbell-back-squat', 'the back squat'], ['bench-press-bb', 'barbell-bench-press', 'the bench press'], ['ohp-bb', 'barbell-overhead-press', 'the overhead press'], ['push-up', 'push-ups', 'push-ups'], ['walking-lunge', 'walking-lunge', 'the walking lunge'], ['goblet-squat', 'goblet-squat', 'the goblet squat'], ['surya-namaskar', 'sun-salutation-surya-namaskar', 'the sun salutation'], ['bb-curl', 'barbell-biceps-curl', 'the biceps curl'], ['bb-bent-row', 'barbell-bent-over-row', 'the bent-over row']];
    let at = 0, busy = false;
    $('lever').onclick = async () => {
      if (busy) return; busy = true;
      at = (at + 1 + Math.floor(Math.random() * (POOL.length - 1))) % POOL.length;
      const [id, slug, name] = POOL[at], reels = [...$('reels').children];
      $('lever').classList.add('pull'); buzz(30); clank(0.7); $('slot-link').textContent = 'Spinning…';
      if (!still) reels.forEach((r) => r.classList.add('spin'));
      const ready = reels.map((r, i) => { const im = new Image(300, 300); im.alt = ''; im.src = `assets/illustrations/${id}/${i + 1}.svg`; return im.decode().catch(() => {}).then(() => im); });
      await wait(350); $('lever').classList.remove('pull');
      for (let i = 0; i < 3; i++) { await wait(380); const im = await ready[i]; reels[i].replaceChildren(im); reels[i].classList.remove('spin'); clank(1 + i * 0.25, 0.08); buzz(25); }
      $('slot-link').href = `/exercises/${slug}/`; $('slot-link').textContent = `How to do ${name}`; finish('lever'); busy = false;
    };
  }

  // ---- the pit: every plate you earned, with weight. Circles, walls and a floor. ----
  {
    const cv = $('pit'), cx = cv.getContext('2d'), P = []; let W = 0, H = 0, live = false, seen = false, held = null, ptr = null, quiet = 0;
    const size = () => { const d = Math.min(2, devicePixelRatio || 1); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * d; cv.height = H * d; cx.setTransform(d, 0, 0, d, 0, 0); P.forEach((p) => { p.x = clamp(p.x, p.r, W - p.r); }); draw(); };
    addToPit = (kg) => { const r = PLATE[kg][1] * 0.23 + 6; P.push({ kg, r, x: r + Math.random() * Math.max(1, W - 2 * r), y: -r - Math.random() * 160, vx: (Math.random() - 0.5) * 200, vy: 0, a: Math.random() * 6 }); wake(); };
    function draw() {
      cx.clearRect(0, 0, W, H);
      for (const p of P) {
        cx.save(); cx.translate(p.x, p.y); cx.rotate(p.a); cx.fillStyle = PLATE[p.kg][0]; cx.strokeStyle = '#1D2125'; cx.lineWidth = 2.5;
        cx.beginPath(); cx.arc(0, 0, p.r, 0, 7); cx.fill(); cx.stroke(); cx.lineWidth = 1.5; cx.beginPath(); cx.arc(0, 0, p.r * 0.72, 0, 7); cx.stroke();
        cx.fillStyle = '#1D2125'; cx.beginPath(); cx.arc(0, 0, 4, 0, 7); cx.fill();
        cx.fillStyle = [15, 10, 5, 1.25].includes(p.kg) ? '#1D2125' : '#fff'; cx.font = `800 ${p.r * 0.42}px Archivo, sans-serif`; cx.textAlign = 'center'; cx.fillText(p.kg, 0, -p.r * 0.28); cx.restore();
      }
      if (!P.length) { cx.fillStyle = '#1D2125'; cx.font = '700 17px Archivo, sans-serif'; cx.textAlign = 'center'; cx.fillText('Your plates land here. None yet.', W / 2, H - 30); }
    }
    function step(dt) { // dt is split in two so a fast throw doesn't tunnel
      for (const p of P) {
        if (p === held) { p.vx = (ptr[0] - p.x) * 14; p.vy = (ptr[1] - p.y) * 14; } else p.vy += 1500 * dt;
        p.x += p.vx * dt; p.y += p.vy * dt; p.a += (p.vx / p.r) * dt;
        if (p.x < p.r) { p.x = p.r; p.vx = Math.abs(p.vx) * 0.5; } if (p.x > W - p.r) { p.x = W - p.r; p.vx = -Math.abs(p.vx) * 0.5; }
        if (p.y > H - p.r) { p.y = H - p.r; if (p.vy > 420) clank(1.6 - p.r / 60, Math.min(0.12, p.vy / 9000)); p.vy = p.vy > 60 ? -p.vy * 0.35 : 0; p.vx *= 0.97; }
      }
      for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) {
        const a = P[i], b = P[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, o = a.r + b.r - d; if (o <= 0) continue;
        const nx = dx / d, ny = dy / d, ma = a.r ** 2, mb = b.r ** 2, k = 1 / (ma + mb);
        a.x -= nx * o * mb * k; a.y -= ny * o * mb * k; b.x += nx * o * ma * k; b.y += ny * o * ma * k;
        const rv = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny; if (rv > 0) continue;
        const im = (-1.25 * rv) * k; a.vx -= im * mb * nx; a.vy -= im * mb * ny; b.vx += im * ma * nx; b.vy += im * ma * ny;
      }
    }
    function wake() {
      if (still) { for (let i = 0; i < 400; i++) step(0.012); draw(); return; }
      quiet = 0; if (live || !seen) return; live = true;
      loop((dt) => {
        step(dt / 2); step(dt / 2); draw();
        quiet = held || P.some((p) => Math.abs(p.vx) + Math.abs(p.vy) > 28) ? 0 : quiet + dt; // settled for a second: stop burning battery
        if (!seen || quiet > 1) { live = false; return false; }
      });
    }
    const at = (e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    const hit = ([x, y]) => P.findLast((p) => Math.hypot(p.x - x, p.y - y) < p.r + 6) || null;
    cv.addEventListener('touchstart', (e) => { const t = e.touches[0]; if (hit(at(t))) e.preventDefault(); }, { passive: false }); // a finger on a plate throws it; anywhere else scrolls
    cv.onpointerdown = (e) => { ptr = at(e); held = hit(ptr); if (held) { cv.setPointerCapture(e.pointerId); wake(); } };
    cv.onpointermove = (e) => { if (held) ptr = at(e); };
    cv.onpointerup = cv.onpointercancel = () => { held = null; };
    addEventListener('resize', size); size(); document.fonts?.ready.then(draw);
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) wake(); }).observe(cv);
  }

  // ---- summary and the picture ----
  {
    const time = () => { const s = Math.round((Date.now() - t0) / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
    const kgs = () => (lifted >= 1000 ? `${fmt(Math.round(lifted / 100) / 10)} t` : `${fmt(Math.round(lifted * 10) / 10)} kg`);
    const N = Object.keys(TOYS).length;
    const note = () => (!done.size ? 'Play with something up there and it counts.' : done.size === N ? 'Every toy, every plate. Now do it with real ones.' : lifted >= 5000 ? 'You out-lifted an elephant on a web page.' : `${N - done.size} toys left up there. Or go and lift something real.`);
    let id = 0;
    const show = () => { $('s-time').textContent = time(); $('s-kg').textContent = kgs(); $('s-toys').textContent = `${done.size} of ${N}`; $('s-note').textContent = note(); };
    new IntersectionObserver(([e]) => { clearInterval(id); if (e.isIntersecting) { show(); id = setInterval(show, 1000); } }).observe($('session'));
    function picture() {
      const c = Object.assign(document.createElement('canvas'), { width: 1080, height: 1350 }), x = c.getContext('2d'), F = (w, s) => { x.font = `${w} ${s}px Archivo, sans-serif`; };
      x.fillStyle = '#1D2125'; x.fillRect(0, 0, 1080, 1350);
      F(900, 88); x.fillStyle = '#F7F7F5'; x.fillText('up', 80, 160); const w = x.measureText('up').width; x.fillStyle = '#16E29A'; x.fillText('lift', 80 + w, 160);
      F(900, 150); x.fillStyle = '#F7F7F5'; x.fillText('Web page', 74, 370); x.fillText('workout', 74, 510);
      [['Time', time()], ['Lifted', kgs()], ['Toys', `${done.size}/${N}`]].forEach(([k, v], i) => { F(600, 38); x.fillStyle = '#9AA0A6'; x.fillText(k, 80 + i * 320, 640); F(800, 80); x.fillStyle = '#F7F7F5'; x.fillText(v, 80 + i * 320, 728); });
      // The bar, with every plate you earned on it.
      const y = 960, ps = [...done].map((d) => TOYS[d]).sort((a, b) => b - a); x.fillStyle = '#9AA0A6'; x.fillRect(40, y - 9, 1000, 18);
      ps.forEach((p, i) => { const h = PLATE[p][1] * 1.9; x.fillStyle = PLATE[p][0]; for (const s of [416 - i * 28, 640 + i * 28]) { x.beginPath(); x.roundRect(s, y - h / 2, 24, h, 6); x.fill(); } });
      F(700, 40); x.fillStyle = '#16E29A'; x.fillText('getuplift.pro', 80, 1270);
      return new Promise((r) => c.toBlob(r, 'image/png'));
    }
    $('s-share').onclick = async () => {
      const f = new File([await picture()], 'uplift-web-page-workout.png', { type: 'image/png' });
      try { if (navigator.canShare?.({ files: [f] })) return await navigator.share({ files: [f] }); } catch (e) { if (e.name === 'AbortError') return; }
      const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(f), download: f.name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); $('s-note').textContent = 'Picture saved.';
    };
  }

  // ---- carried back to the top, in reps. Any touch, wheel or key lets go. ----
  $('hoistme').onclick = () => {
    if (still) return scrollTo(0, 0);
    const s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', '0 0 260 190'); s.setAttribute('class', 'porter');
    s.innerHTML = '<rect x="0" y="0" width="260" height="190" fill="none"/><g><path fill="none" stroke="currentColor" stroke-width="24" stroke-linecap="round"/><circle cx="130" r="13" fill="currentColor"/><g><rect x="0" width="260" height="8" rx="4" fill="#16E29A" stroke="#1D2125" stroke-width="1.5"/><rect x="14" y="-28" width="12" height="64" rx="4" fill="#D93A3A"/><rect x="234" y="-28" width="12" height="64" rx="4" fill="#D93A3A"/></g></g>';
    const [arms, head, bar] = s.lastChild.children; document.body.append(s);
    const from = scrollY, T = clamp(from / 3200, 1.6, 4); let t = 0, stop = false;
    const quit = () => { stop = true; }, evs = ['wheel', 'touchstart', 'keydown', 'pointerdown']; evs.forEach((e) => addEventListener(e, quit, { passive: true }));
    document.documentElement.style.scrollBehavior = 'auto';
    loop((dt) => {
      t += dt; const k = Math.min(1, t / T), REPS = 5, pump = (1 - Math.cos(k * REPS * 2 * Math.PI)) / 2, a = 96 - pump * 56;
      bar.setAttribute('transform', `translate(0 ${a - 22})`); arms.setAttribute('d', `M98 ${a}V140C98 164 112 178 130 178S162 164 162 140V${a}`); head.setAttribute('cy', 136 - pump * 8);
      if (!stop) scrollTo(0, from * (1 - (k - Math.sin(k * REPS * 2 * Math.PI) / (REPS * 2 * Math.PI)))); // moves on the push, rests on the way down
      if (k >= 1 || stop) { s.remove(); document.documentElement.style.scrollBehavior = ''; evs.forEach((e) => removeEventListener(e, quit)); return false; }
    });
  };

  $('y').textContent = new Date().getFullYear();
})();
