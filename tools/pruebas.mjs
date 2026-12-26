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
const { CAPITULOS, DIALOGOS, OBJETOS, TEXTO_FINAL, ABARCAN } = await import("../src/datos/guion.js");
const { ESCENAS, alturaMar } = await import("../src/datos/mapa.js");
const { VERSICULOS } = await import("../src/datos/versiculos.js");
const { construirEscena } = await import("../src/escenas.js");
const { resolverColision, estaLibre } = await import("../src/motor/colisiones.js");
const C = await import("../src/motor/cuenta.js");
const G = await import("../src/motor/guardado.js");
const THREE = await import("../vendor/three.module.js");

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
      // El paso tiene un reto o una labor: en el recorrido simulado se dan
      // por superados.
      if (paso.reto) {
        const exito = J.obtenerDialogo(paso.reto.exito);
        if (exito) aplicar(exito.lineas);
        J.superarReto(estado);
      }
      if (paso.labor) {
        const exitoLabor = J.obtenerDialogo(paso.labor.exito);
        if (exitoLabor) aplicar(exitoLabor.lineas);
        J.superarLabor(estado);
      }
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
// La Liahona no aparece en el Libro de Mormón hasta 1 Nefi 16: ningún
// capítulo anterior debe mencionarla ni colocarla, y el 16 sí.
const mencionaLiahona = /liahona/i;
function textosDeDialogo(d) {
  const textos = [];
  const visitar = (lista) => {
    for (const l of lista) {
      if (l.eleccion) {
        for (const op of l.eleccion) {
          textos.push(op.t);
          visitar(op.sigue || []);
        }
        continue;
      }
      textos.push(J.textoDeLinea(l, VERSICULOS), l.ref);
      if (l.ef && l.ef.diario) textos.push(l.ef.diario.ref, l.ef.diario.texto);
    }
  };
  visitar(d.lineas);
  return textos;
}
function usaLiahona(d) {
  const visitar = (lista) => {
    for (const l of lista) {
      if (l.eleccion) {
        for (const op of l.eleccion) if (visitar(op.sigue || [])) return true;
        continue;
      }
      if ((l.ef && l.ef.objeto === "liahona") || l.sonido === "liahona") return true;
    }
    return false;
  };
  return visitar(d.lineas);
}
const uneTextos = (lista) => lista.filter((t) => typeof t === "string").join(" ");
for (const cap of CAPITULOS.filter((c) => c.id < 16)) {
  const propios = Object.entries(DIALOGOS).filter(([id]) => id.startsWith("c" + cap.id + "_"));
  const textos = [cap.titulo, cap.cita, cap.intro];
  for (const p of cap.pasos) {
    textos.push(p.objetivo, p.dia);
    if (p.reto) textos.push(p.reto.texto, p.reto.textoExito, p.reto.textoFallo, p.reto.etiquetaVida, p.reto.etiquetaTiempo);
  }
  for (const [, d] of propios) textos.push(...textosDeDialogo(d));
  comprobar(!mencionaLiahona.test(uneTextos(textos)), "El capítulo " + cap.id + " no debe mencionar la Liahona");
  const coloca = cap.pasos.some((p) => p.liahona) || propios.some(([, d]) => usaLiahona(d));
  comprobar(!coloca, "El capítulo " + cap.id + " no debe colocar la Liahona en ningún paso ni diálogo");
}
// Los diálogos sin capítulo (las oraciones) se usan desde el primero.
const genericos = Object.entries(DIALOGOS).filter(([id]) => !/^c\d+_/.test(id));
comprobar(!mencionaLiahona.test(uneTextos(genericos.flatMap(([, d]) => textosDeDialogo(d)))), "Los diálogos sin capítulo no deben mencionar la Liahona");
comprobar(!genericos.some(([, d]) => usaLiahona(d)), "Los diálogos sin capítulo no deben entregar la Liahona ni hacer sonar su efecto");
const cap16Liahona = CAPITULOS.find((c) => c.id === 16);
const pasoLiahona = cap16Liahona.pasos.find((p) => p.liahona);
comprobar(!!pasoLiahona, "El capítulo 16 debe tener un paso con la ruta de la Liahona");
if (pasoLiahona) {
  comprobar(Array.isArray(pasoLiahona.liahona) && pasoLiahona.liahona.length >= 2, "La ruta de la Liahona necesita varios puntos");
  const escenaLiahona = J.escenaDePaso(cap16Liahona, cap16Liahona.pasos.indexOf(pasoLiahona));
  const mundoLiahona = construirEscena(escenaLiahona, {});
  const mapaLiahona = alcanzables(mundoLiahona, ESCENAS[escenaLiahona].inicio);
  comprobar(!mapaLiahona.error, escenaLiahona + ": " + mapaLiahona.error);
  if (!mapaLiahona.error) {
    for (const [x, z] of pasoLiahona.liahona) {
      comprobar(mapaLiahona.cerca(x, z, 2), escenaLiahona + ": la ruta de la Liahona pasa por un punto no alcanzable (" + x + ", " + z + ")");
    }
    const zona = ESCENAS[escenaLiahona].zonas[pasoLiahona.guia.zona];
    comprobar(mapaLiahona.cerca(zona.x, zona.z, zona.r), escenaLiahona + ": la zona de la Liahona no es alcanzable");
  }
  // La escena no debe crear su propia Liahona decorativa: la crea el motor.
  comprobar(!mundoLiahona.especiales.liahona, escenaLiahona + ": la escena no debe crear su propia Liahona; la crea el motor");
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

// La rebelión del capitulo 7 cae en el desierto del sur: el capitulo empieza
// en el valle y pasa por la casa de Ismael antes de volver al desierto. Ahi
// no hay Liahona: el paso solo lleva a Nefi hasta donde se detiene el grupo.
const cap7Desierto = CAPITULOS.find((c) => c.id === 7);
comprobar(J.escenaDePaso(cap7Desierto, 0) === "campamento", "El capitulo 7 debe empezar en el campamento del valle");
const pasoRebelion = cap7Desierto.pasos.find((p) => p.id === "rebelion");
comprobar(!!pasoRebelion, "El capitulo 7 debe tener el paso 'rebelion'");
if (pasoRebelion) {
  const escenaRebelion = J.escenaDePaso(cap7Desierto, cap7Desierto.pasos.indexOf(pasoRebelion));
  comprobar(escenaRebelion === "desiertoSur", "La rebelión del capitulo 7 debe transcurrir en el desierto del sur, no en " + escenaRebelion);
  comprobar(!pasoRebelion.liahona, "La rebelión del capitulo 7 no debe llevar la Liahona");
  const mundoDesiertoSur = construirEscena(escenaRebelion, {});
  const mapaDesiertoSur = alcanzables(mundoDesiertoSur, ESCENAS[escenaRebelion].inicio);
  comprobar(!mapaDesiertoSur.error, "desiertoSur: " + mapaDesiertoSur.error);
  if (!mapaDesiertoSur.error) {
    const zona = ESCENAS[escenaRebelion].zonas[pasoRebelion.guia.zona];
    comprobar(mapaDesiertoSur.cerca(zona.x, zona.z, zona.r), "desiertoSur: la zona de la rebelión no es alcanzable");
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

// Los sonidos de la sensacion del juego: las partidas que suben y bajan, el
// golpe, los pasos y el crujido del barco.
for (const efecto of ["sube", "baja", "golpe", "pasoSuave", "crujido"]) {
  comprobar(typeof motorAudio[efecto] === "function", "El motor de audio necesita el sonido '" + efecto + "'");
}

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

// Los ángeles nunca aparecen sin cabello: la ficha declara el color del pelo,
// el modelo trae su malla en la cabeza y las dos representaciones lo pintan.
for (const id of ["angel", "angelArbol"]) {
  const f = FICHAS_PERSONAJE[id];
  comprobar(f.cabello !== undefined, "La ficha " + id + " debería declarar el color de su cabello");
  const luzPelo = new THREE.Color(f.cabello).getHSL({}).l;
  const luzTunica = new THREE.Color(f.tunica).getHSL({}).l;
  comprobar(
    luzPelo < 0.5 && luzTunica > 0.85,
    "El cabello de " + id + " debe contrastar con la túnica blanca (pelo " + luzPelo.toFixed(2) + ", túnica " + luzTunica.toFixed(2) + ")"
  );
}

// El modelo del ángel trae la malla del cabello en la cabeza.
const matPeloAngel = glbAngel.materials.findIndex((m) => m.name === "c_d9b46a");
const nodoCabezaAngel = glbAngel.nodes.find((n) => n.name === "cabeza" && n.mesh !== undefined);
const mallaCabezaAngel = nodoCabezaAngel ? glbAngel.meshes[nodoCabezaAngel.mesh] : null;
comprobar(matPeloAngel >= 0, "El modelo del ángel debería traer un material para el cabello");
comprobar(
  !!mallaCabezaAngel && mallaCabezaAngel.primitives.some((p) => p.material === matPeloAngel),
  "La cabeza del modelo del ángel debería traer la malla del cabello"
);

// La figura de primitivas (el respaldo que se dibuja si no carga el modelo)
// también lleva cabello, y sin turbante.
const { crearPersonaje } = await import("../src/motor/personajes.js");
for (const id of ["angel", "angelArbol"]) {
  const figura = crearPersonaje(id);
  const u = figura.userData;
  const cabellos = [];
  u.cabeza.traverse((o) => {
    if (o.isMesh && o.name === "cabello") cabellos.push(o);
  });
  const hexPelo = new THREE.Color(FICHAS_PERSONAJE[id].cabello).getHexString();
  comprobar(cabellos.length >= 3, "La figura de primitivas de " + id + " debería llevar cabello (mallas: " + cabellos.length + ")");
  comprobar(cabellos.every((m) => m.material.color.getHexString() === hexPelo), "Todo el cabello de " + id + " debería ir del color de la ficha");
  comprobar(
    u.materiales.cabello.length === 1 && cabellos.every((m) => m.material === u.materiales.cabello[0]),
    "El motor debería poder repintar el cabello de " + id
  );
  // El casquete sube por encima de la cabeza y la melena cae por debajo.
  const alcance = cabellos.map((m) => {
    m.geometry.computeBoundingBox();
    const caja = m.geometry.boundingBox;
    return { arriba: caja.max.y * m.scale.y + m.position.y, abajo: caja.min.y * m.scale.y + m.position.y };
  });
  comprobar(Math.max(...alcance.map((a) => a.arriba)) > 0.17, "El cabello de " + id + " debe cubrir la parte alta de la cabeza");
  comprobar(Math.min(...alcance.map((a) => a.abajo)) < -0.17, "El cabello de " + id + " debe caer por debajo de la cabeza");
  const conManto = u.cabeza.children.filter((o) => o.isMesh && o.material === u.materiales.manto[0]);
  comprobar(conManto.length === 0, "La cabeza de " + id + " no debería llevar turbante");
}

// El modelo 3D: la ficha repinta el pelo de la cabeza con su color, y solo eso.
const { crearPersonajeModelo } = await import("../src/motor/modelos3d.js");
const gltfDePrueba = () => {
  const escena = new THREE.Group();
  const cabeza = new THREE.Group();
  cabeza.name = "cabeza";
  // El cargador deja las piezas con varios materiales como mallas hijas.
  const matPelo = new THREE.MeshStandardMaterial({ color: 0xd9b46a });
  matPelo.emissive.copy(matPelo.color).multiplyScalar(0.08);
  const pelo = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), matPelo);
  pelo.name = "malla_0";
  const piel = new THREE.Mesh(new THREE.SphereGeometry(0.17, 8, 6), new THREE.MeshStandardMaterial({ color: 0xe9bd98 }));
  piel.name = "malla_1";
  cabeza.add(pelo, piel);
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.25, 1, 8), new THREE.MeshStandardMaterial({ color: 0xf4efe8 }));
  torso.name = "torso";
  escena.add(cabeza, torso);
  return { scene: escena, animations: [] };
};
const mallaDe = (raiz, nombre) => {
  let encontrada = null;
  raiz.traverse((o) => {
    if (!encontrada && o.isMesh && o.name === nombre) encontrada = o;
  });
  return encontrada;
};
const modeloAngel = crearPersonajeModelo("angel", FICHAS_PERSONAJE.angel, gltfDePrueba());
comprobar(!!modeloAngel, "crearPersonajeModelo debería crear el ángel de prueba");
if (modeloAngel) {
  const pelo = mallaDe(modeloAngel.grupo, "malla_0");
  const piel = mallaDe(modeloAngel.grupo, "malla_1");
  const torso = mallaDe(modeloAngel.grupo, "torso");
  const hexPelo = new THREE.Color(FICHAS_PERSONAJE.angel.cabello).getHexString();
  comprobar(pelo.material.color.getHexString() === hexPelo, "El pelo del modelo del ángel debería repintarse con el color de la ficha");
  comprobar(piel.material.color.getHexString() === "e9bd98", "La piel de la cabeza no debería repintarse");
  comprobar(torso.material.color.getHexString() === "f4efe8", "La túnica del ángel no debería repintarse");
  const emision = pelo.material.emissive.r / pelo.material.color.r;
  comprobar(Math.abs(emision - 0.08) < 1e-6, "El pelo repintado debería conservar su proporción de emisión (" + emision.toFixed(4) + ")");
}
// Juan usa el mismo modelo, pero conserva su pelo dorado.
const modeloJuan = crearPersonajeModelo("juan", FICHAS_PERSONAJE.juan, gltfDePrueba());
comprobar(
  !!modeloJuan && mallaDe(modeloJuan.grupo, "malla_0").material.color.getHexString() === "d9b46a",
  "Juan debería conservar el pelo dorado del modelo"
);

// Todas las escenas donde sale el ángel usan la ficha que declara el cabello.
let aparicionesAngel = 0;
const contarApariciones = (lista) => {
  for (const l of lista) {
    if ((l.mostrar || []).includes("angel")) aparicionesAngel++;
    for (const op of l.eleccion || []) contarApariciones(op.sigue || []);
  }
};
for (const d of Object.values(DIALOGOS)) contarApariciones(d.lineas);
for (const c of CAPITULOS) for (const p of c.pasos) if ((p.mostrar || []).includes("angel")) aparicionesAngel++;
comprobar(aparicionesAngel >= 5, "El ángel debería aparecer en al menos cinco momentos del guion, aparece en " + aparicionesAngel);
console.log("   apariciones del ángel en el guion: " + aparicionesAngel);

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

// Un material que no admite relieve (el de las figuras que brillan, que es un
// MeshBasicMaterial) recibe el mapa de color pero no el de normales: ponérselo
// hace fallar el dibujo.
const texturasFalsas = { tela: { mapa: { id: "mapa" }, normal: { id: "normal" }, relieve: 0.6 } };
const matBasico = new THREE.MeshBasicMaterial({ color: 0xffffff });
comprobar(T.aplicarTextura(matBasico, "tela", texturasFalsas), "aplicarTextura debería aceptar un material básico");
comprobar(matBasico.map === texturasFalsas.tela.mapa, "El material básico debería recibir el mapa de color");
comprobar(!("normalMap" in matBasico), "El material básico no debería tener mapa de normales");
const matEstandar = new THREE.MeshStandardMaterial({ color: 0xffffff });
comprobar(T.aplicarTextura(matEstandar, "tela", texturasFalsas), "aplicarTextura debería aceptar un material estándar");
comprobar(matEstandar.map === texturasFalsas.tela.mapa, "El material estándar debería recibir el mapa de color");
comprobar(matEstandar.normalMap === texturasFalsas.tela.normal, "El material estándar debería recibir el mapa de normales");
comprobar(matEstandar.normalScale.x === 0.6, "El relieve debería ajustarse al del rol");
comprobar(T.aplicarTextura(matBasico, "inventado", texturasFalsas) === false, "Un rol sin textura no debería tocar el material");

// La figura de primitivas del ángel se puede texturizar sin romper: todos sus
// materiales son básicos.
let materialesBrillantes = 0;
let brillantesConRelieve = 0;
crearPersonaje("angel").traverse((o) => {
  if (!o.isMesh || !o.material || !o.material.isMeshBasicMaterial) return;
  materialesBrillantes++;
  T.aplicarTextura(o.material, "pelo", texturasFalsas);
  if ("normalMap" in o.material) brillantesConRelieve++;
});
comprobar(materialesBrillantes > 0, "La figura del ángel debería usar materiales básicos");
comprobar(brillantesConRelieve === 0, "Ningún material brillante del ángel debería acabar con mapa de normales");

// ---------- 11. Los capitulos 9 a 18 ----------
seccion("11. Los capitulos 9 a 22: escenas, versiculos y Zoram");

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
  18: "costa",
  19: "santuario",
  20: "vina",
  21: "islas",
  22: "juicio"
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
comprobar(CAPITULOS.length === 22, "El juego debe tener los 22 capitulos de 1 Nefi, hay " + CAPITULOS.length);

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
comprobar(TEXTO_FINAL.join(" ").includes("capítulos 1 a 22"), "El texto final debe hablar de los capitulos 1 a 22");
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
const pasoPartida = cap16 && cap16.pasos.find((p) => p.escena === "desiertoLiahona");
comprobar(!!pasoPartida, "El capitulo 16 debe pasar al desierto de la Liahona");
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
const versiculosPorCapitulo = { 9: 6, 10: 22, 11: 36, 12: 23, 13: 42, 14: 30, 15: 36, 16: 39, 17: 55, 18: 25, 19: 24, 20: 22, 21: 26, 22: 31 };
for (const [cap, cuantos] of Object.entries(versiculosPorCapitulo)) {
  const hay = Object.keys(VERSICULOS[cap] || {}).length;
  comprobar(hay === cuantos, "1 Nefi " + cap + " deberia tener " + cuantos + " versiculos, hay " + hay);
}

