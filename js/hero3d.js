// ==========================================================
// Com'ète — scène 3D du hero (Three.js)
// Étoile dorée du logo + orbites + poussière d'étoiles + comètes
// ==========================================================
import * as THREE from "./vendor/three.module.min.js";

const canvas = document.querySelector(".hero-canvas");
const hero = document.querySelector(".hero");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

try {
    start();
} catch (error) {
    canvas.remove();
}

function start() {
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
    camera.position.set(0, 0, 12);

    // ---------- Reflets : petit "studio" pour l'or ----------
    const pmrem = new THREE.PMREMGenerator(renderer);
    const studio = new THREE.Scene();
    studio.background = new THREE.Color("#0A1225");
    const addLight = (color, w, h, x, y, z) => {
        const plane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }));
        plane.position.set(x, y, z);
        plane.lookAt(0, 0, 0);
        studio.add(plane);
    };
    addLight("#FFFFFF", 8, 2, 0, 6, 4);
    addLight("#FFE6B0", 3, 10, -7, 0, 2);
    addLight("#537195", 10, 10, 6, -2, -6);
    addLight("#FFFFFF", 2, 6, 7, 2, 4);
    addLight("#234572", 20, 4, 0, -7, 0);

    // Grand panneau dégradé devant l'étoile : donne à la face avant un reflet d'or chaud
    const glowCanvas = document.createElement("canvas");
    glowCanvas.width = 16;
    glowCanvas.height = 256;
    const glowCtx = glowCanvas.getContext("2d");
    const glowGradient = glowCtx.createLinearGradient(0, 0, 0, 256);
    glowGradient.addColorStop(0, "#FFF4D6");
    glowGradient.addColorStop(0.45, "#C9A05A");
    glowGradient.addColorStop(0.7, "#3A2A12");
    glowGradient.addColorStop(1, "#FFE2A8");
    glowCtx.fillStyle = glowGradient;
    glowCtx.fillRect(0, 0, 16, 256);
    const front = new THREE.Mesh(
        new THREE.PlaneGeometry(16, 12),
        new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(glowCanvas), side: THREE.DoubleSide })
    );
    front.position.set(0, 0, 9);
    front.lookAt(0, 0, 0);
    studio.add(front);
    scene.environment = pmrem.fromScene(studio, 0.03).texture;

    // ---------- Étoile du logo en 3D ----------
    const shape = new THREE.Shape();
    shape.moveTo(0, 2);
    shape.quadraticCurveTo(0.16, 0.16, 1.5, 0);
    shape.quadraticCurveTo(0.16, -0.16, 0, -2);
    shape.quadraticCurveTo(-0.16, -0.16, -1.5, 0);
    shape.quadraticCurveTo(-0.16, 0.16, 0, 2);

    const starGeometry = new THREE.ExtrudeGeometry(shape, {
        depth: 0.18,
        bevelEnabled: true,
        bevelThickness: 0.22,
        bevelSize: 0.1,
        bevelSegments: 16,
        curveSegments: 64
    });
    starGeometry.center();

    const gold = new THREE.MeshPhysicalMaterial({
        color: "#D9B36A",
        metalness: 1,
        roughness: 0.22,
        clearcoat: 1,
        clearcoatRoughness: 0.08,
        envMapIntensity: 1.5
    });

    const group = new THREE.Group();
    scene.add(group);

    const star = new THREE.Mesh(starGeometry, gold);
    group.add(star);

    // Petites étoiles en orbite
    const satellites = [];
    const ivory = new THREE.MeshPhysicalMaterial({ color: "#F7F3E8", metalness: 0.6, roughness: 0.2, clearcoat: 1 });
    [[2.9, 0.16, 0], [3.6, 0.1, 2.1], [2.4, 0.07, 4.2]].forEach(([radius, size, phase], index) => {
        const mesh = new THREE.Mesh(starGeometry, index === 1 ? gold : ivory);
        mesh.scale.setScalar(size);
        group.add(mesh);
        satellites.push({ mesh, radius, phase, speed: 0.35 + index * 0.12 });
    });

    // Anneaux d'orbite
    const ringMaterial = new THREE.MeshBasicMaterial({ color: "#D0A860", transparent: true, opacity: 0.55 });
    const ring1 = new THREE.Mesh(new THREE.TorusGeometry(2.9, 0.006, 8, 200), ringMaterial);
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(3.6, 0.004, 8, 200), ringMaterial.clone());
    ring2.material.opacity = 0.25;
    ring1.rotation.x = Math.PI * 0.42;
    ring2.rotation.set(Math.PI * 0.55, 0.4, 0);
    group.add(ring1, ring2);

    // ---------- Poussière d'étoiles ----------
    const dotTexture = (() => {
        const c = document.createElement("canvas");
        c.width = c.height = 64;
        const ctx = c.getContext("2d");
        const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
        g.addColorStop(0, "rgba(255,255,255,1)");
        g.addColorStop(0.25, "rgba(255,255,255,0.8)");
        g.addColorStop(1, "rgba(255,255,255,0)");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 64, 64);
        return new THREE.CanvasTexture(c);
    })();

    const makeDust = (count, spread, size, color, opacity) => {
        const positions = new Float32Array(count * 3);
        for (let i = 0; i < count; i++) {
            positions[i * 3] = (Math.random() - 0.5) * spread * 1.8;
            positions[i * 3 + 1] = (Math.random() - 0.5) * spread;
            positions[i * 3 + 2] = (Math.random() - 0.5) * spread * 0.8 - 4;
        }
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
        const material = new THREE.PointsMaterial({
            size,
            map: dotTexture,
            color,
            transparent: true,
            opacity,
            depthWrite: false,
            blending: THREE.AdditiveBlending
        });
        return new THREE.Points(geometry, material);
    };

    const dust = makeDust(2200, 30, 0.05, "#F7F3E8", 0.7);
    const goldDust = makeDust(400, 22, 0.09, "#D0A860", 0.9);
    scene.add(dust, goldDust);

    // ---------- Comètes filantes ----------
    const trailTexture = (() => {
        const c = document.createElement("canvas");
        c.width = 256;
        c.height = 8;
        const ctx = c.getContext("2d");
        const g = ctx.createLinearGradient(0, 0, 256, 0);
        g.addColorStop(0, "rgba(208,168,96,0)");
        g.addColorStop(0.85, "rgba(233,211,160,0.6)");
        g.addColorStop(1, "rgba(255,255,255,1)");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 256, 8);
        return new THREE.CanvasTexture(c);
    })();

    const comets = [0, 1].map(() => {
        const mesh = new THREE.Mesh(
            new THREE.PlaneGeometry(3.2, 0.035),
            new THREE.MeshBasicMaterial({ map: trailTexture, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })
        );
        mesh.visible = false;
        scene.add(mesh);
        return { mesh, life: 0, delay: 1 + Math.random() * 4, velocity: new THREE.Vector3() };
    });

    const launchComet = (comet) => {
        const fromLeft = Math.random() > 0.5;
        const angle = (fromLeft ? -0.35 : Math.PI + 0.35) + (Math.random() - 0.5) * 0.3;
        comet.mesh.position.set(fromLeft ? -12 : 12, 3 + Math.random() * 4, -3 - Math.random() * 4);
        comet.velocity.set(Math.cos(angle), Math.sin(angle), 0).multiplyScalar(14 + Math.random() * 6);
        comet.mesh.rotation.z = angle;
        comet.mesh.visible = true;
        comet.life = 1.4;
    };

    // ---------- Lumières ----------
    scene.add(new THREE.AmbientLight("#ffffff", 0.2));
    const key = new THREE.DirectionalLight("#FFE6B0", 2.2);
    key.position.set(-4, 5, 6);
    scene.add(key);
    const rim = new THREE.PointLight("#537195", 30, 20);
    rim.position.set(4, -2, -3);
    scene.add(rim);

    // ---------- Mise en page selon l'écran ----------
    let isMobile = false;

    function layout() {
        const width = hero.clientWidth;
        const height = hero.clientHeight;
        renderer.setSize(width, height, false);
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
        isMobile = width < 720;
        group.userData.baseX = isMobile ? 1.3 : 4.3;
        group.position.x = group.userData.baseX;
        group.userData.baseScale = isMobile ? 0.4 : 0.88;
    }

    layout();
    window.addEventListener("resize", layout);

    // ---------- Souris et scroll ----------
    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    window.addEventListener("pointermove", (event) => {
        pointer.tx = (event.clientX / window.innerWidth) * 2 - 1;
        pointer.ty = (event.clientY / window.innerHeight) * 2 - 1;
    });

    // Apparition après l'écran de chargement
    const intro = { value: reduceMotion ? 1 : 0 };
    const playIntro = () => {
        if (window.gsap && !reduceMotion) {
            window.gsap.to(intro, { value: 1, duration: 2.6, ease: "expo.out" });
        } else {
            intro.value = 1;
        }
    };
    if (window.cometeReady) playIntro();
    else window.addEventListener("comete:ready", playIntro, { once: true });

    // Ne dessine que si le hero est visible
    let visible = true;
    new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; }).observe(hero);

    const clock = new THREE.Clock();

    function render() {
        const delta = Math.min(clock.getDelta(), 0.05);
        const time = clock.elapsedTime;

        pointer.x += (pointer.tx - pointer.x) * 0.05;
        pointer.y += (pointer.ty - pointer.y) * 0.05;

        const scroll = Math.min(window.scrollY / window.innerHeight, 1.2);
        const base = group.userData.baseScale;
        const ease = intro.value;

        // Étoile : entrée en tournoyant, flotte, suit la souris, part avec le scroll
        group.scale.setScalar(base * ease * (1 - scroll * 0.25));
        group.rotation.z = (1 - ease) * -Math.PI * 1.5;
        star.rotation.y = time * 0.45 + pointer.x * 0.6 + scroll * 3;
        star.rotation.x = pointer.y * 0.35 + Math.sin(time * 0.6) * 0.08;
        group.position.y = (isMobile ? 2.2 : 0.4) + Math.sin(time * 0.8) * 0.12 + scroll * 3;

        ring1.rotation.z = time * 0.15;
        ring2.rotation.z = -time * 0.1;

        satellites.forEach((s) => {
            const a = time * s.speed + s.phase;
            s.mesh.position.set(Math.cos(a) * s.radius, Math.sin(a) * s.radius * 0.35, Math.sin(a) * s.radius * 0.6);
            s.mesh.rotation.y = time * 2;
        });

        dust.rotation.y = time * 0.01 + pointer.x * 0.08;
        dust.rotation.x = pointer.y * 0.05;
        goldDust.rotation.y = -time * 0.015 + pointer.x * 0.12;
        camera.position.x = pointer.x * 0.4;
        camera.position.y = -pointer.y * 0.3 - scroll * 1.5;
        camera.lookAt(0, -scroll * 1.5, 0);

        comets.forEach((comet) => {
            if (comet.life > 0) {
                comet.mesh.position.addScaledVector(comet.velocity, delta);
                comet.life -= delta;
                comet.mesh.material.opacity = Math.min(1, comet.life * 2);
                if (comet.life <= 0) {
                    comet.mesh.visible = false;
                    comet.delay = 2 + Math.random() * 5;
                }
            } else {
                comet.delay -= delta;
                if (comet.delay <= 0) launchComet(comet);
            }
        });

        renderer.render(scene, camera);
    }

    if (reduceMotion) {
        render();
        return;
    }

    renderer.setAnimationLoop(() => {
        if (visible) render();
    });
}
