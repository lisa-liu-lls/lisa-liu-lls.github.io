(() => {
  if (window.__animalWorldLoaded) return;
  window.__animalWorldLoaded = true;
  const script = document.currentScript;
  const assetBase = new URL('assets/', script?.src || location.href).href;
  const world = document.createElement('div');
  world.id = 'animal-world';
  world.setAttribute('aria-hidden', 'true');
  document.body.appendChild(world);
  const house = document.createElement('div');
  house.className = 'animal-house';
  house.innerHTML = '<svg viewBox="0 0 76 66" xmlns="http://www.w3.org/2000/svg"><path fill="#a96839" d="M4 26 38 2 72 26V65H4Z"/><path fill="#8d4d31" d="M0 27 38 0 76 27 71 33 38 10 5 33Z"/><path fill="#50382c" d="M25 65V45a13 13 0 0 1 26 0v20Z"/><path fill="#f1c17b" d="M8 34h12v5H8zm48 0h12v5H56Z"/></svg>';
  world.appendChild(house);
  for (const side of ['one', 'two']) {
    const branch = document.createElement('div');
    branch.className = 'animal-branch ' + side;
    branch.innerHTML = '<svg viewBox="0 0 112 36" xmlns="http://www.w3.org/2000/svg"><path d="M0 25H112V31H0Z" fill="#92613b"/><path d="M68 26 84 7 89 10 78 27Z" fill="#92613b"/><path d="M77 10Q85 -2 95 9Q85 19 77 10Z" fill="#68a66e"/><path d="M50 25 38 8 34 12 42 27Z" fill="#92613b"/><path d="M33 10Q19 -1 15 14Q27 21 33 10Z" fill="#78b97b"/></svg>';
    world.appendChild(branch);
  }

  const toggle = document.createElement('button');
  toggle.id = 'animal-toggle';
  toggle.type = 'button';
  toggle.textContent = '🐾';
  document.body.appendChild(toggle);
  const rand = (lo, hi) => lo + Math.random() * (hi - lo);
  const mobile = () => innerWidth < 600;
  const size = () => mobile() ? 48 : 64;
  const animals = [
    { kind: 'dog', x: 85, y: innerHeight - 68, vx: 0, vy: 0, target: 200, rest: 0, state: 'walk1', grounded: true },
    { kind: 'fox', x: innerWidth * .6, y: innerHeight - 68, vx: 0, vy: 0, target: innerWidth * .35, rest: 0, state: 'walk1', grounded: true },
    { kind: 'macaw', x: innerWidth * .75, y: 95, vx: 0, vy: 0, target: innerWidth * .3, rest: 0, state: 'fly_up', grounded: false }
  ];


  animals.forEach(a => {
    a.el = document.createElement('div');
    a.el.className = 'animal-sprite';
    a.el.dataset.kind = a.kind;
    a.img = document.createElement('img');
    a.img.alt = '';
    a.el.appendChild(a.img);
    if (a.kind === 'fox') {
      for (let i = 0; i < 2; i++) {
        const eye = document.createElement('span');
        eye.className = 'fox-laser-eye';
        a.el.appendChild(eye);
      }
    }
    world.appendChild(a.el);
    a.el.addEventListener('click', () => {
      a.rest = 0;
      if (a.kind === 'macaw') { a.state = 'takeoff'; a.vy = -3.5; a.target = rand(30, innerWidth - 80); }
      else { a.vy = -8; a.grounded = false; a.state = 'jump'; }
    });
  });


  const cache = new Map();

  function showSprite(a, name) {
    if (a.current === name) return;
    a.current = name;
    a.el.dataset.frame = name;
    const file = `${a.kind}-${name}.png`;
    if (!cache.has(file)) cache.set(file, assetBase + file);
    a.img.src = cache.get(file);
  }


  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let shown = true, previous = performance.now(), elapsed = 0, lastFrame = -1;

  function platforms() {
    return [...document.querySelectorAll('.interest-card,.page-card,.contact-strip,.profile-photo,.personal-section,.nav,.animal-branch')]
      .map(el => el.getBoundingClientRect())
      .filter(r => r.width > 40 && r.top > 30 && r.top < innerHeight - 30);
  }

  function landingY(a, previousFeet, nextFeet, rects) {
    let surface = innerHeight - 8;
    for (const r of rects) {
      if (a.x + size() * .65 > r.left && a.x + size() * .3 < r.right && previousFeet <= r.top + 6 && nextFeet >= r.top && r.top < surface) surface = r.top;
    }
    return surface;
  }

  let night = false;
  const roost = world.querySelector('.animal-branch.two');

  function settleSleepers() {
    if (!night) return;
    const branch = roost.getBoundingClientRect();
    for (const animal of animals) {
      if (animal.kind === 'fox') continue;
      animal.x = animal.kind === 'dog' ? (mobile() ? 56 : 74) : branch.left + (branch.width - size()) / 2;
      animal.y = animal.kind === 'dog' ? innerHeight - size() - 8 : branch.top - size() + 29;
      animal.vx = 0;
      animal.vy = 0;
      animal.el.style.transform = `translate3d(${animal.x}px,${animal.y}px,0)`;
    }
  }

  function syncNight() {
    night = document.documentElement.dataset.theme !== 'light';
    for (const animal of animals) {
      animal.el.classList.toggle('is-asleep', night && animal.kind !== 'fox');
    }
    settleSleepers();
  }

  new MutationObserver(syncNight).observe(document.documentElement, {
    attributes: true, attributeFilter: ['data-theme']
  });
  addEventListener('resize', settleSleepers);

  function tick(now) {
    const dt = Math.min((now - previous) / 16.667, 2); previous = now;
    if (shown && !reduced) {
      elapsed += dt;
      const frame = Math.floor(elapsed / 11);
      const rects = platforms();
      for (const a of animals) {
        if (night && a.kind !== 'fox') continue;
        if (a.kind === 'macaw') {
          if (a.rest > 0) {
            a.rest -= dt; a.vx = 0; a.vy = 0; a.state = 'perch';
            if (a.rest <= 0) { a.state = 'takeoff'; a.vy = -3; a.target = rand(20, innerWidth - size() - 20); }
          } else {
            if (Math.abs(a.target - a.x) < 20) a.target = rand(20, innerWidth - size() - 20);
            a.vx += (Math.sign(a.target - a.x) * 2 - a.vx) * .04 * dt;
            a.vy += (Math.sin(elapsed * .03) * 1.4 - a.vy) * .05 * dt;
            a.x += a.vx * dt; a.y += a.vy * dt;
            a.y = Math.max(10, Math.min(innerHeight * .6, a.y));
            a.state = ['fly_up', 'fly_mid', 'fly_down', 'fly_mid'][frame % 4];
            if (frame !== lastFrame && frame % 24 === 0 && Math.random() < .65) {
              const candidates = rects.filter(r => r.top > 65 && r.top < innerHeight * .65 && r.width > 65);
              if (candidates.length) {
                const r = candidates[Math.floor(rand(0, candidates.length))];
                a.x = Math.max(r.left, Math.min(r.right - size(), a.x));
                a.y = r.top - size() + 10;
                a.rest = rand(60, 150); a.state = 'perch';
              }
            }
          }
          a.x = Math.max(0, Math.min(innerWidth - size(), a.x));
        } else {
          if (a.rest > 0) { a.rest -= dt; a.vx *= .88; }
          else {
            if (Math.abs(a.target - a.x) < 20) {
              a.target = rand(10, Math.max(11, innerWidth - size() - 10));
              if (Math.random() < .28) a.rest = rand(35, 100);
            }
            const desired = Math.sign(a.target - a.x) * (a.kind === 'dog' ? 1.25 : 1.5);
            a.vx += (desired - a.vx) * .07 * dt;
            a.x += a.vx * dt;
            if (a.grounded && Math.random() < .002 * dt) { a.vy = -rand(5, 8); a.grounded = false; }
          }
          const oldFeet = a.y + size();
          a.vy += .35 * dt;
          const nextY = a.y + a.vy * dt;
          const surface = landingY(a, oldFeet, nextY + size(), rects);
          if (a.vy >= 0 && oldFeet <= surface + 6 && nextY + size() >= surface) {
            a.y = surface - size(); a.vy = 0; a.grounded = true;
          } else { a.y = nextY; a.grounded = false; }
          if (a.y > innerHeight - size() - 8) { a.y = innerHeight - size() - 8; a.vy = 0; a.grounded = true; }
          a.x = Math.max(0, Math.min(innerWidth - size(), a.x));
          a.state = !a.grounded ? 'jump' : a.rest > 0 || Math.abs(a.vx) < .12 ? 'sit' : frame % 2 ? 'walk1' : 'walk2';
          if (a.kind === 'dog' && a.grounded && a.x < 65 && Math.random() < .006 * dt) {
            a.rest = rand(55, 120); a.state = 'sit';
          }
        }
        showSprite(a, a.state);
        a.el.classList.toggle('mirror', a.vx < 0);
        a.el.style.transform = `translate3d(${a.x}px,${a.y}px,0)`;
      }
      lastFrame = frame;
    }
    requestAnimationFrame(tick);
  }
  animals.forEach(a => { showSprite(a, a.kind === 'macaw' ? 'perch' : 'sit'); a.el.style.transform = `translate3d(${a.x}px,${a.y}px,0)`; });
  
  function setShown(value) {
    shown = value; world.style.display = value ? '' : 'none';
    if (value) settleSleepers();
    toggle.title = value ? 'Hide animals' : 'Show animals';
    toggle.setAttribute('aria-label', toggle.title);
    try { localStorage.setItem('animal-world-hidden', String(!value)); } catch (_) {}
  }
  
  let hidden = false;
  try { hidden = localStorage.getItem('animal-world-hidden') === 'true'; } catch (_) {}
  toggle.addEventListener('click', () => setShown(!shown));
  setShown(!hidden);
  syncNight();
  
  requestAnimationFrame(tick);
})();