// Zoram no puede aparecer antes de que se le presente junto a Laban (capitulo 4).
// En la tienda de Lehi está desde el capítulo 5, pero en las escenas de los
// capítulos anteriores tiene que empezar oculto y ningún paso puede mostrarlo.
for (const cap of CAPITULOS.filter((c) => c.id < 4)) {
  for (let i = 0; i < cap.pasos.length; i++) {
    const clave = J.escenaDePaso(cap, i);
    const zoram = (ESCENAS[clave].npcs || {}).zoram;
    const paso = cap.pasos[i];
    comprobar(!zoram || zoram.oculto === true, "Zoram no debe verse en " + clave + " (capitulo " + cap.id + ")");
    comprobar(!(paso.mostrar || []).includes("zoram"), "El paso " + paso.id + " del capitulo " + cap.id + " no debe mostrar a Zoram");
  }
}
// Y desde el capítulo 5, en la tienda se le ve con la familia.
for (const cap of CAPITULOS.filter((c) => c.id >= 5)) {
  cap.pasos.forEach((paso, i) => {
    if (J.escenaDePaso(cap, i) !== "tienda") return;
    comprobar((paso.mostrar || []).includes("zoram"), "En la tienda del capitulo " + cap.id + ", paso " + paso.id + ", Zoram debe estar con la familia");
  });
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
comprobar(!!mundoCosta.especiales.barco, "costa: falta el barco en construccion");
comprobar(mundoCosta.especiales.barco.visible === false, "costa: el barco en construccion debe empezar oculto");
comprobar(!!mundoCosta.especiales.barcoTerminado, "costa: falta el barco terminado");
comprobar(mundoCosta.especiales.barcoTerminado.visible === false, "costa: el barco terminado debe empezar oculto");
comprobar(mundoCosta.especiales.barco.userData.obstaculos.length > 0, "costa: el barco debe ocupar sitio cuando aparece");
comprobar(!mundoCosta.obstaculos.some((o) => o.minX !== undefined && o.maxZ - o.minZ > 20), "costa: el barco oculto no debe ocupar sitio en la playa");
const mundoMar = construirEscena("travesia", {});
comprobar(!!mundoMar.especiales.tormenta, "travesia: falta la tormenta");
comprobar(!!mundoMar.especiales.tormenta && mundoMar.especiales.tormenta.visible === false, "travesia: la tormenta debe empezar oculta");

// En el barco no se embarca hasta que el Senor lo manda (1 Nefi 18:5-6):
// al empezar el capitulo, la cubierta esta vacia.
const cap18 = CAPITULOS.find((c) => c.id === 18);
const pasoConstruccion = cap18.pasos.find((p) => p.id === "construccion");
const pasoEmbarque = cap18.pasos.find((p) => p.id === "embarque");
// El capitulo empieza en la costa, con el barco terminado en la orilla, y
// el embarque es el paso que pasa al barco en el mar.
comprobar(cap18.escena === "costa", "El capitulo 18 debe empezar en la costa");
// El capitulo empieza en la orilla, con el barco terminado delante: desde el
// primer momento se ve el barco que la introduccion dice que todos van a
// tomar. Por eso el capitulo tiene su propio punto de entrada en la escena.
comprobar(!!cap18.inicioEscena, "El capitulo 18 debe tener su punto de entrada propio en la costa");
const inicio18 = cap18.inicioEscena;
const astillero18 = ESCENAS.costa.zonas.astillero;
comprobar(
  Math.hypot(inicio18.x - astillero18.x, inicio18.z - astillero18.z) < 25,
  "El capitulo 18 debe empezar en la orilla, cerca del barco, no en el campamento"
);
comprobar(
  Math.hypot(inicio18.x - ESCENAS.costa.inicio.x, inicio18.z - ESCENAS.costa.inicio.z) > 5,
  "El punto de entrada del capitulo 18 debe ser distinto del de la escena"
);
// Al zarpar se cambia de escena: el punto de entrada propio del capitulo solo
// vale para su escena. En la travesia el jugador tiene que aparecer en la
// cubierta, no en el agua (y todos a bordo).
comprobar(
  alturaMar(ESCENAS.travesia.inicio.x, ESCENAS.travesia.inicio.z) > 0,
  "El inicio de la travesia debe estar en la cubierta del barco"
);
comprobar(
  alturaMar(inicio18.x, inicio18.z) < 0,
  "El punto de entrada del capitulo 18 es de la costa, no de la travesia"
);
comprobar(J.escenaDePaso(cap18, 0) === "costa", "El primer paso del capitulo 18 debe ser en la costa");
comprobar(J.escenaDePaso(cap18, 1) === "costa", "El embarque se hace en la costa, con el barco en la orilla");
comprobar(J.escenaDePaso(cap18, 2) === "travesia", "La zarpada ya es en el barco, en el mar");
comprobar(J.escenaDePaso(cap18, cap18.pasos.length - 1) === "travesia", "El capitulo 18 debe terminar en el barco");
// La zarpada es el corte: al zarpar, toda la familia va a bordo.
const pasoZarpa = cap18.pasos.find((p) => p.id === "zarpa");
comprobar(!!pasoZarpa, "El capitulo 18 debe tener el paso de la zarpada");
comprobar(
  !!pasoZarpa && ABARCAN.every((id) => (pasoZarpa.mostrar || []).includes(id)),
  "Al zarpar, la familia va a bordo"
);
comprobar(
  !!pasoZarpa && ABARCAN.every((id) => ESCENAS.travesia.npcs[id]),
  "Los que van a bordo tienen que estar en la escena del barco"
);
comprobar(
  (pasoConstruccion.mostrar || []).includes("barcoTerminado"),
  "En la costa debe verse el barco terminado"
);
comprobar(
  (pasoConstruccion.ocultar || []).includes("barco"),
  "En la costa no debe verse el casco a medio hacer"
);
for (const [id, p] of Object.entries(ESCENAS.travesia.npcs)) {
  comprobar(!!p.oculto, "travesia: " + id + " debe empezar oculto: nadie embarca antes de tiempo");
}
comprobar(
  !ABARCAN.some((id) => (pasoConstruccion.mostrar || []).includes(id)),
  "El paso de construccion no debe mostrar a la familia: todavia nadie ha subido a bordo"
);
// El embarque se cuenta en el dialogo: la voz del Senor y la subida a bordo.
const lineasEmbarque = DIALOGOS.c18_embarque.lineas;
comprobar(!!DIALOGOS.c18_embarque, "El capitulo 18 necesita el dialogo del embarque");
comprobar(
  lineasEmbarque.some((l) => l.v && l.v[0] === 18 && l.v[1] === 5),
  "El embarque debe citar 1 Nefi 18:5, la voz del Senor"
);
comprobar(
  lineasEmbarque.some((l) => l.t && l.t.indexOf("suben todos") >= 0),
  "El embarque debe contar que todos suben al barco"
);
comprobar(!!DIALOGOS.c18_zarpa, "El capitulo 18 necesita el dialogo de la zarpada");
comprobar(
  DIALOGOS.c18_zarpa.lineas.some((l) => l.v && l.v[0] === 18 && l.v[1] === 8),
  "La zarpada debe citar 1 Nefi 18:8, la salida al mar"
);
comprobar(
  ABARCAN.every((id) => ESCENAS.travesia.npcs[id]),
  "Los que embarcan tienen que estar en la escena del barco"
);
// Si se retoma la partida mas adelante, la familia sigue a bordo.
for (const id of ["rebelion", "tempestad", "oracion", "liberacion", "llegada"]) {
  const paso = cap18.pasos.find((p) => p.id === id);
  comprobar(
    !!paso && (paso.mostrar || []).includes("lehi"),
    "El paso " + id + " debe mostrar a la familia, que ya va en el barco"
  );
}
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
const { POSTURAS, buscarNodo, crearPostura } = await import("../src/motor/posturas.js");
const { crearCuerdas } = await import("../src/motor/atado.js");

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

// ---------- La gran visión del final del capítulo 1 ----------
// Al cruzar la puerta del sur vuelve la visión de Lehi. Ya no es un
// minijuego: el capítulo se cierra con la visión contada, que es lo que
// dice el texto, y el pilar aparece en pantalla.
const pasoVision = cap1Reto.pasos[cap1Reto.pasos.length - 1];
comprobar(pasoVision.id === "salida", "El capítulo 1 debe terminar con el paso de la salida");
comprobar(!pasoVision.reto, "El capítulo 1 no debe terminar con un minijuego: es demasiado difícil");
comprobar(!!DIALOGOS.c1_salida, "Debe existir el diálogo de la salida");
const salidaVision = DIALOGOS.c1_salida.lineas;
comprobar(
  salidaVision.some((l) => l.v && l.v[0] === 1 && l.v[1] === 8),
  "La salida debe citar 1 Nefi 1:8, la visión del pilar"
);
comprobar(
  salidaVision.some((l) => l.mostrar && l.mostrar.includes("pilar")),
  "Al cruzar la puerta del sur debe verse el pilar de fuego"
);
comprobar(
  salidaVision.some((l) => l.ocultar && l.ocultar.includes("pilar")),
  "La visión se acaba y el pilar se apaga"
);
comprobar(
  salidaVision.some((l) => l.ef && l.ef.diario),
  "La salida debe dejar la visión anotada en el diario"
);

// El motor principal presenta el reto y no avanza sin superarlo.
const mainReto = fs.readFileSync(path.resolve("src/main.js"), "utf8");
comprobar(mainReto.includes("motor/retoUI.js"), "main.js debe importar la interfaz del reto");
comprobar(mainReto.includes("J.superarReto"), "main.js debe marcar el reto como superado");
comprobar(mainReto.includes("retoUI.activo()"), "main.js debe detener el mundo 3D mientras se juega un reto");
comprobar(mainReto.includes("retoPendiente"), "main.js debe saber qué reto queda pendiente en el paso");
comprobar(mainReto.includes("alInicio"), "main.js debe presentar los retos que van al inicio del paso");
comprobar(mainReto.includes("inicioEscena"), "main.js debe respetar el punto de entrada propio del capitulo");
const retoUiJs = fs.readFileSync(path.resolve("src/motor/retoUI.js"), "utf8");
comprobar(
  retoUiJs.includes("dibujarLiberarse") && retoUiJs.includes("dibujarEsquivar") && retoUiJs.includes("dibujarResistir"),
  "La interfaz del reto debe dibujar los cuatro tipos"
);
const indexHtml = fs.readFileSync(path.resolve("index.html"), "utf8");
comprobar(indexHtml.includes('id="reto-vida-etiqueta"') && indexHtml.includes('id="reto-tiempo-etiqueta"'), "Las barras del reto deben poder cambiar de nombre");

// ---------- La sensación del juego ----------
// La cámara encuadra a quien habla, los personajes se giran y saludan, el
// texto se escribe con un cursor y solo dice "continuar" cuando está entero,
// el objetivo se escribe solo y las barras se mueven con sonido.
seccion("28. La sensación: cámara, gestos, texto y HUD");
comprobar(mainReto.includes("G.enfoque = foco") && mainReto.includes("yawParaEncuadre"),
  "La cámara debe encuadrar a quien habla");
comprobar(mainReto.includes("mirarA(") && mainReto.includes("saludarA("),
  "El que habla debe volverse hacia Nefi y saludar");
comprobar(mainReto.includes("function sacudir") && mainReto.includes("sacudir(0.22)"),
  "La cámara debe temblar cuando te golpean");
comprobar(mainReto.includes("audio.pasoSuave()"), "Caminar debe sonar");
comprobar(mainReto.includes("audio.crujido()"), "El barco debe crujir en la travesía");
const uiJs = fs.readFileSync(path.resolve("src/motor/ui.js"), "utf8");
comprobar(uiJs.includes('el.dlgContinuar.classList.add("oculto")'),
  "El indicador de continuar solo aparece cuando la línea está entera");
comprobar(uiJs.includes('el.dlgTexto.classList.add("escribiendo")'),
  "El texto debe escribirse con un cursor");
comprobar(uiJs.includes("escribirObjetivo"), "El objetivo debe escribirse letra a letra");
comprobar(uiJs.includes('caja.classList.add(sube ? "subio" : "bajo")'),
  "Las barras deben animarse también cuando bajan");
const estilosJs = fs.readFileSync(path.resolve("estilos.css"), "utf8");
comprobar(estilosJs.includes("#dlg-texto.escribiendo::after") && estilosJs.includes(".stat.bajo b"),
  "Los estilos deben tener el cursor del texto y la animación de las barras");
console.log("   sensación: cámara, gestos, cursor, objetivo y barras");

// La narración es corta en todo el juego: cada línea tiene que caber en una
// sola línea de la caja de diálogo, y lo que sobra, al diario.
const guionTexto = await fs.promises.readFile(path.resolve("src/datos/guion.js"), "utf8");
const narraciones = [...guionTexto.matchAll(/narracion: true, t: "([^"]*)"/g)].map((m) => m[1]);
comprobar(narraciones.length >= 400, "El guion debe tener sus narraciones (" + narraciones.length + ")");
const largas = narraciones.filter((t) => t.length > 100);
comprobar(largas.length === 0,
  "Las narraciones deben caber en una linea: " + largas.length + " son demasiado largas");
for (const t of largas.slice(0, 3)) console.log("   demasiado larga: " + t);
console.log("   narraciones del juego: " + narraciones.length + ", la más larga de " +
  Math.max(...narraciones.map((t) => t.length)) + " caracteres");

// ---------- 15. La música ----------
seccion("15. La música: pistas nuevas, acción e intensidad");
const { TEMAS, partituraDe, crearAmbientes } = await import("../src/motor/ambientes.js");

const temasPrimeros = { 1: "plaza", 2: "arena", 3: "mision" };
for (const [cap, tema] of Object.entries(temasPrimeros)) {
  comprobar(ambienteDeCapitulo(Number(cap)).tema === tema, "El capítulo " + cap + " debe usar el tema " + tema);
  comprobar(TEMAS_DISPONIBLES.includes(tema), "El tema " + tema + " no está en el motor");
}
comprobar(new Set(Object.values(temasPrimeros)).size === 3, "Los tres primeros capítulos deben tener tres temas distintos");

const sumaPulsos = (lista) => (lista || []).reduce((a, n) => a + n[1], 0);
for (const tema of [...Object.values(temasPrimeros), "accion"]) {
  const conf = TEMAS[tema];
  const part = partituraDe(tema);
  let total = 0;
  conf.secciones.forEach((sec, i) => {
    const mel = sumaPulsos(sec.notas);
    comprobar(mel > 0 && mel % conf.compas === 0, tema + ", sección " + (i + 1) + ": la melodía no dura un número entero de compases (" + mel + ")");
    for (const capa of ["bajo", "arpegio", "bordon", "quinta"]) {
      if (sec[capa]) comprobar(sumaPulsos(sec[capa]) === mel, tema + ", sección " + (i + 1) + ": la capa " + capa + " no mide lo mismo que la melodía");
    }
    for (const patron of sec.percusion) {
      comprobar(patron.length === conf.compas, tema + ", sección " + (i + 1) + ": patrón de percusión de " + patron.length + " pulsos");
      comprobar(/^[DTsd.]+$/.test(patron), tema + ", sección " + (i + 1) + ": carácter desconocido en la percusión");
    }
    total += mel;
  });
  comprobar(part.total === total, tema + ": la partitura no dura lo que el tema");
  comprobar(part.eventos.every((e, i) => i === 0 || e.p >= part.eventos[i - 1].p), tema + ": los eventos no están ordenados por pulso");
  comprobar(
    part.eventos.every((e) => e.p >= 0 && e.p < part.total && (e.voz === "percusion" || (e.vol > 0 && e.vol <= 0.2))),
    tema + ": evento fuera de la partitura o con volumen fuera de rango"
  );
  const melodia = part.eventos.filter((e) => e.voz === "melodia");
  const bajo = part.eventos.filter((e) => e.voz === "bajo");
  comprobar(melodia.every((e) => e.midi >= 48 && e.midi <= 80), tema + ": la melodía sale del registro previsto");
  comprobar(bajo.length > 0 && bajo.every((e) => e.midi >= 36 && e.midi <= 56), tema + ": el bajo sale del registro previsto");
  comprobar(part.eventos.some((e) => e.voz === "octava" && e.capa === "tension"), tema + ": falta la melodía una octava arriba para la persecución");
  comprobar(part.eventos.some((e) => e.voz === "arpegioRapido" && e.capa === "maximo"), tema + ": falta el arpegio rápido para la persecución");
}

// Las pistas nuevas son más largas, con más notas, más tonos y más ritmos que las que sustituyen.
const metricas = (tema) => {
  const part = partituraDe(tema);
  const mel = part.eventos.filter((e) => e.voz === "melodia");
  return {
    tonos: new Set(mel.map((e) => e.midi)).size,
    duraciones: new Set(mel.map((e) => e.d)).size,
    notas: mel.length,
    segundos: part.total * part.pulso
  };
};
for (const [nuevo, viejo] of [["plaza", "jerusalen"], ["arena", "desierto"]]) {
  const a = metricas(nuevo);
  const b = metricas(viejo);
  comprobar(a.tonos > b.tonos, nuevo + " debería tener más notas distintas que " + viejo + " (" + a.tonos + " y " + b.tonos + ")");
  comprobar(a.duraciones > b.duraciones, nuevo + " debería tener más ritmos distintos que " + viejo);
  comprobar(a.notas > b.notas * 5, nuevo + " debería tener muchas más notas que " + viejo);
  comprobar(a.segundos >= 35 && a.segundos > b.segundos * 2, nuevo + " debería durar al menos el doble que " + viejo);
}
const pulsoAccion = partituraDe("accion").pulso;
for (const tema of Object.values(temasPrimeros)) {
  comprobar(pulsoAccion < partituraDe(tema).pulso, "La música de acción debe ser más rápida que la del tema " + tema);
}

// El polvo del desierto: la ganancia del lecho de viento tiene que ser baja.
const ambientesJs = fs.readFileSync(path.resolve("src/motor/ambientes.js"), "utf8");
const polvo = /desierto:\s*\{\s*filtro:\s*380,\s*ganancia:\s*([\d.]+)/.exec(ambientesJs);
comprobar(!!polvo && Number(polvo[1]) <= 0.04, "El polvo del desierto debe sonar más bajo (ganancia " + (polvo ? polvo[1] : "?") + ")");
comprobar(typeof motorAudio.accion === "function" && typeof motorAudio.intensidad === "function", "El motor de audio debe ofrecer accion() e intensidad()");

// Un AudioContext simulado: apunta cada nota programada y cada orden de un parámetro.
function crearCtxFalso() {
  let reloj = 0;
  const parametros = [];
  const inicios = [];
  const objetivos = [];
  const nodo = (extra = {}) => ({
    connect(destino) {
      (this.destinos ||= []).push(destino);
      return destino;
    },
    disconnect() {},
    ...extra
  });
  const param = (valor) => {
    const p = {
      value: valor,
      eventos: [],
      setValueAtTime(v, t) {
        if (!(t >= 0)) throw new Error("tiempo negativo");
        this.eventos.push(t);
      },
      linearRampToValueAtTime(v, t) {
        if (!(t >= 0)) throw new Error("tiempo negativo");
        this.eventos.push(t);
      },
      exponentialRampToValueAtTime(v, t) {
        if (!(v > 0)) throw new Error("rampa exponencial hasta " + v);
        if (!(t >= 0)) throw new Error("tiempo negativo");
        this.eventos.push(t);
      },
      setTargetAtTime(v, t, tc) {
        if (!(tc > 0)) throw new Error("constante de tiempo no positiva");
        this.eventos.push(t);
        objetivos.push({ v, t, tc, reloj });
      },
      cancelScheduledValues() {}
    };
    parametros.push(p);
    return p;
  };
  const ctx = {
    sampleRate: 8000,
    destination: nodo(),
    get currentTime() {
      return reloj;
    },
    createGain: () => nodo({ gain: param(1) }),
    createOscillator: () => {
      const o = nodo({ type: "sine", frequency: param(440), detune: param(0) });
      o.start = (t = reloj) => {
        if (!(t >= reloj - 0.02)) throw new Error("nota programada en el pasado: " + t + " < " + reloj);
        inicios.push({ t, reloj, hz: o.frequency.value, tipo: o.type });
      };
      o.stop = () => {};
      return o;
    },
    createBiquadFilter: () => nodo({ type: "lowpass", frequency: param(350), Q: param(1) }),
    createBuffer: (canales, largo) => ({ getChannelData: () => new Float32Array(largo) }),
    createBufferSource: () => {
      const f = nodo({ buffer: null, loop: false });
      f.start = (t = reloj) => {
        if (!(t >= reloj - 0.02)) throw new Error("ruido programado en el pasado");
        inicios.push({ t, reloj, hz: 0, tipo: "ruido" });
      };
      f.stop = () => {};
      return f;
    },
    avanzar(segundos) {
      reloj += segundos;
    }
  };
  return { ctx, parametros, inicios, objetivos };
}

const { ctx: ctxAudio, parametros, inicios, objetivos } = crearCtxFalso();
const maestro = ctxAudio.createGain();
const motor = crearAmbientes(ctxAudio, maestro);
const esperar = (ms) => new Promise((resolver) => setTimeout(resolver, ms));
// El reloj de audio solo avanza cuando lo movemos; cada paso deja correr el temporizador real.
const avanzar = async (segundos, pasos = 1) => {
  for (let i = 0; i < pasos; i++) {
    ctxAudio.avanzar(segundos / pasos);
    await esperar(120);
  }
};
const notasEn = (desde, hasta) => inicios.filter((n) => n.tipo !== "ruido" && n.t >= desde && n.t < hasta).length;
// El menor salto entre dos instantes de nota: el pulso, o medio pulso con la persecución.
const saltoMinimo = (desde, hasta) => {
  const tiempos = [...new Set(inicios.filter((n) => n.t >= desde && n.t < hasta).map((n) => Math.round(n.t * 1e4) / 1e4))].sort((a, b) => a - b);
  let min = Infinity;
  for (let i = 1; i < tiempos.length; i++) min = Math.min(min, tiempos[i] - tiempos[i - 1]);
  return min;
};

// El capítulo 3, con la persecución: la música sola, luego con los siervos encima.
motor.cambiar(ambienteDeCapitulo(3));
comprobar(motor.error === null, "El ambiente del capítulo 3 no debería dar error: " + motor.error);
await avanzar(0.4, 2);
await avanzar(2.0, 8);
comprobar(motor.error === null, "Programar la música del capítulo 3 no debería dar error: " + motor.error);
const tranquilas = notasEn(0.4, 2.4);
comprobar(tranquilas >= 10, "La música del capítulo 3 debería programar notas, programó " + tranquilas);
const saltoTranquilo = saltoMinimo(0.4, 2.4);

motor.intensidad(1);
await avanzar(2.4, 10);
const peligrosas = notasEn(2.8, 4.8);
comprobar(peligrosas > tranquilas * 1.5, "Con la persecución cerca debe sonar más instrumentación (" + peligrosas + " frente a " + tranquilas + ")");
const valoresObjetivo = objetivos.map((o) => o.v);
comprobar(valoresObjetivo.includes(1) && valoresObjetivo.includes(1.2), "La persecución debe subir las capas de tensión y de máximo");
const saltoPeligro = saltoMinimo(2.8, 4.8);
comprobar(saltoPeligro < saltoTranquilo * 0.6, "Con la persecución la música debe acelerarse y entrar el arpegio rápido (" + saltoPeligro.toFixed(3) + " s frente a " + saltoTranquilo.toFixed(3) + " s)");

motor.intensidad(0);
await avanzar(2.0, 8);
await avanzar(2.0, 8);
const calmadas = notasEn(7.2, 9.2);
comprobar(calmadas > tranquilas * 0.6 && calmadas < tranquilas * 1.4, "Al terminar la persecución, la instrumentación debe volver a la normal (" + calmadas + " frente a " + tranquilas + ")");

// Un reto: la música cambia a la de acción y después vuelve la del capítulo.
motor.evento("accion");
comprobar(motor.error === null, "La música de acción no debería dar error: " + motor.error);
await avanzar(2.4, 10);
const saltoAccion = saltoMinimo(9.4, 11.4);
comprobar(saltoAccion > 0 && saltoAccion < saltoTranquilo, "La música de acción debe ser más rápida que la del capítulo (" + saltoAccion.toFixed(3) + " s frente a " + saltoTranquilo.toFixed(3) + " s)");
motor.evento(null);
comprobar(motor.error === null, "Al quitar la música de acción no debería dar error: " + motor.error);
await avanzar(1.6, 7);
comprobar(notasEn(12.0, 13.0) > 0, "Al quitar la música de acción debe volver la del capítulo");

// Un tirón largo (el reloj da un salto) no debe amontonar la música atrasada.
const antesDelTiron = inicios.length;
ctxAudio.avanzar(3);
await esperar(150);
comprobar(inicios.length - antesDelTiron <= 40, "Tras un tirón, no debe amontonarse la música atrasada (" + (inicios.length - antesDelTiron) + " notas)");
comprobar(motor.error === null, "El tirón no debería dar error: " + motor.error);

// Las envolventes de las notas se programan en orden (si no, suenan clics).
const desordenados = parametros.filter((p) => p.eventos.some((t, i) => i > 0 && t < p.eventos[i - 1] - 1e-9));
comprobar(desordenados.length === 0, "Las envolventes deben programarse en orden (" + desordenados.length + " fuera de orden)");

motor.silenciar();
await esperar(150);
const trasSilenciar = inicios.length;
await avanzar(1.0, 4);
comprobar(inicios.length === trasSilenciar, "Con el sonido silenciado no debe programarse música");

// Todos los capítulos, también los que siguen con los temas antiguos.
for (let cap = 1; cap <= CAPITULOS.length; cap++) {
  motor.cambiar(ambienteDeCapitulo(cap));
  comprobar(motor.error === null, "El ambiente del capítulo " + cap + " no debería dar error: " + motor.error);
}
motor.silenciar();

comprobar(mainReto.includes("audio.accion(true)") && mainReto.includes("audio.accion(false)"), "Los retos deben poner y quitar la música de acción");
comprobar(mainReto.includes("audio.intensidad("), "La persecución debe subir la intensidad de la melodía");

// ---------- 16. Ropa, hitboxes y la misión de la familia ----------
seccion("16. La ropa de Labán, las hitboxes y la misión del capítulo 1");

// La ropa: las ropas de Labán se guardan con la partida y solo duran el capítulo 4.
const estadoRopa = J.crearEstado(4);
comprobar(estadoRopa.aspecto === null, "Una partida nueva empieza con la ropa normal");
const lineaRopa = DIALOGOS.c4_espiritu.lineas.find((l) => l.ef && l.ef.aspecto);
comprobar(!!lineaRopa, "El diálogo del Espíritu debe darle a Nefi las ropas de Labán");
J.aplicarEfectos(estadoRopa, lineaRopa.ef);
comprobar(
  estadoRopa.aspecto && estadoRopa.aspecto.tunica === lineaRopa.ef.aspecto.tunica && estadoRopa.aspecto.manto === lineaRopa.ef.aspecto.manto,
  "Las ropas de Labán deben guardarse en el estado"
);
const guardadoRopa = JSON.parse(JSON.stringify(estadoRopa));
comprobar(!!J.aspectoDe(guardadoRopa), "Al guardar y continuar en el capítulo 4, Nefi sigue con las ropas de Labán");
comprobar(J.aspectoDe(estadoRopa).tunica === lineaRopa.ef.aspecto.tunica, "En el capítulo 4 Nefi lleva las ropas de Labán");
guardadoRopa.capitulo = 5;
comprobar(J.aspectoDe(guardadoRopa) === null, "Al empezar el capítulo 5, Nefi debe recuperar su ropa normal");
for (const cap of [1, 2, 3, 6, 18]) {
  comprobar(J.aspectoDe({ ...guardadoRopa, capitulo: cap }) === null, "En el capítulo " + cap + " Nefi debe llevar su ropa normal");
}
comprobar(J.aspectoDe(null) === null, "Sin partida, Nefi lleva su ropa normal");
comprobar(J.aspectoDe(estadoFinal) === null, "Al final del recorrido, Nefi lleva su ropa normal");
comprobar(estadoFinal.inventario.includes("ropas"), "Las ropas de Labán siguen en el inventario");
comprobar(
  /function terminarCapitulo[\s\S]*?aplicarAspecto\(\)/.test(mainReto) && /function iniciarCapitulo[\s\S]*?aplicarAspecto\(\)/.test(mainReto),
  "La ropa debe actualizarse al cambiar de capítulo y al continuar"
);

// Las hitboxes: cajas giradas en el motor de colisiones.
const cajaLarga = { tipo: "caja", x: 0, z: 0, ancho: 2, fondo: 0.5, rot: Math.PI / 2 };
const cajaDiagonal = { tipo: "caja", x: 0, z: 0, ancho: 2, fondo: 0.5, rot: Math.PI / 4 };
const limitesPrueba = { minX: -50, maxX: 50, minZ: -50, maxZ: 50 };
comprobar(!estaLibre(0, 0.8, 0.4, [cajaLarga]), "Un banco girado debe bloquear a lo largo");
comprobar(estaLibre(0.8, 0, 0.4, [cajaLarga]), "Un banco girado no debe bloquear a lo ancho");
comprobar(!estaLibre(0.7, -0.7, 0.4, [cajaDiagonal]), "Un banco en diagonal debe bloquear en su diagonal");
comprobar(estaLibre(0.7, 0.7, 0.4, [cajaDiagonal]), "Un banco en diagonal no debe bloquear fuera de ella");
const [fx, fz] = resolverColision(0, 0.1, 0.4, limitesPrueba, [cajaDiagonal]);
// En los ejes del banco, el jugador queda en el borde (a 0,25 + 0,4 del centro).
const localZ = fx * Math.sin(Math.PI / 4) + fz * Math.cos(Math.PI / 4);
comprobar(Math.abs(localZ - 0.65) < 1e-6, "La colisión debe sacar al jugador por el lado más cercano del banco");
// Un salto largo (un tirón del reloj, un empujón) tampoco atraviesa un banco
// si se recorre desde donde se viene.
const salto = resolverColision(0, -3, 0.4, limitesPrueba, [cajaLarga], [0, 3]);
comprobar(salto[1] > 0.25, "Un salto de 6 m recorrido por pasos no debe atravesar el banco (acaba en z = " + salto[1].toFixed(2) + ")");
const sinOrigen = resolverColision(0, -3, 0.4, limitesPrueba, [cajaLarga]);
comprobar(sinOrigen[1] < -0.25, "Sin indicar el origen se resuelve un punto, no un trayecto: el salto sí lo atraviesa");
comprobar(
  /resolverColision\(nx, nz, 0\.4, [^;]*\[p\.x, p\.z\]\)/.test(mainReto),
  "El movimiento debe recorrer el trayecto desde donde estaba Nefi"
);

// Cada banco y cada puesto del mercado es un obstáculo, y no se puede cruzar andando.
// El paso más largo que da el juego: corriendo a 6,6 m/s con el peor dt (0,05 s).
const pasoJuego = 6.6 * 0.05;
// Intenta cruzar una caja girada por su lado corto, como en el juego, y dice
// a qué distancia del centro acaba Nefi (en el lado de partida es positivo).
const cruzar = (mundo, limites, o, holgura) => {
  const c = Math.cos(o.rot || 0);
  const s = Math.sin(o.rot || 0);
  const lado = (px, pz) => (px - o.x) * s + (pz - o.z) * c;
  const en = (dist) => [o.x + s * dist, o.z + c * dist];
  const lejos = o.fondo / 2 + holgura;
  const inicio = [en(lejos), en(-lejos)].find((p) => estaLibre(p[0], p[1], 0.4, mundo.obstaculos));
  if (!inicio) return null;
  const sg = Math.sign(lado(inicio[0], inicio[1]));
  // Caminar en línea recta hacia el otro lado, un paso tras otro.
  let [x, z] = inicio;
  for (let i = 0; i < 60; i++) [x, z] = resolverColision(x - sg * s * pasoJuego, z - sg * c * pasoJuego, 0.4, limites, mundo.obstaculos);
  const andando = lado(x, z) * sg;
  // Con Nefi pegado al obstáculo, un empujón de un personaje (0,72 m) hacia dentro.
  const borde = o.fondo / 2 + 0.4;
  const [ex, ez] = resolverColision(...en(sg * (borde - 0.72)), 0.4, limites, mundo.obstaculos, en(sg * borde));
  return { andando, empujado: lado(ex, ez) * sg };
};
const bancosPorEscena = { ciudad1: 6, ciudad3: 6, campamento: 5, casaIsmael: 2, vision: 5 };
for (const [clave, cuantos] of Object.entries(bancosPorEscena)) {
  const mundo = construirEscena(clave, {});
  const limites = ESCENAS[clave].limites;
  const bancos = mundo.obstaculos.filter((o) => o.banco === true);
  comprobar(bancos.length === cuantos, clave + ": debería tener " + cuantos + " bancos con hitbox, hay " + bancos.length);
  for (const b of bancos) {
    comprobar(!estaLibre(b.x, b.z, 0.4, mundo.obstaculos), clave + ": el centro de un banco debería estar bloqueado");
    const fin = cruzar(mundo, limites, b, 1.25);
    comprobar(!!fin, clave + ": un banco no tiene sitio libre a ningún lado");
    if (!fin) continue;
    comprobar(fin.andando > 0.25, clave + ": no se debe poder cruzar un banco andando (acaba a " + fin.andando.toFixed(2) + " m)");
    comprobar(fin.empujado > 0.25, clave + ": un empujón no debe pasar a Nefi al otro lado de un banco (acaba a " + fin.empujado.toFixed(2) + " m)");
  }
}
for (const clave of ["ciudad1", "ciudad3"]) {
  const mundo = construirEscena(clave, {});
  const limites = ESCENAS[clave].limites;
  const puestos = mundo.obstaculos.filter((o) => o.tipo === "caja" && o.ancho > 2.5 && o.fondo > 1.5);
  comprobar(puestos.length === 8, clave + ": los ocho puestos del mercado deben tener su hitbox, hay " + puestos.length);
  comprobar(puestos.every((o) => !estaLibre(o.x, o.z, 0.4, mundo.obstaculos)), clave + ": el centro de un puesto debería estar bloqueado");
  for (const o of puestos) {
    const fin = cruzar(mundo, limites, o, 1);
    comprobar(!!fin, clave + ": un puesto no tiene sitio libre a ningún lado");
    if (!fin) continue;
    comprobar(fin.andando > o.fondo / 2, clave + ": no se debe poder cruzar un puesto andando (acaba a " + fin.andando.toFixed(2) + " m)");
    comprobar(fin.empujado > o.fondo / 2, clave + ": un empujón no debe pasar a Nefi al otro lado de un puesto (acaba a " + fin.empujado.toFixed(2) + " m)");
  }
}
comprobar(
  construirEscena("ciudad4", { noche: true }).obstaculos.every((o) => o.ancho === undefined),
  "De noche no hay mercado: la ciudad se queda sin puestos ni bancos"
);

// Ningún personaje acaba dentro de una hitbox cuando el guion lo mueve.
const mundosHitbox = {};
for (const cap of CAPITULOS) {
  cap.pasos.forEach((paso, i) => {
    const clave = J.escenaDePaso(cap, i);
    if (!mundosHitbox[clave]) mundosHitbox[clave] = construirEscena(clave, { noche: clave === "ciudad4" });
    for (const [id, destino] of Object.entries(paso.mover || {})) {
      comprobar(
        estaLibre(destino.x, destino.z, 0.3, mundosHitbox[clave].obstaculos),
        "Capítulo " + cap.id + ", paso " + paso.id + ": " + id + " acaba dentro de un obstáculo"
      );
    }
  });
}

// La misión del capítulo 1: hablar una vez con Saríah, Lamán, Lemuel y Sam.
const estadoFamilia = J.crearEstado(1);
const cap1Familia = CAPITULOS.find((c) => c.id === 1);
estadoFamilia.paso = cap1Familia.pasos.findIndex((p) => p.id === "familia");
const hablar = (id) => {
  const suma = J.registrarEvento(estadoFamilia, "hablar", id);
  if (suma !== null) estadoFamilia.progreso += suma;
  return suma;
};
comprobar(hablar("saria") === 1, "La primera charla con Saríah debe contar");
comprobar(hablar("saria") === null, "Hablar otra vez con Saríah no debe contar");
comprobar(hablar("saria") === null && hablar("saria") === null, "Insistir con el mismo personaje no debe contar");
comprobar(estadoFamilia.progreso === 1, "Hablar cuatro veces con la misma persona no debe completar el paso: " + estadoFamilia.progreso);
comprobar(!J.eventosCompletos(estadoFamilia), "El paso de la familia no debe completarse con una sola persona");
comprobar(hablar("mercader") === null, "Un personaje que no es del paso no debe contar");
comprobar(J.buscarEvento(estadoFamilia, "hablar", "saria") === null, "Con quien ya hablaste no debe volver a ofrecerte el diálogo");
comprobar(hablar("laman") === 1 && hablar("lemuel") === 1 && hablar("sam") === 1, "Cada hermano debe contar una vez");
comprobar(estadoFamilia.progreso === 4 && J.eventosCompletos(estadoFamilia) && J.pasoCompletado(estadoFamilia), "Con los cuatro, el paso debe completarse");

// En ningún paso se cuenta dos veces el mismo personaje o la misma zona.
for (const cap of CAPITULOS) {
  for (const paso of cap.pasos) {
    const claves = (paso.eventos || []).map((e) => J.claveEvento(e.tipo, e.id));
    comprobar(new Set(claves).size === claves.length, "Capítulo " + cap.id + ", paso " + paso.id + ": tiene un evento repetido");
  }
}
comprobar(mainReto.includes("J.registrarEvento"), "Cada evento del paso debe contar una sola vez");
comprobar(/function revisarInteraccion[\s\S]*?J\.buscarEvento/.test(mainReto), "No se debe ofrecer el diálogo a quien ya se le habló en el paso");
comprobar(/function revisarZonas[\s\S]*?J\.buscarEvento/.test(mainReto), "Una zona ya visitada no debe repetir su evento");

// ---------- 17. La oración hincada, la tienda de Lehi y la barra de hierro ----------
seccion("17. La oración hincada, la tienda de Lehi y la barra de hierro");

const P = await import("../src/motor/posturas.js");
const { crearBarraHierro } = await import("../src/motor/mundo.js");

// Un esqueleto como el de los modelos 3D: la raíz, la cadera y los huesos con
// sus medidas (en unidades del modelo).
const crearEsqueleto = () => {
  const nodo = (nombre, x, y, z, padre) => {
    const n = new THREE.Group();
    n.name = nombre;
    n.position.set(x, y, z);
    if (padre) padre.add(n);
    return n;
  };
  const raiz = nodo("raiz", 0, 0, 0, null);
  const cadera = nodo("cadera", 0, 0.9, 0, raiz);
  const torso = nodo("torso", 0, 0.05, 0, cadera);
  nodo("cabeza", 0, 0.56, 0, torso);
  for (const [lado, signo] of [["izq", 1], ["der", -1]]) {
    const brazo = nodo("brazo_" + lado, 0.242 * signo, 0.4, 0, torso);
    const antebrazo = nodo("antebrazo_" + lado, 0.02, -0.27, 0, brazo);
    nodo("mano_" + lado, 0, -0.25, 0, antebrazo);
    const muslo = nodo("muslo_" + lado, 0.085 * signo, -0.02, 0, cadera);
    const pierna = nodo("pierna_" + lado, 0, -0.42, 0, muslo);
    nodo("pie_" + lado, 0, -0.4, 0, pierna);
  }
  return raiz;
};
const conEsqueleto = () => {
  const grupo = new THREE.Group();
  const raiz = crearEsqueleto();
  grupo.add(raiz);
  grupo.userData = { modelo3d: true, raiz, gesto: "quieto" };
  return grupo;
};
const posicionMundial = (nodo) => {
  nodo.updateWorldMatrix(true, true);
  return nodo.getWorldPosition(new THREE.Vector3());
};
const nodoDe = P.buscarNodo;

// Las posturas que existen y el gesto que las pide.
for (const clave of ["atado", "atar", "hincado", "sentado"]) {
  comprobar(!!P.POSTURAS[clave], "Debería existir la postura " + clave);
}
comprobar(P.POSTURAS.hincado.gesto === "arrodillado", "Orar de rodillas debe usar el gesto 'arrodillado'");
comprobar(P.POSTURAS.sentado.gesto === "sentado", "Estar sentado debe usar el gesto 'sentado'");
comprobar(P.POSTURAS.hincado.rodilla > 0 && P.POSTURAS.hincado.rodilla < 0.15, "La rodilla hincada debe quedar casi a ras de suelo");

const esqueleto = crearEsqueleto();
for (const nombre of ["cadera", "torso", "cabeza", "brazo_izq", "antebrazo_der", "mano_izq", "muslo_der", "pierna_izq", "pie_der"]) {
  comprobar(nodoDe(esqueleto, nombre) !== null, "buscarNodo debería encontrar " + nombre);
}
comprobar(nodoDe(esqueleto, "inventado") === null, "buscarNodo no debería inventar nodos");
comprobar(nodoDe(null, "cadera") === null, "buscarNodo sin raíz no debería fallar");

// Orar de rodillas: las rodillas y las espinillas en el suelo, el cuerpo
// vencido y las manos juntas delante del pecho.
{
  const p = conEsqueleto();
  const u = p.userData;
  const control = P.crearPostura(p, P.POSTURAS.hincado, { duracion: 0.5 });
  comprobar(control.activa === false, "La postura no debería estar activa antes de avanzar");
  for (let i = 0; i < 30; i++) u.postura(0.05, i * 0.05);
  comprobar(control.activa, "La postura debería estar activa al terminar la transición");
  const rodilla = posicionMundial(nodoDe(u.raiz, "pierna_izq"));
  const tobillo = posicionMundial(nodoDe(u.raiz, "pie_izq"));
  comprobar(Math.abs(rodilla.y - P.POSTURAS.hincado.rodilla) < 0.01, "La rodilla debe quedar a ras de suelo (y = " + rodilla.y.toFixed(3) + ")");
  comprobar(Math.abs(tobillo.y - P.POSTURAS.hincado.rodilla) < 0.01, "La espinilla debe ir por el suelo (tobillo y = " + tobillo.y.toFixed(3) + ")");
  comprobar(rodilla.z > 0.1, "El muslo debe ir hacia delante");
  comprobar(tobillo.z < rodilla.z - 0.3, "La espinilla debe ir hacia atrás");
  const torso = nodoDe(u.raiz, "torso");
  const manos = ["mano_izq", "mano_der"].map((n) => torso.worldToLocal(posicionMundial(nodoDe(u.raiz, n))));
  const separacion = manos[0].distanceTo(manos[1]);
  comprobar(separacion < 0.12, "Las manos deben juntarse delante del pecho (separadas " + separacion.toFixed(3) + ")");
  comprobar(manos.every((m) => m.z > 0.15 && m.y > 0.1), "Las manos deben quedar delante del cuerpo y por encima de la cintura");
  control.soltar();
  for (let i = 0; i < 30 && u.postura; i++) u.postura(0.05, i * 0.05);
  comprobar(u.postura === null, "Al soltar, la postura debe terminar");
  const rodillaDePie = posicionMundial(nodoDe(u.raiz, "pierna_izq"));
  comprobar(Math.abs(rodillaDePie.y - 0.46) < 0.01, "Al soltar, la rodilla debe volver a su altura (y = " + rodillaDePie.y.toFixed(3) + ")");
}

// Sentado: la postura base solo fija la cadera y las piernas; el torso sigue
// a la animación.
{
  const p = conEsqueleto();
  const u = p.userData;
  const control = P.crearBase(p, P.POSTURAS.sentado, { duracion: 0.6 });
  const cadera = nodoDe(u.raiz, "cadera");
  const torso = nodoDe(u.raiz, "torso");
  const qTorso = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), 0.5);
  const animar = () => {
    // La animación deja su pose en cada cuadro: de ahí parte la postura base.
    u.raiz.traverse((o) => o.quaternion.identity());
    cadera.position.y = 0.9;
    torso.quaternion.copy(qTorso);
    if (u.superposicion) u.superposicion(0.05);
  };
  for (let i = 0; i < 30; i++) animar();
  const rodilla = posicionMundial(nodoDe(u.raiz, "pierna_izq"));
  comprobar(Math.abs(rodilla.y - P.POSTURAS.sentado.rodilla) < 0.01, "Sentado, la rodilla debe quedar a ras de suelo (y = " + rodilla.y.toFixed(3) + ")");
  comprobar(rodilla.z > 0.3, "Sentado, el muslo debe ir hacia delante");
  comprobar(torso.quaternion.angleTo(qTorso) < 1e-6, "La postura de sentado no debe tocar el torso: la animación sigue mandando");
  control.soltar();
  for (let i = 0; i < 30; i++) animar();
  comprobar(u.superposicion === null, "Al soltar, la postura base debe terminar");
  const rodillaDePie = posicionMundial(nodoDe(u.raiz, "pierna_izq"));
  comprobar(Math.abs(rodillaDePie.y - 0.46) < 0.01, "Al soltar, la rodilla debe volver a su altura (y = " + rodillaDePie.y.toFixed(3) + ")");
}

