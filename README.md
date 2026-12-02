# Otro Chaco — Diario Digital · V1

Adaptación de la base Nuevo Chaco V7 + parches V7.1/V7.2 y accesos de redes del 1/12. Identidad visual propia: azul Francia #0055A4, azul profundo #07366B, verde #16833F y papel #F7F3EB. Logotipo editorial SVG y favicon nuevos. Se conserva la arquitectura de publicación estática, redacción rápida, RSS, comunidad, clasificados, radio continua y APIs de Pages.

## 1. GitHub y Cloudflare Pages

1. Crear un repositorio **nuevo** (por ejemplo `otro-chaco-web`). Subir el contenido del ZIP a su raíz, incluida `.github/workflows/sync.yml`. No subirlo al repositorio de Nuevo Chaco.
2. En Cloudflare Pages, crear un proyecto nuevo conectado a ese repositorio. Framework: None; Build command: `npm run build`; Build output directory: `public`; Root directory: dejar vacío; Node: 22 (`NODE_VERSION=22`). Pages Functions se encuentra en `functions/`.
3. El sitio inicialmente no contiene artículos: no se copiaron publicaciones, imágenes, usuarios, claves ni cuentas de redes de Nuevo Chaco. Después de instalar el backend, sincronizar contenido real. Las referencias de imágenes antiguas de Otro Chaco en Netlify se pueden recuperar cuando estén disponibles, sin garantía de recuperación.

## 2. Backend independiente de Google Apps Script

Crear un proyecto Apps Script **nuevo**. Copiar los archivos `APPS_SCRIPT/Code.gs` y `APPS_SCRIPT/RadioOtroChaco.gs` en dos archivos de script del proyecto. Zona horaria: America/Argentina/Buenos_Aires.

En Configuración del proyecto → Propiedades de la secuencia de comandos, crear:

- `OC_ADMIN_EMAIL`: correo administrador propio.
- `OC_ADMIN_PASSWORD`: contraseña nueva de al menos 12 caracteres.
- `OC_GITHUB_OWNER`: propietario del repositorio nuevo.
- `OC_GITHUB_REPO`: nombre del repositorio nuevo.
- `OC_GITHUB_BRANCH`: `main`.
- `OC_GITHUB_TOKEN`: token limitado al repositorio nuevo, con permisos Contents y Actions de lectura/escritura. Nunca colocarlo en el código ni en GitHub público.

Ejecutar `instalarOtroChaco` y autorizar. Se crea una hoja independiente, administrador, categorías, seis RSS iniciales, disparadores de importación cada tres horas y caducidad cada hora. La instalación genera `OC_EXPORT_KEY` y claves internas. No copiar los IDs ni las claves de Nuevo Chaco. Revisar que los RSS respondan con `diagnosticarSeisRSS`; ajustar límites y fuentes desde Redacción. No se garantiza que fuentes externas respondan.

Ejecutar `instalarRadioOtroChaco`: crea carpetas independientes en Drive y el disparador de sincronización. Habilitar API de Drive si se requiere en el proyecto asociado. Agregar MP3 autorizados a las carpetas de destacados y aleatorios, y ejecutar `sincronizarRadioOtroChaco`. La cortina oficial «La hora oficial», proporcionada por el usuario, se incluye íntegra en `public/audio/otro-chaco-apertura.mp3` (aproximadamente 63 segundos). Suena durante la sintonización y la carga de bloques destacados; la transición a la programación puede interrumpir su reproducción antes de terminar. El navegador puede exigir interacción para iniciar audio.

Implementar como aplicación web (ejecutar como propietario, acceso Cualquier persona). Copiar la URL `/exec`.

## 3. Conectar los servicios

- Cloudflare Pages → Settings → Variables and Secrets: `GAS_WEBAPP_URL` = URL `/exec` del Apps Script de Otro Chaco. Guardar y volver a desplegar.
- GitHub → Settings → Secrets and variables → Actions → Repository secrets: `GAS_WEBAPP_URL` y `GAS_EXPORT_KEY` (valor de `OC_EXPORT_KEY`). Habilitar Actions y permisos de escritura para el workflow, si están restringidos.
- Ingresar en `/admin/` con el administrador creado. En Ajustes establecer `siteUrl` en el dominio definitivo de Pages y el correo público. Guardar. Revisar política de privacidad y datos de contacto antes de difundir el sitio.
- Ejecutar `procesarRSSProgramado` para importar contenido y `solicitarPublicacion` o ejecutar el workflow manualmente desde Actions. La sincronización está programada cada tres horas; los tiempos de GitHub y Apps Script no son exactos.
- Verificar `/api/health`, portada, redacción, publicación, fotos, radio y cinta. Los accesos sociales aparecen deshabilitados hasta cargar direcciones propias. Automatización de Instagram/Facebook no incluida en este paquete.

## 4. Verificación local

Con Node 22: `npm run build` y `npm test`. Las pruebas unitarias incluyen compilación, seguridad, backend simulado y radio. No equivalen a pruebas en la cuenta real de Google, Cloudflare o GitHub. Los scripts de prueba de navegador heredados necesitan una muestra con artículos y dependencias Playwright; no ejecutar sobre una base de producción.

No se ha realizado ningún cambio ni despliegue en los repositorios existentes.
