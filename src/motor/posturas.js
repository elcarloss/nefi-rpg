// Posturas de los personajes: colocan los huesos del modelo 3D en una pose
// concreta, con una transición suave, y los devuelven a la animación cuando se
// sueltan.
//
// Hay tres tipos:
//   - Postura completa (crearPostura): manda sobre toda la animación. Se usa
//     para las ligaduras y para orar de rodillas.
//   - Postura base (crearBase): solo fija la cadera y las piernas, y deja que
//     la animación siga moviendo el torso, la cabeza y los brazos. Se usa para
//     estar sentado en el suelo.
//   - Agarre (crearAgarre): lleva la mano a un punto del mundo y la mantiene
//     allí. Se usa para caminar tomados de la barra de hierro.
import * as THREE from "../../vendor/three.module.js";

const ABAJO = new THREE.Vector3(0, -1, 0);
const EJE_X = new THREE.Vector3(1, 0, 0);
const EJE_Y = new THREE.Vector3(0, 1, 0);

// Giro que lleva un miembro que cuelga hacia abajo (-Y) a la direccion dada.
const hacia = (x, y, z) => new THREE.Quaternion().setFromUnitVectors(ABAJO, new THREE.Vector3(x, y, z).normalize());
const giroX = (angulo) => new THREE.Quaternion().setFromAxisAngle(EJE_X, angulo);
// Giro de un hueso hijo para que apunte en una direccion del mundo, dado el
// giro de su padre.
const relativo = (padre, x, y, z) => padre.clone().invert().multiply(hacia(x, y, z));

// Medidas del esqueleto (en unidades del modelo): del hombro al codo, y del
// codo al centro de la mano.
const BRAZO = 0.27;
const ANTEBRAZO = 0.285;

// Plantea el brazo (hombro, codo y mano) para que el centro de la mano caiga
// en el punto dado, en el espacio del torso. El codo cuelga hacia abajo y un
// poco hacia atrás. Escribe los giros del brazo y del antebrazo en destino.
function plantearBrazo(hombro, punto, qBrazo, qAntebrazo) {
  const dir = punto.clone().sub(hombro);
  let d = dir.length();
  if (d < 1e-4) {
    dir.set(0, -1, 0);
    d = 1e-4;
  } else {
    dir.divideScalar(d);
  }
  d = Math.min(BRAZO + ANTEBRAZO - 0.004, Math.max(Math.abs(BRAZO - ANTEBRAZO) + 0.004, d));
  const a = (BRAZO * BRAZO - ANTEBRAZO * ANTEBRAZO + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, BRAZO * BRAZO - a * a));
  const polo = new THREE.Vector3(0, -1, -0.45);
  polo.addScaledVector(dir, -polo.dot(dir));
  if (polo.lengthSq() < 1e-8) polo.set(0, 0, -1);
  polo.normalize();
  const codo = hombro.clone().addScaledVector(dir, a).addScaledVector(polo, h);
  const mano = hombro.clone().addScaledVector(dir, d);
  qBrazo.copy(hacia(codo.x - hombro.x, codo.y - hombro.y, codo.z - hombro.z));
  qAntebrazo.copy(relativo(qBrazo, mano.x - codo.x, mano.y - codo.y, mano.z - codo.z));
}

// Los giros del brazo de un lado para dejar la mano en un punto del torso.
function brazoHasta(lado, x, y, z) {
  const qBrazo = new THREE.Quaternion();
  const qAntebrazo = new THREE.Quaternion();
  plantearBrazo(new THREE.Vector3(lado * 0.23, 0.4, 0), new THREE.Vector3(x, y, z), qBrazo, qAntebrazo);
  return { brazo: qBrazo, antebrazo: qAntebrazo };
}

// Hincado: los muslos hacia delante, las espinillas por el suelo hacia atras,
// el cuerpo vencido y las manos juntas delante del pecho.
const MUSLO_HINCADO = hacia(0, -Math.cos(0.35), Math.sin(0.35));
const ESPINILLA_HINCADA = relativo(MUSLO_HINCADO, 0, 0, -1);
const MANOS_HINCADAS = { x: 0, y: 0.28, z: 0.25 };
const BRAZO_IZQ_HINCADO = brazoHasta(1, MANOS_HINCADAS.x, MANOS_HINCADAS.y, MANOS_HINCADAS.z);
const BRAZO_DER_HINCADO = brazoHasta(-1, MANOS_HINCADAS.x, MANOS_HINCADAS.y, MANOS_HINCADAS.z);

// Sentado en el suelo, sobre los talones.
const MUSLO_SENTADO = hacia(0, -Math.cos(1.08), Math.sin(1.08));
const ESPINILLA_SENTADA = relativo(MUSLO_SENTADO, 0, 0, -1);

// "rodilla" es la altura del centro de la rodilla sobre el suelo: con ella se
// calcula cuánto baja la cadera.
const RODILLA = 0.07;

