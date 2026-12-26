// Motor principal: bucle, cámara, jugador, eventos, pasos y guardado.
import * as THREE from "../vendor/three.module.js";
import { crearEntrada } from "./motor/entrada.js";
import { crearAudio } from "./motor/audio.js";
import { cargarGuardado, guardar, borrarGuardado, cargarGuardadoLocal, borrarGuardadoLocal } from "./motor/guardado.js";
import {
  BASE_NUBE,
  crearCliente,
  cifrarTexto,
  descifrarTexto,
  leerSesion,
  guardarSesion,
  borrarSesion,
  leerClaveLocal,
  guardarClaveLocal,
  borrarClaveLocal
} from "./motor/cuenta.js";
import { crearInterfaz } from "./motor/ui.js";
import { crearPersonaje, FICHAS } from "./motor/personajes.js";
import { crearCuerdas } from "./motor/atado.js";
import { crearPostura, crearAgarre, POSTURAS, buscarNodo } from "./motor/posturas.js";
import { precargarModelos } from "./motor/modelos3d.js";
import { AMBIENTES, mezclarAmbiente, crearCielo, crearLuces, crearNiebla, crearMarcador, crearOrbe, crearLiahona, crearArbolVida } from "./motor/mundo.js";
import { construirEscena, liberarEscena } from "./escenas.js";
import { CAPITULOS, TEXTO_FINAL } from "./datos/guion.js";
import { ESCENAS } from "./datos/mapa.js";
import { VERSICULOS } from "./datos/versiculos.js";
import * as J from "./juego.js";
import { resolverColision } from "./motor/colisiones.js";
import { crearVisitas } from "./motor/visitas.js";
import { crearUbicacion } from "./motor/ubicacion.js";
import { esAdministrador } from "./motor/estadisticas.js";
import { crearRetoUI } from "./motor/retoUI.js";
import { opcionesParaCrisis, SITUACIONES, referenciaDeVersiculo, textoDeVersiculo } from "./motor/versiculos.js";
import { rezar, rendirse, consultarDiario } from "./motor/rezar.js";
import { datosDeLabor, recompensaDe } from "./motor/labores.js";
import { objetoDe, crearObjetoMundo, animarObjeto } from "./motor/objetos.js";
import { seAdelanta, teAvisan, rezaSinCrisis, resumenDeLaFamilia, estadoDeLaFamilia } from "./motor/familia.js";
import { aplicarCoste, textoDelCoste } from "./motor/costes.js";

const visitas = crearVisitas();
// La ubicación solo se pide cuando el jugador lo elige: el módulo no hace
// nada hasta que se llama a compartir().
const ubicacion = crearUbicacion({ sesion: () => visitas.sesion });

// La cuenta con la que se esta jugando. Sin cuenta el juego va en modo
// invitado: la partida no se guarda en ningun sitio.
const nube = crearCliente({ base: BASE_NUBE });
let cuenta = null;        // {nombre, token, expira}
let claveCifrado = null;  // la clave con la que se cifra la partida
let nubeTimer = null;
const lienzo = document.getElementById("lienzo");

let render;
try {
  render = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, powerPreference: "high-performance" });
} catch (e) {
  ui.error("Tu navegador no pudo iniciar WebGL. Prueba con otro navegador o activa la aceleración de hardware.");
  throw e;
}
render.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
render.shadowMap.enabled = true;
render.shadowMap.type = THREE.PCFShadowMap;
render.toneMapping = THREE.ACESFilmicToneMapping;
// Con el filtro de cine el terreno se apagaba mucho: el sol bajo del atardecer
// dejaba el suelo casi negro. Con mas exposicion el paisaje se lee.
render.toneMappingExposure = 1.35;

const escena = new THREE.Scene();
const camara = new THREE.PerspectiveCamera(55, 1, 0.3, 1800);
const entrada = crearEntrada({ lienzo });
const audio = crearAudio();
// La interfaz necesita el audio para los avisos de las partidas.
const ui = crearInterfaz({ audio });
const retoUI = crearRetoUI({ entrada, ui, audio });

// Donde aparece el ángel en cada escena. Se coloca junto a la roca, a la
// oquedad o al árbol, que es donde Nefi lo ve en la visión.
const ANGEL = {
  ciudad1: { x: 5.2, z: 16.4, yaw: 2.2 },
  ciudad3: { x: -30, z: 41.2, yaw: 0 },
  arbol: { x: 0, z: -3.5, yaw: 0 },
  vision: { x: 0, z: -5, yaw: 0 },
  visionNefi: { x: 4.5, z: -17, yaw: 0 },
  costa: { x: 3, z: 9, yaw: 0 }
};

const G = {
  modo: "titulo",
  estado: null,
  cap: null,
  mundo: null,
  claveEscena: null,
  jugador: crearPersonaje("nefi"),
  npcs: {},
  especiales: {},
  seguidores: [],
  // Los que caminan tomados de la barra de hierro.
  caminantes: [],
  // El objeto escondido del capitulo, mientras no se encuentra.
  objetoMundo: null,
  obstaculos: [],
  historial: [],
  ambienteActual: null,
  ambienteDesde: null,
  ambienteObjetivo: null,
  ambienteT: 1,
  camara: { yaw: Math.PI, pitch: 0.44, dist: 9.5 },
  camaraMira: new THREE.Vector3(),
  persecucion: null,
  orbe: null,
  orbeRuta: null,
  liahona: null,
  liahonaRuta: [],
  marcador: null,
  tiempo: 0,
  enfoque: null,
  objetivoCercano: null,
  // La camara con intencion: cuando alguien habla, la camara se coloca sola
  // detras de Nefi para verle la cara, y luego el jugador manda.
  enfoqueGiro: null,
  enfoqueAjuste: 0,
  // La altura de la cámara que el jugador había elegido, para volver a ella.
  enfoquePitch: null,
  // Sacudida de camara (un golpe, una tormenta): se va apagando sola.
  sacudida: 0,
  // Los personajes que ya han saludado en este dialogo.
  saludados: new Set(),
  fondoNegro: false,
  maxCapitulo: 1,
  // Las ligaduras de Nefi (1 Nefi 7:16-18).
  atado: false,
  // Mientras esta abierto el panel de cuenta el juego queda quieto.
  cuentasAbierto: false,
  posturaAtado: null,
  cuerdas: crearCuerdas()
};
escena.add(G.cuerdas.grupo);
// El modelo 3D de Nefi llega después: cuando cambia sus materiales, hay que
// volver a pintarle la ropa que lleva.
G.jugador.userData.alCargarModelo = aplicarAspecto;

let cielo = null;
let luces = null;
let niebla = null;

function aplicarAmbiente(amb) {
  if (!cielo) {
    cielo = crearCielo(amb);
    escena.add(cielo);
    luces = crearLuces(escena, amb);
    niebla = crearNiebla(escena, amb);
  }
  cielo.userData.aplicar(amb);
  luces.aplicar(amb);
  niebla(amb);
  G.ambienteActual = amb;
}

function altura(x, z) {
  return G.mundo ? G.mundo.altura(x, z) : 0;
}

// ---------- Mundo ----------
function prepararMundo(clave, ambiente) {
  if (G.mundo) {
    escena.remove(G.mundo.grupo);
    liberarEscena(G.mundo);
  }
  // Las ligaduras de Nefi no sobreviven a un cambio de escena.
  G.atado = false;
  G.posturaAtado = null;
  G.cuerdas.ocultar();
  G.mundo = construirEscena(clave, {
    noche: ambiente === "noche",
    // Las planchas de bronce están en la tienda de Lehi desde que Nefi las trae.
    planchas: !!(G.estado && G.estado.inventario.includes("planchas"))
  });
  G.claveEscena = clave;
  escena.add(G.mundo.grupo);
  G.obstaculos = G.mundo.obstaculos;
  G.npcs = {};
  const tabla = ESCENAS[clave].npcs || {};
  for (const [id, p] of Object.entries(tabla)) {
    const g = crearPersonaje(p.ficha || id);
    g.position.set(p.x, altura(p.x, p.z), p.z);
    g.rotation.y = p.yaw || 0;
    g.userData.gesto = p.gesto || "quieto";
    // En la tienda, la familia está sentada en el suelo.
    g.userData.sentado = !!p.sentado;
    // Los personajes que solo aparecen en un momento del guion (la virgen, el
    // Cordero, Juan) empiezan ocultos y el guion los muestra cuando toca.
    g.visible = !p.oculto;
    g.userData.ruta = null;
    g.userData.velocidad = 0;
    G.mundo.grupo.add(g);
    G.npcs[id] = g;
  }

  G.especiales = { ...G.mundo.especiales };
  const angel = crearPersonaje("angel");
  angel.visible = false;
  // El angel empieza oculto: su luz tambien, para que no bathe la ciudad.
  angel.traverse((o) => {
    if (o.isLight) {
      o.userData.intensidadOriginal = o.intensity;
      o.intensity = 0;
    }
  });
  const pa = ANGEL[clave] || { x: 0, z: 0, yaw: 0 };
  angel.position.set(pa.x, altura(pa.x, pa.z) + 0.5, pa.z);
  angel.rotation.y = pa.yaw;
  G.mundo.grupo.add(angel);
  G.especiales.angel = angel;

  G.marcador = crearMarcador();
  G.marcador.visible = false;
  G.mundo.grupo.add(G.marcador);

  G.orbe = crearOrbe({ x: 0, z: 0 });
  G.orbe.visible = false;
  G.mundo.grupo.add(G.orbe);
  G.orbeRuta = null;

  // La Liahona solo existe donde el juego la coloca.
  G.liahona = null;

  G.mundo.grupo.add(G.jugador);
  prepararCaminantes();
  G.historial = [];
  G.seguidores = [];
  G.persecucion = null;
  G.enfoque = null;
  // Sin persecución no hay peligro: la melodia vuelve a su intensidad normal.
  audio.intensidad(0);
  aplicarAmbiente(AMBIENTES[ambiente] || AMBIENTES.dia);
  G.ambienteDesde = G.ambienteActual;
  G.ambienteObjetivo = G.ambienteActual;
  G.ambienteT = 1;
}

function colocarEnInicio(clave, cap, desde) {
  const datos = ESCENAS[clave];
  // Si se viene de otra escena que tiene una salida hacia esta, se aparece
  // allí: junto a la puerta de la tienda de Lehi al salir de ella.
  const salida = datos && datos.salidas && desde ? datos.salidas[desde] : null;
  // Un capitulo puede tener su propio punto de entrada en la escena (el
  // capitulo 18 empieza en la orilla, con el barco delante). Solo cuenta al
  // empezar el capitulo: si no, al cambiar de escena a mitad del capitulo
  // (al zarpar, por ejemplo) el jugador apareceria en la orilla, en el agua.
  const propio = !desde && cap && cap.inicioEscena;
  const ini = salida || propio || (datos && datos.inicio) || cap.inicio;
  colocarJugador(ini.x, ini.z, ini.yaw || 0);
}

function colocarJugador(x, z, yaw) {
  G.jugador.position.set(x, altura(x, z), z);
  G.jugador.rotation.y = yaw;
  G.camara.yaw = yaw + Math.PI;
  G.camara.pitch = 0.34;
  G.historial = [{ x, z }];
  G.camaraMira.set(x, altura(x, z) + 1.3, z);
}

function mostrarEntidad(id, visible) {
  // Los especiales de la escena (el angel, el pilar de fuego, los cielos
  // abiertos, el edificio de la vision, la tempestad) y los personajes.
  const e = G.especiales[id];
  if (e) {
    e.visible = visible;
    // Los especiales con volumen (el barco) solo estorban mientras se ven.
    if (e.userData && e.userData.obstaculos) {
      for (const o of e.userData.obstaculos) {
        const i = G.obstaculos.indexOf(o);
        if (visible && i < 0) G.obstaculos.push(o);
        else if (!visible && i >= 0) G.obstaculos.splice(i, 1);
      }
    }
    // La luz del angel ilumina aunque el grupo este oculto, asi que hay
    // que apagarla a mano: de lo contrario baña la plaza de noche.
    if (id === "angel") {
      e.traverse((o) => {
        if (o.isLight) o.intensity = visible ? o.userData.intensidadOriginal : 0;
      });
    }
    return;
  }
  const n = G.npcs[id];
  if (n) n.visible = visible;
}

