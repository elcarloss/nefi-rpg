// Lógica pura del juego (sin three.js): pasos, eventos, efectos y validación del guion.
import { CAPITULOS, DIALOGOS, OBJETOS } from "./datos/guion.js";
import { FICHAS } from "./datos/fichas.js";
import { TIPOS_RETO, VARIANTES_ESQUIVAR } from "./motor/reto.js";
import { desbloquearVersiculos as desbloquearRefs, SITUACIONES } from "./motor/versiculos.js";
import { validarLabor } from "./motor/labores.js";
import { TIPOS_OBJETO } from "./motor/objetos.js";
import { estadoDeLaFamilia } from "./motor/familia.js";
import { ESCENAS } from "./datos/mapa.js";

export { OBJETOS };

export const ATRIBUTOS = ["fe", "obediencia", "amor"];

export function crearEstado(capitulo = 1) {
  return {
    version: 1,
    capitulo,
    paso: 0,
    progreso: 0,
    eventosHechos: [],
    oracionesHechas: [],
    fe: 0,
    obediencia: 0,
    amor: 0,
    inventario: [],
    diario: [],
    // El trabajo del capitulo: se hace una vez y da su recompensa.
    laborHecho: false,
    // Los objetos escondidos que ya has encontrado, uno por capitulo.
    objetosHallados: [],
    // Los capitulos en los que ya has pagado un coste por fallar.
    penalizaciones: [],
    // Si un hermano se ha ido por el coste de fallar.
    perdioHermano: false,
    // Lo que se lleva de las labores: leña, mineral, agua, semillas y comida.
    recursos: { lena: 0, mineral: 0, agua: 0, semillas: 0, comida: 0 },
    // Los versículos que el jugador ya ha leído: son la munición de las crisis.
    versiculos: [],
    // Las frases que el juego te repite cuando ganas una crisis.
    ecos: [],
    // Las crisis ya resueltas y las que ya se consultaron en el diario.
    crisisHechas: [],
    crisisConsultadas: [],
    // La ropa que lleva Nefi (las ropas de Labán en el capítulo 4); null = la suya.
    aspecto: null,
    // Un paso con reto no se completa hasta que el jugador lo supera.
    retoSuperado: false,
    terminado: false
  };
}

export function capituloDe(estado) {
  if (!estado) return null;
  return CAPITULOS.find((c) => c.id === estado.capitulo) || null;
}

// El libro del que viene un capítulo: "1 Nefi 3" y "1 Nefi 2 y 3:1-8" son del
// libro "1 Nefi".
export function libroDe(capitulo) {
  const cita = String((capitulo && capitulo.cita) || "");
  const m = /^(.*?)\s+\d/.exec(cita);
  return m ? m[1].trim() : "";
}

// Los capítulos agrupados por libro, en el orden en que aparecen. El menú
// principal muestra los libros; los capítulos se ven al entrar en uno.
export function librosDe(capitulos) {
  const grupos = new Map();
  for (const c of capitulos) {
    const nombre = libroDe(c);
    if (!grupos.has(nombre)) grupos.set(nombre, []);
    grupos.get(nombre).push(c);
  }
  return Array.from(grupos, ([nombre, caps]) => ({ nombre, capitulos: caps }));
}

// La escena de un paso es la última que se haya indicado hasta ese paso.
export function escenaDePaso(capitulo, indice) {
  if (!capitulo) return null;
  let escena = capitulo.escena;
  for (let i = 0; i <= indice && i < capitulo.pasos.length; i++) {
    if (capitulo.pasos[i].escena) escena = capitulo.pasos[i].escena;
  }
  return escena;
}

export function pasoActual(estado) {
  const cap = capituloDe(estado);
  if (!cap || estado.terminado) return null;
  return cap.pasos[estado.paso] || null;
}

export function claveEvento(tipo, id) {
  return tipo + ":" + id;
}

export function buscarEvento(estado, tipo, id) {
  const paso = pasoActual(estado);
  if (!paso) return null;
  const clave = claveEvento(tipo, id);
  const evento = (paso.eventos || []).find((e) => claveEvento(e.tipo, e.id) === clave);
  if (!evento) return null;
  if (estado.eventosHechos.includes(clave)) return null;
  return { paso, evento, clave };
}

export function marcarEvento(estado, clave) {
  if (!estado.eventosHechos.includes(clave)) estado.eventosHechos.push(clave);
}