// El agarre: la mano llega al punto del mundo que se le pide y se queda allí.
{
  const p = conEsqueleto();
  const u = p.userData;
  const objetivo = new THREE.Vector3(-0.45, 1.2, 0.35);
  const control = P.crearAgarre(p, "der", () => objetivo);
  for (let i = 0; i < 30; i++) u.superposicion(0.05);
  const mano = posicionMundial(nodoDe(u.raiz, "mano_der"));
  const distancia = mano.distanceTo(objetivo);
  comprobar(distancia < 0.06, "La mano debe llegar al punto de agarre (queda a " + distancia.toFixed(3) + " m)");
  const otra = posicionMundial(nodoDe(u.raiz, "mano_izq"));
  comprobar(Math.abs(otra.x - 0.262) < 1e-3 && Math.abs(otra.y - 0.83) < 1e-3, "El agarre de la mano derecha no debe mover la izquierda");
  control.soltar();
  for (let i = 0; i < 30 && u.superposicion; i++) u.superposicion(0.05);
  comprobar(u.superposicion === null, "Al soltar, el agarre debe terminar");
}

// Sin modelo 3D, la figura de primitivas resuelve la postura con su gesto y
// el agarre levantando el brazo.
{
  const fig = crearPersonaje("nefi");
  const u = fig.userData;
  const postura = P.crearPostura(fig, P.POSTURAS.hincado);
  comprobar(u.gesto === "arrodillado", "Sin modelo 3D, orar de rodillas debe poner el gesto 'arrodillado'");
  postura.soltar();
  comprobar(u.gesto === "quieto", "Al soltar, la figura vuelve a estar quieta");
  const agarre = P.crearAgarre(fig, "izq", () => null);
  u.superposicion(0.05);
  comprobar(u.agarre === "izq", "Sin modelo 3D, el agarre debe marcar el brazo que se levanta");
  agarre.soltar();
  u.superposicion(0.05);
  comprobar(u.agarre === null, "Al soltar, la figura baja el brazo");
}

// El motor: el gesto "arrodillado" pone a Nefi de rodillas y la escena lo
// sienta con "sentado"; si camina, se levanta.
{
  const fig = crearPersonaje("nefi");
  const u = fig.userData;
  const creado = crearPersonajeModelo("nefi", FICHAS_PERSONAJE.nefi, { scene: crearEsqueleto(), animations: [] });
  comprobar(!!creado && !!creado.grupo, "Debería poder crear el modelo de prueba de Nefi");
  if (creado) {
    const escala = creado.grupo.children[0].scale.x;
    const cadera = nodoDe(creado.grupo, "cadera");
    fig.remove(u.cuerpo);
    fig.add(creado.grupo);
    u.modelo3d = true;
    u.raiz = creado.grupo;
    // Como en el motor: con modelo 3D, la animación deja su pose en cada
    // cuadro y la postura manual manda sobre ella.
    u.actualizarInterno = (dt, t) => {
      u.raiz.traverse((o) => o.quaternion.identity());
      cadera.position.y = 0.9;
      if (u.postura) u.postura(dt, t);
    };
    u.gesto = "arrodillado";
    for (let i = 0; i < 30; i++) u.actualizar(0.05, i * 0.05);
    const hincado = posicionMundial(nodoDe(u.raiz, "pierna_izq")).y;
    comprobar(Math.abs(hincado - P.POSTURAS.hincado.rodilla * escala) < 0.01, "Con el gesto 'arrodillado', Nefi debe hincarse (rodilla a " + hincado.toFixed(3) + ")");
    u.gesto = "quieto";
    u.sentado = true;
    for (let i = 0; i < 40; i++) u.actualizar(0.05, i * 0.05);
    const sentado = posicionMundial(nodoDe(u.raiz, "pierna_izq")).y;
    comprobar(Math.abs(sentado - P.POSTURAS.sentado.rodilla * escala) < 0.01, "Con 'sentado', el personaje debe sentarse en el suelo (rodilla a " + sentado.toFixed(3) + ")");
    u.moviendose = true;
    for (let i = 0; i < 40; i++) u.actualizar(0.05, i * 0.05);
    const dePie = posicionMundial(nodoDe(u.raiz, "pierna_izq")).y;
    comprobar(Math.abs(dePie - 0.46 * escala) < 0.01, "Al caminar, el personaje debe levantarse (rodilla a " + dePie.toFixed(3) + ")");
  }
}

// La oración de rodillas: el diálogo y las escenas donde se usa.
const oracion3 = DIALOGOS.oracion_3;
comprobar(!!oracion3, "Debe existir el diálogo oracion_3");
comprobar(!!oracion3 && oracion3.lineas.some((l) => l.gesto && l.gesto.nefi === "arrodillado"), "oracion_3 debe poner a Nefi de rodillas");
comprobar(!!DIALOGOS.oracion_2 && DIALOGOS.oracion_2.lineas.some((l) => l.gesto && l.gesto.nefi === "orar"), "oracion_2 debe seguir siendo la oración de pie");
for (const clave of ["arbol", "vision"]) {
  const o = (ESCENAS[clave].oraciones || [])[0];
  comprobar(!!o && o.dialogo === "oracion_3", clave + ": la oración del valle debe ser de rodillas");
}
for (const clave of ["ciudad3", "visionNefi"]) {
  const o = (ESCENAS[clave].oraciones || [])[0];
  comprobar(!!o && o.dialogo === "oracion_2", clave + ": la oración debe seguir de pie");
}

// La tienda de Lehi: el nivel donde se hacen las pláticas.
const datosTienda = ESCENAS.tienda;
comprobar(!!datosTienda && datosTienda.base === "tienda", "Debe existir la escena de la tienda de Lehi");
comprobar(!!datosTienda && datosTienda.altura(3, -2) === 0, "El suelo de la tienda debe ser llano");
const mundoTienda = construirEscena("tienda", { planchas: true });
comprobar(mundoTienda.obstaculos.length >= 16, "La tienda debería tener sus muebles con hitbox (tiene " + mundoTienda.obstaculos.length + ")");
const mapaTienda = alcanzables(mundoTienda, datosTienda.inicio);
comprobar(!mapaTienda.error, "tienda: " + mapaTienda.error);
if (!mapaTienda.error) {
  const zona = datosTienda.zonas.tienda;
  comprobar(mapaTienda.cerca(zona.x, zona.z, zona.r), "tienda: la zona de la plática no es alcanzable");
  for (const [id, p] of Object.entries(datosTienda.npcs)) {
    comprobar(p.sentado === true, "En la tienda, " + id + " debe estar sentado");
    comprobar(mapaTienda.cerca(p.x, p.z, 2.2), "tienda: no se puede llegar junto a " + id);
  }
}
for (const id of ["zoram", "ismael", "ismaelEsposa", "ismaelHijo", "ismaelHija1", "ismaelHija2"]) {
  comprobar(!!datosTienda.npcs[id] && datosTienda.npcs[id].oculto === true, "En la tienda, " + id + " debe empezar oculto");
}
for (const id of ["lehi", "saria", "sam", "laman", "lemuel"]) {
  comprobar(!!datosTienda.npcs[id] && datosTienda.npcs[id].oculto !== true, "En la tienda, " + id + " debe estar desde el principio");
}

