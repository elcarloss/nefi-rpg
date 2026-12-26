// Mapa de cada escena: límites, zonas, posiciones de personajes y alturas del terreno.
import { ruidoFbm } from "../motor/ruido.js";

export function alturaCiudad(x, z) {
  const base = ruidoFbm(x * 0.06, z * 0.06, 11, 2) * 0.22 - 0.11;
  if (z < -12) return base * 0.4;
  const d = Math.max(0, z + 12);
  const dunas = Math.min(1, d / 46) * (ruidoFbm(x * 0.045, z * 0.045, 5, 3) - 0.45) * 1.6;
  const colinas = Math.max(0, z - 46) * 0.14;
  return base + dunas + colinas;
}

// Las afueras de Jerusalen, donde esta la casa de Ismael (capitulo 7).
// Terreno casi llano: la casa, el patio y el camino se levantan sin desniveles.
export function alturaCasaIsmael(x, z) {
  return ruidoFbm(x * 0.06, z * 0.06, 11, 2) * 0.22 - 0.11;
}

export function alturaDesierto(x, z) {
  const mar = Math.max(0, -14 - x) * 0.14;
  const plano = Math.exp(-(x * x) / (2 * 5 * 5));
  const dunas = (ruidoFbm(x * 0.04, z * 0.04, 3, 3) - 0.45) * 3.4 * (0.2 + 0.8 * (1 - plano));
  const sierra = Math.max(0, x - 15) * 0.1;
  return mar + dunas + sierra;
}

export function alturaValle(x, z) {
  const zRio = 3 * Math.sin(x * 0.06);
  const d = Math.abs(z - zRio);
  // El río Lamán: un cauce ancho de fondo plano y orillas marcadas. La curva
  // sexta da un lecho llano y pendientes claras: el agua se ve como agua, y
  // no como una raya de arena.
  const canal = -3.1 * Math.exp(-Math.pow(d / 5.4, 6));
  const subida = Math.min(1, Math.max(0, (d - 9) / 26));
  const colinas = subida * (ruidoFbm(x * 0.035, z * 0.035, 8, 3) * 5.5 + Math.max(0, d - 24) * 0.16);
  const mar = Math.max(0, -40 - x) * 0.12;
  return canal + colinas + mar;
}

export function alturaLiahona(x, z) {
  const base = ruidoFbm(x * 0.03, z * 0.03, 61, 3) - 0.45;
  const camino = Math.exp(-(x * x) / (2 * 5.5 * 5.5));
  const dunas = base * 3.0 * (0.25 + 0.75 * (1 - camino));
  const surco = -1.1 * Math.exp(-Math.pow(x - 1.5, 2) / (2 * 4 * 4));
  const mar = Math.max(0, -16 - x) * 0.16;
  return dunas + surco + mar;
}

// El campamento del valle de Lemuel, ampliado para los capitulos 5 y 6.
// Tiene una explanada llana junto al rio para el altar y las tiendas, y una
// zona deeacute;rboles de fruta al este (capitulo 8).
export function alturaCampamento(x, z) {
  const zRio = 3.2 * Math.sin(x * 0.055);
  const d = Math.abs(z - zRio);
  // El mismo río del capítulo 2, con el cauce ancho y las orillas marcadas.
  const canal = -3.1 * Math.exp(-Math.pow(d / 5.4, 6));
  const subida = Math.min(1, Math.max(0, (d - 8) / 24));
  const colinas = subida * (ruidoFbm(x * 0.034, z * 0.034, 91, 3) * 5.8 + Math.max(0, d - 24) * 0.17);
  // Explanada llana donde se levanta el campamento: centro del valle.
  const explanada = Math.exp(-((x * x) / (2 * 13 * 13) + ((z + 15) * (z + 15)) / (2 * 11 * 11)));
  const plano = canal + colinas * (1 - explanada * 0.82);
  const mar = Math.max(0, -42 - x) * 0.12;
  return plano + mar;
}

// El desierto del sur, en el trayecto hacia la tienda de Ismael.
// Dunas mas suaves y un camino marcado entre las primeras colinas.
export function alturaDesiertoSur(x, z) {
  const base = ruidoFbm(x * 0.032, z * 0.032, 101, 3) - 0.45;
  const camino = Math.exp(-(x * x) / (2 * 5.2 * 5.2));
  const dunas = base * 3.1 * (0.25 + 0.75 * (1 - camino));
  const surco = -1.15 * Math.exp(-Math.pow(x - 1.5, 2) / (2 * 4 * 4));
  const mar = Math.max(0, -17 - x) * 0.16;
  const sierra = Math.max(0, x - 16) * 0.11;
  return dunas + surco + mar + sierra;
}

// El valle de la vision, donde Nefi ve el arbol de la vida y el rio.
// El arbol se alza en una loma central y el rio lo rodea.
export function alturaVision(x, z) {
  const zRio = 3.6 * Math.sin(x * 0.052);
  const d = Math.abs(z - zRio);
  const canal = -1.6 * Math.exp(-(d * d) / (2 * 3.5 * 3.5));
  const subida = Math.min(1, Math.max(0, (d - 7) / 22));
  const colinas = subida * (ruidoFbm(x * 0.03, z * 0.03, 111, 3) * 6.4 + Math.max(0, d - 24) * 0.18);
  // Loma donde crece el arbol de la vida.
  const loma = 2.2 * Math.exp(-((x * x) / (2 * 10 * 10) + ((z + 13) * (z + 13)) / (2 * 10 * 10)));
  // Sendero estrecho que cruza el vapor de tinieblas, al oeste.
  const sendero = -0.5 * Math.exp(-Math.pow(x + 13, 2) / (2 * 3.2 * 3.2));
  return canal + colinas + loma + sendero;
}

export function alturaArbol(x, z) {
  const zRio = 3.4 * Math.sin(x * 0.055);
  const d = Math.abs(z - zRio);
  const canal = -1.5 * Math.exp(-(d * d) / (2 * 3.4 * 3.4));
  const subida = Math.min(1, Math.max(0, (d - 8) / 24));
  const colinas = subida * (ruidoFbm(x * 0.032, z * 0.032, 71, 3) * 6.2 + Math.max(0, d - 26) * 0.18);
  const loma = 1.9 * Math.exp(-(x * x + (z + 12) * (z + 12)) / (2 * 11 * 11));
  return canal + colinas + loma;
}

