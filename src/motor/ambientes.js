// Ambientes sonoros por capitulo: musica de fondo y paisaje.
// Todo se sintetiza con WebAudio, sin ficheros de audio externos.
//
// Escala de la musica judaica: se usa el modo frigio (semitonos 1-2-3-5-6-7)
// sobre re menor, con cadencia y ornamentacion. Suena antiguo y oriental.
//
// Escala del desierto: pentatónica menor, mas árida y misteriosa.

const ESCALA_FRIGIA = [0, 1, 3, 5, 6, 7, 8, 10];
const ESCALA_PENTATONICA = [0, 3, 5, 7, 10];

// ---------- Utilidades ----------
// Convierte un grado de la escala a frecuencia MIDI.
// Acepta grados negativos: se normalizan al rango 0..n-1 con octava negativa.
function normalizarGrado(grado, escala) {
  const n = escala.length;
  const octava = Math.floor(grado / n);
  const resto = grado - octava * n;
  return { octava, indice: resto };
}

function gradoAMidi(grado) {
  const { octava, indice } = normalizarGrado(grado, ESCALA_FRIGIA);
  const semitono = ESCALA_FRIGIA[indice];
  return 12 * (octava + 3) + semitono;
}

function gradoAMidiPent(grado) {
  const { octava, indice } = normalizarGrado(grado, ESCALA_PENTATONICA);
  const semitono = ESCALA_PENTATONICA[indice];
  return 12 * (octava + 3) + semitono;
}

