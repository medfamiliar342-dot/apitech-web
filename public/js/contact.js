// APITECH · formulario de contacto sin backend: abre WhatsApp o el cliente de correo.
(function () {
  'use strict';
  var form = document.querySelector('[data-contact-form]');
  if (!form) return;
  var status = form.querySelector('[data-form-status]');
  var cfg = window.APITECH_CONFIG || {};
  var channel = 'whatsapp';

  form.querySelectorAll('button[data-channel]').forEach(function (btn) {
    btn.addEventListener('click', function () { channel = btn.getAttribute('data-channel'); });
  });

  function say(msg, isError) {
    status.textContent = msg;
    status.classList.toggle('error', Boolean(isError));
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var data = new FormData(form);
    var name = String(data.get('name') || '').trim();
    var message = String(data.get('message') || '').trim();
    if (!name || !message) return say('Completa tu nombre y el mensaje.', true);
    if (!data.get('consent')) return say('Debes aceptar la política de privacidad para continuar.', true);

    var company = String(data.get('company') || '').trim();
    var text = 'Hola APITECH, soy ' + name + (company ? ' (' + company + ')' : '') + '.\n' +
      'Me interesa: ' + data.get('interest') + '.\n\n' + message;

    if (channel === 'whatsapp') {
      if (!cfg.whatsapp) return say('El número de WhatsApp aún no está configurado. Usa el correo electrónico.', true);
      window.open('https://wa.me/' + cfg.whatsapp + '?text=' + encodeURIComponent(text), '_blank', 'noopener');
      say('Abrimos WhatsApp con tu mensaje listo para enviar.');
    } else {
      if (!cfg.contactEmail) return say('El correo de contacto aún no está configurado. Usa WhatsApp.', true);
      window.location.href = 'mailto:' + cfg.contactEmail + '?subject=' +
        encodeURIComponent('Solicitud de información: ' + data.get('interest')) + '&body=' + encodeURIComponent(text);
      say('Abrimos tu aplicación de correo con el mensaje listo para enviar.');
    }
  });
})();
