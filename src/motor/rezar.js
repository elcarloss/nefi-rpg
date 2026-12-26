// Rezar: la mecánica central del juego. En una crisis el jugador elige uno de
// los versículos que ya ha leído; si el versículo responde a la crisis, la fe
// sube y la crisis se calma; si no, la crisis golpea.
//
// Aqui vive la regla pura, sin interfaz: los modulos de la crisis y las
// pruebas la usan tal cual.
import { SITUACIONES, acierta } from "./versiculos.js";

export const FE_ACIERTO = 2;
export const FE_FALLO = -2;
export const FE_RENDICION = -1;
// Consultar el diario cuesta una vez por crisis, no cada vez que se abre.
export const COSTE_CONSULTA_FE = 1;

// Rezar con un versículo.
//
// Devuelve qué pasa: { acierto, fe, eco }. Si la situación no existe, o el
// versículo no está entre los leídos, no pasa nada: { acierto: false, fe: 0,
// eco: null, invalido: true }.
export function rezar(desbloqueados, situacion, elegido) {
  if (!SITUACIONES[situacion]) return { acierto: false, fe: 0, eco: null, invalido: true };
  const lista = Array.isArray(desbloqueados) ? desbloqueados : [];
  if (!elegido || !lista.includes(elegido)) return { acierto: false, fe: 0, eco: null, invalido: true };
  if (acierta(elegido, situacion)) {
    return { acierto: true, fe: FE_ACIERTO, eco: SITUACIONES[situacion].eco };
  }
  return { acierto: false, fe: FE_FALLO, eco: null };
}

// Rendirse: no rezar y dejar que la crisis golpee.
export function rendirse() {
  return { acierto: false, fe: FE_RENDICION, eco: null, rendido: true };
}

// Consultar el diario en plena crisis: cuesta fe, pero enseña los versículos
// que llevas encima.
export function consultarDiario() {
  return { acierto: false, fe: -COSTE_CONSULTA_FE, eco: null, consultado: true };
}