function midiAHz(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// Ruido blanco reproducible.
export function ruidoBlanco(ctx, segundos, semilla = 1) {
  const largo = Math.floor(ctx.sampleRate * segundos);
  const buffer = ctx.createBuffer(1, largo, ctx.sampleRate);
  const datos = buffer.getChannelData(0);
  let s = semilla % 2147483647;
  if (s <= 0) s = 12345;
  for (let i = 0; i < largo; i++) {
    s = (s * 16807) % 2147483647;
    datos[i] = (s / 2147483647) * 2 - 1;
  }
  return buffer;
}

// ---------- Melodias ----------
// Cada tema es una lista de notas: [grado, duracion en pulsos, volumen].
const TEMAS = {
  // Jerusalem: modo frigio, solemne y antiguo.
  // Cada valor es el numero de corcheas que dura la nota.
  jerusalen: {
    escala: "frigia",
    base: 3,
    tempo: 112,
    notas: [
      [0, 4, 0.16], [2, 2, 0.12], [3, 2, 0.14],
      [1, 2, 0.11], [0, 4, 0.13], [null, 2, 0],
      [4, 2, 0.14], [3, 2, 0.12], [1, 4, 0.11], [null, 2, 0],
      [7, 4, 0.15], [5, 2, 0.11], [4, 2, 0.13],
      [3, 4, 0.14], [2, 2, 0.11], [0, 4, 0.12], [null, 2, 0]
    ],
    percusion: { desde: 0, cada: 8, tipo: "grave" }
  },
  // Desierto: pentatonica menor, abierta y solitaria.
  desierto: {
    escala: "pentatonica",
    base: 2,
    tempo: 96,
    notas: [
      [0, 4, 0.13], [2, 2, 0.09], [4, 2, 0.12],
      [3, 4, 0.11], [2, 2, 0.09], [null, 2, 0],
      [7, 4, 0.13], [5, 2, 0.09], [4, 2, 0.11],
      [2, 4, 0.12], [0, 2, 0.13], [null, 2, 0],
      [5, 2, 0.1], [4, 2, 0.1], [3, 2, 0.11],
      [2, 2, 0.09], [0, 4, 0.12], [null, 2, 0]
    ],
    percusion: { desde: 0, cada: 16, tipo: "suave" }
  },
  // Noche en casa de Laban: tensa, con pulso marcado.
  tension: {
    escala: "frigia",
    base: 1,
    tempo: 132,
    notas: [
      [0, 2, 0.1], [0, 2, 0.12], [1, 2, 0.11], [0, 2, 0.1],
      [3, 2, 0.12], [2, 1, 0.09], [1, 3, 0.11], [null, 2, 0],
      [0, 2, 0.1], [0, 2, 0.11], [3, 2, 0.12], [4, 2, 0.11],
      [3, 4, 0.13], [2, 2, 0.1], [1, 2, 0.1], [null, 2, 0]
    ],
    percusion: { desde: 0, cada: 4, tipo: "tenso" }
  },
  // El arbol de la vida: luminoso y esperanzado.
  arbol: {
    escala: "frigia",
    base: 5,
    tempo: 92,
    notas: [
      [0, 4, 0.12], [2, 2, 0.09], [4, 2, 0.11],
      [3, 2, 0.1], [1, 4, 0.12], [null, 2, 0],
      [5, 2, 0.11], [4, 2, 0.1], [3, 2, 0.11],
      [2, 4, 0.12], [0, 2, 0.12], [null, 2, 0],
      [5, 2, 0.1], [4, 2, 0.1], [3, 2, 0.11],
      [2, 2, 0.09], [0, 4, 0.12], [null, 2, 0]
    ],
    percusion: { desde: 0, cada: 12, tipo: "suave" }
  },
  // El valle: calmo, contemplativo.
  valle: {
    escala: "pentatonica",
    base: 4,
    tempo: 80,
    notas: [
      [0, 4, 0.11], [2, 2, 0.09], [4, 2, 0.1],
      [2, 4, 0.1], [0, 4, 0.11], [null, 2, 0],
      [5, 2, 0.1], [4, 2, 0.1], [2, 4, 0.11],
      [0, 4, 0.12], [null, 2, 0],
      [4, 2, 0.1], [3, 2, 0.1], [2, 2, 0.1],
      [0, 4, 0.11], [null, 2, 0]
    ],
    percusion: { desde: 0, cada: 16, tipo: "suave" }
  },

  // El campamento del valle: tema de raiz y de voz, con una apertura luminosa.
  // Se usa en el capitulo 5 (regreso al valle) y en el capitulo 6 (los anales).
  campamento: {
    escala: "frigia",
    base: 3,
    tempo: 84,
    notas: [
      [0, 4, 0.12], [2, 2, 0.09], [4, 2, 0.11],
      [3, 2, 0.1], [2, 2, 0.09], [0, 4, 0.12], [null, 2, 0],
      [5, 2, 0.11], [4, 2, 0.1], [3, 2, 0.11], [1, 4, 0.12], [null, 2, 0],
      [4, 2, 0.1], [5, 2, 0.11], [7, 4, 0.13], [5, 2, 0.1], [3, 2, 0.11], [2, 4, 0.12], [0, 4, 0.12], [null, 2, 0]
    ],
    percusion: { desde: 0, cada: 12, tipo: "suave" }
  },
  // El capitulo 6: los anales. Tema de lectura, pausado y elevado.
  anales: {
    escala: "frigia",
    base: 5,
    tempo: 76,
    notas: [
      [0, 6, 0.1], [null, 2, 0], [2, 4, 0.09], [1, 4, 0.1],
      [3, 4, 0.11], [null, 2, 0], [2, 4, 0.09], [0, 6, 0.11], [null, 2, 0],
      [4, 4, 0.1], [3, 4, 0.1], [2, 6, 0.11], [null, 2, 0],
      [1, 4, 0.09], [3, 4, 0.1], [4, 4, 0.11], [5, 4, 0.12], [4, 4, 0.1], [0, 6, 0.11], [null, 2, 0]
    ],
    percusion: { desde: 4, cada: 16, tipo: "suave" }
  },
  // El desierto del sur (capitulo 7): tension creciente, con notas hirientes.
  // El viaje de la Liahona no tiene motor: la musica arrastra con acordeones.
  liahona: {
    escala: "frigia",
    base: 1,
    tempo: 104,
    notas: [
      [0, 2, 0.11], [1, 2, 0.1], [0, 2, 0.11], [3, 2, 0.12],
      [2, 2, 0.1], [1, 4, 0.11], [null, 2, 0],
      [0, 2, 0.11], [2, 2, 0.11], [1, 2, 0.1], [0, 2, 0.11], [4, 4, 0.13],
      [3, 2, 0.11], [1, 2, 0.1], [0, 4, 0.12], [null, 2, 0],
      [5, 2, 0.12], [4, 2, 0.11], [3, 2, 0.11], [2, 2, 0.1], [1, 2, 0.1], [0, 4, 0.13], [null, 2, 0]
    ],
    percusion: { desde: 0, cada: 8, tipo: "grave" }
  },
  // El capitulo 7: la vision del arbol y el fruto. Luminosa y esperanzada.
  fruto: {
    escala: "frigia",
    base: 5,
    tempo: 84,
    notas: [
      [0, 4, 0.12], [2, 2, 0.09], [4, 2, 0.1], [5, 4, 0.12], [null, 2, 0],
      [4, 2, 0.1], [5, 2, 0.11], [7, 4, 0.13], [null, 2, 0],
      [5, 2, 0.11], [4, 2, 0.1], [3, 2, 0.1], [2, 4, 0.12], [0, 4, 0.12], [null, 2, 0],
      [7, 4, 0.13], [5, 2, 0.1], [4, 2, 0.1], [3, 2, 0.1], [2, 4, 0.12], [0, 4, 0.12], [null, 2, 0]
    ],
    percusion: { desde: 0, cada: 12, tipo: "suave" }
  },
  // La vision del capitulo 8: el desierto obscuro. Grave y anonima.
  tinieblas: {
    escala: "frigia",
    base: 0,
    tempo: 68,
    notas: [
      [0, 6, 0.11], [null, 2, 0], [0, 4, 0.09], [null, 2, 0],
      [1, 6, 0.1], [null, 2, 0], [0, 4, 0.09], [null, 4, 0],
      [3, 6, 0.11], [2, 4, 0.09], [null, 2, 0],
      [0, 6, 0.1], [null, 4, 0], [1, 4, 0.09], [0, 6, 0.11], [null, 2, 0]
    ],
    percusion: { desde: 0, cada: 24, tipo: "grave" }
  },
  // La revelacion de Nefi (capitulos 11 a 14): el mismo modo frigio, pero
  // mas abierto y luminoso, con notas largas.
  revelacion: {
    escala: "frigia",
    base: 3,
    tempo: 84,
    notas: [
      [0, 6, 0.11], [2, 6, 0.1], [4, 8, 0.12], [null, 4, 0],
      [3, 6, 0.1], [2, 6, 0.09], [0, 8, 0.11], [null, 4, 0],
      [4, 6, 0.11], [5, 6, 0.1], [7, 8, 0.12], [null, 4, 0],
      [5, 6, 0.1], [4, 6, 0.09], [2, 8, 0.1], [null, 4, 0]
    ],
    percusion: { desde: 0, cada: 24, tipo: "suave" }
  },
  // El astillero (capitulo 17): pentatonica, con pulso de trabajo.
  astillero: {
    escala: "pentatonica",
    base: 0,
    tempo: 104,
    notas: [
      [0, 4, 0.11], [2, 4, 0.1], [4, 4, 0.11], [2, 4, 0.09],
      [3, 4, 0.1], [4, 4, 0.11], [2, 8, 0.1],
      [0, 4, 0.11], [2, 4, 0.1], [4, 4, 0.11], [5, 4, 0.1],
      [4, 4, 0.1], [2, 4, 0.09], [0, 8, 0.11]
    ],
    percusion: { desde: 0, cada: 8, tipo: "suave" }
  },
  // La travesia (capitulo 18): el mar, amplio y lento, con oleaje.
  travesia: {
    escala: "frigia",
    base: 0,
    tempo: 76,
    notas: [
      [0, 8, 0.11], [2, 8, 0.1], [4, 8, 0.11], [null, 8, 0],
      [3, 8, 0.1], [2, 8, 0.09], [0, 8, 0.1], [null, 8, 0],
      [4, 8, 0.11], [5, 8, 0.1], [4, 8, 0.1], [2, 8, 0.09],
      [1, 8, 0.1], [0, 12, 0.11], [null, 4, 0]
    ],
    percusion: { desde: 0, cada: 16, tipo: "grave" }
  }
};

export const TEMAS_DISPONIBLES = Object.keys(TEMAS);

// ---------- Motor de ambientes ----------
// Un ambiente combina: una pista musical en bucle, un lecho de viento/polvo
// y, opcionalmente, animales que aparecen y desaparecen.

// Escena del juego -> tipo de lecho sonoro.
const TIPOS_PAIS = {
  ciudad1: "ciudad",
  ciudad3: "ciudad",
  ciudad4: "ciudad",
  desierto: "desierto",
  liahona: "desierto",
  valle: "valle",
  arbol: "valle",
  campamento: "valle",
  desiertoSur: "desierto",
  casaIsmael: "ciudad",
  vision: "valle",
  visionNefi: "valle",
  desiertoLiahona: "desierto",
  costa: "mar",
  travesia: "mar"
};

// Mapa de capitulo -> ambiente. Se elige por la escena del capitulo.
export function ambienteDeCapitulo(capitulo) {
  switch (capitulo) {
    case 1:
      return { tema: "jerusalen", paisaje: "ciudad", animales: "palomas", hora: "dia" };
    case 2:
      return { tema: "desierto", paisaje: "desierto", animales: "vibora", hora: "amanecer" };
    case 3:
      return { tema: "jerusalen", paisaje: "ciudad", animales: "palomas", hora: "tarde" };
    case 4:
      return { tema: "tension", paisaje: "ciudad", animales: "ninguno", hora: "noche" };
    case 5:
      // El regreso al valle: tema del campamento, con los grillos del ocaso.
      return { tema: "campamento", paisaje: "valle", animales: "grillos", hora: "ocaso" };
    case 6:
      // Los anales: tema pausado de lectura, en el valle a plena luz.
      return { tema: "anales", paisaje: "valle", animales: "grillos", hora: "dia" };
    case 7:
      // El viaje a casa de Ismael: el desierto del sur, tenso y con viboras.
      return { tema: "liahona", paisaje: "desierto", animales: "vibora", hora: "amanecer" };
    case 8:
      // El árbol de la vida: primero la tiniebla de la visión, luego la luz del fruto.
      return { tema: "tinieblas", paisaje: "valle", animales: "ninguno", hora: "dia" };
    case 9:
      // Las dos planchas: el mismo tema de lectura de los anales.
      return { tema: "anales", paisaje: "valle", animales: "grillos", hora: "dia" };
    case 10:
      // El Mesías que ha de venir: el tema luminoso del campamento.
      return { tema: "campamento", paisaje: "valle", animales: "grillos", hora: "tarde" };
    case 11:
    case 12:
    case 13:
    case 14:
      // La visión de Nefi: un solo tema para los cuatro capítulos.
      return { tema: "revelacion", paisaje: "valle", animales: "ninguno", hora: "dia" };
    case 15:
      // El olivo y la barra: de vuelta en la tienda, al atardecer.
      return { tema: "valle", paisaje: "valle", animales: "grillos", hora: "tarde" };
    case 16:
      // La Liahona y el arco: el desierto del sur, con su tensión.
      return { tema: "liahona", paisaje: "desierto", animales: "vibora", hora: "amanecer" };
    case 17:
      // El barco: el pulso de trabajo del astillero, con el mar de fondo.
      return { tema: "astillero", paisaje: "mar", animales: "ninguno", hora: "dia" };
    case 18:
      // La travesía: el mar abierto.
      return { tema: "travesia", paisaje: "mar", animales: "ninguno", hora: "dia" };
    default:
      return { tema: "valle", paisaje: "valle", animales: "grillos", hora: "dia" };
  }
}

// Perfil de cada paisaje: como suena el fondo continuo.
const PAISAJES = {
  ciudad: { filtro: 620, ganancia: 0.035, lfo: 0.07 },
  desierto: { filtro: 380, ganancia: 0.075, lfo: 0.11 },
  valle: { filtro: 300, ganancia: 0.045, lfo: 0.06 },
  // El mar: ruido mas grave y con mas vaiven, como el oleaje.
  mar: { filtro: 220, ganancia: 0.085, lfo: 0.14 }
};

// Animales: cada uno tiene su forma de sonar y cada cuanto aparece.
const ANIMALES = {
  palomas: {
    cada: 7000,
    primer: 2500,
    sonido(ctx, destino, t0) {
      // Aleteo y arrullo corto.
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.05, t0 + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.26);
      g.connect(destino);
      for (let i = 0; i < 5; i++) {
        const osc = ctx.createOscillator();
        osc.type = "sine";
        osc.frequency.setValueAtTime(380 + i * 22, t0);
        osc.frequency.exponentialRampToValueAtTime(190, t0 + 0.24);
        const og = ctx.createGain();
        og.gain.value = 0.16;
        osc.connect(og);
        og.connect(g);
        osc.start(t0);
        osc.stop(t0 + 0.28);
      }
    }
  },
  vibora: {
    cada: 12000,
    primer: 6000,
    sonido(ctx, destino, t0) {
      // Siseo: ruido filtrado que sube y baja rapido.
      const fuente = ctx.createBufferSource();
      fuente.buffer = ruidoBlanco(ctx, 1.1, 991);
      const filtro = ctx.createBiquadFilter();
      filtro.type = "bandpass";
      filtro.frequency.setValueAtTime(2400, t0);
      filtro.frequency.exponentialRampToValueAtTime(5200, t0 + 0.5);
      filtro.frequency.exponentialRampToValueAtTime(2600, t0 + 1.0);
      filtro.Q.value = 5;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.045, t0 + 0.15);
      g.gain.setValueAtTime(0.045, t0 + 0.8);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.05);
      fuente.connect(filtro);
      filtro.connect(g);
      g.connect(destino);
      fuente.start(t0);
      fuente.stop(t0 + 1.1);
    }
  },
  grillos: {
    cada: 4200,
    primer: 1500,
    sonido(ctx, destino, t0) {
      // Chirrido: trinos rapidos y agudos.
      for (let i = 0; i < 4; i++) {
        const osc = ctx.createOscillator();
        osc.type = "square";
        osc.frequency.value = 4300 + i * 180;
        const g = ctx.createGain();
        const ini = t0 + i * 0.055;
        g.gain.setValueAtTime(0.0001, ini);
        g.gain.exponentialRampToValueAtTime(0.012, ini + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, ini + 0.045);
        const filtro = ctx.createBiquadFilter();
        filtro.type = "bandpass";
        filtro.frequency.value = 4300;
        filtro.Q.value = 8;
        osc.connect(g);
        g.connect(filtro);
        filtro.connect(destino);
        osc.start(ini);
        osc.stop(ini + 0.05);
      }
    }
  },
  ninguno: { cada: 0, primer: 1e9, sonido() {} }
};

