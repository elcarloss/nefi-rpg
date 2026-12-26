// El versículo como munición: qué versículo responde a cada crisis y cómo se
// leen las referencias que el juego va anotando en el diario.
//
// El juego solo cita 1 Nefi, así que el prefijo del libro ("1 Nefi ") no
// aporta nada: las claves internas son "capitulo:versiculo" ("3:7").
import { VERSICULOS } from "../datos/versiculos.js";

// Cada crisis tiene su versículo. Los temas son únicos: un versículo
// pertenece a una sola situación, de modo que la elección tiene una respuesta
// clara y el juego no puede dar dos respuestas buenas a la vez.
export const SITUACIONES = {
  temor: {
    versiculo: "1:6",
    titulo: "El miedo te paraliza",
    eco: "El Señor oye al que ora con todo su corazón."
  },
  miedo: {
    versiculo: "3:7",
    titulo: "Te tiemblan las piernas",
    eco: "El Señor nunca da mandamientos sin preparar la vía."
  },
  duda: {
    versiculo: "4:3",
    titulo: "No sabes si puedes",
    eco: "No dudes: el ángel ha hablado."
  },
  confianza: {
    versiculo: "4:6",
    titulo: "Temblando, decides",
    eco: "El Espíritu guía a quien se deja llevar."
  },
  peligro: {
    versiculo: "7:17",
    titulo: "Atado en el desierto",
    eco: "Según tu fe, el Señor te libra."
  },
  afliccion: {
    versiculo: "8:8",
    titulo: "La aflicción aprieta",
    eco: "Tras la súplica, el campo se abre."
  }
};

// Del versículo a las crisis que responde.
export const TEMAS = {};
for (const [situacion, datos] of Object.entries(SITUACIONES)) {
  if (!TEMAS[datos.versiculo]) TEMAS[datos.versiculo] = [];
  TEMAS[datos.versiculo].push(situacion);
}

// El texto de un versículo, si existe.
export function textoDeVersiculo(ref) {
  const partes = String(ref || "").split(":");
  if (partes.length !== 2) return "";
  const capitulo = VERSICULOS[partes[0]];
  if (!capitulo) return "";
  return capitulo[partes[1]] || "";
}

// La referencia como se escribe en el juego: "1 Nefi 3:7".
export function referenciaDeVersiculo(ref) {
  const partes = String(ref || "").split(":");
  if (partes.length !== 2) return "";
  return `1 Nefi ${partes[0]}:${partes[1]}`;
}

// Si el versículo existe en el texto.
export function existeVersiculo(ref) {
  return !!textoDeVersiculo(ref);
}

// Las claves de los versículos que cubre una referencia.
//
// Acepta lo que el diario usa: "1 Nefi 3:5", "1 Nefi 3:5-7", "1 Nefi 3:5, 7"
// (el capítulo se hereda), "1 Nefi 3:5, 7:8-9" (el capítulo cambia) y
// "1 Nefi 7:6-7, 15-16". Las claves que no existen en el texto se descartan.
export function parsearReferencia(ref) {
  const salida = [];
  if (!ref) return salida;
  let texto = String(ref).trim();
  texto = texto.replace(/^\d+\s+Nefi\s+/i, "").replace(/^Nefi\s+/i, "");
  let capitulo = null;
  for (const parte of texto.split(",")) {
    const segmento = parte.trim();
    if (!segmento) continue;
    const dos = segmento.split(":");
    const cap = dos.length >= 2 ? Number(dos[0]) : capitulo;
    const rango = dos.length >= 2 ? dos[1] : dos[0];
    if (!Number.isInteger(cap) || cap === null) continue;
    const numeros = String(rango).split("-").map((n) => Number(n));
    if (!numeros.length || numeros.some((n) => !Number.isInteger(n))) continue;
    if (capitulo === null) capitulo = cap;
    const desde = numeros[0];
    const hasta = numeros[numeros.length - 1];
    for (let n = desde; n <= hasta; n++) {
      const clave = `${cap}:${n}`;
      if (existeVersiculo(clave) && !salida.includes(clave)) salida.push(clave);
    }
  }
  return salida;
}

// Los versículos que se desbloquean al leer una referencia: los que ya
// estaban y los nuevos.
export function desbloquearVersiculos(ref, desbloqueados) {
  const lista = Array.isArray(desbloqueados) ? desbloqueados.slice() : [];
  for (const clave of parsearReferencia(ref)) {
    if (!lista.includes(clave)) lista.push(clave);
  }
  return lista;
}

// Si el versículo elegido responde a la crisis.
export function acierta(ref, situacion) {
  if (!SITUACIONES[situacion] || !ref) return false;
  const temas = TEMAS[ref];
  return Array.isArray(temas) && temas.includes(situacion);
}

// Las opciones de una crisis: el versículo que la responde y dos distractores
// entre los que el jugador ya ha leído.
//
// El orden es siempre el mismo para los mismos versículos (no hay azar en la
// partida): el acierto no sale siempre en el mismo sitio y los distractores
// son los que tienen un tema propio, que son los que más confunden.
export function opcionesParaCrisis(situacion, desbloqueados) {
  const datos = SITUACIONES[situacion];
  if (!datos) return [];
  const lista = Array.isArray(desbloqueados) ? desbloqueados : [];
  if (!lista.includes(datos.versiculo)) return [];
  const candidatos = lista.filter((clave) => clave !== datos.versiculo);
  const conTema = candidatos.filter((clave) => TEMAS[clave] && !TEMAS[clave].includes(situacion));
  const sinTema = candidatos.filter((clave) => !TEMAS[clave]);
  const distractores = conTema.concat(sinTema).slice(0, 2);
  const elegidas = [datos.versiculo].concat(distractores);
  // El acierto se coloca en un sitio que depende de la crisis: nunca sale
  // siempre el primero.
  const posicion = (situacion.length + datos.versiculo.length) % elegidas.length;
  const ordenadas = elegidas.slice(posicion).concat(elegidas.slice(0, posicion));
  return ordenadas.map((ref) => ({
    ref,
    texto: textoDeVersiculo(ref),
    referencia: referenciaDeVersiculo(ref),
    correcta: ref === datos.versiculo
  }));
}