// La vision de Nefi (capitulos 11 a 14): el mismo valle del arbol, con la
// montana donde Nefi es arrebatado en el Espiritu y, al sur, el mar desde
// donde se ve la tierra de promision.
export function alturaVisionNefi(x, z) {
  const base = alturaVision(x, z);
  const montana = 7.5 * Math.exp(-((x * x) / (2 * 8 * 8) + ((z + 46) * (z + 46)) / (2 * 6 * 6)));
  if (z < 20) return base + montana;
  const t = Math.min(1, (z - 20) / 14);
  return (base + montana) * (1 - t) - 1.7 * t;
}

// El desierto de la Liahona (capitulo 16): el desierto del sur con la
// montana a la que Nefi sube a cazar.
export function alturaDesiertoLiahona(x, z) {
  const base = alturaLiahona(x, z);
  const montana = 6.5 * Math.exp(-(((x - 18) * (x - 18)) / (2 * 7 * 7) + ((z - 8) * (z - 8)) / (2 * 7 * 7)));
  return base + montana;
}

// La tierra de Abundancia (capitulo 17): una playa que baja al mar por el oeste.
export function alturaCosta(x, z) {
  // A partir de x = -9 el terreno se hunde bajo el agua: el mar queda a la vista.
  const mar = -Math.max(0, -9 - x) * 0.2;
  const playa = (ruidoFbm(x * 0.06, z * 0.06, 151, 3) - 0.45) * 0.9;
  const colinas = Math.max(0, x - 20) * 0.14 + Math.max(0, Math.abs(z) - 26) * 0.08;
  return mar + playa + colinas;
}

// La travesia (capitulo 18): el jugador camina por la cubierta del barco.
export function alturaMar(x, z) {
  const dentro = Math.abs(x) <= 4.6 && Math.abs(z) <= 13.6;
  return dentro ? 1.3 : -3;
}

// El santuario (capitulo 19): una meseta alta con el templo en la loma central,
// el arbol de la vida al este y las montanas que se encalifican al fondo.
export function alturaSantuario(x, z) {
  const base = ruidoFbm(x * 0.028, z * 0.028, 211, 3) - 0.45;
  // La loma del santuario: una meseta ancha y escalonada.
  const templo = 6.4 * Math.exp(-((x * x) / (2 * 13 * 13) + ((z + 20) * (z + 20)) / (2 * 11 * 11)));
  // El cogollito del arbol de la vida, al este.
  const arbol = 2.4 * Math.exp(-(((x - 17) * (x - 17)) / (2 * 6 * 6) + ((z + 9) * (z + 9)) / (2 * 6 * 6)));
  const colinas = Math.max(0, Math.abs(z) - 30) * 0.12 + Math.max(0, x - 24) * 0.1;
  return base * 1.6 + templo + arbol + colinas;
}

// La vina del Senor (capitulo 20): la ladera de la viña, con la torre al
// norte, el lagar junto al camino y la fuente de las aguas de vida al pie.
export function alturaVina(x, z) {
  const base = ruidoFbm(x * 0.035, z * 0.035, 223, 3) - 0.45;
  // La ladera sube hacia el norte; al sur baja hacia la fuente.
  const ladera = -z * 0.11;
  // Las terrazas de la vina: escalones regulares.
  const terrazas = Math.sin(z * 0.42) * 0.22;
  const torre = 3.2 * Math.exp(-((x * x) / (2 * 7 * 7) + ((z + 26) * (z + 26)) / (2 * 6 * 6)));
  const fuente = -1.5 * Math.exp(-((x - 3) * (x - 3) + (z - 24) * (z - 24)) / (2 * 7 * 7));
  return base * 1.8 + ladera + terrazas + torre + fuente;
}

// Las montanas que se levantan (final del capitulo 19): un valle entre dos
// cordilleras altisimas.
export function alturaMontes(x, z) {
  const base = ruidoFbm(x * 0.03, z * 0.03, 229, 3) - 0.45;
  const valle = -3.4 * Math.exp(-(z * z) / (2 * 11 * 11));
  const cordillera = Math.max(0, Math.abs(z) - 12) * 0.42;
  // Las cumbres nevadas del fondo.
  const cumbres = 9.5 * Math.exp(-((x * x) / (2 * 16 * 16) + ((z + 34) * (z + 34)) / (2 * 12 * 12)));
  return base * 3.4 + valle + cordillera + cumbres;
}

// Las islas del mar (capitulo 21): la isla donde Nefi ve la tierra de
// promision, rodeada de agua por los cuatro lados.
export function alturaIslas(x, z) {
  const base = ruidoFbm(x * 0.035, z * 0.035, 233, 3) - 0.45;
  // La isla: una loma en el centro, el mar alrededor.
  const isla = 3.6 * Math.exp(-(x * x / (2 * 15 * 15) + z * z / (2 * 13 * 13)));
  const mar = -Math.max(0, Math.hypot(x, z) - 19) * 0.22;
  // La tierra de promision, al otro lado del agua, hacia el sur.
  const promision = 5.5 * Math.exp(-((x * x) / (2 * 18 * 18) + ((z - 40) * (z - 40)) / (2 * 9 * 9)));
  return base * 1.4 + isla + mar + promision;
}

// El gran juicio (capitulo 22): la explanada delante del templo del
// Senor, con la vara de hierro y los muertos resucitados.
export function alturaJuicio(x, z) {
  const base = ruidoFbm(x * 0.026, z * 0.026, 241, 3) - 0.45;
  // La plataforma del templo, al norte.
  const templo = 5.6 * Math.exp(-((x * x) / (2 * 16 * 16) + ((z + 26) * (z + 26)) / (2 * 12 * 12)));
  // La explanada llana del juicio.
  const explanada = Math.exp(-((x * x) / (2 * 18 * 18) + ((z + 2) * (z + 2)) / (2 * 12 * 12)));
  const colinas = Math.max(0, Math.abs(x) - 26) * 0.1;
  return base * 1.2 * (1 - explanada * 0.8) + templo + colinas;
}

// El interior de la tienda de Lehi: el suelo es llano.
export function alturaTienda() {
  return 0;
}