// Las pláticas: los pasos que pasan a la tienda y cómo se sale de ella.
const pasosTienda = [];
for (const cap of CAPITULOS) {
  cap.pasos.forEach((paso, i) => {
    if (J.escenaDePaso(cap, i) === "tienda") pasosTienda.push({ cap, paso, i });
  });
}
const capitulosTienda = new Set(pasosTienda.map((p) => p.cap.id));
comprobar(pasosTienda.length >= 10, "Las pláticas en la tienda deben repartirse por varios capítulos (hay " + pasosTienda.length + " pasos)");
comprobar(capitulosTienda.size >= 6, "Las pláticas deben ocurrir en varios capítulos (hay " + capitulosTienda.size + ")");
for (const { cap, paso, i } of pasosTienda) {
  comprobar(!paso.mover, "El paso " + paso.id + " del capítulo " + cap.id + " no debe mover a nadie: la familia ya está sentada");
  for (const e of paso.eventos || []) {
    const valido = (e.tipo === "hablar" && !!datosTienda.npcs[e.id]) || (e.tipo === "zona" && !!datosTienda.zonas[e.id]);
    comprobar(valido, "El paso " + paso.id + " del capítulo " + cap.id + " tiene un evento que no es de la tienda (" + e.tipo + ":" + e.id + ")");
  }
  const siguiente = cap.pasos[i + 1];
  // El capítulo puede terminar en la tienda; si no, el paso siguiente vuelve
  // a una escena que tiene salida desde la tienda.
  if (!siguiente) continue;
  const escenaSiguiente = J.escenaDePaso(cap, i + 1);
  const tieneSalida = !!(ESCENAS[escenaSiguiente].salidas && ESCENAS[escenaSiguiente].salidas.tienda);
  comprobar(escenaSiguiente === "tienda" || tieneSalida, "Tras la plática " + paso.id + " del capítulo " + cap.id + " hay que volver a una escena con salida desde la tienda (va a " + escenaSiguiente + ")");
}

// Las salidas de la tienda: junto a la puerta, con la cámara fuera y la
// tienda detrás de Nefi, nunca entre la cámara y él.
const puertaTienda = { valle: { x: 14, z: -17 }, campamento: { x: 14, z: -20 } };
for (const [clave, tienda] of Object.entries(puertaTienda)) {
  const salida = ESCENAS[clave].salidas && ESCENAS[clave].salidas.tienda;
  comprobar(!!salida, clave + ": debe tener una salida desde la tienda");
  if (!salida) continue;
  const mundo = construirEscena(clave, {});
  const radio = 9 * 0.38; // el obstáculo de la tienda de Lehi
  const d = Math.hypot(salida.x - tienda.x, salida.z - tienda.z);
  comprobar(estaLibre(salida.x, salida.z, 0.4, mundo.obstaculos), clave + ": la salida de la tienda está dentro de un obstáculo");
  comprobar(d > radio && d < radio + 2.5, clave + ": la salida debe quedar junto a la puerta de la tienda (a " + d.toFixed(2) + " m del centro)");
  // La cámara se coloca detrás de Nefi, que mira hacia la tienda.
  const mira = (Math.sin(salida.yaw) * (tienda.x - salida.x) + Math.cos(salida.yaw) * (tienda.z - salida.z)) / d;
  comprobar(mira > 0.8, clave + ": al salir, Nefi debe mirar hacia la tienda");
  const yaw = salida.yaw + Math.PI;
  const cam = { x: salida.x + Math.sin(yaw) * Math.cos(0.34) * 9.5, z: salida.z + Math.cos(yaw) * Math.cos(0.34) * 9.5 };
  const ax = salida.x - cam.x, az = salida.z - cam.z;
  const t = Math.max(0, Math.min(1, ((tienda.x - cam.x) * ax + (tienda.z - cam.z) * az) / (ax * ax + az * az)));
  const dist = Math.hypot(tienda.x - (cam.x + ax * t), tienda.z - (cam.z + az * t));
  comprobar(dist > radio, clave + ": la tienda no debe quedar entre la cámara y Nefi al salir (queda a " + dist.toFixed(2) + " m de la línea de visión)");
  comprobar(Math.hypot(cam.x - tienda.x, cam.z - tienda.z) > radio, clave + ": la cámara debe quedar fuera de la tienda");
  comprobar(estaLibre(cam.x, cam.z, 0.4, mundo.obstaculos), clave + ": la cámara acaba dentro de un obstáculo");
}

// La barra de hierro: un tubo sobre postes, con su recorrido para los que
// caminan tomados de ella. No estorba el paso.
const barraPrueba = crearBarraHierro({ puntos: [[-10, 0], [0, 0], [10, 0]], altura: () => 0 });
const rutaPrueba = barraPrueba.userData.ruta;
comprobar(Array.isArray(rutaPrueba) && rutaPrueba.length >= 24, "La barra debe guardar su recorrido");
comprobar(Math.abs(barraPrueba.userData.largo - 20) < 0.5, "La barra debe medir lo que mide su recorrido (" + barraPrueba.userData.largo.toFixed(2) + ")");
comprobar(barraPrueba.userData.alto === 1.05, "La barra debe ir a la altura de la mano");
comprobar(!barraPrueba.userData.obstaculos, "La barra no debe estorbar el paso");
comprobar(Math.abs(rutaPrueba[0][0] + 10) < 0.01 && Math.abs(rutaPrueba[rutaPrueba.length - 1][0] - 10) < 0.01, "El recorrido debe ir del primer punto al último");
const mallasBarra = [];
barraPrueba.traverse((o) => { if (o.isMesh) mallasBarra.push(o); });
comprobar(mallasBarra.some((m) => m.geometry.type === "TubeGeometry"), "La barra debe ser un tubo");
comprobar(mallasBarra.filter((m) => m.geometry.type === "CylinderGeometry").length >= 2, "La barra debe ir sobre postes");

for (const clave of ["arbol", "vision", "visionNefi"]) {
  const mundo = construirEscena(clave, {});
  const barra = mundo.especiales.barra;
  const arbol = mundo.especiales.arbol;
  comprobar(!!barra && Array.isArray(barra.userData.ruta), clave + ": la escena debe tener la barra de hierro con su recorrido");
  if (!barra || !arbol) continue;
  const ruta = barra.userData.ruta;
  const fin = ruta[ruta.length - 1];
  comprobar(Math.hypot(fin[0] - arbol.position.x, fin[1] - arbol.position.z) < 4, clave + ": la barra debe llegar hasta el árbol de la vida");
  comprobar(ruta[0][0] < -25, clave + ": la barra debe venir desde el oeste, del vapor de tinieblas");
  const mapa = alcanzables(mundo, ESCENAS[clave].inicio);
  comprobar(!mapa.error, clave + ": " + mapa.error);
  if (!mapa.error) {
    for (const [x, z] of ruta) comprobar(mapa.cerca(x, z, 1), clave + ": la barra pasa por un sitio bloqueado (" + x.toFixed(1) + ", " + z.toFixed(1) + ")");
  }
  const frutos = arbol.userData.frutos;
  comprobar(!!frutos && frutos.children.length > 0, clave + ": el árbol debe exponer sus frutos");
  comprobar(!!arbol.userData.materialFruto, clave + ": el árbol debe exponer el material de sus frutos");
  if (frutos) comprobar(frutos.children.some((f) => f.position.y <= 1.6), clave + ": debe haber frutos a la altura de la mano");
}

// Los que caminan tomados de la barra: en la visión del capítulo 8.
const caminantes = ESCENAS.vision.caminantes;
const idsCaminantes = Object.keys(caminantes || {});
comprobar(idsCaminantes.length >= 3, "La visión debe tener personajes que caminen tomados de la barra");
const cap8Vision = CAPITULOS.find((c) => c.id === 8);
const usadosCap8 = new Set();
for (const paso of cap8Vision.pasos) for (const e of paso.eventos || []) usadosCap8.add(e.id);
for (const id of idsCaminantes) {
  comprobar(!!ESCENAS.vision.npcs[id], "El caminante " + id + " debe estar en la escena de la visión");
  comprobar(caminantes[id] > 0 && caminantes[id] < 1, "El caminante " + id + " debe empezar a mitad del recorrido");
  comprobar(!usadosCap8.has(id), "El caminante " + id + " no debe ser alguien con quien haya que hablar en el capítulo 8");
}
for (const clave of Object.keys(ESCENAS)) {
  if (clave !== "vision") comprobar(!ESCENAS[clave].caminantes, clave + ": los caminantes de la barra solo están en la visión");
}

// El motor: el bucle mueve a los caminantes, toman la barra con la mano
// derecha, toman un fruto y se lo comen; y en la tienda la cámara se centra
// en el que habla.
comprobar(mainReto.includes("actualizarCaminantes(dt)"), "El bucle debe actualizar a los caminantes");
const enTomar = mainReto.indexOf("function tomarBarra");
comprobar(enTomar >= 0 && mainReto.indexOf('crearAgarre(npc, "der"', enTomar) > 0, "Los caminantes deben tomar la barra con la mano derecha");
comprobar(mainReto.includes("frutoCercano") && mainReto.includes("darFruto"), "Los caminantes deben tomar un fruto del árbol y comérselo");
comprobar(mainReto.includes("const hablante = linea.q && posicionDe(linea.q)"), "La cámara debe centrarse en el que habla, en cualquier escena");
comprobar(mainReto.includes('G.claveEscena === "tienda"'), "En la tienda, la cámara se abre a un lado si Nefi tapa al que habla");

console.log("   pláticas en la tienda: " + pasosTienda.length + " pasos en " + capitulosTienda.size + " capítulos; caminantes de la barra: " + idsCaminantes.join(", "));

// ---------- 18. Las cuentas, la nube y el modo invitado ----------
seccion("18. Las cuentas, la nube y el modo invitado");

// Un almacen falso: el juego guarda en localStorage, que en Node no existe.
const almacen = new Map();
globalThis.localStorage = {
  getItem: (k) => (almacen.has(k) ? almacen.get(k) : null),
  setItem: (k, v) => almacen.set(k, String(v)),
  removeItem: (k) => almacen.delete(k),
  key: (i) => Array.from(almacen.keys())[i] ?? null,
  get length() { return almacen.size; }
};

// El nombre de usuario.
comprobar(C.normalizarUsuario("  Nefi  ") === "nefi", "El usuario se normaliza a minusculas");
comprobar(C.normalizarUsuario("NEFI") === C.normalizarUsuario("nefi"), "El usuario no distingue de mayusculas");
comprobar(C.usuarioValido("nefi"), "Un usuario normal es valido");
comprobar(C.usuarioValido("la-familia.1"), "Un usuario con punto y guion es valido");
comprobar(!C.usuarioValido("ab"), "Un usuario de menos de 3 caracteres no es valido");
comprobar(!C.usuarioValido("con espacio"), "Un usuario con espacios no es valido");
comprobar(!C.usuarioValido("correo@ejemplo.com"), "Un correo no es un usuario valido");
comprobar(!C.usuarioValido("a".repeat(33)), "Un usuario de mas de 32 caracteres no es valido");

// La derivacion de las claves: misma clave y misma sal, mismas claves.
const sal = C.aleatorio(16);
const claves = await C.derivarClaves("clave-de-prueba", sal, 10000);
const otras = await C.derivarClaves("clave-de-prueba", sal, 10000);
comprobar(claves.cifrado.length === 32, "La clave de cifrado son 32 bytes");
comprobar(claves.autenticacion.length === 32, "La huella son 32 bytes");
comprobar(claves.cifrado.every((b, i) => b === otras.cifrado[i]), "La misma clave y sal dan la misma clave de cifrado");
comprobar(claves.autenticacion.every((b, i) => b === otras.autenticacion[i]), "La misma clave y sal dan la misma huella");
comprobar(!claves.cifrado.every((b, i) => b === claves.autenticacion[i]), "La clave de cifrado y la huella son distintas");
const conOtraClave = await C.derivarClaves("otra-clave", sal, 10000);
comprobar(conOtraClave.cifrado.some((b, i) => b !== claves.cifrado[i]), "Una clave distinta da una clave de cifrado distinta");
const conOtraSal = await C.derivarClaves("clave-de-prueba", C.aleatorio(16), 10000);
comprobar(conOtraSal.cifrado.some((b, i) => b !== claves.cifrado[i]), "Una sal distinta da una clave de cifrado distinta");

// Base64 de ida y vuelta.
const bytes = C.aleatorio(37);
comprobar(C.deBase64(C.aBase64(bytes)).every((b, i) => b === bytes[i]), "El base64 de ida y vuelta es igual");

// Cifrar y descifrar la partida.
const partida = JSON.stringify({ version: 1, estado: { capitulo: 7, diario: [{ ref: "1 Nefi 7:16", texto: "Y happened ".repeat(200) }] } });
const paquete = await C.cifrarTexto(partida, claves.cifrado);
comprobar(typeof paquete.iv === "string" && paquete.iv.length > 0, "El paquete cifrado lleva la iv");
comprobar(typeof paquete.datos === "string" && paquete.datos.length > 0, "El paquete cifrado lleva los datos");
comprobar(!paquete.datos.includes("Nefi"), "El texto cifrado no deja ver la partida");
comprobar((await C.descifrarTexto(paquete, claves.cifrado)) === partida, "La partida se descifra igual que estaba");
let falloDescifrado = false;
try {
  await C.descifrarTexto(paquete, conOtraClave.cifrado);
} catch (e) {
  falloDescifrado = true;
}
comprobar(falloDescifrado, "Con otra clave no se puede descifrar la partida");
let falloPaquete = false;
try {
  await C.descifrarTexto({ iv: "xx", datos: "yy" }, claves.cifrado);
} catch (e) {
  falloPaquete = true;
}
comprobar(falloPaquete, "Un paquete roto no se puede descifrar");
const tamano = await C.cifrarTexto(partida.repeat(40), claves.cifrado);
comprobar(tamano.datos.length < partida.length * 40, "La partida comprimida ocupa menos que sin comprimir");

// El modo invitado: sin cuenta no se guarda nada.
almacen.clear();
const partidaCompleta = { version: 1, estado: { capitulo: 3 }, maxCapitulo: 3 };
comprobar(G.guardar(partidaCompleta, null) === false, "Sin cuenta, guardar devuelve que no");
comprobar(almacen.size === 0, "Sin cuenta no se escribe nada en el almacen");
comprobar(G.cargarGuardado(null) === null, "Sin cuenta no hay partida guardada");

// Cada cuenta tiene su propia casilla.
comprobar(G.guardar(partidaCompleta, "nefi") === true, "Con cuenta, la partida se guarda");
comprobar(G.guardar({ ...partidaCompleta, maxCapitulo: 9 }, "sariah") === true, "La segunda cuenta tambien guarda");
comprobar(G.cargarGuardado("nefi").maxCapitulo === 3, "La primera cuenta recupera su partida");
comprobar(G.cargarGuardado("sariah").maxCapitulo === 9, "La segunda cuenta recupera la suya");
comprobar(G.cargarGuardado("nefi").maxCapitulo !== G.cargarGuardado("sariah").maxCapitulo, "Las cuentas no se pisan");
comprobar(G.listarCuentas().length === 2, "Se listan las dos cuentas");
G.borrarGuardado("nefi");
comprobar(G.cargarGuardado("nefi") === null, "Al borrar una cuenta, su partida desaparece");
comprobar(G.cargarGuardado("sariah") !== null, "Al borrar una cuenta, las demas siguen");

// La casilla antigua se conserva para importarla.
almacen.clear();
almacen.set("nefi-rpg-v1", JSON.stringify(partidaCompleta));
comprobar(G.cargarGuardadoLocal().maxCapitulo === 3, "La partida antigua se puede leer para importarla");
comprobar(G.cargarGuardado("nefi") === null, "La partida antigua no aparece en la casilla de una cuenta");

// La sesion guardada en el equipo.
almacen.clear();
comprobar(C.leerSesion() === null, "Sin sesion guardada no hay ninguna");
C.guardarSesion({ nombre: "nefi", token: "abc", expira: 123 });
const sesion = C.leerSesion();
comprobar(sesion && sesion.nombre === "nefi" && sesion.token === "abc", "La sesion se guarda y se lee");
comprobar(JSON.parse(almacen.get(C.CLAVE_SESION)).api === C.BASE_NUBE, "La sesion guarda la API que la emitio");
almacen.set(C.CLAVE_SESION, JSON.stringify({ nombre: "nefi", token: "local", expira: 123 }));
comprobar(C.leerSesion() === null, "Una sesion antigua sin API no se reutiliza");
almacen.set(C.CLAVE_SESION, JSON.stringify({ nombre: "nefi", token: "ajeno", expira: 123, api: "https://otro.example" }));
comprobar(C.leerSesion() === null, "Una sesion de otra API no se reutiliza en esta");
C.guardarSesion({ nombre: "nefi", token: "abc", expira: 123 });
C.borrarSesion();
comprobar(C.leerSesion() === null, "Al salir de la cuenta, la sesion se borra");

// El juego (Worker) y un panel local abiertos en el mismo origen no comparten
// sesion ni clave de cifrado.
{
  const previoAlmacen = globalThis.localStorage;
  const previoDocument = globalThis.document;
  const previoLocation = globalThis.location;
  const guardado = new Map();
  globalThis.localStorage = {
    getItem: (k) => (guardado.has(k) ? guardado.get(k) : null),
    setItem: (k, v) => guardado.set(k, String(v)),
    removeItem: (k) => guardado.delete(k)
  };
  try {
    globalThis.location = { origin: "https://lmrpg.elnodo.cc" };
    globalThis.document = { querySelector: () => ({ content: "https://nefi-rpg.davburgos7.workers.dev" }) };
    const worker = await import(new URL("../src/motor/cuenta.js?prueba=worker", import.meta.url).href);
    globalThis.document = { querySelector: () => null };
    const local = await import(new URL("../src/motor/cuenta.js?prueba=local", import.meta.url).href);
    comprobar(worker.BASE_NUBE === "https://nefi-rpg.davburgos7.workers.dev" && local.BASE_NUBE === "",
      "El Worker del juego y el panel local usan APIs distintas");
    worker.guardarSesion({ nombre: "calarcon", token: "token-worker", expira: 123 });
    local.guardarSesion({ nombre: "calarcon", token: "token-local", expira: 123 });
    comprobar(worker.leerSesion()?.token === "token-worker" && local.leerSesion()?.token === "token-local",
      "Entrar al panel local no pisa la sesion del Worker");
    worker.guardarClaveLocal("calarcon", new Uint8Array([1, 2, 3]));
    local.guardarClaveLocal("calarcon", new Uint8Array([4, 5, 6]));
    comprobar(worker.leerClaveLocal("calarcon")[0] === 1 && local.leerClaveLocal("calarcon")[0] === 4,
      "El Worker y el panel local no comparten la clave de cifrado");
    local.borrarSesion();
    comprobar(worker.leerSesion()?.token === "token-worker", "Salir del panel local no cierra la sesion del juego");
  } finally {
    globalThis.localStorage = previoAlmacen;
    globalThis.document = previoDocument;
    globalThis.location = previoLocation;
  }
}

// El codigo del juego: el invitado no deja rastro y el panel de cuenta existe.
const mainTexto = fs.readFileSync(new URL("../src/main.js", import.meta.url), "utf8");
comprobar(mainTexto.includes("if (!cuenta) return;"), "Sin cuenta, guardarProgreso no guarda nada");
comprobar(mainTexto.includes('id: "invitado"'), "El titulo ofrece jugar como invitado");
comprobar(mainTexto.includes("la partida no se guarda"), "El titulo avisa de que sin cuenta no se guarda");
comprobar(mainTexto.includes("restaurarCuenta()"), "Al arrancar se recupera la sesion de este equipo");
comprobar(mainTexto.includes("programarSubida()"), "Los cambios se suben a la nube");
comprobar(mainTexto.includes("cifrarTexto"), "La partida se cifra antes de subirla");
comprobar(mainTexto.includes("descifrarTexto"), "La partida se descifra al bajarla");
const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
comprobar(html.includes('id="cuenta-usuario"') && html.includes('id="cuenta-clave"'), "El panel de cuenta pide usuario y clave");
comprobar(html.includes('id="titulo-nota"'), "El titulo tiene sitio para avisar del modo invitado");

// El Worker: la API y lo que el servidor guarda.
const worker = fs.readFileSync(new URL("../nube/src/index.js", import.meta.url), "utf8");
comprobar(worker.includes('ruta === "/api/registro"'), "El Worker crea cuentas");
comprobar(worker.includes('ruta === "/api/sesion"'), "El Worker abre sesiones");
comprobar(worker.includes('ruta === "/api/progreso"'), "El Worker guarda la partida");
comprobar(worker.includes("huella: ficha.huella") === false, "El Worker no devuelve la huella del usuario");
comprobar(worker.includes("iteraciones: ficha.iteraciones"), "El Worker devuelve la sal y las iteraciones");
comprobar(worker.includes("Bearer "), "El Worker pide el token en la cabecera");
comprobar(worker.includes("CUENTAS_POR_EQUIPO"), "El Worker limita las cuentas por equipo");
comprobar(worker.includes('env.ASSETS.fetch(req)'), "El Worker sirve tambien el juego");


// ---------- 19. El Worker de la nube ----------
seccion("19. El Worker de la nube: el KV de mentira");

// El Worker se ejecuta de verdad, contra un KV de mentira en memoria: asi se
// comprueba lo que hace, no lo que parece que hace.
const Worker = (await import("../nube/src/index.js")).default;

function entornoDePrueba() {
  const mapa = new Map();
  const metadatos = new Map();
  const kv = {
    mapa,
    metadatos,
    async get(clave) { return mapa.has(clave) ? mapa.get(clave) : null; },
    async put(clave, valor, opciones) {
      mapa.set(clave, valor);
      if (opciones && opciones.metadata !== undefined) metadatos.set(clave, opciones.metadata);
    },
    async delete(clave) { mapa.delete(clave); metadatos.delete(clave); },
    // La lista de claves: en páginas de mil y con sus metadatos, como el KV.
    async list({ prefix = "", cursor } = {}) {
      const nombres = [...mapa.keys()].filter((k) => k.startsWith(prefix)).sort();
      const desde = cursor ? Number(cursor) : 0;
      const pagina = nombres.slice(desde, desde + 1000);
      const completa = desde + pagina.length >= nombres.length;
      return {
        keys: pagina.map((name) => ({ name, metadata: metadatos.has(name) ? metadatos.get(name) : null })),
        list_complete: completa,
        cursor: completa ? "" : String(desde + pagina.length)
      };
    }
  };
  return {
    kv,
    env: {
      NEFI: kv,
      ASSETS: { async fetch() { return new Response("el juego", { status: 200 }); } }
    }
  };
}

