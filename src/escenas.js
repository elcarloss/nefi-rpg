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
  crearManantial,
  crearAntorcha,
  crearAltar,
  crearPozo,
  crearPilarFuego,
  crearPlanchas,
  crearOquedad,
  crearBrillo,
  crearArbolVida,
  crearBarraHierro,
  crearArbolFruta,
  crearPuesto,
  crearCesto,
  crearJarra,
  crearBanco,
  crearAlfombra,
  crearHierba,
  crearArbusto,
  crearFarol,
  crearLetrero,
  crearFardo,
  crearEscalera,
  crearCamello,
  crearBarco,
  crearEdificio,
  crearCielos,
  crearTormenta,
  ruidoFbm,
  hash
} from "./motor/mundo.js";
import { ESCENAS } from "./datos/mapa.js";

const C = (hex) => new THREE.Color(hex);
// La paleta del terreno. Los colores son mas claros de lo que parece
// a primera vista: el terreno recive la luz del sol y de la bóveda, y con
// tonos apagados el paisaje se leia casi negro al atardecer.
const ARENA = C(0xe4c89b);
const ARENA_OSCURA = C(0xd0ab78);
const CAMINO = C(0xecd9b4);
const PIEDRA = C(0xd6c2a0);
const PLAZA = C(0xe4cfa8);
const VERDE = C(0x94ae68);
const VERDE_OSCURO = C(0x6f8c52);
const TIERRA = C(0xa8835c);
const MAR_ARENA = C(0xc4a67c);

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

// Los puestos del mercado, alrededor de la plaza de la ciudad.
const PUESTOS_CIUDAD = [
  [-9.5, -34.5, 0.2, 0xb8563f], [9.5, -34.5, -0.2, 0x8a6a3c],
  [-9.5, -43.5, 0.1, 0x5f7a4a], [9.5, -43.5, -0.1, 0xa8583a],
  [-3.4, -37.5, Math.PI / 2, 0x9c6a3c], [3.4, -37.5, -Math.PI / 2, 0x6a5a8c],
  [-14, -30, 0.9, 0x8a5a3c], [14, -30, -0.9, 0xa8583a]
];

// Cestos de mimbre junto a los puestos: [x, z, escala].
const CESTOS_CIUDAD = [
  [-8.2, -35.6, 1], [-11.2, -35.2, 0.85], [8.2, -35.6, 1], [11.2, -35.2, 0.9],
  [-8.4, -42.4, 0.95], [8.4, -42.4, 1], [-12.6, -31.2, 0.85], [12.6, -31.2, 0.9],
  [1.6, -43.5, 0.8], [-1.6, -43.5, 0.95]
];

// Jarras de barro: [x, z, escala].
const JARRAS_CIUDAD = [
  [-7.6, -36.4, 1], [7.6, -36.4, 0.9], [-7.4, -40.6, 0.85], [7.4, -40.6, 1],
  [-2.8, -34.8, 0.75], [2.8, -34.8, 0.8], [-11.4, -32.4, 0.9], [11.4, -32.4, 0.85]
];

// Bancos: [x, z, giro, largo].
const BANCOS_CIUDAD = [
  [-9.5, -37.5, 0.4, 1.8], [9.5, -37.5, -0.4, 1.8], [-11, -25, 1.57, 2],
  [11, -25, 1.57, 2], [-8, -47, 0.2, 1.6], [8, -47, -0.2, 1.6]
];

// Alfombras ante las puertas: [x, z, ancho, fondo, color, giro].
const ALFOMBRAS_CIUDAD = [
  [-13.6, -22, 1.8, 1.2, 0x8c3b32, 1.57], [-11.4, -21, 1.6, 1.1, 0x3b5a8c, 1.2],
  [-19.4, -22, 1.7, 1.2, 0x6a3b8c, 1.57], [17.4, -20, 1.6, 1.1, 0x8c6a3b, 1.4],
  [-3, -35, 1.5, 1, 0x3b6a4a, 0.3], [3, -35, 1.5, 1, 0x8c3b4a, -0.3]
];

// Escaleras ante las puertas: [x, z, ancho, fondo, giro].
const ESCALERAS_CIUDAD = [
  [-13.6, -25.6, 2, 1.6, 0], [-13.6, -17.4, 2, 1.6, Math.PI],
  [-10.4, -22, 1.6, 1.4, Math.PI / 2], [17.4, -23.6, 2, 1.6, 0],
  [29.4, -23.6, 2, 1.6, 0], [-25.4, -43.6, 1.8, 1.4, Math.PI / 2]
];

// Letreros de los oficios: [x, z, texto, giro].
const LETREROS_CIUDAD = [
  [-16, -33, "Panaderia", 0.6], [16, -33, "Tintoreria", -0.6],
  [-4, -44, "Plaza", 0], [5, -25, "Posada", Math.PI], [-30, -29, "Puerta sur", 0]
];

// Camellos con sus cargas, junto a la puerta sur: [x, z].
const CAMELLOS_CIUDAD = [
  [-8, -8], [9, -9.5], [-13, -6], [16.5, -4.5]
];

// Matas de hierba: [x, z, escala].
const VEGETACION_CIUDAD = [
  [-22, 8, 1], [18, 14, 1.1], [-34, 24, 0.9], [26, 26, 1],
  [-12, 36, 1.2], [34, 42, 0.85], [-42, 34, 1], [6, 30, 1.15],
  [-56, -8, 1], [56, -6, 0.95], [-24, -56, 1.1], [24, -58, 1],
  [-46, -52, 0.9], [44, -48, 1.05], [-2, 8, 0.85], [12, 2, 1.1]
];

// Faroles de las calles, de noche: [x, z].
const FAROLES_CIUDAD = [
  [-5.5, -14], [5.5, -14], [-5.5, -26], [5.5, -26], [-5.5, -36], [5.5, -36],
  [-10, -44], [10, -44], [-20, -30], [20, -30], [-24, -46], [24, -46],
  [-38, -30], [38, -30], [-34, -18], [34, -18], [-52, -20], [52, -20]
];

// Arbustos: [x, z, escala].
const ARBUSTOS_CIUDAD = [
  [-28, 16, 1.2], [30, 18, 1], [-40, 40, 1.3], [44, 34, 1.1],
  [-16, 44, 1], [20, 48, 1.15], [-52, 24, 0.95], [50, 44, 1.2],
  [-8, 14, 0.9], [10, 20, 1.05], [-34, -50, 1], [36, -54, 1.1]
];

// ---------- Decoracion de los escenarios antiguos ----------

// Tiendas del viaje por el desierto: [x, z, ancho, fondo, alto, giro].
const TIENDAS_DESIERTO = [
  [-9, -78, 7, 5, 2.9, 0.3], [9, -78, 7, 5, 2.9, -0.3], [-6, -86, 6, 5, 2.8, 0.4],
  [6, -86, 6, 5, 2.8, -0.4], [-14, -68, 6, 4.5, 2.7, 0.2], [14, -68, 6, 4.5, 2.7, -0.2]
];

// Camellos del viaje: [x, z].
const CAMELLOS_DESIERTO = [
  [-12, -72], [12, -72], [-16, -82], [16, -82], [-10, -92], [10, -92]
];

// Fardos de grano: [x, z, escala].
const FARDOS_DESIERTO = [
  [-11, -75, 1], [-7.5, -75.5, 0.9], [7.5, -75.5, 0.95], [11, -75, 0.85],
  [-4, -83, 0.9], [4, -83, 1], [-8, -89, 0.85], [8, -89, 0.95]
];

// Cestos: [x, z, escala].
const CESTOS_DESIERTO = [
  [-9.5, -73.5, 0.95], [-5, -73.5, 0.85], [6, -73.5, 0.9], [10, -73.5, 1],
  [-4.5, -85, 0.8], [4.5, -85, 0.95], [-9, -91, 0.9], [9, -91, 0.85]
];

// Vegetacion rala: [x, z, escala].
const VEGETACION_DESIERTO = [
  [-14, -60, 0.85], [15, -58, 0.9], [-16, -40, 0.8], [16, -42, 0.85],
  [-20, -100, 0.9], [19, -98, 0.85], [-13, -50, 0.8], [13, -48, 0.9]
];

// Arbustos: [x, z, escala].
const ARBUSTOS_DESIERTO = [
  [-18, -66, 0.9], [17, -64, 0.85], [-19, -46, 0.8], [18, -44, 0.9],
  [-22, -96, 0.85], [21, -94, 0.9]
];

// Tiendas del valle: [x, z, ancho, fondo, alto, giro].
const TIENDAS_VALLE = [
  [-6, -18, 7, 5, 3, 0.25], [14, -17, 7, 5, 3, -0.3], [-8, -26, 6.5, 5, 2.9, 0.4],
  [17, -26, 6.5, 5, 2.9, -0.4], [2, -30, 6, 4.5, 2.8, 0.15]
];

// Camellos del valle: [x, z].
const CAMELLOS_VALLE = [
  [-11, -22], [18, -21], [-15, -32], [20, -31], [-6, -36], [7, -36]
];

// Fardos: [x, z, escala].
const FARDOS_VALLE = [
  [-4.5, -15, 1], [-7.5, -14.5, 0.9], [12, -15, 0.95], [15.5, -14, 0.85],
  [-2, -28, 0.9], [2.5, -28, 1], [-10, -34, 0.85], [11, -34, 0.95]
];

// Cestos: [x, z, escala].
const CESTOS_VALLE = [
  [-3.5, -13, 0.95], [-8.5, -12.5, 0.85], [10.2, -13.6, 0.9], [16.9, -13.4, 1],
  [-1.5, -26.5, 0.8], [3.5, -26.5, 0.95], [-9, -33, 0.9], [12, -33, 0.85]
];

// Vegetacion del valle: [x, z, escala].
const VEGETACION_VALLE = [
  [-10, -14, 1], [-13, -16, 0.9], [-7, -20, 1.1], [-16, -10, 0.95],
  [20, -14, 1], [24, -18, 0.9], [28, -12, 1.05], [-26, -16, 0.95],
  [10, -36, 1.1], [-10, -38, 0.9], [22, 8, 1], [-22, 8, 0.85]
];

// Arbustos: [x, z, escala].
const ARBUSTOS_VALLE = [
  [-12, -24, 1.1], [26, -24, 1], [30, -16, 1.15], [-30, -18, 0.95],
  [-22, -12, 1.05], [16, 6, 1], [-16, 6, 1.15], [32, 10, 0.9]
];

// Cestos del campamento de Ismael: [x, z, escala].
const CESTOS_LIAHONA = [
  [-1.5, -71.5, 0.95], [1.5, -71.5, 0.85], [-3, -75, 0.9], [3, -75, 1],
  [8, -71.5, 0.8], [10.5, -75.5, 0.95], [-7, -70, 0.9], [7.5, -78, 0.85]
];

// Jarras: [x, z, escala].
const JARRAS_LIAHONA = [
  [-0.5, -72.5, 0.9], [2.5, -72.5, 0.8], [-2, -76, 0.85], [4, -76, 0.95],
  [9, -72.5, 0.8], [11.5, -74, 0.9], [-5.5, -74.5, 0.85], [8.5, -77, 0.95]
];

// Camellos: [x, z].
const CAMELLOS_LIAHONA = [
  [-8.5, -66], [8.5, -66], [-10.5, -80], [12.5, -80], [-6, -58], [6, -58]
];

// Vegetacion: [x, z, escala].
const VEGETACION_LIAHONA = [
  [-16, -64, 0.85], [15, -62, 0.9], [-18, -50, 0.8], [17, -48, 0.85],
  [-13, -86, 0.9], [13, -88, 0.85], [-11, -42, 0.8], [12, -40, 0.9]
];

// Arbustos: [x, z, escala].
const ARBUSTOS_LIAHONA = [
  [-19, -68, 0.9], [18, -66, 0.85], [-20, -54, 0.8], [19, -52, 0.9],
  [-16, -90, 0.85], [16, -92, 0.9]
];

// Cestos del arbol: [x, z, escala].
const CESTOS_ARBOL = [
  [7, -20, 0.95], [10.5, -19, 0.85], [12.5, -24, 0.9], [3, -25, 1],
  [-1, -28, 0.8], [1.5, -26, 0.95], [-3.5, -32, 0.9], [5, -32, 0.85]
];

// Jarras: [x, z, escala].
const JARRAS_ARBOL = [
  [6, -18.5, 0.9], [11.5, -20.5, 0.8], [11.5, -25.5, 0.85], [2, -26.5, 0.95],
  [-3, -29.2, 0.8], [0.5, -27.5, 0.9], [-4.5, -31, 0.85], [6.5, -31, 0.95]
];

// Fardos: [x, z, escala].
const FARDOS_ARBOL = [
  [8.5, -21, 1], [11, -22, 0.9], [13.5, -21.5, 0.85], [4.5, -24, 0.95],
  [-0.5, -27, 0.9], [2.5, -28, 1], [-3.5, -30, 0.85], [7.5, -30, 0.95]
];

// Camellos: [x, z].
const CAMELLOS_ARBOL = [
  [13, -18], [16, -26], [-6, -26], [-4, -34], [10, -36], [-8, -14]
];

// Vegetacion: [x, z, escala].
const VEGETACION_ARBOL = [
  [14, -12, 1], [18, -16, 0.9], [22, -20, 1.05], [-12, -14, 0.95],
  [-16, -20, 1.1], [-8, -10, 0.9], [6, -4, 1], [-6, -4, 0.85]
];

