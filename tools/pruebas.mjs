// Pruebas de datos, lógica y geometría. Se ejecutan con: node tools/pruebas.mjs
// No necesitan navegador: el mundo 3D se construye con un lienzo simulado.
const ctxFalso = new Proxy(
  {},
  {
    get: (t, k) => (k in t ? t[k] : () => ({ addColorStop() {}, measureText: () => ({ width: 40 }) })),
    set: () => true
  }
);
globalThis.document = { createElement: () => ({ width: 64, height: 64, getContext: () => ctxFalso }) };
globalThis.window = { devicePixelRatio: 1, matchMedia: () => ({ matches: false }), addEventListener() {} };

const J = await import("../src/juego.js");
const { CAPITULOS, DIALOGOS, OBJETOS, TEXTO_FINAL } = await import("../src/datos/guion.js");
const { ESCENAS, alturaMar } = await import("../src/datos/mapa.js");
const { VERSICULOS } = await import("../src/datos/versiculos.js");
const { construirEscena } = await import("../src/escenas.js");
const { resolverColision, estaLibre } = await import("../src/motor/colisiones.js");

let fallos = 0;
let comprobaciones = 0;
function comprobar(condicion, mensaje) {
  comprobaciones++;
  if (!condicion) {
    fallos++;
    console.error("  FALLO: " + mensaje);
  }
}
function seccion(titulo) {
  console.log("\n" + titulo);
}

// ---------- 1. Guion ----------
seccion("1. Validación del guion");
const errores = J.validarGuion(VERSICULOS);
comprobar(errores.length === 0, "Errores en el guion:\n   " + errores.join("\n   "));
console.log("   capítulos: " + CAPITULOS.length + ", pasos: " + CAPITULOS.reduce((a, c) => a + c.pasos.length, 0) + ", diálogos: " + Object.keys(DIALOGOS).length);

