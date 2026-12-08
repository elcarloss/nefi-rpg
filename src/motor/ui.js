// Interfaz en HTML sobre el lienzo: HUD, diálogo, diario, menús y fundidos.
import { OBJETOS } from "../datos/guion.js";

export { OBJETOS };

const $ = (id) => document.getElementById(id);

export function crearInterfaz() {
  const el = {
    hud: $("hud"),
    hudNum: $("hud-num"),
    hudTitulo: $("hud-titulo"),
    objTexto: $("hud-obj-texto"),
    progreso: $("hud-progreso"),
    inventario: $("hud-inventario"),
    prompt: $("prompt"),
    ayuda: $("ayuda"),
    dia: $("dia"),
    dialogo: $("dialogo"),
    dlgNombre: $("dlg-nombre"),
    dlgRef: $("dlg-ref"),
    dlgTexto: $("dlg-texto"),
    dlgOpciones: $("dlg-opciones"),
    dlgContinuar: $("dlg-continuar"),
    fundido: $("fundido"),
    aviso: $("aviso"),
    intro: $("intro"),
    titulo: $("titulo"),
    menu: $("menu"),
    diario: $("diario"),
    final: $("final"),
    error: $("error")
  };

  let escritura = null;
  let resolverLinea = null;
  let resolverOpciones = null;
  let textoCompleto = false;
  let inventarioPrevio = [];
  let avisoTimer = null;

  // ---------- HUD ----------
  function mostrarHud(visible) {
    el.hud.classList.toggle("oculto", !visible);
  }

  function actualizarHud({ cita, titulo, objetivo, progreso, stats, inventario }) {
    if (cita !== undefined) el.hudNum.textContent = cita;
    if (titulo !== undefined) el.hudTitulo.textContent = titulo;
    if (objetivo !== undefined) el.objTexto.textContent = objetivo;
    if (progreso !== undefined) el.progreso.textContent = progreso;
    if (stats) {
      for (const clave of ["fe", "obediencia", "amor"]) {
        const nodo = $("st-" + clave);
        const valor = String(stats[clave] ?? 0);
        if (nodo.textContent !== valor) {
          nodo.textContent = valor;
          const caja = nodo.parentElement;
          caja.classList.remove("subio");
          void caja.offsetWidth;
          caja.classList.add("subio");
        }
      }
    }
    if (inventario) {
      el.inventario.innerHTML = "";
      for (const id of inventario) {
        const chip = document.createElement("span");
        chip.className = "inv" + (inventarioPrevio.includes(id) ? "" : " nuevo");
        chip.textContent = OBJETOS[id] || id;
        el.inventario.appendChild(chip);
      }
      inventarioPrevio = inventario.slice();
    }
  }

  function mostrarPrompt(texto) {
    if (!texto) {
      el.prompt.classList.add("oculto");
      return;
    }
    const tecla = document.body.classList.contains("tactil") ? "" : "<kbd>E</kbd>";
    el.prompt.innerHTML = tecla + texto;
    el.prompt.classList.remove("oculto");
  }

  function mostrarDia(texto) {
    if (!texto) {
      el.dia.classList.add("oculto");
      return;
    }
    el.dia.textContent = texto;
    el.dia.classList.remove("oculto");
  }

  function mostrarAyuda() {
    el.ayuda.classList.remove("oculto");
    el.ayuda.classList.remove("desvanecer");
    setTimeout(() => el.ayuda.classList.add("desvanecer"), 9000);
  }

  function aviso(texto, ms = 2600) {
    el.aviso.textContent = texto;
    el.aviso.classList.remove("oculto");
    clearTimeout(avisoTimer);
    avisoTimer = setTimeout(() => el.aviso.classList.add("oculto"), ms);
  }

  // ---------- Fundido ----------
  function fundido(activo, ms = 600) {
    el.fundido.classList.toggle("activo", activo);
    return new Promise((r) => setTimeout(r, ms));
  }

  // ---------- Diálogo ----------
  function detenerEscritura() {
    if (escritura) {
      clearInterval(escritura);
      escritura = null;
    }
  }

  function mostrarLinea(linea, texto) {
    return new Promise((resolver) => {
      el.dialogo.classList.remove("oculto");
      el.dlgOpciones.innerHTML = "";
      el.dlgOpciones.classList.add("oculto");
      el.dlgContinuar.classList.remove("oculto");
      const esNarracion = !!linea.narracion;
      el.dlgNombre.textContent = esNarracion ? "" : linea.nombre || "";
      el.dlgNombre.style.color = linea.color || "";
      el.dlgRef.textContent = linea.ref || "";
      el.dlgTexto.className = "";
      if (esNarracion) el.dlgTexto.classList.add("narracion");
      if (linea.cita) el.dlgTexto.classList.add("cita");
      el.dlgTexto.textContent = "";
      textoCompleto = false;
      let i = 0;
      const paso = Math.max(1, Math.ceil(texto.length / 220));
      escritura = setInterval(() => {
        i = Math.min(texto.length, i + paso);
        el.dlgTexto.textContent = texto.slice(0, i);
        if (i >= texto.length) {
          detenerEscritura();
          textoCompleto = true;
        }
      }, 16);
      resolverLinea = () => {
        if (!textoCompleto) {
          detenerEscritura();
          el.dlgTexto.textContent = texto;
          textoCompleto = true;
          return;
        }
        resolverLinea = null;
        resolver();
      };
    });
  }

  function mostrarOpciones(opciones) {
    return new Promise((resolver) => {
      el.dlgOpciones.innerHTML = "";
      el.dlgOpciones.classList.remove("oculto");
      // Con las opciones en pantalla el jugador tiene que elegir: se le dice
      // como, porque si no parece que el dialogo este parado.
      el.dlgContinuar.classList.remove("oculto");
      el.dlgContinuar.textContent = "Elige con 1-" + opciones.length + " o clic ▸";
      opciones.forEach((op, i) => {
        const b = document.createElement("button");
        const num = document.createElement("span");
        num.className = "num";
        num.textContent = String(i + 1);
        const txt = document.createElement("span");
        txt.textContent = op.t;
        b.append(num, txt);
        b.addEventListener("click", (e) => {
          e.stopPropagation();
          elegir(i);
        });
        el.dlgOpciones.appendChild(b);
      });
      resolverOpciones = resolver;
    });
  }

  function elegir(indice) {
    if (!resolverOpciones) return false;
    if (indice < 0 || indice >= el.dlgOpciones.children.length) return false;
    const r = resolverOpciones;
    resolverOpciones = null;
    el.dlgOpciones.innerHTML = "";
    el.dlgOpciones.classList.add("oculto");
    el.dlgContinuar.textContent = "Continuar ▸";
    r(indice);
    return true;
  }

  function avanzar() {
    if (resolverLinea) {
      resolverLinea();
      return true;
    }
    // Con una eleccion en pantalla, continuar con la tecla de accion elige
    // la primera opcion: si no, el dialogo parece congelado.
    if (resolverOpciones) return elegir(0);
    return false;
  }

  el.dialogo.addEventListener("click", () => avanzar());

  function ocultarDialogo() {
    detenerEscritura();
    resolverLinea = null;
    resolverOpciones = null;
    el.dialogo.classList.add("oculto");
  }

  async function reproducir(dialogo, { textoDe, alMostrar, alElegir, alTerminar }) {
    const lineas = dialogo.lineas.slice();
    for (let i = 0; i < lineas.length; i++) {
      const linea = lineas[i];
      if (linea.eleccion) {
        const indice = await mostrarOpciones(linea.eleccion);
        const op = linea.eleccion[indice];
        if (op.ef && alElegir) await alElegir(op.ef);
        lineas.splice(i, 1, ...(op.sigue || []));
        i -= 1;
        continue;
      }
      if (alMostrar) await alMostrar(linea);
      await mostrarLinea(linea, textoDe(linea));
    }
    ocultarDialogo();
    if (alTerminar) await alTerminar();
  }

  // ---------- Capas ----------
  function botonesEn(contenedor, acciones) {
    contenedor.innerHTML = "";
    return new Promise((resolver) => {
      acciones.forEach((a) => {
        const b = document.createElement("button");
        b.textContent = a.texto;
        if (a.principal) b.classList.add("principal");
        if (a.deshabilitado) b.disabled = true;
        b.addEventListener("click", () => {
          contenedor.innerHTML = "";
          resolver(a.id);
        });
        contenedor.appendChild(b);
      });
    });
  }

  function introCapitulo({ cita, titulo, texto }) {
    $("intro-cita").textContent = cita;
    $("intro-titulo").textContent = titulo;
    $("intro-texto").textContent = texto;
    el.intro.classList.remove("oculto");
    return new Promise((resolver) => {
      const boton = $("intro-boton");
      boton.onclick = () => {
        el.intro.classList.add("oculto");
        resolver();
      };
    });
  }

  function titulo(acciones) {
    el.titulo.classList.remove("oculto");
    return botonesEn($("titulo-acciones"), acciones).then((id) => {
      el.titulo.classList.add("oculto");
      return id;
    });
  }

  function menu(acciones, titulo = "Menú") {
    el.menu.querySelector("h3").textContent = titulo;
    el.menu.classList.remove("oculto");
    return botonesEn($("menu-acciones"), acciones).then((id) => {
      el.menu.classList.add("oculto");
      return id;
    });
  }

  function diario({ entradas, inventario, stats }) {
    const caja = $("diario-contenido");
    caja.innerHTML = "";
    const bloque = (titulo, nodos) => {
      const div = document.createElement("div");
      div.className = "diario-bloque";
      const h = document.createElement("h4");
      h.textContent = titulo;
      div.appendChild(h);
      if (!nodos.length) {
        const vacio = document.createElement("div");
        vacio.className = "diario-vacio";
        vacio.textContent = "Nada todavía.";
        div.appendChild(vacio);
      }
      nodos.forEach((n) => div.appendChild(n));
      caja.appendChild(div);
    };
    const items = entradas.map((e) => {
      const d = document.createElement("div");
      d.className = "diario-item";
      const r = document.createElement("span");
      r.className = "ref";
      r.textContent = e.ref;
      const t = document.createElement("span");
      t.className = "txt";
      t.textContent = e.texto;
      d.append(r, t);
      return d;
    });
    bloque("Lo que has vivido", items);
    const inv = inventario.map((id) => {
      const d = document.createElement("div");
      d.className = "diario-item";
      const t = document.createElement("span");
      t.className = "txt";
      t.textContent = OBJETOS[id] || id;
      d.appendChild(t);
      return d;
    });
    bloque("Lo que llevas contigo", inv);
    const st = document.createElement("div");
    st.className = "diario-item";
    const stTxt = document.createElement("span");
    stTxt.className = "txt";
    stTxt.textContent = `Fe: ${stats.fe} · Obediencia: ${stats.obediencia} · Amor: ${stats.amor}`;
    st.appendChild(stTxt);
    bloque("Cómo vas", [st]);
    el.diario.classList.remove("oculto");
    return new Promise((resolver) => {
      $("diario-cerrar").onclick = () => {
        el.diario.classList.add("oculto");
        resolver();
      };
    });
  }

  function final({ parrafos, stats, acciones }) {
    const caja = $("final-texto");
    caja.innerHTML = "";
    parrafos.forEach((p) => {
      const n = document.createElement("p");
      n.textContent = p;
      caja.appendChild(n);
    });
    const st = $("final-stats");
    st.innerHTML = "";
    for (const [nombre, valor] of [["Fe", stats.fe], ["Obediencia", stats.obediencia], ["Amor", stats.amor]]) {
      const d = document.createElement("div");
      const b = document.createElement("b");
      b.textContent = String(valor);
      const s = document.createElement("span");
      s.textContent = nombre;
      d.append(b, s);
      st.appendChild(d);
    }
    el.final.classList.remove("oculto");
    return botonesEn($("final-acciones"), acciones).then((id) => {
      el.final.classList.add("oculto");
      return id;
    });
  }

  function error(texto) {
    el.error.textContent = texto;
    el.error.classList.remove("oculto");
  }

  function mostrarBoton(id, visible) {
    $(id).classList.toggle("oculto", !visible);
  }

  return {
    el,
    mostrarHud,
    actualizarHud,
    mostrarPrompt,
    mostrarDia,
    mostrarAyuda,
    aviso,
    fundido,
    reproducir,
    avanzar,
    elegir,
    ocultarDialogo,
    introCapitulo,
    titulo,
    menu,
    diario,
    final,
    error,
    mostrarBoton,
    get dialogoActivo() {
      return !!(resolverLinea || resolverOpciones);
    },
    get opcionesActivas() {
      return !!resolverOpciones;
    }
  };
}
