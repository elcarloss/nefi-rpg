// Constructor de mundo: todo se genera por código, sin imágenes externas.
import * as THREE from "../../vendor/three.module.js";

// ---------- Ruido determinista ----------
import { hash, ruido, ruidoFbm } from "./ruido.js";

export { hash, ruido, ruidoFbm };

// ---------- Ambientes ----------
export const AMBIENTES = {
  dia: {
    cielo: ["#2f6fc4", "#a9d2f2", "#d8c9a6"],
    sol: { color: 0xfff2dc, intensidad: 2.1, dir: [-0.45, 0.85, 0.35] },
    hemi: { cielo: 0xcfe4ff, suelo: 0xb89f74, intensidad: 0.62 },
    niebla: { color: "#d6c9ae", cerca: 70, lejos: 330 },
    estrellas: 0
  },
  tarde: {
    cielo: ["#3a6fb8", "#f0c98e", "#d9a86a"],
    sol: { color: 0xffd9a0, intensidad: 2.0, dir: [-0.6, 0.5, 0.4] },
    hemi: { cielo: 0xd8d8ff, suelo: 0xb08a5a, intensidad: 0.6 },
    niebla: { color: "#e2c59a", cerca: 60, lejos: 300 },
    estrellas: 0
  },
  atardecer: {
    cielo: ["#26366e", "#e8854a", "#f4c07a"],
    sol: { color: 0xff9a5a, intensidad: 2.0, dir: [-0.75, 0.28, 0.25] },
    hemi: { cielo: 0x9a8fd0, suelo: 0x8a5a3a, intensidad: 0.72 },
    niebla: { color: "#d98f62", cerca: 50, lejos: 280 },
    estrellas: 0.25
  },
  ocaso: {
    cielo: ["#1e2a5e", "#d9734a", "#f0b06a"],
    sol: { color: 0xffa25e, intensidad: 2.0, dir: [-0.7, 0.24, 0.3] },
    hemi: { cielo: 0x8f8fd8, suelo: 0x7a4e34, intensidad: 0.7 },
    niebla: { color: "#cf8458", cerca: 50, lejos: 270 },
    estrellas: 0.35
  },
  amanecer: {
    cielo: ["#3b6cb5", "#f2c9a0", "#e0b48a"],
    sol: { color: 0xffe2b8, intensidad: 1.9, dir: [0.7, 0.35, 0.3] },
    hemi: { cielo: 0xd0dcff, suelo: 0xb89a70, intensidad: 0.6 },
    niebla: { color: "#e6cfae", cerca: 60, lejos: 300 },
    estrellas: 0
  },
  noche: {
    cielo: ["#03040c", "#0b1226", "#141b2c"],
    sol: { color: 0x9db4ff, intensidad: 0.8, dir: [0.4, 0.75, -0.3] },
    hemi: { cielo: 0x3a4a7a, suelo: 0x151520, intensidad: 0.55 },
    niebla: { color: "#0c1220", cerca: 40, lejos: 230 },
    estrellas: 1
  }
};

function mezclaColor(a, b, t) {
  return new THREE.Color(a).lerp(new THREE.Color(b), t);
}

export function mezclarAmbiente(a, b, t) {
  if (t <= 0) return a;
  if (t >= 1) return b;
  const dir = new THREE.Vector3(...a.sol.dir).lerp(new THREE.Vector3(...b.sol.dir), t).normalize();
  return {
    cielo: [
      "#" + mezclaColor(a.cielo[0], b.cielo[0], t).getHexString(),
      "#" + mezclaColor(a.cielo[1], b.cielo[1], t).getHexString(),
      "#" + mezclaColor(a.cielo[2], b.cielo[2], t).getHexString()
    ],
    sol: {
      color: mezclaColor(a.sol.color, b.sol.color, t).getHex(),
      intensidad: a.sol.intensidad + (b.sol.intensidad - a.sol.intensidad) * t,
      dir: [dir.x, dir.y, dir.z]
    },
    hemi: {
      cielo: mezclaColor(a.hemi.cielo, b.hemi.cielo, t).getHex(),
      suelo: mezclaColor(a.hemi.suelo, b.hemi.suelo, t).getHex(),
      intensidad: a.hemi.intensidad + (b.hemi.intensidad - a.hemi.intensidad) * t
    },
    niebla: {
      color: "#" + mezclaColor(a.niebla.color, b.niebla.color, t).getHexString(),
      cerca: a.niebla.cerca + (b.niebla.cerca - a.niebla.cerca) * t,
      lejos: a.niebla.lejos + (b.niebla.lejos - a.niebla.lejos) * t
    },
    estrellas: a.estrellas + (b.estrellas - a.estrellas) * t
  };
}

