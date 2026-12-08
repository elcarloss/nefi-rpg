// Construye la escena 3D de cada lugar a partir de los datos de mapa.js.
import * as THREE from "../vendor/three.module.js";
import {
  crearTerreno,
  crearAgua,
  crearMuro,
  crearCasa,
  crearTienda,
  crearPalmera,
  crearRoca,
  crearAntorcha,
  crearAltar,
  crearPozo,
  crearPilarFuego,
  crearPlanchas,
  crearOquedad,
  crearBrillo,
  crearArbolVida,
  crearArbolFruta,
  ruidoFbm,
  hash
} from "./motor/mundo.js";
import { ESCENAS } from "./datos/mapa.js";

const C = (hex) => new THREE.Color(hex);
const ARENA = C(0xcfab7c);
const ARENA_OSCURA = C(0xb8925f);
const CAMINO = C(0xd9c298);
const PIEDRA = C(0xbfa983);
const PLAZA = C(0xd0ba92);
const VERDE = C(0x7f9a5a);
const VERDE_OSCURO = C(0x5d7a48);
const TIERRA = C(0x8a6a48);
const MAR_ARENA = C(0xa98c66);

const CASAS = [
  { x: -50, z: -20, ancho: 9, fondo: 8, alto: 4.4, color: 0xd9c29a, puerta: "este", semilla: 1 },
  { x: -38, z: -20, ancho: 8, fondo: 8, alto: 4.0, color: 0xd2b98f, puerta: "este", semilla: 2 },
  { x: -20, z: -22, ancho: 10, fondo: 8, alto: 4.6, color: 0xe0cba4, puerta: "este", semilla: 3 },
  { x: 16, z: -20, ancho: 8, fondo: 8, alto: 4.2, color: 0xd6bd93, puerta: "oeste", semilla: 4 },
  { x: 28, z: -20, ancho: 9, fondo: 8, alto: 4.0, color: 0xdcc59c, puerta: "oeste", semilla: 5 },
  { x: 40, z: -20, ancho: 8, fondo: 8, alto: 4.6, color: 0xd0b88e, puerta: "oeste", semilla: 6 },
  { x: 52, z: -20, ancho: 9, fondo: 8, alto: 4.2, color: 0xd9c29a, puerta: "oeste", semilla: 7 },
  { x: -50, z: -40, ancho: 9, fondo: 8, alto: 4.2, color: 0xd4bb91, puerta: "este", semilla: 8 },
  { x: -38, z: -40, ancho: 8, fondo: 8, alto: 4.6, color: 0xdcc59c, puerta: "este", semilla: 9 },
  { x: -26, z: -40, ancho: 8, fondo: 8, alto: 4.0, color: 0xd0b88e, puerta: "este", semilla: 10 },
  { x: -14, z: -41, ancho: 7, fondo: 7, alto: 4.2, color: 0xd9c29a, puerta: "este", semilla: 11 },
  { x: 12, z: -53, ancho: 7, fondo: 7, alto: 4.4, color: 0xd6bd93, puerta: "oeste", semilla: 12 },
  { x: 50, z: -44, ancho: 9, fondo: 8, alto: 4.2, color: 0xdcc59c, puerta: "oeste", semilla: 13 },
  { x: 50, z: -56, ancho: 8, fondo: 8, alto: 4.6, color: 0xd0b88e, puerta: "oeste", semilla: 14 },
  { x: -50, z: -54, ancho: 9, fondo: 8, alto: 4.4, color: 0xd9c29a, puerta: "este", semilla: 15 },
  { x: -38, z: -54, ancho: 8, fondo: 8, alto: 4.0, color: 0xd2b98f, puerta: "este", semilla: 16 },
  { x: -26, z: -54, ancho: 8, fondo: 8, alto: 4.6, color: 0xdcc59c, puerta: "este", semilla: 17 },
  { x: -14, z: -55, ancho: 7, fondo: 7, alto: 4.2, color: 0xd6bd93, puerta: "este", semilla: 18 }
];

const PALMERAS_CIUDAD = [
  [-30, 6, 5.5], [22, 10, 6.2], [40, 26, 5.2], [-48, 30, 6], [14, 44, 5.4], [-12, 22, 5.8], [52, 6, 5.6], [-20, 52, 5.2]
];

const ROCAS_CIUDAD = [
  [24, 20, 1.6], [34, 38, 2.2], [-44, 12, 1.8], [46, 50, 2.6], [-52, 46, 2.4], [18, 30, 1.2], [-16, 34, 1.5], [30, 8, 1.4]
];

function colorCiudad(x, z, h, c) {
  const n = ruidoFbm(x * 0.16, z * 0.16, 21, 2);
  if (z < -12) {
    const dPlaza = Math.hypot(x, z + 38);
    if (dPlaza < 9.5) c.copy(PLAZA);
    else if (Math.abs(x) < 5.5 || Math.abs(z + 30) < 5) c.copy(CAMINO);
    else c.copy(PIEDRA);
    c.multiplyScalar(0.88 + n * 0.22);
    return;
  }
  const d = Math.max(0, z + 12);
  c.copy(ARENA).lerp(ARENA_OSCURA, Math.min(1, d / 70));
  const camino = Math.exp(-(x * x) / (2 * 4 * 4)) * Math.exp(-Math.pow(Math.max(0, d - 6) / 46, 2));
  c.lerp(CAMINO, Math.min(1, camino * 1.4));
  c.multiplyScalar(0.86 + n * 0.26);
}

