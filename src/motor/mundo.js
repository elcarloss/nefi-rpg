// Constructor de mundo: todo se genera por código, sin imágenes externas.
import * as THREE from "../../vendor/three.module.js";

// ---------- Ruido determinista ----------
import { hash, ruido, ruidoFbm } from "./ruido.js";
// Las texturas de detalle del escenario (suelo, piedra, lienzo, mimbre...).
import { aplicarTexturaEscenario, repeticiones } from "./texturasEscenario.js";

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
    cielo: ["#2c3d78", "#f2b483", "#fce0b4"],
    // Igual que en el ocaso: el sol bajo pero con suficiente luz rasante
    // para que el terreno se lea.
    sol: { color: 0xffd9b0, intensidad: 2.2, dir: [-0.66, 0.58, 0.28] },
    hemi: { cielo: 0xc8c0ee, suelo: 0xb8906a, intensidad: 1.25 },
    niebla: { color: "#eec49a", cerca: 70, lejos: 320 },
    estrellas: 0.25
  },
  ocaso: {
    cielo: ["#243472", "#eaa878", "#f8d6a6"],
    // El sol queda bajo, pero no tan bajo que el suelo quede a oscuras:
    // con y = 0.24 el terreno solo recibia la luz rasante y se veia negro.
    sol: { color: 0xffd4a8, intensidad: 2.25, dir: [-0.62, 0.6, 0.3] },
    hemi: { cielo: 0xc4bcec, suelo: 0xbc9068, intensidad: 1.3 },
    niebla: { color: "#f0c9a0", cerca: 70, lejos: 320 },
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
    // La bóveda azulada teñia el suelo de violeta; un gris de piedra
    // iluminado por la luna se lee mejor de noche.
    hemi: { cielo: 0x35406a, suelo: 0x2a2b33, intensidad: 0.62 },
    niebla: { color: "#131a2b", cerca: 50, lejos: 250 },
    estrellas: 1
  },
  // La tempestad del capitulo 18: el mar se cierra y la luz se va.
  tormenta: {
    cielo: ["#0b1018", "#1c2634", "#2a3442"],
    sol: { color: 0x9fb0c8, intensidad: 0.9, dir: [0.3, 0.8, -0.4] },
    hemi: { cielo: 0x3a4a5e, suelo: 0x1e2228, intensidad: 0.7 },
    niebla: { color: "#1c2634", cerca: 30, lejos: 160 },
    estrellas: 0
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
  // El suelo lleva su propia trama: manchas de tierra y grano fino. Se
  // multiplica sobre el color del terreno, así que cada zona conserva su
  // color y solo gana el detalle.
  detalle(mat, "terreno", repeticiones(ancho, "terreno"), repeticiones(fondo, "terreno"));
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
  // El rizado del agua: un relieve suave que se mueve con la luz.
  detalle(mat, "agua", repeticiones(ancho, "agua"), repeticiones(fondo, "agua"));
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

export function crearEtiqueta(texto, { color = "#f6eedc", fondo = "rgba(22,16,10,0.72)", escala = 1 } = {}) {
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
  const alto = 0.42 * escala;
  sprite.scale.set((ancho / 52) * alto, alto, 1);
  sprite.renderOrder = 20;
  return sprite;
}

// ---------- Construcciones ----------
// Pone la textura de detalle del escenario en un material, sin tocar su color.
// Las repeticiones son en veces por baldosa: una baldosa de piedra en una
// muralla larga se repite muchas veces, para que los sillares se vean del
// tamaño de un sillar y no de una losa gigante.
function detalle(material, rol, repeticion, repeticionY) {
  if (!material) return material;
  const repX = repeticion;
  const repY = repeticionY === undefined ? repeticion : repeticionY;
  aplicarTexturaEscenario(material, rol, [Math.max(1, repX), Math.max(1, repY)]);
  return material;
}

function cajaObstaculo(x, z, ancho, fondo) {
  return { tipo: "caja", minX: x - ancho / 2, maxX: x + ancho / 2, minZ: z - fondo / 2, maxZ: z + fondo / 2 };
}

// Una caja girada en el mundo: mismo giro que rotation.y de three.js, con el
// ancho medido en el eje x local y el fondo en el z local.
function cajaGirada(x, z, ancho, fondo, rot) {
  return { tipo: "caja", x, z, ancho, fondo, rot: rot || 0 };
}

// Las paredes de una tienda: el jugador no atraviesa la tela, pero la puerta
// (la que mira al sur, hacia +z) queda libre para entrar. Cada tramo es una
// caja girada como la tienda, así el golpe sigue la forma de la tienda.
function paredesTienda(x, z, ancho, fondo, rot) {
  const grosor = 0.5;
  const puerta = Math.max(1.5, ancho * 0.34);
  const c = Math.cos(rot || 0);
  const s = Math.sin(rot || 0);
  const mundo = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c];
  const obstaculos = [];
  // Los dos lados y la trasera.
  for (const lx of [-ancho / 2, ancho / 2]) {
    const [wx, wz] = mundo(lx, 0);
    obstaculos.push(cajaGirada(wx, wz, grosor, fondo, rot));
  }
  const [bx, bz] = mundo(0, -fondo / 2);
  obstaculos.push(cajaGirada(bx, bz, ancho, grosor, rot));
  // Delante: dos tramos con la puerta en medio.
  const tramo = (ancho - puerta) / 2;
  for (const lx of [-(puerta + tramo) / 2, (puerta + tramo) / 2]) {
    const [wx, wz] = mundo(lx, fondo / 2);
    obstaculos.push(cajaGirada(wx, wz, tramo, grosor, rot));
  }
  // El poste de la entrada, en el hueco de la puerta.
  const [px, pz] = mundo(0, fondo / 2 - 0.1);
  obstaculos.push({ tipo: "circulo", x: px, z: pz, r: 0.16 });
  return obstaculos;
}

export function crearMuro({ x1, z1, x2, z2, alto = 7, grosor = 2.6, color = 0xcbb28a }) {
  const grupo = new THREE.Group();
  const dx = x2 - x1;
  const dz = z2 - z1;
  const largo = Math.hypot(dx, dz);
  const ang = Math.atan2(dx, dz);
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.95 });
  // La muralla es de sillares: la trama va por el largo y por la altura.
  detalle(mat, "piedra", repeticiones(largo, "piedra"), repeticiones(alto, "piedra"));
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
  // Las casas son de adobe: ladrillo pequeño y mortero.
  detalle(mat, "ladrillo", repeticiones(ancho, "ladrillo"), repeticiones(alto, "ladrillo"));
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
  // La tienda es de lona: el tejido se ve al trasluz.
  detalle(tela.material, "lienzo", repeticiones(ancho, "lienzo"), repeticiones(alto, "lienzo"));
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

  // Las paredes bloquean: la tienda se rodea, pero la puerta se puede tomar.
  grupo.userData.obstaculos = paredesTienda(x, z, ancho, fondo, rot);
  return grupo;
}

export function crearPalmera({ x, z, alto = 6, semilla = 1, inclinacion = 0.16 }) {
  const grupo = new THREE.Group();
  grupo.position.set(x, 0, z);
  const matTronco = new THREE.MeshStandardMaterial({ color: 0x7a5a3a, roughness: 0.95, flatShading: true });
  const matHoja = new THREE.MeshStandardMaterial({ color: 0x3f7a3a, roughness: 0.85, flatShading: true, side: THREE.DoubleSide });
  detalle(matTronco, "madera", 3);
  detalle(matHoja, "hoja", 2);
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
  detalle(malla.material, "piedra", 2);
  malla.scale.set(escala, escala * alto, escala);
  malla.position.set(x, y + escala * alto * 0.35, z);
  malla.rotation.y = hash(semilla, 9, semilla) * Math.PI;
  malla.castShadow = true;
  malla.receiveShadow = true;
  malla.userData.obstaculos = [{ tipo: "circulo", x, z, r: escala * 0.85 }];
  return malla;
}

