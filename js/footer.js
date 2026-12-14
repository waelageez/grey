/* Footer: the light on the Grey name (css/footer.css). It follows the mouse; with no mouse it wanders by itself. */
(function () {
    const foot = document.querySelector('.gf'), mark = foot && foot.querySelector('.gf-mark i');
    if (!mark || !('IntersectionObserver' in window)) return;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let aim = null, x = .78, y = .4, frame = 0, seen = false;

    function light(t) {
        frame = requestAnimationFrame(light);
        const s = t / 1000, to = aim || [.5 - .44 * Math.cos(s * .5), .5 + .3 * Math.sin(s * .83)];
        x += (to[0] - x) * .07;
        y += (to[1] - y) * .07;
        mark.style.setProperty('--x', (x * 100).toFixed(2) + '%');
        mark.style.setProperty('--y', (y * 100).toFixed(2) + '%');
    }
    foot.addEventListener('pointermove', (e) => {
        if (e.pointerType !== 'mouse') return;
        const r = mark.getBoundingClientRect();
        aim = [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height];
    });
    foot.addEventListener('pointerleave', () => { aim = null; });
    new IntersectionObserver(([e]) => document.documentElement.classList.toggle('foot-in-view', e.isIntersecting), { rootMargin: '0px 0px -90px' }).observe(foot);
    new IntersectionObserver(([e]) => {
        if (e.isIntersecting === seen) return;
        seen = e.isIntersecting;
        cancelAnimationFrame(frame);
        if (seen && !still) frame = requestAnimationFrame(light);
    }).observe(mark.parentNode);
})();
