// El país de cada visitante del panel de estadísticas, a partir de su IP.
//
// La IP se consulta en ipwho.is (https://ipwho.is/<ip>), que devuelve el
// código de país. Solo se consultan las IPs públicas: las locales y privadas
// no salen a ningún sitio y su celda queda vacía. El servidor tampoco expone
// las IPv6 (las etiqueta como "IPv6"), así que esas filas tampoco se consultan.
//
// El plan gratuito de ipwho.is limita las consultas por día (las que salen de
// un navegador, por dominio), así que lo consultado se guarda en este navegador
// durante un mes: al actualizar el panel solo se pide lo que falta. Si el
// servicio responde 429, se deja de consultar durante el tiempo que indica
// Retry-After; si el navegador no deja leer esa cabecera, durante una hora.

const API = "https://ipwho.is/";
const ESPERA = 8000;              // milisegundos antes de dar por perdida una consulta
const A_LA_VEZ = 4;               // consultas simultáneas como mucho
const CLAVE = "nefi-rpg:paises";  // dónde se guarda lo consultado en este navegador
const DIAS = 30;                  // lo que dura un país consultado
const BLOQUEO_SIN_AVISO = 3600;   // espera, en segundos, cuando no se puede leer el Retry-After de un 429

// Los rangos de IPv4 que no son públicos: esta red, las privadas (RFC 1918),
// loopback, enlace local, operador compartido (RFC 6598), documentación,
// pruebas, multicast y reservadas.
const RESERVADOS = [
  "0.0.0.0/8",
  "10.0.0.0/8",
  "100.64.0.0/10",
  "127.0.0.0/8",
  "169.254.0.0/16",
  "172.16.0.0/12",
  "192.0.0.0/24",
  "192.0.2.0/24",
  "192.88.99.0/24",
  "192.168.0.0/16",
  "198.18.0.0/15",
  "198.51.100.0/24",
  "203.0.113.0/24",
  "224.0.0.0/4",
  "240.0.0.0/4"
];

// Los cuatro octetos de una IPv4 bien escrita, o null.
function octetos(texto) {
  const partes = String(texto === undefined || texto === null ? "" : texto).trim().split(".");
  if (partes.length !== 4) return null;
  const numeros = partes.map((parte) => (/^(0|[1-9]\d{0,2})$/.test(parte) ? Number(parte) : -1));
  return numeros.some((n) => n < 0 || n > 255) ? null : numeros;
}

function numeroDe(oct) {
  return oct[0] * 16777216 + oct[1] * 65536 + oct[2] * 256 + oct[3];
}

const RANGOS = RESERVADOS.map((cidr) => {
  const [base, bits] = cidr.split("/");
  const desde = numeroDe(octetos(base));
  return [desde, desde + 2 ** (32 - Number(bits)) - 1];
});

// True si el texto es una IPv4 pública. Todo lo demás (una IP local o
// privada, la etiqueta "IPv6", un guion, un texto vacío) devuelve false.
export function ipPublica(texto) {
  const oct = octetos(texto);
  if (!oct) return false;
  const numero = numeroDe(oct);
  return !RANGOS.some(([desde, hasta]) => numero >= desde && numero <= hasta);
}

// La tabla de visitantes del servidor, sin la columna "Equipo" y con una
// columna "País" (vacía) detrás de la IP. Devuelve una tabla nueva con la
// misma forma que usa pintarTabla; la original no se toca.
export function tablaVisitantes(tabla) {
  if (!tabla || !Array.isArray(tabla.claves)) return tabla;
  const equipo = tabla.claves.indexOf("equipo");
  const yaTienePais = tabla.claves.includes("pais");
  const titulos = [];
  const claves = [];
  const numericas = [];
  tabla.claves.forEach((clave, i) => {
    if (i === equipo) return;
    titulos.push(tabla.titulos[i]);
    claves.push(clave);
    numericas.push(tabla.numericas[i]);
    if (clave === "ip" && !yaTienePais) {
      titulos.push("País");
      claves.push("pais");
      numericas.push(false);
    }
  });
  const filas = tabla.filas.map((fila) => {
    const nueva = {};
    for (const clave of claves) nueva[clave] = clave === "pais" && !yaTienePais ? "" : fila[clave];
    return nueva;
  });
  return { titulos, claves, numericas, filas, vacia: tabla.vacia };
}

// ---------- Lo consultado ----------

// Lo que ya se sabe: IP -> [código de país, fecha en milisegundos]. Vive en
// memoria y se copia a localStorage; si el navegador no deja guardarlo, se
// queda solo en memoria. Una consulta que falla no se guarda, para poder
// reintentarla.
let memoria = null;
let sucio = false;