// Un manantial de verdad: una peña estratificada con una grieta en el centro,
// el chorro que brota de la grieta y cae en arco a la poza, la poza excavada
// entre cantos rodados, el arroyo que sale de ella y la vegetación de la orilla.
//
// Todo cabe en un círculo de radio ~0.95 y se apoya en el suelo (y = 0): la
// roca queda atrás, la poza al frente y el arroyo escapa por el costado derecho.
export function crearManantial({ x, z, y = 0, escala = 1, semilla = 1 }) {
  const grupo = new THREE.Group();
  grupo.position.set(x, y, z);

  const agrega = (malla, sombra = true) => {
    malla.castShadow = sombra;
    malla.receiveShadow = true;
    grupo.add(malla);
    return malla;
  };

  // ---- La peña: bloques de piedra irregulares apilados ----
  // Cajas subdivididas, redondeadas hacia una superelipsoide y desplazadas por
  // ruido: dan peñascos macizos de caras planas y aristas gastadas, no cubos.
  const bloqueRoca = (sx, sy, sz, sem, amplitud = 0.16) => {
    const geo = new THREE.BoxGeometry(sx, sy, sz, 4, 5, 4);
    const pos = geo.attributes.position;
    const hx = sx / 2, hy = sy / 2, hz = sz / 2;
    const exp = 4;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i), vy = pos.getY(i), vz = pos.getZ(i);
      const ax = Math.abs(vx / hx), ay = Math.abs(vy / hy), az = Math.abs(vz / hz);
      const r = Math.pow(Math.pow(ax, exp) + Math.pow(ay, exp) + Math.pow(az, exp), 1 / exp) || 1;
      const k = 1 / r;
      const n1 = ruidoFbm(vx * 2.0 + vy * 1.3 + sem * 2.7, vz * 2.2 - vy * 0.9 + sem * 1.9, sem, 2);
      const n2 = ruidoFbm(vz * 1.7 + sem, vx * 1.4 - vy * 2.0 + sem * 3.3, sem + 7, 2);
      const n3 = ruidoFbm(vx * 1.9 - vz * 1.1 + sem * 1.1, vy * 2.3 + sem * 0.6, sem + 13, 2);
      const s = 1 + (n1 - 0.5) * amplitud * 2;
      pos.setXYZ(
        i,
        vx * k * s + (n2 - 0.5) * 0.07,
        vy * k * s + (n3 - 0.5) * 0.05,
        vz * k * s + (n2 - 0.5) * 0.07
      );
    }
    geo.computeVertexNormals();
    return geo;
  };

  const matRoca = new THREE.MeshStandardMaterial({ color: 0x8f816c, roughness: 0.97, flatShading: true });
  const matRocaClara = new THREE.MeshStandardMaterial({ color: 0xa1917a, roughness: 0.96, flatShading: true });
  const matRocaOscura = new THREE.MeshStandardMaterial({ color: 0x786d5d, roughness: 0.98, flatShading: true });
  const matRocaMojada = new THREE.MeshStandardMaterial({ color: 0x5c564c, roughness: 0.9, flatShading: true });
  detalle(matRoca, "piedra", 2, 2);
  detalle(matRocaClara, "piedra", 2, 2);
  detalle(matRocaOscura, "piedra", 2, 2);
  detalle(matRocaMojada, "piedra", 2, 2);

  // Bloque central alto, con la grieta en su cara delantera.
  const pena = new THREE.Mesh(bloqueRoca(0.80, 1.24, 0.64, semilla + 1), matRoca);
  pena.position.set(-0.06, 0.52, -0.46);
  pena.rotation.set(-0.05, 0.10, 0.03);
  agrega(pena);

  // Estribos laterales que ensanchan la peña y la funden con el suelo.
  const lomoIzq = new THREE.Mesh(bloqueRoca(0.64, 0.86, 0.58, semilla + 2), matRocaClara);
  lomoIzq.position.set(-0.46, 0.34, -0.30);
  lomoIzq.rotation.set(0.04, -0.38, 0.10);
  agrega(lomoIzq);

  const lomoDer = new THREE.Mesh(bloqueRoca(0.60, 0.74, 0.54, semilla + 3), matRocaOscura);
  lomoDer.position.set(0.44, 0.30, -0.34);
  lomoDer.rotation.set(-0.03, 0.42, -0.12);
  agrega(lomoDer);

  // Visera que sobresale sobre la boca, para que el agua nazca en sombra.
  const visera = new THREE.Mesh(bloqueRoca(0.70, 0.30, 0.68, semilla + 4, 0.12), matRocaClara);
  visera.position.set(0.02, 0.88, -0.26);
  visera.rotation.set(0.12, 0.04, 0.05);
  agrega(visera);

  // Piedra de coronación: rompe la silueta del bloque central.
  const coronacion = new THREE.Mesh(bloqueRoca(0.44, 0.34, 0.44, semilla + 5, 0.18), matRoca);
  coronacion.position.set(-0.14, 1.10, -0.44);
  coronacion.rotation.set(-0.10, 0.35, -0.08);
  agrega(coronacion);

  // La grieta: hueco oscuro entre dos labios de piedra mojada.
  const grieta = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.24, 0),
    new THREE.MeshStandardMaterial({ color: 0x120e0b, roughness: 1, flatShading: true })
  );
  grieta.scale.set(0.62, 1.05, 0.34);
  grieta.position.set(0.02, 0.60, -0.02);
  grieta.rotation.z = 0.06;
  grupo.add(grieta);

  const labioIzq = new THREE.Mesh(bloqueRoca(0.14, 0.46, 0.24, semilla + 6, 0.10), matRocaMojada);
  labioIzq.position.set(-0.13, 0.59, -0.06);
  labioIzq.rotation.set(0.02, -0.18, -0.04);
  agrega(labioIzq);

  const labioDer = new THREE.Mesh(bloqueRoca(0.14, 0.44, 0.24, semilla + 7, 0.10), matRocaMojada);
  labioDer.position.set(0.17, 0.58, -0.06);
  labioDer.rotation.set(-0.02, 0.20, 0.05);
  agrega(labioDer);

  // Repisa mojada bajo la boca, por donde resbala el agua al salir.
  const repisa = new THREE.Mesh(bloqueRoca(0.54, 0.14, 0.28, semilla + 8, 0.10), matRocaMojada);
  repisa.position.set(0.03, 0.39, -0.02);
  repisa.rotation.set(0.08, 0.02, 0);
  agrega(repisa);

  // Cantos grandes al pie, para que la peña no parezca apoyada de golpe.
  const cantoIzq = new THREE.Mesh(bloqueRoca(0.38, 0.32, 0.34, semilla + 9, 0.16), matRocaOscura);
  cantoIzq.position.set(-0.62, 0.11, 0.02);
  cantoIzq.rotation.set(0.06, 0.5, 0.10);
  agrega(cantoIzq);

  const cantoDer = new THREE.Mesh(bloqueRoca(0.32, 0.28, 0.30, semilla + 10, 0.16), matRoca);
  cantoDer.position.set(0.62, 0.10, -0.08);
  cantoDer.rotation.set(-0.05, -0.4, -0.08);
  agrega(cantoDer);

  // ---- La poza, excavada delante de la peña ----
  const pozaX = 0.14, pozaZ = 0.34;
  const pozaRX = 0.54, pozaRZ = 0.42;
  const impactoX = 0.20, impactoZ = 0.33;

  const cama = new THREE.Mesh(
    new THREE.CircleGeometry(1, 28),
    new THREE.MeshStandardMaterial({ color: 0x24464a, roughness: 1 })
  );
  cama.geometry.rotateX(-Math.PI / 2);
  cama.scale.set(pozaRX * 1.09, 1, pozaRZ * 1.09);
  cama.position.set(pozaX, 0.028, pozaZ);
  cama.receiveShadow = true;
  grupo.add(cama);

  // El borde de la poza no es un círculo: el radio varía con el ángulo.
  const geoPoza = new THREE.CircleGeometry(1, 32);
  const posPoza = geoPoza.attributes.position;
  for (let i = 0; i < posPoza.count; i++) {
    const vx = posPoza.getX(i), vy = posPoza.getY(i);
    const a0 = Math.atan2(vy, vx);
    const borde = 1 + 0.07 * Math.sin(a0 * 3 + semilla * 1.31) + 0.05 * Math.sin(a0 * 5 + 1.7) + 0.025 * Math.sin(a0 * 7 + semilla * 0.7);
    posPoza.setXY(i, vx * pozaRX * borde, vy * pozaRZ * borde);
  }
  geoPoza.rotateX(-Math.PI / 2);
  geoPoza.computeVertexNormals();
  const matAgua = new THREE.MeshStandardMaterial({
    color: 0x56b6cf,
    roughness: 0.08,
    metalness: 0.25,
    transparent: true,
    opacity: 0.80
  });
  detalle(matAgua, "agua", 2, 2);
  const poza = new THREE.Mesh(geoPoza, matAgua);
  poza.position.set(pozaX, 0.062, pozaZ);
  poza.receiveShadow = true;
  grupo.add(poza);

  // ---- Cantos rodados que orlan la poza ----
  const matCanto = new THREE.MeshStandardMaterial({ color: 0x8d806b, roughness: 0.96, flatShading: true });
  const matCantoOscuro = new THREE.MeshStandardMaterial({ color: 0x5d584e, roughness: 0.92, flatShading: true });
  const matCantoMusgo = new THREE.MeshStandardMaterial({ color: 0x6c7a4c, roughness: 0.97, flatShading: true });
  detalle(matCanto, "piedra", 1, 1);
  detalle(matCantoOscuro, "piedra", 1, 1);
  detalle(matCantoMusgo, "piedra", 1, 1);

  const canto = (cx, cz, tam, mat, cy = 0.03, sem = 0) => {
    const malla = new THREE.Mesh(new THREE.DodecahedronGeometry(tam, 0), mat);
    malla.position.set(cx, cy, cz);
    malla.scale.set(1, 0.68 + hash(sem, 1, 3) * 0.16, 0.85 + hash(sem, 2, 5) * 0.2);
    malla.rotation.set(hash(sem, 3, 7) * 0.8, hash(sem, 4, 11) * Math.PI * 2, hash(sem, 5, 13) * 0.6);
    return agrega(malla);
  };

  const salidaAng = 0.68;
  for (let i = 0; i < 18; i++) {
    const ang = (i / 18) * Math.PI * 2 + hash(semilla, i, 21) * 0.16;
    const rx = pozaX + Math.cos(ang) * pozaRX * (1.02 + hash(semilla, i, 23) * 0.10);
    const rz = pozaZ + Math.sin(ang) * pozaRZ * (1.02 + hash(semilla, i, 25) * 0.10);
    if (rz < 0.03 && Math.abs(rx - pozaX) < 0.34) continue; // contra la peña
    let da = Math.abs(ang - salidaAng);
    if (da > Math.PI) da = Math.PI * 2 - da;
    if (da < 0.26) continue; // por donde escapa el arroyo
    const tam = 0.065 + hash(semilla, i, 27) * 0.075;
    const mat = i % 5 === 0 ? matCantoMusgo : (i % 3 === 0 ? matCantoOscuro : matCanto);
    canto(rx, rz, tam, mat, 0.028 + tam * 0.25, semilla * 13 + i);
  }

  // ---- El chorro: brota de la grieta, describe un arco y cae en la poza ----
  const curvaChorro = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.02, 0.575, -0.06),
    new THREE.Vector3(0.035, 0.585, 0.03),
    new THREE.Vector3(0.075, 0.565, 0.13),
    new THREE.Vector3(0.135, 0.47, 0.22),
    new THREE.Vector3(0.18, 0.29, 0.29),
    new THREE.Vector3(0.20, 0.08, 0.33)
  ]);
  const matChorro = new THREE.MeshStandardMaterial({
    color: 0xa9e4ef,
    roughness: 0.08,
    metalness: 0.15,
    transparent: true,
    opacity: 0.74,
    emissive: 0x1c4e5c,
    emissiveIntensity: 0.35,
    depthWrite: false
  });
  const chorro = new THREE.Mesh(new THREE.TubeGeometry(curvaChorro, 26, 0.026, 6, false), matChorro);
  chorro.renderOrder = 2;
  grupo.add(chorro);

  // ---- El arroyo que sale de la poza ----
  const salida = new THREE.Vector3(0.50, 0.060, 0.54);
  const control = new THREE.Vector3(0.76, 0.040, 0.70);
  const fin = new THREE.Vector3(0.97, 0.016, 0.90);
  const puntoQ = (s, out) => {
    const a = (1 - s) * (1 - s), b = 2 * (1 - s) * s, c = s * s;
    return out.set(
      a * salida.x + b * control.x + c * fin.x,
      a * salida.y + b * control.y + c * fin.y,
      a * salida.z + b * control.z + c * fin.z
    );
  };
  const tramos = 10;
  const posArroyo = [];
  const uvArroyo = [];
  const indArroyo = [];
  const tmpP = new THREE.Vector3(), tmpA = new THREE.Vector3(), tmpB = new THREE.Vector3();
  for (let i = 0; i <= tramos; i++) {
    const s = i / tramos;
    puntoQ(s, tmpP);
    puntoQ(Math.min(1, s + 0.02), tmpA);
    puntoQ(Math.max(0, s - 0.02), tmpB);
    const tx = tmpA.x - tmpB.x, tz = tmpA.z - tmpB.z;
    const tl = Math.hypot(tx, tz) || 1;
    const nx = -tz / tl, nz = tx / tl;
    const w = 0.078 * (1 - s * 0.42) + 0.018 * Math.sin(s * Math.PI);
    posArroyo.push(tmpP.x + nx * w, tmpP.y, tmpP.z + nz * w, tmpP.x - nx * w, tmpP.y, tmpP.z - nz * w);
    uvArroyo.push(0, s * 2.6, 1, s * 2.6);
    if (i < tramos) {
      const a = i * 2;
      indArroyo.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
  }
  const geoArroyo = new THREE.BufferGeometry();
  geoArroyo.setAttribute("position", new THREE.Float32BufferAttribute(posArroyo, 3));
  geoArroyo.setAttribute("uv", new THREE.Float32BufferAttribute(uvArroyo, 2));
  geoArroyo.setIndex(indArroyo);
  geoArroyo.computeVertexNormals();
  const matArroyo = matAgua.clone();
  matArroyo.side = THREE.DoubleSide;
  matArroyo.opacity = 0.74;
  const arroyo = new THREE.Mesh(geoArroyo, matArroyo);
  arroyo.renderOrder = 1;
  grupo.add(arroyo);

  const charco = new THREE.Mesh(new THREE.CircleGeometry(1, 18), matArroyo);
  charco.geometry.rotateX(-Math.PI / 2);
  charco.scale.set(0.17, 1, 0.11);
  charco.position.set(0.98, 0.013, 0.91);
  grupo.add(charco);

  // Piedras que escoltan el arroyo.
  canto(0.69, 0.64, 0.07, matCantoMusgo, 0.025, semilla + 61);
  canto(0.80, 0.82, 0.055, matCantoOscuro, 0.022, semilla + 62);
  canto(0.89, 0.79, 0.05, matCanto, 0.02, semilla + 63);
  canto(0.68, 0.78, 0.06, matCanto, 0.022, semilla + 64);
  canto(1.02, 0.83, 0.06, matCantoOscuro, 0.022, semilla + 65);

  // ---- El golpe del agua: espuma, ondas y un brillo ----
  const matEspuma = new THREE.MeshBasicMaterial({ color: 0xf3fbff, transparent: true, opacity: 0.85, depthWrite: false });
  const espuma = [];
  const gotas = [[0, 0, 0.052], [0.055, -0.02, 0.036], [-0.045, 0.02, 0.032], [0.012, 0.05, 0.030], [-0.015, -0.05, 0.028]];
  for (let i = 0; i < gotas.length; i++) {
    const [dx, dz, r] = gotas[i];
    const g = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 0), matEspuma);
    g.position.set(impactoX + dx, 0.070 + (i === 0 ? 0.018 : 0), impactoZ + dz);
    g.userData.base = g.position.clone();
    g.userData.fase = i * 1.7;
    g.renderOrder = 3;
    grupo.add(g);
    espuma.push(g);
  }

  const anillos = [];
  for (let i = 0; i < 3; i++) {
    const geoAnillo = new THREE.RingGeometry(0.045, 0.058, 26);
    geoAnillo.rotateX(-Math.PI / 2);
    const malla = new THREE.Mesh(
      geoAnillo,
      new THREE.MeshBasicMaterial({ color: 0xdcf6ff, transparent: true, opacity: 0.4, depthWrite: false, side: THREE.DoubleSide })
    );
    malla.position.set(impactoX, 0.079, impactoZ);
    malla.renderOrder = 2;
    grupo.add(malla);
    anillos.push(malla);
  }

  const brilloGolpe = crearBrillo(0xf4fdff, 0.56, 0.52);
  brilloGolpe.position.set(impactoX, 0.11, impactoZ);
  grupo.add(brilloGolpe);

  // ---- Vegetación de la orilla ----
  const matJunco = new THREE.MeshStandardMaterial({ color: 0x6f8f45, roughness: 0.9, flatShading: true });
  const matEspadana = new THREE.MeshStandardMaterial({ color: 0x5a3b26, roughness: 0.95, flatShading: true });
  detalle(matJunco, "hoja", 1);
  const juncal = (jx, jz, cuantas, sem) => {
    for (let i = 0; i < cuantas; i++) {
      const cana = new THREE.Group();
      cana.position.set(jx + (hash(sem, i, 5) - 0.5) * 0.17, 0, jz + (hash(sem, i, 7) - 0.5) * 0.17);
      cana.rotation.set((hash(sem, i, 9) - 0.5) * 0.22, 0, (hash(sem, i, 11) - 0.5) * 0.22);
      const h = 0.48 + hash(sem, i, 3) * 0.36;
      const tallo = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.014, h, 4), matJunco);
      tallo.position.y = h / 2;
      cana.add(tallo);
      if (i % 2 === 0) {
        const cabeza = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.024, 0.13, 5), matEspadana);
        cabeza.position.y = h - 0.02;
        cana.add(cabeza);
      }
      const hoja = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.5, 3), matJunco);
      hoja.position.set(0.03, h * 0.32, 0);
      hoja.rotation.z = -0.35 - hash(sem, i, 13) * 0.25;
      hoja.scale.z = 0.35;
      cana.add(hoja);
      cana.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
      grupo.add(cana);
    }
  };
  juncal(-0.38, 0.18, 4, semilla + 71);
  juncal(-0.24, 0.62, 4, semilla + 73);
  juncal(0.62, 0.05, 3, semilla + 75);

  // Arbustos y matas de hierba, para que la piedra no parezca puesta.
  const arbustoIzq = crearArbusto({ x: 0, z: 0, y: 0, escala: 0.42, semilla: semilla + 81 });
  arbustoIzq.position.set(-0.64, 0.02, 0.32);
  grupo.add(arbustoIzq);
  const arbustoDer = crearArbusto({ x: 0, z: 0, y: 0, escala: 0.34, semilla: semilla + 83 });
  arbustoDer.position.set(0.68, 0.02, 0.12);
  grupo.add(arbustoDer);
  const matas = [[-0.58, 0.64, 0.62], [-0.02, 0.86, 0.58], [0.44, 0.86, 0.66], [0.52, 0.02, 0.52], [0.28, 0.86, 0.48]];
  matas.forEach(([mx, mz, me], i) => {
    const mata = crearHierba({ x: 0, z: 0, y: 0, escala: me, semilla: semilla + 91 + i });
    mata.position.set(mx, 0.02, mz);
    grupo.add(mata);
  });

  // Musgo en las piedras al pie de la poza.
  const matMusgo = new THREE.MeshStandardMaterial({ color: 0x5c7840, roughness: 1, flatShading: true });
  detalle(matMusgo, "terreno", 1);
  const musgos = [[-0.14, 0.105, 0.02, 0.20], [0.46, 0.085, 0.0, 0.16], [-0.44, 0.07, 0.10, 0.14], [0.62, 0.065, 0.10, 0.12]];
  musgos.forEach(([mx, my, mz, r], i) => {
    const musgo = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), matMusgo);
    musgo.position.set(mx, my, mz);
    musgo.scale.set(1, 0.22, 0.7);
    musgo.rotation.y = i * 0.9;
    agrega(musgo);
  });

  // ---- Bruma, reflejo y luz fría del agua ----
  const bruma = [];
  for (let i = 0; i < 3; i++) {
    const nube = crearBrillo(0xdff2f7, 0.55 + i * 0.22, 0.11);
    nube.position.set(pozaX - 0.04 + i * 0.05, 0.18 + i * 0.10, pozaZ + 0.02);
    grupo.add(nube);
    bruma.push(nube);
  }
  const sol = crearBrillo(0xe8f7ff, 0.66, 0.12);
  sol.position.set(pozaX, 0.075, pozaZ);
  grupo.add(sol);

  const luz = new THREE.PointLight(0x8fc4e0, 0.32, 2.0, 2);
  luz.position.set(pozaX, 0.42, pozaZ);
  grupo.add(luz);

  // El agua se mueve: la poza ondula y las ondas salen del golpe, la espuma
  // tiembla, los anillos se abren, el chorro destella y la bruma se disipa.
  const basePoza = geoPoza.attributes.position.array.slice();
  const ix = impactoX - pozaX, iz = impactoZ - pozaZ;
  grupo.userData.actualizar = (t) => {
    const p = geoPoza.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const bx = basePoza[i * 3];
      const bz = basePoza[i * 3 + 2];
      const d = Math.hypot(bx - ix, bz - iz);
      const onda = Math.sin(bx * 9 + bz * 7 + t * 1.8) * 0.005 + Math.sin(bz * 13 - t * 2.4) * 0.003;
      const golpe = Math.sin(d * 34 - t * 6.5) * 0.014 * Math.exp(-d * 2.4);
      p.setY(i, onda + golpe);
    }
    p.needsUpdate = true;
    geoPoza.computeVertexNormals();

    for (let i = 0; i < anillos.length; i++) {
      const fase = (t * 0.32 + i / anillos.length) % 1;
      const s = 0.6 + fase * 5.2;
      anillos[i].scale.set(s, 1, s);
      anillos[i].material.opacity = 0.42 * Math.pow(1 - fase, 1.6);
    }
    for (let i = 0; i < espuma.length; i++) {
      const g = espuma[i];
      const b = g.userData.base;
      const f = g.userData.fase;
      g.position.y = b.y + Math.sin(t * 5 + f) * 0.008;
      const s = 0.9 + Math.sin(t * 6 + f) * 0.12;
      g.scale.set(s, s * (0.85 + 0.15 * Math.sin(t * 7 + f)), s);
    }
    brilloGolpe.material.opacity = 0.42 + Math.sin(t * 5.3) * 0.12;
    matChorro.opacity = 0.68 + Math.sin(t * 9) * 0.06;
    arroyo.position.y = Math.sin(t * 1.4) * 0.003;

    for (let i = 0; i < bruma.length; i++) {
      const nube = bruma[i];
      const vida = (t * 0.10 + i * 0.33) % 1;
      nube.position.y = 0.18 + i * 0.10 + vida * 0.28;
      nube.material.opacity = 0.12 * (1 - vida) + 0.02;
      nube.scale.setScalar((0.55 + i * 0.22) * (0.85 + vida * 0.55));
    }
    sol.position.x = pozaX + Math.sin(t * 0.5) * 0.05;
    sol.position.z = pozaZ + Math.cos(t * 0.4) * 0.04;
    sol.material.opacity = 0.10 + Math.sin(t * 0.7) * 0.035;
    luz.intensity = 0.30 + Math.sin(t * 2.1) * 0.04;
  };

  grupo.scale.setScalar(escala);
  grupo.userData.obstaculos = [{ tipo: "circulo", x, z, r: 0.95 * escala }];
  return grupo;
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
  // Antorchas con alcance corto: cada una debe ser un charco de luz, no
  // un foco que bane toda la plaza alrede.
  const luz = new THREE.PointLight(0xff9440, 13, 11, 1.9);
  luz.position.y = alto + 0.35;
  grupo.add(luz);
  const halo = crearBrillo(0xff9a3c, 3.2, 0.55);
  halo.position.y = alto + 0.3;
  grupo.add(halo);
  grupo.userData.actualizar = (t) => {
    const f = 0.85 + Math.sin(t * 11 + x) * 0.08 + Math.sin(t * 23 + z) * 0.06;
    luz.intensity = 13 * f;
    llama.scale.set(1, 0.9 + f * 0.25, 1);
  };
  grupo.userData.obstaculos = [{ tipo: "circulo", x, z, r: 0.3 }];
  return grupo;
}

