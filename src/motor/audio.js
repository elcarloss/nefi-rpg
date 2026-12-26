// Sonido del juego: avisos cortos, ambiente continuo y musica por capitulo.
import { crearAmbientes, ambienteDeCapitulo, ruidoBlanco } from "./ambientes.js";

export function crearAudio() {
  let ctx = null;
  let maestro = null;
  let viento = null;
  let ambientes = null;
  let capituloActual = null;
  let activo = true;

  function iniciar() {
    if (ctx || !activo) return;
    try {
      const Clase = window.AudioContext || window.webkitAudioContext;
      if (!Clase) return;
      ctx = new Clase();
      maestro = ctx.createGain();
      maestro.gain.value = 0.5;
      maestro.connect(ctx.destination);

      // Viento: ruido filtrado con vaivén lento.
      const largo = ctx.sampleRate * 3;
      const buffer = ctx.createBuffer(1, largo, ctx.sampleRate);
      const datos = buffer.getChannelData(0);
      let semilla = 12345;
      for (let i = 0; i < largo; i++) {
        semilla = (semilla * 1103515245 + 12345) % 2147483648;
        datos[i] = (semilla / 1073741824 - 1) * 0.5;
      }
      const fuente = ctx.createBufferSource();
      fuente.buffer = buffer;
      fuente.loop = true;
      const filtro = ctx.createBiquadFilter();
      filtro.type = "bandpass";
      filtro.frequency.value = 420;
      filtro.Q.value = 0.6;
      const ganancia = ctx.createGain();
      ganancia.gain.value = 0.05;
      const lfo = ctx.createOscillator();
      lfo.frequency.value = 0.08;
      const lfoGanancia = ctx.createGain();
      lfoGanancia.gain.value = 0.03;
      lfo.connect(lfoGanancia);
      lfoGanancia.connect(ganancia.gain);
      fuente.connect(filtro);
      filtro.connect(ganancia);
      ganancia.connect(maestro);
      fuente.start();
      lfo.start();
      viento = { fuente, ganancia, filtro };
      ambientes = crearAmbientes(ctx, maestro);
      // Si ya se habia pedido un capitulo antes de arrancar el audio, aplicarlo ahora.
      if (capituloActual) {
        try { ambientes.cambiar(ambienteDeCapitulo(capituloActual)); } catch (e) { /* sin ambientes */ }
      }
    } catch (e) {
      ctx = null;
    }
  }

  function tono(frecuencia, duracion, tipo = "sine", volumen = 0.12, retraso = 0) {
    if (!ctx || !activo) return;
    try {
      const ahora = ctx.currentTime + retraso;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = tipo;
      osc.frequency.value = frecuencia;
      g.gain.setValueAtTime(0.0001, ahora);
      g.gain.exponentialRampToValueAtTime(volumen, ahora + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, ahora + duracion);
      osc.connect(g);
      g.connect(maestro);
      osc.start(ahora);
      osc.stop(ahora + duracion + 0.05);
    } catch (e) {
      /* sin sonido */
    }
  }

  return {
    iniciar,
    get contexto() {
      return ctx;
    },
    get ambientes() {
      return ambientes;
    },
    get activo() {
      return activo;
    },
    alternar() {
      activo = !activo;
      if (maestro) maestro.gain.value = activo ? 0.5 : 0;
      if (activo) {
        iniciar();
        // Recuperamos el ambiente del capitulo en el que estamos.
        if (ctx && ambientes && capituloActual) {
          try { ambientes.cambiar(ambienteDeCapitulo(capituloActual)); } catch (e) { /* sin ambientes */ }
        }
      } else if (ambientes) {
        ambientes.silenciar();
      }
      return activo;
    },
    clic() {
      tono(520, 0.07, "triangle", 0.05);
    },
    // Las partidas suben: dos notas que se abren, como una bocanada de aire.
    sube() {
      tono(587, 0.12, "sine", 0.05);
      tono(880, 0.22, "sine", 0.04, 0.07);
    },
    // Y bajan: el mismo tono, pero cayendo.
    baja() {
      tono(392, 0.14, "sine", 0.05);
      tono(294, 0.26, "sine", 0.045, 0.08);
    },
    // Un golpe seco: el cuerpo, una flecha, el mazo.
    golpe() {
      tono(150, 0.16, "square", 0.05);
      tono(90, 0.24, "sine", 0.06, 0.02);
    },
    // Un paso sobre la arena o la tierra: un ruido corto y seco.
    pasoSuave() {
      if (!ctx || !activo) return;
      try {
        const fuente = ctx.createBufferSource();
        fuente.buffer = ruidoBlanco(ctx, 0.16, 993);
        const filtro = ctx.createBiquadFilter();
        filtro.type = "bandpass";
        filtro.frequency.value = 520;
        filtro.Q.value = 0.9;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, ctx.currentTime);
        g.gain.exponentialRampToValueAtTime(0.045, ctx.currentTime + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.15);
        fuente.connect(filtro);
        filtro.connect(g);
        g.connect(maestro);
        fuente.start();
        fuente.stop(ctx.currentTime + 0.17);
      } catch (e) {
        /* sin sonido */
      }
    },
    // La madera del barco que cruje con el oleaje.
    crujido() {
      if (!ctx || !activo) return;
      try {
        const fuente = ctx.createBufferSource();
        fuente.buffer = ruidoBlanco(ctx, 0.9, 4477);
        const filtro = ctx.createBiquadFilter();
        filtro.type = "lowpass";
        filtro.frequency.setValueAtTime(700, ctx.currentTime);
        filtro.frequency.exponentialRampToValueAtTime(180, ctx.currentTime + 0.85);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, ctx.currentTime);
        g.gain.exponentialRampToValueAtTime(0.05, ctx.currentTime + 0.12);
        g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.85);
        fuente.connect(filtro);
        filtro.connect(g);
        g.connect(maestro);
        fuente.start();
        fuente.stop(ctx.currentTime + 0.9);
      } catch (e) {
        /* sin sonido */
      }
    },
    paso() {
      tono(392, 0.25, "sine", 0.09);
      tono(587, 0.35, "sine", 0.07, 0.12);
    },
    campana() {
      tono(784, 1.1, "sine", 0.09);
      tono(1175, 1.3, "sine", 0.05, 0.08);
      tono(1568, 1.5, "sine", 0.03, 0.16);
    },
    tension() {
      tono(110, 0.9, "sawtooth", 0.05);
      tono(104, 0.9, "sawtooth", 0.04, 0.05);
    },
    // Ajusta el paisaje a la hora y a la escena del paso actual,
    // sin cambiar la musica si el capitulo sigue siendo el mismo.
    ambiente(hora, escena) {
      if (!ctx || !ambientes) return;
      try {
        ambientes.ajustar(hora, escena);
      } catch (e) {
        /* sin ambientes */
      }
    },
    // Cambia la musica y el paisaje segun el capitulo en el que estamos.
    capitulo(id) {
      capituloActual = id;
      if (!ctx || !ambientes) return;
      try {
        // Un capitulo nuevo empieza sin la musica de un evento ni la de persecucion.
        ambientes.evento(null);
        ambientes.intensidad(0);
        ambientes.cambiar(ambienteDeCapitulo(id));
      } catch (e) {
        /* sin ambientes */
      }
    },
    // Musica de accion para los eventos importantes (los retos): sustituye a la
    // del capitulo mientras dura el evento.
    accion(activa) {
      if (!ctx || !ambientes) return;
      try {
        ambientes.evento(activa ? "accion" : null);
      } catch (e) {
        /* sin ambientes */
      }
    },
    // Intensidad de la melodia, de 0 a 1, cuando persiguen a Nefi.
    intensidad(nivel) {
      if (!ctx || !ambientes) return;
      try {
        ambientes.intensidad(nivel);
      } catch (e) {
        /* sin ambientes */
      }
    },

    // --- Efectos de sonido de los capitulos 5 a 8 ---
    // Un arpegio ascendente: la aparicion de la Liahona.
    liahona() {
      const base = 440;
      [0, 4, 7, 12, 16].forEach((semi, i) => {
        tono(base * Math.pow(2, semi / 12), 0.5, "sine", 0.07, i * 0.11);
      });
      tono(base * 0.5, 1.6, "triangle", 0.05, 0.02);
    },
    // El agua que corre: el manantial y el río de la visión.
    agua() {
      if (!ctx || !activo) return;
      try {
        const fuente = ctx.createBufferSource();
        fuente.buffer = ruidoBlanco(ctx, 1.6, 7723);
        const filtro = ctx.createBiquadFilter();
        filtro.type = "bandpass";
        filtro.frequency.setValueAtTime(900, ctx.currentTime);
        filtro.frequency.exponentialRampToValueAtTime(1700, ctx.currentTime + 0.6);
        filtro.frequency.exponentialRampToValueAtTime(700, ctx.currentTime + 1.5);
        filtro.Q.value = 1.1;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, ctx.currentTime);
        g.gain.exponentialRampToValueAtTime(0.05, ctx.currentTime + 0.18);
        g.gain.setValueAtTime(0.05, ctx.currentTime + 1.1);
        g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 1.55);
        fuente.connect(filtro);
        filtro.connect(g);
        g.connect(maestro);
        fuente.start();
        fuente.stop(ctx.currentTime + 1.6);
      } catch (e) {
        /* sin sonido */
      }
    },
    // El fruto de la vida: una nota dulce y un brillo.
    fruto() {
      tono(784, 0.4, "sine", 0.08);
      tono(1046, 0.6, "sine", 0.06, 0.1);
      tono(1318, 0.8, "triangle", 0.04, 0.22);
    },
    // La escritura sobre las planchas: el roce del estilo.
    escribir() {
      for (let i = 0; i < 6; i++) {
        tono(1200 + i * 90, 0.05, "triangle", 0.035, i * 0.13);
      }
    },
    // El sol que sale sobre las dunas.
    amanecer() {
      [392, 494, 587, 784].forEach((f, i) => {
        tono(f, 1.2, "sine", 0.06, i * 0.22);
      });
    },
    // Las cadenas que te atan y el crujido de la madera.
    cadenas() {
      if (!ctx || !activo) return;
      try {
        for (let i = 0; i < 7; i++) {
          const g = ctx.createGain();
          const ini = ctx.currentTime + i * 0.09;
          g.gain.setValueAtTime(0.0001, ini);
          g.gain.exponentialRampToValueAtTime(0.06, ini + 0.01);
          g.gain.exponentialRampToValueAtTime(0.0001, ini + 0.11);
          g.connect(maestro);
          for (let k = 0; k < 3; k++) {
            const osc = ctx.createOscillator();
            osc.type = "square";
            osc.frequency.value = 620 + k * 340 + i * 45;
            osc.connect(g);
            osc.start(ini);
            osc.stop(ini + 0.12);
          }
        }
      } catch (e) {
        /* sin sonido */
      }
    },
    // La mano del Señor que te desata las ligaduras: un acorde que se abre.
    desatado() {
      [261, 329, 392, 523].forEach((f, i) => {
        tono(f, 1.5, "sine", 0.06, i * 0.08);
      });
      tono(1046, 2.0, "sine", 0.04, 0.4);
    },
    // El vapor de tinieblas: un zumbido grave que ahoga los armónicos.
    tinieblas() {
      tono(72, 1.6, "sawtooth", 0.045);
      tono(68, 1.6, "sawtooth", 0.035, 0.05);
      tono(96, 1.2, "triangle", 0.025, 0.2);
    },
    // La tierra removida al sembrar.
    sembrar() {
      if (!ctx || !activo) return;
      try {
        const fuente = ctx.createBufferSource();
        fuente.buffer = ruidoBlanco(ctx, 0.7, 5150);
        const filtro = ctx.createBiquadFilter();
        filtro.type = "lowpass";
        filtro.frequency.value = 700;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, ctx.currentTime);
        g.gain.exponentialRampToValueAtTime(0.06, ctx.currentTime + 0.1);
        g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.65);
        fuente.connect(filtro);
        filtro.connect(g);
        g.connect(maestro);
        fuente.start();
        fuente.stop(ctx.currentTime + 0.7);
      } catch (e) {
        /* sin sonido */
      }
    },
    // La voz del Señor en la visión.
    voz() {
      [330, 330, 392, 392, 440, 330].forEach((f, i) => {
        tono(f, 0.32, "sine", 0.055, i * 0.2);
      });
    },
    // El mar en calma: el oleaje que llega a la orilla.
    olas() {
      if (!ctx || !activo) return;
      try {
        const fuente = ctx.createBufferSource();
        fuente.buffer = ruidoBlanco(ctx, 2.4, 3311);
        const filtro = ctx.createBiquadFilter();
        filtro.type = "lowpass";
        filtro.frequency.setValueAtTime(300, ctx.currentTime);
        filtro.frequency.exponentialRampToValueAtTime(900, ctx.currentTime + 1.1);
        filtro.frequency.exponentialRampToValueAtTime(260, ctx.currentTime + 2.3);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, ctx.currentTime);
        g.gain.exponentialRampToValueAtTime(0.07, ctx.currentTime + 0.9);
        g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 2.35);
        fuente.connect(filtro);
        filtro.connect(g);
        g.connect(maestro);
        fuente.start();
        fuente.stop(ctx.currentTime + 2.4);
      } catch (e) {
        /* sin sonido */
      }
    },
    // La tempestad: el trueno y el viento que la desata.
    tormenta() {
      if (!ctx || !activo) return;
      try {
        const fuente = ctx.createBufferSource();
        fuente.buffer = ruidoBlanco(ctx, 3.2, 8821);
        const filtro = ctx.createBiquadFilter();
        filtro.type = "lowpass";
        filtro.frequency.setValueAtTime(1400, ctx.currentTime);
        filtro.frequency.exponentialRampToValueAtTime(180, ctx.currentTime + 2.8);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, ctx.currentTime);
        g.gain.exponentialRampToValueAtTime(0.11, ctx.currentTime + 0.12);
        g.gain.exponentialRampToValueAtTime(0.03, ctx.currentTime + 1.2);
        g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 3.1);
        fuente.connect(filtro);
        filtro.connect(g);
        g.connect(maestro);
        fuente.start();
        fuente.stop(ctx.currentTime + 3.2);
      } catch (e) {
        /* sin sonido */
      }
      tono(58, 2.2, "sawtooth", 0.05, 0.05);
    },
    // El mazo sobre la madera: el trabajo del astillero.
    madera() {
      for (let i = 0; i < 4; i++) {
        tono(180 + (i % 2) * 40, 0.09, "square", 0.06, i * 0.32);
        tono(90, 0.12, "triangle", 0.07, i * 0.32);
      }
    },
    // Detiene el sonido mientras la app o la pestaña están en segundo plano.
    suspender() {
      if (ctx && ctx.state === "running") ctx.suspend().catch(() => {});
    },
    reanudar() {
      if (ctx && ctx.state === "suspended") ctx.resume().catch(() => {});
    },
    silenciarAmbientes() {
      if (ambientes) ambientes.silenciar();
    }
  };
}
