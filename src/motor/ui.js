// Interfaz en HTML sobre el lienzo: HUD, diálogo, diario, menús y fundidos.
import { OBJETOS } from "../datos/guion.js";
import { duracion, fecha, navegador, paisNombre } from "./estadisticas.js";

export { OBJETOS };

const $ = (id) => document.getElementById(id);

export function crearInterfaz({ audio } = {}) {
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
    crisis: $("crisis"),
    final: $("final"),
    error: $("error")
  };

  let escritura = null;
  let escrituraObj = null;
  let resolverLinea = null;
  let resolverOpciones = null;
  let textoCompleto = false;
  let inventarioPrevio = [];
  let avisoTimer = null;

  // ---------- HUD ----------
  function mostrarHud(visible) {
    el.hud.classList.toggle("oculto", !visible);
  }

  // El objetivo se escribe solo, letra a letra: el jugador ve que la tarea
  // ha cambiado sin tener que leer un panel entero.
  function escribirObjetivo(texto) {
    if (escrituraObj) {
      clearInterval(escrituraObj);
      escrituraObj = null;
    }
    if (!texto) {
      el.objTexto.textContent = "";
      return;
    }
    let i = 0;
    el.objTexto.textContent = "";
    el.objTexto.classList.add("escribiendo");
    const paso = Math.max(1, Math.ceil(texto.length / 90));
    escrituraObj = setInterval(() => {
      i = Math.min(texto.length, i + paso);
      el.objTexto.textContent = texto.slice(0, i);
      if (i >= texto.length) {
        clearInterval(escrituraObj);
        escrituraObj = null;
        el.objTexto.classList.remove("escribiendo");
      }
    }, 16);
  }

  function actualizarHud({ cita, titulo, objetivo, progreso, stats, inventario }) {
    if (cita !== undefined) el.hudNum.textContent = cita;
    if (titulo !== undefined) el.hudTitulo.textContent = titulo;
    if (objetivo !== undefined && el.objTexto.dataset.objetivo !== objetivo) {
      // El objetivo se escribe letra a letra: se nota que ha cambiado.
      el.objTexto.dataset.objetivo = objetivo;
      escribirObjetivo(objetivo);
    }
    if (progreso !== undefined) el.progreso.textContent = progreso;
    if (stats) {
      for (const clave of ["fe", "obediencia", "amor"]) {
        const nodo = $("st-" + clave);
        const valor = String(stats[clave] ?? 0);
        if (nodo.textContent !== valor) {
          const antes = Number(nodo.textContent || 0);
          nodo.textContent = valor;
          const caja = nodo.parentElement;
          const sube = Number(valor) > antes;
          caja.classList.remove("subio", "bajo");
          void caja.offsetWidth;
          caja.classList.add(sube ? "subio" : "bajo");
          // Un sonido breve: se oye que algo ha cambiado.
          if (audio) {
            if (sube && audio.sube) audio.sube();
            else if (!sube && audio.baja) audio.baja();
          }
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
      // Mientras la línea se escribe no se dice "continuar": el indicador
      // aparece cuando ya está todo el texto, que es cuando se puede seguir.
      el.dlgContinuar.classList.add("oculto");
      el.dlgContinuar.textContent = "Continuar ▸";
      const esNarracion = !!linea.narracion;
      el.dlgNombre.textContent = esNarracion ? "" : linea.nombre || "";
      el.dlgNombre.style.color = linea.color || "";
      el.dlgRef.textContent = linea.ref || "";
      el.dlgTexto.className = "";
      if (esNarracion) el.dlgTexto.classList.add("narracion");
      if (linea.cita) el.dlgTexto.classList.add("cita");
      el.dlgTexto.classList.add("escribiendo");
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
          el.dlgTexto.classList.remove("escribiendo");
          el.dlgContinuar.classList.remove("oculto");
        }
      }, 16);
      resolverLinea = () => {
        if (!textoCompleto) {
          detenerEscritura();
          el.dlgTexto.textContent = texto;
          el.dlgTexto.classList.remove("escribiendo");
          textoCompleto = true;
          el.dlgContinuar.classList.remove("oculto");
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

  async function reproducir(dialogo, { textoDe, alMostrar, alElegir, alTerminar, alLeer }) {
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
      // Al terminar de leer la línea: aquí es donde ocurre la crisis, con la
      // línea ya leída.
      if (alLeer) await alLeer(linea);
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

  function diario({ entradas, inventario, stats, versiculos = [], ecos = [], objetos = [], falta = null }) {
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
    // Los objetos escondidos que ya has encontrado: la coleccion del viaje.
    const objetosNodos = objetos.map((o) => {
      const d = document.createElement("div");
      d.className = "diario-item";
      const t = document.createElement("span");
      t.className = "txt";
      t.textContent = o.nombre + (o.uso ? " — " + o.uso : "");
      d.appendChild(t);
      return d;
    });
    bloque("Lo que has encontrado", objetosNodos);
    // Y lo que te falta todavia, con la pista de la familia.
    if (falta) {
      const d = document.createElement("div");
      d.className = "diario-item";
      const r = document.createElement("span");
      r.className = "ref";
      r.textContent = "Te falta: " + falta.nombre;
      const t = document.createElement("span");
      t.className = "txt";
      t.textContent = falta.pista;
      d.append(r, t);
      bloque("Lo que te falta", [d]);
    }
    // Los versículos que llevas leídos: son la munición de las crisis.
    const vers = versiculos.map((v) => {
      const d = document.createElement("div");
      d.className = "diario-item";
      const r = document.createElement("span");
      r.className = "ref";
      r.textContent = v.referencia || v.ref;
      const t = document.createElement("span");
      t.className = "txt";
      t.textContent = v.texto || "";
      d.append(r, t);
      return d;
    });
    bloque("Los versículos que llevas", vers);
    // Las frases que te deja el juego cuando ganas una crisis.
    const ecosNodos = ecos.map((eco) => {
      const d = document.createElement("div");
      d.className = "diario-item";
      const t = document.createElement("span");
      t.className = "txt";
      t.textContent = eco;
      d.appendChild(t);
      return d;
    });
    bloque("Lo que el juego te repite", ecosNodos);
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

  // ---------- Crisis ----------
  // Elegir un versículo de los ya leídos. Devuelve { tipo: "versiculo", ref }
  // o { tipo: "diario" } o { tipo: "rendirse" }.
  function crisis({ encabezado, texto, opciones, eco, pista = false, puedeConsultar = true, puedeRendirse = true }) {
    $("crisis-titulo").textContent = encabezado || "";
    $("crisis-texto").textContent = texto || "";
    const caja = $("crisis-versiculos");
    caja.innerHTML = "";
    const ecoNodo = $("crisis-eco");
    ecoNodo.textContent = eco || "";
    ecoNodo.classList.toggle("oculto", !eco);
    $("crisis-resultado").classList.add("oculto");
    $("crisis-continuar").classList.add("oculto");
    $("crisis-acciones").classList.remove("oculto");
    $("crisis-diario").classList.toggle("oculto", !puedeConsultar);
    $("crisis-rendirse").classList.toggle("oculto", !puedeRendirse);
    el.crisis.classList.remove("oculto");
    return new Promise((resolver) => {
      const terminar = (resultado) => {
        el.crisis.classList.add("oculto");
        resolver(resultado);
      };
      (opciones || []).forEach((op) => {
        const b = document.createElement("button");
        const ref = document.createElement("span");
        ref.className = "ref";
        ref.textContent = (op.referencia || op.ref) + (pista && op.correcta ? " ✦" : "");
        const txt = document.createElement("span");
        txt.className = "txt";
        txt.textContent = op.texto || "";
        b.append(ref, txt);
        if (pista && op.correcta) b.classList.add("pista");
        b.addEventListener("click", () => terminar({ tipo: "versiculo", ref: op.ref }));
        caja.appendChild(b);
      });
      $("crisis-diario").onclick = () => terminar({ tipo: "diario" });
      $("crisis-rendirse").onclick = () => terminar({ tipo: "rendirse" });
    });
  }

  // El resultado de la crisis: qué pasó con el versículo que elegiste.
  function crisisResultado({ texto, eco, elegido }) {
    const resultado = $("crisis-resultado");
    resultado.textContent = texto || "";
    resultado.classList.remove("oculto");
    // El versículo que elegiste se queda marcado: se ve cuál fue.
    const botones = $("crisis-versiculos").querySelectorAll("button");
    for (const b of botones) {
      b.disabled = true;
      const ref = b.querySelector(".ref");
      if (elegido && ref && ref.textContent === elegido) b.classList.add("elegido");
    }
    const ecoNodo = $("crisis-eco");
    ecoNodo.textContent = eco || "";
    ecoNodo.classList.toggle("oculto", !eco);
    $("crisis-acciones").classList.add("oculto");
    const boton = $("crisis-continuar");
    boton.classList.remove("oculto");
    el.crisis.classList.remove("oculto");
    return new Promise((resolver) => {
      boton.onclick = () => {
        boton.classList.add("oculto");
        el.crisis.classList.add("oculto");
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

  // ---------- Cuenta ----------
  // Panel para crear la cuenta, entrar o ver como va la sincronizacion.
  // Devuelve la accion que el jugador eligio.
  function cuenta({ modo = "acceso", nombre = "", estado = "", problema = "" } = {}) {
    const caja = $("cuenta");
    const info = $("cuenta-info");
    const cajaError = $("cuenta-error");
    const botones = $("cuenta-acciones");
    const etiquetaUsuario = $("cuenta-etq-usuario");
    const entradaUsuario = $("cuenta-usuario");
    const etiquetaClave = $("cuenta-etq-clave");
    const entradaClave = $("cuenta-clave");
    const conSesion = modo === "sesion";

    caja.classList.remove("oculto");
    info.textContent = estado || "";
    cajaError.textContent = problema || "";
    cajaError.classList.toggle("oculto", !problema);
    etiquetaUsuario.classList.toggle("oculto", conSesion);
    etiquetaClave.classList.toggle("oculto", conSesion);
    entradaUsuario.classList.toggle("oculto", conSesion);
    entradaClave.classList.toggle("oculto", conSesion);
    if (conSesion) entradaUsuario.value = nombre;

    return new Promise((resolver) => {
      const cerrar = (resultado) => {
        caja.classList.add("oculto");
        botones.innerHTML = "";
        entradaClave.removeEventListener("keydown", alPulsar);
        entradaUsuario.removeEventListener("keydown", alPulsar);
        resolver(resultado);
      };
      const alPulsar = (e) => {
        if (e.key !== "Enter") return;
        e.preventDefault();
        cerrar({ accion: "entrar", usuario: entradaUsuario.value.trim(), clave: entradaClave.value });
      };
      const acciones = conSesion
        ? [
            { id: "subir", texto: "Guardar en la nube" },
            { id: "bajar", texto: "Cargar de la nube" },
            { id: "salir", texto: "Salir de la cuenta" },
            { id: "volver", texto: "Volver" }
          ]
        : [
            { id: "entrar", texto: "Entrar" },
            { id: "crear", texto: "Crear cuenta" },
            { id: "volver", texto: "Volver" }
          ];
      for (const a of acciones) {
        const b = document.createElement("button");
        b.textContent = a.texto;
        b.addEventListener("click", () => {
          if (a.id === "entrar" || a.id === "crear") {
            cerrar({ accion: a.id, usuario: entradaUsuario.value.trim(), clave: entradaClave.value });
            return;
          }
          cerrar({ accion: a.id });
        });
        botones.appendChild(b);
      }
      entradaClave.addEventListener("keydown", alPulsar);
      entradaUsuario.addEventListener("keydown", alPulsar);
      if (!conSesion) {
        entradaUsuario.focus();
        entradaClave.value = "";
      }
    });
  }

  // ---------- Estadísticas ----------
  // El panel de calarcon: el resumen, los usuarios registrados, las IP desde
  // las que se juega y las sesiones recientes. Se llama una vez para mostrar
  // "Cargando…" y otra con los datos; devuelve "actualizar" o nada.

  function crear(etiqueta, clase, texto) {
    const nodo = document.createElement(etiqueta);
    if (clase) nodo.className = clase;
    if (texto !== undefined) nodo.textContent = texto;
    return nodo;
  }

  function bloqueEstadisticas(titulo, contenido) {
    const bloque = crear("div", "est-bloque");
    bloque.appendChild(crear("h4", "", titulo));
    bloque.appendChild(contenido);
    return bloque;
  }

  function tablaEstadisticas(columnas, filas, vacio) {
    const caja = crear("div", "est-tabla");
    if (!filas.length) {
      caja.appendChild(crear("p", "est-vacio", vacio));
      return caja;
    }
    const tabla = crear("table");
    const cabecera = crear("tr");
    for (const c of columnas) cabecera.appendChild(crear("th", c.num ? "num" : "", c.titulo));
    tabla.appendChild(crear("thead")).appendChild(cabecera);
    const cuerpo = crear("tbody");
    for (const fila of filas) {
      const tr = crear("tr");
      columnas.forEach((c, i) => tr.appendChild(crear("td", (c.num ? "num " : "") + (c.clase || ""), fila[i])));
      cuerpo.appendChild(tr);
    }
    tabla.appendChild(cuerpo);
    caja.appendChild(tabla);
    return caja;
  }

  function pintarEstadisticas(contenido, datos) {
    const r = datos.resumen || {};
    const tarjetas = crear("div", "est-tarjetas");
    for (const [etiqueta, valor] of [
      ["Visitas", String(r.visitas ?? 0)],
      ["Visitantes", String(r.visitantes ?? 0)],
      ["Usuarios registrados", String(r.usuarios ?? 0)],
      ["Tiempo conectado", duracion(r.tiempo)],
      ["Duración media", duracion(r.media)]
    ]) {
      const tarjeta = crear("div", "est-tarjeta");
      tarjeta.appendChild(crear("b", "", valor));
      tarjeta.appendChild(crear("span", "", etiqueta));
      tarjetas.appendChild(tarjeta);
    }
    contenido.appendChild(tarjetas);

    contenido.appendChild(bloqueEstadisticas("Usuarios registrados", tablaEstadisticas(
      [
        { titulo: "Usuario", clase: "est-usuario" },
        { titulo: "Creada" },
        { titulo: "Visitas", num: true },
        { titulo: "Tiempo", num: true },
        { titulo: "Última vez" },
        { titulo: "IPs" }
      ],
      (datos.usuarios || []).map((u) => [
        u.nombre,
        fecha(u.creado),
        String(u.visitas),
        duracion(u.tiempo),
        fecha(u.ultimo),
        (u.ips || []).join(", ") || "—"
      ]),
      "Todavía no hay cuentas registradas."
    )));

    contenido.appendChild(bloqueEstadisticas("De dónde se conectan", tablaEstadisticas(
      [
        { titulo: "IP", clase: "est-ip" },
        { titulo: "País" },
        { titulo: "Navegador" },
        { titulo: "Visitas", num: true },
        { titulo: "Tiempo", num: true },
        { titulo: "Última vez" },
        { titulo: "Usuarios" }
      ],
      (datos.ips || []).map((v) => [
        v.ip,
        paisNombre(v.pais),
        navegador(v.agente),
        String(v.visitas),
        duracion(v.tiempo),
        fecha(v.ultimo),
        (v.usuarios || []).join(", ") || "invitado"
      ]),
      "Todavía no hay visitas registradas."
    )));

    contenido.appendChild(bloqueEstadisticas("Sesiones recientes", tablaEstadisticas(
      [
        { titulo: "Inicio" },
        { titulo: "Duración", num: true },
        { titulo: "Capítulo", num: true },
        { titulo: "Usuario" },
        { titulo: "IP", clase: "est-ip" },
        { titulo: "Navegador" }
      ],
      (datos.sesiones || []).map((s) => [
        fecha(s.inicio),
        duracion(s.tiempo),
        s.capitulo ? String(s.capitulo) : "—",
        s.usuario || "invitado",
        s.ip || "—",
        navegador(s.agente)
      ]),
      "Todavía no hay visitas registradas."
    )));

    contenido.appendChild(crear("p", "est-nota",
      "El tiempo cuenta solo mientras la pestaña está a la vista. Las visitas se guardan 30 días." +
      (datos.truncado ? " Hay más visitas de las que se muestran: solo se listan las primeras 2000." : "") +
      " Las direcciones IP son datos personales: solo las ve calarcon."));
  }

  // Si el jugador cierra el panel mientras se cargan los datos, la segunda
  // llamada ya no lo abre.
  let estadisticasAbierta = false;

  function estadisticas({ cargando = false, datos = null, problema = "" } = {}) {
    const caja = $("estadisticas");
    const contenido = $("estadisticas-contenido");
    const yaAbierta = estadisticasAbierta;
    contenido.innerHTML = "";
    if (cargando) {
      contenido.appendChild(crear("p", "est-nota", "Cargando estadísticas…"));
    } else if (problema) {
      contenido.appendChild(crear("p", "est-error", problema));
    } else if (datos) {
      pintarEstadisticas(contenido, datos);
    }
    if (yaAbierta || cargando) {
      caja.classList.remove("oculto");
      estadisticasAbierta = true;
    }
    return new Promise((resolver) => {
      if (!estadisticasAbierta) {
        resolver();
        return;
      }
      $("estadisticas-cerrar").onclick = () => {
        caja.classList.add("oculto");
        estadisticasAbierta = false;
        resolver();
      };
      $("estadisticas-actualizar").onclick = () => resolver("actualizar");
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
    crisis,
    crisisResultado,
    final,
    cuenta,
    estadisticas,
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
