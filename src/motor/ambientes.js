// Ambientes sonoros por capitulo: musica de fondo y paisaje.
// Todo se sintetiza con WebAudio, sin ficheros de audio externos.
//
// Escala de la musica judaica: se usa el modo frigio (semitonos 1-2-3-5-6-7)
// sobre re menor, con cadencia y ornamentacion. Suena antiguo y oriental.
//
// Escala del desierto: pentatónica menor, mas árida y misteriosa.
//
// La musica se programa por adelantado (unos 0,4 s) con un temporizador corto:
// asi la intensidad puede cambiar en mitad de un compas cuando persiguen a
// Nefi, y no se acumulan a la vez todas las notas de una frase.

const ESCALA_FRIGIA = [0, 1, 3, 5, 6, 7, 8, 10];
const ESCALA_PENTATONICA = [0, 3, 5, 7, 10];

// ---------- Utilidades ----------
// Convierte un grado de la escala a frecuencia MIDI.
// Acepta grados negativos: se normalizan al rango 0..n-1 con octava negativa.
function gradoAMidi(grado, escala) {
  const n = escala.length;
  const octava = Math.floor(grado / n);
  const resto = grado - octava * n;
  return 12 * (octava + 3) + escala[resto];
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

// Repite un elemento (un compás de notas o un patrón de percusion) n veces.
const repetir = (elemento, veces) => Array.from({ length: veces }, () => elemento);

// ---------- Melodias ----------
// Cada tema es una lista de notas: [grado, duracion en pulsos, volumen].
// Una pulsacion = una corchea (media negra). Un silencio es [null, pulsos, 0].
//
// Los temas antiguos llevan una sola frase en "notas". Los nuevos van por
// secciones (A, B y vuelta a A), cada una con su melodia, su bajo, su arpegio
// y su percusion, para que la pista no sea una frase corta en bucle.
// El objeto se exporta para que las pruebas puedan revisar cada sección.
export const TEMAS = {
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
  // El capitulo 7: la vision del arbol y el fruto. Luminosa y esperanzadora.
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

// ---------- Temas nuevos: capítulos 1 a 3 y música de acción ----------
// Notas: [grado, pulsos] (el volumen lo pone cada voz) y silencios [null, pulsos].
// Grados del modo frigio: 0 = fa, 1 = sol bemol, 2 = sol, 3 = la bemol,
// 4 = si bemol, 5 = do, 6 = re bemol, 7 = mi bemol, 8 = fa (octava arriba).
// Con base 11 el grado 0 es fa3; en el bajo, -8 es fa2 y -3 es do3.
// Grados de la pentatónica: 0 = fa, 1 = sol, 2 = si bemol, 3 = do, 4 = mi bemol.
// Percusion por compás: D = dum (grave), T = tek, s = sonajas, . = silencio.

// Plaza (capitulo 1): el mercado de dia. Ritmo de maqsum (dum-tek) y un
// arpegio punteado en los tiempos flojos. Melodia en fa menor con la cadencia
// frigia (sol bemol -> fa) al final de cada frase.
const PLZ = {
  bajo: {
    fa: [[-8, 3], [-3, 1], [-8, 2], [-4, 1], [-2, 1]],
    sib: [[-4, 3], [-2, 1], [-4, 2], [-3, 1], [-2, 1]],
    sib2: [[-4, 3], [-2, 1], [-4, 2], [-3, 1], [-4, 1]],
    do: [[-3, 2], [-8, 2], [-3, 1], [-2, 1], [-8, 2]],
    re: [[-3, 2], [-8, 2], [-3, 2], [-8, 2]],
    lab: [[-5, 3], [-3, 1], [-5, 2], [-4, 1], [-3, 1]],
    fin: [[-2, 2], [-3, 2], [-4, 2], [-8, 2]],
    cad: [[-8, 2], [-3, 2], [-7, 1], [-8, 3]],
    cierre: [[-5, 1], [-6, 1], [-8, 2], [-7, 1], [-8, 3]]
  },
  arpegio: {
    fa: [[null, 1], [3, 1], [null, 1], [5, 1], [null, 2], [3, 1], [5, 1]],
    sib: [[null, 1], [4, 1], [null, 1], [6, 1], [null, 2], [4, 1], [6, 1]],
    lab: [[null, 1], [3, 1], [null, 1], [7, 1], [null, 2], [3, 1], [7, 1]],
    do: [[null, 1], [5, 1], [null, 1], [7, 1], [null, 2], [5, 1], [7, 1]]
  }
};

TEMAS.plaza = {
  escala: "frigia",
  base: 11,
  tempo: 120,
  compas: 8,
  secciones: [
    {
      notas: [
        [0, 2, 0.15], [2, 1], [3, 1], [4, 2], [3, 1], [2, 1],
        [0, 1, 0.14], [2, 1], [3, 1], [4, 1], [5, 2], [4, 1], [3, 1],
        [5, 2, 0.15], [6, 1], [5, 1], [4, 1], [3, 1], [4, 1], [3, 1],
        [2, 1, 0.14], [3, 1], [2, 1], [0, 1], [-1, 1], [0, 3],
        [0, 2, 0.15], [2, 1], [3, 1], [4, 2], [5, 1], [6, 1],
        [5, 1, 0.14], [4, 1], [3, 2], [4, 1], [5, 1], [7, 2],
        [6, 1, 0.15], [5, 1], [4, 1], [3, 1], [4, 1], [5, 1], [4, 1], [3, 1],
        [2, 1, 0.14], [3, 1], [2, 1], [0, 1], [1, 1], [0, 3]
      ],
      bajo: [PLZ.bajo.fa, PLZ.bajo.fa, PLZ.bajo.sib, PLZ.bajo.do, PLZ.bajo.fa, PLZ.bajo.fa, PLZ.bajo.sib, PLZ.bajo.cad].flat(),
      arpegio: [PLZ.arpegio.fa, PLZ.arpegio.fa, PLZ.arpegio.sib, PLZ.arpegio.fa, PLZ.arpegio.fa, PLZ.arpegio.fa, PLZ.arpegio.sib, PLZ.arpegio.fa].flat(),
      percusion: [...repetir("DsT.DsT.", 7), "D.TD.TTT"]
    },
    {
      notas: [
        [5, 3, 0.15], [6, 1], [7, 2], [8, 2],
        [7, 1, 0.14], [8, 1], [7, 2], [6, 2], [5, 2],
        [4, 2, 0.15], [5, 1], [6, 1], [5, 2], [4, 1], [3, 1],
        [2, 2, 0.14], [3, 2], [2, 1], [0, 3],
        [5, 3, 0.15], [6, 1], [7, 2], [8, 2],
        [9, 1, 0.14], [8, 1], [7, 1], [6, 1], [5, 2], [7, 2],
        [8, 1, 0.15], [7, 1], [6, 1], [5, 1], [4, 1], [3, 1], [4, 1], [5, 1],
        [6, 1, 0.14], [5, 1], [4, 1], [3, 1], [2, 1], [3, 1], [0, 2]
      ],
      bajo: [PLZ.bajo.fa, PLZ.bajo.sib, PLZ.bajo.sib2, PLZ.bajo.re, PLZ.bajo.fa, PLZ.bajo.lab, PLZ.bajo.sib2, PLZ.bajo.fin].flat(),
      arpegio: [PLZ.arpegio.fa, PLZ.arpegio.sib, PLZ.arpegio.sib, PLZ.arpegio.do, PLZ.arpegio.fa, PLZ.arpegio.lab, PLZ.arpegio.sib, PLZ.arpegio.sib].flat(),
      percusion: [...repetir("D.T.D.T.", 7), "D.TDT.DD"]
    },
    {
      notas: [
        [0, 2, 0.15], [2, 1], [3, 1], [4, 2], [3, 1], [2, 1],
        [0, 1, 0.14], [2, 1], [3, 1], [4, 1], [5, 2], [6, 1], [5, 1],
        [7, 1, 0.15], [8, 1], [7, 1], [6, 1], [5, 1], [4, 1], [3, 1], [2, 1],
        [3, 1, 0.14], [2, 1], [0, 2], [1, 1], [0, 3]
      ],
      bajo: [PLZ.bajo.fa, PLZ.bajo.fa, PLZ.bajo.sib, PLZ.bajo.cierre].flat(),
      arpegio: [PLZ.arpegio.fa, PLZ.arpegio.fa, PLZ.arpegio.sib, PLZ.arpegio.fa].flat(),
      percusion: [...repetir("DsT.DsT.", 3), "D.TDTDTT"]
    }
  ]
};

// Arena (capitulo 2): la marcha por el desierto. Pentatónica abierta, con un
// bordón de fa y do, un paso de camello (dum . . tek . tek .) y una sección
// central más alta y luminosa, como la llegada al valle.
const ARE = {
  bajo: {
    fa: [[-5, 3], [-2, 1], [-5, 2], [-4, 1], [-3, 1]],
    sib: [[-3, 3], [-2, 1], [-3, 2], [-4, 1], [-3, 1]],
    sol: [[-4, 3], [-3, 1], [-2, 2], [-4, 1], [-2, 1]],
    cad: [[-5, 3], [-2, 1], [-3, 1], [-4, 1], [-5, 2]],
    sib2: [[-3, 3], [-5, 1], [-3, 2], [-2, 1], [-3, 1]],
    sol2: [[-4, 3], [-5, 1], [-4, 2], [-3, 1], [-2, 1]],
    b1: [[-5, 3], [-2, 1], [-3, 2], [-2, 1], [-3, 1]],
    b6: [[-3, 3], [-5, 1], [-3, 2], [-2, 2]],
    b7: [[-4, 2], [-3, 2], [-2, 2], [-3, 1], [-4, 1]],
    fin: [[-3, 2], [-2, 2], [-4, 1], [-3, 1], [-5, 2]],
    cierre: [[-5, 3], [-2, 1], [-4, 1], [-3, 1], [-5, 2]]
  },
  arpegio: {
    a: [[null, 2], [3, 2], [null, 2], [4, 2]],
    b: [[null, 2], [2, 2], [null, 2], [3, 2]]
  },
  // El bordón: fa y do sostenidos, cuatro compases cada nota.
  bordon: [[-5, 32]],
  quinta: [[-2, 32]]
};

TEMAS.arena = {
  escala: "pentatonica",
  base: 7,
  tempo: 104,
  compas: 8,
  secciones: [
    {
      notas: [
        [0, 2, 0.14], [1, 1], [2, 1], [3, 2], [2, 1], [1, 1],
        [2, 1, 0.13], [3, 1], [4, 2], [3, 2], [2, 2],
        [1, 2, 0.14], [2, 1], [3, 1], [4, 2], [5, 2],
        [4, 1, 0.13], [3, 1], [2, 2], [1, 1], [0, 3],
        [0, 2, 0.14], [1, 1], [2, 1], [3, 2], [4, 1], [5, 1],
        [5, 1, 0.13], [4, 1], [3, 2], [2, 1], [3, 1], [4, 2],
        [3, 1, 0.14], [2, 1], [1, 1], [2, 1], [3, 1], [2, 1], [1, 1], [0, 1],
        [1, 1, 0.13], [2, 1], [3, 1], [2, 1], [1, 1], [0, 3]
      ],
      bajo: [ARE.bajo.fa, ARE.bajo.sib, ARE.bajo.sol, ARE.bajo.cad, ARE.bajo.fa, ARE.bajo.fa, ARE.bajo.sol, ARE.bajo.fin].flat(),
      arpegio: repetir([ARE.arpegio.a, ARE.arpegio.b], 4).flat(2),
      bordon: [...ARE.bordon, ...ARE.bordon],
      quinta: [...ARE.quinta, ...ARE.quinta],
      percusion: [...repetir("D..T.T..", 7), "D..T.TT."]
    },
    {
      notas: [
        [5, 3, 0.15], [4, 1], [3, 2], [4, 2],
        [5, 2, 0.14], [6, 2], [7, 3], [6, 1],
        [7, 1, 0.15], [6, 1], [5, 2], [4, 2], [3, 2],
        [4, 2, 0.14], [3, 2], [2, 1], [1, 1], [0, 2],
        [5, 3, 0.15], [4, 1], [3, 2], [4, 2],
        [5, 1, 0.14], [6, 1], [7, 2], [8, 2], [7, 2],
        [8, 1, 0.15], [7, 1], [6, 1], [5, 1], [4, 1], [3, 1], [2, 1], [1, 1],
        [2, 1, 0.14], [3, 1], [2, 1], [1, 1], [0, 4]
      ],
      bajo: [ARE.bajo.b1, ARE.bajo.sib2, ARE.bajo.sol2, ARE.bajo.cad, ARE.bajo.b1, ARE.bajo.b6, ARE.bajo.b7, ARE.bajo.fin].flat(),
      arpegio: repetir([ARE.arpegio.a, ARE.arpegio.b], 4).flat(2),
      bordon: [...ARE.bordon, ...ARE.bordon],
      quinta: [...ARE.quinta, ...ARE.quinta],
      percusion: [...repetir("DsT.DsT.", 7), "D.TD.TTT"]
    },
    {
      notas: [
        [0, 2, 0.14], [1, 1], [2, 1], [3, 2], [2, 1], [1, 1],
        [2, 1, 0.13], [3, 1], [4, 2], [5, 2], [4, 2],
        [3, 1, 0.14], [2, 1], [1, 1], [2, 1], [3, 1], [4, 1], [3, 1], [2, 1],
        [1, 1, 0.13], [2, 1], [1, 1], [0, 1], [-1, 1], [0, 3]
      ],
      bajo: [ARE.bajo.fa, ARE.bajo.sib, ARE.bajo.sol, ARE.bajo.cierre].flat(),
      arpegio: [ARE.arpegio.a, ARE.arpegio.b, ARE.arpegio.a, ARE.arpegio.b].flat(),
      bordon: [...ARE.bordon],
      quinta: [...ARE.quinta],
      percusion: [...repetir("D..T.T..", 3), "D.TD.TT."]
    }
  ]
};

// Mision (capitulo 3): el regreso a Jerusalén por las planchas. Modo frigio
// oscuro (sol bemol), ritmo de said, bajo con pulso y un arpegio continuo.
const MIS = {
  bajo: {
    fa: [[-8, 2], [-3, 1], [-8, 2], [-4, 1], [-3, 2]],
    fa2: [[-8, 2], [-3, 1], [-8, 2], [-7, 1], [-8, 2]],
    fa3: [[-8, 2], [-3, 1], [-8, 2], [-2, 1], [-4, 2]],
    sib: [[-4, 2], [-3, 1], [-4, 2], [-2, 1], [-3, 2]],
    sib2: [[-4, 2], [-3, 1], [-4, 2], [-7, 1], [-8, 2]],
    sib3: [[-4, 2], [-2, 1], [-4, 2], [-2, 1], [-3, 2]],
    cad: [[-7, 2], [-8, 2], [-3, 2], [-8, 2]],
    cad2: [[-4, 2], [-8, 2], [-3, 2], [-8, 2]],
    cad4: [[-7, 2], [-8, 2], [-7, 2], [-8, 2]],
    t: [[-8, 2], [-2, 1], [-8, 2], [-7, 1], [-8, 2]],
    t2: [[-3, 2], [-2, 1], [-8, 2], [-7, 1], [-8, 2]]
  },
  arpegio: {
    fa: [[0, 1], [3, 1], [5, 1], [3, 1], [0, 1], [3, 1], [5, 1], [3, 1]],
    sib: [[4, 1], [6, 1], [8, 1], [6, 1], [4, 1], [6, 1], [8, 1], [6, 1]],
    solb: [[1, 1], [4, 1], [6, 1], [4, 1], [0, 1], [3, 1], [5, 1], [3, 1]]
  }
};

TEMAS.mision = {
  escala: "frigia",
  base: 11,
  tempo: 126,
  compas: 8,
  secciones: [
    {
      notas: [
        [0, 1, 0.14], [0, 1], [1, 1], [3, 1], [4, 2], [3, 1], [1, 1],
        [0, 2, 0.13], [3, 1], [4, 1], [5, 2], [4, 1], [3, 1],
        [1, 1, 0.14], [3, 1], [4, 1], [5, 1], [6, 2], [5, 2],
        [4, 1, 0.13], [3, 1], [1, 1], [3, 1], [0, 4],
        [0, 1, 0.14], [0, 1], [1, 1], [3, 1], [4, 2], [5, 1], [6, 1],
        [5, 2, 0.13], [6, 1], [8, 1], [6, 2], [5, 1], [4, 1],
        [3, 1, 0.14], [4, 1], [5, 1], [4, 1], [3, 1], [1, 1], [3, 1], [4, 1],
        [1, 2, 0.13], [3, 1], [1, 1], [0, 4]
      ],
      bajo: [MIS.bajo.fa, MIS.bajo.fa2, MIS.bajo.sib, MIS.bajo.cad, MIS.bajo.fa, MIS.bajo.fa3, MIS.bajo.sib2, MIS.bajo.cad].flat(),
      arpegio: [MIS.arpegio.fa, MIS.arpegio.fa, MIS.arpegio.sib, MIS.arpegio.solb, MIS.arpegio.fa, MIS.arpegio.fa, MIS.arpegio.sib, MIS.arpegio.solb].flat(),
      percusion: [...repetir("D.TD.T..", 7), "D.TD.TT."]
    },
    {
      notas: [
        [8, 3, 0.15], [9, 1], [8, 2], [6, 2],
        [5, 1, 0.14], [6, 1], [8, 2], [9, 2], [8, 2],
        [10, 2, 0.15], [9, 1], [8, 1], [6, 2], [5, 2],
        [6, 1, 0.14], [5, 1], [4, 1], [3, 1], [1, 2], [0, 2],
        [8, 3, 0.15], [9, 1], [8, 2], [6, 2],
        [5, 1, 0.14], [6, 1], [8, 2], [10, 2], [9, 2],
        [8, 1, 0.15], [6, 1], [5, 1], [4, 1], [3, 1], [1, 1], [3, 1], [5, 1],
        [4, 1, 0.14], [3, 1], [1, 1], [3, 1], [0, 4]
      ],
      bajo: [MIS.bajo.t, MIS.bajo.t2, MIS.bajo.sib3, MIS.bajo.cad4, MIS.bajo.t, MIS.bajo.t2, MIS.bajo.sib2, MIS.bajo.cad2].flat(),
      arpegio: [MIS.arpegio.fa, MIS.arpegio.fa, MIS.arpegio.sib, MIS.arpegio.solb, MIS.arpegio.fa, MIS.arpegio.fa, MIS.arpegio.sib, MIS.arpegio.solb].flat(),
      percusion: [...repetir("DsT.DsT.", 7), "D.TDTDTT"]
    },
    {
      notas: [
        [0, 1, 0.14], [0, 1], [1, 1], [3, 1], [4, 2], [3, 1], [1, 1],
        [5, 2, 0.13], [6, 1], [8, 1], [6, 2], [5, 1], [4, 1],
        [6, 1, 0.14], [5, 1], [4, 1], [3, 1], [4, 1], [5, 1], [6, 1], [8, 1],
        [9, 1, 0.14], [8, 1], [6, 1], [5, 1], [4, 1], [3, 1], [1, 1], [0, 1]
      ],
      bajo: [MIS.bajo.fa, MIS.bajo.fa3, MIS.bajo.sib2, MIS.bajo.cad].flat(),
      arpegio: [MIS.arpegio.fa, MIS.arpegio.fa, MIS.arpegio.sib, MIS.arpegio.solb].flat(),
      percusion: [...repetir("D.TD.T..", 3), "D.TDTTDD"]
    }
  ]
};

// Accion (los retos): el mismo modo, mucho más rápido, con ritmo de malfuf,
// bajo en negras y una melodia aguda que corre por encima.
const ACC = {
  bajo: {
    fa: [[-8, 2], [-3, 2], [-8, 2], [-3, 2]],
    faSib: [[-8, 2], [-3, 2], [-8, 2], [-4, 2]],
    sib: [[-4, 2], [-3, 2], [-4, 2], [-3, 2]],
    sibSolb: [[-4, 2], [-3, 2], [-4, 2], [-7, 2]],
    reLab: [[-2, 2], [-3, 2], [-5, 2], [-8, 2]],
    faSib2: [[-8, 2], [-3, 2], [-4, 2], [-8, 2]],
    sibRe: [[-4, 2], [-2, 2], [-8, 2], [-4, 2]],
    sibFa: [[-4, 2], [-8, 2], [-3, 2], [-8, 2]],
    oct1: [[-8, 2], [-5, 2], [-3, 2], [-4, 2]],
    oct2: [[-4, 2], [-3, 2], [-2, 2], [-3, 2]],
    oct3: [[-5, 2], [-4, 2], [-3, 2], [-2, 2]],
    labFa: [[-5, 2], [-8, 2], [-3, 2], [-8, 2]],
    sibFa2: [[-4, 2], [-3, 2], [-4, 2], [-8, 2]],
    solbFa: [[-7, 2], [-8, 2], [-4, 2], [-5, 2]]
  },
  arpegio: {
    fa: [[0, 1], [3, 1], [5, 1], [8, 1], [5, 1], [3, 1], [5, 1], [8, 1]],
    sib: [[4, 1], [6, 1], [8, 1], [6, 1], [4, 1], [6, 1], [8, 1], [6, 1]],
    faAlto: [[8, 1], [10, 1], [12, 1], [15, 1], [12, 1], [10, 1], [12, 1], [15, 1]],
    sibAlto: [[11, 1], [13, 1], [15, 1], [13, 1], [11, 1], [13, 1], [15, 1], [13, 1]]
  }
};

TEMAS.accion = {
  escala: "frigia",
  base: 11,
  tempo: 156,
  compas: 8,
  secciones: [
    {
      notas: [
        [8, 1, 0.14], [8, 1], [9, 1], [10, 1], [11, 2], [10, 1], [9, 1],
        [8, 1, 0.13], [10, 1], [11, 1], [12, 1], [13, 2], [12, 1], [11, 1],
        [10, 1, 0.14], [11, 1], [12, 1], [11, 1], [10, 1], [9, 1], [10, 1], [11, 1],
        [12, 1, 0.13], [13, 1], [12, 1], [11, 1], [10, 2], [8, 2],
        [8, 1, 0.14], [8, 1], [9, 1], [10, 1], [11, 2], [10, 1], [9, 1],
        [8, 1, 0.13], [10, 1], [11, 1], [12, 1], [13, 2], [15, 2],
        [13, 1, 0.14], [12, 1], [11, 1], [10, 1], [11, 1], [12, 1], [13, 1], [12, 1],
        [11, 1, 0.13], [10, 1], [9, 1], [10, 1], [8, 4]
      ],
      bajo: [ACC.bajo.fa, ACC.bajo.faSib, ACC.bajo.sibSolb, ACC.bajo.reLab, ACC.bajo.fa, ACC.bajo.faSib2, ACC.bajo.sibRe, ACC.bajo.sibFa].flat(),
      arpegio: [ACC.arpegio.fa, ACC.arpegio.fa, ACC.arpegio.sib, ACC.arpegio.fa, ACC.arpegio.fa, ACC.arpegio.fa, ACC.arpegio.sib, ACC.arpegio.fa].flat(),
      percusion: [...repetir("D.sT.sT.", 7), "D.sTTT.T"]
    },
    {
      notas: [
        [0, 1, 0.14], [0, 1], [3, 1], [3, 1], [5, 1], [5, 1], [4, 2],
        [4, 1, 0.13], [4, 1], [5, 1], [5, 1], [6, 2], [5, 2],
        [3, 1, 0.14], [4, 1], [5, 1], [6, 1], [5, 1], [4, 1], [3, 1], [2, 1],
        [3, 1, 0.13], [2, 1], [0, 2], [5, 2], [8, 2],
        [0, 1, 0.14], [0, 1], [3, 1], [3, 1], [5, 1], [5, 1], [4, 2],
        [4, 1, 0.13], [4, 1], [5, 1], [5, 1], [6, 2], [8, 2],
        [9, 1, 0.14], [8, 1], [6, 1], [5, 1], [4, 1], [3, 1], [1, 1], [3, 1],
        [4, 1, 0.13], [3, 1], [1, 1], [3, 1], [0, 4]
      ],
      bajo: [ACC.bajo.oct1, ACC.bajo.oct2, ACC.bajo.oct3, ACC.bajo.labFa, ACC.bajo.oct1, ACC.bajo.sibFa2, ACC.bajo.solbFa, ACC.bajo.sibFa].flat(),
      arpegio: [ACC.arpegio.faAlto, ACC.arpegio.sibAlto, ACC.arpegio.faAlto, ACC.arpegio.faAlto, ACC.arpegio.faAlto, ACC.arpegio.sibAlto, ACC.arpegio.faAlto, ACC.arpegio.faAlto].flat(),
      percusion: [...repetir("DsTsDsTs", 7), "DTDTDTDD"]
    }
  ]
};

export const TEMAS_DISPONIBLES = Object.keys(TEMAS);

// ---------- Partitura ----------
// Un tema se compila una sola vez a una lista de eventos ordenados por pulso.
// Cada evento: { p: pulso de inicio, d: pulsos que dura, voz, capa, ... }.
// Las capas "tension" y "maximo" solo suenan cuando sube la intensidad.
const VOLUMENES = { melodia: 0.13, bajo: 0.14, arpegio: 0.055, bordon: 0.028 };
const TIPOS_GOLPE = { D: "grave", T: "tek", s: "riq", d: "suave", t: "tenso" };

function compilar(conf) {
  const eventos = [];
  const escala = conf.escala === "pentatonica" ? ESCALA_PENTATONICA : ESCALA_FRIGIA;
  const midi = (grado) => gradoAMidi(conf.base + grado, escala);
  const compas = conf.compas || 8;

  // Añade una capa de notas a partir del pulso dado y devuelve dónde acaba.
  const agregar = (lista, inicio, voz, capa, ajuste = {}) => {
    let p = inicio;
    for (const [grado, pulsos, volumen] of lista || []) {
      const vol = (volumen === undefined ? VOLUMENES[voz] : volumen) * (ajuste.volumen || 1);
      if (grado !== null && grado !== undefined && vol > 0) {
        eventos.push({ p, d: pulsos, voz, capa, midi: midi(grado) + (ajuste.semitonos || 0), vol });
      }
      p += pulsos;
    }
    return p;
  };

  let total = 0;
  if (conf.secciones) {
    let p = 0;
    for (const sec of conf.secciones) {
      const fin = agregar(sec.notas, p, "melodia", "base");
      agregar(sec.bajo, p, "bajo", "base");
      agregar(sec.arpegio, p, "arpegio", "base");
      agregar(sec.bordon, p, "bordon", "base");
      agregar(sec.quinta, p, "bordon", "base");
      const patrones = Array.isArray(sec.percusion) ? sec.percusion : [sec.percusion];
      const compases = Math.round((fin - p) / compas);
      for (let c = 0; c < compases; c++) {
        const patron = patrones[c % patrones.length] || "";
        for (let i = 0; i < patron.length && i < compas; i++) {
          const tipo = TIPOS_GOLPE[patron[i]];
          if (tipo) eventos.push({ p: p + c * compas + i, d: 1, voz: "percusion", capa: "base", tipo });
        }
      }
      p = fin;
    }
    total = p;
  } else {
    total = agregar(conf.notas, 0, "melodia", "base");
    // Contracanto: una tercera por debajo, mas suave, en los grados pares.
    if (conf.contracanto !== false) {
      let p = 0;
      for (const [grado, pulsos, volumen] of conf.notas) {
        if (grado !== null && volumen > 0 && grado % 2 === 0) {
          eventos.push({ p, d: pulsos, voz: "contracanto", capa: "base", midi: midi(grado - 2), vol: volumen * 0.5 });
        }
        p += pulsos;
      }
    }
    if (conf.percusion && conf.percusion.cada) {
      for (let p = conf.percusion.desde || 0; p < total; p += conf.percusion.cada) {
        eventos.push({ p, d: 1, voz: "percusion", capa: "base", tipo: conf.percusion.tipo });
      }
    }
  }

  // Capas de la persecución: la melodia una octava más aguda, un arpegio
  // rápido de tónica y quinta, y más percusion cuanto más cerca están.
  const tonica = midi(0);
  for (const e of eventos.filter((ev) => ev.voz === "melodia")) {
    eventos.push({ p: e.p, d: e.d, voz: "octava", capa: "tension", midi: e.midi + 12, vol: e.vol * 0.6 });
  }
  for (let p = 0; p < total; p++) {
    const par = p % 2 === 0;
    eventos.push({ p, d: 0.5, voz: "arpegioRapido", capa: "maximo", midi: par ? tonica : tonica + 12, vol: 0.05 });
    eventos.push({ p: p + 0.5, d: 0.5, voz: "arpegioRapido", capa: "maximo", midi: tonica + 7, vol: 0.04 });
    const golpeT = "t.T.t.T."[p % 8];
    if (golpeT !== ".") eventos.push({ p, d: 1, voz: "percusion", capa: "tension", tipo: TIPOS_GOLPE[golpeT] });
    eventos.push({ p, d: 1, voz: "percusion", capa: "maximo", tipo: par ? "riq" : "tek" });
  }

  eventos.sort((a, b) => a.p - b.p);
  return { eventos, total, pulso: 60 / conf.tempo / 2 };
}

const PARTITURAS = new Map();
// La partitura de un tema (se exporta para las pruebas).
export function partituraDe(tema) {
  if (!PARTITURAS.has(tema)) {
    const conf = TEMAS[tema];
    PARTITURAS.set(tema, conf ? compilar(conf) : null);
  }
  return PARTITURAS.get(tema);
}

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
  travesia: "mar",
  santuario: "valle",
  montes: "valle",
  vina: "valle",
  islas: "mar",
  juicio: "valle"
};

// Mapa de capitulo -> ambiente. Se elige por la escena del capitulo.
export function ambienteDeCapitulo(capitulo) {
  switch (capitulo) {
    case 1:
      return { tema: "plaza", paisaje: "ciudad", animales: "palomas", hora: "dia" };
    case 2:
      return { tema: "arena", paisaje: "desierto", animales: "vibora", hora: "amanecer" };
    case 3:
      return { tema: "mision", paisaje: "ciudad", animales: "palomas", hora: "tarde" };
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
    case 19:
      // Las planchas del ministerio y la profecía del Mesías: tema de revelación.
      return { tema: "revelacion", paisaje: "valle", animales: "grillos", hora: "dia" };
    case 20:
      // La viña del Señor y la redención de Jacob: tema del fruto, más cálido.
      return { tema: "fruto", paisaje: "valle", animales: "grillos", hora: "tarde" };
    case 21:
      // Las islas del mar: el tema del árbol, con el lecho marino por debajo.
      return { tema: "arbol", paisaje: "mar", animales: "palomas", hora: "amanecer" };
    case 22:
      // El significado de las profecías: el tema solemne de Jerusalén.
      return { tema: "jerusalen", paisaje: "valle", animales: "ninguno", hora: "atardecer" };
    default:
      return { tema: "valle", paisaje: "valle", animales: "grillos", hora: "dia" };
  }
}

// Perfil de cada paisaje: como suena el fondo continuo.
const PAISAJES = {
  ciudad: { filtro: 620, ganancia: 0.035, lfo: 0.07 },
  // El polvo del desierto iba muy alto y tapaba la musica: baja a la mitad.
  desierto: { filtro: 380, ganancia: 0.035, lfo: 0.11 },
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

// Percusion: bombo grave, pandero suave, "tek" y sonajas.
const GOLPES = {
  grave: { f: 78, dur: 0.42, vol: 0.075 },
  suave: { f: 132, dur: 0.22, vol: 0.035 },
  tenso: { f: 62, dur: 0.34, vol: 0.085 },
  // El "tek" del pandero: un golpe corto y agudo, con un poco de ruido.
  tek: { f: 330, dur: 0.1, vol: 0.03, ruido: 0.05, filtro: 2600 },
  // Las sonajas: solo ruido, muy breve.
  riq: { f: 0, dur: 0.06, vol: 0, ruido: 0.022, filtro: 6500 }
};

function golpe(ctx, destino, cuando, tipo, bufferRuido) {
  const config = GOLPES[tipo] || { f: 80, dur: 0.3, vol: 0.05 };
  if (config.vol > 0) {
    const osc = ctx.createOscillator();
    osc.type = "sine";
    const barrido = Math.min(0.12, config.dur * 0.5);
    osc.frequency.setValueAtTime(config.f * 1.7, cuando);
    osc.frequency.exponentialRampToValueAtTime(config.f, cuando + barrido);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, cuando);
    g.gain.exponentialRampToValueAtTime(config.vol, cuando + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, cuando + config.dur);
    osc.connect(g);
    g.connect(destino);
    osc.start(cuando);
    osc.stop(cuando + config.dur + 0.05);
  }
  if (config.ruido && bufferRuido) {
    const fuente = ctx.createBufferSource();
    fuente.buffer = bufferRuido;
    const filtro = ctx.createBiquadFilter();
    filtro.type = "bandpass";
    filtro.frequency.value = config.filtro;
    filtro.Q.value = 1.4;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, cuando);
    g.gain.exponentialRampToValueAtTime(config.ruido, cuando + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, cuando + config.dur);
    fuente.connect(filtro);
    filtro.connect(g);
    g.connect(destino);
    fuente.start(cuando, (cuando * 7.31) % 0.12);
    fuente.stop(cuando + config.dur + 0.02);
  }
}

