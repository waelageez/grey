/* The films on the home page (css/pair.css). The two under the main one, and on phones the main one too, play without sound and without end, only
   while they are on the screen. Computers get them in 1080, phones in 720 (more than a phone's screen can show). */
(function () {
    // The page and the tunnel come first: no film is fetched before both have finished.
    const ready = (then) => (function look() {
        const intro = window.GreyIntro;
        if (document.readyState === 'complete' && (!intro || intro.done)) then(); else setTimeout(look, 250);
    })();

    const films = [...document.querySelectorAll('.pair-film, .rp-mobile-thumb')];
    if (films.length && 'IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        const size = matchMedia('(max-width: 767px)').matches ? 720 : 1080;
        const load = (film) => {
            const v = document.createElement('video');
            v.muted = v.loop = v.playsInline = true;
            for (const a of ['muted', 'loop', 'playsinline']) v.setAttribute(a, '');
            v.preload = 'auto';
            v.tabIndex = -1;
            v.disablePictureInPicture = true;
            v.setAttribute('aria-hidden', 'true');
            v.src = film.dataset.file || `${film.dataset.loop}-${size}.mp4`;
            v.addEventListener('playing', () => film.classList.add('moving'), { once: true });
            film.querySelector('img').after(v);
            return (film.loop = v);
        };
        const go = (v) => { const p = v.play(); if (p) p.catch(() => {}); };
        const near = new IntersectionObserver((list) => list.forEach((e) => {
            if (e.isIntersecting) { near.unobserve(e.target); load(e.target); seen.observe(e.target); }
        }), { rootMargin: '60% 0px' });
        const seen = new IntersectionObserver((list) => list.forEach((e) => {
            e.target.shown = e.isIntersecting;
            if (e.isIntersecting) go(e.target.loop); else e.target.loop.pause();
        }));
        ready(() => films.forEach((film) => near.observe(film)));
        // back from another tab, or a phone that waits for a touch before it lets a film move
        const again = () => films.forEach((f) => { if (f.shown && f.loop.paused && !document.hidden) go(f.loop); });
        document.addEventListener('visibilitychange', again);
        addEventListener('pageshow', again);
        addEventListener('touchend', again, { passive: true });
    }

    // The podcast across the width (css/pair.css): a bar of the voice every nine pixels or so, each with its own
    // pace and reach, louder in the middle like a voice; and everything rests while it is off the screen.
    const pod = document.querySelector('.pod');
    if (pod) {
        const wave = pod.querySelector('.pod-wave');
        let count = 0;
        const bars = () => {
            const n = Math.max(24, Math.min(160, Math.round(wave.clientWidth / 9)));
            if (n === count) return;
            count = n;
            wave.replaceChildren(...Array.from({ length: n }, (_, i) => {
                const bar = document.createElement('i'), middle = Math.sin(Math.PI * (i + .5) / n);
                const hi = .3 + .7 * (.35 + .65 * middle) * (.45 + .55 * Math.random());
                bar.style.cssText = `--lo:${(.06 + .14 * Math.random()).toFixed(2)};--hi:${hi.toFixed(2)};--t:${(.45 + .9 * Math.random()).toFixed(2)}s;--w:${(-2 * Math.random()).toFixed(2)}s`;
                return bar;
            }));
        };
        bars();
        addEventListener('resize', bars);
        // the camera's timecode runs at 25 frames a second, only while the cover is on the screen
        const tc = pod.querySelector('.pf-tc'), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
        const pad = (n) => String(n).padStart(2, '0');
        let frames = (17 * 60 + 42) * 25 + 10, from = 0, shown = 0;
        const run = (now) => {
            if (pod.classList.contains('off')) return;
            const f = frames + Math.floor((now - from) / 40);
            if (f !== shown) {
                shown = f;
                tc.textContent = `${pad(Math.floor(f / 90000) % 24)}:${pad(Math.floor(f / 1500) % 60)}:${pad(Math.floor(f / 25) % 60)}:${pad(f % 25)}`;
            }
            requestAnimationFrame(run);
        };
        const show = (on) => {
            if (on === !pod.classList.contains('off')) return;
            pod.classList.toggle('off', !on);
            if (on && !still) { from = performance.now(); frames = shown || frames; requestAnimationFrame(run); }
        };
        pod.classList.add('off');
        if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => show(e.isIntersecting)).observe(pod);
        else show(true);
    }

    // Behind the scenes: the strip is doubled so it can drift without end, at the same pace on every screen.
    const strip = document.querySelector('.bts-row');
    if (strip) {
        const section = strip.closest('.bts');
        [...strip.children].forEach((li) => { const copy = li.cloneNode(true); copy.setAttribute('aria-hidden', 'true'); strip.append(copy); });
        const pace = () => strip.style.setProperty('--long', `${Math.round(strip.scrollWidth / 2 / 45)}s`);
        pace();
        addEventListener('resize', pace);
        strip.querySelectorAll('img').forEach((img) => img.addEventListener('load', pace, { once: true }));
        if ('IntersectionObserver' in window) {
            section.classList.add('off');
            new IntersectionObserver(([e]) => section.classList.toggle('off', !e.isIntersecting)).observe(section);
        }
    }

    // YouTube chooses the quality by the size of its player: give it a true 1080 one, and fit that to the section.
    const main = document.querySelector('.rp-video-bg iframe');
    if (!main) return;
    const fit = () => {
        const need = Math.max(innerWidth, innerHeight * 16 / 9), full = 1920 / (devicePixelRatio || 1);
        const small = need < full;
        main.style.width = small ? `${full}px` : '';
        main.style.height = small ? `${full * 9 / 16}px` : '';
        main.style.transform = small ? `translate(-50%, -50%) scale(${1.04 * need / full})` : '';
    };
    fit();
    addEventListener('resize', fit);
    // It is only shown on computers, so phones never fetch it.
    const wide = matchMedia('(min-width: 768px)');
    const start = () => { if (wide.matches && !main.src) main.src = main.dataset.src; };
    ready(() => {
        if (!('IntersectionObserver' in window)) return start();
        const close = new IntersectionObserver(([e]) => { if (e.isIntersecting) { close.disconnect(); start(); } }, { rootMargin: '100% 0px' });
        close.observe(main.closest('.rp-section'));
        wide.addEventListener('change', start);
    });
})();
