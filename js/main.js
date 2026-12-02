document.addEventListener("DOMContentLoaded", () => {
  const splashScreen = document.getElementById("splash-screen");
  const splashLogoWrap = document.getElementById("splash-logo-wrap");
  const mainApp = document.getElementById("main-app");
  const headerLogo = document.getElementById("header-logo");
  const vinicioVideo = document.getElementById("vinicio-video");
  const vfinalVideo = document.getElementById("vfinal-video");

  // 1. PANTALLA DE CARGA (<= 3 SEGUNDOS) -> VUELO DEL LOGO AL HEADER
  const finishSplash = () => {
    if (!splashScreen || splashScreen.classList.contains("done")) return;
    splashScreen.classList.add("done");

    mainApp.classList.add("revealed");

    if (splashLogoWrap && headerLogo) {
      const startRect = splashLogoWrap.getBoundingClientRect();
      const endRect = headerLogo.getBoundingClientRect();

      if (startRect.width > 0 && endRect.width > 0) {
        const deltaX = (endRect.left + endRect.width / 2) - (startRect.left + startRect.width / 2);
        const deltaY = (endRect.top + endRect.height / 2) - (startRect.top + startRect.height / 2);
        const scale = endRect.width / startRect.width;
        splashLogoWrap.style.transform = `translate(${deltaX}px, ${deltaY}px) scale(${scale})`;
      }
    }

    setTimeout(() => {
      if (headerLogo) headerLogo.classList.add("visible");
      splashScreen.classList.add("fade-out");
      if (vinicioVideo) vinicioVideo.play().catch(() => {});
      if (vfinalVideo) vfinalVideo.play().catch(() => {});
    }, 680);
  };

  // 2.2s de visualización del logo centrado + 0.7s de viaje al header = ~2.9s total
  setTimeout(finishSplash, 2200);

  // 2. SISTEMA DE PARTÍCULAS FLOTANTES (DESTELLOS Y PÉTALOS ROSAS)
  initFloatingParticles();

  // 3. CARGAR CATÁLOGO Y BOTONES DESDE BACKEND (GOOGLE DRIVE)
  const catalogGrid = document.getElementById("catalog-grid");
  const waMainBtn = document.getElementById("whatsapp-main-btn");
  const extraButtonsWrap = document.getElementById("dynamic-extra-buttons");

  const renderCatalog = (items) => {
    if (!catalogGrid) return;
    catalogGrid.innerHTML = items
      .map((item) => {
        // Si en el backend no se coloca precio, NO aparece directamente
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
        precio: ""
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
      renderCatalog(fallbackItems);
    }
  };

  loadSiteData();

  // 4. MODAL POLÍTICAS DE PRIVACIDAD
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

  const yearEl = document.getElementById("current-year");
  if (yearEl) yearEl.textContent = new Date().getFullYear();
});

function initFloatingParticles() {
  const canvas = document.getElementById("particles-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");

  let width = (canvas.width = window.innerWidth);
  let height = (canvas.height = window.innerHeight);

  window.addEventListener("resize", () => {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
  });

  const colors = [
    "rgba(216, 88, 126, 0.38)",
    "rgba(244, 154, 182, 0.45)",
    "rgba(247, 230, 210, 0.65)",
    "rgba(255, 192, 211, 0.5)"
  ];

  const count = width < 600 ? 22 : 34;
  const particles = Array.from({ length: count }, () => ({
    x: Math.random() * width,
    y: Math.random() * height,
    size: 2.5 + Math.random() * 4.5,
    speedY: -(0.22 + Math.random() * 0.45),
    driftX: (Math.random() - 0.5) * 0.35,
    angle: Math.random() * Math.PI * 2,
    spin: (Math.random() - 0.5) * 0.02,
    type: Math.random() > 0.45 ? "sparkle" : "dot",
    color: colors[Math.floor(Math.random() * colors.length)]
  }));

  function drawSparkle(x, y, r, rot, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      ctx.lineTo(Math.cos(a) * r * 1.4, Math.sin(a) * r * 1.4);
      ctx.lineTo(Math.cos(a + Math.PI / 4) * r * 0.42, Math.sin(a + Math.PI / 4) * r * 0.42);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function animate() {
    ctx.clearRect(0, 0, width, height);
    for (const p of particles) {
      p.y += p.speedY;
      p.x += p.driftX + Math.sin(p.angle) * 0.15;
      p.angle += p.spin;

      if (p.y < -12) {
        p.y = height + 12;
        p.x = Math.random() * width;
      }
      if (p.x < -12) p.x = width + 12;
      if (p.x > width + 12) p.x = -12;

      if (p.type === "sparkle") {
        drawSparkle(p.x, p.y, p.size, p.angle, p.color);
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * 0.65, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    requestAnimationFrame(animate);
  }

  animate();
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
