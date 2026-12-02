document.addEventListener("DOMContentLoaded", () => {
  const loginSection = document.getElementById("login-section");
  const dashboardSection = document.getElementById("dashboard-section");
  const loginForm = document.getElementById("login-form");
  const loginStatus = document.getElementById("login-status");
  const logoutBtn = document.getElementById("logout-btn");

  const STORAGE_KEY = "rosita_admin_pass";
  const CACHE_STORAGE_KEY = "rosita_catalog_cache_v1";
  let sessionPassword = sessionStorage.getItem(STORAGE_KEY) || "";
  let currentItems = [];
  let currentConfig = {};

  const getScriptUrl = () => (typeof ROSITA_CONFIG !== "undefined" && ROSITA_CONFIG.APPS_SCRIPT_URL || "").trim();

  // Sincroniza caché local del sitio público para que al volver a index.html se refleje al instante
  const syncPublicCache = (items, config) => {
    try {
      if (Array.isArray(items)) currentItems = items;
      if (config && typeof config === "object") currentConfig = config;
      localStorage.setItem(
        CACHE_STORAGE_KEY,
        JSON.stringify({
          items: currentItems,
          config: currentConfig,
          savedAt: Date.now()
        })
      );
    } catch (e) {}
  };

  const resolveAdminThumbUrl = (rawUrl) => {
    const clean = String(rawUrl || "").trim();
    if (!clean) return "assets/LOGO_PNG.png";
    const m1 = clean.match(/\/d\/([a-zA-Z0-9_-]{15,})/);
    const m2 = clean.match(/[?&]id=([a-zA-Z0-9_-]{15,})/);
    const id = (m1 && m1[1]) || (m2 && m2[1]) || "";
    return id ? `https://lh3.googleusercontent.com/d/${id}=w400` : clean;
  };

  const callBackendPost = async (payload) => {
    const url = getScriptUrl();
    if (!url || url.includes("PEGA_AQUI") || url.includes("TU_DEPLOYMENT_ID")) {
      throw new Error("Falta configurar APPS_SCRIPT_URL en js/config.js");
    }

    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "text/plain;charset=utf-8"
      },
      body: JSON.stringify({
        ...payload,
        password: sessionPassword
      })
    });

    return await res.json();
  };

  const setStatus = (el, msg, isError = false) => {
    if (!el) return;
    el.textContent = msg;
    el.className = "status-msg " + (msg ? (isError ? "error" : "ok") : "");
  };

  // Renderizar tarjetas en el panel
  const renderAdminItems = (items) => {
    const listEl = document.getElementById("admin-items-list");
    const countEl = document.getElementById("items-count");
    if (countEl) countEl.textContent = Array.isArray(items) ? items.length : 0;
    if (!listEl) return;

    if (!Array.isArray(items) || items.length === 0) {
      listEl.innerHTML = `<p class="hint-text">Aún no hay tarjetas publicadas.</p>`;
      return;
    }

    listEl.innerHTML = items
      .map((item) => {
        const title = item.titulo ? escapeHtml(item.titulo) : "<em>Sin título</em>";
        const formattedPrice = formatPriceDisplay(item.precio);
        const price = formattedPrice ? ` · <strong>${escapeHtml(formattedPrice)}</strong>` : "";
        const desc = item.subtitulo ? `<br><small style="color:#66585d;">${escapeHtml(item.subtitulo)}</small>` : "";
        const thumbUrl = escapeHtml(resolveAdminThumbUrl(item.imagenUrl));
        const rawFallback = escapeHtml(item.imagenUrl || "assets/LOGO_PNG.png");
        return `
          <div class="admin-item-row">
            <img src="${thumbUrl}" onerror="this.onerror=null;this.src='${rawFallback}'" referrerpolicy="no-referrer" alt="Miniatura" />
            <div class="admin-item-meta">
              <div>${title}${price}</div>
              ${desc}
            </div>
            <button type="button" class="btn-delete-item" data-delete-item="${escapeHtml(item.id)}">Quitar</button>
          </div>
        `;
      })
      .join("");
  };

  // Renderizar configuración de WhatsApp y botones extra
  const renderAdminConfig = (config) => {
    if (!config) return;
    const phoneInput = document.getElementById("wa-phone");
    const labelInput = document.getElementById("wa-label");
    const msgInput = document.getElementById("wa-msg");
    const btnsList = document.getElementById("admin-buttons-list");

    if (phoneInput) phoneInput.value = config.whatsapp || "";
    if (labelInput) labelInput.value = config.waLabel || "AGENDAR POR WHATSAPP";
    if (msgInput) msgInput.value = config.waMsg || "";

    if (!btnsList) return;
    const buttons = Array.isArray(config.extraButtons) ? config.extraButtons : [];
    if (buttons.length === 0) {
      btnsList.innerHTML = `<p class="hint-text">No hay botones extra agregados.</p>`;
      return;
    }

    btnsList.innerHTML = buttons
      .map(
        (b) => `
        <div class="btn-row-admin">
          <div class="btn-row-info">
            <strong>${escapeHtml(b.label)}</strong>
            <small>${escapeHtml(b.url)}</small>
          </div>
          <button type="button" class="btn-delete-item" data-delete-btn="${escapeHtml(b.id)}">Quitar</button>
        </div>
      `
      )
      .join("");
  };

  const openDashboard = (data) => {
    loginSection.classList.add("hidden");
    dashboardSection.classList.remove("hidden");
    const items = data.items || [];
    const config = data.config || {};
    syncPublicCache(items, config);
    renderAdminItems(items);
    renderAdminConfig(config);
  };

  // 1. INICIO DE SESIÓN
  if (loginForm) {
    loginForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const passInput = document.getElementById("admin-pass-input");
      const loginBtn = document.getElementById("login-btn");
      sessionPassword = passInput.value;

      loginBtn.disabled = true;
      setStatus(loginStatus, "Verificando acceso...");

      try {
        const data = await callBackendPost({ action: "login" });
        if (data.ok) {
          sessionStorage.setItem(STORAGE_KEY, sessionPassword);
          setStatus(loginStatus, "");
          openDashboard(data);
        } else {
          sessionPassword = "";
          setStatus(loginStatus, data.error || "Contraseña incorrecta.", true);
        }
      } catch (err) {
        setStatus(loginStatus, err.message || "Error de conexión con Apps Script.", true);
      } finally {
        loginBtn.disabled = false;
      }
    });
  }

  // Auto-login si ya hay sesión en la pestaña actual
  if (sessionPassword) {
    callBackendPost({ action: "login" })
      .then((data) => {
        if (data.ok) openDashboard(data);
      })
      .catch(() => {});
  }

  if (logoutBtn) {
    logoutBtn.addEventListener("click", () => {
      sessionStorage.removeItem(STORAGE_KEY);
      sessionPassword = "";
      dashboardSection.classList.add("hidden");
      loginSection.classList.remove("hidden");
    });
  }

  // Vista previa de foto seleccionada
  const photoInput = document.getElementById("item-photo");
  const previewBox = document.getElementById("photo-preview-box");
  const previewImg = document.getElementById("photo-preview-img");

  if (photoInput) {
    photoInput.addEventListener("change", () => {
      const file = photoInput.files && photoInput.files[0];
      if (!file) {
        previewBox.style.display = "none";
        return;
      }
      const reader = new FileReader();
      reader.onload = (ev) => {
        previewImg.src = ev.target.result;
        previewBox.style.display = "block";
      };
      reader.readAsDataURL(file);
    });
  }

  // 2. PUBLICAR NUEVA TARJETA
  const addItemForm = document.getElementById("add-item-form");
  const addItemStatus = document.getElementById("add-item-status");

  if (addItemForm) {
    addItemForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const file = photoInput.files && photoInput.files[0];
      if (!file) {
        setStatus(addItemStatus, "Selecciona una foto primero.", true);
        return;
      }

      const submitBtn = document.getElementById("add-item-btn");
      submitBtn.disabled = true;
      setStatus(addItemStatus, "Optimizando foto y subiendo a Drive...");

      try {
        const compressedDataUrl = await compressImageToDataUrl(file, 1200, 0.86);
        const titulo = document.getElementById("item-title").value.trim();
        const subtitulo = document.getElementById("item-subtitle").value.trim();
        const rawPrecio = document.getElementById("item-price").value.trim();
        const precio = formatPriceForSheets(rawPrecio);

        const data = await callBackendPost({
          action: "addItem",
          titulo,
          subtitulo,
          precio,
          imageBase64: compressedDataUrl,
          fileName: file.name.replace(/\.[^.]+$/, "") + ".jpg",
          mimeType: "image/jpeg"
        });

        if (data.ok) {
          const items = data.items || [];
          syncPublicCache(items, null);
          renderAdminItems(items);
          addItemForm.reset();
          previewBox.style.display = "none";
          setStatus(addItemStatus, "¡Tarjeta publicada correctamente!");
        } else {
          setStatus(addItemStatus, data.error || "No se pudo guardar.", true);
        }
      } catch (err) {
        setStatus(addItemStatus, err.message || "Error al subir la tarjeta.", true);
      } finally {
        submitBtn.disabled = false;
      }
    });
  }

  // 3. QUITAR TARJETA O QUITAR BOTÓN EXTRA (DELEGACIÓN DE EVENTOS)
  document.addEventListener("click", async (e) => {
    const delItemBtn = e.target.closest("[data-delete-item]");
    if (delItemBtn) {
      const id = delItemBtn.getAttribute("data-delete-item");
      delItemBtn.disabled = true;
      delItemBtn.textContent = "Quitando...";
      try {
        const data = await callBackendPost({ action: "deleteItem", id });
        if (data.ok) {
          const items = data.items || [];
          syncPublicCache(items, null);
          renderAdminItems(items);
        } else {
          delItemBtn.disabled = false;
          delItemBtn.textContent = "Quitar";
          alert(data.error || "No se pudo eliminar.");
        }
      } catch (err) {
        delItemBtn.disabled = false;
        delItemBtn.textContent = "Quitar";
        alert(err.message || "Error al eliminar.");
      }
      return;
    }

    const delExtraBtn = e.target.closest("[data-delete-btn]");
    if (delExtraBtn) {
      const id = delExtraBtn.getAttribute("data-delete-btn");
      delExtraBtn.disabled = true;
      delExtraBtn.textContent = "Quitando...";
      try {
        const data = await callBackendPost({ action: "deleteButton", id });
        if (data.ok) {
          const config = data.config || {};
          syncPublicCache(null, config);
          renderAdminConfig(config);
        } else {
          delExtraBtn.disabled = false;
          delExtraBtn.textContent = "Quitar";
          alert(data.error || "No se pudo quitar el botón.");
        }
      } catch (err) {
        delExtraBtn.disabled = false;
        delExtraBtn.textContent = "Quitar";
        alert(err.message || "Error al quitar botón.");
      }
    }
  });

  // 4. GUARDAR WHATSAPP PRINCIPAL
  const waForm = document.getElementById("wa-form");
  const waStatus = document.getElementById("wa-status");

  if (waForm) {
    waForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const saveBtn = document.getElementById("save-wa-btn");
      saveBtn.disabled = true;
      setStatus(waStatus, "Guardando cambios...");

      try {
        const data = await callBackendPost({
          action: "saveWhatsapp",
          whatsapp: document.getElementById("wa-phone").value.trim(),
          waLabel: document.getElementById("wa-label").value.trim(),
          waMsg: document.getElementById("wa-msg").value.trim()
        });
        if (data.ok) {
          const config = data.config || {};
          syncPublicCache(null, config);
          renderAdminConfig(config);
          setStatus(waStatus, "¡Botón de WhatsApp actualizado!");
        } else {
          setStatus(waStatus, data.error || "Error al guardar.", true);
        }
      } catch (err) {
        setStatus(waStatus, err.message || "Error de conexión.", true);
      } finally {
        saveBtn.disabled = false;
      }
    });
  }

  // 5. AGREGAR BOTÓN EXTRA CON LINK
  const addBtnForm = document.getElementById("add-btn-form");
  const extraBtnStatus = document.getElementById("extra-btn-status");

  if (addBtnForm) {
    addBtnForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const btn = document.getElementById("add-extra-btn");
      btn.disabled = true;
      setStatus(extraBtnStatus, "Agregando botón...");

      try {
        const data = await callBackendPost({
          action: "addButton",
          label: document.getElementById("extra-btn-label").value.trim(),
          url: document.getElementById("extra-btn-url").value.trim()
        });
        if (data.ok) {
          const config = data.config || {};
          syncPublicCache(null, config);
          renderAdminConfig(config);
          addBtnForm.reset();
          setStatus(extraBtnStatus, "¡Botón agregado!");
        } else {
          setStatus(extraBtnStatus, data.error || "Error al agregar.", true);
        }
      } catch (err) {
        setStatus(extraBtnStatus, err.message || "Error de conexión.", true);
      } finally {
        btn.disabled = false;
      }
    });
  }

  // 6. CAMBIAR CONTRASEÑA
  const passForm = document.getElementById("pass-form");
  const passStatus = document.getElementById("pass-status");

  if (passForm) {
    passForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const newPassword = document.getElementById("new-pass-input").value.trim();
      const btn = document.getElementById("save-pass-btn");
      btn.disabled = true;
      setStatus(passStatus, "Actualizando contraseña...");

      try {
        const data = await callBackendPost({
          action: "changePassword",
          newPassword
        });
        if (data.ok) {
          sessionPassword = newPassword;
          sessionStorage.setItem(STORAGE_KEY, newPassword);
          passForm.reset();
          setStatus(passStatus, "¡Contraseña actualizada!");
        } else {
          setStatus(passStatus, data.error || "No se pudo cambiar.", true);
        }
      } catch (err) {
        setStatus(passStatus, err.message || "Error de conexión.", true);
      } finally {
        btn.disabled = false;
      }
    });
  }
});

