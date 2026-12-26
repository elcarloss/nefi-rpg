// Las labores: un trabajo por capitulo. Cada labor es un minijuego del mismo
// motor de retos (talar, minar, coser, no mirar atras), con su texto, su
// recompensa y lo que deja en la mochila.
//
// El guion dice DONDE se hace el trabajo (el paso y sus dialogos); aqui esta
// COMO se hace y que da.
export const LABORES = {
  talar: {
    tipo: "talar",
    titulo: "Talar madera",
    texto:
      "El tronco tiene marcada una veta que sube y baja. Da el golpe con el hacha cuando el corazón esté sobre la veta.",
    textoExito: "La madera queda lista: el arco se puede tornear y la flecha enderezar.",
    textoFallo: "El hacha se ha resbalado y la madera se ha partido. Vuelve a intentarlo.",
    etiquetaVida: "Chances",
    etiquetaTiempo: "Tronco",
    parametros: { golpes: 8, fallos: 3, duracion: 50, velocidad: 0.42, velocidadMax: 0.85, altoVeta: 32 },
    recompensa: { fe: 1, obediencia: 1 },
    recursos: { lena: 2 }
  },
  minar: {
    tipo: "minar",
    titulo: "Minar mineral",
    texto:
      "La veta corre por debajo de la roca. Memoriza el camino que se enciende y repítelo con el pico, casilla por casilla.",
    textoExito: "Has bajado el mineral que hace falta para las herramientas.",
    textoFallo: "El pico se ha dado contra la piedra. Vuelve a intentarlo.",
    etiquetaVida: "Chances",
    etiquetaTiempo: "Veta",
    parametros: { rondas: 3, largo: 3, vida: 3, muestra: 0.6 },
    recompensa: { fe: 1, obediencia: 1 },
    recursos: { mineral: 2 }
  },
  coser: {
    tipo: "coser",
    titulo: "Coser las velas",
    texto:
      "La costura sube y baja, y en ella hay un roto. Lleva la aguja dentro de la costura y fuera del roto, y aguanta hasta el final.",
    textoExito: "Las velas quedan cosidas y firmes: el barco podrá zarpar.",
    textoFallo: "La costura se ha abierto. Vuelve a intentarlo.",
    etiquetaVida: "Chances",
    etiquetaTiempo: "Costura",
    parametros: { duracion: 22, vida: 3, puntadas: 20, altoBanda: 54, amplitud: 48, velocidad: 0.32, velocidadRoto: 0.16 },
    recompensa: { fe: 1, obediencia: 1 },
    recursos: { lena: 1 }
  },
  cazar: {
    tipo: "cazar",
    titulo: "Cazar",
    texto:
      "La presa huye del corazon. Acércate lo justo, sin espantarla, y dispara cuando este a tiro.",
    textoExito: "La caza ha sido buena: la familia tendra que comer.",
    textoFallo: "La presa se ha escapado y la flecha se ha ido al aire. Vuelve a intentarlo.",
    etiquetaVida: "Chances",
    etiquetaTiempo: "Caza",
    parametros: { presas: 3, duracion: 70, radio: 24, huida: 78, vida: 3 },
    recompensa: { fe: 1, amor: 1 },
    recursos: { comida: 2 }
  },
  sembrar: {
    tipo: "sembrar",
    titulo: "Sembrar el huerto",
    texto:
      "Tu padre ha preparado un huerto con semillas de toda especie. Pisa cada montoncito y siembra la semilla.",
    textoExito: "El huerto queda sembrado. En su tiempo sera un huerto de verdad.",
    textoFallo: "La semilla se ha caido fuera del surco. Vuelve a intentarlo.",
    etiquetaVida: "Semillas",
    etiquetaTiempo: "Huerto",
    parametros: { columnas: 3, filas: 2, radio: 26, duracion: 60, vida: 3 },
    recompensa: { fe: 1, obediencia: 1 },
    recursos: { semillas: 3 }
  },
  remar: {
    tipo: "remar",
    titulo: "Remar en la travesía",
    texto:
      "El oleaje empuja el barco. El corazon es el timon: mantenlo en la linea de la derrota para que el barco no se vaya de rumbo.",
    textoExito: "El barco ha seguido la derrota y nadie se ha mareado.",
    textoFallo: "El barco se ha ido de rumbo y ha escorado. Vuelve a intentarlo.",
    etiquetaVida: "Chances",
    etiquetaTiempo: "Derrota",
    parametros: { duracion: 24, vida: 3, zona: 44, margen: 1.0, oleaje: 110 },
    recompensa: { fe: 1, obediencia: 1 },
    recursos: { comida: 1 }
  },
  no_mirar: {
    tipo: "no_mirar",
    titulo: "No mirar atrás",
    texto:
      "El vapor de tinieblas sube desde atrás. No te muevas: cualquier movimiento es mirar atrás, y el vapor te alcanza.",
    textoExito: "El Señor te ha sostenido donde estabas. El vapor pasa de largo y no miraste.",
    textoFallo: "Has mirado atras. El vapor te alcanza y todo se vuelve negro.",
    etiquetaVida: "Vapor",
    etiquetaTiempo: "Aguantar",
    parametros: { duracion: 12, vida: 1 },
    recompensa: { fe: 2 },
    recursos: {}
  }
};

export const TIPOS_LABOR = Object.keys(LABORES);

// El labor de un tipo, o null si no existe.
export function laborDe(tipo) {
  return LABORES[tipo] || null;
}

// Los datos que se le pasan al motor de retos para jugar la labor.
export function datosDeLabor(tipo) {
  const labor = LABORES[tipo];
  if (!labor) return null;
  const datos = Object.assign({ tipo: labor.tipo }, labor.parametros);
  datos.texto = labor.texto;
  datos.textoExito = labor.textoExito;
  datos.textoFallo = labor.textoFallo;
  datos.etiquetaVida = labor.etiquetaVida;
  datos.etiquetaTiempo = labor.etiquetaTiempo;
  return datos;
}

// Lo que da el trabajo: los atributos que suben y lo que se lleva el jugador.
export function recompensaDe(tipo) {
  const labor = LABORES[tipo];
  if (!labor) return { atributos: {}, recursos: {} };
  return {
    atributos: Object.assign({}, labor.recompensa),
    recursos: Object.assign({}, labor.recursos)
  };
}

// Que un labor este bien escrito: el tipo existe, tiene texto y da algo.
export function validarLabor(labor, donde, aviso) {
  if (!labor || typeof labor !== "object") {
    aviso(`${donde}: "labor" debe ser un objeto`);
    return;
  }
  if (!TIPOS_LABOR.includes(labor.tipo)) aviso(`${donde}: labor de tipo desconocido ${labor.tipo}`);
  if (!labor.intro || !labor.exito || !labor.fallo) aviso(`${donde}: el labor necesita los dialogos intro, exito y fallo`);
}