export function aplicarEfectos(estado, ef) {
  const cambios = [];
  if (!ef) return cambios;
  for (const a of ATRIBUTOS) {
    if (typeof ef[a] === "number" && ef[a] !== 0) {
      estado[a] = Math.max(0, estado[a] + ef[a]);
      cambios.push(a);
    }
  }
  if (ef.objeto && !estado.inventario.includes(ef.objeto)) {
    estado.inventario.push(ef.objeto);
    cambios.push("objeto:" + ef.objeto);
  }
  if (ef.aspecto) {
    estado.aspecto = { tunica: ef.aspecto.tunica, manto: ef.aspecto.manto };
    cambios.push("aspecto");
  }
  if (ef.quitarObjeto) {
    if (estado.inventario.includes(ef.quitarObjeto)) {
      estado.inventario = estado.inventario.filter((o) => o !== ef.quitarObjeto);
      cambios.push("quitar:" + ef.quitarObjeto);
    }
  }
  if (ef.diario) {
    const yaEsta = estado.diario.some((d) => d.ref === ef.diario.ref && d.texto === ef.diario.texto);
    if (!yaEsta) {
      estado.diario.push({ ref: ef.diario.ref, texto: ef.diario.texto });
      cambios.push("diario");
    }
  }
  return cambios;
}

// Marca el evento como hecho y devuelve cuánto suma al progreso del paso.
// Devuelve null si ese evento no es del paso actual o ya estaba hecho: cada
// personaje o zona cuenta una sola vez por paso.
export function registrarEvento(estado, tipo, id) {
  const encontrado = buscarEvento(estado, tipo, id);
  if (!encontrado) return null;
  marcarEvento(estado, encontrado.clave);
  return encontrado.evento.suma === undefined ? 1 : encontrado.evento.suma;
}

// La ropa que lleva Nefi. Las ropas de Labán (el aspecto que fija el guion en
// el capítulo 4) se conservan durante ese capítulo, aunque se guarde y se
// continue la partida; a partir del capítulo 5 Nefi vuelve a llevar la suya.
export function aspectoDe(estado) {
  if (!estado || estado.capitulo !== 4) return null;
  const a = estado.aspecto;
  if (!a || typeof a.tunica !== "number" || typeof a.manto !== "number") return null;
  return { tunica: a.tunica, manto: a.manto };
}

// Los eventos del paso ya están hechos (el reto, si lo hay, sigue pendiente).
export function eventosCompletos(estado) {
  const paso = pasoActual(estado);
  if (!paso) return false;
  return estado.progreso >= (paso.requeridos || 1);
}

export function pasoCompletado(estado) {
  const paso = pasoActual(estado);
  if (!paso || !eventosCompletos(estado)) return false;
  // Un reto o una labor pendientes detienen el paso: no se pasa de capitulo
  // sin haberlos superado.
  if (paso.reto && estado.retoSuperado !== true) return false;
  if (paso.labor && estado.laborHecho !== true) return false;
  return true;
}

export function superarReto(estado) {
  estado.retoSuperado = true;
}

// La labor del paso esta hecha: se da la recompensa y el paso puede seguir.
export function superarLabor(estado) {
  estado.laborHecho = true;
}

// Lo que se lleva de una labor.
export function sumarRecursos(estado, recursos) {
  if (!estado || !recursos) return;
  if (!estado.recursos || typeof estado.recursos !== "object") estado.recursos = {};
  for (const [clave, cantidad] of Object.entries(recursos)) {
    const n = Number(cantidad);
    if (!Number.isFinite(n) || n === 0) continue;
    estado.recursos[clave] = (estado.recursos[clave] || 0) + n;
  }
}

export function avanzarPaso(estado) {
  const cap = capituloDe(estado);
  if (!cap) return true;
  estado.paso += 1;
  estado.progreso = 0;
  estado.eventosHechos = [];
  estado.retoSuperado = false;
  estado.laborHecho = false;
  if (estado.paso >= cap.pasos.length) {
    estado.terminado = true;
    return true;
  }
  return false;
}

export function reiniciarPaso(estado) {
  estado.progreso = 0;
  estado.eventosHechos = [];
  estado.retoSuperado = false;
  estado.laborHecho = false;
}

export function totalPasos(estado) {
  const cap = capituloDe(estado);
  return cap ? cap.pasos.length : 0;
}

// ---------- Diálogos ----------
export function obtenerDialogo(id) {
  return DIALOGOS[id] || null;
}

