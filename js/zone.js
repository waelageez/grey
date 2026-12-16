/* About section: the grey opens by itself between black and white, once, when the visitor reaches it (css/zone.css).
   Without this script, or with reduced motion, the section shows everything in normal flow. */
(function () {
    const zone = document.getElementById('about');
    if (!zone || !('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const pin = zone.querySelector('.zone-pin'), verse = zone.querySelector('.zone-verse');
    zone.classList.add('zone-live');

    const ramp = (x, a, b) => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
    const upright = matchMedia('(orientation: portrait)').matches;
    const set = (name, value) => zone.style.setProperty(name, value.toFixed(4));
    /* a moment of plain black and white first. On phones the words come with the grey, so it is never empty. */
    const times = upright ? { p: [.8, 1.7], q: [.95, 1.45], r: [1.1, 1.65] } : { p: [.7, 2.1], q: [1.5, 2.3], r: [2, 2.8] };
    function openGrey() {
        let from = 0;
        requestAnimationFrame(function step(now) {
            from = from || now;
            const s = (now - from) / 1000;
            for (const k in times) set('--' + k, ramp(s, ...times[k]));
            if (s < 2.8) requestAnimationFrame(step);
        });
    }
    const share = upright ? .72 : .6;                                // how much of it shows before the grey opens
    const arrive = new IntersectionObserver(([e]) => {
        /* reached from below, or passed quickly: it is simply open already */
        if (e.boundingClientRect.top < 0 && e.intersectionRatio < share) { arrive.disconnect(); for (const k in times) set('--' + k, 1); }
        else if (e.intersectionRatio >= share) { arrive.disconnect(); openGrey(); }
    }, { threshold: [0, .2, .4, share] });
    arrive.observe(pin);
    /* Once the grey has opened, it holds while the visitor stays; as they scroll on it goes dark,
       and the words keep the grey. Scrolling back brings the grey back. */
    let dimQueued = false;
    function dim() {
        dimQueued = false;
        const r = pin.getBoundingClientRect(), from = innerHeight * .08, to = -r.height * .5;
        const p = +zone.style.getPropertyValue('--p') || 0;
        const d = (ramp(r.top, from, to) * p).toFixed(4);
        if (zone.style.getPropertyValue('--d') !== d) zone.style.setProperty('--d', d);
    }
    const queueDim = () => { if (!dimQueued) { dimQueued = true; requestAnimationFrame(dim); } };
    addEventListener('scroll', queueDim, { passive: true });
    addEventListener('resize', queueDim);
    new MutationObserver(queueDim).observe(zone, { attributes: true, attributeFilter: ['style'] });
    /* nothing lies over these words, or over the verse */
    const shown = new Set();
    const quiet = new IntersectionObserver((list) => {
        list.forEach((e) => shown[e.isIntersecting ? 'add' : 'delete'](e.target));
        document.documentElement.classList.toggle('zone-quiet', shown.size > 0);
    });
    [pin, verse].forEach((el) => quiet.observe(el));

    /* ── The team photo, through the Grey name ──
       The name is cut out of the dark page and the team moves behind its letters. Once the photo is in view
       the letters grow until the visitor has passed through them. It plays once; a tap on the photo plays it again. */
    const team = zone.querySelector('.zone-team'), photo = team.querySelector('picture'), img = photo.querySelector('img');
    if (!window.Path2D) return;
    const NAME = new Path2D('M175 0A175 175 0 0 1 308 53Q314 57 310 61L271 97Q266 100 262 96A128 128 0 0 0 187 67A112 106.5 0 0 0 187 280L348 280L322 237Q319 231 325 231L408 231Q412 231 415 236L481 343Q484 350 477 350L175 350A175 175 0 0 1 175 0ZM189 143L360 143Q364 143 366 147L396 202Q399 208 392 208L189 208Q185 208 185 204L185 147Q185 143 189 143ZM284 0L500 0C566 0 613 48 613 108C613 162 572 203 516 205L604 343Q608 350 600 350L520 350Q515 350 512 345L394 148Q391 142 397 142L500 142C525 142 539 128 539 106C539 84 522 70 495 70L345 70Q337 67 343 62L348 57C326 37 306 22 281 7Q277 1 284 0ZM575 0L886 0Q890 0 890 4L890 65Q890 70 885 70L634 70Q630 70 628 66C615 42 597 22 572 7Q568 1 575 0ZM645 141L1003 141Q1007 141 1010 145L1033 172Q1035 176 1032 180L1012 205Q1010 208 1006 208L597 208Q590 207 596 202C619 188 632 166 640 145Q642 141 645 141ZM603 280L893 280Q898 280 898 285L898 345Q898 350 893 350L645 350Q641 350 639 347L599 287Q596 281 603 280ZM912 0L988 0Q992 0 995 3L1094 117L1187 3Q1190 0 1194 0L1270 0Q1278 0 1273 7L1012 346Q1009 350 1004 350L930 350Q923 349 927 343L1056 176L909 8Q905 1 912 0Z');                                  // assets/images/grey-name.svg
    const SIZE = [1275, 350], DOOR = [815, 174.5];                   // the point of the middle bar we pass through
    const HOLD = 1300, OPEN = 2300;
    const sheet = document.createElement('canvas'), ctx = sheet.getContext('2d');
    const page = getComputedStyle(team).getPropertyValue('--night').trim() || '#0a0a0a';
    let frame = 0, began = 0, start = 0, inside = false, open = false;

    function size() {
        const sharp = Math.min(2, devicePixelRatio || 1);
        sheet.width = Math.round(team.clientWidth * sharp);
        sheet.height = Math.round(team.clientHeight * sharp);
    }
    function draw(now) {
        frame = 0;
        if (open) return;
        start = start || now;
        const s = (now - start) / 1000, u = began ? Math.min(1, Math.max(0, (now - began - HOLD) / OPEN)) : 0;
        const go = u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
        /* the team drifts behind the letters, then comes to rest */
        const rest = 1 - go;
        photo.style.transform = `translate(${(Math.sin(s * .75) * 5.5 * rest).toFixed(3)}%, ${(-3 * rest).toFixed(3)}%) scale(${(1 + .24 * rest).toFixed(4)})`;
        const w = sheet.width, h = sheet.height, fit = Math.min(w * .9 / SIZE[0], h * .62 / SIZE[1]);
        const last = Math.max(h / 2 / 31, w / 2 / 165) * 1.06;       // when the bar is larger than the screen
        const k = fit * Math.pow(last / fit, go);
        const x = w / 2 + (DOOR[0] - SIZE[0] / 2) * fit * rest, y = h / 2;
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.globalCompositeOperation = 'source-over';
        ctx.clearRect(0, 0, w, h);
        ctx.fillStyle = page;
        ctx.fillRect(0, 0, w, h);
        ctx.globalCompositeOperation = 'destination-out';
        ctx.setTransform(k, 0, 0, k, x - DOOR[0] * k, y - DOOR[1] * k);
        ctx.fill(NAME);
        /* the room behind the team is dark too: a fine line keeps the letters readable until they open */
        ctx.globalCompositeOperation = 'source-over';
        ctx.lineWidth = 3 * (w / team.clientWidth) / k;
        ctx.strokeStyle = `rgba(254,247,245,${(.85 * Math.max(0, 1 - go * 5)).toFixed(3)})`;
        ctx.stroke(NAME);
        if (u === 1) { open = true; began = 0; sheet.style.visibility = 'hidden'; photo.style.transform = ''; team.scrollLeft = 0; return; }
        if (inside) frame = requestAnimationFrame(draw);
    }
    const run = () => { if (!frame && !open) frame = requestAnimationFrame(draw); };
    const loaded = () => img.complete && img.naturalWidth;
    function play() {
        if (began || open) return;
        if (loaded()) { began = performance.now(); run(); } else img.addEventListener('load', () => { if (inside) play(); }, { once: true });
    }

    size();
    team.append(sheet);
    run();
    new ResizeObserver(() => { size(); run(); }).observe(team);
    img.addEventListener('error', () => { open = true; sheet.style.visibility = 'hidden'; photo.style.transform = ''; });
    team.addEventListener('click', () => {
        if (!open) return;
        open = false;
        start = 0;
        sheet.style.visibility = '';
        began = performance.now();
        run();
    });
    new IntersectionObserver(([e]) => {
        inside = e.isIntersecting;
        if (inside) run();
        /* a tall photo opens once half of it shows, a small one (phones) once nearly all of it does */
        const full = e.intersectionRatio >= (team.offsetHeight > innerHeight * .6 ? .55 : .85);
        document.documentElement.classList.toggle('team-in-view', full);
        if (full) play();
    }, { threshold: [0, .55, .85] }).observe(team);
})();