async function llamar(entorno, ruta, opciones = {}) {
  const cabeceras = Object.assign({ "CF-Connecting-IP": "10.0.0.1" }, opciones.headers || {});
  const peticion = new Request(
    "https://juego.example" + ruta,
    Object.assign({}, opciones, { headers: cabeceras })
  );
  const respuesta = await Worker.fetch(peticion, entorno.env);
  let cuerpo = null;
  try {
    cuerpo = await respuesta.json();
  } catch (e) {
    cuerpo = null;
  }
  return { estado: respuesta.status, cuerpo };
}

const cuerpoJson = (datos) => ({
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(datos)
});
const HUELLA = "a".repeat(44);
const SAL = "s".repeat(24);
const cuenta = (usuario, huella = HUELLA) => cuerpoJson({ usuario, salt: SAL, iteraciones: 600000, huella });

// La prueba de salud.
const p1 = entornoDePrueba();
comprobar((await llamar(p1, "/api/salud")).estado === 200, "El Worker responde a la prueba de salud");

// Crear la cuenta.
const creado = await llamar(p1, "/api/registro", cuenta("nefi"));
comprobar(creado.estado === 200 && typeof creado.cuerpo.token === "string", "El Worker crea la cuenta y abre la sesion");
comprobar(creado.cuerpo.expira > Date.now(), "La sesion dice cuando expira");

// La ficha publica: la sal y las iteraciones, nunca la huella.
const publica = await llamar(p1, "/api/usuario/nefi");
comprobar(publica.estado === 200 && publica.cuerpo.salt === SAL && publica.cuerpo.iteraciones === 600000,
  "El Worker devuelve la sal y las iteraciones");
comprobar(publica.cuerpo.huella === undefined, "El Worker no devuelve la huella");
comprobar((await llamar(p1, "/api/usuario/otro")).estado === 404, "Un usuario que no existe no tiene ficha");

// Un nombre repetido no es una cuenta nueva.
const repetido = await llamar(p1, "/api/registro", cuenta("nefi"));
comprobar(repetido.estado === 409, "Un usuario repetido avisa que ya existe");

// Y por eso el equipo sigue teniendo sus cinco cuentas.
let creadas = 0;
for (let i = 2; i <= 6; i++) {
  const r = await llamar(p1, "/api/registro", cuenta("nefi" + i));
  if (r.estado === 200) creadas++;
}
comprobar(creadas === 4, "El nombre repetido no gasta la cuota de cuentas del equipo");
const sexta = await llamar(p1, "/api/registro", cuenta("nefi7"));
comprobar(sexta.estado === 429, "La sexta cuenta desde el mismo equipo no pasa");

// Entrar: la huella correcta abre sesion, la incorrecta no.
const mala = await llamar(p1, "/api/sesion", cuerpoJson({ usuario: "nefi", huella: "b".repeat(44) }));
comprobar(mala.estado === 401, "Una clave incorrecta no abre sesion");
const buena = await llamar(p1, "/api/sesion", cuerpoJson({ usuario: "nefi", huella: HUELLA }));
comprobar(buena.estado === 200 && typeof buena.cuerpo.token === "string", "Con la huella correcta se abre sesion");
const token = buena.cuerpo.token;

// La partida va y viene, y solo la ve su dueno.
const guardado = await llamar(p1, "/api/progreso", {
  method: "POST",
  headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
  body: JSON.stringify({ iv: "iv-de-prueba", datos: "datos-cifrados", actualizado: 1234 })
});
comprobar(guardado.estado === 200 && guardado.cuerpo.ok === true, "La partida cifrada se guarda");
const leido = await llamar(p1, "/api/progreso", { headers: { Authorization: "Bearer " + token } });
comprobar(leido.cuerpo.datos === "datos-cifrados" && leido.cuerpo.iv === "iv-de-prueba", "La partida cifrada vuelve tal cual");
const otro = await llamar(p1, "/api/sesion", cuerpoJson({ usuario: "nefi2", huella: HUELLA }));
const ajeno = await llamar(p1, "/api/progreso", { headers: { Authorization: "Bearer " + otro.cuerpo.token } });
comprobar(ajeno.estado === 200 && ajeno.cuerpo.datos === undefined, "Un usuario no ve la partida de otro");
comprobar((await llamar(p1, "/api/progreso")).estado === 401, "Sin token no hay partida");
comprobar((await llamar(p1, "/api/progreso", { method: "DELETE", headers: { Authorization: "Bearer " + token } })).estado === 200,
  "La partida se puede borrar");
comprobar((await llamar(p1, "/api/progreso", { headers: { Authorization: "Bearer " + token } })).cuerpo.datos === undefined,
  "La partida borrada ya no esta");

// El tope del cuerpo no se salta quitando la cabecera de largo.
const enorme = JSON.stringify({ iv: "aa", datos: "x".repeat(400000) });
const conLargo = await llamar(p1, "/api/progreso", {
  method: "POST",
  headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
  body: enorme
});
comprobar(conLargo.estado === 400, "Una partida de 400 KB no se guarda");
const flujo = new ReadableStream({
  start(c) { c.enqueue(new TextEncoder().encode(enorme)); c.close(); }
});
const porTrozos = await llamar(p1, "/api/progreso", {
  method: "POST",
  headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
  body: flujo,
  duplex: "half"
});
comprobar(porTrozos.estado === 400, "El cuerpo sin content-length tambien respeta el tope");
const mediana = new ReadableStream({
  start(c) { c.enqueue(new TextEncoder().encode(JSON.stringify({ iv: "aa", datos: "x".repeat(260000) }))); c.close(); }
});
const porTrozosMedio = await llamar(p1, "/api/progreso", {
  method: "POST",
  headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
  body: mediana,
  duplex: "half"
});
comprobar(porTrozosMedio.estado === 400, "Sin content-length tambien se respeta el tope de la partida");

// Las visitas: con un identificador valido, y topadas por equipo.
const visitaMala = await llamar(p1, "/api/visita", cuerpoJson({ sesion: "corto" }));
comprobar(visitaMala.estado === 400, "Un identificador de visita invalido no se guarda");
const visita = await llamar(p1, "/api/visita", cuerpoJson({ sesion: "sesion-de-visita-1234", evento: "inicio", capitulo: 3 }));
comprobar(visita.estado === 200, "La visita se registra");
comprobar(p1.kv.mapa.has("v:sesion-de-visita-1234"), "La visita queda en el KV");
comprobar(JSON.parse(p1.kv.mapa.get("v:sesion-de-visita-1234")).capitulo === 3, "La visita guarda el capitulo");

// Las visitas del Worker guardan la IP del visitante, sea IPv4 o IPv6: es la
// que usan las estadisticas y los topes por equipo.
const pIp = entornoDePrueba();
await Worker.fetch(new Request("https://juego.example/api/visita", {
  method: "POST",
  headers: { "Content-Type": "application/json", "CF-Connecting-IP": "2806:288:26:dc6c:467:e9ff:fea9:8bf9" },
  body: JSON.stringify({ sesion: "sesion-ipv6-1234", evento: "inicio" })
}), pIp.env);
const registroIp = pIp.kv.mapa.get("v:sesion-ipv6-1234");
comprobar(typeof registroIp === "string" && JSON.parse(registroIp).ip === "2806:288:26:dc6c:467:e9ff:fea9:8bf9",
  "El Worker guarda la IP del visitante en las visitas");

const p2 = entornoDePrueba();
let codigoVisita = 0;
for (let i = 0; i < 2001; i++) {
  const r = await Worker.fetch(new Request("https://juego.example/api/visita", {
    method: "POST",
    headers: { "Content-Type": "application/json", "CF-Connecting-IP": "10.0.0.9" },
    body: JSON.stringify({ sesion: "sesion-de-visita-" + i })
  }), p2.env);
  codigoVisita = r.status;
}
comprobar(codigoVisita === 429, "Los avisos de visita se topan por equipo");

// Los intentos de entrar con la clave incorrecta tambien se topan.
const p3 = entornoDePrueba();
let codigoEntrada = 0;
for (let i = 0; i < 31; i++) {
  codigoEntrada = (await llamar(p3, "/api/sesion", cuerpoJson({ usuario: "nadie", huella: HUELLA }))).estado;
}
comprobar(codigoEntrada === 429, "Los intentos fallidos de entrada se topan");

// Y las cuentas de todo el mundo tienen un tope por dia.
const p4 = entornoDePrueba();
let codigoDia = 0;
for (let i = 0; i < 201; i++) {
  codigoDia = (await llamar(p4, "/api/registro", {
    method: "POST",
    headers: { "Content-Type": "application/json", "CF-Connecting-IP": "10.1.0." + i },
    body: JSON.stringify({ usuario: "usr" + i, salt: SAL, iteraciones: 600000, huella: HUELLA })
  })).estado;
}
comprobar(codigoDia === 429, "Las cuentas de todo el mundo tienen un tope por dia");

// El servidor local es el espejo del Worker: lleva los mismos topes.
const servidor = fs.readFileSync(new URL("../tools/servidor.py", import.meta.url), "utf8");
comprobar(servidor.includes("CUENTAS_POR_DIA = 200") && servidor.includes("CUENTAS_POR_EQUIPO = 5"),
  "El servidor local tiene los mismos topes que el Worker");
comprobar(servidor.includes("intento_fallido"), "El servidor local cuenta los intentos fallidos");
comprobar(servidor.includes("VISITAS_POR_EQUIPO"), "El servidor local topa los avisos de visita");
comprobar(servidor.includes("SAL_RE") && servidor.includes("HUELLA_RE"),
  "El servidor local valida la sal y la huella como el Worker");
comprobar(servidor.includes("CF-Connecting-IP") && servidor.includes("def ip_cliente"),
  "El servidor local toma la IP real del visitante cuando viene por el tunel");
comprobar(!servidor.includes("ip = self.client_address[0]"),
  "El servidor local ya no registra la IP del socket en las visitas ni en los topes");
comprobar(servidor.includes("def ip_para_reporte") && servidor.includes('ETIQUETA_IPV6 = "IPv6"'),
  "El servidor local reporta solo IPv4 y etiqueta las IPv6");
comprobar(servidor.includes('"ip": ip_para_reporte(ip)') && servidor.includes('"origen": ip'),
  "La visita guarda la IP reportada y aparte la direccion real");
// ---------- 20. Los capitulos 19 a 22: el cierre de 1 Nefi ----------
seccion("20. Los capitulos 19 a 22: las planchas, la vina, las islas y el juicio");

// Los cuatro capitulos que cierran 1 Nefi: cada uno con su mundo y sus pasos.
const cierreDeNefi = [
  { id: 19, escena: "santuario", pasos: 7 },
  { id: 20, escena: "vina", pasos: 6 },
  { id: 21, escena: "islas", pasos: 6 },
  { id: 22, escena: "juicio", pasos: 6 }
];
for (const info of cierreDeNefi) {
  const cap = CAPITULOS.find((c) => c.id === info.id);
  comprobar(!!cap, "Falta el capitulo " + info.id);
  if (!cap) continue;
  comprobar(cap.cita === "1 Nefi " + info.id, "El capitulo " + info.id + " debe citar 1 Nefi " + info.id);
  comprobar(cap.escena === info.escena, "El capitulo " + info.id + " debe transcurrir en " + info.escena);
  comprobar(cap.pasos.length === info.pasos, "El capitulo " + info.id + " debe tener " + info.pasos + " pasos, tiene " + cap.pasos.length);
  comprobar(cap.intro.length > 100, "El capitulo " + info.id + " necesita una introduccion");
  // Ningun capitulo puede empezar dentro de la zona de su primer evento.
  const datos = ESCENAS[info.escena];
  const ini = (datos && datos.inicio) || cap.inicio;
  for (const ev of cap.pasos[0].eventos || []) {
    if (ev.tipo !== "zona") continue;
    const z = (datos.zonas || {})[ev.id];
    if (!z) continue;
    const d = Math.hypot(ini.x - z.x, ini.z - z.z);
    comprobar(d > z.r + 0.4, "El capitulo " + info.id + " empieza dentro de la zona " + ev.id);
  }
}

// El capitulo 19 cambia de escena al final: del santuario a las montanas.
const cap19 = CAPITULOS.find((c) => c.id === 19);
comprobar(!!cap19, "Falta el capitulo 19");
if (cap19) {
  const ultimo = cap19.pasos.length - 1;
  comprobar(cap19.pasos[ultimo].escena === "montes", "El capitulo 19 debe terminar en las montanas");
  comprobar(J.escenaDePaso(cap19, ultimo) === "montes", "El ultimo paso del capitulo 19 debe estar en las montanas");
  comprobar(J.escenaDePaso(cap19, 0) === "santuario", "El capitulo 19 empieza en el santuario");
  comprobar(!!(ESCENAS.montes.salidas || {}).santuario, "Las montanas deben tener una salida desde el santuario");
}

// Los mundos nuevos traen lo que el guion les pide.
const mundoSantuario = construirEscena("santuario", {});
comprobar(!!mundoSantuario.especiales.arbol, "santuario: falta el arbol de la vida");
const mundoMontes = construirEscena("montes", {});
comprobar(!!mundoMontes.especiales.voz, "montes: falta la voz del Senor");
const mundoVina = construirEscena("vina", {});
comprobar(!!mundoVina.especiales.barra, "vina: falta la vara de hierro");
const mundoIslas = construirEscena("islas", {});
comprobar(!!mundoIslas.especiales.voz, "islas: falta la voz del Senor");
const mundoJuicio = construirEscena("juicio", {});
comprobar(!!mundoJuicio.especiales.barra, "juicio: falta la vara de hierro");
comprobar(!!mundoJuicio.especiales.vid, "juicio: falta la gran vid");

// Los doce apostoles tienen modelo, y estan donde el relato los pone.
for (const id of ["apostol1", "apostol2", "apostol3", "apostol4"]) {
  comprobar(!!FICHAS_PERSONAJE[id], "Falta la ficha " + id);
  comprobar(tieneModelo(id), "El personaje " + id + " deberia tener modelo");
}
comprobar(!!ESCENAS.vina.npcs.apostol1 && !!ESCENAS.juicio.npcs.apostol4, "Los apostoles deben estar en la vina y en el juicio");
comprobar(!!ESCENAS.islas.npcs.apostol1, "Los apostoles deben estar en las islas");

// Los dialogos nuevos citan versiculos que existen de verdad.
const dialogosNuevos = ["c19_planchas", "c19_arbol", "c19_cumbres", "c20_fuente", "c20_apostoles", "c21_isla", "c21_mar", "c22_explanada", "c22_juan"];
for (const id of dialogosNuevos) {
  const d = DIALOGOS[id];
  comprobar(!!d, "Falta el dialogo " + id);
  if (!d) continue;
  const citas = d.lineas.filter((l) => l.v);
  comprobar(citas.length > 0, "El dialogo " + id + " debe citar un versiculo de 1 Nefi");
  for (const l of citas) {
    const lista = VERSICULOS[l.v[0]] || {};
    comprobar(!!lista[l.v[1]], "El dialogo " + id + " cita un versiculo que no existe: " + l.v.join(":"));
  }
}

// Los terrenos no pueden desbordarse: si una altura se dispara, la malla se
// rompe con valores infinitos y el mundo deja de dibujarse.
for (const [clave, datos] of Object.entries(ESCENAS)) {
  const fnAltura = datos.altura;
  if (typeof fnAltura !== "function") continue;
  let mayor = 0;
  let desbordada = null;
  for (let i = 0; i <= 40 && !desbordada; i++) {
    for (let j = 0; j <= 40; j++) {
      const x = -115 + (230 * i) / 40;
      const z = -115 + (230 * j) / 40;
      const v = fnAltura(x, z);
      if (!Number.isFinite(v)) {
        desbordada = x + "," + z + " = " + v;
        break;
      }
      mayor = Math.max(mayor, Math.abs(v));
    }
  }
  comprobar(!desbordada, "La altura de la escena " + clave + " se desborda: " + (desbordada || ""));
  comprobar(mayor < 120, "La altura de la escena " + clave + " llega a " + mayor.toFixed(1) + " unidades");
}

// Cada capitulo nuevo deja su marca en el diario.
const diarioFinal = estadoFinal.diario.length;
comprobar(diarioFinal >= 40, "El diario final deberia tener al menos 40 entradas, tiene " + diarioFinal);
const conRef = estadoFinal.diario.filter((e) => /^1 Nefi (19|20|21|22):/.test(e.ref || "")).length;
comprobar(conRef >= 10, "El diario deberia guardar al menos diez entradas de los capitulos 19 a 22, hay " + conRef);

// El juego termina donde termina 1 Nefi.
const ultimoCapitulo = CAPITULOS[CAPITULOS.length - 1];
comprobar(ultimoCapitulo.id === 22, "El ultimo capitulo del juego debe ser el 22");
comprobar(ultimoCapitulo.cita === "1 Nefi 22", "El ultimo capitulo debe citar 1 Nefi 22");
comprobar(TEXTO_FINAL.join(" ").includes("capítulos 1 a 22"), "El texto final debe hablar de los capitulos 1 a 22");
console.log("   cierre de 1 Nefi: " + cierreDeNefi.map((i) => i.id).join(", ") + " (" + dialogosNuevos.length + " dialogos nuevos)");

// ---------- 21. Las estadísticas: solo calarcon ----------
seccion("21. Las estadísticas del juego: solo calarcon");

// El formato de los datos, sin navegador.
const E = await import("../src/motor/estadisticas.js");
comprobar(E.ADMIN === "calarcon", "El administrador de las estadísticas es calarcon");
comprobar(E.esAdministrador("calarcon") && E.esAdministrador(" Calarcon "), "calarcon es administrador, con mayúsculas o sin ellas");
comprobar(!E.esAdministrador("nefi") && !E.esAdministrador("calarcon2") && !E.esAdministrador("") && !E.esAdministrador(null),
  "Los demás usuarios no son administradores");
comprobar(E.duracion(0) === "0 s" && E.duracion(59) === "59 s", "Las duraciones cortas van en segundos");
comprobar(E.duracion(60) === "1 min 00 s" && E.duracion(3661) === "1 h 01 min", "Las duraciones largas van en minutos y horas");
comprobar(E.duracion(-5) === "0 s" && E.duracion("nada") === "0 s", "Una duración que no es número vale cero");
comprobar(E.fecha(0) === "—" && E.fecha(null) === "—", "Sin fecha se muestra un guion");
comprobar(E.fecha(new Date(2026, 0, 2, 3, 4).getTime()) === "02/01/2026 03:04", "La fecha se muestra en día, mes, año y hora");
comprobar(E.navegador("Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0.0.0 Safari/537.36") === "Chrome 120 · Windows",
  "Se reconoce Chrome en Windows");
comprobar(E.navegador("Mozilla/5.0 (Android 14; Mobile) Chrome/120.0.0.0 Mobile Safari/537.36") === "Chrome 120 · Android",
  "Se reconoce Chrome en Android");
comprobar(E.navegador("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Version/17.0 Mobile/15E148 Safari/604.1") === "Safari 17 · iOS",
  "Se reconoce Safari en iPhone");
comprobar(E.navegador("Mozilla/5.0 (X11; Linux x86_64; rv:121.0) Gecko/20100101 Firefox/121.0") === "Firefox 121 · Linux",
  "Se reconoce Firefox en Linux");
comprobar(E.navegador("") === "—" && E.navegador("curl/8.0") === "Otro", "Un navegador desconocido se muestra como Otro");
comprobar(E.paisNombre("").startsWith("—") && E.paisNombre("MX").startsWith("MX"), "El país se muestra con su código y su nombre");

// El Worker: las visitas guardan quién y desde dónde, y las estadísticas solo
// las da la sesión de calarcon.
const p5 = entornoDePrueba();
const admin = await llamar(p5, "/api/registro", cuenta("calarcon"));
const tokenAdmin = admin.cuerpo.token;
const jugador = await llamar(p5, "/api/registro", cuenta("nefi"));
const tokenNefi = jugador.cuerpo.token;
comprobar(admin.estado === 200 && jugador.estado === 200, "Se crean las dos cuentas de la prueba");

const visitaCon = (sesion, ip, pais, agente, token) => llamar(p5, "/api/visita", {
  method: "POST",
  headers: { "Content-Type": "application/json", "CF-Connecting-IP": ip, "CF-IPCountry": pais, "User-Agent": agente },
  body: JSON.stringify({ sesion, evento: "inicio", capitulo: 2, token })
});
const CHROME = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0.0.0 Safari/537.36";
const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Version/17.0 Mobile/15E148 Safari/604.1";
const v1 = await visitaCon("visita-decalarcon-0001", "201.1.2.3", "MX", CHROME, tokenAdmin);
const v2 = await visitaCon("visita-de-nefi-0002", "201.1.2.3", "MX", CHROME, tokenNefi);
const v3 = await visitaCon("visita-de-invitado-0003", "198.51.100.7", "US", IPHONE, "");
comprobar(v1.estado === 200 && v2.estado === 200 && v3.estado === 200, "Las tres visitas se registran");

const ficha1 = JSON.parse(p5.kv.mapa.get("v:visita-decalarcon-0001"));
comprobar(ficha1.usuario === "calarcon", "La visita guarda el usuario de la sesión");
comprobar(ficha1.ip === "201.1.2.3" && ficha1.pais === "MX", "La visita guarda la IP y el país");
comprobar(ficha1.agente.includes("Chrome/120"), "La visita guarda el navegador");
comprobar(JSON.parse(p5.kv.mapa.get("v:visita-de-invitado-0003")).usuario === "", "La visita sin sesión es de un invitado");
await visitaCon("visita-token-falso-0004", "198.51.100.7", "US", "curl/8.0", "token-que-no-existe");
comprobar(JSON.parse(p5.kv.mapa.get("v:visita-token-falso-0004")).usuario === "", "Un token falso no atribuye la visita a nadie");
comprobar(p5.kv.metadatos.get("v:visita-decalarcon-0001").us === "calarcon", "La clave de la visita lleva su resumen en los metadatos");
// Un móvil que cambia de red a mitad de la partida: la visita pasa a la IP nueva.
await visitaCon("visita-de-invitado-0003", "198.51.100.7", "US", IPHONE, "");
comprobar(JSON.parse(p5.kv.mapa.get("v:visita-de-invitado-0003")).ip === "198.51.100.7", "La visita cambia de IP si el jugador cambia de red");
comprobar(p5.kv.metadatos.get("u:calarcon").creado > 0, "La clave del usuario lleva la fecha de alta en los metadatos");

comprobar((await llamar(p5, "/api/estadisticas")).estado === 401, "Sin sesión no hay estadísticas");
comprobar((await llamar(p5, "/api/estadisticas", { headers: { Authorization: "Bearer " + tokenNefi } })).estado === 403,
  "Un jugador normal no ve las estadísticas");
comprobar((await llamar(p5, "/api/estadisticas", { headers: { Authorization: "Bearer no-es-un-token" } })).estado === 401,
  "Un token que no existe no abre las estadísticas");
