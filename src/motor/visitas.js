// Registro de visitas: avisa al servidor de cuándo empieza, sigue y termina
// una partida, y con qué sesión abierta (para saber de quién es la visita).
// Nunca lanza errores: si el servidor no lo admite, el juego sigue.

const LATIDO_MS = 30000;

function nuevoId() {
  try {
    if (window.crypto && window.crypto.randomUUID) return window.crypto.randomUUID();
  } catch (e) {
    /* sin crypto: se usa el identificador de abajo */
  }
  return "s" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 12);
}

export function crearVisitas() {
  const sesion = nuevoId();
  let capitulo = 0;
  let token = "";
  let reloj = null;

  function enviar(evento) {
    const cuerpo = JSON.stringify({
      sesion,
      evento,
      capitulo,
      token,
      visible: document.visibilityState !== "hidden"
    });
    try {
      // Al cerrar la pestaña el fetch normal se cancela: sendBeacon lo entrega.
      if (evento === "fin" && navigator.sendBeacon) {
        const paquete = new Blob([cuerpo], { type: "application/json" });
        if (navigator.sendBeacon("/api/visita", paquete)) return;
      }
      fetch("/api/visita", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: cuerpo,
        keepalive: evento === "fin"
      }).catch(() => {});
    } catch (e) {
      /* sin registro */
    }
  }

  function empezarLatidos() {
    if (reloj !== null) return;
    reloj = setInterval(() => enviar("latido"), LATIDO_MS);
  }

  function pararLatidos() {
    if (reloj === null) return;
    clearInterval(reloj);
    reloj = null;
  }

  // El tiempo solo se cuenta mientras la pestaña está a la vista: al ocultarla
  // se avisa al servidor para que no sume la ausencia.
  function iniciar() {
    enviar("inicio");
    if (document.visibilityState !== "hidden") empezarLatidos();
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") {
        pararLatidos();
        enviar("pausa");
      } else {
        enviar("vuelve");
        empezarLatidos();
      }
    });
    window.addEventListener("pagehide", () => {
      pararLatidos();
      enviar("fin");
    });
    // Si la pestaña vuelve de la caché del navegador, la sesión sigue.
    window.addEventListener("pageshow", (e) => {
      if (!e.persisted) return;
      enviar("inicio");
      if (document.visibilityState !== "hidden") empezarLatidos();
    });
  }

  return {
    iniciar,
    capitulo: (n) => { capitulo = Number(n) || 0; },
    // El identificador de esta visita. Lo usan las visitas y la ubicación
    // que el jugador comparte: es un código al azar, sin datos personales.
    sesion,
    // La sesión con la que se juega: el servidor la usa para saber de quién
    // es la visita. Sin sesión, la visita es de un invitado.
    cuenta: (nuevo) => { token = typeof nuevo === "string" ? nuevo : ""; }
  };
}
