// APITECH · Meta Embedded Signup (frontend).
// Este archivo SOLO maneja valores públicos (App ID y Configuration ID).
// El código de autorización se envía al backend, que es el único que conoce el App Secret
// y lo intercambia por un token. Nunca pongas el App Secret ni tokens en el sitio web.
(function () {
  'use strict';
  var cfg = (window.APITECH_CONFIG || {}).embeddedSignup || {};
  var btn = document.querySelector('[data-es-button]');
  var out = document.querySelector('[data-es-status]');
  if (!btn || !out) return;

  function say(msg, isError) {
    out.textContent = msg;
    out.classList.toggle('error', Boolean(isError));
  }

  if (!cfg.enabled || !cfg.appId || !cfg.configId || !cfg.backendUrl) {
    say('La conexión con WhatsApp Business aún no está habilitada. Contáctanos para iniciar tu implementación.');
    return;
  }

  var session = null; // datos de la sesión que envía Meta (waba_id, phone_number_id, ...)
  var authCode = null;
  var sent = false;

  window.addEventListener('message', function (event) {
    if (!/^https:\/\/([a-z0-9-]+\.)*facebook\.com$/.test(event.origin)) return;
    var data;
    try { data = JSON.parse(event.data); } catch (e) { return; }
    if (!data || data.type !== 'WA_EMBEDDED_SIGNUP') return;
    if (data.event === 'CANCEL') {
      say('Proceso cancelado' + (data.data && data.data.current_step ? ' en el paso: ' + data.data.current_step : '') + '.', true);
    } else if (data.event === 'ERROR') {
      say('Meta informó un error durante el registro. Intenta de nuevo o contáctanos.', true);
    } else {
      session = data.data || {};
      finish();
    }
  });

  function finish(force) {
    if (sent || !authCode || (!session && !force)) return;
    sent = true;
    say('Finalizando la conexión…');
    fetch(cfg.backendUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        code: authCode,
        wabaId: session && session.waba_id,
        phoneNumberId: session && session.phone_number_id,
        businessId: session && session.business_id
      })
    }).then(function (res) {
      if (!res.ok) throw new Error('HTTP ' + res.status);
      say('¡Listo! Tu cuenta quedó conectada. Nuestro equipo te contactará para completar la configuración.');
    }).catch(function () {
      sent = false;
      say('No pudimos completar la conexión con nuestro servidor. Intenta de nuevo o contáctanos.', true);
    });
  }

  window.fbAsyncInit = function () {
    window.FB.init({ appId: cfg.appId, autoLogAppEvents: true, xfbml: false, version: cfg.graphApiVersion });
    btn.disabled = false;
    say('');
  };

  var s = document.createElement('script');
  s.src = 'https://connect.facebook.net/es_LA/sdk.js';
  s.async = true;
  s.defer = true;
  s.crossOrigin = 'anonymous';
  s.onerror = function () { say('No se pudo cargar el SDK de Meta. Revisa tu conexión o bloqueadores.', true); };
  document.head.appendChild(s);

  btn.addEventListener('click', function () {
    say('Abriendo la ventana de Meta…');
    window.FB.login(function (response) {
      if (response.authResponse && response.authResponse.code) {
        authCode = response.authResponse.code;
        finish();
        // Si el evento de sesión no llega, se envía el código igualmente.
        setTimeout(function () { finish(true); }, 4000);
      } else {
        say('No se completó la autorización.', true);
      }
    }, {
      config_id: cfg.configId,
      response_type: 'code',
      override_default_response_type: true,
      extras: { setup: {}, sessionInfoVersion: '3' }
    });
  });
})();
