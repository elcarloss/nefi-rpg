// Worker de Cloudflare: la API de las cuentas del juego sobre un espacio de
// KV, y el juego servido como archivos estaticos.
//
// Lo que se guarda:
//   u:<usuario>   la ficha del usuario: sal, iteraciones y huella de su clave
//   s:<token>     la sesion abierta (30 dias)
//   p:<usuario>   la partida ya cifrada (el servidor no puede leerla)
//   n:<dia>       cuentas creadas ese dia, en todo el mundo
//   rl:<ip>:<dia> cuentas creadas desde ese equipo ese dia
//   fi:<ip>:<dia> intentos fallidos desde ese equipo ese dia
//   vi:<ip>:<dia> avisos de visita desde ese equipo ese dia
//   v:<sesion>    las visitas al juego (30 dias)
//
// Las claves u: y v: llevan en sus metadatos un resumen de lo que guardan (la
// fecha de alta, la IP, el pais, el usuario y el tiempo conectado): asi las
// estadisticas salen de una lista de claves, sin leer cada ficha.
//
// La huella es una clave derivada con PBKDF2 de la clave del usuario: sirve
// para comprobar que quien entra es el dueño de la cuenta, pero no sirve
// para descifrar la partida.

const NOMBRE_RE = /^[a-z0-9._-]{3,32}$/;
const HUELLA_RE = /^[A-Za-z0-9+/=]{40,60}$/;
const SAL_RE = /^[A-Za-z0-9+/=]{20,40}$/;
const VISITA_RE = /^[A-Za-z0-9_-]{8,64}$/;
const DIAS_SESION = 30;
const MAX_CUERPO = 300000;
const MAX_PARTIDA = 250000;
const CUENTAS_POR_DIA = 200;
const CUENTAS_POR_EQUIPO = 5;
const FALLIDOS_POR_EQUIPO = 30;
const VISITAS_POR_EQUIPO = 2000;
const LATIDO_MAX = 60;
const ADMIN = "calarcon";       // el unico usuario que puede ver las estadisticas
const MAX_VISITAS = 2000;       // visitas que se listan como mucho (viven 30 dias)
const MAX_USUARIOS = 1000;      // cuentas que se listan como mucho
const MAX_SIN_RESUMEN = 500;    // fichas antiguas que se leen una a una
const SESIONES_RECIENTES = 100;
const AGENTE_MAX = 120;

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

// El cuerpo se lee por trozos y con un tope propio. No basta con mirar la
// cabecera content-length: una peticion chunked no la trae, y por ahi se
// pasaba el limite de tamano.
async function cuerpo(req, maximo = MAX_CUERPO) {
  const largo = Number(req.headers.get("content-length") || 0);
  if (largo > maximo) return null;
  if (!req.body) return null;
  const lector = req.body.getReader();
  const trozos = [];
  let total = 0;
  try {
    for (;;) {
      const { done, value } = await lector.read();
      if (done) break;
      total += value.length;
      if (total > maximo) {
        try {
          await lector.cancel();
        } catch (e) {
          /* el cuerpo ya estaba cerrado */
        }
        return null;
      }
      trozos.push(value);
    }
  } catch (e) {
    return null;
  }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const trozo of trozos) {
    bytes.set(trozo, offset);
    offset += trozo.length;
  }
  try {
    const datos = JSON.parse(new TextDecoder().decode(bytes));
    if (!datos || typeof datos !== "object" || Array.isArray(datos)) return null;
    return datos;
  } catch (e) {
    return null;
  }
}

// ---------- Contadores ----------

// Los contadores viven dos dias en el KV. El KV se lee de forma eventual:
// dos peticiones a la vez pueden no verse, y por eso los topes son holgados.

async function valorContador(env, clave) {
  const texto = await env.NEFI.get(clave);
  const numero = Number(texto);
  return Number.isFinite(numero) && numero > 0 ? numero : 0;
}

async function sumaContador(env, clave) {
  const total = (await valorContador(env, clave)) + 1;
  await env.NEFI.put(clave, String(total), { expirationTtl: 172800 });
  return total;
}

