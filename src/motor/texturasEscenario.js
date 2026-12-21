// Texturas de detalle del escenario: el terreno, las murallas, las tiendas, los
// cestos, las jarras, los altares y el follaje.
//
// Los personajes ya traían su propia textura (motor/texturas.js). Lo que falta
// es el scenery: sin esto, el suelo es una llanura de color plano y las tiendas
// y las vasijas son manchas de un solo tono. Aquí se dibujan por código, como
// las de los personajes: no hay archivos que descargar y no cuesta nada.
//
// Todas las texturas se multiplican sobre el color del material, así que la
// paleta de cada escena se mantiene y solo se gana trama, grano y relieve.
import * as THREE from "../../vendor/three.module.js";
import { pintar, pintarNormal, ruido } from "./texturas.js";

const TAU = Math.PI * 2;

// Cuanto mide una baldosa de cada textura, en unidades del mundo.
export const ESCALA = {
  terreno: 7,
  piedra: 1.6,
  ladrillo: 1.2,
  lienzo: 1.4,
  mimbre: 0.34,
  barro: 0.5,
  madera: 0.9,
  hoja: 0.9,
  agua: 9
};

// Fuerza del relieve de cada textura.
const RELIEVE = { terreno: 0.5, piedra: 0.9, ladrillo: 0.7, lienzo: 0.6, mimbre: 1, barro: 0.35, madera: 0.5, hoja: 0.4 };

// ---------- Los patrones ----------
// Todos devuelven un brillo cercano a 1: la textura solo matiza el color.

// El suelo: manchas de tierra, grano fino y algún guijarro suelto.
function terreno(u, v) {
  const manchas = ruido(u * 4, v * 4, 4, 4, 101);
  const grano = ruido(u * 46, v * 46, 46, 46, 103);
  const guijarros = ruido(u * 18, v * 18, 18, 18, 107);
  const piedra = guijarros > 0.86 ? 0.06 : 0;
  return 0.86 + 0.1 * manchas + 0.05 * grano + piedra;
}

function alturaTerreno(u, v) {
  return ruido(u * 46, v * 46, 46, 46, 103) * 0.6 + ruido(u * 18, v * 18, 18, 18, 107) * 0.3;
}

// Los sillares de la muralla: hiladas con juntas y grano de la cantera.
function piedra(u, v) {
  const filas = 5;
  const fila = Math.floor(v * filas);
  const desfase = (fila % 2) * 0.5;
  const bx = (u * filas + desfase) % 1;
  const by = (v * filas) % 1;
  const junta = Math.min(bx, 1 - bx, by, 1 - by);
  const grano = ruido(u * 34, v * 34, 34, 34, 113);
  const manchas = ruido(u * 6, v * 6, 6, 6, 127);
  return 0.78 + 0.09 * grano + 0.07 * manchas + 0.06 * Math.min(1, junta * 7);
}

function alturaPiedra(u, v) {
  const filas = 5;
  const fila = Math.floor(v * filas);
  const desfase = (fila % 2) * 0.5;
  const bx = (u * filas + desfase) % 1;
  const by = (v * filas) % 1;
  const junta = Math.min(bx, 1 - bx, by, 1 - by);
  return Math.min(1, junta * 7) * 0.8 + ruido(u * 34, v * 34, 34, 34, 113) * 0.4;
}

// El adobe de las casas de Jerusalem: ladrillos pequeños y paja en el mortero.
function ladrillo(u, v) {
  const filas = 8;
  const fila = Math.floor(v * filas);
  const desfase = (fila % 2) * 0.5;
  const bx = (u * filas + desfase) % 1;
  const by = (v * filas) % 1;
  const junta = Math.min(bx, 1 - bx, by, 1 - by);
  const grano = ruido(u * 40, v * 40, 40, 40, 131);
  const paja = ruido(u * 9, v * 9, 9, 9, 137);
  return 0.84 + 0.08 * grano + 0.05 * paja + 0.05 * Math.min(1, junta * 9);
}

