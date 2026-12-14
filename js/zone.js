/* About section: opens the grey between black and white as the visitor scrolls (css/zone.css).
   Without this script, or with reduced motion, the section shows everything in normal flow. */
(function () {
    const zone = document.getElementById('about');
    if (!zone || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const track = zone.querySelector('.zone-track');
    const pin = zone.querySelector('.zone-pin');
    const team = zone.querySelector('.zone-team'), frame = zone.querySelector('.zone-team-pin');
    zone.classList.add('zone-live');

    const ramp = (x, a, b) => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
    let queued = false;

    function update() {
        queued = false;
        meet();
        const room = track.offsetHeight - pin.offsetHeight;
        const done = -track.getBoundingClientRect().top / room;      // 0 when pinned, 1 when released
        if (done < -1 || done > 2) return;
        zone.style.setProperty('--p', ramp(done, .12, .72).toFixed(4));   // a moment of plain black and white first
        zone.style.setProperty('--q', ramp(done, .4, .66).toFixed(4));
    }
    /* the team photo: the view starts moving as it arrives, the colour opens once it fills the screen */
    function meet() {
        const tall = frame.offsetHeight, room = team.offsetHeight - tall;
        const done = -team.getBoundingClientRect().top / room;
        document.documentElement.classList.toggle('team-in-view', done > -.25 && done < 1.25);
        if (done < -2 || done > 3) return;
        const sideways = matchMedia('(max-aspect-ratio: 3/2)').matches;
        team.style.setProperty('--t', (sideways ? ramp(done, -.15, .97) : ramp(done, -.5, .85)).toFixed(4));
        team.style.setProperty('--o', ramp(done, .06, sideways ? .6 : .74).toFixed(4));
    }
    function queue() { if (!queued) { queued = true; requestAnimationFrame(update); } }

    addEventListener('scroll', queue, { passive: true });
    addEventListener('resize', queue);
    update();
})();
