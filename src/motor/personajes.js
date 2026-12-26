// Personajes del juego: figuras de primitivas y modelos 3D (.glb).
//
// Las figuras de primitivas estan siempre disponibles, de modo que el juego
// arranca al instante. Si el personaje tiene un modelo 3D, este se carga en
// segundo plano y sustituye a la figura cuando llega. Los dos casos comparten
// la misma interfaz (userData), asi que el resto del motor no cambia.
import * as THREE from "../../vendor/three.module.js";
import { crearEtiqueta, crearBrillo } from "./mundo.js";
import { FICHAS } from "../datos/fichas.js";
import { cargarModelo, crearPersonajeModelo, animacionPara, tieneModelo } from "./modelos3d.js";
import { obtenerTexturas, aplicarTextura, proyectarUV, ESCALA } from "./texturas.js";
import { POSTURAS, crearPostura, crearBase } from "./posturas.js";

export { FICHAS };

const POSES = {
  quieto: { bi: 0, bd: 0, cab: 0, cx: 0, cy: 0, dx: 0 },
  orar: { bi: -1.15, bd: -1.15, cab: 0.38, cx: 0.05, cy: 0, dx: 0 },
  alabar: { bi: -2.3, bd: -2.3, cab: -0.3, cx: -0.05, cy: 0, dx: 0 },
  senalar: { bi: 0, bd: -1.45, cab: 0, cx: 0, cy: 0, dx: 0 },
  temblar: { bi: 0.18, bd: 0.18, cab: 0.12, cx: 0, cy: 0, dx: 0.035 },
  arrodillado: { bi: -0.9, bd: -0.9, cab: 0.42, cx: 0.08, cy: -0.42, dx: 0 },
  // Sentado en el suelo: el cuerpo baja y las manos descansan sobre las rodillas.
  sentado: { bi: -0.55, bd: -0.55, cab: 0.06, cx: 0, cy: -0.46, dx: 0 },
  acostado: { bi: 0, bd: 0, cab: 0, cx: -Math.PI / 2, cy: 0.28, dx: 0 },
  golpear: { bi: 0, bd: -1.9, cab: 0, cx: 0.05, cy: 0, dx: 0 },
  reprender: { bi: -0.6, bd: -1.2, cab: 0, cx: 0.02, cy: 0, dx: 0 },
  // Atado: los brazos hacia atras, las manos juntas a la espalda y la cabeza baja.
  atado: { bi: 0.5, bd: 0.5, zi: 0.45, zd: -0.45, cab: 0.3, cx: 0.06, cy: 0, dx: 0 }
};

function material(color, brillante, opciones = {}) {
  if (brillante) {
    return new THREE.MeshBasicMaterial({ color, fog: false, ...opciones });
  }
  return new THREE.MeshStandardMaterial({ color, roughness: 0.9, ...opciones });
}