function alturaLadrillo(u, v) {
  const filas = 8;
  const fila = Math.floor(v * filas);
  const desfase = (fila % 2) * 0.5;
  const bx = (u * filas + desfase) % 1;
  const by = (v * filas) % 1;
  const junta = Math.min(bx, 1 - bx, by, 1 - by);
  return Math.min(1, junta * 9) * 0.7 + ruido(u * 40, v * 40, 40, 40, 131) * 0.4;
}

// El lienzo de las tiendas: trama del tejido y manchas de la intemperie.
function trama(u, v) {
  const x = u * 16;
  const y = v * 16;
  const sobre = ((Math.floor(x) + Math.floor(y)) & 1) === 0;
  const a = (x % 1);
  const b = (y % 1);
  return sobre ? Math.sin(a * Math.PI) : Math.sin(b * Math.PI);
}

function lienzo(u, v) {
  const hilos = 0.93 + 0.07 * trama(u, v);
  const manchas = 0.95 + 0.07 * ruido(u * 5, v * 5, 5, 5, 149);
  const desgaste = 0.97 + 0.05 * ruido(u * 2, v * 2, 2, 2, 151);
  return hilos * manchas * desgaste;
}

function alturaLienzo(u, v) {
  return trama(u, v) * 0.9 + ruido(u * 5, v * 5, 5, 5, 149) * 0.5;
}

// El mimbre del cesto: aros trenzados que suben y bajan.
function mimbre(u, v) {
  const aros = Math.sin(v * TAU * 9);
  const horne = Math.sin(u * TAU * 18 + Math.floor(v * 9) * 1.7);
  const fibra = ruido(u * 30, v * 30, 30, 30, 157);
  return 0.8 + 0.1 * aros + 0.06 * horne + 0.06 * fibra;
}

function alturaMimbre(u, v) {
  const aros = Math.sin(v * TAU * 9);
  const horne = Math.sin(u * TAU * 18 + Math.floor(v * 9) * 1.7);
  return (aros * 0.5 + horne * 0.3 + 1) * 0.7;
}

// El barro de las jarras: arcilla con motas darker y el brillo del esmalte.
function barro(u, v) {
  const motas = ruido(u * 26, v * 26, 26, 26, 163);
  const vetas = ruido(u * 7, v * 7, 7, 7, 167);
  const brillo = 0.97 + 0.05 * ruido(u * 3, v * 3, 3, 3, 173);
  return (0.84 + 0.09 * motas + 0.07 * vetas) * brillo;
}

function alturaBarro(u, v) {
  return ruido(u * 26, v * 26, 26, 26, 163) * 0.5 + ruido(u * 7, v * 7, 7, 7, 167) * 0.3;
}

// La madera: veta y nudos.
function madera(u, v) {
  const onda = ruido(u * 3, v * 1, 3, 1, 179);
  const veta = 0.5 + 0.5 * Math.sin(TAU * (u * 7 + onda * 1.6));
  const nudo = ruido(u * 5, v * 5, 5, 5, 181);
  const fino = ruido(u * 50, v * 8, 50, 8, 191);
  return 0.82 + 0.12 * veta + 0.04 * nudo + 0.04 * fino;
}

function alturaMadera(u, v) {
  const onda = ruido(u * 3, v * 1, 3, 1, 179);
  return 0.5 + 0.5 * Math.sin(TAU * (u * 7 + onda * 1.6));
}

// La hoja: verde uneven con las nervaduras.
function hoja(u, v) {
  const nervio = Math.abs(Math.sin(u * TAU * 3));
  const manchas = ruido(u * 12, v * 12, 12, 12, 197);
  const grano = ruido(u * 40, v * 40, 40, 40, 199);
  return 0.82 + 0.1 * manchas + 0.05 * grano + 0.05 * (1 - nervio);
}

// El agua: solo relieve, el color lo pone el material.
function agua(u, v) {
  const ondas = Math.sin(u * TAU * 4 + v * TAU * 2) * 0.5 + 0.5;
  const rizado = ruido(u * 12, v * 12, 12, 12, 211);
  return 0.94 + 0.05 * ondas + 0.04 * rizado;
}

