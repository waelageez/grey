// ═══════════════════════════════════════════
//  Grey Agency — Cinematic Tunnel Hero
//
//  One flight, about 13 seconds on every device:
//    a ring of light draws itself → the tunnel switches on → the services → the last ring holds
//    the slogan → it tilts into a line of light → the logo opens out of that line
//  In the tunnel each service fills one ring, like a round window. The camera moves into the
//  picture, it opens from the centre, and the next ring is already behind it.
//  Everything is driven by the clock, never by the frame rate.
//  intro.js decides whether it plays and owns the logo reveal and the skip.
// ═══════════════════════════════════════════

(function () {
    const intro = window.GreyIntro;
    if (!intro || intro.reduced) return;               // reduced motion: still logo, no 3D
    if (typeof THREE === 'undefined') { intro.reveal('quick'); return; }

    // The hero's own size, not the window's: on phones it stays the same when the browser bars move.
    const hero = document.getElementById('home');
    const W = () => hero.clientWidth || innerWidth, H = () => hero.clientHeight || innerHeight;

    // ── 1. TIMELINE (seconds) ────────────────────────────────────────────────
    const services = [...document.querySelectorAll('#service-names [data-service]')];
    const FIRST = 1.95;      // the first picture is in place
    const HOLD  = .95;       // moving slowly into a picture
    const PASS  = .7;        // through it and up to the next one
    const STEP  = HOLD + PASS;
    const LAST_OPEN = FIRST + services.length * STEP - PASS;    // the last picture opens
    const RING_IN   = LAST_OPEN + .95;                 // the last ring has come forward and stopped
    const SLOGAN_AT = RING_IN - .25;
    const TILT_AT   = SLOGAN_AT + 1.4;                 // the ring starts tilting
    const LOGO_AT   = TILT_AT + .5;                    // it is a line of light: the logo opens

    const R = 7, SEG = 8;                              // tunnel: ring radius, distance between rings
    const FOV = 65;
    const upright = W() < H();
    const GAP = upright ? 7 * SEG : 5 * SEG;           // rings between pictures; upright phones see deeper
    const RUN_UP = 9;                                  // rings before the first picture
    const ringZ = i => -RUN_UP * SEG - i * GAP;        // the ring each picture fills
    const LAST_RING = ringZ(services.length - 1);

    // How far away a ring must be to cover `share` of the screen's shorter side. This is what fits
    // the pictures to every screen: full width on an upright phone, full height on a desktop.
    const distanceFor = share =>
        R / (Math.tan(FOV * Math.PI / 360) * share * Math.min(1, W() / H()));
    const FAR  = distanceFor(upright ? .84 : .66);     // where the slow move into a picture starts
    const NEAR = distanceFor(upright ? 1.08 : .88);    // and ends, just before it opens

    // When each ring of the tunnel switches on.
    const SWITCH = i => i === 0 ? 0 : .1 + i * .062;

    // Camera path: [second, position, speed]. The stretches between are joined smoothly.
    const CREEP = -(FAR - NEAR) / HOLD;
    const START = distanceFor(upright ? .76 : .6);     // the first ring of light, as seen at the start
    const PATH = [[0, START, -1], [.6, START - 4, -18]];
    services.forEach((_, i) => {
        const t = FIRST + i * STEP;
        PATH.push([t, ringZ(i) + FAR, CREEP], [t + HOLD, ringZ(i) + NEAR, CREEP]);
    });
    // Out of the tunnel, then easing down to a slow cruise among the stars.
    const CRUISE = 45, COAST = 1.2;
    PATH.push([LAST_OPEN + .4, LAST_RING - 30, -150], [RING_IN + .2, LAST_RING - 105, -60],
        [LOGO_AT, LAST_RING - 105 - 52 * (LOGO_AT - RING_IN - .2), -CRUISE]);
    const [END_T, END_Z, END_V] = PATH[PATH.length - 1];

    function cameraZ(t) {
        if (t >= END_T) {
            const k = Math.min(t - END_T, COAST);
            return END_Z + END_V * k + (-CRUISE - END_V) * k * k / (2 * COAST) - CRUISE * Math.max(0, t - END_T - COAST);
        }
        let i = 0;
        while (t >= PATH[i + 1][0]) i++;
        const [t0, z0, v0] = PATH[i], [t1, z1, v1] = PATH[i + 1];
        const h = t1 - t0, u = (t - t0) / h, u2 = u * u, u3 = u2 * u;
        return (2 * u3 - 3 * u2 + 1) * z0 + (u3 - 2 * u2 + u) * h * v0 + (3 * u2 - 2 * u3) * z1 + (u3 - u2) * h * v1;
    }

    // ── 2. SCENE SETUP ───────────────────────────────────────────────────────
    const canvas = document.getElementById('hero-3d-canvas');
    const small = Math.min(innerWidth, innerHeight) < 600;

    let renderer;
    try {
        renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    } catch (e) {
        console.warn('3D intro unavailable:', e);
        intro.reveal('quick');
        return;
    }
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, small ? 1.75 : 1.5));
    renderer.setSize(W(), H());

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#000000');
    scene.fog = new THREE.Fog('#000000', 40, 180);
    const camera = new THREE.PerspectiveCamera(FOV, W() / H(), 0.1, 4000);

    // Four samples per pixel, so the thin rings have smooth edges.
    const smooth = renderer.capabilities.isWebGL2 && THREE.WebGLMultisampleRenderTarget
        ? new THREE.WebGLMultisampleRenderTarget(4, 4, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGBAFormat })
        : undefined;
    const composer = new THREE.EffectComposer(renderer, smooth);
    composer.setPixelRatio(renderer.getPixelRatio());
    composer.addPass(new THREE.RenderPass(scene, camera));
    const bloom = new THREE.UnrealBloomPass(new THREE.Vector2(W(), H()), 1.1, 0.5, 0.35);
    composer.addPass(bloom);
    // The glow is blurred anyway, so it is worked out at half size: much lighter, same look.
    function resize() {
        camera.aspect = W() / H();
        camera.updateProjectionMatrix();
        renderer.setSize(W(), H());
        composer.setSize(W(), H());
        const k = renderer.getPixelRatio() / 2;
        bloom.setSize(Math.round(W() * k), Math.round(H() * k));
    }
    resize();

    const glowMat = (color, opacity) => new THREE.MeshBasicMaterial({
        color, opacity, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false
    });

    // Soft round dot, so stars and dust are points of light rather than squares.
    const dot = (() => {
        const c = document.createElement('canvas');
        c.width = c.height = 64;
        const g = c.getContext('2d');
        const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
        r.addColorStop(0, '#fff'); r.addColorStop(.35, 'rgba(255,255,255,.85)'); r.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = r; g.fillRect(0, 0, 64, 64);
        return new THREE.CanvasTexture(c);
    })();
    const dotMat = opts => new THREE.PointsMaterial(Object.assign({
        map: dot, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false
    }, opts));

    // ── 3. STARFIELD (stays behind the logo) ─────────────────────────────────
    const LOOP = 1400;   // the field repeats every LOOP units, so the cruise never ends
    function stars(count, spread, size, color) {
        const n = small ? count / 2 : count;
        const pos = new Float32Array(n * 3);
        for (let i = 0; i < n * 3; i += 3) {
            do {                                       // keep clear of the flight path: no giant dots
                pos[i]     = (Math.random() - .5) * spread;
                pos[i + 1] = (Math.random() - .5) * spread;
            } while (Math.hypot(pos[i], pos[i + 1]) < 130);
            pos[i + 2] = -Math.random() * LOOP;
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        const mat = dotMat({ size, color, opacity: .9, fog: false });
        for (let k = 0; k < 3; k++) {
            const p = new THREE.Points(geo, mat);
            p.position.z = -k * LOOP;
            scene.add(p);
        }
    }
    stars(3000, 3000, 3.0, 0xaabbff);
    stars(400,  2000, 4.6, 0xffffff);
    stars(200,  2500, 3.8, 0xffaa66);

    // ── 4. THE FLIGHT (removed once the logo is up) ──────────────────────────
    const flight = new THREE.Group();
    const windows = [];      // the round pictures, drawn over the glow so they stay sharp
    const windowScene = new THREE.Scene();
    let loaded = 0, toLoad = services.length + 1;      // the pictures, and the names
    let lights = null;                                 // switches the tunnel on, ring by ring

    function buildFlight() {
        const RINGS = Math.round(-LAST_RING / SEG) + 6;   // the tunnel ends soon after the last picture
        const LEN = RINGS * SEG;
        const m4 = new THREE.Matrix4();

        // Rings and rails, instanced: a few draw calls instead of several hundred.
        const glowColors = [0x22ccff, 0x3399ff, 0x5566ff, 0x7744ee, 0x5566ff];
        const perColor = Math.ceil((RINGS + 1) / glowColors.length);
        const cores = new THREE.InstancedMesh(new THREE.TorusGeometry(R, .07, 6, 72),
            glowMat(0xcfd8ff, 1), RINGS + 1);
        const glowGeo = new THREE.TorusGeometry(R, .4, 6, 72);
        const glows = glowColors.map(c => new THREE.InstancedMesh(glowGeo, glowMat(c, .3), perColor));
        const railGeo = new THREE.CylinderGeometry(.03, .03, SEG, 4);
        railGeo.rotateX(Math.PI / 2);
        const rails = new THREE.InstancedMesh(railGeo, glowMat(0x1133aa, 0), RINGS * 4);
        for (let i = 0; i <= RINGS; i++) {
            m4.makeTranslation(0, 0, -i * SEG);
            cores.setMatrixAt(i, m4);
            glows[i % glowColors.length].setMatrixAt(Math.floor(i / glowColors.length), m4);
            if (i === RINGS) break;
            for (let k = 0; k < 4; k++) {
                const a = k * Math.PI / 2 + Math.PI / 4;
                rails.setMatrixAt(i * 4 + k, m4.makeTranslation(Math.cos(a) * R, Math.sin(a) * R, -(i + .5) * SEG));
            }
        }
        [cores, rails, ...glows].forEach(m => { m.frustumCulled = false; flight.add(m); });

        // The opening: one ring of light draws itself from the top, both ways, as the files arrive.
        const strokes = [[.07, 0xcfd8ff, 1], [.4, 0x22ccff, .3]].map(([thick, color, strength]) => {
            const m = new THREE.Mesh(new THREE.TorusGeometry(R, thick, 8, 160), new THREE.ShaderMaterial({
                uniforms: { drawn: { value: 0 }, color: { value: new THREE.Color(color) }, strength: { value: strength } },
                vertexShader: `varying float a;
                    void main(){ a=abs(fract(uv.x-.25+.5)-.5)*2.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
                fragmentShader: `uniform float drawn, strength; uniform vec3 color; varying float a;
                    void main(){
                        float on=1.-smoothstep(drawn-.02, drawn+.001, a);
                        float head=smoothstep(drawn-.16, drawn, a)*on*(1.-step(.999,drawn));     // brighter at the tips
                        gl_FragColor=vec4(color*(1.+head*1.6), on*strength); }`,
                transparent: true, blending: THREE.AdditiveBlending, depthWrite: false
            }));
            flight.add(m);
            return m;
        });

        // Then the light runs away down the tunnel: each ring flashes on and settles.
        const tone = new THREE.Color();
        lights = (t, drawn) => {
            strokes.forEach(m => { m.visible = t <= 0; m.material.uniforms.drawn.value = drawn * 1.02; });
            if (t > SWITCH(RINGS) + 1.2) return;
            for (let i = 0; i <= RINGS; i++) {
                const k = t - SWITCH(i);
                const on = t <= 0 || k < 0 ? 0 : 1 + 2.2 * Math.exp(-k * 6);
                tone.setRGB(on, on, on);
                cores.setColorAt(i, tone);
                glows[i % glowColors.length].setColorAt(Math.floor(i / glowColors.length), tone);
            }
            [cores, ...glows].forEach(m => { m.instanceColor.needsUpdate = true; });
            rails.material.opacity = .25 * ramp(t, .4, 1.2);
            dust.material.opacity = .6 * ramp(t, .3, 1.3);
        };

        // The pictures: one per service, each filling its ring.
        const disc = new THREE.CircleGeometry(R, 96);
        const texLoader = new THREE.TextureLoader();
        const loads = services.map((el, i) => new Promise(done => {
            texLoader.load(`assets/images/intro/${el.dataset.service}.webp`, tex => {
                tex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
                const mesh = new THREE.Mesh(disc, new THREE.ShaderMaterial({
                    uniforms: { map: { value: tex }, flash: { value: 0 }, open: { value: 0 }, dim: { value: 0 }, show: { value: 0 }, zoom: { value: 1 } },
                    vertexShader: `varying vec2 p;
                        void main(){ p=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
                    fragmentShader: `uniform sampler2D map; uniform float open, show, zoom, dim, flash; varying vec2 p;
                        void main(){
                            float r=length(p);
                            vec3 c=texture2D(map, p/zoom*.5+.5).rgb;
                            c*=1.-.7*dim*smoothstep(.38,.7,r)*smoothstep(.3,-.4,p.y);       // calmer behind the name
                            float rim=1.-smoothstep(.80,1.,r);                                  // melts into the ring
                            float hole=smoothstep(open*1.5-.42, open*1.5, r+.0001);              // opens from the centre
                            float edge=hole*(1.-hole)*4.*step(.001,open);
                            c=mix(c, vec3(.62,.78,1.), edge*.55+(1.-rim)*.35);
                            c+=vec3(.55,.68,1.)*flash;                                          // the light arriving
                            gl_FragColor=vec4(c, rim*hole*show*.93); }`,
                    transparent: true, depthWrite: false, depthTest: false
                }));
                mesh.position.z = ringZ(i);
                mesh.renderOrder = services.length - i; // nearer pictures over farther ones
                windowScene.add(mesh);
                windows[i] = mesh;
                renderer.initTexture(tex);
                done();
            }, undefined, done);
        }));
        loads.concat([buildNames()]).forEach(p => p.then(() => { loaded++; }));

        // Dust in the tunnel.
        const n = small ? 260 : 600;
        const pos = new Float32Array(n * 3);
        for (let i = 0; i < n; i++) {
            const a = Math.random() * Math.PI * 2, r = 2.5 + Math.random() * (R - 3);
            pos[i * 3] = Math.cos(a) * r; pos[i * 3 + 1] = Math.sin(a) * r; pos[i * 3 + 2] = -Math.random() * LEN;
        }
        const dustGeo = new THREE.BufferGeometry();
        dustGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        const dust = new THREE.Points(dustGeo, dotMat({ size: .35, color: 0x88a4ff, opacity: 0 }));
        flight.add(dust);

        buildLastRing();
        scene.add(flight);
    }

    // ── 4b. THE LAST RING: frames the slogan, then becomes the line the logo opens from ──
    const END_SHARE = upright ? .82 : .62;             // its width, as a share of the shorter side
    const END_DIST = distanceFor(END_SHARE);
    let lastRing = null, aim = null;

    function buildLastRing() {
        lastRing = new THREE.Group();
        [[.07, 0xdfe8ff, 1], [.4, 0x22ccff, .3]].forEach(([thick, color, strength]) => {
            const m = new THREE.Mesh(new THREE.TorusGeometry(R, thick, 8, 160), glowMat(color, strength));
            m.material.fog = false;
            m.userData.strength = strength;
            lastRing.add(m);
        });
        lastRing.visible = false;
        flight.add(lastRing);
        document.getElementById('slogan').style.setProperty('--ring', END_SHARE * Math.min(W(), H()) + 'px');
    }

    function moveLastRing(t, z) {
        lastRing.visible = t > LAST_OPEN - .15 && t < LOGO_AT + .6;
        if (!lastRing.visible) return;
        const come = ramp(t, LAST_OPEN - .15, RING_IN);
        const tilt = ramp(t, TILT_AT, LOGO_AT);
        const gone = Math.min(1, Math.max(0, (t - LOGO_AT) / .55));
        if (tilt > 0 && !aim) {                        // where the logo is, and how wide, in the ring's own units
            const logo = document.getElementById('hero-logo').getBoundingClientRect(), box = canvas.getBoundingClientRect();
            const unit = 2 * END_DIST * Math.tan(FOV * Math.PI / 360) / H();
            aim = { y: (box.top + H() / 2 - logo.top - logo.height / 2) * unit, width: logo.width * .56 * unit / R };
        }
        const y = aim ? aim.y * tilt : 0, wide = aim ? 1 + (aim.width - 1) * tilt : 1;
        const far = NEAR + 7 * SEG;                    // it starts as the end of the tunnel
        const d = far * Math.pow(END_DIST / far, come);
        lastRing.position.set(0, y, z - d);
        // a quarter turn, corrected for its height, so it is seen exactly edge-on: a straight line
        lastRing.rotation.x = tilt * (Math.PI / 2 + Math.atan2(y, d));
        lastRing.scale.set(wide * (1 + .35 * gone), wide, 1 - .88 * tilt);   // and thin: a beam, not a tube
        const glow = ramp(t, LAST_OPEN - .15, LAST_OPEN + .25) * (1 - gone) * (1 - gone) * (1 + .5 * tilt * tilt);
        lastRing.children.forEach(m => { m.material.opacity = m.userData.strength * glow; });
    }

    function dropFlight() {
        if (!flight.parent) return;
        scene.remove(flight);
        [flight, windowScene].forEach(g => g.traverse(o => {
            if (o.geometry) o.geometry.dispose();
            if (o.material) {
                if (o.material.map && o.material.map !== dot) o.material.map.dispose();
                if (o.material.uniforms && o.material.uniforms.map) o.material.uniforms.map.value.dispose();
                o.material.dispose();
            }
        }));
    }

    // ── 5a. SERVICE NAMES: STILL, GLASS-LIKE, ALONG THE RING ─────────────────
    // The browser writes the words (so Arabic letters join correctly) onto a picture, which is bent
    // along the bottom of the ring. The names never move: they only fade in and out in place.
    const names = [];
    const NAME = { weight: 400, size: 1.6, radius: 5.4, opacity: .92 };

    function buildNames() {
        const arabic = document.documentElement.lang === 'ar';
        const font = `${NAME.weight} 180px "Somar Sans", Cairo`;
        return document.fonts.load(font, arabic ? 'جراي' : 'Grey').then(() => {
            services.forEach((el, i) => {
                const words = el.querySelector(arabic ? '.lang-ar' : '.lang-en').textContent.trim();
                const c = document.createElement('canvas'), g = c.getContext('2d');
                const style = () => {
                    g.font = font + ', sans-serif';
                    g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = arabic ? 'rtl' : 'ltr';
                    if ('letterSpacing' in g) g.letterSpacing = arabic ? '0px' : '5px';
                };
                style();
                c.width = Math.ceil(g.measureText(words).width) + 80; c.height = 290;
                style();
                g.fillStyle = '#fff';
                g.fillText(words, c.width / 2, c.height / 2);
                const texture = canvas => {
                    const x = new THREE.CanvasTexture(canvas);
                    x.generateMipmaps = false; x.minFilter = THREE.LinearFilter;
                    return x;
                };
                const tex = texture(c);
                const blurred = (colour, blur) => {                 // the same words, out of focus
                    const b = document.createElement('canvas'), q = b.getContext('2d');
                    b.width = c.width; b.height = c.height;
                    q.shadowColor = colour; q.shadowBlur = blur; q.shadowOffsetX = 5000;
                    q.drawImage(c, -5000, 0); q.drawImage(c, -5000, 0);
                    return texture(b);
                };

                const unit = Math.min(13.2 / c.width, NAME.size / 240);      // long names shrink to fit the arc
                const geo = new THREE.PlaneGeometry(c.width * unit, c.height * unit, 72, 3);
                const p = geo.attributes.position;
                for (let k = 0; k < p.count; k++) {
                    const a = p.getX(k) / NAME.radius, rr = NAME.radius - p.getY(k);
                    p.setXY(k, Math.sin(a) * rr, -Math.cos(a) * rr);
                }
                const grp = new THREE.Group();
                // a soft shadow for contrast, a glow, then the letters themselves
                [['shadow', blurred('#000', 34), 0x02030a], ['glow', blurred('#fff', 26), 0x9dbcff], ['letters', tex, 0xf6f8ff]]
                    .forEach(([kind, map, tint], k) => {
                        const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({
                            uniforms: { map: { value: map }, alpha: { value: 0 }, tint: { value: new THREE.Color(tint) } },
                            vertexShader: `varying vec2 u;
                                void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
                            fragmentShader: `uniform sampler2D map; uniform float alpha; uniform vec3 tint; varying vec2 u;
                                void main(){ gl_FragColor=vec4(tint, texture2D(map,u).a*alpha); }`,
                            transparent: true, depthTest: false, depthWrite: false,
                            blending: kind === 'glow' ? THREE.AdditiveBlending : THREE.NormalBlending
                        }));
                        m.userData.kind = kind;
                        m.renderOrder = 100 + k;
                        grp.add(m);
                    });
                grp.visible = false;
                windowScene.add(grp);
                names[i] = grp;
            });
        }).catch(err => console.warn('Service names unavailable:', err));
    }

    // The name keeps exactly the same place and size on screen while the tunnel moves around it.
    // It comes into focus out of a soft glow, and dissolves back into that glow as the picture opens.
    // Returns how visible each name is, so its picture can darken a little behind it.
    function fadeNames(t, z) {
        return names.map((g, i) => {
            const k = t - (FIRST + i * STEP);              // seconds since its picture was in place
            const glow = ramp(k, -.32, .02) * (1 - ramp(k, .84, 1.2));
            const sharp = ramp(k, -.18, .24) * (1 - ramp(k, .7, 1.06));
            g.visible = glow > .002 || sharp > .002;
            if (!g.visible) return 0;
            g.position.z = z - (FAR - .5) * .95;           // a fixed distance from the camera: perfectly still
            g.children.forEach(m => {
                m.material.uniforms.alpha.value = m.userData.kind === 'letters' ? sharp * NAME.opacity
                    : m.userData.kind === 'shadow' ? sharp * .6
                    : glow * (.6 - .38 * sharp);           // strongest while the letters are forming
            });
            return Math.max(sharp, glow * .6);
        });
    }

    // ── 5. THE ROUND PICTURES ────────────────────────────────────────────────
    function ramp(x, a, b) { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u); }

    function moveWindows(t, z) {
        const named = fadeNames(t, z);
        let before = 1;                                // how far the picture in front has opened
        services.forEach((el, i) => {
            const at = FIRST + i * STEP;
            const away = z - ringZ(i);                 // distance left to this ring
            const open = ramp(away, NEAR * 1.16, NEAR * .3);
            const w = windows[i];
            if (w) {
                w.visible = away > .2 && before > .01;
                w.material.uniforms.open.value = open;
                w.material.uniforms.dim.value = named[i] || 0;
                const lit = i ? 99 : t - SWITCH(RUN_UP);          // the first picture lights up with its ring
                w.material.uniforms.flash.value = lit > 0 ? 1.1 * Math.exp(-lit * 5) : 0;
                w.material.uniforms.show.value = ramp(before, 0, .35) * ramp(lit, 0, .3);   // others: hidden until the one in front opens
                w.material.uniforms.zoom.value = 1 + .12 * ramp(t, at - .2, at + HOLD + .2);
            }
            before = open;
        });
    }

    function drawWindows() {
        renderer.autoClear = false;
        renderer.render(windowScene, camera);
        renderer.autoClear = true;
    }

    // ── 6. SLOGAN ────────────────────────────────────────────────────────────
    function fireSlogan() {
        document.getElementById('slogan').classList.add('active');
    }

    // ── 6b. THE SILVER LOGO ──────────────────────────────────────────────────
    // Once the flat logo has opened, the letters become a solid piece of brushed silver in the same
    // place and size: extruded from the wordmark's own outline (assets/images/grey-name.svg), lit by
    // a studio of soft lights in the tunnel's colours. It floats, turns slowly and follows the pointer.
    // Drawn after the glow, so the metal stays crisp.
    const GREY_D = 'M175 0A175 175 0 0 1 308 53Q314 57 310 61L271 97Q266 100 262 96A128 128 0 0 0 187 67A112 106.5 0 0 0 187 280L348 280L322 237Q319 231 325 231L408 231Q412 231 415 236L481 343Q484 350 477 350L175 350A175 175 0 0 1 175 0ZM189 143L360 143Q364 143 366 147L396 202Q399 208 392 208L189 208Q185 208 185 204L185 147Q185 143 189 143ZM284 0L500 0C566 0 613 48 613 108C613 162 572 203 516 205L604 343Q608 350 600 350L520 350Q515 350 512 345L394 148Q391 142 397 142L500 142C525 142 539 128 539 106C539 84 522 70 495 70L345 70Q337 67 343 62L348 57C326 37 306 22 281 7Q277 1 284 0ZM575 0L886 0Q890 0 890 4L890 65Q890 70 885 70L634 70Q630 70 628 66C615 42 597 22 572 7Q568 1 575 0ZM645 141L1003 141Q1007 141 1010 145L1033 172Q1035 176 1032 180L1012 205Q1010 208 1006 208L597 208Q590 207 596 202C619 188 632 166 640 145Q642 141 645 141ZM603 280L893 280Q898 280 898 285L898 345Q898 350 893 350L645 350Q641 350 639 347L599 287Q596 281 603 280ZM912 0L988 0Q992 0 995 3L1094 117L1187 3Q1190 0 1194 0L1270 0Q1278 0 1273 7L1012 346Q1009 350 1004 350L930 350Q923 349 927 343L1056 176L909 8Q905 1 912 0Z';
    const GREY_W = 1275;

    // The outline, read from SVG path data (M L Q C A Z, absolute), as shapes with y pointing up.
    function outline(d) {
        const tok = d.match(/[MLQCAZ]|-?\d*\.?\d+/g), shapes = [];
        let i = 0, cmd = null, s = null, x = 0, y = 0, x0 = 0, y0 = 0;
        const n = () => +tok[i++];
        function arc(rx, ry, large, sweep, x2, y2) {           // endpoint arc → points (no rotation used here)
            const dx = (x - x2) / 2, dy = (y - y2) / 2;
            const l = dx * dx / (rx * rx) + dy * dy / (ry * ry);
            if (l > 1) { rx *= Math.sqrt(l); ry *= Math.sqrt(l); }
            let c = Math.sqrt(Math.max(0, (rx * rx * ry * ry - rx * rx * dy * dy - ry * ry * dx * dx) / (rx * rx * dy * dy + ry * ry * dx * dx)));
            if (large === sweep) c = -c;
            const cxp = c * rx * dy / ry, cyp = -c * ry * dx / rx, cx = cxp + (x + x2) / 2, cy = cyp + (y + y2) / 2;
            const a1 = Math.atan2((dy - cyp) / ry, (dx - cxp) / rx);
            let da = Math.atan2((-dy - cyp) / ry, (-dx - cxp) / rx) - a1;
            if (!sweep && da > 0) da -= 2 * Math.PI;
            if (sweep && da < 0) da += 2 * Math.PI;
            const steps = Math.max(8, Math.ceil(Math.abs(da) / (Math.PI / 48)));
            for (let k = 1; k <= steps; k++) { const a = a1 + da * k / steps; s.lineTo(cx + rx * Math.cos(a), -(cy + ry * Math.sin(a))); }
        }
        while (i < tok.length) {
            if (/[A-Z]/.test(tok[i])) cmd = tok[i++];
            if (cmd === 'M') { x = x0 = n(); y = y0 = n(); s = new THREE.Shape(); s.moveTo(x, -y); shapes.push(s); cmd = 'L'; }
            else if (cmd === 'L') { x = n(); y = n(); s.lineTo(x, -y); }
            else if (cmd === 'Q') { const a = n(), b = n(); x = n(); y = n(); s.quadraticCurveTo(a, -b, x, -y); }
            else if (cmd === 'C') { const a = n(), b = n(), c = n(), e = n(); x = n(); y = n(); s.bezierCurveTo(a, -b, c, -e, x, -y); }
            else if (cmd === 'A') { const rx = n(), ry = n(); n(); const large = n(), sweep = n(), x2 = n(), y2 = n(); arc(rx, ry, large, sweep, x2, y2); x = x2; y = y2; }
            else if (cmd === 'Z') { s.closePath(); x = x0; y = y0; cmd = null; }
            else i++;
        }
        return shapes;
    }

    // Fine horizontal lines, as left by a brush on metal: used for how rough the surface is, and as a faint relief.
    function brushed() {
        const c = document.createElement('canvas'); c.width = c.height = 512;
        const g = c.getContext('2d');
        g.fillStyle = '#b4b4b4'; g.fillRect(0, 0, 512, 512);
        for (let k = 0; k < 2600; k++) {
            const v = 120 + Math.random() * 120 | 0;
            g.fillStyle = `rgba(${v},${v},${v},${.05 + Math.random() * .16})`;
            g.fillRect(Math.random() * 512 - 256, Math.random() * 512, 200 + Math.random() * 600, Math.random() < .85 ? 1 : 2);
        }
        const tex = new THREE.CanvasTexture(c);
        tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(1 / 420, 1 / 160);
        tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
        return tex;
    }

    // The studio the metal reflects. Straight behind the viewer, a wall that is bright above and dark below,
    // with a sharp horizon between: the flat faces of the letters show it as a line of light that moves as
    // they sway, as polished silver does. Around it, long soft lights: white above, cool and warm at the sides,
    // and the tunnel's blue low down.
    function studio() {
        const room = new THREE.Scene();
        room.background = new THREE.Color(0x050507);
        const light = (w, h, color, power, x, y, z, map) => {
            const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h),
                new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), map, side: THREE.DoubleSide }));
            m.position.set(x, y, z); m.lookAt(0, 0, 0);
            room.add(m);
        };
        const c = document.createElement('canvas'); c.width = 8; c.height = 512;
        const g = c.getContext('2d'), sky = g.createLinearGradient(0, 0, 0, 512);
        [[0, '#eef1f5'], [.3, '#c3c9d2'], [.47, '#8c939e'], [.5, '#d7dce3'], [.515, '#2a2d34'], [.56, '#15171c'], [.8, '#0d0e11'], [1, '#3b414b']]
            .forEach(([at, col]) => sky.addColorStop(at, col));
        g.fillStyle = sky; g.fillRect(0, 0, 8, 512);
        const wall = new THREE.CanvasTexture(c);
        light(46, 26, '#ffffff', 1.05, 0, .6, 14, wall);  // the wall the front of the letters sees
        light(26, 2.4, '#ffffff', 5, 0, 9, 6);           // a long light above
        light(2.6, 16, '#eef2f8', 3, -12, 1, 5);         // cool, on one side
        light(2.2, 14, '#ffe6cc', 2.2, 12, -1, 5);       // warm, on the other
        light(26, 1.4, '#22ccff', 1.1, 0, -9, 5);        // the tunnel's blue, low
        light(4, 4, '#ffffff', 8, 6, 6, 9);              // a bright spot, for the glints
        const pm = new THREE.PMREMGenerator(renderer);
        const env = pm.fromScene(room, .01).texture;
        pm.dispose();
        room.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } });
        return env;
    }

    const silver = { tick: 0, on: false, group: null, mat: null, cam: null, scene: null, glint: null, born: 0, unit: 1, base: null, mx: 0, my: 0, rx: 0, ry: 0, spin: 0 };
    const logoImg = document.getElementById('hero-logo');

    function buildSilver() {
        const scene3 = new THREE.Scene();
        const cam = new THREE.PerspectiveCamera(38, W() / H(), 50, 20000);
        cam.position.set(0, 0, 2500);
        const geo = new THREE.ExtrudeGeometry(outline(GREY_D), {
            depth: 64, curveSegments: 20, bevelEnabled: true, bevelThickness: 11, bevelSize: 4.5, bevelOffset: -2.5, bevelSegments: 7
        });
        geo.center();
        const map = brushed();
        const mat = new THREE.MeshStandardMaterial({
            color: 0xf3f3f4, metalness: 1, roughness: .2, roughnessMap: map, bumpMap: map, bumpScale: .4,
            envMap: studio(), envMapIntensity: 1.35, transparent: true, opacity: 0
        });
        const mesh = new THREE.Mesh(geo, mat);
        const group = new THREE.Group();
        group.add(mesh);
        scene3.add(group);
        const glint = new THREE.PointLight(0xffffff, 1.4, 0, 2);   // a light that travels across the letters
        scene3.add(glint, new THREE.AmbientLight(0x8890a0, .15));

        const pass = new THREE.RenderPass(scene3, cam);
        pass.clear = false;
        pass.clearDepth = true;
        const copy = new THREE.ShaderPass(THREE.CopyShader);
        composer.addPass(pass);
        composer.addPass(copy);
        Object.assign(silver, { group, mat, cam, scene: scene3, glint, pass, copy, mesh });
        placeSilver();
        addEventListener('pointermove', e => {
            silver.mx = e.clientX / innerWidth - .5;
            silver.my = e.clientY / innerHeight - .5;
        }, { passive: true });
    }

    // Exactly where the flat logo is, and exactly its size.
    function placeSilver() {
        if (!silver.group) return;
        silver.cam.aspect = W() / H();
        silver.cam.updateProjectionMatrix();
        const r = logoImg.getBoundingClientRect(), c = canvas.getBoundingClientRect();
        const unit = 2 * silver.cam.position.z * Math.tan(silver.cam.fov * Math.PI / 360) / H();
        const s = r.width * unit / (GREY_W * 1.006);
        silver.unit = unit;
        silver.group.scale.setScalar(s);
        silver.base = new THREE.Vector3((r.left + r.width / 2 - c.left - W() / 2) * unit, -(r.top + r.height / 2 - c.top - H() / 2) * unit, 0);
        silver.group.position.copy(silver.base);
        silver.width = GREY_W * s;
    }

    function moveSilver(now) {
        if (!silver.group) return;
        const t = now / 1000, age = (now - silver.born) / 1000;
        // the flat logo hands over to the metal
        const k = Math.min(1, age / 1.1);
        silver.mat.opacity = k * k * (3 - 2 * k);
        if (k >= 1 && silver.mat.transparent) { silver.mat.transparent = false; silver.mat.needsUpdate = true; }
        // a slow sway, the pointer's pull, and now and then one full, unhurried turn
        const cycle = (age - 1.6) % 18, turn = age > 1.6 && cycle < 3.2 ? cycle / 3.2 : 0;
        const spin = turn ? Math.PI * 2 * (turn < .5 ? 4 * turn * turn * turn : 1 - Math.pow(-2 * turn + 2, 3) / 2) : 0;
        const sway = Math.min(1, Math.max(0, age - 1) / 2);
        silver.ry += ((Math.sin(t * .33) * .26 + silver.mx * .6) * sway - silver.ry) * .05;
        silver.rx += ((Math.sin(t * .21) * .06 + silver.my * .34) * sway - silver.rx) * .05;
        silver.group.rotation.set(silver.rx, silver.ry + spin, 0);
        silver.group.position.y = silver.base.y + Math.sin(t * .8) * silver.unit * 5 * sway;
        const w = silver.width;
        silver.glint.position.set(Math.cos(t * .45) * w * .9 + silver.base.x, Math.sin(t * .31) * w * .25 + silver.base.y, w * .55);
    }

    function startSilver(how) {
        if (silver.on || !intro.done) return;
        silver.on = true;
        setTimeout(() => {
            try { buildSilver(); } catch (e) { console.warn('Silver logo unavailable:', e); return; }
            silver.born = performance.now();
            logoImg.classList.add('metal');
        }, how === 'flight' ? 1250 : 500);
    }

    // ── 7. RENDER LOOP ───────────────────────────────────────────────────────
    const flying = intro.fly && !intro.done;
    if (flying) buildFlight();
    canvas.style.transitionDuration = flying ? '.35s' : '1.2s';

    const booted = performance.now();
    let last = booted, t0 = 0, drawn = 0, sloganFired = false;
    let cruiseZ = -320;      // camera position once cruising behind the logo
    let cruising = !flying;
    let raf = 0;

    function frame() {
        raf = requestAnimationFrame(frame);
        const now = performance.now();
        const dt = Math.min(.1, (now - last) / 1000);
        last = now;

        if (!cruising && intro.done) {                 // skipped, or the logo has taken over
            const t = t0 ? (now - t0) / 1000 : 0;
            if (!t0 || t < LOGO_AT || t > LOGO_AT + COAST) {
                cruising = true;
                if (t >= LOGO_AT) cruiseZ = cameraZ(t);
                dropFlight();
            }
        }

        if (cruising) {
            cruiseZ -= CRUISE * dt;
            if (cruiseZ <= -LOOP) cruiseZ += LOOP;
            const d = now * .00008;                    // gentle drift for parallax
            camera.position.set(Math.sin(d) * 1.2, Math.sin(d * .6) * .6, cruiseZ);
            camera.rotation.z *= .98;
        } else {
            // The ring draws itself while the pictures load, but never for long. Once it is whole, draw
            // everything once and wait for the graphics card, so nothing stutters after the clock starts.
            if (!t0) {
                intro.begin();                         // the ring is on screen: the loading limit no longer applies
                const late = now - booted > 2500;
                const goal = late ? 1 : .12 + .88 * loaded / toLoad;
                drawn = Math.min(goal, drawn + Math.min(1.7, Math.max(.25, (goal - drawn) * 5)) * dt);
                if (now - booted > 3300) drawn = 1;    // very slow device: go anyway
                if (drawn >= .999) {
                    camera.position.set(0, 0, cameraZ(0));
                    lights(.001, 1);
                    windows.forEach(w => { w.visible = true; });
                    names.forEach(g => { g.visible = true; });
                    composer.render();
                    drawWindows();
                    const gl = renderer.getContext();
                    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
                    t0 = performance.now();
                    intro.flying = true;
                }
            }
            const t = t0 ? Math.max(.001, (performance.now() - t0) / 1000) : 0;
            camera.position.set(0, 0, cameraZ(t));
            lights(t, drawn);
            moveWindows(t, camera.position.z);
            moveLastRing(t, camera.position.z);

            if (!sloganFired && t >= SLOGAN_AT && t < LOGO_AT) { sloganFired = true; fireSlogan(); }
            if (t >= LOGO_AT) intro.reveal('flight');
        }
        if (intro.done && !silver.on) startSilver(logoImg.classList.contains('lit') ? 'flight' : 'quick');
        if (silver.born) {
            if (++silver.tick % 20 === 0) placeSilver();   // follows the page if anything above it moves
            moveSilver(now);
        }
        composer.render();
        if (!cruising) drawWindows();
    }

    // Draw only while the hero is on screen.
    let visible = true;
    function run(on) {
        if (on && !raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
        if (!on && raf) { cancelAnimationFrame(raf); raf = 0; }
    }
    new IntersectionObserver(([e]) => {
        visible = e.isIntersecting;
        run(visible);
    }).observe(canvas);

    let shown = W() + 'x' + H();
    window.addEventListener('resize', () => {
        if (shown === W() + 'x' + H()) return;         // only the browser bars moved
        shown = W() + 'x' + H();
        resize();
        placeSilver();
    });

    run(true);
    canvas.classList.add('hero-3d-ready');
})();