export function crearAltar({ x, z }) {
  const grupo = new THREE.Group();
  grupo.position.set(x, 0, z);
  const mat = new THREE.MeshStandardMaterial({ color: 0x8d7f6c, roughness: 0.95, flatShading: true });
  detalle(mat, "piedra", 1);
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

export function crearPilarFuego({ x, z, noche = false }) {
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
  // De noche el pilar ilumina menos: es una luz lejana, no un foco que
  // bathe toda la plaza de color.
  const luz = new THREE.PointLight(0xffb45a, noche ? 26 : 90, noche ? 34 : 60, 1.6);
  luz.position.y = 4;
  grupo.add(luz);
  const halo = crearBrillo(0xffb45a, noche ? 9 : 16, noche ? 0.45 : 0.7);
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
    // La intencion base se respeta: de noche el pilar es mas discreto.
    luz.intensity = (noche ? 26 : 90) * (0.85 + Math.sin(t * 9) * 0.1);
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

// ---------- Detalles de decoracion: lo que llena un escenario ----------

// Un puesto de mercado: un toldo sobre cuatro postes y una mesa con goods.
export function crearPuesto({ x, z, rot = 0, color = 0xb8563f, semilla = 1 } = {}) {
  const grupo = new THREE.Group();
  grupo.position.set(x, 0, z);
  grupo.rotation.y = rot;

  const matMadera = new THREE.MeshStandardMaterial({ color: 0x6b4a2c, roughness: 0.92 });
  const matTela = new THREE.MeshStandardMaterial({ color, roughness: 0.95, side: THREE.DoubleSide, flatShading: true });

  // Los cuatro postes.
  const ancho = 2.6;
  const fondo = 1.7;
  const alto = 2.1;
  detalle(matMadera, "madera", repeticiones(ancho, "madera"));
  detalle(matTela, "lienzo", repeticiones(ancho, "lienzo"));
  for (const dx of [-ancho / 2, ancho / 2]) {
    for (const dz of [-fondo / 2, fondo / 2]) {
      const poste = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, alto, 5), matMadera);
      poste.position.set(dx, alto / 2, dz);
      poste.castShadow = true;
      grupo.add(poste);
    }
  }

  // El toldo, inclinado un poco.
  const toldo = new THREE.Mesh(new THREE.BoxGeometry(ancho + 0.7, 0.1, fondo + 0.6), matTela);
  toldo.position.y = alto + 0.08;
  toldo.rotation.x = 0.14;
  toldo.castShadow = true;
  grupo.add(toldo);

  // La mesa con su tapete.
  const mesa = new THREE.Mesh(new THREE.BoxGeometry(ancho * 0.8, 0.12, fondo * 0.7), matMadera);
  mesa.position.y = 0.86;
  mesa.castShadow = true;
  mesa.receiveShadow = true;
  grupo.add(mesa);
  for (const dx of [-ancho * 0.32, ancho * 0.32]) {
    const pata = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.86, 0.1), matMadera);
    pata.position.set(dx, 0.43, 0);
    grupo.add(pata);
  }

  // Las vasijas de barro sobre la mesa.
  const matBarro = new THREE.MeshStandardMaterial({ color: 0xa8583a, roughness: 0.82, flatShading: true });
  for (let i = 0; i < 3; i++) {
    const vasija = new THREE.Mesh(new THREE.SphereGeometry(0.17, 7, 5), matBarro);
    vasija.scale.set(1, 1.25, 1);
    vasija.position.set(-0.7 + i * 0.7, 1.05, hash(semilla, i, 7) * 0.2 - 0.1);
    vasija.castShadow = true;
    grupo.add(vasija);
  }

  // El puesto entero (mesa y postes) es un obstaculo: una caja girada que
  // sigue la forma del puesto, no un circulo que sobresale por los lados.
  grupo.userData.obstaculos = [{ tipo: "caja", x, z, ancho: ancho + 0.14, fondo: fondo + 0.14, rot }];
  return grupo;
}