// Construye la figura de primitivas (el respaldo siempre disponible).
function figuraPrimitiva(f) {
  const cuerpo = new THREE.Group();
  cuerpo.scale.setScalar(f.escala || 1);

  const rep = f.repintar || {};
  const matTunica = material(rep.tunica !== undefined ? rep.tunica : f.tunica, f.brillante);
  const matManto = material(rep.manto !== undefined ? rep.manto : f.manto, f.brillante);
  const matPiel = material(f.piel, f.brillante);
  let matBarba = null;
  let matBaculo = null;

  const falda = new THREE.Mesh(new THREE.CylinderGeometry(0.25, f.mujer ? 0.44 : 0.4, 1.08, 12), matTunica);
  falda.position.y = 0.54;
  cuerpo.add(falda);

  const pecho = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.25, 0.42, 12), matTunica);
  pecho.position.y = 1.16;
  cuerpo.add(pecho);

  const manto = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.36, 0.3, 12), matManto);
  manto.position.y = 1.24;
  cuerpo.add(manto);

  const cabeza = new THREE.Group();
  cabeza.position.y = 1.5;
  cuerpo.add(cabeza);
  const rostro = new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 12), matPiel);
  cabeza.add(rostro);
  let matCabello = null;
  if (f.cabello !== undefined) {
    // Cabello suelto: un casquete que cubre la parte alta y el fondo de la
    // cabeza, una melena que cae por detrás y dos mechones delante de las
    // orejas. Las fichas que lo declaran no llevan turbante.
    matCabello = material(f.cabello, f.brillante);
    const casquete = new THREE.Mesh(
      new THREE.SphereGeometry(0.184, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.56),
      matCabello
    );
    casquete.name = "cabello";
    casquete.position.y = 0.012;
    casquete.rotation.x = -0.42;
    cabeza.add(casquete);
    const melena = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 10), matCabello);
    melena.name = "cabello";
    melena.scale.set(1.04, 1.7, 0.62);
    melena.position.set(0, -0.2, -0.1);
    cabeza.add(melena);
    for (const lado of [-1, 1]) {
      const mechon = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.32, 0.1), matCabello);
      mechon.name = "cabello";
      mechon.position.set(lado * 0.158, -0.13, 0);
      cabeza.add(mechon);
    }
  } else {
    const turbante = new THREE.Mesh(
      new THREE.SphereGeometry(0.195, 16, 10, 0, Math.PI * 2, 0, Math.PI * (f.mujer ? 0.72 : 0.58)),
      matManto
    );
    turbante.position.y = 0.02;
    cabeza.add(turbante);
    const caida = new THREE.Mesh(
      new THREE.BoxGeometry(f.mujer ? 0.44 : 0.34, f.mujer ? 0.62 : 0.46, 0.1),
      matManto
    );
    caida.position.set(0, f.mujer ? -0.28 : -0.2, -0.15);
    cabeza.add(caida);
  }
  if (f.barba) {
    matBarba = material(0x3a3028, f.brillante);
    const barba = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.3, 8), matBarba);
    barba.rotation.x = Math.PI;
    barba.position.set(0, -0.17, 0.1);
    cabeza.add(barba);
  }

  function crearBrazo(lado) {
    const pivote = new THREE.Group();
    pivote.position.set(lado * 0.33, 1.3, 0);
    const manga = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.085, 0.56, 8), matTunica);
    manga.position.y = -0.28;
    pivote.add(manga);
    const mano = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 6), matPiel);
    mano.position.y = -0.58;
    pivote.add(mano);
    return pivote;
  }
  const brazoIzq = crearBrazo(-1);
  const brazoDer = crearBrazo(1);
  cuerpo.add(brazoIzq, brazoDer);

  if (f.baculo) {
    matBaculo = new THREE.MeshStandardMaterial({ color: 0x5a4028, roughness: 0.9 });
    const baculo = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 1.75, 6), matBaculo);
    baculo.position.set(0, -0.45, 0.1);
    baculo.rotation.x = 0.25;
    brazoDer.add(baculo);
  }
  if (f.rico) {
    const cinto = new THREE.Mesh(
      new THREE.CylinderGeometry(0.265, 0.265, 0.1, 12),
      new THREE.MeshStandardMaterial({ color: 0xe2b23c, roughness: 0.35, metalness: 0.8 })
    );
    cinto.position.y = 0.92;
    cuerpo.add(cinto);
    const collar = new THREE.Mesh(
      new THREE.TorusGeometry(0.24, 0.035, 6, 16),
      new THREE.MeshStandardMaterial({ color: 0xe2b23c, roughness: 0.35, metalness: 0.8 })
    );
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 1.36;
    cuerpo.add(collar);
  }

  cuerpo.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = !f.brillante;
      o.receiveShadow = false;
    }
  });

  // Texturas de detalle: la figura de primitivas lleva las mismas que los
  // modelos 3D, para que el cambio de una a otra no se note.
  const texturas = obtenerTexturas();
  if (texturas) {
    const roles = new Map([
      [matTunica, "tela"],
      [matManto, "tela"],
      [matPiel, "piel"]
    ]);
    if (matBarba) roles.set(matBarba, "pelo");
    if (matCabello) roles.set(matCabello, "pelo");
    if (matBaculo) roles.set(matBaculo, "madera");
    cuerpo.traverse((o) => {
      if (!o.isMesh) return;
      const rol = roles.get(o.material) || "neutro";
      proyectarUV(o.geometry, ESCALA[rol]);
      aplicarTextura(o.material, rol, texturas);
    });
  }

  return {
    cuerpo,
    cabeza,
    brazoIzq,
    brazoDer,
    materiales: { tunica: [matTunica], manto: [matManto], piel: [matPiel], cabello: matCabello ? [matCabello] : [] }
  };
}

