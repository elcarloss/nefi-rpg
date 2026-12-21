// Texturas de detalle de los personajes, generadas por código.
//
// Los modelos .glb no traen UVs ni texturas: cada pieza es una forma simple con
// un color plano. Aquí se les genera una proyección de UVs y se les aplica una
// textura de detalle casi blanca, que multiplica el color del material. Así el
// color sigue siendo el del modelo (y el motor puede seguir repintando la
// túnica y el manto), pero la superficie gana trama de tela, pliegues, piel,
// pelo, cuero o veta de madera.
//
// Todo se dibuja en un lienzo cuando hace falta: no hay archivos que descargar,
// no cuesta nada y se puede afinar sin regenerar los modelos.
import * as THREE from "../../vendor/three.module.js";

const TAM = 256;
const TAU = Math.PI * 2;

// Tamaño de la baldosa de cada textura, en unidades del modelo.
export const ESCALA = { tela: 0.34, piel: 0.3, pelo: 0.26, pelaje: 0.28, cuero: 0.22, madera: 0.3, neutro: 0.25 };

// Fuerza del relieve (mapa de normales) de cada textura.
const RELIEVE = { tela: 0.42, piel: 0, pelo: 0.55, pelaje: 0.4, cuero: 0.45, madera: 0.4, neutro: 0 };

// ---------- Ruido determinista ----------
function hash(x, y, s) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

// Ruido de valor que se repite cada px en horizontal y py en vertical, para que
// la textura se pueda repetir sin costuras.
export function ruido(x, y, px, py, s) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const fx = x - xi;
  const fy = y - yi;
  const x0 = ((xi % px) + px) % px;
  const y0 = ((yi % py) + py) % py;
  const x1 = (x0 + 1) % px;
  const y1 = (y0 + 1) % py;
  const a = hash(x0, y0, s);
  const b = hash(x1, y0, s);
  const c = hash(x0, y1, s);
  const d = hash(x1, y1, s);
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}

// ---------- Lienzo ----------
// Devuelve null cuando no hay lienzo de verdad (por ejemplo en las pruebas, que
// simulan el documento): entonces los personajes se quedan sin textura.
function crearLienzo() {
  if (typeof document === "undefined" || !document.createElement) return null;
  const lienzo = document.createElement("canvas");
  lienzo.width = TAM;
  lienzo.height = TAM;
  const ctx = lienzo.getContext && lienzo.getContext("2d");
  if (!ctx || typeof ctx.createImageData !== "function" || typeof ctx.putImageData !== "function") return null;
  const imagen = ctx.createImageData(TAM, TAM);
  if (!imagen || !imagen.data || imagen.data.length < TAM * TAM * 4) return null;
  return { lienzo, ctx, imagen };
}

// Dibuja el brillo (0..1) que devuelve fn(u, v) en cada punto de la baldosa.
export function pintar(fn, tinte) {
  const base = crearLienzo();
  if (!base) return null;
  const { ctx, lienzo, imagen } = base;
  const datos = imagen.data;
  const t = tinte || [1, 1, 1];
  for (let y = 0; y < TAM; y++) {
    for (let x = 0; x < TAM; x++) {
      const b = Math.max(0, Math.min(1, fn(x / TAM, y / TAM)));
      const i = (y * TAM + x) * 4;
      datos[i] = Math.round(255 * Math.min(1, b * t[0]));
      datos[i + 1] = Math.round(255 * Math.min(1, b * t[1]));
      datos[i + 2] = Math.round(255 * Math.min(1, b * t[2]));
      datos[i + 3] = 255;
    }
  }
  ctx.putImageData(imagen, 0, 0);
  return lienzo;
}

