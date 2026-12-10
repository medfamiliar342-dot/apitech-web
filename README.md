# APITECH · sitio web empresarial

Sitio estático de APITECH: IA, automatización y agendamiento inteligente sobre la API oficial de WhatsApp Business. Se publica en GitHub Pages con GitHub Actions. No necesita backend.

- **Sitio:** https://medfamiliar342-dot.github.io/apitech-web/
- **Pendientes antes de presentarlo a Meta:** [PENDIENTES.md](PENDIENTES.md)
- **Embedded Signup:** [docs/EMBEDDED_SIGNUP.md](docs/EMBEDDED_SIGNUP.md)

## Estructura

```
site.config.json     Datos públicos (razón social, contacto, Embedded Signup). SIN secretos.
build.mjs            Generador sin dependencias: src/ + public/ -> dist/
src/pages/           Contenido de cada página (cabecera <!--@ {...} --> con título y SEO)
src/partials/        Cabecera y pie compartidos
public/              CSS, JS, iconos, imágenes y manifest (se copian tal cual)
tests/check.mjs      Pruebas: enlaces, anclas, SEO, h1, alt, CSP y búsqueda de secretos
scripts/make-images.py  Genera favicon, iconos PNG y la imagen para redes sociales
```

## Uso

```bash
npm test          # genera dist/ y ejecuta las pruebas
npm run serve     # genera y sirve en http://localhost:8080
```

Cada push a `main` genera el sitio, ejecuta las pruebas y lo publica en GitHub Pages. Si una prueba falla, no se publica.

## Marcadores de plantilla

- `{{f:legal.email|Etiqueta}}`: muestra el valor de la configuración o `[COMPLETAR: Etiqueta]` si está vacío.
- `{{href:mail|Asunto}}` / `{{href:wa|Texto}}`: enlaces de correo y WhatsApp (llevan a contacto si falta el dato).
- `<!--draft--> ... <!--/draft-->`: avisos de borrador que se ocultan con `"showDraftNotices": false`.
