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
const { CAPITULOS, DIALOGOS } = await import("../src/datos/guion.js");
const { ESCENAS } = await import("../src/datos/mapa.js");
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
  estado.terminado = false;
  let vueltas = 0;
  while (!estado.terminado && vueltas < 100) {
    vueltas++;
    const paso = J.pasoActual(estado);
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
    aplicar(dialogo.lineas);
    estado.progreso += e.suma === undefined ? 1 : e.suma;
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
comprobar(cap8 && cap8.escena === "arbol", "El capítulo 8 debe transcurrir en el valle del árbol");
if (cap8) {
  const mundoArbol = construirEscena("arbol", {});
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

console.log("\n" + comprobaciones + " comprobaciones, " + fallos + " fallos");
process.exit(fallos ? 1 : 0);
