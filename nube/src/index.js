// Worker de Cloudflare: la API de las cuentas del juego sobre un espacio de
// KV, y el juego servido como archivos estaticos.
//
// Lo que se guarda:
//   u:<usuario>  la ficha del usuario: sal, iteraciones y huella de su clave
//   s:<token>    la sesion abierta (30 dias)
//   p:<usuario>  la partida ya cifrada (el servidor no puede leerla)
//
// La huella es una clave derivada con PBKDF2 de la clave del usuario: sirve
// para comprobar que quien entra es el dueño de la cuenta, pero no sirve
// para descifrar la partida.

const NOMBRE_RE = /^[a-z0-9._-]{3,32}$/;
const HUELLA_RE = /^[A-Za-z0-9+/=]{40,60}$/;
const SAL_RE = /^[A-Za-z0-9+/=]{20,40}$/;
const DIAS_SESION = 30;
const MAX_CUERPO = 300000;
const MAX_PARTIDA = 250000;
const CUENTAS_POR_DIA = 200;
const CUENTAS_POR_EQUIPO = 5;

function json(datos, estado = 200) {
  return new Response(JSON.stringify(datos), {
    status: estado,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      // La app de Android carga el juego desde su propio origen: la API le
      // deja pasar. Lo que se guarda va cifrado y con token.
      "Access-Control-Allow-Origin": "*"
    }
  });
}

function error(mensaje, estado = 400) {
  return json({ error: mensaje }, estado);
}

// Comparacion en tiempo constante: no filtra cuanto se ha acertado.
function igual(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let diferencia = 0;
  for (let i = 0; i < a.length; i++) diferencia |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diferencia === 0;
}

function aleatorio(bytes) {
  const buf = new Uint8Array(bytes);
  crypto.getRandomValues(buf);
  return Array.from(buf, (x) => x.toString(16).padStart(2, "0")).join("");
}

async function cuerpo(req) {
  const largo = Number(req.headers.get("content-length") || 0);
  if (largo > MAX_CUERPO) return null;
  try {
    return await req.json();
  } catch (e) {
    return null;
  }
}

// ---------- Sesiones ----------

async function crearSesion(env, usuario) {
  const token = aleatorio(32);
  const expira = Date.now() + DIAS_SESION * 86400000;
  await env.NEFI.put(
    "s:" + token,
    JSON.stringify({ usuario, expira }),
    { expirationTtl: DIAS_SESION * 86400 }
  );
  return { token, expira };
}

async function sesionDe(req, env) {
  const cabecera = req.headers.get("authorization") || "";
  const token = cabecera.startsWith("Bearer ") ? cabecera.slice(7).trim() : "";
  if (!token) return null;
  const texto = await env.NEFI.get("s:" + token);
  if (!texto) return null;
  let sesion;
  try {
    sesion = JSON.parse(texto);
  } catch (e) {
    return null;
  }
  if (!sesion || !sesion.usuario || !sesion.expira || sesion.expira < Date.now()) return null;
  return sesion;
}

// ---------- Cuentas ----------

async function registrar(req, env) {
  const datos = await cuerpo(req);
  if (!datos) return error("Datos inválidos");
  const usuario = String(datos.usuario || "").toLowerCase();
  if (!NOMBRE_RE.test(usuario)) return error("Ese usuario no es válido");
  if (typeof datos.salt !== "string" || !SAL_RE.test(datos.salt)) return error("Sal inválida");
  if (typeof datos.huella !== "string" || !HUELLA_RE.test(datos.huella)) return error("Huella inválida");
  const iteraciones = Number(datos.iteraciones);
  if (!Number.isInteger(iteraciones) || iteraciones < 10000 || iteraciones > 2000000) {
    return error("Iteraciones inválidas");
  }

  // Tope de cuentas por dia y por equipo: para que nadie llene el KV.
  const hoy = new Date().toISOString().slice(0, 10);
  const total = Number((await env.NEFI.get("n:" + hoy)) || 0) + 1;
  await env.NEFI.put("n:" + hoy, String(total), { expirationTtl: 172800 });
  if (total > CUENTAS_POR_DIA) {
    return error("Se han creado demasiadas cuentas hoy. Inténtalo mañana.", 429);
  }
  const ip = req.headers.get("CF-Connecting-IP") || "desconocido";
  const desdeEquipo = Number((await env.NEFI.get("rl:" + ip + ":" + hoy)) || 0) + 1;
  await env.NEFI.put("rl:" + ip + ":" + hoy, String(desdeEquipo), { expirationTtl: 172800 });
  if (desdeEquipo > CUENTAS_POR_EQUIPO) {
    return error("Demasiadas cuentas desde este equipo. Inténtalo más tarde.", 429);
  }

  if (await env.NEFI.get("u:" + usuario)) return error("Ese usuario ya existe", 409);
  await env.NEFI.put(
    "u:" + usuario,
    JSON.stringify({
      nombre: usuario,
      salt: datos.salt,
      iteraciones,
      huella: datos.huella,
      creado: Date.now()
    })
  );

  // La sesion se abre en el mismo paso: el jugador no tiene que volver a
  // escribir su clave (el KV no es de lectura inmediata).
  const sesion = await crearSesion(env, usuario);
  return json(sesion);
}