function colorDesierto(x, z, h, c) {
  const n = ruidoFbm(x * 0.12, z * 0.12, 31, 3);
  c.copy(ARENA).lerp(ARENA_OSCURA, Math.min(1, Math.max(0, (x + 6) / 40)));
  const camino = Math.exp(-(x * x) / (2 * 3.6 * 3.6));
  c.lerp(CAMINO, Math.min(1, camino * 0.9));
  if (h < -0.25) c.lerp(MAR_ARENA, Math.min(1, (-0.25 - h) * 1.6));
  c.multiplyScalar(0.84 + n * 0.3);
}

function colorValle(x, z, h, c) {
  const n = ruidoFbm(x * 0.14, z * 0.14, 41, 3);
  const zRio = 3 * Math.sin(x * 0.06);
  const d = Math.abs(z - zRio);
  c.copy(ARENA).lerp(VERDE, Math.min(1, Math.max(0, 1 - (d - 4) / 12)));
  if (d > 22) c.lerp(VERDE_OSCURO, Math.min(1, (d - 22) / 20));
  if (h < -0.5) c.lerp(MAR_ARENA, Math.min(1, (-0.5 - h) * 1.2));
  const camino = Math.exp(-Math.pow(x - 2, 2) / (2 * 4 * 4)) * (z < -6 ? 1 : 0);
  c.lerp(TIERRA, Math.min(0.55, camino * 0.6));
  c.multiplyScalar(0.84 + n * 0.3);
}


// Color del terreno del campamento del valle (capitulos 5 y 6).
// Pradera junto al rio y tierra seca mas alla.
function colorCampamento(x, z, h, c) {
  const n = ruidoFbm(x * 0.14, z * 0.14, 41, 3);
  const zRio = 3.2 * Math.sin(x * 0.055);
  const d = Math.abs(z - zRio);
  c.copy(ARENA).lerp(VERDE, Math.min(1, Math.max(0, 1 - (d - 4) / 12)));
  if (d > 22) c.lerp(VERDE_OSCURO, Math.min(1, (d - 22) / 20));
  if (h < -0.5) c.lerp(MAR_ARENA, Math.min(1, (-0.5 - h) * 1.2));
  // Sendillo de tierra que baja al altar.
  const camino = Math.exp(-Math.pow(x - 3, 2) / (2 * 4 * 4)) * (z < -8 ? 1 : 0);
  c.lerp(TIERRA, Math.min(0.55, camino * 0.6));
  // El huerto deja una huella mas verde y ordenada.
  const huerto = Math.exp(-((x - 23) * (x - 23)) / (2 * 7 * 7) + ((z + 15) * (z + 15)) / (2 * 6 * 6));
  c.lerp(VERDE, Math.min(0.7, huerto * 0.8));
  c.multiplyScalar(0.84 + n * 0.3);
}

// Color del desierto del sur (capitulo 7). Arena mas clara y un camino
// de tierra batida bien marcado entre las dunas.
function colorDesiertoSur(x, z, h, c) {
  const n = ruidoFbm(x * 0.1, z * 0.1, 131, 3);
  c.copy(ARENA).lerp(ARENA_OSCURA, Math.min(1, Math.max(0, (x + 7) / 44)));
  const camino = Math.exp(-(x * x) / (2 * 3.4 * 3.4));
  c.lerp(CAMINO, Math.min(1, camino * 0.95));
  if (h < -0.28) c.lerp(MAR_ARENA, Math.min(1, (-0.28 - h) * 1.6));
  // El surco de la Liahona: una linea mas oscura que sigue el camino.
  const surco = Math.exp(-Math.pow(x - 1.5, 2) / (2 * 2.6 * 2.6));
  c.lerp(ARENA_OSCURA, Math.min(0.5, surco * 0.45));
  c.multiplyScalar(0.86 + n * 0.28);
}

// Color del valle de la vision (capitulo 8). Verde intenso junto al rio,
// mas seco y apagado hacia el vapor de tinieblas del oeste.
function colorVision(x, z, h, c) {
  const n = ruidoFbm(x * 0.12, z * 0.12, 181, 3);
  const zRio = 3.6 * Math.sin(x * 0.052);
  const d = Math.abs(z - zRio);
  c.copy(VERDE).lerp(VERDE_OSCURO, Math.min(1, Math.max(0, (d - 5) / 18)));
  if (d > 24) c.lerp(TIERRA, Math.min(0.8, (d - 24) / 22));
  if (h < -0.6) c.lerp(MAR_ARENA, Math.min(1, (-0.6 - h) * 1.2));
  // El sendero que conduce al arbol.
  const camino = Math.exp(-(x * x) / (2 * 3.4 * 3.4)) * Math.exp(-Math.pow(z + 20, 2) / (2 * 9 * 9));
  c.lerp(CAMINO, Math.min(0.6, camino * 0.75));
  // Hacia el oeste, el terreno se ensombrece con el vapor.
  c.lerp(new THREE.Color(0x2a2430), Math.min(0.65, Math.max(0, (-x - 8) / 14)));
  c.multiplyScalar(0.9 + n * 0.24);
}