// Convierte una altura (0..1) en un mapa de normales que se repite sin costuras.
export function pintarNormal(fnAltura, fuerza) {
  const base = crearLienzo();
  if (!base) return null;
  const { ctx, lienzo, imagen } = base;
  const datos = imagen.data;
  const alto = new Float32Array(TAM * TAM);
  for (let y = 0; y < TAM; y++) {
    for (let x = 0; x < TAM; x++) alto[y * TAM + x] = fnAltura(x / TAM, y / TAM);
  }
  for (let y = 0; y < TAM; y++) {
    for (let x = 0; x < TAM; x++) {
      const xa = (x + TAM - 1) % TAM;
      const xb = (x + 1) % TAM;
      const ya = (y + TAM - 1) % TAM;
      const yb = (y + 1) % TAM;
      const dx = (alto[y * TAM + xb] - alto[y * TAM + xa]) * fuerza;
      // El eje v de la textura apunta hacia arriba y el del lienzo hacia abajo.
      const dy = (alto[ya * TAM + x] - alto[yb * TAM + x]) * fuerza;
      const largo = Math.hypot(dx, dy, 1);
      const i = (y * TAM + x) * 4;
      datos[i] = Math.round(255 * (-dx / largo * 0.5 + 0.5));
      datos[i + 1] = Math.round(255 * (-dy / largo * 0.5 + 0.5));
      datos[i + 2] = Math.round(255 * (1 / largo * 0.5 + 0.5));
      datos[i + 3] = 255;
    }
  }
  ctx.putImageData(imagen, 0, 0);
  return lienzo;
}

// ---------- Los patrones ----------
// Todos devuelven un brillo cercano a 1: la textura solo matiza el color.

function tramaDeTela(u, v) {
  const x = u * TAM;
  const y = v * TAM;
  const celda = 4;
  const a = (x % celda) / celda;
  const b = (y % celda) / celda;
  const sobre = ((Math.floor(x / celda) + Math.floor(y / celda)) & 1) === 0;
  return sobre ? Math.sin(a * Math.PI) : Math.sin(b * Math.PI);
}

function pliegueDeTela(u, v) {
  return 0.5 + 0.5 * Math.sin(TAU * (u * 3 + 0.35 * Math.sin(TAU * v)));
}

function tela(u, v) {
  const hilos = 0.91 + 0.09 * tramaDeTela(u, v);
  const pliegue = 0.94 + 0.06 * pliegueDeTela(u, v);
  const manchas = 0.97 + 0.06 * ruido(u * 6, v * 6, 6, 6, 11);
  return hilos * pliegue * manchas;
}

function alturaTela(u, v) {
  return tramaDeTela(u, v) * 0.5 + pliegueDeTela(u, v) * 2.2;
}

function piel(u, v) {
  const manchas = ruido(u * 5, v * 5, 5, 5, 23);
  const poros = ruido(u * 40, v * 40, 40, 40, 31);
  return 0.9 + 0.07 * manchas + 0.03 * poros;
}

function pelo(u, v) {
  const mechones = ruido(u * 36, v * 2, 36, 2, 41);
  const fino = ruido(u * 90, v * 6, 90, 6, 47);
  return 0.8 + 0.15 * mechones + 0.07 * fino;
}

function alturaPelo(u, v) {
  return ruido(u * 36, v * 2, 36, 2, 41) * 0.8 + ruido(u * 90, v * 6, 90, 6, 47) * 0.3;
}

// El pelaje de los animales va en todas direcciones: la proyeccion cilíndrica
// de una pieza redonda (el pecho de un perro) enrolla los mechones y los
// convierte en anillos, así que aquí el relieve no tiene dirección.
function pelaje(u, v) {
  const mechones = ruido(u * 16, v * 16, 16, 16, 43);
  const fino = ruido(u * 44, v * 44, 44, 44, 49);
  return 0.85 + 0.1 * mechones + 0.06 * fino;
}

function alturaPelaje(u, v) {
  return ruido(u * 16, v * 16, 16, 16, 43) * 0.8 + ruido(u * 44, v * 44, 44, 44, 49) * 0.4;
}

function cuero(u, v) {
  const grano = ruido(u * 22, v * 22, 22, 22, 53);
  const arruga = Math.abs(ruido(u * 7, v * 7, 7, 7, 59) - 0.5) * 2;
  return 0.84 + 0.11 * grano + 0.05 * arruga;
}