function posicionDe(id) {
  if (id === "nefi") return G.jugador.position;
  // Cualquier especial de la escena (el angel, el pilar, la cruz, el edificio)
  // o un personaje.
  const e = G.especiales[id];
  if (e) return e.position;
  const n = G.npcs[id];
  return n ? n.position : null;
}

// El nombre de un personaje va sobre su cabeza, pero en los primeros planos
// tapaba la cara: cuando la camara esta cerca, o cuando el personaje es el
// que esta hablando, el nombre baja a los pies.
function colocarEtiqueta(npc) {
  const etiqueta = npc.userData.etiqueta;
  if (!etiqueta) return;
  const d = npc.position.distanceTo(camara.position);
  // Muy cerca de la camara el cartel tapa la pantalla entera: se esconde.
  if (d < 6) {
    etiqueta.visible = false;
    return;
  }
  etiqueta.visible = npc.position.distanceTo(G.jugador.position) < 26;
  const cerca = G.enfoque === npc.userData.id || d < 11;
  etiqueta.position.y = cerca ? npc.userData.etiquetaPies : npc.userData.etiquetaCabeza;
}

function ponerGesto(id, gesto) {
  if (id === "nefi") {
    G.jugador.userData.gesto = gesto;
    return;
  }
  const n = G.npcs[id];
  if (n) n.userData.gesto = gesto;
}

function estaCaminando(id) {
  const n = G.npcs[id];
  return !!(n && n.userData.ruta && n.userData.ruta.length);
}

// El ángulo de cámara que deja al que habla delante de Nefi, como un
// encuadre por encima del hombro.
function yawParaEncuadre(id) {
  const p = posicionDe(id);
  const j = G.jugador.position;
  if (!p) return null;
  return Math.atan2(-(p.x - j.x), -(p.z - j.z));
}

// El que habla se vuelve hacia Nefi y le saluda: un personaje que sigue
// mirando hacia otro lado mientras habla parece un mueble.
function mirarA(id, objetivo) {
  if (id === "nefi") {
    G.jugador.userData.mirando = objetivo;
    return;
  }
  const n = G.npcs[id];
  if (n) n.userData.mirando = objetivo;
}

function saludarA(id) {
  if (!G.npcs[id] || G.saludados.has(id)) return;
  G.saludados.add(id);
  ponerGesto(id, "alabar");
  setTimeout(() => {
    const n = G.npcs[id];
    if (n && n.userData.gesto === "alabar") ponerGesto(id, "quieto");
  }, 1300);
}

// La camara tiembla: un golpe, un trueno, una tree que cae.
function sacudir(amplitud) {
  G.sacudida = Math.max(G.sacudida, amplitud || 0.12);
}

function moverNpc(id, destino, rapido = false) {
  const n = G.npcs[id];
  if (!n) return;
  const ruta = (destino.via || []).map(([x, z]) => ({ x, z }));
  ruta.push({ x: destino.x, z: destino.z });
  n.userData.ruta = ruta;
  n.userData.yawFinal = destino.yaw;
  // Los que se lanzan sobre Nefi van corriendo, no andando.
  n.userData.velocidadRuta = rapido ? 6.6 : 3.4;
}

// ---------- Las ligaduras de Nefi (1 Nefi 7:16-18) ----------
const esperar = (ms) => new Promise((resolver) => setTimeout(resolver, ms));

// Espera a que los personajes dados terminen su ruta.
async function esperarLlegada(ids, ms = 12000) {
  const t0 = performance.now();
  while (performance.now() - t0 < ms) {
    if (ids.every((id) => !estaCaminando(id))) return true;
    await esperar(60);
  }
  return false;
}

// Coloca a los personajes dados a los lados del jugador, mirándolo.
function rodearJugador(ids, distancia = 0.95, rapido = false) {
  const p = G.jugador.position;
  const base = G.jugador.rotation.y;
  const lista = ids.filter((id) => G.npcs[id] && G.npcs[id].visible);
  lista.forEach((id, i) => {
    const lado = i % 2 === 0 ? 1 : -1;
    const ang = base + lado * (Math.PI / 2 - 0.3) + Math.floor(i / 2) * lado * 0.6;
    const x = p.x + Math.sin(ang) * distancia;
    const z = p.z + Math.cos(ang) * distancia;
    moverNpc(id, { x, z, yaw: Math.atan2(p.x - x, p.z - z) }, rapido);
  });
  return lista;
}

// Los materiales de un personaje, para poder transparentarlo.
function materialesDe(n) {
  const lista = new Set();
  n.traverse((o) => {
    if (!o.isMesh || !o.material) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    for (const m of mats) lista.add(m);
  });
  return lista;
}

// El personaje se desvanece: aparece o desaparece ante los ojos del jugador.
async function desvanecer(id, duracion = 1200, aparecer = false) {
  const n = G.npcs[id];
  if (!n) return;
  const mats = materialesDe(n);
  for (const m of mats) {
    m.transparent = true;
    m.opacity = aparecer ? 0 : 1;
    m.depthWrite = !aparecer;
  }
  const t0 = performance.now();
  while (performance.now() - t0 < duracion) {
    const t = Math.min(1, (performance.now() - t0) / duracion);
    for (const m of mats) m.opacity = aparecer ? t : 1 - t;
    await esperar(30);
  }
  for (const m of mats) {
    m.opacity = 1;
    m.transparent = false;
    m.depthWrite = true;
  }
  if (!aparecer) n.visible = false;
}

// Los puntos del esqueleto donde van las cuerdas, en el espacio del mundo.
function puntosDe(personaje) {
  const u = personaje.userData;
  const p = new THREE.Vector3();
  const e = new THREE.Vector3();
  const deNodo = (nodo) => {
    if (!nodo) return null;
    nodo.getWorldPosition(p);
    e.set(0, 1, 0).transformDirection(nodo.matrixWorld);
    return { p: p.clone(), e: e.clone() };
  };
  if (u.modelo3d && u.raiz) {
    return {
      munecaIzq: deNodo(buscarNodo(u.raiz, "mano_izq")),
      munecaDer: deNodo(buscarNodo(u.raiz, "mano_der")),
      tobilloIzq: deNodo(buscarNodo(u.raiz, "pie_izq")),
      tobilloDer: deNodo(buscarNodo(u.raiz, "pie_der"))
    };
  }
  const local = (objeto, x, y, z) => ({ p: objeto.localToWorld(new THREE.Vector3(x, y, z)), e: new THREE.Vector3(0, 1, 0) });
  return {
    munecaIzq: local(u.brazoIzq, 0, -0.58, 0),
    munecaDer: local(u.brazoDer, 0, -0.58, 0),
    tobilloIzq: local(u.cuerpo, -0.09, 0.09, 0),
    tobilloDer: local(u.cuerpo, 0.09, 0.09, 0)
  };
}

// Ata a Nefi sin animacion (al retomar la partida en mitad del episodio).
function atarSinAnimacion() {
  if (G.atado) return;
  G.atado = true;
  G.posturaAtado = crearPostura(G.jugador, POSTURAS.atado, { duracion: 0.02, oscilar: 0.05 });
  G.cuerdas.mostrar(true);
}

// Lamán y Lemuel se lanzan sobre Nefi, le sujetan las muñecas y lo atan.
async function animarAtado(por) {
  G.enfoque = "nefi";
  sacudir(0.16);
  const ids = rodearJugador(por, 0.95, true);
  if (!ids.length) {
    atarSinAnimacion();
    return;
  }
  await esperarLlegada(ids);
  const posturas = ids.map((id) => crearPostura(G.npcs[id], POSTURAS.atar, { duracion: 0.4, oscilar: 0.22 }));
  await esperar(420);
  audio.cadenas();
  G.atado = true;
  // Con las cuerdas puestas, Nefi forcejea un poco para que se note la ligadura.
  G.posturaAtado = crearPostura(G.jugador, POSTURAS.atado, { duracion: 0.5, oscilar: 0.05 });
  G.cuerdas.mostrar();
  await esperar(1200);
  for (const postura of posturas) postura.soltar();
  rodearJugador(ids, 1.7);
  await esperar(450);
  ui.aviso("Te han atado con cuerdas.", 2600);
}

// Las ligaduras de las manos y de los pies caen al suelo.
async function soltarAtado() {
  if (!G.atado) return;
  G.atado = false;
  if (G.posturaAtado) G.posturaAtado.soltar();
  G.posturaAtado = null;
  G.cuerdas.soltar();
  await esperar(1000);
}

// Los que se lanzan sobre Nefi, o se interponen entre él y sus hermanos.
async function animarAcercar(ids) {
  const lista = rodearJugador(ids, 1.05, true);
  if (!lista.length) return;
  await esperarLlegada(lista);
  await esperar(250);
}

function actualizarCuerdas(dt) {
  const c = G.cuerdas;
  if (!c || c.estado.modo === "oculto") return;
  const p = G.jugador.position;
  c.actualizar(dt, { origen: p, puntos: puntosDe(G.jugador) });
}

// ---------- Los que caminan tomados de la barra de hierro ----------
// En la visión de Lehi (capítulo 8), algunos de los que están en el valle
// caminan asidos a la barra desde el vapor de tinieblas hasta el árbol de la
// vida, toman un fruto y se lo comen.
const VELOCIDAD_BARRA = 1.9;
const DISTANCIA_BARRA = 0.42;
const vBarra = new THREE.Vector3();
const vFruto = new THREE.Vector3();

// Un punto del recorrido de la barra: 0 es el extremo del oeste y 1 el árbol.
function puntoDeRuta(ruta, s) {
  const n = ruta.length;
  const f = Math.max(0, Math.min(1, s)) * (n - 1);
  const i = Math.min(n - 2, Math.floor(f));
  const k = f - i;
  const a = ruta[i];
  const b = ruta[i + 1];
  const dx = b[0] - a[0];
  const dz = b[1] - a[1];
  const d = Math.hypot(dx, dz) || 1;
  return { x: a[0] + dx * k, z: a[1] + dz * k, dx: dx / d, dz: dz / d };
}

// El sitio donde camina el que va tomado de la barra: a un lado, con la barra
// siempre a su derecha. direccion = 1 hacia el árbol, -1 de vuelta.
function sitioEnBarra(ruta, s, direccion) {
  const p = puntoDeRuta(ruta, s);
  return {
    x: p.x + p.dz * direccion * DISTANCIA_BARRA,
    z: p.z - p.dx * direccion * DISTANCIA_BARRA,
    yaw: Math.atan2(p.dx * direccion, p.dz * direccion),
    punto: p
  };
}

function situarEnBarra(npc, c) {
  const sitio = sitioEnBarra(c.barra.userData.ruta, c.s, c.direccion);
  npc.position.x = sitio.x;
  npc.position.z = sitio.z;
  npc.rotation.y = sitio.yaw;
  c.punto = sitio.punto;
}

// El punto de la barra que el caminante tiene a su lado.
function puntoDeAgarre(npc) {
  const c = npc.userData.caminante;
  if (!c || !c.punto) return null;
  return vBarra.set(c.punto.x, altura(c.punto.x, c.punto.z) + c.barra.userData.alto, c.punto.z);
}

// El fruto que cuelga más a mano del caminante.
function frutoCercano(npc) {
  const arbol = G.especiales.arbol;
  const frutos = arbol && arbol.userData.frutos;
  if (!frutos) return null;
  let mejor = null;
  let mejorD = Infinity;
  for (const f of frutos.children) {
    // Solo los que cuelgan a la altura de la mano.
    if (!f.visible || f.position.y > 1.6) continue;
    f.getWorldPosition(vFruto);
    const d = Math.hypot(vFruto.x - npc.position.x, vFruto.z - npc.position.z);
    if (d < mejorD) {
      mejorD = d;
      mejor = f;
    }
  }
  return mejor;
}

function puntoDeFruto(npc) {
  const c = npc.userData.caminante;
  if (!c || !c.fruto) return null;
  c.fruto.getWorldPosition(vFruto);
  return vFruto;
}

function puntoDeBoca(npc) {
  const cabeza = npc.userData.raiz ? buscarNodo(npc.userData.raiz, "cabeza") : null;
  if (!cabeza) return null;
  cabeza.updateWorldMatrix(true, false);
  return vFruto.set(0, 0.05, 0.2).applyMatrix4(cabeza.matrixWorld);
}

// La mano libre: primero sube hacia el fruto, después lo lleva a la boca.
const objetivoMano = (npc) => (npc.userData.caminante.fase === "alcanzar" ? puntoDeFruto(npc) : puntoDeBoca(npc));

function soltarAgarre(c) {
  if (c.control) c.control.soltar();
  c.control = null;
}

