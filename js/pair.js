/* The films on the home page (css/pair.css). The two under the main one, and on phones the main one too, play without sound and without end, only
   while they are on the screen. Computers get them in 1080, phones in 720 (more than a phone's screen can show). */
(function () {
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
        films.forEach((film) => near.observe(film));
        // back from another tab, or a phone that waits for a touch before it lets a film move
        const again = () => films.forEach((f) => { if (f.shown && f.loop.paused && !document.hidden) go(f.loop); });
        document.addEventListener('visibilitychange', again);
        addEventListener('pageshow', again);
        addEventListener('touchend', again, { passive: true });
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
})();