function alturaAgua(u, v) {
  const ondas = Math.sin(u * TAU * 4 + v * TAU * 2) * 0.5 + 0.5;
  return ondas * 0.6 + ruido(u * 12, v * 12, 12, 12, 211) * 0.5;
}

// ---------- Texturas ----------
function crearTextura(lienzo, color) {
  const t = new THREE.CanvasTexture(lienzo);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}

const PATRONES = {
  terreno: { brillo: terreno, altura: alturaTerreno },
  piedra: { brillo: piedra, altura: alturaPiedra },
  ladrillo: { brillo: ladrillo, altura: alturaLadrillo },
  lienzo: { brillo: lienzo, altura: alturaLienzo },
  mimbre: { brillo: mimbre, altura: alturaMimbre },
  barro: { brillo: barro, altura: alturaBarro },
  madera: { brillo: madera, altura: alturaMadera },
  hoja: { brillo: hoja, altura: null },
  agua: { brillo: agua, altura: alturaAgua },
};

let cache = null;
let probado = false;

// Las texturas se dibujan una sola vez, la primera vez que hacen falta.
export function obtenerTexturasEscenario() {
  if (!probado) {
    probado = true;
    try {
      cache = {};
      for (const [rol, patron] of Object.entries(PATRONES)) {
        const lienzo = pintar(patron.brillo);
        if (!lienzo) {
          cache = null;
          break;
        }
        const normal = patron.altura ? pintarNormal(patron.altura, 2.2) : null;
        cache[rol] = {
          mapa: crearTextura(lienzo, true),
          normal: normal ? crearTextura(normal, false) : null,
          relieve: RELIEVE[rol] || 0
        };
      }
    } catch (e) {
      cache = null;
    }
  }
  return cache;
}

// Las variantes: una copia de la textura con otra repetición. Las copias
// comparten la imagen (y la memoria de la GPU), así que repetir una baldosa
// más apretada no cuesta nada.
const variantes = new Map();

function variante(textura, repeticion) {
  const repX = Array.isArray(repeticion) ? repeticion[0] : repeticion;
  const repY = Array.isArray(repeticion) ? repeticion[1] : repeticion;
  const clave = textura.uuid + ":" + repX + "x" + repY;
  let copia = variantes.get(clave);
  if (!copia) {
    copia = textura.clone();
    copia.wrapS = THREE.RepeatWrapping;
    copia.wrapT = THREE.RepeatWrapping;
    copia.repeat.set(repX, repY);
    copia.needsUpdate = true;
    variantes.set(clave, copia);
  }
  return copia;
}

// Pone la textura de detalle de un material del escenario, sin tocar su color.
// La repetición es en veces por baldosa: 2 significa que la baldosa se repite
// dos veces a lo largo de la pieza.
export function aplicarTexturaEscenario(material, rol, repeticion = 1, relieve = 1) {
  const texturas = obtenerTexturasEscenario();
  const t = texturas && texturas[rol];
  if (!t || !material || !("map" in material)) return false;
  material.map = variante(t.mapa, repeticion);
  if (t.normal && "normalMap" in material) {
    material.normalMap = variante(t.normal, repeticion);
    if (material.normalScale) material.normalScale.set(t.relieve * relieve, t.relieve * relieve);
  }
  material.needsUpdate = true;
  return true;
}

// Cuántas veces cabe una baldosa de la textura en una pieza: se usa para que
// la trama salga del mismo tamaño en todas, ni muy fina ni muy gruesa.
export function repeticiones(medida, rol) {
  const escala = ESCALA[rol] || 1;
  return Math.max(1, Math.round(medida / escala));
}

// Solo para las pruebas: permite volver a dibujar las texturas con otro
// lienzo y mirar los pixeles que salen.
export function reiniciarTexturasEscenario() {
  cache = null;
  probado = false;
  variantes.clear();
}