export function referenciaDe(v) {
  if (!v || v.length < 2) return "";
  const [c, a, b] = v;
  return b ? `1 Nefi ${c}:${a}-${b}` : `1 Nefi ${c}:${a}`;
}

export function textoDeLinea(linea, versiculos) {
  if (linea.t) return linea.t;
  if (linea.v && versiculos) {
    const [c, a, b] = linea.v;
    const lista = versiculos[String(c)] || {};
    const partes = [];
    for (let n = a; n <= (b || a); n++) {
      if (lista[n]) partes.push(lista[n]);
    }
    if (partes.length) return partes.join(" ");
  }
  return "";
}

export function opcionesDe(linea) {
  return linea.eleccion || [];
}

// ---------- La familia en el guion ----------

// El dialogo del evento: con la obediencia baja hay otra version de la escena.
export function dialogoDeEvento(evento, estado) {
  if (!evento) return null;
  if (evento.dialogoBaja && !estadoDeLaFamilia(estado).unidad) return evento.dialogoBaja;
  return evento.dialogo || null;
}

// El tipo del reto: con la obediencia baja el reto es otro.
export function tipoDeReto(reto, estado) {
  if (!reto) return null;
  if (reto.tipoBaja && !estadoDeLaFamilia(estado).unidad) return reto.tipoBaja;
  return reto.tipo || null;
}

// El reto que toca en este estado, con su tipo y su variante.
export function retoDeEstado(reto, estado) {
  if (!reto) return null;
  const datos = Object.assign({}, reto);
  datos.tipo = tipoDeReto(reto, estado);
  if (reto.tipoBaja && datos.tipo === reto.tipoBaja && reto.varianteBaja) datos.variante = reto.varianteBaja;
  return datos;
}

// El dialogo del reto (intro, exito o fallo): con la obediencia baja hay otro.
export function dialogoDeReto(reto, estado, clave) {
  if (!reto) return null;
  if (reto[clave + "Baja"] && !estadoDeLaFamilia(estado).unidad) return reto[clave + "Baja"];
  return reto[clave] || null;
}

// ---------- Versículos y crisis ----------

// El coste de una crisis puede dejar la fe por debajo de cero: si no, al
// principio de la partida, con la fe a cero, fallar no costaría nada.
export function aplicarFe(estado, delta) {
  if (!estado || typeof delta !== "number" || delta === 0) return;
  estado.fe = (estado.fe || 0) + delta;
}

// Los versículos que el jugador lleva leídos. Las partidas guardadas antes de
// esta mecánica no tienen el campo: se devuelve la lista vacía.
export function versiculosDe(estado) {
  return estado && Array.isArray(estado.versiculos) ? estado.versiculos : [];
}

// Se desbloquean los versículos que cubre una referencia. Devuelve si ha
// entrado alguno nuevo.
export function desbloquearVersiculo(estado, ref) {
  if (!estado) return false;
  if (!Array.isArray(estado.versiculos)) estado.versiculos = [];
  const antes = estado.versiculos.length;
  estado.versiculos = desbloquearRefs(ref, estado.versiculos);
  return estado.versiculos.length !== antes;
}

// El objeto escondido del capitulo, cuando se encuentra.
export function marcarObjeto(estado, id) {
  if (!estado || !id) return false;
  if (!Array.isArray(estado.objetosHallados)) estado.objetosHallados = [];
  if (estado.objetosHallados.includes(id)) return false;
  estado.objetosHallados.push(id);
  return true;
}

export function objetoHallado(estado, id) {
  return !!(estado && Array.isArray(estado.objetosHallados) && estado.objetosHallados.includes(id));
}

// El eco que se gana al acertar una crisis: una frase que el juego repite.
export function registrarEco(estado, eco) {
  if (!estado || !eco) return false;
  if (!Array.isArray(estado.ecos)) estado.ecos = [];
  if (estado.ecos.includes(eco)) return false;
  estado.ecos.push(eco);
  return true;
}

export function crisisResuelta(estado, id) {
  return !!(estado && Array.isArray(estado.crisisHechas) && estado.crisisHechas.includes(id));
}

export function marcarCrisis(estado, id) {
  if (!estado || !id) return;
  if (!Array.isArray(estado.crisisHechas)) estado.crisisHechas = [];
  if (!estado.crisisHechas.includes(id)) estado.crisisHechas.push(id);
}

// Consultar el diario en una crisis solo se permite una vez.
export function crisisConsultada(estado, id) {
  return !!(estado && Array.isArray(estado.crisisConsultadas) && estado.crisisConsultadas.includes(id));
}

