// ==========================================================
// Com'ète — motion design (GSAP + ScrollTrigger + SplitText + Lenis)
// ==========================================================
gsap.registerPlugin(ScrollTrigger, SplitText);

const root = document.documentElement;
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const finePointer = window.matchMedia("(pointer: fine)").matches;
const header = document.querySelector(".header");
const nav = document.querySelector(".nav");
const menuToggle = document.querySelector(".menu-toggle");

if (reduceMotion) {
    root.classList.add("no-motion");
}

// ---------- Défilement fluide ----------
let lenis = null;

if (!reduceMotion) {
    lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 0.9 });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((time) => lenis.raf(time * 1000));
    gsap.ticker.lagSmoothing(0);
}

// ---------- Menu mobile ----------
function setMenu(open) {
    menuToggle.setAttribute("aria-expanded", String(open));
    menuToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    nav.classList.toggle("is-open", open);
    header.classList.toggle("menu-open", open);
    if (lenis) {
        open ? lenis.stop() : lenis.start();
    }
    document.body.style.overflow = open ? "hidden" : "";
}

menuToggle.addEventListener("click", () => {
    setMenu(menuToggle.getAttribute("aria-expanded") !== "true");
});

document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") setMenu(false);
});

// Liens d'ancre : défilement doux avec Lenis
document.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener("click", (event) => {
        const target = document.querySelector(link.getAttribute("href"));
        if (!target) return;
        event.preventDefault();
        setMenu(false);
        if (lenis) {
            lenis.scrollTo(target, { duration: 1.8 });
        } else {
            target.scrollIntoView();
        }
    });
});

// ---------- Header + barre de progression ----------
const progressBar = document.querySelector(".progress");

ScrollTrigger.create({
    start: 0,
    end: "max",
    onUpdate(self) {
        gsap.set(progressBar, { scaleX: self.progress });
        const y = self.scroll();
        header.classList.toggle("is-scrolled", y > 40);
        header.classList.toggle("is-hidden", self.direction === 1 && y > 400 && !nav.classList.contains("is-open"));
    }
});

// ---------- Année du footer ----------
document.querySelector(".year").textContent = new Date().getFullYear();

// ---------- Vidéos : lecture seulement quand elles sont visibles ----------
const videoObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
        const video = entry.target;
        if (entry.isIntersecting) {
            video.play().catch(() => {});
        } else {
            video.pause();
        }
    });
}, { rootMargin: "200px" });

document.querySelectorAll("video").forEach((video) => videoObserver.observe(video));

// ==========================================================
// Tout le reste du mouvement
// ==========================================================
if (reduceMotion) {
    document.querySelector(".loader").remove();
    window.cometeReady = true;
    window.dispatchEvent(new Event("comete:ready"));
} else {
    document.fonts.ready.then(() => {
        runLoader();
        setupScrollAnimations();
        setupPointer();
    });
}

// ---------- Écran de chargement ----------
function runLoader() {
    document.body.classList.add("is-loading");
    if (lenis) lenis.stop();

    const counter = { value: 0 };
    const num = document.querySelector(".loader-num");
    const tl = gsap.timeline();

    tl.from(".logo-loader", { yPercent: 60, opacity: 0, duration: 1, ease: "expo.out" })
        .from(".logo-loader .logo-star", { rotate: -360, scale: 0, duration: 1.6, ease: "expo.out" }, 0)
        .to(counter, {
            value: 100,
            duration: 1.8,
            ease: "power2.inOut",
            onUpdate: () => { num.textContent = Math.round(counter.value); }
        }, 0.1)
        .to(".loader-line", { scaleX: 1, duration: 1.8, ease: "power2.inOut" }, 0.1)
        .to(".loader-content", { opacity: 0, scale: 0.92, duration: 0.5, ease: "power2.in" })
        .to(".loader-panel-top", { yPercent: -100, duration: 1.2, ease: "expo.inOut" }, "-=0.1")
        .to(".loader-panel-bottom", { yPercent: 100, duration: 1.2, ease: "expo.inOut" }, "<")
        .to(".loader-line", { scaleY: 0, opacity: 0, duration: 0.6 }, "<")
        .add(() => {
            window.cometeReady = true;
            window.dispatchEvent(new Event("comete:ready"));
            heroIn();
        }, "<0.25")
        .add(() => {
            document.querySelector(".loader").remove();
            document.body.classList.remove("is-loading");
            if (lenis) lenis.start();
        });
}

