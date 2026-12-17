// Guardado de la partida en este equipo.
//
// Cada cuenta tiene su propia casilla, de modo que varias personas pueden
// jugar en el mismo equipo sin pisarse. La casilla antigua (la que usaba el
// juego antes de las cuentas) se conserva para poder importarla.

const CLAVE_LOCAL = "nefi-rpg-v1";
const PREFIJO = "nefi-rpg-partida-";

function memoria() {
  try {
    return typeof localStorage === "undefined" ? null : localStorage;
  } catch (e) {
    return null;
  }
}

export function casilla(cuenta) {
  return cuenta ? PREFIJO + cuenta : null;
}

// Devuelve la partida guardada. Sin cuenta se lee la casilla antigua.
export function cargarGuardado(cuenta) {
  const mem = memoria();
  if (!mem) return null;
  try {
    const texto = mem.getItem(cuenta ? PREFIJO + cuenta : CLAVE_LOCAL);
    return texto ? JSON.parse(texto) : null;
  } catch (e) {
    return null;
  }
}

// Guarda la partida. Sin cuenta no se guarda nada: en modo invitado la
// partida se pierde al cerrar la pestana.
export function guardar(datos, cuenta) {
  if (!cuenta) return false;
  const mem = memoria();
  if (!mem) return false;
  try {
    mem.setItem(PREFIJO + cuenta, JSON.stringify(datos));
    return true;
  } catch (e) {
    return false;
  }
}

export function borrarGuardado(cuenta) {
  const mem = memoria();
  if (!mem) return;
  try {
    mem.removeItem(cuenta ? PREFIJO + cuenta : CLAVE_LOCAL);
  } catch (e) {
    /* sin almacenamiento */
  }
}

// La partida de la casilla antigua (sin cuenta) para importarla al crear
// una cuenta: si el jugador ya habia jugado, no pierde su avance.
export function cargarGuardadoLocal() {
  return cargarGuardado(null);
}

export function borrarGuardadoLocal() {
  borrarGuardado(null);
}

export function listarCuentas() {
  const mem = memoria();
  if (!mem) return [];
  const cuentas = [];
  try {
    for (let i = 0; i < mem.length; i++) {
      const clave = mem.key(i);
      if (clave && clave.startsWith(PREFIJO)) cuentas.push(clave.slice(PREFIJO.length));
    }
  } catch (e) {
    return cuentas;
  }
  return cuentas.sort();
}