// Toma la barra con la mano derecha. No se puede hasta que el brazo anterior
// ha terminado de soltarse.
function tomarBarra(npc, c) {
  if (npc.userData.superposicion) return false;
  c.control = crearAgarre(npc, "der", () => puntoDeAgarre(npc));
  return true;
}

// El fruto pasa del árbol a la mano del caminante.
function darFruto(npc, c) {
  const arbol = G.especiales.arbol;
  const mat = arbol && arbol.userData.materialFruto;
  const mano = npc.userData.raiz ? buscarNodo(npc.userData.raiz, "mano_izq") : null;
  c.fruto.visible = false;
  if (!mano || !mat) return;
  const fruta = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), mat);
  fruta.position.set(0, -0.06, 0.07);
  mano.add(fruta);
  c.mano = fruta;
}

function quitarFruto(c) {
  if (!c.mano) return;
  c.mano.removeFromParent();
  c.mano.geometry.dispose();
  c.mano = null;
}

// Camina en línea recta hasta un punto; devuelve true al llegar.
function moverHacia(npc, x, z, vel, dt) {
  const dx = x - npc.position.x;
  const dz = z - npc.position.z;
  const d = Math.hypot(dx, dz);
  if (d < 0.1) return true;
  const paso = Math.min(d, vel * dt);
  npc.position.x += (dx / d) * paso;
  npc.position.z += (dz / d) * paso;
  npc.rotation.y = Math.atan2(dx, dz);
  npc.userData.moviendose = true;
  npc.userData.velocidad = vel;
  return false;
}

function prepararCaminantes() {
  G.caminantes = [];
  const barra = G.especiales.barra;
  const tabla = ESCENAS[G.claveEscena].caminantes;
  if (!barra || !barra.userData.ruta || !tabla) return;
  for (const [id, avance] of Object.entries(tabla)) {
    const npc = G.npcs[id];
    if (!npc) continue;
    const c = { fase: "ida", t: 0, s: avance, direccion: 1, barra, punto: null, fruto: null, mano: null, control: null };
    npc.userData.caminante = c;
    G.caminantes.push(npc);
    situarEnBarra(npc, c);
    tomarBarra(npc, c);
  }
}

// Al llegar al árbol, suelta la barra y va hacia el fruto.
function irPorFruto(npc, c) {
  const fruto = frutoCercano(npc);
  if (!fruto) {
    // No queda ningún fruto a mano: vuelve por donde vino.
    c.fase = "regreso";
    return;
  }
  soltarAgarre(c);
  c.fruto = fruto;
  c.fase = "fruto";
}

function actualizarCaminantes(dt) {
  for (const npc of G.caminantes) {
    if (!npc.visible) continue;
    const u = npc.userData;
    const c = u.caminante;
    const ruta = c.barra.userData.ruta;
    const largo = c.barra.userData.largo;
    u.moviendose = false;
    if (c.fase === "ida" || c.fase === "vuelta") {
      c.s += ((c.fase === "ida" ? 1 : -1) * VELOCIDAD_BARRA * dt) / largo;
      const fin = c.fase === "ida" ? c.s >= 1 : c.s <= 0;
      c.s = Math.max(0, Math.min(1, c.s));
      situarEnBarra(npc, c);
      if (!fin) {
        u.moviendose = true;
        u.velocidad = VELOCIDAD_BARRA;
      } else if (c.fase === "ida") {
        irPorFruto(npc, c);
      } else {
        // Al final del recorrido suelta la barra y descansa.
        soltarAgarre(c);
        c.fase = "espera";
        c.t = 2.5;
      }
      continue;
    }
    if (c.fase === "fruto") {
      const arbol = G.especiales.arbol;
      if (!c.fruto || !arbol) {
        c.fase = "regreso";
        continue;
      }
      // El fruto gira con la copa: se va siempre hacia donde está ahora.
      c.fruto.getWorldPosition(vFruto);
      const dx = vFruto.x - arbol.position.x;
      const dz = vFruto.z - arbol.position.z;
      const d = Math.hypot(dx, dz) || 1;
      if (moverHacia(npc, vFruto.x + (dx / d) * 0.3, vFruto.z + (dz / d) * 0.3, VELOCIDAD_BARRA * 1.2, dt)) {
        npc.rotation.y = Math.atan2(arbol.position.x - npc.position.x, arbol.position.z - npc.position.z);
        c.fase = "alcanzar";
        c.t = 0;
      }
      continue;
    }
    if (c.fase === "alcanzar") {
      if (!c.control && !u.superposicion) c.control = crearAgarre(npc, "izq", objetivoMano);
      c.t += dt;
      if (c.t >= 0.8) {
        darFruto(npc, c);
        c.fase = "comer";
        c.t = 0;
      }
      continue;
    }
    if (c.fase === "comer") {
      c.t += dt;
      if (c.mano) c.mano.scale.setScalar(Math.max(0.02, 1 - c.t / 1.9));
      if (c.t >= 2.4) {
        quitarFruto(c);
        soltarAgarre(c);
        c.fase = "regreso";
      }
      continue;
    }
    if (c.fase === "regreso") {
      // Vuelve al extremo de la barra, por el otro lado, y la toma otra vez.
      const sitio = sitioEnBarra(ruta, 1, -1);
      if (moverHacia(npc, sitio.x, sitio.z, VELOCIDAD_BARRA, dt)) {
        npc.rotation.y = sitio.yaw;
        c.s = 1;
        c.direccion = -1;
        situarEnBarra(npc, c);
        if (tomarBarra(npc, c)) c.fase = "vuelta";
      }
      continue;
    }
    if (c.fase === "espera") {
      c.t -= dt;
      if (c.t <= 0) c.fase = "cruzar";
      continue;
    }
    if (c.fase === "cruzar") {
      // Rodea el extremo de la barra para volver a tomarla por el otro lado.
      const sitio = sitioEnBarra(ruta, 0, 1);
      if (moverHacia(npc, sitio.x, sitio.z, VELOCIDAD_BARRA, dt)) {
        npc.rotation.y = sitio.yaw;
        c.s = 0;
        c.direccion = 1;
        situarEnBarra(npc, c);
        if (c.fruto) c.fruto.visible = true;
        c.fruto = null;
        if (tomarBarra(npc, c)) c.fase = "ida";
      }
    }
  }
}

// ---------- Estado y pasos ----------
function estadoInicialDe(capitulo) {
  const estado = J.crearEstado(capitulo);
  if (capitulo >= 5) estado.inventario = ["planchas"];
  // A partir del capitulo 17 ya se llevan la Liahona y el arco de madera, y
  // desde el 18 el barco esta terminado.
  if (capitulo >= 17) estado.inventario.push("liahona", "arco");
  if (capitulo >= 18) estado.inventario.push("barco");
  return estado;
}

function actualizarHud() {
  if (!G.cap || !G.estado) return;
  const paso = J.pasoActual(G.estado);
  let progreso = "";
  if (paso && (paso.requeridos || 1) > 1) {
    progreso = `${Math.min(G.estado.progreso, paso.requeridos)} de ${paso.requeridos}`;
  }
  ui.actualizarHud({
    cita: G.cap.cita,
    titulo: G.cap.titulo,
    objetivo: paso ? paso.objetivo : "Capítulo completado. Recorre el lugar cuanto quieras.",
    progreso,
    stats: G.estado,
    inventario: G.estado.inventario
  });
  ui.mostrarDia(paso && paso.dia ? paso.dia : null);
}

function guardarProgreso() {
  if (!G.estado) return;
  // Sin cuenta no se guarda nada: el modo invitado no deja rastro.
  if (!cuenta) return;
  guardar(
    { version: 1, estado: G.estado, maxCapitulo: G.maxCapitulo, actualizado: Date.now() },
    cuenta.nombre
  );
  programarSubida();
}

async function aplicarPaso() {
  const paso = J.pasoActual(G.estado);
  const cap = G.cap;
  if (!paso) {
    G.marcador.visible = false;
    G.orbe.visible = false;
    G.persecucion = null;
    actualizarHud();
    return;
  }
  const clave = J.escenaDePaso(cap, G.estado.paso);
  if (G.claveEscena !== clave) {
    const anterior = G.claveEscena;
    prepararMundo(clave, paso.ambiente || cap.ambiente);
    colocarEnInicio(clave, cap, anterior);
  }
  const ambiente = AMBIENTES[paso.ambiente || cap.ambiente];
  // El paisaje sonoro sigue a la escena y a la hora del paso.
  audio.ambiente(paso.ambiente || cap.ambiente, J.escenaDePaso(cap, G.estado.paso));
  if (ambiente && ambiente !== G.ambienteObjetivo) {
    G.ambienteDesde = G.ambienteActual;
    G.ambienteObjetivo = ambiente;
    G.ambienteT = 0;
  }
  G.tiempoPaso = 0;
  G.pistaDicha = false;
  for (const id of paso.mostrar || []) mostrarEntidad(id, true);
  for (const id of paso.ocultar || []) mostrarEntidad(id, false);
  // El objeto escondido del capitulo: aparece en el mundo y la familia dice
  // por donde anda.
  if (G.objetoMundo && G.mundo) {
    G.mundo.grupo.remove(G.objetoMundo);
    G.objetoMundo = null;
  }
  if (paso.objeto && !J.objetoHallado(G.estado, paso.objeto.id)) {
    const datos = objetoDe(paso.objeto.id);
    if (datos && G.mundo) {
      const malla = crearObjetoMundo(datos);
      malla.userData.id = paso.objeto.id;
      malla.position.set(paso.objeto.x, altura(paso.objeto.x, paso.objeto.z), paso.objeto.z);
      G.mundo.grupo.add(malla);
      G.objetoMundo = malla;
      if (teAvisan(G.estado)) ui.aviso("Buscas " + datos.nombre + ". " + datos.pista, 4600);
    }
  }
  // Los que aparecen desvaneciéndose, como el hombre del manto blanco.
  if (paso.aparecer) await Promise.all(paso.aparecer.map((id) => desvanecer(id, 1200, true)));
  // Un paso puede empezar con Nefi ya atado (por ejemplo, al retomar la partida).
  if (paso.atado) atarSinAnimacion();
  for (const [id, destino] of Object.entries(paso.mover || {})) moverNpc(id, destino);

  const anteriores = G.seguidores;
  // Si la obediencia esta baja, Laman y Lemuel se te adelantan: no te siguen.
  G.seguidores = (paso.seguir || []).filter((id) => G.npcs[id] && !seAdelanta(id, G.estado));
  for (const id of anteriores) {
    if (G.seguidores.includes(id)) continue;
    const p = (ESCENAS[G.claveEscena].npcs || {})[id];
    if (p && G.npcs[id]) moverNpc(id, { x: p.x, z: p.z, yaw: p.yaw });
  }
  // Al iniciar un paso con seguidores, si vienen de otra escena los acercamos al jugador.
  if (G.seguidores.length) {
    const px = G.jugador.position.x;
    const pz = G.jugador.position.z;
    for (let i = 0; i < G.seguidores.length; i++) {
      const n = G.npcs[G.seguidores[i]];
      if (!n) continue;
      const d = Math.hypot(n.position.x - px, n.position.z - pz);
      if (d > 18) {
        const ang = G.jugador.rotation.y + Math.PI + (i - (G.seguidores.length - 1) / 2) * 0.45;
        const r = 1.8 + i * 0.45;
        const nx = px + Math.sin(ang) * r;
        const nz = pz + Math.cos(ang) * r;
        n.position.set(nx, altura(nx, nz), nz);
        n.rotation.y = G.jugador.rotation.y;
        n.userData.ruta = null;
      }
    }
  }

  G.persecucion = paso.persecucion
    ? { ...paso.persecucion, activo: false, t: 0, indice: {} }
    : null;
  if (paso.persecucion) {
    for (const id of paso.persecucion.siervos) {
      const s = G.npcs[id];
      if (s) {
        s.visible = true;
        s.userData.ruta = null;
        s.userData.gesto = "quieto";
      }
    }
  }
  if (paso.orbe) {
    G.orbeRuta = paso.orbe.map(([x, z]) => [x, z]);
    G.orbe.position.set(G.orbeRuta[0][0], altura(G.orbeRuta[0][0], G.orbeRuta[0][1]) + 1.6, G.orbeRuta[0][1]);
    G.orbe.visible = true;
  } else {
    G.orbe.visible = false;
    G.orbeRuta = null;
  }
  aplicarLiahona(paso.liahona || null);
  actualizarMarcador();
  actualizarHud();
  guardarProgreso();
}