// ---------- Cielo y luces ----------
export function crearCielo(amb) {
  const geo = new THREE.SphereGeometry(700, 32, 20);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      cTop: { value: new THREE.Color(amb.cielo[0]) },
      cHor: { value: new THREE.Color(amb.cielo[1]) },
      cBot: { value: new THREE.Color(amb.cielo[2]) },
      sunDir: { value: new THREE.Vector3(...amb.sol.dir).normalize() },
      sunColor: { value: new THREE.Color(amb.sol.color) },
      sunSize: { value: 700 }
    },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform vec3 cTop;
      uniform vec3 cHor;
      uniform vec3 cBot;
      uniform vec3 sunDir;
      uniform vec3 sunColor;
      uniform float sunSize;
      varying vec3 vDir;
      void main() {
        vec3 d = normalize(vDir);
        float h = d.y;
        vec3 col = h > 0.0
          ? mix(cHor, cTop, pow(clamp(h, 0.0, 1.0), 0.6))
          : mix(cHor, cBot, clamp(-h * 4.0, 0.0, 1.0));
        float s = max(dot(d, normalize(sunDir)), 0.0);
        col += sunColor * (pow(s, sunSize) * 2.0 + pow(s, 14.0) * 0.22);
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const malla = new THREE.Mesh(geo, mat);
  malla.renderOrder = -10;
  malla.frustumCulled = false;

  // Estrellas
  const cantidad = 900;
  const posiciones = new Float32Array(cantidad * 3);
  let semilla = 7;
  const azar = () => {
    semilla = (semilla * 16807) % 2147483647;
    return semilla / 2147483647;
  };
  for (let i = 0; i < cantidad; i++) {
    const u = azar();
    const v = azar();
    const theta = u * Math.PI * 2;
    const phi = Math.acos(1 - v * 0.95);
    const r = 650;
    posiciones[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    posiciones[i * 3 + 1] = r * Math.cos(phi);
    posiciones[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  const geoEstrellas = new THREE.BufferGeometry();
  geoEstrellas.setAttribute("position", new THREE.BufferAttribute(posiciones, 3));
  const matEstrellas = new THREE.PointsMaterial({
    color: 0xffffff,
    size: 2.1,
    sizeAttenuation: false,
    transparent: true,
    opacity: amb.estrellas,
    depthWrite: false,
    fog: false
  });
  const estrellas = new THREE.Points(geoEstrellas, matEstrellas);
  estrellas.renderOrder = -9;
  estrellas.frustumCulled = false;

  const grupo = new THREE.Group();
  grupo.add(malla, estrellas);

  grupo.userData.aplicar = (nuevo) => {
    mat.uniforms.cTop.value.set(nuevo.cielo[0]);
    mat.uniforms.cHor.value.set(nuevo.cielo[1]);
    mat.uniforms.cBot.value.set(nuevo.cielo[2]);
    mat.uniforms.sunDir.value.set(...nuevo.sol.dir).normalize();
    mat.uniforms.sunColor.value.set(nuevo.sol.color);
    matEstrellas.opacity = nuevo.estrellas;
    estrellas.visible = nuevo.estrellas > 0.01;
  };
  return grupo;
}

export function crearLuces(escena, amb) {
  const hemi = new THREE.HemisphereLight(amb.hemi.cielo, amb.hemi.suelo, amb.hemi.intensidad);
  const sol = new THREE.DirectionalLight(amb.sol.color, amb.sol.intensidad);
  sol.castShadow = true;
  sol.shadow.mapSize.set(2048, 2048);
  const cam = sol.shadow.camera;
  cam.left = -80;
  cam.right = 80;
  cam.top = 80;
  cam.bottom = -80;
  cam.near = 1;
  cam.far = 320;
  sol.shadow.bias = -0.0005;
  sol.shadow.normalBias = 0.04;
  escena.add(hemi, sol, sol.target);
  const dir = new THREE.Vector3(...amb.sol.dir).normalize();

  function seguir(x, y, z) {
    sol.target.position.set(x, y, z);
    sol.position.set(x + dir.x * 110, y + dir.y * 110, z + dir.z * 110);
  }
  function aplicar(nuevo) {
    dir.set(...nuevo.sol.dir).normalize();
    sol.color.set(nuevo.sol.color);
    sol.intensity = nuevo.sol.intensidad;
    hemi.color.set(nuevo.hemi.cielo);
    hemi.groundColor.set(nuevo.hemi.suelo);
    hemi.intensity = nuevo.hemi.intensidad;
  }
  return { hemi, sol, seguir, aplicar };
}

export function crearNiebla(escena, amb) {
  escena.fog = new THREE.Fog(amb.niebla.color, amb.niebla.cerca, amb.niebla.lejos);
  return (nuevo) => {
    escena.fog.color.set(nuevo.niebla.color);
    escena.fog.near = nuevo.niebla.cerca;
    escena.fog.far = nuevo.niebla.lejos;
  };
}

// ---------- Terreno y agua ----------
export function crearTerreno({ ancho, fondo, altura, color, segmentos = 96 }) {
  const geo = new THREE.PlaneGeometry(ancho, fondo, segmentos, segmentos);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const colores = new Float32Array(pos.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const h = altura(x, z);
    pos.setY(i, h);
    color(x, z, h, c);
    colores[i * 3] = c.r;
    colores[i * 3 + 1] = c.g;
    colores[i * 3 + 2] = c.b;
  }
  geo.setAttribute("color", new THREE.BufferAttribute(colores, 3));
  geo.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96, metalness: 0 });
  const malla = new THREE.Mesh(geo, mat);
  malla.receiveShadow = true;
  return malla;
}

export function crearAgua({ ancho, fondo, x = 0, z = 0, y = -0.35, color = 0x2c7da0, opacidad = 0.86, segmentos = 36 }) {
  const geo = new THREE.PlaneGeometry(ancho, fondo, segmentos, segmentos);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshStandardMaterial({
    color,
    transparent: true,
    opacity: opacidad,
    roughness: 0.16,
    metalness: 0.3
  });
  const malla = new THREE.Mesh(geo, mat);
  malla.position.set(x, y, z);
  malla.receiveShadow = true;
  const base = geo.attributes.position.array.slice();
  malla.userData.actualizar = (t) => {
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const bx = base[i * 3];
      const bz = base[i * 3 + 2];
      p.setY(i, Math.sin(bx * 0.33 + t * 1.3) * 0.06 + Math.cos(bz * 0.29 + t * 1.1) * 0.06);
    }
    p.needsUpdate = true;
  };
  return malla;
}

// ---------- Texturas generadas ----------
let brilloCache = null;
export function texturaBrillo() {
  if (brilloCache) return brilloCache;
  const lienzo = document.createElement("canvas");
  lienzo.width = lienzo.height = 128;
  const ctx = lienzo.getContext("2d");
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.25, "rgba(255,255,255,0.55)");
  g.addColorStop(0.6, "rgba(255,255,255,0.14)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  brilloCache = new THREE.CanvasTexture(lienzo);
  brilloCache.colorSpace = THREE.SRGBColorSpace;
  return brilloCache;
}