// ---------- Entrée du hero ----------
function heroIn() {
    // Chaque ligne du titre glisse depuis un masque
    document.querySelectorAll(".hero-row").forEach((row) => {
        row.innerHTML = `<span class="hero-row-inner">${row.innerHTML}</span>`;
    });

    const tl = gsap.timeline({ defaults: { ease: "expo.out" } });
    tl.from(".hero-row-inner", { yPercent: 115, rotate: 3, duration: 1.6, stagger: 0.12 })
        .from(".kicker-line", { scaleX: 0, transformOrigin: "left", duration: 1.2 }, 0.2)
        .from(".hero-kicker", { opacity: 0, x: -20, duration: 1.2 }, 0.3)
        .from(".hero-text", { opacity: 0, y: 30, duration: 1.2 }, 0.6)
        .from(".hero-actions .btn", { opacity: 0, y: 30, duration: 1.2, stagger: 0.1 }, 0.7)
        .from(".hero-foot > *", { opacity: 0, y: 16, duration: 1, stagger: 0.1 }, 0.9)
        .from(".brand, .nav, .menu-toggle", { y: -30, opacity: 0, duration: 1.2, stagger: 0.1 }, 0.4);

    // Le titre s'éloigne quand on descend
    gsap.to(".hero-content", {
        yPercent: -18,
        opacity: 0.2,
        ease: "none",
        scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true }
    });
}