// Arbustos: [x, z, escala].
const ARBUSTOS_ARBOL = [
  [16, -22, 1.1], [24, -26, 1], [-20, -22, 1.15], [-24, -10, 0.95],
  [-14, -6, 1.05], [12, -8, 1], [-12, -8, 1.15], [26, -12, 0.9]
];

// ---------- Decoracion de los mundos del valle y del desierto ----------

// Fardos de grano del campamento: [x, z, escala].
const FARDOS_CAMPAMENTO = [
  [16, -20, 1], [18.5, -20.5, 0.9], [15, -22.5, 0.85], [-2, -18, 1],
  [0.5, -18.5, 0.9], [-3.5, -20, 0.8], [8, -19.5, 0.95], [-8, -17, 0.9]
];

// Cestos del campamento: [x, z, escala].
const CESTOS_CAMPAMENTO = [
  [14.5, -21.5, 0.95], [19.5, -19, 0.85], [-1, -19.5, 1], [-4.5, -18.5, 0.9],
  [7, -21, 0.85], [-9, -18.5, 1], [20.5, -23, 0.8], [-6.5, -24, 0.9]
];

// Jarras del campamento: [x, z, escala].
const JARRAS_CAMPAMENTO = [
  [13.5, -19.5, 0.9], [17.5, -22, 0.8], [-2.5, -16.5, 0.85], [-5.5, -19.5, 0.9],
  [6.5, -18, 0.8], [-7.5, -16.5, 0.95], [21.5, -20.5, 0.85], [1.5, -21, 0.8]
];

// Bancos del campamento: [x, z, giro, largo].
const BANCOS_CAMPAMENTO = [
  [12.5, -16.5, 0.3, 1.8], [-9.5, -14.5, -0.5, 1.7], [18, -26, 0.9, 1.6],
  [4.5, -15.5, 0.2, 1.8], [-1.5, -12.5, -0.3, 1.6]
];

// Alfombras del campamento: [x, z, ancho, fondo, color, giro].
const ALFOMBRAS_CAMPAMENTO = [
  [13.5, -17.5, 1.6, 1.1, 0x8c3b32, 0.3], [-8.5, -16.5, 1.5, 1, 0x3b5a8c, -0.4],
  [16, -24.5, 1.7, 1.2, 0x6a5a3b, 0.8], [2, -14, 1.4, 1, 0x3b6a4a, 0.2]
];

// Vegetacion del campamento: [x, z, escala].
const VEGETACION_CAMPAMENTO = [
  [-14, -12, 1], [-16, -14, 0.9], [-12, -16, 1.1], [-20, -20, 0.95],
  [24, -6, 1], [27, -8, 0.9], [30, -5, 1.05], [18, 4, 0.95],
  [-6, 6, 1.1], [-10, 8, 0.9], [2, 10, 1], [-2, 12, 0.85]
];

// Arbustos del campamento: [x, z, escala].
const ARBUSTOS_CAMPAMENTO = [
  [-18, -24, 1.1], [-22, -16, 1], [26, -16, 1.15], [30, -12, 0.95],
  [12, 8, 1.05], [-4, 14, 1.2], [34, 2, 1], [-34, -12, 1.1]
];

// Fardos del campamento de Ismael: [x, z, escala].
const FARDOS_DESIERTO_SUR = [
  [-2, -72, 1], [3, -72.5, 0.9], [-4, -75.5, 0.85], [3.1, -76.2, 0.95],
  [7, -74, 0.9], [-7.5, -70.2, 1], [10, -76.5, 0.85], [5.5, -68, 0.95]
];

// Cestos del campamento de Ismael: [x, z, escala].
const CESTOS_DESIERTO_SUR = [
  [-1, -70.5, 0.95], [3.2, -70.7, 0.85], [-3, -74, 0.9], [3.5, -74.5, 1],
  [8, -72, 0.8], [-5.5, -68.5, 0.95], [10.5, -73.5, 0.9], [6, -66.5, 0.85]
];

// Jarras del campamento de Ismael: [x, z, escala].
const JARRAS_DESIERTO_SUR = [
  [-0.5, -68, 0.9], [3.5, -68.5, 0.8], [-2.5, -71.5, 0.85], [2, -73.5, 0.95],
  [7.5, -71, 0.8], [-4.5, -67, 0.9], [10.6, -74.6, 0.85], [5, -64.5, 0.95]
];

// Camellos del campamento de Ismael: [x, z].
const CAMELLOS_DESIERTO_SUR = [
  [-9.5, -63], [11, -67], [13.5, -62], [-7, -57]
];

// Vegetacion rala del desierto del sur: [x, z, escala].
const VEGETACION_DESIERTO_SUR = [
  [-16, -66, 0.85], [16, -64, 0.9], [-14, -46, 0.8], [15, -44, 0.85],
  [-18, -30, 0.9], [17, -32, 0.8], [-12, -84, 0.85], [12, -86, 0.9],
  [-20, -96, 0.8], [20, -94, 0.9], [-10, -40, 0.85], [11, -38, 0.8]
];

// Arbustos del desierto del sur: [x, z, escala].
const ARBUSTOS_DESIERTO_SUR = [
  [-19, -62, 0.9], [18, -60, 0.85], [-17, -48, 0.8], [16, -46, 0.9],
  [-22, -80, 0.85], [21, -78, 0.9], [-15, -92, 0.8], [16, -90, 0.85]
];

// ---------- La casa de Ismael, a las afueras de Jerusalen (capitulo 7) ----------

// La casa de Ismael y las de sus vecinos: [x, z, ancho, fondo, alto, color, puerta, semilla].
const CASAS_ISMAEL = [
  [0, -7, 12, 9, 4.8, 0xe2cda6, "sur", 41],
  [-21, -9, 9, 8, 4.2, 0xd6bd93, "este", 42],
  [22, -8, 9, 8, 4.4, 0xdcc59c, "oeste", 43],
  [-24, 10, 8, 7, 4.0, 0xd0b88e, "este", 44],
  [25, 12, 8, 8, 4.2, 0xd9c29a, "oeste", 45]
];

// Las casas de la ciudad, al otro lado de la muralla: solo se ven de lejos.
const CASAS_CIUDAD_ISMAEL = [
  [-30, -32, 9, 8, 4.6, 0xd9c29a, 51], [-18, -33, 8, 8, 4.2, 0xd2b98f, 52],
  [-6, -34, 9, 8, 5.0, 0xe0cba4, 53], [8, -33, 8, 8, 4.4, 0xd6bd93, 54],
  [20, -34, 9, 8, 4.8, 0xdcc59c, 55], [32, -32, 8, 8, 4.2, 0xd0b88e, 56],
  [-26, -46, 9, 8, 4.4, 0xdcc59c, 57], [0, -47, 10, 8, 5.2, 0xd9c29a, 58],
  [26, -46, 9, 8, 4.4, 0xd4bb91, 59]
];

// Jarras del patio de Ismael: [x, z, escala].
const JARRAS_ISMAEL = [
  [6.9, 1.6, 1], [7.6, 2.6, 0.85], [-7.2, 0.6, 0.9], [6.2, 6.8, 0.9], [-7.4, 7.2, 0.8]
];

// Cestos del patio: [x, z, escala].
const CESTOS_ISMAEL = [
  [7.4, 0.6, 0.95], [-7.6, -0.6, 0.85], [6.4, 8.3, 0.9], [-6.4, 7.6, 1], [8.2, 5.2, 0.8]
];

// Bancos del patio: [x, z, giro, largo].
const BANCOS_ISMAEL = [
  [-4.6, -1.2, 0, 2], [7.2, 4.4, 1.57, 1.8]
];

// Alfombras del patio: [x, z, ancho, fondo, color, giro].
const ALFOMBRAS_ISMAEL = [
  [0, -1.4, 2.2, 1.4, 0x8c3b32, 0], [0, 6, 1.8, 1.2, 0x3b5a8c, 0.2]
];

// Fardos junto a los camellos: [x, z, escala].
const FARDOS_ISMAEL = [
  [13.4, 12.6, 1], [14.6, 13.8, 0.9], [-15.4, 14.4, 0.95]
];

// Camellos de la familia de Ismael: [x, z].
const CAMELLOS_ISMAEL = [
  [12, 15], [-14, 16], [15.5, -2]
];

// Palmeras de las afueras: [x, z, alto].
const PALMERAS_ISMAEL = [
  [-15, -3, 5.5], [16, -5, 6], [-17, 22, 5.2], [18, 24, 5.8], [-6, 18, 5.4], [7, 30, 6.2],
  [-28, -2, 5.6], [29, 2, 5.2], [-30, 20, 6], [31, 24, 5.4], [-11, 27, 5.8], [12, 28, 5.2]
];

// Rocas de las afueras: [x, z, escala].
const ROCAS_ISMAEL = [
  [-12.5, 5, 1.4], [13.5, 4.5, 1.5], [-8, 24, 1.2], [9, 20, 1.3], [-29, 26, 2.0],
  [30, 30, 2.2], [-31, -8, 1.8], [31, -12, 1.6], [-20, 28, 1.4], [20, 30, 1.5]
];

// Matas de hierba: [x, z, escala].
const VEGETACION_ISMAEL = [
  [-11, 8, 1], [11, 9, 0.9], [-5, 14, 1.1], [5, 16, 0.95], [-18, 6, 1],
  [19, 6, 0.9], [-24, 20, 1.05], [23, 22, 1], [-3, 30, 1.1], [3, 31, 0.85],
  [-14, -12, 0.9], [14, -13, 1]
];

// Arbustos: [x, z, escala].
const ARBUSTOS_ISMAEL = [
  [-16, 14, 1.1], [16, 17, 1], [-22, -2, 1.05], [22, 0, 1.15], [-9, 30, 1],
  [10, 24, 1.1], [-28, 14, 0.95], [28, 20, 1.2]
];

// Fardos del huerto de semillas: [x, z, escala].
const FARDOS_VISION = [
  [12.8, -22.8, 1], [17.5, -24.5, 0.9], [13.5, -26, 0.85], [18.5, -27, 0.95],
  [-1, -30, 0.9], [1.5, -30.5, 1], [-2.5, -27.5, 0.85], [0, -27, 0.95]
];

// Cestos del huerto de semillas: [x, z, escala].
const CESTOS_VISION = [
  [13.5, -25.5, 0.95], [16.5, -26.5, 0.85], [12.5, -27.5, 0.9], [19.5, -25.5, 1],
  [-0.5, -28.5, 0.85], [2.5, -28, 0.95], [-3.5, -26, 0.9], [2.6, -26.2, 0.8]
];

// Jarras del huerto de semillas: [x, z, escala].
const JARRAS_VISION = [
  [12.5, -23.5, 0.9], [16.4, -24.3, 0.8], [14, -27.5, 0.85], [18, -23.5, 0.95],
  [-2, -29, 0.8], [1, -26.5, 0.9], [-4, -28, 0.85], [4, -29.5, 0.95]
];

// Bancos junto al manantial: [x, z, giro, largo].
const BANCOS_VISION = [
  [9.5, -9.5, 0.4, 1.8], [-9.5, -8, -0.4, 1.7], [6, -5, 0.2, 1.6],
  [-6, -4.5, -0.3, 1.8], [11, -12, 0.9, 1.6]
];

// Alfombras junto al manantial: [x, z, ancho, fondo, color, giro].
const ALFOMBRAS_VISION = [
  [10.5, -10.5, 1.6, 1.1, 0x8c3b32, 0.4], [-10.5, -9, 1.5, 1, 0x3b5a8c, -0.4],
  [7, -6, 1.4, 1, 0x6a5a3b, 0.2], [-7, -5.5, 1.7, 1.2, 0x3b6a4a, -0.3]
];

// Vegetacion luminosa del valle: [x, z, escala].
const VEGETACION_VISION = [
  [4, -8, 1], [7, -10, 0.9], [2, -11, 1.1], [-4, -9, 0.95],
  [20, -10, 1], [24, -14, 0.9], [28, -18, 1.05], [-24, -12, 0.95],
  [-28, -16, 1.1], [-20, -8, 0.9], [12, 6, 1], [-12, 6, 0.85]
];

// Arbustos del valle: [x, z, escala].
const ARBUSTOS_VISION = [
  [5, -12, 1.15], [10, -14, 1], [26, -20, 1.1], [-26, -18, 0.95],
  [-22, -10, 1.05], [16, 4, 1], [-16, 4, 1.15], [30, 8, 0.9]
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
  c.multiplyScalar(0.92 + n * 0.22);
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
  c.multiplyScalar(0.92 + n * 0.22);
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
  c.multiplyScalar(0.92 + n * 0.22);
}

// Color del desierto del sur (capitulo 7). Arena mas clara y un camino
// de tierra batida bien marcado entre las dunas.
function colorDesiertoSur(x, z, h, c) {
  const n = ruidoFbm(x * 0.1, z * 0.1, 131, 3);
  c.copy(ARENA).lerp(ARENA_OSCURA, Math.min(1, Math.max(0, (x + 7) / 44)));
  const camino = Math.exp(-(x * x) / (2 * 3.4 * 3.4));
  c.lerp(CAMINO, Math.min(1, camino * 0.95));
  if (h < -0.28) c.lerp(MAR_ARENA, Math.min(1, (-0.28 - h) * 1.6));
  // El surco del camino: una linea mas oscura que lo sigue.
  const surco = Math.exp(-Math.pow(x - 1.5, 2) / (2 * 2.6 * 2.6));
  c.lerp(ARENA_OSCURA, Math.min(0.5, surco * 0.45));
  c.multiplyScalar(0.86 + n * 0.28);
}