function agregar(ctx, objeto) {
  ctx.grupo.add(objeto);
  const o = objeto.userData.obstaculos;
  if (o && o.length) ctx.obstaculos.push(...o);
  if (objeto.userData.actualizar) ctx.animados.push(objeto.userData.actualizar);
  return objeto;
}

function construirCiudad(ctx, datos, opciones) {
  const altura = datos.altura;
  ctx.grupo.add(
    crearTerreno({ ancho: 280, fondo: 280, altura, color: colorCiudad, segmentos: 112 })
  );

  // Muralla con puerta al sur.
  agregar(ctx, crearMuro({ x1: -64, z1: -12, x2: -5.5, z2: -12 }));
  agregar(ctx, crearMuro({ x1: 5.5, z1: -12, x2: 64, z2: -12 }));
  agregar(ctx, crearMuro({ x1: -64, z1: -66, x2: 64, z2: -66 }));
  agregar(ctx, crearMuro({ x1: -64, z1: -66, x2: -64, z2: -12 }));
  agregar(ctx, crearMuro({ x1: 64, z1: -66, x2: 64, z2: -12 }));

  const matTorre = new THREE.MeshStandardMaterial({ color: 0xc4aa80, roughness: 0.95 });
  for (const x of [-7.2, 7.2]) {
    const torre = new THREE.Mesh(new THREE.BoxGeometry(3.6, 9.4, 4.2), matTorre);
    torre.position.set(x, 4.7, -12);
    torre.castShadow = true;
    torre.receiveShadow = true;
    ctx.grupo.add(torre);
    ctx.obstaculos.push({ tipo: "caja", minX: x - 1.8, maxX: x + 1.8, minZ: -14.1, maxZ: -9.9 });
  }

  for (const casa of CASAS) agregar(ctx, crearCasa(casa));

  // Plaza y pozo.
  agregar(ctx, crearPozo({ x: 0, z: -38 }));

  // Casa de Labán y su patio.
  agregar(ctx, crearCasa({ x: 30, z: -50, ancho: 14, fondo: 10, alto: 5.4, color: 0xd8c39c, puerta: "sur", semilla: 77 }));
  const bajo = { alto: 2.4, grosor: 0.7, color: 0xcbb28a };
  agregar(ctx, crearMuro({ x1: 21, z1: -45, x2: 21, z2: -37, ...bajo }));
  agregar(ctx, crearMuro({ x1: 39, z1: -45, x2: 39, z2: -37, ...bajo }));
  agregar(ctx, crearMuro({ x1: 21, z1: -37, x2: 27, z2: -37, ...bajo }));
  agregar(ctx, crearMuro({ x1: 33, z1: -37, x2: 39, z2: -37, ...bajo }));
  const cofre = crearPlanchas({ x: 35, z: -44.6, y: 0.02 });
  ctx.grupo.add(cofre);

  // Roca donde ora Lehi.
  agregar(ctx, crearRoca({ x: 9, z: 20, escala: 2.6, alto: 0.36, semilla: 4, color: 0x9c8c78 }));

  // Oquedad de la roca, fuera de la ciudad.
  const oquedad = crearOquedad({ x: -30, z: 44, rot: Math.PI });
  ctx.grupo.add(oquedad);
  ctx.obstaculos.push(...oquedad.userData.obstaculos);

  for (const [x, z, alto] of PALMERAS_CIUDAD) {
    const p = crearPalmera({ x, z, alto, semilla: Math.round(x * 3 + z) });
    p.position.y = altura(x, z);
    agregar(ctx, p);
  }
  for (const [x, z, escala] of ROCAS_CIUDAD) {
    const r = crearRoca({ x, z, escala, semilla: Math.round(x + z * 2), y: altura(x, z) });
    agregar(ctx, r);
  }

  // Piedras de oración.
  for (const o of datos.oraciones || []) {
    const piedra = crearRoca({ x: o.x, z: o.z, escala: 0.7, alto: 0.6, semilla: 9, y: altura(o.x, o.z) });
    const halo = crearBrillo(0xffe9a8, 2.2, 0.5);
    halo.position.set(o.x, altura(o.x, o.z) + 0.9, o.z);
    ctx.grupo.add(piedra, halo);
    ctx.obstaculos.push({ tipo: "circulo", x: o.x, z: o.z, r: 0.6 });
  }

  if (opciones.noche) {
    const antorchas = [
      [-5.2, -9.2], [5.2, -9.2], [-4, -30], [4, -30], [-9, -38], [9, -38],
      [27, -44.2], [33, -44.2], [22, -36.2], [38, -36.2], [-3, -46], [3, -46]
    ];
    for (const [x, z] of antorchas) {
      const a = crearAntorcha({ x, z, y: altura(x, z) });
      agregar(ctx, a);
    }
  }

  // Especiales de la escena.
  const pilar = crearPilarFuego({ x: 9, z: 20, y: altura(9, 20) });
  ctx.grupo.add(pilar);
  ctx.animados.push(pilar.userData.actualizar);
  ctx.especiales.pilar = pilar;
}

