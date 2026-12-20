// Cuentas del juego y guardado en la nube.
//
// La clave del usuario nunca sale del navegador. De ella se derivan dos
// claves con PBKDF2-HMAC-SHA256: una para cifrar la partida (AES-GCM) y otra
// para demostrar al servidor que somos nosotros (la huella). El servidor
// guarda solo la huella y el texto cifrado: no puede leer la partida ni
// conocer la clave.
//
// El módulo funciona igual en el navegador y en Node (las pruebas lo usan),
// por eso no toca el DOM y solo usa la WebCrypto global.

// La URL de la API. En el sitio va vacia (la API esta en el mismo origen);
// en la app de Android se pone en la metaetiqueta "nube" del index.html.
function baseNube() {
  try {
    if (typeof document !== "undefined" && document.querySelector) {
      const meta = document.querySelector('meta[name="nube"]');
      if (meta && meta.content) {
        const limpia = meta.content.trim().replace(/\/+$/, "");
        try {
          const url = new URL(limpia);
          if (typeof location !== "undefined" && url.origin === location.origin) return "";
          return url.href.replace(/\/+$/, "");
        } catch (e) {
          return limpia;
        }
      }
    }
  } catch (e) {
    /* sin documento: mismo origen */
  }
  return "";
}

export const BASE_NUBE = baseNube();
export const ITERACIONES = 600000;
export const CLAVE_SESION = "nefi-rpg-sesion-v1";
export const PREFIJO_CLAVE = "nefi-rpg-clave-";

// Un usuario son de 3 a 32 caracteres: letras, numeros, punto, guion o guion
// bajo. Se guardan en minusculas para que "Nefi" y "nefi" sean la misma cuenta.
const NOMBRE_RE = /^[a-z0-9._-]{3,32}$/;

export function normalizarUsuario(nombre) {
  return String(nombre === undefined || nombre === null ? "" : nombre).trim().toLowerCase();
}

export function usuarioValido(nombre) {
  return NOMBRE_RE.test(normalizarUsuario(nombre));
}

export function aleatorio(cantidad) {
  const bytes = new Uint8Array(cantidad);
  crypto.getRandomValues(bytes);
  return bytes;
}

export function aBase64(bytes) {
  let texto = "";
  for (let i = 0; i < bytes.length; i++) texto += String.fromCharCode(bytes[i]);
  return btoa(texto);
}

export function deBase64(texto) {
  const crudo = atob(texto);
  const bytes = new Uint8Array(crudo.length);
  for (let i = 0; i < crudo.length; i++) bytes[i] = crudo.charCodeAt(i);
  return bytes;
}

// Deriva las dos claves a partir de la clave del usuario y una sal aleatoria.
export async function derivarClaves(clave, salt, iteraciones = ITERACIONES) {
  const texto = new TextEncoder().encode(clave);
  const material = await crypto.subtle.importKey("raw", texto, "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt, iterations: iteraciones, hash: "SHA-256" },
    material,
    512
  );
  const bytes = new Uint8Array(bits);
  return { cifrado: bytes.slice(0, 32), autenticacion: bytes.slice(32, 64) };
}

async function claveAes(bytes) {
  return crypto.subtle.importKey("raw", bytes, { name: "AES-GCM" }, false, ["encrypt", "decrypt"]);
}

// La partida se comprime antes de cifrarla: pasa de 16 KB a unos 6 KB.
async function comprimir(bytes) {
  if (typeof CompressionStream === "undefined") return bytes;
  const flujo = new Blob([bytes]).stream().pipeThrough(new CompressionStream("gzip"));
  return new Uint8Array(await new Response(flujo).arrayBuffer());
}

async function descomprimir(bytes) {
  if (typeof DecompressionStream === "undefined") return bytes;
  // Se lee trozo a trozo para que un dato corrompido de un error capturable
  // y no una excepcion suelta dentro de la promesa.
  const flujo = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"));
  const lector = flujo.getReader();
  const trozos = [];
  let largo = 0;
  try {
    for (;;) {
      const { done, value } = await lector.read();
      if (done) break;
      trozos.push(value);
      largo += value.length;
    }
  } catch (e) {
    throw new Error("Los datos guardados no están cifrados con esta cuenta.");
  }
  const salida = new Uint8Array(largo);
  let offset = 0;
  for (const trozo of trozos) {
    salida.set(trozo, offset);
    offset += trozo.length;
  }
  return salida;
}

export async function cifrarTexto(texto, claveCifrado) {
  const iv = aleatorio(12);
  const datos = await comprimir(new TextEncoder().encode(texto));
  const cifrado = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await claveAes(claveCifrado), datos);
  return { v: 1, iv: aBase64(iv), datos: aBase64(new Uint8Array(cifrado)) };
}

export async function descifrarTexto(paquete, claveCifrado) {
  if (!paquete || typeof paquete.datos !== "string" || typeof paquete.iv !== "string") {
    throw new Error("El paquete cifrado no es válido.");
  }
  // Primero se descifra y despues se descomprime: al revés, el gunzip
  // receives el texto cifrado y falla.
  const plano = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: deBase64(paquete.iv) },
    await claveAes(claveCifrado),
    deBase64(paquete.datos)
  );
  const bytes = await descomprimir(new Uint8Array(plano));
  return new TextDecoder().decode(bytes);
}

// ---------- Sesion guardada en este equipo ----------

function almacenamiento() {
  try {
    return typeof localStorage === "undefined" ? null : localStorage;
  } catch (e) {
    return null;
  }
}

// Cada API guarda su sesion aparte: entrar al panel local no pisa la sesion
// del Worker del juego aunque ambos se abran en el mismo origen.
function claveSesion() {
  return CLAVE_SESION + (BASE_NUBE ? "|" + encodeURIComponent(BASE_NUBE) : "");
}