// Color del valle de la vision (capitulo 8). Verde intenso junto al rio,
// mas seco y apagado hacia el vapor de tinieblas del oeste.
// Color del terreno de las afueras de Jerusalen (capitulo 7): arena clara,
// el camino de tierra batida que llega a la casa de Ismael y el suelo del patio.
function colorCasaIsmael(x, z, h, c) {
  const n = ruidoFbm(x * 0.16, z * 0.16, 71, 2);
  c.copy(ARENA).lerp(ARENA_OSCURA, Math.min(1, Math.max(0, (z + 8) / 60)));
  const camino = Math.exp(-(x * x) / (2 * 3.2 * 3.2));
  c.lerp(CAMINO, Math.min(1, camino * 1.1));
  // El patio de la casa: tierra apisonada.
  if (Math.abs(x) < 9.5 && z > -2.5 && z < 9) c.lerp(TIERRA, 0.32);
  c.multiplyScalar(0.88 + n * 0.22);
}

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

  // De dia, la ciudad tiene su mercado y su decoracion. De noche, en el
  // capitulo 4, Nefi entra a hurtadillas en casa de Laban: un mercado
  // abierto delataria el movimiento, asi que solo quedan las faroles.
  if (!opciones.noche) {
  // El mercado: puestos con toldo alrededor de la plaza.
  for (const p of PUESTOS_CIUDAD) {
    const puesto = crearPuesto({ x: p[0], z: p[1], rot: p[2], color: p[3], semilla: Math.round(p[0] + p[1]) });
    puesto.position.y = altura(p[0], p[1]);
    agregar(ctx, puesto);
  }

  // Cestos y jarras de barro junto a los puestos.
  for (const c of CESTOS_CIUDAD) {
    const cesto = crearCesto({ x: c[0], z: c[1], y: altura(c[0], c[1]), escala: c[2] });
    agregar(ctx, cesto);
  }
  for (const j of JARRAS_CIUDAD) {
    const jarra = crearJarra({ x: j[0], z: j[1], y: altura(j[0], j[1]), escala: j[2] });
    agregar(ctx, jarra);
  }

  // Bancos de madera donde la gente descansa a la sombra.
  for (const b of BANCOS_CIUDAD) {
    const banco = crearBanco({ x: b[0], z: b[1], rot: b[2], largo: b[3] });
    banco.position.y = altura(b[0], b[1]);
    agregar(ctx, banco);
  }

  // Alfombras tendidas en las puertas de las casas.
  for (const a of ALFOMBRAS_CIUDAD) {
    const alfombra = crearAlfombra({ x: a[0], z: a[1], y: altura(a[0], a[1]), ancho: a[2], fondo: a[3], color: a[4] });
    alfombra.rotation.y = a[5];
    agregar(ctx, alfombra);
  }

  // Escaleras de piedra ante algunas puertas. En el capítulo 1 no se ponen:
  // no llevan a ninguna parte y los hermanos quedaban metidos en ellas.
  if (!opciones.sinEscaleras) {
    for (const e of ESCALERAS_CIUDAD) {
      const escalera = crearEscalera({ x: e[0], z: e[1], y: altura(e[0], e[1]), ancho: e[2], fondo: e[3] });
      escalera.rotation.y = e[4];
      agregar(ctx, escalera);
    }
  }

  // Letreros de los oficios.
  for (const l of LETREROS_CIUDAD) {
    const letrero = crearLetrero({ x: l[0], z: l[1], y: altura(l[0], l[1]), texto: l[2] });
    letrero.rotation.y = l[3];
    agregar(ctx, letrero);
  }

  // Camellos con sus cargas, junto a la puerta sur.
  for (const c of CAMELLOS_CIUDAD) {
    const camello = crearCamello({ x: c[0], z: c[1], y: altura(c[0], c[1]), semilla: Math.round(c[0] + c[1]) });
    agregar(ctx, camello);
  }

  // Hierba y arbustos que rompen la monotonía del suelo.
  for (const g of VEGETACION_CIUDAD) {
    const hierba = crearHierba({ x: g[0], z: g[1], y: altura(g[0], g[1]), escala: g[2], semilla: Math.round(g[0] * 3 + g[1]) });
    ctx.grupo.add(hierba);
  }
  for (const a of ARBUSTOS_CIUDAD) {
    const arbusto = crearArbusto({ x: a[0], z: a[1], y: altura(a[0], a[1]), escala: a[2], semilla: Math.round(a[0] + a[1] * 2) });
    arbusto.castShadow = true;
    ctx.grupo.add(arbusto);
  }
  }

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
    // Faroles a lo largo de las calles y de la plaza.
    for (const [x, z] of FAROLES_CIUDAD) {
      const f = crearFarol({ x, z, y: altura(x, z) });
      ctx.grupo.add(f);
    }
  }

  // Especiales de la escena.
  const pilar = crearPilarFuego({ x: 9, z: 20, y: altura(9, 20), noche: !!opciones.noche });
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

  // El campamento del viaje: tiendas, camellos y los enseres del camino.
  for (const t of TIENDAS_DESIERTO) {
    const tienda = crearTienda({ x: t[0], z: t[1], ancho: t[2], fondo: t[3], alto: t[4], rot: t[5], color: 0x3f3128 });
    tienda.position.y = altura(t[0], t[1]);
    agregar(ctx, tienda);
  }
  for (const c of CAMELLOS_DESIERTO) {
    const camello = crearCamello({ x: c[0], z: c[1], y: altura(c[0], c[1]), semilla: Math.round(c[0] * 2 + c[1]) });
    agregar(ctx, camello);
  }
  for (const f of FARDOS_DESIERTO) {
    const fardo = crearFardo({ x: f[0], z: f[1], y: altura(f[0], f[1]), escala: f[2], semilla: Math.round(f[0] + f[1]) });
    agregar(ctx, fardo);
  }
  for (const c of CESTOS_DESIERTO) {
    const cesto = crearCesto({ x: c[0], z: c[1], y: altura(c[0], c[1]), escala: c[2] });
    agregar(ctx, cesto);
  }
  for (const g of VEGETACION_DESIERTO) {
    const hierba = crearHierba({ x: g[0], z: g[1], y: altura(g[0], g[1]), escala: g[2], semilla: Math.round(g[0] * 3 + g[1]), color: 0x8a8a48 });
    ctx.grupo.add(hierba);
  }
  for (const a of ARBUSTOS_DESIERTO) {
    const arbusto = crearArbusto({ x: a[0], z: a[1], y: altura(a[0], a[1]), escala: a[2], semilla: Math.round(a[0] + a[1] * 2), color: 0x6a6a38 });
    ctx.grupo.add(arbusto);
  }

  for (const o of datos.oraciones || []) {
    const piedra = crearRoca({ x: o.x, z: o.z, escala: 0.8, alto: 0.6, semilla: 9, y: altura(o.x, o.z) });
    const halo = crearBrillo(0xffe9a8, 2.4, 0.5);
    halo.position.set(o.x, altura(o.x, o.z) + 0.9, o.z);
    ctx.grupo.add(piedra, halo);
    ctx.obstaculos.push({ tipo: "circulo", x: o.x, z: o.z, r: 0.65 });
  }
}

// Juncos en la orilla: la hierba que crece junto al agua. Es lo que hace que
// el rio se vea como un rio y no como una raya de arena.
function juncosEnLaOrilla(ctx, altura, zRio, desde, hasta) {
  for (let x = desde; x <= hasta; x += 2.4) {
    const centro = zRio(x);
    for (const lado of [-1, 1]) {
      const desvio = (Math.abs(Math.round(x * 13 + lado * 7) % 11) / 11) * 1.7;
      const z = centro + lado * (6.3 + desvio);
      const junco = crearHierba({
        x,
        z,
        y: altura(x, z),
        escala: 1.05 + desvio * 0.22,
        semilla: Math.round(x * 5 + lado * 3),
        color: 0x74a03e
      });
      ctx.grupo.add(junco);
    }
  }
}

function construirValle(ctx, datos) {
  const altura = datos.altura;
  ctx.grupo.add(
    crearTerreno({ ancho: 180, fondo: 180, altura, color: colorValle, segmentos: 112 })
  );
  // El río Lamán: el agua va a la altura del cauce, y la lámina es ancha
  // para que cubra todo el valle (mas allá del campamento el cauce sigue).
  const rio = crearAgua({ ancho: 190, fondo: 26, x: 0, z: 0, y: -0.95, color: 0x2f86a8, segmentos: 44 });
  const mar = crearAgua({ ancho: 180, fondo: 320, x: -138, z: 0, y: -0.95, color: 0x1f6f8f, segmentos: 30 });
  ctx.grupo.add(rio, mar);
  ctx.animados.push(rio.userData.actualizar, mar.userData.actualizar);
  juncosEnLaOrilla(ctx, altura, (x) => 3 * Math.sin(x * 0.06), -36, 36);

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

    // El campamento de Lehi en el valle: tiendas, camellos y enseres.
  for (const t of TIENDAS_VALLE) {
    const tienda = crearTienda({ x: t[0], z: t[1], ancho: t[2], fondo: t[3], alto: t[4], rot: t[5], color: 0x453629 });
    tienda.position.y = altura(t[0], t[1]);
    agregar(ctx, tienda);
  }
  for (const c of CAMELLOS_VALLE) {
    const camello = crearCamello({ x: c[0], z: c[1], y: altura(c[0], c[1]), semilla: Math.round(c[0] * 2 + c[1]) });
    agregar(ctx, camello);
  }
  for (const f of FARDOS_VALLE) {
    const fardo = crearFardo({ x: f[0], z: f[1], y: altura(f[0], f[1]), escala: f[2], semilla: Math.round(f[0] + f[1]) });
    agregar(ctx, fardo);
  }
  for (const c of CESTOS_VALLE) {
    const cesto = crearCesto({ x: c[0], z: c[1], y: altura(c[0], c[1]), escala: c[2] });
    agregar(ctx, cesto);
  }
  for (const g of VEGETACION_VALLE) {
    const hierba = crearHierba({ x: g[0], z: g[1], y: altura(g[0], g[1]), escala: g[2], semilla: Math.round(g[0] * 3 + g[1]) });
    ctx.grupo.add(hierba);
  }
  for (const a of ARBUSTOS_VALLE) {
    const arbusto = crearArbusto({ x: a[0], z: a[1], y: altura(a[0], a[1]), escala: a[2], semilla: Math.round(a[0] + a[1] * 2) });
    ctx.grupo.add(arbusto);
  }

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

  // Los enseres del campamento de Ismael: cestas, jarras y camellos.
  for (const c of CESTOS_LIAHONA) {
    const cesto = crearCesto({ x: c[0], z: c[1], y: altura(c[0], c[1]), escala: c[2] });
    agregar(ctx, cesto);
  }
  for (const j of JARRAS_LIAHONA) {
    const jarra = crearJarra({ x: j[0], z: j[1], y: altura(j[0], j[1]), escala: j[2] });
    agregar(ctx, jarra);
  }
  for (const c of CAMELLOS_LIAHONA) {
    const camello = crearCamello({ x: c[0], z: c[1], y: altura(c[0], c[1]), semilla: Math.round(c[0] * 2 + c[1]) });
    agregar(ctx, camello);
  }
  for (const g of VEGETACION_LIAHONA) {
    const hierba = crearHierba({ x: g[0], z: g[1], y: altura(g[0], g[1]), escala: g[2], semilla: Math.round(g[0] * 3 + g[1]), color: 0x8a8a48 });
    ctx.grupo.add(hierba);
  }
  for (const a of ARBUSTOS_LIAHONA) {
    const arbusto = crearArbusto({ x: a[0], z: a[1], y: altura(a[0], a[1]), escala: a[2], semilla: Math.round(a[0] + a[1] * 2), color: 0x6a6a38 });
    ctx.grupo.add(arbusto);
  }

  for (const o of datos.oraciones || []) {
    const piedra = crearRoca({ x: o.x, z: o.z, escala: 0.8, alto: 0.6, semilla: 9, y: altura(o.x, o.z) });
    const halo = crearBrillo(0xffe9a8, 2.4, 0.5);
    halo.position.set(o.x, altura(o.x, o.z) + 0.9, o.z);
    ctx.grupo.add(piedra, halo);
    ctx.obstaculos.push({ tipo: "circulo", x: o.x, z: o.z, r: 0.65 });
  }
}