// Percusion: bombo grave y pandero suave.
function golpe(ctx, destino, cuando, tipo) {
  const config = {
    grave: { f: 78, dur: 0.42, vol: 0.075, ruido: 0.25 },
    suave: { f: 132, dur: 0.22, vol: 0.035, ruido: 0.5 },
    tenso: { f: 62, dur: 0.34, vol: 0.085, ruido: 0.3 }
  }[tipo] || { f: 80, dur: 0.3, vol: 0.05, ruido: 0.3 };
  const osc = ctx.createOscillator();
  osc.type = "sine";
  osc.frequency.setValueAtTime(config.f * 1.7, cuando);
  osc.frequency.exponentialRampToValueAtTime(config.f, cuando + 0.12);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, cuando);
  g.gain.exponentialRampToValueAtTime(config.vol, cuando + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, cuando + config.dur);
  osc.connect(g);
  g.connect(destino);
  osc.start(cuando);
  osc.stop(cuando + config.dur + 0.05);
}

// Un "ribbon": sostiene una nota de la escala.
function hacerRibbon(ctx, destino, midi, cuando, duracion, volumen) {
  const osc = ctx.createOscillator();
  osc.type = "triangle";
  osc.frequency.value = midiAHz(midi);
  osc.detune.value = 5;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, cuando);
  g.gain.exponentialRampToValueAtTime(volumen, cuando + 0.12);
  g.gain.setValueAtTime(volumen, cuando + duracion * 0.7);
  g.gain.exponentialRampToValueAtTime(0.0001, cuando + duracion);
  const filtro = ctx.createBiquadFilter();
  filtro.type = "lowpass";
  filtro.frequency.value = 1800;
  osc.connect(g);
  g.connect(filtro);
  filtro.connect(destino);
  osc.start(cuando);
  osc.stop(cuando + duracion + 0.05);
}