// ---------- Animations au scroll ----------
function setupScrollAnimations() {
    // Titres : les mots montent un par un
    document.querySelectorAll(".split").forEach((title) => {
        const split = new SplitText(title, { type: "words", mask: "words" });
        gsap.from(split.words, {
            yPercent: 110,
            duration: 1.3,
            ease: "expo.out",
            stagger: 0.06,
            scrollTrigger: { trigger: title, start: "top 85%" }
        });
    });

    // Paragraphes et petits éléments
    gsap.utils.toArray(".fade-up").forEach((element) => {
        gsap.from(element, {
            y: 40,
            opacity: 0,
            duration: 1.2,
            ease: "expo.out",
            scrollTrigger: { trigger: element, start: "top 90%" }
        });
    });

    // Bandeau doré : défilement infini qui accélère avec le scroll
    const track = document.querySelector(".ticker-track");
    const ticker = gsap.to(track, { xPercent: -50, duration: 26, ease: "none", repeat: -1 });

    ScrollTrigger.create({
        onUpdate(self) {
            const velocity = self.getVelocity();
            ticker.timeScale(self.direction * Math.min(6, 1 + Math.abs(velocity) / 250));
            gsap.to(ticker, { timeScale: self.direction, duration: 1.2, overwrite: true });
            gsap.to(track, {
                skewX: gsap.utils.clamp(-12, 12, velocity / -150),
                duration: 0.3,
                overwrite: "auto",
                onComplete: () => gsap.to(track, { skewX: 0, duration: 0.8, ease: "power3" })
            });
        }
    });

    // Manifeste : les mots s'allument au fil du scroll
    const manifesto = new SplitText(".manifesto-text", { type: "words", wordsClass: "word" });
    gsap.to(manifesto.words, {
        opacity: 1,
        stagger: 0.1,
        ease: "none",
        scrollTrigger: { trigger: ".manifesto-text", start: "top 75%", end: "bottom 40%", scrub: true }
    });

    // Vidéo qui s'ouvre en plein écran
    gsap.timeline({
        scrollTrigger: { trigger: ".reel", start: "top top", end: "+=160%", pin: ".reel-pin", scrub: 1 }
    })
        .to(".reel-frame", { clipPath: "inset(0% 0% 0% 0% round 0px)", ease: "none" }, 0)
        .to(".reel-video", { scale: 1, ease: "none" }, 0)
        .to(".reel-left", { xPercent: -140, opacity: 0, ease: "none" }, 0)
        .to(".reel-right", { xPercent: 140, opacity: 0, ease: "none" }, 0)
        .from(".reel-caption", { opacity: 0, y: 30, ease: "none" }, 0.5);

    // Images : rideau qui s'ouvre + léger zoom
    gsap.utils.toArray(".reveal-img").forEach((figure) => {
        const img = figure.querySelector("img");
        gsap.timeline({ scrollTrigger: { trigger: figure, start: "top 88%" } })
            .from(figure, { clipPath: "inset(100% 0% 0% 0%)", duration: 1.6, ease: "expo.inOut" })
            .from(img, { scale: 1.5, duration: 2, ease: "expo.out" }, 0.2);
    });

    // Parallaxe dans les images de la section About
    gsap.utils.toArray(".about [data-speed]").forEach((img) => {
        const speed = parseFloat(img.dataset.speed);
        gsap.fromTo(img, { yPercent: (speed - 1) * 40 }, {
            yPercent: (1 - speed) * 40,
            ease: "none",
            scrollTrigger: { trigger: img.parentElement, scrub: true }
        });
    });

    // Compteurs
    document.querySelectorAll("[data-count]").forEach((element) => {
        const target = Number(element.dataset.count);
        const counter = { value: 0 };
        gsap.to(counter, {
            value: target,
            duration: 2,
            ease: "expo.out",
            onUpdate: () => { element.textContent = String(Math.round(counter.value)).padStart(2, "0"); },
            scrollTrigger: { trigger: element, start: "top 90%" }
        });
    });

    gsap.from(".fact", {
        y: 50,
        opacity: 0,
        duration: 1.2,
        stagger: 0.1,
        ease: "expo.out",
        scrollTrigger: { trigger: ".facts", start: "top 85%" }
    });

    // Expertise : défilement horizontal (grand écran)
    const mm = gsap.matchMedia();

    mm.add("(min-width: 721px)", () => {
        const track = document.querySelector(".h-track");
        const distance = () => track.scrollWidth - window.innerWidth;

        const horizontal = gsap.to(track, {
            x: () => -distance(),
            ease: "none",
            scrollTrigger: {
                trigger: ".h-pin",
                start: "top top",
                end: () => "+=" + distance(),
                pin: true,
                scrub: 1,
                invalidateOnRefresh: true
            }
        });

        gsap.utils.toArray(".panel").forEach((panel) => {
            const media = panel.querySelector(".panel-media video");
            if (media) {
                gsap.fromTo(media, { scale: 1.35 }, {
                    scale: 1,
                    ease: "none",
                    scrollTrigger: {
                        trigger: panel,
                        containerAnimation: horizontal,
                        start: "left right",
                        end: "center center",
                        scrub: true
                    }
                });
            }
            gsap.from(panel.querySelectorAll(".panel-body > *"), {
                y: 40,
                opacity: 0,
                stagger: 0.08,
                duration: 1,
                ease: "expo.out",
                scrollTrigger: { trigger: panel, containerAnimation: horizontal, start: "left 70%" }
            });
        });
    });

    mm.add("(max-width: 720px)", () => {
        gsap.utils.toArray(".panel").forEach((panel) => {
            gsap.from(panel, {
                y: 80,
                opacity: 0,
                duration: 1.2,
                ease: "expo.out",
                scrollTrigger: { trigger: panel, start: "top 88%" }
            });
        });
    });

    // Liste des projets
    gsap.from(".work-item", {
        y: 60,
        opacity: 0,
        duration: 1.2,
        stagger: 0.1,
        ease: "expo.out",
        scrollTrigger: { trigger: ".work-list", start: "top 85%" }
    });

    // Galerie : chaque photo avance à sa propre vitesse
    gsap.utils.toArray(".gallery [data-speed]").forEach((img) => {
        const speed = parseFloat(img.dataset.speed);
        gsap.to(img.parentElement, {
            y: (1 - speed) * 500,
            ease: "none",
            scrollTrigger: { trigger: ".gallery", start: "top bottom", end: "bottom top", scrub: true }
        });
    });

    gsap.fromTo(".gallery-word", { xPercent: -30 }, {
        xPercent: -70,
        ease: "none",
        scrollTrigger: { trigger: ".gallery", start: "top bottom", end: "bottom top", scrub: true }
    });

    // Méthode : l'orbite se dessine
    const orbit = document.querySelector(".orbit-path");
    const length = orbit.getTotalLength();
    gsap.set(orbit, { strokeDasharray: length, strokeDashoffset: length });
    gsap.to(orbit, {
        strokeDashoffset: 0,
        ease: "none",
        scrollTrigger: { trigger: ".orbit-wrap", start: "top 80%", end: "bottom 60%", scrub: true }
    });

    gsap.from(".step", {
        y: 80,
        opacity: 0,
        duration: 1.3,
        stagger: 0.15,
        ease: "expo.out",
        scrollTrigger: { trigger: ".steps", start: "top 80%" }
    });

    // Citation : lettres qui se retournent
    const quote = new SplitText(".quote-text", { type: "chars,words" });
    gsap.from(quote.chars, {
        opacity: 0,
        yPercent: 60,
        rotateX: -90,
        transformOrigin: "50% 100%",
        stagger: 0.018,
        duration: 1.2,
        ease: "expo.out",
        scrollTrigger: { trigger: ".quote", start: "top 60%" }
    });

    gsap.fromTo(".quote-video", { scale: 1.25 }, {
        scale: 1,
        ease: "none",
        scrollTrigger: { trigger: ".quote", start: "top bottom", end: "bottom top", scrub: true }
    });

    // Studio : cartes qui arrivent en cascade
    gsap.from(".member", {
        y: 100,
        opacity: 0,
        rotateX: -25,
        transformOrigin: "50% 100%",
        duration: 1.4,
        stagger: 0.1,
        ease: "expo.out",
        scrollTrigger: { trigger: ".team", start: "top 85%" }
    });

    // Secteurs : deux lignes qui glissent en sens inverse
    gsap.utils.toArray(".sectors-row").forEach((row) => {
        const dir = Number(row.dataset.dir);
        gsap.fromTo(row, { xPercent: dir > 0 ? -40 : 0 }, {
            xPercent: dir > 0 ? 0 : -40,
            ease: "none",
            scrollTrigger: { trigger: ".sectors", start: "top bottom", end: "bottom top", scrub: true }
        });
    });

    // Contact
    gsap.fromTo(".contact-video", { scale: 1.3 }, {
        scale: 1,
        ease: "none",
        scrollTrigger: { trigger: ".contact", start: "top bottom", end: "bottom top", scrub: true }
    });

    gsap.from(".contact-mail", {
        scale: 0.6,
        opacity: 0,
        duration: 1.4,
        ease: "elastic.out(1, 0.6)",
        scrollTrigger: { trigger: ".contact-mail", start: "top 90%" }
    });

    // Footer : le grand logo monte
    gsap.from(".footer-word", {
        yPercent: 60,
        opacity: 0,
        ease: "none",
        scrollTrigger: { trigger: ".footer", start: "top bottom", end: "bottom bottom", scrub: true }
    });

    gsap.to(".footer-word svg", {
        rotate: 360,
        ease: "none",
        scrollTrigger: { trigger: ".footer", start: "top bottom", end: "bottom bottom", scrub: true }
    });

    // Recalcul quand toutes les images sont chargées
    window.addEventListener("load", () => ScrollTrigger.refresh());
}

