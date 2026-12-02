document.addEventListener("DOMContentLoaded", () => {
  const loginView = document.getElementById("login-view");
  const dashboardView = document.getElementById("dashboard-view");
  const loginForm = document.getElementById("admin-login-form");
  const loginError = document.getElementById("login-error");
  const logoutBtn = document.getElementById("logout-btn");

  const TOKEN_KEY = "rosita_admin_token";

  const showDashboard = () => {
    loginView.classList.add("hidden");
    dashboardView.classList.remove("hidden");
    loadAdminData();
  };

  const showLogin = () => {
    sessionStorage.removeItem(TOKEN_KEY);
    dashboardView.classList.add("hidden");
    loginView.classList.remove("hidden");
  };

  if (sessionStorage.getItem(TOKEN_KEY)) {
    showDashboard();
  }

  // 1. AUTENTICACIÓN SEGURA CONTRA BACKEND (GAS)
  loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    loginError.textContent = "Verificando credenciales...";
    const user = document.getElementById("admin-user").value.trim();
    const pass = document.getElementById("admin-pass").value;

    try {
      const res = await fetch(ROSITA_CONFIG.APPS_SCRIPT_URL, {
        method: "POST",
        body: JSON.stringify({ action: "login", user, pass })
      });
      const data = await res.json();
      if (data.ok && data.token) {
        sessionStorage.setItem(TOKEN_KEY, data.token);
        loginError.textContent = "";
        showDashboard();
      } else {
        loginError.textContent = data.error || "Usuario o contraseña incorrectos.";
      }
    } catch (err) {
      loginError.textContent = "Error de conexión con el servidor.";
    }
  });

  logoutBtn.addEventListener("click", showLogin);

  // 2. SUBIR FOTO A GOOGLE DRIVE + METADATOS
  const uploadForm = document.getElementById("upload-item-form");
  const uploadStatus = document.getElementById("upload-status");

  uploadForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const fileInput = document.getElementById("item-image");
    const file = fileInput.files[0];
    if (!file) return;

    uploadStatus.className = "status-msg";
    uploadStatus.textContent = "Subiendo imagen a Google Drive...";

    const base64Data = await fileToBase64(file);

    const payload = {
      action: "addItem",
      token: sessionStorage.getItem(TOKEN_KEY),
      fileName: file.name,
      mimeType: file.type,
      base64: base64Data,
      titulo: document.getElementById("item-title").value.trim(),
      subtitulo: document.getElementById("item-subtitle").value.trim(),
      precio: document.getElementById("item-price").value.trim() // Si va vacío, no se muestra en la web
    };

    try {
      const res = await fetch(ROSITA_CONFIG.APPS_SCRIPT_URL, {
        method: "POST",
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (data.ok) {
        uploadStatus.className = "status-msg ok";
        uploadStatus.textContent = "¡Imagen guardada en Drive y publicada!";
        uploadForm.reset();
        loadAdminData();
      } else {
        uploadStatus.className = "status-msg error";
        uploadStatus.textContent = data.error || "No se pudo subir la imagen.";
      }
    } catch (err) {
      uploadStatus.className = "status-msg error";
      uploadStatus.textContent = "Error al conectar con el backend.";
    }
  });

  // 3. GUARDAR ENLACES Y BOTONES
  const linksForm = document.getElementById("links-form");
  const linksStatus = document.getElementById("links-status");
  let currentExtraButtons = [];

  linksForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    linksStatus.className = "status-msg";
    linksStatus.textContent = "Guardando enlaces...";

    const extraLabel = document.getElementById("extra-btn-label").value.trim();
    const extraUrl = document.getElementById("extra-btn-url").value.trim();
    if (extraLabel && extraUrl) {
      currentExtraButtons.push({ label: extraLabel, url: extraUrl });
    }

    const payload = {
      action: "saveConfig",
      token: sessionStorage.getItem(TOKEN_KEY),
      config: {
        whatsapp: document.getElementById("wa-number").value.trim(),
        waLabel: document.getElementById("wa-text").value.trim(),
        extraButtons: currentExtraButtons
      }
    };

    try {
      const res = await fetch(ROSITA_CONFIG.APPS_SCRIPT_URL, {
        method: "POST",
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (data.ok) {
        linksStatus.className = "status-msg ok";
        linksStatus.textContent = "Enlaces actualizados correctamente.";
        document.getElementById("extra-btn-label").value = "";
        document.getElementById("extra-btn-url").value = "";
      } else {
        linksStatus.className = "status-msg error";
        linksStatus.textContent = data.error || "Error al guardar enlaces.";
      }
    } catch (err) {
      linksStatus.className = "status-msg error";
      linksStatus.textContent = "Error de conexión.";
    }
  });

  // 4. LISTAR Y ELIMINAR PUBLICACIONES
  async function loadAdminData() {
    const listContainer = document.getElementById("admin-items-list");
    try {
      const res = await fetch(`${ROSITA_CONFIG.APPS_SCRIPT_URL}?action=getPublicData`);
      const data = await res.json();
      if (!data.ok) return;

      if (data.config) {
        document.getElementById("wa-number").value = data.config.whatsapp || "";
        document.getElementById("wa-text").value = data.config.waLabel || "AGENDAR CITA POR WHATSAPP";
        currentExtraButtons = data.config.extraButtons || [];
      }

      if (!data.items || !data.items.length) {
        listContainer.innerHTML = "<p>Aún no hay fotos publicadas.</p>";
        return;
      }

      listContainer.innerHTML = data.items
        .map(
          (item) => `
          <div class="admin-item-row">
            <img src="${item.imagenUrl}" alt="" />
            <div class="admin-item-meta">
              <strong>${item.titulo}</strong><br/>
              <small>${item.subtitulo || ""} ${item.precio ? "• " + item.precio : "(Sin precio)"}</small>
            </div>
            <button type="button" class="btn-delete-item" data-id="${item.id}">Eliminar</button>
          </div>
        `
        )
        .join("");

      listContainer.querySelectorAll(".btn-delete-item").forEach((btn) => {
        btn.addEventListener("click", async () => {
          if (!confirm("¿Eliminar esta publicación?")) return;
          const resDel = await fetch(ROSITA_CONFIG.APPS_SCRIPT_URL, {
            method: "POST",
            body: JSON.stringify({
              action: "deleteItem",
              token: sessionStorage.getItem(TOKEN_KEY),
              id: btn.dataset.id
            })
          });
          const delData = await resDel.json();
          if (delData.ok) loadAdminData();
        });
      });
    } catch (err) {
      listContainer.innerHTML = "<p>Conecta tu URL de Apps Script en js/config.js para administrar.</p>";
    }
  }
});

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result.split(",")[1]);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