// El recorrido de la barra de hierro: desde el oeste, junto al río, hasta el
// árbol de la vida. Va por la orilla del lado del árbol, sin meterse en el agua.
const RUTA_BARRA_ARBOL = [
  [-34, -9.2], [-27, -9.0], [-20, -8.6], [-14, -8.2], [-9, -7.8], [-5.5, -8.6], [-3.4, -9.8], [-2.3, -10.6]
];
const RUTA_BARRA_VISION = [
  [-34, -9.6], [-27, -9.4], [-20, -9.0], [-14, -8.6], [-9, -8.2], [-5.5, -9.2], [-3.4, -10.6], [-2.3, -11.6]
];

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

  // Barra de hierro a lo largo de la orilla, hasta el árbol.
  const barra = crearBarraHierro({ puntos: RUTA_BARRA_ARBOL, altura });
  ctx.grupo.add(barra);
  ctx.especiales.barra = barra;

  // Tienda del campamento familiar.
  const tienda = crearTienda({ x: 10, z: -26, ancho: 9, fondo: 6, alto: 3.4, rot: 0.15, color: 0x3a2e25 });
  tienda.position.y = altura(10, -26);
  agregar(ctx, tienda);

  // Los enseres de la familia: cestas, jarras, fardos y un camello.
  for (const c of CESTOS_ARBOL) {
    const cesto = crearCesto({ x: c[0], z: c[1], y: altura(c[0], c[1]), escala: c[2] });
    agregar(ctx, cesto);
  }
  for (const j of JARRAS_ARBOL) {
    const jarra = crearJarra({ x: j[0], z: j[1], y: altura(j[0], j[1]), escala: j[2] });
    agregar(ctx, jarra);
  }
  for (const f of FARDOS_ARBOL) {
    const fardo = crearFardo({ x: f[0], z: f[1], y: altura(f[0], f[1]), escala: f[2], semilla: Math.round(f[0] + f[1]) });
    agregar(ctx, fardo);
  }
  for (const c of CAMELLOS_ARBOL) {
    const camello = crearCamello({ x: c[0], z: c[1], y: altura(c[0], c[1]), semilla: Math.round(c[0] * 2 + c[1]) });
    agregar(ctx, camello);
  }
  for (const g of VEGETACION_ARBOL) {
    const hierba = crearHierba({ x: g[0], z: g[1], y: altura(g[0], g[1]), escala: g[2], semilla: Math.round(g[0] * 3 + g[1]) });
    ctx.grupo.add(hierba);
  }
  for (const a of ARBUSTOS_ARBOL) {
    const arbusto = crearArbusto({ x: a[0], z: a[1], y: altura(a[0], a[1]), escala: a[2], semilla: Math.round(a[0] + a[1] * 2) });
    ctx.grupo.add(arbusto);
  }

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
  // El mismo río del capítulo 2, con el agua a la altura del cauce.
  const rio = crearAgua({ ancho: 210, fondo: 28, x: 0, z: 0, y: -0.95, color: 0x2f86a8, segmentos: 46 });
  const mar = crearAgua({ ancho: 190, fondo: 330, x: -142, z: 0, y: -0.95, color: 0x1f6f8f, segmentos: 30 });
  ctx.grupo.add(rio, mar);
  ctx.animados.push(rio.userData.actualizar, mar.userData.actualizar);
  juncosEnLaOrilla(ctx, altura, (x) => 3.2 * Math.sin(x * 0.055), -40, 40);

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

  // Un manantial que brota de la roca, al oeste del campamento: la piedra que
  // lo corona, el chorro que cae de la boca del caño y la poza que se forma.
  const fuente = crearManantial({ x: -18, z: -18, y: altura(-18, -18), escala: 1.15, semilla: 33 });
  agregar(ctx, fuente);

  // El campamento de la familia: fardos de grano, cestas y jarras junto a
  // las tiendas, como se ve en los anales de Lehi.
  for (const f of FARDOS_CAMPAMENTO) {
    const fardo = crearFardo({ x: f[0], z: f[1], y: altura(f[0], f[1]), escala: f[2], semilla: Math.round(f[0] + f[1]) });
    agregar(ctx, fardo);
  }
  for (const c of CESTOS_CAMPAMENTO) {
    const cesto = crearCesto({ x: c[0], z: c[1], y: altura(c[0], c[1]), escala: c[2] });
    agregar(ctx, cesto);
  }
  for (const j of JARRAS_CAMPAMENTO) {
    const jarra = crearJarra({ x: j[0], z: j[1], y: altura(j[0], j[1]), escala: j[2] });
    agregar(ctx, jarra);
  }

  // Un puesto de guardia con su toldo, junto a la entrada del campamento.
  const puesto = crearPuesto({ x: 6, z: -24, rot: 0.3, color: 0x8a5a3c, semilla: 21 });
  puesto.position.y = altura(6, -24);
  agregar(ctx, puesto);

  // Bancos y alfombras donde la familia descansa.
  for (const b of BANCOS_CAMPAMENTO) {
    const banco = crearBanco({ x: b[0], z: b[1], rot: b[2], largo: b[3] });
    banco.position.y = altura(b[0], b[1]);
    agregar(ctx, banco);
  }
  for (const a of ALFOMBRAS_CAMPAMENTO) {
    const alfombra = crearAlfombra({ x: a[0], z: a[1], y: altura(a[0], a[1]), ancho: a[2], fondo: a[3], color: a[4] });
    alfombra.rotation.y = a[5];
    ctx.grupo.add(alfombra);
  }

  // Vegetacion de ribera, cerca del rio y del manantial.
  for (const g of VEGETACION_CAMPAMENTO) {
    const hierba = crearHierba({ x: g[0], z: g[1], y: altura(g[0], g[1]), escala: g[2], semilla: Math.round(g[0] * 3 + g[1]) });
    ctx.grupo.add(hierba);
  }
  for (const a of ARBUSTOS_CAMPAMENTO) {
    const arbusto = crearArbusto({ x: a[0], z: a[1], y: altura(a[0], a[1]), escala: a[2], semilla: Math.round(a[0] + a[1] * 2) });
    ctx.grupo.add(arbusto);
  }

  // Un letrero que marca el campamento.
  const letrero = crearLetrero({ x: -6, z: -26, y: altura(-6, -26), texto: "Campamento" });
  ctx.grupo.add(letrero);

  for (const o of datos.oraciones || []) {
    const piedra = crearRoca({ x: o.x, z: o.z, escala: 0.8, alto: 0.6, semilla: 9, y: altura(o.x, o.z) });
    const halo = crearBrillo(0xffe9a8, 2.4, 0.5);
    halo.position.set(o.x, altura(o.x, o.z) + 0.9, o.z);
    ctx.grupo.add(piedra, halo);
    ctx.obstaculos.push({ tipo: "circulo", x: o.x, z: o.z, r: 0.65 });
  }
}

// El desierto del sur (capitulo 7). Dunas anchas y un camino marcado
// desde el campamento de Ismael hasta donde se detiene el grupo.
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

  // El campamento de Ismael, con sus enseres: fardos, cestas, jarras y un
  // camello cargado.
  for (const f of FARDOS_DESIERTO_SUR) {
    const fardo = crearFardo({ x: f[0], z: f[1], y: altura(f[0], f[1]), escala: f[2], semilla: Math.round(f[0] + f[1]) });
    agregar(ctx, fardo);
  }
  for (const c of CESTOS_DESIERTO_SUR) {
    const cesto = crearCesto({ x: c[0], z: c[1], y: altura(c[0], c[1]), escala: c[2] });
    agregar(ctx, cesto);
  }
  for (const j of JARRAS_DESIERTO_SUR) {
    const jarra = crearJarra({ x: j[0], z: j[1], y: altura(j[0], j[1]), escala: j[2] });
    agregar(ctx, jarra);
  }
  for (const c of CAMELLOS_DESIERTO_SUR) {
    const camello = crearCamello({ x: c[0], z: c[1], y: altura(c[0], c[1]), semilla: Math.round(c[0] * 2 + c[1]) });
    agregar(ctx, camello);
  }

  // Un puesto de guardia en el camino, como el punto donde la gente se
  // detiene antes de seguir hacia el sur.
  const puesto = crearPuesto({ x: -3, z: -66, rot: -0.25, color: 0x9c5a3c, semilla: 31 });
  puesto.position.y = altura(-3, -66);
  agregar(ctx, puesto);

  // Vegetacion rala: solo matas de hierba resisten en la arena.
  for (const g of VEGETACION_DESIERTO_SUR) {
    const hierba = crearHierba({ x: g[0], z: g[1], y: altura(g[0], g[1]), escala: g[2], semilla: Math.round(g[0] * 3 + g[1]), color: 0x8a8a48 });
    ctx.grupo.add(hierba);
  }
  for (const a of ARBUSTOS_DESIERTO_SUR) {
    const arbusto = crearArbusto({ x: a[0], z: a[1], y: altura(a[0], a[1]), escala: a[2], semilla: Math.round(a[0] + a[1] * 2), color: 0x6a6a38 });
    ctx.grupo.add(arbusto);
  }

  for (const o of datos.oraciones || []) {
    const piedra = crearRoca({ x: o.x, z: o.z, escala: 0.8, alto: 0.6, semilla: 9, y: altura(o.x, o.z) });
    const halo = crearBrillo(0xffe9a8, 2.4, 0.5);
    halo.position.set(o.x, altura(o.x, o.z) + 0.9, o.z);
    ctx.grupo.add(piedra, halo);
    ctx.obstaculos.push({ tipo: "circulo", x: o.x, z: o.z, r: 0.65 });
  }
}