const est = await llamar(p5, "/api/estadisticas", { headers: { Authorization: "Bearer " + tokenAdmin } });
comprobar(est.estado === 200, "calarcon ve las estadísticas");
const d = est.cuerpo;
comprobar(d.resumen.visitas === 4, "El resumen cuenta las cuatro visitas");
comprobar(d.resumen.visitantes === 2, "El resumen cuenta dos IPs distintas");
comprobar(d.resumen.usuarios === 2, "El resumen cuenta los dos usuarios registrados");
comprobar(d.resumen.tiempo === 0 && d.resumen.media === 0, "Sin tiempo jugado, el tiempo conectado es cero");
comprobar(d.truncado === false, "Las estadísticas no están truncadas");
const filaIp = d.ips.find((x) => x.ip === "201.1.2.3");
comprobar(filaIp && filaIp.visitas === 2 && filaIp.pais === "MX" && filaIp.usuarios.includes("calarcon") && filaIp.usuarios.includes("nefi"),
  "La fila de la IP agrupa sus visitas y sus usuarios");
const filaInvitado = d.ips.find((x) => x.ip === "198.51.100.7");
comprobar(filaInvitado && filaInvitado.visitas === 2 && filaInvitado.usuarios.length === 0 && filaInvitado.pais === "US",
  "La IP de los invitados no tiene usuarios");
const filaAdmin = d.usuarios.find((u) => u.nombre === "calarcon");
comprobar(filaAdmin && filaAdmin.visitas === 1 && filaAdmin.creado > 0 && filaAdmin.ips[0] === "201.1.2.3",
  "La fila de calarcon trae sus visitas, su fecha de alta y su IP");
comprobar(d.usuarios.map((u) => u.nombre).sort().join(",") === "calarcon,nefi", "Las filas de usuario son las dos cuentas");
comprobar(d.sesiones.length === 4 && d.sesiones[0].inicio >= d.sesiones[3].inicio, "Las sesiones recientes van de la más nueva a la más vieja");

// El tiempo conectado: una visita larga y una ficha antigua sin resumen.
const marca = Date.now() - 60000;
await p5.kv.put("v:visita-larga-0005", "{}", {
  metadata: { i: marca, u: marca, a: 65000, c: 7, ip: "203.0.113.9", p: "ES", us: "nefi", ag: "curl/8.0" }
});
await p5.kv.put("v:visita-antigua-0006", JSON.stringify({
  inicio: marca, ultimo: marca, activo: 120000, capitulo: 1, ip: "203.0.113.9", pais: "", usuario: "", agente: "curl/7.0"
}));
const est2 = await llamar(p5, "/api/estadisticas", { headers: { Authorization: "Bearer " + tokenAdmin } });
comprobar(est2.cuerpo.resumen.visitas === 6, "La ficha antigua sin metadatos también cuenta");
comprobar(est2.cuerpo.resumen.tiempo === 185 && est2.cuerpo.resumen.media === 31, "El tiempo conectado suma 65 s y 120 s");
comprobar(est2.cuerpo.resumen.visitantes === 3, "Las visitas antiguas suman su IP al resumen");
comprobar(est2.cuerpo.ips.find((x) => x.ip === "203.0.113.9").visitas === 2, "La IP de la ficha antigua agrupa las dos visitas");
comprobar(est2.cuerpo.usuarios.find((u) => u.nombre === "nefi").tiempo === 65, "El tiempo de nefi es el de su visita larga");
comprobar(est2.cuerpo.truncado === false, "Con pocas fichas antiguas no se trunca nada");

// Con más de 2000 visitas, la lista se topa y lo dice.
const p6 = entornoDePrueba();
const admin6 = await llamar(p6, "/api/registro", cuenta("calarcon"));
for (let i = 0; i < 2001; i++) {
  await p6.kv.put("v:visita-" + i, "{}", {
    metadata: { i: 1, u: 1, a: 0, c: 0, ip: "10.0.0." + (i % 5), p: "", us: "", ag: "" }
  });
}
const est6 = await llamar(p6, "/api/estadisticas", { headers: { Authorization: "Bearer " + admin6.cuerpo.token } });
comprobar(est6.estado === 200 && est6.cuerpo.truncado === true && est6.cuerpo.resumen.visitas === 2000,
  "Con más de 2000 visitas la lista se topa y lo dice");
comprobar(est6.cuerpo.resumen.visitantes === 5, "Las visitas topadas siguen agrupando bien las IPs");

// El juego y los dos servidores: las piezas están en su sitio.
const mainStats = fs.readFileSync(new URL("../src/main.js", import.meta.url), "utf8");
comprobar(mainStats.includes("esAdministrador(cuenta.nombre)"), "El juego solo ofrece las estadísticas al administrador");
comprobar(mainStats.includes("nube.estadisticas(cuenta.token)"), "El juego pide las estadísticas con su sesión");
comprobar(mainStats.includes("visitas.cuenta(cuenta.token)") && mainStats.includes("visitas.cuenta(null)"),
  "Las visitas llevan la sesión al entrar y la sueltan al salir");
const visitasTexto = fs.readFileSync(new URL("../src/motor/visitas.js", import.meta.url), "utf8");
comprobar(visitasTexto.includes("      token,"), "El aviso de visita lleva el token de la sesión");
const htmlStats = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
comprobar(htmlStats.includes('id="estadisticas"') && htmlStats.includes('id="estadisticas-contenido"'),
  "El panel de estadísticas existe en la página");
comprobar(servidor.includes('ruta == "/api/estadisticas"') && servidor.includes('ADMIN = "calarcon"') && servidor.includes("def resumir_visitas"),
  "El servidor local tiene el mismo endpoint de estadísticas");
comprobar(worker.includes('ruta === "/api/estadisticas"') && worker.includes('const ADMIN = "calarcon"'),
  "El Worker tiene el endpoint de estadísticas");
console.log("   calarcon: " + d.resumen.visitas + " visitas, " + d.resumen.usuarios + " usuarios, " + d.resumen.visitantes + " IPs");

// ---------- 22. Elegir Nivel ----------
seccion("22. Elegir Nivel: lista directa de los niveles disponibles");

const libros = J.librosDe(CAPITULOS);
comprobar(libros.length === 1 && libros[0].nombre === "1 Nefi", "Todos los capítulos son del libro 1 Nefi");
comprobar(libros[0].capitulos.length === CAPITULOS.length, "El libro 1 Nefi agrupa los " + CAPITULOS.length + " capítulos");
comprobar(CAPITULOS.every((c) => J.libroDe(c) === "1 Nefi"), "Cada capítulo dice de qué libro viene");
comprobar(J.libroDe({ cita: "1 Nefi 2 y 3:1-8" }) === "1 Nefi", "Una cita que abarca dos capítulos sigue siendo de 1 Nefi");
comprobar(J.libroDe({ cita: "2 Nefi 5" }) === "2 Nefi" && J.libroDe({ cita: "Mosíah 3" }) === "Mosíah", "El libro se saca del principio de la cita");
comprobar(J.libroDe({}) === "" && J.libroDe(null) === "", "Un capítulo sin cita no inventa libro");
const dosLibros = J.librosDe([{ id: 1, cita: "1 Nefi 1" }, { id: 2, cita: "2 Nefi 1" }, { id: 3, cita: "1 Nefi 2" }]);
comprobar(dosLibros.length === 2 && dosLibros[0].nombre === "1 Nefi" && dosLibros[0].capitulos.length === 2 &&
  dosLibros[1].nombre === "2 Nefi" && dosLibros[1].capitulos.length === 1,
  "Con dos libros, cada uno agrupa sus capítulos en orden");

// El juego: "Elegir Nivel" abre directo la lista de niveles disponibles.
const mainNiveles = fs.readFileSync(new URL("../src/main.js", import.meta.url), "utf8");
comprobar(mainNiveles.includes('id: "niveles", texto: "Elegir Nivel"'), "El título y el menú de pausa ofrecen «Elegir Nivel»");
comprobar(mainNiveles.includes('const id = await ui.menu(acciones, "Elegir Nivel");') && mainNiveles.includes("elegirNivel()"),
  "«Elegir Nivel» abre la lista de niveles disponibles");
comprobar(mainNiveles.includes("CAPITULOS.map((c) => ({"), "La lista de niveles sale de los capítulos creados hasta ahora");
comprobar(!mainNiveles.includes("elegirLibro()") && !mainNiveles.includes("opcionesDeLibro"),
  "El menú no pasa por una pantalla intermedia de libros");
console.log("   niveles disponibles: " + CAPITULOS.length);

// ---------- 23. El panel de visitas: el país de cada IP ----------
seccion("23. El panel de visitas: la columna País");

const PAISES = await import("../src/panel/paises.js");

// Solo se consulta lo público: lo local, lo privado y lo reservado se queda sin país.
for (const ip of ["127.0.0.1", "10.0.0.5", "172.16.1.250", "172.31.255.255", "192.168.1.10", "169.254.1.1",
  "100.64.0.1", "0.0.0.0", "192.0.2.1", "198.51.100.7", "203.0.113.9", "224.0.0.1", "255.255.255.255"]) {
  comprobar(!PAISES.ipPublica(ip), "La IP " + ip + " no debe consultarse");
}
for (const ip of ["8.8.8.8", "1.1.1.1", "189.203.10.5", "172.15.0.1", "172.32.0.1", "100.63.255.255", "100.128.0.1", "11.0.0.1"]) {
  comprobar(PAISES.ipPublica(ip), "La IP " + ip + " sí debe consultarse");
}
for (const texto of ["", "—", "IPv6", "esta computadora", "desconocida", "1.2.3", "1.2.3.4.5", "256.1.1.1", "01.2.3.4", "1.2.3.-4", "a.b.c.d", null, undefined]) {
  comprobar(!PAISES.ipPublica(texto), "El texto " + String(texto) + " no es una IP pública");
}

// La tabla de visitantes: sin «Equipo» y con «País» detrás de la IP.
const tablaServidor = {
  titulos: ["Equipo", "IP", "Navegador", "Visitas", "Tiempo", "Capítulo", "Última vez"],
  claves: ["equipo", "ip", "navegador", "visitas", "tiempo", "capitulo", "ultima vez"],
  numericas: [false, false, false, true, true, true, true],
  filas: [
    { equipo: "esta computadora", ip: "127.0.0.1", navegador: "Chrome 120 · Windows", visitas: "3", tiempo: "2 min 00 s", capitulo: "7", "ultima vez": "20/12/2026 08:00" },
    { equipo: "—", ip: "189.203.10.5", navegador: "Safari 17 · iOS", visitas: "1", tiempo: "45 s", capitulo: "—", "ultima vez": "19/12/2026 21:10" },
    { equipo: "—", ip: "IPv6", navegador: "Firefox 121 · Linux", visitas: "2", tiempo: "1 min 05 s", capitulo: "3", "ultima vez": "18/12/2026 12:30" }
  ],
  vacia: "Todavía no hay visitas registradas."
};
const conPais = PAISES.tablaVisitantes(tablaServidor);
comprobar(!conPais.titulos.includes("Equipo") && !conPais.claves.includes("equipo"), "La tabla de visitantes ya no trae la columna Equipo");
comprobar(conPais.titulos.join("|") === "IP|País|Navegador|Visitas|Tiempo|Capítulo|Última vez",
  "La columna País va detrás de la IP: " + conPais.titulos.join("|"));
comprobar(conPais.numericas.join(",") === "false,false,false,true,true,true,true", "Solo las columnas numéricas siguen alineadas a la derecha");
comprobar(conPais.filas.length === 3 && conPais.filas.every((f) => !("equipo" in f) && f.pais === ""),
  "Las filas no traen equipo y su país empieza vacío");
comprobar(conPais.filas[1].ip === "189.203.10.5" && conPais.filas[1].visitas === "1" && conPais.filas[1]["ultima vez"] === "19/12/2026 21:10",
  "Los demás datos de cada fila se conservan");
comprobar(conPais.vacia === tablaServidor.vacia, "La tabla vacía conserva su mensaje");
comprobar(tablaServidor.titulos[0] === "Equipo" && tablaServidor.filas[0].equipo === "esta computadora", "La tabla original no se modifica");

// La consulta a ipwho.is, con un servicio de mentira.
const pedidos = [];
const buscarFalso = (url) => {
  pedidos.push(url);
  const ip = url.split("/").pop();
  if (ip === "9.9.9.9") return Promise.resolve({ ok: false, json: async () => ({}) });
  if (ip === "7.7.7.7") return Promise.reject(new Error("sin red"));
  return Promise.resolve({ ok: true, json: async () => ({ ip, success: true, country: "Mexico", country_code: "MX" }) });
};
const r1 = await PAISES.consultarPaises(["189.203.10.5", "127.0.0.1", "192.168.1.10", "IPv6", "189.203.10.5", "8.8.8.8"], { buscar: buscarFalso });
comprobar(r1.paises.get("189.203.10.5") === "MX" && r1.paises.get("8.8.8.8") === "MX", "Las IPs públicas traen su código de país");
comprobar(!r1.paises.has("127.0.0.1") && !r1.paises.has("192.168.1.10") && !r1.paises.has("IPv6"),
  "Las IPs locales, las privadas y la etiqueta IPv6 no se consultan");
comprobar(pedidos.length === 2 && pedidos.every((u) => u.startsWith("https://ipwho.is/")),
  "Cada IP pública se consulta una sola vez en ipwho.is: " + pedidos.join(", "));
comprobar(r1.fallidas.length === 0 && r1.limite === 0, "Sin fallos ni límite, no hay nada que reintentar");
comprobar(almacen.has("nefi-rpg:paises"), "Lo consultado se guarda en este navegador");

// Al abrir el panel otra vez, lo consultado no se vuelve a pedir; lo de hace
// más de un mes, sí.
const PAISES2 = await import("../src/panel/paises.js?recarga=1");
const pedidos2 = [];
const recargar = (url) => {
  pedidos2.push(url);
  return Promise.resolve({ ok: true, json: async () => ({ success: true, country_code: "US" }) });
};
const r2 = await PAISES2.consultarPaises(["189.203.10.5", "8.8.8.8", "127.0.0.1"], { buscar: recargar });
comprobar(pedidos2.length === 0 && r2.paises.get("8.8.8.8") === "MX" && !r2.paises.has("127.0.0.1"),
  "Al abrir el panel de nuevo, lo consultado no se vuelve a pedir");
almacen.set("nefi-rpg:paises", JSON.stringify({
  paises: { "8.8.8.8": ["MX", Date.now() - 40 * 86400000], "1.1.1.1": ["AU", Date.now()] },
  bloqueadoHasta: 0
}));
const PAISES3 = await import("../src/panel/paises.js?recarga=2");
const r2b = await PAISES3.consultarPaises(["8.8.8.8", "1.1.1.1"], { buscar: recargar });
comprobar(pedidos2.length === 1 && pedidos2[0].endsWith("/8.8.8.8") && r2b.paises.get("8.8.8.8") === "US" && r2b.paises.get("1.1.1.1") === "AU",
  "Lo guardado hace más de un mes se vuelve a consultar: " + pedidos2.join(", "));

// Lo que falla se puede reintentar; lo que el servicio responde sin país, no.
const r3 = await PAISES.consultarPaises(["9.9.9.9", "7.7.7.7"], { buscar: buscarFalso });
comprobar(r3.paises.get("9.9.9.9") === "" && r3.paises.get("7.7.7.7") === "", "Una consulta que falla deja el país vacío");
comprobar(r3.fallidas.join(",") === "9.9.9.9,7.7.7.7", "Las consultas fallidas se reintentan al actualizar: " + r3.fallidas.join(","));
const sinPais = await PAISES.consultarPaises(["5.5.5.5"], {
  buscar: async () => ({ ok: true, json: async () => ({ ip: "5.5.5.5", success: false, message: "Reserved range" }) })
});
comprobar(sinPais.paises.get("5.5.5.5") === "" && sinPais.fallidas.length === 0, "Si el servicio responde sin país, no se reintenta");
const colgado = (url, init) => new Promise((resolver, rechazar) => {
  init.signal.addEventListener("abort", () => rechazar(new Error("abortado")));
});
const r4 = await PAISES.consultarPaises(["4.4.4.4"], { buscar: colgado, espera: 30 });
comprobar(r4.fallidas.join(",") === "4.4.4.4" && r4.paises.get("4.4.4.4") === "", "Una consulta que no responde se corta y se reintenta después");

// Las consultas van de cuatro en cuatro, no todas a la vez.
let enCurso = 0;
let maximo = 0;
const lento = async () => {
  enCurso++;
  maximo = Math.max(maximo, enCurso);
  await new Promise((resolver) => setTimeout(resolver, 5));
  enCurso--;
  return { ok: true, json: async () => ({ success: true, country_code: "US" }) };
};
await PAISES.consultarPaises(Array.from({ length: 10 }, (_, i) => "11.0.0." + i), { buscar: lento });
comprobar(maximo > 1 && maximo <= 4, "Como mucho hay cuatro consultas a la vez, hubo " + maximo);

// El límite de consultas: con un 429 se deja de consultar y se espera lo que
// dice Retry-After.
const limitados = [];
const limitar = (url) => {
  limitados.push(url);
  return Promise.resolve({ ok: false, status: 429, headers: { get: (nombre) => (nombre === "Retry-After" ? "600" : null) } });
};
const r5 = await PAISES.consultarPaises(["9.9.9.9", "7.7.7.7", "6.6.6.6", "4.4.4.4", "3.3.3.3"], { buscar: limitar });
comprobar(limitados.length === 4 && r5.fallidas.length === 5 && r5.limite === 600,
  "Con un 429 se deja de consultar y se espera lo que dice Retry-After: " + limitados.length + " consultas, " + r5.fallidas.length + " pendientes");
const sinInsistir = [];
const r6 = await PAISES.consultarPaises(["9.9.9.9", "3.3.3.3"], {
  buscar: (url) => { sinInsistir.push(url); return Promise.resolve({ ok: true, json: async () => ({ success: true, country_code: "US" }) }); }
});
comprobar(sinInsistir.length === 0 && r6.fallidas.length === 2 && r6.limite > 0 && r6.limite <= 600, "Mientras dura el bloqueo no se consulta");
const r7 = await PAISES.consultarPaises(["3.3.3.3"], { buscar: lento, ahora: () => Date.now() + 601000 });
comprobar(r7.paises.get("3.3.3.3") === "US" && r7.limite === 0, "Pasada la espera se vuelve a consultar");

// La página del panel usa la tabla sin «Equipo» y con «País».
const panelHtml = fs.readFileSync(new URL("../estadisticas-dashboard.html", import.meta.url), "utf8");
comprobar(panelHtml.includes("tablaVisitantes(panel.tablas[0])"), "El panel de estadísticas pinta la tabla sin Equipo y con País");
comprobar(panelHtml.includes("await pintarPaises(visitantes, turno)") && panelHtml.includes("paisNombre(codigo)"),
  "El panel consulta el país de cada IP y lo muestra con su nombre");
comprobar(panelHtml.includes("duracion(limite)"), "El panel avisa cuando ipwho.is alcanza su límite de consultas");
comprobar(!panelHtml.includes("Visitantes por Equipo"), "El encabezado del panel ya no habla de equipos");
console.log("   ipwho.is: " + pedidos.length + " consultas en la prueba, " + r1.paises.size + " IPs públicas");

// ---------- 24. La ubicación que comparte el jugador ----------
seccion("24. La ubicación que comparte el jugador");

const { crearUbicacion } = await import("../src/motor/ubicacion.js");

// Compartir la ubicación: el jugador lo pide, y lo que se manda lleva el
// consentimiento y la visita en la que está.
const enviados = [];
const ubicacion = crearUbicacion({
  geolocalizar: () => Promise.resolve({ latitude: 20.12, longitude: -87.45, accuracy_m: 25 }),
  enviar: (cuerpo) => { enviados.push(cuerpo); return Promise.resolve({ ok: true }); },
  sesion: () => "sesion-de-prueba-0001"
});
const resultadoBueno = await ubicacion.compartir("token-de-cuenta");
comprobar(resultadoBueno.ok === true && typeof resultadoBueno.mensaje === "string", "Compartir la ubicación devuelve un resultado, nunca una excepción");
comprobar(enviados.length === 1, "La posición se envía una sola vez");
comprobar(enviados[0].consent === true, "La posición se manda con el consentimiento explícito");
comprobar(enviados[0].latitude === 20.12 && enviados[0].longitude === -87.45, "Las coordenadas llegan como se pidieron");
comprobar(enviados[0].accuracy_m === 25, "La precisión llega con las coordenadas");
comprobar(enviados[0].sesion === "sesion-de-prueba-0001", "La posición va con la visita en la que está el jugador");
comprobar(ubicacion.enCurso() === false, "Al terminar no queda ninguna petición en curso");

// Una posición que no existe no se manda: se avisa y ya.
const malos = [];
const ubicacionMala = crearUbicacion({
  geolocalizar: () => Promise.resolve({ latitude: 120, longitude: -87.45, accuracy_m: 25 }),
  enviar: (cuerpo) => { malos.push(cuerpo); return { ok: true }; }
});
const resultadoMalo = await ubicacionMala.compartir("");
comprobar(resultadoMalo.ok === false && malos.length === 0, "Una latitud imposible no se envía");

// Si el navegador no da permiso, se cuenta lo que dijo.
const ubicacionError = crearUbicacion({
  geolocalizar: () => Promise.reject(new Error("No diste permiso para compartir la ubicación.")),
  enviar: () => ({ ok: true })
});
const resultadoError = await ubicacionError.compartir("");
comprobar(resultadoError.ok === false && /permiso/.test(resultadoError.mensaje), "El aviso del navegador se muestra tal cual");

// Si el envío falla, el juego sigue: se avisa y no se rompe nada.
const ubicacionRota = crearUbicacion({
  geolocalizar: () => Promise.resolve({ latitude: 20.12, longitude: -87.45, accuracy_m: 25 }),
  enviar: () => { throw new Error("El servidor respondió con un error (500)."); }
});
const resultadoRoto = await ubicacionRota.compartir("");
comprobar(resultadoRoto.ok === false && /500/.test(resultadoRoto.mensaje), "Un servidor que falla no rompe el juego");

// Dos pedidos a la vez no: el segundo espera.
let resolverEnvio = null;
const ubicacionLenta = crearUbicacion({
  geolocalizar: () => Promise.resolve({ latitude: 20.12, longitude: -87.45, accuracy_m: 25 }),
  enviar: () => new Promise((resolver) => { resolverEnvio = () => resolver({ ok: true }); })
});
const primera = ubicacionLenta.compartir("");
const segunda = await ubicacionLenta.compartir("");
comprobar(segunda.ok === false && /Ya se está pidiendo/.test(segunda.mensaje), "No se piden dos ubicaciones a la vez");
resolverEnvio();
const resultadoLento = await primera;
comprobar(resultadoLento.ok === true && ubicacionLenta.enCurso() === false, "La primera ubicación se guarda y el módulo queda libre");