function actualizarMarcador() {
  if (!G.estado) {
    if (G.marcador) G.marcador.visible = false;
    return;
  }
  const paso = J.pasoActual(G.estado);
  if (!paso || !paso.guia || !G.marcador) {
    if (G.marcador) G.marcador.visible = false;
    return;
  }
  let pos = null;
  // Si el objeto lleva mucho rato sin aparecer, el marcador se pone encima
  // de el: nadie se queda atascado buscando.
  if (paso.objeto && !J.objetoHallado(G.estado, paso.objeto.id) && G.tiempoPaso > 40) {
    pos = { x: paso.objeto.x, z: paso.objeto.z };
  } else if (paso.guia.zona) {
    const z = (ESCENAS[G.claveEscena].zonas || {})[paso.guia.zona];
    if (z) pos = { x: z.x, z: z.z };
  } else if (paso.guia.npc) {
    const n = G.npcs[paso.guia.npc];
    if (n) pos = { x: n.position.x, z: n.position.z };
  } else if (paso.guia.x !== undefined) {
    pos = paso.guia;
  }
  if (!pos) {
    G.marcador.visible = false;
    return;
  }
  G.marcador.visible = true;
  G.marcador.position.set(pos.x, altura(pos.x, pos.z), pos.z);
}

// ---------- Diálogos ----------
function prepararLinea(linea) {
  if (linea.narracion) return;
  const ficha = FICHAS[linea.q];
  linea.nombre = ficha ? ficha.nombre : "";
  linea.color = ficha ? "#" + new THREE.Color(ficha.tunica).getHexString() : "";
  linea.ref = linea.ref || J.referenciaDe(linea.v);
}

function cambiarAspecto(aspecto) {
  const m = G.jugador.userData.materiales;
  if (!m) return;
  // La tunica y el manto pueden estar en varias piezas: se repintan todas.
  const repintar = (materiales, color) => {
    if (color === undefined) return;
    for (const mat of materiales || []) {
      if (mat && mat.color) mat.color.set(color);
    }
  };
  repintar(m.tunica, aspecto.tunica);
  repintar(m.manto, aspecto.manto);
}

// La ropa de Nefi: la suya de siempre, o las ropas de Labán mientras dura el
// capítulo 4 (se guardan con la partida y se recuperan al empezar el 5).
const ROPA_NORMAL = { tunica: FICHAS.nefi.tunica, manto: FICHAS.nefi.manto };

function aplicarAspecto() {
  cambiarAspecto(J.aspectoDe(G.estado) || ROPA_NORMAL);
}

// Los versículos que el jugador acaba de leer quedan disponibles para rezar:
// un versículo citado o apuntado en el diario.
function desbloquearVersiculosDeLinea(linea) {
  if (linea.v) {
    const [c, a, b] = linea.v;
    for (let n = a; n <= (b || a); n++) J.desbloquearVersiculo(G.estado, `${c}:${n}`);
  }
  if (linea.ef && linea.ef.diario && linea.ef.diario.ref) {
    J.desbloquearVersiculo(G.estado, linea.ef.diario.ref);
  }
}

// Los objetos encontrados y el que falta, para el diario.
function objetosParaDiario() {
  const hallados = (G.estado.objetosHallados || []).map((id) => objetoDe(id)).filter(Boolean);
  const paso = J.pasoActual(G.estado);
  const pendiente =
    paso && paso.objeto && !J.objetoHallado(G.estado, paso.objeto.id) ? objetoDe(paso.objeto.id) : null;
  return { objetos: hallados, falta: pendiente };
}

// Los versículos que llevas encima, para el diario.
function versiculosParaDiario() {
  return J.versiculosDe(G.estado).map((ref) => ({
    ref,
    referencia: referenciaDeVersiculo(ref),
    texto: textoDeVersiculo(ref)
  }));
}

// La crisis: hay que rezar un versículo de los ya leídos. Si aciertas, la fe
// sube y te quedas con un eco que el juego te repetirá después; si fallas, la
// crisis te golpea. Consultar el diario cuesta fe, y solo una vez por crisis.
async function crisisDe(linea, dialogoId) {
  const situacion = linea.crisis.situacion;
  const datos = SITUACIONES[situacion];
  if (!datos) return;
  const id = `${dialogoId || "dialogo"}:${situacion}`;
  if (J.crisisResuelta(G.estado, id)) return;
  const desbloqueados = J.versiculosDe(G.estado);
  const opciones = opcionesParaCrisis(situacion, desbloqueados);
  // Si el jugador todavía no ha leído el versículo que responde, no hay crisis:
  // no se le puede pedir que acierte lo que no conoce.
  if (!opciones.length) return;
  J.marcarCrisis(G.estado, id);
  // Con la fe muy alta sabes el versiculo de memoria: la crisis se calma sola.
  if (rezaSinCrisis(G.estado)) {
    J.registrarEco(G.estado, datos.eco);
    J.aplicarFe(G.estado, 2);
    actualizarHud();
    guardarProgreso();
    await ui.crisisResultado({
      texto: "Sabes el versículo de memoria. La crisis se calma sola.",
      eco: datos.eco
    });
    return;
  }
  for (;;) {
    const op = await ui.crisis({
      encabezado: datos.titulo,
      texto: linea.crisis.texto || "",
      opciones,
      eco: (G.estado.ecos || []).includes(datos.eco) ? datos.eco : "",
      pista: estadoDeLaFamilia(G.estado).pistaEnCrisis,
      puedeConsultar: !J.crisisConsultada(G.estado, id),
      puedeRendirse: true
    });
    if (op.tipo === "diario") {
      const coste = consultarDiario();
      J.marcarConsulta(G.estado, id);
      J.aplicarFe(G.estado, coste.fe);
      actualizarHud();
      guardarProgreso();
      await ui.diario({
        entradas: G.estado.diario,
        inventario: G.estado.inventario,
        stats: G.estado,
        versiculos: versiculosParaDiario(),
        ecos: G.estado.ecos || []
      });
      continue;
    }
    if (op.tipo === "rendirse") {
      const r = rendirse();
      J.aplicarFe(G.estado, r.fe);
      actualizarHud();
      guardarProgreso();
      await ui.crisisResultado({ texto: "No rezas. La crisis te golpea y te quedas sin fuerzas." });
      break;
    }
    const r = rezar(desbloqueados, situacion, op.ref);
    J.aplicarFe(G.estado, r.fe);
    if (r.acierto) J.registrarEco(G.estado, r.eco);
    actualizarHud();
    guardarProgreso();
    await ui.crisisResultado(
      r.acierto
        ? {
            texto: "Ese versículo era el justo. La fe te sostiene y la crisis se calma.",
            eco: r.eco,
            elegido: referenciaDeVersiculo(op.ref)
          }
        : {
            texto: "Ese versículo no es el que hace falta. La crisis te golpea.",
            elegido: referenciaDeVersiculo(op.ref)
          }
    );
    break;
  }
}

async function reproducirDialogo(dialogo, id) {
  // Cada diálogo empieza de cero: quien habla vuelve a saludar.
  G.saludados = new Set();
  try {
    await ui.reproducir(dialogo, {
      textoDe: (linea) => J.textoDeLinea(linea, VERSICULOS),
      alMostrar: async (linea) => {
        const cambios = J.aplicarEfectos(G.estado, linea.ef);
        if (cambios.length) {
          actualizarHud();
          const nuevo = cambios.find((c) => c.startsWith("objeto:"));
          if (nuevo) {
            audio.paso();
            ui.aviso("Guardas contigo: " + (J.OBJETOS ? J.OBJETOS[nuevo.slice(7)] : nuevo.slice(7)));
          }
        }
        if (linea.ef && linea.ef.aspecto) aplicarAspecto();
        if (linea.gesto) for (const [id, gesto] of Object.entries(linea.gesto)) ponerGesto(id, gesto);
        if (linea.mostrar) for (const id of linea.mostrar) mostrarEntidad(id, true);
        if (linea.ocultar) for (const id of linea.ocultar) mostrarEntidad(id, false);
        // Un personaje que se pone en camino (el hombre del manto blanco).
        if (linea.mover) for (const [id, destino] of Object.entries(linea.mover)) moverNpc(id, destino);
        // Un personaje que se desvanece: aparece o desaparece.
        // Un grupo entero se desvanece a la vez: entrar en el barco son
        // diecinueve personajes, y uno detras de otro tardaria media hora.
        if (linea.desvanecer) await Promise.all(linea.desvanecer.map((id) => desvanecer(id, 1200, false)));
        if (linea.aparecer) await Promise.all(linea.aparecer.map((id) => desvanecer(id, 1200, true)));
        // Las ligaduras de Nefi: lo atan, lo sueltan, o se lanzan sobre él.
        if (linea.atado === true) await animarAtado(linea.por || ["laman", "lemuel"]);
        if (linea.atado === false) await soltarAtado();
        if (linea.acercar) await animarAcercar(linea.acercar);
        if (linea.sonido && audio[linea.sonido]) audio[linea.sonido]();
        // El fundido a oscuras se enciende aqui y se apaga al mostrar la linea
        // siguiente. La linea que lo enciende se queda esperando al jugador en
        // negro: por eso el dialogo tiene que verse por encima del fundido.
        if (linea.fundido) {
          G.fondoNegro = true;
          await ui.fundido(true, 700);
        } else if (G.fondoNegro) {
          G.fondoNegro = false;
          await ui.fundido(false, 700);
        }
        // La cámara encuadra a quien habla, en cualquier escena: el jugador se
        // queda en primer plano y el que habla, de frente. En la tienda los
        // que hablan están sentados y Nefi, de pie, puede taparlos: la cámara
        // se centra en el que habla.
        const hablante = linea.q && posicionDe(linea.q) ? linea.q : null;
        const foco = linea.enfocar || hablante;
        if (foco && foco !== G.enfoque) {
          G.enfoque = foco;
          G.enfoqueGiro = yawParaEncuadre(foco);
          G.enfoqueAjuste = 1.2;
          // La cámara guarda la altura que tenía para volver a ella después.
          if (G.enfoquePitch === null) G.enfoquePitch = G.camara.pitch;
        }
        if (hablante) {
          mirarA(hablante, "nefi");
          saludarA(hablante);
          // Nefi también se vuelve hacia quien le habla.
          mirarA("nefi", hablante);
        }
        if (linea.sacudida) sacudir(linea.sacudida);
        prepararLinea(linea);
      },
      alElegir: async (ef) => {
        J.aplicarEfectos(G.estado, ef);
        if (ef && ef.aspecto) aplicarAspecto();
        actualizarHud();
      },
      alLeer: async (linea) => {
        // Lo que el jugador acaba de leer queda disponible para rezar.
        desbloquearVersiculosDeLinea(linea);
        if (linea.crisis) await crisisDe(linea, id);
      },
      alTerminar: async () => {
        G.enfoque = null;
        G.enfoqueAjuste = 0;
      }
    });
  } catch (error) {
    // Un efecto del diálogo puede fallar (un personaje que no existe, un
    // material raro): el diálogo se interrumpe, pero el juego sigue.
    console.error("El diálogo se interrumpió:", error);
  } finally {
    // Pase lo que pase, la cámara se queda con el jugador.
    G.enfoque = null;
    G.enfoqueAjuste = 0;
    // Pase lo que pase, la pantalla no se queda a oscuras: si el dialogo se
    // interrumpe con un fundido encendido, se apaga antes de salir.
    if (G.fondoNegro) {
      G.fondoNegro = false;
      await ui.fundido(false, 500);
    }
  }
}

// El reto que queda por superar en el paso actual, si lo hay. Los que van "al
// inicio" se presentan en cuanto empieza el paso; los demás, al terminar sus eventos.
function retoPendiente() {
  const paso = J.pasoActual(G.estado);
  if (!paso || !paso.reto || G.estado.retoSuperado) return null;
  return paso.reto.alInicio || J.eventosCompletos(G.estado) ? paso.reto : null;
}

// Al terminar los eventos de un paso: si tiene reto, hay que superarlo antes de avanzar.
async function resolverPaso() {
  if (J.pasoCompletado(G.estado)) {
    G.modo = "transicion";
    await completarPaso();
    if (G.modo === "transicion") G.modo = "jugando";
    return;
  }
  const reto = retoPendiente();
  if (reto) {
    G.modo = "reto";
    await presentarReto(reto);
    return;
  }
  // La labor del capitulo: el trabajo que hay que hacer antes de seguir.
  const labor = laborPendiente();
  if (labor) {
    G.modo = "labor";
    await presentarLabor(labor);
  }
}