export function crearBrillo(color = 0xffffff, escala = 4, opacidad = 0.8) {
  const mat = new THREE.SpriteMaterial({
    map: texturaBrillo(),
    color,
    transparent: true,
    opacity: opacidad,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(escala, escala, 1);
  return sprite;
}

export function crearEtiqueta(texto, { color = "#f6eedc", fondo = "rgba(22,16,10,0.72)" } = {}) {
  const lienzo = document.createElement("canvas");
  const ctx = lienzo.getContext("2d");
  const fuente = "600 30px Georgia, 'Times New Roman', serif";
  ctx.font = fuente;
  const ancho = Math.ceil(ctx.measureText(texto).width) + 28;
  lienzo.width = ancho;
  lienzo.height = 52;
  ctx.font = fuente;
  ctx.fillStyle = fondo;
  const r = 14;
  ctx.beginPath();
  ctx.moveTo(r, 4);
  ctx.arcTo(ancho - 4, 4, ancho - 4, 48, r);
  ctx.arcTo(ancho - 4, 48, 4, 48, r);
  ctx.arcTo(4, 48, 4, 4, r);
  ctx.arcTo(4, 4, ancho - 4, 4, r);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = color;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(texto, ancho / 2, 27);
  const tex = new THREE.CanvasTexture(lienzo);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, fog: false });
  const sprite = new THREE.Sprite(mat);
  const alto = 0.42;
  sprite.scale.set((ancho / 52) * alto, alto, 1);
  sprite.renderOrder = 20;
  return sprite;
}

// ---------- Construcciones ----------
function cajaObstaculo(x, z, ancho, fondo) {
  return { tipo: "caja", minX: x - ancho / 2, maxX: x + ancho / 2, minZ: z - fondo / 2, maxZ: z + fondo / 2 };
}

export function crearMuro({ x1, z1, x2, z2, alto = 7, grosor = 2.6, color = 0xcbb28a }) {
  const grupo = new THREE.Group();
  const dx = x2 - x1;
  const dz = z2 - z1;
  const largo = Math.hypot(dx, dz);
  const ang = Math.atan2(dx, dz);
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.95 });
  const cuerpo = new THREE.Mesh(new THREE.BoxGeometry(grosor, alto, largo), mat);
  cuerpo.position.set((x1 + x2) / 2, alto / 2, (z1 + z2) / 2);
  cuerpo.rotation.y = ang;
  cuerpo.castShadow = true;
  cuerpo.receiveShadow = true;
  grupo.add(cuerpo);

  const zocalo = new THREE.Mesh(new THREE.BoxGeometry(grosor + 0.5, 0.8, largo), mat);
  zocalo.position.set((x1 + x2) / 2, 0.4, (z1 + z2) / 2);
  zocalo.rotation.y = ang;
  zocalo.receiveShadow = true;
  grupo.add(zocalo);

  const cantidad = Math.max(2, Math.floor(largo / 2.2));
  const merlon = new THREE.BoxGeometry(grosor, 0.9, 1.1);
  const almenas = new THREE.InstancedMesh(merlon, mat, cantidad);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ang);
  for (let i = 0; i < cantidad; i++) {
    const t = (i + 0.5) / cantidad;
    m.compose(
      new THREE.Vector3(x1 + dx * t, alto + 0.45, z1 + dz * t),
      q,
      new THREE.Vector3(1, 1, 1)
    );
    almenas.setMatrixAt(i, m);
  }
  almenas.castShadow = true;
  grupo.add(almenas);

  const minX = Math.min(x1, x2) - grosor / 2;
  const maxX = Math.max(x1, x2) + grosor / 2;
  const minZ = Math.min(z1, z2) - grosor / 2;
  const maxZ = Math.max(z1, z2) + grosor / 2;
  grupo.userData.obstaculos = [{ tipo: "caja", minX, maxX, minZ, maxZ }];
  return grupo;
}

