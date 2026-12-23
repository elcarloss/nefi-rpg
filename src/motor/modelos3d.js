// Carga de los modelos 3D de los personajes (archivos .glb) y sus animaciones.
//
// Los modelos usan una jerarquia de articulaciones y animaciones que rotan
// esas articulaciones. three.js reproduce esas animaciones con un
// AnimationMixer sobre los nodos del modelo.
//
// Hay tres tipos de esqueleto, y cada uno tiene sus propias animaciones:
//   - humanoide: idle, caminar, correr, saltar, saludar
//   - cuadrupedo: idle, caminar, correr y una propia (ladrar, pastar)
//   - ave:       idle, caminar, volar, picotear
//
// El juego sigue funcionando con las figuras de primitivas: si un modelo no
// esta disponible, se usa automaticamente el personaje dibujado con codigo.

import * as THREE from "../../vendor/three.module.js";
import { GLTFLoader } from "../../vendor/addons/loaders/GLTFLoader.js";
import { FICHAS } from "../datos/fichas.js";
import { texturizarModelo, nombrePieza } from "./texturas.js";

// Tipos de esqueleto que reconoce el motor.
export const TIPO_HUMANOIDE = "humanoide";
export const TIPO_CUADRUPEDO = "cuadrupedo";
export const TIPO_AVE = "ave";

