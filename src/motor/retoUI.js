// Interfaz del reto: pantalla negra, caja de combate y barras, al estilo de Undertale.
import { crearBatalla } from "./reto.js";

// [teclado, táctil]
const AYUDAS = {
  proteger: ["Mueve el corazón con WASD o las flechas · Esc: pausa", "Mueve el corazón con el joystick"],
  esquivar: ["Esquiva con WASD o las flechas · Esc: pausa", "Esquiva con el joystick"],
  liberarse: [
    "Espera a que una cuerda se ponga roja y tira en dirección contraria · Esc: pausa",
    "Espera a que una cuerda se ponga roja y tira con el joystick en dirección contraria"
  ],
  resistir: [
    "La visión te empuja: vuelve al pilar de fuego antes de llegar a la pared · Esc: pausa",
    "La visión te empuja: vuelve al pilar de fuego con el joystick"
  ],
  talar: [
    "Da el golpe cuando el corazón esté sobre la veta que sube y baja · E o Espacio: hachazo · Esc: pausa",
    "Da el golpe cuando el corazón esté sobre la veta: toca el botón de hablar"
  ],
  minar: [
    "Memoriza el camino de la veta y repítelo moviendo el pico de casilla en casilla · Esc: pausa",
    "Memoriza el camino de la veta y repítelo con el joystick"
  ],
  coser: [
    "Cose dentro de la costura y fuera del roto: aguanta hasta el final · E o Espacio: puntada · Esc: pausa",
    "Cose dentro de la costura y fuera del roto: aguanta hasta el final"
  ],
  no_mirar: [
    "No te muevas: el vapor sube desde atrás y mirarlo lo pierde todo · Esc: pausa",
    "No te muevas: el vapor sube desde atrás y mirarlo lo pierde todo"
  ],
  cazar: [
    "Acércate a la presa sin espantarla y dispara cuando esté a tiro · E o Espacio: disparo · Esc: pausa",
    "Acércate a la presa y dispara cuando esté a tiro"
  ],
  sembrar: [
    "Pisa cada montoncito del campo y siembra · E o Espacio: siembra · Esc: pausa",
    "Pisa cada montoncito del campo y siembra"
  ],
  remar: [
    "El oleaje empuja el barco: mantén el timón en la línea de la derrota · Esc: pausa",
    "El oleaje empuja el barco: mantén el timón en la línea de la derrota"
  ]
};