function leer() {
  if (memoria) return memoria;
  memoria = { paises: new Map(), bloqueadoHasta: 0 };
  try {
    const guardado = JSON.parse(localStorage.getItem(CLAVE) || "null");
    if (guardado && typeof guardado === "object") {
      if (guardado.paises && typeof guardado.paises === "object") {
        for (const [ip, valor] of Object.entries(guardado.paises)) {
          if (ipPublica(ip) && Array.isArray(valor)) memoria.paises.set(ip, [String(valor[0] || ""), Number(valor[1]) || 0]);
        }
      }
      memoria.bloqueadoHasta = Number(guardado.bloqueadoHasta) || 0;
    }
  } catch (e) {
    // Sin almacenamiento, o con un dato que no se puede leer: se empieza de cero.
  }
  const vence = Date.now() - DIAS * 86400000;
  for (const [ip, [, fecha]] of memoria.paises) {
    if (!(fecha > vence)) {
      memoria.paises.delete(ip);
      sucio = true;
    }
  }
  return memoria;
}

function guardar() {
  if (!memoria || !sucio) return;
  const datos = { paises: {}, bloqueadoHasta: memoria.bloqueadoHasta };
  for (const [ip, [codigo, fecha]] of memoria.paises) datos.paises[ip] = [codigo, fecha];
  sucio = false;
  try {
    localStorage.setItem(CLAVE, JSON.stringify(datos));
  } catch (e) {
    // No se pudo guardar: la próxima vez se volverá a consultar.
  }
}

// Consulta el país de cada IP. Devuelve { paises, fallidas, limite }: paises
// es un Map de IP a código de país (con "" cuando no se pudo saber), fallidas
// las IPs que quedan por consultar y limite los segundos que faltan para que
// ipwho.is vuelva a aceptar consultas (0 si no hay límite).
export async function consultarPaises(ips, opciones = {}) {
  const buscar = opciones.buscar || ((url, init) => fetch(url, init));
  const espera = opciones.espera || ESPERA;
  const ahora = opciones.ahora || (() => Date.now());
  const { paises } = leer();
  const textos = (ips || []).map((ip) => String(ip === undefined || ip === null ? "" : ip).trim());
  const publicas = [...new Set(textos)].filter(ipPublica);
  const pendientes = publicas.filter((ip) => !paises.has(ip));
  const fallidas = [];
  let limite = 0;
  for (let i = 0; i < pendientes.length; i += A_LA_VEZ) {
    if (memoria.bloqueadoHasta > ahora()) {
      fallidas.push(...pendientes.slice(i));
      break;
    }
    const tanda = pendientes.slice(i, i + A_LA_VEZ);
    const resultados = await Promise.all(tanda.map((ip) => consultar(ip, buscar, espera)));
    resultados.forEach((resultado, j) => {
      if (!resultado.respondida) fallidas.push(tanda[j]);
      if (resultado.espera > limite) limite = resultado.espera;
    });
    if (limite > 0) {
      memoria.bloqueadoHasta = ahora() + limite * 1000;
      sucio = true;
      fallidas.push(...pendientes.slice(i + tanda.length));
      break;
    }
  }
  guardar();
  const restante = memoria.bloqueadoHasta > ahora() ? Math.ceil((memoria.bloqueadoHasta - ahora()) / 1000) : 0;
  return {
    paises: new Map(publicas.map((ip) => [ip, (paises.get(ip) || [""])[0]])),
    fallidas,
    limite: restante
  };
}

async function consultar(ip, buscar, espera) {
  const control = new AbortController();
  const reloj = setTimeout(() => control.abort(), espera);
  try {
    const respuesta = await buscar(API + encodeURIComponent(ip), { signal: control.signal });
    if (respuesta.status === 429) {
      const aviso = respuesta.headers && typeof respuesta.headers.get === "function"
        ? Number(respuesta.headers.get("Retry-After"))
        : NaN;
      return { respondida: false, espera: Number.isFinite(aviso) && aviso > 0 ? aviso : BLOQUEO_SIN_AVISO };
    }
    if (!respuesta.ok) return { respondida: false, espera: 0 };
    const datos = await respuesta.json();
    const codigo = datos && datos.success === true ? String(datos.country_code || "").toUpperCase() : "";
    leer().paises.set(ip, [/^[A-Z]{2}$/.test(codigo) && codigo !== "XX" ? codigo : "", Date.now()]);
    sucio = true;
    return { respondida: true, espera: 0 };
  } catch (e) {
    return { respondida: false, espera: 0 };
  } finally {
    clearTimeout(reloj);
  }
}
