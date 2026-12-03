/* ==========================================================================
   VM Estudio · comportamiento general de la página
   - Menú del celular (abre/cierra, Escape, foco).
   - Encabezado y WhatsApp flotante: esperan a que termine el intro animado.
   - WhatsApp flotante: se esconde cuando Contacto está en pantalla.
   - Línea terracota de Contacto: se dibuja una vez al llegar.
   - Filtros de proyectos.
   - Banda de texto: botón de pausa y pausa fuera de pantalla.
   Todo lo demás de la página queda quieto a propósito.
   ========================================================================== */

(() => {
  const header = document.querySelector(".site-header");
  const toggle = document.querySelector(".site-header__toggle");
  const nav = document.getElementById("site-nav");
  const wa = document.querySelector(".wa-float");
  const contact = document.getElementById("contacto");
  const contactLine = document.querySelector(".contact__line");

  /* ---- Menú del celular ---- */

  const setOpen = (open) => {
    header.classList.toggle("is-open", open);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.textContent = open ? "Cerrar" : "Menú";
  };

  toggle.addEventListener("click", () => {
    setOpen(toggle.getAttribute("aria-expanded") !== "true");
  });

  // Elegir una sección cierra el menú.
  nav.addEventListener("click", (e) => {
    if (e.target.closest("a")) setOpen(false);
  });

  // Escape cierra y devuelve el foco al botón.
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && header.classList.contains("is-open")) {
      setOpen(false);
      toggle.focus();
    }
  });

  // Si el foco sale del encabezado con el menú abierto, se cierra.
  header.addEventListener("focusout", (e) => {
    if (header.classList.contains("is-open") && !header.contains(e.relatedTarget)) {
      setOpen(false);
    }
  });

  /* ---- Filtros de proyectos ---- */

  const filterButtons = document.querySelectorAll("[data-filter]");
  const projectCards = document.querySelectorAll(".project-card");
  const filterStatus = document.querySelector("[data-filter-status]");
  const projectGrid = document.querySelector(".project-grid");

  filterButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const value = btn.dataset.filter;
      filterButtons.forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));

      let shown = 0;
      projectCards.forEach((card) => {
        const match = value === "todos" || card.dataset.category === value;
        const wasHidden = card.hidden;
        card.hidden = !match;
        if (match) {
          shown += 1;
          card.classList.remove("is-in");
          if (wasHidden) {
            void card.offsetWidth; // reinicia el fundido
            card.classList.add("is-in");
          }
        }
      });

      if (projectGrid) projectGrid.scrollLeft = 0;
      if (filterStatus) {
        filterStatus.textContent = `${shown} ${shown === 1 ? "proyecto" : "proyectos"}`;
      }
    });
  });

  // En celular la grilla se desliza en horizontal: que también se pueda con teclado.
  const syncGridFocus = () => {
    if (!projectGrid) return;
    const scrolls = projectGrid.scrollWidth > projectGrid.clientWidth + 1;
    if (scrolls) {
      projectGrid.setAttribute("tabindex", "0");
      projectGrid.setAttribute("aria-label", "Proyectos, deslizá para ver más");
    } else {
      projectGrid.removeAttribute("tabindex");
      projectGrid.removeAttribute("aria-label");
    }
  };
  syncGridFocus();
  window.addEventListener("resize", syncGridFocus);

  /* ---- Banda de texto: pausar a pedido y cuando no está en pantalla ---- */

  const marquee = document.querySelector(".marquee");
  const marqueeToggle = document.querySelector(".marquee__toggle");
  if (marquee && marqueeToggle) {
    marqueeToggle.addEventListener("click", () => {
      const paused = marquee.classList.toggle("is-paused");
      marqueeToggle.setAttribute("aria-pressed", String(paused));
      marqueeToggle.textContent = paused ? "Reanudar" : "Pausar";
    });

    if ("IntersectionObserver" in window) {
      new IntersectionObserver(([entry]) => {
        marquee.classList.toggle("is-offscreen", !entry.isIntersecting);
      }).observe(marquee);
    }
  }

  if (!window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);

  /* ---- WhatsApp flotante: fuera de la vista en Contacto (vale siempre) ---- */

  ScrollTrigger.create({
    trigger: contact,
    start: "top 85%",
    end: "max",
    onToggle: (self) => wa.classList.toggle("is-away", self.isActive),
  });

  /* ---- Sólo con movimiento permitido ---- */

  const mm = gsap.matchMedia();

  mm.add("(prefers-reduced-motion: no-preference)", () => {
    const intro = document.querySelector(".intro");
    const animatedIntro = intro && intro.classList.contains("is-animated");

    // Encabezado y WhatsApp esperan a que el intro le dé paso al contenido.
    let reveal;
    if (animatedIntro) {
      header.classList.add("is-hidden");
      wa.classList.add("is-hidden");
      reveal = ScrollTrigger.create({
        trigger: "#estudio",
        start: "top 85%",
        end: "max",
        onToggle: (self) => {
          header.classList.toggle("is-hidden", !self.isActive);
          wa.classList.toggle("is-hidden", !self.isActive);
        },
      });
    }

    // La línea terracota de Contacto se dibuja una sola vez.
    contactLine.classList.add("is-ready");
    const draw = ScrollTrigger.create({
      trigger: contact,
      start: "top 70%",
      once: true,
      onEnter: () => contactLine.classList.add("is-drawn"),
    });

    return () => {
      reveal?.kill();
      draw.kill();
      header.classList.remove("is-hidden");
      wa.classList.remove("is-hidden");
      contactLine.classList.remove("is-ready", "is-drawn");
    };
  });
})();
