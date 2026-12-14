/* About section: opens the grey between black and white as the visitor scrolls (css/zone.css).
   Without this script, or with reduced motion, the section shows everything in normal flow. */
(function () {
    const zone = document.getElementById('about');
    if (!zone || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const track = zone.querySelector('.zone-track');
    const pin = zone.querySelector('.zone-pin');
    zone.classList.add('zone-live');

    const ramp = (x, a, b) => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
    let queued = false;

    function update() {
        queued = false;
        const room = track.offsetHeight - pin.offsetHeight;
        const done = -track.getBoundingClientRect().top / room;      // 0 when pinned, 1 when released
        if (done < -1 || done > 2) return;
        zone.style.setProperty('--p', ramp(done, .12, .72).toFixed(4));   // a moment of plain black and white first
        zone.style.setProperty('--q', ramp(done, .4, .66).toFixed(4));
    }
    function queue() { if (!queued) { queued = true; requestAnimationFrame(update); } }

    addEventListener('scroll', queue, { passive: true });
    addEventListener('resize', queue);
    update();

    /* ── The team photo: focus pull ──
       The focus starts on the people at the back, moves to the middle, then to the front, then everyone
       is sharp. It plays once, when the photo is in view. Each blurred copy fades away to show the next. */
    const team = zone.querySelector('.zone-team'), photo = team.querySelector('picture');
    if (!('IntersectionObserver' in window) || !photo.animate) return;
    const STEPS = [['near', 3500, 1100], ['mid', 2350, 850], ['far', 1200, 850], ['soft', 250, 800]];   // [copy, when it starts to fade, for how long], lowest first
    const small = matchMedia('(max-width: 767px)');
    let copies = [], ready = null, played = false, late = false;

    function prepare() {
        const crop = small.matches ? 'phone' : 'wide';
        near.disconnect();
        ready = Promise.all(STEPS.map(([name]) => new Promise((done) => {
            const src = `assets/images/about/team-${crop}-${name}.webp`, im = new Image();
            im.onload = () => (im.decode ? im.decode().then(() => done(src), () => done(src)) : done(src));
            im.onerror = () => done(null);
            im.src = src;
        }))).then((all) => {
            if (late || all.includes(null)) return;                  // too slow, or a copy is missing: leave the photo as it is
            copies.forEach((el) => el.remove());
            photo.style.transform = 'scale(1.14)';
            copies = all.map((src) => {
                const el = document.createElement('div');
                el.className = 'zone-focus';
                el.style.backgroundImage = `url(${src})`;
                photo.append(el);
                return el;
            });
        });
    }
    const img = photo.querySelector('img');
    const sharp = () => (img.complete && img.naturalWidth ? Promise.resolve() : new Promise((done) => { img.addEventListener('load', done, { once: true }); img.addEventListener('error', done, { once: true }); }));

    function play() {
        setTimeout(() => { late = true; }, 1500);                    // never blur a photo someone is already looking at
        Promise.all([ready, sharp()]).then(() => {
            if (!copies.length) return;
            photo.style.transform = '';
            photo.animate([{ transform: 'scale(1.14)' }, { transform: 'none' }], { duration: 5000, easing: 'cubic-bezier(.3, 0, .2, 1)' });
            copies.forEach((el, k) => {
                const [, delay, duration] = STEPS[k];
                el.animate([{ opacity: 1 }, { opacity: 0 }], { delay, duration, easing: 'cubic-bezier(.45, 0, .2, 1)', fill: 'both' }).onfinish = () => el.remove();
            });
        });
    }
    const near = new IntersectionObserver(([e]) => { if (e.isIntersecting && !ready) prepare(); }, { rootMargin: '120% 0px' });
    near.observe(team);
    small.addEventListener('change', () => { if (ready && !played) prepare(); });
    const seen = new IntersectionObserver(([e]) => {
        /* a tall photo plays once half of it shows, a small one (phones) once nearly all of it does */
        const full = e.intersectionRatio >= (team.offsetHeight > innerHeight * .6 ? .55 : .85);
        document.documentElement.classList.toggle('team-in-view', full);
        if (!full || played) return;
        played = true;
        if (!ready) prepare();                                       // the browser may report this before "near"
        play();
    }, { threshold: [0, .55, .85] });
    seen.observe(team);
})();
