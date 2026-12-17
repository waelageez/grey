/* Home page reels (css/reels-ring.css). A ring of phones that turns: the one in front plays a few silent seconds
   (data-from: where they begin), then the ring turns to the next. A tap on it plays it from the start with sound;
   a tap on another brings that one forward. Its colours light the room (a tiny copy of the picture, blurred), and
   hearts rise beside it. Swiped on phones; hovering holds it on computers. Only the reel in front is ever loaded. */
(function () {
    const box = document.getElementById('reels');
    if (!box || !box.classList.contains('rr')) return;
    const stage = box.querySelector('.rr-stage');
    const phones = [...box.querySelectorAll('.rr-phone')];
    const dots = [...box.querySelectorAll('.rr-dots i')];
    const canvas = box.querySelector('.rr-glow canvas'), paint = canvas.getContext('2d');
    const N = phones.length, STEP = 31;                 // degrees between phones: a curve, not a full drum
    const PART = 7;                                               // seconds of each in the silent round
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const rtl = () => document.documentElement.dir === 'rtl';
    const heartSvg = box.querySelector('.rr-like svg').outerHTML;

    let now = 0, target = 0, at = -1, heard = false, inside = false, hover = false, drag = null, raf = 0, hearts = 0, glowTimer = 0;

    /* ── where each phone stands ── */
    const wrap = (d) => ((d % N) + N + N / 2) % N - N / 2;           // the shortest way round
    function place() {
        const W = phones[0].offsetWidth;
        const R = W * (innerWidth <= 760 ? 1.9 : 2.5);
        const dir = rtl() ? -1 : 1;
        phones.forEach((p, i) => {
            const d = wrap(i - now), a = Math.abs(d);
            const turn = dir * d * STEP;
            const lift = Math.max(0, 1 - a) * W * .28;              // the one in front comes forward
            p.style.transform = `translateZ(${(-R).toFixed(1)}px) rotateY(${turn.toFixed(2)}deg) translateZ(${(R + lift).toFixed(1)}px)`;
            p.style.opacity = Math.max(0, 1 - Math.max(0, a - 1.9) * 1.6).toFixed(3);
            p.style.setProperty('--dim', Math.min(.7, a * .38).toFixed(3));
            p.style.zIndex = 100 - Math.round(a * 10);
            p.style.visibility = a > 2.6 ? 'hidden' : 'visible';
        });
    }
    function loop() {
        raf = 0;
        if (!drag) now += (target - now) * (still ? 1 : .09);
        if (Math.abs(target - now) < .0008) now = target;
        place();
        if (now !== target || drag) raf = requestAnimationFrame(loop);
    }
    const move = () => { if (!raf) raf = requestAnimationFrame(loop); };

    /* ── the reel in front ── */
    function video(p) {
        if (p.video) return p.video;
        const v = document.createElement('video');
        v.playsInline = true; v.setAttribute('playsinline', ''); v.preload = 'auto'; v.tabIndex = -1;
        v.src = p.dataset.film;
        v.addEventListener('playing', () => p.classList.add('moving'));
        v.addEventListener('timeupdate', () => tick(p));
        v.addEventListener('ended', () => { if (phones[at] === p) go(at + 1); });
        p.querySelector('img').after(v);
        return (p.video = v);
    }
    function rest(p) {
        p.classList.remove('on', 'moving', 'heard');
        p.setAttribute('aria-pressed', 'false');
        p.querySelector('.rr-run').style.transform = '';
        if (!p.video) return;
        const v = p.video; p.video = null; v.pause();
        setTimeout(() => { v.removeAttribute('src'); v.load(); v.remove(); }, 500);
    }
    function show(i, loud) {
        i = ((i % N) + N) % N;
        const p = phones[i];
        phones.forEach((q, k) => { if (k !== i) rest(q); });
        at = i; heard = !!loud;
        dots.forEach((d, k) => d.classList.toggle('on', k === i));
        p.classList.add('on');
        p.classList.toggle('heard', heard);
        p.setAttribute('aria-pressed', heard);
        glow(p);
        if (still && !loud) return;
        const v = video(p), from = heard ? 0 : +p.dataset.from;
        v.muted = !heard;
        const put = () => { if (Math.abs(v.currentTime - from) > .2) v.currentTime = from; };
        if (v.readyState) put(); else v.addEventListener('loadedmetadata', put, { once: true });
        const playing = v.play();                                   // straight from the tap, or phones refuse the sound
        if (playing) playing.catch(() => {});
    }
    function tick(p) {
        if (phones[at] !== p || !p.video) return;
        const v = p.video, from = heard ? 0 : +p.dataset.from, length = heard ? v.duration : PART;
        p.querySelector('.rr-run').style.transform = `scaleX(${Math.min(1, Math.max(0, (v.currentTime - from) / length)) || 0})`;
        if (!heard && !hover && v.currentTime >= from + PART) go(at + 1);
    }
    /* turn the ring to i (the nearest way round), and play it */
    function go(i, loud) {
        const k = ((i % N) + N) % N;
        target = now + wrap(k - now);
        move();
        show(k, loud);
    }

    /* ── the room takes its colours: the picture drawn tiny, then blurred large ── */
    function glow(p) {
        clearInterval(glowTimer);
        const draw = () => {
            const src = p.video && p.video.readyState >= 2 ? p.video : p.querySelector('img');
            try { paint.drawImage(src, 0, 0, canvas.width, canvas.height); box.classList.add('lit'); } catch (e) {}
        };
        draw();
        if (!still) glowTimer = setInterval(() => { if (inside && !document.hidden) draw(); }, 180);
    }

    /* ── hearts rise while it plays ── */
    function heart() {
        clearTimeout(hearts);
        if (still) return;
        hearts = setTimeout(() => {
            const p = phones[at];
            if (inside && p && p.classList.contains('moving') && !document.hidden) {
                const h = document.createElement('i');
                h.className = 'rr-heart';
                h.innerHTML = heartSvg;
                h.style.setProperty('--dx', (Math.random() * 46 - 30).toFixed(0) + 'px');
                h.style.setProperty('--rot', (Math.random() * 50 - 25).toFixed(0) + 'deg');
                p.querySelector('.rr-like').append(h);
                setTimeout(() => h.remove(), 2300);
            }
            heart();
        }, 380 + Math.random() * 900);
    }

    /* ── choosing ── */
    let swiped = 0;
    phones.forEach((p, i) => p.addEventListener('click', () => {
        if (performance.now() - swiped < 400) return;
        if (i !== at) { go(i, false); return; }
        heard ? show(i, false) : show(i, true);                     // the one in front: sound on, from the start / off again
    }));
    box.querySelector('.rr-prev').addEventListener('click', () => go(at - 1));
    box.querySelector('.rr-next').addEventListener('click', () => go(at + 1));
    stage.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') hover = true; });
    stage.addEventListener('pointerleave', () => { hover = false; });

    /* swiping: the ring follows the finger */
    stage.addEventListener('pointerdown', (e) => {
        if (e.pointerType === 'mouse') return;
        drag = { x: e.clientX, y: e.clientY, from: now, moved: false, v: 0, lx: e.clientX, lt: performance.now(), id: e.pointerId };
    });
    addEventListener('pointermove', (e) => {
        if (!drag || e.pointerId !== drag.id) return;
        const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
        if (!drag.moved) {
            if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
            if (Math.abs(dy) > Math.abs(dx)) { drag = null; return; }      // up and down is the page's
            drag.moved = true; drag.x = e.clientX; drag.from = now;
        }
        const dir = rtl() ? -1 : 1, W = phones[0].offsetWidth;
        now = drag.from - dir * (e.clientX - drag.x) / (W * 1.1);
        const t = performance.now(); drag.v = (e.clientX - drag.lx) / Math.max(1, t - drag.lt); drag.lx = e.clientX; drag.lt = t;
        move();
    });
    const release = () => {
        if (!drag) return;
        const d = drag; drag = null;
        if (!d.moved) return;
        swiped = performance.now();
        const dir = rtl() ? -1 : 1, flick = -dir * d.v;
        const k = Math.round(now + (Math.abs(flick) > .3 ? Math.sign(flick) * .5 : 0));
        target = k; move();
        show(k, false);
    };
    addEventListener('pointerup', release);
    addEventListener('pointercancel', release);

    /* ── it plays only while seen ── */
    const counted = new Set();
    function count(el) {
        if (counted.has(el)) return; counted.add(el);
        const end = +el.dataset.count;
        if (still) { el.textContent = end; return; }
        const t0 = performance.now();
        (function f(t) { const k = Math.min(1, (t - t0) / 1600); el.textContent = Math.round(end * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(f); })(t0);
    }
    new IntersectionObserver(([e]) => {
        const now2 = e.intersectionRatio >= .35;
        if (now2) { box.classList.add('on'); box.querySelectorAll('[data-count]').forEach((el) => setTimeout(() => count(el), 500)); }
        if (now2 === inside) return;
        inside = now2;
        document.documentElement.classList.toggle('rr-in-view', inside);
        if (inside) { show(at < 0 ? 0 : at, false); heart(); }
        else { phones.forEach(rest); clearInterval(glowTimer); clearTimeout(hearts); heard = false; }
    }, { threshold: [0, .35] }).observe(box);
    document.addEventListener('visibilitychange', () => {
        const p = phones[at];
        if (!p || !p.video) return;
        if (document.hidden) p.video.pause(); else if (inside) p.video.play().catch(() => {});
    });
    addEventListener('resize', place);

    /* the arrows speak the page's language */
    function label() {
        const ar = document.documentElement.lang === 'ar';
        box.querySelector('.rr-prev').setAttribute('aria-label', ar ? 'الريل السابق' : 'Previous reel');
        box.querySelector('.rr-next').setAttribute('aria-label', ar ? 'الريل التالي' : 'Next reel');
    }
    document.querySelectorAll('.lang-toggle').forEach((b) => b.addEventListener('click', () => setTimeout(() => { label(); place(); }, 0)));
    label();
    place();
    dots[0].classList.add('on');
})();