// La casa de Ismael, a las afueras de Jerusalen (capitulo 7). Nefi llega
// desde el desierto por el sur: al norte se alza la muralla de la ciudad con
// su puerta, y a sus pies la casa de Ismael con su patio, el pozo y los
// camellos cargados para el viaje.
function construirCasaIsmael(ctx, datos) {
  const altura = datos.altura;
  ctx.grupo.add(
    crearTerreno({ ancho: 190, fondo: 190, altura, color: colorCasaIsmael, segmentos: 104 })
  );

  // La muralla de Jerusalen, al norte, con su puerta.
  agregar(ctx, crearMuro({ x1: -70, z1: -20, x2: -5.5, z2: -20 }));
  agregar(ctx, crearMuro({ x1: 5.5, z1: -20, x2: 70, z2: -20 }));
  const matTorre = new THREE.MeshStandardMaterial({ color: 0xc4aa80, roughness: 0.95 });
  for (const x of [-7.2, 7.2]) {
    const torre = new THREE.Mesh(new THREE.BoxGeometry(3.6, 9.4, 4.2), matTorre);
    torre.position.set(x, 4.7, -20);
    torre.castShadow = true;
    torre.receiveShadow = true;
    ctx.grupo.add(torre);
    ctx.obstaculos.push({ tipo: "caja", minX: x - 1.8, maxX: x + 1.8, minZ: -22.1, maxZ: -17.9 });
  }
  // El dintel de la puerta: la ciudad queda al otro lado.
  const dintel = new THREE.Mesh(new THREE.BoxGeometry(11, 1.6, 3.4), matTorre);
  dintel.position.set(0, 8.2, -20);
  dintel.castShadow = true;
  ctx.grupo.add(dintel);
  for (const [x, z, ancho, fondo, alto, color, semilla] of CASAS_CIUDAD_ISMAEL) {
    const casa = crearCasa({ x, z, ancho, fondo, alto, color, puerta: "sur", semilla });
    casa.position.y = altura(x, z);
    ctx.grupo.add(casa);
  }

  // La casa de Ismael y las de sus vecinos.
  for (const [x, z, ancho, fondo, alto, color, puerta, semilla] of CASAS_ISMAEL) {
    const casa = crearCasa({ x, z, ancho, fondo, alto, color, puerta, semilla });
    casa.position.y = altura(x, z);
    agregar(ctx, casa);
  }

  // El patio: muros bajos con una entrada al sur, hacia el camino.
  const bajo = { alto: 1.5, grosor: 0.6, color: 0xd4bd95 };
  agregar(ctx, crearMuro({ x1: -9.5, z1: -2.5, x2: -9.5, z2: 9, ...bajo }));
  agregar(ctx, crearMuro({ x1: 9.5, z1: -2.5, x2: 9.5, z2: 9, ...bajo }));
  agregar(ctx, crearMuro({ x1: -9.5, z1: 9, x2: -2.6, z2: 9, ...bajo }));
  agregar(ctx, crearMuro({ x1: 2.6, z1: 9, x2: 9.5, z2: 9, ...bajo }));

  // El pozo del patio y los enseres de la casa.
  const pozo = crearPozo({ x: -5.6, z: 4.2 });
  pozo.position.y = altura(-5.6, 4.2);
  agregar(ctx, pozo);
  for (const j of JARRAS_ISMAEL) {
    agregar(ctx, crearJarra({ x: j[0], z: j[1], y: altura(j[0], j[1]), escala: j[2] }));
  }
  for (const c of CESTOS_ISMAEL) {
    agregar(ctx, crearCesto({ x: c[0], z: c[1], y: altura(c[0], c[1]), escala: c[2] }));
  }
  for (const b of BANCOS_ISMAEL) {
    const banco = crearBanco({ x: b[0], z: b[1], rot: b[2], largo: b[3] });
    banco.position.y = altura(b[0], b[1]);
    agregar(ctx, banco);
  }
  for (const a of ALFOMBRAS_ISMAEL) {
    const alfombra = crearAlfombra({ x: a[0], z: a[1], y: altura(a[0], a[1]), ancho: a[2], fondo: a[3], color: a[4] });
    alfombra.rotation.y = a[5];
    ctx.grupo.add(alfombra);
  }
  // Un letrero a la entrada del patio.
  agregar(ctx, crearLetrero({ x: 3.6, z: 10.6, y: altura(3.6, 10.6), texto: "Casa de Ismael" }));

  // Los camellos y los fardos del viaje.
  for (const f of FARDOS_ISMAEL) {
    agregar(ctx, crearFardo({ x: f[0], z: f[1], y: altura(f[0], f[1]), escala: f[2], semilla: Math.round(f[0] + f[1]) }));
  }
  for (const c of CAMELLOS_ISMAEL) {
    const camello = crearCamello({ x: c[0], z: c[1], y: altura(c[0], c[1]), semilla: Math.round(c[0] * 2 + c[1]) });
    agregar(ctx, camello);
  }

  for (const [x, z, alto] of PALMERAS_ISMAEL) {
    const p = crearPalmera({ x, z, alto, semilla: Math.round(x * 3 + z) });
    p.position.y = altura(x, z);
    agregar(ctx, p);
  }
  for (const [x, z, escala] of ROCAS_ISMAEL) {
    const r = crearRoca({ x, z, escala, semilla: Math.round(x + z * 2), y: altura(x, z) });
    agregar(ctx, r);
  }
  for (const g of VEGETACION_ISMAEL) {
    ctx.grupo.add(crearHierba({ x: g[0], z: g[1], y: altura(g[0], g[1]), escala: g[2], semilla: Math.round(g[0] * 3 + g[1]) }));
  }
  for (const a of ARBUSTOS_ISMAEL) {
    const arbusto = crearArbusto({ x: a[0], z: a[1], y: altura(a[0], a[1]), escala: a[2], semilla: Math.round(a[0] + a[1] * 2) });
    arbusto.castShadow = true;
    ctx.grupo.add(arbusto);
  }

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

  // La barra de hierro: desde el vapor de tinieblas del oeste hasta el árbol.
  const barra = crearBarraHierro({ puntos: RUTA_BARRA_VISION, altura });
  ctx.grupo.add(barra);
  ctx.especiales.barra = barra;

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
      -15 + (hash(i, 4, 23) - 0.5) * 12,
      0.6 + hash(i, 5, 23) * 2.6,
      -3.5 + (hash(i, 6, 23) - 0.5) * 13
    );
    vapor.add(b);
    bolas.push(b);
  }
  vapor.position.y = altura(-14, -2);
  ctx.grupo.add(vapor);
  ctx.animados.push((t) => {
    for (let i = 0; i < bolas.length; i++) {
      bolas[i].position.y = 0.6 + hash(i, 5, 23) * 2.6 + Math.sin(t * 0.5 + i) * 0.5;
      bolas[i].position.x = -15 + (hash(i, 4, 23) - 0.5) * 12 + Math.sin(t * 0.32 + i * 1.7) * 0.8;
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

  // El huerto de semillas que Lehi trajo del valle, con sus cestas
  // y sus fardos de grano ya preparados.
  for (const f of FARDOS_VISION) {
    const fardo = crearFardo({ x: f[0], z: f[1], y: altura(f[0], f[1]), escala: f[2], semilla: Math.round(f[0] + f[1]) });
    agregar(ctx, fardo);
  }
  for (const c of CESTOS_VISION) {
    const cesto = crearCesto({ x: c[0], z: c[1], y: altura(c[0], c[1]), escala: c[2] });
    agregar(ctx, cesto);
  }
  for (const j of JARRAS_VISION) {
    const jarra = crearJarra({ x: j[0], z: j[1], y: altura(j[0], j[1]), escala: j[2] });
    agregar(ctx, jarra);
  }

  // Un puesto junto a la tienda familiar, para la comida del camino.
  const puesto = crearPuesto({ x: 10, z: -33.5, rot: 0.4, color: 0x8a6a3c, semilla: 41 });
  puesto.position.y = altura(10, -33.5);
  agregar(ctx, puesto);

  // Bancos y alfombras junto al manantial del arbol de la vida.
  for (const b of BANCOS_VISION) {
    const banco = crearBanco({ x: b[0], z: b[1], rot: b[2], largo: b[3] });
    banco.position.y = altura(b[0], b[1]);
    agregar(ctx, banco);
  }
  for (const a of ALFOMBRAS_VISION) {
    const alfombra = crearAlfombra({ x: a[0], z: a[1], y: altura(a[0], a[1]), ancho: a[2], fondo: a[3], color: a[4] });
    alfombra.rotation.y = a[5];
    ctx.grupo.add(alfombra);
  }

  // Vegetacion luminosa junto al rio y al manantial.
  for (const g of VEGETACION_VISION) {
    const hierba = crearHierba({ x: g[0], z: g[1], y: altura(g[0], g[1]), escala: g[2], semilla: Math.round(g[0] * 3 + g[1]), color: 0x6a9a48 });
    ctx.grupo.add(hierba);
  }
  for (const a of ARBUSTOS_VISION) {
    const arbusto = crearArbusto({ x: a[0], z: a[1], y: altura(a[0], a[1]), escala: a[2], semilla: Math.round(a[0] + a[1] * 2), color: 0x4a7a3c });
    ctx.grupo.add(arbusto);
  }

  for (const o of datos.oraciones || []) {
    const piedra = crearRoca({ x: o.x, z: o.z, escala: 0.8, alto: 0.6, semilla: 9, y: altura(o.x, o.z) });
    const halo = crearBrillo(0xffe9a8, 2.4, 0.5);
    halo.position.set(o.x, altura(o.x, o.z) + 0.9, o.z);
    ctx.grupo.add(piedra, halo);
    ctx.obstaculos.push({ tipo: "circulo", x: o.x, z: o.z, r: 0.65 });
  }
}

// Color de la tierra de Abundancia (capitulo 17): arena clara en la playa,
// verde hacia el interior y el monte.
function colorCosta(x, z, h, c) {
  const n = ruidoFbm(x * 0.1, z * 0.1, 161, 3);
  c.copy(ARENA).lerp(MAR_ARENA, Math.min(1, Math.max(0, (2 - x) / 12)));
  const verde = Math.min(1, Math.max(0, (x - 8) / 16));
  c.lerp(VERDE, verde * 0.75);
  if (h < -0.3) c.lerp(MAR_ARENA, Math.min(1, (-0.3 - h) * 1.5));
  c.multiplyScalar(0.88 + n * 0.24);
}

// ---------- Capitulos 9 a 18 ----------

// La vision de Nefi (capitulos 11 a 14): el mismo valle del arbol, con la
// montana donde es arrebatado, el edificio grande y espacioso al otro lado
// del rio y, al sur, el mar desde donde se ve la tierra de promision.
function construirVisionNefi(ctx, datos) {
  const altura = datos.altura;
  ctx.grupo.add(crearTerreno({ ancho: 210, fondo: 210, altura, color: colorVision, segmentos: 120 }));
  const rio = crearAgua({ ancho: 120, fondo: 24, x: 0, z: 0, y: -0.6, color: 0x2f86a8, segmentos: 46 });
  ctx.grupo.add(rio);
  ctx.animados.push(rio.userData.actualizar);

  // El mar del sur y, al otro lado, la tierra de promision.
  const mar = crearAgua({ ancho: 280, fondo: 130, x: 0, z: 96, y: -0.62, color: 0x1f6f8f, segmentos: 40 });
  ctx.grupo.add(mar);
  ctx.animados.push(mar.userData.actualizar);
  for (let i = 0; i < 9; i++) {
    const x = -62 + i * 15 + hash(i, 1, 91) * 6;
    const z = 118 + hash(i, 2, 91) * 10;
    ctx.grupo.add(crearRoca({ x, z, escala: 9 + hash(i, 3, 91) * 6, alto: 0.5, semilla: i + 210, y: -1.3, color: 0x5f8a4a }));
  }
  for (let i = 0; i < 12; i++) {
    const x = -52 + hash(i, 4, 91) * 104;
    const z = 112 + hash(i, 5, 91) * 8;
    const p = crearPalmera({ x, z, alto: 5 + hash(i, 6, 91) * 3, semilla: i + 220 });
    p.position.y = -0.3;
    ctx.grupo.add(p);
  }

  // El arbol de la vida, en la loma.
  const arbol = crearArbolVida({ x: 0, z: -13, y: altura(0, -13) });
  ctx.grupo.add(arbol);
  ctx.animados.push(arbol.userData.actualizar);
  ctx.obstaculos.push(...arbol.userData.obstaculos);
  ctx.especiales.arbol = arbol;

  // La barra de hierro: desde el vapor de tinieblas del oeste hasta el árbol.
  const barra = crearBarraHierro({ puntos: RUTA_BARRA_VISION, altura });
  ctx.grupo.add(barra);
  ctx.especiales.barra = barra;

  // El vapor de tinieblas, al oeste.
  const vapor = new THREE.Group();
  const matVapor = new THREE.MeshBasicMaterial({ color: 0x1b1620, transparent: true, opacity: 0.82, depthWrite: false });
  const bolas = [];
  for (let i = 0; i < 22; i++) {
    const r = 1.6 + hash(i, 3, 23) * 2.6;
    const b = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), matVapor);
    b.position.set(-15 + (hash(i, 4, 23) - 0.5) * 12, 0.6 + hash(i, 5, 23) * 2.6, -3.5 + (hash(i, 6, 23) - 0.5) * 13);
    vapor.add(b);
    bolas.push(b);
  }
  vapor.position.y = altura(-14, -2);
  ctx.grupo.add(vapor);
  ctx.animados.push((t) => {
    for (let i = 0; i < bolas.length; i++) {
      bolas[i].position.y = 0.6 + hash(i, 5, 23) * 2.6 + Math.sin(t * 0.5 + i) * 0.5;
      bolas[i].position.x = -15 + (hash(i, 4, 23) - 0.5) * 12 + Math.sin(t * 0.32 + i * 1.7) * 0.8;
    }
  });

  // La montana donde Nefi es arrebatado la da el terreno; estas rocas la rematan.
  for (let i = 0; i < 6; i++) {
    // A los lados de la cima: el centro queda libre para que Nefi pueda estar en la montana.
    const lado = i % 2 === 0 ? -1 : 1;
    const x = lado * (6 + hash(i, 1, 61) * 6);
    const z = -47 + hash(i, 2, 61) * 4;
    const r = crearRoca({ x, z, escala: 2 + hash(i, 3, 61) * 2.4, alto: 1.3, semilla: i + 260, y: altura(x, z) - 0.6 });
    ctx.grupo.add(r);
  }

  // El edificio grande y espacioso: flota en el aire y empieza oculto.
  const edificio = crearEdificio({ x: 2, z: 18, y: altura(2, 18), rot: 0.15 });
  edificio.visible = false;
  ctx.grupo.add(edificio);
  ctx.especiales.edificio = edificio;

  // Los cielos que se abren sobre la virgen.
  const cielos = crearCielos({ x: 12, z: -21, y: altura(12, -21) });
  cielos.visible = false;
  ctx.grupo.add(cielos);
  ctx.especiales.cielos = cielos;

  // La cruz donde es levantado el Cordero.
  const cruz = new THREE.Group();
  const matMadera = new THREE.MeshStandardMaterial({ color: 0x6b4a2c, roughness: 0.9 });
  const poste = new THREE.Mesh(new THREE.BoxGeometry(0.34, 5.2, 0.34), matMadera);
  poste.position.y = 2.6;
  poste.castShadow = true;
  const travesano = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.32, 0.32), matMadera);
  travesano.position.y = 3.9;
  cruz.add(poste, travesano);
  cruz.position.set(-16, altura(-16, -15), -15);
  cruz.visible = false;
  ctx.grupo.add(cruz);
  ctx.especiales.cruz = cruz;
  ctx.obstaculos.push({ tipo: "circulo", x: -16, z: -15, r: 0.5 });

  // El libro que Nefi ve entre los gentiles.
  const atril = new THREE.Group();
  const matPiedra = new THREE.MeshStandardMaterial({ color: 0xd6c2a0, roughness: 0.9 });
  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.66, 1.1, 10), matPiedra);
  pedestal.position.y = 0.55;
  pedestal.castShadow = true;
  const libro = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 0.18, 0.7),
    new THREE.MeshStandardMaterial({ color: 0xd9b24a, roughness: 0.35, metalness: 0.5, emissive: 0x6a4a10, emissiveIntensity: 0.5 })
  );
  libro.position.y = 1.2;
  libro.rotation.x = 0.35;
  const haloLibro = crearBrillo(0xffe9a8, 3.4, 0.6);
  haloLibro.position.y = 1.5;
  atril.add(pedestal, libro, haloLibro);
  atril.position.set(16, altura(16, 14), 14);
  ctx.grupo.add(atril);
  ctx.obstaculos.push({ tipo: "circulo", x: 16, z: 14, r: 0.75 });
  ctx.animados.push((t) => {
    libro.rotation.y = Math.sin(t * 0.6) * 0.2;
  });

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

// El desierto de la Liahona (capitulo 16): el desierto del sur con la
// montana a la que Nefi sube a cazar y el lugar donde entierran a Ismael.
function construirDesiertoLiahona(ctx, datos) {
  construirLiahona(ctx, datos);
  const altura = datos.altura;
  for (let i = 0; i < 7; i++) {
    const x = 19 + (hash(i, 1, 45) - 0.5) * 12;
    const z = 9 + (hash(i, 2, 45) - 0.5) * 12;
    const r = crearRoca({ x, z, escala: 1.6 + hash(i, 3, 45) * 2.4, alto: 1.1, semilla: i + 240, y: altura(x, z) - 0.3 });
    agregar(ctx, r);
  }
  // Nahom: la tumba de Ismael, con su losa.
  const sepulcro = crearRoca({ x: -6, z: 43, escala: 1.2, alto: 0.9, semilla: 77, y: altura(-6, 43) });
  agregar(ctx, sepulcro);
  const losa = crearRoca({ x: -6, z: 45.4, escala: 0.8, alto: 0.5, semilla: 78, y: altura(-6, 45.4) });
  agregar(ctx, losa);
}

