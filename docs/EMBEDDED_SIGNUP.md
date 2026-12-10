# Meta Embedded Signup: arquitectura preparada

El sitio ya incluye la página `conectar-whatsapp.html` (no indexada) y el script `public/js/embedded-signup.js`. Están **desactivados** hasta que completes los pasos siguientes.

## Separación de responsabilidades

```
Navegador (GitHub Pages)                    Backend (Railway, el bot u otro servicio)
──────────────────────────                  ──────────────────────────────────────────
FB SDK + FB.login(config_id)  ──code──►     POST /embedded-signup
App ID, Configuration ID (públicos)          ├─ intercambia code + APP_SECRET → token de negocio
Recibe waba_id / phone_number_id            ├─ suscribe la app a la WABA (subscribed_apps)
                                             ├─ registra el número (/register) si aplica
                                             └─ guarda el token CIFRADO, nunca lo devuelve
```

**Nunca** pongas en este repositorio el App Secret, tokens de acceso, tokens de usuario del sistema ni el `META_VERIFY_TOKEN`. El sitio es público.

## Activación

1. En Meta for Developers: crea la configuración de **Facebook Login for Business** con el caso de uso de WhatsApp Embedded Signup y anota el **Configuration ID**.
2. En la app, agrega el dominio del sitio (`medfamiliar342-dot.github.io` o tu dominio propio) en *Allowed domains* y en *Valid OAuth redirect URIs* del inicio de sesión.
3. Implementa en el backend el endpoint `POST /embedded-signup`, que recibe este JSON:
   ```json
   { "code": "...", "wabaId": "...", "phoneNumberId": "...", "businessId": "..." }
   ```
   - Intercambia el código: `GET https://graph.facebook.com/v25.0/oauth/access_token?client_id=APP_ID&client_secret=APP_SECRET&code=CODE`.
   - Habilita CORS **solo** para el origen del sitio.
   - Valida y limita la tasa de peticiones; registra el evento sin guardar el código.
4. Completa en `site.config.json`:
   ```json
   "meta": {
     "embeddedSignupEnabled": true,
     "appId": "TU_APP_ID",
     "configId": "TU_CONFIG_ID",
     "graphApiVersion": "v25.0",
     "signupBackendUrl": "https://tu-backend.up.railway.app/embedded-signup"
   }
   ```
5. Actualiza §13 de la política de privacidad (cookies del SDK de Meta) antes de activarlo.
6. Ejecuta `npm test` y haz push: el workflow publica los cambios.

La CSP de esa página ya permite `connect.facebook.net`, los marcos de `*.facebook.com` y el origen del backend configurado.
