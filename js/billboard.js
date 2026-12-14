/* Services section: the turning billboard (css/billboard.css).
   The six services are written as plain text in index.html; this builds the panels over them.
   It plays through the services once by itself, and stops for good at the visitor's first touch. */
(function () {
    const box = document.getElementById('services');
    if (!box) return;
    const items = [...box.querySelectorAll('.bill-item')];          // [0] is the opening text, then the six
    const services = items.slice(1).map((el) => ({ el, title: el.querySelector('h3'), pic: el.dataset.pic, focus: +(el.dataset.focus || .5), tall: +(el.dataset.tall || .5), row: el.dataset.row || '50%', slat: el.dataset.slat || '50%', lift: el.dataset.lift || 1 }));
    const N = services.length;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const phone = matchMedia('(max-width: 760px)');
    /* the tunnel's square pictures, except where this board has a better one */
    const own = (i) => ({ crew: 'crew-square', devices: 'devices-square', brandset: 'brandset-square', solutions: 'solutions-wide' })[services[i].pic];
    const square = (i) => (own(i) ? `assets/images/services/${own(i)}.webp` : `assets/images/intro/${services[i].pic}.webp`);
    const shape = (i) => (!phone.matches || services[i].pic === 'solutions' ? 2.5 : 1);
    const wide = (i) => `assets/images/services/${services[i].pic}-wide.webp`;
    const LIST = -1;

    const board = document.createElement('div');
    board.className = 'bill-board';
    board.innerHTML = '<div class="bill-stage" aria-hidden="true"></div><div class="bill-hits"></div><button class="bill-back" type="button" tabindex="-1" aria-hidden="true" hidden></button>';
    const nav = document.createElement('div');
    nav.className = 'bill-nav';
    nav.setAttribute('role', 'group');
    nav.innerHTML = '<button class="bill-all" type="button"><svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M2 4h14M2 9h14M2 14h14"/></svg><span></span></button>';
    const stage = board.firstChild, hits = board.children[1], back = board.lastChild, all = nav.firstChild;
    services.forEach(() => {
        const hit = document.createElement('button'); hit.type = 'button'; hits.append(hit);
        const pick = document.createElement('button'); pick.type = 'button'; pick.className = 'bill-pick'; nav.append(pick);
    });
    const picks = [...nav.querySelectorAll('.bill-pick')];
    box.prepend(board, nav);
    box.classList.add('bill-live', 'bill-list');

    let at = LIST, slats = [], W = 0, H = 0, lit = false, touring = !still, timer = 0;

    /* ── Panels ── */
    const rtl = () => document.documentElement.dir === 'rtl';
    /* panel k counts in reading order; on a wide Arabic board the first one is on the right */
    const place = (k) => (!phone.matches && rtl() ? N - 1 - k : k);

    function build() {
        W = board.clientWidth; H = board.clientHeight;
        const down = phone.matches, size = (down ? H : W) / N, depth = size / (2 * Math.tan(Math.PI / 3)), axis = down ? 'X' : 'Y';
        stage.textContent = '';
        slats = services.map((s, k) => {
            const el = document.createElement('div');
            el.className = 'bill-slat';
            const from = place(k) * size + 1 + 'px', thick = size - 2 + 'px';
            el.style.cssText = down ? `left:0;width:100%;top:${from};height:${thick}` : `top:0;height:100%;left:${from};width:${thick}`;
            const faces = [0, 1, 2].map((f) => {
                const face = document.createElement('div');
                face.className = 'bill-face';
                face.style.transform = `rotate${axis}(${f * 120}deg) translateZ(${depth}px)`;
                el.append(face);
                return face;
            });
            stage.append(el);
            return { el, faces, k, size, turns: 0, roll() { el.style.transform = `translateZ(${-depth}px) rotate${axis}(${-120 * this.turns}deg)`; } };
        });
        paint(false, 0);
    }

    function dress(face, slat, i) {
        face.textContent = '';
        if (!lit) return;                                            // before it is first seen, the board is blank
        const pic = document.createElement('div');
        pic.className = 'bill-pic';
        if (i === LIST) {
            pic.classList.add('bill-grey');
            pic.style.backgroundImage = `url(${square(slat.k)})`;
            const s = services[slat.k];                              // the part of the picture that says most
            pic.style.backgroundPosition = phone.matches ? `50% ${s.row}` : `${s.slat} 50%`;
            pic.style.setProperty('--lift', s.lift);
            const name = document.createElement('span');
            name.className = 'bill-name';
            name.textContent = services[slat.k].title.textContent;
            face.append(pic, name);
            return;
        }
        /* one picture cut across the six panels */
        const down = phone.matches, ratio = shape(i);
        const w = Math.max(W, H * ratio), h = w / ratio, x = (W - w) * (down ? 1 : .5), y = (H - h) * (down ? services[i].tall : services[i].focus), shift = place(slat.k) * slat.size;
        pic.style.backgroundImage = `url(${down ? square(i) : wide(i)})`;
        pic.style.backgroundSize = `${w}px ${h}px`;
        pic.style.backgroundPosition = `${x - (down ? 0 : shift)}px ${y - (down ? shift : 0)}px`;
        const sheen = document.createElement('div');
        sheen.className = 'bill-sheen';
        face.append(pic, sheen);
    }

    function paint(turn, origin) {
        slats.forEach((slat) => {
            const delay = Math.abs(slat.k - origin) * 75 + 'ms';
            slat.el.style.transition = turn ? '' : 'none';
            slat.el.style.transitionDelay = delay;
            slat.el.classList.remove('hot');
            if (turn) slat.turns++;
            const front = slat.turns % 3;
            dress(slat.faces[front], slat, at);
            slat.faces.forEach((face, f) => { face.style.transitionDelay = delay; face.classList.toggle('front', f === front); });
            slat.roll();
        });
    }

    /* ── Moving between services ── */
    const seen = {};
    const load = (src) => seen[src] || (seen[src] = new Promise((done) => { const im = new Image(); im.onload = im.onerror = done; im.src = src; }).then(() => {}));
    const needed = (i) => (i === LIST ? services.map((_, k) => load(square(k))) : [load(phone.matches ? square(i) : wide(i))]);
    const soon = (ms) => new Promise((r) => setTimeout(r, ms));
    let asked = 0;

    function words() {
        items.forEach((el, k) => el.classList.toggle('on', k === at + 1));
        box.classList.toggle('bill-list', at === LIST);
        picks.forEach((b, k) => b.setAttribute('aria-pressed', k === at));
        hits.hidden = at !== LIST;
        back.hidden = at === LIST;
    }

    async function go(i, origin) {
        const me = ++asked;
        await Promise.race([Promise.all(needed(i)), soon(1500)]);      // turn onto a picture, not onto a gap
        if (me !== asked) return;
        lit = true;
        at = i;
        words();
        paint(!still, origin === undefined ? 0 : origin);
        if (i !== LIST) needed((i + 1) % N);
    }

    /* ── It plays once on its own ── */
    let inView = false, hover = false, rolled = 0;
    function tour(wait) {
        clearTimeout(timer);
        if (!touring) return;
        timer = setTimeout(() => {
            if (!inView || hover || document.hidden) return tour(700);
            const next = at + 1 < N ? at + 1 : LIST;
            go(next);
            rolled = next === 0 ? performance.now() : 0;
            if (next === LIST) touring = false; else tour(4600);
        }, wait);
    }
    const stop = () => { touring = false; clearTimeout(timer); };
    box.addEventListener('pointerdown', stop);
    box.addEventListener('keydown', stop);
    box.addEventListener('focusin', stop);
    [board, box.querySelector('.bill-words')].forEach((el) => {              // and waits while a mouse rests on it
        el.addEventListener('pointerenter', (e) => { hover = e.pointerType === 'mouse'; });
        el.addEventListener('pointerleave', () => { hover = false; });
    });

    /* ── Choosing ── */
    let swiped = false;
    [...hits.children].forEach((hit, k) => {
        hit.addEventListener('click', (e) => {
            if (swiped) return;
            go(k, k);
            if (e.detail === 0) { box.classList.remove('bill-list'); picks[k].focus(); }       // keyboard: follow the choice
        });
        hit.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') slats[k].el.classList.add('hot'); });
        hit.addEventListener('pointerleave', () => slats[k].el.classList.remove('hot'));
    });
    picks.forEach((pick, k) => pick.addEventListener('click', () => { if (k !== at) go(k, k); }));
    const list = (e) => { const from = Math.max(0, at); go(LIST, from); if (e.detail === 0) { hits.hidden = false; hits.children[from].focus(); } };
    all.addEventListener('click', list);
    back.addEventListener('click', (e) => {
        if (swiped) return;
        /* the board began to turn by itself just as a panel was being tapped: the tap still means that panel */
        if (rolled && performance.now() - rolled < 1400) {
            rolled = 0;
            const r = board.getBoundingClientRect();
            const n = Math.min(N - 1, Math.floor((phone.matches ? (e.clientY - r.top) / r.height : (e.clientX - r.left) / r.width) * N));
            const k = place(n);
            if (k !== at) go(k, k);
            return;
        }
        list(e);
    });

    let down = null;
    board.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY }; swiped = false; });
    addEventListener('pointerup', (e) => {
        if (!down) return;
        const x = e.clientX - down.x, y = e.clientY - down.y;
        down = null;
        if (Math.abs(x) < 40 || Math.abs(x) < Math.abs(y) * 1.4) return;
        swiped = true;                                               // the click that follows is not a choice
        const step = (x < 0) === rtl() ? -1 : 1;
        const from = at === LIST ? (step > 0 ? -1 : N) : at;
        go((from + step + N) % N, step > 0 ? 0 : N - 1);
    });
    addEventListener('pointercancel', () => { down = null; });

    /* ── Language, size, first sight ── */
    function label() {
        const ar = document.documentElement.lang === 'ar';
        all.lastChild.textContent = ar ? 'كل الخدمات' : 'All services';
        nav.setAttribute('aria-label', ar ? 'الخدمات' : 'Services');
        services.forEach((s, k) => { const t = s.title.textContent; hits.children[k].setAttribute('aria-label', t); picks[k].textContent = t; });
    }
    /* main.js sets the language on <html> first and the texts after it, all in one go */
    new MutationObserver(() => { label(); build(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang', 'dir'] });
    new ResizeObserver(() => { if (board.clientWidth !== W || Math.abs(board.clientHeight - H) > 2) build(); }).observe(board);
    phone.addEventListener('change', build);

    label();
    words();
    build();
    const near = new IntersectionObserver(([e]) => { if (e.isIntersecting) { near.disconnect(); needed(LIST); needed(0); } }, { rootMargin: '100% 0px' });
    near.observe(board);
    new IntersectionObserver(([e]) => {
        inView = e.intersectionRatio >= .45;
        document.documentElement.classList.toggle('bill-in-view', e.isIntersecting);
        if (inView && !lit) {
            const me = ++asked;
            Promise.race([Promise.all(needed(LIST)), soon(1500)]).then(() => {
                if (lit) return;
                lit = true;
                if (me === asked) paint(!still, 0);
                tour(3600);
            });
        }
    }, { threshold: [0, .45] }).observe(board);
})();
