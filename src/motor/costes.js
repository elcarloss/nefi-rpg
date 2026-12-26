// El coste de fallar: si fallas un reto o una labor, no hay reintento gratis.
// Vuelves al campamento con algo perdido, y se acabaron los reintentos.
//
// Los costes van en orden: primero la comida (un dia menos), despues la fe (la
// mitad), y si no queda nada, un hermano se marcha.
export const TIPOS_COSTE = ["comida", "fe", "hermano"];

// Que se puede perder en cada coste.
export const DESCRIPCION_COSTE = {
  comida: "Un dia de comida menos: los bultos pesan mas.",
  fe: "La fe se resiente: la mitad, y el corazon dudoso.",
  hermano: "Un hermano se ha ido. No dice adonde."
};

// Aplica el primer coste que se puede pagar y devuelve lo que ha pasado.
// El coste se aplica una sola vez por capitulo: no se puede perder la misma
// cosa veinte veces.
export function aplicarCoste(estado, capitulo) {
  if (!estado) return null;
  if (!Array.isArray(estado.penalizaciones)) estado.penalizaciones = [];
  const id = String(capitulo);
  if (estado.penalizaciones.includes(id)) return null;

  const recursos = estado.recursos || (estado.recursos = {});
  if ((recursos.comida || 0) > 0) {
    recursos.comida -= 1;
    estado.penalizaciones.push(id);
    return { tipo: "comida", texto: DESCRIPCION_COSTE.comida, cambios: ["comida"] };
  }
  const fe = estado.fe || 0;
  // La fe solo se paga si hay de sobra: asi no se pierde dos veces seguidas.
  if (fe >= 4) {
    estado.fe = Math.floor(fe / 2);
    estado.penalizaciones.push(id);
    return { tipo: "fe", texto: DESCRIPCION_COSTE.fe, cambios: ["fe"] };
  }
  // Lo ultimo: un hermano se marcha. Solo una vez en toda la partida: que se
  // vaya un hermano es cosa seria.
  if (!estado.perdioHermano) {
    estado.obediencia = Math.max(0, (estado.obediencia || 0) - 2);
    estado.perdioHermano = true;
    estado.penalizaciones.push(id);
    return { tipo: "hermano", texto: DESCRIPCION_COSTE.hermano, cambios: ["obediencia"] };
  }
  // No queda nada que perder: se vuelve a intentar sin coste.
  return null;
}

// El texto que le toca al jugador segun el coste.
export function textoDelCoste(coste) {
  if (!coste) return "";
  return coste.texto;
}