// Un cesto de Mimbre con su contenido.
export function crearCesto({ x, z, y = 0, escala = 1, color = 0xb08a4a } = {}) {
  const grupo = new THREE.Group();
  grupo.position.set(x, y, z);
  grupo.scale.setScalar(escala);
  const geo = new THREE.CylinderGeometry(0.42, 0.3, 0.5, 9, 1, true);
  const cuerpo = new THREE.Mesh(
    geo,
    new THREE.MeshStandardMaterial({ color, roughness: 0.95, side: THREE.DoubleSide, flatShading: true })
  );
  // El cesto es de mimbre: los aros trenzados.
  detalle(cuerpo.material, "mimbre", 2, 1);
  cuerpo.position.y = 0.25;
  cuerpo.castShadow = true;
  grupo.add(cuerpo);
  const base = new THREE.Mesh(new THREE.CircleGeometry(0.3, 9), new THREE.MeshStandardMaterial({ color: 0x8a6a34, roughness: 1 }));
  base.rotation.x = -Math.PI / 2;
  base.position.y = 0.01;
  grupo.add(base);
  // Frutas o grano asomando por arriba.
  const matFruta = new THREE.MeshStandardMaterial({ color: 0xd8873c, roughness: 0.78, flatShading: true });
  for (let i = 0; i < 4; i++) {
    const f = new THREE.Mesh(new THREE.SphereGeometry(0.11, 6, 5), matFruta);
    const a = (i / 4) * Math.PI * 2;
    f.position.set(Math.cos(a) * 0.16, 0.5, Math.sin(a) * 0.16);
    grupo.add(f);
  }
  // El cesto es un obstáculo: no se atraviesa de un lado a otro.
  grupo.userData.obstaculos = [{ tipo: "circulo", x, z, r: 0.46 * escala }];
  return grupo;
}

