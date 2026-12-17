/* Websites & tools (websites.html, css/websites.css).
   The wall of sites behind the title, each site scrolling through itself on its own screen while it is in view,
   a little depth as the page moves, and the dashboard that builds itself and stays alive. */
(function () {
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
    const SITES = ['qtl', 'ebdaa', 'refit', 'communityhealth', 'cleo', 'onecenter', 'azzamallam', 'beactive', 'naya', 'azzamallam-lms'];

    /* ── The wall: five columns of sites, each drifting at its own pace ── */
    const wall = document.querySelector('.ws-wall-in');
    if (wall) {
        const pace = [78, 96, 70, 104, 86];
        pace.forEach((t, c) => {
            const col = document.createElement('div');
            col.className = 'ws-col';
            const run = document.createElement('div');
            run.className = 'ws-col-run';
            run.style.setProperty('--t', t + 's');
            const order = SITES.map((_, k) => SITES[(k * 2 + c * 3) % SITES.length]).slice(0, 6);
            [...order, ...order].forEach((id) => {
                const img = document.createElement('img');
                img.src = `assets/images/websites/${id}-card.webp`;
                img.width = 560; img.height = 700; img.alt = ''; img.decoding = 'async';
                run.append(img);
            });
            col.append(run);
            wall.append(col);
        });
        if (fine && !still) {
            const hero = document.querySelector('.ws-hero');
            hero.addEventListener('pointermove', (e) => {
                const r = hero.getBoundingClientRect();
                wall.style.setProperty('--mx', ((e.clientX - r.left) / r.width - .5).toFixed(3));
                wall.style.setProperty('--my', ((e.clientY - r.top) / r.height - .5).toFixed(3));
            });
        }
    }

    /* ── Counting up ── */
    function count(el) {
        const end = +el.dataset.count, unit = el.dataset.unit || '', pad = el.dataset.pad ? 2 : 0;
        if (still) { el.textContent = String(end).padStart(pad, '0') + unit; return; }
        const t0 = performance.now(), dur = 1600;
        (function tick(now) {
            const k = Math.min(1, (now - t0) / dur), v = Math.round(end * (1 - Math.pow(1 - k, 3)));
            el.textContent = String(v).padStart(pad, '0') + unit;
            if (k < 1) requestAnimationFrame(tick);
        })(t0);
    }
    setTimeout(() => document.querySelectorAll('.ws-count [data-count]').forEach(count), 1500);

    /* ── Each site scrolls through itself, as a visitor would ── */
    const pans = [];
    function pan(view, seconds) {
        const img = view.querySelector('img');
        const p = { img, view, seconds, anim: null, on: false, held: false };
        const make = () => {
            const travel = img.getBoundingClientRect().height - view.clientHeight;
            const at = p.anim && p.anim.effect.getComputedTiming().progress;
            if (p.anim) p.anim.cancel();
            if (travel < 20 || !img.animate) return;
            p.anim = img.animate([
                { transform: 'translateY(0)', offset: 0 },
                { transform: 'translateY(0)', offset: .07, easing: 'cubic-bezier(.45, 0, .4, 1)' },
                { transform: `translateY(${-travel}px)`, offset: .93 },
                { transform: `translateY(${-travel}px)`, offset: 1 },
            ], { duration: seconds * 1000, iterations: Infinity, direction: 'alternate' });
            if (at) p.anim.currentTime = at * seconds * 1000;
            p.on && !p.held ? p.anim.play() : p.anim.pause();
        };
        p.make = make;
        if (img.complete && img.naturalHeight) make(); else img.addEventListener('load', make, { once: true });
        pans.push(p);
        return p;
    }
    const run = (p) => { if (p.anim) (p.on && !p.held ? p.anim.play() : p.anim.pause()); };

    const sites = [...document.querySelectorAll('.ws-site')];
    sites.forEach((site) => {
        const own = still ? [] : [pan(site.querySelector('.ws-browser .ws-view'), 30), pan(site.querySelector('.ws-phone .ws-view'), 36)];
        site._pans = own;
        if (fine) {                                   // resting the pointer on the screens holds them still, to read
            const stage = site.querySelector('.ws-stage');
            stage.addEventListener('pointerenter', () => own.forEach((p) => { p.held = true; run(p); }));
            stage.addEventListener('pointerleave', () => own.forEach((p) => { p.held = false; run(p); }));
        }
    });
    /* the 3D site follows the pointer */
    document.querySelectorAll('.ws-3d .ws-stage').forEach((stage) => {
        if (!fine || still) return;
        stage.addEventListener('pointermove', (e) => {
            const r = stage.getBoundingClientRect();
            const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
            stage.classList.add('tilting');
            stage.style.setProperty('--ty', (x * 18).toFixed(2) + 'deg');
            stage.style.setProperty('--tx', (-y * 12).toFixed(2) + 'deg');
        });
        stage.addEventListener('pointerleave', () => { stage.classList.remove('tilting'); stage.style.removeProperty('--ty'); stage.style.removeProperty('--tx'); });
    });
    let wide = innerWidth;
    addEventListener('resize', () => { if (Math.abs(innerWidth - wide) < 2) return; wide = innerWidth; pans.forEach((p) => p.make()); });

    /* ── Things come in as they are reached; the screens only run while seen ── */
    const reveal = new IntersectionObserver((entries) => entries.forEach((e) => {
        if (!e.isIntersecting) return;
        e.target.classList.add('on');
        reveal.unobserve(e.target);
        if (e.target.classList.contains('ws-sys')) dash();
    }), { rootMargin: innerWidth <= 900 ? '0px 0px -6% 0px' : '0px 0px -18% 0px' });   // phones: sooner, so nothing waits as an empty space
    document.querySelectorAll('.ws-site, .ws-sys, .ws-steps').forEach((el) => reveal.observe(el));

    const end = document.querySelector('.ws-end');
    if (end) new IntersectionObserver((e) => document.documentElement.classList.toggle('ws-end-in-view', e[0].isIntersecting)).observe(end);

    const seen = new Set();
    const watch = new IntersectionObserver((entries) => entries.forEach((e) => {
        const on = e.isIntersecting;
        on ? seen.add(e.target) : seen.delete(e.target);
        (e.target._pans || []).forEach((p) => { p.on = on; run(p); });
    }), { rootMargin: '10% 0px' });
    sites.forEach((s) => watch.observe(s));

    /* ── A little depth: the phone moves faster than the screen behind it ── */
    if (!still) {
        let ticking = false;
        const depth = () => {
            ticking = false;
            const h = innerHeight;
            seen.forEach((s) => {
                const r = s.getBoundingClientRect();
                const p = ((r.top + r.height / 2) - h / 2) / (h / 2 + r.height / 2);
                s.style.setProperty('--p', Math.max(-1, Math.min(1, p)).toFixed(3));
            });
        };
        addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(depth); } }, { passive: true });
        depth();
    }

    /* ── The dashboard ── */
    function dash() {
        const box = document.querySelector('.ws-dash');
        if (!box) return;
        box.querySelectorAll('[data-count]').forEach((el) => setTimeout(() => count(el), 700));
        if (still) return;
        const bars = [...box.querySelectorAll('.dsh-bars i')];
        const toast = box.querySelector('.dsh-toast');
        const kpi = box.querySelector('.dsh-kpi b[data-count]');
        let live = true;
        new IntersectionObserver((e) => { live = e[0].isIntersecting; }).observe(box);
        setInterval(() => {                                  // the numbers keep moving, as on a real screen
            if (!live || document.hidden) return;
            bars.forEach((b) => { b.style.setProperty('--h', 22 + Math.round(Math.random() * 74) + '%'); });
        }, 2600);
        setTimeout(function ring() {
            if (live && !document.hidden) {
                toast.classList.add('show');
                if (kpi) { kpi.dataset.count = +kpi.dataset.count + 1; kpi.textContent = kpi.dataset.count; }
                setTimeout(() => toast.classList.remove('show'), 2800);
            }
            setTimeout(ring, 6500);
        }, 3600);
        if (fine) {
            const panel = box.querySelector('.dsh');
            const rtl = () => document.documentElement.dir === 'rtl';
            box.addEventListener('pointermove', (e) => {
                const r = box.getBoundingClientRect();
                const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
                panel.style.setProperty('--ry', (x * 14 + (rtl() ? 4 : -4)).toFixed(2) + 'deg');
                panel.style.setProperty('--rx', (-y * 10 + 4).toFixed(2) + 'deg');
            });
            box.addEventListener('pointerleave', () => { panel.style.removeProperty('--ry'); panel.style.removeProperty('--rx'); });
        }
    }
})();