export function crearAmbientes(ctx, maestro) {
  let actual = null;
  let ultimoError = null;
  let temporizadores = [];
  let temporizadoresMusica = [];
  let ultimoAjuste = null;
  let MusicaGanancia = null;
  let PaisajeGanancia = null;
  let animalGanancia = null;

  function pararMusica() {
    for (const t of temporizadoresMusica) clearTimeout(t);
    temporizadoresMusica = [];
    if (MusicaGanancia) {
      try { MusicaGanancia.gain.cancelScheduledValues(ctx.currentTime); } catch (e) { /* nada */ }
      try { MusicaGanancia.gain.setTargetAtTime(0, ctx.currentTime, 0.6); } catch (e) { /* nada */ }
      MusicaGanancia = null;
    }
  }

  function pararPaisaje() {
    if (PaisajeGanancia) {
      try { PaisajeGanancia.gain.setTargetAtTime(0, ctx.currentTime, 0.8); } catch (e) { /* nada */ }
      PaisajeGanancia = null;
    }
    for (const t of temporizadores) clearTimeout(t);
    temporizadores = [];
  }

  function pararAnimales() {
    if (animalGanancia) {
      try { animalGanancia.gain.setTargetAtTime(0, ctx.currentTime, 0.4); } catch (e) { /* nada */ }
      animalGanancia = null;
    }
  }

  function iniciarMusica(tema) {
    const conf = TEMAS[tema];
    if (!conf) return;
    MusicaGanancia = ctx.createGain();
    MusicaGanancia.gain.value = 0;
    MusicaGanancia.connect(maestro);
    const busMusica = ctx.createGain();
    busMusica.gain.value = 1;
    busMusica.connect(MusicaGanancia);

    // Una pulsacion = una corchea (media negra). Cada valor de las notas es
    // el numero de corcheas que dura. Una frase completa dura entre 8 y 12 s.
    const pulso = (60 / conf.tempo) / 2;
    // Duracion total del compas.
    const duracionCompas = conf.notas.reduce((a, n) => a + n[1], 0) * pulso;

    // Programamos el compas con precision y lo repetimos.
    function compas(inicio) {
      let t = inicio;
      let indice = 0;
      for (const [grado, pulsos, volumen] of conf.notas) {
        const dur = pulsos * pulso;
        if (grado !== null && volumen > 0) {
          const relativo = conf.base + grado;
          const midi = conf.escala === "pentatonica" ? gradoAMidiPent(relativo) : gradoAMidi(relativo);
          // Melodia principal.
          const osc = ctx.createOscillator();
          osc.type = "triangle";
          osc.frequency.value = midiAHz(midi);
          const g = ctx.createGain();
          g.gain.setValueAtTime(0.0001, t);
          g.gain.exponentialRampToValueAtTime(volumen * 0.85, t + 0.05);
          g.gain.setValueAtTime(volumen * 0.85, t + dur * 0.65);
          g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
          osc.connect(g);
          g.connect(busMusica);
          osc.start(t);
          osc.stop(t + dur + 0.05);
          // Contracanto: una tercera por debajo, mas suave.
          if (grado % 2 === 0) {
            const bajo = conf.escala === "pentatonica" ? gradoAMidiPent(relativo - 2) : gradoAMidi(relativo - 2);
            const osc2 = ctx.createOscillator();
            osc2.type = "sine";
            osc2.frequency.value = midiAHz(bajo);
            const g2 = ctx.createGain();
            g2.gain.setValueAtTime(0.0001, t);
            g2.gain.exponentialRampToValueAtTime(volumen * 0.5, t + 0.06);
            g2.gain.exponentialRampToValueAtTime(0.0001, t + dur);
            osc2.connect(g2);
            g2.connect(busMusica);
            osc2.start(t);
            osc2.stop(t + dur + 0.05);
          }
        }
        indice++;
        t += dur;
      }
      // Percusion.
      if (conf.percusion) {
        let p = inicio + conf.percusion.desde * pulso;
        const fin = inicio + duracionCompas;
        while (p < fin) {
          golpe(ctx, busMusica, p, conf.percusion.tipo);
          p += conf.percusion.cada * pulso;
        }
      }
      return t;
    }

    // La musica tiene su propio temporizador: 'temporizadores' lo limpian
    // pararPaisaje(), que se ejecuta en cada cambio de ambiente.
    function repetir() {
      if (!MusicaGanancia) return;
      const ahora = ctx.currentTime + 0.1;
      const fin = compas(ahora);
      // La espera coincide con la duracion de la frase: la musica no se corta.
      const id = setTimeout(repetir, Math.max(500, (fin - ahora) * 1000));
      temporizadoresMusica.push(id);
    }
    repetir();

    // Entrada suave.
    MusicaGanancia.gain.setValueAtTime(0, ctx.currentTime);
    MusicaGanancia.gain.linearRampToValueAtTime(0.5, ctx.currentTime + 2.2);
  }

  function iniciarPaisaje(tipo) {
    const conf = PAISAJES[tipo] || PAISAJES.valle;
    PaisajeGanancia = ctx.createGain();
    PaisajeGanancia.gain.value = 0;
    PaisajeGanancia.connect(maestro);

    const fuente = ctx.createBufferSource();
    fuente.buffer = ruidoBlanco(ctx, 4, 4242);
    fuente.loop = true;
    const filtro = ctx.createBiquadFilter();
    filtro.type = "bandpass";
    filtro.frequency.value = conf.filtro;
    filtro.Q.value = 0.55;
    const ganancia = ctx.createGain();
    ganancia.gain.value = conf.ganancia;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = conf.lfo;
    const lfoGanancia = ctx.createGain();
    lfoGanancia.gain.value = conf.ganancia * 0.55;
    lfo.connect(lfoGanancia);
    lfoGanancia.connect(ganancia.gain);
    fuente.connect(filtro);
    filtro.connect(ganancia);
    ganancia.connect(PaisajeGanancia);
    PaisajeGanancia.gain.linearRampToValueAtTime(1, ctx.currentTime + 2.5);
    fuente.start();
    lfo.start();
    PaisajeGanancia.fuente = fuente;
    PaisajeGanancia.lfo = lfo;
    PaisajeGanancia.filtro = filtro;
  }

  function iniciarAnimales(tipo) {
    const animal = ANIMALES[tipo];
    if (!animal || !animal.cada) return;
    animalGanancia = ctx.createGain();
    animalGanancia.gain.value = 1;
    animalGanancia.connect(maestro);

    function programar() {
      const id = setTimeout(() => {
        if (!animalGanancia) return;
        try {
          animal.sonido(ctx, animalGanancia, ctx.currentTime + 0.05);
        } catch (e) { /* sin sonido */ }
        programar();
      }, animal.primer + Math.random() * animal.cada);
      temporizadores.push(id);
    }
    programar();
  }

  return {
    get actual() {
      return actual;
    },
    get error() {
      return ultimoError;
    },
    // Ajusta solo el lecho sonoro (viento/polvo) segun la hora y la escena,
    // y vuelve a cargar los animales si el lugar cambia.
    ajustar(hora, escena) {
      if (!actual) return;
      const clave = (hora || "dia") + "|" + (escena || "");
      if (clave === ultimoAjuste) return;
      ultimoAjuste = clave;
      // El lecho sonoro depende del tipo de lugar, no del nombre de la escena.
      const tipo = TIPOS_PAIS[escena] || "valle";
      pararPaisaje();
      try {
        iniciarPaisaje(tipo);
      } catch (e) {
        /* sin paisaje */
      }
    },
    cambiar(ambiente) {
      if (!ambiente) return;
      if (actual && actual.tema === ambiente.tema && actual.paisaje === ambiente.paisaje && actual.animales === ambiente.animales) {
        return;
      }
      actual = ambiente;
      pararMusica();
      pararPaisaje();
      pararAnimales();
      try {
        iniciarMusica(ambiente.tema);
        iniciarPaisaje(ambiente.paisaje);
        iniciarAnimales(ambiente.animales);
      } catch (e) {
        actual = null;
        ultimoError = (e && e.message ? e.message : String(e)) + " | " + (e && e.stack ? e.stack.split("\n").slice(0, 3).join(" ") : "");
      }
    },
    silenciar() {
      pararMusica();
      pararPaisaje();
      pararAnimales();
      actual = null;
    },
    detener() {
      this.silenciar();
    }
  };
}