// La tierra de Abundancia (capitulo 17): la playa donde se construye el
// barco, con la mina de mineral, la fragua y el monte donde Nefi ora.
function construirCosta(ctx, datos) {
  const altura = datos.altura;
  ctx.grupo.add(crearTerreno({ ancho: 170, fondo: 210, altura, color: colorCosta, segmentos: 110 }));
  const mar = crearAgua({ ancho: 240, fondo: 270, x: -128, z: 0, y: -0.55, color: 0x1f6f8f, segmentos: 34 });
  ctx.grupo.add(mar);
  ctx.animados.push(mar.userData.actualizar);

  // El barco no esta al empezar: aparece cuando el Senor manda construirlo y
  // queda terminado cuando la obra se acaba. Sus obstaculos solo cuentan
  // mientras esta visible.
  const barco = crearBarco({ x: -4, z: 14, y: altura(-4, 14) - 0.2, rot: 0.12, terminado: false, bloquear: true });
  barco.visible = false;
  ctx.grupo.add(barco);
  ctx.especiales.barco = barco;
  const barcoTerminado = crearBarco({ x: -4, z: 14, y: altura(-4, 14) - 0.2, rot: 0.12, terminado: true, bloquear: true });
  barcoTerminado.visible = false;
  ctx.grupo.add(barcoTerminado);
  ctx.especiales.barcoTerminado = barcoTerminado;

  // Las tiendas de las dos familias.
  const tienda = crearTienda({ x: 14, z: -16, ancho: 8, fondo: 6, alto: 3.2, rot: 0.2, color: 0x3f3128 });
  tienda.position.y = altura(14, -16);
  agregar(ctx, tienda);
  const tienda2 = crearTienda({ x: 22, z: -10, ancho: 7, fondo: 5, alto: 2.9, rot: -0.3, color: 0x453629 });
  tienda2.position.y = altura(22, -10);
  agregar(ctx, tienda2);

  // La mina: la roca de donde Nefi saca el mineral, y la fragua con su fuelle.
  const veta = crearRoca({ x: 21.5, z: 15.5, escala: 2.6, alto: 1.2, semilla: 301, y: altura(21.5, 15.5) });
  agregar(ctx, veta);
  const fragua = new THREE.Group();
  const matPiedra = new THREE.MeshStandardMaterial({ color: 0x8a7a66, roughness: 0.95, flatShading: true });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1, 0.5, 10), matPiedra);
  base.position.y = 0.25;
  base.castShadow = true;
  const fuego = crearBrillo(0xff8a3c, 3, 0.8);
  fuego.position.y = 0.9;
  fragua.add(base, fuego);
  fragua.position.set(19, altura(19, 12.5), 12.5);
  ctx.grupo.add(fragua);
  ctx.obstaculos.push({ tipo: "circulo", x: 19, z: 12.5, r: 0.9 });
  const fuelle = new THREE.Mesh(
    new THREE.BoxGeometry(0.7, 0.4, 1.2),
    new THREE.MeshStandardMaterial({ color: 0x7a5a3a, roughness: 0.9 })
  );
  fuelle.position.set(17.6, altura(17.6, 13) + 0.25, 13);
  fuelle.castShadow = true;
  ctx.grupo.add(fuelle);

  const palmeras = [
    [8, -24], [16, -26], [22, -20], [26, -4], [24, 8], [20, 24], [8, 26], [10, 36], [18, 38], [26, 32],
    [28, 16], [6, -34], [14, -36], [22, -32], [28, -24], [24, 38]
  ];
  palmeras.forEach(([x, z], i) => {
    const p = crearPalmera({ x, z, alto: 5 + (i % 3), semilla: i + 280 });
    p.position.y = altura(x, z);
    agregar(ctx, p);
  });
  const rocas = [
    [-6, -20, 1.8], [2, -30, 1.6], [26, -14, 2.4], [28, 6, 2.0], [4, 36, 1.8], [22, 34, 2.6], [-6, 34, 1.4], [12, 12, 1.2]
  ];
  rocas.forEach(([x, z, escala], i) => {
    const r = crearRoca({ x, z, escala, semilla: i + 290, y: altura(x, z) });
    agregar(ctx, r);
  });

  // Los enseres del campamento y las bestias de carga.
  const fardos = [[16, -12, 1], [18, -14, 0.9], [24, -6, 1], [20, -8, 0.85]];
  for (const f of fardos) {
    agregar(ctx, crearFardo({ x: f[0], z: f[1], y: altura(f[0], f[1]), escala: f[2], semilla: Math.round(f[0] + f[1]) }));
  }
  const cestos = [[12, -12, 1], [15, -10, 0.9], [21, -13, 0.95]];
  for (const c of cestos) {
    agregar(ctx, crearCesto({ x: c[0], z: c[1], y: altura(c[0], c[1]), escala: c[2] }));
  }
  const camellos = [[10, -20], [24, -16], [20, -4]];
  for (const c of camellos) {
    const camello = crearCamello({ x: c[0], z: c[1], y: altura(c[0], c[1]), semilla: Math.round(c[0] * 2 + c[1]) });
    agregar(ctx, camello);
  }

  for (const o of datos.oraciones || []) {
    const piedra = crearRoca({ x: o.x, z: o.z, escala: 0.8, alto: 0.6, semilla: 9, y: altura(o.x, o.z) });
    const halo = crearBrillo(0xffe9a8, 2.4, 0.5);
    halo.position.set(o.x, altura(o.x, o.z) + 0.9, o.z);
    ctx.grupo.add(piedra, halo);
    ctx.obstaculos.push({ tipo: "circulo", x: o.x, z: o.z, r: 0.65 });
  }
}

// La travesia (capitulo 18): el barco terminado en mitad del mar. El jugador
// camina por la cubierta; la tempestad empieza oculta y el guion la desata.
function construirMar(ctx, datos) {
  const mar = crearAgua({ ancho: 420, fondo: 420, x: 0, z: 0, y: -0.6, color: 0x1f5f7f, segmentos: 44 });
  ctx.grupo.add(mar);
  ctx.animados.push(mar.userData.actualizar);

  const barco = crearBarco({ x: 0, z: 0, y: 0, rot: 0, terminado: true, alturaCubierta: 1.3 });
  agregar(ctx, barco);

  // La carga del barco: fardos y barriles sobre la cubierta.
  const matCarga = new THREE.MeshStandardMaterial({ color: 0x8a6a42, roughness: 0.9 });
  const carga = [[-3.4, -3.5], [3.4, -5], [-3.5, 0.2], [3.4, 3.5], [0, -12.6], [0, 12.6]];
  carga.forEach(([x, z], i) => {
    const caja = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.7, 0.9), matCarga);
    caja.position.set(x, 1.3 + 0.35, z);
    caja.rotation.y = hash(i, 1, 88) * Math.PI;
    caja.castShadow = true;
    ctx.grupo.add(caja);
    ctx.obstaculos.push({ tipo: "circulo", x, z, r: 0.62 });
  });

  // La tierra prometida, al fondo, hacia la proa.
  for (let i = 0; i < 11; i++) {
    const x = -80 + i * 16 + hash(i, 1, 95) * 6;
    const z = 100 + hash(i, 2, 95) * 14;
    ctx.grupo.add(crearRoca({ x, z, escala: 10 + hash(i, 3, 95) * 8, alto: 0.55, semilla: i + 320, y: -1.4, color: 0x5f8a4a }));
  }
  for (let i = 0; i < 14; i++) {
    const x = -52 + hash(i, 4, 95) * 104;
    const z = 92 + hash(i, 5, 95) * 10;
    const p = crearPalmera({ x, z, alto: 5 + hash(i, 6, 95) * 3, semilla: i + 330 });
    p.position.y = -0.4;
    ctx.grupo.add(p);
  }

  const tormenta = crearTormenta({ y: 0 });
  tormenta.visible = false;
  ctx.grupo.add(tormenta);
  ctx.animados.push(tormenta.userData.actualizar);
  ctx.especiales.tormenta = tormenta;
}

// ---------- La tienda de Lehi por dentro ----------
// El nivel donde se reúne la familia para las pláticas. La lona solo se
// dibuja por dentro: así la cámara, que queda fuera, ve el interior como si
// la tienda estuviera abierta en canal.
function colorTienda(x, z, h, c) {
  const n = ruidoFbm(x * 0.14, z * 0.14, 141, 2);
  c.copy(ARENA).lerp(ARENA_OSCURA, Math.min(1, Math.max(0, (z - 6) / 30)));
  c.multiplyScalar(0.9 + n * 0.2);
}

// Un paño de lona con sus esquinas, vistas desde dentro de la tienda.
function lonaGeo(esquinas) {
  const geo = new THREE.BufferGeometry();
  const posiciones = [];
  for (const e of esquinas) posiciones.push(...e);
  geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(posiciones), 3));
  const uvs = esquinas.length === 4 ? [0, 0, 1, 0, 1, 1, 0, 1] : [0, 0, 1, 0, 0.5, 1];
  geo.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(uvs), 2));
  geo.setIndex(esquinas.length === 4 ? [0, 1, 2, 0, 2, 3] : [0, 1, 2]);
  geo.computeVertexNormals();
  return geo;
}

function construirTienda(ctx, datos, opciones = {}) {
  const altura = datos.altura;
  ctx.grupo.add(crearTerreno({ ancho: 170, fondo: 170, altura, color: colorTienda, segmentos: 64 }));

  const W = 9; // medio ancho
  const D = 6; // medio fondo
  const H = 2.5; // altura de las paredes
  const R = 4.9; // altura de la cumbrera
  const PUERTA = 1.7; // medio ancho de la puerta

  // La lona: tejida a franjas, como las tiendas de pelo de cabra.
  const lienzo = document.createElement("canvas");
  lienzo.width = 64;
  lienzo.height = 64;
  const g = lienzo.getContext("2d");
  g.fillStyle = "#6b4f36";
  g.fillRect(0, 0, 64, 64);
  g.fillStyle = "#8a6a48";
  g.fillRect(0, 6, 64, 14);
  g.fillRect(0, 40, 64, 10);
  g.fillStyle = "#3d2c1f";
  g.fillRect(0, 28, 64, 4);
  g.fillRect(0, 58, 64, 6);
  const textura = new THREE.CanvasTexture(lienzo);
  textura.wrapS = THREE.RepeatWrapping;
  textura.wrapT = THREE.RepeatWrapping;
  textura.repeat.set(6, 3);
  textura.colorSpace = THREE.SRGBColorSpace;
  const matLona = new THREE.MeshStandardMaterial({ map: textura, roughness: 1 });

  // Los paños: los dos faldones del techo, las paredes y los hastiales. La
  // entrada queda abierta en la pared del frente.
  const panos = [
    [[-W, H, -D], [W, H, -D], [W, R, 0], [-W, R, 0]],
    [[W, H, D], [-W, H, D], [-W, R, 0], [W, R, 0]],
    [[-W, 0, -D], [W, 0, -D], [W, H, -D], [-W, H, -D]],
    [[-W, 0, D], [-W, 0, -D], [-W, H, -D], [-W, H, D]],
    [[W, 0, -D], [W, 0, D], [W, H, D], [W, H, -D]],
    [[-PUERTA, 0, D], [-W, 0, D], [-W, H, D], [-PUERTA, H, D]],
    [[W, 0, D], [PUERTA, 0, D], [PUERTA, H, D], [W, H, D]],
    [[-W, H, D], [-W, H, -D], [-W, R, 0]],
    [[W, H, -D], [W, H, D], [W, R, 0]]
  ];
  for (const esquinas of panos) ctx.grupo.add(new THREE.Mesh(lonaGeo(esquinas), matLona));

  // El maderamen: los postes de las esquinas, los dos del centro y la cumbrera.
  const matMadera = new THREE.MeshStandardMaterial({ color: 0x5a4028, roughness: 0.9 });
  const poste = (x, z, alto, r = 0.09) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.85, r, alto, 8), matMadera);
    m.position.set(x, alto / 2, z);
    m.castShadow = true;
    ctx.grupo.add(m);
    ctx.obstaculos.push({ tipo: "circulo", x, z, r: r + 0.12 });
  };
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) poste(sx * (W - 0.15), sz * (D - 0.15), H);
  }
  poste(-5.6, 0, R, 0.11);
  poste(5.6, 0, R, 0.11);
  const cumbrera = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, W * 2, 8), matMadera);
  cumbrera.rotation.z = Math.PI / 2;
  cumbrera.position.set(0, R - 0.06, 0);
  ctx.grupo.add(cumbrera);
  const dintel = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, PUERTA * 2 + 0.3, 8), matMadera);
  dintel.rotation.z = Math.PI / 2;
  dintel.position.set(0, H - 0.05, D);
  ctx.grupo.add(dintel);

  // El suelo: una estera grande, la alfombra donde se reúne la familia y otra
  // más pequeña encima.
  ctx.grupo.add(crearAlfombra({ x: 0, z: 0, y: 0, ancho: W * 2 - 0.8, fondo: D * 2 - 0.8, color: 0x9a7b55 }));
  ctx.grupo.add(crearAlfombra({ x: 0, z: -0.9, y: 0.03, ancho: 7.6, fondo: 4.8, color: 0x8c3b32 }));
  ctx.grupo.add(crearAlfombra({ x: 0, z: -0.9, y: 0.06, ancho: 4.6, fondo: 2.6, color: 0x3b5a8c }));

  // El atril bajo donde Lehi guarda las planchas de bronce (desde el capítulo 5).
  const atril = new THREE.Group();
  const tabla = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.07, 0.8), matMadera);
  tabla.position.y = 0.5;
  tabla.rotation.x = -0.3;
  tabla.castShadow = true;
  atril.add(tabla);
  for (const [dx, dz] of [[-0.5, -0.3], [0.5, -0.3], [-0.5, 0.3], [0.5, 0.3]]) {
    const pata = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.5, 0.08), matMadera);
    pata.position.set(dx, 0.25, dz);
    atril.add(pata);
  }
  atril.position.set(1.7, 0, -3.9);
  atril.rotation.y = -0.5;
  ctx.grupo.add(atril);
  ctx.obstaculos.push({ tipo: "circulo", x: 1.7, z: -3.9, r: 0.6 });
  if (opciones.planchas) {
    const planchas = crearPlanchas({ x: 0, z: 0.02, y: 0.5 });
    planchas.rotation.x = -0.3;
    atril.add(planchas);
  }

  // Un candil de aceite: la luz tibia de la tienda.
  const candil = new THREE.Group();
  const pie = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.14, 1.3, 8), matMadera);
  pie.position.y = 0.65;
  const cuenco = new THREE.Mesh(
    new THREE.SphereGeometry(0.2, 10, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: 0x9c6a3c, roughness: 0.6, metalness: 0.3, side: THREE.DoubleSide })
  );
  cuenco.position.y = 1.42;
  const llama = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.24, 6), new THREE.MeshBasicMaterial({ color: 0xffc46b, fog: false }));
  llama.position.y = 1.52;
  const luz = new THREE.PointLight(0xffb060, 16, 16, 1.7);
  luz.position.y = 1.6;
  const halo = crearBrillo(0xffa64a, 2.6, 0.5);
  halo.position.y = 1.55;
  candil.add(pie, cuenco, llama, luz, halo);
  candil.position.set(-1.9, 0, -4.5);
  ctx.grupo.add(candil);
  ctx.obstaculos.push({ tipo: "circulo", x: -1.9, z: -4.5, r: 0.3 });
  ctx.animados.push((t) => {
    const f = 0.88 + Math.sin(t * 9) * 0.07 + Math.sin(t * 21) * 0.05;
    luz.intensity = 16 * f;
    llama.scale.set(1, 0.85 + f * 0.3, 1);
  });

  // Los enseres de la familia, contra las paredes.
  for (const [x, z, escala] of [[-7.6, -4.7, 1], [-6.5, -5.0, 0.8], [7.6, -4.7, 1], [6.6, -5.0, 0.85]]) {
    agregar(ctx, crearJarra({ x, z, y: 0, escala }));
    ctx.obstaculos.push({ tipo: "circulo", x, z, r: 0.42 * escala });
  }
  for (const [x, z, escala] of [[-7.8, 2.6, 1], [7.9, 2.4, 0.9]]) {
    agregar(ctx, crearCesto({ x, z, y: 0, escala }));
    ctx.obstaculos.push({ tipo: "circulo", x, z, r: 0.45 * escala });
  }
  for (const [x, z, escala] of [[-7.9, -1.2, 1], [7.9, -1.4, 0.9]]) {
    agregar(ctx, crearFardo({ x, z, y: 0, escala, semilla: Math.round(x * 3 + z) }));
    ctx.obstaculos.push({ tipo: "circulo", x, z, r: 0.5 * escala });
  }
}