function construirDesierto(ctx, datos) {
  const altura = datos.altura;
  ctx.grupo.add(
    crearTerreno({ ancho: 220, fondo: 300, altura, color: colorDesierto, segmentos: 112 })
  );
  const mar = crearAgua({ ancho: 240, fondo: 340, x: -132, z: 0, y: -0.62, color: 0x1f6f8f, segmentos: 32 });
  ctx.grupo.add(mar);
  ctx.animados.push(mar.userData.actualizar);

  // Rocas y palmeras dispersas, lejos del camino.
  for (let i = 0; i < 34; i++) {
    const x = -16 + hash(i, 1, 3) * 40;
    const z = -100 + hash(i, 2, 3) * 200;
    if (Math.abs(x) < 7) continue;
    if (i % 5 === 0) {
      const p = crearPalmera({ x, z, alto: 4.5 + hash(i, 3, 3) * 2, semilla: i });
      p.position.y = altura(x, z);
      agregar(ctx, p);
    } else {
      const r = crearRoca({ x, z, escala: 0.6 + hash(i, 4, 3) * 1.8, semilla: i, y: altura(x, z) });
      agregar(ctx, r);
    }
  }
  // El valle al fondo: peñascos al sur.
  for (let i = 0; i < 9; i++) {
    const x = -30 + i * 8 + hash(i, 5, 7) * 4;
    const z = 106 + hash(i, 6, 7) * 12;
    const r = crearRoca({ x, z, escala: 5 + hash(i, 7, 7) * 4, alto: 1.1, semilla: i + 40, y: altura(x, z) - 1 });
    ctx.grupo.add(r);
  }

  for (const o of datos.oraciones || []) {
    const piedra = crearRoca({ x: o.x, z: o.z, escala: 0.8, alto: 0.6, semilla: 9, y: altura(o.x, o.z) });
    const halo = crearBrillo(0xffe9a8, 2.4, 0.5);
    halo.position.set(o.x, altura(o.x, o.z) + 0.9, o.z);
    ctx.grupo.add(piedra, halo);
    ctx.obstaculos.push({ tipo: "circulo", x: o.x, z: o.z, r: 0.65 });
  }
}

function construirValle(ctx, datos) {
  const altura = datos.altura;
  ctx.grupo.add(
    crearTerreno({ ancho: 180, fondo: 180, altura, color: colorValle, segmentos: 112 })
  );
  const rio = crearAgua({ ancho: 104, fondo: 20, x: 0, z: 0, y: -0.55, color: 0x2f86a8, segmentos: 44 });
  const mar = crearAgua({ ancho: 180, fondo: 320, x: -138, z: 0, y: -0.55, color: 0x1f6f8f, segmentos: 30 });
  ctx.grupo.add(rio, mar);
  ctx.animados.push(rio.userData.actualizar, mar.userData.actualizar);

  const tiendas = [
    { x: 14, z: -17, ancho: 9, fondo: 6, alto: 3.3, rot: 0.15, color: 0x3a2e25 },
    { x: 23, z: -12.5, ancho: 7, fondo: 5, alto: 2.9, rot: -0.3, color: 0x453629 },
    { x: -4, z: -19.5, ancho: 7, fondo: 5, alto: 2.9, rot: 0.4, color: 0x33271f },
    { x: -13, z: -16, ancho: 6, fondo: 5, alto: 2.8, rot: -0.2, color: 0x40322a },
    { x: 4, z: -24.5, ancho: 6, fondo: 5, alto: 2.8, rot: 0.1, color: 0x3a2e25 }
  ];
  for (const t of tiendas) {
    const tienda = crearTienda(t);
    tienda.position.y = altura(t.x, t.z);
    agregar(ctx, tienda);
  }
  const altar = crearAltar({ x: 4, z: -9 });
  altar.position.y = altura(4, -9);
  agregar(ctx, altar);

  const palmeras = [
    [-20, -6], [-14, -4], [10, -5], [18, -4], [26, -6], [-28, -5], [0, -6.5], [34, -4],
    [-10, 5], [6, 5.5], [22, 5], [-24, 4.5], [30, 5.5], [-34, -7]
  ];
  palmeras.forEach(([x, z], i) => {
    const p = crearPalmera({ x, z, alto: 5 + (i % 3), semilla: i + 5 });
    p.position.y = altura(x, z);
    agregar(ctx, p);
  });
  const rocas = [
    [-30, -20, 2.2], [30, -22, 2.6], [-36, 12, 2.8], [36, 14, 3.0], [18, -30, 1.8], [-20, -32, 2.0],
    [40, -8, 2.4], [-40, 2, 2.2], [8, 18, 2.4], [-12, 20, 2.0]
  ];
  rocas.forEach(([x, z, escala], i) => {
    const r = crearRoca({ x, z, escala, semilla: i + 20, y: altura(x, z) });
    agregar(ctx, r);
  });

  for (const o of datos.oraciones || []) {
    const piedra = crearRoca({ x: o.x, z: o.z, escala: 0.8, alto: 0.6, semilla: 9, y: altura(o.x, o.z) });
    const halo = crearBrillo(0xffe9a8, 2.4, 0.5);
    halo.position.set(o.x, altura(o.x, o.z) + 0.9, o.z);
    ctx.grupo.add(piedra, halo);
    ctx.obstaculos.push({ tipo: "circulo", x: o.x, z: o.z, r: 0.65 });
  }
}

