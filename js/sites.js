/* Home page: the websites we built (css/sites.css).
   A row of windows in depth: the one in the middle comes forward and its page scrolls by inside it, the others lean
   back into the dark.
   - Computers: the section holds while the page scrolls, and the scroll moves the row.
   - Phones and tablets: the row is swiped sideways (the page still scrolls up and down as usual); on its own it
     scrolls through the site in front, then moves to the next, and waits a while after every touch.
   Arrows below move it in both. */
(function () {
    const box = document.getElementById('sites');
    if (!box) return;
    const cards = [...box.querySelectorAll('.sites-card')];
    const N = cards.length;
    const deck = box.querySelector('.sites-deck');
    const glow = box.querySelector('.sites-glow');
    const name = box.querySelector('.sites-name');
    const count = box.querySelector('.sites-count b');
    const line = box.querySelector('.sites-line');
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const swipeMq = matchMedia('(max-width: 760px), (pointer: coarse)');
    const rtl = () => document.documentElement.dir === 'rtl';
    let swipe = swipeMq.matches;

    let target = 0, now = 0, shown = -1, running = false, inView = false;
    let frontSince = performance.now(), quietUntil = 0, drag = null;

    function mode() {
        swipe = swipeMq.matches;
        box.classList.toggle('sites-swipe', swipe);
        box.style.setProperty('--n', swipe ? 0 : N);
        target = Math.round(target);
        kick();
    }

    /* the pictures come only when the section is near */
    new IntersectionObserver((e, io) => {
        if (!e[0].isIntersecting) return;
        io.disconnect();
        const small = matchMedia('(max-width: 760px)').matches;      // phones see each site's own phone version, in a phone
        cards.forEach((c) => { const img = c.querySelector('img'); img.src = small ? img.dataset.phone : img.dataset.src; });
    }, { rootMargin: '150% 0px' }).observe(box);
    new IntersectionObserver((e, io) => { if (e[0].isIntersecting) { box.classList.add('on'); io.disconnect(); } }, { rootMargin: '0px 0px -30% 0px' }).observe(box);

    /* computers: the page's scroll sets where the row is */
    function fromScroll() {
        if (swipe) return;
        const r = box.getBoundingClientRect();
        const run = r.height - innerHeight;
        target = Math.min(1, Math.max(0, -r.top / Math.max(1, run))) * (N - 1);
    }

    function draw(t) {
        const W = cards[0].offsetWidth;
        const step = W * (innerWidth <= 760 ? .84 : .62), dir = rtl() ? -1 : 1;
        const front = Math.min(N - 1, Math.max(0, Math.round(now)));
        cards.forEach((c, i) => {
            const d = i - now, a = Math.abs(d), s = Math.max(-1.6, Math.min(1.6, d));
            const x = dir * (d * step - Math.sign(d) * Math.max(0, a - 1) * step * .38);
            c.style.transform = `translate(-50%, -50%) translate3d(${x.toFixed(1)}px, 0, ${(-Math.min(a, 3) * 240).toFixed(1)}px) rotateY(${(-dir * s * 34).toFixed(2)}deg) scale(${(1 - Math.min(a, 2) * .05).toFixed(3)})`;
            c.style.opacity = Math.max(0, 1 - Math.max(0, a - 2.4) * 1.4).toFixed(3);
            c.style.zIndex = 100 - Math.round(a * 10);
            c.style.setProperty('--dim', Math.min(.72, a * .5).toFixed(3));
            c.style.visibility = a > 3.6 ? 'hidden' : 'visible';
            const img = c.querySelector('img');
            if (!img.naturalHeight) return;
            const travel = img.offsetHeight - c.querySelector('.sites-screen').offsetHeight;
            let k;
            if (!swipe) k = Math.min(1, Math.max(0, .5 - d * .9));               // scrolls through as it passes the middle
            else if (i === front && !still) { const u = Math.min(1, Math.max(0, (t - frontSince - 900) / 6500)); k = u * u * (3 - 2 * u); }
            else k = 0;
            c.style.setProperty('--pan', (-travel * k).toFixed(1) + 'px');
        });
        if (front !== shown) show(front);
        line.style.setProperty('--done', (now / (N - 1)).toFixed(4));
    }

    function show(at) {
        shown = at;
        frontSince = performance.now();
        const c = cards[at];
        glow.style.setProperty('--c', c.style.getPropertyValue('--c'));
        count.textContent = String(at + 1).padStart(2, '0');
        name.innerHTML = `<b>${c.querySelector('.sites-n').innerHTML}</b><span>${c.querySelector('.sites-k').innerHTML}</span>`;
        name.classList.remove('swap'); void name.offsetWidth; name.classList.add('swap');
        cards.forEach((x, i) => x.tabIndex = i === at ? 0 : -1);
    }

    function tick(t) {
        running = false;
        if (!drag || !drag.moved) {
            const gap = target - now;
            now = still || Math.abs(gap) < .0005 ? target : now + gap * (swipe ? .12 : .085);
        }
        // phones: on its own, the next site once this one has been seen through
        if (swipe && !still && !drag && inView && t > quietUntil && t - frontSince > 8800 && Math.abs(target - now) < .01) {
            target = (Math.round(target) + 1) % N;
        }
        draw(t);
        if (inView && (now !== target || swipe)) { running = true; requestAnimationFrame(tick); }
    }
    function kick() { fromScroll(); if (!running) { running = true; requestAnimationFrame(tick); } }
    const go = (i) => {
        i = Math.max(0, Math.min(N - 1, i));
        quietUntil = performance.now() + 9000;
        if (swipe) { target = i; kick(); return; }
        const r = box.getBoundingClientRect(), run = r.height - innerHeight;
        scrollTo({ top: scrollY + r.top + run * (i / (N - 1)) + 1, behavior: still ? 'auto' : 'smooth' });
    };

    new IntersectionObserver((e) => {
        inView = e[0].isIntersecting;
        document.documentElement.classList.toggle('sites-in-view', inView);   // the round "up" button would sit on the buttons below
        if (inView) kick();
    }).observe(box);
    addEventListener('scroll', () => { if (inView && !swipe) kick(); }, { passive: true });
    addEventListener('resize', kick);
    if (swipeMq.addEventListener) swipeMq.addEventListener('change', mode); else swipeMq.addListener(mode);
    cards.forEach((c) => c.querySelector('img').addEventListener('load', kick));

    /* swiping: the row follows the finger, and a flick goes on to the next */
    deck.addEventListener('pointerdown', (e) => {
        if (!swipe || e.button > 0) return;
        drag = { x: e.clientX, y: e.clientY, from: now, lastX: e.clientX, lastT: performance.now(), v: 0, moved: false, id: e.pointerId };
        quietUntil = performance.now() + 9000;
    });
    addEventListener('pointermove', (e) => {
        if (!drag || e.pointerId !== drag.id) return;
        const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
        if (!drag.moved) {
            if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
            if (Math.abs(dy) > Math.abs(dx)) { drag = null; return; }      // up and down is the page's
            drag.moved = true;
            drag.from = now;
            drag.x = e.clientX;
        }
        const step = cards[0].offsetWidth * .84, dir = rtl() ? -1 : 1;
        now = Math.max(-.35, Math.min(N - .65, drag.from - dir * (e.clientX - drag.x) / step));
        target = now;
        const t = performance.now();
        drag.v = (e.clientX - drag.lastX) / Math.max(1, t - drag.lastT); drag.lastX = e.clientX; drag.lastT = t;
        kick();
    });
    const release = () => {
        if (!drag) return;
        const d = drag; drag = null;
        if (!d.moved) return;
        const dir = rtl() ? -1 : 1, flick = -dir * d.v;                // pixels per ms, towards the next site when positive
        target = Math.max(0, Math.min(N - 1, Math.round(now + (Math.abs(flick) > .3 ? Math.sign(flick) * .5 : 0))));
        quietUntil = performance.now() + 9000;
        box.dataset.swiped = performance.now();                       // the click that follows is not a choice
        kick();
    };
    addEventListener('pointerup', release);
    addEventListener('pointercancel', release);

    /* a window at the side comes to the middle; the one in the middle opens its site */
    cards.forEach((c, i) => c.addEventListener('click', (e) => {
        if (performance.now() - (+box.dataset.swiped || 0) < 400) { e.preventDefault(); return; }
        if (i === shown) return;
        e.preventDefault();
        go(i);
    }));
    const towards = (k) => go(shown + k);
    box.querySelector('.sites-prev').addEventListener('click', () => towards(-1));
    box.querySelector('.sites-next').addEventListener('click', () => towards(1));

    /* the words below follow the language */
    function label() {
        const ar = document.documentElement.lang === 'ar';
        box.querySelector('.sites-prev').setAttribute('aria-label', ar ? 'الموقع السابق' : 'Previous site');
        box.querySelector('.sites-next').setAttribute('aria-label', ar ? 'الموقع التالي' : 'Next site');
    }
    document.querySelectorAll('.lang-toggle').forEach((b) => b.addEventListener('click', () => setTimeout(() => { label(); shown = -1; draw(performance.now()); }, 0)));
    label();

    mode();
    fromScroll(); now = target; draw(performance.now());
})();