/**
 * Redimensiona y comprime la imagen antes de enviarla a Apps Script
 * para que la subida desde celular sea rápida y nítida.
 */
function compressImageToDataUrl(file, maxSide = 1200, quality = 0.86) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("No se pudo leer la imagen."));
    reader.onload = (e) => {
      const img = new Image();
      img.onerror = () => reject(new Error("Archivo de imagen inválido."));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxSide || height > maxSide) {
          if (width > height) {
            height = Math.round((height * maxSide) / width);
            width = maxSide;
          } else {
            width = Math.round((width * maxSide) / height);
            height = maxSide;
          }
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  });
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

  // Detectar si es un valor numérico con o sin símbolo $, punto o coma decimal
  const numericCandidate = clean.replace(/^\$\s*/, "").replace(/,/g, ".");
  if (/^\d+(?:\.\d+)?$/.test(numericCandidate)) {
    const num = parseFloat(numericCandidate);
    if (!Number.isNaN(num)) {
      return "$" + num.toFixed(2);
    }
  }

  // Si contiene texto adicional pero incluye un número sin $, anteponer $
  if (!clean.includes("$") && /^\d/.test(clean)) {
    return "$" + clean;
  }
  return clean;
}

function formatPriceForSheets(rawPrice) {
  const formatted = formatPriceDisplay(rawPrice);
  if (!formatted) return "";
  // El apóstrofe inicial fuerza a Google Sheets a guardar el texto exacto ($ y decimales)
  return "'" + formatted;
}