// El coste de fallar: se paga una vez por capitulo. Se pierde comida, o la
// mitad de la fe, o un hermano se marcha.
async function cobrarCoste() {
  const coste = aplicarCoste(G.estado, G.cap ? G.cap.id : 0);
  if (!coste) return;
  actualizarHud();
  guardarProgreso();
  ui.aviso(textoDelCoste(coste), 4600);
}

// La labor del paso actual, si la hay y si todavia falta.
function laborPendiente() {
  const paso = J.pasoActual(G.estado);
  if (!paso || !paso.labor || G.estado.laborHecho) return null;
  return paso.labor;
}

// El trabajo: se juega, da su recompensa y el paso sigue. Si se falla, se
// puede volver a intentarlo (el coste de fallar lo dara el paso 9 del plan).
async function presentarLabor(labor) {
  const datos = datosDeLabor(labor.tipo);
  if (!datos) return;
  for (;;) {
    G.modo = "labor";
    const resultado = await retoUI.jugar(datos);
    if (resultado === "salir") {
      await mostrarTitulo();
      return;
    }
    if (resultado === "ganado") {
      const recompensa = recompensaDe(labor.tipo);
      J.aplicarEfectos(G.estado, recompensa.atributos);
      J.sumarRecursos(G.estado, recompensa.recursos);
      J.superarLabor(G.estado);
      actualizarHud();
      guardarProgreso();
      G.modo = "dialogo";
      if (labor.exito) await reproducirDialogo(J.obtenerDialogo(labor.exito), labor.exito);
      await resolverPaso();
      return;
    }
    G.modo = "dialogo";
    if (labor.fallo) await reproducirDialogo(J.obtenerDialogo(labor.fallo), labor.fallo);
    // Fallar tambien se cobra: el trabajo se pierde y algo se pierde contigo.
    await cobrarCoste();
    const op = await ui.menu(
      [
        { id: "reintentar", texto: "Volver a intentarlo", principal: true },
        { id: "titulo", texto: "Volver al título" }
      ],
      "El trabajo no ha salido"
    );
    if (op === "titulo") {
      await mostrarTitulo();
      return;
    }
  }
}

// Un paso con reto no avanza hasta que el jugador lo supera. Si lo pierde,
// puede intentarlo otra vez o volver al título; nunca pasa de nivel sin él.
// Un reto es un evento importante: mientras dura, suena la música de acción.
async function presentarReto(reto) {
  audio.accion(true);
  try {
    return await jugarReto(reto);
  } finally {
    audio.accion(false);
  }
}

async function jugarReto(reto) {
  for (;;) {
    G.modo = "dialogo";
    const idIntro = J.dialogoDeReto(reto, G.estado, "intro");
    const intro = J.obtenerDialogo(idIntro);
    if (intro) await reproducirDialogo(intro, idIntro);
    G.modo = "reto";
    const resultado = await retoUI.jugar(J.retoDeEstado(reto, G.estado));
    if (resultado === "salir") {
      await mostrarTitulo();
      return;
    }
    if (resultado === "ganado") {
      G.modo = "dialogo";
      const idExito = J.dialogoDeReto(reto, G.estado, "exito");
      const exito = J.obtenerDialogo(idExito);
      if (exito) await reproducirDialogo(exito, idExito);
      J.superarReto(G.estado);
      if (!J.eventosCompletos(G.estado)) {
        // El reto iba al inicio del paso: todavía faltan sus eventos.
        G.modo = "jugando";
        return;
      }
      G.modo = "transicion";
      await completarPaso();
      if (G.modo === "transicion") G.modo = "jugando";
      return;
    }
    G.modo = "dialogo";
    const idFallo = J.dialogoDeReto(reto, G.estado, "fallo");
    const fallo = J.obtenerDialogo(idFallo);
    if (fallo) await reproducirDialogo(fallo, idFallo);
    // Fallar tiene un coste: no hay reintento gratis.
    await cobrarCoste();
    const op = await ui.menu(
      [
        { id: "reintentar", texto: "Intentar de nuevo", principal: true },
        { id: "titulo", texto: "Volver al título" }
      ],
      "No has superado el reto"
    );
    if (op === "titulo") {
      await mostrarTitulo();
      return;
    }
  }
}

// Al empezar un paso, o al retomar una partida que se quedó a medias en un
// reto, se presenta el que quede pendiente.
async function revisarRetoPendiente() {
  const reto = retoPendiente();
  if (reto) {
    G.modo = "reto";
    await presentarReto(reto);
    actualizarHud();
    guardarProgreso();
    return;
  }
  const labor = laborPendiente();
  if (!labor) return;
  G.modo = "labor";
  await presentarLabor(labor);
  actualizarHud();
  guardarProgreso();
}

async function dispararEvento(evento, tipo, id) {
  if (G.modo !== "jugando") return;
  // Cada personaje o zona del paso cuenta una sola vez: si el evento ya se
  // hizo, no se repite el diálogo ni suma al progreso.
  let suma = 0;
  if (tipo === "oracion") {
    G.estado.oracionesHechas.push(id);
  } else {
    suma = J.registrarEvento(G.estado, tipo, id);
    if (suma === null) return;
  }
  G.modo = "dialogo";
  ui.mostrarPrompt(null);
  G.objetivoCercano = null;
  if (tipo === "objeto") {
    // El objeto encontrado: se anota y deja de estar en el mundo, antes de
    // contar lo que dice el dialogo.
    J.marcarObjeto(G.estado, id);
    if (G.objetoMundo && G.mundo) {
      G.mundo.grupo.remove(G.objetoMundo);
      G.objetoMundo = null;
    }
    actualizarHud();
  }
  const idDialogo = J.dialogoDeEvento(evento, G.estado);
  const dialogo = J.obtenerDialogo(idDialogo);
  if (dialogo) await reproducirDialogo(dialogo, idDialogo);
  if (tipo !== "oracion") {
    G.estado.progreso += suma;
    await resolverPaso();
  }
  actualizarHud();
  guardarProgreso();
  if (G.modo === "dialogo") G.modo = "jugando";
}

async function completarPaso() {
  const termino = J.avanzarPaso(G.estado);
  if (termino) {
    await terminarCapitulo();
    return;
  }
  const clave = J.escenaDePaso(G.cap, G.estado.paso);
  if (clave !== G.claveEscena) {
    await ui.fundido(true, 600);
    await aplicarPaso();
    await ui.fundido(false, 600);
  } else {
    await aplicarPaso();
  }
  // El paso que empieza puede tener un reto al inicio.
  await revisarRetoPendiente();
}

async function terminarCapitulo() {
  const id = G.cap.id;
  const siguiente = CAPITULOS.find((c) => c.id === id + 1);
  G.maxCapitulo = Math.max(G.maxCapitulo, id + 1);
  if (!siguiente) {
    await mostrarFinal();
    return;
  }
  const estado = G.estado;
  estado.capitulo = siguiente.id;
  estado.paso = 0;
  estado.progreso = 0;
  estado.eventosHechos = [];
  estado.retoSuperado = false;
  estado.terminado = false;
  G.cap = siguiente;
  // Al cambiar de capítulo, Nefi recupera su ropa normal.
  aplicarAspecto();
  audio.capitulo(siguiente.id);
  await ui.fundido(true, 700);
  const claveSiguiente = J.escenaDePaso(siguiente, 0);
  prepararMundo(claveSiguiente, (siguiente.pasos[0].ambiente || siguiente.ambiente));
  colocarEnInicio(claveSiguiente, siguiente);
  await aplicarPaso();
  G.modo = "intro";
  await ui.fundido(false, 700);
  await ui.introCapitulo({ cita: siguiente.cita, titulo: siguiente.titulo, texto: siguiente.intro });
  G.modo = "jugando";
  await revisarRetoPendiente();
}

// Los ecos que se ganan en las crisis: frases que el juego te repite y que
// se quedan contigo hasta el final.
function parrafosDeEcos() {
  const ecos = G.estado.ecos || [];
  if (!ecos.length) return [];
  const salida = ["Las frases que el juego te ha repetido durante el camino:"];
  for (const eco of ecos) salida.push("«" + eco + "»");
  return salida;
}

async function mostrarFinal() {
  G.modo = "final";
  await ui.fundido(true, 700);
  ui.mostrarHud(false);
  const op = await ui.final({
    parrafos: TEXTO_FINAL.concat(parrafosDeEcos()),
    stats: G.estado,
    acciones: [
      { id: "titulo", texto: "Volver al título", principal: true },
      { id: "seguir", texto: "Seguir recorriendo el lugar" }
    ]
  });
  if (op === "titulo") {
    await mostrarTitulo();
    return;
  }
  ui.mostrarHud(true);
  actualizarHud();
  await ui.fundido(false, 600);
  G.modo = "jugando";
}

// ---------- Capítulos y menús ----------
async function iniciarCapitulo(id, estadoGuardado) {
  const cap = CAPITULOS.find((c) => c.id === id) || CAPITULOS[0];
  G.cap = cap;
  visitas.capitulo(cap.id);
  if (estadoGuardado && estadoGuardado.capitulo === id && !estadoGuardado.terminado) {
    G.estado = estadoGuardado;
  } else {
    G.estado = estadoInicialDe(id);
  }
  G.maxCapitulo = Math.max(G.maxCapitulo, id);
  aplicarAspecto();
  audio.capitulo(id);
  ui.ocultarDialogo();
  G.modo = "intro";
  await ui.fundido(true, 500);
  ui.mostrarHud(true);
  const paso = J.pasoActual(G.estado);
  const clave = J.escenaDePaso(cap, G.estado.paso);
  prepararMundo(clave, (paso && paso.ambiente) || cap.ambiente);
  colocarEnInicio(clave, cap);
  await aplicarPaso();
  await ui.fundido(false, 500);
  await ui.introCapitulo({ cita: cap.cita, titulo: cap.titulo, texto: cap.intro });
  G.modo = "jugando";
  if (id === 1) ui.mostrarAyuda();
  await revisarRetoPendiente();
}

// Muestra los niveles disponibles (los capítulos creados hasta ahora).
async function elegirNivel() {
  const acciones = CAPITULOS.map((c) => ({
    id: "cap" + c.id,
    texto: c.id + ". " + c.titulo,
    deshabilitado: c.id > G.maxCapitulo
  }));
  acciones.push({ id: "volver", texto: "Volver" });
  const id = await ui.menu(acciones, "Elegir Nivel");
  if (id === "volver") return null;
  return Number(id.slice(3));
}

function accionesDelMenu() {
  const acciones = [
    { id: "continuar", texto: "Continuar", principal: true },
    { id: "reiniciar", texto: "Reiniciar capítulo" },
    { id: "niveles", texto: "Elegir Nivel" },
    { id: "ubicacion", texto: "Compartir ubicación" },
    { id: "sonido", texto: audio.activo ? "Sonido: sí" : "Sonido: no" }
  ];
  if (cuenta) acciones.push({ id: "cuenta", texto: "Mi cuenta (" + cuenta.nombre + ")" });
  if (esAdmin()) acciones.push({ id: "estadisticas", texto: "Estadísticas" });
  acciones.push({ id: "titulo", texto: "Volver al título" });
  return acciones;
}

// Compartir la ubicación es cosa del jugador: el botón es el consentimiento.
// Lo que se guarda es un punto en el mapa y ni el nombre ni la cuenta.
async function compartirUbicacion() {
  const respuesta = await ubicacion.compartir(cuenta ? cuenta.token : "");
  ui.aviso(respuesta.mensaje, respuesta.ok ? 3400 : 4600);
}

async function abrirMenu() {
  if (G.modo !== "jugando") return;
  G.modo = "pausa";
  if (!cuenta) ui.aviso("Modo invitado: esta partida no se guardará", 3200);
  const op = await ui.menu(accionesDelMenu());
  if (op === "continuar") {
    G.modo = "jugando";
  } else if (op === "reiniciar") {
    await iniciarCapitulo(G.cap.id, null);
  } else if (op === "niveles") {
    const n = await elegirNivel();
    if (n) await iniciarCapitulo(n, null);
    else {
      // "Volver" regresa al menú de pausa, no al juego.
      G.modo = "jugando";
      await abrirMenu();
    }
  } else if (op === "cuenta") {
    await abrirCuenta();
    G.modo = "jugando";
  } else if (op === "estadisticas") {
    await abrirEstadisticas();
    G.modo = "jugando";
  } else if (op === "ubicacion") {
    await compartirUbicacion();
    G.modo = "jugando";
  } else if (op === "sonido") {
    audio.alternar();
    // Volver a abrir el menu: hay que devolver el modo a "jugando" antes,
    // porque abrirMenu() solo arranca si el juego esta en marcha.
    G.modo = "jugando";
    await abrirMenu();
  } else if (op === "titulo") {
    await mostrarTitulo();
  }
}

