// Lógica compartida de las páginas del panel de nefi-rpg: entrar con la cuenta
// del juego, pedir los datos al servidor y pintar las tablas.
//
// La cuenta es la misma del juego (src/motor/cuenta.js): la clave se deriva en
// el navegador y al servidor solo llega la huella. Si en este navegador ya hay
// una sesión abierta, las páginas la reutilizan y no vuelven a pedir la clave.
import {
  BASE_NUBE,
  crearCliente,
  leerSesion,
  guardarSesion,
  borrarSesion,
  leerClaveLocal,
  guardarClaveLocal,
  borrarClaveLocal,
  descifrarTexto
} from "../motor/cuenta.js";

const nube = crearCliente({ base: BASE_NUBE });

export const $ = (selector, raiz = document) => raiz.querySelector(selector);
export const $$ = (selector, raiz = document) => Array.from(raiz.querySelectorAll(selector));

function conEstado(mensaje, estado) {
  const error = new Error(mensaje);
  error.estado = estado;
  return error;
}

// ---------- Cuenta ----------

// La sesión que ya hay en este navegador (la del juego), con la clave de
// cifrado que se guardó al entrar. Null si no hay ninguna o ya venció.
export function sesionGuardada() {
  const sesion = leerSesion();
  if (!sesion) return null;
  if (sesion.expira && sesion.expira < Date.now()) {
    salir();
    return null;
  }
  return {
    nombre: sesion.nombre,
    token: sesion.token,
    expira: sesion.expira,
    clave: leerClaveLocal(sesion.nombre)
  };
}

export async function entrar(nombre, clave) {
  const info = await nube.entrar(nombre, clave);
  guardarSesion({ nombre: info.nombre, token: info.token, expira: info.expira });
  guardarClaveLocal(info.nombre, info.claves.cifrado);
  return { nombre: info.nombre, token: info.token, expira: info.expira, clave: info.claves.cifrado };
}

// Salir de la cuenta en este navegador (también cierra la del juego).
export function salir() {
  const sesion = leerSesion();
  borrarSesion();
  if (sesion) borrarClaveLocal(sesion.nombre);
}

// Conecta el formulario de entrada y devuelve las dos pantallas, para que la
// página pueda pasar de la entrada al panel y al revés.
export function montarLogin({ alEntrar }) {
  const formulario = $("#login-form");
  const pantallaLogin = $("#login-screen");
  const pantallaApp = $("#app-screen");
  const usuario = $("#login-usuario");
  const clave = $("#login-clave");
  const boton = $("#btn-login");
  const mensaje = $("#login-error");
  const textoBoton = boton.textContent;

  function mostrarLogin(texto = "", tipo = "error") {
    pantallaApp.hidden = true;
    pantallaLogin.hidden = false;
    mensaje.textContent = texto;
    mensaje.className = tipo === "info" ? "aviso" : "error";
    mensaje.hidden = !texto;
    if (!texto) usuario.focus();
  }

  function mostrarApp() {
    pantallaLogin.hidden = true;
    pantallaApp.hidden = false;
    mensaje.hidden = true;
  }

  async function enviar() {
    const nombre = usuario.value.trim();
    const texto = clave.value;
    if (!nombre || !texto) {
      mensaje.textContent = "Escribe tu usuario y tu clave.";
      mensaje.className = "error";
      mensaje.hidden = false;
      return;
    }
    boton.disabled = true;
    boton.textContent = "Entrando…";
    try {
      const sesion = await entrar(nombre, texto);
      clave.value = "";
      mostrarApp();
      await alEntrar(sesion);
    } catch (e) {
      // Si la página ya volvió a la pantalla de entrada con su propio aviso
      // (por ejemplo, la cuenta no tiene permiso), no se pisa ese aviso.
      if (!pantallaLogin.hidden && mensaje.hidden) {
        mensaje.textContent = e.message || "No se pudo entrar.";
        mensaje.className = "error";
        mensaje.hidden = false;
      }
    } finally {
      boton.disabled = false;
      boton.textContent = textoBoton;
    }
  }

  formulario.addEventListener("submit", (evento) => {
    evento.preventDefault();
    enviar();
  });

  return { mostrarLogin, mostrarApp };
}

// ---------- Peticiones ----------