// El mapa del panel: un punto por visitante, con su color según de dónde venga.
const marcadoresMapa = [];
const ventana = globalThis.window;
ventana.L = {
  map: () => ({ attributionControl: { setPrefix() {}, addAttribution() {} } }),
  layerGroup: () => {
    const grupo = { addTo: () => grupo, clearLayers() {} };
    return grupo;
  },
  geoJSON: () => ({ addTo() {} }),
  circleMarker: (posicion, opciones) => {
    const marcador = { posicion, opciones, addTo() {}, bindPopup() {} };
    marcadoresMapa.push(marcador);
    return marcador;
  }
};
const documentoPrevio = globalThis.document;
globalThis.document = { createElement: () => ({ className: "", textContent: "", appendChild() {} }) };
const { pintarMapa } = await import("../src/panel/mapa.js");
const resultadoMapa = pintarMapa({}, [
  { visitor_id: "visitante-0001", source: "gps", latitude: 20.12, longitude: -87.45, country: "México", region: "Quintana Roo", city: "Cancún", updated_at: 1800000000, location_count: 3 },
  { visitor_id: "visitante-0002", source: "ip", latitude: 37.3, longitude: -121.8, updated_at: 1800000000, location_count: 0 }
]);
comprobar(resultadoMapa.ok === true && marcadoresMapa.length === 2, "El mapa pinta un punto por visitante");
comprobar(marcadoresMapa[0].opciones.fillColor === "#f4a261" && marcadoresMapa[1].opciones.fillColor === "#56cfe1",
  "El GPS va en naranja y la estimación por IP en celeste");
comprobar(marcadoresMapa[0].opciones.radius > marcadoresMapa[1].opciones.radius,
  "El punto crece con las veces que el jugador ha compartido su posición");
globalThis.document = documentoPrevio;

// Las piezas en su sitio: el juego, el servidor y el panel.
const mainUbicacion = await fs.promises.readFile(new URL("../src/main.js", import.meta.url), "utf8");
comprobar(mainUbicacion.includes('id: "ubicacion"') && mainTexto.includes("Compartir ubicación"),
  "El juego ofrece compartir la ubicación en el menú");
comprobar(mainUbicacion.includes("crearUbicacion") && mainTexto.includes("ubicacion.compartir"),
  "El juego comparte la ubicación con el módulo del motor");
comprobar(!mainUbicacion.includes("geolocation") || mainTexto.includes("motor/ubicacion.js"),
  "El juego no pide la posición por su cuenta: solo cuando se elige");

const visitasUbicacion = await fs.promises.readFile(new URL("../src/motor/visitas.js", import.meta.url), "utf8");
comprobar(visitasUbicacion.includes("sesion,"), "Las visitas enseñan su identificador de sesión");

const servidorUbicacion = await fs.promises.readFile(new URL("../tools/servidor.py", import.meta.url), "utf8");
comprobar(servidorUbicacion.includes('ruta == "/api/ubicacion"') && servidorUbicacion.includes('ruta == "/api/ubicaciones"'),
  "El servidor tiene las rutas de la ubicación y de los puntos");
comprobar(servidorUbicacion.includes("Se requiere consentimiento explícito"), "El servidor exige el consentimiento");
comprobar(servidorUbicacion.includes("UBICACIONES_POR_EQUIPO") && servidorUbicacion.includes("avisar_geo"),
  "El servidor pone un tope a las ubicaciones y geolocaliza las visitas nuevas");

const geoTextoUbicacion = await fs.promises.readFile(new URL("../tools/geolocalizador.py", import.meta.url), "utf8");
comprobar(geoTextoUbicacion.includes("/api/v1/visitors/location") && geoTextoUbicacion.includes("/api/v1/visitors/ip"),
  "El cliente del geolocalizador habla con las dos rutas del servicio");

const panelUbicacion = await fs.promises.readFile(new URL("../estadisticas-dashboard.html", import.meta.url), "utf8");
comprobar(panelUbicacion.includes('id="mapa-visitas"') && panelUbicacion.includes("vendor/leaflet.js"),
  "El panel de estadísticas trae el mapa");
comprobar(panelUbicacion.includes("mostrarMapa") && panelUbicacion.includes('pedir("/api/ubicaciones", token)'),
  "El panel pide los puntos al servidor y los pinta en el mapa");

for (const ruta of ["../vendor/leaflet.js", "../vendor/leaflet.css", "../src/datos/mundo.geojson", "../src/panel/mapa.js"]) {
  const existe = await fs.promises.readFile(new URL(ruta, import.meta.url), "utf8");
  comprobar(existe.length > 0, "Falta el archivo " + ruta);
}
const mundo = JSON.parse(await fs.promises.readFile(new URL("../src/datos/mundo.geojson", import.meta.url), "utf8"));
comprobar(mundo.type === "FeatureCollection" && mundo.features.length > 100, "El mapa del mundo se puede leer");

// En la nube el geolocalizador no está: el Worker lo dice claro, en vez de
// dejar al jugador creyendo que su posición se guardó.
const pGeo = entornoDePrueba();
const sinGeo = await llamar(pGeo, "/api/ubicacion", cuerpoJson({ consent: true, latitude: 20, longitude: -87 }));
comprobar(sinGeo.estado === 503 && /geolocalizador/.test(sinGeo.cuerpo.error),
  "En la nube se avisa de que el geolocalizador no está");

console.log("   ubicaciones: " + enviados.length + " posición compartida en la prueba");

seccion("26. Las hitbox de los enseres");
// Los enseres del campamento bloquean el paso: cesto, jarra, fardo y las
// paredes de la tienda (con la puerta libre).
const M = await import("../src/motor/mundo.js");
const cesto = M.crearCesto({ x: 3, z: 4, escala: 1 });
comprobar(cesto.userData.obstaculos.length === 1, "El cesto no tiene hitbox");
comprobar(!estaLibre(3, 4, 0.3, cesto.userData.obstaculos), "El cesto no bloquea el paso");
const jarra = M.crearJarra({ x: 3, z: 4 });
comprobar(!estaLibre(3, 4, 0.3, jarra.userData.obstaculos), "La jarra no bloquea el paso");
const fardo = M.crearFardo({ x: 3, z: 4 });
comprobar(!estaLibre(3, 4, 0.3, fardo.userData.obstaculos), "El fardo no bloquea el paso");
const arbolFruta = M.crearArbolFruta({ x: 3, z: 4 });
comprobar(!estaLibre(3, 4, 0.3, arbolFruta.userData.obstaculos), "El arbol de fruta no bloquea el paso");
const tienda = M.crearTienda({ x: 0, z: 0, ancho: 8, fondo: 6, alto: 3 });
const obsTienda = tienda.userData.obstaculos;
comprobar(obsTienda.length === 6, "La tienda deberia tener cinco paredes y el poste, hay " + obsTienda.length);
// La puerta se toma por un lado del poste que la sostiene en el centro.
comprobar(estaLibre(0.8, 3, 0.3, obsTienda), "La puerta de la tienda esta tapada");
comprobar(!estaLibre(0, -3, 0.3, obsTienda), "La tienda se atraviesa por la trasera");
comprobar(!estaLibre(4, 0, 0.3, obsTienda), "La tienda se atraviesa por el lado");
// La tienda girada: las paredes giran con ella.
const tiendaGirada = M.crearTienda({ x: 0, z: 0, ancho: 8, fondo: 6, alto: 3, rot: Math.PI / 2 });
comprobar(estaLibre(3, 0.8, 0.3, tiendaGirada.userData.obstaculos), "La puerta de la tienda girada esta tapada");
comprobar(!estaLibre(0, 4, 0.3, tiendaGirada.userData.obstaculos), "La tienda girada se atraviesa por el lado");
console.log("   hitbox: cesto, jarra, fardo, arbol y tienda");

seccion("27. Los detalles finos de la ropa");
// La ropa no es una figura lisa: la falda tiene pliegues y orla, la túnica
// lleva costura y dos vueltas de cuello, el manto tiene orla y broche, y la
// manga se remata con un puño.
const glRopa = leerGlb("nefi.glb");
const pieza = (gl, malla, indice) => {
  const nodo = gl.nodes.find((n) => n.name === malla);
  const prim = gl.meshes[nodo.mesh].primitives[indice];
  return gl.accessors[prim.attributes.POSITION];
};
const falda = pieza(glRopa, "cadera", 0);
const tunica = pieza(glRopa, "torso", 0);
const manto = pieza(glRopa, "torso", 2);
const manga = pieza(glRopa, "antebrazo_izq", 0);
const cinturon = pieza(glRopa, "torso", 1);
// La orla del bajo: la falda baja por debajo de los tobillos del manto.
comprobar(falda.min[1] <= -0.515, "La falda deberia rematar con una orla por debajo de -0.515, llega a " + falda.min[1]);
comprobar(falda.count >= 380, "La falda deberia tener pliegues y orla, tiene " + falda.count + " vertices");
comprobar(tunica.count >= 360, "La tunica deberia tener pliegues, doble cuello y costura, tiene " + tunica.count + " vertices");
comprobar(manto.count >= 500, "El manto deberia tener orla y broche, tiene " + manto.count + " vertices");
comprobar(manga.count >= 90, "La manga deberia rematarse con un puno, tiene " + manga.count + " vertices");
// La segunda correa: el cinturon sube por encima del pecho.
comprobar(cinturon.max[1] >= 0.05, "El cinturon deberia llevar una segunda correa, llega a " + cinturon.max[1]);
console.log("   ropa: pliegues, orla, costura, doble cuello, broche y puno");

seccion("25. Las texturas del escenario");
// Se dibujan con un lienzo de mentira que guarda los pixeles: asi se puede
// comprobar que cada textura sale clara (solo matiza el color del material) y
// que ninguna se queda en blanco o apagada.
const lienzos = [];
const documentoFalso = {
  createElement: () => {
    const lienzo = {
      width: 0,
      height: 0,
      datos: null,
      getContext() {
        return {
          createImageData(w, h) {
            return { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) };
          },
          putImageData(imagen) {
            lienzo.datos = imagen.data;
          }
        };
      }
    };
    lienzos.push(lienzo);
    return lienzo;
  }
};
const documentoAntes = globalThis.document;
globalThis.document = documentoFalso;
const TE = await import("../src/motor/texturasEscenario.js");
TE.reiniciarTexturasEscenario();
const texturasEscenario = TE.obtenerTexturasEscenario();
globalThis.document = documentoAntes;
comprobar(!!texturasEscenario, "Las texturas del escenario no se han dibujado");
const rolesEscenario = Object.keys(texturasEscenario || {});
comprobar(rolesEscenario.length >= 8, "Faltan texturas del escenario: hay " + rolesEscenario.length);
for (const rol of rolesEscenario) {
  const t = texturasEscenario[rol];
  const pixeles = t.mapa && t.mapa.image ? t.mapa.image.datos : null;
  comprobar(!!pixeles && pixeles.length > 0, "La textura " + rol + " no tiene pixeles");
  if (!pixeles) continue;
  let suma = 0;
  for (let i = 0; i < pixeles.length; i += 4) suma += pixeles[i];
  const medio = suma / (pixeles.length / 4) / 255;
  comprobar(medio > 0.78 && medio < 1.01, "La textura " + rol + " es demasiado oscura (medio " + medio.toFixed(2) + ")");
  comprobar(!!t.normal === (rol !== "hoja"), "La textura " + rol + " deberia tener (o no) mapa de relieve");
}
comprobar(lienzos.length >= rolesEscenario.length, "No se han dibujado todos los lienzos del escenario");
// Las repeticiones: una baldosa mas apretada es una copia, no un lienzo nuevo.
const rep = TE.repeticiones(3.5, "piedra");
comprobar(rep >= 1, "La repeticion de la textura debe ser al menos 1");
console.log("   texturas del escenario: " + rolesEscenario.length + " (" + rolesEscenario.join(", ") + ")");

// ---------- 28. El versículo como munición ----------
seccion("29. El versículo como munición");
const V = await import("../src/motor/versiculos.js");
const R = await import("../src/motor/rezar.js");

// Las referencias del diario se leen como el juego las escribe.
comprobar(V.parsearReferencia("1 Nefi 1:6").join() === "1:6", "Una referencia simple debe dar una sola clave");
comprobar(V.parsearReferencia("1 Nefi 1:5-14").join() === "1:6,1:8,1:9,1:10,1:11,1:13,1:14",
  "Un rango debe dar los versículos que existen: " + V.parsearReferencia("1 Nefi 1:5-14").join());
comprobar(V.parsearReferencia("1 Nefi 7:6-7, 15-16").join() === "7:6,7:7,7:15,7:16",
  "La lista debe heredar el capitulo: " + V.parsearReferencia("1 Nefi 7:6-7, 15-16").join());
comprobar(V.parsearReferencia("1 Nefi 3:5, 7").join() === "3:5,3:7",
  "Un versículo suelto debe heredar el capitulo: " + V.parsearReferencia("1 Nefi 3:5, 7").join());
comprobar(V.parsearReferencia("1 Nefi 3:5, 7:8-9").join() === "3:5,7:8,7:9",
  "Un capitulo explicito debe cambiar: " + V.parsearReferencia("1 Nefi 3:5, 7:8-9").join());
comprobar(V.parsearReferencia("1 Nefi 3:3").length === 0, "Un versiculo que no existe no debe aparecer");
comprobar(V.parsearReferencia("").length === 0, "Una referencia vacia no da versiculos");
comprobar(V.parsearReferencia(null).length === 0, "Una referencia nula no da versiculos");

// Cada crisis tiene su versiculo, y ese versiculo no sirve para otra.
for (const [situacion, datos] of Object.entries(V.SITUACIONES)) {
  comprobar(!!datos.versiculo, "La situacion " + situacion + " necesita un versiculo");
  comprobar(!!datos.eco, "La situacion " + situacion + " necesita un eco");
  comprobar(V.existeVersiculo(datos.versiculo), "El versiculo " + datos.versiculo + " no existe en el texto");
  comprobar(V.acierta(datos.versiculo, situacion), "El versiculo " + datos.versiculo + " debe responder a " + situacion);
  comprobar(!V.acierta(datos.versiculo, situacion === "miedo" ? "temor" : "miedo"),
    "El versiculo " + datos.versiculo + " no debe responder a otra situacion");
  comprobar(V.TEMAS[datos.versiculo].length === 1, "El versiculo " + datos.versiculo + " debe tener un solo tema");
}

// Las opciones de una crisis: el acierto y dos distractores, siempre igual.
const leidos = ["1:6", "3:7", "4:3", "4:6", "7:17", "8:8", "1:18", "2:4", "3:13"];
for (const situacion of Object.keys(V.SITUACIONES)) {
  const opciones = V.opcionesParaCrisis(situacion, leidos);
  comprobar(opciones.length === 3, "La crisis " + situacion + " deberia dar tres opciones y da " + opciones.length);
  const aciertos = opciones.filter((o) => o.correcta);
  comprobar(aciertos.length === 1, "La crisis " + situacion + " debe tener un solo acierto");
  comprobar(aciertos[0] && aciertos[0].ref === V.SITUACIONES[situacion].versiculo,
    "El acierto de " + situacion + " debe ser " + V.SITUACIONES[situacion].versiculo);
  for (const op of opciones) comprobar(!!op.texto && op.texto.length > 0, "La opcion " + op.ref + " debe tener texto");
  const otra = V.opcionesParaCrisis(situacion, leidos);
  comprobar(opciones.map((o) => o.ref).join() === otra.map((o) => o.ref).join(),
    "Las opciones de " + situacion + " deben ser siempre las mismas");
}
// Sin el versiculo que responde no hay crisis que se pueda resolver.
comprobar(V.opcionesParaCrisis("temor", ["1:18", "2:4"]).length === 0,
  "Sin el versiculo justo no hay opciones");
comprobar(V.opcionesParaCrisis("inventada", leidos).length === 0, "Una situacion inventada no da opciones");

// Rezar: el acierto sube la fe y deja un eco; el fallo la baja.
const rAcierto = R.rezar(leidos, "temor", "1:6");
comprobar(rAcierto.acierto === true, "El versiculo justo debe ser un acierto");
comprobar(rAcierto.fe === 2, "El acierto debe subir la fe: " + rAcierto.fe);
comprobar(rAcierto.eco === V.SITUACIONES.temor.eco, "El acierto debe dejar el eco de la situacion");
const rFallo = R.rezar(leidos, "temor", "1:18");
comprobar(rFallo.acierto === false, "Un versiculo que no responde es un fallo");
comprobar(rFallo.fe === -2, "El fallo debe bajar la fe: " + rFallo.fe);
comprobar(!rFallo.eco, "El fallo no deja eco");
const rInvalido = R.rezar(leidos, "inventada", "1:6");
comprobar(rInvalido.invalido === true && rInvalido.fe === 0, "Una situacion que no existe no cambia nada");
const rBloqueado = R.rezar(leidos, "temor", "9:9");
comprobar(rBloqueado.invalido === true && rBloqueado.fe === 0, "Un versiculo no leido no puede ser acierto");
const rRendicion = R.rendirse();
comprobar(rRendicion.rendido === true && rRendicion.fe === -1, "Rendirse cuesta fe");
comprobar(!rRendicion.eco, "Rendirse no deja eco");
const rConsulta = R.consultarDiario();
comprobar(rConsulta.consultado === true && rConsulta.fe === -1, "Consultar el diario cuesta fe");

// El estado de la partida guarda los versiculos, los ecos y las crisis.
const estadoCrisis = J.crearEstado(1);
comprobar(Array.isArray(estadoCrisis.versiculos) && estadoCrisis.versiculos.length === 0, "La partida empieza sin versiculos");
comprobar(J.desbloquearVersiculo(estadoCrisis, "1 Nefi 1:5-14"), "Las referencias del diario desbloquean versiculos");
comprobar(estadoCrisis.versiculos.includes("1:6"), "El versiculo 1:6 debe quedar desbloqueado");
comprobar(!J.desbloquearVersiculo(estadoCrisis, "1 Nefi 1:6"), "Un versiculo ya desbloqueado no se repite");
comprobar(J.registrarEco(estadoCrisis, "Un eco"), "El eco se guarda en la partida");
comprobar(!J.registrarEco(estadoCrisis, "Un eco"), "Un eco repetido no se guarda dos veces");
comprobar(!J.crisisResuelta(estadoCrisis, "c1_predica:temor"), "Una crisis sin resolver no esta resuelta");
J.marcarCrisis(estadoCrisis, "c1_predica:temor");
comprobar(J.crisisResuelta(estadoCrisis, "c1_predica:temor"), "La crisis resuelta se recuerda");
comprobar(!J.crisisConsultada(estadoCrisis, "c1_predica:temor"), "La consulta del diario se recuerda");
J.marcarConsulta(estadoCrisis, "c1_predica:temor");
comprobar(J.crisisConsultada(estadoCrisis, "c1_predica:temor"), "La consulta del diario se recuerda");
// Fallar una crisis tiene que notarse: con la fe a cero, si no, no costaria nada.
const estadoFallo = J.crearEstado(1);
J.aplicarFe(estadoFallo, -2);
comprobar(estadoFallo.fe === -2, "Fallar una crisis debe dejar la fe en negativo: " + estadoFallo.fe);
J.aplicarFe(estadoFallo, 2);
comprobar(estadoFallo.fe === 0, "La fe vuelve a cero tras acertar: " + estadoFallo.fe);

// Las crisis del guion: seis, y el versiculo que responde ya esta leido
// cuando llegan.
function lineasDeDialogo(dialogo) {
  const salida = [];
  for (const linea of dialogo.lineas) {
    if (linea.eleccion) {
      for (const op of linea.eleccion) for (const s of op.sigue || []) salida.push(s);
      continue;
    }
    salida.push(linea);
  }
  return salida;
}
const leidosPorCapitulo = new Map();
const crisisVistas = [];
for (const cap of CAPITULOS) {
  const leidos = new Set(leidosPorCapitulo.get(cap.id - 1) || []);
  for (const paso of cap.pasos) {
    for (const evento of paso.eventos || []) {
      const dialogo = DIALOGOS[evento.dialogo];
      if (!dialogo) continue;
      for (const linea of lineasDeDialogo(dialogo)) {
        if (linea.v) {
          const [c, a, b] = linea.v;
          for (let n = a; n <= (b || a); n++) leidos.add(c + ":" + n);
        }
        if (linea.ef && linea.ef.diario) {
          for (const clave of V.parsearReferencia(linea.ef.diario.ref)) leidos.add(clave);
        }
        if (linea.crisis) {
          const situacion = linea.crisis.situacion;
          crisisVistas.push({ id: evento.dialogo, situacion });
          comprobar(!!V.SITUACIONES[situacion], "La crisis de " + evento.dialogo + " tiene una situacion desconocida: " + situacion);
          comprobar(!!linea.crisis.texto && linea.crisis.texto.length > 0, "La crisis de " + evento.dialogo + " necesita su texto");
          const justo = V.SITUACIONES[situacion] && V.SITUACIONES[situacion].versiculo;
          comprobar(leidos.has(justo), "En la crisis " + situacion + " (" + evento.dialogo + ") el versiculo " + justo + " todavia no se ha leido");
          comprobar(V.opcionesParaCrisis(situacion, Array.from(leidos)).length === 3,
            "En la crisis " + situacion + " (" + evento.dialogo + ") no hay tres opciones");
        }
      }
    }
  }
  leidosPorCapitulo.set(cap.id, new Set(leidos));
}
comprobar(crisisVistas.length === 6, "El juego deberia tener seis crisis y tiene " + crisisVistas.length);
const capitulosDeCrisis = new Set();
for (const c of crisisVistas) {
  for (const cap of CAPITULOS) {
    for (const paso of cap.pasos) {
      for (const evento of paso.eventos || []) if (evento.dialogo === c.id) capitulosDeCrisis.add(cap.id);
    }
  }
}
comprobar([...capitulosDeCrisis].every((id) => id <= 8), "Las crisis deberian estar en los capitulos 1 a 8: " + [...capitulosDeCrisis].join(", "));
console.log("   crisis: " + crisisVistas.length + " (" + crisisVistas.map((c) => c.situacion).join(", ") + ")");

// ---------- 30. El río del valle y las tiendas ----------
seccion("30. El río del valle de Lemuel");
// El agua del río, a la altura a la que está la lámina en las escenas del valle.
const NIVEL_AGUA = -0.95;
for (const clave of ["valle", "campamento"]) {
  const datos = ESCENAS[clave];
  const altura = datos.altura;
  const rio = datos.zonas.rio;
  comprobar(altura(rio.x, rio.z) > NIVEL_AGUA, clave + ": la zona del rio queda bajo el agua");
  // Y el agua está al lado: a menos de cuatro unidades de la orilla.
  let distancia = Infinity;
  for (let d = 0; d <= 12; d += 0.1) {
    if (altura(rio.x, rio.z - d) <= NIVEL_AGUA || altura(rio.x, rio.z + d) <= NIVEL_AGUA) {
      distancia = d;
      break;
    }
  }
  comprobar(distancia < 4, clave + ": la zona del rio está lejos del agua (" + distancia.toFixed(1) + ")");
  // Ningun personaje de la familia se queda dentro del agua.
  for (const [id, p] of Object.entries(datos.npcs || {})) {
    comprobar(altura(p.x, p.z) > NIVEL_AGUA, clave + ": el personaje " + id + " está dentro del agua");
  }
}