function alturaCuero(u, v) {
  return ruido(u * 22, v * 22, 22, 22, 53) * 0.6 + Math.abs(ruido(u * 7, v * 7, 7, 7, 59) - 0.5) * 1.2;
}

function madera(u, v) {
  const onda = ruido(u * 3, v * 1, 3, 1, 61);
  const veta = 0.5 + 0.5 * Math.sin(TAU * (u * 9 + onda * 1.4));
  const fino = ruido(u * 60, v * 4, 60, 4, 67);
  return 0.82 + 0.13 * veta + 0.05 * fino;
}

function alturaMadera(u, v) {
  const onda = ruido(u * 3, v * 1, 3, 1, 61);
  return 0.5 + 0.5 * Math.sin(TAU * (u * 9 + onda * 1.4));
}

function neutro(u, v) {
  return 0.93 + 0.07 * ruido(u * 24, v * 24, 24, 24, 71);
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

function construirTexturas() {
  const lienzoTela = pintar(tela);
  if (!lienzoTela) return null;
  const normalTela = pintarNormal(alturaTela, 2.4);
  const normalPelo = pintarNormal(alturaPelo, 2.6);
  const normalPelaje = pintarNormal(alturaPelaje, 2.0);
  const normalCuero = pintarNormal(alturaCuero, 2.2);
  const normalMadera = pintarNormal(alturaMadera, 2.0);
  const conNormal = (lienzo, normal, relieve) => ({
    mapa: crearTextura(lienzo, true),
    normal: normal ? crearTextura(normal, false) : null,
    relieve
  });
  return {
    tela: conNormal(lienzoTela, normalTela, RELIEVE.tela),
    piel: conNormal(pintar(piel, [1, 0.985, 0.965]), null, 0),
    pelo: conNormal(pintar(pelo), normalPelo, RELIEVE.pelo),
    pelaje: conNormal(pintar(pelaje), normalPelaje, RELIEVE.pelaje),
    cuero: conNormal(pintar(cuero), normalCuero, RELIEVE.cuero),
    madera: conNormal(pintar(madera), normalMadera, RELIEVE.madera),
    neutro: conNormal(pintar(neutro), null, 0)
  };
}

let cache = null;
let probado = false;

// Las texturas se dibujan una sola vez, la primera vez que hacen falta.
export function obtenerTexturas() {
  if (!probado) {
    probado = true;
    try {
      cache = construirTexturas();
    } catch (e) {
      cache = null;
    }
  }
  return cache;
}

// Pone la textura de detalle de un rol en un material, sin tocar su color.
export function aplicarTextura(material, rol, texturas) {
  const t = texturas && texturas[rol];
  if (!t || !material || !("map" in material)) return false;
  material.map = t.mapa;
  // Los materiales que no admiten relieve (los de las figuras que brillan, que
  // son MeshBasicMaterial) no pueden llevar mapa de normales: ponérselo hace
  // fallar el dibujo.
  if (t.normal && "normalMap" in material) {
    material.normalMap = t.normal;
    if (material.normalScale) material.normalScale.set(t.relieve, t.relieve);
  }
  material.needsUpdate = true;
  return true;
}

// ---------- UVs ----------
// Proyección cilíndrica alrededor del eje más largo de la pieza: la trama da
// la vuelta a la tela sin estirarse. Los triángulos que cruzan la costura
// reciben vértices nuevos, para que la textura no se aplaste en esa franja.
const uvHechos = new WeakMap();

export function proyectarUV(geometria, escala = 0.3) {
  const pos = geometria.attributes.position;
  if (!pos || pos.isInterleavedBufferAttribute) return false;
  if (uvHechos.get(geometria) === escala) return true;
  const n = pos.count;
  geometria.computeBoundingBox();
  const caja = geometria.boundingBox;
  const tam = [caja.max.x - caja.min.x, caja.max.y - caja.min.y, caja.max.z - caja.min.z];
  const centro = [(caja.max.x + caja.min.x) / 2, (caja.max.y + caja.min.y) / 2, (caja.max.z + caja.min.z) / 2];
  const minimo = [caja.min.x, caja.min.y, caja.min.z];
  let eje = 0;
  if (tam[1] >= tam[0] && tam[1] >= tam[2]) eje = 1;
  else if (tam[2] >= tam[0] && tam[2] >= tam[1]) eje = 2;
  const a1 = (eje + 1) % 3;
  const a2 = (eje + 2) % 3;
  const radio = Math.max(1e-4, Math.hypot(tam[a1], tam[a2]) / 2);
  const vueltas = Math.max(1, Math.round((TAU * radio) / escala));
  const uvs = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    const p = [pos.getX(i), pos.getY(i), pos.getZ(i)];
    const angulo = Math.atan2(p[a2] - centro[a2], p[a1] - centro[a1]);
    uvs[i * 2] = (angulo / TAU + 0.5) * vueltas;
    uvs[i * 2 + 1] = (p[eje] - minimo[eje]) / escala;
  }
  const indice = geometria.index;
  const fuentes = [];
  let arr = null;
  if (indice) {
    arr = indice.array;
    const duplicados = new Map();
    for (let t = 0; t + 2 < arr.length; t += 3) {
      const u0 = uvs[arr[t] * 2];
      const u1 = uvs[arr[t + 1] * 2];
      const u2 = uvs[arr[t + 2] * 2];
      if (Math.max(u0, u1, u2) - Math.min(u0, u1, u2) <= vueltas * 0.5) continue;
      for (let k = t; k < t + 3; k++) {
        const i = arr[k];
        if (uvs[i * 2] >= vueltas * 0.5) continue;
        let d = duplicados.get(i);
        if (d === undefined) {
          d = n + fuentes.length;
          duplicados.set(i, d);
          fuentes.push(i);
        }
        arr[k] = d;
      }
    }
  }
  // Solo se duplican vértices cuando todos los atributos son de coma flotante:
  // si no, la copia perdería la normalización.
  const atributos = Object.keys(geometria.attributes);
  const puedeDuplicar = fuentes.length > 0 &&
    atributos.every((nombre) => geometria.attributes[nombre].array instanceof Float32Array);
  if (puedeDuplicar) {
    const total = n + fuentes.length;
    for (const nombre of atributos) {
      const attr = geometria.attributes[nombre];
      const item = attr.itemSize;
      const nuevo = new Float32Array(total * item);
      nuevo.set(attr.array);
      for (let j = 0; j < fuentes.length; j++) {
        for (let c = 0; c < item; c++) nuevo[(n + j) * item + c] = attr.array[fuentes[j] * item + c];
      }
      geometria.setAttribute(nombre, new THREE.BufferAttribute(nuevo, item));
    }
    const uvTotal = new Float32Array(total * 2);
    uvTotal.set(uvs);
    for (let j = 0; j < fuentes.length; j++) {
      uvTotal[(n + j) * 2] = uvs[fuentes[j] * 2] + vueltas;
      uvTotal[(n + j) * 2 + 1] = uvs[fuentes[j] * 2 + 1];
    }
    geometria.setAttribute("uv", new THREE.BufferAttribute(uvTotal, 2));
    const tipo = total > 65535 ? Uint32Array : Uint16Array;
    const nuevoIndice = new tipo(arr.length);
    for (let k = 0; k < arr.length; k++) nuevoIndice[k] = arr[k];
    geometria.setIndex(new THREE.BufferAttribute(nuevoIndice, 1));
  } else {
    geometria.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  }
  uvHechos.set(geometria, escala);
  return true;
}