export function crearCasa({ x, z, ancho = 8, fondo = 8, alto = 4.2, color = 0xd9c29a, puerta = "sur", semilla = 1, adorno = true }) {
  const grupo = new THREE.Group();
  grupo.position.set(x, 0, z);
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.94 });
  const matOscuro = new THREE.MeshStandardMaterial({ color: 0x2a1c12, roughness: 1 });
  const matBorde = new THREE.MeshStandardMaterial({ color: new THREE.Color(color).multiplyScalar(0.86), roughness: 0.95 });

  const cuerpo = new THREE.Mesh(new THREE.BoxGeometry(ancho, alto, fondo), mat);
  cuerpo.position.y = alto / 2;
  cuerpo.castShadow = true;
  cuerpo.receiveShadow = true;
  grupo.add(cuerpo);

  const parapeto = 0.55;
  const bordes = [
    [ancho, parapeto, 0.4, 0, alto + parapeto / 2, fondo / 2 - 0.2],
    [ancho, parapeto, 0.4, 0, alto + parapeto / 2, -fondo / 2 + 0.2],
    [0.4, parapeto, fondo, ancho / 2 - 0.2, alto + parapeto / 2, 0],
    [0.4, parapeto, fondo, -ancho / 2 + 0.2, alto + parapeto / 2, 0]
  ];
  for (const [w, h, d, px, py, pz] of bordes) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), matBorde);
    b.position.set(px, py, pz);
    b.castShadow = true;
    grupo.add(b);
  }

  // Puerta y ventanas en la cara indicada.
  const lado = puerta === "sur" ? [0, 1] : puerta === "norte" ? [0, -1] : puerta === "este" ? [1, 0] : [-1, 0];
  const puertaM = new THREE.Mesh(new THREE.BoxGeometry(lado[0] ? 0.12 : 1.3, 2.3, lado[0] ? 1.3 : 0.12), matOscuro);
  puertaM.position.set(lado[0] * (ancho / 2 + 0.02), 1.15, lado[1] * (fondo / 2 + 0.02));
  grupo.add(puertaM);
  const marco = new THREE.Mesh(new THREE.BoxGeometry(lado[0] ? 0.1 : 1.7, 0.25, lado[0] ? 1.7 : 0.1), matBorde);
  marco.position.set(lado[0] * (ancho / 2 + 0.03), 2.45, lado[1] * (fondo / 2 + 0.03));
  grupo.add(marco);

  const ventanas = 2;
  for (let i = 0; i < ventanas; i++) {
    const desplazamiento = (i === 0 ? -1 : 1) * (ancho / 2 - 1.5);
    const v = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.8, 0.12), matOscuro);
    if (lado[1] !== 0) v.position.set(desplazamiento, alto * 0.62, lado[1] * (fondo / 2 + 0.02));
    else {
      v.rotation.y = Math.PI / 2;
      v.position.set(lado[0] * (ancho / 2 + 0.02), alto * 0.62, (i === 0 ? -1 : 1) * (fondo / 2 - 1.5));
    }
    grupo.add(v);
  }

  if (adorno && hash(semilla, 3, semilla) > 0.45) {
    const escalera = new THREE.Mesh(new THREE.BoxGeometry(2, 1.5, 2.2), mat);
    escalera.position.set(ancho / 2 - 1.4, alto + 0.75, -fondo / 2 + 1.5);
    escalera.castShadow = true;
    grupo.add(escalera);
  }
  grupo.userData.obstaculos = [cajaObstaculo(x, z, ancho + 0.3, fondo + 0.3)];
  return grupo;
}

export function crearTienda({ x, z, ancho = 7, fondo = 5, alto = 3, color = 0x3a2e25, rot = 0 }) {
  const grupo = new THREE.Group();
  grupo.position.set(x, 0, z);
  grupo.rotation.y = rot;
  const geo = new THREE.ConeGeometry(1, alto, 4, 1);
  geo.rotateY(Math.PI / 4);
  const tela = new THREE.Mesh(
    geo,
    new THREE.MeshStandardMaterial({ color, roughness: 1, flatShading: true })
  );
  tela.scale.set(ancho / Math.SQRT2, 1, fondo / Math.SQRT2);
  tela.position.y = alto / 2;
  tela.castShadow = true;
  tela.receiveShadow = true;
  grupo.add(tela);

  const entrada = new THREE.Mesh(
    new THREE.BoxGeometry(ancho * 0.28, alto * 0.5, 0.15),
    new THREE.MeshStandardMaterial({ color: 0x140e09, roughness: 1 })
  );
  entrada.position.set(0, alto * 0.25, fondo / 2 - 0.25);
  grupo.add(entrada);

  const poste = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.06, alto + 0.5, 6),
    new THREE.MeshStandardMaterial({ color: 0x5a4028, roughness: 0.9 })
  );
  poste.position.set(0, (alto + 0.5) / 2, fondo / 2 - 0.1);
  poste.castShadow = true;
  grupo.add(poste);

  grupo.userData.obstaculos = [{ tipo: "circulo", x, z, r: Math.max(ancho, fondo) * 0.38 }];
  return grupo;
}

export function crearPalmera({ x, z, alto = 6, semilla = 1, inclinacion = 0.16 }) {
  const grupo = new THREE.Group();
  grupo.position.set(x, 0, z);
  const matTronco = new THREE.MeshStandardMaterial({ color: 0x7a5a3a, roughness: 0.95, flatShading: true });
  const matHoja = new THREE.MeshStandardMaterial({ color: 0x3f7a3a, roughness: 0.85, flatShading: true, side: THREE.DoubleSide });
  const segmentos = 6;
  let px = 0;
  let py = 0;
  let pz = 0;
  const giro = hash(semilla, 1, semilla) * Math.PI * 2;
  for (let i = 0; i < segmentos; i++) {
    const t = i / segmentos;
    const r = 0.24 - t * 0.08;
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.9, r, alto / segmentos + 0.12, 6), matTronco);
    const paso = alto / segmentos;
    const curva = inclinacion * t * t * alto;
    seg.position.set(px + Math.cos(giro) * curva * 0.5, py + paso / 2, pz + Math.sin(giro) * curva * 0.5);
    seg.rotation.z = -Math.cos(giro) * inclinacion * t * 1.6;
    seg.rotation.x = Math.sin(giro) * inclinacion * t * 1.6;
    seg.castShadow = true;
    grupo.add(seg);
    px += Math.cos(giro) * curva * 0.5;
    pz += Math.sin(giro) * curva * 0.5;
    py += paso;
  }
  const copa = new THREE.Group();
  copa.position.set(px, py, pz);
  const hojas = 9;
  for (let i = 0; i < hojas; i++) {
    const geo = new THREE.ConeGeometry(0.42, 3.1, 5);
    geo.translate(0, 1.55, 0);
    geo.scale(1, 1, 0.22);
    const hoja = new THREE.Mesh(geo, matHoja);
    const ang = (i / hojas) * Math.PI * 2 + hash(semilla, i, 5) * 0.4;
    const caida = i % 2 === 0 ? 1.15 : 1.75;
    hoja.rotation.set(0, ang, -caida);
    hoja.castShadow = true;
    copa.add(hoja);
  }
  grupo.add(copa);
  const dattes = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 6, 5),
    new THREE.MeshStandardMaterial({ color: 0xb5651d, roughness: 0.8 })
  );
  dattes.position.set(px, py - 0.3, pz);
  grupo.add(dattes);
  grupo.userData.obstaculos = [{ tipo: "circulo", x, z, r: 0.45 }];
  return grupo;
}

