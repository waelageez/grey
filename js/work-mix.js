/* ════════════════════════════════════════════════════════════════
   Reels + Designs pages: every client's work from js/clients-data.js
   joins the hand-picked list on the page, mixed together.

   mixClientWork(list, kind)
     list : the page's own array (REELS or POSTS) — kept, never duplicated
     kind : 'reels' | 'designs'
   Each client's pieces are spread evenly through the whole grid, so the
   same brand rarely shows twice in a row and no client clumps at the end.

   Items come back as { id, platform } where platform is
   'instagram' | 'tiktok' | 'facebook' (facebook items also carry `href`).
   ════════════════════════════════════════════════════════════════ */
(function () {
    function keyOf(s) { return String(s || '').toLowerCase().replace(/^@/, '').trim(); }
    function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967296; }

    function fromClientItem(it) {
        if (it.ig) return { id: it.ig, platform: 'instagram' };
        if (it.tt) return { id: it.tt, platform: 'tiktok' };
        if (it.fb) { const m = it.fb.match(/(\d{6,})/); return { id: m ? m[1] : it.fb, platform: 'facebook', href: it.fb }; }
        return null;
    }

    window.mixClientWork = function (list, kind) {
        const buckets = new Map(), seen = new Set(), hidden = new Set([...(window.HIDDEN_WORK || []), ...(window.CLIENT_PAGE_ONLY || [])]);
        const add = (bucket, item) => {
            if (!item || hidden.has(item.id)) return;   // see HIDDEN_WORK / CLIENT_PAGE_ONLY
            const k = (item.platform || 'instagram') + ':' + item.id;
            if (seen.has(k)) return;
            seen.add(k);
            if (!buckets.has(bucket)) buckets.set(bucket, []);
            buckets.get(bucket).push(item);
        };
        const byHandle = new Map();
        (window.CLIENTS || []).forEach((c) => { if (c.handle) byHandle.set(keyOf(c.handle), c.id); });
        // the page's own picks first, filed under their client so they spread too
        list.forEach((p) => add(byHandle.get(keyOf(p.handle)) || keyOf(p.handle || p.client) || 'page', p));
        (window.CLIENTS || []).forEach((c) => (c[kind] || []).forEach((it) => add(c.id, fromClientItem(it))));

        const out = [];
        buckets.forEach((items, bucket) => {
            const n = items.length, offset = hash(bucket) / n;
            items.forEach((item, i) => out.push({ item, pos: i / n + offset }));
        });
        out.sort((a, b) => a.pos - b.pos);
        return out.map((o) => o.item);
    };

    /* TikTok + Facebook frames (Instagram keeps each page's own embed) */
    window.extEmbedMarkup = function (item) {
        if (item.platform === 'tiktok') {
            const q = 'controls=1&progress_bar=1&play_button=1&volume_control=1&fullscreen_button=1&timestamp=0&loop=0&autoplay=0&music_info=0&description=0&rel=0&native_context_menu=0&closed_caption=0';
            return `<div class="reel-skeleton"></div><iframe class="ext" src="https://www.tiktok.com/player/v1/${encodeURIComponent(item.id)}?${q}" allow="encrypted-media; autoplay; fullscreen; picture-in-picture" allowfullscreen loading="lazy" title="TikTok"></iframe>`;
        }
        if (item.platform === 'facebook') {
            const src = `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(item.href)}&show_text=false&width=340`;
            return `<div class="reel-skeleton"></div><iframe class="ext" src="${src}" allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share" allowfullscreen loading="lazy" title="Facebook"></iframe>`;
        }
        return null;
    };

    /* Instagram puts a 54px header above every post and a fixed-height footer below it
       (24px shorter when likes are hidden), and reports the total height once it loads.
       That gives the post's true shape, so a page can frame square, 3:4 and horizontal
       posts exactly instead of letting Instagram's white panel show.
         onShape(card, ratio) : ratio = width / height */
    const HEADER = 54, AROUND = [208, 184], COMMON = [9 / 16, 3 / 4, 4 / 5, 1, 16 / 9, 1.91];
    window.INSTAGRAM_HEADER = HEADER;
    window.fitInstagram = function (onShape) {
        // embed.js writes the reported height onto the iframe. Read it once per post: the
        // shape never changes, and later reports can refer to an older width.
        const read = (frame) => {
            const h = +frame.getAttribute('height'), w = frame.offsetWidth, card = frame.closest('.reel-card');
            if (!card || frame.dataset.shaped || !w || !(h > 260)) return;   // 260: not laid out yet
            const off = (r) => Math.min(...COMMON.map((c) => Math.abs(r / c - 1)));
            // Likes shown is the norm; take the other only when that shape makes no sense.
            // (On narrow cards 4:5 with likes and 3:4 without are the same height.)
            const [usual, noLikes] = AROUND.map((a) => w / (h - a - 1));
            const ratio = off(usual) < 0.02 || off(usual) <= off(noLikes) ? usual : noLikes;
            if (!(ratio > 0.5 && ratio < 2.2)) return;
            frame.dataset.shaped = '1';
            onShape(card, ratio);
        };
        new MutationObserver((list) => list.forEach((m) => {
            if (m.target.matches('iframe.instagram-media')) read(m.target);
        })).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['height'] });
    };
    /* Hundreds of posts on one page: show some, more on request, and let go of those far off screen
       (each one is a page of its own inside this page, and a phone runs out of memory).
         onRelease(card) : the page gets the card ready to load again */
    window.pageWork = function (grid, onRelease) {
        const STEP = 24, waiting = [...grid.children].slice(STEP);
        waiting.forEach((card) => card.remove());
        if (waiting.length) {
            const row = document.createElement('p');
            row.className = 'work-more';
            row.innerHTML = '<button type="button" class="cta-btn" data-i18n="show_more">Show more</button>';
            grid.after(row);
            row.firstChild.addEventListener('click', () => {
                grid.append(...waiting.splice(0, STEP));
                if (!waiting.length) row.remove();
                dispatchEvent(new Event('resize'));                  // the page looks at its cards again
            });
        }
        let timer = 0;
        addEventListener('scroll', () => {
            if (timer) return;
            timer = setTimeout(() => {
                timer = 0;
                const far = innerHeight * 2.5;
                for (const card of grid.children) {
                    const clip = card.querySelector('.reel-clip');
                    if (!clip || !clip.dataset.loaded) continue;
                    const box = card.getBoundingClientRect();
                    if (box.bottom > -far && box.top < innerHeight + far) continue;
                    clip.innerHTML = '<div class="reel-skeleton"></div>';
                    clip.classList.remove('loaded');
                    delete clip.dataset.loaded;
                    if (onRelease) onRelease(card);
                }
            }, 400);
        }, { passive: true });
    };
    /* A horizontal video in a tall reel card: show all of it, centred on black */
    window.fitWideReel = function (card, ratio) {
        const clip = card.querySelector('.reel-clip'), wide = ratio > 1.05;
        clip.classList.toggle('is-wide', wide);
        if (wide) clip.style.setProperty('--wide-h', (56.25 / ratio).toFixed(2) + '%');   // of a 9:16 card
    };
})();
