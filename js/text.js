/* ==========================================================================
   VM Estudio · animaciones de texto y detalles
   --------------------------------------------------------------------------
   Cada lugar tiene UN efecto propio (nada de "todo aparece desde abajo"):

   - Títulos de sección: cada línea sube desde detrás de una máscara.
   - Frase de "El estudio": se ilumina palabra por palabra mientras se lee.
   - Cómo trabajamos: las rayas se dibujan en orden, como una secuencia.
   - Proyectos: los dibujos se revelan de abajo hacia arriba (clip-path).
   - Banda de texto: el grosor de la letra pasa de fino a grueso con el scroll.
   - Contacto: el título entra línea por línea después de la línea terracota.

   Todo corre una sola vez (salvo la frase, que va atada al scroll), sólo usa
   transform, opacity y clip-path, y no se ejecuta con "reducir movimiento":
   en ese caso, o sin JS, el texto se ve completo desde el principio.
   ========================================================================== */

(() => {
  if (!window.gsap || !window.ScrollTrigger || !window.SplitText) return;

  gsap.registerPlugin(ScrollTrigger, SplitText);

  const mm = gsap.matchMedia();

  mm.add("(prefers-reduced-motion: no-preference)", () => {
    /* ---- Títulos de sección: líneas con máscara ---- */

    gsap.utils.toArray(".section__title").forEach((title) => {
      SplitText.create(title, {
        type: "lines",
        mask: "lines",
        autoSplit: true, // vuelve a partir si cambian las fuentes o el ancho
        onSplit: (self) =>
          gsap.from(self.lines, {
            yPercent: 110,
            duration: 0.9,
            ease: "power3.out",
            stagger: 0.08,
            scrollTrigger: { trigger: title, start: "top 88%", once: true },
          }),
      });
    });

    /* ---- Frase de El estudio: palabra por palabra, atada al scroll ---- */

    const statement = document.querySelector(".studio__statement");
    if (statement) {
      const split = SplitText.create(statement, { type: "words" });
      gsap.fromTo(
        split.words,
        { opacity: 0.22 },
        {
          opacity: 1,
          ease: "none",
          stagger: 0.05,
          scrollTrigger: {
            trigger: statement,
            start: "top 82%",
            end: "bottom 52%",
            scrub: 0.4,
          },
        }
      );
    }

    /* ---- Cómo trabajamos: cada raya se dibuja y aparece su paso ---- */

    const steps = gsap.utils.toArray(".step");
    if (steps.length) {
      const tl = gsap.timeline({
        scrollTrigger: { trigger: ".steps", start: "top 82%", once: true },
      });
      steps.forEach((step, i) => {
        const at = i * 0.16; // la secuencia se lee de izquierda a derecha
        const rule = step.querySelector(".step__rule");
        const content = step.querySelectorAll(".step__num, .step__name, .step__text");
        tl.fromTo(rule, { scaleX: 0 }, { scaleX: 1, duration: 0.55, ease: "power2.inOut" }, at);
        tl.fromTo(
          content,
          { opacity: 0, y: 8 },
          { opacity: 1, y: 0, duration: 0.45, ease: "power2.out", stagger: 0.04 },
          at + 0.22
        );
      });
    }

    /* ---- Proyectos: los dibujos se revelan desde abajo ---- */

    const media = gsap.utils.toArray(".project-card__media");
    gsap.set(media, { clipPath: "inset(100% 0% 0% 0%)" });
    ScrollTrigger.batch(media, {
      start: "top 90%",
      once: true,
      onEnter: (batch) =>
        gsap.to(batch, {
          clipPath: "inset(0% 0% 0% 0%)",
          duration: 0.9,
          ease: "power3.inOut",
          stagger: { amount: 0.24, ease: "power2.out" }, // pausas que se acortan
        }),
    });

    // Al filtrar cambian las posiciones: recalcular para que las tarjetas
    // que vuelven a aparecer se revelen en su lugar.
    const onFilter = (e) => {
      if (e.target.closest("[data-filter]")) requestAnimationFrame(() => ScrollTrigger.refresh());
    };
    document.addEventListener("click", onFilter);

    /* ---- Banda de texto: el grosor acompaña el scroll ----
       Única excepción a "sólo transform/opacity": el grosor de la letra.
       Se limita a esta banda y sólo mientras está en pantalla. */

    const track = document.querySelector(".marquee__track");
    if (track) {
      gsap.fromTo(
        track,
        { "--wght": 250 },
        {
          "--wght": 800,
          ease: "none",
          scrollTrigger: { trigger: ".marquee", start: "top bottom", end: "bottom top", scrub: 0.5 },
        }
      );
    }

    /* ---- Contacto: el título entra después de la línea terracota ---- */

    const contactTitle = document.querySelector(".contact__title");
    if (contactTitle) {
      SplitText.create(contactTitle, {
        type: "lines",
        mask: "lines",
        autoSplit: true,
        onSplit: (self) =>
          gsap.from(self.lines, {
            yPercent: 110,
            duration: 1,
            delay: 0.35, // la línea arranca primero
            ease: "power3.out",
            stagger: 0.1,
            scrollTrigger: { trigger: ".contact", start: "top 70%", once: true },
          }),
      });
    }

    return () => document.removeEventListener("click", onFilter);
  });
})();