export function crearRoca({ x, z, escala = 1, semilla = 1, color = 0x9a8b76, y = 0, alto = 0.75 }) {
  const geo = new THREE.IcosahedronGeometry(1, 1);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);
    const n = 0.78 + ruidoFbm(vx * 1.7 + semilla, vz * 1.7 + vy * 1.3, semilla, 2) * 0.5;
    pos.setXYZ(i, vx * n, vy * n, vz * n);
  }
  geo.computeVertexNormals();
  const malla = new THREE.Mesh(
    geo,
    new THREE.MeshStandardMaterial({ color, roughness: 0.95, flatShading: true })
  );
  malla.scale.set(escala, escala * alto, escala);
  malla.position.set(x, y + escala * alto * 0.35, z);
  malla.rotation.y = hash(semilla, 9, semilla) * Math.PI;
  malla.castShadow = true;
  malla.receiveShadow = true;
  malla.userData.obstaculos = [{ tipo: "circulo", x, z, r: escala * 0.85 }];
  return malla;
}

export function crearAntorcha({ x, z, y = 0, alto = 2.2 }) {
  const grupo = new THREE.Group();
  grupo.position.set(x, y, z);
  const poste = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.08, alto, 6),
    new THREE.MeshStandardMaterial({ color: 0x4a3524, roughness: 0.9 })
  );
  poste.position.y = alto / 2;
  poste.castShadow = true;
  grupo.add(poste);
  const llama = new THREE.Mesh(
    new THREE.ConeGeometry(0.2, 0.6, 6),
    new THREE.MeshBasicMaterial({ color: 0xffb347, fog: false })
  );
  llama.position.y = alto + 0.25;
  grupo.add(llama);
  const luz = new THREE.PointLight(0xff9440, 26, 20, 1.8);
  luz.position.y = alto + 0.35;
  grupo.add(luz);
  const halo = crearBrillo(0xff9a3c, 3.2, 0.55);
  halo.position.y = alto + 0.3;
  grupo.add(halo);
  grupo.userData.actualizar = (t) => {
    const f = 0.85 + Math.sin(t * 11 + x) * 0.08 + Math.sin(t * 23 + z) * 0.06;
    luz.intensity = 26 * f;
    llama.scale.set(1, 0.9 + f * 0.25, 1);
  };
  grupo.userData.obstaculos = [{ tipo: "circulo", x, z, r: 0.3 }];
  return grupo;
}

export function crearAltar({ x, z }) {
  const grupo = new THREE.Group();
  grupo.position.set(x, 0, z);
  const mat = new THREE.MeshStandardMaterial({ color: 0x8d7f6c, roughness: 0.95, flatShading: true });
  const piedra = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.05, 0.5, 8), mat);
  piedra.position.y = 0.25;
  piedra.castShadow = true;
  piedra.receiveShadow = true;
  grupo.add(piedra);
  for (let i = 0; i < 7; i++) {
    const ang = (i / 7) * Math.PI * 2;
    const p = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 0), mat);
    p.position.set(Math.cos(ang) * 1.35, 0.16, Math.sin(ang) * 1.35);
    p.castShadow = true;
    grupo.add(p);
  }
  const brasa = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 8, 6),
    new THREE.MeshBasicMaterial({ color: 0xff8a3a, fog: false })
  );
  brasa.position.y = 0.56;
  grupo.add(brasa);
  const luz = new THREE.PointLight(0xff8a3a, 5, 8, 2);
  luz.position.y = 0.9;
  grupo.add(luz);
  grupo.userData.obstaculos = [{ tipo: "circulo", x, z, r: 1.1 }];
  return grupo;
}

export function crearPozo({ x, z }) {
  const grupo = new THREE.Group();
  grupo.position.set(x, 0, z);
  const anillo = new THREE.Mesh(
    new THREE.CylinderGeometry(1.5, 1.6, 0.9, 14, 1, true),
    new THREE.MeshStandardMaterial({ color: 0xb09a78, roughness: 0.95, side: THREE.DoubleSide })
  );
  anillo.position.y = 0.45;
  anillo.castShadow = true;
  grupo.add(anillo);
  const agua = new THREE.Mesh(
    new THREE.CircleGeometry(1.45, 14),
    new THREE.MeshStandardMaterial({ color: 0x2c6f8f, roughness: 0.2, metalness: 0.3 })
  );
  agua.rotation.x = -Math.PI / 2;
  agua.position.y = 0.6;
  grupo.add(agua);
  grupo.userData.obstaculos = [{ tipo: "circulo", x, z, r: 1.7 }];
  return grupo;
}