// Una jarra grande de barro, como las que se usan para el agua.
export function crearJarra({ x, z, y = 0, escala = 1, color = 0x9c4a32 } = {}) {
  const grupo = new THREE.Group();
  grupo.position.set(x, y, z);
  grupo.scale.setScalar(escala);
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.8, flatShading: true });
  // La jarra es de barro: motas y vetas en la arcilla.
  detalle(mat, "barro", repeticiones(1.2, "barro"));
  const cuerpo = new THREE.Mesh(new THREE.SphereGeometry(0.36, 9, 7), mat);
  cuerpo.scale.set(1, 1.3, 1);
  cuerpo.position.y = 0.45;
  cuerpo.castShadow = true;
  grupo.add(cuerpo);
  const cuello = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.2, 0.36, 8), mat);
  cuello.position.y = 1.02;
  cuello.castShadow = true;
  grupo.add(cuello);
  const asa = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.045, 5, 9, Math.PI), mat);
  asa.position.set(0.24, 0.86, 0);
  asa.rotation.set(0, Math.PI / 2, 0);
  grupo.add(asa);
  // La jarra es un obstáculo: es de barro y de agua, y no se pisa.
  grupo.userData.obstaculos = [{ tipo: "circulo", x, z, r: 0.4 * escala }];
  return grupo;
}

