/* ═══════════════════════════════════════════
   Grey Agency — homepage intro: when it plays, how it is skipped, how the logo appears.

   The 3D flight itself lives in scene3d.js. This file loads first and works without it,
   so the logo and buttons always appear, even if WebGL or the CDN is unavailable.

   Plays once per visit (per browser tab), and every time the logo or a Home link is pressed (js/header.js).
   Not played for reduced motion, or when a link lands further down the page.
   ═══════════════════════════════════════════ */
(function () {
    const SEEN_KEY = 'grey_intro_seen';
    const LOAD_LIMIT = 4000;          // ms to wait for the 3D scene before showing the logo anyway

    const root  = document.documentElement;
    const hero  = document.getElementById('home');
    const stage = document.getElementById('logo-reveal');
    const logo  = document.getElementById('hero-logo');
    const skipBtn = document.getElementById('intro-skip');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

    let seen = false;
    try { seen = sessionStorage.getItem(SEEN_KEY) === '1'; } catch (e) {}
    let forced = new URLSearchParams(location.search).has('intro');
    try {
        if (sessionStorage.getItem('grey_intro_play')) {             // Home was pressed on this page
            sessionStorage.removeItem('grey_intro_play');
            forced = true;
            history.scrollRestoration = 'manual';
            scrollTo({ top: 0, behavior: 'instant' });
        }
    } catch (e) {}
    const midPage = (location.hash && location.hash !== '#home') || scrollY > 80;

    const intro = window.GreyIntro = {
        fly: !reduced && (forced || (!seen && !midPage)),
        reduced,
        started: false,   // the flight is on screen
        done: false,      // the logo is showing
        begin, reveal
    };

    stage.style.visibility = 'hidden';

    function begin() {
        if (intro.done) return;
        intro.started = true;
    }

    // how: 'flight' = the logo opens out of the line of light; 'quick' = it simply fades in
    function reveal(how) {
        if (intro.done) return;
        intro.done = true;
        try { sessionStorage.setItem(SEEN_KEY, '1'); } catch (e) {}
        root.classList.remove('intro-on');
        history.scrollRestoration = 'auto';
        window.removeEventListener('scroll', onScroll);
        window.removeEventListener('keydown', onKey);
        hero.removeEventListener('pointerdown', skip);

        const quick = how !== 'flight';
        if (quick) {
            hero.classList.add('intro-cut');   // clears any slogan still on screen
        }
        logo.classList.add(quick ? 'instant' : 'lit');
        stage.style.visibility = 'visible';
        logo.classList.add('show');

        const show = (id, ms) => setTimeout(() => document.getElementById(id).classList.add('show'), ms);
        const at = quick ? [150, 150, 200, 280, 360] : [200, 550, 600, 700, 850];
        show('bgWord',  at[0]);
        show('revLine', at[1]);
        show('ph1',     at[2]);
        show('ph2',     at[3]);
        show('revCta',  at[4]);
    }

    function skip() { reveal('quick'); }
    function onScroll() { if (scrollY > 40) skip(); }
    function onKey(e) { if (e.key === 'Escape') skip(); }

    /* The 3D files come after the page itself is on the screen: at once when the tunnel plays,
       otherwise (only the stars behind the logo) when the phone has nothing else to do. */
    function bring() {
        const add = (src, then) => {
            const s = document.createElement('script');
            s.src = src;
            s.onload = then;
            s.onerror = () => reveal('quick');
            document.body.append(s);
        };
        add('js/three-tunnel.r128.js?v=1', () => add('js/scene3d.js?v=36'));
    }
    const painted = (then) => requestAnimationFrame(() => setTimeout(then, 0));
    if (!reduced) {
        if (intro.fly) painted(bring);
        else {
            const later = () => ('requestIdleCallback' in window ? requestIdleCallback(bring, { timeout: 2500 }) : setTimeout(bring, 800));
            if (document.readyState === 'complete') later(); else addEventListener('load', later, { once: true });
        }
    }

    if (!intro.fly) { reveal('quick'); return; }

    // Fetch the flight's files early, while the 3D library is still loading.
    document.querySelectorAll('#service-names [data-service]').forEach(el => {
        new Image().src = `assets/images/intro/${el.dataset.service}.webp`;
    });

    root.classList.add('intro-on');
    skipBtn.addEventListener('click', skip);
    hero.addEventListener('pointerdown', skip);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('keydown', onKey);

    // Slow connection: do not hold the logo back. A tab opened in the background waits until it is seen.
    (function arm() {
        if (document.hidden) {
            document.addEventListener('visibilitychange', arm, { once: true });
            return;
        }
        setTimeout(() => { if (!intro.started) skip(); }, LOAD_LIMIT);
    })();
})();