export function crearPilarFuego({ x, z }) {
  const grupo = new THREE.Group();
  grupo.position.set(x, 0, z);
  const llama = new THREE.Mesh(
    new THREE.ConeGeometry(1.1, 11, 10, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xffc266,
      transparent: true,
      opacity: 0.75,
      side: THREE.DoubleSide,
      depthWrite: false,
      fog: false
    })
  );
  llama.position.y = 5.5;
  grupo.add(llama);
  const nucleo = new THREE.Mesh(
    new THREE.ConeGeometry(0.55, 7, 8, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xfff3c4, transparent: true, opacity: 0.9, depthWrite: false, fog: false })
  );
  nucleo.position.y = 3.5;
  grupo.add(nucleo);
  const luz = new THREE.PointLight(0xffb45a, 90, 60, 1.6);
  luz.position.y = 4;
  grupo.add(luz);
  const halo = crearBrillo(0xffb45a, 16, 0.7);
  halo.position.y = 4.5;
  grupo.add(halo);

  const cantidad = 140;
  const posiciones = new Float32Array(cantidad * 3);
  const fases = new Float32Array(cantidad);
  for (let i = 0; i < cantidad; i++) {
    fases[i] = hash(i, 1, 3);
    posiciones[i * 3] = (hash(i, 2, 3) - 0.5) * 1.6;
    posiciones[i * 3 + 1] = fases[i] * 11;
    posiciones[i * 3 + 2] = (hash(i, 4, 3) - 0.5) * 1.6;
  }
  const geoP = new THREE.BufferGeometry();
  geoP.setAttribute("position", new THREE.BufferAttribute(posiciones, 3));
  const chispas = new THREE.Points(
    geoP,
    new THREE.PointsMaterial({ color: 0xffd98a, size: 0.16, transparent: true, opacity: 0.9, depthWrite: false, fog: false })
  );
  grupo.add(chispas);
  grupo.userData.actualizar = (t) => {
    const p = geoP.attributes.position;
    for (let i = 0; i < cantidad; i++) {
      const f = (fases[i] + t * 0.35) % 1;
      p.setXYZ(i, posiciones[i * 3] * (1 - f * 0.5), f * 11, posiciones[i * 3 + 2] * (1 - f * 0.5));
    }
    p.needsUpdate = true;
    luz.intensity = 90 * (0.85 + Math.sin(t * 9) * 0.1);
    llama.scale.set(1 + Math.sin(t * 7) * 0.06, 1, 1 + Math.cos(t * 6) * 0.06);
  };
  grupo.visible = false;
  return grupo;
}

export function crearOrbe({ x, z, color = 0xcfe6ff }) {
  const grupo = new THREE.Group();
  grupo.position.set(x, 1.6, z);
  const nucleo = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 16, 12),
    new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false })
  );
  grupo.add(nucleo);
  const halo = crearBrillo(color, 3.4, 0.85);
  grupo.add(halo);
  const luz = new THREE.PointLight(color, 22, 16, 1.7);
  grupo.add(luz);
  grupo.userData.actualizar = (t) => {
    const p = 1 + Math.sin(t * 3.1) * 0.12;
    halo.scale.set(3.4 * p, 3.4 * p, 1);
  };
  return grupo;
}

export function crearPlanchas({ x, z, y = 0 }) {
  const grupo = new THREE.Group();
  grupo.position.set(x, y, z);
  const mat = new THREE.MeshStandardMaterial({ color: 0xb8792e, roughness: 0.35, metalness: 0.85 });
  for (let i = 0; i < 4; i++) {
    const placa = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.05, 0.42), mat);
    placa.position.y = 0.05 + i * 0.07;
    placa.rotation.y = (hash(i, 2, 9) - 0.5) * 0.3;
    placa.castShadow = true;
    grupo.add(placa);
  }
  const halo = crearBrillo(0xffc66b, 1.6, 0.45);
  halo.position.y = 0.3;
  grupo.add(halo);
  return grupo;
}

export function crearCofre({ x, z }) {
  const grupo = new THREE.Group();
  grupo.position.set(x, 0, z);
  const caja = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 0.6, 0.7),
    new THREE.MeshStandardMaterial({ color: 0x6a4a2a, roughness: 0.8 })
  );
  caja.position.y = 0.3;
  caja.castShadow = true;
  grupo.add(caja);
  const oro = new THREE.Mesh(
    new THREE.SphereGeometry(0.34, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: 0xe9b949, roughness: 0.3, metalness: 0.9 })
  );
  oro.position.y = 0.6;
  oro.scale.set(1.2, 0.7, 1);
  grupo.add(oro);
  const halo = crearBrillo(0xffd27a, 1.8, 0.4);
  halo.position.y = 0.7;
  grupo.add(halo);
  grupo.userData.obstaculos = [{ tipo: "circulo", x, z, r: 0.7 }];
  return grupo;
}

export function crearOquedad({ x, z, rot = 0 }) {
  const grupo = new THREE.Group();
  grupo.position.set(x, 0, z);
  grupo.rotation.y = rot;
  const color = 0x8f7f6b;
  const piezas = [
    { tipo: "roca", px: -6.5, pz: 0, e: 4.2, a: 1.3 },
    { tipo: "roca", px: 6.5, pz: 0.3, e: 4.4, a: 1.25 },
    { tipo: "roca", px: -3.2, pz: -5.2, e: 4.0, a: 1.5 },
    { tipo: "roca", px: 3.4, pz: -5.4, e: 3.8, a: 1.5 },
    { tipo: "roca", px: -10.5, pz: -1.5, e: 2.6, a: 1.0 },
    { tipo: "roca", px: 10.8, pz: -0.8, e: 2.8, a: 1.1 }
  ];
  for (const p of piezas) {
    const r = crearRoca({ x: 0, z: 0, escala: p.e, semilla: Math.abs(p.px) + 3, color, alto: p.a });
    r.position.set(p.px, p.e * p.a * 0.35, p.pz);
    r.userData.obstaculos = [];
    grupo.add(r);
  }
  // Losa que cubre el hueco.
  const losa = new THREE.Mesh(
    new THREE.BoxGeometry(14, 1.5, 9.5),
    new THREE.MeshStandardMaterial({ color: 0x7d6e5c, roughness: 1, flatShading: true })
  );
  losa.position.set(0.2, 6.2, -2.6);
  losa.rotation.set(0.06, 0.1, -0.04);
  losa.castShadow = true;
  grupo.add(losa);
  const suelo = new THREE.Mesh(
    new THREE.CircleGeometry(5.2, 20),
    new THREE.MeshStandardMaterial({ color: 0x2a2018, roughness: 1 })
  );
  suelo.rotation.x = -Math.PI / 2;
  suelo.position.set(0, 0.03, -1.8);
  suelo.receiveShadow = true;
  grupo.add(suelo);
  // Paredes y techo del hueco: zona sin obstáculos entre las rocas.
  grupo.userData.obstaculos = piezas
    .filter((p) => Math.abs(p.px) > 3)
    .map((p) => ({ tipo: "circulo", x: x + p.px * Math.cos(rot) + p.pz * Math.sin(rot), z: z - p.px * Math.sin(rot) + p.pz * Math.cos(rot), r: p.e * 0.8 }));
  return grupo;
}

