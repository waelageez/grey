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
    const make = (film, title) => {
        const player = document.createElement('iframe');
        player.src = film.dataset.player;
        player.title = title;
        player.allow = 'autoplay; fullscreen; encrypted-media; picture-in-picture';
        player.allowFullscreen = true;
        player.referrerPolicy = 'strict-origin-when-cross-origin';
        return player;
    };
    /* On a phone a film plays on the whole screen: the players (Drive's above all, on an iPhone) put their
       controls around the picture, and a strip as wide as the phone has no room for them.
       Its name and a close button above; the back button closes it too. */
    const phone = matchMedia('(max-width: 700px)');
    let cinema = null;
    const leave = () => {
        if (!cinema) return;
        if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
        cinema.remove();
        cinema = null;
        document.documentElement.classList.remove('cinema-open');
    };
    const close = () => (history.state && history.state.cinema ? history.back() : leave());
    addEventListener('popstate', leave);
    addEventListener('keydown', (e) => { if (e.key === 'Escape' && cinema) close(); });
    const watch = (film, title) => {
        const ar = document.documentElement.lang === 'ar';
        cinema = document.createElement('div');
        cinema.className = 'cinema';
        cinema.setAttribute('role', 'dialog');
        cinema.setAttribute('aria-modal', 'true');
        cinema.setAttribute('aria-label', title);
        // A full screen button where the phone allows it (Android). An iPhone lets only its own video player fill the
        // screen, and the players keep theirs inside; there, turning the phone sideways gives the film the screen (css).
        const full = document.fullscreenEnabled && cinema.requestFullscreen
            ? `<button type="button" class="cinema-full" aria-label="${ar ? 'ملء الشاشة' : 'Full screen'}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/></svg></button>` : '';
        cinema.innerHTML = `<div class="cinema-bar"><b></b><span class="cinema-tools">${full}<button type="button" class="cinema-close" aria-label="${ar ? 'إغلاق' : 'Close'}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19"/></svg></button></span></div>`;
        cinema.querySelector('b').textContent = title;
        cinema.querySelector('.cinema-close').addEventListener('click', close);
        const fullButton = cinema.querySelector('.cinema-full');
        if (fullButton) fullButton.addEventListener('click', () => {
            if (document.fullscreenElement) { document.exitFullscreen().catch(() => {}); return; }
            cinema.requestFullscreen().then(() => {
                if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {});
            }).catch(() => {});
        });
        cinema.append(make(film, title));
        document.body.append(cinema);
        document.documentElement.classList.add('cinema-open');
        history.pushState({ cinema: true }, '');
        film.classList.add('lit');
        cinema.querySelector('.cinema-close').focus();
    };
    films.forEach((film) => {
        const button = film.querySelector('.film-still'), title = film.querySelector('b');
        button.addEventListener('click', () => {
            films.forEach(stop);
            if (phone.matches) return watch(film, title.textContent);
            const player = make(film, title.textContent);
            film.querySelector('.film-screen').append(player);
            fit(film);
            film.classList.add('playing', 'lit');
            player.focus();
            document.getElementById('main-nav').classList.add('away');   // nothing over the picture; it returns on scrolling up
        });
    });
    // Films and Podcast: one shelf at a time. A link to /productions#podcast, or to one of its episodes, opens it.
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