// Los colores de la tunica y del manto son los que usa el propio modelo (los
// del generador), no los de la ficha: asi se puede repintar el personaje y
// seguir distinguiendo las dos prendas.
const MODELOS = {
  // --- La familia principal ---
  nefi: { archivo: "nefi.glb", escala: 1.017, tunica: "e8dcc0", manto: "2f5f8f" },
  lehi: { archivo: "lehi.glb", escala: 1.066, tunica: "d9ccb0", manto: "6b4a7a" },
  saria: { archivo: "sariah.glb", escala: 1.134, tunica: "b5553f", manto: "d9a35b" },
  laman: { archivo: "laman.glb", escala: 1.037, tunica: "8c6f52", manto: "7c2a22" },
  lemuel: { archivo: "lemuel.glb", escala: 1.079, tunica: "a89a7c", manto: "5e6b2f" },
  sam: { archivo: "sam.glb", escala: 1.09, tunica: "dfd0ac", manto: "a86a32" },

  // --- Los que tratan con la familia ---
  zoram: { archivo: "zoram.glb", escala: 1.291, tunica: "9a958c", manto: "6b6a5f" },
  laban: { archivo: "laban.glb", escala: 1.264, tunica: "8a6a3a", manto: "5a2a6a" },
  // "pelo" es el color del cabello en el modelo: la ficha puede repintarlo.
  angel: { archivo: "angel.glb", escala: 1.179, tunica: "f4efe8", manto: "f4efe8", pelo: "d9b46a", tipo: TIPO_HUMANOIDE },
  angelArbol: { archivo: "angel.glb", escala: 1.179, tunica: "f4efe8", manto: "f4efe8", pelo: "d9b46a", tipo: TIPO_HUMANOIDE },
  ismaelHija1: { archivo: "panadera.glb", escala: 1.113, tunica: "a89a7c", manto: "8a6a7a" },
  ismaelHija2: { archivo: "panadera.glb", escala: 1.079, tunica: "a89a7c", manto: "8a6a7a" },
  jacob: { archivo: "nino.glb", escala: 1.057, tunica: "3d6b52", manto: "a86a32" },
  jose: { archivo: "nino.glb", escala: 1.001, tunica: "3d6b52", manto: "a86a32" },
  maria: { archivo: "sariah.glb", escala: 1.113, tunica: "b5553f", manto: "d9a35b" },
  cordero: { archivo: "nino.glb", escala: 0.946, tunica: "3d6b52", manto: "a86a32" },
  juan: { archivo: "angel.glb", escala: 1.113, tunica: "f4efe8", manto: "f4efe8", tipo: TIPO_HUMANOIDE },
  ismael: { archivo: "ismael.glb", escala: 1.079, tunica: "dcd0b4", manto: "7a5230" },
  ismaelHijo: { archivo: "nino.glb", escala: 1.057, tunica: "a86a32", manto: "3d6b52" },
  ismaelEsposa: { archivo: "panadera.glb", escala: 1.167, tunica: "d9a35b", manto: "8a6a7a" },

  // --- Las esposas (hijas de Ismael) y los hijos de Lehi del desierto ---
  esposaNefi: { archivo: "esposaNefi.glb", escala: 1.12, tunica: "3f6f8f", manto: "e8dcc0" },
  esposaLaman: { archivo: "esposaLaman.glb", escala: 1.13, tunica: "7a3a34", manto: "d8c8b0" },
  esposaLemuel: { archivo: "esposaLemuel.glb", escala: 1.12, tunica: "4f6a3a", manto: "d8cdb0" },
  esposaSam: { archivo: "esposaSam.glb", escala: 1.11, tunica: "8a6a9a", manto: "e0d0b0" },
  esposaZoram: { archivo: "esposaZoram.glb", escala: 1.12, tunica: "6a6a7a", manto: "d0c8b8" },
  hijoLehi1: { archivo: "hijoLehi1.glb", escala: 1.06, tunica: "4a7a8a", manto: "d8cdb0" },
  hijoLehi2: { archivo: "hijoLehi2.glb", escala: 1.0, tunica: "8a7a4a", manto: "e0d0b0" },
  hijaLehi1: { archivo: "hijaLehi1.glb", escala: 1.0, tunica: "b06a8a", manto: "e8dcc0" },
  hijaLehi2: { archivo: "hijaLehi2.glb", escala: 0.94, tunica: "5a8a7a", manto: "e0d8c0" },

  // --- La gente de la ciudad ---
  vecino: { archivo: "aguadora.glb", escala: 1.167, tunica: "b5553f", manto: "2f7d78" },
  mercader: { archivo: "mercader.glb", escala: 1.323, tunica: "d9a35b", manto: "8a2a6a" },
  escriba: { archivo: "panadera.glb", escala: 1.167, tunica: "a89a7c", manto: "8a6a7a" },
  sacerdote: { archivo: "sacerdote.glb", escala: 1.205, tunica: "f4efe8", manto: "2f4a8a" },
  siervo: { archivo: "pastor.glb", escala: 1.288, tunica: "8c6f52", manto: "5e4a2a" },
  nino: { archivo: "nino.glb", escala: 1.291, tunica: "3d6b52", manto: "a86a32" },
  panadera: { archivo: "panadera.glb", escala: 1.167, tunica: "a89a7c", manto: "8a6a7a" },
  aguadora: { archivo: "aguadora.glb", escala: 1.167, tunica: "b5553f", manto: "2f7d78" },
  pastor: { archivo: "pastor.glb", escala: 1.167, tunica: "8c6f52", manto: "5e4a2a" },

  // --- El hombre del manto blanco: el guía de la visión (1 Nefi 8) ---
  hombreBlanco: { archivo: "guia.glb", escala: 1.05, tunica: "f4efe8", manto: "f4efe8" },

  // --- Los doce apostoles (reutilizan modelos de la gente de la ciudad) ---
  apostol1: { archivo: "pastor.glb", escala: 1.167, tunica: "8c6f52", manto: "5e4a2a" },
  apostol2: { archivo: "sacerdote.glb", escala: 1.205, tunica: "f4efe8", manto: "2f4a8a" },
  apostol3: { archivo: "mercader.glb", escala: 1.323, tunica: "d9a35b", manto: "8a2a6a" },
  apostol4: { archivo: "ismael.glb", escala: 1.079, tunica: "dcd0b4", manto: "7a5230" },

  // --- Los animales ---
  perro: { archivo: "perro.glb", escala: 1.2, tipo: TIPO_CUADRUPEDO },
  vaca: { archivo: "vaca.glb", escala: 1.0, tipo: TIPO_CUADRUPEDO },
  cuervo: { archivo: "cuervo.glb", escala: 1.0, tipo: TIPO_AVE },
  paloma: { archivo: "paloma.glb", escala: 1.0, tipo: TIPO_AVE }
};

// Lista publica de los personajes con modelo, para las pruebas.
export const MODELOS_PUBLICOS = Object.keys(MODELOS);