// ---------- Souris : curseur, boutons magnétiques, cartes 3D ----------
function setupPointer() {
    if (!finePointer) return;

    const cursor = document.querySelector(".cursor");
    const dot = document.querySelector(".cursor-dot");
    const media = document.querySelector(".hover-media");
    const mediaInner = media.querySelector(".hover-media-inner");

    const cursorX = gsap.quickTo(cursor, "x", { duration: 0.5, ease: "power3" });
    const cursorY = gsap.quickTo(cursor, "y", { duration: 0.5, ease: "power3" });
    const dotX = gsap.quickTo(dot, "x", { duration: 0.08 });
    const dotY = gsap.quickTo(dot, "y", { duration: 0.08 });
    const mediaX = gsap.quickTo(media, "x", { duration: 0.8, ease: "power3" });
    const mediaY = gsap.quickTo(media, "y", { duration: 0.8, ease: "power3" });

    let lastX = 0;

    window.addEventListener("pointermove", (event) => {
        document.body.classList.add("has-cursor");
        cursorX(event.clientX);
        cursorY(event.clientY);
        dotX(event.clientX);
        dotY(event.clientY);
        mediaX(event.clientX);
        mediaY(event.clientY);
        // L'image penche selon la vitesse de la souris
        gsap.to(media, { rotate: gsap.utils.clamp(-12, 12, (event.clientX - lastX) * 0.6), duration: 0.6 });
        lastX = event.clientX;
    });

    document.addEventListener("pointerleave", () => document.body.classList.remove("has-cursor"));

    document.querySelectorAll("a, button").forEach((element) => {
        element.addEventListener("pointerenter", () => cursor.classList.add("is-link"));
        element.addEventListener("pointerleave", () => cursor.classList.remove("is-link"));
    });

    // Projets : image qui suit la souris
    document.querySelectorAll(".work-item").forEach((item) => {
        item.addEventListener("pointerenter", () => {
            mediaInner.style.backgroundImage = `url(${item.dataset.img})`;
            media.classList.add("is-on");
            cursor.classList.add("is-view");
        });
        item.addEventListener("pointerleave", () => {
            media.classList.remove("is-on");
            cursor.classList.remove("is-view");
        });
    });

    // Boutons magnétiques
    document.querySelectorAll(".magnetic").forEach((element) => {
        element.addEventListener("pointermove", (event) => {
            const box = element.getBoundingClientRect();
            const x = event.clientX - (box.left + box.width / 2);
            const y = event.clientY - (box.top + box.height / 2);
            gsap.to(element, { x: x * 0.35, y: y * 0.45, duration: 0.6, ease: "power3" });
        });
        element.addEventListener("pointerleave", () => {
            gsap.to(element, { x: 0, y: 0, duration: 1.2, ease: "elastic.out(1, 0.35)" });
        });
    });

    // Cartes de l'équipe : inclinaison 3D + reflet doré
    document.querySelectorAll(".tilt").forEach((card) => {
        card.addEventListener("pointermove", (event) => {
            const box = card.getBoundingClientRect();
            const px = (event.clientX - box.left) / box.width;
            const py = (event.clientY - box.top) / box.height;
            card.style.setProperty("--mx", `${px * 100}%`);
            card.style.setProperty("--my", `${py * 100}%`);
            gsap.to(card, { rotateY: (px - 0.5) * 16, rotateX: (0.5 - py) * 16, duration: 0.6, ease: "power3" });
        });
        card.addEventListener("pointerleave", () => {
            gsap.to(card, { rotateY: 0, rotateX: 0, duration: 1.2, ease: "elastic.out(1, 0.4)" });
        });
    });
}
