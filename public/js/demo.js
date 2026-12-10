// APITECH · simulación local del asistente de agendamiento.
// No hace peticiones de red ni guarda datos: todo ocurre en memoria del navegador.
(function () {
  'use strict';
  var log = document.querySelector('[data-demo-log]');
  var repliesBox = document.querySelector('[data-demo-replies]');
  var form = document.querySelector('[data-demo-form]');
  var status = document.querySelector('[data-demo-status]');
  if (!log || !repliesBox || !form) return;
  var input = form.querySelector('input');

  var DAYS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  var MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  var SLOTS = ['8:00 a. m.', '9:30 a. m.', '11:00 a. m.', '2:30 p. m.', '4:00 p. m.'];
  var state = { step: 'menu', day: null, slot: null, name: null, appointment: null, mode: 'book' };

  function nextWorkingDays(n) {
    var out = [];
    var d = new Date();
    while (out.length < n) {
      d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1);
      if (d.getDay() !== 0) out.push(d);
    }
    return out;
  }
  function fmtDay(d) { return DAYS[d.getDay()] + ' ' + d.getDate() + ' de ' + MONTHS[d.getMonth()]; }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function now() {
    var d = new Date();
    var h = d.getHours(), m = d.getMinutes();
    return ((h % 12) || 12) + ':' + (m < 10 ? '0' : '') + m;
  }

  function bubble(text, who, extraClass) {
    var b = document.createElement('div');
    b.className = 'bubble ' + who + (extraClass ? ' ' + extraClass : '');
    b.textContent = text;
    var t = document.createElement('time');
    t.textContent = now();
    b.appendChild(t);
    log.appendChild(b);
    log.scrollTop = log.scrollHeight;
    return b;
  }

  function voiceBubble() {
    var b = document.createElement('div');
    b.className = 'bubble out voice';
    b.innerHTML = '<svg class="icon" aria-hidden="true"><use href="assets/icons.svg#i-mic"></use></svg><span class="wave">' +
      new Array(13).join('<i></i>') + '</span><span>0:05</span>';
    b.setAttribute('aria-label', 'Nota de voz de 5 segundos');
    log.appendChild(b);
    log.scrollTop = log.scrollHeight;
  }

  var queue = Promise.resolve();
  function bot(text, delay) {
    queue = queue.then(function () {
      return new Promise(function (resolve) {
        if (status) status.textContent = 'escribiendo…';
        var typing = document.createElement('div');
        typing.className = 'bubble in typing';
        typing.setAttribute('aria-hidden', 'true');
        typing.innerHTML = '<i></i><i></i><i></i>';
        log.appendChild(typing);
        log.scrollTop = log.scrollHeight;
        setTimeout(function () {
          typing.remove();
          bubble(text, 'in');
          if (status) status.textContent = 'en línea';
          resolve();
        }, delay || Math.min(1400, 450 + text.length * 8));
      });
    });
    return queue;
  }

  function setReplies(options) {
    queue.then(function () {
      repliesBox.textContent = '';
      options.forEach(function (opt) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.textContent = opt.label;
        btn.addEventListener('click', function () {
          repliesBox.textContent = '';
          bubble(opt.label, 'out');
          opt.action();
        });
        repliesBox.appendChild(btn);
      });
    });
  }

  function mainMenu(text) {
    state.step = 'menu';
    bot(text || '¿En qué más te puedo ayudar?');
    setReplies([
      { label: '📅 Agendar cita', action: startBooking },
      { label: '🗂️ Mis citas', action: myAppointments },
      { label: 'ℹ️ Información', action: infoMenu },
      { label: '🎤 Nota de voz', action: voiceNote },
      { label: '👤 Hablar con un asesor', action: advisor }
    ]);
  }

  function startBooking(mode) {
    state.mode = mode === 'reschedule' ? 'reschedule' : 'book';
    state.step = 'day';
    var days = nextWorkingDays(3);
    bot(state.mode === 'reschedule' ? 'Claro, elige el nuevo día para tu cita:' : '¡Perfecto! Estos son los próximos días con disponibilidad. ¿Cuál prefieres?');
    setReplies(days.map(function (d) { return { label: cap(fmtDay(d)), action: function () { pickDay(d); } }; }));
  }

  function pickDay(d) {
    state.day = d;
    state.step = 'slot';
    bot('Para el ' + fmtDay(d) + ' tengo estos horarios libres (cita de 30 minutos):');
    var slots = SLOTS.filter(function (_, i) { return (i + d.getDate()) % 4 !== 0; });
    setReplies(slots.map(function (s) { return { label: s, action: function () { pickSlot(s); } }; }));
  }

  function pickSlot(s) {
    state.slot = s;
    if (state.mode === 'reschedule' || state.name) return confirmStep();
    state.step = 'name';
    bot('¿A nombre de quién agendo la cita? Escribe tu nombre (en esta demo puedes usar un nombre ficticio).');
    setReplies([{ label: 'Usar "Paciente Demo"', action: function () { setName('Paciente Demo'); } }]);
  }

  function setName(name) {
    state.name = name.replace(/\s+/g, ' ').trim().slice(0, 40) || 'Paciente Demo';
    confirmStep();
  }

  function confirmStep() {
    state.step = 'confirm';
    bot('Por favor confirma tu cita:\n👤 ' + state.name + '\n📅 ' + cap(fmtDay(state.day)) + '\n🕐 ' + state.slot + '\n📍 Consultorio Demo');
    setReplies([
      { label: '✅ Confirmar', action: confirmed },
      { label: '🔁 Cambiar horario', action: function () { pickDay(state.day); } },
      { label: '✖️ Cancelar', action: function () { mainMenu('Listo, no agendé nada. ¿Te ayudo con algo más?'); } }
    ]);
  }

  function confirmed() {
    var rescheduled = state.mode === 'reschedule';
    state.appointment = { day: state.day, slot: state.slot, name: state.name };
    bot((rescheduled ? '🔁 Tu cita fue reprogramada' : '✅ ¡Listo! Tu cita quedó agendada') + ' para el ' + fmtDay(state.day) + ' a las ' + state.slot +
      '.\n\nTe recomendamos llegar 10 minutos antes y traer tu documento de identidad.');
    bot('🔔 (Simulación) Antes de tu cita recibirás un recordatorio como este:\n"Hola ' + state.name.split(' ')[0] + ', te recordamos tu cita el ' +
      fmtDay(state.day) + ' a las ' + state.slot + '. ¿Confirmas tu asistencia?"', 1500);
    mainMenu();
  }

  function myAppointments() {
    if (!state.appointment) {
      bot('No tienes citas próximas registradas.');
      setReplies([{ label: '📅 Agendar cita', action: startBooking }, { label: '↩️ Menú', action: function () { mainMenu(); } }]);
      return;
    }
    var a = state.appointment;
    bot('Tienes una cita el ' + fmtDay(a.day) + ' a las ' + a.slot + ' a nombre de ' + a.name + '.');
    setReplies([
      { label: '🔁 Reprogramar', action: function () { startBooking('reschedule'); } },
      { label: '🗑️ Cancelar cita', action: cancelAppointment },
      { label: '↩️ Menú', action: function () { mainMenu(); } }
    ]);
  }

  function cancelAppointment() {
    if (!state.appointment) return myAppointments();
    state.appointment = null;
    mainMenu('Tu cita fue cancelada y el horario quedó libre para otra persona. ¿Te ayudo con algo más?');
  }

  var INFO = {
    ubicacion: '📍 El Consultorio Demo queda en una dirección de ejemplo. En la versión real, el asistente responde con la dirección, el horario y las indicaciones que define el consultorio.',
    pagos: '💳 En la versión real respondo con los medios de pago, tarifas y convenios que el consultorio me indique. Nunca invento información que no esté configurada.',
    servicios: '🩺 El consultorio configura la lista de servicios que ofrece y yo la uso para responder. No doy orientación médica ni diagnósticos.'
  };
  function infoMenu() {
    bot('¿Qué información necesitas?');
    setReplies([
      { label: '📍 Ubicación', action: function () { bot(INFO.ubicacion); mainMenu(); } },
      { label: '💳 Medios de pago', action: function () { bot(INFO.pagos); mainMenu(); } },
      { label: '🩺 Servicios', action: function () { bot(INFO.servicios); mainMenu(); } }
    ]);
  }

  function voiceNote() {
    repliesBox.textContent = '';
    log.lastChild && log.lastChild.remove();  // quita la burbuja de texto del botón
    voiceBubble();
    bot('🎧 Transcribí tu nota de voz: "Hola, quiero una cita para el próximo día disponible en la mañana".');
    var d = nextWorkingDays(1)[0];
    state.mode = 'book';
    pickDay(d);
  }

  function advisor() {
    bot('👤 Listo, avisé a un asesor de nuestro equipo. Te escribirá por este mismo chat en horario de atención. Mientras tanto, el asistente queda en pausa en esta conversación.');
    setReplies([{ label: '↩️ Volver al asistente', action: function () { mainMenu('¡Aquí estoy de nuevo! ¿En qué te ayudo?'); } }]);
  }

  function handleText(text) {
    var t = text.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    if (state.step === 'name') return setName(text);
    repliesBox.textContent = '';
    if (/cancel/.test(t)) return cancelAppointment();
    if (/reprogram|cambiar|mover/.test(t)) return state.appointment ? startBooking('reschedule') : myAppointments();
    if (/mis citas|tengo cita|mi cita/.test(t)) return myAppointments();
    if (/agend|cita|turno|reserv/.test(t)) return startBooking();
    if (/donde|ubica|direcc|llegar/.test(t)) { bot(INFO.ubicacion); return mainMenu(); }
    if (/pag|precio|costo|valor|tarifa/.test(t)) { bot(INFO.pagos); return mainMenu(); }
    if (/servicio|especial|examen/.test(t)) { bot(INFO.servicios); return mainMenu(); }
    if (/asesor|humano|persona|agente/.test(t)) return advisor();
    if (/hola|buen|saludo/.test(t)) return mainMenu('¡Hola! Soy Sofía, la asistente virtual del Consultorio Demo. ¿En qué te ayudo?');
    if (/gracias/.test(t)) return mainMenu('¡Con gusto! ¿Necesitas algo más?');
    mainMenu('En esta demostración entiendo mensajes sobre citas, ubicación, pagos, servicios o asesor. En la versión real, la inteligencia artificial comprende mensajes mucho más variados.');
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var text = input.value.trim();
    if (!text) return;
    input.value = '';
    bubble(text, 'out');
    handleText(text);
  });

  bot('¡Hola! 👋 Soy Sofía, la asistente virtual del Consultorio Demo. Puedo ayudarte a agendar, consultar o cancelar citas, y responder preguntas frecuentes.', 600);
  mainMenu('¿Qué deseas hacer?');
})();