function colorArbol(x, z, h, c) {
  const n = ruidoFbm(x * 0.13, z * 0.13, 81, 3);
  const zRio = 3.4 * Math.sin(x * 0.055);
  const d = Math.abs(z - zRio);
  // Pradera herbosa junto al río, tierra seca más lejos.
  c.copy(VERDE).lerp(VERDE_OSCURO, Math.min(1, Math.max(0, (d - 5) / 18)));
  if (d > 24) c.lerp(TIERRA, Math.min(0.8, (d - 24) / 22));
  if (h < -0.6) c.lerp(MAR_ARENA, Math.min(1, (-0.6 - h) * 1.2));
  const camino = Math.exp(-(x * x) / (2 * 3.4 * 3.4)) * Math.exp(-Math.pow(z + 18, 2) / (2 * 9 * 9));
  c.lerp(CAMINO, Math.min(0.6, camino * 0.75));
  c.multiplyScalar(0.9 + n * 0.24);
}

function construirLiahona(ctx, datos) {
  const altura = datos.altura;
  ctx.grupo.add(
    crearTerreno({ ancho: 240, fondo: 320, altura, color: colorDesierto, segmentos: 112 })
  );
  const mar = crearAgua({ ancho: 260, fondo: 360, x: -142, z: 0, y: -0.62, color: 0x1f6f8f, segmentos: 32 });
  ctx.grupo.add(mar);
  ctx.animados.push(mar.userData.actualizar);

  // Dunas rocosas a los lados del camino.
  for (let i = 0; i < 40; i++) {
    const x = -22 + hash(i, 1, 13) * 48;
    const z = -96 + hash(i, 2, 13) * 190;
    if (Math.abs(x) < 9) continue;
    if (i % 4 === 0) {
      const p = crearPalmera({ x, z, alto: 4.4 + hash(i, 3, 13) * 2, semilla: i + 60 });
      p.position.y = altura(x, z);
      agregar(ctx, p);
    } else {
      const r = crearRoca({ x, z, escala: 0.6 + hash(i, 4, 13) * 2, semilla: i + 60, y: altura(x, z) });
      agregar(ctx, r);
    }
  }

  // Tienda del campamento de Ismael.
  const tienda = crearTienda({ x: 0, z: -74, ancho: 8, fondo: 6, alto: 3.2, rot: 0.2, color: 0x3f3128 });
  tienda.position.y = altura(0, -74);
  agregar(ctx, tienda);

  // La Liahona la crea el motor cuando el paso del guion la invoca.

  for (const o of datos.oraciones || []) {
    const piedra = crearRoca({ x: o.x, z: o.z, escala: 0.8, alto: 0.6, semilla: 9, y: altura(o.x, o.z) });
    const halo = crearBrillo(0xffe9a8, 2.4, 0.5);
    halo.position.set(o.x, altura(o.x, o.z) + 0.9, o.z);
    ctx.grupo.add(piedra, halo);
    ctx.obstaculos.push({ tipo: "circulo", x: o.x, z: o.z, r: 0.65 });
  }
}

function construirArbol(ctx, datos) {
  const altura = datos.altura;
  ctx.grupo.add(
    crearTerreno({ ancho: 200, fondo: 200, altura, color: colorArbol, segmentos: 112 })
  );
  const rio = crearAgua({ ancho: 116, fondo: 22, x: 0, z: 0, y: -0.55, color: 0x2f86a8, segmentos: 44 });
  ctx.grupo.add(rio);
  ctx.animados.push(rio.userData.actualizar);

  // El árbol de la vida, en el centro del valle.
  const arbol = crearArbolVida({ x: 0, z: -12, y: altura(0, -12) });
  ctx.grupo.add(arbol);
  ctx.animados.push(arbol.userData.actualizar);
  ctx.obstaculos.push(...arbol.userData.obstaculos);
  ctx.especiales.arbol = arbol;

  // Barra de hierro a lo largo de la orilla.
  const barra = new THREE.Mesh(
    new THREE.BoxGeometry(46, 0.22, 0.34),
    new THREE.MeshStandardMaterial({ color: 0x6e6e78, roughness: 0.42, metalness: 0.75 })
  );
  barra.position.set(-4, altura(-4, -6) + 0.4, -6.6);
  barra.rotation.y = 0.08;
  barra.castShadow = true;
  ctx.grupo.add(barra);

  // Tienda del campamento familiar.
  const tienda = crearTienda({ x: 10, z: -26, ancho: 9, fondo: 6, alto: 3.4, rot: 0.15, color: 0x3a2e25 });
  tienda.position.y = altura(10, -26);
  agregar(ctx, tienda);

  const palmeras = [
    [-18, -10], [-13, -3], [14, -4], [22, -8], [28, -14], [-26, -16], [4, -8], [34, -6],
    [-8, 6], [12, 5], [24, 4], [-20, 5], [30, 6], [-30, -6], [18, 10]
  ];
  palmeras.forEach(([x, z], i) => {
    const p = crearPalmera({ x, z, alto: 5 + (i % 3), semilla: i + 90 });
    p.position.y = altura(x, z);
    agregar(ctx, p);
  });
  const rocas = [
    [-32, -22, 2.4], [32, -24, 2.8], [-38, 14, 3.0], [38, 16, 3.2], [16, -32, 1.8], [-18, -34, 2.0],
    [42, -8, 2.4], [-42, 2, 2.2], [8, 20, 2.4], [-12, 22, 2.0], [44, 24, 3.0], [-44, -8, 2.6]
  ];
  rocas.forEach(([x, z, escala], i) => {
    const r = crearRoca({ x, z, escala, semilla: i + 70, y: altura(x, z) });
    agregar(ctx, r);
  });

  for (const o of datos.oraciones || []) {
    const piedra = crearRoca({ x: o.x, z: o.z, escala: 0.8, alto: 0.6, semilla: 9, y: altura(o.x, o.z) });
    const halo = crearBrillo(0xffe9a8, 2.4, 0.5);
    halo.position.set(o.x, altura(o.x, o.z) + 0.9, o.z);
    ctx.grupo.add(piedra, halo);
    ctx.obstaculos.push({ tipo: "circulo", x: o.x, z: o.z, r: 0.65 });
  }
}