async function abrirDiario() {
  if (G.modo !== "jugando") return;
  G.modo = "diario";
  await ui.diario({
    entradas: G.estado.diario,
    inventario: G.estado.inventario,
    stats: G.estado,
    versiculos: versiculosParaDiario(),
    ecos: G.estado.ecos || [],
    ...objetosParaDiario()
  });
  G.modo = "jugando";
}

// ---------- Cuenta y partida en la nube ----------

function hayCuenta() {
  return !!(cuenta && claveCifrado);
}

// Al abrir el juego se recupera la sesion de este equipo: el jugador no tiene
// que entrar en su cuenta cada vez.
function restaurarCuenta() {
  const sesion = leerSesion();
  if (!sesion) return null;
  const clave = leerClaveLocal(sesion.nombre);
  if (!clave) return null;
  cuenta = sesion;
  claveCifrado = clave;
  visitas.cuenta(cuenta.token);
  return cuenta;
}

function estadoNube() {
  if (!cuenta) return "Sesión de invitado: la partida no se guarda en ningún sitio.";
  return "Sesión de " + cuenta.nombre + ". La partida se guarda en este equipo y en la nube, cifrada.";
}

function paqueteNube() {
  if (!G.estado) return null;
  return { version: 1, estado: G.estado, maxCapitulo: G.maxCapitulo, actualizado: Date.now() };
}

// Sube la partida a la nube. El texto va cifrado con la clave del usuario:
// el servidor solo guarda un texto que no puede leer.
async function subirNube(avisar = true) {
  if (!hayCuenta() || !G.estado) return false;
  try {
    const cifrado = await cifrarTexto(JSON.stringify(paqueteNube()), claveCifrado);
    await nube.guardar(cuenta.token, { ...cifrado, actualizado: Date.now() });
    if (avisar) ui.aviso("Partida guardada en la nube");
    return true;
  } catch (e) {
    if (avisar) ui.aviso("No se pudo guardar en la nube: " + (e.message || e), 3400);
    return false;
  }
}

// Descarga la partida de la nube y la descifra con la clave del usuario.
async function bajarNube(avisar = true) {
  if (!hayCuenta()) return null;
  try {
    const paquete = await nube.progreso(cuenta.token);
    if (!paquete || !paquete.datos) {
      if (avisar) ui.aviso("No hay ninguna partida guardada en la nube");
      return null;
    }
    const datos = JSON.parse(await descifrarTexto(paquete, claveCifrado));
    if (avisar) ui.aviso("Partida descargada de la nube");
    return datos;
  } catch (e) {
    if (avisar) ui.aviso("No se pudo leer la nube: " + (e.message || e), 3400);
    return null;
  }
}

// Al entrar se compara la copia de este equipo con la de la nube y se queda
// la mas reciente: si la nube va con retraso, se sube la de aqui.
async function reconciliarNube() {
  if (!hayCuenta()) return;
  const local = cargarGuardado(cuenta.nombre);
  try {
    const paquete = await nube.progreso(cuenta.token);
    if (paquete && paquete.datos) {
      const remoto = JSON.parse(await descifrarTexto(paquete, claveCifrado));
      const marcaLocal = (local && local.actualizado) || 0;
      const marcaRemota = paquete.actualizado || 0;
      if (marcaRemota > marcaLocal) {
        guardar(remoto, cuenta.nombre);
        ui.aviso("Partida recuperada de la nube");
      } else if (marcaLocal > marcaRemota) {
        await subirNube(false);
      }
    } else if (local && local.estado) {
      await subirNube(false);
    }
  } catch (e) {
    // Sin red se sigue con la copia de este equipo.
  }
}

// La subida se agrupa: se hace un rato despues del ultimo cambio para no
// llamar al servidor en cada paso.
function programarSubida() {
  if (!hayCuenta()) return;
  if (nubeTimer) clearTimeout(nubeTimer);
  nubeTimer = setTimeout(() => {
    nubeTimer = null;
    subirNube(false);
  }, 4000);
}

async function terminarAcceso(info) {
  cuenta = { nombre: info.nombre, token: info.token, expira: info.expira };
  claveCifrado = info.claves.cifrado;
  guardarSesion(cuenta);
  guardarClaveLocal(cuenta.nombre, claveCifrado);
  visitas.cuenta(cuenta.token);
  // Si habia una partida guardada antes de las cuentas, se importa: no se
  // pierde el avance que ya habia.
  const antigua = cargarGuardadoLocal();
  if (antigua && antigua.estado) {
    guardar(antigua, cuenta.nombre);
    borrarGuardadoLocal();
    ui.aviso("Se ha importado tu partida anterior");
  }
  await reconciliarNube();
}

function salirCuenta() {
  if (cuenta) {
    borrarSesion();
    borrarClaveLocal(cuenta.nombre);
    visitas.cuenta(null);
  }
  cuenta = null;
  claveCifrado = null;
  ui.aviso("Has salido de la cuenta");
}

// Panel de cuenta: entrar, crear o salir. Si algo falla se vuelve a abrir
// con el motivo, para que el jugador pueda reintentarlo.
async function abrirCuenta() {
  const modo = G.modo;
  G.modo = "pausa";
  G.cuentasAbierto = true;
  try {
    if (cuenta) {
      const accion = await ui.cuenta({ modo: "sesion", nombre: cuenta.nombre, estado: estadoNube() });
      if (accion.accion === "subir") {
        await subirNube();
      } else if (accion.accion === "bajar") {
        const datos = await bajarNube();
        if (datos && datos.estado) {
          guardar(datos, cuenta.nombre);
          await iniciarCapitulo(datos.estado.capitulo, datos.estado);
        }
      } else if (accion.accion === "salir") {
        salirCuenta();
      }
      return;
    }
    let problema = "";
    for (;;) {
      const accion = await ui.cuenta({ modo: "acceso", problema });
      if (accion.accion === "volver") return;
      try {
        if (accion.accion === "crear") {
          await terminarAcceso(await nube.registrar(accion.usuario, accion.clave));
        } else if (accion.accion === "entrar") {
          await terminarAcceso(await nube.entrar(accion.usuario, accion.clave));
        }
        return;
      } catch (e) {
        problema = (e && e.message) || "No se pudo iniciar la sesión.";
      }
    }
  } finally {
    G.cuentasAbierto = false;
    // Si el panel no abrio un capitulo, se devuelve el modo que habia.
    if (G.modo === "pausa") G.modo = modo;
  }
}

// Solo calarcon ve la sección de estadísticas. El servidor lo comprueba
// también: esto solo esconde el botón a los demás.
function esAdmin() {
  return !!cuenta && esAdministrador(cuenta.nombre);
}

// Panel de estadísticas: los datos los da el servidor a la sesión de calarcon.
async function abrirEstadisticas() {
  if (!esAdmin()) return;
  const modo = G.modo;
  G.modo = "pausa";
  try {
    for (;;) {
      ui.estadisticas({ cargando: true });
      let datos = null;
      let problema = "";
      let caducada = false;
      try {
        datos = await nube.estadisticas(cuenta.token);
      } catch (e) {
        if (e && e.estado === 401) {
          caducada = true;
          problema = "Tu sesión ya no es válida. Vuelve a entrar desde Mi cuenta.";
          salirCuenta();
        } else {
          problema = (e && e.message) || "No se pudieron cargar las estadísticas.";
        }
      }
      const accion = await ui.estadisticas({ datos, problema });
      if (accion !== "actualizar" || caducada) break;
    }
  } finally {
    if (G.modo === "pausa") G.modo = modo;
  }
}

async function mostrarTitulo() {
  G.modo = "titulo";
  G.cap = null;
  G.estado = null;
  aplicarAspecto();
  ui.mostrarHud(false);
  ui.ocultarDialogo();
  await ui.fundido(true, 500);
  prepararMundo("valle", "atardecer");
  colocarJugador(2, -13, 0.6);
  G.camara.dist = 15;
  G.camara.pitch = 0.34;
  // Sin cuenta no hay partida que continuar: en modo invitado no se guarda nada.
  const g = cuenta ? cargarGuardado(cuenta.nombre) : null;
  G.maxCapitulo = g && g.maxCapitulo ? g.maxCapitulo : 1;
  const acciones = [];
  if (cuenta) {
    if (g && g.estado) acciones.push({ id: "continuar", texto: "Continuar", principal: true });
    acciones.push({ id: "nuevo", texto: g && g.estado ? "Comenzar de nuevo" : "Comenzar", principal: !(g && g.estado) });
    acciones.push({ id: "niveles", texto: "Elegir Nivel" });
    acciones.push({ id: "cuenta", texto: "Mi cuenta (" + cuenta.nombre + ")" });
  } else {
    acciones.push({ id: "cuenta", texto: "Crear cuenta o entrar", principal: true });
    acciones.push({ id: "invitado", texto: "Jugar como invitado" });
    acciones.push({ id: "niveles", texto: "Elegir Nivel" });
  }
  acciones.push({ id: "ubicacion", texto: "Compartir ubicación" });
  if (esAdmin()) acciones.push({ id: "estadisticas", texto: "Estadísticas" });
  document.getElementById("titulo-nota").textContent = cuenta
    ? "Sesión de " + cuenta.nombre + ". La partida se guarda en este equipo y en la nube, cifrada."
    : "Sin cuenta, la partida no se guarda: se pierde al cerrar la pestaña. Crea una cuenta para conservarla y seguir en otro equipo.";
  await ui.fundido(false, 500);
  const id = await ui.titulo(acciones);
  G.camara.dist = 9.5;
  if (id === "continuar") {
    await iniciarCapitulo(g.estado.capitulo, g.estado);
  } else if (id === "nuevo") {
    if (cuenta) borrarGuardado(cuenta.nombre);
    await iniciarCapitulo(1, null);
  } else if (id === "cuenta") {
    await abrirCuenta();
    await mostrarTitulo();
  } else if (id === "estadisticas") {
    await abrirEstadisticas();
    await mostrarTitulo();
  } else if (id === "ubicacion") {
    // El aviso se ve sobre el mismo título: no hace falta volver a dibujarlo.
    await compartirUbicacion();
  } else if (id === "invitado") {
    ui.aviso("Modo invitado: tu partida no se guardará", 3200);
    await iniciarCapitulo(1, null);
  } else if (id === "niveles") {
    const n = await elegirNivel();
    if (n) await iniciarCapitulo(n, null);
    else await mostrarTitulo();
  } else {
    await mostrarTitulo();
  }
}

// ---------- Movimiento ----------
function resolver(x, z, r) {
  return resolverColision(x, z, r, ESCENAS[G.claveEscena].limites, G.obstaculos);
}