export function marcarConsulta(estado, id) {
  if (!estado || !id) return;
  if (!Array.isArray(estado.crisisConsultadas)) estado.crisisConsultadas = [];
  if (!estado.crisisConsultadas.includes(id)) estado.crisisConsultadas.push(id);
}

// ---------- Validación del guion ----------
export function validarGuion(versiculos) {
  const errores = [];
  const aviso = (m) => errores.push(m);
  const idsCap = new Set();
  for (const cap of CAPITULOS) {
    if (idsCap.has(cap.id)) aviso(`Capítulo duplicado: ${cap.id}`);
    idsCap.add(cap.id);
    if (!cap.titulo || !cap.cita || !cap.intro) aviso(`Capítulo ${cap.id}: falta título, cita o intro`);
    if (!Array.isArray(cap.pasos) || !cap.pasos.length) {
      aviso(`Capítulo ${cap.id}: sin pasos`);
      continue;
    }
    const idsPaso = new Set();
    let escenaActual = cap.escena;
    for (const paso of cap.pasos) {
      if (!paso.id) aviso(`Capítulo ${cap.id}: paso sin id`);
      if (idsPaso.has(paso.id)) aviso(`Capítulo ${cap.id}: paso duplicado ${paso.id}`);
      idsPaso.add(paso.id);
      if (!paso.objetivo) aviso(`Capítulo ${cap.id}, paso ${paso.id}: sin objetivo`);
      if (paso.escena) escenaActual = paso.escena;
      const escena = escenaActual;
      const datos = ESCENAS[escena];
      if (!datos) {
        aviso(`Capítulo ${cap.id}, paso ${paso.id}: escena desconocida ${escena}`);
        continue;
      }
      const eventos = paso.eventos || [];
      if (!eventos.length) aviso(`Capítulo ${cap.id}, paso ${paso.id}: sin eventos`);
      const sumaTotal = eventos.reduce((a, e) => a + (e.suma === undefined ? 1 : e.suma), 0);
      if (sumaTotal < (paso.requeridos || 1)) {
        aviso(`Capítulo ${cap.id}, paso ${paso.id}: los eventos no alcanzan para los requeridos`);
      }
      for (const e of eventos) {
        if (!["zona", "hablar", "oracion", "clamar", "objeto"].includes(e.tipo)) aviso(`Paso ${paso.id}: tipo de evento inválido ${e.tipo}`);
        if (e.tipo === "objeto") {
          // El objeto escondido tiene que estar en este paso y en su sitio.
          if (!paso.objeto) aviso(`Paso ${paso.id}: el evento "objeto" necesita el objeto del paso`);
          else if (paso.objeto.id !== e.id) aviso(`Paso ${paso.id}: el evento "objeto" ${e.id} no coincide con el objeto ${paso.objeto.id}`);
        }
        // "clamar" no necesita un destino: es la oración de Nefi mientras está
        // atado. "objeto" tampoco: su sitio está en el propio paso.
        if (e.tipo !== "clamar" && e.tipo !== "objeto") {
          const destino = e.tipo === "zona" ? datos.zonas : datos.npcs;
          if (!destino || !destino[e.id]) aviso(`Paso ${paso.id}: ${e.tipo} "${e.id}" no existe en la escena ${escena}`);
        }
        if (!DIALOGOS[e.dialogo]) aviso(`Paso ${paso.id}: diálogo desconocido ${e.dialogo}`);
        if (e.tipo === "oracion") aviso(`Paso ${paso.id}: la oración no debe ir en pasos`);
      }
      if (paso.guia) {
        if (paso.guia.zona && !(datos.zonas || {})[paso.guia.zona]) aviso(`Paso ${paso.id}: guía a zona inexistente`);
        if (paso.guia.npc && !(datos.npcs || {})[paso.guia.npc]) aviso(`Paso ${paso.id}: guía a npc inexistente`);
      }
      for (const id of paso.seguir || []) {
        if (!(datos.npcs || {})[id]) aviso(`Paso ${paso.id}: seguir a npc inexistente ${id}`);
      }
      for (const [id, destino] of Object.entries(paso.mover || {})) {
        if (!(datos.npcs || {})[id]) aviso(`Paso ${paso.id}: mover a npc inexistente ${id}`);
        if (!destino || typeof destino.x !== "number" || typeof destino.z !== "number") {
          aviso(`Paso ${paso.id}: mover a ${id} sin coordenadas validas`);
        }
        if (destino && destino.via && !Array.isArray(destino.via)) {
          aviso(`Paso ${paso.id}: via de ${id} no es una lista`);
        }
      }
      if (paso.liahona) {
        if (!Array.isArray(paso.liahona) || !paso.liahona.length) {
          aviso(`Paso ${paso.id}: la liahona necesita una ruta`);
        } else {
          for (const p of paso.liahona) {
            if (!Array.isArray(p) || p.length !== 2 || typeof p[0] !== "number" || typeof p[1] !== "number") {
              aviso(`Paso ${paso.id}: punto de liahona invalido`);
            }
          }
        }
      }
      if (paso.labor) {
        validarLabor(paso.labor, `Capítulo ${cap.id}, paso ${paso.id}, labor`, aviso);
      }
      if (paso.objeto) {
        const donde = `Capítulo ${cap.id}, paso ${paso.id}, objeto`;
        if (!TIPOS_OBJETO.includes(paso.objeto.id)) aviso(`${donde}: objeto desconocido ${paso.objeto.id}`);
        if (typeof paso.objeto.x !== "number" || typeof paso.objeto.z !== "number") aviso(`${donde}: el objeto necesita su sitio`);
        else {
          const lim = ESCENAS[escena].limites;
          if (paso.objeto.x < lim.minX || paso.objeto.x > lim.maxX || paso.objeto.z < lim.minZ || paso.objeto.z > lim.maxZ) {
            aviso(`${donde}: el objeto está fuera de la escena`);
          }
        }
        if (!DIALOGOS[paso.objeto.dialogo]) aviso(`${donde}: diálogo desconocido ${paso.objeto.dialogo}`);
      }
      if (paso.reto) {
        const r = paso.reto;
        const donde = `Capítulo ${cap.id}, paso ${paso.id}, reto`;
        if (!r.id) aviso(`${donde}: sin id`);
        if (!TIPOS_RETO.includes(r.tipo)) aviso(`${donde}: tipo desconocido ${r.tipo}`);
        for (const clave of ["intro", "exito", "fallo"]) {
          if (!DIALOGOS[r[clave]]) aviso(`${donde}: diálogo desconocido ${r[clave]}`);
        }
        for (const clave of [
          "duracion", "vida", "ritmo", "ritmoMin", "ritmoRayos", "ritmoRayosMin", "velocidad", "velocidadMax",
          "tirones", "esperaMin", "esperaMax", "ventana", "ventanaMin",
          "empuje", "empujeMax", "velocidadJugador", "aviso", "foco", "focoMin", "margen", "margenMin"
        ]) {
          if (r[clave] !== undefined && (typeof r[clave] !== "number" || !(r[clave] > 0))) {
            aviso(`${donde}: ${clave} debe ser un número positivo`);
          }
        }
        if (r.alInicio !== undefined && typeof r.alInicio !== "boolean") aviso(`${donde}: alInicio debe ser true o false`);
        if (r.tipo === "esquivar" && r.variante !== undefined && !VARIANTES_ESQUIVAR.includes(r.variante)) {
          aviso(`${donde}: variante desconocida ${r.variante}`);
        }
      }
      const conocidos = new Set(["angel", "pilar", ...(datos.especiales || []), ...Object.keys(datos.npcs || {})]);
      for (const id of paso.mostrar || []) {
        if (!conocidos.has(id)) aviso(`Paso ${paso.id}: mostrar npc inexistente ${id}`);
      }
      for (const id of paso.ocultar || []) {
        if (!conocidos.has(id)) aviso(`Paso ${paso.id}: ocultar npc inexistente ${id}`);
      }
    }
  }

  for (const [id, d] of Object.entries(DIALOGOS)) {
    if (!Array.isArray(d.lineas) || !d.lineas.length) {
      aviso(`Diálogo ${id}: sin líneas`);
      continue;
    }
    d.lineas.forEach((l, i) => {
      const donde = `Diálogo ${id}, línea ${i + 1}`;
      if (l.eleccion) {
        if (!Array.isArray(l.eleccion) || l.eleccion.length < 2 || l.eleccion.length > 4) {
          aviso(`${donde}: la elección necesita entre 2 y 4 opciones`);
          return;
        }
        for (const op of l.eleccion) {
          if (!op.t) aviso(`${donde}: opción sin texto`);
          for (const s of op.sigue || []) validarLinea(s, donde, aviso, versiculos);
        }
        return;
      }
      validarLinea(l, donde, aviso, versiculos);
    });
  }

  for (const [escena, datos] of Object.entries(ESCENAS)) {
    for (const [id, p] of Object.entries(datos.npcs || {})) {
      if (!FICHAS[p.ficha || id]) aviso(`Escena ${escena}: npc ${id} sin ficha`);
      if (p.x < datos.limites.minX || p.x > datos.limites.maxX || p.z < datos.limites.minZ || p.z > datos.limites.maxZ) {
        aviso(`Escena ${escena}: npc ${id} fuera de los límites`);
      }
    }
    for (const [id, z] of Object.entries(datos.zonas || {})) {
      if (z.x < datos.limites.minX || z.x > datos.limites.maxX || z.z < datos.limites.minZ || z.z > datos.limites.maxZ) {
        aviso(`Escena ${escena}: zona ${id} fuera de los límites`);
      }
    }
    for (const o of datos.oraciones || []) {
      if (!DIALOGOS[o.dialogo]) aviso(`Escena ${escena}: oración ${o.id} con diálogo desconocido`);
    }
  }
  return errores;
}

