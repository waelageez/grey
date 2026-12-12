// ═══════════════════════════════════════════
//  Grey Agency — Cinematic Wormhole Hero
//
//  One flight, about 5 seconds on every device:
//    wormhole → tunnel lined with Grey's work → slogan → logo
//  Everything is driven by the clock, never by the frame rate.
//  intro.js decides whether it plays and owns the logo reveal and the skip.
// ═══════════════════════════════════════════

(function () {
    const intro = window.GreyIntro;
    if (!intro || intro.reduced) return;               // reduced motion: still logo, no 3D
    if (typeof THREE === 'undefined') { intro.reveal('quick'); return; }

    // ── 1. TIMELINE (seconds) ────────────────────────────────────────────────
    const SLOGAN_AT = 2.5;
    const LOGO_AT   = 3.6;
    // Camera speed over time: [second, units per second]. The last speed is the cruise behind the logo.
    const SPEED = [[0, 60], [.6, 110], [1, 190], [1.3, 125], [2.4, 125], [2.9, 260], [3.6, 200], [4.8, 45]];
    const START_Z = 146;                               // reaches the wormhole (z 35) at 1.0 s

    // Distance flown after t seconds: the exact area under the speed line.
    function flown(t) {
        let d = 0;
        for (let i = 0; i < SPEED.length; i++) {
            const [t0, v0] = SPEED[i];
            const next = SPEED[i + 1];
            if (!next) return d + (t - t0) * v0;
            const [t1, v1] = next;
            if (t < t1) {
                const v = v0 + (v1 - v0) * (t - t0) / (t1 - t0);
                return d + (t - t0) * (v0 + v) / 2;
            }
            d += (t1 - t0) * (v0 + v1) / 2;
        }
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
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, small ? 1.25 : 1.5));
    renderer.setSize(innerWidth, innerHeight);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#000000');
    scene.fog = new THREE.Fog('#000000', 40, 180);
    const camera = new THREE.PerspectiveCamera(65, innerWidth / innerHeight, 0.1, 4000);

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
    let waiting = 2;                                   // files still to arrive: the model and the work frames

    function buildFlight() {
        const R = 7, SEG = 8, RINGS = 29;              // tunnel: z 0 → -232
        const LEN = RINGS * SEG;
        const m4 = new THREE.Matrix4();

        // Rings and rails, instanced: a few draw calls instead of several hundred.
        const glowColors = [0x22ccff, 0x3399ff, 0x5566ff, 0x7744ee, 0x5566ff];
        const perColor = Math.ceil((RINGS + 1) / glowColors.length);
        const cores = new THREE.InstancedMesh(new THREE.TorusGeometry(R, .07, 8, 80),
            new THREE.MeshBasicMaterial({ color: 0xcfd8ff }), RINGS + 1);
        const glowGeo = new THREE.TorusGeometry(R, .4, 8, 80);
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

        // Grey's work on the tunnel walls: 8 frames cut from one 4 × 2 sheet.
        new THREE.TextureLoader().load('assets/images/intro/work-frames.jpg', tex => {
            tex.minFilter = THREE.LinearFilter;
            tex.generateMipmaps = false;
            const mat = new THREE.MeshBasicMaterial({ map: tex, color: 0x8c8c8c, side: THREE.DoubleSide });
            const edge = glowMat(0x88aaff, .5);
            const portrait = innerWidth < innerHeight;
            for (let i = 0; i < 8; i++) {
                const w = portrait ? 4.8 : 5.7, h = w / 1.5;
                const geo = new THREE.PlaneGeometry(w, h);
                const u = (i % 4) / 4, v = i < 4 ? .5 : 0, uv = geo.attributes.uv;
                for (let j = 0; j < 4; j++) uv.setXY(j, u + uv.getX(j) / 4, v + uv.getY(j) / 2);
                const frame = new THREE.Group();
                const back = new THREE.Mesh(new THREE.PlaneGeometry(w + .14, h + .14), edge);
                back.position.z = -.02;
                frame.add(back, new THREE.Mesh(geo, mat));
                const side = i % 2 ? 1 : -1;
                const lift = i % 4 < 2 ? 1 : -1;
                if (portrait) {                        // phones: above and below, where there is room
                    frame.position.set(0, side * 4, 0);
                    frame.rotation.x = side * .45;
                } else {
                    frame.position.set(side * 4.3, lift * 1.3, 0);
                    frame.rotation.y = -side * .5;
                }
                frame.position.z = -22 - i * 25;
                flight.add(frame);
            }
            renderer.initTexture(tex);
            waiting--;
        }, undefined, () => { waiting--; });

        // Dust in the tunnel.
        const n = small ? 120 : 260;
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
        flight.traverse(o => {
            if (o.geometry) o.geometry.dispose();
            if (o.material) {
                if (o.material.map && o.material.map !== dot) o.material.map.dispose();
                o.material.dispose();
            }
        });
    }

    // ── 5. SLOGAN ────────────────────────────────────────────────────────────
    function fireSlogan() {
        ['t-bg1', 't-a1', 't-a2'].forEach((id, i) => {
            setTimeout(() => document.getElementById(id).classList.add('active'), i * 110);
        });
    }

    // ── 6. RENDER LOOP ───────────────────────────────────────────────────────
    const flying = intro.fly && !intro.done;
    if (flying) buildFlight();
    canvas.style.transitionDuration = flying ? '.35s' : '1.2s';

    const CRUISE = SPEED[SPEED.length - 1][1];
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
            if (!t0 || t < LOGO_AT || t > SPEED[SPEED.length - 1][0]) {
                cruising = true;
                if (t >= LOGO_AT) cruiseZ = START_Z - flown(t);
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
            if (!t0 && (waiting <= 0 || now - booted > 1200)) {
                camera.position.set(0, 0, START_Z);
                composer.render();
                const gl = renderer.getContext();
                gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
                t0 = performance.now();
                intro.begin();
            }
            const t = t0 ? (performance.now() - t0) / 1000 : 0;
            const shake = t > 1 && t < 2.9 ? .05 : 0;
            camera.position.set(Math.sin(t * 23) * shake, Math.sin(t * 31) * shake, START_Z - flown(t));
            camera.rotation.z = Math.sin(Math.min(t / LOGO_AT, 1) * Math.PI) * .12;

            const spin = t * .9;
            spinners.forEach(s => { s.rotation.y = -spin; });
            disk.rotation.y = spin;
            halo.material.uniforms.time.value = t;

            if (!sloganFired && t >= SLOGAN_AT && t < LOGO_AT) { sloganFired = true; fireSlogan(); }
            if (t >= LOGO_AT) intro.reveal('flight');
        }
        composer.render();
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