export function crearMarcador() {
  const malla = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.32, 0),
    new THREE.MeshBasicMaterial({ color: 0xf2c14e, fog: false, depthTest: false, transparent: true, opacity: 0.95 })
  );
  malla.renderOrder = 25;
  malla.userData.actualizar = (t) => {
    malla.rotation.y = t * 2;
    malla.position.y = 3.2 + Math.sin(t * 3) * 0.18;
  };
  return malla;
}

// ---------- La Liahona: esfera de bronce que señala el camino ----------
export function crearLiahona({ x = 0, z = 0, y = 0 } = {}) {
  const grupo = new THREE.Group();
  grupo.position.set(x, y + 2.2, z);
  const mat = new THREE.MeshStandardMaterial({
    color: 0xd9a441,
    roughness: 0.28,
    metalness: 0.55,
    emissive: 0x6a4408,
    emissiveIntensity: 0.85
  });
  const cuerpo = new THREE.Mesh(new THREE.SphereGeometry(0.62, 20, 16), mat);
  cuerpo.castShadow = true;
  grupo.add(cuerpo);

  // Aros y corona: el estilo que se describe en 1 Nefi 16.
  for (const radio of [0.74, 0.86]) {
    const aro = new THREE.Mesh(
      new THREE.TorusGeometry(radio, 0.035, 6, 22),
      new THREE.MeshStandardMaterial({ color: 0xf0c060, roughness: 0.25, metalness: 0.6, emissive: 0x5a3c08, emissiveIntensity: 0.6 })
    );
    aro.rotation.x = Math.PI / 2;
    aro.rotation.z = radio < 0.8 ? 0.5 : -0.35;
    grupo.add(aro);
  }
  const corona = new THREE.Mesh(
    new THREE.TorusGeometry(0.42, 0.05, 6, 18),
    new THREE.MeshStandardMaterial({ color: 0xffd98a, roughness: 0.22, metalness: 0.6, emissive: 0x6a4808, emissiveIntensity: 0.7 })
  );
  corona.position.y = 0.66;
  grupo.add(corona);

  const luz = new THREE.PointLight(0xffb45a, 18, 14, 1.7);
  grupo.add(luz);
  const halo = crearBrillo(0xffc266, 3.6, 0.6);
  grupo.add(halo);

  grupo.userData.actualizar = (t) => {
    grupo.rotation.y = t * 0.5;
    cuerpo.rotation.x = t * 0.22;
    luz.intensity = 18 * (0.85 + Math.sin(t * 2.4) * 0.12);
    const p = 1 + Math.sin(t * 2.1) * 0.1;
    halo.scale.set(3.6 * p, 3.6 * p, 1);
  };
  return grupo;
}

// ---------- El árbol de la vida ----------

// Un arbol de fruta: el huerto que la familia planta en el valle.
// Copas redondeadas,tronco corto y frutos maduros entre las hojas.
export function crearArbolFruta({ x = 0, z = 0, y = 0, semilla = 1 } = {}) {
  const grupo = new THREE.Group();
  grupo.position.set(x, y, z);

  const tonoTronco = 0x6f4f30 + (hash(semilla, 1, 7) * 0x12) | 0;
  const matTronco = new THREE.MeshStandardMaterial({ color: tonoTronco, roughness: 0.93, flatShading: true });
  const matHoja = new THREE.MeshStandardMaterial({
    color: 0x5c8f3f,
    roughness: 0.82,
    flatShading: true,
    side: THREE.DoubleSide
  });
  const matFruto = new THREE.MeshStandardMaterial({
    color: 0xc4552f,
    roughness: 0.45,
    emissive: 0x3a1206,
    emissiveIntensity: 0.3
  });

  // Tronco corto y con ramas.
  const altoTronco = 1.5 + hash(semilla, 2, 7) * 0.7;
  const tronco = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.42, altoTronco, 8), matTronco);
  tronco.position.y = altoTronco / 2;
  tronco.castShadow = true;
  tronco.receiveShadow = true;
  grupo.add(tronco);

  const ramas = 4;
  for (let i = 0; i < ramas; i++) {
    const ang = (i / ramas) * Math.PI * 2 + hash(semilla, i, 9) * 0.5;
    const largo = 1.1 + hash(semilla, i + 3, 11) * 0.7;
    const rama = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.16, largo, 6), matTronco);
    rama.position.set(Math.cos(ang) * largo * 0.3, altoTronco * 0.82, Math.sin(ang) * largo * 0.3);
    rama.rotation.set(Math.sin(ang) * 0.75, 0, -Math.cos(ang) * 0.75);
    rama.castShadow = true;
    grupo.add(rama);
  }

  // Copa: varias esferas superpuestas forman un follaje redondeado.
  const copa = new THREE.Group();
  copa.position.y = altoTronco + 0.5;
  const capas = 3;
  for (let nivel = 0; nivel < capas; nivel++) {
    const partes = 4 + nivel * 2;
    const radio = 1.5 - nivel * 0.34;
    for (let i = 0; i < partes; i++) {
      const ang = (i / partes) * Math.PI * 2 + nivel * 0.8;
      const r = radio * (0.55 + hash(semilla, nivel * 9 + i, 13) * 0.4);
      const hoja = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 0), matHoja);
      hoja.position.set(Math.cos(ang) * radio * 0.72, nivel * 0.62, Math.sin(ang) * radio * 0.72);
      hoja.castShadow = true;
      copa.add(hoja);
    }
  }
  grupo.add(copa);

  // Frutos maduros entre las hojas.
  const frutos = new THREE.Group();
  for (let i = 0; i < 7; i++) {
    const ang = hash(semilla, i, 17) * Math.PI * 2;
    const rad = 0.9 + hash(semilla, i + 5, 19) * 1.1;
    const fruto = new THREE.Mesh(new THREE.SphereGeometry(0.17, 8, 6), matFruto);
    fruto.position.set(Math.cos(ang) * rad, altoTronco + 0.25 + hash(semilla, i + 2, 23) * 0.9, Math.sin(ang) * rad);
    frutos.add(fruto);
  }
  grupo.add(frutos);

  grupo.userData.actualizar = (t) => {
    frutos.rotation.y = t * 0.1 + semilla;
  };
  grupo.userData.obstaculos = [{ tipo: "circulo", x, z, r: 0.55 }];
  return grupo;
}

