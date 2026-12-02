document.addEventListener("DOMContentLoaded", () => {
  const splashScreen = document.getElementById("splash-screen");
  const splashLogoWrap = document.getElementById("splash-logo-wrap");
  const mainApp = document.getElementById("main-app");
  const headerLogoSlot = document.getElementById("header-logo-slot");
  const headerLogo = document.getElementById("header-logo");
  const siteHeader = document.getElementById("site-header");
  const siteFooter = document.getElementById("site-footer");
  const vinicioVideo = document.getElementById("vinicio-video");
  const vfinalVideo = document.getElementById("vfinal-video");

  // Registrar Service Worker para pre-caché de recursos e imágenes
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  }

  // Asegurar reproducción de videos en navegadores móviles tras interacción
  const ensureVideosPlaying = () => {
    if (vinicioVideo && vinicioVideo.paused) vinicioVideo.play().catch(() => {});
    if (vfinalVideo && vfinalVideo.paused) vfinalVideo.play().catch(() => {});
  };
  document.addEventListener("touchstart", ensureVideosPlaying, { once: true, passive: true });
  document.addEventListener("scroll", ensureVideosPlaying, { once: true, passive: true });

  // Efecto de onda suave cuando el logo aterriza en el header
  const triggerLogoRipple = () => {
    if (!headerLogoSlot || !headerLogo) return;
    headerLogo.classList.add("visible", "landed-pulse");

    const wave1 = document.createElement("span");
    wave1.className = "logo-ripple-wave";
    const wave2 = document.createElement("span");
    wave2.className = "logo-ripple-wave wave-delay";

    headerLogoSlot.appendChild(wave1);
    headerLogoSlot.appendChild(wave2);

    setTimeout(() => {
      wave1.remove();
      wave2.remove();
      headerLogo.classList.remove("landed-pulse");
    }, 1600);
  };

  // 1. PANTALLA DE CARGA SUAVE -> DESPLAZAMIENTO AL HEADER + ONDA AL LLEGAR
  const finishSplash = () => {
    if (!splashScreen || splashScreen.classList.contains("done")) return;
    splashScreen.classList.add("done");
    splashScreen.style.pointerEvents = "none";

    if (mainApp) mainApp.classList.add("revealed");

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

    // Sincronizado con los 1.25s de vuelo suave para lanzar la onda justo al encajar
    setTimeout(() => {
      triggerLogoRipple();
      splashScreen.classList.add("fade-out");
      ensureVideosPlaying();
    }, 1150);
  };

  setTimeout(finishSplash, 2000);
  // Respaldo de seguridad por si la pestaña estuvo suspendida en segundo plano
  setTimeout(finishSplash, 3800);

  // 2. CONTRACCIÓN SUAVE DEL HEADER Y FOOTER AL NAVEGAR (SCROLL)
  let scrollTicking = false;
  const updateBarsOnScroll = () => {
    const y = window.scrollY || window.pageYOffset || 0;
    if (siteHeader) {
      if (y > 28) {
        siteHeader.classList.add("is-scrolled");
      } else {
        siteHeader.classList.remove("is-scrolled");
      }
    }
    if (siteFooter) {
      const docHeight = document.documentElement.scrollHeight;
      const winHeight = window.innerHeight;
      const nearBottom = y + winHeight >= docHeight - 60;
      if (y > 40 && !nearBottom) {
        siteFooter.classList.add("is-compact");
      } else {
        siteFooter.classList.remove("is-compact");
      }
    }
    scrollTicking = false;
  };

  window.addEventListener(
    "scroll",
    () => {
      if (!scrollTicking) {
        window.requestAnimationFrame(updateBarsOnScroll);
        scrollTicking = true;
      }
    },
    { passive: true }
  );

  // 3. SISTEMA DE PARTÍCULAS FLOTANTES
  initFloatingParticles();

  // 4. PRE-CACHÉ DE IMÁGENES + REVELADO SUAVE AL DESPLAZARSE
  const CACHE_STORAGE_KEY = "rosita_catalog_cache_v1";
  const catalogGrid = document.getElementById("catalog-grid");
  const waMainBtn = document.getElementById("whatsapp-main-btn");
  const extraButtonsWrap = document.getElementById("dynamic-extra-buttons");

  const extractDriveFileId = (url) => {
    if (!url) return "";
    const str = String(url);
    const m1 = str.match(/\/d\/([a-zA-Z0-9_-]{15,})/);
    if (m1) return m1[1];
    const m2 = str.match(/[?&]id=([a-zA-Z0-9_-]{15,})/);
    if (m2) return m2[1];
    return "";
  };

  const buildImageFallbacks = (rawUrl) => {
    const clean = String(rawUrl || "").trim();
    if (!clean) return ["assets/LOGO_PNG.png"];
    const id = extractDriveFileId(clean);
    if (!id) return [clean];
    const candidates = [
      `https://lh3.googleusercontent.com/d/${id}=w1200`,
      `https://drive.google.com/thumbnail?id=${id}&sz=w1200`,
      `https://lh3.googleusercontent.com/d/${id}=s1000`,
      clean
    ];
    return Array.from(new Set(candidates));
  };

  // Precarga proactiva en memoria del navegador desde el primer instante
  const preloadCatalogImages = (items) => {
    if (!Array.isArray(items)) return;
    items.forEach((item) => {
      const urls = buildImageFallbacks(item.imagenUrl);
      if (!urls[0]) return;
      const preImg = new Image();
      preImg.referrerPolicy = "no-referrer";
      preImg.onerror = () => {
        if (urls[1]) {
          const retryImg = new Image();
          retryImg.referrerPolicy = "no-referrer";
          retryImg.src = urls[1];
        }
      };
      preImg.src = urls[0];
    });
  };

  // Observador suave para ir fundiendo cada tarjeta al hacer scroll
  const revealObserver =
    "IntersectionObserver" in window
      ? new IntersectionObserver(
          (entries, obs) => {
            entries.forEach((entry) => {
              if (entry.isIntersecting) {
                entry.target.classList.add("is-visible");
                obs.unobserve(entry.target);
              }
            });
          },
          {
            threshold: 0.08,
            rootMargin: "0px 0px -20px 0px"
          }
        )
      : null;

  const observeRevealElements = () => {
    document.querySelectorAll(".reveal-block, .photo-card.reveal-item").forEach((el) => {
      if (revealObserver) {
        revealObserver.observe(el);
      } else {
        el.classList.add("is-visible");
      }
    });
  };

  observeRevealElements();

  const renderCatalog = (items) => {
    if (!catalogGrid) return;
    if (!Array.isArray(items) || items.length === 0) {
      catalogGrid.innerHTML = "";
      return;
    }

    preloadCatalogImages(items);

    catalogGrid.innerHTML = items
      .map((item) => {
        const hasTitle = item.titulo && String(item.titulo).trim() !== "";
        const hasSubtitle = item.subtitulo && String(item.subtitulo).trim() !== "";
        const formattedPrice = formatPriceDisplay(item.precio);
        const hasPrice = formattedPrice !== "";

        const titleHtml = hasTitle
          ? `<h3 class="photo-title">${escapeHtml(item.titulo)}</h3>`
          : "";

        const subtitleHtml = hasSubtitle
          ? `<p class="photo-subtitle">${escapeHtml(item.subtitulo)}</p>`
          : "";

        const priceHtml = hasPrice
          ? `<span class="photo-price">${escapeHtml(formattedPrice)}</span>`
          : "";

        const infoBlockHtml =
          hasTitle || hasSubtitle || hasPrice
            ? `<div class="photo-info">${titleHtml}${subtitleHtml}${priceHtml}</div>`
            : "";

        const fallbacks = buildImageFallbacks(item.imagenUrl);
        const primaryUrl = escapeHtml(fallbacks[0] || item.imagenUrl || "assets/LOGO_PNG.png");
        const fallback1 = escapeHtml(fallbacks[1] || "");
        const fallback2 = escapeHtml(fallbacks[2] || "");
        const fallback3 = escapeHtml(fallbacks[3] || "");

        return `
          <article class="photo-card reveal-item">
            <div class="photo-thumb">
              <img
                src="${primaryUrl}"
                data-fb1="${fallback1}"
                data-fb2="${fallback2}"
                data-fb3="${fallback3}"
                data-attempt="0"
                alt="${escapeHtml(item.titulo || "Diseño Rosita Nail Salon")}"
                referrerpolicy="no-referrer"
                decoding="async"
              />
            </div>
            ${infoBlockHtml}
          </article>
        `;
      })
      .join("");

    // Manejo de carga y reintento automático en cadena para cada imagen
    catalogGrid.querySelectorAll(".photo-thumb img").forEach((img) => {
      const markLoaded = () => {
        if (img.parentElement) img.parentElement.classList.add("loaded");
      };

      if (img.complete && img.naturalWidth > 0) {
        markLoaded();
      } else {
        img.addEventListener("load", markLoaded, { once: true });
      }

      img.addEventListener("error", () => {
        const attempt = Number(img.dataset.attempt || "0");
        if (attempt === 0 && img.dataset.fb1) {
          img.dataset.attempt = "1";
          img.src = img.dataset.fb1;
        } else if (attempt <= 1 && img.dataset.fb2) {
          img.dataset.attempt = "2";
          img.src = img.dataset.fb2;
        } else if (attempt <= 2 && img.dataset.fb3) {
          img.dataset.attempt = "3";
          img.src = img.dataset.fb3;
        } else {
          markLoaded();
        }
      });
    });

    observeRevealElements();
  };

  const renderLinks = (config) => {
    if (!config) return;
    const phone = (config.whatsapp || ROSITA_CONFIG.DEFAULT_WHATSAPP).replace(/\D/g, "");
    const label = config.waLabel || ROSITA_CONFIG.DEFAULT_WA_LABEL;
    const msg = encodeURIComponent(config.waMsg || ROSITA_CONFIG.DEFAULT_WA_MSG);

    if (waMainBtn) {
      waMainBtn.href = `https://wa.me/${phone}?text=${msg}`;
      const spanLabel = waMainBtn.querySelector("span:last-child");
      if (spanLabel) spanLabel.textContent = label;
    }

    if (extraButtonsWrap && Array.isArray(config.extraButtons)) {
      extraButtonsWrap.innerHTML = config.extraButtons
        .filter((b) => b.label && b.url)
        .map(
          (b) =>
            `<a href="${escapeHtml(b.url)}" target="_blank" rel="noopener noreferrer" class="btn-extra-link">${escapeHtml(b.label)}</a>`
        )
        .join("");
    }
  };

  const readCachedData = () => {
    try {
      const raw = localStorage.getItem(CACHE_STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") return null;
      return parsed;
    } catch (e) {
      return null;
    }
  };

  const saveCachedData = (items, config) => {
    try {
      localStorage.setItem(
        CACHE_STORAGE_KEY,
        JSON.stringify({ items, config, savedAt: Date.now() })
      );
    } catch (e) {}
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

    // 1. Pintar al instante desde caché local si existe (evita espera fría de Apps Script)
    const cached = readCachedData();
    if (cached && Array.isArray(cached.items)) {
      renderCatalog(cached.items);
      if (cached.config) renderLinks(cached.config);
    }

    const scriptUrl = (typeof ROSITA_CONFIG !== "undefined" && ROSITA_CONFIG.APPS_SCRIPT_URL || "").trim();
    if (!scriptUrl || scriptUrl.includes("PEGA_AQUI") || scriptUrl.includes("TU_DEPLOYMENT_ID")) {
      if (!cached) renderCatalog(fallbackItems);
      return;
    }

    // 2. Actualizar en segundo plano desde Google Apps Script
    try {
      const res = await fetch(`${scriptUrl}?action=getPublicData&t=${Date.now()}`);
      const data = await res.json();
      if (data && data.ok) {
        const freshItems = Array.isArray(data.items) ? data.items : [];
        const cachedJson = cached ? JSON.stringify(cached.items) : "";
        const freshJson = JSON.stringify(freshItems);

        if (!cached || cachedJson !== freshJson) {
          renderCatalog(freshItems);
        }
        renderLinks(data.config);
        saveCachedData(freshItems, data.config);
      } else if (!cached) {
        renderCatalog(fallbackItems);
      }
    } catch (err) {
      if (!cached) renderCatalog(fallbackItems);
    }
  };

  loadSiteData();

  // 5. MODAL POLÍTICAS DE PRIVACIDAD
  const privacyModal = document.getElementById("privacy-modal");
  const openPrivacyBtn = document.getElementById("open-privacy-btn");
  const closePrivacyBtn = document.getElementById("close-privacy-btn");

  const openPrivacyModal = () => {
    if (!privacyModal) return;
    privacyModal.classList.remove("hidden");
    document.body.style.overflow = "hidden";
  };

  const closePrivacyModal = () => {
    if (!privacyModal) return;
    privacyModal.classList.add("hidden");
    document.body.style.overflow = "";
  };

  if (openPrivacyBtn) {
    openPrivacyBtn.addEventListener("click", openPrivacyModal);
  }
  if (closePrivacyBtn) {
    closePrivacyBtn.addEventListener("click", closePrivacyModal);
  }
  if (privacyModal) {
    privacyModal.addEventListener("click", (e) => {
      if (e.target === privacyModal) closePrivacyModal();
    });
  }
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
    "rgba(216, 88, 126, 0.36)",
    "rgba(244, 154, 182, 0.42)",
    "rgba(247, 230, 210, 0.62)",
    "rgba(255, 192, 211, 0.48)"
  ];

  const count = width < 600 ? 20 : 32;
  const particles = Array.from({ length: count }, () => ({
    x: Math.random() * width,
    y: Math.random() * height,
    size: 2.5 + Math.random() * 4.5,
    speedY: -(0.2 + Math.random() * 0.42),
    driftX: (Math.random() - 0.5) * 0.32,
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
      p.x += p.driftX + Math.sin(p.angle) * 0.14;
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

function formatPriceDisplay(rawPrice) {
  if (rawPrice === null || rawPrice === undefined) return "";
  let clean = String(rawPrice).replace(/^'+/, "").trim();
  if (!clean) return "";

  const numericCandidate = clean.replace(/^\$\s*/, "").replace(/,/g, ".");
  if (/^\d+(?:\.\d+)?$/.test(numericCandidate)) {
    const num = parseFloat(numericCandidate);
    if (!Number.isNaN(num)) {
      return "$" + num.toFixed(2);
    }
  }

  if (!clean.includes("$") && /^\d/.test(clean)) {
    return "$" + clean;
  }
  return clean;
}
