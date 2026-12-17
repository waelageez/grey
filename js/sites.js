/* Home page: the websites we built (css/sites.css).
   The page's scroll moves the row of windows: the one in the middle comes forward and its page scrolls by
   inside it, the others lean back into the dark. Smoothed, so it glides even on a jumpy wheel. */
(function () {
    const box = document.getElementById('sites');
    if (!box) return;
    const cards = [...box.querySelectorAll('.sites-card')];
    const N = cards.length;
    box.style.setProperty('--n', N);
    const glow = box.querySelector('.sites-glow');
    const name = box.querySelector('.sites-name');
    const count = box.querySelector('.sites-count b');
    const line = box.querySelector('.sites-line');
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const rtl = () => document.documentElement.dir === 'rtl';

    /* the pictures come only when the section is near */
    new IntersectionObserver((e, io) => {
        if (!e[0].isIntersecting) return;
        io.disconnect();
        const small = matchMedia('(max-width: 760px)').matches;   // phones see each site's own phone version, in a phone
        cards.forEach((c) => { const img = c.querySelector('img'); img.src = small ? img.dataset.phone : img.dataset.src; });
    }, { rootMargin: '150% 0px' }).observe(box);
    new IntersectionObserver((e, io) => { if (e[0].isIntersecting) { box.classList.add('on'); io.disconnect(); } }, { rootMargin: '0px 0px -30% 0px' }).observe(box);

    let target = 0, now = 0, shown = -1, running = false, inView = false;

    function measure() {
        const r = box.getBoundingClientRect();
        const run = r.height - innerHeight;                          // how far the page scrolls while the section holds
        const k = Math.min(1, Math.max(0, -r.top / Math.max(1, run)));
        target = k * (N - 1);
    }

    function draw() {
        const W = cards[0].offsetWidth, H = cards[0].offsetHeight;
        const step = W * (innerWidth <= 760 ? .84 : .62), dir = rtl() ? -1 : 1;
        cards.forEach((c, i) => {
            const d = i - now, a = Math.abs(d), s = Math.max(-1.6, Math.min(1.6, d));
            const x = dir * (d * step - Math.sign(d) * Math.max(0, a - 1) * step * .38);
            const turn = -dir * s * 34;
            const depth = -Math.min(a, 3) * 240;
            c.style.transform = `translate(-50%, -50%) translate3d(${x.toFixed(1)}px, 0, ${depth.toFixed(1)}px) rotateY(${turn.toFixed(2)}deg) scale(${(1 - Math.min(a, 2) * .05).toFixed(3)})`;
            c.style.opacity = Math.max(0, 1 - Math.max(0, a - 2.4) * 1.4).toFixed(3);
            c.style.zIndex = 100 - Math.round(a * 10);
            c.style.setProperty('--dim', Math.min(.72, a * .5).toFixed(3));
            c.style.visibility = a > 3.6 ? 'hidden' : 'visible';
            // the page inside the window in front scrolls through as that window passes the middle
            const img = c.querySelector('img');
            if (img.naturalHeight) {
                const travel = img.offsetHeight - c.querySelector('.sites-screen').offsetHeight;
                const k = Math.min(1, Math.max(0, .5 - d * .9));
                c.style.setProperty('--pan', (-travel * k).toFixed(1) + 'px');
            }
        });
        const at = Math.min(N - 1, Math.max(0, Math.round(now)));
        if (at !== shown) show(at);
        line.style.setProperty('--done', (now / (N - 1)).toFixed(4));
    }

    function show(at) {
        shown = at;
        const c = cards[at];
        glow.style.setProperty('--c', c.style.getPropertyValue('--c'));
        count.textContent = String(at + 1).padStart(2, '0');
        name.innerHTML = `<b>${c.querySelector('.sites-n').innerHTML}</b><span>${c.querySelector('.sites-k').innerHTML}</span>`;
        name.classList.remove('swap'); void name.offsetWidth; name.classList.add('swap');
        cards.forEach((x, i) => x.tabIndex = i === at ? 0 : -1);
    }

    function tick() {
        running = false;
        const gap = target - now;
        now = still || Math.abs(gap) < .0005 ? target : now + gap * .085;
        draw();
        if (now !== target && inView) { running = true; requestAnimationFrame(tick); }
    }
    const kick = () => { measure(); if (!running) { running = true; requestAnimationFrame(tick); } };

    new IntersectionObserver((e) => {
        inView = e[0].isIntersecting;
        document.documentElement.classList.toggle('sites-in-view', inView);   // the round "up" button would sit on the button below
        if (inView) kick();
    }).observe(box);
    addEventListener('scroll', () => { if (inView) kick(); }, { passive: true });
    addEventListener('resize', kick);
    cards.forEach((c) => c.querySelector('img').addEventListener('load', kick));

    /* a window at the side: bring it to the middle; the one in the middle opens its site */
    cards.forEach((c, i) => c.addEventListener('click', (e) => {
        if (i === shown) return;
        e.preventDefault();
        const r = box.getBoundingClientRect(), run = r.height - innerHeight;
        scrollTo({ top: scrollY + r.top + run * (i / (N - 1)) + 1, behavior: still ? 'auto' : 'smooth' });
    }));

    /* the words below follow the language */
    document.querySelectorAll('.lang-toggle').forEach((b) => b.addEventListener('click', () => setTimeout(() => { shown = -1; draw(); }, 0)));

    measure(); now = target; draw();
})();