// El campamento del valle de Lemuel (capitulos 5 y 6).
// Un valle amplio con el altar de piedras, el campamento de tiendas y un
// huerto de arboles de fruta que la familia cultiva junto al rio.
function construirCampamento(ctx, datos) {
  const altura = datos.altura;
  ctx.grupo.add(
    crearTerreno({ ancho: 200, fondo: 200, altura, color: colorCampamento, segmentos: 120 })
  );
  const rio = crearAgua({ ancho: 112, fondo: 22, x: 0, z: 0, y: -0.6, color: 0x2f86a8, segmentos: 46 });
  const mar = crearAgua({ ancho: 190, fondo: 330, x: -142, z: 0, y: -0.6, color: 0x1f6f8f, segmentos: 30 });
  ctx.grupo.add(rio, mar);
  ctx.animados.push(rio.userData.actualizar, mar.userData.actualizar);

  // El campamento de tiendas, al este del altar.
  const tiendas = [
    { x: 14, z: -20, ancho: 9, fondo: 6, alto: 3.4, rot: 0.15, color: 0x3a2e25 },
    { x: 23, z: -15.5, ancho: 7, fondo: 5, alto: 3.0, rot: -0.3, color: 0x453629 },
    { x: -4, z: -21.5, ancho: 7, fondo: 5, alto: 3.0, rot: 0.4, color: 0x33271f },
    { x: -13, z: -18, ancho: 6, fondo: 5, alto: 2.9, rot: -0.2, color: 0x40322a },
    { x: 5, z: -27.5, ancho: 6, fondo: 5, alto: 2.9, rot: 0.1, color: 0x3a2e25 }
  ];
  for (const t of tiendas) {
    const tienda = crearTienda(t);
    tienda.position.y = altura(t.x, t.z);
    agregar(ctx, tienda);
  }

  // El altar de piedras donde se leeran las planchas de bronce.
  const altar = crearAltar({ x: 3, z: -10 });
  altar.position.y = altura(3, -10);
  agregar(ctx, altar);

  // Un maderamen al lado del altar: el atril de las planchas.
  const atril = new THREE.Group();
  const matMadera = new THREE.MeshStandardMaterial({ color: 0x6d4a2c, roughness: 0.88 });
  const tabla = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.14, 1.6), matMadera);
  tabla.position.y = 1.15;
  tabla.rotation.x = -0.45;
  tabla.castShadow = true;
  atril.add(tabla);
  for (const dx of [-0.9, 0.9]) {
    const pata = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.2, 0.16), matMadera);
    pata.position.set(dx, 0.6, 0);
    pata.castShadow = true;
    atril.add(pata);
  }
  // Las planchas de bronce, extendidas sobre la tabla.
  const planchas = new THREE.Mesh(
    new THREE.BoxGeometry(1.9, 0.08, 1.2),
    new THREE.MeshStandardMaterial({ color: 0xb08d4a, roughness: 0.38, metalness: 0.72 })
  );
  planchas.position.set(0, 1.32, 0.06);
  planchas.rotation.x = -0.45;
  planchas.castShadow = true;
  atril.add(planchas);
  atril.position.set(3, altura(3, -10), -10);
  ctx.grupo.add(atril);
  ctx.obstaculos.push({ tipo: "circulo", x: 3, z: -10, r: 1.2 });

  // Huerto de arboles de fruta: los arboles de toda especie.
  const huerto = [
    [22, -14], [25.5, -17.5], [19.5, -17], [27, -11.5], [21, -9.5],
    [29, -19], [17.5, -11.5], [24, -21], [30, -14.5], [18, -20.5]
  ];
  huerto.forEach(([x, z], i) => {
    const arbol = crearArbolFruta({ x, z, y: altura(x, z), semilla: i + 130 });
    agregar(ctx, arbol);
  });

  const palmeras = [
    [-20, -6], [-14, -4], [10, -5], [18, -4], [26, -6], [-28, -5], [0, -6.5], [34, -4],
    [-10, 5], [6, 5.5], [22, 5], [-24, 4.5], [30, 5.5], [-34, -7], [-16, 8], [14, 8]
  ];
  palmeras.forEach(([x, z], i) => {
    const p = crearPalmera({ x, z, alto: 5 + (i % 3), semilla: i + 140 });
    p.position.y = altura(x, z);
    agregar(ctx, p);
  });
  const rocas = [
    [-30, -20, 2.2], [30, -24, 2.6], [-36, 12, 2.8], [36, 14, 3.0], [18, -32, 1.8], [-20, -34, 2.0],
    [40, -8, 2.4], [-40, 2, 2.2], [8, 18, 2.4], [-12, 20, 2.0], [-32, 26, 2.6], [32, 28, 2.4]
  ];
  rocas.forEach(([x, z, escala], i) => {
    const r = crearRoca({ x, z, escala, semilla: i + 150, y: altura(x, z) });
    agregar(ctx, r);
  });

  // Un manantial que brota de la roca, al oeste del campamento.
  const aguaFuente = new THREE.Mesh(
    new THREE.CircleGeometry(2.2, 20),
    new THREE.MeshStandardMaterial({ color: 0x7fd0e0, roughness: 0.14, metalness: 0.3, transparent: true, opacity: 0.85 })
  );
  aguaFuente.rotation.x = -Math.PI / 2;
  aguaFuente.position.set(-18, altura(-18, -18) + 0.08, -18);
  ctx.grupo.add(aguaFuente);
  ctx.animados.push(aguaFuente.userData.actualizar || (() => {}));
  const fuenteRoca = crearRoca({ x: -19.6, z: -18, escala: 1.5, alto: 1.1, semilla: 33, y: altura(-19.6, -18) });
  agregar(ctx, fuenteRoca);

  for (const o of datos.oraciones || []) {
    const piedra = crearRoca({ x: o.x, z: o.z, escala: 0.8, alto: 0.6, semilla: 9, y: altura(o.x, o.z) });
    const halo = crearBrillo(0xffe9a8, 2.4, 0.5);
    halo.position.set(o.x, altura(o.x, o.z) + 0.9, o.z);
    ctx.grupo.add(piedra, halo);
    ctx.obstaculos.push({ tipo: "circulo", x: o.x, z: o.z, r: 0.65 });
  }
}

