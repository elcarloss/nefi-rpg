// Entrada: teclado, ratón y controles táctiles.
const ACCION = new Set(["KeyE", "Space", "Enter"]);
const BLOQUEAR = new Set(["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Tab"]);

export function crearEntrada({ lienzo }) {
  const oyentes = {};
  const teclas = new Set();
  const estado = {
    moverX: 0,
    moverY: 0,
    correr: false,
    giro: 0,
    inclinacion: 0,
    tactil: false,
    joystickX: 0,
    joystickY: 0,
    // Si se ha pulsado la tecla de accion desde la ultima vez que se leyo.
    accionPulsada: false
  };
  let accionPendiente = false;
  let joystickActivo = false;
  let joystickId = null;
  let arrastreId = null;
  let ultimoX = 0;
  let ultimoY = 0;

  function on(evento, fn) {
    (oyentes[evento] ||= []).push(fn);
  }
  function emitir(evento, dato) {
    (oyentes[evento] || []).forEach((fn) => fn(dato));
  }

  function marcarTactil() {
    if (!estado.tactil) {
      estado.tactil = true;
      document.body.classList.add("tactil");
      const capa = document.getElementById("tactil");
      if (capa) capa.classList.remove("oculto");
    }
  }

  // Mientras se escribe en un campo (usuario, clave) las teclas son del
  // formulario, no del juego: si no, la "j" de la clave abriria el diario.
  function escribiendo() {
    const a = document.activeElement;
    return !!a && (a.tagName === "INPUT" || a.tagName === "TEXTAREA" || a.isContentEditable);
  }

  window.addEventListener("keydown", (e) => {
    if (escribiendo()) return;
    if (BLOQUEAR.has(e.code)) e.preventDefault();
    if (e.repeat) return;
    teclas.add(e.code);
    if (ACCION.has(e.code)) {
      accionPendiente = true;
      estado.accionPulsada = true;
      emitir("accion", e.code);
    }
    else if (e.code === "KeyJ" || e.code === "Tab") emitir("diario");
    else if (e.code === "Escape" || e.code === "KeyP") emitir("pausa");
    else if (e.code === "KeyM") emitir("sonido");
    else if (/^Digit[1-4]$/.test(e.code)) emitir("opcion", Number(e.code.slice(5)));
  });
  window.addEventListener("keyup", (e) => teclas.delete(e.code));
  // Al escribir en un campo se sueltan las teclas de movimiento.
  document.addEventListener("focusin", (e) => {
    const a = e.target;
    if (a && (a.tagName === "INPUT" || a.tagName === "TEXTAREA")) teclas.clear();
  });
  window.addEventListener("blur", () => {
    teclas.clear();
    joystickActivo = false;
    estado.joystickX = estado.joystickY = 0;
  });

  // Cámara: arrastrar sobre el lienzo.
  lienzo.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "touch") marcarTactil();
    arrastreId = e.pointerId;
    ultimoX = e.clientX;
    ultimoY = e.clientY;
    lienzo.setPointerCapture(e.pointerId);
  });
  lienzo.addEventListener("pointermove", (e) => {
    if (e.pointerId !== arrastreId) return;
    estado.giro += (e.clientX - ultimoX) * 0.0055;
    estado.inclinacion += (e.clientY - ultimoY) * 0.004;
    ultimoX = e.clientX;
    ultimoY = e.clientY;
  });
  const soltar = (e) => {
    if (e.pointerId === arrastreId) arrastreId = null;
  };
  lienzo.addEventListener("pointerup", soltar);
  lienzo.addEventListener("pointercancel", soltar);
  lienzo.addEventListener("contextmenu", (e) => e.preventDefault());

  // Joystick táctil.
  const joystick = document.getElementById("joystick");
  const palanca = document.getElementById("joystick-palanca");
  function moverPalanca(e) {
    const caja = joystick.getBoundingClientRect();
    const cx = caja.left + caja.width / 2;
    const cy = caja.top + caja.height / 2;
    let dx = e.clientX - cx;
    let dy = e.clientY - cy;
    const radio = caja.width / 2 - 12;
    const largo = Math.hypot(dx, dy);
    if (largo > radio) {
      dx = (dx / largo) * radio;
      dy = (dy / largo) * radio;
    }
    estado.joystickX = dx / radio;
    estado.joystickY = -dy / radio;
    palanca.style.transform = `translate(${dx}px, ${dy}px)`;
  }
  if (joystick) {
    joystick.addEventListener("pointerdown", (e) => {
      marcarTactil();
      joystickActivo = true;
      joystickId = e.pointerId;
      joystick.setPointerCapture(e.pointerId);
      moverPalanca(e);
      e.preventDefault();
    });
    joystick.addEventListener("pointermove", (e) => {
      if (joystickActivo && e.pointerId === joystickId) moverPalanca(e);
    });
    const soltarJoystick = (e) => {
      if (e.pointerId !== joystickId) return;
      joystickActivo = false;
      estado.joystickX = estado.joystickY = 0;
      palanca.style.transform = "translate(0px, 0px)";
    };
    joystick.addEventListener("pointerup", soltarJoystick);
    joystick.addEventListener("pointercancel", soltarJoystick);
  }
  const btnAccion = document.getElementById("tbtn-accion");
  if (btnAccion) {
    btnAccion.addEventListener("pointerdown", (e) => {
      marcarTactil();
      e.preventDefault();
      emitir("accion", "tactil");
    });
  }
  const btnCorrer = document.getElementById("tbtn-correr");
  let correrTactil = false;
  if (btnCorrer) {
    btnCorrer.addEventListener("pointerdown", (e) => {
      marcarTactil();
      e.preventDefault();
      correrTactil = !correrTactil;
      btnCorrer.classList.toggle("activo", correrTactil);
    });
  }
  if (window.matchMedia && window.matchMedia("(pointer: coarse)").matches) marcarTactil();

  function actualizar() {
    let x = 0;
    let y = 0;
    if (teclas.has("KeyW") || teclas.has("ArrowUp")) y += 1;
    if (teclas.has("KeyS") || teclas.has("ArrowDown")) y -= 1;
    if (teclas.has("KeyD") || teclas.has("ArrowRight")) x += 1;
    if (teclas.has("KeyA") || teclas.has("ArrowLeft")) x -= 1;
    if (joystickActivo) {
      x += estado.joystickX;
      y += estado.joystickY;
    }
    const largo = Math.hypot(x, y);
    if (largo > 1) {
      x /= largo;
      y /= largo;
    }
    estado.moverX = x;
    estado.moverY = y;
    estado.correr = teclas.has("ShiftLeft") || teclas.has("ShiftRight") || correrTactil;
    return estado;
  }

  // La tecla de accion se lee una vez: los minijuegos que la necesitan la
  // consultan en cada cuadro. El aviso se queda hasta que se consume, porque
  // el juego tambien lee la entrada mientras el minijuego corre.
  function consumirAccion() {
    const pulsada = estado.accionPulsada || accionPendiente;
    estado.accionPulsada = false;
    accionPendiente = false;
    return pulsada;
  }

  function consumirCamara() {
    const giro = estado.giro;
    const inclinacion = estado.inclinacion;
    estado.giro = 0;
    estado.inclinacion = 0;
    return { giro, inclinacion };
  }

  // Como pulsar una tecla de verdad: las de accion tambien avisan.
  function pulsar(codigo) {
    teclas.add(codigo);
    if (ACCION.has(codigo)) {
      accionPendiente = true;
      estado.accionPulsada = true;
      emitir("accion", codigo);
    }
    setTimeout(() => teclas.delete(codigo), 120);
  }

  // Mantiene una tecla pulsada durante un tiempo (útil para pruebas automáticas).
  function mantener(codigo, ms = 500) {
    teclas.add(codigo);
    setTimeout(() => teclas.delete(codigo), ms);
  }

  return { on, actualizar, consumirAccion, consumirCamara, estado, pulsar, mantener };
}
