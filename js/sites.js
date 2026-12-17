/* Home page: the websites we built (css/sites.css). A ring that turns, like the reels: the site in front comes
   forward and its page scrolls by inside it, then the ring turns to the next; the others curve away into the dark.
   Swiped on phones, held while the mouse rests on it, arrows below; a side site comes forward when chosen,
   the one in front opens its site. Computers see browser windows, phones see each site's own phone version. */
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
    const rtl = () => document.documentElement.dir === 'rtl';
    const STEP = 34;                                               // degrees between sites on the ring

    let target = 0, now = 0, shown = -1, running = false, inView = false, hover = false;
    let frontSince = performance.now(), quietUntil = 0, drag = null;
    box.classList.add('sites-swipe');                             // the section no longer holds the page

    /* the pictures come only when the section is near */
    new IntersectionObserver((e, io) => {
        if (!e[0].isIntersecting) return;
        io.disconnect();
        const small = matchMedia('(max-width: 760px)').matches;      // phones see each site's own phone version, in a phone
        cards.forEach((c) => { const img = c.querySelector('img'); img.src = small ? img.dataset.phone : img.dataset.src; });
    }, { rootMargin: '150% 0px' }).observe(box);
    new IntersectionObserver((e, io) => { if (e[0].isIntersecting) { box.classList.add('on'); io.disconnect(); } }, { rootMargin: '0px 0px -30% 0px' }).observe(box);

    const wrap = (d) => ((d % N) + N + N / 2) % N - N / 2;           // the shortest way round
    const mod = (i) => ((i % N) + N) % N;

    function draw(t) {
        const W = cards[0].offsetWidth, small = innerWidth <= 760;
        const R = W * (small ? 1.9 : 1.3), dir = rtl() ? -1 : 1;
        const front = mod(Math.round(now));
        cards.forEach((c, i) => {
            const d = wrap(i - now), a = Math.abs(d);
            const lift = Math.max(0, 1 - a) * W * (small ? .22 : .12);
            c.style.transform = `translate(-50%, -50%) translateZ(${(-R).toFixed(1)}px) rotateY(${(dir * d * STEP).toFixed(2)}deg) translateZ(${(R + lift).toFixed(1)}px)`;
            c.style.opacity = Math.max(0, 1 - Math.max(0, a - 1.9) * 1.6).toFixed(3);
            c.style.zIndex = 100 - Math.round(a * 10);
            c.style.setProperty('--dim', Math.min(.7, a * .42).toFixed(3));
            c.style.visibility = a > 2.6 ? 'hidden' : 'visible';
            const img = c.querySelector('img');
            if (!img.naturalHeight) return;
            const travel = img.offsetHeight - c.querySelector('.sites-screen').offsetHeight;
            let k = 0;
            if (i === front && !still) { const u = Math.min(1, Math.max(0, (t - frontSince - 900) / 6500)); k = u * u * (3 - 2 * u); }
            c.style.setProperty('--pan', (-travel * k).toFixed(1) + 'px');
        });
        if (front !== shown) show(front);
        line.style.setProperty('--done', (front / (N - 1)).toFixed(4));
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
            now = still || Math.abs(gap) < .0005 ? target : now + gap * .1;
        }
        // on its own, the next site once this one has been seen through
        if (!still && !drag && !hover && inView && t > quietUntil && t - frontSince > 8800 && Math.abs(target - now) < .01) {
            target = Math.round(target) + 1;
        }
        draw(t);
        if (inView) { running = true; requestAnimationFrame(tick); }
    }
    function kick() { if (!running) { running = true; requestAnimationFrame(tick); } }
    const go = (i) => {                                            // the nearest way round to site i
        quietUntil = performance.now() + 9000;
        target = now + wrap(mod(i) - now);
        kick();
    };

    new IntersectionObserver((e) => {
        inView = e[0].isIntersecting;
        document.documentElement.classList.toggle('sites-in-view', inView);   // the round "up" button would sit on the buttons below
        if (inView) { frontSince = performance.now(); kick(); }
    }).observe(box);
    addEventListener('resize', kick);
    cards.forEach((c) => c.querySelector('img').addEventListener('load', kick));
    deck.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') hover = true; });
    deck.addEventListener('pointerleave', () => { hover = false; frontSince = Math.max(frontSince, performance.now() - 6000); });

    /* swiping: the ring follows the finger, and a flick goes on to the next */
    deck.addEventListener('pointerdown', (e) => {
        if (e.pointerType === 'mouse') return;
        drag = { x: e.clientX, y: e.clientY, from: now, lastX: e.clientX, lastT: performance.now(), v: 0, moved: false, id: e.pointerId };
        quietUntil = performance.now() + 9000;
    });
    addEventListener('pointermove', (e) => {
        if (!drag || e.pointerId !== drag.id) return;
        const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
        if (!drag.moved) {
            if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
            if (Math.abs(dy) > Math.abs(dx)) { drag = null; return; }      // up and down is the page's
            drag.moved = true; drag.from = now; drag.x = e.clientX;
        }
        const step = cards[0].offsetWidth * .9, dir = rtl() ? -1 : 1;
        now = drag.from - dir * (e.clientX - drag.x) / step;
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
        target = Math.round(now + (Math.abs(flick) > .3 ? Math.sign(flick) * .5 : 0));
        quietUntil = performance.now() + 9000;
        box.dataset.swiped = performance.now();                       // the click that follows is not a choice
        kick();
    };
    addEventListener('pointerup', release);
    addEventListener('pointercancel', release);

    /* a site at the side comes to the front; the one in front opens its site */
    cards.forEach((c, i) => c.addEventListener('click', (e) => {
        if (performance.now() - (+box.dataset.swiped || 0) < 400) { e.preventDefault(); return; }
        if (i === shown) return;
        e.preventDefault();
        go(i);
    }));
    box.querySelector('.sites-prev').addEventListener('click', () => go(shown - 1));
    box.querySelector('.sites-next').addEventListener('click', () => go(shown + 1));

    /* the words below follow the language */
    function label() {
        const ar = document.documentElement.lang === 'ar';
        box.querySelector('.sites-prev').setAttribute('aria-label', ar ? 'الموقع السابق' : 'Previous site');
        box.querySelector('.sites-next').setAttribute('aria-label', ar ? 'الموقع التالي' : 'Next site');
    }
    document.querySelectorAll('.lang-toggle').forEach((b) => b.addEventListener('click', () => setTimeout(() => { label(); shown = -1; draw(performance.now()); }, 0)));
    label();
    draw(performance.now());
})();