// ---------- Los mundos de los capitulos 19 a 22 ----------

// La paleta de los mundos nuevos: la piedra blanca del santuario, la uva de
// la vina, la nieve de las cumbres y la arena del juicio.
const PIEDRA_BLANCA = C(0xe4dcc4);
const NIEVE = C(0xf4f6f8);
const UVA = C(0x6a4a7a);
const VINO = C(0x4a2a4a);

// Un templo grande de piedra: un basamento, columnas y una cornisa de oro.
function crearTemplo(x, z, y, escala = 1) {
  const grupo = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: 0xe0d7bd, roughness: 0.86 });
  const matOro = new THREE.MeshStandardMaterial({ color: 0xc9a24a, roughness: 0.4, metalness: 0.55 });
  const basamento = new THREE.Mesh(new THREE.BoxGeometry(20 * escala, 1.4, 14 * escala), mat);
  basamento.position.y = 0.7;
  basamento.castShadow = true;
  basamento.receiveShadow = true;
  grupo.add(basamento);
  const cuerpo = new THREE.Mesh(new THREE.BoxGeometry(15 * escala, 6.5 * escala, 10 * escala), mat);
  cuerpo.position.y = 4.6 * escala;
  cuerpo.castShadow = true;
  grupo.add(cuerpo);
  for (let i = 0; i < 6; i++) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.42 * escala, 0.5 * escala, 6 * escala, 10), mat);
    col.position.set((i - 2.5) * 3.1 * escala, 4.4 * escala, 7.2 * escala);
    col.castShadow = true;
    grupo.add(col);
  }
  const cornisa = new THREE.Mesh(new THREE.BoxGeometry(16 * escala, 0.5 * escala, 11 * escala), matOro);
  cornisa.position.y = 8 * escala;
  grupo.add(cornisa);
  const remate = new THREE.Mesh(new THREE.ConeGeometry(1.1 * escala, 2.4 * escala, 8), matOro);
  remate.position.y = 9.3 * escala;
  grupo.add(remate);
  grupo.position.set(x, y, z);
  // Solo el cuerpo del templo es obstaculo: el portico se puede rodear.
  grupo.userData.obstaculos = [
    { tipo: "caja", minX: x - 7.6 * escala, maxX: x + 7.6 * escala, minZ: z - 5.1 * escala, maxZ: z + 5.1 * escala }
  ];
  return grupo;
}

// La muralla de la ciudad de Dios, con sus torres.
function crearMurallaCiudad(x, z, y, ancho = 30) {
  const grupo = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: 0xd8cbb0, roughness: 0.9 });
  const trozo = (cx, cz, w, h) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 1.6), mat);
    m.position.set(cx, h / 2, cz);
    m.castShadow = true;
    grupo.add(m);
  };
  const alto = 5.4;
  trozo(0, 0, ancho, alto);
  trozo(-ancho / 2 - 8, 0, 16, alto);
  trozo(ancho / 2 + 8, 0, 16, alto);
  for (const cx of [-ancho / 2 - 8, ancho / 2 + 8]) {
    const t = new THREE.Mesh(new THREE.BoxGeometry(4.4, alto + 2.6, 4.4), mat);
    t.position.set(cx, (alto + 2.6) / 2, 0);
    t.castShadow = true;
    grupo.add(t);
  }
  grupo.position.set(x, y, z);
  grupo.userData.obstaculos = [
    { tipo: "caja", minX: x - ancho / 2 - 10, maxX: x - ancho / 2 - 6, minZ: z - 1, maxZ: z + 1 },
    { tipo: "caja", minX: x + ancho / 2 + 6, maxX: x + ancho / 2 + 10, minZ: z - 1, maxZ: z + 1 },
    { tipo: "caja", minX: x - ancho / 2, maxX: x + ancho / 2, minZ: z - 1, maxZ: z + 1 }
  ];
  return grupo;
}

// El color del suelo del santuario: piedra clara y cumbres nevadas al fondo.
function colorSantuario(x, z, h, c) {
  const n = ruidoFbm(x * 0.13, z * 0.13, 211, 3);
  c.copy(PIEDRA_BLANCA).lerp(PIEDRA, Math.min(1, Math.max(0, (Math.abs(z) - 12) / 26)));
  const explanada = Math.exp(-((x * x) / (2 * 15 * 15) + ((z + 22) * (z + 22)) / (2 * 12 * 12)));
  c.lerp(PIEDRA_BLANCA, Math.min(0.9, explanada * 0.9));
  const camino = Math.exp(-(x * x) / (2 * 4.2 * 4.2)) * Math.exp(-Math.pow(z - 12, 2) / (2 * 16 * 16));
  c.lerp(CAMINO, Math.min(0.75, camino * 0.85));
  if (z < -26) c.lerp(NIEVE, Math.min(0.85, (-26 - z) / 12));
  c.multiplyScalar(0.92 + n * 0.18);
}

// La ladera de la vina: cepas en hileras, tierra rojiza y el camino del lagar.
function colorVina(x, z, h, c) {
  const n = ruidoFbm(x * 0.12, z * 0.12, 223, 3);
  c.copy(TIERRA).lerp(VERDE_OSCURO, Math.min(0.75, Math.max(0, (h - 1) / 5)));
  const hilera = Math.abs(Math.sin(x * 0.5));
  if (x > -25 && x < -8 && z > -8 && z < 16) c.lerp(VERDE, Math.min(0.7, hilera * 0.8));
  const camino = Math.exp(-((x - 8) * (x - 8)) / (2 * 3.4 * 3.4)) * Math.exp(-Math.pow(z + 4, 2) / (2 * 18 * 18));
  c.lerp(CAMINO, Math.min(0.8, camino * 0.9));
  c.multiplyScalar(0.9 + n * 0.2);
}

// Las montanas: roca gris, hierba en el valle y nieve en las cumbres.
function colorMontes(x, z, h, c) {
  const n = ruidoFbm(x * 0.12, z * 0.12, 229, 3);
  c.copy(VERDE).lerp(PIEDRA, Math.min(1, Math.max(0, (h - 2) / 12)));
  if (h > 16) c.lerp(NIEVE, Math.min(0.9, (h - 16) / 10));
  const camino = Math.exp(-(x * x) / (2 * 3 * 3)) * Math.exp(-(z * z) / (2 * 18 * 18));
  c.lerp(CAMINO, Math.min(0.8, camino * 0.9));
  c.multiplyScalar(0.9 + n * 0.2);
}

// Las islas: arena clara en la orilla y mar profundo alrededor.
function colorIslas(x, z, h, c) {
  const n = ruidoFbm(x * 0.12, z * 0.12, 233, 3);
  const d = Math.hypot(x, z);
  if (d < 15) c.copy(VERDE);
  else if (d < 21) c.copy(ARENA);
  else c.copy(MAR_ARENA);
  if (h < -0.4) c.lerp(MAR_ARENA, Math.min(1, (-0.4 - h) * 1.4));
  const promision = Math.exp(-((x * x) / (2 * 17 * 17) + ((z - 40) * (z - 40)) / (2 * 9 * 9)));
  c.lerp(VERDE_OSCURO, Math.min(0.9, promision * 0.95));
  c.multiplyScalar(0.92 + n * 0.18);
}

// El gran juicio: la explanada de piedra delante del templo.
function colorJuicio(x, z, h, c) {
  const n = ruidoFbm(x * 0.11, z * 0.11, 241, 3);
  c.copy(ARENA).lerp(
    PIEDRA_BLANCA,
    Math.min(0.85, Math.exp(-((x * x) / (2 * 18 * 18) + ((z + 2) * (z + 2)) / (2 * 13 * 13))))
  );
  const camino = Math.exp(-(x * x) / (2 * 4 * 4));
  c.lerp(CAMINO, Math.min(0.6, camino * 0.7));
  if (z < -24) c.lerp(PIEDRA, Math.min(0.8, (-24 - z) / 12));
  c.multiplyScalar(0.92 + n * 0.18);
}

// El lugar de oración de cada escena: una piedra con su halo.
function ponerOracion(ctx, datos, altura) {
  for (const o of datos.oraciones || []) {
    const piedra = crearRoca({ x: o.x, z: o.z, escala: 0.8, alto: 0.6, semilla: 9, y: altura(o.x, o.z) });
    const halo = crearBrillo(0xffe9a8, 2.4, 0.5);
    halo.position.set(o.x, altura(o.x, o.z) + 0.9, o.z);
    ctx.grupo.add(piedra, halo);
    ctx.obstaculos.push({ tipo: "circulo", x: o.x, z: o.z, r: 0.65 });
  }
}