// Un banco de madera.
export function crearBanco({ x, z, rot = 0, largo = 1.8 } = {}) {
  const grupo = new THREE.Group();
  grupo.position.set(x, 0, z);
  grupo.rotation.y = rot;
  const mat = new THREE.MeshStandardMaterial({ color: 0x7a5734, roughness: 0.93 });
  detalle(mat, "madera", repeticiones(largo, "madera"));
  const asiento = new THREE.Mesh(new THREE.BoxGeometry(largo, 0.12, 0.5), mat);
  asiento.position.y = 0.46;
  asiento.castShadow = true;
  asiento.receiveShadow = true;
  grupo.add(asiento);
  const respaldo = new THREE.Mesh(new THREE.BoxGeometry(largo, 0.42, 0.1), mat);
  respaldo.position.set(0, 0.72, -0.2);
  respaldo.castShadow = true;
  grupo.add(respaldo);
  for (const dx of [-largo * 0.38, largo * 0.38]) {
    const pata = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.46, 0.42), mat);
    pata.position.set(dx, 0.23, 0);
    grupo.add(pata);
  }
  // El banco no se atraviesa: una caja girada del tamaño del asiento.
  grupo.userData.obstaculos = [{ tipo: "caja", x, z, ancho: largo, fondo: 0.5, rot, banco: true }];
  return grupo;
}

// Una alfombra extendida en el suelo.
export function crearAlfombra({ x, z, y = 0, ancho = 2.4, fondo = 1.6, color = 0x8c3b32 } = {}) {
  const grupo = new THREE.Group();
  grupo.position.set(x, y, z);
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 1 });
  const tapete = new THREE.Mesh(new THREE.BoxGeometry(ancho, 0.04, fondo), mat);
  tapete.position.y = 0.02;
  tapete.receiveShadow = true;
  grupo.add(tapete);
  // Un borde mas claro.
  const borde = new THREE.Mesh(
    new THREE.BoxGeometry(ancho * 0.94, 0.05, fondo * 0.9),
    new THREE.MeshStandardMaterial({ color: new THREE.Color(color).offsetHSL(0, 0, 0.16), roughness: 1 })
  );
  borde.position.y = 0.03;
  grupo.add(borde);
  return grupo;
}

// Una mata de hierba: varias hojas inclinadas.
export function crearHierba({ x, z, y = 0, escala = 1, semilla = 1, color = 0x5f8a3c } = {}) {
  const grupo = new THREE.Group();
  grupo.position.set(x, y, z);
  grupo.scale.setScalar(escala);
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.9, side: THREE.DoubleSide, flatShading: true });
  detalle(mat, "hoja", 1);
  const hojas = 5;
  for (let i = 0; i < hojas; i++) {
    const geo = new THREE.ConeGeometry(0.07, 0.55, 3);
    geo.translate(0, 0.27, 0);
    const hoja = new THREE.Mesh(geo, mat);
    const a = (i / hojas) * Math.PI * 2 + hash(semilla, i, 11) * 0.8;
    hoja.rotation.set(0.32 * hash(semilla, i, 13), a, 0.32 * hash(semilla, i, 17));
    grupo.add(hoja);
  }
  return grupo;
}

// Un arbusto bajo con hojas redondas.
export function crearArbusto({ x, z, y = 0, escala = 1, semilla = 1, color = 0x4f7a38 } = {}) {
  const grupo = new THREE.Group();
  grupo.position.set(x, y, z);
  grupo.scale.setScalar(escala);
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.88, flatShading: true });
  detalle(mat, "hoja", 1);
  const bolas = 4;
  for (let i = 0; i < bolas; i++) {
    const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.3, 0), mat);
    const a = (i / bolas) * Math.PI * 2 + hash(semilla, i, 3) * 0.6;
    b.position.set(Math.cos(a) * 0.24, 0.3 + hash(semilla, i, 5) * 0.18, Math.sin(a) * 0.24);
    b.castShadow = true;
    grupo.add(b);
  }
  return grupo;
}

// Un poste con una farola de aceite, para las calles de noche.
export function crearFarol({ x, z, y = 0, alto = 3.2 } = {}) {
  const grupo = new THREE.Group();
  grupo.position.set(x, y, z);
  const matMetal = new THREE.MeshStandardMaterial({ color: 0x3a2c1c, roughness: 0.7, metalness: 0.35 });
  const poste = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, alto, 6), matMetal);
  poste.position.y = alto / 2;
  poste.castShadow = true;
  grupo.add(poste);
  const brazo = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.5, 5), matMetal);
  brazo.position.set(0.2, alto - 0.1, 0);
  brazo.rotation.z = Math.PI / 2 - 0.25;
  grupo.add(brazo);
  // El farol: una jaula con una luz dentro.
  const jaula = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.13, 0.36, 6), matMetal);
  jaula.position.set(0.4, alto - 0.28, 0);
  grupo.add(jaula);
  const llama = new THREE.Mesh(
    new THREE.SphereGeometry(0.08, 6, 5),
    new THREE.MeshBasicMaterial({ color: 0xffd27a, fog: false })
  );
  llama.position.set(0.4, alto - 0.28, 0);
  grupo.add(llama);
  const luz = new THREE.PointLight(0xffc169, 1.4, 9, 2);
  luz.position.set(0.4, alto - 0.28, 0);
  grupo.add(luz);
  // El poste es un obstáculo: no se pasa por debajo del brazo.
  grupo.userData.obstaculos = [{ tipo: "circulo", x, z, r: 0.2 }];
  return grupo;
}

// Un letrero de madera, de los que se usaban para avisar.
export function crearLetrero({ x, z, y = 0, texto = "", color = 0x6b4a2c } = {}) {
  const grupo = new THREE.Group();
  grupo.position.set(x, y, z);
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.92 });
  const poste = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 1.9, 5), mat);
  poste.position.y = 0.95;
  poste.castShadow = true;
  grupo.add(poste);
  const tabla = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.42, 0.08), mat);
  tabla.position.y = 1.85;
  tabla.castShadow = true;
  grupo.add(tabla);
  // La etiqueta se dibuja en un lienzo, que solo existe en el navegador.
  // En Node (las pruebas) el letrero se queda solo con su tabla de madera.
  if (texto && typeof document !== "undefined") {
    const etiqueta = crearEtiqueta(texto, { escala: 0.5 });
    etiqueta.position.y = 1.85;
    grupo.add(etiqueta);
  }
  // El poste del letrero es un obstáculo pequeño.
  grupo.userData.obstaculos = [{ tipo: "circulo", x, z, r: 0.2 }];
  return grupo;
}

// Un fardo de grano, para el almacen del campamento.
export function crearFardo({ x, z, y = 0, escala = 1, semilla = 1 } = {}) {
  const grupo = new THREE.Group();
  grupo.position.set(x, y, z);
  grupo.scale.setScalar(escala);
  grupo.rotation.y = hash(semilla, 3, semilla) * Math.PI;
  const mat = new THREE.MeshStandardMaterial({ color: 0xc9a86a, roughness: 0.98, flatShading: true });
  detalle(mat, "mimbre", 3);
  const cuerpo = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 6), mat);
  cuerpo.scale.set(1, 0.85, 1.25);
  cuerpo.position.y = 0.4;
  cuerpo.castShadow = true;
  grupo.add(cuerpo);
  const atado = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.035, 4, 9), new THREE.MeshStandardMaterial({ color: 0x7a5a34, roughness: 1 }));
  atado.position.y = 0.4;
  atado.rotation.x = Math.PI / 2;
  atado.rotation.z = 0.2;
  grupo.add(atado);
  // El fardo es un obstáculo: es un bulto de grano y ocupa sitio.
  grupo.userData.obstaculos = [{ tipo: "circulo", x, z, r: 0.5 * escala }];
  return grupo;
}

// Un _escalon o rampa de piedra ante una puerta.
export function crearEscalera({ x, z, y = 0, ancho = 2, alto = 1.2, fondo = 1.6, color = 0xcbb28a } = {}) {
  const grupo = new THREE.Group();
  grupo.position.set(x, y, z);
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.95 });
  const peldanos = 3;
  for (let i = 0; i < peldanos; i++) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(ancho, alto / peldanos, fondo), mat);
    p.position.set(0, (alto / peldanos) * (i + 0.5), fondo / 2 - (i * fondo) / peldanos);
    p.castShadow = true;
    p.receiveShadow = true;
    grupo.add(p);
  }
  return grupo;
}

