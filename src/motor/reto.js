// Lógica pura de los retos (sin DOM ni three.js): se puede simular en las pruebas.
//
// Un reto es una prueba que el jugador tiene que superar para pasar de nivel.
// Todos se juegan en una caja de combate al estilo de Undertale, con un corazón
// que mueve el jugador:
//
//  - "proteger": alguien está en el centro y le lanzan piedras desde los bordes;
//    el corazón se interpone. Si resisten el tiempo fijado, el reto está superado;
//    si las piedras alcanzan al personaje demasiadas veces, se pierde.
//  - "esquivar": nada cubre al corazón: tiene que aguantar sin que lo toquen.
//    En la variante "persecucion" le apuntan piedras desde atrás y desde los
//    lados; en la "tempestad" pasan olas con un hueco y caen rayos.
//  - "liberarse": el corazón está atado con cuerdas que se tensan por turno;
//    hay que tirar en dirección contraria en el momento justo.
//  - "resistir": la visión pesa. En el centro está el pilar de fuego y desde
//    los bordes llegan empujes que echan al corazón contra las paredes;
//    hay que aguantar y volver siempre al centro hasta que la visión pasa.

export const TIPOS_RETO = ["proteger", "esquivar", "liberarse", "resistir"];
export const VARIANTES_ESQUIVAR = ["persecucion", "tempestad"];

export function crearBatalla(datos = {}, azar = Math.random) {
  switch (datos.tipo) {
    case "proteger":
      return crearProteger(datos, azar);
    case "esquivar":
      return crearEsquivar(datos, azar);
    case "liberarse":
      return crearLiberarse(datos, azar);
    case "resistir":
      return crearResistir(datos, azar);
    default:
      throw new Error("Tipo de reto desconocido: " + datos.tipo);
  }
}

// ¿El peligro p alcanza un círculo en (x, y) de radio r dentro de dt segundos?
// Con dt = 0 responde si lo toca ahora mismo.
export function tocaPeligro(p, x, y, r, dt = 0) {
  if (p.tipo === "piedra") {
    return Math.hypot(p.x + p.vx * dt - x, p.y + p.vy * dt - y) < p.r + r;
  }
  if (p.tipo === "ola") {
    if (Math.abs(p.x + p.vx * dt - x) >= p.ancho / 2 + r) return false;
    const margen = r * 0.5;
    return y < p.hueco - p.huecoAlto / 2 + margen || y > p.hueco + p.huecoAlto / 2 - margen;
  }
  // rayo: solo hace daño mientras cae, y una sola vez
  const t = p.t + dt;
  if (p.golpeado || t < p.aviso || t > p.aviso + p.caida) return false;
  return Math.abs(p.x - x) < p.ancho / 2 + r * 0.3;
}