// Gestos del guion -> animacion del modelo.
const GESTO_ANIMACION = {
  quieto: "idle",
  orar: "idle",
  alabar: "saludar",
  senalar: "saludar",
  temblar: "idle",
  arrodillado: "idle",
  sentado: "idle",
  acostado: "dormido",
  golpear: "golpear",
  reprender: "reprender",
  // Gestos propios de los animales.
  picotear: "picotear",
  pastar: "pastar",
  ladrar: "ladrar",
  volar: "volar",
  flotar: "flotar"
};

// Orden en que se listan las animaciones de un modelo.
const ORDEN = ["idle", "caminar", "correr", "saludar", "saltar"];

const cacheModelos = new Map();
const cachePromesas = new Map();
let cargador = null;

function obtenerCargador() {
  if (!cargador) {
    cargador = new GLTFLoader();
    cargador.setPath("modelos/");
  }
  return cargador;
}

// Carga un modelo y lo devuelve como promesa (con cache).
export function cargarModelo(id) {
  const conf = MODELOS[id];
  if (!conf) return Promise.resolve(null);
  if (cachePromesas.has(id)) return cachePromesas.get(id);
  const archivo = archivoDe(id) || conf.archivo;
  const promesa = new Promise((resolve) => {
    try {
      obtenerCargador().load(
        archivo,
        (gltf) => {
          cacheModelos.set(id, gltf);
          resolve(gltf);
        },
        undefined,
        () => resolve(null)
      );
    } catch (e) {
      resolve(null);
    }
  });
  cachePromesas.set(id, promesa);
  return promesa;
}

// Precarga todos los modelos. Devuelve un mapa id -> gltf (o null si falla).
export function precargarModelos(ids) {
  const lista = ids || Object.keys(MODELOS);
  return Promise.all(
    lista.map((id) => cargarModelo(id).then((g) => [id, g]))
  ).then((pares) => {
    const mapa = new Map();
    for (const [id, g] of pares) mapa.set(id, g);
    return mapa;
  });
}

export function tieneModelo(id) {
  return !!MODELOS[id];
}

// El archivo del modelo segun la ficha: permite cambiarlo en un solo sitio.
export function archivoDe(id) {
  const f = FICHAS[id];
  if (f && f.modelo) return f.modelo + ".glb";
  return MODELOS[id] ? MODELOS[id].archivo : null;
}

// El tipo de esqueleto de un modelo.
export function tipoDe(id) {
  const conf = MODELOS[id];
  if (!conf) return TIPO_HUMANOIDE;
  return conf.tipo || TIPO_HUMANOIDE;
}

