/* Reels on the home page (css/strip.css). Each film waits as a grey still. On wide screens a short silent
   part of each plays in turn; on upright screens the one in the middle plays. A tap plays it from the start
   with sound. Only the film being shown is ever loaded. data-from: the second where its short part begins. */
(function () {
    const row = document.querySelector('.strip-row');
    if (!row || !('IntersectionObserver' in window)) return;
    const films = [...row.querySelectorAll('.strip-film')];
    const swipe = matchMedia('(max-width: 900px)');
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const PART = 7;                                                  // seconds of each in the silent round
    let at = -1, heard = false, inside = false, hover = false, turn = 0;

    function video(film) {
        if (film.video) return film.video;
        const v = document.createElement('video');
        v.playsInline = true;
        v.setAttribute('playsinline', '');
        v.preload = 'auto';
        v.tabIndex = -1;
        v.src = film.dataset.film;
        v.addEventListener('playing', () => film.classList.add('moving'));
        v.addEventListener('timeupdate', () => tick(film));
        v.addEventListener('ended', () => next(film));
        film.querySelector('img').after(v);
        return (film.video = v);
    }
    function rest(film) {
        film.classList.remove('on', 'moving', 'heard', 'cover', 'playing-insta');
        const player = film.querySelector('iframe');
        if (player) player.remove();
        film.setAttribute('aria-pressed', 'false');
        film.querySelector('.strip-run').style.transform = '';
        if (!film.video) return;
        const v = film.video;
        film.video = null;
        v.pause();
        setTimeout(() => { v.removeAttribute('src'); v.load(); v.remove(); }, 500);   // after it has faded; frees the memory
    }
    function show(i, loud) {
        const film = films[i];
        films.forEach((f, k) => { if (k !== i) rest(f); });
        at = i;
        heard = !!loud;
        film.classList.add('on');
        film.classList.toggle('heard', heard);
        film.setAttribute('aria-pressed', heard);
        cancelAnimationFrame(turn);
        if (film.dataset.insta) return cover(film, heard);
        if (still && !loud) return;
        const v = video(film), from = heard ? 0 : +film.dataset.from;
        v.muted = !heard;
        const place = () => { if (Math.abs(v.currentTime - from) > .2) v.currentTime = from; };
        if (v.readyState) place(); else v.addEventListener('loadedmetadata', place, { once: true });
        const going = v.play();                                      // straight from the tap, or phones refuse the sound
        if (going) going.catch(() => {});
    }
    /* a reel we have no file of: its cover for one turn; after a tap, Instagram's player */
    function cover(film, tapped) {
        if (tapped) {
            if (!('plays' in film.dataset)) {
                heard = false;
                film.classList.remove('heard');
                film.setAttribute('aria-pressed', 'false');
                window.open(`https://www.instagram.com/reel/${film.dataset.insta}/`, '_blank', 'noopener');
            } else {
                const player = document.createElement('iframe');
                player.src = `https://www.instagram.com/reel/${film.dataset.insta}/embed/`;
                player.allow = 'autoplay; encrypted-media; picture-in-picture';
                player.title = 'Instagram';
                player.scrolling = 'no';
                film.classList.add('playing-insta');
                film.append(player);
                return;
            }
        }
        film.classList.add('cover');
        if (still) return;
        const run = film.querySelector('.strip-run');
        let from = 0;
        turn = requestAnimationFrame(function step(now) {
            if (films[at] !== film || heard) return;
            from = from || now;
            const u = (now - from) / 1000 / 5;                       // five seconds each
            run.style.transform = `scaleX(${Math.min(1, u)})`;
            if (u < 1) turn = requestAnimationFrame(step);
            else if (!swipe.matches && !hover) next(film);
        });
    }
    function next(film) {
        if (films[at] !== film) return;
        if (swipe.matches || hover) show(at, false); else show((at + 1) % films.length, false);
    }
    function tick(film) {
        if (films[at] !== film || !film.video) return;
        const v = film.video, from = heard ? 0 : +film.dataset.from, length = heard ? v.duration : PART;
        film.querySelector('.strip-run').style.transform = `scaleX(${Math.min(1, Math.max(0, (v.currentTime - from) / length)) || 0})`;
        if (!heard && v.currentTime >= from + PART) next(film);
    }

    films.forEach((film, i) => {
        film.addEventListener('click', () => {
            if (at === i && heard) { if (!film.dataset.insta) show(i, false); }   // a second tap: silent again
            else {
                show(i, true);
                if (swipe.matches) film.parentNode.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
            }
        });
        film.addEventListener('pointerenter', (e) => {
            if (e.pointerType !== 'mouse') return;
            hover = true;
            if (!heard && inside && at !== i) show(i, false);
        });
        film.addEventListener('pointerleave', () => {
            hover = false;
            if (at === i && film.classList.contains('cover') && inside && !swipe.matches) show(i, false);   // its turn runs again, then the next
        });
    });

    /* upright screens: the film in the middle */
    let timer = 0;
    row.addEventListener('scroll', () => {
        clearTimeout(timer);
        timer = setTimeout(() => { if (inside && swipe.matches) middle(); }, 120);
    }, { passive: true });
    function middle() {
        const centre = row.getBoundingClientRect().left + row.clientWidth / 2;
        const off = films.map((f) => { const b = f.getBoundingClientRect(); return Math.abs(b.left + b.width / 2 - centre); });
        const i = off.indexOf(Math.min(...off));
        if (i !== at) show(i, false);
    }

    const stop = () => { films.forEach(rest); at = -1; heard = false; };
    new IntersectionObserver(([e]) => {
        const now = e.intersectionRatio >= .4;
        if (now === inside) return;
        inside = now;
        document.documentElement.classList.toggle('strip-in-view', inside);
        if (!inside) stop(); else if (swipe.matches) middle(); else show(0, false);
    }, { threshold: [0, .4] }).observe(row);
    document.addEventListener('visibilitychange', () => { if (document.hidden && films[at] && films[at].video) films[at].video.pause(); else if (inside && films[at] && films[at].video) films[at].video.play().catch(() => {}); });
    swipe.addEventListener('change', () => { if (inside) { stop(); swipe.matches ? middle() : show(0, false); } });
})();