// ---------- Qué textura lleva cada pieza ----------
const PIEZA = /^(cadera|torso|cabeza|brazo_|antebrazo_|mano_|muslo_|pierna_|pie_|cuerpo|cuello|cola|ala_|pata_|mandibula)/;

// El cargador deja las piezas con varios materiales como un grupo con el nombre
// del nodo, y las de un solo material como una malla con ese nombre.
export function nombrePieza(malla) {
  if (PIEZA.test(malla.name || "")) return malla.name;
  const padre = malla.parent;
  if (padre && PIEZA.test(padre.name || "")) return padre.name;
  return malla.name || (padre ? padre.name : "") || "";
}

function tono(hex) {
  const r = parseInt(hex.slice(0, 2), 16) / 255;
  const g = parseInt(hex.slice(2, 4), 16) / 255;
  const b = parseInt(hex.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const luz = (max + min) / 2;
  const delta = max - min;
  let matiz = 0;
  if (delta > 0) {
    if (max === r) matiz = ((g - b) / delta) % 6;
    else if (max === g) matiz = (b - r) / delta + 2;
    else matiz = (r - g) / delta + 4;
    matiz *= 60;
    if (matiz < 0) matiz += 360;
  }
  return { luz, matiz, saturacion: delta === 0 ? 0 : delta / (1 - Math.abs(2 * luz - 1)) };
}

const esOscuro = (hex) => tono(hex).luz < 0.4;
const esCuero = (hex) => {
  const t = tono(hex);
  return t.luz < 0.4 && t.matiz >= 8 && t.matiz <= 48 && t.saturacion > 0.25;
};

// Decide la textura de una pieza a partir de su nombre y del color de su
// material. Los colores de túnica y manto llegan ya resueltos.
export function rolDePieza(pieza, hex, ctx) {
  if (ctx.tipo !== "humanoide") {
    if (ctx.tipo === "ave") return /^pata_/.test(pieza) ? "neutro" : "pelo";
    return pieza === "mandibula" ? "neutro" : "pelaje";
  }
  if (hex && hex === ctx.piel) return "piel";
  if (hex && (hex === ctx.tunica || hex === ctx.manto)) return "tela";
  if (/^pie_/.test(pieza)) return "cuero";
  if (/^mano_/.test(pieza)) return esOscuro(hex) ? "madera" : "neutro";
  if (pieza === "cabeza") return esOscuro(hex) ? "pelo" : "neutro";
  if (/^(cadera|torso|brazo_|antebrazo_|muslo_|pierna_)/.test(pieza)) return esCuero(hex) ? "cuero" : "tela";
  return "neutro";
}

// Texturiza todas las piezas de un modelo y devuelve los materiales que se
// dibujan, agrupados por color: de ahí salen la túnica y el manto que el motor
// repinta cuando Nefi se viste con las ropas de Labán.
export function texturizarModelo(raiz, { tunica, manto, tipo }) {
  const mallas = [];
  raiz.traverse((o) => {
    if (o.isMesh && o.material && !Array.isArray(o.material) && o.geometry) mallas.push(o);
  });
  if (!mallas.length) return null;
  const porColor = new Map();
  const inventario = new Map();
  for (const malla of mallas) {
    const pieza = nombrePieza(malla);
    const mat = malla.material;
    const hex = mat.color ? mat.color.getHexString() : "";
    if (!porColor.has(hex)) porColor.set(hex, []);
    if (!porColor.get(hex).includes(mat)) porColor.get(hex).push(mat);
    let e = inventario.get(hex);
    if (!e) {
      e = { piezas: new Set(), triangulos: 0 };
      inventario.set(hex, e);
    }
    e.piezas.add(pieza);
    const geom = malla.geometry;
    e.triangulos += (geom.index ? geom.index.count : geom.attributes.position.count) / 3;
  }
  // La piel es el color que más superficie ocupa en las piezas de piel.
  let piel = null;
  let mayor = 0;
  if (tipo === "humanoide") {
    for (const [hex, e] of inventario) {
      const enPiel = [...e.piezas].some((p) => /^(cabeza|antebrazo_|mano_|pierna_|pie_)/.test(p));
      if (enPiel && e.triangulos > mayor) {
        mayor = e.triangulos;
        piel = hex;
      }
    }
  }
  const texturas = obtenerTexturas();
  const ctx = { piel, tunica, manto, tipo };
  for (const malla of mallas) {
    const pieza = nombrePieza(malla);
    const mat = malla.material;
    const hex = mat.color ? mat.color.getHexString() : "";
    const rol = rolDePieza(pieza, hex, ctx);
    if (!texturas) continue;
    proyectarUV(malla.geometry, ESCALA[rol]);
    aplicarTextura(mat, rol, texturas);
  }
  return porColor;
}
