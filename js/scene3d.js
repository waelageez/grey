// ═══════════════════════════════════════════
//  Grey Agency — Cinematic Wormhole Hero
//
//  One flight, about 12 seconds on every device:
//    wormhole → tunnel → slogan → logo
//  In the tunnel each service fills one ring, like a round window. The camera moves into the
//  picture, it opens from the centre, and the next ring is already behind it.
//  Everything is driven by the clock, never by the frame rate.
//  intro.js decides whether it plays and owns the logo reveal and the skip.
// ═══════════════════════════════════════════

(function () {
    const intro = window.GreyIntro;
    if (!intro || intro.reduced) return;               // reduced motion: still logo, no 3D
    if (typeof THREE === 'undefined') { intro.reveal('quick'); return; }

    // ── 1. TIMELINE (seconds) ────────────────────────────────────────────────
    const services = [...document.querySelectorAll('#service-names [data-service]')];
    const FIRST = 1.2;       // the first picture is in place
    const HOLD  = .8;        // moving slowly into a picture
    const PASS  = .78;       // through it and up to the next one
    const STEP  = HOLD + PASS;
    const OUT   = FIRST + services.length * STEP - PASS + .4;   // clear of the last picture
    const SLOGAN_AT = OUT - .1;
    const LOGO_AT   = SLOGAN_AT + 1.35;

    const R = 7, SEG = 8;                              // tunnel: ring radius, distance between rings
    const FOV = 65;
    const GAP = innerWidth < innerHeight ? 7 * SEG : 5 * SEG;   // rings between pictures; upright phones see deeper
    const ringZ = i => -4 * SEG - i * GAP;             // the ring each picture fills
    const LAST_RING = ringZ(services.length - 1);

    // How far away a ring must be to cover `share` of the screen's shorter side. This is what fits
    // the pictures to every screen: full width on an upright phone, full height on a desktop.
    const distanceFor = share =>
        R / (Math.tan(FOV * Math.PI / 360) * share * Math.min(1, innerWidth / innerHeight));
    const upright = innerWidth < innerHeight;
    const FAR  = distanceFor(upright ? .84 : .66);     // where the slow move into a picture starts
    const NEAR = distanceFor(upright ? 1.08 : .88);    // and ends, just before it opens

    // Camera path: [second, position, speed]. The stretches between are joined smoothly.
    const CREEP = -(FAR - NEAR) / HOLD;
    const PATH = [[0, 130, -70], [.75, 35, -170]];     // the wormhole's mouth is at z 35
    services.forEach((_, i) => {
        const t = FIRST + i * STEP;
        PATH.push([t, ringZ(i) + FAR, CREEP], [t + HOLD, ringZ(i) + NEAR, CREEP]);
    });
    PATH.push([OUT, LAST_RING - 30, -170], [LOGO_AT, LAST_RING - 30 - 210 * (LOGO_AT - OUT), -190]);
    const COAST = 1.2;                                 // braking to the cruise behind the logo
    const CRUISE = 45;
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
    renderer.setSize(innerWidth, innerHeight);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#000000');
    scene.fog = new THREE.Fog('#000000', 40, 180);
    const camera = new THREE.PerspectiveCamera(FOV, innerWidth / innerHeight, 0.1, 4000);

    const composer = new THREE.EffectComposer(renderer);
    composer.addPass(new THREE.RenderPass(scene, camera));
    const bloom = new THREE.UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 1.1, 0.5, 0.35);
    composer.addPass(bloom);
    // The glow is blurred anyway, so it is worked out at half size: much lighter, same look.
    function sizeBloom() {
        const k = renderer.getPixelRatio() / 2;
        bloom.setSize(Math.round(innerWidth * k), Math.round(innerHeight * k));
    }
    sizeBloom();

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
    const spinners = [];
    let halo = null, disk = null;
    const windows = [];      // the round pictures, drawn over the glow so they stay sharp
    const windowScene = new THREE.Scene();
    let waiting = 2;                                   // still to arrive: the wormhole model and the pictures

    function buildFlight() {
        const RINGS = Math.round(-LAST_RING / SEG) + 6;   // the tunnel ends soon after the last picture
        const LEN = RINGS * SEG;
        const m4 = new THREE.Matrix4();

        // Rings and rails, instanced: a few draw calls instead of several hundred.
        const glowColors = [0x22ccff, 0x3399ff, 0x5566ff, 0x7744ee, 0x5566ff];
        const perColor = Math.ceil((RINGS + 1) / glowColors.length);
        const cores = new THREE.InstancedMesh(new THREE.TorusGeometry(R, .07, 6, 72),
            new THREE.MeshBasicMaterial({ color: 0xcfd8ff }), RINGS + 1);
        const glowGeo = new THREE.TorusGeometry(R, .4, 6, 72);
        const glows = glowColors.map(c => new THREE.InstancedMesh(glowGeo, glowMat(c, .3), perColor));
        const railGeo = new THREE.CylinderGeometry(.03, .03, SEG, 4);
        railGeo.rotateX(Math.PI / 2);
        const rails = new THREE.InstancedMesh(railGeo, glowMat(0x1133aa, .25), RINGS * 4);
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

        // The pictures: one per service, each filling its ring.
        const disc = new THREE.CircleGeometry(R, 96);
        const texLoader = new THREE.TextureLoader();
        const loads = services.map((el, i) => new Promise(done => {
            texLoader.load(`assets/images/intro/${el.dataset.service}.webp`, tex => {
                tex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
                const mesh = new THREE.Mesh(disc, new THREE.ShaderMaterial({
                    uniforms: { map: { value: tex }, open: { value: 0 }, show: { value: 0 }, zoom: { value: 1 } },
                    vertexShader: `varying vec2 p;
                        void main(){ p=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
                    fragmentShader: `uniform sampler2D map; uniform float open, show, zoom; varying vec2 p;
                        void main(){
                            float r=length(p);
                            vec3 c=texture2D(map, p/zoom*.5+.5).rgb;
                            float rim=1.-smoothstep(.80,1.,r);                                  // melts into the ring
                            float hole=smoothstep(open*1.5-.42, open*1.5, r+.0001);              // opens from the centre
                            float edge=hole*(1.-hole)*4.*step(.001,open);
                            c=mix(c, vec3(.62,.78,1.), edge*.55+(1.-rim)*.35);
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
        Promise.all(loads.concat([buildNames()])).then(() => { waiting--; });

        // Dust in the tunnel.
        const n = small ? 260 : 600;
        const pos = new Float32Array(n * 3);
        for (let i = 0; i < n; i++) {
            const a = Math.random() * Math.PI * 2, r = 2.5 + Math.random() * (R - 3);
            pos[i * 3] = Math.cos(a) * r; pos[i * 3 + 1] = Math.sin(a) * r; pos[i * 3 + 2] = -Math.random() * LEN;
        }
        const dustGeo = new THREE.BufferGeometry();
        dustGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        flight.add(new THREE.Points(dustGeo, dotMat({ size: .35, color: 0x88a4ff, opacity: .6 })));

        // Wormhole at the mouth: halo, accretion disk and the black-hole model.
        const MOUTH = 35;
        halo = new THREE.Mesh(new THREE.SphereGeometry(28, 48, 48), new THREE.ShaderMaterial({
            uniforms: { time: { value: 0 } },
            vertexShader: `varying vec3 vN; varying vec3 vV;
                void main(){ vN=normalize(normalMatrix*normal);
                vec4 mv=modelViewMatrix*vec4(position,1.); vV=normalize(-mv.xyz);
                gl_Position=projectionMatrix*mv; }`,
            fragmentShader: `uniform float time; varying vec3 vN; varying vec3 vV;
                void main(){ float f=pow(1.-abs(dot(vN,vV)),3.5);
                float p=.85+.15*sin(time*3.);
                vec3 c=mix(vec3(.2,.5,1.),vec3(.8,.9,1.),f)*p*1.3;
                gl_FragColor=vec4(c,f*.7); }`,
            transparent: true, blending: THREE.AdditiveBlending, depthWrite: false
        }));
        halo.position.z = MOUTH;
        flight.add(halo);

        const dn = small ? 500 : 1000;
        const dp = new Float32Array(dn * 3), dc = new Float32Array(dn * 3);
        for (let i = 0; i < dn; i++) {
            const a = Math.random() * Math.PI * 2, rad = 24 + Math.random() * 25, k = (rad - 24) / 25;
            dp[i * 3] = Math.cos(a) * rad; dp[i * 3 + 1] = (Math.random() - .5) * 1.5; dp[i * 3 + 2] = Math.sin(a) * rad;
            dc[i * 3] = 1 - k * .6; dc[i * 3 + 1] = .4 + k * .3; dc[i * 3 + 2] = .15 + k * .85;
        }
        const diskGeo = new THREE.BufferGeometry();
        diskGeo.setAttribute('position', new THREE.BufferAttribute(dp, 3));
        diskGeo.setAttribute('color', new THREE.BufferAttribute(dc, 3));
        disk = new THREE.Points(diskGeo, dotMat({ size: 1.3, vertexColors: true, opacity: .8, fog: false }));
        const tilt = new THREE.Group();
        tilt.position.z = MOUTH;
        tilt.rotation.x = Math.PI * .42;
        tilt.add(disk);
        flight.add(tilt);

        new THREE.GLTFLoader().load('3d/blackhole_speareffect.glb', gltf => {
            const mdl = gltf.scene;
            const box = new THREE.Box3().setFromObject(mdl);
            const size = box.getSize(new THREE.Vector3());
            mdl.position.sub(box.getCenter(new THREE.Vector3()));
            const mat = glowMat(0x2f66cc, .35);
            mdl.traverse(c => { if (c.isMesh) c.material = mat; });
            const pivot = new THREE.Group();
            pivot.add(mdl);
            pivot.scale.setScalar(55 / Math.max(size.x, size.y, size.z || 1));
            pivot.rotation.set(.4, 0, .25);
            pivot.position.z = MOUTH;
            flight.add(pivot);
            spinners.push(pivot);
            waiting--;
        }, undefined, err => { waiting--; console.warn('Wormhole model unavailable:', err); });

        scene.add(flight);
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

    // ── 5a. SERVICE NAMES: GLASS LETTERS ALONG THE RING ───────────────────────
    // The browser writes the words (so Arabic letters join correctly) onto a picture, which is bent
    // along the bottom of the ring. A few faint copies behind it give the letters a soft depth.
    const names = [];
    const NAME = { weight: 600, size: 1.6, radius: 5.4, opacity: .9, layers: 18 };

    function buildNames() {
        const arabic = document.documentElement.lang === 'ar';
        const font = `${NAME.weight} 180px Cairo`;
        return document.fonts.load(font, arabic ? 'غراي' : 'Grey').then(() => {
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
                const c2 = document.createElement('canvas'), g2 = c2.getContext('2d');   // soft shadow
                c2.width = c.width; c2.height = c.height;
                g2.shadowColor = '#000'; g2.shadowBlur = 34; g2.shadowOffsetX = 5000;
                g2.drawImage(c, -5000, 0); g2.drawImage(c, -5000, 0);
                const shade = texture(c2);

                const unit = Math.min(13.2 / c.width, NAME.size / 240);      // long names shrink to fit the arc
                const geo = new THREE.PlaneGeometry(c.width * unit, c.height * unit, 72, 3);
                const p = geo.attributes.position;
                for (let k = 0; k < p.count; k++) {
                    const a = p.getX(k) / NAME.radius, rr = NAME.radius - p.getY(k);
                    p.setXY(k, Math.sin(a) * rr, -Math.cos(a) * rr);
                }
                const grp = new THREE.Group();
                // the shadow, then the trail (faint copies that follow a moment later), then the letters
                for (let k = -1; k < NAME.layers; k++) {
                    const kind = k < 0 ? 'shadow' : k === NAME.layers - 1 ? 'letters' : 'trail';
                    const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({
                        uniforms: { map: { value: kind === 'shadow' ? shade : tex }, alpha: { value: 0 },
                            tint: { value: new THREE.Color({ shadow: 0x02030a, trail: 0x7fa6ff, letters: 0xf6f8ff }[kind]) } },
                        vertexShader: `varying vec2 u;
                            void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
                        fragmentShader: `uniform sampler2D map; uniform float alpha; uniform vec3 tint; varying vec2 u;
                            void main(){ gl_FragColor=vec4(tint, texture2D(map,u).a*alpha); }`,
                        transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide,
                        blending: kind === 'trail' ? THREE.AdditiveBlending : THREE.NormalBlending
                    }));
                    m.userData = { kind, lag: kind === 'trail' ? (NAME.layers - 1 - k) * .016 : 0,
                        strength: kind === 'trail' ? Math.pow((k + 1) / NAME.layers, 2) : 1 };
                    m.renderOrder = 100 + k;
                    grp.add(m);
                }
                grp.visible = false;
                windowScene.add(grp);
                names[i] = grp;
            });
        }).catch(err => console.warn('Service names unavailable:', err));
    }

    // Each name makes one continuous flight and never stands still: it comes in large from the
    // viewer's side, passes through the ring while the picture is held, and carries on down the
    // open tunnel to the vanishing point.
    // [seconds since the picture was in place, size on screen]: 1 = on the ring, 0 = vanishing point.
    const FLIGHT = [[-.62, 3.1], [-.2, 1.5], [.1, 1.16], [.6, 1.02], [.82, .88], [1.05, .62], [1.3, .36], [1.6, .15], [1.95, .04]];

    function sizeAt(k) {                                   // smooth, always shrinking
        const n = FLIGHT.length - 1;
        if (k <= FLIGHT[0][0]) return FLIGHT[0][1];
        if (k >= FLIGHT[n][0]) return FLIGHT[n][1];
        let i = 0;
        while (k >= FLIGHT[i + 1][0]) i++;
        const rate = j => (FLIGHT[j + 1][1] - FLIGHT[j][1]) / (FLIGHT[j + 1][0] - FLIGHT[j][0]);
        const bend = j => j === 0 ? rate(0) : j === n ? rate(n - 1) : 2 / (1 / rate(j - 1) + 1 / rate(j));
        const [k0, v0] = FLIGHT[i], [k1, v1] = FLIGHT[i + 1];
        const h = k1 - k0, u = (k - k0) / h, u2 = u * u, u3 = u2 * u;
        return (2 * u3 - 3 * u2 + 1) * v0 + (u3 - 2 * u2 + u) * h * bend(i)
            + (3 * u2 - 2 * u3) * v1 + (u3 - u2) * h * bend(i + 1);
    }

    function moveNames(t, z) {
        names.forEach((g, i) => {
            const k = t - (FIRST + i * STEP);
            g.visible = k > FLIGHT[0][0] && k < FLIGHT[FLIGHT.length - 1][0];
            if (!g.visible) return;
            g.position.z = z;
            const seen = ramp(sizeAt(k), 2.9, 1.35) * ramp(sizeAt(k), .045, .15);
            const speed = Math.min(1, (sizeAt(k - .12) / sizeAt(k) - 1) * 2.2);
            g.children.forEach(m => {
                const { kind, lag, strength } = m.userData, size = sizeAt(k - lag);
                m.position.z = -(FAR - .5) / size;
                m.rotation.z = .32 * (size - 1) * (size > 1 ? .5 : 1);      // a slight turn as it goes in
                m.material.uniforms.alpha.value = seen *
                    (kind === 'letters' ? Math.min(1, NAME.opacity + .25 * Math.max(0, 1 - size)) : kind === 'shadow' ? .6 : .2 * strength * speed * (size < 1 ? 1.7 : 1));
            });
        });
    }

    // ── 5. THE ROUND PICTURES ────────────────────────────────────────────────
    const ramp = (x, a, b) => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u); };

    function moveWindows(t, z) {
        moveNames(t, z);
        let before = 1;                                // how far the picture in front has opened
        services.forEach((el, i) => {
            const at = FIRST + i * STEP;
            const away = z - ringZ(i);                 // distance left to this ring
            const open = ramp(away, NEAR * 1.16, NEAR * .3);
            const w = windows[i];
            if (w) {
                w.visible = away > .2 && before > .01;
                w.material.uniforms.open.value = open;
                w.material.uniforms.show.value = ramp(before, 0, .35);   // hidden until the one in front opens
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
        ['t-bg1', 't-a1', 't-a2'].forEach(id => document.getElementById(id).classList.add('active'));
    }

    // ── 7. RENDER LOOP ───────────────────────────────────────────────────────
    const flying = intro.fly && !intro.done;
    if (flying) buildFlight();
    canvas.style.transitionDuration = flying ? '.35s' : '1.2s';

    const booted = performance.now();
    let last = booted, t0 = 0, sloganFired = false;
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
            // Hold at the start until the model and frames are in, but never for long. Then draw
            // once and wait for the graphics card, so nothing stutters after the clock starts.
            if (!t0 && (waiting <= 0 || now - booted > 2000)) {
                camera.position.set(0, 0, cameraZ(0));
                windows.forEach(w => { w.visible = true; });
                names.forEach(g => { g.visible = true; });
                composer.render();
                drawWindows();
                const gl = renderer.getContext();
                gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
                t0 = performance.now();
                intro.begin();
            }
            const t = t0 ? (performance.now() - t0) / 1000 : 0;
            camera.position.set(0, 0, cameraZ(t));
            moveWindows(t, camera.position.z);

            const spin = t * .9;
            spinners.forEach(s => { s.rotation.y = -spin; });
            disk.rotation.y = spin;
            halo.material.uniforms.time.value = t;

            if (!sloganFired && t >= SLOGAN_AT && t < LOGO_AT) { sloganFired = true; fireSlogan(); }
            if (t >= LOGO_AT) intro.reveal('flight');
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

    window.addEventListener('resize', () => {
        camera.aspect = innerWidth / innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(innerWidth, innerHeight);
        composer.setSize(innerWidth, innerHeight);
        sizeBloom();
    });

    run(true);
    canvas.classList.add('hero-3d-ready');
})();
