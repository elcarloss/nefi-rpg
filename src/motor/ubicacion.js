// Compartir la ubicación del jugador: solo se pide cuando él lo decide.
//
// El módulo nunca lanza errores: devuelve { ok, mensaje } para que el juego
// pueda avisar con calma y seguir. La posición la da el navegador (GPS) y la
// envía el servidor junto con el consentimiento explícito del jugador.
//
// Para las pruebas se pueden cambiar las tres piezas: geolocalizar (pregunta
// al navegador), enviar (manda la posición) y sesion (la visita en la que
// está el jugador).

const ESPERA_MS = 12000;        // milisegundos que se espera por la posición
const MAX_PRECISION = 100000;   // metros: más allá esto no es una posición real

function mensajeDe(error) {
  const codigo = error && error.code;
  if (codigo === 1) return "No diste permiso para compartir la ubicación.";
  if (codigo === 2) return "No se pudo saber la ubicación.";
  if (codigo === 3) return "La ubicación tardó demasiado.";
  return (error && error.message) || "No se pudo compartir la ubicación.";
}

function decimal(valor) {
  if (typeof valor !== "number" || !isFinite(valor)) return null;
  return valor;
}

export function crearUbicacion({ geolocalizar, enviar, sesion } = {}) {
  let enCurso = false;

  function idSesion() {
    if (typeof sesion === "function") return String(sesion() || "");
    return String(sesion || "");
  }

  // La posición del navegador, como promesa.
  function pedirPosicion() {
    if (typeof geolocalizar === "function") return Promise.resolve(geolocalizar());
    return new Promise((resolver, rechazar) => {
      if (!navigator.geolocation) {
        rechazar(new Error("Este navegador no sabe pedir la ubicación."));
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (posicion) => resolver({
          latitude: posicion.coords.latitude,
          longitude: posicion.coords.longitude,
          accuracy_m: posicion.coords.accuracy
        }),
        (error) => rechazar(new Error(mensajeDe(error))),
        { enableHighAccuracy: false, timeout: ESPERA_MS, maximumAge: 60000 }
      );
    });
  }

  // Las coordenadas tienen que ser números de verdad y estar en su rango.
  function validar(posicion) {
    if (!posicion || typeof posicion !== "object") {
      return { ok: false, mensaje: "La ubicación llegó vacía." };
    }
    const latitud = decimal(posicion.latitude);
    const longitud = decimal(posicion.longitude);
    if (latitud === null || latitud < -90 || latitud > 90) {
      return { ok: false, mensaje: "La latitud no es válida." };
    }
    if (longitud === null || longitud < -180 || longitud > 180) {
      return { ok: false, mensaje: "La longitud no es válida." };
    }
    let precision = decimal(posicion.accuracy_m);
    if (precision === null || precision < 0) precision = 0;
    if (precision > MAX_PRECISION) precision = MAX_PRECISION;
    return {
      ok: true,
      datos: { latitude: latitud, longitude: longitud, accuracy_m: precision }
    };
  }

  // El envío al servidor, con su tiempo límite.
  async function mandar(datos, token) {
    const cuerpo = Object.assign(
      { consent: true, sesion: idSesion() },
      datos
    );
    if (typeof enviar === "function") {
      const respuesta = await enviar(cuerpo, token);
      if (respuesta === false) throw new Error("El servidor no aceptó la ubicación.");
      if (respuesta && typeof respuesta === "object") {
        if (respuesta.ok === false) {
          throw new Error(respuesta.mensaje || respuesta.error || "El servidor no aceptó la ubicación.");
        }
        return respuesta;
      }
      return { ok: true };
    }
    const control = new AbortController();
    const reloj = setTimeout(() => control.abort(), ESPERA_MS);
    try {
      const respuesta = await fetch("/api/ubicacion", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(cuerpo),
        signal: control.signal
      });
      const texto = await respuesta.text();
      let datosRespuesta = null;
      try {
        datosRespuesta = texto ? JSON.parse(texto) : null;
      } catch (e) {
        datosRespuesta = null;
      }
      if (!respuesta.ok) {
        const mensaje = datosRespuesta && (datosRespuesta.error || datosRespuesta.mensaje);
        throw new Error(mensaje || ("El servidor respondió con un error (" + respuesta.status + ")."));
      }
      return datosRespuesta || { ok: true };
    } catch (e) {
      if (e && e.name === "AbortError") throw new Error("El servidor tardó demasiado.");
      throw e;
    } finally {
      clearTimeout(reloj);
    }
  }

  // Compartir la ubicación. Devuelve { ok, mensaje } y nunca lanza.
  async function compartir(token) {
    if (enCurso) {
      return { ok: false, mensaje: "Ya se está pidiendo la ubicación." };
    }
    enCurso = true;
    try {
      const posicion = await pedirPosicion();
      const revisado = validar(posicion);
      if (!revisado.ok) return { ok: false, mensaje: revisado.mensaje };
      const respuesta = await mandar(revisado.datos, token);
      return {
        ok: true,
        mensaje: (respuesta && respuesta.mensaje) || "Ubicación compartida."
      };
    } catch (e) {
      return {
        ok: false,
        mensaje: (e && e.message) || "No se pudo compartir la ubicación."
      };
    } finally {
      enCurso = false;
    }
  }

  return {
    compartir,
    enCurso: () => enCurso
  };
}
