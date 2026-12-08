// Personajes hechos con primitivas: túnica, manto, cabeza y brazos animados.
import * as THREE from "../../vendor/three.module.js";
import { crearEtiqueta, crearBrillo } from "./mundo.js";
import { FICHAS } from "../datos/fichas.js";

export { FICHAS };

const POSES = {
  quieto: { bi: 0, bd: 0, cab: 0, cx: 0, cy: 0, dx: 0 },
  orar: { bi: -1.15, bd: -1.15, cab: 0.38, cx: 0.05, cy: 0, dx: 0 },
  alabar: { bi: -2.3, bd: -2.3, cab: -0.3, cx: -0.05, cy: 0, dx: 0 },
  senalar: { bi: 0, bd: -1.45, cab: 0, cx: 0, cy: 0, dx: 0 },
  temblar: { bi: 0.18, bd: 0.18, cab: 0.12, cx: 0, cy: 0, dx: 0.035 },
  arrodillado: { bi: -0.9, bd: -0.9, cab: 0.42, cx: 0.08, cy: -0.42, dx: 0 },
  acostado: { bi: 0, bd: 0, cab: 0, cx: -Math.PI / 2, cy: 0.28, dx: 0 },
  golpear: { bi: 0, bd: -1.9, cab: 0, cx: 0.05, cy: 0, dx: 0 },
  reprender: { bi: -0.6, bd: -1.2, cab: 0, cx: 0.02, cy: 0, dx: 0 }
};

function material(color, brillante, opciones = {}) {
  if (brillante) {
    return new THREE.MeshBasicMaterial({ color, fog: false, ...opciones });
  }
  return new THREE.MeshStandardMaterial({ color, roughness: 0.9, ...opciones });
}

export function crearPersonaje(id, opciones = {}) {
  const f = { ...(FICHAS[id] || FICHAS.vecino), ...opciones };
  const grupo = new THREE.Group();
  const cuerpo = new THREE.Group();
  cuerpo.scale.setScalar(f.escala || 1);
  grupo.add(cuerpo);

  const matTunica = material(f.tunica, f.brillante);
  const matManto = material(f.manto, f.brillante);
  const matPiel = material(f.piel, f.brillante);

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
  if (f.barba) {
    const barba = new THREE.Mesh(
      new THREE.ConeGeometry(0.13, 0.3, 8),
      material(0x3a3028, f.brillante)
    );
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
    const baculo = new THREE.Mesh(
      new THREE.CylinderGeometry(0.03, 0.035, 1.75, 6),
      new THREE.MeshStandardMaterial({ color: 0x5a4028, roughness: 0.9 })
    );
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

  if (f.brillante) {
    const halo = crearBrillo(0xfff6d8, 5.5, 0.75);
    halo.position.y = 1.1;
    cuerpo.add(halo);
    const luz = new THREE.PointLight(0xfff0c8, 60, 34, 1.6);
    luz.position.y = 1.6;
    cuerpo.add(luz);
  }

  let etiqueta = null;
  if (!f.sinEtiqueta) {
    etiqueta = crearEtiqueta(f.nombre);
    etiqueta.position.y = 2.05 * (f.escala || 1);
    grupo.add(etiqueta);
  }

  const u = {
    id,
    ficha: f,
    materiales: { tunica: matTunica, manto: matManto, piel: matPiel },
    cuerpo,
    cabeza,
    brazoIzq,
    brazoDer,
    etiqueta,
    gesto: "quieto",
    pose: { ...POSES.quieto },
    paso: 0,
    fase: Math.abs((id.length * 37) % 10),
    moviendose: false,
    velocidad: 0,
    flota: !!f.brillante
  };
  grupo.userData = u;

  grupo.userData.actualizar = (dt, t) => {
    const objetivo = POSES[u.gesto] || POSES.quieto;
    const k = Math.min(1, dt * 9);
    for (const clave of Object.keys(objetivo)) {
      u.pose[clave] += (objetivo[clave] - u.pose[clave]) * k;
    }
    u.paso += ((u.moviendose ? 1 : 0) - u.paso) * Math.min(1, dt * 10);
    u.fase += dt * (u.velocidad > 5 ? 11.5 : 8) * u.paso;
    const s = Math.sin(u.fase);
    const p = u.pose;
    cuerpo.position.y = p.cy + Math.abs(s) * 0.05 * u.paso + (u.flota ? 0.25 + Math.sin(t * 2) * 0.08 : 0);
    cuerpo.position.x = p.dx !== 0 ? Math.sin(t * 38) * p.dx : 0;
    cuerpo.rotation.x = p.cx + 0.07 * u.paso;
    cabeza.rotation.x = p.cab;
    brazoIzq.rotation.x = p.bi + s * 0.55 * u.paso;
    brazoDer.rotation.x = p.bd - s * 0.55 * u.paso;
    if (etiqueta) {
      etiqueta.material.opacity = 1;
    }
  };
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