// Petición GET con el token de la sesión. Devuelve el estado y el texto; no
// lanza por un 4xx, para que cada página decida qué hacer.
export async function pedir(ruta, token) {
  const cabeceras = {};
  if (token) cabeceras.Authorization = "Bearer " + token;
  let respuesta;
  try {
    respuesta = await fetch(ruta, { headers: cabeceras, cache: "no-store" });
  } catch (e) {
    throw conEstado("No se pudo contactar con el servidor. Revisa tu conexión.", 0);
  }
  const texto = await respuesta.text();
  return { estado: respuesta.status, ok: respuesta.ok, texto };
}

// ---------- Panel de visitas ----------

// El panel de visitas del servidor es una página HTML (GET /estadisticas) que
// solo se entrega a la computadora donde corre el servidor o a la cuenta
// administradora con la sesión abierta. Aquí se lee esa página y se devuelven
// sus tarjetas y sus tablas ya convertidas en datos.
export async function leerEstadisticas(token) {
  const respuesta = await pedir("/estadisticas", token);
  if (respuesta.estado === 401) {
    throw conEstado("Tu sesión ya no es válida. Vuelve a entrar.", 401);
  }
  if (respuesta.estado === 403) {
    throw conEstado("Esta cuenta no puede ver las estadísticas. Entra con la cuenta administradora.", 403);
  }
  if (respuesta.estado === 404) {
    throw conEstado("Este servidor no ofrece el panel de estadísticas.", 404);
  }
  if (!respuesta.ok) {
    throw conEstado("El servidor respondió con un error (" + respuesta.estado + ").", respuesta.estado);
  }
  return leerPanel(respuesta.texto);
}

export function leerPanel(html) {
  const doc = new DOMParser().parseFromString(html, "text/html");
  const tarjetas = $$(".tarjetas .tarjeta", doc).map((tarjeta) => ({
    etiqueta: normalizar($(".etq", tarjeta)?.textContent || ""),
    valor: ($(".valor", tarjeta)?.textContent || "").trim()
  }));
  const tablas = $$("table", doc).map(leerTabla);
  return { tarjetas, tablas };
}

function leerTabla(tabla) {
  const cabeceras = $$("thead th", tabla);
  const titulos = cabeceras.map((th) => th.textContent.trim());
  const claves = titulos.map(normalizar);
  const numericas = cabeceras.map((th) => th.classList.contains("num"));
  const filas = [];
  let vacia = null;
  for (const fila of $$("tbody tr", tabla)) {
    const celdas = $$("td", fila);
    if (celdas.length === 1 && celdas[0].classList.contains("vacio")) {
      vacia = celdas[0].textContent.trim();
      continue;
    }
    const dato = {};
    claves.forEach((clave, i) => {
      dato[clave] = celdas[i] ? celdas[i].textContent.trim() : "";
    });
    filas.push(dato);
  }
  return { titulos, claves, numericas, filas, vacia };
}

export function valorTarjeta(panel, etiqueta) {
  const tarjeta = panel.tarjetas.find((t) => t.etiqueta === normalizar(etiqueta));
  return tarjeta ? tarjeta.valor : "";
}

// Pinta una tabla con la forma que devuelve leerTabla (o una armada a mano con
// los mismos campos). Todo se escribe como texto: nada llega como HTML.
export function pintarTabla(contenedor, tabla) {
  contenedor.textContent = "";
  if (!tabla) {
    const aviso = document.createElement("p");
    aviso.className = "vacio";
    aviso.textContent = "No se pudo leer la tabla.";
    contenedor.appendChild(aviso);
    return;
  }
  const el = document.createElement("table");
  const cabecera = document.createElement("thead");
  const filaCabecera = document.createElement("tr");
  tabla.titulos.forEach((titulo, i) => {
    const th = document.createElement("th");
    th.textContent = titulo;
    if (tabla.numericas[i]) th.className = "num";
    filaCabecera.appendChild(th);
  });
  cabecera.appendChild(filaCabecera);
  el.appendChild(cabecera);

  const cuerpo = document.createElement("tbody");
  if (!tabla.filas.length) {
    const fila = document.createElement("tr");
    const celda = document.createElement("td");
    celda.className = "vacio";
    celda.colSpan = Math.max(tabla.titulos.length, 1);
    celda.textContent = tabla.vacia || "No hay datos.";
    fila.appendChild(celda);
    cuerpo.appendChild(fila);
  } else {
    for (const dato of tabla.filas) {
      const fila = document.createElement("tr");
      tabla.claves.forEach((clave, i) => {
        const celda = document.createElement("td");
        celda.textContent = dato[clave] === undefined ? "" : dato[clave];
        if (tabla.numericas[i]) celda.className = "num";
        fila.appendChild(celda);
      });
      cuerpo.appendChild(fila);
    }
  }
  el.appendChild(cuerpo);
  contenedor.appendChild(el);
}