function validarLinea(l, donde, aviso, versiculos) {
  if (l.eleccion) {
    aviso(`${donde}: elección anidada no permitida`);
    return;
  }
  const tieneTexto = typeof l.t === "string" && l.t.length > 0;
  const tieneVersiculo = Array.isArray(l.v) && l.v.length >= 2;
  if (!tieneTexto && !tieneVersiculo) aviso(`${donde}: sin texto`);
  if (l.q && l.q !== "narrador" && !FICHAS[l.q]) aviso(`${donde}: personaje desconocido ${l.q}`);
  if (!l.narracion && !l.q) aviso(`${donde}: falta quién habla`);
  if (l.ref && !/^1 Nefi \d+:\d+(-\d+)?(, ?\d+(:\d+(-\d+)?)?)*$/.test(l.ref)) aviso(`${donde}: referencia con formato inválido ${l.ref}`);
  // Las ligaduras de Nefi: quién lo ata y quién se lanza sobre él.
  if (l.atado !== undefined && typeof l.atado !== "boolean") aviso(`${donde}: "atado" debe ser true o false`);
  for (const clave of ["por", "acercar"]) {
    if (l[clave] === undefined) continue;
    if (!Array.isArray(l[clave]) || !l[clave].length) aviso(`${donde}: "${clave}" debe ser una lista de personajes`);
    else for (const id of l[clave]) if (!FICHAS[id]) aviso(`${donde}: "${clave}" con un personaje desconocido ${id}`);
  }
  if (tieneVersiculo) {
    const [c, a, b] = l.v;
    if (versiculos) {
      const lista = versiculos[String(c)];
      if (!lista) aviso(`${donde}: capítulo ${c} sin versículos cargados`);
      else {
        for (let n = a; n <= (b || a); n++) {
          if (!lista[n]) aviso(`${donde}: falta 1 Nefi ${c}:${n}`);
        }
      }
    }
    if (b !== undefined && b < a) aviso(`${donde}: rango de versículos inválido`);
  }
  // La crisis: el versículo que hay que rezar en ese momento.
  if (l.crisis !== undefined) {
    if (!l.crisis || typeof l.crisis !== "object" || Array.isArray(l.crisis)) {
      aviso(`${donde}: "crisis" debe ser un objeto`);
    } else {
      if (!SITUACIONES[l.crisis.situacion]) aviso(`${donde}: crisis con situación desconocida ${l.crisis.situacion}`);
      if (l.crisis.texto !== undefined && typeof l.crisis.texto !== "string") aviso(`${donde}: el texto de la crisis debe ser texto`);
    }
  }
  if (l.ef) validarEfectos(l.ef, donde, aviso);
}

function validarEfectos(ef, donde, aviso) {
  for (const a of ATRIBUTOS) {
    if (ef[a] !== undefined && typeof ef[a] !== "number") aviso(`${donde}: efecto ${a} no numérico`);
  }
  if (ef.objeto && !OBJETOS[ef.objeto]) aviso(`${donde}: objeto desconocido ${ef.objeto}`);
  if (ef.diario && (!ef.diario.ref || !ef.diario.texto)) aviso(`${donde}: entrada de diario incompleta`);
  if (ef.aspecto) {
    for (const clave of ["tunica", "manto"]) {
      if (typeof ef.aspecto[clave] !== "number") aviso(`${donde}: el aspecto necesita ${clave} numérico`);
    }
  }
}
