// Las ligaduras de Nefi (1 Nefi 7:16-18): las cuerdas que lo atan y las posturas
// que adoptan los personajes mientras dura la escena.
//
// El guion lo activa con `atado: true` (lo atan), `atado: false` (las
// ligaduras caen) y `acercar` (los que se lanzan sobre el o se interponen).
//
// Las posturas viven en posturas.js, junto con las de orar de rodillas y las de
// estar sentado: aquí se reexportan las que usa el guion de las ligaduras.
import * as THREE from "../../vendor/three.module.js";

export { POSTURAS, buscarNodo, crearPostura } from "./posturas.js";

// Los ejes que usan las cuerdas para orientarse.
const EJE_Y = new THREE.Vector3(0, 1, 0);
const EJE_Z = new THREE.Vector3(0, 0, 1);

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