async function verUsuario(req, env, ruta) {
  const nombre = decodeURIComponent(ruta.slice("/api/usuario/".length)).toLowerCase();
  if (!NOMBRE_RE.test(nombre)) return error("Ese usuario no existe", 404);
  const texto = await env.NEFI.get("u:" + nombre);
  if (!texto) return error("Ese usuario no existe", 404);
  let ficha;
  try {
    ficha = JSON.parse(texto);
  } catch (e) {
    return error("Ese usuario no existe", 404);
  }
  // La sal y las iteraciones son publicas: solo sirven para derivar la misma
  // clave en cualquier equipo. La huella no se devuelve nunca.
  return json({ usuario: nombre, salt: ficha.salt, iteraciones: ficha.iteraciones });
}

async function entrar(req, env) {
  const datos = await cuerpo(req);
  if (!datos) return error("Datos inválidos");
  const usuario = String(datos.usuario || "").toLowerCase();
  if (!NOMBRE_RE.test(usuario) || typeof datos.huella !== "string") return error("Datos inválidos");
  const texto = await env.NEFI.get("u:" + usuario);
  if (!texto) return error("Ese usuario no existe", 404);
  let ficha;
  try {
    ficha = JSON.parse(texto);
  } catch (e) {
    return error("Ese usuario no existe", 404);
  }
  if (!igual(ficha.huella, datos.huella)) return error("La clave no es correcta", 401);
  return json(await crearSesion(env, usuario));
}

// ---------- Partida ----------

async function leerProgreso(req, env) {
  const sesion = await sesionDe(req, env);
  if (!sesion) return error("Sesión no válida", 401);
  const texto = await env.NEFI.get("p:" + sesion.usuario);
  if (!texto) return json({});
  try {
    return json(JSON.parse(texto));
  } catch (e) {
    return json({});
  }
}

async function guardarProgreso(req, env) {
  const sesion = await sesionDe(req, env);
  if (!sesion) return error("Sesión no válida", 401);
  const datos = await cuerpo(req);
  if (!datos || typeof datos.datos !== "string" || typeof datos.iv !== "string") {
    return error("Datos inválidos");
  }
  if (datos.datos.length > MAX_PARTIDA) return error("La partida es demasiado grande");
  await env.NEFI.put(
    "p:" + sesion.usuario,
    JSON.stringify({
      iv: datos.iv,
      datos: datos.datos,
      actualizado: Number(datos.actualizado) || Date.now()
    })
  );
  return json({ ok: true, actualizado: Number(datos.actualizado) || Date.now() });
}

async function borrarProgreso(req, env) {
  const sesion = await sesionDe(req, env);
  if (!sesion) return error("Sesión no válida", 401);
  await env.NEFI.delete("p:" + sesion.usuario);
  return json({ ok: true });
}

// ---------- Visitas ----------

async function registrarVisita(req, env) {
  const datos = await cuerpo(req);
  if (!datos || typeof datos.sesion !== "string" || !datos.sesion) return error("Datos inválidos");
  const clave = "v:" + datos.sesion;
  const previo = await env.NEFI.get(clave);
  let info = { inicio: Date.now(), ultimo: Date.now(), capitulo: 0 };
  if (previo) {
    try {
      info = JSON.parse(previo);
    } catch (e) {
      info = { inicio: Date.now(), ultimo: Date.now(), capitulo: 0 };
    }
  }
  info.ultimo = Date.now();
  const capitulo = Number(datos.capitulo);
  if (Number.isInteger(capitulo) && capitulo > 0) info.capitulo = capitulo;
  await env.NEFI.put(clave, JSON.stringify(info), { expirationTtl: 2592000 });
  return json({ ok: true });
}

async function api(req, env, ruta) {
  if (ruta === "/api/visita" && req.method === "POST") return registrarVisita(req, env);
  if (ruta === "/api/registro" && req.method === "POST") return registrar(req, env);
  if (ruta.startsWith("/api/usuario/") && req.method === "GET") return verUsuario(req, env, ruta);
  if (ruta === "/api/sesion" && req.method === "POST") return entrar(req, env);
  if (ruta === "/api/progreso") {
    if (req.method === "GET") return leerProgreso(req, env);
    if (req.method === "POST") return guardarProgreso(req, env);
    if (req.method === "DELETE") return borrarProgreso(req, env);
  }
  return error("No encontrado", 404);
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (req.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type, Authorization",
          "Access-Control-Max-Age": "86400"
        }
      });
    }
    if (url.pathname.startsWith("/api/")) return api(req, env, url.pathname);
    // El resto es el juego.
    return env.ASSETS.fetch(req);
  }
};
