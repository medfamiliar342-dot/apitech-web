# Pendientes antes de presentar el sitio a Meta

El sitio está publicado, pero **no está listo para la verificación empresarial** hasta completar esta lista.

## 1. Datos que debes completar en `site.config.json`

Mientras estén vacíos, la web muestra `[COMPLETAR: ...]` resaltado en amarillo. Al ejecutar `node build.mjs` se listan los que faltan.

| Campo | Dónde aparece | Nota |
|---|---|---|
| `legal.responsible` | Pie de página, Nosotros, legales | Nombre de la persona natural o razón social **exactamente igual** a los documentos que presentarás a Meta |
| `legal.idType` / `legal.idNumber` | Pie, legales | NIT o C.C. |
| `legal.address`, `legal.city` | Privacidad, Términos, Contacto | Debe coincidir con el documento de verificación (RUT, cámara de comercio, factura de servicios) |
| `legal.email` | Privacidad, Términos, Eliminación | Idealmente un correo del dominio propio (ver punto 3) |
| `legal.phone` | Privacidad, Eliminación | |
| `legal.effectiveDate` | Privacidad, Términos | Fecha de publicación definitiva |
| `legal.retentionConversations`, `legal.retentionAppointments`, `legal.retentionContacts` | Privacidad §9 | Plazos reales de conservación |
| `legal.thirdPartyCosts` | Términos §12 | Quién paga los cargos de mensajería de Meta |
| `legal.jurisdictionCity` | Términos §16 | |
| `contact.email`, `contact.whatsapp` (solo dígitos, ej. `573001234567`), `contact.whatsappDisplay`, `contact.hours` | Contacto, botones de WhatsApp y correo | |

Cuando termines y el abogado valide los textos, cambia `"showDraftNotices": true` a `false` para quitar los avisos de borrador.

## 2. Políticas que requieren validación jurídica

- **Política de privacidad**
  - §2 Roles: confirmar que APITECH actúa como *encargado* para los consultorios y firmar con cada cliente un contrato de transmisión de datos.
  - §8 Transferencias internacionales: DeepSeek (servidores en China, según su política), Groq, Google y Railway (EE. UU.). Validar el cumplimiento del art. 26 de la Ley 1581 y de la Circular Única de la SIC.
  - §9 Plazos de conservación.
  - §12 Procedimiento de consultas y reclamos.
  - Evaluar si debes inscribir bases de datos en el **Registro Nacional de Bases de Datos (RNBD)** de la SIC, según tu tipo de persona y tus activos.
- **Términos y condiciones**: §12 tarifas, §14 limitación de responsabilidad, §16 jurisdicción.
- **Eliminación de datos**: confirmar que puedes cumplir en la práctica el procedimiento descrito (hoy es manual: borrar el perfil en `patient-profiles.json`, las sesiones y los recordatorios, y cancelar los eventos futuros).

## 3. Recomendaciones para la verificación ante Meta

- **Dominio propio**: Meta verifica mejor un sitio en un dominio de tu propiedad (ej. `apitech.com.co`) con un correo del mismo dominio. GitHub Pages admite dominios propios: agrega el archivo `public/CNAME`, configura el DNS y define la variable `SITE_URL` en el workflow.
- El nombre legal, la dirección y el teléfono del sitio deben coincidir con los documentos que subas en Business Manager.
- **Aviso de privacidad en el bot**: agrega al primer mensaje del asistente un aviso breve con el enlace a `privacidad.html` y la solicitud de autorización para datos sensibles (art. 6 de la Ley 1581). Hoy el bot no lo hace.
- **Proveedor de WhatsApp**: el bot todavía permite el modo `baileys` (conexión no oficial). Para presentarte como Tech Provider usa exclusivamente `WHATSAPP_PROVIDER=meta`; el sitio solo describe la API oficial.
- No uses logotipos de Meta ni de WhatsApp en el sitio sin seguir sus lineamientos de marca.

## 4. Embedded Signup (cuando Meta lo habilite)

Consulta `docs/EMBEDDED_SIGNUP.md`.
