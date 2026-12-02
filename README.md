# 💅 Rosita Nail Salon — Sitio Web & Catálogo Dinámico

Sitio web oficial de **Rosita Nail Salon**, diseñado con estética editorial minimalista, animaciones fluidas, sistema de partículas flotantes, tipografía redondeada estilo *Matcha World*, catálogo dinámico conectado a Google Drive / Google Apps Script y optimización completa para **Google Search (SEO)**.

🌐 **Sitio en vivo:** [https://maualv1101-eng.github.io/ROSITA-NAIL-SALON/](https://maualv1101-eng.github.io/ROSITA-NAIL-SALON/)

---

## ✨ Características Principales

- **Pantalla de Carga Animada (`Splash Screen`):** Presentación del logotipo oficial con sombra retro que se desplaza suavemente hacia la barra superior (`header`) en menos de 3 segundos.
- **Videos Integrados en Bucle (`VINICIO.mp4` y `VFINAL.mp4`):** Reproducción automática silenciosa (`autoplay`, `loop`, `muted`, `playsinline`) sobre fondo blanco puro con degradados de fundido suaves.
- **Catálogo Dinámico en Una Columna:** Tarjetas editoriales responsivas que muestran fotografía, título, descripción y etiqueta de precio opcional (si no se define precio en el panel, la etiqueta se oculta automáticamente).
- **Contacto Directo por WhatsApp:** Botón flotante/compacto configurable desde el panel administrativo con mensaje predeterminado.
- **Panel de Administración (`admin.html`):** Gestión sencilla de fotografías, textos, precios y enlaces externos sincronizados con Google Apps Script y Google Drive.
- **SEO Técnico y Rastreo para Google:** Metadatos Open Graph, Twitter Cards, datos estructurados JSON-LD (`Schema.org/NailSalon`), `robots.txt`, `sitemap.xml` y `manifest.webmanifest`.

---

## 📁 Estructura del Repositorio

```text
ROSITA-NAIL-SALON/
├── index.html               # Página principal con SEO, Schema.org y estructura semántica
├── admin.html               # Panel de administración (excluido de Google mediante robots.txt)
├── robots.txt               # Reglas de rastreo para Googlebot, Googlebot-Image y Googlebot-Video
├── sitemap.xml              # Mapa del sitio XML para indexación rápida en Google Search Console
├── manifest.webmanifest     # Manifiesto web para dispositivos móviles y navegadores
├── .nojekyll                # Desactiva procesamiento Jekyll en GitHub Pages para carga directa
├── README.md                # Documentación oficial del proyecto
├── assets/
│   ├── LOGO_PNG.png         # Logotipo oficial e ícono principal
│   ├── VINICIO.mp4          # Video animado de bienvenida
│   └── VFINAL.mp4           # Video animado de cierre
├── css/
│   └── styles.css           # Hoja de estilos principal (fondo blanco, 1 columna, tipografía)
└── js/
    ├── config.js            # URL de implementación de Google Apps Script y valores por defecto
    └── main.js              # Animación splash, partículas en canvas y renderizado del catálogo
```

---

## 🔍 Guía Rápida para Indexar en Google Search Console

1. **Verifica que todos los archivos estén en la rama principal (`main`)** del repositorio en GitHub y publicados en **GitHub Pages**.
2. Entra a **[Google Search Console](https://search.google.com/search-console)** e inicia sesión con tu cuenta de Google.
3. Selecciona **Añadir propiedad** → tipo **Prefijo de la URL** y escribe exactamente:
   ```text
   https://maualv1101-eng.github.io/ROSITA-NAIL-SALON/
   ```
4. Verifica la propiedad (puedes usar la etiqueta HTML o Google Analytics si ya lo tienes vinculado).
5. En el menú lateral izquierdo, entra a **Sitemaps**, escribe `sitemap.xml` y haz clic en **Enviar**.
6. Usa la barra superior **Inspección de URLs**, pega tu enlace principal y pulsa **Solicitar indexación** para que Googlebot rastree el sitio de inmediato.

---

## ⚙️ Personalización y Backend

- Para actualizar el número de WhatsApp o la URL del servidor de **Google Apps Script**, edita el archivo `js/config.js`.
- La página `admin.html` está bloqueada en `robots.txt` (`Disallow: /admin.html`) y marcada con `rel="nofollow"` para mantener el panel privado fuera de los resultados públicos de búsqueda.

---

© **Rosita Nail Salon** — Todos los derechos reservados.