export function crearAmbientes(ctx, maestro) {
  let actual = null;
  let ambienteBase = null;
  let temaEvento = null;
  let temaSonando = null;
  let ultimoError = null;
  let temporizadores = [];
  let temporizadorMusica = null;
  let ultimoAjuste = null;
  let MusicaGanancia = null;
  let PaisajeGanancia = null;
  let animalGanancia = null;
  let nivelObjetivo = 0;
  let nivelActual = 0;
  let ruidoPercusion = null;

  // --- Voces de la música ---
  // Una nota sostenida: ataque, meseta y caída.
  function notaSostenida(destino, t, dur, hz, vol, onda, ataque, meseta) {
    const osc = ctx.createOscillator();
    osc.type = onda;
    osc.frequency.value = hz;
    const g = ctx.createGain();
    const a = Math.min(ataque, dur * 0.3);
    const m = Math.max(a + 0.005, dur * meseta);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + a);
    g.gain.setValueAtTime(vol, t + m);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(destino);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }

  // Una nota que se apaga poco a poco desde el ataque.
  function notaDecay(destino, t, dur, hz, vol, onda, ataque) {
    const osc = ctx.createOscillator();
    osc.type = onda;
    osc.frequency.value = hz;
    const g = ctx.createGain();
    const a = Math.min(ataque, dur * 0.5);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(destino);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }

  // Una nota punteada: ataque muy corto y caída rápida.
  function notaPunteada(destino, t, dur, hz, vol) {
    const osc = ctx.createOscillator();
    osc.type = "triangle";
    osc.frequency.value = hz;
    const g = ctx.createGain();
    const d = Math.max(0.04, Math.min(dur, 0.3));
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    osc.connect(g);
    g.connect(destino);
    osc.start(t);
    osc.stop(t + d + 0.03);
  }

  function tocar(ev, t, pulso) {
    const m = MusicaGanancia;
    const destino = ev.capa === "tension" ? m.tension : ev.capa === "maximo" ? m.maximo : m.bus;
    if (ev.voz === "percusion") {
      golpe(ctx, destino, t, ev.tipo, ruidoPercusion);
      return;
    }
    const dur = Math.max(0.08, ev.d * pulso);
    const hz = midiAHz(ev.midi);
    if (ev.voz === "melodia") {
      notaSostenida(destino, t, dur, hz, ev.vol * 0.85, "triangle", 0.05, 0.65);
    } else if (ev.voz === "octava") {
      notaSostenida(destino, t, dur, hz, ev.vol, "triangle", 0.04, 0.65);
      // Un filo de sierra, muy bajo, para que la melodia suene más tensa.
      const filtro = ctx.createBiquadFilter();
      filtro.type = "lowpass";
      filtro.frequency.value = 2200;
      filtro.connect(destino);
      notaSostenida(filtro, t, dur, hz, ev.vol * 0.25, "sawtooth", 0.04, 0.65);
    } else if (ev.voz === "contracanto") {
      notaDecay(destino, t, dur, hz, ev.vol, "sine", 0.06);
    } else if (ev.voz === "bajo") {
      notaDecay(destino, t, dur, hz, ev.vol, "triangle", 0.02);
    } else if (ev.voz === "bordon") {
      notaSostenida(destino, t, dur, hz, ev.vol, "triangle", 0.35, 0.75);
    } else if (ev.voz === "arpegio") {
      notaPunteada(destino, t, dur, hz, ev.vol);
      notaPunteada(destino, t, dur, hz * 1.004, ev.vol * 0.6);
    } else if (ev.voz === "arpegioRapido") {
      notaPunteada(destino, t, dur, hz, ev.vol);
    }
  }

  // --- Música ---
  function pararMusica(rapido = false) {
    if (temporizadorMusica !== null) {
      clearTimeout(temporizadorMusica);
      temporizadorMusica = null;
    }
    const viejo = MusicaGanancia;
    MusicaGanancia = null;
    temaSonando = null;
    if (!viejo) return;
    const tc = rapido ? 0.12 : 0.6;
    try {
      viejo.gain.setTargetAtTime(0, ctx.currentTime, tc);
    } catch (e) {
      /* nada */
    }
    // Lo ya programado sigue sonando mientras se apaga: despues se desconecta.
    setTimeout(() => {
      try {
        viejo.disconnect();
      } catch (e) {
        /* nada */
      }
    }, tc * 7000);
  }

  function aplicarIntensidad() {
    const m = MusicaGanancia;
    if (!m) return;
    const ahora = ctx.currentTime;
    const n = nivelObjetivo;
    try {
      m.nivel.gain.setTargetAtTime(1 + 0.2 * n, ahora, 0.2);
      m.tension.gain.setTargetAtTime(n, ahora, 0.12);
      m.maximo.gain.setTargetAtTime(Math.max(0, (n - 0.6) / 0.4), ahora, 0.12);
    } catch (e) {
      /* nada */
    }
  }

  function iniciarMusica(tema, rapido) {
    const partitura = partituraDe(tema);
    if (!partitura || !partitura.eventos.length) return;
    const ahora = ctx.currentTime;
    if (!ruidoPercusion) ruidoPercusion = ruidoBlanco(ctx, 0.2, 777);

    // Un bus por capa: la melodia y el acompañamiento, la tension (melodia
    // una octava arriba y percusion) y el maximo (arpegio rápido).
    const ganancia = ctx.createGain();
    ganancia.gain.value = 0;
    ganancia.connect(maestro);
    const nivel = ctx.createGain();
    nivel.connect(ganancia);
    const bus = ctx.createGain();
    bus.connect(nivel);
    const tension = ctx.createGain();
    tension.gain.value = 0;
    tension.connect(nivel);
    const maximo = ctx.createGain();
    maximo.gain.value = 0;
    maximo.connect(nivel);
    ganancia.nivel = nivel;
    ganancia.bus = bus;
    ganancia.tension = tension;
    ganancia.maximo = maximo;
    MusicaGanancia = ganancia;
    temaSonando = tema;

    // Entrada suave: más rápida cuando es la música de acción.
    ganancia.gain.setTargetAtTime(rapido ? 0.55 : 0.5, ahora, rapido ? 0.08 : 0.7);

    let indice = 0;
    let pBase = 0;
    let tBase = ahora + 0.1;
    const ventana = 0.4;

    // ¿Suena esta capa? Las de la persecución solo se programan si hay peligro.
    const suena = (ev) => {
      if (ev.capa === "tension") return nivelObjetivo > 0 || nivelActual > 0.02;
      if (ev.capa === "maximo") return nivelObjetivo > 0.6 || nivelActual > 0.62;
      return true;
    };

    // Programa lo que cae en los próximos 0,4 s y vuelve a mirar en 80 ms.
    function programar() {
      if (MusicaGanancia !== ganancia) return;
      try {
        const ahora = ctx.currentTime;
        // La intensidad se suaviza: la persecución no da saltos de tempo.
        nivelActual += (nivelObjetivo - nivelActual) * 0.3;
        const pulso = partitura.pulso / (1 + 0.12 * nivelActual);
        while (indice < partitura.eventos.length) {
          const ev = partitura.eventos[indice];
          const t = tBase + (ev.p - pBase) * pulso;
          if (t > ahora + ventana) break;
          // Si el temporizador llega tarde, lo que ya pasó no se amontona.
          if (t >= ahora - 0.02 && suena(ev)) tocar(ev, Math.max(t, ahora + 0.005), pulso);
          tBase = t;
          pBase = ev.p;
          indice++;
        }
        if (indice >= partitura.eventos.length) {
          indice = 0;
          pBase -= partitura.total;
        }
      } catch (e) {
        // Un fallo al programar no debe repetirse cada 80 ms: se para la música.
        ultimoError = "musica: " + (e && e.message ? e.message : String(e));
        pararMusica();
        return;
      }
      temporizadorMusica = setTimeout(programar, 80);
    }

    aplicarIntensidad();
    programar();
  }

  // Pone el tema que toque: el del evento (los retos) o el del capítulo.
  function ponerMusica() {
    const tema = temaEvento || (ambienteBase && ambienteBase.tema) || null;
    if (tema === temaSonando) return;
    pararMusica(!!temaEvento);
    if (tema) iniciarMusica(tema, !!temaEvento);
  }

  // --- Paisaje y animales ---
  function pararPaisaje() {
    const viejo = PaisajeGanancia;
    PaisajeGanancia = null;
    for (const t of temporizadores) clearTimeout(t);
    temporizadores = [];
    if (!viejo) return;
    try {
      viejo.gain.setTargetAtTime(0, ctx.currentTime, 0.8);
    } catch (e) {
      /* nada */
    }
    // El ruido en bucle y su vaivén se detienen cuando ya no se oyen.
    setTimeout(() => {
      try {
        viejo.fuente.stop();
        viejo.lfo.stop();
        viejo.disconnect();
      } catch (e) {
        /* nada */
      }
    }, 4800);
  }

  function pararAnimales() {
    const viejo = animalGanancia;
    animalGanancia = null;
    if (!viejo) return;
    try {
      viejo.gain.setTargetAtTime(0, ctx.currentTime, 0.4);
    } catch (e) {
      /* nada */
    }
    setTimeout(() => {
      try {
        viejo.disconnect();
      } catch (e) {
        /* nada */
      }
    }, 2400);
  }

  function iniciarPaisaje(tipo) {
    const conf = PAISAJES[tipo] || PAISAJES.valle;
    const ganancia = ctx.createGain();
    ganancia.gain.value = 0;
    ganancia.connect(maestro);

    const fuente = ctx.createBufferSource();
    fuente.buffer = ruidoBlanco(ctx, 4, 4242);
    fuente.loop = true;
    const filtro = ctx.createBiquadFilter();
    filtro.type = "bandpass";
    filtro.frequency.value = conf.filtro;
    filtro.Q.value = 0.55;
    const volumen = ctx.createGain();
    volumen.gain.value = conf.ganancia;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = conf.lfo;
    const lfoGanancia = ctx.createGain();
    lfoGanancia.gain.value = conf.ganancia * 0.55;
    lfo.connect(lfoGanancia);
    lfoGanancia.connect(volumen.gain);
    fuente.connect(filtro);
    filtro.connect(volumen);
    volumen.connect(ganancia);
    ganancia.gain.setTargetAtTime(1, ctx.currentTime, 0.8);
    fuente.start();
    lfo.start();
    ganancia.fuente = fuente;
    ganancia.lfo = lfo;
    ganancia.filtro = filtro;
    PaisajeGanancia = ganancia;
  }

  function iniciarAnimales(tipo) {
    const animal = ANIMALES[tipo];
    if (!animal || !animal.cada) return;
    const ganancia = ctx.createGain();
    ganancia.gain.value = 1;
    ganancia.connect(maestro);
    animalGanancia = ganancia;

    function programar() {
      const id = setTimeout(() => {
        if (animalGanancia !== ganancia) return;
        try {
          animal.sonido(ctx, ganancia, ctx.currentTime + 0.05);
        } catch (e) {
          /* sin sonido */
        }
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
      if (
        ambienteBase &&
        ambienteBase.tema === ambiente.tema &&
        ambienteBase.paisaje === ambiente.paisaje &&
        ambienteBase.animales === ambiente.animales
      ) {
        return;
      }
      ambienteBase = ambiente;
      actual = ambiente;
      pararPaisaje();
      pararAnimales();
      try {
        ponerMusica();
        iniciarPaisaje(ambiente.paisaje);
        iniciarAnimales(ambiente.animales);
      } catch (e) {
        actual = null;
        ambienteBase = null;
        ultimoError = (e && e.message ? e.message : String(e)) + " | " + (e && e.stack ? e.stack.split("\n").slice(0, 3).join(" ") : "");
      }
    },
    // Sustituye la musica del capitulo por la de un evento (los retos) y la
    // devuelve despues. Con null vuelve la del capitulo.
    evento(tema) {
      const nuevo = tema || null;
      if (nuevo === temaEvento) return;
      temaEvento = nuevo;
      if (!ambienteBase) return;
      try {
        ponerMusica();
      } catch (e) {
        ultimoError = e && e.message ? e.message : String(e);
      }
    },
    // Intensidad de la melodia, de 0 (tranquila) a 1 (peligro): más volumen,
    // la melodia una octava arriba, más percusion, arpegio rápido y algo más
    // de tempo cuanto más cerca están los que persiguen a Nefi.
    intensidad(nivel) {
      const n = Math.max(0, Math.min(1, Number(nivel) || 0));
      if (Math.abs(n - nivelObjetivo) < 0.01) return;
      nivelObjetivo = n;
      aplicarIntensidad();
    },
    silenciar() {
      pararMusica();
      pararPaisaje();
      pararAnimales();
      actual = null;
      ambienteBase = null;
    },
    detener() {
      this.silenciar();
    }
  };
}