export function crearArbolVida({ x = 0, z = 0, y = 0 } = {}) {
  const grupo = new THREE.Group();
  grupo.position.set(x, y, z);

  const matTronco = new THREE.MeshStandardMaterial({ color: 0x6a4a2e, roughness: 0.92, flatShading: true });
  const matHoja = new THREE.MeshStandardMaterial({
    color: 0x5f9a4a,
    roughness: 0.8,
    flatShading: true,
    side: THREE.DoubleSide
  });
  const matFruto = new THREE.MeshStandardMaterial({
    color: 0xe8b04a,
    roughness: 0.4,
    emissive: 0x6a4a10,
    emissiveIntensity: 0.45
  });

  // Tronco: una columna de segmentos ligeramente curvada.
  const segmentos = 4;
  let px = 0;
  let pz = 0;
  for (let i = 0; i < segmentos; i++) {
    const t = i / segmentos;
    const r = 1.15 - t * 0.42;
    const alto = 1.55;
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.96, r, alto, 10), matTronco);
    // Los segmentos se solapan para que el tronco se lea como uno solo.
    seg.position.set(px, alto / 2 + i * alto * 0.9, pz);
    seg.rotation.z = Math.sin(t * 3) * 0.04;
    seg.castShadow = true;
    seg.receiveShadow = true;
    grupo.add(seg);
    px += Math.sin(t * 2.4) * 0.14;
    pz += Math.cos(t * 2.1) * 0.1;
  }

  // Raíces: ensanchan la base contra el suelo.
  for (let i = 0; i < 5; i++) {
    const ang = (i / 5) * Math.PI * 2;
    const raiz = new THREE.Mesh(new THREE.ConeGeometry(0.34, 1.5, 6), matTronco);
    raiz.position.set(Math.cos(ang) * 0.72, 0.42, Math.sin(ang) * 0.72);
    raiz.rotation.set(Math.cos(ang) * 0.55, 0, -Math.sin(ang) * 0.55);
    raiz.castShadow = true;
    grupo.add(raiz);
  }

  // Copa: tres levels de follaje.
  const copa = new THREE.Group();
  copa.position.set(px, segmentos * 1.28, pz);
  for (let nivel = 0; nivel < 3; nivel++) {
    const hojas = 9 + nivel * 3;
    const rCapa = 3.6 - nivel * 0.95;
    const yCapa = nivel * 1.15;
    for (let i = 0; i < hojas; i++) {
      const ang = (i / hojas) * Math.PI * 2 + nivel * 0.7;
      const geo = new THREE.ConeGeometry(1.0 - nivel * 0.18, 1.75, 5);
      geo.translate(0, 0.87, 0);
      geo.scale(1, 1, 0.34);
      const hoja = new THREE.Mesh(geo, matHoja);
      hoja.position.set(Math.cos(ang) * rCapa, yCapa, Math.sin(ang) * rCapa);
      hoja.rotation.set(0, ang, -0.5 - (i % 3) * 0.12);
      hoja.castShadow = true;
      copa.add(hoja);
    }
  }
  grupo.add(copa);

  // Frutos: el fruto de la vida, kod.args.
  const frutos = new THREE.Group();
  for (let i = 0; i < 18; i++) {
    const ang = (i / 18) * Math.PI * 2;
    const rad = 2.4 + (i % 3) * 0.75;
    const fruta = new THREE.Mesh(new THREE.SphereGeometry(0.19, 8, 6), matFruto);
    fruta.position.set(Math.cos(ang) * rad, 1.2 + (i % 4) * 0.85, Math.sin(ang) * rad);
    frutos.add(fruta);
  }
  grupo.add(frutos);

  // Manantial en la base, con agua luminosa.
  const agua = new THREE.Mesh(
    new THREE.CircleGeometry(2.6, 24),
    new THREE.MeshStandardMaterial({
      color: 0x8fd9e8,
      roughness: 0.12,
      metalness: 0.35,
      transparent: true,
      opacity: 0.85
    })
  );
  agua.rotation.x = -Math.PI / 2;
  agua.position.y = 0.06;
  agua.receiveShadow = true;
  grupo.add(agua);

  const luz = new THREE.PointLight(0xd8f0b0, 46, 34, 1.6);
  luz.position.y = 3.0;
  grupo.add(luz);
  const halo = crearBrillo(0xbff0a0, 6.5, 0.42);
  halo.position.y = 3.6;
  grupo.add(halo);

  grupo.userData.actualizar = (t) => {
    frutos.rotation.y = t * 0.16;
    luz.intensity = 46 * (0.9 + Math.sin(t * 1.6) * 0.08);
    const p = 1 + Math.sin(t * 1.3) * 0.07;
    halo.scale.set(6.5 * p, 6.5 * p, 1);
  };
  grupo.userData.obstaculos = [{ tipo: "circulo", x, z, r: 1.5 }];
  return grupo;
}