// Un camello, para el desierto.
export function crearCamello({ x, z, y = 0, semilla = 1 } = {}) {
  const grupo = new THREE.Group();
  grupo.position.set(x, y, z);
  grupo.rotation.y = hash(semilla, 5, semilla) * Math.PI * 2;
  const mat = new THREE.MeshStandardMaterial({ color: 0xc79a5e, roughness: 0.9, flatShading: true });
  const matOscuro = new THREE.MeshStandardMaterial({ color: 0x8a6435, roughness: 0.95, flatShading: true });
  const cuerpo = new THREE.Mesh(new THREE.SphereGeometry(0.7, 9, 7), mat);
  cuerpo.scale.set(0.75, 0.85, 1.35);
  cuerpo.position.y = 1.5;
  cuerpo.castShadow = true;
  grupo.add(cuerpo);
  // Las jorobas.
  for (const dz of [-0.42, 0.42]) {
    const joroba = new THREE.Mesh(new THREE.SphereGeometry(0.34, 7, 5), mat);
    joroba.position.set(0, 1.98, dz);
    joroba.scale.set(0.8, 0.9, 0.9);
    joroba.castShadow = true;
    grupo.add(joroba);
  }
  const cuello = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 1.1, 6), mat);
  cuello.position.set(0, 1.72, 0.85);
  cuello.rotation.x = 0.42;
  cuello.castShadow = true;
  grupo.add(cuello);
  const cabeza = new THREE.Mesh(new THREE.SphereGeometry(0.24, 7, 6), mat);
  cabeza.scale.set(0.8, 1, 1.15);
  cabeza.position.set(0, 2.16, 1.1);
  cabeza.castShadow = true;
  grupo.add(cabeza);
  for (const dx of [-0.22, 0.22]) {
    const oreja = new THREE.Mesh(new THREE.SphereGeometry(0.09, 5, 4), matOscuro);
    oreja.position.set(dx, 2.2, 1.02);
    grupo.add(oreja);
  }
  // Las patas.
  for (const dx of [-0.36, 0.36]) {
    for (const dz of [-0.5, 0.5]) {
      const pata = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.08, 1.3, 5), mat);
      pata.position.set(dx, 0.65, dz);
      pata.castShadow = true;
      grupo.add(pata);
    }
  }
  grupo.userData.obstaculos = [{ tipo: "circulo", x, z, r: 1.1 }];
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
  detalle(matTronco, "madera", 2);
  detalle(matHoja, "hoja", 2);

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
  // El tronco y las ramas que cuelgan los frutos: con fruta a la altura de la
  // cabeza no se pasa por debajo del árbol.
  grupo.userData.obstaculos = [{ tipo: "circulo", x, z, r: 1.0 }];
  return grupo;
}

export function crearArbolVida({ x = 0, z = 0, y = 0 } = {}) {
  const grupo = new THREE.Group();
  grupo.position.set(x, y, z);

  const matTronco = new THREE.MeshStandardMaterial({ color: 0x6a4a2e, roughness: 0.92, flatShading: true });
  // Varios verdes para la copa: el follaje asi se ve vivo y no plano.
  const matHojas = [
    new THREE.MeshStandardMaterial({ color: 0x4f7f42, roughness: 0.86, flatShading: true, side: THREE.DoubleSide }),
    new THREE.MeshStandardMaterial({ color: 0x5f9450, roughness: 0.82, flatShading: true, side: THREE.DoubleSide }),
    new THREE.MeshStandardMaterial({ color: 0x416b39, roughness: 0.88, flatShading: true, side: THREE.DoubleSide }),
    new THREE.MeshStandardMaterial({ color: 0x74a85e, roughness: 0.8, flatShading: true, side: THREE.DoubleSide })
  ];
  const matFruto = new THREE.MeshStandardMaterial({
    color: 0xe8b04a,
    roughness: 0.4,
    emissive: 0x6a4a10,
    emissiveIntensity: 0.45
  });
  detalle(matTronco, "madera", 4);
  for (const m of matHojas) detalle(m, "hoja", 3);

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

  // Copa: cuatro niveles de follaje. Las hojas van en grupos mas
  // pequenos y con varios verdes, para que la copa no se lea como una
  // plancha de un solo color.
  const copa = new THREE.Group();
  copa.position.set(px, segmentos * 1.28, pz);
  for (let nivel = 0; nivel < 4; nivel++) {
    const hojas = 14 + nivel * 5;
    const rCapa = 3.5 - nivel * 0.78;
    const yCapa = nivel * 0.92;
    for (let i = 0; i < hojas; i++) {
      const ang = (i / hojas) * Math.PI * 2 + nivel * 0.7;
      const geo = new THREE.ConeGeometry(0.66 - nivel * 0.1, 1.18, 5);
      geo.translate(0, 0.59, 0);
      geo.scale(1, 1, 0.42);
      const hoja = new THREE.Mesh(geo, matHojas[nivel % matHojas.length]);
      // Cada grupo de hojas se separa un poco del centro.
      const sep = rCapa * (0.72 + hash(i, nivel, 31) * 0.5);
      hoja.position.set(Math.cos(ang) * sep, yCapa + hash(i, nivel, 37) * 0.42, Math.sin(ang) * sep);
      hoja.rotation.set(0, ang, -0.42 - (i % 3) * 0.14);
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
  // El motor necesita los frutos y su material: los que caminan tomados de la
  // barra de hierro toman uno y se lo comen.
  grupo.userData.frutos = frutos;
  grupo.userData.materialFruto = matFruto;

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

// La barra de hierro: un tubo redondo de hierro que sigue el terreno sobre
// postes, desde el vapor de tinieblas hasta el árbol de la vida. No estorba
// el paso: se camina a su lado, tomándola con la mano.
export function crearBarraHierro({ puntos, altura, alto = 1.05, radio = 0.07, separacion = 3.4 }) {
  const grupo = new THREE.Group();
  // El trazado: una curva suave por los puntos dados, a la altura de la mano.
  const guia = new THREE.CatmullRomCurve3(
    puntos.map(([x, z]) => new THREE.Vector3(x, altura(x, z) + alto, z)),
    false,
    "centripetal"
  );
  const largo = guia.getLength();
  const muestras = Math.max(24, Math.round(largo / 0.5));
  const pts = guia.getSpacedPoints(muestras);
  // La barra se ajusta al terreno punto a punto, para que no se hunda ni flote.
  for (const p of pts) p.y = altura(p.x, p.z) + alto;
  const curva = new THREE.CatmullRomCurve3(pts);

  // Hierro claro, con un brillo propio: en el vapor de tinieblas tiene que
  // distinguirse bien del suelo oscuro.
  const matHierro = new THREE.MeshStandardMaterial({
    color: 0xa9b2c4,
    roughness: 0.34,
    metalness: 0.62,
    emissive: 0x3a4660,
    emissiveIntensity: 0.6
  });
  const tubo = new THREE.Mesh(new THREE.TubeGeometry(curva, muestras * 2, radio, 10, false), matHierro);
  tubo.castShadow = true;
  grupo.add(tubo);

  // Los postes: uno cada cierto trecho, con un remate donde se une a la barra.
  const matPoste = new THREE.MeshStandardMaterial({ color: 0x565c6a, roughness: 0.5, metalness: 0.6 });
  const postes = Math.max(2, Math.round(largo / separacion));
  for (let i = 0; i <= postes; i++) {
    const p = pts[Math.round((i / postes) * (pts.length - 1))];
    const suelo = altura(p.x, p.z);
    const h = p.y - suelo + 0.1;
    const poste = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, h, 8), matPoste);
    poste.position.set(p.x, suelo + h / 2 - 0.05, p.z);
    poste.castShadow = true;
    grupo.add(poste);
    const remate = new THREE.Mesh(new THREE.SphereGeometry(radio * 1.8, 10, 8), matHierro);
    remate.position.copy(p);
    grupo.add(remate);
  }

  // El recorrido, para los que caminan tomados de la barra.
  grupo.userData.ruta = pts.map((p) => [p.x, p.z]);
  grupo.userData.largo = largo;
  grupo.userData.alto = alto;
  return grupo;
}

// ---------- El barco (capitulos 17 y 18) ----------
// El casco con su cubierta, el mastil y, si esta terminado, la vela. En el
// astillero se levanta sin vela y con las cuadernas a la vista.
export function crearBarco({ x = 0, z = 0, y = 0, rot = 0, escala = 1, terminado = false, alturaCubierta = 1.3, bloquear = false } = {}) {
  const grupo = new THREE.Group();
  grupo.position.set(x, y, z);
  grupo.rotation.y = rot;
  grupo.scale.setScalar(escala);

  const matCasco = new THREE.MeshStandardMaterial({ color: 0x6b4a2c, roughness: 0.88 });
  const matBorda = new THREE.MeshStandardMaterial({ color: 0x4f3620, roughness: 0.9 });
  const matCubierta = new THREE.MeshStandardMaterial({ color: 0x8a6a42, roughness: 0.92 });
  const matVela = new THREE.MeshStandardMaterial({ color: 0xe8dcc0, roughness: 0.95, side: THREE.DoubleSide });

  const largo = 28;
  const ancho = 9.6;

  // El casco baja bastante por debajo de la cubierta: en el mar tiene que
  // hundirse en el agua y en el astillero quedar enterrado en la arena.
  const casco = new THREE.Mesh(new THREE.BoxGeometry(ancho, 2.4, largo), matCasco);
  casco.position.y = alturaCubierta - 1.2;
  casco.castShadow = true;
  casco.receiveShadow = true;
  grupo.add(casco);

  const cubierta = new THREE.Mesh(new THREE.BoxGeometry(ancho - 0.5, 0.12, largo - 0.5), matCubierta);
  cubierta.position.y = alturaCubierta - 0.04;
  cubierta.receiveShadow = true;
  grupo.add(cubierta);

  for (const lado of [-1, 1]) {
    const borda = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.95, largo), matBorda);
    borda.position.set(lado * (ancho / 2 - 0.17), alturaCubierta + 0.45, 0);
    borda.castShadow = true;
    grupo.add(borda);
  }

  // Proa y popa en punta.
  for (const lado of [-1, 1]) {
    const punta = new THREE.Mesh(new THREE.ConeGeometry(ancho * 0.62, 6.5, 4), matCasco);
    punta.rotation.set(lado * Math.PI / 2, Math.PI / 4, 0);
    punta.position.set(0, alturaCubierta - 1.2, lado * (largo / 2 + 3));
    punta.castShadow = true;
    grupo.add(punta);
  }

  const mastil = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.32, 12, 10), matBorda);
  mastil.position.set(0, alturaCubierta + 6, 0);
  mastil.castShadow = true;
  grupo.add(mastil);

  if (terminado) {
    const vela = new THREE.Mesh(new THREE.PlaneGeometry(9, 7.5), matVela);
    vela.position.set(0, alturaCubierta + 7.2, 0.5);
    vela.castShadow = true;
    grupo.add(vela);
    const verga = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 10, 8), matBorda);
    verga.rotation.z = Math.PI / 2;
    verga.position.set(0, alturaCubierta + 11, 0.5);
    grupo.add(verga);
  } else {
    // En construccion: las cuadernas del casco y tablones apilados.
    for (let i = 0; i < 5; i++) {
      const cuaderna = new THREE.Mesh(new THREE.BoxGeometry(ancho - 0.4, 0.3, 0.3), matBorda);
      cuaderna.position.set(0, alturaCubierta + 0.6 + (i % 2) * 0.3, -largo / 2 + 4 + i * 5);
      grupo.add(cuaderna);
    }
    const tablones = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.5, 5), matCubierta);
    tablones.position.set(ancho / 2 + 1.6, 0.25, 4);
    tablones.castShadow = true;
    grupo.add(tablones);
  }

  // El mastil siempre bloquea. El casco solo cuando esta en el astillero:
  // en la travesia el jugador camina por encima de la cubierta.
  const obstaculos = [{ tipo: "circulo", x, z, r: 0.7 * escala }];
  if (bloquear) {
    obstaculos.push({
      minX: x - (ancho * escala) / 2,
      maxX: x + (ancho * escala) / 2,
      minZ: z - (largo * escala) / 2,
      maxZ: z + (largo * escala) / 2
    });
  }
  grupo.userData.obstaculos = obstaculos;
  return grupo;
}

