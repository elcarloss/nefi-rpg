// Guardado en el navegador (localStorage). Nunca lanza errores.
const CLAVE = "nefi-rpg-v1";

export function cargarGuardado() {
  try {
    const texto = window.localStorage.getItem(CLAVE);
    return texto ? JSON.parse(texto) : null;
  } catch (e) {
    return null;
  }
}

export function guardar(datos) {
  try {
    window.localStorage.setItem(CLAVE, JSON.stringify(datos));
    return true;
  } catch (e) {
    return false;
  }
}

export function borrarGuardado() {
  try {
    window.localStorage.removeItem(CLAVE);
  } catch (e) {
    /* sin almacenamiento disponible */
  }
}
