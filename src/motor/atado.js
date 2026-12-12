// Las ligaduras de Nefi (1 Nefi 7:16-18): las cuerdas que lo atan y las posturas
// que adoptan los personajes mientras dura la escena.
//
// El guion lo activa con `atado: true` (lo atan), `atado: false` (las
// ligaduras caen) y `acercar` (los que se lanzan sobre el o se interponen).
import * as THREE from "../../vendor/three.module.js";

const ABAJO = new THREE.Vector3(0, -1, 0);
const EJE_X = new THREE.Vector3(1, 0, 0);
const EJE_Y = new THREE.Vector3(0, 1, 0);
const EJE_Z = new THREE.Vector3(0, 0, 1);

// Giro que lleva un miembro que cuelga hacia abajo (-Y) a la direccion dada.
const hacia = (x, y, z) => new THREE.Quaternion().setFromUnitVectors(ABAJO, new THREE.Vector3(x, y, z).normalize());
const giroX = (angulo) => new THREE.Quaternion().setFromAxisAngle(EJE_X, angulo);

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

// Aplica una postura a un personaje y devuelve el control para soltarla.
// En los modelos 3D se detiene la animacion y se llevan los nodos del esqueleto
// a la postura; en las figuras de primitivas basta con cambiar el gesto.
export function crearPostura(personaje, postura, { duracion = 0.55, oscilar = 0 } = {}) {
  const u = personaje.userData;
  const nodos = [];
  if (u.modelo3d && u.raiz) {
    for (const [nombre, objetivo] of Object.entries(postura)) {
      if (nombre === "gesto") continue;
      const nodo = buscarNodo(u.raiz, nombre);
      if (nodo) nodos.push({ nodo, inicio: nodo.quaternion.clone(), objetivo });
    }
  } else {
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
  let k = 0;
  let meta = 1;
  const q = new THREE.Quaternion();
  u.postura = (dt, t) => {
    const paso = dt / Math.max(0.01, duracion);
    k = meta > k ? Math.min(meta, k + paso) : Math.max(meta, k - paso);
    const s = k * k * (3 - 2 * k);
    for (const { nodo, inicio, objetivo } of nodos) {
      nodo.quaternion.copy(inicio).slerp(objetivo, s);
      // Con la postura ya alcanzada, un vaiven para que se note el forcejeo.
      if (oscilar && s >= 1) {
        q.setFromAxisAngle(EJE_Y, Math.sin(t * 9) * oscilar);
        nodo.quaternion.multiply(q);
      }
    }
    if (meta === 0 && k <= 0) u.postura = null;
  };
  return {
    soltar() {
      meta = 0;
    },
    get activa() {
      return k > 0;
    }
  };
}

// Las cuerdas: un anillo en cada muñeca y en cada tobillo, y un tramo que las
// une. Viven en el espacio del mundo, asi que siguen a los nodos del esqueleto
// mientras Nefi esta atado y, al soltarse, caen al suelo.
export function crearCuerdas() {
  const grupo = new THREE.Group();
  // Cuerda oscura, para que se distinga bien sobre la arena del desierto.
  const mat = new THREE.MeshStandardMaterial({ color: 0x5a3d22, roughness: 0.95 });
  const anillo = (radio, grosor) => {
    const m = new THREE.Mesh(new THREE.TorusGeometry(radio, grosor, 8, 18), mat);
    m.castShadow = true;
    return m;
  };
  const tramo = () => {
    const geo = new THREE.CylinderGeometry(0.028, 0.028, 1, 6);
    geo.translate(0, 0.5, 0);
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = true;
    return m;
  };
  const partes = {
    munecaIzq: anillo(0.08, 0.028),
    munecaDer: anillo(0.08, 0.028),
    tobilloIzq: anillo(0.085, 0.03),
    tobilloDer: anillo(0.085, 0.03),
    unionManos: tramo(),
    unionPies: tramo()
  };
  const piezas = Object.values(partes);
  for (const p of piezas) grupo.add(p);
  grupo.visible = false;

  // Altura a la que descansa cada pieza sobre el suelo.
  const REPOSO = 0.03;
  const estado = { modo: "oculto", escala: 0, caida: 0, velocidad: 0, alto: 0, espera: 0 };
  const v = new THREE.Vector3();

  const ocultar = () => {
    estado.modo = "oculto";
    estado.escala = 0;
    grupo.visible = false;
  };

  const colocar = (puntos) => {
    const anilloEn = (parte, dato) => {
      if (!dato) {
        parte.visible = false;
        return;
      }
      parte.position.copy(dato.p).sub(grupo.position);
      parte.quaternion.setFromUnitVectors(EJE_Z, dato.e);
      parte.scale.setScalar(estado.escala);
      parte.visible = estado.escala > 0.02;
    };
    const unir = (parte, a, b) => {
      if (!a || !b) {
        parte.visible = false;
        return;
      }
      const largo = a.p.distanceTo(b.p);
      parte.position.copy(a.p).sub(grupo.position);
      v.copy(b.p).sub(a.p).normalize();
      parte.quaternion.setFromUnitVectors(EJE_Y, v);
      parte.scale.set(1, Math.max(0.01, largo * estado.escala), 1);
      parte.visible = estado.escala >= 0.99;
    };
    anilloEn(partes.munecaIzq, puntos.munecaIzq);
    anilloEn(partes.munecaDer, puntos.munecaDer);
    anilloEn(partes.tobilloIzq, puntos.tobilloIzq);
    anilloEn(partes.tobilloDer, puntos.tobilloDer);
    unir(partes.unionManos, puntos.munecaIzq, puntos.munecaDer);
    unir(partes.unionPies, puntos.tobilloIzq, puntos.tobilloDer);
  };

  return {
    grupo,
    estado,
    // Empieza a ceñirse: los anillos crecen hasta su tamaño.
    mostrar(instantaneo = false) {
      estado.modo = instantaneo ? "visible" : "apareciendo";
      estado.escala = instantaneo ? 1 : 0;
      estado.caida = 0;
      estado.velocidad = 0;
      estado.espera = 0;
      for (const parte of piezas) parte.userData.inicio = null;
      grupo.rotation.set(0, 0, 0);
      grupo.visible = true;
    },
    // Las ligaduras se sueltan: cada pieza cae por su cuenta hasta el suelo y
    // alli se queda un momento antes de desaparecer.
    soltar() {
      if (estado.modo !== "visible" && estado.modo !== "apareciendo") return;
      let alto = 0;
      for (const parte of piezas) {
        parte.userData.inicio = parte.position.clone();
        parte.userData.escala0 = parte.scale.clone();
        alto = Math.max(alto, parte.position.y - REPOSO);
      }
      estado.alto = Math.max(0.05, alto);
      estado.modo = "cayendo";
      estado.caida = 0;
      estado.velocidad = 0;
      estado.espera = 0;
    },
    ocultar,
    // datos: { origen, puntos } con los puntos en el espacio del mundo.
    actualizar(dt, datos) {
      if (estado.modo === "oculto") return;
      if (estado.modo === "cayendo") {
        estado.velocidad += 9.8 * dt;
        estado.caida += estado.velocidad * dt;
        for (const parte of piezas) {
          const inicio = parte.userData.inicio;
          if (!inicio) continue;
          parte.position.y = Math.max(REPOSO, inicio.y - estado.caida);
        }
        if (estado.caida >= estado.alto) {
          estado.modo = "suelo";
          estado.espera = 2.6;
        }
        return;
      }
      if (estado.modo === "suelo") {
        // En el suelo: se quedan un rato y al final se encogen hasta desaparecer.
        estado.espera -= dt;
        if (estado.espera <= 0) {
          ocultar();
        } else if (estado.espera < 0.5) {
          const k = Math.max(0.02, estado.espera / 0.5);
          for (const parte of piezas) {
            const base = parte.userData.escala0;
            if (base) parte.scale.copy(base).multiplyScalar(k);
          }
        }
        return;
      }
      if (estado.modo === "apareciendo") {
        estado.escala = Math.min(1, estado.escala + dt / 0.45);
        if (estado.escala >= 1) estado.modo = "visible";
      }
      grupo.position.copy(datos.origen);
      colocar(datos.puntos);
    }
  };
}