function actualizarJugador(dt) {
  if (G.cuentasAbierto) return;
  const e = entrada.actualizar();
  const p = G.jugador.position;
  const u = G.jugador.userData;
  const yaw = G.camara.yaw;
  const dx = -Math.sin(yaw) * e.moverY + Math.cos(yaw) * e.moverX;
  const dz = -Math.cos(yaw) * e.moverY - Math.sin(yaw) * e.moverX;
  const largo = Math.hypot(dx, dz);
  // Atado con cuerdas, Nefi no puede caminar.
  if (G.modo === "jugando" && largo > 0.05 && !G.atado) {
    const vel = (e.correr ? 6.6 : 4.2) * Math.min(1, largo);
    let nx = p.x + (dx / largo) * vel * dt;
    let nz = p.z + (dz / largo) * vel * dt;
    // Los personajes le ceden el sitio a Nefi...
    for (const id of Object.keys(G.npcs)) {
      const n = G.npcs[id];
      if (!n.visible || n.userData.gesto === "acostado") continue;
      const ddx = nx - n.position.x;
      const ddz = nz - n.position.z;
      const d = Math.hypot(ddx, ddz);
      if (d < 0.72 && d > 1e-4) {
        nx = n.position.x + (ddx / d) * 0.72;
        nz = n.position.z + (ddz / d) * 0.72;
      }
    }
    // ...y los obstáculos mandan: el trayecto se recorre desde donde estaba
    // Nefi, así que ningún empujón lo pasa al otro lado de un banco.
    [nx, nz] = resolverColision(nx, nz, 0.4, ESCENAS[G.claveEscena].limites, G.obstaculos, [p.x, p.z]);
    p.x = nx;
    p.z = nz;
    G.jugador.rotation.y = Math.atan2(dx, dz);
    u.moviendose = true;
    u.velocidad = vel;
    // Los pasos: un sonido corto cada poco, para que caminar se oiga.
    G.pasoT = (G.pasoT || 0) - dt;
    if (G.pasoT <= 0) {
      G.pasoT = u.velocidad > 5 ? 0.3 : 0.44;
      audio.pasoSuave();
    }
  } else {
    u.moviendose = false;
    // Si alguien le habla, Nefi se vuelve hacia él mientras está quieto.
    const mirando = u.mirando;
    if (mirando) {
      const destino = mirando === "nefi" ? G.jugador.position : posicionDe(mirando);
      if (destino) {
        const hacia = Math.atan2(destino.x - p.x, destino.z - p.z);
        const actual = G.jugador.rotation.y;
        const d = Math.atan2(Math.sin(hacia - actual), Math.cos(hacia - actual));
        G.jugador.rotation.y = actual + d * Math.min(1, dt * 4);
      }
    }
  }
  p.y = altura(p.x, p.z);
  u.actualizar(dt, G.tiempo);
  // El nombre de Nefi tambien baja a los pies cuando la camara lo tiene
  // cerca: en un primer plano tapaba su cara.
  colocarEtiqueta(G.jugador);
}

function moverPorRuta(dt, npc) {
  const u = npc.userData;
  let moviendose = false;
  if (u.ruta && u.ruta.length) {
    const destino = u.ruta[0];
    const dx = destino.x - npc.position.x;
    const dz = destino.z - npc.position.z;
    const d = Math.hypot(dx, dz);
    const vel = u.velocidadRuta || 3.4;
    if (d < 0.18) {
      u.ruta.shift();
      if (!u.ruta.length && u.yawFinal !== undefined) npc.rotation.y = u.yawFinal;
    } else {
      const paso = Math.min(d, vel * dt);
      npc.position.x += (dx / d) * paso;
      npc.position.z += (dz / d) * paso;
      npc.rotation.y = Math.atan2(dx, dz);
      u.velocidad = vel;
      moviendose = true;
    }
  }
  u.moviendose = moviendose;
}

function moverSeguidor(dt, npc, indice) {
  const u = npc.userData;
  const p = G.jugador.position;
  const h = G.historial;
  if (!h.length || Math.hypot(p.x - h[h.length - 1].x, p.z - h[h.length - 1].z) > 0.3) {
    h.push({ x: p.x, z: p.z });
    if (h.length > 500) h.shift();
  }
  const distancia = (indice + 1) * 1.5;
  let acum = 0;
  let objetivo = h[0];
  for (let k = h.length - 1; k > 0; k--) {
    acum += Math.hypot(h[k].x - h[k - 1].x, h[k].z - h[k - 1].z);
    if (acum >= distancia) {
      objetivo = h[k - 1];
      break;
    }
  }
  const dx = objetivo.x - npc.position.x;
  const dz = objetivo.z - npc.position.z;
  const d = Math.hypot(dx, dz);
  if (d > 0.3) {
    const vel = Math.min(6.8, 2.2 + d * 2.4);
    const paso = Math.min(d, vel * dt);
    npc.position.x += (dx / d) * paso;
    npc.position.z += (dz / d) * paso;
    npc.rotation.y = Math.atan2(dx, dz);
    u.velocidad = vel;
    u.moviendose = true;
  } else {
    u.moviendose = false;
  }
}

function actualizarNpcs(dt) {
  const pers = G.persecucion && G.persecucion.activo ? G.persecucion.siervos : [];
  for (const id of Object.keys(G.npcs)) {
    const npc = G.npcs[id];
    if (!npc.visible) continue;
    if (npc.userData.caminante) {
      // el movimiento lo lleva la barra de hierro
    } else if (pers.includes(id)) {
      // el movimiento lo lleva la persecución
    } else if (G.seguidores.includes(id)) {
      moverSeguidor(dt, npc, G.seguidores.indexOf(id));
    } else {
      moverPorRuta(dt, npc);
    }
    // El que habla se vuelve hacia Nefi: el cuerpo acompaña a la voz.
    const mirando = npc.userData.mirando;
    if (mirando && !npc.userData.moviendose) {
      const destino = mirando === "nefi" ? G.jugador.position : posicionDe(mirando);
      if (destino) {
        const hacia = Math.atan2(destino.x - npc.position.x, destino.z - npc.position.z);
        const actual = npc.rotation.y;
        const d = Math.atan2(Math.sin(hacia - actual), Math.cos(hacia - actual));
        npc.rotation.y = actual + d * Math.min(1, dt * 5);
      }
    }
    npc.position.y = altura(npc.position.x, npc.position.z);
    npc.userData.actualizar(dt, G.tiempo);
    colocarEtiqueta(npc);
  }
  if (G.especiales.angel && G.especiales.angel.visible) {
    // El ángel flota sobre el suelo mientras esta en escena.
    const angel = G.especiales.angel;
    const ua = angel.userData;
    if (ua.modelo3d && ua.puedeAnimar && ua.puedeAnimar("flotar")) {
      ua.gesto = "flotar";
      ua.moviendose = false;
      ua.velocidad = 0;
      // Sube y baja despacio, como si no tocara el suelo.
      angel.position.y = altura(angel.position.x, angel.position.z) + 0.55 + Math.sin(G.tiempo * 1.3) * 0.12;
    }
    ua.actualizar(dt, G.tiempo);
  }
}

// ---------- Persecución ----------
function actualizarPersecucion(dt) {
  const p = G.persecucion;
  if (!p) {
    audio.intensidad(0);
    return;
  }
  if (!p.activo) {
    audio.intensidad(0);
    // La espera solo corre mientras el jugador puede moverse (no durante un diálogo o un reto).
    if (G.modo !== "jugando") return;
    p.t += dt;
    if (p.t < p.espera) return;
    p.activo = true;
    audio.tension();
    ui.aviso("¡Los siervos de Labán te persiguen! Corre con Mayús.", 3200);
  }
  const jugador = G.jugador.position;
  let minima = Infinity;
  for (const id of p.siervos) {
    const s = G.npcs[id];
    if (!s) continue;
    const i = p.indice[id] || 0;
    let destino = jugador;
    if (p.ruta && i < p.ruta.length) destino = { x: p.ruta[i][0], z: p.ruta[i][1] };
    const dx = destino.x - s.position.x;
    const dz = destino.z - s.position.z;
    const d = Math.hypot(dx, dz);
    if (p.ruta && i < p.ruta.length && d < 0.8) {
      p.indice[id] = i + 1;
    } else if (d > 0.05) {
      const paso = Math.min(d, p.velocidad * dt);
      s.position.x += (dx / d) * paso;
      s.position.z += (dz / d) * paso;
      s.rotation.y = Math.atan2(dx, dz);
      s.userData.moviendose = true;
      s.userData.velocidad = p.velocidad;
    }
    minima = Math.min(minima, Math.hypot(jugador.x - s.position.x, jugador.z - s.position.z));
  }
  // La melodia se vuelve más intensa cuanto más cerca están los siervos:
  // 0,4 al empezar la carrera y 1 cuando los tiene encima (a 3 m o menos).
  audio.intensidad(0.4 + 0.6 * Math.max(0, Math.min(1, (14 - minima) / 11)));
  if (minima < 1.25 && G.modo === "jugando") {
    // Te han cogido: la cámara tiembla y se oye el golpe.
    sacudir(0.22);
    audio.golpe();
    // Si el reto del paso ya se superó, no se repite: solo vuelve a empezar la carrera.
    const superado = G.estado.retoSuperado;
    J.reiniciarPaso(G.estado);
    G.estado.retoSuperado = superado;
    const z = (ESCENAS[G.claveEscena].zonas || {}).puertaLaban;
    if (z) colocarJugador(z.x, z.z, 0);
    for (const id of p.siervos) {
      const s = G.npcs[id];
      const base = (ESCENAS[G.claveEscena].npcs || {})[id];
      if (s && base) {
        s.position.set(base.x, altura(base.x, base.z), base.z);
        s.userData.moviendose = false;
      }
    }
    p.activo = false;
    p.t = 0;
    p.indice = {};
    ui.aviso("Los siervos de Labán te alcanzaron. ¡Inténtalo de nuevo!", 3000);
  }
}

// ---------- La Liahona ----------
function aplicarLiahona(ruta) {
  if (!ruta) {
    if (G.liahona) {
      G.liahona.visible = false;
      G.liahona = null;
    }
    return;
  }
  if (!G.liahona) {
    const l = crearLiahona({ x: 0, z: 0 });
    G.mundo.grupo.add(l);
    G.liahona = l;
    G.liahonaRuta = [];
  }
  G.liahonaRuta = ruta.map(([x, z]) => [x, z]);
  const [x0, z0] = G.liahonaRuta[0];
  G.liahona.position.set(x0, altura(x0, z0) + 2.2, z0);
  G.liahona.visible = true;
}

function actualizarLiahona(dt) {
  if (!G.liahona || !G.liahona.visible) return;
  G.liahona.userData.actualizar(G.tiempo);
  if (!G.liahonaRuta || !G.liahonaRuta.length) return;
  const p = G.jugador.position;
  const o = G.liahona.position;
  if (Math.hypot(o.x - p.x, o.z - p.z) > 5.5) return;
  const destino = G.liahonaRuta[0];
  const dx = destino[0] - o.x;
  const dz = destino[1] - o.z;
  const dd = Math.hypot(dx, dz);
  if (dd < 0.4) {
    G.liahonaRuta.shift();
    return;
  }
  const vel = Math.min(6.2, Math.max(2.8, dd * 1.1));
  const paso = Math.min(dd, vel * dt);
  o.x += (dx / dd) * paso;
  o.z += (dz / dd) * paso;
  o.y = altura(o.x, o.z) + 2.2;
}

// ---------- Orbe guía ----------
function actualizarOrbe(dt) {
  if (!G.orbe || !G.orbe.visible) return;
  G.orbe.userData.actualizar(G.tiempo);
  if (!G.orbeRuta || !G.orbeRuta.length) return;
  const p = G.jugador.position;
  const o = G.orbe.position;
  const d = Math.hypot(o.x - p.x, o.z - p.z);
  if (d > 6) return;
  const destino = G.orbeRuta[0];
  const dx = destino[0] - o.x;
  const dz = destino[1] - o.z;
  const dd = Math.hypot(dx, dz);
  if (dd < 0.35) {
    G.orbeRuta.shift();
    return;
  }
  const vel = Math.min(5.4, Math.max(2.4, d * 0.9));
  const paso = Math.min(dd, vel * dt);
  o.x += (dx / dd) * paso;
  o.z += (dz / dd) * paso;
  o.y = altura(o.x, o.z) + 1.6;
}

// ---------- Zonas e interacción ----------
function revisarZonas() {
  const paso = J.pasoActual(G.estado);
  if (!paso) return;
  const p = G.jugador.position;
  for (const e of paso.eventos || []) {
    if (e.tipo !== "zona") continue;
    // Una zona ya visitada no vuelve a disparar su evento.
    if (!J.buscarEvento(G.estado, e.tipo, e.id)) continue;
    const z = (ESCENAS[G.claveEscena].zonas || {})[e.id];
    if (!z) continue;
    if (Math.hypot(p.x - z.x, p.z - z.z) > z.r) continue;
    if (e.esperar && estaCaminando(e.esperar)) continue;
    dispararEvento(e, "zona", e.id);
    return;
  }
}

// El objeto escondido: si el jugador lo pisa, lo encuentra y el paso sigue.
function revisarObjetos() {
  const paso = J.pasoActual(G.estado);
  if (!paso || !paso.objeto) return;
  const o = paso.objeto;
  if (J.objetoHallado(G.estado, o.id)) return;
  const p = G.jugador.position;
  if (Math.hypot(p.x - o.x, p.z - o.z) > 2.4) return;
  const evento = (paso.eventos || []).find((e) => e.tipo === "objeto" && e.id === o.id);
  if (!evento) return;
  dispararEvento(evento, "objeto", o.id);
}