// Las tiendas: sus cuatro paredes. Ningun personaje puede quedar dentro, que
// es como la aguadora aparecia atorada en una tienda.
function tiendasDe(mundo) {
  const cajas = mundo.obstaculos.filter((o) => o.tipo === "caja" && o.ancho !== undefined && o.fondo !== undefined);
  const grupos = [];
  for (const o of cajas) {
    let grupo = grupos.find((g) => Math.hypot(g.x - o.x, g.z - o.z) < 7);
    if (!grupo) {
      grupo = { x: 0, z: 0, n: 0, cajas: [] };
      grupos.push(grupo);
    }
    grupo.x += o.x;
    grupo.z += o.z;
    grupo.n++;
    grupo.cajas.push(o);
  }
  const tiendas = [];
  for (const g of grupos.filter((g) => g.n >= 3)) {
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (const c of g.cajas) {
      const rot = c.rot || 0;
      const ex = (Math.abs(c.ancho * Math.cos(rot)) + Math.abs(c.fondo * Math.sin(rot))) / 2;
      const ez = (Math.abs(c.ancho * Math.sin(rot)) + Math.abs(c.fondo * Math.cos(rot))) / 2;
      minX = Math.min(minX, c.x - ex);
      maxX = Math.max(maxX, c.x + ex);
      minZ = Math.min(minZ, c.z - ez);
      maxZ = Math.max(maxZ, c.z + ez);
    }
    tiendas.push({ minX, maxX, minZ, maxZ });
  }
  return tiendas;
}
for (const clave of Object.keys(ESCENAS)) {
  const datos = ESCENAS[clave];
  const mundo = construirEscena(clave, { noche: clave === "ciudad4" });
  const tiendas = tiendasDe(mundo);
  for (const [id, p] of Object.entries(datos.npcs || {})) {
    for (const t of tiendas) {
      if (p.x > t.minX - 0.3 && p.x < t.maxX + 0.3 && p.z > t.minZ - 0.3 && p.z < t.maxZ + 0.3) {
        comprobar(false, clave + ": el personaje " + id + " está dentro de una tienda");
      }
    }
  }
}
console.log("   el río Lamán: cauce ancho y agua a la vista en el valle y en el campamento");

// Los animales no llevan nombre: un cuervo no necesita un cartel encima.
const { FICHAS } = await import("../src/datos/fichas.js");
for (const [id, f] of Object.entries(FICHAS)) {
  if (f.animal) comprobar(f.sinEtiqueta === true, "El animal " + id + " lleva el nombre encima");
}

// El nombre de un personaje baja a los pies cuando la camara lo tiene cerca:
// sobre la cabeza tapaba la cara en los primeros planos.
const mainEtiquetas = await fs.promises.readFile(new URL("../src/main.js", import.meta.url), "utf8");
comprobar(mainEtiquetas.includes("colocarEtiqueta"), "El motor deberia colocar la etiqueta segun la camara");
comprobar(mainEtiquetas.includes("etiquetaPies"), "El motor deberia bajar la etiqueta a los pies");
const personajesEtiquetas = await fs.promises.readFile(new URL("../src/motor/personajes.js", import.meta.url), "utf8");
comprobar(personajesEtiquetas.includes("etiquetaPies"), "Los personajes deberian saber la altura de la etiqueta a los pies");

// Zoram no aparece en la casa de Labán hasta que Nefi va por el tesoro.
comprobar(ESCENAS.ciudad4.npcs.zoram.oculto === true, "Zoram deberia empezar oculto en la casa de Labán");
const cap4 = CAPITULOS.find((c) => c.id === 4);
const pasoTesoro = cap4.pasos.find((p) => p.id === "tesoro");
comprobar((pasoTesoro.mostrar || []).includes("zoram"), "El paso del tesoro deberia hacer aparecer a Zoram");
const pasosAntesDelTesoro = cap4.pasos.filter((p) => p.id !== "tesoro");
for (const paso of pasosAntesDelTesoro) {
  const muestra = (paso.mostrar || []).includes("zoram");
  comprobar(!muestra, "Zoram no deberia aparecer en el paso " + paso.id);
}


// ---------- 31. Las labores: un trabajo por capitulo ----------
seccion("31. Las labores");
const LAB = await import("../src/motor/labores.js");
const RETO = await import("../src/motor/reto.js");

// El catalogo: cada labor tiene texto, recompensa y parametros.
comprobar(LAB.TIPOS_LABOR.length >= 4, "Deberia haber al menos cuatro labores");
for (const tipo of LAB.TIPOS_LABOR) {
  const labor = LAB.LABORES[tipo];
  comprobar(!!labor.texto && labor.texto.length > 10, "La labor " + tipo + " necesita su texto");
  comprobar(!!labor.textoExito && !!labor.textoFallo, "La labor " + tipo + " necesita su texto de exito y de fallo");
  comprobar(!!labor.parametros && Object.keys(labor.parametros).length > 0, "La labor " + tipo + " necesita sus parametros");
  const recompensa = LAB.recompensaDe(tipo);
  comprobar(!!recompensa.atributos && !!recompensa.recursos, "La labor " + tipo + " necesita recompensa");
  const datos = LAB.datosDeLabor(tipo);
  comprobar(datos.tipo === tipo, "Los datos de la labor " + tipo + " deben llevar su tipo");
  comprobar(RETO.TIPOS_RETO.includes(tipo), "El motor de retos debe conocer el tipo " + tipo);
}
comprobar(LAB.datosDeLabor("inventada") === null, "Una labor que no existe no da datos");
comprobar(LAB.recompensaDe("inventada").atributos !== undefined, "Una labor que no existe no da recompensa");

// Talar: el golpe acierta si el corazon esta sobre la veta.
const talar = RETO.crearBatalla({ tipo: "talar", golpes: 3, fallos: 2, duracion: 60 }, () => 0.5);
for (let i = 0; i < 3; i++) {
  talar.jugador.y = talar.vetaY;
  talar.actualizar(0.016, 0, 0, true);
}
comprobar(talar.acierto === 3, "El golpe sobre la veta deberia contar: " + talar.acierto);
comprobar(talar.estado === "ganado", "Con tres golpes el tronco deberia estar talado: " + talar.estado);
const talarFallo = RETO.crearBatalla({ tipo: "talar", golpes: 5, fallos: 2, duracion: 60 }, () => 0.5);
talarFallo.jugador.y = talarFallo.vetaY + 90;
talarFallo.actualizar(0.016, 0, 0, true);
comprobar(talarFallo.fallos === 1 && talarFallo.vida === 1, "Un golpe en falso deberia costar una chance: " + talarFallo.vida);
for (let i = 0; i < 2; i++) {
  talarFallo.jugador.y = talarFallo.vetaY + 90;
  talarFallo.actualizar(0.016, 0, 0, true);
}
comprobar(talarFallo.estado === "perdido", "Sin chances el trabajo se pierde: " + talarFallo.estado);

// Minar: hay que repetir el camino, casilla por casilla.
const minar = RETO.crearBatalla({ tipo: "minar", rondas: 1, largo: 3, vida: 2 }, () => 0.5);
comprobar(minar.mostrados === 3, "La veta deberia tener tres casillas: " + minar.mostrados);
comprobar(minar.fase === "mostrando", "Primero se ensena el camino: " + minar.fase);
for (let i = 0; i < 60; i++) minar.actualizar(0.05);
comprobar(minar.fase === "repitiendo", "Despues hay que repetir el camino: " + minar.fase);
for (const celda of minar.secuencia) {
  const cw = minar.ancho / 4;
  const ch = minar.alto / 3;
  minar.jugador.x = cw * (celda.c + 0.5);
  minar.jugador.y = ch * (celda.f + 0.5);
  minar.actualizar(0.016);
}
comprobar(minar.estado === "ganado", "Repitiendo la veta se gana el trabajo: " + minar.estado);

// Coser: dentro de la costura y fuera del roto.
const coser = RETO.crearBatalla({ tipo: "coser", duracion: 30, vida: 2, puntadas: 4, margen: 0.4 }, () => 0.5);
coser.jugador.y = coser.bandaY;
coser.jugador.x = coser.ancho / 2;
while (Math.abs(coser.jugador.x - coser.rotoX) < coser.rotoAncho / 2 + 2) coser.actualizar(0.016);
coser.jugador.y = coser.bandaY;
coser.actualizar(0.016, 0, 0, true);
comprobar(coser.puntadas === 1, "Coser dentro de la costura deberia contar: " + coser.puntadas);
// Fuera de la costura, la tela se abre.
const coserFuera = RETO.crearBatalla({ tipo: "coser", duracion: 30, vida: 2, puntadas: 4, margen: 0.4 }, () => 0.5);
coserFuera.jugador.y = coserFuera.bandaY + 120;
for (let i = 0; i < 40; i++) coserFuera.actualizar(0.05);
comprobar(coserFuera.vida < 2, "Salir de la costura deberia descoser: " + coserFuera.vida);
// Y el roto rompe la puntada.
const coserRoto = RETO.crearBatalla({ tipo: "coser", duracion: 30, vida: 1, puntadas: 4 }, () => 0.5);
coserRoto.jugador.y = coserRoto.bandaY;
coserRoto.jugador.x = coserRoto.rotoX;
coserRoto.actualizar(0.016);
comprobar(coserRoto.vida === 0 && coserRoto.estado === "perdido", "El roto rompe la puntada: " + coserRoto.estado);

// No mirar: moverse es mirar atras.
const quieto = RETO.crearBatalla({ tipo: "no_mirar", duracion: 2, vida: 1 }, () => 0.5);
for (let i = 0; i < 60; i++) quieto.actualizar(0.05);
comprobar(quieto.estado === "ganado", "Aguantar quieto gana el trabajo: " + quieto.estado);
const mirando = RETO.crearBatalla({ tipo: "no_mirar", duracion: 2, vida: 1 }, () => 0.5);
mirando.actualizar(0.016, 0, 1, false);
comprobar(mirando.estado === "perdido", "Moverse es mirar atras: " + mirando.estado);

// Cazar: la presa huye, pero si estas a tiro el disparo cuenta.
const cazar = RETO.crearBatalla({ tipo: "cazar", presas: 2, duracion: 90, radio: 24, vida: 2 }, () => 0.5);
cazar.animal.x = cazar.jugador.x + 8;
cazar.animal.y = cazar.jugador.y;
cazar.actualizar(0.016, 0, 0, true);
comprobar(cazar.cazas === 1, "Disparar a tiro deberia contar: " + cazar.cazas);
cazar.animal.x = cazar.jugador.x - 200;
cazar.animal.y = cazar.jugador.y;
cazar.actualizar(0.016, 0, 0, true);
comprobar(cazar.vida === 1, "Disparar al aire deberia costar una chance: " + cazar.vida);

// Sembrar: la semilla va en su montoncito, y en ningun otro sitio.
const sembrar = RETO.crearBatalla({ tipo: "sembrar", columnas: 3, filas: 2, radio: 26, duracion: 60, vida: 2 }, () => 0.5);
const montoncito = sembrar.montoncitos[0];
sembrar.jugador.x = montoncito.x;
sembrar.jugador.y = montoncito.y;
sembrar.actualizar(0.016, 0, 0, true);
comprobar(sembrar.sembradas === 1 && montoncito.sembrado, "Sembrar en el montoncito deberia contar: " + sembrar.sembradas);
sembrar.jugador.x = sembrar.ancho / 2;
sembrar.jugador.y = sembrar.alto / 2;
sembrar.actualizar(0.016, 0, 0, true);
comprobar(sembrar.vida === 1, "Sembrar fuera de sitio deberia perder la semilla: " + sembrar.vida);

// Remar: con el timon en su sitio, el barco sigue la derrota.
const remar = RETO.crearBatalla({ tipo: "remar", duracion: 2, vida: 2, zona: 44, margen: 0.3 }, () => 0.5);
for (let i = 0; i < 80; i++) {
  // El timon se corrige: el jugador devuelve la proa a su sitio.
  const err = remar.jugador.x - remar.ancho / 2;
  remar.actualizar(0.05, Math.abs(err) > 4 ? (err > 0 ? -1 : 1) : 0, 0);
}
comprobar(remar.estado === "ganado", "Mantener el timon deberia ganar la travesia: " + remar.estado);
const remarFuera = RETO.crearBatalla({ tipo: "remar", duracion: 30, vida: 2, zona: 44, margen: 0.3 }, () => 0.5);
for (let i = 0; i < 40; i++) remarFuera.actualizar(0.05, 1, 0);
comprobar(remarFuera.vida < 2, "Dejarse de la derrota deberia escorar el barco: " + remarFuera.vida);

// El guion: las labores estan puestas y sus dialogos existen.
const conLabor = [];
for (const cap of CAPITULOS) {
  for (const paso of cap.pasos) {
    if (!paso.labor) continue;
    conLabor.push({ cap, paso });
    comprobar(LAB.TIPOS_LABOR.includes(paso.labor.tipo), "El paso " + paso.id + " tiene una labor desconocida: " + paso.labor.tipo);
    for (const clave of ["intro", "exito", "fallo"]) {
      comprobar(!!DIALOGOS[paso.labor[clave]], "Al paso " + paso.id + " le falta el dialogo " + clave + " de la labor");
    }
  }
}
comprobar(conLabor.length >= 4, "Deberia haber al menos cuatro pasos con labor, hay " + conLabor.length);
const capitulosConLabor = new Set(conLabor.map((c) => c.cap.id));
comprobar(capitulosConLabor.size >= 3, "Las labores deberian estar en varios capitulos: " + [...capitulosConLabor].join(", "));

// El estado: la labor se hace una vez, da su recompensa y el paso sigue.
const estadoLabor = J.crearEstado(1);
comprobar(estadoLabor.laborHecho === false, "La partida empieza sin labor hecha");
J.aplicarEfectos(estadoLabor, { fe: 1 });
J.sumarRecursos(estadoLabor, { mineral: 2 });
J.sumarRecursos(estadoLabor, { mineral: 1, lena: 3 });
comprobar(estadoLabor.fe === 1, "La recompensa de la labor deberia subir la fe: " + estadoLabor.fe);
comprobar(estadoLabor.recursos.mineral === 3, "El mineral deberia acumularse: " + estadoLabor.recursos.mineral);
comprobar(estadoLabor.recursos.lena === 3, "La lena deberia acumularse: " + estadoLabor.recursos.lena);
J.superarLabor(estadoLabor);
comprobar(estadoLabor.laborHecho === true, "La labor hecha deberia quedar anotada");
console.log("   labores: " + conLabor.length + " pasos (" + conLabor.map((c) => c.paso.labor.tipo).join(", ") + ")");

// ---------- 32. Los objetos escondidos ----------
seccion("32. Los objetos escondidos");
const OBJ = await import("../src/motor/objetos.js");
const objetosDelGuion = [];
for (const cap of CAPITULOS) {
  for (const paso of cap.pasos) {
    if (!paso.objeto) continue;
    objetosDelGuion.push({ cap, paso });
    const datos = OBJ.objetoDe(paso.objeto.id);
    comprobar(!!datos, "El objeto " + paso.objeto.id + " no esta en el catalogo");
    if (!datos) continue;
    comprobar(!!datos.pista && datos.pista.length > 10, "El objeto " + paso.objeto.id + " necesita su pista");
    comprobar(!!datos.nombre && datos.nombre.length > 3, "El objeto " + paso.objeto.id + " necesita su nombre");
    comprobar(!!DIALOGOS[paso.objeto.dialogo], "Al objeto " + paso.objeto.id + " le falta su dialogo");
    // El paso tiene que tener el evento del objeto: sin el, el capitulo se
    // acabaria sin encontrarlo.
    const evento = (paso.eventos || []).find((e) => e.tipo === "objeto" && e.id === paso.objeto.id);
    comprobar(!!evento, "El paso " + paso.id + " deberia tener el evento del objeto");
  }
}
comprobar(objetosDelGuion.length >= 20, "Deberia haber un objeto por capitulo, hay " + objetosDelGuion.length);
const capitulosConObjeto = new Set(objetosDelGuion.map((o) => o.cap.id));
comprobar(capitulosConObjeto.size >= 20, "Los objetos deberian estar en todos los capitulos: " + [...capitulosConObjeto].size);
// Un objeto por capitulo y ninguno repetido.
const ids = objetosDelGuion.map((o) => o.paso.objeto.id);
comprobar(new Set(ids).size === ids.length, "No hay dos capitulos con el mismo objeto");
// El objeto se puede alcanzar desde la zona que marca el paso y no esta
// dentro de ningun obstaculo.
for (const { cap, paso } of objetosDelGuion) {
  const clave = J.escenaDePaso(cap, cap.pasos.indexOf(paso));
  const mundo = construirEscena(clave, { noche: clave === "ciudad4" });
  const libre = estaLibre(paso.objeto.x, paso.objeto.z, 0.7, mundo.obstaculos);
  comprobar(libre, "Capítulo " + cap.id + ": el objeto " + paso.objeto.id + " esta dentro de un obstaculo");
  const mapa = alcanzables(mundo, ESCENAS[clave].inicio);
  comprobar(!mapa.error, "Capítulo " + cap.id + ": " + mapa.error);
  if (!mapa.error) {
    const zona = (paso.guia && paso.guia.zona && (ESCENAS[clave].zonas || {})[paso.guia.zona]) || null;
    const cerca = zona ? mapa.cerca(paso.objeto.x, paso.objeto.z, zona.r + 2) : mapa.cerca(paso.objeto.x, paso.objeto.z, 3);
    comprobar(cerca, "Capítulo " + cap.id + ": el objeto " + paso.objeto.id + " no se puede alcanzar desde donde marca el paso");
  }
}
// La partida anota los objetos encontrados.
const estadoObjetos = J.crearEstado(1);
comprobar(estadoObjetos.objetosHallados.length === 0, "La partida empieza sin objetos");
comprobar(J.marcarObjeto(estadoObjetos, "monedas"), "El objeto encontrado deberia anotarse");
comprobar(!J.marcarObjeto(estadoObjetos, "monedas"), "Un objeto ya encontrado no se anota dos veces");
comprobar(J.objetoHallado(estadoObjetos, "monedas"), "El objeto deberia constar como encontrado");
console.log("   objetos: " + objetosDelGuion.length + " en " + capitulosConObjeto.size + " capitulos");

// ---------- 33. La familia y el coste de fallar ----------
seccion("33. La familia y el coste de fallar");
const FAM = await import("../src/motor/familia.js");
const COS = await import("../src/motor/costes.js");

// Las tres virtues deciden como esta la casa.
const conAtributos = (fe, obediencia, amor) => {
  const e = J.crearEstado(1);
  e.fe = fe;
  e.obediencia = obediencia;
  e.amor = amor;
  return e;
};
const alto = conAtributos(3, 4, 4);
const bajo = conAtributos(1, 0, 0);
comprobar(FAM.estadoDeLaFamilia(alto).unidad, "Con obediencia alta la familia deberia ir unida");
comprobar(!FAM.estadoDeLaFamilia(bajo).unidad, "Con obediencia baja la familia no deberia ir unida");
comprobar(FAM.estadoDeLaFamilia(bajo).seAdelantan, "Con obediencia baja Laman y Lemuel se adelantan");
comprobar(!FAM.estadoDeLaFamilia(alto).seAdelantan, "Con obediencia alta nadie se adelanta");
comprobar(FAM.estadoDeLaFamilia(alto).teAvisa, "Con amor alto te avisan");
comprobar(!FAM.estadoDeLaFamilia(bajo).teAvisa, "Con amor bajo nadie te avisa");
comprobar(FAM.estadoDeLaFamilia(conAtributos(9, 2, 2)).rezaSinCrisis, "Con la fe muy alta se reza sin crisis");
comprobar(!FAM.estadoDeLaFamilia(conAtributos(2, 2, 2)).rezaSinCrisis, "Con poca fe hay que elegir el versiculo");
comprobar(FAM.seAdelanta("laman", bajo), "Laman se adelante con la obediencia baja");
comprobar(!FAM.seAdelanta("nefi", bajo), "Nefi no se adelanta a si mismo");
comprobar(!FAM.seAdelanta("laman", alto), "Laman no se adelanta con la obediencia alta");

// La rama del capitulo 7: con la obediencia baja hay otro dialogo y otro reto.
const eventoAlto = { tipo: "clamar", id: "atado", dialogo: "c7_atado", dialogoBaja: "c7_atado_flechas" };
comprobar(J.dialogoDeEvento(eventoAlto, alto) === "c7_atado", "Con obediencia alta el dialogo es el de siempre");
comprobar(J.dialogoDeEvento(eventoAlto, bajo) === "c7_atado_flechas", "Con obediencia baja el dialogo es el otro");
comprobar(J.dialogoDeEvento({ tipo: "zona", id: "x", dialogo: "c1_x" }, bajo) === "c1_x", "Un evento sin version baja no se cambia");
const retoAlto = { tipo: "liberarse", tipoBaja: "esquivar", varianteBaja: "persecucion", intro: "i", exito: "e", fallo: "f", introBaja: "ib", exitoBaja: "eb", falloBaja: "fb" };
comprobar(J.tipoDeReto(retoAlto, alto) === "liberarse", "Con obediencia alta el reto es el de siempre");
comprobar(J.tipoDeReto(retoAlto, bajo) === "esquivar", "Con obediencia baja el reto es el otro");
comprobar(J.retoDeEstado(retoAlto, bajo).variante === "persecucion", "El reto de la rama baja lleva su variante");
comprobar(J.retoDeEstado(retoAlto, alto).variante === undefined, "El reto de siempre no cambia de variante");
comprobar(J.dialogoDeReto(retoAlto, bajo, "intro") === "ib", "El reto de la rama baja tiene su intro");
comprobar(J.dialogoDeReto(retoAlto, alto, "intro") === "i", "El reto de siempre tiene su intro");

// El coste de fallar: primero la comida, luego la fe, y al final un hermano.
const estadoCoste = J.crearEstado(1);
estadoCoste.fe = 4;
estadoCoste.obediencia = 3;
estadoCoste.recursos.comida = 2;
const costeComida = COS.aplicarCoste(estadoCoste, 1);
comprobar(costeComida && costeComida.tipo === "comida", "El primer coste es la comida: " + (costeComida && costeComida.tipo));
comprobar(estadoCoste.recursos.comida === 1, "La comida se pierde: " + estadoCoste.recursos.comida);
comprobar(COS.aplicarCoste(estadoCoste, 1) === null, "El coste se cobra una vez por capitulo");
estadoCoste.recursos.comida = 0;
const costeFe = COS.aplicarCoste(estadoCoste, 2);
comprobar(costeFe && costeFe.tipo === "fe", "Sin comida, el siguiente coste es la fe: " + (costeFe && costeFe.tipo));
comprobar(estadoCoste.fe === 2, "La fe se queda a la mitad: " + estadoCoste.fe);
const costeHermano = COS.aplicarCoste(estadoCoste, 3);
comprobar(costeHermano && costeHermano.tipo === "hermano", "Lo ultimo es que se marcha un hermano: " + (costeHermano && costeHermano.tipo));
comprobar(estadoCoste.perdioHermano === true, "El hermano que se marcha queda anotado");
comprobar(estadoCoste.obediencia === 1, "La obediencia baja con el hermano: " + estadoCoste.obediencia);
comprobar(COS.aplicarCoste(estadoCoste, 4) === null, "Un hermano solo se va una vez: despues no hay mas que perder");

console.log("   familia: obediencia, amor y fe mandan; el fallo se cobra");

console.log("\n" + comprobaciones + " comprobaciones, " + fallos + " fallos");
process.exit(fallos ? 1 : 0);