// Crea el grupo animado a partir del modelo cargado.
// Devuelve null si el modelo no existe, para que se use la figura de primitivas.
export function crearPersonajeModelo(id, ficha, gltf) {
  if (!gltf || !gltf.scene) return null;
  const conf = MODELOS[id];
  if (!conf) return null;

  const grupo = new THREE.Group();
  const raiz = gltf.scene.clone(true);

  // Escala: los modelos vienen en unidades propias y el juego usa figuras
  // de cerca de 1.7 de alto.
  raiz.scale.setScalar(conf.escala);

  // Los materiales de los modelos se comparten entre instancias: hay que
  // clonarlos para que cambiar el color de un personaje no afecte a los demas.
  // Se clona una sola vez por material de origen, para que las piezas que lo
  // comparten se repinten juntas cuando el juego cambia el aspecto.
  const clones = new Map();
  const clonar = (m) => {
    if (!clones.has(m)) clones.set(m, m.clone());
    return clones.get(m);
  };
  raiz.traverse((o) => {
    if (!o.isMesh) return;
    o.material = Array.isArray(o.material) ? o.material.map(clonar) : clonar(o.material);
    o.castShadow = true;
    o.receiveShadow = false;
  });
  grupo.add(raiz);

  // Las fichas que declaran "cabello" repintan el pelo del modelo: así el
  // ángel lleva un cabello bien visible sobre la túnica blanca. Se hace antes
  // de texturizar, para que la textura se elija con el color nuevo.
  if (ficha && ficha.cabello !== undefined && conf.pelo) {
    const color = new THREE.Color(ficha.cabello);
    raiz.traverse((o) => {
      if (!o.isMesh || !/^cabeza/.test(nombrePieza(o))) return;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      for (const mat of mats) {
        if (!mat || !mat.color || mat.color.getHexString() !== conf.pelo) continue;
        // El modelo trae un poco de emisión propia: se guarda la proporción.
        const proporcion = mat.emissive ? mat.emissive.r / Math.max(mat.color.r, 1e-6) : 0;
        mat.color.copy(color);
        if (mat.emissive) mat.emissive.copy(color).multiplyScalar(proporcion);
      }
    });
  }

  const mixer = new THREE.AnimationMixer(raiz);
  const clips = {};
  for (const clip of gltf.animations || []) {
    clips[clip.name] = clip;
  }

  // Acciones disponibles. Solo se reproduce una a la vez: la de reposo al
  // principio y las demas cuando el personaje se mueve o hace un gesto.
  const acciones = {};
  for (const [nombre, clip] of Object.entries(clips)) {
    const accion = mixer.clipAction(clip);
    accion.setLoop(THREE.LoopRepeat, Infinity);
    accion.setEffectiveWeight(nombre === "idle" ? 1 : 0);
    accion.enabled = true;
    accion.play();
    acciones[nombre] = accion;
  }

  const u = {
    id,
    ficha,
    modelo3d: true,
    raiz,
    mixer,
    acciones,
    clips,
    animacionActual: "idle",
    escala: conf.escala,
    tipo: conf.tipo || TIPO_HUMANOIDE,
    materiales: null,
    etiqueta: null,
    gesto: "quieto",
    moviendose: false,
    velocidad: 0,
    paso: 0,
    fase: 0
  };

  // Las texturas de detalle se aplican sobre los materiales que se dibujan, y
  // de paso se guarda cuales son la tunica y el manto: el motor los repinta
  // cuando Nefi se viste con las ropas de Laban.
  const porColor = texturizarModelo(raiz, {
    tunica: conf.tunica,
    manto: conf.manto,
    tipo: u.tipo
  });
  u.materiales = {
    tunica: (porColor && porColor.get(conf.tunica)) || [],
    manto: (porColor && porColor.get(conf.manto)) || []
  };

  // Algunas fichas piden otro color para la tunica y el manto (la virgen, el
  // Cordero, las hijas de Ismael): se repintan los materiales que se dibujan.
  if (ficha && ficha.repintar) {
    const rep = ficha.repintar;
    for (const mat of u.materiales.tunica) if (mat && mat.color && rep.tunica !== undefined) mat.color.set(rep.tunica);
    for (const mat of u.materiales.manto) if (mat && mat.color && rep.manto !== undefined) mat.color.set(rep.manto);
  }

  // Cambio de animacion. La anterior se detiene y la nueva arranca con
  // un fundido corto para que no haya un salto brusco.
  u.activar = (nombre) => {
    if (!acciones[nombre]) return;
    if (u.animacionActual === nombre) return;
    const anterior = acciones[u.animacionActual];
    const nueva = acciones[nombre];
    if (anterior) {
      anterior.setEffectiveWeight(0);
      anterior.stop();
    }
    nueva.reset();
    nueva.setEffectiveWeight(1);
    nueva.fadeIn(0.25);
    nueva.play();
    u.animacionActual = nombre;
  };

  u.puedeAnimar = (nombre) => !!acciones[nombre];

  u.actualizar = (dt, t) => {
    mixer.update(dt);
  };

  return { grupo, datos: u };
}

// Traduce el gesto y el movimiento del juego a una animacion del modelo.
export function animacionPara(u, { gesto, moviendose, velocidad }) {
  if (!u || !u.acciones) return "idle";
  // Los animales y los angeles tienen animaciones propias que tienen
  // prioridad sobre el gesto generico.
  const porGesto = GESTO_ANIMACION[gesto] || "idle";
  if (porGesto !== "idle" && u.puedeAnimar(porGesto)) return porGesto;
  const gait = velocidad > 5 ? "correr" : "caminar";
  if (moviendose && u.puedeAnimar(gait)) return gait;
  return "idle";
}

export const ORDEN_ANIMACIONES = ORDEN;
