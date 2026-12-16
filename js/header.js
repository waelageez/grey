/* Header and menu (css/header.css): the colour of the bar, when it leaves and returns, the line under
   the links, and the full-screen menu. */
(function () {
    const root = document.documentElement, bar = document.getElementById('main-nav');
    const button = bar.querySelector('.hd-open'), menu = document.getElementById('menu'), links = bar.querySelector('.hd-links');
    const about = document.getElementById('about');
    const open = () => root.classList.contains('menu-open');

    /* ── What is under the bar ── */
    function onGrey() {
        const line = bar.offsetHeight / 2, under = (el) => { const r = el.getBoundingClientRect(); return r.top <= line && r.bottom > line + 40; };
        if (!about || !under(about) || about.querySelector('.zone-night').getBoundingClientRect().top <= line) return false;
        const p = about.style.getPropertyValue('--p');               // About begins black and white: grey once it has opened
        if (+about.style.getPropertyValue('--d') > .5) return false;  // and dark again once the grey has gone black
        return +p > .5 || about.querySelector('.zone-body').getBoundingClientRect().top <= line;
    }
    let last = scrollY, queued = false;
    function look() {
        queued = false;
        const y = Math.max(0, scrollY), step = y - last;
        bar.classList.toggle('solid', open() ? false : y > 30);
        bar.classList.toggle('light', open() || onGrey());
        if (Math.abs(step) > 6) {
            bar.classList.toggle('away', step > 0 && y > 160 && !open());
            last = y;
        }
        here();
    }
    const queue = () => { if (!queued) { queued = true; requestAnimationFrame(look); } };
    addEventListener('scroll', queue, { passive: true });
    addEventListener('resize', queue);

    /* ── The line under the links ── */
    const items = [...links.querySelectorAll('a')];
    const parts = items.map((a) => (a.hash && a.getAttribute('href')[0] === '#' ? document.querySelector(a.hash) : null));
    let resting = items.find((a) => a.hasAttribute('aria-current')) || null, pointed = null;
    function underline() {
        const a = pointed || resting;
        if (!a) { links.style.setProperty('--long', 0); return; }
        links.style.setProperty('--from', a.offsetLeft + 'px');
        links.style.setProperty('--long', a.offsetWidth);
    }
    function here() {                                                // on the home page: the section in view
        if (!parts.some(Boolean)) return underline();
        const line = innerHeight * .4;
        const i = parts.findIndex((el) => { if (!el) return false; const r = el.getBoundingClientRect(); return r.top <= line && r.bottom > line; });
        resting = i < 0 ? null : items[i];
        items.forEach((a, k) => { if (parts[k]) { if (k === i) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); } });
        underline();
    }
    items.forEach((a) => {
        a.addEventListener('pointerenter', () => { pointed = a; underline(); });
        a.addEventListener('focus', () => { pointed = a; underline(); });
        a.addEventListener('blur', () => { pointed = null; underline(); });
    });
    links.addEventListener('pointerleave', () => { pointed = null; underline(); });
    new MutationObserver(() => requestAnimationFrame(underline)).observe(root, { attributes: true, attributeFilter: ['lang'] });
    if (document.fonts) document.fonts.ready.then(underline);

    /* ── Home ──
       The logo and every Home link play the tunnel again (js/intro.js), from any page. */
    document.addEventListener('click', (e) => {
        const a = e.target.closest('a[href]');
        if (!a || e.ctrlKey || e.metaKey || e.shiftKey || a.target === '_blank') return;
        const to = new URL(a.href, location.href);
        if (to.origin !== location.origin || !/^\/(index(\.html)?)?$/.test(to.pathname) || (to.hash && to.hash !== '#home')) return;
        try { sessionStorage.removeItem('grey_intro_seen'); } catch (err) {}
        const intro = window.GreyIntro;
        if (!intro || intro.reduced) return;                         // another page: the link opens the home page as usual
        e.preventDefault();
        e.stopPropagation();
        if (!intro.done) return;                                     // it is playing already
        const dark = document.createElement('div');                  // into the dark, and the tunnel begins
        dark.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#000;opacity:0;transition:opacity .3s';
        document.body.append(dark);
        requestAnimationFrame(() => requestAnimationFrame(() => { dark.style.opacity = 1; }));
        setTimeout(() => {
            try { sessionStorage.setItem('grey_intro_play', '1'); } catch (err) {}
            history.replaceState(null, '', location.pathname);
            history.scrollRestoration = 'manual';                    // start at the top, not where the visitor was
            location.reload();
        }, 330);
    }, true);

    /* ── The next page, before the tap ──
       A page is fetched when a finger or the pointer reaches its link, and all of them when the menu opens,
       so it opens from memory. Pages may be kept for one minute (.htaccess). */
    // a page has one address: / for Home, /productions for productions.html (.htaccess)
    const address = (path) => path.replace(/\.html$/, '').replace(/\/index$/, '/');
    const fetched = new Set([address(location.pathname)]);
    const saving = navigator.connection && navigator.connection.saveData;
    function prepare(a) {
        if (!a || saving) return;
        const to = new URL(a.href, location.href);
        if (to.origin !== location.origin || !/^\/([a-z-]+(\.html)?)?$/.test(to.pathname)) return;
        const page = address(to.pathname);
        if (fetched.has(page)) return;
        fetched.add(page);
        setTimeout(() => fetched.delete(page), 55000);
        fetch(page, { priority: 'low', credentials: 'same-origin' }).catch(() => {});
    }
    ['pointerover', 'touchstart', 'focusin'].forEach((type) => document.addEventListener(type, (e) => prepare(e.target.closest && e.target.closest('a[href]')), { passive: true }));
    button.addEventListener('click', () => menu.querySelectorAll('a[href]').forEach(prepare));

    /* ── The menu ── */
    function set(on) {
        if (on === open()) return;
        root.classList.toggle('menu-open', on);
        button.setAttribute('aria-expanded', on);
        bar.classList.remove('away');
        look();
    }
    button.addEventListener('click', () => set(!open()));
    menu.addEventListener('click', (e) => { if (e.target.closest('a')) set(false); }, true);   // before the page starts to scroll
    bar.querySelector('.hd-logo').addEventListener('click', () => set(false), true);
    document.addEventListener('keydown', (e) => {
        if (!open()) return;
        if (e.key === 'Escape') { set(false); button.focus(); return; }
        if (e.key !== 'Tab') return;                                 // keep the keyboard inside the header and the menu
        const stops = [...bar.querySelectorAll('a, button'), ...menu.querySelectorAll('a')].filter((el) => el.offsetParent !== null || el.getClientRects().length);
        const at = stops.indexOf(document.activeElement), to = (at + (e.shiftKey ? -1 : 1) + stops.length) % stops.length;
        e.preventDefault();
        stops[to].focus();
    });
    matchMedia('(min-width: 1080px)').addEventListener('change', () => set(false));

    look();
})();