function crearProteger(d, azar) {
  const ancho = d.ancho || 400;
  const alto = d.alto || 260;
  const duracion = d.duracion || 24;
  const vida = d.vida || 6;
  const ritmo = d.ritmo || 1.2;
  const ritmoMin = d.ritmoMin || 0.7;
  const velocidad = d.velocidad || 62;
  const velocidadMax = d.velocidadMax || 92;
  const velocidadJugador = d.velocidadJugador || 185;

  const objetivo = { x: ancho / 2, y: alto / 2, r: 16, vida, vidaMax: vida };
  const jugador = { x: ancho / 2 - 90, y: alto / 2, r: 9 };
  const piedras = [];
  let tiempo = 0;
  let siguiente = 0.8;
  let bloqueadas = 0;
  let estado = "jugando";
  let golpe = 0;

  const avance = () => Math.min(1, tiempo / duracion);

  function lanzar() {
    const lado = Math.floor(azar() * 4) % 4;
    const t = azar();
    let x;
    let y;
    if (lado === 0) { x = t * ancho; y = 0; }
    else if (lado === 1) { x = ancho; y = t * alto; }
    else if (lado === 2) { x = t * ancho; y = alto; }
    else { x = 0; y = t * alto; }
    // Apunta a Lehi con una pequeña desviación.
    const dx = objetivo.x - x + (azar() - 0.5) * 14;
    const dy = objetivo.y - y + (azar() - 0.5) * 14;
    const largo = Math.hypot(dx, dy) || 1;
    const v = (velocidad + (velocidadMax - velocidad) * avance()) * (0.85 + azar() * 0.3);
    piedras.push({ tipo: "piedra", x, y, vx: (dx / largo) * v, vy: (dy / largo) * v, r: 6 });
  }

  function moverJugador(dt, mx, my) {
    const largo = Math.hypot(mx, my);
    const k = largo > 1 ? 1 / largo : 1;
    jugador.x += mx * k * velocidadJugador * dt;
    jugador.y += my * k * velocidadJugador * dt;
    jugador.x = Math.min(ancho - jugador.r, Math.max(jugador.r, jugador.x));
    jugador.y = Math.min(alto - jugador.r, Math.max(jugador.r, jugador.y));
    // El corazón no puede tapar a Lehi poniéndose encima: hay que rodearlo.
    const ox = jugador.x - objetivo.x;
    const oy = jugador.y - objetivo.y;
    const distancia = Math.hypot(ox, oy);
    const minimo = objetivo.r + jugador.r + 4;
    if (distancia < minimo) {
      if (distancia < 1e-6) {
        jugador.x = objetivo.x - minimo;
        jugador.y = objetivo.y;
      } else {
        jugador.x = objetivo.x + (ox / distancia) * minimo;
        jugador.y = objetivo.y + (oy / distancia) * minimo;
      }
    }
  }

  function actualizar(dt, moverX = 0, moverY = 0) {
    if (estado !== "jugando") return estado;
    tiempo += dt;
    if (golpe > 0) golpe = Math.max(0, golpe - dt);
    moverJugador(dt, moverX, moverY);
    if (tiempo >= siguiente) {
      lanzar();
      siguiente = tiempo + (ritmo + (ritmoMin - ritmo) * avance()) * (0.85 + azar() * 0.3);
    }
    for (let i = piedras.length - 1; i >= 0; i--) {
      const p = piedras[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (Math.hypot(p.x - jugador.x, p.y - jugador.y) < p.r + jugador.r) {
        piedras.splice(i, 1);
        bloqueadas++;
      } else if (Math.hypot(p.x - objetivo.x, p.y - objetivo.y) < p.r + objetivo.r) {
        piedras.splice(i, 1);
        objetivo.vida--;
        golpe = 0.35;
      } else if (p.x < -20 || p.x > ancho + 20 || p.y < -20 || p.y > alto + 20) {
        piedras.splice(i, 1);
      }
    }
    if (objetivo.vida <= 0) estado = "perdido";
    else if (tiempo >= duracion) estado = "ganado";
    return estado;
  }

  return {
    tipo: "proteger",
    ancho,
    alto,
    duracion,
    objetivo,
    jugador,
    piedras,
    actualizar,
    get tiempo() { return tiempo; },
    get bloqueadas() { return bloqueadas; },
    get estado() { return estado; },
    get golpe() { return golpe; },
    get vida() { return objetivo.vida; },
    get vidaMax() { return objetivo.vidaMax; }
  };
}

function crearEsquivar(d, azar) {
  const ancho = d.ancho || 400;
  const alto = d.alto || 260;
  const duracion = d.duracion || 20;
  const vida = d.vida || 3;
  const ritmo = d.ritmo || 0.9;
  const ritmoMin = d.ritmoMin || 0.5;
  const ritmoRayos = d.ritmoRayos || 2.6;
  const ritmoRayosMin = d.ritmoRayosMin || 1.6;
  const velocidad = d.velocidad || 85;
  const velocidadMax = d.velocidadMax || 125;
  const velocidadJugador = d.velocidadJugador || 185;
  const variante = d.variante === "tempestad" ? "tempestad" : "persecucion";
  // Tras un golpe queda un respiro, para que la misma ola no cuente dos veces.
  const respiro = 0.6;
  // Las piedras nacen al menos a esta distancia del corazón.
  const distanciaMin = 120;
  const huecoAlto = d.hueco || 74;

  const jugador = { x: ancho / 2, y: alto / 2, r: 9, vx: 0, vy: 0, vida, vidaMax: vida };
  const peligros = [];
  let tiempo = 0;
  let siguiente = 0.8;
  let siguienteOla = 1;
  let siguienteRayo = 2.2;
  let esquivados = 0;
  let rayos = 0;
  let estado = "jugando";
  let golpe = 0;
  let invulnerable = 0;

  const avance = () => Math.min(1, tiempo / duracion);
  const velocidadActual = () => velocidad + (velocidadMax - velocidad) * avance();
  const intervalo = (de, a) => (de + (a - de) * avance()) * (0.85 + azar() * 0.3);

  function lanzarPiedra() {
    // Vienen por detrás y por los lados: por delante queda el camino.
    // Nunca aparecen encima del corazón: siempre hay tiempo para reaccionar.
    let x = 0;
    let y = 0;
    let lejos = -1;
    for (let i = 0; i < 8; i++) {
      const lado = azar();
      let px;
      let py;
      if (lado < 0.6) { px = 0; py = azar() * alto; }
      else if (lado < 0.8) { px = azar() * ancho; py = 0; }
      else { px = azar() * ancho; py = alto; }
      const d = Math.hypot(jugador.x - px, jugador.y - py);
      if (d > lejos) { lejos = d; x = px; y = py; }
      if (d >= distanciaMin) break;
    }
    // Apunta al corazón, adelantándose a su movimiento.
    const v = velocidadActual() * (0.85 + azar() * 0.3);
    const t = (Math.hypot(jugador.x - x, jugador.y - y) / v) * azar() * 0.8;
    const dx = jugador.x + jugador.vx * t + (azar() - 0.5) * 16 - x;
    const dy = jugador.y + jugador.vy * t + (azar() - 0.5) * 16 - y;
    const largo = Math.hypot(dx, dy) || 1;
    peligros.push({ tipo: "piedra", x, y, vx: (dx / largo) * v, vy: (dy / largo) * v, r: 6, t0: tiempo });
  }

  function lanzarOla() {
    const direccion = azar() < 0.5 ? 1 : -1;
    const margen = huecoAlto / 2 + 6;
    peligros.push({
      tipo: "ola",
      x: direccion > 0 ? -10 : ancho + 10,
      vx: direccion * velocidadActual() * (0.9 + azar() * 0.2),
      vy: 0,
      ancho: 12,
      hueco: margen + azar() * (alto - margen * 2),
      huecoAlto,
      t0: tiempo
    });
  }

  function lanzarRayo() {
    const x = Math.min(ancho - 30, Math.max(30, jugador.x + (azar() - 0.5) * 120));
    peligros.push({ tipo: "rayo", x, y: 0, vx: 0, vy: 0, ancho: 44, t: 0, t0: tiempo, aviso: 1, caida: 0.3, golpeado: false, cayo: false });
  }

  function herir() {
    if (invulnerable > 0) return;
    jugador.vida--;
    golpe = 0.35;
    invulnerable = respiro;
  }

  function fuera(p) {
    if (p.tipo === "piedra") return p.x < -20 || p.x > ancho + 20 || p.y < -20 || p.y > alto + 20;
    if (p.tipo === "ola") return p.x < -30 || p.x > ancho + 30;
    return p.t >= p.aviso + p.caida;
  }

  function actualizar(dt, moverX = 0, moverY = 0) {
    if (estado !== "jugando") return estado;
    tiempo += dt;
    if (golpe > 0) golpe = Math.max(0, golpe - dt);
    if (invulnerable > 0) invulnerable = Math.max(0, invulnerable - dt);

    const largo = Math.hypot(moverX, moverY);
    const k = largo > 1 ? 1 / largo : 1;
    jugador.vx = moverX * k * velocidadJugador;
    jugador.vy = moverY * k * velocidadJugador;
    jugador.x = Math.min(ancho - jugador.r, Math.max(jugador.r, jugador.x + jugador.vx * dt));
    jugador.y = Math.min(alto - jugador.r, Math.max(jugador.r, jugador.y + jugador.vy * dt));

    if (variante === "tempestad") {
      if (tiempo >= siguienteOla) {
        lanzarOla();
        siguienteOla = tiempo + intervalo(ritmo, ritmoMin);
      }
      if (tiempo >= siguienteRayo) {
        lanzarRayo();
        siguienteRayo = tiempo + intervalo(ritmoRayos, ritmoRayosMin);
      }
    } else if (tiempo >= siguiente) {
      lanzarPiedra();
      siguiente = tiempo + intervalo(ritmo, ritmoMin);
    }

    for (let i = peligros.length - 1; i >= 0; i--) {
      const p = peligros[i];
      if (p.tipo === "piedra") { p.x += p.vx * dt; p.y += p.vy * dt; }
      else if (p.tipo === "ola") p.x += p.vx * dt;
      else {
        p.t += dt;
        if (!p.cayo && p.t >= p.aviso) { p.cayo = true; rayos++; }
      }
      if (tocaPeligro(p, jugador.x, jugador.y, jugador.r)) {
        if (p.tipo === "rayo") p.golpeado = true;
        else peligros.splice(i, 1);
        herir();
        continue;
      }
      if (fuera(p)) {
        peligros.splice(i, 1);
        esquivados++;
      }
    }

    if (jugador.vida <= 0) estado = "perdido";
    else if (tiempo >= duracion) estado = "ganado";
    return estado;
  }

  return {
    tipo: "esquivar",
    variante,
    ancho,
    alto,
    duracion,
    jugador,
    peligros,
    actualizar,
    get tiempo() { return tiempo; },
    get esquivados() { return esquivados; },
    get rayos() { return rayos; },
    get estado() { return estado; },
    get golpe() { return golpe; },
    get vida() { return jugador.vida; },
    get vidaMax() { return jugador.vidaMax; }
  };
}

function crearLiberarse(d, azar) {
  const ancho = d.ancho || 400;
  const alto = d.alto || 260;
  const vida = d.vida || 3;
  const tirones = d.tirones || 2;
  const esperaMin = d.esperaMin || 0.7;
  const esperaMax = d.esperaMax || 1.5;
  const ventana = d.ventana || 0.9;
  const ventanaMin = d.ventanaMin || 0.55;
  const centro = { x: ancho / 2, y: alto / 2 };

  const jugador = { x: centro.x, y: centro.y, r: 9, vida, vidaMax: vida };
  // Una cuerda por lado de la caja: derecha, abajo, izquierda y arriba.
  const cuerdas = [0, Math.PI / 2, Math.PI, -Math.PI / 2].map((ang) => ({
    ang,
    dx: Math.cos(ang),
    dy: Math.sin(ang),
    estado: "floja",
    t: 0,
    espera: 0,
    ventana: 0,
    tirones: 0
  }));
  const necesarias = cuerdas.length * tirones;
  // Las cuerdas se tensan en un orden al azar.
  const cola = cuerdas.slice();
  for (let i = cola.length - 1; i > 0; i--) {
    const j = Math.floor(azar() * (i + 1)) % (i + 1);
    const c = cola[i];
    cola[i] = cola[j];
    cola[j] = c;
  }
  let activa = null;
  let logrados = 0;
  let tiempo = 0;
  let estado = "jugando";
  let golpe = 0;
  let acierto = 0;
  let ultimoTiron = { dx: 0, dy: 0 };
  let direccionPrevia = null;

  function siguiente() {
    if (activa) return;
    const c = cola.shift();
    if (!c) return;
    activa = c;
    c.estado = "tensando";
    c.t = 0;
    c.espera = esperaMin + azar() * (esperaMax - esperaMin);
    c.ventana = ventana + (ventanaMin - ventana) * (logrados / necesarias);
  }

  function fallar() {
    jugador.vida--;
    golpe = 0.35;
    if (activa) {
      activa.estado = "floja";
      activa.t = 0;
      cola.push(activa);
      activa = null;
    }
  }

  function tirar(dirX, dirY) {
    const c = activa;
    // Antes de tiempo no pasa nada: hay que esperar a que la cuerda se ponga roja.
    if (!c || c.estado !== "tirando") return;
    if (dirX * -c.dx + dirY * -c.dy >= 0.7) {
      c.tirones++;
      logrados++;
      acierto = 0.25;
      ultimoTiron = { dx: -c.dx, dy: -c.dy };
      c.estado = c.tirones >= tirones ? "rota" : "floja";
      c.t = 0;
      activa = null;
      if (c.estado === "floja") cola.push(c);
    } else {
      fallar();
    }
  }

  function actualizar(dt, moverX = 0, moverY = 0) {
    if (estado !== "jugando") return estado;
    tiempo += dt;
    if (golpe > 0) golpe = Math.max(0, golpe - dt);
    if (acierto > 0) acierto = Math.max(0, acierto - dt);

    // Un tirón es un gesto nuevo: pasar de quieto a una dirección, o cambiarla.
    const largo = Math.hypot(moverX, moverY);
    if (largo >= 0.5) {
      const dirX = moverX / largo;
      const dirY = moverY / largo;
      const nuevo = !direccionPrevia || direccionPrevia.x * dirX + direccionPrevia.y * dirY < 0.5;
      direccionPrevia = { x: dirX, y: dirY };
      if (nuevo) tirar(dirX, dirY);
    } else if (largo < 0.3) {
      direccionPrevia = null;
    }

    if (!activa) siguiente();
    if (activa) {
      const c = activa;
      c.t += dt;
      if (c.estado === "tensando" && c.t >= c.espera) {
        c.estado = "tirando";
        c.t = 0;
      } else if (c.estado === "tirando" && c.t >= c.ventana) {
        fallar();
      }
    }

    // El corazón no puede moverse: solo cede hacia la cuerda que tira de él.
    const tiron = activa && activa.estado === "tirando" ? Math.min(1, activa.t / activa.ventana) : 0;
    const dx = activa ? activa.dx * 7 * tiron : 0;
    const dy = activa ? activa.dy * 7 * tiron : 0;
    const k = acierto > 0 ? acierto / 0.25 : 0;
    jugador.x = centro.x + dx + ultimoTiron.dx * 8 * k;
    jugador.y = centro.y + dy + ultimoTiron.dy * 8 * k;

    if (jugador.vida <= 0) estado = "perdido";
    else if (logrados >= necesarias) estado = "ganado";
    return estado;
  }

  return {
    tipo: "liberarse",
    ancho,
    alto,
    jugador,
    cuerdas,
    actualizar,
    get activa() { return activa; },
    get tiempo() { return tiempo; },
    get logrados() { return logrados; },
    get necesarias() { return necesarias; },
    get estado() { return estado; },
    get golpe() { return golpe; },
    get acierto() { return acierto; },
    get vida() { return jugador.vida; },
    get vidaMax() { return jugador.vidaMax; }
  };
}

// La gran visión: en el centro está el pilar de fuego y desde los bordes
// llegan empujes que echan al corazón contra las paredes. Cada empuje se
// anuncia antes con un resplandor en el borde, para que se pueda dejar pasar
// el golpe. Fuera del charco de luz la visión aprieta: si el corazón se queda
// fuera demasiado tiempo, golpea y lo devuelve al pilar. Aguantar hasta el
// final es la victoria.
function crearResistir(d, azar) {
  const ancho = d.ancho || 400;
  const alto = d.alto || 260;
  const duracion = d.duracion || 20;
  const vida = d.vida || 3;
  const ritmo = d.ritmo || 2.4;
  const ritmoMin = d.ritmoMin || 1.2;
  const empuje = d.empuje || 290;
  const empujeMax = d.empujeMax || 500;
  const velocidadJugador = d.velocidadJugador || 190;
  const aviso = d.aviso || 0.55;
  // El charco de luz alrededor del pilar: se va cerrando mientras dura la vision.
  const foco = d.foco || 104;
  const focoMin = d.focoMin || 26;
  // Cuanto tiempo se puede estar fuera de la luz antes de que la vision golpee.
  const margen = d.margen || 1.2;
  const margenMin = d.margenMin || 0.35;
  const centro = { x: ancho / 2, y: alto / 2 };

  const jugador = { x: centro.x, y: centro.y, r: 9, vida, vidaMax: vida, vx: 0, vy: 0 };
  const ondas = [];
  let tiempo = 0;
  let siguiente = 1.3;
  let fuerzaX = 0;
  let fuerzaY = 0;
  let aguantadas = 0;
  let estado = "jugando";
  let golpe = 0;
  let invulnerable = 0;
  let fuera = 0;

  const avance = () => Math.min(1, tiempo / duracion);
  const radio = () => foco + (focoMin - foco) * avance();
  // La vision aprieta cada vez mas: el margen para estar fuera se acorta.
  const margenActual = () => margen + (margenMin - margen) * avance();

  // El aviso: un resplandor en el borde por donde va a venir el empuje.
  function anunciar() {
    ondas.push({ ang: azar() * Math.PI * 2, t: 0, dur: 1.5, aviso, empujada: false });
    siguiente = tiempo + (ritmo + (ritmoMin - ritmo) * avance()) * (0.85 + azar() * 0.3);
  }

  function aplicar(ang) {
    const fuerza = empuje + (empujeMax - empuje) * avance();
    fuerzaX += Math.cos(ang) * fuerza;
    fuerzaY += Math.sin(ang) * fuerza;
    aguantadas++;
  }

  function chocar() {
    jugador.vida--;
    golpe = 0.35;
    invulnerable = 1.2;
    jugador.x = centro.x;
    jugador.y = centro.y;
    jugador.vx = 0;
    jugador.vy = 0;
    fuerzaX = 0;
    fuerzaY = 0;
    fuera = 0;
  }

  function actualizar(dt, moverX = 0, moverY = 0) {
    if (estado !== "jugando") return estado;
    tiempo += dt;
    if (golpe > 0) golpe = Math.max(0, golpe - dt);
    if (invulnerable > 0) invulnerable = Math.max(0, invulnerable - dt);

    // El peso de la visión empuja, pero se va apagando: hay tiempo de volver.
    const apagado = Math.exp(-2.2 * dt);
    fuerzaX *= apagado;
    fuerzaY *= apagado;

    const largo = Math.hypot(moverX, moverY);
    const k = largo > 1 ? 1 / largo : 1;
    jugador.vx = moverX * k * velocidadJugador + fuerzaX;
    jugador.vy = moverY * k * velocidadJugador + fuerzaY;
    jugador.x += jugador.vx * dt;
    jugador.y += jugador.vy * dt;

    if (tiempo >= siguiente) anunciar();
    for (let i = ondas.length - 1; i >= 0; i--) {
      const o = ondas[i];
      o.t += dt;
      if (!o.empujada && o.t >= o.aviso) {
        o.empujada = true;
        aplicar(o.ang);
      }
      if (o.t >= o.dur) ondas.splice(i, 1);
    }

    // Fuera de la luz la vision aprieta: si no se vuelve al pilar, golpea.
    const distancia = Math.hypot(jugador.x - centro.x, jugador.y - centro.y);
    if (invulnerable > 0) {
      fuera = 0;
    } else if (distancia > radio()) {
      fuera += dt;
      if (fuera >= margenActual()) chocar();
    } else {
      fuera = Math.max(0, fuera - dt * 0.6);
    }

    // El corazon contra la pared: golpea y vuelve al pilar.
    const borde = jugador.r;
    if (
      invulnerable <= 0 &&
      (jugador.x <= borde || jugador.x >= ancho - borde || jugador.y <= borde || jugador.y >= alto - borde)
    ) {
      chocar();
    }
    if (jugador.vida <= 0) estado = "perdido";
    else if (tiempo >= duracion) estado = "ganado";
    return estado;
  }

  return {
    tipo: "resistir",
    ancho,
    alto,
    duracion,
    jugador,
    ondas,
    centro,
    actualizar,
    get tiempo() { return tiempo; },
    get aguantadas() { return aguantadas; },
    get radio() { return radio(); },
    get estado() { return estado; },
    get golpe() { return golpe; },
    get vida() { return jugador.vida; },
    get vidaMax() { return jugador.vidaMax; }
  };
}
