/* Our Work (css/films.css): the lights of each screen, and one film at a time. The player (Google Drive or
   YouTube, in data-player) is loaded only when its film is started, and leaves when the visitor has gone on. */
(function () {
    const films = [...document.querySelectorAll('.film')];
    // The players choose the quality by their own size: on a computer they get a true 1080 screen, fitted to the page.
    const fit = (film) => {
        const player = film.querySelector('iframe');
        if (!player) return;
        const box = film.querySelector('.film-screen').clientWidth, full = 1920 / (devicePixelRatio || 1);
        player.style.cssText = innerWidth > 700 && box < full
            ? `inset: 0 auto auto 0; width: ${full}px; height: ${full * 9 / 16}px; transform: scale(${box / full}); transform-origin: 0 0` : '';
    };
    addEventListener('resize', () => films.forEach(fit));
    const stop = (film) => {
        const player = film.querySelector('iframe');
        if (!player) return;
        player.remove();
        film.classList.remove('playing');
    };
    films.forEach((film) => {
        const button = film.querySelector('.film-still'), title = film.querySelector('b');
        button.addEventListener('click', () => {
            films.forEach(stop);
            const player = document.createElement('iframe');
            player.src = film.dataset.player;
            player.title = title.textContent;
            player.allow = 'autoplay; fullscreen; encrypted-media; picture-in-picture';
            player.allowFullscreen = true;
            player.referrerPolicy = 'strict-origin-when-cross-origin';
            film.querySelector('.film-screen').append(player);
            fit(film);
            film.classList.add('playing', 'lit');
            player.focus();
            document.getElementById('main-nav').classList.add('away');   // nothing over the picture; it returns on scrolling up
        });
    });
    // Films and Podcast: one shelf at a time. A link to productions.html#podcast, or to one of its episodes, opens it.
    const tabs = [...document.querySelectorAll('.films-tabs [role="tab"]')];
    const first = () => document.querySelector('.films-shelf:not([hidden]) .film');
    const show = (tab, keep) => {
        tabs.forEach((t) => {
            const on = t === tab;
            t.setAttribute('aria-selected', on);
            t.tabIndex = on ? 0 : -1;
            document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
        });
        films.forEach(stop);
        if (!keep) history.replaceState(null, '', tab === tabs[0] ? location.pathname : '#' + tab.getAttribute('aria-controls'));
        if (keep || !first()) return;
        first().classList.add('lit');                                // the first screen of a shelf is already in view
    };
    tabs.forEach((tab, i) => {
        tab.addEventListener('click', () => show(tab));
        tab.addEventListener('keydown', (e) => {                    // arrows move between the tabs (right to left in Arabic)
            const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
            if (!step) return;
            const next = tabs[(i + (document.dir === 'rtl' ? -step : step) + tabs.length) % tabs.length];
            next.focus();
            show(next);
        });
    });
    const target = location.hash && document.getElementById(location.hash.slice(1));
    const shelf = target && target.closest('.films-shelf');
    if (shelf && shelf.hidden) {
        show(tabs.find((t) => t.getAttribute('aria-controls') === shelf.id), true);
        if (target !== shelf) target.scrollIntoView();
    }
    // Behind the scenes, in the Podcast tab: the strip is doubled so it drifts without end, at the same pace on every screen.
    // Its pace is measured whenever its size changes: the tab may be hidden when the page opens.
    const strip = document.querySelector('.bts-row');
    if (strip) {
        const room = strip.closest('.bts');
        [...strip.children].forEach((li) => { const copy = li.cloneNode(true); copy.setAttribute('aria-hidden', 'true'); strip.append(copy); });
        const pace = () => { if (strip.scrollWidth) strip.style.setProperty('--long', `${Math.round(strip.scrollWidth / 2 / 45)}s`); };
        if ('ResizeObserver' in window) new ResizeObserver(pace).observe(strip); else pace();
        if ('IntersectionObserver' in window) {
            room.classList.add('off');
            new IntersectionObserver(([e]) => room.classList.toggle('off', !e.isIntersecting)).observe(room);
        }
    }
    if (!('IntersectionObserver' in window)) { films.forEach((f) => f.classList.add('lit')); return; }
    const lights = new IntersectionObserver((list) => list.forEach((e) => {
        if (e.intersectionRatio >= .45) e.target.classList.add('lit');
        if (!e.isIntersecting && !document.fullscreenElement) stop(e.target);
    }), { threshold: [0, .45] });
    films.forEach((film) => lights.observe(film));
    setTimeout(() => first() && first().classList.add('lit'), 1700);           // the logo lights up first, then the first screen
})();