// El desierto del sur (capitulo 7). Dunas anchas y un camino marcado
// desde el campamento de Ismael hasta el punto donde la Liahona aparece.
function construirDesiertoSur(ctx, datos) {
  const altura = datos.altura;
  ctx.grupo.add(
    crearTerreno({ ancho: 250, fondo: 330, altura, color: colorDesiertoSur, segmentos: 118 })
  );
  const mar = crearAgua({ ancho: 270, fondo: 370, x: -148, z: 0, y: -0.64, color: 0x1f6f8f, segmentos: 32 });
  ctx.grupo.add(mar);
  ctx.animados.push(mar.userData.actualizar);

  // Dunas rocosas a los lados del camino.
  for (let i = 0; i < 46; i++) {
    const x = -24 + hash(i, 1, 17) * 52;
    const z = -100 + hash(i, 2, 17) * 200;
    if (Math.abs(x) < 10) continue;
    if (i % 4 === 0) {
      const p = crearPalmera({ x, z, alto: 4.4 + hash(i, 3, 17) * 2, semilla: i + 160 });
      p.position.y = altura(x, z);
      agregar(ctx, p);
    } else {
      const r = crearRoca({ x, z, escala: 0.6 + hash(i, 4, 17) * 2.2, semilla: i + 160, y: altura(x, z) });
      agregar(ctx, r);
    }
  }

  // Las colinas del sur, al fondo del viaje.
  for (let i = 0; i < 11; i++) {
    const x = -34 + i * 7 + hash(i, 5, 19) * 4;
    const z = 100 + hash(i, 6, 19) * 16;
    const r = crearRoca({ x, z, escala: 5.5 + hash(i, 7, 19) * 4, alto: 1.15, semilla: i + 180, y: altura(x, z) - 1 });
    ctx.grupo.add(r);
  }

  // Tienda del campamento de Ismael.
  const tienda = crearTienda({ x: 0, z: -74, ancho: 8, fondo: 6, alto: 3.2, rot: 0.2, color: 0x3f3128 });
  tienda.position.y = altura(0, -74);
  agregar(ctx, tienda);

  // Un segundo campamento, mas pequeno, donde se detienen las familias.
  const tienda2 = crearTienda({ x: 9, z: -80, ancho: 7, fondo: 5, alto: 2.9, rot: -0.35, color: 0x453629 });
  tienda2.position.y = altura(9, -80);
  agregar(ctx, tienda2);
  const tienda3 = crearTienda({ x: -8, z: -80, ancho: 7, fondo: 5, alto: 2.9, rot: 0.4, color: 0x40322a });
  tienda3.position.y = altura(-8, -80);
  agregar(ctx, tienda3);

  // La Liahona la crea el motor cuando el paso del guion la invoca.

  for (const o of datos.oraciones || []) {
    const piedra = crearRoca({ x: o.x, z: o.z, escala: 0.8, alto: 0.6, semilla: 9, y: altura(o.x, o.z) });
    const halo = crearBrillo(0xffe9a8, 2.4, 0.5);
    halo.position.set(o.x, altura(o.x, o.z) + 0.9, o.z);
    ctx.grupo.add(piedra, halo);
    ctx.obstaculos.push({ tipo: "circulo", x: o.x, z: o.z, r: 0.65 });
  }
}