function revisarInteraccion() {
  const paso = J.pasoActual(G.estado);
  const p = G.jugador.position;
  // Atado, la única acción posible es clamar al Señor.
  if (G.atado) {
    const clamar = ((paso && paso.eventos) || []).find((e) => e.tipo === "clamar" && J.buscarEvento(G.estado, e.tipo, e.id));
    G.objetivoCercano = clamar ? { tipo: "clamar", id: clamar.id, evento: clamar, texto: "Clamar al Señor" } : null;
    ui.mostrarPrompt(G.objetivoCercano ? G.objetivoCercano.texto : null);
    return;
  }
  let mejor = null;
  let mejorD = 2.5;
  for (const e of (paso && paso.eventos) || []) {
    if (e.tipo !== "hablar") continue;
    // Con quien ya hablaste en este paso no vuelve a ofrecerte el diálogo:
    // hay que hablar una vez con cada uno.
    if (!J.buscarEvento(G.estado, e.tipo, e.id)) continue;
    const n = G.npcs[e.id];
    if (!n || !n.visible || estaCaminando(e.id)) continue;
    const d = Math.hypot(p.x - n.position.x, p.z - n.position.z);
    if (d < mejorD) {
      mejorD = d;
      mejor = { tipo: "hablar", id: e.id, evento: e, texto: "Hablar con " + n.userData.ficha.nombre };
    }
  }
  for (const o of ESCENAS[G.claveEscena].oraciones || []) {
    if (G.estado.oracionesHechas.includes(o.id)) continue;
    const d = Math.hypot(p.x - o.x, p.z - o.z);
    if (d < 2.3 && d < mejorD) {
      mejorD = d;
      mejor = { tipo: "oracion", id: o.id, evento: o, texto: "Orar" };
    }
  }
  G.objetivoCercano = mejor;
  ui.mostrarPrompt(mejor ? mejor.texto : null);
}

// ---------- Cámara y ambiente ----------
function actualizarCamara(dt) {
  const c = G.camara;
  const { giro, inclinacion } = entrada.consumirCamara();
  if (G.modo === "jugando") {
    c.yaw -= giro;
    c.pitch = Math.max(0.16, Math.min(1.05, c.pitch + inclinacion));
  } else if (G.modo === "titulo") {
    c.yaw += dt * 0.1;
  }
  // En la tienda, los que hablan están sentados y Nefi, de pie, puede taparlos:
  // si queda entre la cámara y el que habla, la cámara se abre a un lado.
  if (G.enfoque && G.claveEscena === "tienda") {
    const foco = posicionDe(G.enfoque);
    if (foco && foco !== G.jugador.position) {
      const hacia = Math.atan2(G.jugador.position.x - foco.x, G.jugador.position.z - foco.z);
      const desfase = Math.atan2(Math.sin(c.yaw - hacia), Math.cos(c.yaw - hacia));
      if (Math.abs(desfase) < 0.8) {
        // Hacia el centro de la tienda, para ver a la familia detrás del que habla.
        const lado = foco.x > 0.5 ? -1 : foco.x < -0.5 ? 1 : desfase >= 0 ? 1 : -1;
        const abrir = Math.atan2(Math.sin(hacia + lado * 0.8 - c.yaw), Math.cos(hacia + lado * 0.8 - c.yaw));
        c.yaw += abrir * Math.min(1, dt * 4);
      }
    }
  }
  // Al cambiar de interlocutor, la cámara se coloca sola detrás de Nefi para
  // que se vea a quien habla. Es solo un empujón: luego manda el jugador.
  if (G.enfoqueAjuste > 0 && G.enfoqueGiro !== null) {
    G.enfoqueAjuste -= dt;
    const d = Math.atan2(Math.sin(G.enfoqueGiro - c.yaw), Math.cos(G.enfoqueGiro - c.yaw));
    c.yaw += d * Math.min(1, dt * 3.2);
    // Un poco mas alta, para ver al que habla por encima de los puestos. En
    // la tienda no: allí la cámara mira desde arriba y hay que respetar el
    // interior de la lona.
    if (G.claveEscena !== "tienda" && c.pitch < 0.40) {
      c.pitch += (0.40 - c.pitch) * Math.min(1, dt * 2.4);
    }
  } else if (G.enfoquePitch !== null) {
    // Vuelve a la altura que el jugador habia elegido.
    c.pitch += (G.enfoquePitch - c.pitch) * Math.min(1, dt * 2.4);
    G.enfoquePitch = null;
  }
  const objetivo = (G.enfoque && posicionDe(G.enfoque)) || G.jugador.position;
  let mirar = new THREE.Vector3(objetivo.x, objetivo.y + 1.4, objetivo.z);
  let dist = G.enfoque ? 6.2 : c.dist;
  if (G.enfoque && G.enfoque !== "nefi") {
    // Encuadre de a dos: Nefi en primer plano y el que habla de frente. La
    // cámara se aparta un poco a un lado, para que Nefi no tape al que habla,
    // y se aleja si entre los dos hay mucha distancia.
    const p = G.jugador.position;
    const dx = objetivo.x - p.x;
    const dz = objetivo.z - p.z;
    const sep = Math.hypot(dx, dz) || 1;
    const lado = 0.55;
    mirar = new THREE.Vector3(
      p.x + dx * 0.62 + (-dz / sep) * lado,
      p.y + (objetivo.y - p.y) * 0.62 + 1.35,
      p.z + dz * 0.62 + (dx / sep) * lado
    );
    dist = Math.max(5.4, Math.min(11, 4.8 + sep * 0.55));
  }
  const desplazamiento = new THREE.Vector3(
    Math.sin(c.yaw) * Math.cos(c.pitch) * dist,
    Math.sin(c.pitch) * dist,
    Math.cos(c.yaw) * Math.cos(c.pitch) * dist
  );
  const meta = new THREE.Vector3(mirar.x, mirar.y, mirar.z).add(desplazamiento);
  camara.position.lerp(meta, Math.min(1, dt * 6));
  G.camaraMira.lerp(mirar, Math.min(1, dt * 8));
  camara.lookAt(G.camaraMira);
  // La madera del barco cruje con el oleaje: en la travesía no hay silencio.
  if (G.claveEscena === "travesia") {
    G.crujidoT = (G.crujidoT || 0) - dt;
    if (G.crujidoT <= 0) {
      G.crujidoT = 3.4 + Math.random() * 2.6;
      audio.crujido();
    }
  }
  // La sacudida: un golpe hace temblar la cámara y se apaga sola.
  if (G.sacudida > 0.001) {
    G.sacudida *= Math.pow(0.02, dt);
    camara.position.x += (Math.random() - 0.5) * G.sacudida;
    camara.position.y += (Math.random() - 0.5) * G.sacudida;
    camara.position.z += (Math.random() - 0.5) * G.sacudida;
  } else {
    G.sacudida = 0;
  }
  if (cielo) cielo.position.copy(camara.position);
  if (luces) luces.seguir(G.jugador.position.x, G.jugador.position.y, G.jugador.position.z);
}

function actualizarAmbiente(dt) {
  if (G.ambienteT >= 1 || !G.ambienteObjetivo) return;
  G.ambienteT = Math.min(1, G.ambienteT + dt / 2.6);
  const t = G.ambienteT * G.ambienteT * (3 - 2 * G.ambienteT);
  aplicarAmbiente(mezclarAmbiente(G.ambienteDesde, G.ambienteObjetivo, t));
}

// ---------- Bucle ----------
let ultimo = performance.now();
function cuadro(ahora) {
  requestAnimationFrame(cuadro);
  const dt = Math.min(0.05, Math.max(0, (ahora - ultimo) / 1000));
  ultimo = ahora;
  // Mientras se juega un reto, el mundo 3D queda tapado por la caja de combate.
  if (!G.mundo || retoUI.activo()) return;
  // Seguro: un fundido de dialogo solo tiene sentido mientras hay dialogo.
  // Si quedo encendido fuera de el, se apaga para que la pantalla no se quede
  // negra para siempre.
  if (G.fondoNegro && G.modo !== "dialogo") {
    G.fondoNegro = false;
    ui.fundido(false, 400);
  }
  G.tiempo += dt;
  // El tiempo que lleva el jugador en el paso: sirve para acabar de ayudar
  // a quien no encuentra el objeto.
  if (G.estado && J.pasoActual(G.estado)) G.tiempoPaso = (G.tiempoPaso || 0) + dt;

  actualizarJugador(dt);
  actualizarCaminantes(dt);
  actualizarNpcs(dt);
  if (G.modo === "jugando") {
    revisarZonas();
    revisarObjetos();
    revisarInteraccion();
    actualizarPersecucion(dt);
  } else if (G.modo === "dialogo") {
    ui.mostrarPrompt(null);
  }
  actualizarOrbe(dt);
  actualizarLiahona(dt);
  actualizarCuerdas(dt);
  actualizarMarcador();
  if (G.marcador && G.marcador.visible) G.marcador.userData.actualizar(G.tiempo);
  if (G.mundo) for (const fn of G.mundo.animados) fn(G.tiempo);
  if (G.objetoMundo) animarObjeto(G.objetoMundo, G.tiempo);
  // Si el objeto no aparece, la familia acaba diciendo donde esta.
  if (!G.pistaDicha && G.tiempoPaso > 40 && G.objetoMundo) {
    G.pistaDicha = true;
    const datos = objetoDe(G.objetoMundo.userData.id || "");
    if (datos) {
      ui.aviso(teAvisan(G.estado) ? "Tu familia te dice donde mirar: " + datos.pista : "El objeto brilla por aqui.", 5200);
    }
  }
  actualizarAmbiente(dt);
  actualizarCamara(dt);
  render.render(escena, camara);
}

function ajustar() {
  const ancho = window.innerWidth;
  const alto = window.innerHeight;
  render.setSize(ancho, alto, false);
  camara.aspect = ancho / alto;
  camara.updateProjectionMatrix();
}
window.addEventListener("resize", ajustar);
ajustar();

// ---------- Eventos de entrada ----------
entrada.on("accion", () => {
  audio.iniciar();
  if (G.modo === "intro") {
    document.getElementById("intro-boton").click();
    return;
  }
  if (ui.dialogoActivo) {
    // Continuar avanza la linea, o elige la primera opcion si hay una
    // eleccion en pantalla.
    audio.clic();
    ui.avanzar();
    return;
  }
  if (G.modo === "jugando" && G.objetivoCercano) {
    const o = G.objetivoCercano;
    dispararEvento(o.evento, o.tipo, o.id);
  }
});
entrada.on("opcion", (n) => {
  if (ui.opcionesActivas) ui.elegir(n - 1);
});
entrada.on("diario", () => abrirDiario());
entrada.on("pausa", () => abrirMenu());
entrada.on("sonido", () => {
  const activo = audio.alternar();
  ui.aviso(activo ? "Sonido activado" : "Sonido silenciado", 1400);
});
window.addEventListener("pointerdown", () => audio.iniciar(), { once: true });
// En segundo plano (pestaña oculta o app de Android) el sonido se detiene.
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden") audio.suspender();
  else audio.reanudar();
});
document.getElementById("btn-diario").addEventListener("click", () => abrirDiario());
document.getElementById("btn-pausa").addEventListener("click", () => abrirMenu());
document.getElementById("intro-boton").addEventListener("keydown", (e) => {
  if (e.code === "Enter" || e.code === "Space") e.preventDefault();
});

window.__juego = G;
window.__juegoApi = {
  iniciarCapitulo,
  mostrarTitulo,
  aplicarPaso,
  aplicarLiahona,
  terminarCapitulo,
  audio,
  J,
  ui,
  render,
  escena,
  camara,
  THREE,
  entrada,
  audio,
  ESCENAS,
  CAPITULOS,
  resolver: (x, z) => resolver(x, z, 0.4),
  retoUI,
  reproducirDialogo,
  revisarRetoPendiente
};

const parametros = new URLSearchParams(window.location.search);
const capParam = Number(parametros.get("cap"));

// Se empiezan a cargar los modelos 3D de los personajes para que, cuando el
// jugador entre en un capitulo, ya esten listos y no se vea el cambio desde
// la figura de primitivas al modelo.
precargarModelos();
visitas.iniciar();
restaurarCuenta();

if (capParam >= 1 && capParam <= CAPITULOS.length) {
  iniciarCapitulo(capParam, null);
} else {
  mostrarTitulo();
}
requestAnimationFrame(cuadro);