export const POSTURAS = {
  // Nefi atado: las manos a la espalda, los pies juntos y la cabeza baja.
  atado: {
    gesto: "atado",
    brazo_izq: hacia(-0.39, -0.82, -0.43),
    brazo_der: hacia(0.39, -0.82, -0.43),
    muslo_izq: hacia(-0.045, -1, 0),
    muslo_der: hacia(0.045, -1, 0),
    torso: giroX(0.1),
    cabeza: giroX(0.28)
  },
  // Los hermanos: los brazos extendidos hacia Nefi, rodeandole las muñecas.
  atar: {
    gesto: "reprender",
    brazo_izq: hacia(0.12, -0.5, 0.86),
    brazo_der: hacia(-0.12, -0.5, 0.86),
    antebrazo_izq: giroX(-0.55),
    antebrazo_der: giroX(-0.55)
  },
  // Orar de rodillas.
  hincado: {
    gesto: "arrodillado",
    rodilla: RODILLA,
    muslo_izq: MUSLO_HINCADO,
    muslo_der: MUSLO_HINCADO,
    pierna_izq: ESPINILLA_HINCADA,
    pierna_der: ESPINILLA_HINCADA,
    pie_izq: giroX(Math.PI / 2),
    pie_der: giroX(Math.PI / 2),
    torso: giroX(0.2),
    cabeza: giroX(0.4),
    brazo_izq: BRAZO_IZQ_HINCADO.brazo,
    brazo_der: BRAZO_DER_HINCADO.brazo,
    antebrazo_izq: BRAZO_IZQ_HINCADO.antebrazo,
    antebrazo_der: BRAZO_DER_HINCADO.antebrazo
  },
  // Sentado en el suelo: solo la cadera y las piernas; el resto sigue animado.
  sentado: {
    gesto: "sentado",
    rodilla: RODILLA,
    muslo_izq: MUSLO_SENTADO,
    muslo_der: MUSLO_SENTADO,
    pierna_izq: ESPINILLA_SENTADA,
    pierna_der: ESPINILLA_SENTADA,
    pie_izq: giroX(Math.PI / 2),
    pie_der: giroX(Math.PI / 2)
  }
};

// Busca un nodo del esqueleto por su nombre.
export function buscarNodo(raiz, nombre) {
  let encontrado = null;
  if (!raiz) return null;
  raiz.traverse((o) => {
    if (!encontrado && o.name === nombre) encontrado = o;
  });
  return encontrado;
}

// Reúne los huesos que la postura mueve y cuánto tiene que bajar la cadera
// para que las rodillas toquen el suelo.
function preparar(personaje, postura) {
  const u = personaje.userData;
  const nodos = [];
  for (const [nombre, objetivo] of Object.entries(postura)) {
    if (nombre === "gesto" || nombre === "rodilla") continue;
    const nodo = buscarNodo(u.raiz, nombre);
    if (nodo) nodos.push({ nodo, inicio: nodo.quaternion.clone(), objetivo });
  }
  const estado = { nodos, cadera: null, bajar: 0, inicioY: 0 };
  const cadera = buscarNodo(u.raiz, "cadera");
  const muslo = buscarNodo(u.raiz, "muslo_izq");
  const pierna = buscarNodo(u.raiz, "pierna_izq");
  if (cadera && muslo && pierna && postura.rodilla !== undefined && postura.muslo_izq) {
    const eje = new THREE.Vector3(0, -1, 0).applyQuaternion(postura.muslo_izq);
    const alturaCadera = -muslo.position.y + pierna.position.length() * -eje.y + postura.rodilla;
    estado.cadera = cadera;
    estado.bajar = Math.max(0, cadera.position.y - alturaCadera);
    estado.inicioY = cadera.position.y;
  }
  return estado;
}

// Avanza la transición y devuelve cuánto de la postura se aplica (0 a 1).
function avanzar(estado, dt, duracion) {
  const paso = dt / Math.max(0.01, duracion);
  estado.k = estado.meta > estado.k ? Math.min(estado.meta, estado.k + paso) : Math.max(estado.meta, estado.k - paso);
  return estado.k * estado.k * (3 - 2 * estado.k);
}

// Coloca los huesos a medio camino (k = 0, la pose de partida; k = 1, la postura).
function aplicar(estado, s) {
  for (const { nodo, inicio, objetivo } of estado.nodos) {
    nodo.quaternion.copy(inicio).slerp(objetivo, s);
  }
  if (estado.cadera) estado.cadera.position.y = estado.inicioY - estado.bajar * s;
}

