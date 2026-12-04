(() => {
  const NS = 'http://www.w3.org/2000/svg';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wrap = document.querySelector('.fracture');
  const svg = wrap.firstElementChild;
  const main = document.querySelector('main');
  const btn = document.querySelector('#contact .btn');
  const trace = [...document.querySelectorAll('[data-trace]')];
  let paths = [], ys = [], h = 0, joinY = 1;

  // seeded random: the crack looks the same on every visit
  const rng = s => () => (s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296;

  function add(d, cls, kind, y0) {
    const p = document.createElementNS(NS, 'path');
    p.setAttribute('d', d);
    p.setAttribute('class', cls);
    svg.appendChild(p);
    const len = p.getTotalLength();
    p.style.strokeDasharray = len;
    p.style.strokeDashoffset = reduce ? 0 : len;
    paths.push({ p, len, kind, y0 });
  }

  function build(intro) {
    svg.replaceChildren();
    paths = [];
    const W = wrap.clientWidth;
    h = wrap.clientHeight;
    svg.setAttribute('viewBox', `0 0 ${W} ${h}`);
    svg.setAttribute('preserveAspectRatio', 'none');

    const band = parseFloat(getComputedStyle(main).paddingRight);
    const cx = W - band / 2;
    const r = rng(11), amp = Math.min(band * 0.3, 140);

    // the crack ends at the contact button: the main run stops just above its level, then turns towards it
    const b = btn.getBoundingClientRect();
    const bx = b.right, by = b.top + scrollY + b.height / 2;
    joinY = by - 40;

    let x = cx, y = 0, d = `M${cx} 0`;
    while (y < joinY) {
      y = Math.min(joinY, y + 14 + r() * 26);
      x = Math.max(cx - amp, Math.min(cx + amp, x + (r() - 0.5) * amp * 1.5));
      d += `L${x.toFixed(1)} ${y.toFixed(1)}`;
      r(); // keeps the random sequence, so the crack's shape stays as you approved it
    }
    add(d, 'crack-core', 'main');

    // final stretch: a jagged run from the end of the main crack to the button's edge
    const n = Math.max(4, Math.round(Math.abs(x - bx) / 30));
    let fd = `M${x.toFixed(1)} ${joinY.toFixed(1)}`;
    for (let i = 1; i <= n; i++) {
      const t = i / n, e = Math.sin(Math.PI * t);
      const px = i === n ? bx : x + (bx - x) * t + (r() - 0.5) * 8 * e;
      const py = i === n ? by : joinY + (by - joinY) * t + (r() - 0.5) * 18 * e;
      fd += `L${px.toFixed(1)} ${py.toFixed(1)}`;
    }
    add(fd, 'crack-core', 'fin');

    ys = trace.map(el => el.getBoundingClientRect().top + scrollY);

    // on first load the crack grows from the top; afterwards it follows the scroll directly
    if (intro && !reduce) {
      paths.forEach(o => o.p.style.transition = 'stroke-dashoffset 1.8s cubic-bezier(.3,.1,.2,1)');
      void svg.getBoundingClientRect();
      setTimeout(() => paths.forEach(o => o.p.style.transition = ''), 1900);
    }
    update();
  }

  function update() {
    // the tip sits 65% down the screen, drifting to the bottom edge as the page ends, so it always reaches the button
    const prog = Math.min(1, scrollY / Math.max(1, h - innerHeight));
    const tip = scrollY + innerHeight * (0.65 + 0.35 * prog);
    const run = Math.min(1, tip / Math.max(1, joinY));
    // the last stretch to the button completes by the time the page is scrolled to the bottom
    const span = Math.max(1, Math.min(300, h - joinY - 10));
    const fin = Math.min(1, Math.max(0, (tip - joinY) / span));
    paths.forEach(o => {
      const k = reduce ? 1
        : o.kind === 'fin' ? fin
        : run;
      o.p.style.strokeDashoffset = o.len * (1 - k);
    });
    btn.classList.toggle('hit', reduce || fin >= 0.995);
    trace.forEach((el, i) => el.classList.toggle('lit', reduce || tip > ys[i]));
  }

  addEventListener('scroll', () => requestAnimationFrame(update), { passive: true });
  let t;
  addEventListener('resize', () => { clearTimeout(t); t = setTimeout(() => build(false), 150); });

  // wait for web fonts so the page height (and the crack) is measured correctly
  const fonts = document.fonts ? Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 1500))]) : Promise.resolve();
  fonts.then(() => build(true));
})();