const LIMITES_CIUDAD = { minX: -60, maxX: 60, minZ: -64, maxZ: 58 };

export const ESCENAS = {
  ciudad1: {
    nombre: "Jerusalén",
    base: "ciudad",
    altura: alturaCiudad,
    limites: LIMITES_CIUDAD,
    inicio: { x: -4, z: -22, yaw: 0 },
    zonas: {
      roca: { x: 7, z: 18, r: 5 },
      plaza: { x: 0, z: -37, r: 6.5 },
      puerta: { x: 0, z: -6, r: 4 },
      casaLehi: { x: -12, z: -22, r: 4.5 }
    },
    npcs: {
      lehi: { x: 6.2, z: 19.5, yaw: 1.57, gesto: "arrodillado" },
      saria: { x: -13.5, z: -22, yaw: 1.2 },
      laman: { x: -13, z: -18, yaw: 1.6 },
      lemuel: { x: -12.5, z: -26, yaw: 1.0 },
      sam: { x: -11, z: -21, yaw: 1.4 },
      vecino: { x: 4.5, z: -40.5, yaw: -0.6, ficha: "vecino" },
      mercader: { x: -5, z: -41.5, yaw: 0.7, ficha: "mercader" },
      escriba: { x: 6, z: -34.5, yaw: -2.4, ficha: "escriba" },
      sacerdote: { x: -6, z: -33.5, yaw: 2.3, ficha: "sacerdote" },
            nino: { x: 8.5, z: -36.5, yaw: 0.9, ficha: "nino" },
      // Al extremo del banco, no encima: el banco ahora es un obstaculo.
      panadera: { x: -8.1, z: -38, yaw: 2.1, ficha: "panadera" },
      aguadora: { x: 2.5, z: -43, yaw: 1.2, ficha: "aguadora" },
      pastor: { x: -20, z: -30, yaw: 0.3, ficha: "pastor" },
      paloma1: { x: 2, z: -35.5, yaw: 0, ficha: "paloma" },
      paloma2: { x: -1.5, z: -33, yaw: 1.4, ficha: "paloma" },
      cuervo: { x: 11, z: -20, yaw: 2.6, ficha: "cuervo" },
      perro: { x: -11.5, z: -18.5, yaw: 1.5, ficha: "perro" }
    },
    oraciones: [{ id: "oracion_ciudad1", x: -9, z: -17, dialogo: "oracion_1" }]
  },
  ciudad3: {
    nombre: "Jerusalén",
    base: "ciudad",
    altura: alturaCiudad,
    limites: LIMITES_CIUDAD,
    inicio: { x: 15, z: -2, yaw: -2.14 },
    zonas: {
      reunion: { x: 9, z: -5, r: 4.5 },
      frenteLaban: { x: 30, z: -33, r: 4.5 },
      puertaLaban: { x: 30, z: -39.5, r: 3.2 },
      oquedad: { x: -30, z: 43.5, r: 4 }
    },
    npcs: {
      laman: { x: 8, z: -6.5, yaw: 0 },
      lemuel: { x: 10.5, z: -7.5, yaw: 0 },
      sam: { x: 12, z: -6, yaw: -0.3 },
      laban: { x: 30, z: -43, yaw: 0 },
      siervo1: { x: 28.5, z: -41.5, yaw: 0, ficha: "siervo" },
      siervo2: { x: 31.5, z: -41.5, yaw: 0, ficha: "siervo" },
            nino: { x: 9.5, z: -7.5, yaw: 0.4, ficha: "nino" },
      perro: { x: 11.5, z: -9.5, yaw: 2.2, ficha: "perro" },
      cuervo: { x: 6.5, z: -4, yaw: 0.8, ficha: "cuervo" }
    },
    oraciones: [{ id: "oracion_ciudad3", x: 18, z: -3, dialogo: "oracion_2" }]
  },
  ciudad4: {
    nombre: "Jerusalén, de noche",
    base: "ciudad",
    altura: alturaCiudad,
    limites: LIMITES_CIUDAD,
    inicio: { x: 6, z: -3, yaw: 3.14 },
    zonas: {
      casaLaban: { x: 27, z: -40, r: 3.2 },
      tesoro: { x: 35, z: -43, r: 3 },
      hermanos: { x: 12, z: -4, r: 4 }
    },
    npcs: {
      laman: { x: 12, z: -4.5, yaw: 3.1 },
      lemuel: { x: 14, z: -5.5, yaw: 3.1 },
      sam: { x: 10.5, z: -6, yaw: 2.6 },
      laban: { x: 27, z: -40, yaw: 0.4, gesto: "acostado" },
      // Zoram aparece cuando Nefi va por el tesoro: hasta entonces, Labán
      // esta solo en su casa, tendido en el suelo.
      zoram: { x: 35, z: -43.5, yaw: 0, oculto: true },
            nino: { x: 9, z: -3.5, yaw: 1.1, ficha: "nino" },
      paloma: { x: 13.5, z: -6, yaw: 0, ficha: "paloma" }
    },
    oraciones: []
  },
  desierto: {
    nombre: "El desierto, junto al mar Rojo",
    base: "desierto",
    altura: alturaDesierto,
    limites: { minX: -18.5, maxX: 24, minZ: -96, maxZ: 96 },
    inicio: { x: 0, z: -88, yaw: 0 },
    zonas: {
      dia2: { x: 0, z: -35, r: 6 },
      dia3: { x: 0, z: 15, r: 6 },
      llegada: { x: 0, z: 78, r: 7 }
    },
    npcs: {
      lehi: { x: 0.5, z: -90, yaw: 0 },
      saria: { x: -1.5, z: -91.5, yaw: 0 },
      sam: { x: 1.5, z: -93, yaw: 0 },
      lemuel: { x: -1.5, z: -94.5, yaw: 0 },
      laman: { x: 1.5, z: -95.5, yaw: 0 }
    },
    oraciones: [{ id: "oracion_desierto", x: 12, z: -8, dialogo: "oracion_1" }]
  },
  valle: {
    nombre: "El valle de Lemuel",
    base: "valle",
    altura: alturaValle,
    limites: { minX: -46, maxX: 46, minZ: -46, maxZ: 46 },
    inicio: { x: 0, z: -42, yaw: 0 },
    // Al volver de la tienda de Lehi se aparece junto a su puerta, mirando
    // hacia ella: así la cámara queda fuera y se ve la entrada.
    salidas: { tienda: { x: 13.9, z: -13.0, yaw: 2.84 } },
    zonas: {
      altar: { x: 4, z: -9, r: 3.2 },
      // El rio: en la orilla, con el agua justo delante.
      rio: { x: -8, z: -8.8, r: 3.4 },
      tienda: { x: 9, z: -14, r: 5 }
    },
    npcs: {
      lehi: { x: 4, z: -11, yaw: 0 },
      saria: { x: 9.5, z: -12.5, yaw: -0.5 },
      sam: { x: 16, z: -12.5, yaw: -1.2 },
      // Laman, junto a la orilla, mirando el agua.
      laman: { x: -9, z: -8.8, yaw: 2.4 },
      lemuel: { x: -12, z: -9.5, yaw: 2.2 },
      // Aquí no está Zoram: en este valle la familia aún no lo conoce. Llega con
      // Nefi y sus hermanos en el capítulo 5, después de la casa de Labán.
            nino: { x: 11, z: -12.5, yaw: 0.7, ficha: "nino" },
      // La aguadora, con el agua en la mano, junto a la orilla: en la tienda
      // se quedaba atorada.
      aguadora: { x: -11.5, z: -8.2, yaw: 0.1, ficha: "aguadora" },
      paloma: { x: 6, z: -17.5, yaw: 0, ficha: "paloma" },
      cuervo: { x: -2, z: -12, yaw: 1.9, ficha: "cuervo" }
    },
    oraciones: []
  },
  liahona: {
    nombre: "El desierto del sur",
    base: "liahona",
    altura: alturaLiahona,
    limites: { minX: -20, maxX: 26, minZ: -92, maxZ: 92 },
    inicio: { x: 0, z: -84, yaw: 0 },
    zonas: {
      tiendaIsmael: { x: 0, z: -74, r: 5 },
      liahona: { x: 1.5, z: -60, r: 6 },
      manantial: { x: 4, z: -20, r: 5 }
    },
    npcs: {
      lehi: { x: -4, z: -70, yaw: 0.6 },
      saria: { x: -5.5, z: -73, yaw: 0.6 },
      laman: { x: 4.5, z: -70, yaw: -0.6 },
      lemuel: { x: 5.5, z: -73, yaw: -0.6 },
      sam: { x: -2.15, z: -77.75, yaw: 0.9 },
      ismael: { x: 12, z: -73, yaw: -1.4 },
      ismaelHijo: { x: 14, z: -76, yaw: -1.4 },
      ismaelEsposa: { x: 15.5, z: -71, yaw: -1.4 }
    },
    oraciones: [{ id: "oracion_liahona", x: -6, z: -64, dialogo: "oracion_1" }]
  },
  arbol: {
    nombre: "El valle del árbol de la vida",
    base: "arbol",
    altura: alturaArbol,
    limites: { minX: -48, maxX: 48, minZ: -48, maxZ: 48 },
    inicio: { x: 0, z: -34, yaw: 0 },
    zonas: {
      tienda: { x: 10, z: -22, r: 4.5 },
      arbol: { x: 0, z: -12, r: 7 },
      ribera: { x: -9, z: -6, r: 3.8 },
      fuente: { x: 8, z: -6, r: 4 }
    },
    npcs: {
      lehi: { x: 6.6, z: -21.34, yaw: 0.4 },
      saria: { x: 14, z: -23, yaw: -0.5 },
      laman: { x: 3.5, z: -23.5, yaw: 0.4 },
      lemuel: { x: 15.5, z: -29, yaw: -0.4 },
      sam: { x: 4, z: -19, yaw: 0.6 },
      zoram: { x: -2, z: -30, yaw: 0.6 }
    },
    oraciones: [{ id: "oracion_arbol", x: -6, z: -20, dialogo: "oracion_3" }]
  },
  // El campamento del valle de Lemuel, tras el regreso con las planchas de bronce.
  // Capitulos 5 y 6.
  campamento: {
    nombre: "El valle de Lemuel, el campamento",
    base: "campamento",
    altura: alturaCampamento,
    limites: { minX: -50, maxX: 50, minZ: -50, maxZ: 50 },
    inicio: { x: 0, z: -44, yaw: 0 },
    // Al volver de la tienda de Lehi se aparece junto a su puerta, mirando
    // hacia ella: así la cámara queda fuera y se ve la entrada.
    salidas: { tienda: { x: 14.65, z: -15.7, yaw: 2.79 } },
    zonas: {
      tienda: { x: 12, z: -18, r: 5 },
      altar: { x: 3, z: -10, r: 3.4 },
      // El rio: en la orilla, con el agua justo delante.
      rio: { x: -10, z: -9.2, r: 3.6 },
      arboles: { x: 22, z: -14, r: 5 },
      manantial: { x: -18, z: -18, r: 4 }
    },
    npcs: {
      lehi: { x: 4, z: -12, yaw: 0 },
      saria: { x: 11, z: -13, yaw: -0.5 },
      sam: { x: 17, z: -13, yaw: -1.2 },
      // Laman, junto a la orilla, mirando el agua.
      laman: { x: -10, z: -9.2, yaw: 2.4 },
      lemuel: { x: -13, z: -9.5, yaw: 2.2 },
      zoram: { x: -5, z: -16, yaw: 0.6 },
      // La familia de Ismael no esta todavia en el valle: Nefi va a buscarla a
      // Jerusalen en el capitulo 7. Empiezan ocultos y el guion los muestra
      // cuando llegan a la tienda de Lehi.
      ismael: { x: 10.9, z: -23.68, yaw: -1.4, oculto: true },
      ismaelHijo: { x: 9.31, z: -25.58, yaw: -1.4, oculto: true },
      ismaelEsposa: { x: 14, z: -25, yaw: -1.4, oculto: true },
      ismaelHija1: { x: 12.5, z: -26.5, yaw: -1.4, oculto: true },
      ismaelHija2: { x: 16.5, z: -27, yaw: -1.4, oculto: true }
    },
    oraciones: [{ id: "oracion_campamento", x: -7, z: -18, dialogo: "oracion_1" }]
  },
  // El desierto del sur, en el trayecto a la tienda de Ismael.
  // Capitulo 7.
  desiertoSur: {
    nombre: "El desierto del sur",
    base: "desiertoSur",
    altura: alturaDesiertoSur,
    limites: { minX: -22, maxX: 28, minZ: -96, maxZ: 96 },
    inicio: { x: 0, z: -88, yaw: 0 },
    zonas: {
      tiendaIsmael: { x: 0, z: -74, r: 5 },
      rebelion: { x: 1.5, z: -60, r: 6 },
      manantial: { x: 4, z: -20, r: 5 },
      camino: { x: 0, z: -40, r: 6 },
      colinas: { x: -14, z: 44, r: 6 }
    },
    npcs: {
      // Lehi y Saria se quedan en el valle: aqui solo vienen Nefi, sus
      // hermanos y la familia de Ismael, que vuelve con ellos de Jerusalen.
      laman: { x: 4.5, z: -70, yaw: -0.6 },
      lemuel: { x: 5.5, z: -73, yaw: -0.6 },
      sam: { x: -2.15, z: -77.75, yaw: 0.9 },
      ismael: { x: 12, z: -73, yaw: -1.4 },
      ismaelHijo: { x: 16.5, z: -70, yaw: -1.4 },
      ismaelEsposa: { x: 17, z: -76, yaw: -1.4 },
      ismaelHija1: { x: 15, z: -72.5, yaw: -1.4 },
      ismaelHija2: { x: 16, z: -77.5, yaw: -1.4 },
            nino: { x: -6, z: -71, yaw: 1.3, ficha: "nino" },
      panadera: { x: 7, z: -70, yaw: -1.1, ficha: "panadera" },
      pastor: { x: -9, z: -66, yaw: 0.5, ficha: "pastor" },
      vaca: { x: 14, z: -66, yaw: 2.2, ficha: "vaca" },
      perro: { x: -3, z: -78, yaw: 0.9, ficha: "perro" },
      paloma: { x: 2.13, z: -76.37, yaw: 0, ficha: "paloma" }
    },
    oraciones: [{ id: "oracion_desiertoSur", x: -7, z: -66, dialogo: "oracion_1" }]
  },
  // La casa de Ismael, a las afueras de Jerusalen (capitulo 7).
  // Nefi llega desde el desierto, por el sur, y encuentra a Ismael en la
  // puerta de su casa; la familia se reune en el patio antes de partir.
  casaIsmael: {
    nombre: "La casa de Ismael, a las afueras de Jerusalén",
    base: "casaIsmael",
    altura: alturaCasaIsmael,
    limites: { minX: -34, maxX: 34, minZ: -16, maxZ: 34 },
    inicio: { x: 0, z: 27, yaw: 3.14 },
    zonas: {
      casa: { x: 0, z: 0.5, r: 3 },
      patio: { x: 4.5, z: 5, r: 3 },
      puerta: { x: 0, z: -13.5, r: 3 },
      camino: { x: 0, z: 20, r: 4 }
    },
    npcs: {
      ismael: { x: 1.2, z: -1.2, yaw: 0 },
      ismaelEsposa: { x: 4.2, z: 0.6, yaw: -0.5 },
      ismaelHijo: { x: 6.6, z: 3.4, yaw: -0.9 },
      ismaelHija1: { x: -3.4, z: 0.4, yaw: 0.4 },
      ismaelHija2: { x: 2.6, z: 4.6, yaw: -0.2 },
      vecino: { x: -13, z: 12, yaw: 1.2, ficha: "vecino" },
      perro: { x: 11.5, z: 13, yaw: -1.2 },
      paloma: { x: 5.2, z: 7.2, yaw: 0.4 }
    },
    oraciones: []
  },
  // El valle de la vision, con el arbol de la vida y el rio de agua.
  // Capitulo 8.
  vision: {
    nombre: "El valle de la vision",
    base: "vision",
    altura: alturaVision,
    limites: { minX: -50, maxX: 50, minZ: -50, maxZ: 50 },
    inicio: { x: 0, z: -38, yaw: 0 },
    zonas: {
      tienda: { x: 12, z: -26, r: 4.5 },
      arbol: { x: 0, z: -13, r: 7 },
      fuente: { x: 8, z: -7, r: 4 },
      ribera: { x: -11, z: -6, r: 4 },
      vapor: { x: -8.5, z: 0.5, r: 4.5 },
      // El borde despejado del vapor de tinieblas: aquí sale el hombre del
      // manto blanco y la visión se abre en un campo grande y espacioso.
      claro: { x: -5.5, z: -9.2, r: 3.6 }
    },
    npcs: {
      lehi: { x: 7, z: -24, yaw: 0.4 },
      saria: { x: 15.1, z: -24.32, yaw: -0.5 },
      // Lamán y Lemuel no están con su padre: en la visión se han extraviado
      // al otro lado del río y no se mueven de la ribera.
      laman: { x: -12, z: -5.2, yaw: 1.6, sentado: true },
      lemuel: { x: -13.6, z: -8.2, yaw: 1.9, sentado: true },
      sam: { x: 5, z: -21, yaw: 0.6 },
      zoram: { x: -3, z: -32, yaw: 0.6 },
            nino: { x: 8.1, z: -29.33, yaw: 0.8, ficha: "nino" },
      panadera: { x: 18, z: -28, yaw: -0.6, ficha: "panadera" },
      pastor: { x: -14, z: -26, yaw: 1.2, ficha: "pastor" },
      vaca: { x: 20, z: -14, yaw: 1.7, ficha: "vaca" },
      paloma: { x: 4, z: -22, yaw: 0, ficha: "paloma" },
      cuervo: { x: -8, z: -18, yaw: 2.4, ficha: "cuervo" },
      // El guía de la visión espera en el borde del vapor: empieza oculto y
      // el guion lo muestra cuando empieza el desierto.
      hombreBlanco: { x: -6, z: 1, yaw: 1.57, ficha: "hombreBlanco", oculto: true }
    },
    oraciones: [{ id: "oracion_vision", x: -7, z: -22, dialogo: "oracion_3" }],
    // Los que caminan tomados de la barra de hierro, y en qué punto del
    // recorrido empiezan: 0 es el extremo del oeste y 1 el árbol.
    caminantes: { nino: 0.18, panadera: 0.52, pastor: 0.84 }
  },

  // El interior de la tienda de Lehi: donde se reúne la familia para las
  // pláticas. La familia está sentada en semicírculo; Zoram y la familia de
  // Ismael empiezan ocultos y el guion los muestra cuando están con ellos.
  tienda: {
    nombre: "La tienda de Lehi",
    base: "tienda",
    altura: alturaTienda,
    limites: { minX: -8.4, maxX: 8.4, minZ: -5.4, maxZ: 5.4 },
    inicio: { x: 0, z: 4.3, yaw: 3.14 },
    zonas: {
      tienda: { x: 0, z: -0.6, r: 2.6 }
    },
    npcs: {
      lehi: { x: 0, z: -3.5, yaw: 0, sentado: true },
      saria: { x: -2.5, z: -2.7, yaw: 0.85, sentado: true },
      sam: { x: 2.5, z: -2.7, yaw: -0.85, sentado: true },
      laman: { x: -4.3, z: -0.6, yaw: 1.55, sentado: true },
      lemuel: { x: 4.3, z: -0.6, yaw: -1.55, sentado: true },
      zoram: { x: -3.4, z: 1.9, yaw: 2.18, sentado: true, oculto: true },
      ismael: { x: 3.4, z: 1.9, yaw: -2.18, sentado: true, oculto: true },
      ismaelEsposa: { x: 5.3, z: 1.2, yaw: -1.88, sentado: true, oculto: true },
      ismaelHijo: { x: 5.0, z: 3.0, yaw: -2.18, sentado: true, oculto: true },
      ismaelHija1: { x: 3.0, z: 3.4, yaw: -2.49, sentado: true, oculto: true },
      ismaelHija2: { x: 6.4, z: 2.2, yaw: -1.97, sentado: true, oculto: true }
    },
    oraciones: []
  },

  // ---------- Capitulos 9 a 18 ----------

  // La vision de Nefi (capitulos 11 a 14): el mismo valle del arbol, con la
  // montana donde Nefi es arrebatado en el Espiritu, el edificio grande y
  // espacioso al otro lado del rio y, al sur, el mar desde donde se ve la
  // tierra de promision.
  visionNefi: {
    nombre: "La visión de Nefi",
    base: "visionNefi",
    altura: alturaVisionNefi,
    limites: { minX: -50, maxX: 50, minZ: -50, maxZ: 46 },
    inicio: { x: 0, z: -46, yaw: 0 },
    zonas: {
      montana: { x: 0, z: -41, r: 3.5 },
      arbol: { x: 0, z: -13, r: 7 },
      barra: { x: -9, z: -7, r: 3.6 },
      virgen: { x: 12, z: -21, r: 4 },
      ministerio: { x: 16, z: -9, r: 4 },
      cruz: { x: -16, z: -15, r: 4 },
      vapor: { x: -8.5, z: 0.5, r: 4.5 },
      edificio: { x: -4, z: 11, r: 4 },
      libro: { x: 16, z: 14, r: 4 },
      tierra: { x: 0, z: 26, r: 5 }
    },
    npcs: {
      maria: { x: 12, z: -21, yaw: -2.4, oculto: true },
      cordero: { x: 13.4, z: -20.2, yaw: -2.4, oculto: true },
      juan: { x: 15, z: -22.5, yaw: -2.4, oculto: true }
    },
    especiales: ["cielos", "edificio", "cruz"],
    oraciones: [{ id: "oracion_visionNefi", x: -6, z: -30, dialogo: "oracion_2" }]
  },

  // El desierto de la Liahona (capitulo 16): el desierto del sur con la
  // montana a la que Nefi sube a cazar y el lugar donde entierran a Ismael.
  desiertoLiahona: {
    nombre: "El desierto, allende el río Lamán",
    base: "desiertoLiahona",
    altura: alturaDesiertoLiahona,
    limites: { minX: -20, maxX: 26, minZ: -92, maxZ: 92 },
    inicio: { x: 0, z: -84, yaw: 0 },
    zonas: {
      tienda: { x: 0, z: -74, r: 5 },
      liahona: { x: 1.5, z: -60, r: 6 },
      camino: { x: 0, z: -40, r: 6 },
      caza: { x: 6, z: -22, r: 5 },
      cima: { x: 16, z: 6, r: 5 },
      nahom: { x: -6, z: 40, r: 5 }
    },
    npcs: {
      lehi: { x: -4, z: -70, yaw: 0.6 },
      saria: { x: -5.5, z: -73, yaw: 0.6 },
      laman: { x: 4.5, z: -70, yaw: -0.6 },
      lemuel: { x: 5.5, z: -73, yaw: -0.6 },
      sam: { x: -2.15, z: -77.75, yaw: 0.9 },
      zoram: { x: 2.13, z: -76.37, yaw: -0.9 },
      ismaelHijo: { x: 12, z: -76, yaw: -1.4 },
      ismaelEsposa: { x: 13.5, z: -72, yaw: -1.4 },
      ismaelHija1: { x: 10.5, z: -70, yaw: -1.4 },
      ismaelHija2: { x: 12.5, z: -67.5, yaw: -1.4 },
      esposaNefi: { x: -0.6, z: -79.6, yaw: 0.9 },
      esposaLaman: { x: 6.9, z: -70.4, yaw: -0.6 },
      esposaLemuel: { x: 7.7, z: -73.6, yaw: -0.6 },
      esposaSam: { x: -3.6, z: -78.6, yaw: 0.9 },
      esposaZoram: { x: 4.4, z: -78.3, yaw: -0.9 },
      jacob: { x: -6.6, z: -70.8, yaw: 0.6 },
      jose: { x: -7.6, z: -73.8, yaw: 0.6 },
      hijaLehi1: { x: -6.4, z: -76.4, yaw: 0.9 },
      hijaLehi2: { x: -8.4, z: -77.4, yaw: 0.9 }
    },
    oraciones: [{ id: "oracion_desiertoLiahona", x: -6, z: -64, dialogo: "oracion_1" }]
  },

  // La tierra de Abundancia (capitulo 17): la playa donde Nefi construye el
  // barco, con la mina de mineral y el monte donde ora.
  costa: {
    nombre: "La tierra de Abundancia",
    base: "costa",
    altura: alturaCosta,
    limites: { minX: -8, maxX: 30, minZ: -40, maxZ: 40 },
    inicio: { x: 22, z: 2, yaw: -1.57 },
    zonas: {
      tienda: { x: 12, z: -10, r: 5 },
      playa: { x: -3, z: -6, r: 5 },
      astillero: { x: -4, z: 12, r: 6 },
      // La proa del barco terminado, en la arena: aqui llega la voz del Senor.
      proaBarco: { x: -2.5, z: 31, r: 4.5 },
      mina: { x: 20, z: 14, r: 5 },
      monte: { x: 14, z: 30, r: 5 }
    },
    especiales: ["barco", "barcoTerminado"],
    npcs: {
      lehi: { x: 10, z: -8, yaw: -1.2 },
      saria: { x: 13, z: -7, yaw: -1.4 },
      laman: { x: 4, z: -2, yaw: -1.6 },
      lemuel: { x: 5.5, z: 1, yaw: -1.6 },
      sam: { x: 8, z: -3, yaw: -1.4 },
      zoram: { x: 6, z: 8, yaw: -1.5 },
      ismaelHijo: { x: 14, z: 2, yaw: -1.4 },
      ismaelEsposa: { x: 16, z: -1, yaw: -1.4 },
      ismaelHija1: { x: 15, z: 5, yaw: -1.4 },
      ismaelHija2: { x: 17, z: 3, yaw: -1.4 },
      esposaNefi: { x: 10.6, z: -5.6, yaw: -1.3 },
      esposaLaman: { x: 5.6, z: -3.2, yaw: -1.6 },
      esposaLemuel: { x: 7.1, z: 2.2, yaw: -1.6 },
      esposaSam: { x: 9.6, z: -4.3, yaw: -1.4 },
      esposaZoram: { x: 7.6, z: 9.3, yaw: -1.5 },
      jacob: { x: 11.6, z: -6.2, yaw: -1.2 },
      jose: { x: 12.6, z: -9.4, yaw: -1.2 },
      hijaLehi1: { x: 14.6, z: -8.6, yaw: -1.4 },
      hijaLehi2: { x: 15.2, z: -6.2, yaw: -1.4 }
    },
    oraciones: [{ id: "oracion_costa", x: 13, z: 28, dialogo: "oracion_1" }]
  },

  // La travesia (capitulo 18): el jugador camina por la cubierta del barco,
  // en mitad del mar.
  travesia: {
    nombre: "El barco, en el mar",
    base: "mar",
    altura: alturaMar,
    limites: { minX: -4, maxX: 4, minZ: -13, maxZ: 13 },
    inicio: { x: -1.5, z: -2, yaw: 0 },
    zonas: {
      cubierta: { x: 0, z: -6, r: 3 },
      palo: { x: 0, z: 3, r: 2.2 },
      proa: { x: 0, z: 10, r: 2.5 },
      tempestad: { x: 0, z: -11, r: 2.5 },
      tierra: { x: 2.5, z: 12.3, r: 1.8 }
    },
    // Nadie esta a bordo todavia: el barco esta terminado, pero el Senor aun
    // no ha mandado embarcar (1 Nefi 18:5). El guion muestra a la familia en
    // el barco cuando llega la voz del Senor.
    npcs: {
      lehi: { x: -1.8, z: -9.5, yaw: 0.4, oculto: true },
      saria: { x: -2.9, z: -6.5, yaw: 0.6, oculto: true },
      jacob: { x: 1.8, z: -9.5, yaw: -0.4, oculto: true },
      jose: { x: 1.2, z: -11, yaw: -0.3, oculto: true },
      laman: { x: 2.6, z: -2, yaw: -1.2, oculto: true },
      lemuel: { x: 2.9, z: 0.5, yaw: -1.4, oculto: true },
      sam: { x: -2.8, z: 2, yaw: 1.2, oculto: true },
      zoram: { x: -3, z: 5, yaw: 1.3, oculto: true },
      ismaelHijo: { x: 2.8, z: 5.5, yaw: -1.4, oculto: true },
      ismaelEsposa: { x: 3, z: 8, yaw: -1.5, oculto: true },
      ismaelHija1: { x: -2.8, z: 8.5, yaw: 1.4, oculto: true },
      ismaelHija2: { x: -2.6, z: 11, yaw: 1.4, oculto: true },
      esposaNefi: { x: -1.3, z: -4.4, yaw: 0.8, oculto: true },
      esposaLaman: { x: 3.3, z: -3.6, yaw: -1.2, oculto: true },
      esposaLemuel: { x: 3.4, z: 2.3, yaw: -1.4, oculto: true },
      esposaSam: { x: -3.3, z: 3.6, yaw: 1.2, oculto: true },
      esposaZoram: { x: -3.3, z: 6.6, yaw: 1.3, oculto: true },
      hijaLehi1: { x: 0.4, z: -10.2, yaw: -0.3, oculto: true },
      hijaLehi2: { x: 2.7, z: -7.6, yaw: -0.5, oculto: true }
    },
    especiales: ["tormenta"],
    oraciones: []
  },
  // ---------- Capitulos 19 a 22 ----------

  // El santuario (capitulo 19): la explanada de piedra donde Nefi ve el
  // tabernaculo del Senor, el arbol de la vida y las montanas que se
  // encalifican. Las planchas de bronce descansan sobre el altar.
  santuario: {
    nombre: "El santuario del Señor",
    base: "santuario",
    altura: alturaSantuario,
    limites: { minX: -40, maxX: 40, minZ: -42, maxZ: 42 },
    inicio: { x: 0, z: 32, yaw: 3.14 },
    zonas: {
      explanada: { x: 0, z: -20, r: 6 },
      altar: { x: -9, z: -12, r: 4.5 },
      arbol: { x: 17, z: -9, r: 5 },
      lectura: { x: -15, z: 8, r: 5 },
      montanas: { x: 0, z: -34, r: 6 }
    },
    npcs: {
      lehi: { x: 4, z: -18, yaw: 0 },
      saria: { x: 9.6, z: -19.5, yaw: -0.3 },
      sam: { x: -13, z: 7, yaw: 0.8 },
      lemuel: { x: -15, z: 9.5, yaw: 0.7 },
      laman: { x: -17, z: 6, yaw: 1 },
      juan: { x: 0, z: -12, yaw: 0 },
      nino: { x: 8, z: 4, yaw: 0.5, ficha: "nino" },
      pastor: { x: 12, z: 8, yaw: 2.4, ficha: "pastor" }
    },
    oraciones: [{ id: "oracion_santuario", x: -4, z: 18, dialogo: "oracion_1" }]
  },

  // La vina del Senor (capitulo 20): la ladera de la vina con su torre
  // y su lagar, el lugar del juicio, la fuente de las aguas de vida y los
  // doce apostoles sentados en la ladera.
  vina: {
    nombre: "La viña del Señor",
    base: "vina",
    altura: alturaVina,
    limites: { minX: -42, maxX: 42, minZ: -42, maxZ: 42 },
    inicio: { x: 0, z: 32, yaw: 3.14 },
    zonas: {
      fuente: { x: 3, z: 24, r: 5.5 },
      vina: { x: -9, z: 6, r: 6 },
      lagar: { x: 11, z: -6, r: 4.5 },
      sentencia: { x: 0, z: -13, r: 5.5 },
      torre: { x: 0, z: -26, r: 4.5 },
      apostoles: { x: -19, z: -13, r: 5 }
    },
    npcs: {
      lehi: { x: 5, z: -14, yaw: 0 },
      saria: { x: 7, z: -15, yaw: -0.3 },
      sam: { x: -6, z: 2, yaw: 0.6 },
      lemuel: { x: -8, z: 4, yaw: 0.5 },
      laman: { x: -11, z: 3, yaw: 0.8 },
      juan: { x: 0, z: -8, yaw: 0 },
      apostol1: { x: -16, z: -16, yaw: 2.4 },
      apostol2: { x: -19, z: -14, yaw: 2.4 },
      apostol3: { x: -21, z: -12, yaw: 2.5 },
      apostol4: { x: -18, z: -11, yaw: 2.2 },
      nino: { x: 4, z: 12, yaw: 0.4, ficha: "nino" },
      paloma: { x: 6, z: 16, yaw: 0, ficha: "paloma" }
    },
    oraciones: [{ id: "oracion_vina", x: -3, z: 18, dialogo: "oracion_2" }]
  },

  // Las montanas que se levantan (final del capitulo 19): el valle entre
  // dos cordilleras, y las cumbres que el Señor toca hasta ponerlas blancas.
  montes: {
    nombre: "Las montanas que se encalifican",
    base: "montes",
    altura: alturaMontes,
    limites: { minX: -40, maxX: 40, minZ: -42, maxZ: 34 },
    inicio: { x: 0, z: 22, yaw: 3.14 },
    zonas: {
      valle: { x: 0, z: 6, r: 6 },
      cumbres: { x: 0, z: -30, r: 7 },
      blanco: { x: -17, z: -16, r: 5 },
      sendero: { x: 15, z: -6, r: 5 }
    },
    npcs: {
      sam: { x: 4, z: 4, yaw: 0.5 },
      juan: { x: -4, z: 2, yaw: 0.8 },
      nino: { x: 9, z: -2, yaw: 1.2, ficha: "nino" },
      pastor: { x: -13, z: -12, yaw: 1.6, ficha: "pastor" },
      cuervo: { x: -6, z: -10, yaw: 0, ficha: "cuervo" }
    },
    // El jugador llega aqui desde el santuario, al pie de la ladera.
    salidas: { santuario: { x: 0, z: 18, yaw: 0 } },
    oraciones: [{ id: "oracion_montes", x: 3, z: 12, dialogo: "oracion_1" }]
  },

  // Las islas del mar (capitulo 21): la isla desde donde Nefi ve la
  // tierra de promision, y la iglesia del Cordero que se congrega.
  islas: {
    nombre: "Las islas del mar",
    base: "islas",
    altura: alturaIslas,
    limites: { minX: -34, maxX: 34, minZ: -30, maxZ: 46 },
    inicio: { x: 0, z: 14, yaw: 3.14 },
    zonas: {
      isla: { x: 0, z: 4, r: 6 },
      iglesia: { x: 11, z: -3, r: 5 },
      mar: { x: -13, z: -12, r: 5 },
      promision: { x: 0, z: 34, r: 6 }
    },
    npcs: {
      sam: { x: 5, z: 2, yaw: 0.4 },
      juan: { x: -3, z: 6, yaw: 0.9 },
      apostol1: { x: 13, z: -4, yaw: -2.2 },
      apostol2: { x: 15, z: -1, yaw: -2.3 },
      nino: { x: -8, z: 8, yaw: 0.2, ficha: "nino" },
      panadera: { x: -11, z: -9, yaw: 1.4, ficha: "panadera" },
      paloma: { x: -6, z: 1, yaw: 0, ficha: "paloma" }
    },
    oraciones: [{ id: "oracion_islas", x: 7, z: 8, dialogo: "oracion_2" }]
  },

  // El gran juicio (capitulo 22): la explanada delante del templo, con
  // la vara de hierro, los muertos resucitados y la gran vid.
  juicio: {
    nombre: "El gran juicio",
    base: "juicio",
    altura: alturaJuicio,
    limites: { minX: -42, maxX: 42, minZ: -40, maxZ: 38 },
    inicio: { x: 0, z: 18, yaw: 3.14 },
    zonas: {
      explanada: { x: 0, z: -2, r: 7 },
      templo: { x: 0, z: -28, r: 7 },
      vara: { x: 13, z: -4, r: 4.5 },
      resucitados: { x: -13, z: -1, r: 6 },
      vid: { x: -5, z: 13, r: 5 }
    },
    npcs: {
      juan: { x: 0, z: -10, yaw: 0 },
      apostol1: { x: -5, z: -12, yaw: 0.2 },
      apostol2: { x: 5, z: -12, yaw: -0.2 },
      apostol3: { x: -9, z: -14, yaw: 0.4 },
      apostol4: { x: 9, z: -14, yaw: -0.4 },
      nino: { x: -11, z: 2, yaw: 0.5, ficha: "nino" },
      pastor: { x: -15, z: -2, yaw: 0.9, ficha: "pastor" }
    },
    oraciones: [{ id: "oracion_juicio", x: 6, z: 8, dialogo: "oracion_1" }]
  }
};