export function crearPersonaje(id, opciones = {}) {
  const f = { ...(FICHAS[id] || FICHAS.vecino), ...opciones };
  const grupo = new THREE.Group();
  const fig = figuraPrimitiva(f);
  grupo.add(fig.cuerpo);

  // El resplandor de los angeles. Se anade a un grupo propio para que
  // sobreviva al cambio de la figura de primitivas por el modelo 3D.
  let brillo = null;
  if (f.brillante) {
    brillo = new THREE.Group();
    const halo = crearBrillo(0xfff6d8, 5.5, 0.75);
    halo.position.y = 1.1;
    brillo.add(halo);
    const luz = new THREE.PointLight(0xfff0c8, 60, 34, 1.6);
    luz.position.y = 1.6;
    // Se guarda la intensidad original para poder apagarla cuando el
    // angel se oculta: una luz oculta sigue iluminando la escena.
    luz.userData.intensidadOriginal = luz.intensity;
    brillo.add(luz);
    fig.cuerpo.add(brillo);
  }
  // Una luz propia, sin halo: el personaje ilumina el sitio donde esta. La
  // usa el hombre del manto blanco, que camina por un desierto obscuro.
  if (f.luz) {
    if (!brillo) {
      brillo = new THREE.Group();
      fig.cuerpo.add(brillo);
    }
    const luz = new THREE.PointLight(f.luz.color || 0xfff0c8, f.luz.intensidad || 30, f.luz.alcance || 14, 1.6);
    luz.position.y = f.luz.y || 1.6;
    brillo.add(luz);
  }

  let etiqueta = null;
  // La altura de la etiqueta sobre la cabeza y la de a los pies. En los
  // primeros planos el nombre baja a los pies: sobre la cabeza tapa la cara.
  let etiquetaCabeza = 0;
  let etiquetaPies = 0;
  if (!f.sinEtiqueta) {
    etiqueta = crearEtiqueta(f.nombre);
    // La etiqueta se coloca un poco por encima de la cabeza. Los modelos 3D
    // son mas altos que las figuras de primitivas, asi que la altura se
    // reajusta cuando el modelo carga. Los animales van mas abajo: son
    // mucho mas pequeños que las personas.
    etiqueta.position.y = f.animal ? 0.85 * (f.escala || 1) : 2.05 * (f.escala || 1);
    etiquetaCabeza = etiqueta.position.y;
    etiquetaPies = (f.animal ? 0.18 : 0.32) * (f.escala || 1);
    grupo.add(etiqueta);
  }

  const u = {
    id,
    ficha: f,
    materiales: fig.materiales,
    cuerpo: fig.cuerpo,
    cabeza: fig.cabeza,
    brazoIzq: fig.brazoIzq,
    brazoDer: fig.brazoDer,
    etiqueta,
    etiquetaCabeza,
    etiquetaPies,
    modelo3d: false,
    gesto: "quieto",
    // Postura manual (las ligaduras de Nefi): si esta puesta, manda sobre la animacion.
    postura: null,
    // Postura base (sentado) o agarre (la mano en la barra): se aplican encima de la animacion.
    superposicion: null,
    // El brazo que la figura de primitivas levanta cuando algo la tiene agarrada.
    agarre: null,
    // La escena puede pedir que el personaje este sentado en el suelo.
    sentado: false,
    pose: { ...POSES.quieto },
    paso: 0,
    fase: Math.abs((id.length * 37) % 10),
    moviendose: false,
    velocidad: 0,
    flota: !!f.brillante
  };
  grupo.userData = u;

  // Actualizacion de la figura de primitivas.
  u.actualizarInterno = (dt, t) => {
    const base = POSES[u.gesto] || POSES.quieto;
    // Sentado en el suelo, la figura baja el cuerpo y sigue gesticulando.
    const objetivo = u.sentado && !u.moviendose ? { ...base, cx: 0, cy: POSES.sentado.cy, dx: 0 } : base;
    const k = Math.min(1, dt * 9);
    for (const clave of Object.keys(objetivo)) {
      const actual = u.pose[clave] || 0;
      u.pose[clave] = actual + (objetivo[clave] - actual) * k;
    }
    u.paso += ((u.moviendose ? 1 : 0) - u.paso) * Math.min(1, dt * 10);
    u.fase += dt * (u.velocidad > 5 ? 11.5 : 8) * u.paso;
    const s = Math.sin(u.fase);
    const p = u.pose;
    fig.cuerpo.position.y = p.cy + Math.abs(s) * 0.05 * u.paso + (u.flota ? 0.25 + Math.sin(t * 2) * 0.08 : 0);
    fig.cuerpo.position.x = p.dx !== 0 ? Math.sin(t * 38) * p.dx : 0;
    fig.cuerpo.rotation.x = p.cx + 0.07 * u.paso;
    fig.cabeza.rotation.x = p.cab;
    fig.brazoIzq.rotation.x = p.bi + s * 0.55 * u.paso;
    fig.brazoDer.rotation.x = p.bd - s * 0.55 * u.paso;
    fig.brazoIzq.rotation.z = p.zi || 0;
    fig.brazoDer.rotation.z = p.zd || 0;
    if (etiqueta) {
      etiqueta.material.opacity = 1;
    }
  };

  // Las posturas que nacen del gesto (orar de rodillas) o de la escena (sentado).
  const POSTURA_DEL_GESTO = { arrodillado: "hincado" };
  let controlPostura = null;
  let posturaActiva = null;
  u.actualizar = (dt, t) => {
    const clave = u.sentado && !u.moviendose ? "sentado" : POSTURA_DEL_GESTO[u.gesto] || null;
    if (clave !== posturaActiva) {
      if (controlPostura) controlPostura.soltar();
      controlPostura = null;
      posturaActiva = clave;
    }
    // Los modelos 3D llevan la postura en el esqueleto; la figura de
    // primitivas la resuelve con sus poses.
    if (clave && !controlPostura && u.modelo3d && !u.postura && !u.superposicion) {
      controlPostura = clave === "sentado"
        ? crearBase(grupo, POSTURAS.sentado)
        : crearPostura(grupo, POSTURAS[clave], { respirar: 0.03 });
    }
    u.actualizarInterno(dt, t);
    if (u.superposicion) u.superposicion(dt);
    // La figura de primitivas no tiene esqueleto: para agarrar, levanta el brazo.
    if (u.agarre && !u.modelo3d) {
      const brazo = u.agarre === "izq" ? u.brazoDer : u.brazoIzq;
      brazo.rotation.set(0, 0, Math.sign(brazo.position.x) * 0.8);
    }
  };

  // Si el personaje tiene modelo 3D, se carga en segundo plano y sustituye
  // a la figura de primitivas cuando este disponible.
  if (tieneModelo(id)) {
    cargarModelo(id).then((gltf) => {
      if (!gltf) return;
      const creado = crearPersonajeModelo(id, f, gltf);
      if (!creado) return;
      const m = creado.grupo;
      // Se retira la figura de primitivas y se deja el modelo en su lugar.
      grupo.remove(fig.cuerpo);
      grupo.add(m);
      // El resplandor pasa al modelo, para que no se pierda al cambiar.
      if (brillo) {
        fig.cuerpo.remove(brillo);
        m.add(brillo);
      }
      u.modelo3d = true;
      u.raiz = m;
      u.mixer = creado.datos.mixer;
      u.acciones = creado.datos.acciones;
      u.animacionActual = creado.datos.animacionActual;
      // El estado de la animacion vive en el jugador, no en el modelo: por eso
      // se reenvia el cambio al userData del personaje.
      u.activar = (nombre) => {
        const antes = u.animacionActual;
        creado.datos.activar(nombre);
        u.animacionActual = creado.datos.animacionActual;
        if (u.animacionActual !== antes && u.onAnimacion) {
          u.onAnimacion(u.animacionActual, antes);
        }
      };
      u.puedeAnimar = creado.datos.puedeAnimar;
      u.animacionActual = creado.datos.animacionActual;
      // Los materiales del modelo permiten cambiar el aspecto del personaje.
      u.materiales = creado.datos.materiales;
      // El motor vuelve a pintar la ropa (por ejemplo, las ropas de Labán)
      // sobre los materiales nuevos.
      if (u.alCargarModelo) u.alCargarModelo();
      // La etiqueta sube para quedar sobre la cabeza del modelo. En los
      // animales se mantiene baja, porque son mucho mas pequeños.
      if (etiqueta) {
        etiqueta.position.y = f.animal ? 0.85 * (f.escala || 1) : 1.95;
        u.etiquetaCabeza = etiqueta.position.y;
      }
      u.actualizarInterno = (dt, t) => {
        // Una postura manual (las ligaduras de Nefi) manda sobre la animacion.
        if (u.postura) {
          u.postura(dt, t);
          return;
        }
        const anim = animacionPara(u, {
          gesto: u.gesto,
          moviendose: u.moviendose,
          velocidad: u.velocidad
        });
        u.activar(anim);
        u.mixer.update(dt);
      };
    });
  }

  return grupo;
}

export function nombreDe(id) {
  return (FICHAS[id] && FICHAS[id].nombre) || id;
}

export function colorDe(id) {
  const f = FICHAS[id];
  if (!f) return "#e6b85c";
  return "#" + new THREE.Color(f.tunica).getHexString();
}
