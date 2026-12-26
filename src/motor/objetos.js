// Los objetos del capitulo: una cosa escondida por capitulo que hay que
// encontrar para poder seguir. Cada uno es algo de la familia: lo que dejan
// atras, lo que llevan, lo que encuentran o lo que construyen.
//
// El objeto se declara en el paso del guion (con su sitio en la escena) y su
// nombre, su pista y su color estan aqui.
import * as THREE from "../../vendor/three.module.js";
import { crearBrillo } from "./mundo.js";

export const OBJETOS = {
  monedas: {
    nombre: "el saquito de las monedas",
    pista: "Lo dejaron junto a la puerta, donde el peso no se nota.",
    uso: "Lo que se dejaron atrás en Jerusalén.",
    color: 0xd8b45a
  },
  semillas: {
    nombre: "el odre de las semillas",
    pista: "Está donde se plantó el primer altar, junto al agua.",
    uso: "Lo que llevan al desierto: el huerto de mañana.",
    color: 0x8fbf5a
  },
  llave: {
    nombre: "la llave de la casa de Labán",
    pista: "Cayó en la oquedad, donde las piedras se mueven.",
    uso: "La puerta que Labán no quiere abrir.",
    color: 0xc9b98a
  },
  espada: {
    nombre: "la espada de Labán",
    pista: "La dejó caer junto a la roca, donde el tesoro estaba escondido.",
    uso: "El arma que Nefi ciñó después de la muerte de Labán.",
    color: 0x9aa4ad
  },
  semillas_todas: {
    nombre: "las semillas de toda especie",
    pista: "Están en los montoncitos del huerto, junto al río.",
    uso: "Con esto empieza el huerto del valle.",
    color: 0x7fce5a
  },
  punzon: {
    nombre: "el punzón de escribir",
    pista: "Está donde se grabaron las planchas, junto al atril.",
    uso: "Con él Nefi graba la historia de su pueblo.",
    color: 0x8a6a44
  },
  ligaduras: {
    nombre: "el cordel cortado",
    pista: "Cae cerca del lugar donde te ataron, en el desierto.",
    uso: "La prueba de que el Señor oyó el clamor.",
    color: 0xb08d5a
  },
  fruto: {
    nombre: "el fruto del árbol de la vida",
    pista: "Está en la rama que da al manantial, dentro del claro.",
    uso: "Lo que sostiene a la familia en el desierto.",
    color: 0xe0b13c
  },
  ascendencia: {
    nombre: "el rollo de la ascendencia",
    pista: "Está junto al atril, donde se copia el linaje de los antepasados.",
    uso: "El linaje que se graba en las planchas.",
    color: 0xd9c9a4
  },
  liahona: {
    nombre: "la esfera de la Liahona",
    pista: "La dejaron a la entrada de la tienda, donde el Señor habló.",
    uso: "La brújula que señala el camino.",
    color: 0x6fa8c9
  },
  aceituna: {
    nombre: "la aceituna",
    pista: "Cae junto al olivo, donde empieza la allegory.",
    uso: "La casa de Israel es como un olivo.",
    color: 0x9fae52
  },
  vara: {
    nombre: "la vara de hierro",
    pista: "Está en la orilla del río de la visión.",
    uso: "La vara que sostiene a los que tienen fe.",
    color: 0x8a8a92
  },
  piedra_nombre: {
    nombre: "la piedra con el nombre",
    pista: "Está al borde del camino, donde la gente cantaba el nombre de la ciudad.",
    uso: "El nombre de la ciudad: Nephihah.",
    color: 0xa8a294
  },
  libro: {
    nombre: "el libro de los gentiles",
    pista: "Cae junto al río, donde el judío lo enseña.",
    uso: "El libro que el Señor da a los gentiles.",
    color: 0xd9c9a4
  },
  estandarte: {
    nombre: "el estandarte de la gran iglesia",
    pista: "Está en la orilla de las muchas aguas, junto a las tiendas.",
    uso: "La iglesia grande y abominable.",
    color: 0x8a5a8a
  },
  barra: {
    nombre: "la barra de hierro",
    pista: "Está donde el olivo da la sombra, junto al abismo.",
    uso: "La palabra de Dios, que no perece.",
    color: 0x7f8894
  },
  flecha: {
    nombre: "la flecha nueva",
    pista: "Está en el suelo, donde la dejaste al tallar el arco.",
    uso: "La flecha recta del arco de madera.",
    color: 0xcbb28a
  },
  mineral: {
    nombre: "el lingote de mineral",
    pista: "Está en la boca de la mina, junto a la fragua.",
    uso: "El mineral con el que se hacen las herramientas.",
    color: 0x9a8f86
  },
  timon: {
    nombre: "el timón de madera",
    pista: "Está en la proa, donde se sujeta el timón.",
    uso: "El timón con el que se mantiene la derrota.",
    color: 0x8a5f38
  },
  tabernaculo: {
    nombre: "la piedra del tabernáculo",
    pista: "Está en la ladera, donde las montañas se levantan.",
    uso: "La piedra sobre la que se levanta el tabernáculo.",
    color: 0xb0a894
  },
  copa: {
    nombre: "la copa de las aguas de vida",
    pista: "Está junto a la fuente de la viña, donde el agua brota.",
    uso: "El agua de vida que da el Cordero.",
    color: 0x5fa8c8
  },
  angular: {
    nombre: "la piedra angular",
    pista: "Está en la base de la ciudad, donde se asentó la casa.",
    uso: "La piedra angular del templo.",
    color: 0xc0b49a
  },
  vida: {
    nombre: "el libro de la vida",
    pista: "Está cerca de la explanada del juicio, donde se lee el destino.",
    uso: "El libro donde están escritos los que aceptan al Cordero.",
    color: 0xe8dcbc
  }
};

export const TIPOS_OBJETO = Object.keys(OBJETOS);

// El objeto de un id, o null si no existe.
export function objetoDe(id) {
  return OBJETOS[id] || null;
}

// El objeto escondido en el mundo: una pieza pequena con una luz suave, para
// que se pueda ver de lejos y buscarlo mirando.
export function crearObjetoMundo(objeto) {
  const grupo = new THREE.Group();
  const color = objeto.color || 0xe0c070;
  const mat = new THREE.MeshStandardMaterial({
    color,
    roughness: 0.42,
    metalness: 0.35,
    emissive: color,
    emissiveIntensity: 0.22
  });
  const pieza = new THREE.Mesh(new THREE.IcosahedronGeometry(0.26, 1), mat);
  pieza.position.y = 0.42;
  pieza.castShadow = true;
  grupo.add(pieza);
  const halo = crearBrillo(color, 1.5, 0.5);
  halo.position.y = 0.42;
  grupo.add(halo);
  grupo.userData.pieza = pieza;
  grupo.userData.halo = halo;
  return grupo;
}

// El objeto late despacio: se ve que esta ahi.
export function animarObjeto(grupo, t) {
  if (!grupo) return;
  const halo = grupo.userData.halo;
  if (halo) halo.material.opacity = 0.34 + 0.16 * Math.sin(t * 2.4);
  const pieza = grupo.userData.pieza;
  if (pieza) pieza.rotation.y = t * 0.7;
}