export function guardarSesion(info) {
  const mem = almacenamiento();
  if (!mem) return false;
  try {
    mem.setItem(claveSesion(), JSON.stringify({
      nombre: info.nombre,
      token: info.token,
      expira: info.expira || 0,
      api: BASE_NUBE
    }));
    return true;
  } catch (e) {
    return false;
  }
}

export function leerSesion() {
  const mem = almacenamiento();
  if (!mem) return null;
  try {
    const texto = mem.getItem(claveSesion());
    if (!texto) return null;
    const datos = JSON.parse(texto);
    if (!datos || typeof datos.nombre !== "string" || typeof datos.token !== "string") return null;
    // La sesion pertenece a la API que la emitio. Una sesion antigua sin
    // origen, o emitida por otro servidor, no se reutiliza en este.
    if (typeof datos.api !== "string" || datos.api !== BASE_NUBE) return null;
    return datos;
  } catch (e) {
    return null;
  }
}

export function borrarSesion() {
  const mem = almacenamiento();
  if (!mem) return;
  try {
    mem.removeItem(claveSesion());
  } catch (e) {
    /* sin almacenamiento */
  }
}

// Cada API tiene su propia clave de cifrado: la del Worker y la del servidor
// local no deben compartir casilla aunque se abran en el mismo origen.
function claveDeCifrado(nombre) {
  const servidor = BASE_NUBE ? encodeURIComponent(BASE_NUBE) + ":" : "";
  return PREFIJO_CLAVE + servidor + nombre;
}

// La clave de cifrado se queda en este equipo (igual que la partida local):
// asi la sincronizacion puede seguir sola despues de recargar la pagina.
// El servidor nunca la ve.
export function guardarClaveLocal(nombre, bytes) {
  const mem = almacenamiento();
  if (!mem) return false;
  try {
    mem.setItem(claveDeCifrado(nombre), aBase64(bytes));
    return true;
  } catch (e) {
    return false;
  }
}

export function leerClaveLocal(nombre) {
  const mem = almacenamiento();
  if (!mem) return null;
  try {
    const texto = mem.getItem(claveDeCifrado(nombre));
    return texto ? deBase64(texto) : null;
  } catch (e) {
    return null;
  }
}

export function borrarClaveLocal(nombre) {
  const mem = almacenamiento();
  if (!mem) return;
  try {
    mem.removeItem(claveDeCifrado(nombre));
  } catch (e) {
    /* sin almacenamiento */
  }
}

// ---------- Cliente de la API ----------

export function crearCliente({ base = "" } = {}) {
  async function pedir(ruta, opciones) {
    let respuesta;
    try {
      respuesta = await fetch(base + ruta, opciones);
    } catch (e) {
      const fallo = new Error("No se pudo contactar con el servidor. Revisa tu conexion.");
      fallo.sinRed = true;
      throw fallo;
    }
    let cuerpo = null;
    try {
      cuerpo = await respuesta.json();
    } catch (e) {
      cuerpo = null;
    }
    if (!respuesta.ok) {
      const error = new Error((cuerpo && cuerpo.error) || ("Error " + respuesta.status));
      error.estado = respuesta.status;
      throw error;
    }
    return cuerpo;
  }

  const json = (cuerpo) => ({
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(cuerpo)
  });

  return {
    // Crea la cuenta y devuelve la sesion ya abierta: asi el jugador no
    // tiene que volver a escribir la clave.
    async registrar(nombre, clave) {
      const usuario = normalizarUsuario(nombre);
      if (!usuarioValido(usuario)) {
        throw new Error("El usuario debe tener de 3 a 32 caracteres: letras, numeros, punto, guion o guion bajo.");
      }
      if (typeof clave !== "string" || clave.length < 4) {
        throw new Error("La clave debe tener al menos 4 caracteres.");
      }
      const salt = aleatorio(16);
      const claves = await derivarClaves(clave, salt);
      const cuerpo = await pedir("/api/registro", json({
        usuario,
        salt: aBase64(salt),
        iteraciones: ITERACIONES,
        huella: aBase64(claves.autenticacion)
      }));
      return { ...cuerpo, nombre: usuario, claves };
    },

    async entrar(nombre, clave) {
      const usuario = normalizarUsuario(nombre);
      if (!usuarioValido(usuario)) throw new Error("Ese usuario no tiene un formato válido.");
      if (typeof clave !== "string" || clave.length === 0) throw new Error("Escribe la clave.");
      // La sal es publica: solo sirve para derivar la misma clave en cualquier
      // equipo. Con la sal y la clave se obtiene la huella que el servidor espera.
      const ficha = await pedir("/api/usuario/" + encodeURIComponent(usuario));
      const claves = await derivarClaves(clave, deBase64(ficha.salt), ficha.iteraciones || ITERACIONES);
      const cuerpo = await pedir("/api/sesion", json({
        usuario,
        huella: aBase64(claves.autenticacion)
      }));
      return { ...cuerpo, nombre: usuario, claves };
    },

    async progreso(token) {
      return pedir("/api/progreso", { headers: { Authorization: "Bearer " + token } });
    },

    // Las estadísticas del juego: el servidor solo las da a la sesión de calarcon.
    async estadisticas(token) {
      return pedir("/api/estadisticas", { headers: { Authorization: "Bearer " + token } });
    },

    async guardar(token, paquete) {
      return pedir("/api/progreso", {
        ...json(paquete),
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + token }
      });
    },

    async borrar(token) {
      return pedir("/api/progreso", {
        method: "DELETE",
        headers: { Authorization: "Bearer " + token }
      });
    }
  };
}
