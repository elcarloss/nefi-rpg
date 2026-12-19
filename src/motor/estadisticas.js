// La sección de estadísticas del juego, que solo ve el usuario calarcon.
//
// Aquí vive lo que no toca el DOM: quién puede verla y cómo se da forma a los
// datos que manda el servidor. El panel lo pinta src/motor/ui.js y los datos
// los calcula el servidor (nube/src/index.js y su espejo tools/servidor.py),
// que solo los entrega a la sesión de ese usuario.

export const ADMIN = "calarcon";

// El nombre de la cuenta se guarda en minúsculas: "Calarcon" y "calarcon" son
// la misma cuenta.
export function esAdministrador(nombre) {
  return String(nombre === undefined || nombre === null ? "" : nombre).trim().toLowerCase() === ADMIN;
}

export function duracion(segundos) {
  const s = Math.max(0, Math.floor(Number(segundos) || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  if (h) return h + " h " + String(m).padStart(2, "0") + " min";
  if (m) return m + " min " + String(r).padStart(2, "0") + " s";
  return r + " s";
}

export function fecha(ms) {
  const n = Number(ms) || 0;
  if (n <= 0) return "—";
  const d = new Date(n);
  const dos = (x) => String(x).padStart(2, "0");
  return dos(d.getDate()) + "/" + dos(d.getMonth() + 1) + "/" + d.getFullYear() +
    " " + dos(d.getHours()) + ":" + dos(d.getMinutes());
}

// Nombre corto del navegador y del sistema, a partir del User-Agent.
export function navegador(agente) {
  const a = String(agente || "");

  const version = (patron) => {
    const m = patron.exec(a);
    return m ? m[1] : "";
  };

  let nombre;
  if (a.includes("Edg/")) nombre = "Edge " + version(/Edg\/(\d+)/);
  else if (a.includes("OPR/")) nombre = "Opera " + version(/OPR\/(\d+)/);
  else if (a.includes("Firefox/") || a.includes("FxiOS/")) {
    nombre = "Firefox " + (version(/Firefox\/(\d+)/) || version(/FxiOS\/(\d+)/));
  } else if (a.includes("Chrome/") || a.includes("CriOS/")) {
    nombre = "Chrome " + (version(/Chrome\/(\d+)/) || version(/CriOS\/(\d+)/));
  } else if (a.includes("Safari/") && a.includes("Version/")) nombre = "Safari " + version(/Version\/(\d+)/);
  else nombre = a ? "Otro" : "—";

  let sistema;
  if (a.includes("Windows")) sistema = "Windows";
  else if (a.includes("Android")) sistema = "Android";
  else if (a.includes("iPhone") || a.includes("iPad")) sistema = "iOS";
  else if (a.includes("Mac OS X")) sistema = "macOS";
  else if (a.includes("CrOS")) sistema = "Chrome OS";
  else if (a.includes("Linux")) sistema = "Linux";
  else sistema = "";

  return (nombre.trim() + " · " + sistema).replace(/ · $/, "").trim();
}

// El país que da Cloudflare con cada petición (CF-IPCountry) es un código de
// dos letras: aquí se muestra con su nombre. Un geolocalizador por IP daría
// además la ciudad y las coordenadas.
export function paisNombre(codigo) {
  const c = String(codigo || "").trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(c)) return "—";
  try {
    const nombre = new Intl.DisplayNames(["es"], { type: "region" }).of(c);
    return nombre && nombre !== c ? c + " · " + nombre : c;
  } catch (e) {
    return c;
  }
}