// El santuario (capitulo 19): el tabernaculo en la loma, las planchas sobre
// el altar, el arbol de la vida y las cumbres encalificadas.
function construirSantuario(ctx, datos) {
  const altura = datos.altura;
  ctx.grupo.add(crearTerreno({ ancho: 230, fondo: 230, altura, color: colorSantuario, segmentos: 112 }));

  agregar(ctx, crearTemplo(0, -24, altura(0, -24), 1));

  for (let i = 0; i < 5; i++) {
    const z = -9 + i * 1.7;
    ctx.grupo.add(crearEscalera({ x: 0, z, y: altura(0, z), ancho: 11, alto: 0.55, fondo: 1.5 }));
  }

  const altar = crearAltar({ x: -9, z: -12 });
  altar.position.y = altura(-9, -12);
  agregar(ctx, altar);
  const planchas = crearPlanchas({ x: -9, z: -12, y: altura(-9, -12) + 1.1 });
  ctx.grupo.add(planchas);

  const arbol = crearArbolVida({ x: 17, z: -9, y: altura(17, -9) });
  ctx.grupo.add(arbol);
  ctx.animados.push(arbol.userData.actualizar);
  ctx.obstaculos.push(...arbol.userData.obstaculos);
  ctx.especiales.arbol = arbol;

  for (let i = 0; i < 14; i++) {
    const x = -46 + i * 7 + hash(i, 1, 211) * 5;
    const z = -46 - hash(i, 2, 211) * 14;
    agregar(ctx, crearRoca({
      x,
      z,
      escala: 7 + hash(i, 3, 211) * 6,
      alto: 0.6,
      semilla: i + 300,
      y: altura(x, z) - 1,
      color: 0xeef2f6
    }));
  }
  for (let i = 0; i < 14; i++) {
    const x = -28 + hash(i, 1, 212) * 56;
    const z = 14 + hash(i, 2, 212) * 16;
    const p = crearPalmera({ x, z, alto: 4.5 + hash(i, 3, 212) * 2, semilla: i + 310 });
    p.position.y = altura(x, z);
    agregar(ctx, p);
  }
  for (let i = 0; i < 46; i++) {
    const x = -32 + hash(i, 1, 213) * 64;
    const z = -34 + hash(i, 2, 213) * 64;
    ctx.grupo.add(crearHierba({ x, z, y: altura(x, z), escala: 0.9, semilla: i + 320 }));
  }
  ponerOracion(ctx, datos, altura);
}

// La vina del Senor (capitulo 20): las hileras de vides, la torre, el
// lagar, la fuente de las aguas de vida y los doce apostoles.
function construirVina(ctx, datos) {
  const altura = datos.altura;
  ctx.grupo.add(crearTerreno({ ancho: 230, fondo: 230, altura, color: colorVina, segmentos: 112 }));

  for (let fila = 0; fila < 9; fila++) {
    for (let col = 0; col < 7; col++) {
      const x = -24 + col * 2.4;
      const z = -6 + fila * 2.6;
      ctx.grupo.add(
        crearArbusto({
          x,
          z,
          y: altura(x, z),
          escala: 0.85 + hash(col, fila, 223) * 0.3,
          semilla: fila * 10 + col,
          color: 0x4f7a38
        })
      );
    }
  }

  const matTorre = new THREE.MeshStandardMaterial({ color: 0xd6c2a0, roughness: 0.88 });
  const torre = new THREE.Group();
  const cuerpo = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.2, 9, 12), matTorre);
  cuerpo.position.y = 4.5;
  cuerpo.castShadow = true;
  const remate = new THREE.Mesh(new THREE.ConeGeometry(3.1, 3.2, 12), matTorre);
  remate.position.y = 10.5;
  torre.add(cuerpo, remate);
  torre.position.set(0, altura(0, -26), -26);
  ctx.grupo.add(torre);
  ctx.obstaculos.push({ tipo: "circulo", x: 0, z: -26, r: 3.2 });

  const lagar = new THREE.Group();
  const piedraLagar = new THREE.Mesh(
    new THREE.CylinderGeometry(2.2, 2.4, 1.1, 14),
    new THREE.MeshStandardMaterial({ color: 0xbfae92, roughness: 0.92 })
  );
  piedraLagar.position.y = 0.55;
  piedraLagar.castShadow = true;
  const rueda = new THREE.Mesh(
    new THREE.CylinderGeometry(1.5, 1.5, 0.5, 16),
    new THREE.MeshStandardMaterial({ color: 0x8a6a44, roughness: 0.9 })
  );
  rueda.rotation.z = Math.PI / 2;
  rueda.position.set(3, 1.4, 0);
  rueda.castShadow = true;
  lagar.add(piedraLagar, rueda);
  lagar.position.set(11, altura(11, -6), -6);
  ctx.grupo.add(lagar);
  ctx.obstaculos.push({ tipo: "circulo", x: 11, z: -6, r: 2.3 });

  const fuente = crearAgua({ ancho: 18, fondo: 18, x: 3, z: 24, y: altura(3, 24) - 0.2, color: 0x3fa8c8, segmentos: 24 });
  ctx.grupo.add(fuente);
  ctx.animados.push(fuente.userData.actualizar);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    agregar(ctx, crearRoca({
      x: 3 + Math.cos(a) * 4.6,
      z: 24 + Math.sin(a) * 4.6,
      escala: 0.9,
      alto: 0.8,
      semilla: i + 330,
      y: altura(3, 24) + 0.1
    }));
  }

  const vara = crearBarraHierro({
    puntos: [
      [-30, 12],
      [-18, 2],
      [-8, -8],
      [0, -18]
    ],
    altura
  });
  ctx.grupo.add(vara);
  ctx.especiales.barra = vara;

  for (let i = 0; i < 6; i++) {
    const x = -26 + (i % 3) * 2.8;
    const z = -4 + Math.floor(i / 3) * 2.8;
    const b = crearBanco({ x, z, rot: 0.2, largo: 1.6 });
    b.position.y = altura(x, z);
    agregar(ctx, b);
  }

  for (let i = 0; i < 16; i++) {
    const x = (i % 2 === 0 ? -1 : 1) * (26 + hash(i, 1, 224) * 10);
    const z = -32 + hash(i, 2, 224) * 64;
    agregar(ctx, crearRoca({ x, z, escala: 0.6 + hash(i, 3, 224) * 1.6, semilla: i + 340, y: altura(x, z) }));
  }
  ponerOracion(ctx, datos, altura);
}

// Las montanas que se levantan (final del capitulo 19): el valle entre dos
// cordilleras y las cumbres que el Senor toca.
function construirMontes(ctx, datos) {
  const altura = datos.altura;
  ctx.grupo.add(crearTerreno({ ancho: 230, fondo: 230, altura, color: colorMontes, segmentos: 120 }));

  for (let i = 0; i < 18; i++) {
    const x = -52 + i * 6 + hash(i, 1, 229) * 5;
    const z = -40 - hash(i, 2, 229) * 12;
    agregar(ctx, crearRoca({
      x,
      z,
      escala: 8 + hash(i, 3, 229) * 6,
      alto: 0.6,
      semilla: i + 390,
      y: altura(x, z) - 1,
      color: 0xeef2f6
    }));
  }
  for (let i = 0; i < 22; i++) {
    const lado = i % 2 === 0 ? -1 : 1;
    const x = lado * (26 + hash(i, 1, 230) * 14);
    const z = -30 + hash(i, 2, 230) * 58;
    agregar(ctx, crearRoca({
      x,
      z,
      escala: 3 + hash(i, 3, 230) * 4,
      alto: 1.1,
      semilla: i + 400,
      y: altura(x, z) - 0.6,
      color: 0x9c9080
    }));
  }
  const voz = crearBrillo(0xfff2c8, 12, 0.35);
  voz.position.set(0, altura(0, 4) + 9, 4);
  ctx.grupo.add(voz);
  ctx.animados.push((t) => {
    voz.material.opacity = 0.22 + Math.abs(Math.sin(t * 0.5)) * 0.2;
  });
  ctx.especiales.voz = voz;

  for (let i = 0; i < 40; i++) {
    const x = -22 + hash(i, 1, 231) * 44;
    const z = -18 + hash(i, 2, 231) * 44;
    ctx.grupo.add(crearHierba({ x, z, y: altura(x, z), escala: 0.9, semilla: i + 410 }));
  }
  ponerOracion(ctx, datos, altura);
}

// Las islas del mar (capitulo 21): la isla, el mar abierto y la tierra
// de promision al otro lado del agua.
function construirIslas(ctx, datos) {
  const altura = datos.altura;
  ctx.grupo.add(crearTerreno({ ancho: 240, fondo: 240, altura, color: colorIslas, segmentos: 120 }));

  const mar = crearAgua({ ancho: 240, fondo: 240, x: 0, z: 0, y: -0.55, color: 0x1f6f8f, segmentos: 40 });
  ctx.grupo.add(mar);
  ctx.animados.push(mar.userData.actualizar);

  for (let i = 0; i < 14; i++) {
    const x = -26 + i * 4 + hash(i, 1, 233) * 4;
    const z = 38 + hash(i, 2, 233) * 8;
    const p = crearPalmera({ x, z, alto: 5 + hash(i, 3, 233) * 2, semilla: i + 420 });
    p.position.y = altura(x, z);
    agregar(ctx, p);
  }
  for (let i = 0; i < 8; i++) {
    const x = -22 + i * 6 + hash(i, 1, 234) * 4;
    const z = 46 + hash(i, 2, 234) * 6;
    agregar(ctx, crearRoca({
      x,
      z,
      escala: 3 + hash(i, 3, 234) * 3,
      alto: 0.7,
      semilla: i + 430,
      y: altura(x, z) - 0.6,
      color: 0x5f8a4a
    }));
  }

  agregar(ctx, crearTemplo(13, -9, altura(13, -9), 0.55));

  // La voz del Señor que llama a las islas del mar.
  const voz = crearBrillo(0xfff2c8, 13, 0.35);
  voz.position.set(0, altura(0, 4) + 10, 4);
  ctx.grupo.add(voz);
  ctx.animados.push((t) => {
    voz.material.opacity = 0.2 + Math.abs(Math.sin(t * 0.45)) * 0.2;
  });
  ctx.especiales.voz = voz;

  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    const x = Math.cos(a) * 17;
    const z = Math.sin(a) * 17;
    agregar(ctx, crearRoca({ x, z, escala: 0.8 + hash(i, 1, 235) * 1.4, alto: 0.7, semilla: i + 440, y: altura(x, z) }));
  }
  for (let i = 0; i < 30; i++) {
    const x = -14 + hash(i, 1, 236) * 28;
    const z = -12 + hash(i, 2, 236) * 24;
    ctx.grupo.add(crearHierba({ x, z, y: altura(x, z), escala: 0.9, semilla: i + 450 }));
  }
  ponerOracion(ctx, datos, altura);
}

// El gran juicio (capitulo 22): la explanada delante del templo, la vara
// de hierro, los resucitados y la gran vid.
function construirJuicio(ctx, datos) {
  const altura = datos.altura;
  ctx.grupo.add(crearTerreno({ ancho: 240, fondo: 240, altura, color: colorJuicio, segmentos: 120 }));

  agregar(ctx, crearTemplo(0, -28, altura(0, -28), 1.2));

  const vara = crearBarraHierro({
    puntos: [
      [-18, 8],
      [-8, 0],
      [2, -8],
      [12, -16]
    ],
    altura
  });
  ctx.grupo.add(vara);
  ctx.especiales.barra = vara;

  for (let i = 0; i < 16; i++) {
    const x = -18 + (i % 8) * 2.6;
    const z = -8 + Math.floor(i / 8) * 3;
    const luz = crearBrillo(0xdfe8ff, 1.6, 0.5);
    luz.position.set(x, altura(x, z) + 1, z);
    ctx.grupo.add(luz);
    ctx.animados.push((t) => {
      luz.material.opacity = 0.3 + Math.abs(Math.sin(t * 0.8 + i)) * 0.2;
    });
  }

  const vid = crearArbolFruta({ x: -5, z: 13, y: altura(-5, 13), semilla: 77 });
  agregar(ctx, vid);
  ctx.especiales.vid = vid;

  for (let i = 0; i < 16; i++) {
    const x = (i % 2 === 0 ? -1 : 1) * (24 + hash(i, 1, 242) * 12);
    const z = -30 + hash(i, 2, 242) * 60;
    agregar(ctx, crearRoca({ x, z, escala: 0.7 + hash(i, 3, 242) * 1.8, semilla: i + 490, y: altura(x, z) }));
  }
  ponerOracion(ctx, datos, altura);
}

export function construirEscena(clave, opciones = {}) {
  const datos = ESCENAS[clave];
  if (!datos) throw new Error("Escena desconocida: " + clave);
  const ctx = { grupo: new THREE.Group(), obstaculos: [], animados: [], especiales: {} };
  if (datos.base === "ciudad") construirCiudad(ctx, datos, { noche: !!opciones.noche, sinEscaleras: clave === "ciudad1" });
  else if (datos.base === "desierto") construirDesierto(ctx, datos);
  else if (datos.base === "valle") construirValle(ctx, datos);
  else if (datos.base === "liahona") construirLiahona(ctx, datos);
  else if (datos.base === "arbol") construirArbol(ctx, datos);
  else if (datos.base === "campamento") construirCampamento(ctx, datos);
  else if (datos.base === "desiertoSur") construirDesiertoSur(ctx, datos);
  else if (datos.base === "casaIsmael") construirCasaIsmael(ctx, datos);
  else if (datos.base === "vision") construirVision(ctx, datos);
  else if (datos.base === "visionNefi") construirVisionNefi(ctx, datos);
  else if (datos.base === "desiertoLiahona") construirDesiertoLiahona(ctx, datos);
  else if (datos.base === "costa") construirCosta(ctx, datos);
  else if (datos.base === "mar") construirMar(ctx, datos);
  else if (datos.base === "santuario") construirSantuario(ctx, datos);
  else if (datos.base === "vina") construirVina(ctx, datos);
  else if (datos.base === "montes") construirMontes(ctx, datos);
  else if (datos.base === "islas") construirIslas(ctx, datos);
  else if (datos.base === "juicio") construirJuicio(ctx, datos);
  else if (datos.base === "tienda") construirTienda(ctx, datos, { planchas: !!opciones.planchas });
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