export function crearRetoUI({ entrada, ui, audio }) {
  const capa = document.getElementById("reto");
  const lienzo = document.getElementById("reto-lienzo");
  const texto = document.getElementById("reto-texto");
  const barraVida = document.getElementById("reto-vida");
  const barraTiempo = document.getElementById("reto-tiempo");
  const etiquetaVida = document.getElementById("reto-vida-etiqueta");
  const etiquetaTiempo = document.getElementById("reto-tiempo-etiqueta");
  const ayuda = document.getElementById("reto-ayuda");
  const ctx = lienzo.getContext("2d");
  let activa = false;
  let batallaActual = null;

  function circulo(x, y, r) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  function piedra(p) {
    ctx.fillStyle = "#9a958c";
    circulo(p.x, p.y, p.r);
    ctx.fillStyle = "#5c5852";
    circulo(p.x - 1.5, p.y - 1.5, p.r * 0.45);
  }

  function corazon(j, destello) {
    ctx.fillStyle = destello ? "#fff" : "#e2483d";
    ctx.beginPath();
    ctx.moveTo(j.x, j.y + j.r);
    ctx.bezierCurveTo(j.x - j.r * 1.7, j.y - j.r * 0.2, j.x - j.r * 0.8, j.y - j.r * 1.4, j.x, j.y - j.r * 0.4);
    ctx.bezierCurveTo(j.x + j.r * 0.8, j.y - j.r * 1.4, j.x + j.r * 1.7, j.y - j.r * 0.2, j.x, j.y + j.r);
    ctx.fill();
  }

  function dibujarProteger(b) {
    // Lehi, en el centro de la caja.
    const o = b.objetivo;
    const herido = b.golpe > 0;
    ctx.fillStyle = herido ? "rgba(226, 72, 61, 0.6)" : "rgba(230, 184, 92, 0.2)";
    circulo(o.x, o.y, o.r + 12);
    ctx.fillStyle = herido ? "#f3b0a6" : "#e8dcc0";
    ctx.beginPath();
    ctx.moveTo(o.x - 11, o.y + 15);
    ctx.lineTo(o.x + 11, o.y + 15);
    ctx.lineTo(o.x + 7, o.y - 4);
    ctx.lineTo(o.x - 7, o.y - 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = herido ? "#f3b0a6" : "#d9b08c";
    circulo(o.x, o.y - 9, 6);
    for (const p of b.piedras) piedra(p);
  }

  function ola(p, b) {
    const arriba = p.hueco - p.huecoAlto / 2;
    const abajo = p.hueco + p.huecoAlto / 2;
    ctx.fillStyle = "#3f86d8";
    ctx.fillRect(p.x - p.ancho / 2, 0, p.ancho, Math.max(0, arriba));
    ctx.fillRect(p.x - p.ancho / 2, abajo, p.ancho, Math.max(0, b.alto - abajo));
    // La cresta.
    ctx.fillStyle = "#a9d0f7";
    for (let y = 8; y < b.alto; y += 16) {
      if (y > arriba - 5 && y < abajo + 5) continue;
      circulo(p.x, y, 4);
    }
  }

  function rayo(p, b) {
    if (p.t < p.aviso) {
      // El aviso: la columna se va encendiendo.
      const k = p.t / p.aviso;
      ctx.fillStyle = "rgba(245, 225, 120, " + (0.06 + 0.18 * k).toFixed(3) + ")";
      ctx.fillRect(p.x - p.ancho / 2, 0, p.ancho, b.alto);
      return;
    }
    ctx.fillStyle = "rgba(255, 244, 170, 0.9)";
    ctx.fillRect(p.x - p.ancho / 2, 0, p.ancho, b.alto);
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(p.x - 7, 0);
    for (let y = 26, i = 1; y <= b.alto; y += 26, i++) ctx.lineTo(p.x + (i % 2 ? 8 : -8), y);
    ctx.stroke();
  }

  function dibujarEsquivar(b) {
    const j = b.jugador;
    if (b.variante === "tempestad") {
      for (const p of b.peligros) {
        if (p.tipo === "ola") ola(p, b);
        else rayo(p, b);
      }
      // El barco: el casco y el mástil bajo el corazón.
      ctx.fillStyle = "#8a5a2b";
      ctx.beginPath();
      ctx.moveTo(j.x - 18, j.y + 5);
      ctx.lineTo(j.x + 18, j.y + 5);
      ctx.lineTo(j.x + 11, j.y + 15);
      ctx.lineTo(j.x - 11, j.y + 15);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#d2b07a";
      ctx.fillRect(j.x - 1, j.y - 18, 2, 23);
    } else {
      // La oquedad de la roca, al final del camino.
      ctx.fillStyle = "#5a534a";
      ctx.beginPath();
      ctx.arc(b.ancho + 4, b.alto / 2, 34, Math.PI / 2, Math.PI * 1.5);
      ctx.fill();
      ctx.fillStyle = "#000";
      ctx.beginPath();
      ctx.arc(b.ancho + 4, b.alto / 2, 19, Math.PI / 2, Math.PI * 1.5);
      ctx.fill();
      for (const p of b.peligros) piedra(p);
    }
  }

  function dibujarLiberarse(b) {
    const j = b.jugador;
    for (const c of b.cuerdas) {
      if (c.estado === "rota") continue;
      const x0 = j.x + c.dx * (j.r + 3);
      const y0 = j.y + c.dy * (j.r + 3);
      const largoX = c.dx > 0 ? b.ancho - x0 : c.dx < 0 ? x0 : Infinity;
      const largoY = c.dy > 0 ? b.alto - y0 : c.dy < 0 ? y0 : Infinity;
      const largo = Math.min(largoX, largoY);
      ctx.lineWidth = c.estado === "tirando" ? 5 : 3;
      ctx.strokeStyle = c.estado === "tirando" ? "#e2483d" : c.estado === "tensando" ? "#f1e3b8" : "#9c8a63";
      // Una cuerda ya aflojada se dibuja a trazos.
      ctx.setLineDash(c.estado === "floja" && c.tirones > 0 ? [7, 6] : []);
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      if (c.estado === "tensando") {
        // La cuerda se va poniendo tensa: la onda se achica.
        const onda = 7 * (1 - Math.min(1, c.t / c.espera));
        const pasos = 8;
        for (let i = 1; i <= pasos; i++) {
          const f = i / pasos;
          const lado = i === pasos ? 0 : (i % 2 ? 1 : -1) * onda;
          ctx.lineTo(x0 + c.dx * largo * f - c.dy * lado, y0 + c.dy * largo * f + c.dx * lado);
        }
      } else {
        ctx.lineTo(x0 + c.dx * largo, y0 + c.dy * largo);
      }
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = ctx.strokeStyle;
      circulo(x0, y0, 3.5);
    }
  }

  function dibujarResistir(b) {
    const c = b.centro;
    const j = b.jugador;
    // El pilar de fuego, en el centro de la caja.
    const parpadeo = 0.82 + 0.18 * Math.sin(b.tiempo * 8.5);
    const fuego = ctx.createLinearGradient(c.x - 16, 0, c.x + 16, 0);
    fuego.addColorStop(0, "rgba(210,110,30,0)");
    fuego.addColorStop(0.32, "rgba(255,206,110," + (0.5 * parpadeo).toFixed(3) + ")");
    fuego.addColorStop(0.5, "rgba(255,250,225," + (0.9 * parpadeo).toFixed(3) + ")");
    fuego.addColorStop(0.68, "rgba(255,206,110," + (0.5 * parpadeo).toFixed(3) + ")");
    fuego.addColorStop(1, "rgba(210,110,30,0)");
    ctx.fillStyle = fuego;
    ctx.fillRect(c.x - 16, 0, 32, b.alto);

    // El charco de luz alrededor del pilar: el sitio donde hay que quedarse.
    // Se va cerrando mientras dura la vision.
    const radio = b.radio;
    const luz = ctx.createRadialGradient(c.x, c.y, 4, c.x, c.y, radio);
    luz.addColorStop(0, "rgba(255,232,170,0.34)");
    luz.addColorStop(0.75, "rgba(255,214,130,0.16)");
    luz.addColorStop(1, "rgba(255,232,170,0)");
    ctx.fillStyle = luz;
    ctx.beginPath();
    ctx.arc(c.x, c.y, radio, 0, Math.PI * 2);
    ctx.fill();

    // Las ondas de la visión: primero el aviso en el borde, luego el empuje.
    for (const o of b.ondas) {
      const dx = Math.cos(o.ang);
      const dy = Math.sin(o.ang);
      const horizontal = Math.abs(dx) >= Math.abs(dy);
      // El aviso se enciende en el borde POR DONDE VIENE el empuje, y la flecha
      // apunta hacia donde va a echar al corazon.
      const ex = horizontal ? (dx > 0 ? 0 : b.ancho) : c.x;
      const ey = horizontal ? c.y : (dy > 0 ? 0 : b.alto);
      if (!o.empujada) {
        // El aviso: el borde se enciende poco a poco.
        const k = Math.min(1, o.t / o.aviso);
        ctx.strokeStyle = "rgba(255,236,170," + (0.25 + 0.7 * k).toFixed(3) + ")";
        ctx.lineWidth = 4 + 8 * k;
        ctx.beginPath();
        if (horizontal) {
          ctx.moveTo(ex + dx * 26, c.y - 34);
          ctx.lineTo(ex + dx * 26, c.y + 34);
        } else {
          ctx.moveTo(c.x - 34, ey + dy * 26);
          ctx.lineTo(c.x + 34, ey + dy * 26);
        }
        ctx.stroke();
        // La flecha: por ahí va el empuje.
        ctx.fillStyle = "rgba(255,236,170," + (0.3 + 0.6 * k).toFixed(3) + ")";
        ctx.beginPath();
        const tam = 9 + 5 * k;
        if (horizontal) {
          ctx.moveTo(ex + dx * (26 + tam), ey);
          ctx.lineTo(ex + dx * 26, ey - tam);
          ctx.lineTo(ex + dx * 26, ey + tam);
        } else {
          ctx.moveTo(ex, ey + dy * (26 + tam));
          ctx.lineTo(ex - tam, ey + dy * 26);
          ctx.lineTo(ex + tam, ey + dy * 26);
        }
        ctx.closePath();
        ctx.fill();
      } else {
        // El empuje ya ha llegado: la onda se abre desde el centro.
        const k = (o.t - o.aviso) / (o.dur - o.aviso);
        ctx.strokeStyle = "rgba(255,214,120," + Math.max(0, 0.55 * (1 - k)).toFixed(3) + ")";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(c.x, c.y, 12 + k * 300, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // Fuera del charco de luz la visión aprieta: los bordes se ennegrecen.
    const lejos = Math.hypot(j.x - c.x, j.y - c.y);
    const presion = Math.min(0.55, Math.max(0, (lejos - radio) / 60) * 0.55);
    if (presion > 0) {
      ctx.fillStyle = "rgba(0,0,0," + presion.toFixed(3) + ")";
      ctx.fillRect(0, 0, b.ancho, 20);
      ctx.fillRect(0, b.alto - 20, b.ancho, 20);
      ctx.fillRect(0, 0, 20, b.alto);
      ctx.fillRect(b.ancho - 20, 0, 20, b.alto);
    }
  }

  // ---------- Las labores ----------

  function dibujarTalar(b) {
    // El tronco, en el centro de la caja.
    ctx.fillStyle = "#6d4a2c";
    ctx.fillRect(b.ancho / 2 - 26, 22, 52, b.alto - 44);
    ctx.fillStyle = "#8a5f38";
    ctx.fillRect(b.ancho / 2 - 20, 26, 40, b.alto - 52);
    // La veta marcada: la banda por donde va el hacha.
    const y = b.vetaY;
    ctx.fillStyle = "rgba(255, 236, 170, 0.16)";
    ctx.fillRect(0, y - b.vetaAlto / 2, b.ancho, b.vetaAlto);
    ctx.strokeStyle = "rgba(255, 236, 170, 0.6)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, y - b.vetaAlto / 2);
    ctx.lineTo(b.ancho, y - b.vetaAlto / 2);
    ctx.moveTo(0, y + b.vetaAlto / 2);
    ctx.lineTo(b.ancho, y + b.vetaAlto / 2);
    ctx.stroke();
    // El hacha, sobre la veta.
    ctx.fillStyle = "#cbb28a";
    ctx.fillRect(b.ancho / 2 - 3, y - 30, 6, 22);
    ctx.fillStyle = "#9aa4ad";
    ctx.fillRect(b.ancho / 2 - 12, y - 8, 24, 9);
    // Las astillas de la madera.
    ctx.fillStyle = "#d9b98c";
    for (let i = 0; i < b.astillas; i++) {
      const x = b.ancho / 2 - 24 + ((i * 13) % 48);
      const yy = 40 + ((i * 17) % (b.alto - 90));
      ctx.fillRect(x, yy, 5, 3);
    }
  }

  function dibujarMinar(b) {
    // La cuadricula de la veta.
    ctx.strokeStyle = "rgba(210, 190, 150, 0.22)";
    ctx.lineWidth = 1;
    const columnas = b.columnas;
    const filas = b.filas;
    const cw2 = b.ancho / columnas;
    const ch2 = b.alto / filas;
    for (let c = 1; c < columnas; c++) {
      ctx.beginPath();
      ctx.moveTo(c * cw2, 0);
      ctx.lineTo(c * cw2, b.alto);
      ctx.stroke();
    }
    for (let f = 1; f < filas; f++) {
      ctx.beginPath();
      ctx.moveTo(0, f * ch2);
      ctx.lineTo(b.ancho, f * ch2);
      ctx.stroke();
    }
    // La veta: las casillas que hay que repetir, encendidas una a una.
    if (b.fase === "mostrando") {
      const paso = b.mostrando;
      for (let i = 0; i <= paso && i < b.secuencia.length; i++) {
        const celda = b.secuencia[i];
        const activa = i === paso;
        ctx.fillStyle = activa ? "rgba(255, 214, 120, 0.55)" : "rgba(255, 214, 120, 0.18)";
        ctx.fillRect(celda.c * cw2 + 3, celda.f * ch2 + 3, cw2 - 6, ch2 - 6);
      }
    } else if (b.fase === "repitiendo") {
      // El camino ya repetido, y la casilla que toca.
      ctx.strokeStyle = "rgba(255, 214, 120, 0.55)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let i = 0; i < b.secuencia.length; i++) {
        const celda = b.secuencia[i];
        const x = cw2 * (celda.c + 0.5);
        const y = ch2 * (celda.f + 0.5);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      const objetivo = b.secuencia[Math.min(b.indice, b.secuencia.length - 1)];
      ctx.strokeStyle = "#ffe08a";
      ctx.lineWidth = 2;
      ctx.strokeRect(objetivo.c * cw2 + 4, objetivo.f * ch2 + 4, cw2 - 8, ch2 - 8);
    }
  }

  function dibujarCoser(b) {
    // La lona con su costura.
    ctx.fillStyle = "#c8b189";
    ctx.fillRect(0, 0, b.ancho, b.alto);
    ctx.fillStyle = "#b39c74";
    for (let y = 0; y < b.alto; y += 12) ctx.fillRect(0, y, b.ancho, 2);
    // La costura: la banda por donde hay que ir.
    const y = b.bandaY;
    ctx.fillStyle = "rgba(255, 246, 220, 0.5)";
    ctx.fillRect(0, y - b.bandaAlto / 2, b.ancho, b.bandaAlto);
    ctx.strokeStyle = "rgba(120, 90, 55, 0.8)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, y - b.bandaAlto / 2);
    ctx.lineTo(b.ancho, y - b.bandaAlto / 2);
    ctx.moveTo(0, y + b.bandaAlto / 2);
    ctx.lineTo(b.ancho, y + b.bandaAlto / 2);
    ctx.stroke();
    // El roto: por ahi no se puede pasar.
    const x = b.rotoX;
    ctx.fillStyle = "rgba(20, 14, 8, 0.85)";
    ctx.fillRect(x - b.rotoAncho / 2, y - b.bandaAlto / 2 - 10, b.rotoAncho, b.bandaAlto + 20);
    ctx.fillStyle = "rgba(245, 225, 170, 0.5)";
    for (let i = 0; i < 8; i++) {
      ctx.fillRect(x - b.rotoAncho / 2 + i * 5, y - b.bandaAlto / 2 - 10, 2, b.bandaAlto + 20);
    }
    // Las puntadas ya hechas.
    ctx.fillStyle = "#8a5a2b";
    for (let i = 0; i < b.puntadas; i++) ctx.fillRect(6 + i * 7, y - 2, 4, 4);
  }

  function dibujarNoMirar(b) {
    // El campo, y el arbol de la vida al fondo.
    ctx.fillStyle = "#1d2430";
    ctx.fillRect(0, 0, b.ancho, b.alto);
    ctx.fillStyle = "#2c3a4c";
    ctx.beginPath();
    ctx.moveTo(b.ancho / 2, 30);
    ctx.lineTo(b.ancho / 2 + 26, 96);
    ctx.lineTo(b.ancho / 2 - 26, 96);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#3a5068";
    ctx.beginPath();
    ctx.arc(b.ancho / 2, 34, 22, 0, Math.PI * 2);
    ctx.fill();
    // El vapor de tinieblas, que sube desde atras.
    const nivel = b.vapor;
    const alto = b.alto * nivel;
    const vapor = ctx.createLinearGradient(0, b.alto, 0, b.alto - alto);
    vapor.addColorStop(0, "rgba(6, 8, 12, 0.95)");
    vapor.addColorStop(0.7, "rgba(12, 16, 24, 0.8)");
    vapor.addColorStop(1, "rgba(20, 26, 36, 0.2)");
    ctx.fillStyle = vapor;
    ctx.fillRect(0, b.alto - alto, b.ancho, alto);
  }

  function dibujarCazar(b) {
    // El bosque: verde oscuro y unos troncos al fondo.
    ctx.fillStyle = "#1f2a1c";
    ctx.fillRect(0, 0, b.ancho, b.alto);
    ctx.fillStyle = "#26331f";
    ctx.fillRect(0, b.alto - 60, b.ancho, 60);
    ctx.fillStyle = "#2f3d26";
    for (let i = 0; i < 7; i++) {
      ctx.fillRect(16 + i * 56, 12, 9, 44);
    }
    // La presa: un ciervo con su cornamenta.
    const a = b.animal;
    ctx.fillStyle = "#8a5f38";
    ctx.beginPath();
    ctx.ellipse(a.x, a.y, 16, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#a8764a";
    ctx.beginPath();
    ctx.arc(a.x + 13, a.y - 7, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#e6d9bd";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(a.x + 14, a.y - 12);
    ctx.lineTo(a.x + 20, a.y - 22);
    ctx.moveTo(a.x + 11, a.y - 12);
    ctx.lineTo(a.x + 8, a.y - 22);
    ctx.stroke();
    // El arco, a la izquierda del corazon.
    const j = b.jugador;
    ctx.strokeStyle = "#cbb28a";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(j.x - 16, j.y, 12, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();
    // Hasta donde llega la flecha.
    ctx.strokeStyle = "rgba(255, 236, 170, 0.28)";
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.arc(a.x, a.y, b.radio, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  function dibujarSembrar(b) {
    // La tierra labrada.
    ctx.fillStyle = "#6d5233";
    ctx.fillRect(0, 0, b.ancho, b.alto);
    ctx.fillStyle = "#5c4429";
    for (let f = 0; f < b.filas; f++) {
      const alto = b.alto / b.filas;
      ctx.fillRect(0, f * alto + 6, b.ancho, 8);
    }
    // Los montoncitos.
    for (const m of b.montoncitos) {
      ctx.fillStyle = m.sembrado ? "#3f6b2a" : "#7d6039";
      ctx.beginPath();
      ctx.ellipse(m.x, m.y, 22, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      if (m.sembrado) {
        // El brote.
        ctx.strokeStyle = "#7fce5a";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(m.x, m.y);
        ctx.lineTo(m.x, m.y - 12);
        ctx.moveTo(m.x, m.y - 6);
        ctx.lineTo(m.x - 7, m.y - 12);
        ctx.moveTo(m.x, m.y - 8);
        ctx.lineTo(m.x + 7, m.y - 13);
        ctx.stroke();
      }
    }
    // El montoncito que toca: el siguiente de la fila.
    const siguiente = b.montoncitos[b.objetivo % b.montoncitos.length];
    if (siguiente) {
      ctx.strokeStyle = "rgba(255, 236, 170, 0.75)";
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.ellipse(siguiente.x, siguiente.y, 26, 14, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  function dibujarRemar(b) {
    // El mar y las olas.
    ctx.fillStyle = "#123a52";
    ctx.fillRect(0, 0, b.ancho, b.alto);
    ctx.fillStyle = "rgba(255,255,255,0.10)";
    for (let y = 0; y < b.alto; y += 18) {
      for (let x = (y / 18) % 2 ? 0 : 14; x < b.ancho; x += 30) {
        ctx.fillRect(x, y, 16, 3);
      }
    }
    // La linea de la derrota: el rumbo que hay que mantener.
    ctx.strokeStyle = "rgba(255, 236, 170, 0.4)";
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 8]);
    ctx.beginPath();
    ctx.moveTo(b.ancho / 2, 0);
    ctx.lineTo(b.ancho / 2, b.alto);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = "rgba(255, 236, 170, 0.10)";
    ctx.fillRect(b.ancho / 2 - b.zona, 0, b.zona * 2, b.alto);
    // La proa del barco, abajo.
    const j = b.jugador;
    ctx.fillStyle = "#6d4a2c";
    ctx.beginPath();
    ctx.moveTo(b.ancho / 2 - 46, b.alto);
    ctx.lineTo(b.ancho / 2 + 46, b.alto);
    ctx.lineTo(b.ancho / 2 + 26, b.alto - 40);
    ctx.lineTo(b.ancho / 2 - 26, b.alto - 40);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#4e3520";
    ctx.fillRect(b.ancho / 2 - 30, b.alto - 44, 60, 6);
  }

  function dibujar(b) {
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, b.ancho, b.alto);
    if (b.tipo === "proteger") dibujarProteger(b);
    else if (b.tipo === "esquivar") dibujarEsquivar(b);
    else if (b.tipo === "resistir") dibujarResistir(b);
    else if (b.tipo === "talar") dibujarTalar(b);
    else if (b.tipo === "minar") dibujarMinar(b);
    else if (b.tipo === "coser") dibujarCoser(b);
    else if (b.tipo === "no_mirar") dibujarNoMirar(b);
    else if (b.tipo === "cazar") dibujarCazar(b);
    else if (b.tipo === "sembrar") dibujarSembrar(b);
    else if (b.tipo === "remar") dibujarRemar(b);
    else dibujarLiberarse(b);
    // En las labores el corazon es la herramienta, no el heroe: se dibuja
    // igual, pero sin el latido del combate.
    corazon(b.jugador, b.golpe > 0 || b.acierto > 0);
  }

  function actualizarBarras(b) {
    const v = Math.max(0, b.vida / b.vidaMax);
    barraVida.style.width = v * 100 + "%";
    barraVida.style.background = v > 0.5 ? "#8fd19e" : v > 0.25 ? "#e6b85c" : "#e2483d";
    let avance;
    if (b.tipo === "liberarse") avance = b.logrados / b.necesarias;
    else if (b.tipo === "talar") avance = b.acierto / b.golpes;
    else if (b.tipo === "minar") avance = b.rondasHechas / b.rondas;
    else if (b.tipo === "coser") avance = Math.min(1, b.puntadas / 26);
    else if (b.tipo === "cazar") avance = b.cazas / b.presas;
    else if (b.tipo === "sembrar") avance = b.sembradas / b.montoncitos.length;
    else avance = Math.min(1, b.tiempo / b.duracion);
    barraTiempo.style.width = avance * 100 + "%";
  }

  // Juega un reto y devuelve "ganado", "perdido" o "salir".
  function jugar(datos) {
    return new Promise((resolver) => {
      const batalla = crearBatalla(datos);
      batallaActual = batalla;
      let pausado = false;
      let terminado = false;
      let ultimo = performance.now();
      let animacion = 0;
      let bloqueadasPrevias = batalla.bloqueadas || 0;
      let vidaPrevia = batalla.vida;
      let aciertosPrevios = batalla.logrados || 0;
      let rayosPrevios = batalla.rayos || 0;

      const tactil = document.body.classList.contains("tactil");
      const ayudas = AYUDAS[datos.tipo] || AYUDAS.proteger;
      ayuda.textContent = tactil ? ayudas[1] : ayudas[0];
      texto.textContent = datos.texto || "";
      etiquetaVida.textContent = datos.etiquetaVida || (datos.tipo === "proteger" ? "Lehi" : "Vida");
      etiquetaTiempo.textContent = datos.etiquetaTiempo || "Tiempo";

      function cerrar(resultado) {
        cancelAnimationFrame(animacion);
        window.removeEventListener("keydown", alPulsar);
        activa = false;
        batallaActual = null;
        capa.classList.add("oculto");
        document.body.classList.remove("en-reto");
        resolver(resultado);
      }

      async function pausar() {
        if (pausado || terminado) return;
        pausado = true;
        const op = await ui.menu(
          [
            { id: "continuar", texto: "Continuar", principal: true },
            { id: "salir", texto: "Salir del reto" }
          ],
          "Pausa"
        );
        if (op === "salir") {
          terminado = true;
          cerrar("salir");
          return;
        }
        pausado = false;
        ultimo = performance.now();
      }

      function alPulsar(e) {
        if (e.code === "Escape" || e.code === "KeyP") {
          e.preventDefault();
          pausar();
        }
      }

      function cuadro(ahora) {
        animacion = requestAnimationFrame(cuadro);
        const dt = Math.min(0.05, Math.max(0, (ahora - ultimo) / 1000));
        ultimo = ahora;
        if (pausado || terminado) return;
        const e = entrada.actualizar();
        batalla.actualizar(dt, e.moverX, -e.moverY, entrada.consumirAccion());
        const bloqueadas = batalla.bloqueadas || 0;
        if (bloqueadas > bloqueadasPrevias) {
          bloqueadasPrevias = bloqueadas;
          if (audio && audio.clic) audio.clic();
        }
        if (batalla.vida < vidaPrevia) {
          vidaPrevia = batalla.vida;
          if (audio && audio.cadenas) audio.cadenas();
        }
        const aciertos = batalla.logrados || 0;
        if (aciertos > aciertosPrevios) {
          aciertosPrevios = aciertos;
          if (audio && audio.clic) audio.clic();
        }
        const rayos = batalla.rayos || 0;
        if (rayos > rayosPrevios) {
          rayosPrevios = rayos;
          if (audio && audio.tormenta) audio.tormenta();
        }
        dibujar(batalla);
        actualizarBarras(batalla);
        if (batalla.estado !== "jugando") {
          terminado = true;
          texto.textContent = batalla.estado === "ganado"
            ? datos.textoExito || "¡Lo has logrado!"
            : datos.textoFallo || "No lo has logrado.";
          setTimeout(() => cerrar(batalla.estado), 1500);
        }
      }

      activa = true;
      capa.classList.remove("oculto");
      document.body.classList.add("en-reto");
      // El lienzo se ajusta al tamaño real en pantalla para que no se vea borroso.
      const escala = Math.min(3, Math.max(1, (lienzo.clientWidth / batalla.ancho) * (window.devicePixelRatio || 1)));
      lienzo.width = Math.round(batalla.ancho * escala);
      lienzo.height = Math.round(batalla.alto * escala);
      ctx.setTransform(escala, 0, 0, escala, 0, 0);
      dibujar(batalla);
      actualizarBarras(batalla);
      window.addEventListener("keydown", alPulsar);
      animacion = requestAnimationFrame(cuadro);
    });
  }

  return {
    jugar,
    activo: () => activa,
    // La batalla en curso, para pruebas.
    batalla: () => batallaActual
  };
}
