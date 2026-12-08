// Sonido del juego: avisos cortos, ambiente continuo y musica por capitulo.
import { crearAmbientes, ambienteDeCapitulo } from "./ambientes.js";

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
    ambiente(noche) {
      if (viento && ctx) {
        viento.filtro.frequency.setTargetAtTime(noche ? 260 : 420, ctx.currentTime, 1.5);
      }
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
        ambientes.cambiar(ambienteDeCapitulo(id));
      } catch (e) {
        /* sin ambientes */
      }
    },
    silenciarAmbientes() {
      if (ambientes) ambientes.silenciar();
    }
  };
}