let lineas = 0;
let citas = 0;
function recorrerLineas(lista, id) {
  for (const l of lista) {
    if (l.eleccion) {
      for (const op of l.eleccion) {
        comprobar(op.t && op.t.length > 0, id + ": opción sin texto");
        recorrerLineas(op.sigue || [], id);
      }
      continue;
    }
    lineas++;
    if (l.v) citas++;
    const texto = J.textoDeLinea(l, VERSICULOS);
    comprobar(texto.length > 0, id + ": línea sin texto");
    comprobar(!/\b(undefined|NaN|\[object)/.test(texto), id + ": texto con valores sin resolver");
  }
}
for (const [id, d] of Object.entries(DIALOGOS)) recorrerLineas(d.lineas, id);
console.log("   líneas de diálogo: " + lineas + ", citas de 1 Nefi: " + citas);
const totalVersiculos = Object.values(VERSICULOS).reduce((a, c) => a + Object.keys(c).length, 0);
comprobar(totalVersiculos >= 100, "Se esperaban al menos 100 versículos cargados, hay " + totalVersiculos);

// ---------- 2. Recorrido simulado ----------
seccion("2. Recorrido simulado de todos los capítulos");
let estadoFinal = null;
let estado = J.crearEstado(1);
for (const cap of CAPITULOS) {
  estado.capitulo = cap.id;
  estado.paso = 0;
  estado.progreso = 0;
  estado.eventosHechos = [];
  estado.retoSuperado = false;
  estado.terminado = false;
  let vueltas = 0;
  const aplicar = (lista) => {
    for (const l of lista) {
      if (l.eleccion) {
        const op = l.eleccion[0];
        J.aplicarEfectos(estado, op.ef);
        aplicar(op.sigue || []);
      } else {
        J.aplicarEfectos(estado, l.ef);
      }
    }
  };
  while (!estado.terminado && vueltas < 100) {
    vueltas++;
    const paso = J.pasoActual(estado);
    // Un reto "al inicio" se supera antes que los eventos del paso.
    if (paso.reto && paso.reto.alInicio && !estado.retoSuperado) {
      const exito = J.obtenerDialogo(paso.reto.exito);
      if (exito) aplicar(exito.lineas);
      J.superarReto(estado);
    }
    const pendientes = (paso.eventos || []).filter((e) => !estado.eventosHechos.includes(J.claveEvento(e.tipo, e.id)));
    if (!pendientes.length) {
      comprobar(false, "Capítulo " + cap.id + ", paso " + paso.id + ": sin eventos pendientes");
      break;
    }
    const e = pendientes[0];
    const encontrado = J.buscarEvento(estado, e.tipo, e.id);
    comprobar(!!encontrado, "Capítulo " + cap.id + ": no se encontró " + e.tipo + ":" + e.id);
    J.marcarEvento(estado, encontrado.clave);
    const dialogo = J.obtenerDialogo(e.dialogo);
    aplicar(dialogo.lineas);
    estado.progreso += e.suma === undefined ? 1 : e.suma;
    if (J.eventosCompletos(estado) && !J.pasoCompletado(estado)) {
      // El paso tiene un reto: en el recorrido simulado se da por superado.
      const exito = J.obtenerDialogo(paso.reto.exito);
      if (exito) aplicar(exito.lineas);
      J.superarReto(estado);
    }
    if (J.pasoCompletado(estado)) J.avanzarPaso(estado);
  }
  comprobar(estado.terminado, "El capítulo " + cap.id + " no se completó");
  console.log("   capítulo " + cap.id + " (" + cap.titulo + "): " + vueltas + " eventos, diario: " + estado.diario.length + " entradas");
  estadoFinal = estado;
}
comprobar(estadoFinal.inventario.includes("planchas"), "Al final del capítulo 5 deben estar las planchas de bronce");
comprobar(!estadoFinal.inventario.includes("bienes"), "Los bienes de Labán no deben quedar en el inventario");
comprobar(estadoFinal.diario.length >= 25, "El diario final debería tener al menos 25 entradas, tiene " + estadoFinal.diario.length);
comprobar(estadoFinal.fe > 0 && estadoFinal.obediencia > 0 && estadoFinal.amor > 0, "Los tres atributos deberían haber subido");
console.log("   atributos finales: fe " + estadoFinal.fe + ", obediencia " + estadoFinal.obediencia + ", amor " + estadoFinal.amor);
console.log("   inventario final: " + estadoFinal.inventario.join(", "));
// ---------- 3. Geometría de las escenas ----------
seccion("3. Geometría: personajes, zonas y alcanzabilidad");
function alcanzables(mundo, inicio) {
  const lim = ESCENAS[mundo.clave].limites;
  const paso = 0.5;
  const nx = Math.floor((lim.maxX - lim.minX) / paso) + 1;
  const nz = Math.floor((lim.maxZ - lim.minZ) / paso) + 1;
  const libre = new Uint8Array(nx * nz);
  for (let i = 0; i < nx; i++) {
    for (let j = 0; j < nz; j++) {
      const x = lim.minX + i * paso;
      const z = lim.minZ + j * paso;
      const [rx, rz] = resolverColision(x, z, 0.4, lim, mundo.obstaculos);
      libre[i * nz + j] = Math.abs(rx - x) < 1e-6 && Math.abs(rz - z) < 1e-6 ? 1 : 0;
    }
  }
  const visto = new Uint8Array(nx * nz);
  const cola = [];
  let arranque = -1;
  for (let k = 0; k < nx * nz && arranque < 0; k++) {
    const i = Math.floor(k / nz);
    const j = k % nz;
    const x = lim.minX + i * paso;
    const z = lim.minZ + j * paso;
    if (libre[k] && Math.hypot(x - inicio.x, z - inicio.z) < 1.2) arranque = k;
  }
  if (arranque < 0) return { error: "el punto de inicio está bloqueado" };
  visto[arranque] = 1;
  cola.push(arranque);
  while (cola.length) {
    const k = cola.pop();
    const i = Math.floor(k / nz);
    const j = k % nz;
    const vecinos = [
      [i + 1, j],
      [i - 1, j],
      [i, j + 1],
      [i, j - 1]
    ];
    for (const [a, b] of vecinos) {
      if (a < 0 || b < 0 || a >= nx || b >= nz) continue;
      const n = a * nz + b;
      if (libre[n] && !visto[n]) {
        visto[n] = 1;
        cola.push(n);
      }
    }
  }
  return {
    error: null,
    cerca(x, z, radio) {
      const i0 = Math.max(0, Math.floor((x - radio - lim.minX) / paso));
      const i1 = Math.min(nx - 1, Math.ceil((x + radio - lim.minX) / paso));
      const j0 = Math.max(0, Math.floor((z - radio - lim.minZ) / paso));
      const j1 = Math.min(nz - 1, Math.ceil((z + radio - lim.minZ) / paso));
      for (let i = i0; i <= i1; i++) {
        for (let j = j0; j <= j1; j++) {
          if (!visto[i * nz + j]) continue;
          if (Math.hypot(lim.minX + i * paso - x, lim.minZ + j * paso - z) <= radio) return true;
        }
      }
      return false;
    }
  };
}

for (const clave of Object.keys(ESCENAS)) {
  const datos = ESCENAS[clave];
  const mundo = construirEscena(clave, { noche: clave === "ciudad4" });
  comprobar(mundo.obstaculos.length > 5, clave + ": la escena tiene muy pocos obstáculos");
  const mapa = alcanzables(mundo, datos.inicio);
  comprobar(!mapa.error, clave + ": " + mapa.error);
  if (mapa.error) continue;
  for (const [id, p] of Object.entries(datos.npcs || {})) {
    const libre = estaLibre(p.x, p.z, 0.3, mundo.obstaculos);
    comprobar(libre, clave + ": el personaje " + id + " está dentro de un obstáculo");
    comprobar(mapa.cerca(p.x, p.z, 2.2), clave + ": no se puede llegar junto a " + id);
  }
  for (const [id, z] of Object.entries(datos.zonas || {})) {
    comprobar(mapa.cerca(z.x, z.z, z.r), clave + ": la zona " + id + " no es alcanzable");
  }
  for (const o of datos.oraciones || []) {
    comprobar(mapa.cerca(o.x, o.z, 2.2), clave + ": el lugar de oración " + o.id + " no es alcanzable");
  }
  console.log("   " + clave + ": " + mundo.obstaculos.length + " obstáculos, " + Object.keys(datos.npcs || {}).length + " personajes, " + Object.keys(datos.zonas || {}).length + " zonas");
}

// Ruta de la persecución del capítulo 3.
const cap3 = CAPITULOS.find((c) => c.id === 3);
const pasoHuir = cap3.pasos.find((p) => p.persecucion);
if (pasoHuir) {
  const mundo = construirEscena("ciudad3", {});
  const mapa = alcanzables(mundo, ESCENAS.ciudad3.inicio);
  for (const [x, z] of pasoHuir.persecucion.ruta) {
    comprobar(mapa.cerca(x, z, 1.2), "ciudad3: la ruta de persecución pasa por un punto bloqueado (" + x + ", " + z + ")");
  }
  const inicioSiervos = Object.entries(ESCENAS.ciudad3.npcs).filter(([id]) => pasoHuir.persecucion.siervos.includes(id));
  for (const [id, p] of inicioSiervos) {
    const [x, z] = pasoHuir.persecucion.ruta[0];
    const d = Math.hypot(p.x - x, p.z - z);
    const t = (pasoHuir.persecucion.espera || 0) + d / pasoHuir.persecucion.velocidad;
    console.log("   persecución: " + id + " tarda " + t.toFixed(1) + " s en llegar al primer punto de la ruta");
    comprobar(t > 2, "ciudad3: " + id + " alcanzaría al jugador demasiado pronto");
  }
}

// ---------- 4. Elementos nuevos ----------
seccion("4. La Liahona y el árbol de la vida");
const cap7 = CAPITULOS.find((c) => c.id === 7);
const pasoLiahona = cap7.pasos.find((p) => p.liahona);
comprobar(!!pasoLiahona, "El capítulo 7 debe tener un paso con la ruta de la Liahona");
if (pasoLiahona) {
  comprobar(Array.isArray(pasoLiahona.liahona) && pasoLiahona.liahona.length >= 2, "La ruta de la Liahona necesita varios puntos");
  const mundoLiahona = construirEscena("liahona", {});
  const mapaLiahona = alcanzables(mundoLiahona, ESCENAS.liahona.inicio);
  comprobar(!mapaLiahona.error, "liahona: " + mapaLiahona.error);
  if (!mapaLiahona.error) {
    for (const [x, z] of pasoLiahona.liahona) {
      comprobar(mapaLiahona.cerca(x, z, 2), "liahona: la ruta de la Liahona pasa por un punto no alcanzable (" + x + ", " + z + ")");
    }
    const zona = ESCENAS.liahona.zonas.liahona;
    comprobar(mapaLiahona.cerca(zona.x, zona.z, zona.r), "liahona: la zona de la Liahona no es alcanzable");
  }
  // La escena no debe crear su propia Liahona decorativa: la crea el motor.
  const conLiahona = construirEscena("liahona", {});
  comprobar(!conLiahona.especiales.liahona, "liahona: la escena no debe crear su propia Liahona; la crea el motor");
}
const cap8 = CAPITULOS.find((c) => c.id === 8);
comprobar(!!cap8, "Debe existir el capítulo 8");
comprobar(cap8 && (cap8.escena === "arbol" || cap8.escena === "vision"), "El capítulo 8 debe transcurrir en el valle del árbol");
if (cap8) {
  const mundoArbol = construirEscena(cap8.escena, {});
  comprobar(!!mundoArbol.especiales.arbol, "arbol: la escena debe contener el árbol de la vida");
  const mapaArbol = alcanzables(mundoArbol, ESCENAS.arbol.inicio);
  comprobar(!mapaArbol.error, "arbol: " + mapaArbol.error);
  if (!mapaArbol.error) {
    for (const [id, z] of Object.entries(ESCENAS.arbol.zonas)) {
      comprobar(mapaArbol.cerca(z.x, z.z, z.r), "arbol: la zona " + id + " no es alcanzable");
    }
  }
}

// Cada capítulo debe citar al menos un versiculo real.
for (const cap of CAPITULOS) {
  let citas = 0;
  for (const d of Object.values(DIALOGOS)) {
    const visitar = (lista) => {
      for (const l of lista) {
        if (l.eleccion) { for (const op of l.eleccion) visitar(op.sigue || []); continue; }
        if (l.v) citas++;
      }
    };
    visitar(d.lineas);
  }
  if (citas === 0) comprobar(false, "Ningun dialogo cita versiculos");
}

// ---------- 5. Los mundos nuevos de los capitulos 5 a 8 ----------
seccion("5. Los mundos nuevos de los capitulos 5 a 8");
const { ambienteDeCapitulo, TEMAS_DISPONIBLES } = await import("../src/motor/ambientes.js");

// Los capitulos 5 a 8 deben usar las escenas nuevas, no las reusing de antes.
const escenasPorCapitulo = {};
for (const cap of CAPITULOS) escenasPorCapitulo[cap.id] = cap.escena;
comprobar(escenasPorCapitulo[5] === "campamento", "El capitulo 5 debe transcurrir en el campamento");
comprobar(escenasPorCapitulo[6] === "campamento", "El capitulo 6 debe transcurrir en el campamento");
comprobar(escenasPorCapitulo[7] === "campamento", "El capitulo 7 debe empezar en el campamento del valle, con Lehi");
comprobar(escenasPorCapitulo[8] === "vision", "El capitulo 8 debe transcurrir en el valle de la vision");

// Cada escena nueva debe existir en el mapa y tener sus zonas y personajes.
for (const clave of ["campamento", "desiertoSur", "casaIsmael", "vision"]) {
  comprobar(!!ESCENAS[clave], "La escena " + clave + " debe existir en el mapa");
  comprobar(Object.keys(ESCENAS[clave].zonas || {}).length >= 4, clave + ": debe tener al menos cuatro zonas");
  comprobar(Object.keys(ESCENAS[clave].npcs || {}).length >= 6, clave + ": debe tener al menos seis personajes");
}

// El huerto del campamento: los arboles de fruta no bloquean a los personajes.
const mundoCampamento = construirEscena("campamento", {});
comprobar(mundoCampamento.obstaculos.length > 30, "campamento: la escena tiene muy pocos obstaculos");
const mapaCampamento = alcanzables(mundoCampamento, ESCENAS.campamento.inicio);
comprobar(!mapaCampamento.error, "campamento: " + mapaCampamento.error);
if (!mapaCampamento.error) {
  for (const [id, z] of Object.entries(ESCENAS.campamento.zonas)) {
    comprobar(mapaCampamento.cerca(z.x, z.z, z.r), "campamento: la zona " + id + " no es alcanzable");
  }
}

// El valle de la vision debe tener el arbol de la vida y el vapor de tinieblas.
const mundoVision = construirEscena("vision", {});
comprobar(!!mundoVision.especiales.arbol, "vision: la escena debe contener el arbol de la vida");
comprobar(mundoVision.animados.length >= 2, "vision: la escena debe tener elementos animados");

// La Liahona del capitulo 7 debe recorrer el desert del sur, y el paso tiene
// que caer en esa escena: el capitulo empieza en el valle y pasa por la casa
// de Ismael antes de volver al desierto.
const cap7Desierto = CAPITULOS.find((c) => c.id === 7);
comprobar(J.escenaDePaso(cap7Desierto, 0) === "campamento", "El capitulo 7 debe empezar en el campamento del valle");
const pasoLiahonaDesierto = cap7Desierto.pasos.find((p) => p.liahona);
comprobar(!!pasoLiahonaDesierto, "El capitulo 7 debe tener un paso con la ruta de la Liahona");
if (pasoLiahonaDesierto) {
  const escenaLiahona = J.escenaDePaso(cap7Desierto, cap7Desierto.pasos.indexOf(pasoLiahonaDesierto));
  comprobar(escenaLiahona === "desiertoSur", "El paso de la Liahona del capitulo 7 debe transcurrir en el desierto del sur, no en " + escenaLiahona);
  const mundoDesiertoSur = construirEscena(escenaLiahona, {});
  const mapaDesiertoSur = alcanzables(mundoDesiertoSur, ESCENAS[escenaLiahona].inicio);
  comprobar(!mapaDesiertoSur.error, "desiertoSur: " + mapaDesiertoSur.error);
  if (!mapaDesiertoSur.error) {
    for (const [x, z] of pasoLiahonaDesierto.liahona) {
      comprobar(mapaDesiertoSur.cerca(x, z, 2), "desiertoSur: la ruta de la Liahona pasa por un punto no alcanzable");
    }
  }
}

// La musica: cada capitulo de la segunda mitad debe tener su propio tema.
const temasPorCapitulo = {};
for (const cap of CAPITULOS) {
  const amb = ambienteDeCapitulo(cap.id);
  temasPorCapitulo[cap.id] = amb.tema;
  comprobar(TEMAS_DISPONIBLES.includes(amb.tema), "El capitulo " + cap.id + " usa un tema inexistente: " + amb.tema);
  comprobar(!!amb.paisaje, "El capitulo " + cap.id + " necesita un paisaje");
}
comprobar(temasPorCapitulo[5] === "campamento", "El capitulo 5 debe usar el tema del campamento");
comprobar(temasPorCapitulo[6] === "anales", "El capitulo 6 debe usar el tema de los anales");
comprobar(temasPorCapitulo[7] === "liahona", "El capitulo 7 debe usar el tema de la Liahona");
comprobar(temasPorCapitulo[8] === "tinieblas", "El capitulo 8 debe usar el tema de las tinieblas");
// Los cuatro capitulos nuevos no deben compartir tema entre si.
const temasNuevos = [5, 6, 7, 8].map((id) => temasPorCapitulo[id]);
comprobar(new Set(temasNuevos).size === 4, "Los capitulos 5 a 8 deben tener cuatro temas distintos");
console.log("   temas por capitulo: " + Object.entries(temasPorCapitulo).map(([k, v]) => k + "=" + v).join(", "));

// Los efectos de sonido citados en el guion deben existir en el motor de audio.
const efectosUsados = new Set();
for (const d of Object.values(DIALOGOS)) {
  const visitar = (lista) => {
    for (const l of lista) {
      if (l.eleccion) { for (const op of l.eleccion) visitar(op.sigue || []); continue; }
      if (l.sonido) efectosUsados.add(l.sonido);
    }
  };
  visitar(d.lineas);
}
const { crearAudio } = await import("../src/motor/audio.js");
const motorAudio = crearAudio();
for (const efecto of efectosUsados) {
  comprobar(typeof motorAudio[efecto] === "function", "El efecto de sonido '" + efecto + "' no existe en el motor de audio");
}
console.log("   efectos de sonido en el guion: " + [...efectosUsados].sort().join(", "));

// Los capitulos 5 a 8 deben tener al menos cinco pasos cada uno.
for (const id of [5, 6, 7, 8]) {
  const cap = CAPITULOS.find((c) => c.id === id);
  comprobar(cap.pasos.length >= 5, "El capitulo " + id + " necesita al menos cinco pasos");
}

// ---------- 6. Los modelos 3D de los personajes ----------
seccion("6. Los modelos 3D de los personajes");
const { FICHAS: FICHAS_PERSONAJE } = await import("../src/datos/fichas.js");
const { archivoDe, tieneModelo } = await import("../src/motor/modelos3d.js");

// Cada personaje con modelo debe tener su archivo .glb en la carpeta modelos/.
import fs from "node:fs";
import path from "node:path";
const carpetaModelos = path.resolve("modelos");
let conModelo = 0;
for (const [id, f] of Object.entries(FICHAS_PERSONAJE)) {
  if (!f.modelo) continue;
  conModelo++;
  const archivo = archivoDe(id);
  comprobar(!!archivo, "La ficha " + id + " declara modelo pero no tiene archivo");
  const completa = path.join(carpetaModelos, archivo);
  comprobar(fs.existsSync(completa), "Falta el modelo " + completa);
  comprobar(tieneModelo(id), "El personaje " + id + " deberia tener modelo");
  // El archivo debe ser un GLB valido.
  const cab = fs.readFileSync(completa);
  comprobar(cab.length > 1000, "El modelo " + archivo + " parece vacio");
  comprobar(cab.toString("ascii", 0, 4) === "glTF", "El modelo " + archivo + " no es un GLB valido");
}
comprobar(conModelo >= 20, "Deberian tener modelo al menos 20 personajes, hay " + conModelo);
console.log("   personajes con modelo 3D: " + conModelo);

// Los personajes sin modelo siguen usando las figuras de primitivas.
for (const id of Object.keys(FICHAS_PERSONAJE)) {
  if (!FICHAS_PERSONAJE[id].modelo) {
    comprobar(!tieneModelo(id), "El personaje " + id + " no deberia tener modelo");
  }
}

// Los seis modelos principales del grupo familiar.
for (const id of ["nefi", "lehi", "saria", "laman", "lemuel", "sam"]) {
  comprobar(tieneModelo(id), "El personaje " + id + " deberia tener modelo 3D");
}

// El cargador de glTF debe estar vendorizado (el juego no usa CDN).
comprobar(fs.existsSync(path.resolve("vendor/addons/loaders/GLTFLoader.js")), "Falta vendor/addons/loaders/GLTFLoader.js");
comprobar(fs.existsSync(path.resolve("vendor/addons/utils/BufferGeometryUtils.js")), "Falta vendor/addons/utils/BufferGeometryUtils.js");
comprobar(fs.existsSync(path.resolve("vendor/addons/utils/SkeletonUtils.js")), "Falta vendor/addons/utils/SkeletonUtils.js");

// El cargador no debe depender de la red.
const gltf = fs.readFileSync(path.resolve("vendor/addons/loaders/GLTFLoader.js"), "utf8");
comprobar(!/from ['"]three['"]/.test(gltf), "El cargador deberia importar three desde vendor/, no desde el paquete");
comprobar(gltf.includes("../../three.module.js"), "El cargador deberia apuntar al three.js local");

// ---------- 7. El angel, los animales y la tentacion ----------
seccion("7. El ángel, los animales y la tentación");

// El ángel, Labán y Zoram tienen su propio modelo.
for (const id of ["angel", "angelArbol", "laban", "zoram"]) {
  comprobar(tieneModelo(id), "El personaje " + id + " debería tener modelo 3D");
  comprobar(!!FICHAS_PERSONAJE[id].modelo, "La ficha " + id + " debería declarar su modelo");
}

// Labán debe poder estar dormido (capítulo 4) y el ángel flotar.
const glbAngel = JSON.parse(fs.readFileSync(path.join(carpetaModelos, "angel.glb")).toString("latin1").slice(20, 20 + fs.readFileSync(path.join(carpetaModelos, "angel.glb")).readUInt32LE(12)));
comprobar(glbAngel.animations.some((a) => a.name === "flotar"), "El modelo del ángel debería tener la animación 'flotar'");
comprobar(glbAngel.animations.some((a) => a.name === "aparecer"), "El modelo del ángel debería tener la animación 'aparecer'");

const glbLaban = JSON.parse(fs.readFileSync(path.join(carpetaModelos, "laban.glb")).toString("latin1").slice(20, 20 + fs.readFileSync(path.join(carpetaModelos, "laban.glb")).readUInt32LE(12)));
comprobar(glbLaban.animations.some((a) => a.name === "dormido"), "El modelo de Labán debería tener la animación 'dormido'");

// Los animales: cada uno con su tipo de esqueleto y sus animaciones.
const { tipoDe, TIPO_HUMANOIDE, TIPO_CUADRUPEDO, TIPO_AVE } = await import("../src/motor/modelos3d.js");
comprobar(tipoDe("perro") === TIPO_CUADRUPEDO, "El perro debería ser un cuadrúpedo");
comprobar(tipoDe("vaca") === TIPO_CUADRUPEDO, "La vaca debería ser un cuadrúpedo");
comprobar(tipoDe("cuervo") === TIPO_AVE, "El cuervo debería ser un ave");
comprobar(tipoDe("paloma") === TIPO_AVE, "La paloma debería ser un ave");
comprobar(tipoDe("mercader") === TIPO_HUMANOIDE, "El mercader debería ser humanoide");

for (const [archivo, anims] of [["perro.glb", ["ladrar"]], ["vaca.glb", ["pastar"]], ["cuervo.glb", ["volar", "picotear"]], ["paloma.glb", ["volar", "picotear"]]]) {
  const buf = fs.readFileSync(path.join(carpetaModelos, archivo));
  const gl = JSON.parse(buf.toString("utf8", 20, 20 + buf.readUInt32LE(12)));
  const nombres = gl.animations.map((a) => a.name);
  for (const a of anims) {
    comprobar(nombres.includes(a), "El modelo " + archivo + " debería tener la animación '" + a + "'");
  }
}

// Los animales tienen que estar repartidos por los escenarios.
let conAnimales = 0;
for (const [escena, datos] of Object.entries(ESCENAS)) {
  for (const [id, p] of Object.entries(datos.npcs || {})) {
    const f = FICHAS_PERSONAJE[p.ficha || id];
    if (f && f.animal) conAnimales++;
  }
}
comprobar(conAnimales >= 15, "Deberían repartirse al menos 15 animales por los escenarios, hay " + conAnimales);
console.log("   animales repartidos por los escenarios: " + conAnimales);

// La tentación del mercader: un paso que desvía a Nefi de su propósito.
const cap1 = CAPITULOS.find((c) => c.id === 1);
const pasoMercader = cap1.pasos.find((p) => p.id === "mercader");
comprobar(!!pasoMercader, "El capítulo 1 debería tener un paso con el mercader");
if (pasoMercader) {
  comprobar(!!pasoMercader.objetivo, "El paso del mercader necesita un objetivo");
  const ev = (pasoMercader.eventos || []).find((e) => e.id === "mercader");
  comprobar(!!ev, "El paso del mercader debería tener un evento para hablar con él");
  const dlg = DIALOGOS[ev && ev.dialogo];
  comprobar(!!dlg, "El diálogo del mercader debería existir");
  if (dlg) {
    const eleccion = dlg.lineas.find((l) => l.eleccion);
    comprobar(!!eleccion, "El diálogo del mercader debería ofrecer una elección");
    if (eleccion) {
      comprobar(eleccion.eleccion.length >= 2, "La elección del mercader debería tener al menos dos opciones");
      // Cada opción debe poder dejar a Nefi con fe, obediencia o amor.
      const conEfecto = eleccion.eleccion.filter((o) => o.ef && (o.ef.fe || o.ef.amor || o.ef.obediencia));
      comprobar(conEfecto.length === eleccion.eleccion.length, "Todas las opciones del mercader deberían afectar a los atributos");
    }
  }
}

seccion("8. La decoracion de los escenarios");

// Cuenta las mallas de un grupo de objetos.
const contarMallas = (raiz) => {
  let n = 0;
  raiz.traverse((o) => { if (o.isMesh) n++; });
  return n;
};

// Agrupa los hijos de un grupo por la geometria que usa.
const gruposDe = (raiz) => {
  const salida = [];
  raiz.children.forEach((g) => {
    if (g.type !== "Group") return;
    const hijos = g.children.filter((c) => c.isMesh);
    if (!hijos.length) return;
    salida.push({
      hijos: hijos.map((c) => ({ geometria: c.geometry && c.geometry.type })),
    });
  });
  return salida;
};

// La ciudad de dia: un mercado con puestos, cestos, jarras, bancos,
// alfombras, camellos y vegetacion.
const ciudad = construirEscena("ciudad1", {});
const mallasCiudad = contarMallas(ciudad.grupo);
comprobar(mallasCiudad > 700, "La ciudad deberia tener bastante decoracion, tiene " + mallasCiudad);
const gruposCiudad = gruposDe(ciudad.grupo);
const conCilindros = gruposCiudad.filter((g) => g.hijos.filter((c) => c.geometria === "CylinderGeometry").length >= 3);
const conCajas = gruposCiudad.filter((g) => g.hijos.filter((c) => c.geometria === "BoxGeometry").length >= 3);
const conEsferas = gruposCiudad.filter((g) => g.hijos.filter((c) => c.geometria === "SphereGeometry").length >= 3);
comprobar(conCilindros.length >= 4, "La ciudad deberia tener los puestos del mercado, hay " + conCilindros.length);
comprobar(conCajas.length >= 6, "La ciudad deberia tener bancos y alfombras, hay " + conCajas.length);
comprobar(conEsferas.length >= 4, "La ciudad deberia tener camellos y jarras, hay " + conEsferas.length);

// De noche, la ciudad se queda sin mercado: en el capitulo 4 Nefi entra
// a hurtadillas en casa de Laban.
const ciudadNoche = construirEscena("ciudad4", { noche: true });
const mallasNoche = contarMallas(ciudadNoche.grupo);
comprobar(mallasNoche < mallasCiudad, "La ciudad de noche deberia tener menos decoracion que de dia");
comprobar(mallasNoche > 380, "La ciudad de noche deberia conservar la iluminacion, tiene " + mallasNoche);

// Los cuatro escenarios antiguos reciben enseres.
for (const clave of ["desierto", "valle", "liahona", "arbol"]) {
  const esc = construirEscena(clave, {});
  const m = contarMallas(esc.grupo);
  comprobar(m > 250, "El escenario " + clave + " deberia tener decoracion, tiene " + m + " mallas");
}

// Los tres mundos nuevos, mas densos.
for (const clave of ["campamento", "desiertoSur", "vision"]) {
  const esc = construirEscena(clave, {});
  const m = contarMallas(esc.grupo);
  comprobar(m > 380, "El escenario " + clave + " deberia tener decoracion, tiene " + m + " mallas");
}

// La casa de Ismael: muralla, casa, patio, pozo, enseres y camellos.
const casaIsmael = construirEscena("casaIsmael", {});
const mallasCasaIsmael = contarMallas(casaIsmael.grupo);
comprobar(mallasCasaIsmael > 250, "casaIsmael deberia tener decoracion, tiene " + mallasCasaIsmael + " mallas");

// La decoracion no debe invadir a los personajes.
for (const [clave, datos] of Object.entries(ESCENAS)) {
  const esc = construirEscena(clave, {});
  for (const [id, p] of Object.entries(datos.npcs || {})) {
    for (const o of esc.obstaculos) {
      if (o.tipo !== "circulo") continue;
      if (Math.hypot(p.x - o.x, p.z - o.z) < o.r + 0.4) {
        comprobar(false, "En " + clave + ", " + id + " esta dentro de un obstaculo");
      }
    }
  }
}

seccion("9. Las elecciones del dialogo");

// Con una eleccion en pantalla, la tecla de accion tiene que elegir una
// opcion: si no, el dialogo parece congelado y el jugador se queda
// pulsando la tecla sin que pase nada.

// El dialogo del capitulo 4 donde el Espiritu pide a Nefi que mate a Laban.
const cap4Prueba = CAPITULOS.find((c) => c.id === 4);
comprobar(!!cap4Prueba, "Deberia existir el capitulo 4");
const dialogoEspiritu = DIALOGOS["c4_espiritu"];
comprobar(!!dialogoEspiritu, "Deberia existir el dialogo del Espiritu");

if (dialogoEspiritu) {
  const lineaEleccion = dialogoEspiritu.lineas.find((l) => l.eleccion);
  comprobar(!!lineaEleccion, "El dialogo del Espiritu deberia ofrecer una eleccion");
  if (lineaEleccion) {
    comprobar(lineaEleccion.eleccion.length >= 2, "La eleccion deberia tener al menos dos opciones");
    // Cada opcion debe decir algo y tener su consecuencia.
    for (const op of lineaEleccion.eleccion) {
      comprobar(!!op.t, "Cada opcion deberia tener su texto");
      comprobar(!!op.sigue, "Cada opcion deberia continuar el dialogo");
      const tieneAtributo = op.ef && (op.ef.fe || op.ef.obediencia || op.ef.amor);
      comprobar(!!tieneAtributo, "Cada opcion deberia cambiar algun atributo");
    }
  }
}

// El fundido: la linea que lo enciende tiene que ser seguida de otra que lo
// apague, y si no el juego se queda a oscuras.
for (const [id, dlg] of Object.entries(DIALOGOS)) {
  const lineas = dlg.lineas || [];
  for (let i = 0; i < lineas.length; i++) {
    if (!lineas[i].fundido) continue;
    comprobar(i < lineas.length - 1, "El dialogo " + id + " apaga la pantalla en su ultima linea");
    if (i < lineas.length - 1) {
      comprobar(!lineas[i + 1].fundido, "El dialogo " + id + " tiene dos fundidos seguidos");
    }
  }
}

// La pantalla a oscuras no puede tapar el dialogo. Cuando el guion apaga la
// pantalla en mitad de un dialogo, la linea que espera al jugador tiene que
// seguir viendose y poder pulsarse: si el fundido la tapa, el jugador se queda
// con la pantalla negra y los clics se pierden en el fundido.
import { readFileSync } from "node:fs";
const css = readFileSync(new URL("../estilos.css", import.meta.url), "utf8");
const zIndiceDe = (selector) => {
  const bloque = css.match(new RegExp(selector + "\\s*\\{[^}]*\\}"));
  if (!bloque) return null;
  const m = bloque[0].match(/z-index:\s*(\d+)/);
  return m ? Number(m[1]) : null;
};
const zDialogo = zIndiceDe("#dialogo");
const zFundido = zIndiceDe("#fundido");
comprobar(zDialogo !== null, "El dialogo deberia declarar su z-index en estilos.css");
comprobar(zFundido !== null, "El fundido deberia declarar su z-index en estilos.css");
comprobar(
  zDialogo !== null && zFundido !== null && zDialogo > zFundido,
  "El dialogo debe quedar por encima del fundido (dialogo " + zDialogo + ", fundido " + zFundido + ")"
);

// La pantalla final se enciende con el fundido puesto: si el panel queda por
// debajo, el jugador ve la pantalla en negro y no puede pulsar nada.
const zFinal = zIndiceDe("#final");
comprobar(zFinal !== null, "La pantalla final deberia declarar su z-index en estilos.css");
comprobar(
  zFinal !== null && zFundido !== null && zFinal > zFundido,
  "La pantalla final debe quedar por encima del fundido (final " + zFinal + ", fundido " + zFundido + ")"
);

// ---------- 10. Las texturas de detalle de los personajes ----------
seccion("10. Las texturas de detalle de los personajes");

const T = await import("../src/motor/texturas.js");
const THREE = await import("../vendor/three.module.js");

// En las pruebas no hay lienzo de verdad: el modulo tiene que darse cuenta y
// dejar los personajes sin textura, sin romper.
let texturasPrueba = "rompio";
try {
  texturasPrueba = T.obtenerTexturas();
} catch (e) {
  texturasPrueba = "rompio";
}
comprobar(texturasPrueba === null || typeof texturasPrueba === "object", "obtenerTexturas no debe romper sin lienzo");

// La proyeccion de UVs deja una uv por vertice, con valores finitos.
const caja = new THREE.BoxGeometry(0.6, 1.2, 0.4);
comprobar(T.proyectarUV(caja, 0.3), "proyectarUV deberia funcionar en una caja");
comprobar(!!caja.attributes.uv, "La caja deberia quedar con UVs");
comprobar(caja.attributes.uv.count === caja.attributes.position.count, "Las UVs van una por vertice");
let finitas = true;
for (let i = 0; i < caja.attributes.uv.count * 2; i++) {
  if (!Number.isFinite(caja.attributes.uv.array[i])) finitas = false;
}
comprobar(finitas, "Las UVs deberian ser finitas");

// Un anillo completo de un cilindro: la costura de la textura cae en los 180
// grados. Si no se arregla, las UVs de los triangulos que la cruzan saltan de
// un extremo a otro y la textura se aplasta en esa franja.
const costura = new THREE.BufferGeometry();
const radio = 0.15;
const punto = (grados, y) => [Math.sin((grados * Math.PI) / 180) * radio, y, Math.cos((grados * Math.PI) / 180) * radio];
const columnas = [0, 45, 90, 135, 180, 225, 270, 315];
const posiciones = [];
for (const y of [0, 0.4]) for (const g of columnas) posiciones.push(...punto(g, y));
const indicesCostura = [];
for (let c = 0; c < columnas.length - 1; c++) {
  const a = c;
  const b = c + 1;
  const a2 = c + columnas.length;
  const b2 = b + columnas.length;
  indicesCostura.push(a, b, a2, b, b2, a2);
}
costura.setAttribute("position", new THREE.BufferAttribute(new Float32Array(posiciones), 3));
costura.setIndex(indicesCostura);
comprobar(T.proyectarUV(costura, 0.3), "proyectarUV deberia aceptar una geometria propia");
const uvCostura = costura.attributes.uv;
let saltoCostura = 0;
for (let t = 0; t + 2 < indicesCostura.length; t += 3) {
  const us = [0, 1, 2].map((k) => uvCostura.getX(costura.index.getX(t + k)));
  saltoCostura = Math.max(saltoCostura, Math.max(...us) - Math.min(...us));
}
comprobar(saltoCostura < 1, "Ningun triangulo deberia cruzar la costura de la textura (salto " + saltoCostura.toFixed(3) + ")");

// Cada pieza lleva la textura que le corresponde por su nombre y su color.
const ctxTela = { piel: "b98260", tunica: "e8dcc0", manto: "2f5f8f", tipo: "humanoide" };
comprobar(T.rolDePieza("torso", "e8dcc0", ctxTela) === "tela", "La tunica deberia llevar trama de tela");
comprobar(T.rolDePieza("brazo_izq", "2f5f8f", ctxTela) === "tela", "El manto deberia llevar trama de tela");
comprobar(T.rolDePieza("cabeza", "b98260", ctxTela) === "piel", "La cara deberia llevar piel");
comprobar(T.rolDePieza("pie_izq", "321104", ctxTela) === "cuero", "Las sandalias deberian llevar cuero");
comprobar(T.rolDePieza("cabeza", "060301", ctxTela) === "pelo", "El pelo deberia llevar su textura");
comprobar(T.rolDePieza("mano_der", "281105", ctxTela) === "madera", "El baculo deberia llevar veta de madera");
comprobar(T.rolDePieza("torso", "061b57", ctxTela) === "tela", "Las bandas del sacerdote deberian llevar tela");
comprobar(T.rolDePieza("cuerpo", "76370d", { tipo: "cuadrupedo" }) === "pelaje", "El perro deberia llevar pelaje sin direccion");
comprobar(T.rolDePieza("cabeza", "76370d", { tipo: "cuadrupedo" }) === "pelaje", "La cabeza del perro tambien");
comprobar(T.ESCALA.pelaje > 0, "El pelaje necesita su propia escala");
comprobar(!!T.ESCALA.tela && !!T.ESCALA.pelo && !!T.ESCALA.cuero && !!T.ESCALA.madera && !!T.ESCALA.neutro && !!T.ESCALA.piel, "Todos los roles tienen escala");
comprobar(T.rolDePieza("mandibula", "ceb17a", { tipo: "cuadrupedo" }) === "neutro", "La mandibula del perro sin trama");
comprobar(T.rolDePieza("ala_izq", "05060a", { tipo: "ave" }) === "pelo", "Las alas del cuervo deberian llevar plumas");
comprobar(T.rolDePieza("pata_izq", "060608", { tipo: "ave" }) === "neutro", "Las patas del cuervo sin trama");

// El nombre de la pieza: el cargador deja las piezas con varios materiales como
// un grupo con el nombre del nodo.
comprobar(T.nombrePieza({ name: "torso", parent: { name: "Nefi" } }) === "torso", "Una malla suelta se llama como su nodo");
comprobar(T.nombrePieza({ name: "malla_0", parent: { name: "cabeza" } }) === "cabeza", "Una pieza con varios materiales toma el nombre del grupo");

// texturizarModelo devuelve los materiales que se dibujan agrupados por color:
// de ahi salen la tunica y el manto que el motor repinta.
const raizPrueba = new THREE.Group();
const matTunicaPrueba = new THREE.MeshStandardMaterial({ color: 0xe8dcc0 });
const mallaPrueba = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.25, 1, 12), matTunicaPrueba);
mallaPrueba.name = "torso";
raizPrueba.add(mallaPrueba);
const porColorPrueba = T.texturizarModelo(raizPrueba, { tunica: "e8dcc0", manto: "2f5f8f", tipo: "humanoide" });
comprobar(!!porColorPrueba, "texturizarModelo deberia devolver los materiales por color");
comprobar(!!porColorPrueba && porColorPrueba.get("e8dcc0").includes(matTunicaPrueba), "La tunica deberia ser el material que se dibuja");

// ---------- 11. Los capitulos 9 a 18 ----------
seccion("11. Los capitulos 9 a 18: escenas, versiculos y Zoram");

// Cada capitulo nuevo existe, con su cita, su introduccion y al menos cinco pasos.
const escenasDeCapitulo = {
  9: "campamento",
  10: "campamento",
  11: "visionNefi",
  12: "visionNefi",
  13: "visionNefi",
  14: "visionNefi",
  15: "campamento",
  16: "campamento",
  17: "costa",
  18: "travesia"
};
for (const [id, escena] of Object.entries(escenasDeCapitulo)) {
  const cap = CAPITULOS.find((c) => c.id === Number(id));
  comprobar(!!cap, "Falta el capitulo " + id);
  if (!cap) continue;
  comprobar(cap.escena === escena, "El capitulo " + id + " debe transcurrir en " + escena + ", no en " + cap.escena);
  comprobar(cap.pasos.length >= 5, "El capitulo " + id + " necesita al menos cinco pasos");
  comprobar(!!cap.intro && cap.intro.length > 60, "El capitulo " + id + " necesita una introduccion");
  comprobar(cap.cita === "1 Nefi " + id, "El capitulo " + id + " debe citar 1 Nefi " + id);
}
comprobar(CAPITULOS.length === 18, "El juego debe tener los 18 capitulos de 1 Nefi, hay " + CAPITULOS.length);

// Ningun capitulo puede empezar dentro de la zona de su primer evento: si no,
// el dialogo se dispara antes de que el jugador haya visto la escena.
for (const cap of CAPITULOS) {
  const datos = ESCENAS[cap.escena];
  const ini = (datos && datos.inicio) || cap.inicio;
  for (const ev of cap.pasos[0].eventos || []) {
    if (ev.tipo !== "zona") continue;
    const z = (datos.zonas || {})[ev.id];
    if (!z) continue;
    const d = Math.hypot(ini.x - z.x, ini.z - z.z);
    comprobar(d > z.r + 0.4, "El capitulo " + cap.id + " empieza dentro de la zona " + ev.id + " de su primer paso");
  }
}
comprobar(TEXTO_FINAL.join(" ").includes("capítulos 1 a 18"), "El texto final debe hablar de los capitulos 1 a 18");
comprobar(!TEXTO_FINAL.join(" ").includes("capítulos 1 a 8"), "El texto final no puede quedarse en los capitulos 1 a 8");

// Los ambientes de cada paso tienen que existir.
const { AMBIENTES } = await import("../src/motor/mundo.js");
for (const cap of CAPITULOS) {
  for (const paso of cap.pasos) {
    const nombre = paso.ambiente || cap.ambiente;
    comprobar(!!AMBIENTES[nombre], "El capitulo " + cap.id + ", paso " + paso.id + ", usa un ambiente inexistente: " + nombre);
  }
}

// La escena cambia a mitad de capitulo: el capitulo 16 sale del valle hacia el
// desierto de la Liahona, y la ruta de la esfera tiene que poder seguirse.
const cap16 = CAPITULOS.find((c) => c.id === 16);
const pasoPartida = cap16 && cap16.pasos.find((p) => p.escena);
comprobar(!!pasoPartida && pasoPartida.escena === "desiertoLiahona", "El capitulo 16 debe pasar al desierto de la Liahona");
if (pasoPartida) {
  const mundoDesiertoLiahona = construirEscena("desiertoLiahona", {});
  const mapaDesiertoLiahona = alcanzables(mundoDesiertoLiahona, ESCENAS.desiertoLiahona.inicio);
  comprobar(!mapaDesiertoLiahona.error, "desiertoLiahona: " + mapaDesiertoLiahona.error);
  if (!mapaDesiertoLiahona.error) {
    for (const [x, z] of pasoPartida.liahona || []) {
      comprobar(mapaDesiertoLiahona.cerca(x, z, 2), "desiertoLiahona: la ruta de la Liahona pasa por un punto no alcanzable");
    }
  }
}

// Los versiculos de 1 Nefi 9 a 18: todos, ni uno menos.
const versiculosPorCapitulo = { 9: 6, 10: 22, 11: 36, 12: 23, 13: 42, 14: 30, 15: 36, 16: 39, 17: 55, 18: 25 };
for (const [cap, cuantos] of Object.entries(versiculosPorCapitulo)) {
  const hay = Object.keys(VERSICULOS[cap] || {}).length;
  comprobar(hay === cuantos, "1 Nefi " + cap + " deberia tener " + cuantos + " versiculos, hay " + hay);
}

// Zoram no puede aparecer antes de que se le presente junto a Laban (capitulo 4).
for (const cap of CAPITULOS.filter((c) => c.id < 4)) {
  for (let i = 0; i < cap.pasos.length; i++) {
    const clave = J.escenaDePaso(cap, i);
    comprobar(!(ESCENAS[clave].npcs || {}).zoram, "Zoram no debe aparecer en " + clave + " (capitulo " + cap.id + ")");
  }
}
comprobar(!!ESCENAS.ciudad4.npcs.zoram, "Zoram debe presentarse en la casa de Laban (capitulo 4)");
for (const clave of ["campamento", "vision", "desiertoLiahona", "costa", "travesia"]) {
  comprobar(!!ESCENAS[clave].npcs.zoram, "Zoram debe acompanhar a la familia en " + clave);
}

// Las escenas nuevas traen lo que el guion les pide.
const mundoVisionNefi = construirEscena("visionNefi", {});
for (const esp of ["arbol", "cielos", "edificio", "cruz"]) {
  comprobar(!!mundoVisionNefi.especiales[esp], "visionNefi: falta el especial " + esp);
}
for (const id of ["maria", "cordero", "juan"]) {
  comprobar(!!ESCENAS.visionNefi.npcs[id].oculto, "visionNefi: " + id + " debe empezar oculto");
}
const mundoCosta = construirEscena("costa", {});
const cascoCosta = mundoCosta.obstaculos.find((o) => o.minX !== undefined && o.maxZ - o.minZ > 20);
comprobar(!!cascoCosta, "costa: el barco en construccion debe ocupar sitio en la playa");
const mundoMar = construirEscena("travesia", {});
comprobar(!!mundoMar.especiales.tormenta, "travesia: falta la tormenta");
comprobar(!!mundoMar.especiales.tormenta && mundoMar.especiales.tormenta.visible === false, "travesia: la tormenta debe empezar oculta");
comprobar(alturaMar(0, 0) === 1.3, "En el barco se camina por la cubierta");
comprobar(alturaMar(30, 0) < 0, "Fuera del barco esta el mar");

// Todo lo que el guion muestra tiene que mostrarse y volver a ocultarse.
const mostrados = new Set();
const ocultados = new Set();
for (const cap of CAPITULOS) {
  for (const paso of cap.pasos) {
    for (const id of paso.mostrar || []) mostrados.add(id);
    for (const id of paso.ocultar || []) ocultados.add(id);
  }
}
for (const d of Object.values(DIALOGOS)) {
  const visitar = (lista) => {
    for (const l of lista) {
      for (const id of l.mostrar || []) mostrados.add(id);
      for (const id of l.ocultar || []) ocultados.add(id);
      if (l.eleccion) for (const op of l.eleccion) visitar(op.sigue || []);
    }
  };
  visitar(d.lineas);
}
for (const id of ["maria", "cordero", "juan", "cielos", "edificio", "cruz", "tormenta"]) {
  comprobar(mostrados.has(id), "Ningun paso ni dialogo muestra a " + id);
  comprobar(ocultados.has(id), "Ningun paso ni dialogo oculta a " + id);
}

// Los objetos que se ganan en esta parte de la historia.
for (const objeto of ["liahona", "arco", "barco"]) {
  comprobar(!!OBJETOS[objeto], "Falta el objeto " + objeto + " en el inventario");
}

// El texto del guion no puede llevar palabras pegadas ni letras de otro alfabeto.
const textoProhibido = /[\u0400-\u04ff\u0370-\u03ff\u4e00-\u9fff\u3040-\u30ff]/;
const palabraPegada = /[a-záéíóúüñ][A-ZÁÉÍÓÚÜÑ]/;
let textosVistos = 0;
for (const [id, d] of Object.entries(DIALOGOS)) {
  const visitar = (lista) => {
    for (const l of lista) {
      if (l.eleccion) {
        for (const op of l.eleccion) {
          if (op.t) revisarTexto(op.t, id);
          visitar(op.sigue || []);
        }
        continue;
      }
      if (l.t) revisarTexto(l.t, id);
      if (l.ef && l.ef.diario && l.ef.diario.texto) revisarTexto(l.ef.diario.texto, id);
    }
  };
  visitar(d.lineas);
}
function revisarTexto(texto, id) {
  textosVistos++;
  comprobar(!textoProhibido.test(texto), "El dialogo " + id + " tiene letras de otro alfabeto: " + texto.slice(0, 60));
  comprobar(!palabraPegada.test(texto), "El dialogo " + id + " tiene una palabra pegada: " + texto.slice(0, 60));
}
console.log("   textos revisados: " + textosVistos);

// ---------- 12. Ismael y su casa ----------
seccion("12. Ismael: un hombre mayor, y su casa a las afueras de Jerusalen");

// Ismael no puede ser un nino: tiene su propio modelo de hombre mayor.
comprobar(FICHAS_PERSONAJE.ismael.modelo === "ismael", "Ismael debe usar su propio modelo, no el de un nino");
comprobar(archivoDe("ismael") === "ismael.glb", "Ismael debe cargar modelos/ismael.glb");
comprobar(!!FICHAS_PERSONAJE.ismael.barba, "Ismael debe llevar barba");

const leerGlb = (nombre) => {
  const buf = fs.readFileSync(path.join(carpetaModelos, nombre));
  return JSON.parse(buf.toString("utf8", 20, 20 + buf.readUInt32LE(12)));
};
// El punto mas bajo de la pieza del pelo en la cabeza: si baja de la barbilla,
// el modelo lleva barba.
const minYPelo = (gl, material) => {
  const nodo = gl.nodes.find((n) => n.name === "cabeza");
  const prim = gl.meshes[nodo.mesh].primitives.find((pr) => gl.materials[pr.material].name === material);
  return prim ? gl.accessors[prim.attributes.POSITION].min[1] : null;
};

const glIsmael = leerGlb("ismael.glb");
comprobar(glIsmael.nodes[0].name === "Ismael", "El nodo raiz de ismael.glb deberia llamarse Ismael");
for (const a of ["idle", "caminar", "correr", "saltar", "saludar"]) {
  comprobar(glIsmael.animations.some((x) => x.name === a), "ismael.glb deberia tener la animacion '" + a + "'");
}
const coloresIsmael = glIsmael.materials.map((m) => m.name.replace("c_", ""));
comprobar(coloresIsmael.includes("dcd0b4"), "ismael.glb deberia llevar el color de tunica de Ismael");
comprobar(coloresIsmael.includes("7a5230"), "ismael.glb deberia llevar el color de manto de Ismael");
const barbaIsmael = minYPelo(glIsmael, "c_ece8e0");
comprobar(barbaIsmael !== null && barbaIsmael < -0.1, "El modelo de Ismael deberia tener barba larga (minY " + barbaIsmael + ")");
const peloNino = minYPelo(leerGlb("nino.glb"), "c_2e1c10");
comprobar(peloNino !== null && peloNino > 0, "El modelo de nino no deberia tener barba (minY " + peloNino + ")");
// Ismael no lleva el baculo de Lehi.
const manoIsmael = glIsmael.nodes.find((n) => n.name === "mano_der");
comprobar(glIsmael.meshes[manoIsmael.mesh].primitives.length === 1, "ismael.glb no deberia llevar el baculo de Lehi en la mano");

// El capitulo 7 pasa por la casa de Ismael antes de volver al desierto.
const cap7Ismael = CAPITULOS.find((c) => c.id === 7);
const escenasCap7 = cap7Ismael.pasos.map((p, i) => J.escenaDePaso(cap7Ismael, i));
comprobar(escenasCap7[0] === "campamento", "El capitulo 7 debe empezar en el valle, con Lehi");
comprobar(escenasCap7.includes("casaIsmael"), "El capitulo 7 debe pasar por la casa de Ismael");
comprobar(escenasCap7[escenasCap7.length - 1] === "campamento", "El capitulo 7 debe terminar en la tienda de Lehi");
const primeraCasa = escenasCap7.indexOf("casaIsmael");
const primerDesierto = escenasCap7.indexOf("desiertoSur");
comprobar(primeraCasa >= 0 && primerDesierto > primeraCasa, "Nefi no puede ver a Ismael en el desierto antes de ir a su casa");

// La escena de la casa existe y tiene lo que el guion le pide.
const datosCasa = ESCENAS.casaIsmael;
comprobar(!!datosCasa, "Debe existir la escena casaIsmael");
for (const id of ["ismael", "ismaelEsposa", "ismaelHijo", "ismaelHija1", "ismaelHija2"]) {
  comprobar(!!(datosCasa.npcs || {})[id], "casaIsmael: falta " + id);
}
comprobar(!!(datosCasa.zonas || {}).patio, "casaIsmael: falta la zona del patio");
const mundoCasa = construirEscena("casaIsmael", {});
comprobar(mundoCasa.obstaculos.length > 20, "casaIsmael: la escena tiene muy pocos obstaculos");
const mapaCasa = alcanzables(mundoCasa, datosCasa.inicio);
comprobar(!mapaCasa.error, "casaIsmael: " + mapaCasa.error);
if (!mapaCasa.error) {
  for (const [id, z] of Object.entries(datosCasa.zonas)) {
    comprobar(mapaCasa.cerca(z.x, z.z, z.r), "casaIsmael: la zona " + id + " no es alcanzable");
  }
}

// En el desierto del sur no estan Lehi ni Saria: se quedan en el valle.
comprobar(!ESCENAS.desiertoSur.npcs.lehi, "desiertoSur: Lehi no debe estar en el desierto del sur");
comprobar(!ESCENAS.desiertoSur.npcs.saria, "desiertoSur: Saria no debe estar en el desierto del sur");

// La familia de Ismael no puede verse en el valle antes de que Nefi la traiga.
const familiaIsmael = ["ismael", "ismaelEsposa", "ismaelHijo", "ismaelHija1", "ismaelHija2"];
for (const cap of CAPITULOS.filter((c) => c.id < 7)) {
  for (let i = 0; i < cap.pasos.length; i++) {
    const clave = J.escenaDePaso(cap, i);
    const p = (ESCENAS[clave].npcs || {}).ismael;
    comprobar(!p || p.oculto, "Ismael no debe verse en " + clave + " (capitulo " + cap.id + ")");
  }
}
const ultimoPaso7 = cap7Ismael.pasos[cap7Ismael.pasos.length - 1];
for (const id of familiaIsmael) {
  comprobar(!!ESCENAS.campamento.npcs[id] && !!ESCENAS.campamento.npcs[id].oculto, "campamento: " + id + " debe empezar oculto");
  comprobar((ultimoPaso7.mostrar || []).includes(id), "El ultimo paso del capitulo 7 debe mostrar a " + id);
  for (const idCap of [9, 10, 15, 16]) {
    const cap = CAPITULOS.find((c) => c.id === idCap);
    comprobar((cap.pasos[0].mostrar || []).includes(id), "El capitulo " + idCap + " debe mostrar a " + id + " en su primer paso");
  }
}

// ---------- 13. Las ligaduras de Nefi (1 Nefi 7:16-18) ----------
seccion("13. Las ligaduras de Nefi: lo atan, clama y es suelto");
const { POSTURAS, buscarNodo, crearPostura, crearCuerdas } = await import("../src/motor/atado.js");

// La postura de atado lleva las manos a la espalda, los pies juntos y la cabeza baja.
for (const nombre of ["brazo_izq", "brazo_der", "muslo_izq", "muslo_der", "torso", "cabeza"]) {
  comprobar(!!POSTURAS.atado[nombre], "POSTURAS.atado: falta " + nombre);
}
comprobar(POSTURAS.atado.gesto === "atado", "La postura de atado debe marcar el gesto 'atado'");
const abajo = new THREE.Vector3(0, -1, 0);
const dirBrazo = abajo.clone().applyQuaternion(POSTURAS.atado.brazo_izq);
comprobar(dirBrazo.z < -0.2 && dirBrazo.y < -0.5, "Los brazos atados deben quedar a la espalda y hacia abajo (z " + dirBrazo.z.toFixed(2) + ", y " + dirBrazo.y.toFixed(2) + ")");
const dirMuslo = abajo.clone().applyQuaternion(POSTURAS.atado.muslo_izq);
comprobar(Math.abs(dirMuslo.x) < 0.1 && dirMuslo.y < -0.95, "Los pies atados deben quedar juntos");
const dirAgarre = abajo.clone().applyQuaternion(POSTURAS.atar.brazo_izq);
comprobar(dirAgarre.z > 0.5, "Los hermanos deben extender los brazos hacia Nefi (z " + dirAgarre.z.toFixed(2) + ")");

// buscarNodo encuentra los nodos del esqueleto por su nombre.
const raizFalsa = new THREE.Group();
for (const nombre of Object.keys(POSTURAS.atado)) {
  if (nombre === "gesto") continue;
  const n = new THREE.Group();
  n.name = nombre;
  raizFalsa.add(n);
}
const nodoBrazo = buscarNodo(raizFalsa, "brazo_izq");
comprobar(nodoBrazo === raizFalsa.children[0], "buscarNodo deberia encontrar el brazo izquierdo");
comprobar(buscarNodo(raizFalsa, "mano_der") === null, "buscarNodo no debe inventar nodos");

// crearPostura lleva los nodos a la postura y, al soltar, los devuelve.
const personajeFalso = { userData: { modelo3d: true, raiz: raizFalsa, postura: null } };
const control = crearPostura(personajeFalso, POSTURAS.atado, { duracion: 0.5 });
comprobar(typeof personajeFalso.userData.postura === "function", "crearPostura debe instalar la postura en el personaje");
const poseInicial = nodoBrazo.quaternion.clone();
for (let i = 0; i < 40 && personajeFalso.userData.postura; i++) personajeFalso.userData.postura(0.05, i * 0.05);
comprobar(nodoBrazo.quaternion.angleTo(poseInicial) > 0.3, "La postura debe llevar el brazo a su sitio");
control.soltar();
for (let i = 0; i < 80 && personajeFalso.userData.postura; i++) personajeFalso.userData.postura(0.05, i * 0.05);
comprobar(personajeFalso.userData.postura === null, "Al soltar, la postura debe desaparecer");
comprobar(nodoBrazo.quaternion.angleTo(poseInicial) < 0.01, "Al soltar, el brazo vuelve a su pose inicial");

// Sin modelo 3D, la figura de primitivas cambia de gesto.
const figuraFalsa = { userData: { modelo3d: false, gesto: "quieto" } };
const controlFigura = crearPostura(figuraFalsa, POSTURAS.atado);
comprobar(figuraFalsa.userData.gesto === "atado", "La figura de primitivas debe adoptar el gesto de atado");
controlFigura.soltar();
comprobar(figuraFalsa.userData.gesto === "quieto", "Al soltar, la figura vuelve al gesto quieto");

// Las cuerdas: seis piezas que siguen a las muñecas y a los tobillos y caen al soltarse.
const cuerdas = crearCuerdas();
comprobar(cuerdas.grupo.children.length === 6, "Las cuerdas deben tener seis piezas");
comprobar(cuerdas.estado.modo === "oculto" && !cuerdas.grupo.visible, "Las cuerdas empiezan ocultas");
cuerdas.mostrar(true);
const origen = new THREE.Vector3(3, 0.4, -5);
const eje = new THREE.Vector3(0, 1, 0);
const puntos = {
  munecaIzq: { p: new THREE.Vector3(3.06, 1.3, -5.2), e: eje },
  munecaDer: { p: new THREE.Vector3(2.94, 1.3, -5.2), e: eje },
  tobilloIzq: { p: new THREE.Vector3(3.05, 0.45, -5), e: eje },
  tobilloDer: { p: new THREE.Vector3(2.95, 0.45, -5), e: eje }
};
cuerdas.actualizar(0.016, { origen, puntos });
comprobar(cuerdas.grupo.children.every((c) => c.visible), "Atado, todas las piezas de las cuerdas se ven");
comprobar(cuerdas.grupo.position.equals(origen), "Las cuerdas siguen al jugador");
cuerdas.soltar();
comprobar(cuerdas.estado.modo === "cayendo", "Al soltar, las cuerdas caen");
let minimo = Infinity;
let pasosCaida = 0;
while (cuerdas.estado.modo === "cayendo" && pasosCaida < 400) {
  cuerdas.actualizar(0.02, { origen, puntos });
  for (const pieza of cuerdas.grupo.children) minimo = Math.min(minimo, pieza.position.y);
  pasosCaida++;
}
comprobar(cuerdas.estado.modo === "suelo", "Las cuerdas deben quedar en el suelo");
comprobar(minimo >= 0.02, "Ninguna pieza de las cuerdas debe hundirse bajo el suelo (minimo " + minimo.toFixed(3) + ")");
comprobar(cuerdas.grupo.visible, "Las cuerdas siguen visibles en el suelo");
for (let i = 0; i < 400 && cuerdas.estado.modo !== "oculto"; i++) cuerdas.actualizar(0.02, { origen, puntos });
comprobar(cuerdas.estado.modo === "oculto" && !cuerdas.grupo.visible, "Las cuerdas acaban desapareciendo");
cuerdas.mostrar(true);
cuerdas.actualizar(0.016, { origen, puntos });
comprobar(cuerdas.grupo.children.every((c) => c.visible), "Las cuerdas deben poder volver a mostrarse");
cuerdas.ocultar();

// El guion del capitulo 7: lo atan, no puede caminar, clama y es suelto.
const cap7Atado = CAPITULOS.find((c) => c.id === 7);
const pasoAtado = cap7Atado.pasos.find((p) => p.id === "atado");
comprobar(!!pasoAtado, "El capitulo 7 debe tener el paso 'atado'");
comprobar(pasoAtado.atado === true, "El paso 'atado' debe empezar con Nefi atado");
comprobar(!pasoAtado.guia, "Atado, Nefi no puede caminar: el paso no debe tener guia");
comprobar((pasoAtado.eventos || []).some((e) => e.tipo === "clamar" && e.dialogo === "c7_atado"), "Atado, el unico evento debe ser clamar al Senor");
comprobar(!!ESCENAS.desiertoSur.npcs.laman && !!ESCENAS.desiertoSur.npcs.lemuel, "Laman y Lemuel deben estar en el desierto del sur");

const recorrer = (lineas, fn) => {
  for (const l of lineas || []) {
    fn(l);
    if (l.eleccion) for (const op of l.eleccion) recorrer(op.sigue, fn);
    recorrer(l.sigue, fn);
  }
};
const lineasDe = (clave) => {
  const vistas = [];
  recorrer(DIALOGOS[clave].lineas, (l) => vistas.push(l));
  return vistas;
};
const atan = lineasDe("c7_rebelion").filter((l) => l.atado === true);
comprobar(atan.length === 1, "c7_rebelion debe tener una linea que ate a Nefi");
comprobar((atan[0].por || ["laman", "lemuel"]).every((id) => !!ESCENAS.desiertoSur.npcs[id]), "Los que atan a Nefi deben existir en la escena");
// Las ligaduras no caen al clamar, sino al superar el reto que va después.
comprobar(!lineasDe("c7_atado").some((l) => l.atado === false), "c7_atado no debe soltar las ligaduras antes del reto");
comprobar(!lineasDe("c7_atado").some((l) => l.atado === true), "c7_atado no debe volver a atar a Nefi");
const sueltan = lineasDe("c7_atado_exito").filter((l) => l.atado === false);
comprobar(sueltan.length === 1, "c7_atado_exito debe soltar las ligaduras al superar el reto");
comprobar(sueltan.every((l) => l.sonido === "desatado"), "Las ligaduras deben sonar al caer");
comprobar(!!pasoAtado.reto && pasoAtado.reto.tipo === "liberarse", "El paso 'atado' debe tener el reto de liberarse");
const acercan = [];
for (const clave of Object.keys(DIALOGOS).filter((c) => c.startsWith("c7_"))) {
  recorrer(DIALOGOS[clave].lineas, (l) => {
    if (l.acercar) acercan.push([clave, l.acercar]);
  });
}
comprobar(acercan.length >= 2, "El capitulo 7 debe tener acercamientos (los que se lanzan sobre Nefi)");
for (const [clave, ids] of acercan) {
  // El diálogo puede ser un evento del paso o uno de los del reto.
  const usa = (p) => (p.eventos || []).some((e) => e.dialogo === clave) ||
    (!!p.reto && [p.reto.intro, p.reto.exito, p.reto.fallo].includes(clave));
  const indice = cap7Atado.pasos.findIndex(usa);
  const escena = indice >= 0 ? J.escenaDePaso(cap7Atado, indice) : null;
  for (const id of ids) {
    comprobar(!!(escena && (ESCENAS[escena].npcs || {})[id]), clave + ": " + id + " no esta en " + escena);
  }
}

// El motor conecta las ligaduras: bloquea el movimiento y hace correr a los que se lanzan.
const mainJs = fs.readFileSync(path.resolve("src/main.js"), "utf8");
comprobar(mainJs.includes("motor/atado.js"), "main.js debe importar el modulo de las ligaduras");
comprobar(mainJs.includes("!G.atado"), "main.js debe bloquear el movimiento mientras Nefi esta atado");
comprobar(mainJs.includes("e.tipo === \"clamar\""), "main.js debe ofrecer clamar al Senor mientras Nefi esta atado");
comprobar(mainJs.includes("velocidadRuta"), "main.js debe hacer correr a los que se lanzan sobre Nefi");
const personajesJs = fs.readFileSync(path.resolve("src/motor/personajes.js"), "utf8");
comprobar(personajesJs.includes("postura: null"), "personajes.js debe empezar sin postura manual");
comprobar(personajesJs.includes("if (u.postura)"), "personajes.js debe dejar mandar a la postura manual");

// ---------- 14. Los retos ----------
seccion("14. Los retos: no se pasa de nivel sin superarlos");
const { crearBatalla, TIPOS_RETO } = await import("../src/motor/reto.js");

const cap1Reto = CAPITULOS.find((c) => c.id === 1);
const pasoReto = cap1Reto.pasos.find((p) => p.reto);
comprobar(!!pasoReto, "El capitulo 1 debe tener un paso con reto");
comprobar(!!pasoReto && TIPOS_RETO.includes(pasoReto.reto.tipo), "El reto del capitulo 1 debe ser de un tipo conocido");

// El paso con reto no se completa hasta superarlo.
const estadoReto = J.crearEstado(1);
estadoReto.paso = cap1Reto.pasos.indexOf(pasoReto);
estadoReto.progreso = pasoReto.requeridos || 1;
comprobar(J.eventosCompletos(estadoReto), "Con los eventos hechos, el paso debe tener sus eventos completos");
comprobar(!J.pasoCompletado(estadoReto), "El paso con reto no debe completarse sin superarlo");
J.superarReto(estadoReto);
comprobar(J.pasoCompletado(estadoReto), "Tras superar el reto, el paso debe completarse");

// Un azar con semilla: las pruebas tienen que salir igual en cada ejecucion.
function azarFijo(semilla) {
  let s = semilla >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// Un jugador que no se mueve pierde; uno que va hacia la piedra mas cercana gana.
function botEscudo(b) {
  let mejor = null;
  let mejorDistancia = Infinity;
  for (const p of b.piedras) {
    const d = Math.hypot(p.x - b.objetivo.x, p.y - b.objetivo.y);
    if (d < mejorDistancia) {
      mejorDistancia = d;
      mejor = p;
    }
  }
  if (!mejor) return [0, 0];
  const dx = mejor.x - b.objetivo.x;
  const dy = mejor.y - b.objetivo.y;
  const d = Math.hypot(dx, dy) || 1;
  const mx = b.objetivo.x + (dx / d) * 48 - b.jugador.x;
  const my = b.objetivo.y + (dy / d) * 48 - b.jugador.y;
  const largo = Math.hypot(mx, my);
  return largo < 2 ? [0, 0] : [mx / largo, my / largo];
}

function jugarReto(datos, semilla, bot) {
  const b = crearBatalla(datos, azarFijo(semilla));
  // Los retos por tiempo acaban en su duración; el de las ligaduras, cuando se rompen todas.
  const tope = b.duracion ? b.duracion + 2 : 120;
  let t = 0;
  while (b.estado === "jugando" && t < tope) {
    const [mx, my] = bot ? bot(b) : [0, 0];
    b.actualizar(1 / 60, mx, my);
    t += 1 / 60;
  }
  return b;
}

for (const semilla of [1, 2, 3, 4, 5, 6, 7, 8]) {
  const quieto = jugarReto(pasoReto.reto, semilla, null);
  comprobar(quieto.estado === "perdido", "Semilla " + semilla + ": un jugador que no se mueve debe perder");
  const bot = jugarReto(pasoReto.reto, semilla, botEscudo);
  comprobar(bot.estado === "ganado", "Semilla " + semilla + ": el bot deberia ganar, quedo en " + bot.estado + " con vida " + bot.objetivo.vida);
}

// El corazon no puede tapar a Lehi poniendose encima.
const bTope = crearBatalla(pasoReto.reto, azarFijo(9));
for (let i = 0; i < 180; i++) bTope.actualizar(1 / 60, 1, 0);
const separacion = Math.hypot(bTope.jugador.x - bTope.objetivo.x, bTope.jugador.y - bTope.objetivo.y);
comprobar(separacion >= bTope.objetivo.r + bTope.jugador.r, "El corazon no debe poder quedar encima de Lehi");

// ---------- Los retos de esquivar: la huida y la tempestad ----------
const pasoHuirReto = CAPITULOS.find((c) => c.id === 3).pasos.find((p) => p.id === "huir");
const pasoTempestad = CAPITULOS.find((c) => c.id === 18).pasos.find((p) => p.id === "tempestad");
comprobar(!!pasoHuirReto.reto && pasoHuirReto.reto.tipo === "esquivar", "El paso de la huida debe tener un reto de esquivar");
comprobar(!!pasoHuirReto.reto && pasoHuirReto.reto.alInicio === true, "El reto de la huida debe ir al inicio del paso");
comprobar(!!pasoHuirReto.persecucion, "La carrera por la ciudad debe seguir en el paso de la huida");
comprobar(!!pasoTempestad.reto && pasoTempestad.reto.variante === "tempestad", "El paso de la tempestad debe tener un reto de esquivar la tempestad");

const DIRECCIONES = [
  [0, 0], [1, 0], [-1, 0], [0, 1], [0, -1],
  [0.7071, 0.7071], [-0.7071, 0.7071], [0.7071, -0.7071], [-0.7071, -0.7071]
];

// Un jugador que esquiva: prueba las nueve direcciones y se queda con la que
// lo deja más lejos de todas las piedras que vienen.
function botEsquivar(b) {
  const j = b.jugador;
  let mejor = DIRECCIONES[0];
  let mejorPuntos = -Infinity;
  for (const dir of DIRECCIONES) {
    let puntos = 400;
    for (const p of b.peligros) {
      // La menor distancia a la piedra en el próximo segundo y medio.
      let lejos = Infinity;
      for (let t = 0; t <= 1.5; t += 0.02) {
        const x = Math.min(b.ancho - j.r, Math.max(j.r, j.x + dir[0] * 185 * t));
        const y = Math.min(b.alto - j.r, Math.max(j.r, j.y + dir[1] * 185 * t));
        const d = Math.hypot(p.x + p.vx * t - x, p.y + p.vy * t - y) - p.r - j.r - 6;
        if (d < lejos) lejos = d;
      }
      if (lejos < 0) lejos *= 100;
      if (lejos < puntos) puntos = lejos;
    }
    // Sin choques a la vista: mejor quedarse cerca del centro.
    const x = Math.min(b.ancho - j.r, Math.max(j.r, j.x + dir[0] * 185 * 0.4));
    const y = Math.min(b.alto - j.r, Math.max(j.r, j.y + dir[1] * 185 * 0.4));
    puntos -= 0.02 * Math.hypot(x - b.ancho / 2, y - b.alto / 2);
    if (puntos > mejorPuntos) {
      mejorPuntos = puntos;
      mejor = dir;
    }
  }
  return mejor;
}

// Un jugador como una persona: solo reacciona a una piedra cuando lleva un
// instante a la vista, y se aparta de la trayectoria de la que llega antes.
function botHumano(b, espera = 0.4) {
  const j = b.jugador;
  let mejor = null;
  let tMin = Infinity;
  for (const p of b.peligros) {
    if (b.tiempo - p.t0 < espera) continue;
    const rx = p.x - j.x;
    const ry = p.y - j.y;
    const v2 = p.vx * p.vx + p.vy * p.vy;
    if (v2 < 1) continue;
    const t = Math.max(0, -(rx * p.vx + ry * p.vy) / v2);
    const d = Math.hypot(rx + p.vx * t, ry + p.vy * t);
    if (d < p.r + j.r + 16 && t < tMin) {
      tMin = t;
      mejor = p;
    }
  }
  if (!mejor) {
    const dx = b.ancho / 2 - j.x;
    const dy = b.alto / 2 - j.y;
    return Math.hypot(dx, dy) > 30 ? [Math.sign(dx), Math.sign(dy)] : [0, 0];
  }
  const v = Math.hypot(mejor.vx, mejor.vy);
  let mx = -mejor.vy / v;
  let my = mejor.vx / v;
  if ((j.x - mejor.x) * mx + (j.y - mejor.y) * my < 0) {
    mx = -mx;
    my = -my;
  }
  // Si la pared no le deja apartarse, lo hace por el otro lado.
  const dentro = (x, y) => x > j.r + 20 && x < b.ancho - j.r - 20 && y > j.r + 20 && y < b.alto - j.r - 20;
  if (!dentro(j.x + mx * 40, j.y + my * 40)) {
    mx = -mx;
    my = -my;
  }
  return [mx, my];
}

// En la tempestad: se coloca en el hueco de la ola que llega antes y se aparta de los rayos.
function botTempestad(b) {
  const j = b.jugador;
  let mx = 0;
  let my = 0;
  let ola = null;
  let tOla = Infinity;
  let rayo = null;
  let tRayo = Infinity;
  for (const p of b.peligros) {
    if (p.tipo === "ola") {
      const t = (j.x - p.x) / p.vx;
      if (t > -0.3 && t < tOla) { tOla = t; ola = p; }
    } else if (!p.golpeado && Math.abs(p.x - j.x) < p.ancho / 2 + j.r + 12 && p.t < tRayo) {
      tRayo = p.t;
      rayo = p;
    }
  }
  if (ola && Math.abs(ola.hueco - j.y) > 5) my = Math.sign(ola.hueco - j.y);
  if (rayo) mx = rayo.x > b.ancho / 2 ? -1 : 1;
  else if (Math.abs(j.x - b.ancho / 2) > 40) mx = Math.sign(b.ancho / 2 - j.x);
  return [mx, my];
}

for (const semilla of [1, 2, 3, 4, 5, 6, 7, 8]) {
  const quieto = jugarReto(pasoHuirReto.reto, semilla, null);
  comprobar(quieto.estado === "perdido", "Huida, semilla " + semilla + ": un jugador que no se mueve debe perder");
  const bot = jugarReto(pasoHuirReto.reto, semilla, botEsquivar);
  comprobar(bot.estado === "ganado", "Huida, semilla " + semilla + ": el bot deberia ganar, quedo en " + bot.estado + " con vida " + bot.vida);
  const persona = jugarReto(pasoHuirReto.reto, semilla, (b) => botHumano(b, 0.4));
  comprobar(persona.estado === "ganado", "Huida, semilla " + semilla + ": un jugador que reacciona como una persona deberia ganar, quedo en " + persona.estado + " con vida " + persona.vida);
  const quieto2 = jugarReto(pasoTempestad.reto, semilla, null);
  comprobar(quieto2.estado === "perdido", "Tempestad, semilla " + semilla + ": un jugador que no se mueve debe perder");
  const bot2 = jugarReto(pasoTempestad.reto, semilla, botTempestad);
  comprobar(bot2.estado === "ganado", "Tempestad, semilla " + semilla + ": el bot deberia ganar, quedo en " + bot2.estado + " con vida " + bot2.vida);
}

// ---------- El reto de las ligaduras ----------
// Solo vale tirar cuando la cuerda está roja, y en dirección contraria.
function botLiberarse(b) {
  const c = b.activa;
  if (c && c.estado === "tirando" && c.t >= c.ventana * 0.5) return [-c.dx, -c.dy];
  return [0, 0];
}

for (const semilla of [1, 2, 3, 4, 5, 6, 7, 8]) {
  const quieto = jugarReto(pasoAtado.reto, semilla, null);
  comprobar(quieto.estado === "perdido", "Ligaduras, semilla " + semilla + ": un jugador que no tira debe perder");
  const bot = jugarReto(pasoAtado.reto, semilla, botLiberarse);
  comprobar(bot.estado === "ganado", "Ligaduras, semilla " + semilla + ": el bot deberia ganar, quedo en " + bot.estado + " con " + bot.logrados + " de " + bot.necesarias);
  comprobar(bot.logrados === bot.necesarias, "Ligaduras, semilla " + semilla + ": todas las cuerdas deben quedar rotas");
}
const siempre = jugarReto(pasoAtado.reto, 1, (b) => {
  const c = b.activa;
  return c ? [-c.dx, -c.dy] : [0, 0];
});
comprobar(siempre.estado === "perdido", "Tirar antes de tiempo no debe contar: el que mantiene el tirón pierde");
const aFavor = jugarReto(pasoAtado.reto, 1, (b) => {
  const c = b.activa;
  return c && c.estado === "tirando" ? [c.dx, c.dy] : [0, 0];
});
comprobar(aFavor.estado === "perdido", "Tirar a favor de la cuerda debe hacer perder");

// El motor principal presenta el reto y no avanza sin superarlo.
const mainReto = fs.readFileSync(path.resolve("src/main.js"), "utf8");
comprobar(mainReto.includes("motor/retoUI.js"), "main.js debe importar la interfaz del reto");
comprobar(mainReto.includes("J.superarReto"), "main.js debe marcar el reto como superado");
comprobar(mainReto.includes("retoUI.activo()"), "main.js debe detener el mundo 3D mientras se juega un reto");
comprobar(mainReto.includes("retoPendiente"), "main.js debe saber qué reto queda pendiente en el paso");
comprobar(mainReto.includes("alInicio"), "main.js debe presentar los retos que van al inicio del paso");
const retoUiJs = fs.readFileSync(path.resolve("src/motor/retoUI.js"), "utf8");
comprobar(retoUiJs.includes("dibujarLiberarse") && retoUiJs.includes("dibujarEsquivar"), "La interfaz del reto debe dibujar los tres tipos");
const indexHtml = fs.readFileSync(path.resolve("index.html"), "utf8");
comprobar(indexHtml.includes('id="reto-vida-etiqueta"') && indexHtml.includes('id="reto-tiempo-etiqueta"'), "Las barras del reto deben poder cambiar de nombre");

console.log("\n" + comprobaciones + " comprobaciones, " + fallos + " fallos");
process.exit(fallos ? 1 : 0);
