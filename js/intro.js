/* ==========================================================================
   VM Estudio · intro "corte diagonal"
   --------------------------------------------------------------------------
   1. Fondo crema, logo negro chico en el centro (el "punto").
   2. Al scrollear (sección fija), el logo crece hasta verse grande.
   3. Una línea terracota lo corta en diagonal, siguiendo el trazo de la M.
   4. Las dos mitades salen en direcciones opuestas y queda la página armada.
   5. El título se revela y llegan el texto y los botones.

   Sólo se animan transform y opacity. Cada mitad tiene un clip-path FIJO;
   lo que se mueve es su translate3d. Con "reducir movimiento" (o sin JS) no
   corre nada y la página arranca en el estado final.
   ========================================================================== */

(() => {
  const intro = document.querySelector(".intro");
  if (!intro || !window.gsap || !window.ScrollTrigger) return;

  gsap.registerPlugin(ScrollTrigger);

  const stage = intro.querySelector(".intro__stage");
  const logo = intro.querySelector(".intro__logo");
  const copy = intro.querySelector(".intro__copy");
  const hint = intro.querySelector(".intro__hint");

  // Largo del recorrido: 1.3 pantallas de scroll.
  const SCROLL_LENGTH = "+=130%";

  // El corte sigue el borde izquierdo del trazo central de la M:
  // del punto (241,133) al (361,354) del viewBox 567×450.
  const CUT = {
    dir: normalize(120, 221),       // dirección del corte (baja hacia la derecha)
    through: { x: 290.95, y: 225 }, // punto del borde a la altura del centro
    center: { x: 283.5, y: 225 },   // centro del viewBox
    viewBoxWidth: 567,
  };

  const mm = gsap.matchMedia();

  mm.add("(prefers-reduced-motion: no-preference)", () => {
    intro.classList.add("is-animated");

    /* ---- Capa que tapa el estado final: dos mitades con el logo grande ---- */

    const cover = document.createElement("div");
    cover.className = "intro__cover";
    cover.setAttribute("aria-hidden", "true");

    const halves = ["a", "b"].map((side) => {
      const half = document.createElement("div");
      half.className = `intro__half intro__half--${side}`;
      const mark = logo.cloneNode(true);
      mark.removeAttribute("aria-labelledby");
      mark.removeAttribute("role");
      mark.querySelector("title")?.remove();
      mark.classList.replace("intro__logo", "intro__cover-logo");
      half.appendChild(mark);
      cover.appendChild(half);
      return { half, mark };
    });

    const cut = document.createElement("span");
    cut.className = "intro__cut";
    cover.appendChild(cut);
    stage.appendChild(cover);

    const marks = halves.map((h) => h.mark);
    const [a, b] = halves.map((h) => h.half);

    /* ---- Geometría (se recalcula en cada refresh) ---- */

    const geo = () => {
      const w = stage.clientWidth;
      const h = stage.clientHeight;
      const big = parseFloat(getComputedStyle(marks[0]).width);
      const k = big / CUT.viewBoxWidth; // px por unidad del logo a escala 1
      const p = {
        x: w / 2 + (CUT.through.x - CUT.center.x) * k,
        y: h / 2 + (CUT.through.y - CUT.center.y) * k,
      };
      const d = CUT.dir;
      const n = { x: d.y, y: -d.x }; // normal: apunta hacia arriba a la derecha
      return { w, h, big, p, d, n, diag: Math.hypot(w, h) };
    };

    // clip-path fijo de cada mitad: un polígono enorme de cada lado de la recta.
    // La mitad B invade 1px a la A (mismo dibujo) para que no quede costura.
    const applyClips = () => {
      const { p, d, n, diag } = geo();
      const L = diag * 2;
      const pt = (sx, sy) =>
        `${(p.x + d.x * sx + n.x * sy).toFixed(1)}px ${(p.y + d.y * sx + n.y * sy).toFixed(1)}px`;
      a.style.clipPath = `polygon(${pt(-L, 0)}, ${pt(L, 0)}, ${pt(L, -L)}, ${pt(-L, -L)})`;
      b.style.clipPath = `polygon(${pt(-L, -1)}, ${pt(L, -1)}, ${pt(L, L)}, ${pt(-L, L)})`;
    };

    // La línea terracota atraviesa toda la pantalla siguiendo la diagonal.
    const placeCut = () => {
      const { p, d, diag } = geo();
      const len = diag * 1.2;
      gsap.set(cut, {
        width: len,
        x: p.x - (d.x * len) / 2,
        y: p.y - (d.y * len) / 2 - 1,
        rotation: (Math.atan2(d.y, d.x) * 180) / Math.PI,
        transformOrigin: "0% 50%",
      });
    };

    const layout = () => {
      applyClips();
      placeCut();
    };

    // Tamaño del "punto" inicial: el logo mide entre 56 y 96 px de ancho.
    const dotWidth = () => gsap.utils.clamp(56, 96, stage.clientWidth * 0.07);

    // El zoom se percibe en proporción: escala interpolada de forma exponencial.
    let from = 0.1;
    const smooth = gsap.parseEase("power1.inOut");
    const zoomEase = (t) => {
      const k = 1 / from;
      return (Math.pow(k, smooth(t)) - 1) / (k - 1);
    };

    gsap.set(marks, { xPercent: -50, yPercent: -50, force3D: true });
    layout();

    const tl = gsap.timeline({
      defaults: { ease: "none" },
      scrollTrigger: {
        trigger: intro,
        start: "top top",
        end: SCROLL_LENGTH,
        pin: true,
        scrub: 0.6,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        onRefresh: layout,
      },
    });

    // 1 → 2: el punto crece hasta mostrar el logo grande.
    tl.fromTo(
      marks,
      { scale: () => (from = dotWidth() / geo().big) },
      { scale: 1, duration: 1, ease: zoomEase },
      0
    );
    tl.to(hint, { opacity: 0, duration: 0.15 }, 0);

    // 2 → 3: la línea terracota se dibuja de arriba hacia abajo.
    tl.fromTo(cut, { scaleX: 0 }, { scaleX: 1, duration: 0.4, ease: "power2.inOut" }, 1.05);

    // 3 → 4: las mitades salen en direcciones opuestas (perpendicular al corte).
    const out = (sign) => ({
      x: () => sign * geo().n.x * geo().diag,
      y: () => sign * geo().n.y * geo().diag,
      duration: 0.9,
      ease: "power3.inOut",
      force3D: true,
    });
    tl.to(a, out(-1), 1.5);
    tl.to(b, out(1), 1.5);
    tl.to(cut, { opacity: 0, duration: 0.2 }, 1.5);

    // 4 → 5: mientras las mitades se abren, el título se revela de arriba
    // hacia abajo (clip-path) y después llegan el texto y los botones.
    const title = intro.querySelector(".intro__title");
    const lead = intro.querySelector(".intro__lead");
    const actions = intro.querySelector(".intro__actions");
    tl.fromTo(
      title,
      { clipPath: "inset(0% 0% 100% 0%)", y: 24 },
      { clipPath: "inset(0% 0% 0% 0%)", y: 0, duration: 0.5, ease: "power3.out" },
      1.85
    );
    tl.fromTo(lead, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.4, ease: "power2.out" }, 2.0);
    tl.fromTo(actions, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.35, ease: "power2.out" }, 2.08);

    tl.to({}, { duration: 0.15 }); // respiro antes de soltar la sección

    // Navegación con Tab: si el foco llega al texto antes de que termine el
    // intro, saltamos al final para que se vea lo que está enfocado.
    const onFocus = () => {
      const st = tl.scrollTrigger;
      if (st && st.progress < 0.99) window.scrollTo(0, st.end);
    };
    copy.addEventListener("focusin", onFocus);

    // Las fuentes cambian el layout: recalcular cuando terminan de cargar.
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => ScrollTrigger.refresh());
    }

    return () => {
      copy.removeEventListener("focusin", onFocus);
      cover.remove();
      intro.classList.remove("is-animated");
    };
  });

  function normalize(x, y) {
    const m = Math.hypot(x, y);
    return { x: x / m, y: y / m };
  }
})();
