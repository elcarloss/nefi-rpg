// Fichas de los personajes (datos puros, sin three.js).
//
// El campo "modelo" indica el archivo .glb que usa el personaje. Si esta
// presente, el motor dibuja el modelo 3D en lugar de la figura de primitivas.
export const FICHAS = {
  // --- La familia principal ---
  nefi: { nombre: "Nefi", tunica: 0x2f6f9e, manto: 0xe8dcc0, piel: 0xd9a577, escala: 1.0, joven: true, modelo: "nefi" },
  lehi: { nombre: "Lehi", tunica: 0x7a4a2a, manto: 0xa89c84, piel: 0xc99868, barba: true, baculo: true, escala: 1.03, modelo: "lehi" },
  saria: { nombre: "Saríah", tunica: 0x8a4a6a, manto: 0xdccdb4, piel: 0xd9a577, mujer: true, escala: 0.95, modelo: "sariah" },
  laman: { nombre: "Lamán", tunica: 0x6a2f2a, manto: 0x3a2a24, piel: 0xc99868, barba: true, escala: 1.05, modelo: "laman" },
  lemuel: { nombre: "Lemuel", tunica: 0x4a5a34, manto: 0x2f2a22, piel: 0xc99868, barba: true, escala: 1.04, modelo: "lemuel" },
  sam: { nombre: "Sam", tunica: 0x4f7a52, manto: 0xd8cdb0, piel: 0xd4a070, joven: true, escala: 0.98, modelo: "sam" },

  // --- Los que tratan con la familia ---
  zoram: { nombre: "Zoram", tunica: 0x5a5a66, manto: 0x8a8478, piel: 0xc99868, escala: 1.0, modelo: "zoram" },
  laban: { nombre: "Labán", tunica: 0x4a2a5a, manto: 0x8a2f3a, piel: 0xc48f60, barba: true, escala: 1.1, rico: true, modelo: "laban" },
  // "cabello" es el color del pelo: se pinta en la figura de primitivas y
  // repinta el del modelo 3D, para que no se confunda con la túnica blanca.
  angel: { nombre: "Ángel", tunica: 0xffffff, manto: 0xffffff, piel: 0xfff4e0, cabello: 0x8a5a22, brillante: true, escala: 1.08, sinEtiqueta: true, modelo: "angel" },
  ismael: { nombre: "Ismael", tunica: 0xdcd0b4, manto: 0x7a5230, piel: 0xc0905f, barba: true, escala: 1.03, modelo: "ismael" },
  ismaelHijo: { nombre: "Hijo de Ismael", tunica: 0x7a5a8a, manto: 0xa89a7a, piel: 0xd4a070, joven: true, escala: 0.96, modelo: "nino" },
  ismaelEsposa: { nombre: "Esposa de Ismael", tunica: 0x8a6a7a, manto: 0xd8c8b0, piel: 0xd9a577, mujer: true, escala: 0.94, modelo: "panadera" },

  // --- La gente de la ciudad ---
  vecino: { nombre: "Vecina", tunica: 0x8a7a5a, manto: 0xcbbfa4, piel: 0xc99868, escala: 1.0, mujer: true, modelo: "aguadora" },
  mercader: { nombre: "Mercader", tunica: 0x9a6a2a, manto: 0xe0d2b0, piel: 0xc48f60, barba: true, escala: 1.0, modelo: "mercader" },
  escriba: { nombre: "Escriba", tunica: 0x3a4a5a, manto: 0x6a5a4a, piel: 0xd4a070, barba: true, escala: 1.0, modelo: "panadera" },
  sacerdote: { nombre: "Sacerdote", tunica: 0x5a2a4a, manto: 0xd8c070, piel: 0xc99868, escala: 1.02, modelo: "sacerdote" },
  siervo: { nombre: "Siervo de Labán", tunica: 0x4a4a4a, manto: 0x6a2a2a, piel: 0xc48f60, escala: 1.02, modelo: "pastor" },
  nino: { nombre: "Niño", tunica: 0x4f7a52, manto: 0xd8cdb0, piel: 0xd4a070, joven: true, escala: 0.9, modelo: "nino" },
  panadera: { nombre: "Panadera", tunica: 0xb5553f, manto: 0xd9a35b, piel: 0xc08c6a, mujer: true, escala: 1.0, modelo: "panadera" },
  aguadora: { nombre: "Aguadora", tunica: 0xb5553f, manto: 0x2f7d78, piel: 0xc08c6a, mujer: true, escala: 1.0, modelo: "aguadora" },
  pastor: { nombre: "Pastor", tunica: 0x8c6f52, manto: 0x5e4a2a, piel: 0xb07a55, barba: true, escala: 1.0, modelo: "pastor" },

  // El hombre del manto blanco de la visión de Lehi (1 Nefi 8:5-8): el que se
  // pone delante de él y le manda que lo siga. No lleva etiqueta de nombre:
  // es una figura de la visión, no alguien del campamento.
  hombreBlanco: { nombre: "El hombre del manto blanco", tunica: 0xf4efe8, manto: 0xf4efe8, piel: 0xd9a577, escala: 1.05, sinEtiqueta: true, modelo: "guia", luz: { color: 0xfff2d8, intensidad: 26, alcance: 13 } },

  // --- Los animales ---
  perro: { nombre: "Perro", tunica: 0x8a5a2a, manto: 0x8a5a2a, piel: 0x8a5a2a, escala: 0.8, animal: true, modelo: "perro" },
  vaca: { nombre: "Vaca", tunica: 0xf4efe8, manto: 0xf4efe8, piel: 0xf4efe8, escala: 1.0, animal: true, modelo: "vaca" },
  cuervo: { nombre: "Cuervo", tunica: 0x1a1a20, manto: 0x1a1a20, piel: 0x1a1a20, escala: 0.6, animal: true, modelo: "cuervo" },
  paloma: { nombre: "Paloma", tunica: 0x8a8a92, manto: 0x8a8a92, piel: 0x8a8a92, escala: 0.5, animal: true, modelo: "paloma" },

  angelArbol: { nombre: "Ángel del Señor", tunica: 0xffffff, manto: 0xffffff, piel: 0xfff4e0, cabello: 0x8a5a22, brillante: true, escala: 1.08, sinEtiqueta: true, modelo: "angel" },

  // --- La familia de Ismael y los hijos del desierto ---
  ismaelHija1: { nombre: "Hija de Ismael", tunica: 0x6a8a9a, manto: 0xe8dcc0, piel: 0xd9a577, mujer: true, escala: 0.94, modelo: "panadera", repintar: { tunica: 0x6a8a9a, manto: 0xe8dcc0 } },
  ismaelHija2: { nombre: "Hija de Ismael", tunica: 0x9a6a4a, manto: 0xe0d0b0, piel: 0xd4a070, mujer: true, escala: 0.92, modelo: "panadera", repintar: { tunica: 0x9a6a4a, manto: 0xe0d0b0 } },
  jacob: { nombre: "Jacob", tunica: 0x4f7a52, manto: 0xd8cdb0, piel: 0xd4a070, joven: true, escala: 0.82, modelo: "nino" },
  jose: { nombre: "José", tunica: 0x4f7a52, manto: 0xd8cdb0, piel: 0xd4a070, joven: true, escala: 0.78, modelo: "nino" },

  // --- Las esposas (las hijas de Ismael, 1 Nefi 16:7) y los hijos de Lehi
  // que nacieron en el desierto (1 Nefi 17:1-2). Cada uno tiene su modelo. ---
  esposaNefi: { nombre: "Esposa de Nefi", tunica: 0x3f6f8f, manto: 0xe8dcc0, piel: 0xc08c6a, mujer: true, escala: 0.95, modelo: "esposaNefi" },
  esposaLaman: { nombre: "Esposa de Lamán", tunica: 0x7a3a34, manto: 0xd8c8b0, piel: 0xc08c6a, mujer: true, escala: 0.95, modelo: "esposaLaman" },
  esposaLemuel: { nombre: "Esposa de Lemuel", tunica: 0x4f6a3a, manto: 0xd8cdb0, piel: 0xc08c6a, mujer: true, escala: 0.95, modelo: "esposaLemuel" },
  esposaSam: { nombre: "Esposa de Sam", tunica: 0x8a6a9a, manto: 0xe0d0b0, piel: 0xc08c6a, mujer: true, escala: 0.94, modelo: "esposaSam" },
  esposaZoram: { nombre: "Esposa de Zoram", tunica: 0x6a6a7a, manto: 0xd0c8b8, piel: 0xc08c6a, mujer: true, escala: 0.95, modelo: "esposaZoram" },
  hijoLehi1: { nombre: "Hijo de Lehi", tunica: 0x4a7a8a, manto: 0xd8cdb0, piel: 0xbd8863, joven: true, escala: 0.84, modelo: "hijoLehi1" },
  hijoLehi2: { nombre: "Hijo de Lehi", tunica: 0x8a7a4a, manto: 0xe0d0b0, piel: 0xbd8863, joven: true, escala: 0.8, modelo: "hijoLehi2" },
  hijaLehi1: { nombre: "Hija de Lehi", tunica: 0xb06a8a, manto: 0xe8dcc0, piel: 0xbd8863, mujer: true, joven: true, escala: 0.82, modelo: "hijaLehi1" },
  hijaLehi2: { nombre: "Hija de Lehi", tunica: 0x5a8a7a, manto: 0xe0d8c0, piel: 0xbd8863, mujer: true, joven: true, escala: 0.78, modelo: "hijaLehi2" },

  // --- Los doce apostoles que Nefi ve en la vision del juicio ---
  // Reutilizan los modelos de la gente de la ciudad y del desierto, con otros
  // colores: los cuatro que aparecen en escena son hombres.
  apostol1: { nombre: "Apóstol", tunica: 0x4a6a9a, manto: 0xe8dcc0, piel: 0xd9a577, barba: true, escala: 1.0, modelo: "pastor", repintar: { tunica: 0x4a6a9a, manto: 0xe8dcc0 } },
  apostol2: { nombre: "Apóstol", tunica: 0x5a7a4a, manto: 0xd8c8b0, piel: 0xc99868, barba: true, escala: 1.02, modelo: "sacerdote", repintar: { tunica: 0x5a7a4a, manto: 0xd8c8b0 } },
  apostol3: { nombre: "Apóstol", tunica: 0x6a5a7a, manto: 0xe4d8c0, piel: 0xd4a070, barba: true, escala: 0.99, modelo: "mercader", repintar: { tunica: 0x6a5a7a, manto: 0xe4d8c0 } },
  apostol4: { nombre: "Apóstol", tunica: 0x8a6a3a, manto: 0xe0d0b0, piel: 0xc48f60, barba: true, escala: 1.01, modelo: "ismael", repintar: { tunica: 0x8a6a3a, manto: 0xe0d0b0 } },

  // --- Los que Nefi ve en la vision ---
  // "repintar" cambia el color de la tunica y del manto del modelo 3D: asi la
  // virgen y el Cordero van de blanco y azul, y Juan de blanco.
  maria: { nombre: "María", tunica: 0xf4efe8, manto: 0x4a6a9a, piel: 0xd9a577, mujer: true, escala: 0.95, modelo: "sariah", repintar: { tunica: 0xf4efe8, manto: 0x4a6a9a } },
  cordero: { nombre: "El Cordero de Dios", tunica: 0xf4efe8, manto: 0xf4efe8, piel: 0xd9a577, joven: true, escala: 0.72, modelo: "nino", repintar: { tunica: 0xf4efe8, manto: 0xf4efe8 } },
  juan: { nombre: "Juan", tunica: 0xf4efe8, manto: 0xf4efe8, piel: 0xd9a577, escala: 1.0, modelo: "angel" }
};