// El valle de la vision (capitulo 8). El arbol de la vida se alza en la
// loma central; al oeste, el vapor de tinieblas con la barra de hierro.
function construirVision(ctx, datos) {
  const altura = datos.altura;
  ctx.grupo.add(
    crearTerreno({ ancho: 210, fondo: 210, altura, color: colorVision, segmentos: 120 })
  );
  const rio = crearAgua({ ancho: 120, fondo: 24, x: 0, z: 0, y: -0.6, color: 0x2f86a8, segmentos: 46 });
  ctx.grupo.add(rio);
  ctx.animados.push(rio.userData.actualizar);

  // El arbol de la vida, en el centro de la loma.
  const arbol = crearArbolVida({ x: 0, z: -13, y: altura(0, -13) });
  ctx.grupo.add(arbol);
  ctx.animados.push(arbol.userData.actualizar);
  ctx.obstaculos.push(...arbol.userData.obstaculos);
  ctx.especiales.arbol = arbol;

  // La barra de hierro, a lo largo de la orilla del oeste.
  const barra = new THREE.Mesh(
    new THREE.BoxGeometry(50, 0.24, 0.36),
    new THREE.MeshStandardMaterial({ color: 0x6e6e78, roughness: 0.4, metalness: 0.78 })
  );
  barra.position.set(-5, altura(-5, -7) + 0.42, -7);
  barra.rotation.y = 0.1;
  barra.castShadow = true;
  ctx.grupo.add(barra);

  // El vapor de tinieblas, al oeste: una masa de niebla oscura que se mueve.
  const vapor = new THREE.Group();
  const matVapor = new THREE.MeshBasicMaterial({
    color: 0x1b1620,
    transparent: true,
    opacity: 0.82,
    depthWrite: false
  });
  const bolas = [];
  for (let i = 0; i < 22; i++) {
    const r = 1.6 + hash(i, 3, 23) * 2.6;
    const b = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), matVapor);
    b.position.set(
      -14 + (hash(i, 4, 23) - 0.5) * 9,
      0.6 + hash(i, 5, 23) * 2.6,
      -2 + (hash(i, 6, 23) - 0.5) * 11
    );
    vapor.add(b);
    bolas.push(b);
  }
  vapor.position.y = altura(-14, -2);
  ctx.grupo.add(vapor);
  ctx.animados.push((t) => {
    for (let i = 0; i < bolas.length; i++) {
      bolas[i].position.y = 0.6 + hash(i, 5, 23) * 2.6 + Math.sin(t * 0.5 + i) * 0.5;
      bolas[i].position.x = -14 + (hash(i, 4, 23) - 0.5) * 9 + Math.sin(t * 0.32 + i * 1.7) * 0.8;
    }
  });

  // Tienda del campamento familiar, al norte.
  const tienda = crearTienda({ x: 12, z: -28, ancho: 9, fondo: 6, alto: 3.4, rot: 0.15, color: 0x3a2e25 });
  tienda.position.y = altura(12, -28);
  agregar(ctx, tienda);

  const palmeras = [
    [-18, -10], [-13, -3], [15, -4], [23, -8], [28, -14], [-26, -16], [4, -8], [34, -6],
    [-8, 6], [12, 5], [24, 4], [-20, 5], [30, 6], [-30, -6], [18, 10], [-16, 12]
  ];
  palmeras.forEach(([x, z], i) => {
    const p = crearPalmera({ x, z, alto: 5 + (i % 3), semilla: i + 190 });
    p.position.y = altura(x, z);
    agregar(ctx, p);
  });
  const rocas = [
    [-32, -22, 2.4], [32, -24, 2.8], [-38, 14, 3.0], [38, 16, 3.2], [16, -34, 1.8], [-18, -36, 2.0],
    [42, -8, 2.4], [-42, 2, 2.2], [8, 20, 2.4], [-12, 22, 2.0], [44, 24, 3.0], [-44, -8, 2.6]
  ];
  rocas.forEach(([x, z, escala], i) => {
    const r = crearRoca({ x, z, escala, semilla: i + 170, y: altura(x, z) });
    agregar(ctx, r);
  });

  for (const o of datos.oraciones || []) {
    const piedra = crearRoca({ x: o.x, z: o.z, escala: 0.8, alto: 0.6, semilla: 9, y: altura(o.x, o.z) });
    const halo = crearBrillo(0xffe9a8, 2.4, 0.5);
    halo.position.set(o.x, altura(o.x, o.z) + 0.9, o.z);
    ctx.grupo.add(piedra, halo);
    ctx.obstaculos.push({ tipo: "circulo", x: o.x, z: o.z, r: 0.65 });
  }
}

export function construirEscena(clave, opciones = {}) {
  const datos = ESCENAS[clave];
  if (!datos) throw new Error("Escena desconocida: " + clave);
  const ctx = { grupo: new THREE.Group(), obstaculos: [], animados: [], especiales: {} };
  if (datos.base === "ciudad") construirCiudad(ctx, datos, { noche: !!opciones.noche });
  else if (datos.base === "desierto") construirDesierto(ctx, datos);
  else if (datos.base === "valle") construirValle(ctx, datos);
  else if (datos.base === "liahona") construirLiahona(ctx, datos);
  else if (datos.base === "arbol") construirArbol(ctx, datos);
  else if (datos.base === "campamento") construirCampamento(ctx, datos);
  else if (datos.base === "desiertoSur") construirDesiertoSur(ctx, datos);
  else if (datos.base === "vision") construirVision(ctx, datos);
  return {
    clave,
    datos,
    grupo: ctx.grupo,
    obstaculos: ctx.obstaculos,
    animados: ctx.animados,
    especiales: ctx.especiales,
    altura: datos.altura
  };
}

export function liberarEscena(mundo) {
  if (!mundo) return;
  mundo.grupo.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    if (o.material) {
      const materiales = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of materiales) {
        if (m.map && m.map !== undefined && m.userData && m.userData.compartida) continue;
        m.dispose();
      }
    }
  });
}
