/* Our Work (css/films.css): the lights of each screen, and one film at a time. The player (Google Drive or
   YouTube, in data-player) is loaded only when its film is started, and leaves when the visitor has gone on. */
(function () {
    const films = [...document.querySelectorAll('.film')];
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
            film.classList.add('playing', 'lit');
            player.focus();
            document.getElementById('main-nav').classList.add('away');   // nothing over the picture; it returns on scrolling up
        });
    });
    if (!('IntersectionObserver' in window)) { films.forEach((f) => f.classList.add('lit')); return; }
    const lights = new IntersectionObserver((list) => list.forEach((e) => {
        if (e.intersectionRatio >= .45) e.target.classList.add('lit');
        if (!e.isIntersecting && !document.fullscreenElement) stop(e.target);
    }), { threshold: [0, .45] });
    films.forEach((film) => lights.observe(film));
})();
