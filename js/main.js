document.addEventListener("DOMContentLoaded", () => {
  const splashScreen = document.getElementById("splash-screen");
  const splashLogoWrap = document.getElementById("splash-logo-wrap");
  const mainApp = document.getElementById("main-app");
  const headerLogo = document.getElementById("header-logo");
  const vinicioVideo = document.getElementById("vinicio-video");
  const vfinalVideo = document.getElementById("vfinal-video");

  // 1. SECUENCIA DE PANTALLA DE CARGA (máx. 3 segundos) -> LOGO AL HEADER + FUNDIDO
  const finishSplash = () => {
    if (!splashScreen || splashScreen.classList.contains("done")) return;
    splashScreen.classList.add("done");

    // Mostrar app principal para calcular coordenadas del logo en el header
    mainApp.classList.add("revealed");

    if (splashLogoWrap && headerLogo) {
      const startRect = splashLogoWrap.getBoundingClientRect();
      const endRect = headerLogo.getBoundingClientRect();

      const deltaX = (endRect.left + endRect.width / 2) - (startRect.left + startRect.width / 2);
      const deltaY = (endRect.top + endRect.height / 2) - (startRect.top + startRect.height / 2);
      const scale = endRect.width / startRect.width;

      splashLogoWrap.style.transform = `translate(${deltaX}px, ${deltaY}px) scale(${scale})`;
    }

    setTimeout(() => {
      if (headerLogo) headerLogo.classList.add("visible");
      splashScreen.classList.add("fade-out");
      // Garantizar reproducción fluida de videos en bucle
      if (vinicioVideo) vinicioVideo.play().catch(() => {});
      if (vfinalVideo) vfinalVideo.play().catch(() => {});
    }, 650);
  };

  // Tiempo exacto <= 3 segundos (2.4s de exposición + 0.6s de transición = 3.0s total)
  setTimeout(finishSplash, 2400);

  // 2. CARGAR CATÁLOGO Y BOTONES DESDE BACKEND (GOOGLE DRIVE)
  const catalogGrid = document.getElementById("catalog-grid");
  const waMainBtn = document.getElementById("whatsapp-main-btn");
  const extraButtonsWrap = document.getElementById("dynamic-extra-buttons");

  const renderCatalog = (items) => {
    if (!catalogGrid) return;
    catalogGrid.innerHTML = items
      .map((item) => {
        // Regla: Si en el backend no se coloca precio (o viene vacío), NO aparece directamente
        const hasPrice = item.precio && String(item.precio).trim() !== "";
        const priceHtml = hasPrice
          ? `<span class="photo-price">${escapeHtml(item.precio)}</span>`
          : "";

        const subtitleHtml = item.subtitulo && String(item.subtitulo).trim() !== ""
          ? `<p class="photo-subtitle">${escapeHtml(item.subtitulo)}</p>`
          : "";

        return `
          <article class="photo-card">
            <div class="photo-thumb">
              <img src="${item.imagenUrl}" alt="${escapeHtml(item.titulo || 'Diseño de uñas')}" loading="lazy" />
            </div>
            <div class="photo-info">
              <h3 class="photo-title">${escapeHtml(item.titulo || '')}</h3>
              ${subtitleHtml}
              ${priceHtml}
            </div>
          </article>
        `;
      })
      .join("");
  };

  const renderLinks = (config) => {
    if (!config) return;
    const phone = (config.whatsapp || ROSITA_CONFIG.DEFAULT_WHATSAPP).replace(/\D/g, "");
    const label = config.waLabel || ROSITA_CONFIG.DEFAULT_WA_LABEL;
    const msg = encodeURIComponent(ROSITA_CONFIG.DEFAULT_WA_MSG);

    if (waMainBtn) {
      waMainBtn.href = `https://wa.me/${phone}?text=${msg}`;
      waMainBtn.querySelector("span:last-child").textContent = label;
    }

    if (extraButtonsWrap && Array.isArray(config.extraButtons)) {
      extraButtonsWrap.innerHTML = config.extraButtons
        .filter((b) => b.label && b.url)
        .map(
          (b) =>
            `<a href="${b.url}" target="_blank" rel="noopener noreferrer" class="btn-extra-link">${escapeHtml(b.label)}</a>`
        )
        .join("");
    }
  };

  const loadSiteData = async () => {
    // Respaldo inicial mientras conectas el Apps Script
    const fallbackItems = [
      {
        imagenUrl: "assets/LOGO_PNG.png",
        titulo: "Set Clásico Rosita",
        subtitulo: "Esmaltado semipermanente con brillo espejo",
        precio: "$15.00"
      },
      {
        imagenUrl: "assets/LOGO_PNG.png",
        titulo: "Diseño Personalizado",
        subtitulo: "Arte a mano alzada adaptado a tu estilo",
        precio: "" // Ejemplo sin precio: no se renderiza la etiqueta de precio
      }
    ];

    if (!ROSITA_CONFIG.APPS_SCRIPT_URL || ROSITA_CONFIG.APPS_SCRIPT_URL.includes("TU_DEPLOYMENT_ID")) {
      renderCatalog(fallbackItems);
      return;
    }

    try {
      const res = await fetch(`${ROSITA_CONFIG.APPS_SCRIPT_URL}?action=getPublicData`);
      const data = await res.json();
      if (data.ok) {
        renderCatalog(data.items && data.items.length ? data.items : fallbackItems);
        renderLinks(data.config);
      } else {
        renderCatalog(fallbackItems);
      }
    } catch (err) {
      console.warn("Cargando respaldo local:", err);
      renderCatalog(fallbackItems);
    }
  };

  loadSiteData();

  // 3. MODAL POLÍTICAS DE PRIVACIDAD
  const privacyModal = document.getElementById("privacy-modal");
  const openPrivacyBtn = document.getElementById("open-privacy-btn");
  const closePrivacyBtn = document.getElementById("close-privacy-btn");

  if (openPrivacyBtn && privacyModal) {
    openPrivacyBtn.addEventListener("click", () => privacyModal.classList.remove("hidden"));
  }
  if (closePrivacyBtn && privacyModal) {
    closePrivacyBtn.addEventListener("click", () => privacyModal.classList.add("hidden"));
  }
  if (privacyModal) {
    privacyModal.addEventListener("click", (e) => {
      if (e.target === privacyModal) privacyModal.classList.add("hidden");
    });
  }

  // Año footer
  const yearEl = document.getElementById("current-year");
  if (yearEl) yearEl.textContent = new Date().getFullYear();
});

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