// ---------- La vision: el edificio grande y espacioso ----------
// Flota en el aire, al otro lado del rio: asi lo vio Lehi y asi lo ve Nefi.
export function crearEdificio({ x = 0, z = 0, y = 0, rot = 0 } = {}) {
  const grupo = new THREE.Group();
  grupo.position.set(x, y, z);
  grupo.rotation.y = rot;

  const matPiedra = new THREE.MeshStandardMaterial({ color: 0xd9c8a8, roughness: 0.9 });
  const matTejado = new THREE.MeshStandardMaterial({ color: 0x8a5a3a, roughness: 0.85 });
  const matVentana = new THREE.MeshBasicMaterial({ color: 0xfff0c0 });

  const cuerpo = new THREE.Mesh(new THREE.BoxGeometry(18, 8, 8), matPiedra);
  cuerpo.position.y = 5;
  cuerpo.castShadow = true;
  grupo.add(cuerpo);

  const tejado = new THREE.Mesh(new THREE.BoxGeometry(19, 1, 9), matTejado);
  tejado.position.y = 9.5;
  grupo.add(tejado);

  for (let f = 0; f < 3; f++) {
    for (let c = 0; c < 7; c++) {
      for (const lado of [-1, 1]) {
        const ventana = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.3, 0.2), matVentana);
        ventana.position.set(-7.2 + c * 2.4, 3.2 + f * 2.2, lado * 4.05);
        grupo.add(ventana);
      }
    }
  }

  const halo = crearBrillo(0xfff6d8, 26, 0.28);
  halo.position.y = 5;
  grupo.add(halo);
  return grupo;
}

// ---------- La vision: los cielos que se abren ----------
export function crearCielos({ x = 0, z = 0, y = 0 } = {}) {
  const grupo = new THREE.Group();
  grupo.position.set(x, y, z);
  const mat = new THREE.MeshBasicMaterial({
    color: 0xfff6d8,
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
    side: THREE.DoubleSide,
    fog: false
  });
  const haz = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 3.6, 30, 20, 1, true), mat);
  haz.position.y = 15;
  grupo.add(haz);
  const halo = crearBrillo(0xfff6d8, 10, 0.85);
  halo.position.y = 2.4;
  grupo.add(halo);
  return grupo;
}

// ---------- La tempestad del capitulo 18 ----------
// Lluvia, un velo oscuro sobre el mar y un relampago que aparece y se va.
export function crearTormenta({ radio = 18, cantidad = 240, y = 0 } = {}) {
  const grupo = new THREE.Group();
  grupo.position.y = y;

  const geo = new THREE.BoxGeometry(0.05, 1.5, 0.05);
  const mat = new THREE.MeshBasicMaterial({ color: 0xc8d8ec, transparent: true, opacity: 0.55, fog: false });
  const gotas = [];
  for (let i = 0; i < cantidad; i++) {
    const m = new THREE.Mesh(geo, mat);
    const ang = hash(i, 1, 77) * Math.PI * 2;
    const r = Math.sqrt(hash(i, 2, 77)) * radio;
    m.userData.base = hash(i, 3, 77) * 14;
    m.userData.velocidad = 18 + hash(i, 4, 77) * 10;
    m.position.set(Math.cos(ang) * r, m.userData.base, Math.sin(ang) * r);
    grupo.add(m);
    gotas.push(m);
  }

  const velo = new THREE.Mesh(
    new THREE.PlaneGeometry(140, 140),
    new THREE.MeshBasicMaterial({ color: 0x0c1420, transparent: true, opacity: 0.45, depthWrite: false })
  );
  velo.rotation.x = -Math.PI / 2;
  velo.position.y = 0.2;
  grupo.add(velo);

  const relampago = crearBrillo(0xdfe8ff, 60, 0);
  relampago.position.set(0, 30, -20);
  grupo.add(relampago);

  grupo.userData.actualizar = (t) => {
    for (const m of gotas) {
      const y = m.userData.base - t * m.userData.velocidad;
      m.position.y = ((y % 14) + 14) % 14;
    }
    const ciclo = t % 7;
    relampago.material.opacity = ciclo < 0.12 ? 0.9 : ciclo < 0.3 ? 0.35 : 0;
  };
  return grupo;
}