// Un intento que no sale bien: un nombre repetido, una clave incorrecta.
// Se cuenta aparte de las cuentas creadas, para que un error de tecleo no
// gaste la cuota de cuentas pero un script que insista choca con su tope.
async function intentoFallido(env, ip, hoy) {
  const total = await sumaContador(env, "fi:" + ip + ":" + hoy);
  return total > FALLIDOS_POR_EQUIPO;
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

async function sesionDeToken(env, token) {
  if (!token || typeof token !== "string") return null;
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

async function sesionDe(req, env) {
  const cabecera = req.headers.get("authorization") || "";
  const token = cabecera.startsWith("Bearer ") ? cabecera.slice(7).trim() : "";
  return sesionDeToken(env, token);
}

// ---------- Cuentas ----------

// La direccion real del visitante, solo para los topes por equipo: no se
// guarda en las visitas.
function ipDe(req) {
  return req.headers.get("CF-Connecting-IP") || "desconocido";
}

// El pais desde el que llega la peticion, segun Cloudflare. "XX" es
// desconocido y "T1" es Tor: ninguno de los dos es un pais.
function paisDe(req) {
  const codigo = (req.headers.get("CF-IPCountry") || "").toUpperCase();
  return /^[A-Z]{2}$/.test(codigo) && codigo !== "XX" ? codigo : "";
}

function hoyDe() {
  return new Date().toISOString().slice(0, 10);
}

async function fichaDe(env, usuario) {
  const texto = await env.NEFI.get("u:" + usuario);
  if (!texto) return null;
  try {
    const ficha = JSON.parse(texto);
    return ficha && ficha.huella ? ficha : null;
  } catch (e) {
    return null;
  }
}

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

  const ip = ipDe(req);
  const hoy = hoyDe();

  // Un nombre que ya existe no es una cuenta nueva: no gasta la cuota de
  // cuentas, solo cuenta como intento fallido.
  if (await fichaDe(env, usuario)) {
    if (await intentoFallido(env, ip, hoy)) {
      return error("Demasiados intentos fallidos desde este equipo. Inténtalo más tarde.", 429);
    }
    return error("Ese usuario ya existe", 409);
  }

  // Tope de cuentas por dia y por equipo: para que nadie llene el KV. Los
  // topes se miran antes de crear, y los contadores suben solo cuando la
  // cuenta existe de verdad.
  if ((await valorContador(env, "n:" + hoy)) >= CUENTAS_POR_DIA) {
    return error("Se han creado demasiadas cuentas hoy. Inténtalo mañana.", 429);
  }
  if ((await valorContador(env, "rl:" + ip + ":" + hoy)) >= CUENTAS_POR_EQUIPO) {
    return error("Demasiadas cuentas desde este equipo. Inténtalo más tarde.", 429);
  }

  const creado = Date.now();
  await env.NEFI.put(
    "u:" + usuario,
    JSON.stringify({
      nombre: usuario,
      salt: datos.salt,
      iteraciones,
      huella: datos.huella,
      creado
    }),
    // La fecha de alta va tambien en los metadatos de la clave: la lista de
    // usuarios registrados se saca sin leer cada ficha.
    { metadata: { creado } }
  );
  await sumaContador(env, "n:" + hoy);
  await sumaContador(env, "rl:" + ip + ":" + hoy);

  // La sesion se abre en el mismo paso: el jugador no tiene que volver a
  // escribir su clave (el KV no es de lectura inmediata).
  const sesion = await crearSesion(env, usuario);
  return json(sesion);
}

async function verUsuario(req, env, ruta) {
  const nombre = decodeURIComponent(ruta.slice("/api/usuario/".length)).toLowerCase();
  if (!NOMBRE_RE.test(nombre)) return error("Ese usuario no existe", 404);
  const ficha = await fichaDe(env, nombre);
  if (!ficha) return error("Ese usuario no existe", 404);
  // La sal y las iteraciones son publicas: solo sirven para derivar la misma
  // clave en cualquier equipo. La huella no se devuelve nunca.
  return json({ usuario: nombre, salt: ficha.salt, iteraciones: ficha.iteraciones });
}

async function entrar(req, env) {
  const datos = await cuerpo(req);
  if (!datos) return error("Datos inválidos");
  const usuario = String(datos.usuario || "").toLowerCase();
  if (!NOMBRE_RE.test(usuario) || typeof datos.huella !== "string") return error("Datos inválidos");

  const ip = ipDe(req);
  const hoy = hoyDe();
  const ficha = await fichaDe(env, usuario);
  // Un nombre que no existe y una clave incorrecta cuentan igual: asi no se
  // pueden probar nombres a voluntad ni buscar claves por fuerza.
  if (!ficha || !igual(ficha.huella, datos.huella)) {
    if (await intentoFallido(env, ip, hoy)) {
      return error("Demasiados intentos fallidos desde este equipo. Inténtalo más tarde.", 429);
    }
    if (!ficha) return error("Ese usuario no existe", 404);
    return error("La clave no es correcta", 401);
  }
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
  const actualizado = Number(datos.actualizado) || Date.now();
  await env.NEFI.put(
    "p:" + sesion.usuario,
    JSON.stringify({
      iv: datos.iv,
      datos: datos.datos,
      actualizado
    })
  );
  return json({ ok: true, actualizado });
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
  if (!datos || typeof datos.sesion !== "string" || !VISITA_RE.test(datos.sesion)) {
    return error("Sesión inválida");
  }

  // Las visitas se cuentan por equipo: sin tope, cualquiera podria llenar el
  // KV de claves nuevas mandando avisos.
  const ip = ipDe(req);
  const hoy = hoyDe();
  if ((await valorContador(env, "vi:" + ip + ":" + hoy)) >= VISITAS_POR_EQUIPO) {
    return error("Demasiados avisos de visita desde este equipo", 429);
  }
  await sumaContador(env, "vi:" + ip + ":" + hoy);

  // El usuario no se cree a ciegas: sale de la sesion abierta, si la hay.
  const sesion = await sesionDeToken(env, typeof datos.token === "string" ? datos.token : "");
  const usuario = sesion ? sesion.usuario : "";
  const agente = (req.headers.get("user-agent") || "").slice(0, AGENTE_MAX);
  const pais = paisDe(req);

  const clave = "v:" + datos.sesion;
  const previo = await env.NEFI.get(clave);
  let info = { inicio: Date.now(), ultimo: Date.now(), activo: 0, capitulo: 0, ip, pais, agente, usuario: "" };
  if (previo) {
    try {
      const guardado = JSON.parse(previo);
      if (guardado && typeof guardado === "object") info = Object.assign(info, guardado);
    } catch (e) {
      /* una ficha corrupta se empieza de cero */
    }
  }
  const ahora = Date.now();
  const evento = typeof datos.evento === "string" ? datos.evento : "latido";
  const visible = datos.visible !== false;
  // El tiempo se cuenta entre avisos, con un tope: si el jugador se ausento,
  // no se le suma toda la ausencia.
  const hueco = Math.max(ahora - (Number(info.ultimo) || ahora), 0);
  if ((evento === "latido" || evento === "fin") && visible) {
    info.activo = (Number(info.activo) || 0) + Math.min(hueco, LATIDO_MAX * 1000);
  }
  info.ultimo = ahora;
  // La IP y el pais se actualizan en cada aviso: un movil puede cambiar de red
  // a mitad de la partida.
  info.ip = ip;
  if (pais) info.pais = pais;
  if (agente && !info.agente) info.agente = agente;
  // Sin sesion no se borra el usuario que ya habia: el jugador puede haber
  // salido de su cuenta a mitad de la partida.
  if (usuario) info.usuario = usuario;
  const capitulo = Number(datos.capitulo);
  if (Number.isInteger(capitulo) && capitulo > 0) info.capitulo = capitulo;
  await env.NEFI.put(clave, JSON.stringify(info), {
    expirationTtl: 2592000,
    // Un resumen en los metadatos de la clave: las estadisticas salen de la
    // lista de claves, sin leer cada visita.
    metadata: resumenDe(info)
  });
  return json({ ok: true });
}

// El resumen que va en los metadatos de una visita (caben 1024 bytes).
function resumenDe(info) {
  const resumen = {
    i: info.inicio,
    u: info.ultimo,
    a: info.activo,
    c: info.capitulo,
    ip: info.ip,
    p: info.pais,
    us: info.usuario,
    ag: info.agente
  };
  if (JSON.stringify(resumen).length > 900) delete resumen.ag;
  return resumen;
}

// ---------- Estadisticas ----------

function numero(valor) {
  const n = Number(valor);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

function texto(valor, maximo) {
  return typeof valor === "string" ? valor.slice(0, maximo) : "";
}

// Una visita, venga del resumen de su clave o de la ficha entera. El tiempo
// sale en segundos y las marcas en milisegundos.
function visitaDe(fuente, esResumen) {
  const v = esResumen
    ? {
        inicio: fuente.i,
        ultimo: fuente.u,
        activo: fuente.a,
        capitulo: fuente.c,
        ip: fuente.ip,
        pais: fuente.p,
        usuario: fuente.us,
        agente: fuente.ag
      }
    : fuente;
  return {
    inicio: Math.round(numero(v.inicio)),
    ultimo: Math.round(numero(v.ultimo)),
    tiempo: Math.round(numero(v.activo) / 1000),
    capitulo: Math.floor(numero(v.capitulo)),
    ip: texto(v.ip, 45),
    pais: texto(v.pais, 2),
    usuario: texto(v.usuario, 32),
    agente: texto(v.agente, AGENTE_MAX)
  };
}

// Lista las claves con un prefijo, pagina a pagina y con tope.
async function listarClaves(env, prefijo, tope) {
  const claves = [];
  let cursor;
  let completa = true;
  for (;;) {
    const pagina = await env.NEFI.list(cursor ? { prefix: prefijo, cursor } : { prefix: prefijo });
    for (const clave of pagina.keys || []) claves.push(clave);
    if (pagina.list_complete) break;
    completa = false;
    if (claves.length >= tope || !pagina.cursor) break;
    cursor = pagina.cursor;
  }
  const truncado = claves.length > tope || (!completa && claves.length >= tope);
  return { claves: claves.slice(0, tope), truncado };
}

// Las visitas anteriores a los resúmenes no tienen metadatos: su ficha se lee
// una a una, con tope y de veinte en veinte.
async function leerFichas(env, claves) {
  const fichas = [];
  for (let i = 0; i < claves.length; i += 20) {
    const textos = await Promise.all(claves.slice(i, i + 20).map((clave) => env.NEFI.get(clave.name)));
    for (const texto of textos) {
      if (!texto) continue;
      try {
        const ficha = JSON.parse(texto);
        if (ficha && typeof ficha === "object") fichas.push(ficha);
      } catch (e) {
        /* una ficha corrupta no cuenta */
      }
    }
  }
  return fichas;
}

// Con las visitas y la lista de usuarios registrados salen el resumen, las
// filas por usuario, las filas por IP y las sesiones recientes.
function resumir(visitas, registrados) {
  const ips = new Map();
  const porUsuario = new Map();
  let tiempo = 0;
  for (const v of visitas) {
    tiempo += v.tiempo;
    const ip = v.ip || "desconocida";
    let fila = ips.get(ip);
    if (!fila) {
      fila = { ip, pais: "", agente: "", visitas: 0, tiempo: 0, ultimo: 0, usuarios: [] };
      ips.set(ip, fila);
    }
    fila.visitas++;
    fila.tiempo += v.tiempo;
    if (v.ultimo >= fila.ultimo) {
      fila.ultimo = v.ultimo;
      if (v.agente) fila.agente = v.agente;
    }
    if (v.pais && !fila.pais) fila.pais = v.pais;
    if (!v.usuario) continue;
    if (!fila.usuarios.includes(v.usuario)) fila.usuarios.push(v.usuario);
    let u = porUsuario.get(v.usuario);
    if (!u) {
      u = { nombre: v.usuario, creado: 0, visitas: 0, tiempo: 0, ultimo: 0, ips: [] };
      porUsuario.set(v.usuario, u);
    }
    u.visitas++;
    u.tiempo += v.tiempo;
    if (v.ultimo > u.ultimo) u.ultimo = v.ultimo;
    if (!u.ips.includes(ip)) u.ips.push(ip);
  }

  const usuarios = [];
  const vistos = new Set();
  for (const r of registrados) {
    vistos.add(r.nombre);
    const u = Object.assign({ visitas: 0, tiempo: 0, ultimo: 0, ips: [] }, porUsuario.get(r.nombre) || {});
    u.nombre = r.nombre;
    u.creado = r.creado;
    usuarios.push(u);
  }
  // Un usuario que aparece en las visitas y no en la lista (la lista se topa)
  // tambien se cuenta.
  for (const [nombre, u] of porUsuario) if (!vistos.has(nombre)) usuarios.push(u);

  const porUltimo = (a, b) => b.ultimo - a.ultimo;
  usuarios.sort((a, b) => porUltimo(a, b) || a.nombre.localeCompare(b.nombre));
  // Un geolocalizador por IP se engancharia aqui: cada fila ya trae la
  // direccion y el pais; bastaria con anadirle ciudad, latitud y longitud.
  const listaIps = Array.from(ips.values()).sort(porUltimo);
  const sesiones = visitas.slice().sort((a, b) => b.inicio - a.inicio).slice(0, SESIONES_RECIENTES);

  return {
    resumen: {
      visitas: visitas.length,
      visitantes: ips.size,
      usuarios: usuarios.length,
      tiempo,
      media: visitas.length ? Math.round(tiempo / visitas.length) : 0
    },
    usuarios,
    ips: listaIps,
    sesiones
  };
}

// Solo calarcon, y con su sesion abierta: las estadisticas llevan las
// direcciones IP desde las que se juega.
async function estadisticas(req, env) {
  const sesion = await sesionDe(req, env);
  if (!sesion) return error("Sesión no válida", 401);
  if (sesion.usuario !== ADMIN) return error("Solo calarcon puede ver las estadísticas", 403);

  const listaVisitas = await listarClaves(env, "v:", MAX_VISITAS);
  const listaUsuarios = await listarClaves(env, "u:", MAX_USUARIOS);

  const visitas = [];
  const antiguas = [];
  let sinResumen = 0;
  for (const clave of listaVisitas.claves) {
    const meta = clave.metadata;
    if (meta && typeof meta === "object") {
      visitas.push(visitaDe(meta, true));
    } else {
      sinResumen++;
      if (antiguas.length < MAX_SIN_RESUMEN) antiguas.push(clave);
    }
  }
  for (const ficha of await leerFichas(env, antiguas)) visitas.push(visitaDe(ficha, false));

  const registrados = listaUsuarios.claves.map((clave) => ({
    nombre: clave.name.slice(2),
    creado: clave.metadata && typeof clave.metadata === "object" ? numero(clave.metadata.creado) : 0
  }));

  return json({
    generado: Date.now(),
    ...resumir(visitas, registrados),
    truncado: listaVisitas.truncado || listaUsuarios.truncado || sinResumen > antiguas.length
  });
}

// ---------- Rutas ----------

// El geolocalizador es un servicio que corre en el equipo donde está el
// juego, no en la nube: desde aquí no se puede alcanzar.
function sinGeolocalizador() {
  return error(
    "El geolocalizador solo funciona en el servidor local del juego.",
    503
  );
}

async function api(req, env, ruta) {
  if (ruta === "/api/salud" && req.method === "GET") {
    return json({ ok: true, servicio: "nefi-rpg" });
  }
  if (ruta === "/api/visita" && req.method === "POST") return registrarVisita(req, env);
  if (ruta === "/api/estadisticas" && req.method === "GET") return estadisticas(req, env);
  if (ruta === "/api/ubicacion" && req.method === "POST") return sinGeolocalizador();
  if (ruta === "/api/ubicaciones" && req.method === "GET") return sinGeolocalizador();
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