// Aplica una postura a un personaje y devuelve el control para soltarla.
// En los modelos 3D se detiene la animacion y se llevan los nodos del esqueleto
// a la postura; en las figuras de primitivas basta con cambiar el gesto.
export function crearPostura(personaje, postura, { duracion = 0.55, oscilar = 0, respirar = 0 } = {}) {
  const u = personaje.userData;
  if (!u.modelo3d || !u.raiz) {
    // Sin modelo 3D la figura de primitivas anima su propio gesto.
    u.gesto = postura.gesto || "quieto";
    return {
      soltar() {
        u.gesto = "quieto";
      },
      get activa() {
        return true;
      }
    };
  }
  const estado = preparar(personaje, postura);
  estado.k = 0;
  estado.meta = 1;
  const q = new THREE.Quaternion();
  const torso = estado.nodos.find((n) => n.nodo.name === "torso");
  const cabeza = estado.nodos.find((n) => n.nodo.name === "cabeza");
  u.postura = (dt, t) => {
    const s = avanzar(estado, dt, duracion);
    aplicar(estado, s);
    if (s >= 1) {
      // Con la postura ya alcanzada, un vaiven para que se note el forcejeo.
      if (oscilar) {
        q.setFromAxisAngle(EJE_Y, Math.sin(t * 9) * oscilar);
        for (const { nodo } of estado.nodos) nodo.quaternion.multiply(q);
      }
      // Y una respiracion lenta, para que el que ora no quede congelado.
      if (respirar) {
        const aire = Math.sin(t * 1.7);
        if (torso) {
          q.setFromAxisAngle(EJE_X, aire * respirar);
          torso.nodo.quaternion.multiply(q);
        }
        if (cabeza) {
          q.setFromAxisAngle(EJE_X, Math.sin(t * 1.7 + 0.7) * respirar * 0.6);
          cabeza.nodo.quaternion.multiply(q);
        }
      }
    }
    if (estado.meta === 0 && estado.k <= 0) u.postura = null;
  };
  return {
    soltar() {
      estado.meta = 0;
    },
    get activa() {
      return estado.k > 0;
    }
  };
}

// Postura base: se aplica encima de la animación, así que el personaje puede
// seguir gesticulando con el torso y los brazos (sentado, por ejemplo).
export function crearBase(personaje, postura, { duracion = 0.6 } = {}) {
  const u = personaje.userData;
  if (!u.modelo3d || !u.raiz) {
    return {
      soltar() {},
      get activa() {
        return false;
      }
    };
  }
  const estado = preparar(personaje, postura);
  estado.k = 0;
  estado.meta = 1;
  u.superposicion = (dt) => {
    // Se parte siempre de la pose que deja la animación en este cuadro: así
    // la postura entra y sale sin saltos.
    const s = avanzar(estado, dt, duracion);
    for (const { nodo, objetivo } of estado.nodos) nodo.quaternion.slerp(objetivo, s);
    if (estado.cadera) estado.cadera.position.y -= estado.bajar * s;
    if (estado.meta === 0 && estado.k <= 0) u.superposicion = null;
  };
  return {
    soltar() {
      estado.meta = 0;
    },
    get activa() {
      return estado.k > 0;
    }
  };
}

// Agarre: lleva la mano del lado dado ("izq" o "der") a un punto del mundo y
// la mantiene allí, con el codo colgando. El punto lo devuelve objetivo() en
// cada cuadro; si devuelve null, el brazo sigue a la animación.
export function crearAgarre(personaje, lado, objetivo, { duracion = 0.35 } = {}) {
  const u = personaje.userData;
  const estado = { k: 0, meta: 1, nodos: null };
  const inv = new THREE.Matrix4();
  const punto = new THREE.Vector3();
  const qBrazo = new THREE.Quaternion();
  const qAntebrazo = new THREE.Quaternion();
  u.superposicion = (dt) => {
    const s = avanzar(estado, dt, duracion);
    // El modelo 3D puede llegar después de pedir el agarre: mientras tanto, la
    // figura de primitivas levanta el brazo, y el agarre sigue vigente cuando
    // el modelo la sustituye.
    if (!u.modelo3d || !u.raiz) {
      u.agarre = estado.meta > 0 ? lado : null;
    } else {
      u.agarre = null;
      if (!estado.nodos) {
        const brazo = buscarNodo(u.raiz, "brazo_" + lado);
        const antebrazo = buscarNodo(u.raiz, "antebrazo_" + lado);
        const torso = buscarNodo(u.raiz, "torso");
        if (brazo && antebrazo && torso) estado.nodos = { brazo, antebrazo, torso };
      }
      const { brazo, antebrazo, torso } = estado.nodos || {};
      const mundo = objetivo(personaje);
      if (brazo && mundo) {
        // El punto del mundo, en el espacio del torso.
        torso.updateWorldMatrix(true, false);
        inv.copy(torso.matrixWorld).invert();
        punto.copy(mundo).applyMatrix4(inv);
        plantearBrazo(brazo.position, punto, qBrazo, qAntebrazo);
        brazo.quaternion.slerp(qBrazo, s);
        antebrazo.quaternion.slerp(qAntebrazo, s);
      }
    }
    if (estado.meta === 0 && estado.k <= 0) u.superposicion = null;
  };
  return {
    soltar() {
      estado.meta = 0;
    },
    get activa() {
      return estado.k > 0;
    }
  };
}