// ---------- Partida ----------

// La partida de la nube llega cifrada: se descifra aquí con la clave derivada
// de la del usuario. Devuelve null si la cuenta todavía no tiene partida.
export async function leerPartida(token, clave) {
  const respuesta = await pedir("/api/progreso", token);
  if (respuesta.estado === 401) {
    throw conEstado("Tu sesión ya no es válida. Vuelve a entrar.", 401);
  }
  if (!respuesta.ok) {
    throw conEstado("El servidor respondió con un error (" + respuesta.estado + ").", respuesta.estado);
  }
  let paquete = null;
  try {
    paquete = JSON.parse(respuesta.texto);
  } catch (e) {
    paquete = null;
  }
  if (!paquete || typeof paquete.datos !== "string" || typeof paquete.iv !== "string") return null;
  if (!clave) {
    throw conEstado("En este navegador falta la clave de cifrado de la cuenta. Sal de la cuenta y vuelve a entrar.", 409);
  }
  let texto;
  try {
    texto = await descifrarTexto(paquete, clave);
  } catch (e) {
    throw conEstado("No se pudo descifrar la partida con la clave guardada en este navegador. Sal de la cuenta y vuelve a entrar.", 409);
  }
  try {
    return { datos: JSON.parse(texto), actualizado: Number(paquete.actualizado) || 0 };
  } catch (e) {
    throw conEstado("La partida guardada no se pudo leer. Sal de la cuenta y vuelve a entrar.", 409);
  }
}

// ---------- Texto ----------

// Sin tildes, sin mayúsculas y sin espacios de sobra: para comparar rótulos.
export function normalizar(texto) {
  return String(texto === undefined || texto === null ? "" : texto)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

// "1 h 05 min", "3 min 20 s", "45 s": los mismos formatos que usa el servidor.
export function segundosDe(texto) {
  const t = normalizar(texto);
  let total = 0;
  const horas = /(\d+)\s*h\b/.exec(t);
  const minutos = /(\d+)\s*min\b/.exec(t);
  const segundos = /(\d+)\s*s\b/.exec(t);
  if (horas) total += Number(horas[1]) * 3600;
  if (minutos) total += Number(minutos[1]) * 60;
  if (segundos) total += Number(segundos[1]);
  return total;
}

export function duracion(segundos) {
  const s = Math.max(0, Math.round(Number(segundos) || 0));
  const h = Math.floor(s / 3600);
  const resto = s % 3600;
  const m = Math.floor(resto / 60);
  const seg = resto % 60;
  if (h) return h + " h " + String(m).padStart(2, "0") + " min";
  if (m) return m + " min " + String(seg).padStart(2, "0") + " s";
  return seg + " s";
}

// "18/12/2026 20:41" (la hora del equipo donde corre el servidor).
export function fechaDe(texto) {
  const partes = /^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}):(\d{2}))?/.exec(String(texto || "").trim());
  if (!partes) return null;
  const fecha = new Date(
    Number(partes[3]),
    Number(partes[2]) - 1,
    Number(partes[1]),
    Number(partes[4] || 0),
    Number(partes[5] || 0)
  );
  return Number.isNaN(fecha.getTime()) ? null : fecha;
}

export function fechaHora(marca) {
  const numero = Number(marca);
  if (!numero) return "—";
  const fecha = new Date(numero);
  if (Number.isNaN(fecha.getTime())) return "—";
  try {
    return fecha.toLocaleString("es-MX", { dateStyle: "medium", timeStyle: "short" });
  } catch (e) {
    return fecha.toLocaleString();
  }
}

export function horaLocal() {
  try {
    return new Date().toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit" });
  } catch (e) {
    return new Date().toLocaleTimeString();
  }
}

export function hace(fecha) {
  if (!(fecha instanceof Date) || Number.isNaN(fecha.getTime())) return "—";
  const segundos = Math.round((Date.now() - fecha.getTime()) / 1000);
  if (segundos < 0) return "ahora mismo";
  if (segundos < 45) return "hace unos segundos";
  if (segundos < 3600) return "hace " + Math.round(segundos / 60) + " min";
  if (segundos < 86400) return "hace " + Math.round(segundos / 3600) + " h";
  return "hace " + Math.round(segundos / 86400) + " días";
}
