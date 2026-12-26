// Guion del juego: capítulos, pasos y diálogos. Las líneas con "v" citan el texto
// exacto de 1 Nefi (se resuelve desde datos/versiculos.js).
// Los que embarcan en el barco cuando llega la voz del Senor (1 Nefi 18:5-6):
// toda la familia, los hijos de Ismael con su madre, Zoram y los pequenos.
// Hasta ese momento nadie esta a bordo.
export const ABARCAN = [
  "lehi", "saria", "laman", "lemuel", "sam", "zoram",
  "jacob", "jose", "hijaLehi1", "hijaLehi2",
  "esposaNefi", "esposaLaman", "esposaLemuel", "esposaSam", "esposaZoram",
  "ismaelHijo", "ismaelEsposa", "ismaelHija1", "ismaelHija2"
];

export const OBJETOS = {
  bienes: "Oro, plata y objetos preciosos",
  espada: "Espada de Labán",
  ropas: "Ropas de Labán",
  planchas: "Planchas de bronce",
  liahona: "Liahona",
  arco: "Arco de madera",
  barco: "Barco"
};

export const CAPITULOS = [
  {
    id: 1,
    titulo: "Jerusalén",
    cita: "1 Nefi 1",
    escena: "ciudad1",
    ambiente: "dia",
    inicio: { x: -4, z: -22, yaw: 0 },
    intro:
      "Nefi, el menor de cuatro hermanos, busca a su padre, que salió a orar. En Jerusalén muchos profetas anuncian que la ciudad será destruida si el pueblo no se arrepiente.",
    pasos: [
      {
        id: "vision",
        objetivo: "Busca a tu padre: salió a orar fuera de la ciudad, hacia el sur de la puerta.",
        guia: { zona: "roca" },
        eventos: [{ tipo: "zona", id: "roca", dialogo: "c1_vision" }]
      },
      {
        id: "predica",
        objetivo: "Acompaña a tu padre a la plaza, al norte de la puerta.",
        guia: { zona: "plaza" },
        mover: { lehi: { x: 0, z: -33, via: [[3, -8], [0, -26]] } },
        eventos: [{ tipo: "zona", id: "plaza", dialogo: "c1_predica", esperar: "lehi" }],
        // El paso no termina hasta superar el reto: la multitud quiere
        // apedrear a Lehi y Nefi tiene que interponerse.
        reto: {
          id: "apedrear",
          tipo: "proteger",
          intro: "c1_apedrear",
          exito: "c1_apedrear_exito",
          fallo: "c1_apedrear_fallo",
          texto: "* La multitud lanza piedras contra tu padre.\n* Ponte entre las piedras y Lehi.",
          textoExito: "* Las piedras dejan de caer. ¡Lehi está a salvo!",
          textoFallo: "* Las piedras alcanzan a Lehi.",
          duracion: 24,
          vida: 6,
          ritmo: 1.2,
          ritmoMin: 0.7,
          velocidad: 62,
          velocidadMax: 92
        }
      },
      {
        id: "mercader",
        objetivo: "Un mercader te ofrece dinero para que te quedes en la ciudad. Escuchale.",
        guia: { npc: "mercader" },
        mover: { mercader: { x: 3, z: -34, yaw: 2.6 } },
        eventos: [{ tipo: "hablar", id: "mercader", dialogo: "c1_mercader" }]
      },
      {
        id: "sueno",
        objetivo: "Habla con tu padre en la plaza.",
        guia: { npc: "lehi" },
        eventos: [{ tipo: "hablar", id: "lehi", dialogo: "c1_sueno" }]
      },
      {
        id: "familia",
        objetivo: "Reúne a tu familia: habla con tu madre y con tus tres hermanos.",
        guia: { zona: "casaLehi" },
        requeridos: 4,
        eventos: [
          { tipo: "hablar", id: "saria", dialogo: "c1_saria" },
          { tipo: "hablar", id: "laman", dialogo: "c1_laman" },
          { tipo: "hablar", id: "lemuel", dialogo: "c1_lemuel" },
          { tipo: "hablar", id: "sam", dialogo: "c1_sam" }
        ]
      },
      {
        id: "salida",
        objetivo: "Sal de la ciudad con tu familia por la puerta del sur.",
        guia: { zona: "puerta" },
        eventos: [{ tipo: "zona", id: "puerta", dialogo: "c1_salida" }, { tipo: "objeto", id: "monedas", dialogo: "c1_objeto" }],
        // El objeto escondido: hay que encontrarlo para poder seguir.
        objeto: { id: "monedas", x: -7.5, z: 0.9, dialogo: "c1_objeto" }
        // La visión del final ya no es un minijuego: al cruzar la puerta del
        // sur vuelve la visión de Lehi y el capítulo se cierra con ella, que
        // es lo que dice el texto.
      }
    ]
  },
  {
    id: 2,
    titulo: "El desierto y el valle de Lemuel",
    cita: "1 Nefi 2 y 3:1-8",
    escena: "desierto",
    ambiente: "amanecer",
    inicio: { x: 0, z: -88, yaw: 0 },
    intro:
      "El Señor ha mandado a Lehi salir al desierto con su familia. Han dejado atrás la casa, la tierra de su herencia, el oro y la plata. Nefi camina junto a sus padres y sus hermanos, cerca de las riberas del mar Rojo.",
    pasos: [
      {
        id: "dia2",
        objetivo: "Camina con tu familia hacia el sur, junto al mar Rojo.",
        guia: { zona: "dia2" },
        seguir: ["lehi", "saria", "sam", "lemuel", "laman"],
        dia: "Primer día",
        eventos: [{ tipo: "zona", id: "dia2", dialogo: "c2_dia2" }]
      },
      {
        id: "dia3",
        objetivo: "Sigue hacia el sur: el tercer día de viaje está cerca.",
        guia: { zona: "dia3" },
        seguir: ["lehi", "saria", "sam", "lemuel", "laman"],
        ambiente: "dia",
        dia: "Segundo día",
        eventos: [{ tipo: "zona", id: "dia3", dialogo: "c2_dia3" }]
      },
      {
        id: "llegada",
        objetivo: "Llega al valle donde acamparéis.",
        guia: { zona: "llegada" },
        seguir: ["lehi", "saria", "sam", "lemuel", "laman"],
        ambiente: "atardecer",
        dia: "Tercer día",
        eventos: [{ tipo: "zona", id: "llegada", dialogo: "c2_llegada" }]
      },
      {
        id: "altar",
        escena: "valle",
        ambiente: "atardecer",
        objetivo: "Tu padre ha erigido un altar de piedras. Ve junto a él.",
        guia: { zona: "altar" },
        eventos: [{ tipo: "zona", id: "altar", dialogo: "c2_altar" }]
      },
      {
        id: "rio",
        objetivo: "Tu padre está junto al río. Escúchalo.",
        guia: { zona: "rio" },
        mover: { lehi: { x: -6.5, z: -8.4, yaw: 0.2 } },
        eventos: [{ tipo: "zona", id: "rio", dialogo: "c2_rio", esperar: "lehi" }]
      },
      {
        id: "poder",
        escena: "tienda",
        objetivo: "Tu padre quiere hablar a todos sus hijos. Reúnete con él en la tienda.",
        guia: { npc: "lehi" },
        eventos: [{ tipo: "hablar", id: "lehi", dialogo: "c2_poder" }]
      },
      {
        id: "sam",
        escena: "valle",
        objetivo: "Habla con Sam, tu hermano.",
        guia: { npc: "sam" },
        eventos: [{ tipo: "hablar", id: "sam", dialogo: "c2_sam" }]
      },
      {
        id: "orar",
        objetivo: "Clama al Señor junto al altar.",
        guia: { zona: "altar" },
        eventos: [{ tipo: "zona", id: "altar", dialogo: "c2_senor" }, { tipo: "objeto", id: "semillas", dialogo: "c2_objeto" }],
        // El objeto escondido: hay que encontrarlo para poder seguir.
        objeto: { id: "semillas", x: 7.5, z: -11.5, dialogo: "c2_objeto" }
      },
      {
        id: "sueno",
        objetivo: "Vuelve a la tienda de tu padre: tiene algo que decirte.",
        guia: { npc: "lehi" },
        eventos: [{ tipo: "hablar", id: "lehi", dialogo: "c2_sueno" }]
      }
    ]
  },
  {
    id: 3,
    titulo: "Las planchas de bronce",
    cita: "1 Nefi 3",
    escena: "ciudad3",
    ambiente: "tarde",
    inicio: { x: 15, z: -2, yaw: -2.14 },
    intro:
      "El Señor ha mandado que los hijos de Lehi vuelvan a Jerusalén y traigan los anales que Labán guarda: los anales de los judíos y la genealogía de sus antepasados, grabados sobre planchas de bronce.",
    pasos: [
      {
        id: "deliberar",
        objetivo: "Reúnete con tus hermanos, fuera de la puerta del sur.",
        guia: { zona: "reunion" },
        eventos: [{ tipo: "zona", id: "reunion", dialogo: "c3_deliberar" }]
      },
      {
        id: "suertes",
        objetivo: "Echa suertes con tus hermanos para ver quién irá a la casa de Labán.",
        guia: { npc: "laman" },
        eventos: [{ tipo: "hablar", id: "laman", dialogo: "c3_suertes" }]
      },
      {
        id: "amenaza",
        objetivo: "Espera a Lamán frente a la casa de Labán.",
        guia: { zona: "frenteLaban" },
        mover: { laman: { x: 30, z: -41, via: [[3, -9], [0, -30], [29, -34]] } },
        eventos: [{ tipo: "zona", id: "frenteLaban", dialogo: "c3_amenaza", esperar: "laman" }]
      },
      {
        id: "persuadir",
        objetivo: "Tus hermanos quieren volver al desierto. Habla con Lamán.",
        guia: { npc: "laman" },
        mover: { laman: { x: 8, z: -6.5, via: [[29, -34], [0, -30], [3, -9]] } },
        eventos: [{ tipo: "hablar", id: "laman", dialogo: "c3_persuadir" }]
      },
      {
        id: "ofrecer",
        objetivo: "Vuelve a la casa de Labán con el oro, la plata y los objetos preciosos.",
        guia: { zona: "puertaLaban" },
        eventos: [{ tipo: "zona", id: "puertaLaban", dialogo: "c3_codicia" }]
      },
      {
        id: "huir",
        objetivo: "¡Huye de los siervos de Labán y escóndete en la oquedad de la roca!",
        guia: { zona: "oquedad" },
        persecucion: {
          siervos: ["siervo1", "siervo2"],
          ruta: [[30, -36], [30, -30], [4, -30], [0, -14], [0, -6], [-10, 12], [-24, 32]],
          velocidad: 5.0,
          espera: 2.5
        },
        eventos: [{ tipo: "zona", id: "oquedad", dialogo: "c3_oquedad" }, { tipo: "objeto", id: "llave", dialogo: "c3_objeto" }],
        // El objeto escondido: hay que encontrarlo para poder seguir.
        objeto: { id: "llave", x: -21.1, z: 50.0, dialogo: "c3_objeto" },
        // El reto va al empezar el paso: los siervos salen tras vosotros y hay
        // que esquivar lo que lanzan antes de echar a correr hacia la roca.
        reto: {
          id: "huir",
          tipo: "esquivar",
          variante: "persecucion",
          alInicio: true,
          intro: "c3_huir",
          exito: "c3_huir_exito",
          fallo: "c3_huir_fallo",
          texto: "* Los siervos de Labán os persiguen.\n* Esquiva las piedras y no te detengas.",
          textoExito: "* ¡Los siervos se quedan atrás un momento!",
          textoFallo: "* Los siervos de Labán te han alcanzado.",
          etiquetaVida: "Aliento",
          etiquetaTiempo: "Camino",
          // Medido con jugadores simulados: el que no se mueve pierde siempre, el que
          // aprieta las teclas al azar pierde la mayoría de las veces, y el que aparta
          // la piedra que le llega antes gana.
          duracion: 20,
          vida: 3,
          ritmo: 1.0,
          ritmoMin: 0.6,
          velocidad: 80,
          velocidadMax: 115
        }
      },
      {
        id: "angel",
        objetivo: "Tus hermanos están irritados contigo. Escúchalos.",
        guia: { npc: "laman" },
        mover: {
          laman: { x: -27.8, z: 44.6, yaw: -1.6 },
          lemuel: { x: -32.2, z: 44.6, yaw: 1.6 },
          sam: { x: -30, z: 45.4, yaw: 3.14 }
        },
        eventos: [{ tipo: "hablar", id: "laman", dialogo: "c3_angel" }]
      },
      {
        id: "subamos",
        objetivo: "Habla con Sam antes de volver a la ciudad.",
        guia: { npc: "sam" },
        eventos: [{ tipo: "hablar", id: "sam", dialogo: "c3_subamos" }]
      }
    ]
  },
  {
    id: 4,
    titulo: "La casa de Labán",
    cita: "1 Nefi 4",
    escena: "ciudad4",
    ambiente: "noche",
    inicio: { x: 6, z: -3, yaw: 3.14 },
    intro:
      "Los hermanos de Nefi se han escondido fuera del muro. Nefi entra en la ciudad de noche, guiado por el Espíritu, sin saber de antemano lo que tendrá que hacer.",
    pasos: [
      {
        id: "espiritu",
        objetivo: "Sigue la luz del Espíritu hasta la casa de Labán.",
        guia: { zona: "casaLaban" },
        orbe: [[4, -6], [0, -15], [0, -28], [14, -33], [25, -38]],
        eventos: [{ tipo: "zona", id: "casaLaban", dialogo: "c4_laban" }]
      },
      {
        id: "decision",
        objetivo: "El Espíritu te habla. Acércate a Labán y escucha.",
        guia: { npc: "laban" },
        eventos: [{ tipo: "hablar", id: "laban", dialogo: "c4_espiritu" }]
      },
      {
        id: "tesoro",
        objetivo: "Ve al tesoro de Labán y pide los anales a su siervo.",
        guia: { npc: "zoram" },
        // Zoram sale a tu encuentro cuando llegas por las planchas: hasta
        // entonces, en la casa de Labán, estabais tu solo.
        mostrar: ["zoram"],
        eventos: [{ tipo: "hablar", id: "zoram", dialogo: "c4_zoram1" }]
      },
      {
        id: "salir",
        objetivo: "Sal de la ciudad y ve donde están tus hermanos.",
        guia: { zona: "hermanos" },
        seguir: ["zoram"],
        eventos: [{ tipo: "zona", id: "hermanos", dialogo: "c4_hermanos" }, { tipo: "objeto", id: "espada", dialogo: "c4_objeto" }],
        // El objeto escondido: hay que encontrarlo para poder seguir.
        objeto: { id: "espada", x: 4.1, z: -5.4, dialogo: "c4_objeto" }
      },
      {
        id: "zoram",
        objetivo: "Habla con Zoram, el siervo de Labán.",
        guia: { npc: "zoram" },
        eventos: [{ tipo: "hablar", id: "zoram", dialogo: "c4_zoram2" }]
      }
    ]
  },
  {
    id: 5,
    titulo: "El regreso al valle",
    cita: "1 Nefi 5",
    escena: "campamento",
    ambiente: "ocaso",
    inicio: { x: 0, z: -44, yaw: 0 },
    intro:
      "Nefi y sus hermanos vuelven al desierto con las planchas de bronce y con Zoram, el siervo de Labán. Su padre y su madre los esperan en el valle.",
    pasos: [
      {
        id: "llegada",
        objetivo: "Vuelve a la tienda de tu padre con tus hermanos y con Zoram.",
        guia: { zona: "tienda" },
        mover: {
          sam: { x: -1.5, z: -44, yaw: 0 },
          zoram: { x: 1.5, z: -45, yaw: 0 },
          lemuel: { x: -2.5, z: -46, yaw: 0 },
          laman: { x: 2.5, z: -47, yaw: 0 }
        },
        seguir: ["sam", "zoram", "lemuel", "laman"],
        eventos: [{ tipo: "zona", id: "tienda", dialogo: "c5_llegada" }]
      },
      {
        id: "saria",
        objetivo: "Habla con tu madre: te ha dado la libertad de volver desde el mar.",
        guia: { npc: "saria" },
        eventos: [{ tipo: "hablar", id: "saria", dialogo: "c5_saria" }]
      },
      {
        id: "consuelo",
        objetivo: "Habla con tu padre.",
        guia: { npc: "lehi" },
        eventos: [{ tipo: "hablar", id: "lehi", dialogo: "c5_consuelo" }]
      },
      {
        ambiente: "tarde",
        id: "planchas",
        objetivo: "Reúnete junto al altar: tu padre leerá las planchas de bronce.",
        guia: { zona: "altar" },
        eventos: [{ tipo: "zona", id: "altar", dialogo: "c5_planchas" }]
      },
      {
        ambiente: "ocaso",
        id: "huerto",
        objetivo: "Tu padre ha preparado un huerto con semillas de toda especie. Acércate a verlo.",
        guia: { zona: "arboles" },
        eventos: [{ tipo: "zona", id: "arboles", dialogo: "c5_huerto" }, { tipo: "objeto", id: "semillas_todas", dialogo: "c5_objeto" }],
        // El objeto escondido: hay que encontrarlo para poder seguir.
        objeto: { id: "semillas_todas", x: 22, z: -12, dialogo: "c5_objeto" },
        // Las semillas van una a una en cada montoncito.
        labor: { tipo: "sembrar", intro: "c5_sembrar", exito: "c5_sembrar_exito", fallo: "c5_sembrar_fallo" }
      },
      {
        id: "cierre",
        objetivo: "Habla con tu padre antes de que anochezca.",
        guia: { npc: "lehi" },
        eventos: [{ tipo: "hablar", id: "lehi", dialogo: "c5_cierre" }]
      }
    ]
  },
  {
    id: 6,
    titulo: "Los anales y la promesa",
    cita: "1 Nefi 6",
    escena: "campamento",
    ambiente: "dia",
    inicio: { x: 0, z: -44, yaw: 0 },
    intro:
      "Lehi ha terminado de escribir su historia en las planchas de bronce. Antes de cerrar los anales, explica por qué los ha escrito: no para contar su propia gloria, sino para llevar a la gente al Dios de Abraham, de Isaac y de Jacob.",
    pasos: [
      {
        id: "proposito",
        escena: "tienda",
        objetivo: "Escucha a tu padre mientras explica el propósito de sus anales.",
        guia: { npc: "lehi" },
        // Zoram ya está con la familia desde el capítulo 5.
        mostrar: ["zoram"],
        eventos: [{ tipo: "hablar", id: "lehi", dialogo: "c6_proposito" }]
      },
      {
        ambiente: "amanecer",
        id: "mandato",
        objetivo: "Tu padre te pide que te sientes y escuches sus palabras.",
        guia: { npc: "lehi" },
        mostrar: ["zoram"],
        eventos: [{ tipo: "hablar", id: "lehi", dialogo: "c6_mandato" }]
      },
      {
        id: "genealogia",
        objetivo: "Tu padre ha hablado de sus antepasados: los planes del Señor no fallan. Pregúntale por la promesa.",
        guia: { npc: "lehi" },
        mostrar: ["zoram"],
        eventos: [{ tipo: "hablar", id: "lehi", dialogo: "c6_genealogia" }]
      },
      {
        ambiente: "dia",
        id: "escritura",
        escena: "campamento",
        objetivo: "Tu padre te pide que escribas y que leas en voz alta lo que has puesto.",
        guia: { zona: "altar" },
        eventos: [{ tipo: "zona", id: "altar", dialogo: "c6_escritura" }, { tipo: "objeto", id: "punzon", dialogo: "c6_objeto" }],
        // El objeto escondido: hay que encontrarlo para poder seguir.
        objeto: { id: "punzon", x: -0.2, z: 2.0, dialogo: "c6_objeto" }
      },
      {
        id: "silencio",
        escena: "tienda",
        objetivo: "Los anales están completos. Habla con tu padre una última vez.",
        guia: { npc: "lehi" },
        mostrar: ["zoram"],
        eventos: [{ tipo: "hablar", id: "lehi", dialogo: "c6_silencio" }]
      }
    ]
  },
  {
    id: 7,
    titulo: "El viaje a casa de Ismael",
    cita: "1 Nefi 7",
    escena: "campamento",
    ambiente: "amanecer",
    inicio: { x: 0, z: -44, yaw: 0 },
    intro:
      "El Señor le ha hablado a tu padre: no conviene llevar a la familia sola al desierto; sus hijos deben tomar mujeres por esposas para levantar posteridad. Y a ti, Nefi, te manda volver a Jerusalén y llevar allí a Ismael y a su familia.",
    pasos: [
      {
        id: "mision",
        objetivo: "Tu padre te ha dado un mandato: ve a casa de Ismael, a las afueras de Jerusalén.",
        guia: { npc: "lehi" },
        eventos: [{ tipo: "hablar", id: "lehi", dialogo: "c7_mision" }]
      },
      {
        id: "casa",
        escena: "casaIsmael",
        ambiente: "dia",
        objetivo: "Has subido a la tierra de Jerusalén. Habla con Ismael en la puerta de su casa.",
        guia: { npc: "ismael" },
        eventos: [{ tipo: "hablar", id: "ismael", dialogo: "c7_ismael" }]
      },
      {
        id: "patio",
        objetivo: "El Señor ha ablandado el corazón de Ismael y los de su casa. Reúnete con la familia en el patio.",
        guia: { zona: "patio" },
        eventos: [{ tipo: "zona", id: "patio", dialogo: "c7_familia" }]
      },
      {
        id: "partida",
        escena: "desiertoSur",
        ambiente: "tarde",
        objetivo: "La familia de Ismael viaja con vosotros. Llega junto a las tiendas del desierto.",
        guia: { zona: "tiendaIsmael" },
        mover: {
          ismael: { x: 5, z: -70, yaw: -1.2 },
          ismaelEsposa: { x: 6.5, z: -73, yaw: -1.2 },
          ismaelHijo: { x: 7.5, z: -68.5, yaw: -1.2 },
          ismaelHija1: { x: 8.5, z: -71.5, yaw: -1.2 },
          ismaelHija2: { x: 9.5, z: -75.5, yaw: -1.2 }
        },
        eventos: [{ tipo: "zona", id: "tiendaIsmael", dialogo: "c7_partida" }]
      },
      {
        ambiente: "dia",
        id: "rebelion",
        objetivo: "El grupo se ha detenido en el desierto. Acércate y oye a Lamán.",
        guia: { zona: "rebelion" },
        mover: { laman: { x: -5, z: -62, yaw: 1.2 }, lemuel: { x: -7, z: -63, yaw: 1.4 } },
        eventos: [{ tipo: "zona", id: "rebelion", dialogo: "c7_rebelion" }]
      },
      {
        ambiente: "tarde",
        id: "atado",
        // Nefi ya está atado: no puede caminar, solo clamar al Señor.
        atado: true,
        objetivo: "Te han atado con cuerdas y te han abandonado en el desierto. Clama al Señor.",
        mover: { laman: { x: -4, z: -46, yaw: 1.2 }, lemuel: { x: -6, z: -47, yaw: 1.4 } },
        eventos: [{ tipo: "clamar", id: "atado", dialogo: "c7_atado", dialogoBaja: "c7_atado_flechas" }],
        // Tras clamar al Señor, el reto: las cuerdas se tensan y hay que tirar
        // en contra de cada una hasta que las ligaduras caigan.
        reto: {
          id: "liberarse",
          tipo: "liberarse",
          intro: "c7_atado_reto",
          exito: "c7_atado_exito",
          fallo: "c7_atado_fallo",
          // Con la obediencia baja no te atienden: te disparan. El reto es otro.
          tipoBaja: "esquivar",
          varianteBaja: "persecucion",
          introBaja: "c7_flechas_reto",
          exitoBaja: "c7_flechas_exito",
          falloBaja: "c7_flechas_fallo",
          texto: "* Las cuerdas se tensan una a una.\n* Cuando una se ponga roja, tira en dirección contraria.",
          textoExito: "* ¡Las ligaduras caen al suelo!",
          textoFallo: "* Las cuerdas aprietan más.",
          etiquetaVida: "Tirones",
          etiquetaTiempo: "Ligaduras",
          tirones: 2,
          vida: 3,
          esperaMin: 0.7,
          esperaMax: 1.5,
          ventana: 0.9,
          ventanaMin: 0.55
        }
      },
      {
        id: "perdono",
        objetivo: "Ismael y su familia te han pedido perdón. Acércate a ellos.",
        guia: { npc: "ismael" },
        mover: { ismael: { x: 2, z: -58, yaw: 2.6 } },
        eventos: [{ tipo: "hablar", id: "ismael", dialogo: "c7_perdono" }]
      },
      {
        id: "vuelta",
        escena: "campamento",
        ambiente: "ocaso",
        objetivo: "Habéis bajado a la tienda de tu padre. Ve junto a ella.",
        guia: { zona: "tienda" },
        // Toda la casa de Ismael llega con Nefi: a partir de aqui se la ve en el valle.
        mostrar: ["ismael", "ismaelEsposa", "ismaelHijo", "ismaelHija1", "ismaelHija2"],
        eventos: [{ tipo: "zona", id: "tienda", dialogo: "c7_vuelta" }, { tipo: "objeto", id: "ligaduras", dialogo: "c7_objeto" }],
        // El objeto escondido: hay que encontrarlo para poder seguir.
        objeto: { id: "ligaduras", x: 5.3, z: -31.0, dialogo: "c7_objeto" }
      }
    ]
  },
  {
    id: 8,
    titulo: "El árbol de la vida",
    cita: "1 Nefi 8",
    escena: "vision",
    ambiente: "dia",
    inicio: { x: 0, z: -40, yaw: 0 },
    intro:
      "Un año después, tu padre ha recogido semillas de toda especie y te ha contado un sueño. En la visión había un árbol cuyo fruto era deseable para hacer a uno feliz, y un río, y un sendero estrecho, y un vapor de tinieblas.",
    pasos: [
      {
        id: "semillas",
        objetivo: "Tu padre ha recogido semillas de toda especie. Escúchale.",
        guia: { npc: "lehi" },
        eventos: [{ tipo: "hablar", id: "lehi", dialogo: "c8_semillas" }]
      },
      {
        id: "vision",
        objetivo: "Tu padre te cuenta su visión: el desierto obscuro y el hombre de manto blanco.",
        guia: { npc: "lehi" },
        eventos: [{ tipo: "hablar", id: "lehi", dialogo: "c8_vision" }]
      },
      {
        ambiente: "noche",
        id: "desierto",
        objetivo: "En la visión caminas por un desierto obscuro. El hombre del manto blanco te espera en la niebla.",
        guia: { npc: "hombreBlanco" },
        mostrar: ["hombreBlanco"],
        aparecer: ["hombreBlanco"],
        mover: { lehi: { x: 5, z: -22, yaw: 0.4 } },
        // Dos cosas: entrar en la niebla y salir de ella con el hombre delante.
        requeridos: 2,
        eventos: [
          { tipo: "zona", id: "vapor", dialogo: "c8_desierto" },
          { tipo: "zona", id: "claro", dialogo: "c8_claro" }
        ]
      },
      {
        ambiente: "dia",
        id: "arbol",
        objetivo: "En la visión hay un gran árbol. Acércate a su manantial.",
        guia: { zona: "arbol" },
        // Tu madre y tu hermano se van al manantial, donde los espera.
        mover: {
          saria: { x: 7.4, z: -4.6, yaw: 2.4 },
          sam: { x: 10.6, z: -9.2, yaw: 2.1 }
        },
        eventos: [{ tipo: "zona", id: "arbol", dialogo: "c8_arbol" }]
      },
      {
        id: "fruto",
        objetivo: "Come del fruto del árbol. Busca a tu madre, a Sam y a Nefi en el manantial.",
        guia: { zona: "fuente" },
        eventos: [{ tipo: "zona", id: "fuente", dialogo: "c8_fruto" }]
      },
      {
        id: "laman",
        objetivo: "Lamán y Lemuel no quieren acercarse al fruto. Búscalos en la ribera.",
        guia: { zona: "ribera" },
        eventos: [{ tipo: "zona", id: "ribera", dialogo: "c8_laman" }]
      },
      {
        id: "barrafierro",
        objetivo: "Una barra de hierro conduce al árbol, al otro lado del río.",
        guia: { zona: "ribera" },
        eventos: [{ tipo: "zona", id: "ribera", dialogo: "c8_vapor" }, { tipo: "objeto", id: "fruto", dialogo: "c8_objeto" }],
        // El objeto escondido: hay que encontrarlo para poder seguir.
        objeto: { id: "fruto", x: -3.5, z: -12.0, dialogo: "c8_objeto" }
      },
      {
        id: "preocupacion",
        objetivo: "Tu padre teme por Lamán y Lemuel. Ve con él.",
        guia: { npc: "lehi" },
        mover: { lehi: { x: 4, z: -20, yaw: 3.0 } },
        eventos: [{ tipo: "hablar", id: "lehi", dialogo: "c8_preocupacion" }]
      }
    ]
  },
  {
    id: 9,
    titulo: "Las dos planchas",
    cita: "1 Nefi 9",
    escena: "campamento",
    ambiente: "dia",
    inicio: { x: 0, z: -44, yaw: 0 },
    intro:
      "Tu padre ha terminado de contar su sueño y de exhortar a la familia. Nefi, el menor, ha escuchado más que nadie. Ahora le toca escribir: el Señor le manda hacer dos juegos de planchas, y él no sabe todavía para qué.",
    pasos: [
      {
        id: "escucha",
        escena: "tienda",
        objetivo: "Tu padre sigue hablando en la tienda. Escúchalo.",
        guia: { npc: "lehi" },
        // La familia de Ismael ya esta en el valle: se muestra al empezar.
        mostrar: ["zoram", "ismael", "ismaelEsposa", "ismaelHijo", "ismaelHija1", "ismaelHija2"],
        eventos: [{ tipo: "hablar", id: "lehi", dialogo: "c9_escucha" }]
      },
      {
        id: "mandato",
        escena: "campamento",
        objetivo: "El Señor te ha mandado hacer tus propias planchas. Ve junto al altar, donde están los anales.",
        guia: { zona: "altar" },
        // La familia de Ismael vuelve a verse en el campamento.
        mostrar: ["ismael", "ismaelEsposa", "ismaelHijo", "ismaelHija1", "ismaelHija2"],
        eventos: [{ tipo: "zona", id: "altar", dialogo: "c9_mandato" }]
      },
      {
        id: "proposito",
        objetivo: "Escribe en las planchas menores: el ministerio de tu pueblo.",
        guia: { zona: "altar" },
        eventos: [{ tipo: "zona", id: "altar", dialogo: "c9_proposito" }, { tipo: "objeto", id: "ascendencia", dialogo: "c9_objeto" }],
        // El objeto escondido: hay que encontrarlo para poder seguir.
        objeto: { id: "ascendencia", x: -6.4, z: -6.1, dialogo: "c9_objeto" }
      },
      {
        id: "sabio",
        objetivo: "El Señor tiene un sabio propósito que tú no conoces. Habla con tu madre.",
        guia: { npc: "saria" },
        eventos: [{ tipo: "hablar", id: "saria", dialogo: "c9_sabio" }]
      },
      {
        id: "cierre",
        objetivo: "Guarda las planchas y vuelve junto a tu padre.",
        guia: { npc: "lehi" },
        eventos: [{ tipo: "hablar", id: "lehi", dialogo: "c9_cierre" }]
      }
    ]
  },
  {
    id: 10,
    titulo: "El Mesías que ha de venir",
    cita: "1 Nefi 10",
    escena: "campamento",
    ambiente: "tarde",
    inicio: { x: 0, z: -44, yaw: 0 },
    intro:
      "Lehi habla a sus hijos de lo que ha de venir: la destrucción de Jerusalén, el cautiverio en Babilonia y, seiscientos años después, un Profeta que será el Salvador del mundo.",
    pasos: [
      {
        id: "profeta",
        escena: "tienda",
        objetivo: "Tu padre va a hablaros a todos. Escúchalo.",
        guia: { npc: "lehi" },
        // La familia de Ismael ya esta en el valle: se muestra al empezar.
        mostrar: ["zoram", "ismael", "ismaelEsposa", "ismaelHijo", "ismaelHija1", "ismaelHija2"],
        eventos: [{ tipo: "hablar", id: "lehi", dialogo: "c10_profeta" }]
      },
      {
        id: "bautismo",
        escena: "campamento",
        objetivo: "Tu padre habla de un profeta que preparará el camino del Señor. Ve junto al altar.",
        guia: { zona: "altar" },
        // La familia de Ismael vuelve a verse en el campamento.
        mostrar: ["ismael", "ismaelEsposa", "ismaelHijo", "ismaelHija1", "ismaelHija2"],
        eventos: [{ tipo: "zona", id: "altar", dialogo: "c10_bautismo" }]
      },
      {
        id: "olivo",
        objetivo: "Tu padre compara la casa de Israel con un olivo. Acércate al río.",
        guia: { zona: "rio" },
        eventos: [{ tipo: "zona", id: "rio", dialogo: "c10_olivo" }]
      },
      {
        id: "deseo",
        objetivo: "Deseas ver lo que tu padre vio. Clama al Señor junto al manantial.",
        guia: { zona: "manantial" },
        eventos: [{ tipo: "zona", id: "manantial", dialogo: "c10_deseo" }]
      },
      {
        id: "cierre",
        objetivo: "Tu padre ha terminado de hablar. Vuelve a la tienda.",
        guia: { zona: "tienda" },
        eventos: [{ tipo: "zona", id: "tienda", dialogo: "c10_cierre" }, { tipo: "objeto", id: "aceituna", dialogo: "c10_objeto" }],
        // El objeto escondido: hay que encontrarlo para poder seguir.
        objeto: { id: "aceituna", x: 17.2, z: -29.2, dialogo: "c10_objeto" }
      }
    ]
  },
  {
    id: 11,
    titulo: "La visión de Nefi",
    cita: "1 Nefi 11",
    escena: "visionNefi",
    ambiente: "dia",
    inicio: { x: 0, z: -46, yaw: 0 },
    intro:
      "Deseando conocer las cosas que su padre había visto, y creyendo que el Señor podía hacérselas saber, Nefi fue arrebatado en el Espíritu hasta una montaña extremadamente alta.",
    pasos: [
      {
        id: "montana",
        objetivo: "El Espíritu te ha llevado a una montaña muy alta. Mira a tu alrededor.",
        guia: { zona: "montana" },
        eventos: [{ tipo: "zona", id: "montana", dialogo: "c11_montana" }]
      },
      {
        id: "arbol",
        objetivo: "El Espíritu te muestra un árbol. Acércate a él.",
        guia: { zona: "arbol" },
        mostrar: ["angel"],
        eventos: [{ tipo: "zona", id: "arbol", dialogo: "c11_arbol" }]
      },
      {
        id: "virgen",
        objetivo: "Los cielos se abren. Mira hacia donde está la virgen de Nazaret.",
        guia: { zona: "virgen" },
        eventos: [{ tipo: "zona", id: "virgen", dialogo: "c11_virgen" }]
      },
      {
        id: "barra",
        objetivo: "Una barra de hierro conduce al árbol. Mírala.",
        guia: { zona: "barra" },
        eventos: [{ tipo: "zona", id: "barra", dialogo: "c11_barra" }]
      },
      {
        id: "ministerio",
        objetivo: "El Redentor va entre los hijos de los hombres. Mira hacia el oriente.",
        guia: { zona: "ministerio" },
        eventos: [{ tipo: "zona", id: "ministerio", dialogo: "c11_ministerio" }]
      },
      {
        id: "cruz",
        objetivo: "El Cordero es levantado sobre la cruz. Mira hacia el occidente.",
        guia: { zona: "cruz" },
        eventos: [{ tipo: "zona", id: "cruz", dialogo: "c11_cruz" }, { tipo: "objeto", id: "vara", dialogo: "c11_objeto" }],
        // El objeto escondido: hay que encontrarlo para poder seguir.
        objeto: { id: "vara", x: -11.6, z: -1.1, dialogo: "c11_objeto" }
      }
    ]
  },
  {
    id: 12,
    titulo: "La tierra de promisión",
    cita: "1 Nefi 12",
    escena: "visionNefi",
    ambiente: "dia",
    inicio: { x: 0, z: -30, yaw: 0 },
    intro:
      "El ángel te muestra la tierra de promisión y lo que ocurrirá en ella: las guerras, el vapor de tinieblas, la venida del Cordero, la división de la posteridad y, al final, la incredulidad.",
    pasos: [
      {
        id: "posteridad",
        objetivo: "El ángel te muestra la tierra de promisión. Mira hacia el mar del sur.",
        guia: { zona: "tierra" },
        mostrar: ["angel"],
        eventos: [{ tipo: "zona", id: "tierra", dialogo: "c12_posteridad" }]
      },
      {
        id: "tinieblas",
        ambiente: "noche",
        objetivo: "Un vapor de tinieblas cubre la tierra. Acércate a la obscuridad.",
        guia: { zona: "vapor" },
        eventos: [{ tipo: "zona", id: "vapor", dialogo: "c12_tinieblas" }],
        // El vapor sube desde atras: no hay que mirar.
        labor: { tipo: "no_mirar", intro: "c12_no_mirar", exito: "c12_no_mirar_exito", fallo: "c12_no_mirar_fallo" }
      },
      {
        id: "cordero",
        ambiente: "dia",
        objetivo: "El Cordero desciende del cielo. Mira hacia la virgen.",
        guia: { zona: "virgen" },
        eventos: [{ tipo: "zona", id: "virgen", dialogo: "c12_cordero" }]
      },
      {
        id: "guerras",
        objetivo: "Las generaciones pasan en guerras. Mira de nuevo hacia la tierra de promisión.",
        guia: { zona: "tierra" },
        eventos: [{ tipo: "zona", id: "tierra", dialogo: "c12_guerras" }]
      },
      {
        id: "edificio",
        objetivo: "El ángel te explica el río y el edificio. Mira al otro lado del río.",
        guia: { zona: "edificio" },
        eventos: [{ tipo: "zona", id: "edificio", dialogo: "c12_edificio" }]
      },
      {
        id: "degeneracion",
        objetivo: "La posteridad de tus hermanos vence a la tuya. Mira hacia el mar.",
        guia: { zona: "tierra" },
        eventos: [{ tipo: "zona", id: "tierra", dialogo: "c12_degeneracion" }, { tipo: "objeto", id: "piedra_nombre", dialogo: "c12_objeto" }],
        // El objeto escondido: hay que encontrarlo para poder seguir.
        objeto: { id: "piedra_nombre", x: -6.9, z: 22.0, dialogo: "c12_objeto" }
      }
    ]
  },
  {
    id: 13,
    titulo: "La gran iglesia y el libro",
    cita: "1 Nefi 13",
    escena: "visionNefi",
    ambiente: "dia",
    inicio: { x: 0, z: -30, yaw: 0 },
    intro:
      "El ángel te muestra las naciones de los gentiles, la formación de una iglesia grande y abominable, las muchas aguas que separan a los pueblos y un libro que sale de la boca de un judío.",
    pasos: [
      {
        id: "naciones",
        objetivo: "El ángel te muestra las naciones y los reinos de los gentiles.",
        guia: { zona: "tierra" },
        mostrar: ["angel"],
        eventos: [{ tipo: "zona", id: "tierra", dialogo: "c13_naciones" }]
      },
      {
        id: "iglesia",
        objetivo: "Entre los gentiles se forma una grande iglesia. Mira al otro lado del río.",
        guia: { zona: "edificio" },
        eventos: [{ tipo: "zona", id: "edificio", dialogo: "c13_iglesia" }]
      },
      {
        id: "aguas",
        objetivo: "Unas aguas separan a los gentiles de la posteridad de tus hermanos.",
        guia: { zona: "vapor" },
        eventos: [{ tipo: "zona", id: "vapor", dialogo: "c13_aguas" }]
      },
      {
        id: "libro",
        objetivo: "Entre los gentiles llevan un libro. Acércate a él.",
        guia: { zona: "libro" },
        eventos: [{ tipo: "zona", id: "libro", dialogo: "c13_libro" }]
      },
      {
        id: "plenitud",
        objetivo: "Del libro se han quitado cosas claras y de gran valor. Míralo de nuevo.",
        guia: { zona: "libro" },
        eventos: [{ tipo: "zona", id: "libro", dialogo: "c13_plenitud" }]
      },
      {
        id: "restauracion",
        objetivo: "El Cordero será misericordioso con los gentiles. Vuelve junto al libro.",
        guia: { zona: "libro" },
        eventos: [{ tipo: "zona", id: "libro", dialogo: "c13_restauracion" }, { tipo: "objeto", id: "libro", dialogo: "c13_objeto" }],
        // El objeto escondido: hay que encontrarlo para poder seguir.
        objeto: { id: "libro", x: 26.0, z: 11.8, dialogo: "c13_objeto" }
      }
    ]
  },
  {
    id: 14,
    titulo: "Las dos iglesias",
    cita: "1 Nefi 14",
    escena: "visionNefi",
    ambiente: "dia",
    inicio: { x: 0, z: -30, yaw: 0 },
    intro:
      "El ángel te muestra que no hay más que dos iglesias: la del Cordero de Dios y la del diablo. Y que el Señor hará una obra grande y maravillosa entre los hijos de los hombres.",
    pasos: [
      {
        id: "gentiles",
        objetivo: "El ángel te habla de los gentiles y del Cordero. Mira hacia la tierra de promisión.",
        guia: { zona: "tierra" },
        mostrar: ["angel"],
        eventos: [{ tipo: "zona", id: "tierra", dialogo: "c14_gentiles" }]
      },
      {
        id: "obra",
        objetivo: "Viene una obra grande y maravillosa. Acércate al libro.",
        guia: { zona: "libro" },
        eventos: [{ tipo: "zona", id: "libro", dialogo: "c14_obra" }]
      },
      {
        id: "dosiglesias",
        objetivo: "No hay más que dos iglesias. Mira al otro lado del río.",
        guia: { zona: "edificio" },
        eventos: [{ tipo: "zona", id: "edificio", dialogo: "c14_dosiglesias" }]
      },
      {
        id: "ira",
        objetivo: "La ira de Dios se derrama sobre la gran iglesia. Mira el edificio.",
        guia: { zona: "edificio" },
        eventos: [{ tipo: "zona", id: "edificio", dialogo: "c14_ira" }]
      },
      {
        id: "juan",
        objetivo: "Un hombre vestido con un manto blanco se te acerca. Míralo.",
        guia: { zona: "virgen" },
        eventos: [{ tipo: "zona", id: "virgen", dialogo: "c14_juan" }]
      },
      {
        id: "testimonio",
        objetivo: "Se te prohíbe escribir el resto de lo que has visto. Vuelve a la montaña.",
        guia: { zona: "montana" },
        eventos: [{ tipo: "zona", id: "montana", dialogo: "c14_testimonio" }, { tipo: "objeto", id: "estandarte", dialogo: "c14_objeto" }],
        // El objeto escondido: hay que encontrarlo para poder seguir.
        objeto: { id: "estandarte", x: -7.1, z: -30.8, dialogo: "c14_objeto" }
      }
    ]
  },
  {
    id: 15,
    titulo: "El olivo y la barra",
    cita: "1 Nefi 15",
    escena: "campamento",
    ambiente: "tarde",
    inicio: { x: 0, z: -44, yaw: 0 },
    intro:
      "Vuelves a la tienda de tu padre después de la visión. Tus hermanos disputan entre sí sobre las cosas que Lehi les ha hablado, y a ti te toca explicárselas.",
    pasos: [
      {
        id: "vuelta",
        escena: "tienda",
        objetivo: "Vuelves a la tienda de tu padre.",
        guia: { zona: "tienda" },
        // La familia de Ismael ya esta en el valle: se muestra al empezar.
        mostrar: ["zoram", "ismael", "ismaelEsposa", "ismaelHijo", "ismaelHija1", "ismaelHija2"],
        eventos: [{ tipo: "zona", id: "tienda", dialogo: "c15_vuelta" }]
      },
      {
        id: "disputa",
        objetivo: "Tus hermanos disputan. Pregúntales por qué.",
        guia: { npc: "laman" },
        mostrar: ["zoram"],
        eventos: [{ tipo: "hablar", id: "laman", dialogo: "c15_disputa" }]
      },
      {
        id: "olivo",
        escena: "campamento",
        objetivo: "Explícales el olivo: las ramas naturales y el injerto. Ve junto al altar.",
        guia: { zona: "altar" },
        // La familia de Ismael vuelve a verse en el campamento.
        mostrar: ["ismael", "ismaelEsposa", "ismaelHijo", "ismaelHija1", "ismaelHija2"],
        eventos: [{ tipo: "zona", id: "altar", dialogo: "c15_olivo" }]
      },
      {
        id: "barra",
        objetivo: "Tus hermanos preguntan por la barra de hierro y por el río. Acércate al río.",
        guia: { zona: "rio" },
        eventos: [{ tipo: "zona", id: "rio", dialogo: "c15_barra" }]
      },
      {
        id: "abismo",
        objetivo: "El abismo separa a los inicuos del árbol de la vida. Ve al manantial.",
        guia: { zona: "manantial" },
        eventos: [{ tipo: "zona", id: "manantial", dialogo: "c15_abismo" }, { tipo: "objeto", id: "barra", dialogo: "c15_objeto" }],
        // El objeto escondido: hay que encontrarlo para poder seguir.
        objeto: { id: "barra", x: -20, z: -22, dialogo: "c15_objeto" }
      }
    ]
  },
  {
    id: 16,
    titulo: "La Liahona y el arco",
    cita: "1 Nefi 16",
    escena: "campamento",
    ambiente: "amanecer",
    inicio: { x: 0, z: -44, yaw: 0 },
    intro:
      "Tus hermanos se humillan y se casan con las hijas de Ismael. El Señor habla a tu padre de noche y, a la mañana siguiente, aparece en la entrada de la tienda una esfera de bronce.",
    pasos: [
      {
        id: "bodas",
        escena: "tienda",
        objetivo: "Tus hermanos se han humillado. Ve a la tienda de tu padre.",
        guia: { zona: "tienda" },
        // La familia de Ismael ya esta en el valle: se muestra al empezar.
        mostrar: ["zoram", "ismael", "ismaelEsposa", "ismaelHijo", "ismaelHija1", "ismaelHija2"],
        eventos: [{ tipo: "zona", id: "tienda", dialogo: "c16_bodas" }]
      },
      {
        id: "esfera",
        escena: "campamento",
        objetivo: "Tu padre ha encontrado una esfera a la entrada de la tienda. Mírala junto al altar.",
        guia: { zona: "altar" },
        liahona: [[3, -10], [8, -16]],
        // La familia de Ismael vuelve a verse en el campamento.
        mostrar: ["ismael", "ismaelEsposa", "ismaelHijo", "ismaelHija1", "ismaelHija2"],
        eventos: [{ tipo: "zona", id: "altar", dialogo: "c16_esfera" }]
      },
      {
        id: "partida",
        escena: "desiertoLiahona",
        ambiente: "dia",
        dia: "Más allá del río Lamán",
        objetivo: "La esfera señala el camino. Sigue a la Liahona.",
        guia: { zona: "liahona" },
        liahona: [[1.5, -60], [2, -48], [3, -34], [4, -22]],
        eventos: [{ tipo: "zona", id: "liahona", dialogo: "c16_partida" }]
      },
      {
        id: "arco",
        objetivo: "Sal a cazar para dar de comer a las familias.",
        guia: { zona: "caza" },
        eventos: [{ tipo: "zona", id: "caza", dialogo: "c16_arco" }],
        // La caza: la presa no debe verte llegar.
        labor: { tipo: "cazar", intro: "c16_cazar", exito: "c16_cazar_exito", fallo: "c16_cazar_fallo" }
      },
      {
        id: "arconuevo",
        objetivo: "Tu arco de acero se ha roto. Haz uno de madera y una flecha de un palo recto.",
        guia: { zona: "camino" },
        eventos: [{ tipo: "zona", id: "camino", dialogo: "c16_arconuevo" }],
        // La madera del arco y de la flecha: hay que talarla.
        labor: { tipo: "talar", intro: "c16_talar", exito: "c16_talar_exito", fallo: "c16_talar_fallo" }
      },
      {
        id: "cima",
        objetivo: "La esfera te indica que subas a la cima de la montaña.",
        guia: { zona: "cima" },
        eventos: [{ tipo: "zona", id: "cima", dialogo: "c16_cima" }]
      },
      {
        id: "nahom",
        objetivo: "El viaje sigue. Ve al lugar donde se detiene la caravana.",
        guia: { zona: "nahom" },
        eventos: [{ tipo: "zona", id: "nahom", dialogo: "c16_nahom" }, { tipo: "objeto", id: "flecha", dialogo: "c16_objeto" }],
        // El objeto escondido: hay que encontrarlo para poder seguir.
        objeto: { id: "flecha", x: 0.1, z: 45.1, dialogo: "c16_objeto" }
      }
    ]
  },
  {
    id: 17,
    titulo: "El barco",
    cita: "1 Nefi 17",
    escena: "costa",
    ambiente: "dia",
    inicio: { x: 22, z: 2, yaw: -1.57 },
    intro:
      "Después de ocho años en el desierto, llegáis a la tierra de Abundancia, a orillas del mar. Y el Señor te dice a ti, Nefi, que construyas un barco.",
    pasos: [
      {
        id: "abundancia",
        objetivo: "Habéis llegado a la tierra de Abundancia. Ve junto a las tiendas.",
        guia: { zona: "tienda" },
        eventos: [{ tipo: "zona", id: "tienda", dialogo: "c17_abundancia" }]
      },
      {
        id: "mandato",
        objetivo: "La voz del Señor te habla. Acércate a la playa.",
        guia: { zona: "playa" },
        eventos: [{ tipo: "zona", id: "playa", dialogo: "c17_mandato" }]
      },
      {
        id: "fuelle",
        objetivo: "Necesitas mineral para hacer herramientas. Ve a la mina.",
        guia: { zona: "mina" },
        eventos: [{ tipo: "zona", id: "mina", dialogo: "c17_fuelle" }],
        // El mineral hay que bajarlo de la veta.
        labor: { tipo: "minar", intro: "c17_minar", exito: "c17_minar_exito", fallo: "c17_minar_fallo" }
      },
      {
        id: "murmuracion",
        objetivo: "Tus hermanos murmuran contra ti. Habla con Lamán.",
        guia: { npc: "laman" },
        mostrar: ["barco"],
        eventos: [{ tipo: "hablar", id: "laman", dialogo: "c17_murmuracion" }]
      },
      {
        id: "moises",
        objetivo: "Habla a tus hermanos del poder de Dios. Ve al astillero.",
        guia: { zona: "astillero" },
        mostrar: ["barco"],
        eventos: [{ tipo: "zona", id: "astillero", dialogo: "c17_moises" }],
        // Las velas del barco hay que coserlas.
        labor: { tipo: "coser", intro: "c17_coser", exito: "c17_coser_exito", fallo: "c17_coser_fallo" }
      },
      {
        id: "mano",
        objetivo: "Tus hermanos quieren arrojarte al mar. Extiende tu mano hacia ellos.",
        guia: { zona: "astillero" },
        mostrar: ["barco"],
        eventos: [{ tipo: "zona", id: "astillero", dialogo: "c17_mano" }, { tipo: "objeto", id: "mineral", dialogo: "c17_objeto" }],
        // El objeto escondido: hay que encontrarlo para poder seguir.
        objeto: { id: "mineral", x: 6.0, z: 12.4, dialogo: "c17_objeto" }
      }
    ]
  },
  {
    id: 18,
    titulo: "La travesía",
    cita: "1 Nefi 18",
    // El capitulo empieza en la costa, con el barco terminado en la orilla.
    // El paso de la zarpada cambia a la travesia: ya en el mar.
    escena: "costa",
    ambiente: "dia",
    // Punto propio de entrada en la escena: el barco terminado se ve desde
    // el primer momento, varado en la arena, que es de lo que habla la
    // introduccion (todos van a subir a bordo).
    inicioEscena: { x: 12, z: 20, yaw: -1.81 },
    intro:
      "El barco está terminado, varado en la orilla. El Señor os manda levantaros y entrar en él, y el viento os lleva mar adentro. Pero en el camino tus hermanos se rebelan.",
    pasos: [
      {
        id: "construccion",
        objetivo: "El barco está acabado, en la arena de la orilla. Nadie ha subido a bordo: el Señor todavía no ha mandado embarcar.",
        guia: { zona: "astillero" },
        mostrar: ["barcoTerminado"],
        ocultar: ["barco"],
        eventos: [{ tipo: "zona", id: "astillero", dialogo: "c18_construccion" }]
      },
      {
        id: "embarque",
        objetivo: "La voz del Señor os manda entrar en el barco. Ve a la proa del barco, en la arena.",
        guia: { zona: "proaBarco" },
        eventos: [{ tipo: "zona", id: "proaBarco", dialogo: "c18_embarque" }]
      },
      {
        id: "zarpa",
        // Aqui se hace a la mar: la escena pasa de la costa al barco en el mar.
        escena: "travesia",
        objetivo: "Ya estáis a bordo. El viento os lleva mar adentro. Ve hacia la proa.",
        guia: { zona: "proa" },
        // Al zarpar ya van todos dentro: la familia aparece en la cubierta.
        mostrar: ABARCAN,
        eventos: [{ tipo: "zona", id: "proa", dialogo: "c18_zarpa" }],
        // El oleaje empuja el barco: hay que mantener la derrota.
        labor: { tipo: "remar", intro: "c18_remar", exito: "c18_remar_exito", fallo: "c18_remar_fallo" }
      },
      {
        id: "rebelion",
        objetivo: "Tus hermanos y los hijos de Ismael se han rebelado. Habla con Lamán.",
        guia: { npc: "laman" },
        mostrar: ABARCAN,
        eventos: [{ tipo: "hablar", id: "laman", dialogo: "c18_rebelion" }]
      },
      {
        id: "tempestad",
        ambiente: "tormenta",
        mostrar: ["tormenta", ...ABARCAN],
        objetivo: "La brújula ha dejado de funcionar y se desata una tempestad. Ve a popa.",
        guia: { zona: "tempestad" },
        eventos: [{ tipo: "zona", id: "tempestad", dialogo: "c18_tempestad" }],
        // El reto va al terminar el diálogo: la tempestad se desata contra el
        // barco y hay que aguantar el embate hasta que amanezca.
        reto: {
          id: "tempestad",
          tipo: "esquivar",
          variante: "tempestad",
          intro: "c18_tempestad_reto",
          exito: "c18_tempestad_exito",
          fallo: "c18_tempestad_fallo",
          texto: "* La tempestad se desata contra el barco.\n* Pasa entre las olas y apártate de los rayos.",
          textoExito: "* El barco resiste el embate.",
          textoFallo: "* El mar se cierra sobre el barco.",
          etiquetaVida: "Barco",
          etiquetaTiempo: "Amanecer",
          duracion: 26,
          vida: 4,
          ritmo: 2.2,
          ritmoMin: 1.4,
          ritmoRayos: 2.6,
          ritmoRayosMin: 1.6,
          velocidad: 70,
          velocidadMax: 100
        }
      },
      {
        id: "oracion",
        objetivo: "Atado, acude a tu Dios y alábalo todo el día. Ve junto al mástil.",
        guia: { zona: "palo" },
        mostrar: ABARCAN,
        eventos: [{ tipo: "zona", id: "palo", dialogo: "c18_oracion" }]
      },
      {
        id: "liberacion",
        ambiente: "dia",
        mostrar: ABARCAN,
        ocultar: ["tormenta"],
        objetivo: "Te han soltado. Toma la brújula y dirige el barco.",
        guia: { zona: "cubierta" },
        eventos: [{ tipo: "zona", id: "cubierta", dialogo: "c18_liberacion" }]
      },
      {
        id: "llegada",
        objetivo: "Después de muchos días de navegación, se ve la tierra prometida. Ve a la proa.",
        guia: { zona: "tierra" },
        mostrar: ABARCAN,
        eventos: [{ tipo: "zona", id: "tierra", dialogo: "c18_llegada" }, { tipo: "objeto", id: "timon", dialogo: "c18_objeto" }],
        // El objeto escondido: hay que encontrarlo para poder seguir.
        objeto: { id: "timon", x: 0.0, z: 3.5, dialogo: "c18_objeto" }
      }
    ]
  },
  {
    id: 19,
    titulo: "Las planchas del ministerio",
    cita: "1 Nefi 19",
    escena: "santuario",
    ambiente: "dia",
    inicio: { x: 0, z: 32, yaw: 3.14 },
    intro:
      "Han pasado muchos años desde que llegasteis a la tierra prometida. El Señor te manda hacer unas planchas de metal y grabar en ellas la historia de tu pueblo, el ministerio y las profecías. Entre lo que escribes está la venida del Mesías: el que padeció, fue crucificado y resucitó al tercer día.",
    pasos: [
      {
        id: "planchas",
        objetivo: "El Señor te ha mandado hacer unas planchas de metal. Ve a la explanada del tabernáculo.",
        guia: { zona: "explanada" },
        eventos: [{ tipo: "zona", id: "explanada", dialogo: "c19_planchas" }]
      },
      {
        id: "altar",
        objetivo: "En el altar de bronce descansan las planchas. Acércate y mira lo que has de grabar.",
        guia: { zona: "altar" },
        eventos: [{ tipo: "zona", id: "altar", dialogo: "c19_altar" }]
      },
      {
        id: "arbol",
        objetivo: "El árbol de la vida te recuerda la señal de su muerte. Ve hasta él.",
        guia: { zona: "arbol" },
        eventos: [{ tipo: "zona", id: "arbol", dialogo: "c19_arbol" }]
      },
      {
        id: "lectura",
        objetivo: "Tus hermanos están sentados esperándote. Lee a todos lo que escribió Isaías.",
        guia: { zona: "lectura" },
        eventos: [{ tipo: "zona", id: "lectura", dialogo: "c19_lectura" }]
      },
      {
        id: "lehi",
        objetivo: "Habla con tu padre de los profetas y de los convenios.",
        guia: { npc: "lehi" },
        eventos: [{ tipo: "hablar", id: "lehi", dialogo: "c19_lehi" }]
      },
      {
        id: "montanas",
        objetivo: "Al norte la tierra se rompe en riscos. Ve hacia las montañas.",
        guia: { zona: "montanas" },
        eventos: [{ tipo: "zona", id: "montanas", dialogo: "c19_montanas" }]
      },
      {
        id: "cumbres",
        escena: "montes",
        objetivo: "Sube a las cumbres: allí está la señal que has de escribir.",
        guia: { zona: "cumbres" },
        eventos: [{ tipo: "zona", id: "cumbres", dialogo: "c19_cumbres" }, { tipo: "objeto", id: "tabernaculo", dialogo: "c19_objeto" }],
        // El objeto escondido: hay que encontrarlo para poder seguir.
        objeto: { id: "tabernaculo", x: -0.6, z: -15.4, dialogo: "c19_objeto" }
      }
    ]
  },
  {
    id: 20,
    titulo: "La viña del Señor",
    cita: "1 Nefi 20",
    escena: "vina",
    ambiente: "tarde",
    inicio: { x: 0, z: 32, yaw: 3.14 },
    intro:
      "En la ladera de la tierra prometida hay una viña con su torre y su lagar, y una fuente de aguas de vida. Allí te enseñan las palabras de Isaías que el Señor te ha mandado escribir: las del Siervo que sufre, las de Jacob redimido, las de la paz que es como un río.",
    pasos: [
      {
        id: "fuente",
        objetivo: "La fuente de las aguas de vida está al pie de la ladera. Ve a beber de ella.",
        guia: { zona: "fuente" },
        eventos: [{ tipo: "zona", id: "fuente", dialogo: "c20_fuente" }]
      },
      {
        id: "torre",
        objetivo: "La torre de la viña vigila toda la plantación. Sube a ella.",
        guia: { zona: "torre" },
        eventos: [{ tipo: "zona", id: "torre", dialogo: "c20_torre" }]
      },
      {
        id: "lagar",
        objetivo: "El lagar espera la uva de la vendimia. Acércate a la prensa.",
        guia: { zona: "lagar" },
        eventos: [{ tipo: "zona", id: "lagar", dialogo: "c20_lagar" }]
      },
      {
        id: "sentencia",
        objetivo: "Al pie de la torre hay una explanada de piedra. Ve hacia ella.",
        guia: { zona: "sentencia" },
        eventos: [{ tipo: "zona", id: "sentencia", dialogo: "c20_sentencia" }]
      },
      {
        id: "apostoles",
        objetivo: "Los doce están sentados en la ladera. Escucha lo que tienen que decir.",
        guia: { zona: "apostoles" },
        eventos: [{ tipo: "zona", id: "apostoles", dialogo: "c20_apostoles" }]
      },
      {
        id: "vina",
        objetivo: "Trabaja las hileras de la viña un rato, con el sol de la tarde.",
        guia: { zona: "vina" },
        eventos: [{ tipo: "zona", id: "vina", dialogo: "c20_vina" }, { tipo: "objeto", id: "copa", dialogo: "c20_objeto" }],
        // El objeto escondido: hay que encontrarlo para poder seguir.
        objeto: { id: "copa", x: -14.1, z: -0.1, dialogo: "c20_objeto" }
      }
    ]
  },
  {
    id: 21,
    titulo: "Las islas del mar",
    cita: "1 Nefi 21",
    escena: "islas",
    ambiente: "amanecer",
    inicio: { x: 0, z: 14, yaw: 3.14 },
    intro:
      "Desde la isla se ve la tierra de promisión y, más allá, el mar que baña las islas de las que habla Isaías. El Señor llama a su siervo y le promete sacar de las tinieblas a los presos, y ser una luz para las naciones lejanas.",
    pasos: [
      {
        id: "isla",
        objetivo: "El Señor llama a las islas del mar. Ve al centro de la isla.",
        guia: { zona: "isla" },
        eventos: [{ tipo: "zona", id: "isla", dialogo: "c21_isla" }]
      },
      {
        id: "mar",
        objetivo: "Las olas rompen en la orilla del oeste. Baja hasta el mar.",
        guia: { zona: "mar" },
        eventos: [{ tipo: "zona", id: "mar", dialogo: "c21_mar" }]
      },
      {
        id: "iglesia",
        objetivo: "En lo alto de la isla hay un claro con doce piedras. Sube hasta él.",
        guia: { zona: "iglesia" },
        eventos: [{ tipo: "zona", id: "iglesia", dialogo: "c21_iglesia" }]
      },
      {
        id: "promision",
        objetivo: "Al sur, al otro lado del agua, está la tierra de promisión. Mira hacia ella.",
        guia: { zona: "promision" },
        eventos: [{ tipo: "zona", id: "promision", dialogo: "c21_promision" }, { tipo: "objeto", id: "angular", dialogo: "c21_objeto" }],
        // El objeto escondido: hay que encontrarlo para poder seguir.
        objeto: { id: "angular", x: 10.1, z: 35.3, dialogo: "c21_objeto" }
      },
      {
        id: "juan",
        objetivo: "Juan baja de las piedras y te espera junto al agua. Habla con él.",
        guia: { npc: "juan" },
        eventos: [{ tipo: "hablar", id: "juan", dialogo: "c21_juan" }]
      },
      {
        id: "apostol",
        objetivo: "El apóstol más joven sigue mirando el mar. Escucha lo que te dice.",
        guia: { npc: "apostol1" },
        eventos: [{ tipo: "hablar", id: "apostol1", dialogo: "c21_apostol" }]
      }
    ]
  },
  {
    id: 22,
    titulo: "El significado de las profecías",
    cita: "1 Nefi 22",
    escena: "juicio",
    ambiente: "atardecer",
    inicio: { x: 0, z: 18, yaw: 3.14 },
    intro:
      "Tus hermanos se acercan a preguntarte qué significan las palabras que has leído. Les respondes que las Escrituras hablan de cosas temporales y espirituales a la vez: de la dispersión de Israel, de la gran iglesia abominable y del día en que el Santo de Israel reinará.",
    pasos: [
      {
        id: "explanada",
        objetivo: "Tus hermanos te esperan en la explanada. Ve hacia ellos.",
        guia: { zona: "explanada" },
        eventos: [{ tipo: "zona", id: "explanada", dialogo: "c22_explanada" }]
      },
      {
        id: "vid",
        objetivo: "Una viña vieja cubre la ladera norte. Ve a verla.",
        guia: { zona: "vid" },
        eventos: [{ tipo: "zona", id: "vid", dialogo: "c22_vid" }]
      },
      {
        id: "vara",
        objetivo: "Una vara de hierro se alza junto a la explanada. Acércate a ella.",
        guia: { zona: "vara" },
        eventos: [{ tipo: "zona", id: "vara", dialogo: "c22_vara" }]
      },
      {
        id: "resucitados",
        objetivo: "En el campo del oeste la tierra está removida. Ve hacia allí.",
        guia: { zona: "resucitados" },
        eventos: [{ tipo: "zona", id: "resucitados", dialogo: "c22_resucitados" }]
      },
      {
        id: "templo",
        objetivo: "El templo se alza al fondo del llano. Ve hasta sus escalones.",
        guia: { zona: "templo" },
        eventos: [{ tipo: "zona", id: "templo", dialogo: "c22_templo" }, { tipo: "objeto", id: "vida", dialogo: "c22_objeto" }],
        // El objeto escondido: hay que encontrarlo para poder seguir.
        objeto: { id: "vida", x: -10.2, z: -20.9, dialogo: "c22_objeto" }
      },
      {
        id: "juan",
        objetivo: "Juan te espera al pie de la escalera. Escucha sus últimas palabras.",
        guia: { npc: "juan" },
        eventos: [{ tipo: "hablar", id: "juan", dialogo: "c22_juan" }]
      }
    ]
  }
];

export const DIALOGOS = {
  // El huerto de semillas: la familia prepara el futuro en el valle.
  c5_huerto: {
    lineas: [
      { narracion: true, t: "Detrás de las tiendas hay un huerto recién plantado. Tu padre ha sembrado semillas de toda especie." },
      { narracion: true, v: [5, 1], cita: true },
      { narracion: true, t: "Tu padre se acerca con el Rostro cansado y mira la tierra removida.", ref: "1 Nefi 5:1", gesto: { lehi: "arrodillado" } },
      { q: "lehi", t: "Hemos recogido toda suerte de semillas de toda especie. Si el Señor nos guarda la vida en el desierto, estas semillas nos darán comida y, con el tiempo, un huerto como el de Jerusalén." },
      {
        eleccion: [
          {
            t: "Ayudar a tu padre a sembrar.",
            ef: { obediencia: 1 },
            sigue: [
              { narracion: true, t: "Te arrodillas junto a él y cavas. Antes de seguir, te pone la mano en el hombro." },
              { q: "lehi", t: "Gracias, hijo mío. El que siembra con otros recoge la misma promesa." }
            ]
          },
          {
            t: "Preguntarle por qué sembran en el desierto.",
            ef: { fe: 1 },
            sigue: [
              { q: "nefi", t: "Padre, ¿por qué sembramos aquí? Estamos en mitad del desierto." },
              { q: "lehi", t: "Porque el Señor nos dio una tierra de promisión y me regocijo en estas cosas. Sé que el Señor libra a los que le son fieles, y a sus hijos, y a los hijos de sus hijos." }
            ]
          },
          {
            t: "Buscar a tu madre y a Sam para que te ayuden.",
            ef: { amor: 1 },
            sigue: [
              { narracion: true, t: "Vuelves por tu madre y por Sam. Se ponen a trabajar sin que tengas que pedírselo." }
            ]
          }
        ]
      },
      { narracion: true, t: "Al anochecer, el huerto queda sembrado. Es la primera tierra vuestra en el desierto.", ef: { diario: { ref: "1 Nefi 5:1", texto: "La familia siembra un huerto con semillas de toda especie en el valle de Lemuel." , sonido: "sembrar" } } }
    ]
  },
  // Los antepasados y la promesa: Lehi profetiza sobre sus descendientes.
  c6_genealogia: {
    lineas: [
      { narracion: true, t: "Tu padre se acerca al atril y mira las planchas de bronce." },
      { narracion: true, v: [5, 14], cita: true, enfocar: "lehi" },
      { narracion: true, t: "Al leer la genealogía, se le llena el rostro de una luz que no habías visto antes." },
      { q: "lehi", t: "He hallado la genealogía de mis padres. Labán también era descendiente de José." },
      { narracion: true, v: [5, 17], cita: true, sonido: "campana" },
      { q: "lehi", t: "El Espíritu me llena. Estas planchas irán a todas las naciones, tribus, lenguas y pueblos que sean de mi simiente." },
      {
        eleccion: [
          {
            t: "Preguntarle por qué el Señor le ha mostrado esto.",
            ef: { fe: 1 },
            sigue: [
              { q: "nefi", t: "Padre, ¿por qué te ha mostrado el Señor la genealogía?" },
              { q: "lehi", t: "Para que sepas que la promesa no es de un solo hombre. Viene de muy lejos, y llega hasta muy lejos." }
            ]
          },
          {
            t: "Recordarle la promesa del Señor a este pueblo.",
            ef: { obediencia: 1 },
            sigue: [
              { q: "nefi", t: "Padre, el Señor nos ha prometido una tierra; y a los que le fueron fieles la ha dado." },
              { q: "lehi", t: "Y así será con tus hijos, y con los hijos de tus hijos, si guardan los mandamientos." }
            ]
          },
          {
            t: "Callar y escuchar hasta el final.",
            ef: { fe: 1, obediencia: 1 },
            sigue: [
              { narracion: true, t: "Callas. Tu padre sigue leyendo, y el viento mueve las tiendas a tu alrededor." }
            ]
          }
        ]
      },
      { narracion: true, t: "Guardas en el corazón que la promesa de tu familia no termina en el desierto.", ef: { diario: { ref: "1 Nefi 5:14-19", texto: "Lehi lee la genealogía de sus antepasados en las planchas y profetiza que éstas irán a todas las naciones." } } }
    ]
  },
  // Nefi escribe en las planchas por encargo de su padre.
  c6_escritura: {
    lineas: [
      { narracion: true, t: "Tu padre coloca las planchas de bronce sobre el atril y te hace sitio frente a ellas." },
      { q: "lehi", t: "Siéntate, hijo mío, y escribe. Y leeré en voz alta lo que tú pongas, para que sepas que lo has escrito bien." },
      { narracion: true, t: "Mojas la punta del estilo y esperas. Tu padre asiente, mirándote." },
      {
        eleccion: [
          {
            t: "Escribir la historia tal como la viviste.",
            ef: { fe: 1 },
            sigue: [
              { narracion: true, t: "Escribes desde el principio: el pilar, la roca, el libro, la huida." , sonido: "escribir" }
            ]
          },
          {
            t: "Escribir sobre el amor de Dios hacia tu familia.",
            ef: { amor: 1 },
            sigue: [
              { narracion: true, t: "Escribes lo que el Señor ha hecho. Tu padre te mira y asiente." }
            ]
          },
          {
            t: "Escribir lo que él te ha pedido: llevar a la gente al Dios de Abraham.",
            ef: { obediencia: 1 },
            sigue: [
              { narracion: true, t: "Escribes el propósito de tu padre: traer a los hombres al Dios de Abraham." }
            ]
          }
        ]
      },
      { narracion: true, v: [6, 4], cita: true },
      { q: "lehi", t: "Eso es. No escribo lo que agrada al mundo, sino lo que agrada a Dios y a los que no son del mundo." },
      { narracion: true, t: "Terminas la página. Tu padre la lee en voz alta, despacio, y no cambia ni una palabra.", ef: { diario: { ref: "1 Nefi 1:1-8", texto: "Nefi escribe en las planchas de bronce lo que le ha pedido su padre: el pilar de fuego, la roca, el libro, la huida, las misericordias del Señor y el propósito de llevar a la gente al Dios de Abraham, Isaac y Jacob." } } }
    ]
  },
  // La vuelta por el desierto: la familia de Ismael camina con Nefi y sus hermanos.
  c7_partida: {
    lineas: [
      { narracion: true, t: "Las tiendas se levantan al caer la tarde. La familia de Ismael camina con vosotros." },
      { q: "ismael", t: "El Señor ha ablandado mi corazón y el de mi casa. Iremos con vosotros hasta la tienda de vuestro padre." },
      { q: "sam", t: "Nefi, mira: Lamán y Lemuel no dejan de murmurar. Y los hijos de Ismael también." },
      {
        eleccion: [
          {
            t: "Acercarte a las hijas de Ismael y a su hijo.",
            ef: { amor: 1 },
            sigue: [
              { narracion: true, t: "Los saludas uno por uno. Las hijas de Ismael se ríen de su hermano." }
            ]
          },
          {
            t: "Comprobar que las bestias de carga están bien alimentadas.",
            ef: { obediencia: 1 },
            sigue: [
              { narracion: true, t: "Repartes el agua y el forraje. Un pastor de la caravana te da las gracias." }
            ]
          },
          {
            t: "Orar por la partida antes de salir.",
            ef: { fe: 1 },
            sigue: [
              { narracion: true, t: "Pides al Señor que bendiga el camino y proteja a las familias." }
            ]
          }
        ]
      },
      { narracion: true, v: [7, 6], cita: true },
      { narracion: true, t: "Y he aquí que, mientras vais por el desierto, unos cuantos de los tuyos se rebelaron.", ef: { diario: { ref: "1 Nefi 7:5-6", texto: "Ismael y su familia viajan con Nefi hacia la tienda de Lehi. En el camino, algunos se rebelan y quieren volver a Jerusalén." } } }
    ]
  },
  // El desierto obscuro de la vision y el hombre de manto blanco.
  c8_desierto: {
    lineas: [
      { narracion: true, t: "El aire cambia: seco, sin luna y sin camino. Delante, un manto blanco en la niebla." },
      { narracion: true, v: [8, 7], cita: true, fundido: true },
      { q: "hombreBlanco", t: "Sígueme. Donde voy no hay tinieblas.", gesto: { hombreBlanco: "senalar" }, enfocar: "hombreBlanco" },
      { narracion: true, v: [8, 5, 6], cita: true },
      {
        narracion: true,
        t: "El hombre se pone delante de ti y te hace una seña para que lo sigas. Y echa a andar hacia el campo.",
        sonido: "voz",
        mover: { hombreBlanco: { x: -5.2, z: -9, yaw: 2.3 } }
      },
      { narracion: true, v: [8, 8], cita: true },
      {
        eleccion: [
          {
            t: "Clamar al Señor en la obscuridad.",
            ef: { fe: 1 },
            sigue: [
              { narracion: true, t: "Imploras al Señor. Y he aquí, después de haber orado, ves un campo grande y espacioso." },
              { narracion: true, v: [8, 9], cita: true }
            ]
          },
          {
            t: "Seguir observando la obscuridad, en silencio.",
            ef: { obediencia: 1 },
            sigue: [
              { narracion: true, t: "Caminas un rato más, a su lado. El terreno se abre: un campo grande y espacioso.", ref: "1 Nefi 8:9" }
            ]
          },
          {
            t: "Mirar atrás, para ver si alguien te sigue.",
            ef: { amor: 1 },
            sigue: [
              { narracion: true, t: "No hay nadie detrás de ti. Solo, en la obscuridad, sigues al del manto blanco.", ref: "1 Nefi 8:8-9" }
            ]
          }
        ]
      },
      { narracion: true, t: "A lo lejos, algo brilla. No es una luz de ciudad: es un árbol.", ef: { diario: { ref: "1 Nefi 8:5-9", texto: "En la obscuridad del desierto, Nefi siguió al hombre del manto blanco sin mirar atrás, clamó al Señor y vio un campo grande y espacioso." } } }
    ]
  },
  // El borde del vapor de tinieblas: el campo grande y espacioso de la visión.
  c8_claro: {
    lineas: [
      { narracion: true, t: "Sales del vapor de tinieblas. El aire se aclara y delante hay un campo grande y espacioso." },
      { narracion: true, v: [8, 9], cita: true },
      {
        narracion: true,
        t: "El hombre del manto blanco ya no está. No lo has visto irse: sencillamente, ya no está.",
        fundido: true,
        desvanecer: ["hombreBlanco"]
      },
      { narracion: true, t: "Al fondo, un punto de luz: es un árbol.", ref: "1 Nefi 8:9-10" }
    ]
  },

  // ---------- Capítulo 1 ----------
  c1_vision: {
    lineas: [
      { narracion: true, t: "Sales de la ciudad. Tu padre está de rodillas junto a una roca, orando.", ref: "1 Nefi 1:5", gesto: { lehi: "arrodillado" } },
      { narracion: true, v: [1, 6], cita: true, mostrar: ["pilar"], sonido: "campana" },
      { narracion: true, v: [1, 8], cita: true, enfocar: "pilar" },
      { narracion: true, v: [1, 9], cita: true },
      { narracion: true, v: [1, 10], cita: true, mostrar: ["angel"], enfocar: "angel" },
      { narracion: true, v: [1, 11], cita: true },
      { narracion: true, v: [1, 13], cita: true, ocultar: ["angel", "pilar"], enfocar: "lehi" },
      { narracion: true, v: [1, 14], cita: true, ef: { fe: 1 } },
      { narracion: true, t: "Tu padre vuelve a casa, dominado por el Espíritu, y se echa en el lecho.", ref: "1 Nefi 1:7", gesto: { lehi: "quieto" }, ef: { diario: { ref: "1 Nefi 1:5-14", texto: "Lehi ora junto a una roca, ve un pilar de fuego y es arrebatado en una visión. Un mensajero le da un libro y le manda leerlo. Cuando vuelve a casa, dominado por el Espíritu, se echa en el lecho, y Nefi guarda en el corazón lo que ha visto." } } }
    ]
  },
  c1_predica: {
    lineas: [
      { narracion: true, v: [1, 18], cita: true, enfocar: "lehi", gesto: { lehi: "alabar" } },
      { q: "lehi", t: "¡Arrepentíos, pueblo de Jerusalén! El Señor me ha mostrado que esta gran ciudad será destruida si no os arrepentís.", ref: "1 Nefi 1:13" },
      { q: "vecino", t: "¿Quién es este para hablarnos así? Dice que ha visto visiones y que ha leído un libro." },
      { q: "escriba", t: "Los profetas de antaño fueron apedreados por menos. Que se calle." },
      { narracion: true, v: [1, 19], cita: true },
      { narracion: true, v: [1, 20], cita: true, sonido: "tension", crisis: { situacion: "temor", texto: "La plaza se llena de gente que grita. Lehi está solo ante el pueblo, y le tiembla la voz. Tú también tiemblas." } },
      {
        eleccion: [
          {
            t: "Callar y escuchar, con el corazón apesadumbrado.",
            ef: { fe: 1 },
            sigue: [{ narracion: true, t: "Guardas silencio, pero no niegas lo que tu padre ha visto. Los vecinos se apartan, murmurando." }]
          },
          {
            t: "Defender a tu padre: «Él dice la verdad».",
            ef: { amor: 1 },
            sigue: [
              { q: "nefi", t: "Mi padre no miente. Ha visto lo que el Señor le ha mostrado." },
              { q: "sacerdote", t: "¡Un muchacho nos da lecciones! Apartaos de aquí." }
            ]
          },
          {
            t: "Preguntar a tu padre qué significa todo aquello.",
            ef: { obediencia: 1 },
            sigue: [
              { q: "nefi", t: "Padre, ¿qué es lo que el Señor te ha mostrado?" },
              { q: "lehi", t: "Lo sabrás a su debido tiempo, hijo mío. Por ahora, escucha y guarda sus mandamientos." }
            ]
          }
        ]
      },
      { narracion: true, t: "La gente no se dispersa. Alguien coge una piedra del suelo, y luego otra." }
    ]
  },
  // El reto del capítulo 1: la multitud quiere apedrear a Lehi y Nefi lo protege.
  c1_apedrear: {
    lineas: [
      { narracion: true, t: "La multitud se cierra en torno a tu padre. Las piedras empiezan a volar." },
      { q: "lehi", t: "¡No temáis! El Señor me ha mandado deciros estas cosas.", gesto: { lehi: "alabar" } },
      { narracion: true, t: "Tu padre no se mueve de la plaza. Si lo dejan solo, lo van a alcanzar." }
    ]
  },
  c1_apedrear_exito: {
    lineas: [
      { narracion: true, t: "Te interpones una y otra vez. Las piedras no llegan a tocar a tu padre." },
      { narracion: true, t: "La multitud se detiene y se dispersa, murmurando. Tu padre mira hacia el templo.", ef: { amor: 1, diario: { ref: "1 Nefi 1:18-20", texto: "Lehi profetiza en la plaza. Los judíos se burlan de él y procuran quitarle la vida, pero Nefi se interpone entre las piedras y su padre hasta que la multitud se dispersa." } } },
      { narracion: true, t: "Las tiernas misericordias del Señor se han extendido sobre tu padre, y también sobre ti.", ref: "1 Nefi 1:20" }
    ]
  },
  c1_apedrear_fallo: {
    lineas: [
      { narracion: true, t: "Una piedra alcanza a tu padre, y luego otra. La multitud grita más fuerte." },
      { narracion: true, t: "No puedes dejar que lo apedreen. Vuelve a intentarlo." }
    ]
  },
  // El cierre del capitulo 1: al cruzar la puerta del sur vuelve la vision de
  // Lehi, y Nefi tiene que aguantar su peso.
  // Un mercader intenta apartar a Nefi en Jerusalem: la tentacion de quedarse.
  // La eleccion decide si Nefi se aparta de su proposito o lo afirma.
  c1_mercader: {
    lineas: [
      { narracion: true, t: "Un mercader te corta el paso. Detrás, un carro de sedas y vasijas de barro." },
      { q: "mercader", t: "Tú eres el hijo de Lehi, el visionario. Todo lo cuenta la ciudad: le han visto arder los ojos y hablar solo." },
      { q: "nefi", t: "Así es. Mi padre ha recibido una visión." },
      { q: "mercader", t: "Escucha, muchacho. Si tu padre tiene visiones, yo tengo comercio. Tengo un cargamento de sedas de fuera que no puedo vender solo, y necesito a alguien de confianza que me lo lleve." },
      { narracion: true, t: "Cuenta las piezas de plata con los dedos. El número es alto." },
      { q: "mercader", t: "Tres piezas de plata para ti ahora, y una parte para cada viaje. No tendrás que depender de lo que tu padre ve en sus sueños. Tu padre predica y tú proporcionas: yo sé lo que se lleva bien." },
      {
        eleccion: [
          {
            t: "Aceptar: la plata te resolvería la vida.",
            ef: { amor: 1 },
            sigue: [
              { narracion: true, t: "Extiendes la mano. Pone tres piezas de plata en tu palma, calientes del fuego." },
              { q: "mercader", t: "Bien hecho. Mañana al amanecer, aquí. Y no hables de esto con nadie." },
              { narracion: true, t: "Guardas la plata. Pero al mirar al sur, algo dentro de ti se resiste." },
              { q: "nefi", t: "Yo no soy de los que se quedan, señor. Mi padre tiene un mandamiento y yo voy con él." },
              { q: "mercader", t: "Así se pierde una buena oportunidad, muchacho. Pero las puertas de mi casa siguen abiertas para ti." },
              { narracion: true, t: "Le devuelves las piezas. Él se encoge de hombros y vuelve a su carro.", ef: { diario: { ref: "1 Nefi 1:15-16", texto: "Un mercader de Jerusalem ofreció a Nefi tres piezas de plata para llevarle un cargamento de sedas. Nefi lo rechazó: su padre iba a salir de la ciudad y algo en su voz no era de este mundo." } } }
            ]
          },
          {
            t: "Rechazar: tu padre te ha llamado para algo más grande.",
            ef: { fe: 1, obediencia: 1 },
            sigue: [
              { q: "nefi", t: "Mi padre no me ha llamado para cargar sedas. El Señor le ha mostrado algo, y yo voy donde él vaya, aunque no me diga todavía qué es." },
              { q: "mercader", t: "Un muchacho con fe. Con fe se pasa hambre. Aquí hay plata de verdad, no promesas." },
              { q: "nefi", t: "La plata se gasta. La fe no." },
              { narracion: true, t: "El mercader te mira largo, asiente y vuelve a su carro sin una palabra.", ef: { diario: { ref: "1 Nefi 1:15-16", texto: "Un mercader de Jerusalem ofrecio a Nefi tres piezas de plata y una parte de las ventas para que le llevara un cargamento de sedas. Nefi lo rechazo: la plata se gasta, la fe no." } } }
            ]
          },
          {
            t: "Preguntar qué sabe de las visiones de tu padre.",
            ef: { fe: 1 },
            sigue: [
              { q: "nefi", t: "¿Qué has oído de las visiones de mi padre?" },
              { q: "mercader", t: "Que ha visto un libro, y que dentro de su cabeza hay una voz que le manda cosas. Yo de visiones no sé nada, pero sé esto: en esta ciudad todos quieren algo. Tu padre quiere advertir a la gente; yo quiero vender; y tú eres joven." },
              { q: "nefi", t: "Entonces sabrás lo que pienso: no voy a ser de los que quieren." },
              { narracion: true, t: "El mercader se encoge de hombros. La ciudad te quiere, pero tú ya has elegido.", ef: { diario: { ref: "1 Nefi 1:15-16", texto: "Un mercader de Jerusalem quiso apartar a Nefi de su padre ofreciendole plata. Nefi le dijo que el Señor lo habia llamado para algo mayor." } } }
            ]
          }
        ]
      },
      { narracion: true, t: "Al sur, la puerta y el desierto. Al norte, las sedas. Tú eliges el sur." }
    ]
  },
  c1_sueno: {
    lineas: [
      { narracion: true, v: [2, 1], cita: true, enfocar: "lehi" },
      { q: "lehi", t: "Nefi, el Señor me ha hablado en un sueño. Me manda partir al desierto con mi familia." },
      { narracion: true, v: [2, 4], cita: true },
      { q: "nefi", t: "¿Y mi madre, y mis hermanos?" },
      { q: "lehi", t: "Todos vendrán. Ve y diles lo que el Señor ha mandado." },
      {
        eleccion: [
          {
            t: "«Sí, padre. Hablaré con ellos.»",
            ef: { obediencia: 1 },
            sigue: [{ narracion: true, t: "Tu padre asiente y te pone la mano en el hombro." }]
          },
          {
            t: "«¿Qué será de nosotros en el desierto?»",
            ef: { fe: 1 },
            sigue: [
              { q: "lehi", t: "El Señor nos llevará. Él no manda nada sin preparar una vía para cumplirlo." },
              { narracion: true, t: "Tu padre asiente y te pone la mano en el hombro." }
            ]
          }
        ]
      },
      { narracion: true, t: "El sol empieza a caer. Es hora de volver a casa.", ef: { diario: { ref: "1 Nefi 2:1-4", texto: "El Señor habla a Lehi en un sueño y le manda salir al desierto con su familia." } } }
    ]
  },
  c1_saria: {
    lineas: [
      { narracion: true, t: "Tu madre, Saríah, escucha en silencio junto a la puerta de la casa.", enfocar: "saria" },
      { q: "saria", t: "¿Al desierto? Nefi, esta es la tierra de nuestra herencia. Aquí tenemos casa, parientes y sustento." },
      { q: "nefi", t: "Madre, el Señor ha mandado a mi padre. Si nos quedamos, la ciudad será destruida." },
      {
        eleccion: [
          {
            t: "«El Señor cuidará de nosotros.»",
            ef: { fe: 1, amor: 1 },
            sigue: [{ q: "saria", t: "Eso mismo dice tu padre. Está bien, hijo. Prepararé las provisiones." }]
          },
          {
            t: "«Confía en mi padre, madre.»",
            ef: { amor: 1 },
            sigue: [{ q: "saria", t: "Tu padre es un hombre bueno. Prepararé las provisiones." }]
          },
          {
            t: "Guardar silencio y abrazarla.",
            ef: { amor: 2 },
            sigue: [{ narracion: true, t: "Tu madre suspira y te abraza. Luego empieza a reunir lo del camino." }]
          }
        ]
      },
      { narracion: true, t: "Saríah entra en la casa y vuelve con las tiendas y las provisiones.", ef: { diario: { ref: "1 Nefi 2:5", texto: "La familia de Lehi: Saríah, Lamán, Lemuel, Sam y Nefi." } } }
    ]
  },
  c1_laman: {
    lineas: [
      { q: "laman", t: "Yo soy el mayor y no voy a dejar mi casa por un sueño. Que nuestro padre se vaya solo." },
      { q: "nefi", t: "Hermano, si nos quedamos, la ciudad será destruida. El Señor ha hablado a nuestro padre." },
      {
        eleccion: [
          {
            t: "«Ven con nosotros. Somos una familia.»",
            ef: { amor: 1 },
            sigue: [{ q: "laman", t: "Hablas como un niño. Pero si mi madre va, yo también iré." }]
          },
          {
            t: "«El Señor lo ha mandado. No hay otra salida.»",
            ef: { obediencia: 1 },
            sigue: [{ q: "laman", t: "Siempre con tus palabras de fe. Iré, pero no esperes que me calle." }]
          }
        ]
      },
      { narracion: true, t: "Lamán se cruza de brazos y mira hacia otro lado." }
    ]
  },
  c1_lemuel: {
    lineas: [
      { q: "lemuel", t: "No creo que Jerusalén pueda ser destruida, como dicen los profetas. Aquí hemos vivido siempre." },
      { q: "nefi", t: "Lemuel, los profetas han hablado. Y nuestro padre ha visto con sus propios ojos lo que viene." },
      {
        eleccion: [
          {
            t: "«Pregunta a nuestro padre y escucha.»",
            ef: { obediencia: 1 },
            sigue: [{ q: "lemuel", t: "Está bien. Iré, pero no me pidas que entienda." }]
          },
          {
            t: "«Quédate si quieres. Yo iré con mi padre.»",
            ef: { fe: 1 },
            sigue: [{ q: "lemuel", t: "No me dejaréis aquí. Iré con vosotros." }]
          }
        ]
      },
      { narracion: true, t: "Lemuel se encoge de hombros y va a buscar su manto." }
    ]
  },
  c1_sam: {
    lineas: [
      { q: "sam", t: "Nefi, yo iré contigo. Dime lo que el Señor te ha mostrado." },
      { q: "nefi", t: "Sam, el Señor ha enternecido mi corazón y creo todas las palabras que mi padre ha hablado." },
      {
        eleccion: [
          {
            t: "Contarle lo que has visto junto a la roca.",
            ef: { fe: 1, amor: 1 },
            sigue: [{ q: "sam", t: "Entonces yo también creo. No te dejaré solo, hermano." }]
          },
          {
            t: "Pedirle que ayude a preparar la salida.",
            ef: { amor: 1 },
            sigue: [{ q: "sam", t: "Cuenta conmigo. Yo llevaré las tiendas." }]
          }
        ]
      },
      { narracion: true, t: "Sam sonríe y va a cargar las tiendas.", ef: { diario: { ref: "1 Nefi 2:5", texto: "Sam cree las palabras de Nefi y decide ir con la familia." } } }
    ]
  },
  c1_salida: {
    lineas: [
      { narracion: true, v: [2, 4], cita: true },
      { narracion: true, v: [2, 5], cita: true },
      { narracion: true, t: "Cruzáis la puerta del sur. Delante, el desierto y el mar Rojo." },
      { narracion: true, t: "Y en cuanto cruzáis, el mundo se dobla: la visión vuelve." },
      { narracion: true, v: [1, 8], cita: true, mostrar: ["pilar"], sonido: "campana", enfocar: "pilar" },
      { narracion: true, t: "El pilar, el trono, el que descendía del cielo. Ahora lo ves tú, y pesa como una montaña." },
      { narracion: true, v: [1, 13], cita: true },
      { narracion: true, t: "¡Ay de ti, Jerusalén! Ahora lo oyes dentro. Tu padre camina sin mirar atrás." },
      { narracion: true, t: "Aguanta. La visión pasa; la ciudad, no." },
      { narracion: true, v: [1, 14], cita: true, ocultar: ["pilar"], enfocar: "lehi" },
      { narracion: true, t: "Tu padre asiente, como quien ya lo sabía. Ahora sois cinco los que vais detrás de él.", ef: { diario: { ref: "1 Nefi 2:4-5", texto: "Lehi y su familia salen de Jerusalén hacia el desierto, junto al mar Rojo. Al cruzar la puerta del sur, la visión de Lehi volvió sobre Nefi: el pilar de fuego, el trono y el «¡ay de ti, Jerusalén!». Nefi la soportó y siguió a su padre." } } }
    ]
  },

  // ---------- Capítulo 2 ----------
  c2_dia2: {
    lineas: [
      { narracion: true, t: "Camináis hacia el sur, por los contornos del mar Rojo. El sol sube sobre las aguas." },
      { narracion: true, v: [2, 5], cita: true },
      { q: "laman", t: "¿Hasta cuándo andaremos por este desierto? Nuestro padre nos ha sacado de la tierra de nuestra herencia por las locas imaginaciones de su corazón.", ref: "1 Nefi 2:11" },
      { q: "lemuel", t: "Yo no creo que aquella gran ciudad de Jerusalén pueda ser destruida, como dicen los profetas.", ref: "1 Nefi 2:13" },
      {
        eleccion: [
          {
            t: "«El Señor ha mandado a mi padre. Sigamos.»",
            ef: { obediencia: 1 },
            sigue: [{ q: "laman", t: "Siempre hablas como si supieras más que nosotros, que somos tus hermanos mayores." }]
          },
          {
            t: "Guardar silencio y orar por ellos.",
            ef: { fe: 1, amor: 1 },
            sigue: [{ narracion: true, t: "Clamas al Señor en tu corazón por tus hermanos, como lo harás muchas veces en el desierto.", ref: "1 Nefi 2:18" }]
          },
          {
            t: "Responderles con dureza.",
            ef: { amor: -1 },
            sigue: [{ q: "sam", t: "Hermano, no les hagas caso. Yo voy contigo." }]
          }
        ]
      },
      { narracion: true, t: "La familia sigue caminando. El mar queda a la derecha.", ef: { diario: { ref: "1 Nefi 2:5, 11-13", texto: "La familia viaja junto al mar Rojo. Lamán y Lemuel murmuran contra su padre." } } }
    ]
  },
  c2_dia3: {
    lineas: [
      { narracion: true, t: "Segundo día de viaje. El desierto se extiende hasta donde alcanza la vista." },
      { q: "saria", t: "Hijos, comed algo. El camino es largo." },
      { q: "sam", t: "Nefi, mira el mar. Nunca había visto aguas tan grandes." },
      { narracion: true, t: "Al caer la tarde, tu padre se detiene y levanta la mano. Se ve un valle con un río." },
      { narracion: true, t: "Camináis hasta que oscurece.", ef: { diario: { ref: "1 Nefi 2:6", texto: "Tres días de viaje por el desierto." } } }
    ]
  },
  c2_llegada: {
    lineas: [
      { narracion: true, v: [2, 6], cita: true },
      { q: "lehi", t: "Acamparemos aquí. Este valle está a la orilla de un río de agua." },
      { narracion: true, t: "Levantáis las tiendas. El Señor os ha guiado hasta este lugar.", ef: { diario: { ref: "1 Nefi 2:6", texto: "Lehi asienta su tienda en un valle junto a un río, después de tres días de viaje." } } }
    ]
  },
  c2_altar: {
    lineas: [
      { narracion: true, v: [2, 7], cita: true, enfocar: "lehi", gesto: { lehi: "alabar" } },
      { q: "lehi", t: "Dad gracias al Señor nuestro Dios. Él nos ha traído hasta aquí." },
      { narracion: true, t: "Toda la familia se reúne junto al altar.", ef: { fe: 1, diario: { ref: "1 Nefi 2:7", texto: "Lehi erige un altar de piedras y presenta una ofrenda al Señor." } } }
    ]
  },
  c2_rio: {
    lineas: [
      { narracion: true, v: [2, 8], cita: true, enfocar: "lehi" },
      { narracion: true, v: [2, 9], cita: true, gesto: { lehi: "senalar" } },
      { q: "laman", t: "¿Por qué me dices eso a mí?" },
      { narracion: true, v: [2, 10], cita: true },
      { narracion: true, t: "Lamán y Lemuel callan, con el rostro duro. Murmuran contra su padre.", ref: "1 Nefi 2:11-12", ef: { diario: { ref: "1 Nefi 2:8-12", texto: "Lehi nombra al río Lamán y exhorta a Lamán y a Lemuel a ser como el río y como el valle." } } }
    ]
  },
  c2_poder: {
    lineas: [
      { narracion: true, v: [2, 14], cita: true, enfocar: "lehi", gesto: { lehi: "alabar", laman: "temblar", lemuel: "temblar", sam: "temblar" }, sonido: "campana" },
      { narracion: true, t: "Nadie osa hablar contra él. Luego, cada uno vuelve a lo suyo.", gesto: { lehi: "quieto", laman: "quieto", lemuel: "quieto", sam: "quieto" }, ef: { fe: 1, diario: { ref: "1 Nefi 2:14", texto: "Lehi habla con poder en el valle de Lemuel; sus hijos tiemblan delante de él y no osan hablar contra él." } } }
    ]
  },
  c2_sam: {
    lineas: [
      { narracion: true, v: [2, 15], cita: true },
      { narracion: true, v: [2, 16], cita: true },
      { q: "nefi", t: "Sam, el Señor me ha visitado y ha enternecido mi corazón. Creo todas las palabras que mi padre ha hablado." },
      {
        eleccion: [
          {
            t: "Declararle las cosas que el Señor te ha manifestado.",
            ef: { fe: 1, amor: 1 },
            sigue: [{ narracion: true, v: [2, 17], cita: true }]
          },
          {
            t: "Preguntarle si cree las palabras de tu padre.",
            ef: { amor: 1 },
            sigue: [
              { q: "sam", t: "Sí, Nefi. Te creo. Yo también quiero seguir al Señor." },
              { narracion: true, v: [2, 17], cita: true }
            ]
          }
        ]
      },
      { narracion: true, v: [2, 18], cita: true },
      { narracion: true, t: "Sam se queda pensativo, mirando el río.", ef: { diario: { ref: "1 Nefi 2:16-18", texto: "Nefi clama al Señor y cree las palabras de su padre. Habla a Sam, que cree. Lamán y Lemuel no quieren escuchar." } } }
    ]
  },
  c2_senor: {
    lineas: [
      { narracion: true, t: "Te arrodillas junto al altar y clamas al Señor con humildad de corazón.", gesto: { nefi: "arrodillado" } },
      { narracion: true, v: [2, 19], cita: true, sonido: "campana" },
      { narracion: true, v: [2, 20], cita: true },
      { narracion: true, v: [2, 22], cita: true },
      { narracion: true, t: "Te levantas con el corazón lleno. El Señor te ha hablado.", gesto: { nefi: "quieto" }, ef: { fe: 2, diario: { ref: "1 Nefi 2:19-22", texto: "El Señor habla a Nefi: bendito es por su fe; será puesto por gobernante y maestro sobre sus hermanos." } } }
    ]
  },
  c2_sueno: {
    lineas: [
      { narracion: true, v: [3, 1], cita: true, enfocar: "lehi" },
      { narracion: true, v: [3, 2], cita: true },
      { q: "lehi", t: "Labán tiene los anales de los judíos, así como una genealogía de mis antepasados, y están grabados sobre planchas de bronce.", ref: "1 Nefi 3:3" },
      { narracion: true, v: [3, 4], cita: true },
      { narracion: true, v: [3, 5], cita: true },
      {
        eleccion: [
          {
            t: "«Iré y haré lo que el Señor ha mandado.»",
            ef: { obediencia: 2, fe: 1 },
            sigue: [
              { narracion: true, v: [3, 7], cita: true },
              { narracion: true, v: [3, 8], cita: true }
            ]
          },
          {
            t: "Preguntar por qué el Señor lo manda.",
            ef: { obediencia: 1 },
            sigue: [
              { q: "lehi", t: "Para que preservemos para nuestros hijos el idioma de nuestros padres y las palabras de todos los santos profetas.", ref: "1 Nefi 3:19-20" },
              { narracion: true, v: [3, 7], cita: true },
              { narracion: true, v: [3, 8], cita: true }
            ]
          }
        ]
      },
      { narracion: true, t: "Al día siguiente, tú y tus hermanos emprendéis la marcha hacia Jerusalén.", ef: { diario: { ref: "1 Nefi 3:1-8", texto: "El Señor manda ir a la casa de Labán por los anales. Nefi responde: iré y haré lo que el Señor ha mandado." } } }
    ]
  },

  // ---------- Capítulo 3 ----------
  c3_deliberar: {
    lineas: [
      { narracion: true, v: [3, 9], cita: true },
      { narracion: true, v: [3, 10], cita: true },
      { q: "laman", t: "Es cosa difícil lo que nuestro padre nos pide. Labán es un hombre poderoso." },
      { q: "nefi", t: "No es mi padre quien lo requiere, sino el Señor. Y él nunca da mandamientos sin preparar una vía para cumplirlos.", ref: "1 Nefi 3:5, 7" },
      { narracion: true, t: "Tus hermanos callan. Hay que decidir quién irá a la casa de Labán.", ef: { diario: { ref: "1 Nefi 3:9-10", texto: "Nefi y sus hermanos suben a Jerusalén y deliberan entre ellos." } } }
    ]
  },
  c3_suertes: {
    lineas: [
      { narracion: true, v: [3, 11], cita: true },
      { q: "laman", t: "Iré yo. Pero si Labán no me da los anales, no me pidáis que vuelva a entrar." },
      { narracion: true, t: "Lamán se encamina hacia la casa de Labán. Síguelo, pero mantente a distancia." },
      { narracion: true, t: "La casa de Labán está al noreste de la plaza.", ef: { diario: { ref: "1 Nefi 3:11", texto: "Echan suertes y la suerte cae sobre Lamán, que va a la casa de Labán." } } }
    ]
  },
  c3_amenaza: {
    lineas: [
      { narracion: true, t: "Lamán entra en la casa de Labán a por los anales de las planchas de bronce.", ref: "1 Nefi 3:12", enfocar: "laban" },
      { narracion: true, v: [3, 13], cita: true, gesto: { laban: "reprender" }, sonido: "tension", crisis: { situacion: "miedo", texto: "Labán amenaza con matarte. Estás dentro de su casa, sin salida, y a tu lado Lamán tiembla." } },
      { q: "laban", t: "¡Fuera de mi presencia! No tendrás los anales. Eres un ladrón, y te voy a matar." },
      { narracion: true, v: [3, 14], cita: true, gesto: { laban: "quieto" } },
      { q: "laman", t: "¡Quiere matarme! No volveré a entrar ahí. Volvamos con nuestro padre al desierto." },
      { narracion: true, t: "Lamán vuelve junto a vosotros, temblando.", ef: { diario: { ref: "1 Nefi 3:11-14", texto: "Labán se llena de ira, echa a Lamán de su presencia y lo amenaza de muerte." } } }
    ]
  },
  c3_persuadir: {
    lineas: [
      { q: "laman", t: "Volvamos al desierto. Labán no nos dará los anales y quiere matarnos." },
      { narracion: true, v: [3, 15], cita: true },
      {
        eleccion: [
          {
            t: "«Seamos fieles en guardar los mandamientos del Señor.»",
            ef: { obediencia: 1 },
            sigue: [{ narracion: true, v: [3, 16], cita: true }]
          },
          {
            t: "Recordarles que Jerusalén será destruida.",
            ef: { fe: 1 },
            sigue: [
              { narracion: true, v: [3, 17], cita: true },
              { narracion: true, v: [3, 18], cita: true }
            ]
          },
          {
            t: "Hablarles del idioma de los padres y de los profetas.",
            ef: { amor: 1, obediencia: 1 },
            sigue: [
              { narracion: true, v: [3, 19], cita: true },
              { narracion: true, v: [3, 20], cita: true }
            ]
          }
        ]
      },
      { narracion: true, v: [3, 21], cita: true },
      { narracion: true, v: [3, 22], cita: true, ef: { objeto: "bienes" } },
      { narracion: true, t: "Volvéis a la casa de Labán con el oro, la plata y los objetos preciosos.", ef: { diario: { ref: "1 Nefi 3:15-22", texto: "Nefi persuade a sus hermanos. Recogen su oro, plata y objetos preciosos para ofrecerlos por los anales." } } }
    ]
  },
  c3_codicia: {
    lineas: [
      { narracion: true, v: [3, 23], cita: true, enfocar: "laban" },
      { narracion: true, v: [3, 24], cita: true },
      { q: "laban", t: "¿Oro y plata por unos anales? Traedlos acá.", gesto: { laban: "senalar" } },
      { narracion: true, v: [3, 25], cita: true, sonido: "tension", gesto: { laban: "reprender" } },
      { narracion: true, v: [3, 26], cita: true, ef: { quitarObjeto: "bienes" } },
      { narracion: true, t: "Los siervos de Labán vienen por vosotros. ¡Corred!", ef: { diario: { ref: "1 Nefi 3:23-26", texto: "Labán codicia sus bienes, los echa fuera y ordena a sus siervos que los maten. Huyen y abandonan los bienes." } } }
    ]
  },
  // El reto de la huida: los siervos de Labán persiguen a la familia.
  c3_huir: {
    lineas: [
      { narracion: true, t: "Las piedras y los palos vuelan a vuestro alrededor. No te detengas." }
    ]
  },
  c3_huir_exito: {
    lineas: [
      { narracion: true, t: "Los siervos se quedan atrás un momento. ¡Corre a la oquedad de la roca!" }
    ]
  },
  c3_huir_fallo: {
    lineas: [
      { narracion: true, t: "Los siervos de Labán os han alcanzado. Vuelve a intentarlo." }
    ]
  },
  c3_oquedad: {
    lineas: [
      { narracion: true, v: [3, 27], cita: true },
      { q: "laman", t: "Todo es culpa tuya, Nefi, y de nuestro padre. Por vosotros hemos perdido nuestros bienes y ahora nos persiguen.", gesto: { laman: "golpear" } },
      { narracion: true, v: [3, 28], cita: true },
      { narracion: true, t: "Tus hermanos mayores os golpean con una vara a ti y a Sam.", ef: { diario: { ref: "1 Nefi 3:27-28", texto: "Se esconden en la oquedad de una roca. Lamán y Lemuel, irritados, golpean a sus hermanos menores con una vara." } } }
    ]
  },
  c3_angel: {
    lineas: [
      { narracion: true, t: "Mientras os golpean con la vara, una luz llena la oquedad.", mostrar: ["angel"], sonido: "campana" },
      { narracion: true, v: [3, 29], cita: true, enfocar: "angel", gesto: { laman: "temblar", lemuel: "temblar" } },
      { narracion: true, v: [3, 30], cita: true, ocultar: ["angel"] },
      {
        eleccion: [
          {
            t: "«El Señor nos ha mandado. Subamos de nuevo a Jerusalén.»",
            ef: { fe: 1, obediencia: 1 },
            sigue: [{ q: "nefi", t: "El Señor es más poderoso que toda la tierra. Subamos y él nos librará." }]
          },
          {
            t: "Guardar silencio y dar gracias al Señor.",
            ef: { fe: 2 },
            sigue: [{ narracion: true, t: "Agradeces en tu corazón. La paz del Señor se queda contigo." }]
          }
        ]
      },
      { narracion: true, v: [3, 31], cita: true, gesto: { laman: "quieto", lemuel: "quieto" }, ef: { diario: { ref: "1 Nefi 3:29-31", texto: "Un ángel del Señor aparece y reprende a Lamán y a Lemuel: el Señor entregará a Labán en sus manos." } } }
    ]
  },
  c3_subamos: {
    lineas: [
      { narracion: true, v: [4, 1], cita: true, enfocar: "sam" },
      { narracion: true, v: [4, 2], cita: true },
      { narracion: true, v: [4, 3], cita: true },
      { narracion: true, v: [4, 4], cita: true },
      { narracion: true, t: "Tus hermanos murmuran todavía, pero te siguen.", ef: { diario: { ref: "1 Nefi 4:1-4", texto: "Nefi exhorta a sus hermanos a subir de nuevo a Jerusalén. Murmuran, pero lo siguen." } } }
    ]
  },

  // ---------- Capítulo 4 ----------
  c4_laban: {
    lineas: [
      { narracion: true, v: [4, 5], cita: true },
      { narracion: true, v: [4, 6], cita: true },
      { narracion: true, v: [4, 7], cita: true },
      { narracion: true, v: [4, 8], cita: true, enfocar: "laban" },
      { narracion: true, v: [4, 9], cita: true },
      { narracion: true, t: "El corazón te late con fuerza. El Espíritu está contigo.", ef: { diario: { ref: "1 Nefi 4:5-9", texto: "De noche, Nefi entra en la ciudad guiado por el Espíritu y encuentra a Labán ebrio, caído en el suelo." } } }
    ]
  },
  c4_espiritu: {
    lineas: [
      { narracion: true, v: [4, 10], cita: true, sonido: "tension", crisis: { situacion: "duda", texto: "La voz del Espíritu te aprieta el pecho: «mátalo». Pero tu propia voz dice que nunca has derramado sangre." } },
      {
        eleccion: [
          {
            t: "«Yo nunca he derramado sangre humana.»",
            ef: { fe: 1 },
            sigue: [
              { narracion: true, v: [4, 11], cita: true },
              { narracion: true, v: [4, 12], cita: true }
            ]
          },
          {
            t: "«El Señor lo ha puesto en mis manos.»",
            ef: { obediencia: 1 },
            sigue: [{ narracion: true, v: [4, 12], cita: true }]
          }
        ]
      },
      { narracion: true, v: [4, 13], cita: true },
      { narracion: true, v: [4, 14], cita: true },
      { narracion: true, v: [4, 15], cita: true },
      { narracion: true, v: [4, 16], cita: true },
      { narracion: true, v: [4, 17], cita: true },
      { narracion: true, t: "Obedeces la voz del Espíritu.", fundido: true },
      { narracion: true, v: [4, 18], cita: true, ocultar: ["laban"] },
      { narracion: true, v: [4, 19], cita: true, ef: { objeto: "espada", aspecto: { tunica: 0x4a2a5a, manto: 0x8a2f3a } } },
      { narracion: true, t: "Te ciñes la espada de Labán y vistes sus ropas.", ef: { objeto: "ropas" } },
      { narracion: true, t: "Caminas hacia el tesoro de Labán.", ef: { diario: { ref: "1 Nefi 4:10-19", texto: "El Espíritu constriñe a Nefi a matar a Labán. Nefi obedece y toma sus ropas y su espada." } } }
    ]
  },
  c4_zoram1: {
    lineas: [
      { narracion: true, v: [4, 20], cita: true, enfocar: "zoram" },
      { narracion: true, v: [4, 21], cita: true },
      { q: "nefi", v: [4, 24], cita: true },
      { narracion: true, v: [4, 25], cita: true },
      { narracion: true, v: [4, 26], cita: true },
      { narracion: true, t: "Zoram cree que eres Labán. Toma las planchas de bronce y te sigue.", ef: { objeto: "planchas", diario: { ref: "1 Nefi 4:20-27", texto: "Nefi, vestido con las ropas de Labán, ordena a Zoram llevar las planchas de bronce fuera de las murallas." } } }
    ]
  },
  c4_hermanos: {
    lineas: [
      { narracion: true, v: [4, 28], cita: true },
      { narracion: true, v: [4, 29], cita: true },
      { q: "nefi", t: "¡Soy yo, Nefi! No temáis." },
      { narracion: true, t: "Tus hermanos se acercan, todavía con cautela.", ef: { diario: { ref: "1 Nefi 4:28-29", texto: "Los hermanos de Nefi huyen al verlo con las ropas de Labán. Él los llama y cesan de huir." } } }
    ]
  },
  c4_zoram2: {
    lineas: [
      { narracion: true, v: [4, 30], cita: true, enfocar: "zoram" },
      { narracion: true, v: [4, 31], cita: true },
      { narracion: true, v: [4, 32], cita: true, crisis: { situacion: "confianza", texto: "Zoram no te cree. Cree que eres Labán, y si lo convences te matará. Tienes que decirlo con la voz temblando." } },
      {
        eleccion: [
          {
            t: "«El Señor nos ha mandado hacer esto.»",
            ef: { obediencia: 1, fe: 1 },
            sigue: [{ narracion: true, v: [4, 34], cita: true }]
          },
          {
            t: "«Si desciendes al desierto, habrá lugar para ti entre nosotros.»",
            ef: { amor: 2 },
            sigue: [
              { narracion: true, v: [4, 33], cita: true },
              { narracion: true, v: [4, 34], cita: true }
            ]
          }
        ]
      },
      { narracion: true, v: [4, 35], cita: true },
      { narracion: true, v: [4, 36], cita: true },
      { narracion: true, v: [4, 37], cita: true },
      { narracion: true, v: [4, 38], cita: true },
      { narracion: true, t: "Partís hacia el desierto con las planchas de bronce y con Zoram.", ef: { diario: { ref: "1 Nefi 4:30-38", texto: "Zoram cobra ánimo con las palabras de Nefi y jura irse con ellos al desierto. Parten con las planchas de bronce." } } }
    ]
  },

  // ---------- Capítulo 5 ----------
  c5_llegada: {
    lineas: [
      { narracion: true, v: [5, 1], cita: true, enfocar: "lehi", gesto: { lehi: "alabar" } },
      { q: "lehi", t: "¡Mis hijos! ¡Habéis vuelto con los anales!" },
      { narracion: true, t: "Tu madre se adelanta y os abraza uno por uno.", ef: { diario: { ref: "1 Nefi 5:1", texto: "Nefi y sus hermanos vuelven con su padre. Lehi se llena de gozo y Saríah se regocija en extremo." } } }
    ]
  },
  c5_saria: {
    lineas: [
      { narracion: true, v: [5, 2], cita: true, enfocar: "saria" },
      { narracion: true, v: [5, 3], cita: true },
      {
        eleccion: [
          {
            t: "«El Señor ha protegido a tus hijos, madre.»",
            ef: { fe: 1 },
            sigue: [{ narracion: true, v: [5, 8], cita: true }]
          },
          {
            t: "Abrazarla y pedirle que no tenga miedo.",
            ef: { amor: 2 },
            sigue: [
              { narracion: true, t: "Tu madre llora y te abraza. Luego habla, con voz firme." },
              { narracion: true, v: [5, 8], cita: true }
            ]
          },
          {
            t: "Contarle cómo el Señor os libró de Labán.",
            ef: { fe: 1, obediencia: 1 },
            sigue: [{ narracion: true, v: [5, 8], cita: true }]
          }
        ]
      },
      { narracion: true, t: "Saríah sonríe entre lágrimas.", ef: { amor: 1, diario: { ref: "1 Nefi 5:2-8", texto: "Saríah, que se había quejado de Lehi, ahora sabe con certeza que el Señor ha protegido a sus hijos." } } }
    ]
  },
  c5_consuelo: {
    lineas: [
      { narracion: true, v: [5, 4], cita: true, enfocar: "lehi" },
      { narracion: true, v: [5, 5], cita: true },
      { narracion: true, v: [5, 6], cita: true },
      { narracion: true, v: [5, 7], cita: true },
      { narracion: true, v: [5, 9], cita: true, gesto: { lehi: "alabar" } },
      { narracion: true, t: "Toda la familia se regocija y ofrece sacrificios al Señor.", gesto: { lehi: "quieto" }, ef: { fe: 1, diario: { ref: "1 Nefi 5:4-9", texto: "Lehi consuela a Saríah. La familia se regocija y ofrece sacrificios y holocaustos al Señor." } } }
    ]
  },
  c5_planchas: {
    lineas: [
      { narracion: true, v: [5, 10], cita: true, enfocar: "lehi" },
      { narracion: true, v: [5, 11], cita: true },
      { narracion: true, v: [5, 12], cita: true },
      { narracion: true, v: [5, 13], cita: true },
      { narracion: true, v: [5, 14], cita: true },
      { narracion: true, v: [5, 16], cita: true },
      { narracion: true, v: [5, 17], cita: true, gesto: { lehi: "alabar" } },
      { narracion: true, v: [5, 18], cita: true },
      { narracion: true, v: [5, 19], cita: true },
      { narracion: true, t: "El Señor os ha dado los anales. Son de gran valor para vosotros.", gesto: { lehi: "quieto" }, ef: { fe: 2, diario: { ref: "1 Nefi 5:10-19", texto: "Lehi examina las planchas de bronce: contienen los cinco libros de Moisés, las profecías de los profetas y la genealogía de sus padres, que desciende de José." } } }
    ]
  },
  c5_cierre: {
    lineas: [
      { narracion: true, v: [5, 20], cita: true, enfocar: "lehi" },
      { narracion: true, v: [5, 21], cita: true },
      { narracion: true, v: [5, 22], cita: true },
      { narracion: true, t: "Guardas las planchas con las tiendas. El viaje continúa hacia la tierra de promisión.", ef: { diario: { ref: "1 Nefi 5:20-22", texto: "Nefi y Lehi han guardado los mandamientos del Señor y han obtenido los anales, que son de gran valor para sus hijos." } } }
    ]
  },

  // La labor del capitulo 5: sembrar el huerto del valle.
  c5_sembrar: {
    lineas: [
      { narracion: true, t: "Tu padre ha repartido las semillas por los montoncitos. Hay que sembrarlas una a una.", ref: "1 Nefi 5:11" }
    ]
  },
  c5_sembrar_exito: {
    lineas: [
      { narracion: true, t: "El huerto queda sembrado. En su tiempo será un huerto de verdad.", ef: { fe: 1 } }
    ]
  },
  c5_sembrar_fallo: {
    lineas: [
      { narracion: true, t: "La semilla se ha caído fuera del surco. Cógela y vuelve a sembrarla." }
    ]
  },

  // ---------- Capítulo 6 ----------
  c6_proposito: {
    lineas: [
      { narracion: true, t: "Tu padre se sienta junto a las planchas de bronce, con el día de su escritura casi terminado.", ref: "1 Nefi 6:1" },
      { q: "lehi", t: "Nefi, hijo mío, hay cosas que no he narrated en estas planchas. Y quiero que sepas por qué.", ref: "1 Nefi 6:3-4" },
      { narracion: true, v: [6, 4], cita: true },
      { narracion: true, v: [6, 5], cita: true },
      { narracion: true, v: [6, 6], cita: true },
      {
        eleccion: [
          {
            t: "«Escribiré para el Señor, no para mí.»",
            ef: { fe: 1, obediencia: 1 },
            sigue: [
              { q: "lehi", t: "Así es, hijo. La gloria pertenece al Señor, no a quien escribe." },
              { narracion: true, t: "Tu padre vuelve a sus planchas con una paz nueva en el rostro." }
            ]
          },
          {
            t: "«¿Y la genealogía? ¿No la escribirás?»",
            ef: { fe: 1 },
            sigue: [
              { q: "lehi", t: "Está en los anales que llevo conmigo. Básteme decir que somos descendientes de José." },
              { narracion: true, v: [6, 2], cita: true }
            ]
          }
        ]
      },
      { narracion: true, t: "Los anales quedan sellados. Tu padre los mira como quien mira un encargo sacred.", ef: { diario: { ref: "1 Nefi 6:1-6", texto: "Lehi explica que escribe los anales para llevar a los hombres al Dios de Abraham, de Isaac y de Jacob, no para su propia gloria." } } }
    ]
  },
  c6_mandato: {
    lineas: [
      { q: "lehi", t: "Siéntate, Nefi. Quiero hablarte de lo que el Señor me ha dicho sobre nuestra familia.", ref: "1 Nefi 7:1" },
      { narracion: true, v: [7, 1], cita: true },
      { narracion: true, t: "Tu padre mira hacia el campamento donde duermen tus hermanos.", ref: "1 Nefi 7:1" },
      {
        eleccion: [
          {
            t: "«Escucho, padre.»",
            ef: { obediencia: 2 },
            sigue: [
              { narracion: true, v: [7, 2], cita: true },
              { q: "lehi", t: "El Señor manda que tú y tus hermanos volváis a Jerusalén, y que llevéis allí a Ismael y a su familia para bajar al desierto con nosotros." }
            ]
          },
          {
            t: "«¿Y las esposas? Mi padre acaba de decirlo.»",
            ef: { fe: 1 },
            sigue: [
              { q: "lehi", t: "Sí. El Señor quiere que sus hijos tomén mujeres por esposas, para levantar posteridad para Él en la tierra de promisión." },
              { narracion: true, v: [7, 1], cita: true }
            ]
          }
        ]
      },
      { narracion: true, t: "El viaje será largo. Tu padre te entrega el mandato con peso de hierro y de luz.", ef: { diario: { ref: "1 Nefi 7:1-2", texto: "El Señor manda a Nefi y a sus hermanos volver a Jerusalén y llevar a Ismael y su familia al desierto." } } }
    ]
  },
  c6_silencio: {
    lineas: [
      { q: "lehi", t: "Nefi, mi hijo, ¿comprendes lo que he escrito en las planchas?" },
      { q: "nefi", t: "Sí, padre. Que el Señor ha abierto una vía, y que debemos conservarla para nuestros hijos." },
      {
        eleccion: [
          {
            t: "«Guardaré los mandamientos.»",
            ef: { obediencia: 2, fe: 1 },
            sigue: [{ q: "lehi", t: "Bien. Entonces los mandamientos que el Señor ha dado se guardan para nuestros hijos, y también para los hijos de nuestros hijos." }]
          },
          {
            t: "«Lo guardaré en mi corazón, como hice con tu visión.»",
            ef: { fe: 2, amor: 1 },
            sigue: [{ q: "lehi", t: "Eso es lo que pido. El corazón que recuerda es el que hereda la fe." }]
          }
        ]
      },
      { narracion: true, t: "Tu padre te abraza y luego vuelve a sus planchas. Afuera, el viento mueve las tiendas.", ef: { amor: 1, diario: { ref: "1 Nefi 6:6", texto: "Nefi se compromete a guardar los mandamientos y a llevar las planchas de bronce a sus descendientes." } } }
    ]
  },

  // ---------- Capítulo 7 ----------
  c7_mision: {
    lineas: [
      { narracion: true, t: "El amanecer apenas alumbra el campamento. Tu padre te llama aparte, lejos de las tiendas." },
      { q: "lehi", t: "Nefi, parte ahora. Ve a casa de Ismael y dile que el Señor le ha dado un mandato para él y para su casa.", ref: "1 Nefi 7:2-4" },
      { narracion: true, v: [7, 2], cita: true },
      { narracion: true, v: [7, 3], cita: true },
      {
        eleccion: [
          {
            t: "«Iré, y llevaré a su familia con nosotros.»",
            ef: { obediencia: 2, amor: 1 },
            sigue: [{ q: "lehi", t: "El Señor ha ablandado el corazón de Ismael, y el de los de su casa. No temas." }]
          },
          {
            t: "«¿Y si se niega?»",
            ef: { fe: 1 },
            sigue: [
              { q: "lehi", t: "Entonces volveré a hablar con él. El Señor no manda nada sin preparar la vía." }
            ]
          }
        ]
      },
      { narracion: true, t: "Miras hacia el norte, hacia la tierra de Judá, donde está la casa de Ismael.", ef: { diario: { ref: "1 Nefi 7:2-3", texto: "Nefi y sus hermanos viajan otra vez por el desierto para subir a Jerusalén, a la casa de Ismael." } } }
    ]
  },
  c7_ismael: {
    lineas: [
      { narracion: true, t: "La casa de Ismael está al pie de la muralla. Un hombre de barba blanca te espera en la puerta." },
      { narracion: true, v: [7, 4], cita: true },
      { q: "ismael", t: "Tú eres el que ha venido de parte del Señor, el que vive en el desierto. Habla, y te escucho." },
      { q: "nefi", t: "El Señor ha mandado a mi padre que volvamos a Jerusalén y os llevemos a ti y a tu familia al desierto, a la tienda de nuestro padre." },
      {
        eleccion: [
          {
            t: "«El Señor os ha elegido a vosotros.»",
            ef: { fe: 1, obediencia: 1 },
            sigue: [
              { q: "ismael", t: "No nos ha elegido a nosotros. Nos ha pedido que le prestemos oído. Y le prestaremos oído." }
            ]
          },
          {
            t: "«Venid con nosotros al desierto.»",
            ef: { amor: 2 },
            sigue: [{ q: "ismael", t: "Iremos. Mi casa entera irá con vosotros." }]
          }
        ]
      },
      { narracion: true, t: "Ismael llama a su esposa y a sus hijos. La casa entera se reúne en el patio.", ef: { diario: { ref: "1 Nefi 7:4", texto: "Nefi y sus hermanos llegan a la casa de Ismael, hallan favor ante sus ojos y le anuncian las palabras del Señor." } } }
    ]
  },
  c7_familia: {
    lineas: [
      { narracion: true, t: "En el patio, la familia de Ismael deja los enseres y escucha. El Señor ha ablandado sus corazones." },
      { narracion: true, v: [7, 5], cita: true },
      { q: "ismaelEsposa", t: "Si el Señor lo manda, no hay casa que nos retenga. Prepararemos los fardos." },
      { q: "ismaelHijo", t: "Yo también iré. Y mis hermanas." },
      {
        eleccion: [
          {
            t: "«El Señor preparará la vía.»",
            ef: { fe: 1 },
            sigue: [{ narracion: true, t: "La familia de Ismael se pone en marcha: cargan los camellos y cierran la puerta de la casa." }]
          },
          {
            t: "Ayudarles a cargar los fardos.",
            ef: { amor: 2, obediencia: 1 },
            sigue: [{ narracion: true, t: "Cargas los fardos junto a ellos. La familia de Ismael se pone en marcha." }]
          }
        ]
      },
      { narracion: true, t: "Partís de regreso al desierto con la familia de Ismael.", ef: { diario: { ref: "1 Nefi 7:5", texto: "El Señor ablanda el corazón de Ismael y los de su casa, y viajan con Nefi al desierto, a la tienda de su padre." } } }
    ]
  },
  c7_rebelion: {
    lineas: [
      { narracion: true, t: "En medio del desierto, el grupo se detiene. Lamán y Lemuel miran hacia las murallas." },
      { q: "laman", t: "He visto a mis dos sobrinos. He visto a la esposa de Ismael y a sus hijas. ¿Por qué no han de tener ellos lo que nosotros tenemos?", ref: "1 Nefi 7:6" },
      { narracion: true, v: [7, 7], cita: true },
      {
        eleccion: [
          {
            t: "«Si volvéis a Jerusalén, también pereceréis.»",
            ef: { fe: 1 },
            sigue: [
              { narracion: true, v: [7, 15], cita: true },
              { q: "laman", t: "¡Tú no eres mi padre! No te pedí consejo." }
            ]
          },
          {
            t: "«Seguidme; sé que el Señor nos ha de perdonar.»",
            ef: { amor: 1, obediencia: 1 },
            sigue: [{ q: "laman", t: "No te fíes de tu propia lengua, Nefi. Vuelve a decirnos lo mismo y cambia de tema." }]
          }
        ]
      },
      { narracion: true, t: "De pronto, Lamán y Lemuel se lanzan sobre ti.", atado: true, enfocar: "nefi" },
      { narracion: true, v: [7, 16], cita: true },
      { narracion: true, t: "Te han abandonado en el desierto, atado, para que te devoren los animales salvajes.", ef: { diario: { ref: "1 Nefi 7:6-7, 15-16", texto: "Lamán, Lemuel y los hijos de Ismael se rebelan contra Nefi y contra Sam, y lo atan con cuerdas para abandonarlo en el desierto." } } }
    ]
  },
  c7_atado: {
    lineas: [
      { narracion: true, t: "Las cuerdas aprietan tus muñecas y tus tobillos. Los rebelados se alejan sin mirar atrás.", ef: { diario: { ref: "1 Nefi 7:16-18", texto: "Los hermanos de Nefi lo ataron y lo abandonaron en el desierto. Nefi clamó al Señor pidiendo que lo librara de las manos de sus hermanos." } } },
      { narracion: true, v: [7, 17], cita: true, crisis: { situacion: "peligro", texto: "Solo, atado, en el desierto. Los animales salvajes huelen la sangre. Tienes que clamar al Señor." } },
      {
        eleccion: [
          {
            t: "«¡Oh Señor, líbrame de las manos de mis hermanos!»",
            ef: { fe: 2 },
            sigue: [{ narracion: true, v: [7, 18], cita: true }]
          },
          {
            t: "«¡Oh Señor, dame fuerzas para romper estas ligaduras!»",
            ef: { fe: 1, obediencia: 2 }
          }
        ]
      }
    ]
  },
  // El reto de las ligaduras: el Señor oye el clamor y Nefi forcejea hasta soltarse.
  c7_atado_reto: {
    lineas: [
      { narracion: true, t: "El Señor ha oído tu clamor. Forcejea contra las cuerdas hasta que caigan." }
    ]
  },
  c7_atado_exito: {
    lineas: [
      { narracion: true, t: "Las ligaduras de tus manos y de tus pies caen al suelo. Te levantas solo.", atado: false, sonido: "desatado" },
      { narracion: true, t: "Tus hermanos vuelven a enfurecerse y se lanzan sobre ti.", acercar: ["laman", "lemuel"], ef: { diario: { ref: "1 Nefi 7:17-18", texto: "Nefi ora al Señor y las ligaduras de sus manos y pies son sueltas; la ira de sus hermanos no puede contra el Señor." } } }
    ]
  },
  c7_atado_fallo: {
    lineas: [
      { narracion: true, t: "Las cuerdas aprietan más y no ceden. Vuelve a clamar al Señor." }
    ]
  },
  c7_perdono: {
    lineas: [
      { narracion: true, t: "Una hija de Ismael, con su madre y un hijo, se interpone entre tú y tus hermanos.", acercar: ["ismaelHija1", "ismaelEsposa", "ismaelHijo"] },
      { narracion: true, v: [7, 19], cita: true },
      { narracion: true, v: [7, 20], cita: true },
      {
        eleccion: [
          {
            t: "«Perdonoos, de verdad.»",
            ef: { amor: 2, fe: 1 },
            sigue: [
              { q: "nefi", t: "Os perdono sinceramente todo cuanto me habéis hecho. Pedid al Señor que os perdone a vosotros también." },
              { narracion: true, v: [7, 21], cita: true }
            ]
          },
          {
            t: "Guardar silencio y dejarlos hablar.",
            ef: { amor: 1 },
            sigue: [
              { narracion: true, v: [7, 20], cita: true },
              { narracion: true, t: "Tu silencio les quita el peso de la culpa." }
            ]
          }
        ]
      },
      { narracion: true, t: "La familia de Ismael ora al Señor. La marcha se reanuda.", ef: { diario: { ref: "1 Nefi 7:19-21", texto: "La hija de Ismael y su madre ablandan el corazón de los hermanos; Nefi perdona y los exhorta a pedir perdón al Señor." } } }
    ]
  },
  c7_vuelta: {
    lineas: [
      { narracion: true, t: "El sol cae sobre las tiendas. La familia de Ismael se une a la tuya, y el campamento crece." },
      { narracion: true, v: [7, 22], cita: true },
      { q: "ismael", t: "Hemos recibido el mandato del Señor, y lo hemos recibido con gozo." },
      { narracion: true, t: "Por primera vez, dos familias en un solo campamento: Lehi e Ismael.", ef: { diario: { ref: "1 Nefi 7:22", texto: "Toda la casa de Ismael llega a la tienda de Lehi y le ofrece sacrificios y holocaustos al Señor." } } }
    ]
  },

  // La rama del capitulo 7 cuando la obediencia esta baja: no te escuchan y
  // te disparan. El mismo capitulo, jugado de otra manera.
  c7_atado_flechas: {
    lineas: [
      { narracion: true, t: "Las cuerdas aprietan tus muñecas y tus tobillos. Los rebelados se alejan sin mirar atrás." },
      { narracion: true, t: "No les has hecho caso, y no te han hecho caso a ti. Vuelven los dos con el arco." },
      { narracion: true, v: [7, 17], cita: true, crisis: { situacion: "peligro", texto: "Solo, atado, en el desierto. Y ahora las flechas. Tienes que clamar al Señor." } }
    ]
  },
  c7_flechas_reto: {
    lineas: [
      { narracion: true, t: "Las flechas de tus hermanos silban junto a tu cabeza. Agáchate y aguanta hasta que amanezca." }
    ]
  },
  c7_flechas_exito: {
    lineas: [
      { narracion: true, t: "Las flechas se acaban antes que tu paciencia. Las cuerdas siguen puestas, pero el Señor te ha oído." }
    ]
  },
  c7_flechas_fallo: {
    lineas: [
      { narracion: true, t: "Una flecha te ha dado de lleno. Las cuerdas aprietan más." }
    ]
  },

  // ---------- Capítulo 8 ----------
  c8_semillas: {
    lineas: [
      { narracion: true, t: "Un año después, el campamento reúne a las dos familias. Hay semillas entre las tiendas." },
      { narracion: true, v: [8, 1], cita: true },
      { q: "lehi", t: "He recogido semillas de toda especie, de todos los granos y de todo género de frutas. Y he tenido un sueño.", ref: "1 Nefi 8:2" },
      { narracion: true, v: [8, 2], cita: true },
      {
        eleccion: [
          {
            t: "«Escucharé tu visión, padre.»",
            ef: { obediencia: 2, fe: 1 },
            sigue: [{ q: "lehi", t: "Entonces sabrás por qué me alegro por ti y por Sam, y por qué temo por los otros dos." }]
          },
          {
            t: "«¿Y las semillas? ¿Para qué las guardas?»",
            ef: { fe: 1 },
            sigue: [{ q: "lehi", t: "Para sembrar cuando encontremos la tierra que el Señor nos ha preparado. El desierto no es el destino; es el camino." }]
          }
        ]
      },
      { narracion: true, t: "Tu padre se sienta a la sombra de la tienda, con los ojos cerrados.", ef: { diario: { ref: "1 Nefi 8:1-2", texto: "Lehi ha recogido semillas de toda especie y comienza a relatar su sueño o visión." } } }
    ]
  },
  c8_vision: {
    lineas: [
      { q: "lehi", t: "Vi a un hombre vestido con un manto blanco. Se puso delante de mí y me mandó que lo siguiera.", ref: "1 Nefi 8:5-6" , sonido: "amanecer" },
      { narracion: true, v: [8, 7], cita: true },
      { narracion: true, v: [8, 8], cita: true },
      { narracion: true, v: [8, 9], cita: true },
      {
        eleccion: [
          {
            t: "«¿Qué viste después, padre?»",
            ef: { fe: 1 },
            sigue: [
              { narracion: true, v: [8, 10], cita: true },
              { narracion: true, v: [8, 11], cita: true }
            ]
          },
          {
            t: "«Prueba a sus palabras: ¿es el Señor quien te envía?»",
            ef: { obediencia: 1, fe: 1 },
            sigue: [
              { q: "lehi", t: "Lo seguí. Y allí clamé al Señor por mercy, y entonces vi un campo grande y espacioso." },
              { narracion: true, v: [8, 9], cita: true }
            ]
          }
        ]
      },
      { narracion: true, t: "En el campo de la visión hay un árbol. Su fruto es deseable para hacer a uno feliz.", ef: { diario: { ref: "1 Nefi 8:5-11", texto: "En su visión, Lehi sigue a un hombre de manto blanco, atraviesa un desierto obscuro y ve un árbol cuyo fruto es deseable y dulce." } } }
    ]
  },
  c8_arbol: {
    lineas: [
      { narracion: true, t: "Tu padre abre los ojos. Hay lágrimas en ellos, y sonrío." },
      { q: "lehi", t: "Vi el árbol, y su fruto era de lo más dulce, superior a todo cuanto yo había probado antes. Y mi alma se llenó de un gozo inmenso." },
      { narracion: true, v: [8, 11], cita: true },
      { narracion: true, v: [8, 12], cita: true },
      { narracion: true, t: "Junto al árbol corre un río de agua, con su fuente no muy lejos.", ref: "1 Nefi 8:13-14" },
      {
        eleccion: [
          {
            t: "«¿Quiénes estaban en el manantial?»",
            ef: { fe: 1 },
            sigue: [{ narracion: true, v: [8, 14], cita: true }]
          },
          {
            t: "«Querías que nuestra familia compartiera ese fruto.»",
            ef: { amor: 2 },
            sigue: [
              { narracion: true, v: [8, 12], cita: true },
              { q: "lehi", t: "Deseé que participara también de él mi familia, pues sabía que su fruto era preferible a todos los demás." }
            ]
          }
        ]
      },
      { narracion: true, t: "Tu padre te pide que veas el manantial con tus propios ojos.", ef: { diario: { ref: "1 Nefi 8:10-14", texto: "Lehi come del fruto del árbol en la visión y desea que su familia participe de él; junto al árbol hay un río con su fuente." } } }
    ]
  },
  c8_fruto: {
    lineas: [
      { narracion: true, t: "El manantial es claro y fresco. En la orilla, tu madre y Sam te esperan, como en la visión.", sonido: "agua" },
      { narracion: true, v: [8, 14], cita: true },
      { narracion: true, v: [8, 16], cita: true },
      {
        eleccion: [
          {
            t: "Comer del fruto.",
            ef: { fe: 2, amor: 1 },
            sigue: [
              { narracion: true, t: "El fruto es de lo más dulce que has probado. Mi alma se llena de gozo." },
              { narracion: true, v: [8, 11], cita: true }
            ]
          },
          {
            t: "Hacer señas a tu madre y a Sam para que se acerquen.",
            ef: { amor: 2, fe: 1 },
            sigue: [
              { narracion: true, t: "Tu madre y Sam se acercan y se quedan a tu lado.", acercar: ["saria", "sam"] },
              { narracion: true, v: [8, 15], cita: true },
              { narracion: true, v: [8, 16], cita: true }
            ]
          }
        ]
      },
      { narracion: true, t: "Tu madre y Sam comen del fruto. Tu padre, en la tienda, sonríe sin saberlo.", ef: { diario: { ref: "1 Nefi 8:14-16", texto: "En el manantial de la visión, Saríah, Sam y Nefi comen del fruto del árbol." , sonido: "fruto" } } }
    ]
  },
  c8_laman: {
    lineas: [
      { narracion: true, t: "Al otro lado del río, Lamán y Lemuel se han sentado, con las manos entre las rodillas. No se mueven." },
      { narracion: true, v: [8, 17], cita: true },
      { narracion: true, v: [8, 18], cita: true },
      {
        eleccion: [
          {
            t: "Ir hacia ellos y pedirles que coman del fruto.",
            ef: { amor: 2, obediencia: 1 },
            sigue: [
              { q: "laman", t: "No. Déjalo, Nefi. Cada uno tiene sus ideas.", enfocar: "laman" },
              { narracion: true, t: "No se mueven del sitio." }
            ]
          },
          {
            t: "Respetar su decisión y dejarlos estar.",
            ef: { fe: 1 },
            sigue: [{ narracion: true, v: [8, 18], cita: true }]
          }
        ]
      },
      { narracion: true, t: "A lo largo de la orilla del río brilla una barra de hierro, y conduce al árbol.", ref: "1 Nefi 8:19", ef: { diario: { ref: "1 Nefi 8:17-19", texto: "Lamán y Lemuel no quisieron acercarse al árbol; a lo largo del río se extiende una barra de hierro que conduce al árbol." } } }
    ]
  },
  c8_vapor: {
    lineas: [
      { narracion: true, v: [8, 19], cita: true },
      { narracion: true, v: [8, 20], cita: true },
      { narracion: true, v: [8, 23], cita: true },
      { narracion: true, v: [8, 24], cita: true },
      {
        eleccion: [
          {
            t: "Agarrarte a la barra de hierro.",
            ef: { fe: 1, obediencia: 1 },
            sigue: [
              { narracion: true, t: "El metal está tibio bajo la mano. La barra no se mueve, pero sostiene." },
              { narracion: true, v: [8, 24], cita: true }
            ]
          },
          {
            t: "Observar a quienes se agarran a ella.",
            ef: { fe: 2 },
            sigue: [
              { narracion: true, v: [8, 24], cita: true },
              { narracion: true, v: [8, 25], cita: true }
            ]
          }
        ]
      },
      { narracion: true, t: "Al otro lado del río, un edificio grande y espacioso, lleno de gente que señala.", ref: "1 Nefi 8:26-28", ef: { diario: { ref: "1 Nefi 8:20-28", texto: "Un vapor de tinieblas cubre el sendero; quienes se agarran a la barra de hierro atraviesan la obscuridad y comen del fruto, mientras otros se pierden." } } }
    ]
  },
  c8_preocupacion: {
    lineas: [
      { narracion: true, t: "De vuelta en el campamento, tu padre te espera con el rostro serio." },
      { narracion: true, v: [8, 36], cita: true, crisis: { situacion: "afliccion", texto: "Tu padre llora sobre sus hijos. Teme que la ira del Señor los destruya, y tú no sabes qué decir." } },
      {
        eleccion: [
          {
            t: "«Los exhortaré con todo el sentimiento de un tierno padre.»",
            ef: { amor: 2, obediencia: 1 },
            sigue: [
              { narracion: true, v: [8, 37], cita: true },
              { q: "lehi", t: "Escríbelo, y diles que les predicaré. Quizá el Señor tenga misericordia de ellos y no los desechara." }
            ]
          },
          {
            t: "«Guardaré el fruit en mi corazón y callaré.»",
            ef: { fe: 2 },
            sigue: [{ narracion: true, v: [8, 36], cita: true }]
          }
        ]
      },
      { narracion: true, v: [8, 38], cita: true },
      { narracion: true, t: "Tu padre les manda que guarden los mandamientos del Señor, y cesa de hablarles.", ef: { diario: { ref: "1 Nefi 8:36-38", texto: "Lehi teme que Lamán y Lemuel sean desterrados, los exhorta con tierna paternalidad y les manda guardar los mandamientos del Señor." } } }
    ]
  },

  // ---------- Capítulo 9: las dos planchas ----------
  c9_escucha: {
    lineas: [
      { narracion: true, t: "Tu padre habla en la tienda y la familia escucha en silencio. Tú, el menor, no pierdes palabra." },
      { narracion: true, v: [9, 1], cita: true, enfocar: "lehi" },
      { q: "lehi", t: "Hijo mío, el Señor me ha mostrado cosas que no caben en estas planchas. Algún día tendrás que escribirlas tú." },
      { narracion: true, t: "Tu padre te mira de un modo que no habías visto antes: como si te entregara algo." }
    ]
  },
  c9_mandato: {
    lineas: [
      { narracion: true, t: "Sobre el atril, las planchas de bronce de Jerusalén. Al lado, dos juegos nuevos, sin grabar." },
      { narracion: true, v: [9, 2], cita: true, sonido: "escribir" },
      { narracion: true, v: [9, 3], cita: true },
      { q: "nefi", t: "Un mandato del Señor: hacer estas planchas para que se grabe en ellas el ministerio de mi pueblo." },
      { narracion: true, t: "Pasas la mano por el metal liso. No sabes para qué, pero sabes quién lo ha mandado.", ef: { diario: { ref: "1 Nefi 9:2-4", texto: "El Señor mandó a Nefi hacer dos juegos de planchas de bronce: uno para el ministerio y las profecías de su pueblo, y otro para la historia de los reyes y las guerras." } } }
    ]
  },
  c9_proposito: {
    lineas: [
      { narracion: true, t: "Mojas el estilo y grabas. Un juego es para el ministerio; el otro, para los reyes y las guerras." },
      { narracion: true, v: [9, 4], cita: true, sonido: "escribir" },
      {
        eleccion: [
          {
            t: "Escribir primero lo que el Señor ha hecho por tu familia.",
            ef: { fe: 1 },
            sigue: [{ narracion: true, t: "Empiezas por las misericordias: el libro, la huida, las planchas, la mano que te desató." }]
          },
          {
            t: "Escribir lo que tu padre te ha enseñado.",
            ef: { obediencia: 1 },
            sigue: [{ narracion: true, t: "Escribes las palabras de tu padre tal como las oíste, sin añadir ni quitar nada." }]
          },
          {
            t: "Escribir para que tus hermanos lo lean algún día.",
            ef: { amor: 1 },
            sigue: [{ narracion: true, t: "Piensas en Lamán y en Lemuel mientras grabas. Escribes para que ellos también puedan entender." }]
          }
        ]
      },
      {
        narracion: true,
        t: "Terminas la primera página de las planchas menores.",
        ef: { diario: { ref: "1 Nefi 9:2-4", texto: "Nefi recibe el mandato de hacer dos juegos de planchas: uno para el ministerio de su pueblo y otro para la historia de los reyes y las guerras." } }
      }
    ]
  },
  c9_sabio: {
    lineas: [
      { narracion: true, v: [9, 5], cita: true },
      { narracion: true, t: "Tu madre te ve con las planchas en las manos y se acerca." },
      { q: "saria", t: "¿Qué escribes, hijo mío? Tu padre dice que el Señor no te ha dicho para qué." },
      {
        eleccion: [
          {
            t: "«No sé el propósito, pero sé quién lo manda.»",
            ef: { fe: 1 },
            sigue: [
              { q: "nefi", t: "No sé para qué son, madre. Pero sé quién me las ha mandado hacer." },
              { q: "saria", t: "Entonces escribe con confianza. El Señor no te pedirá nada que no pueda cumplir." }
            ]
          },
          {
            t: "Preguntarle si ella también guarda la historia.",
            ef: { amor: 1 },
            sigue: [{ q: "saria", t: "Yo la guardo en el corazón, que es donde no se pierde. Pero tú tienes manos para grabarla." }]
          },
          {
            t: "Callar y seguir escribiendo.",
            ef: { obediencia: 1 },
            sigue: [{ narracion: true, t: "Bajas la cabeza y sigues grabando. Tu madre se queda a tu lado un momento, en silencio." }]
          }
        ]
      },
      {
        narracion: true,
        v: [9, 6],
        cita: true,
        ef: { diario: { ref: "1 Nefi 9:5-6", texto: "El Señor manda a Nefi hacer las planchas para un sabio propósito que él desconoce; el Señor sabe todas las cosas desde el principio." } }
      }
    ]
  },
  c9_cierre: {
    lineas: [
      { narracion: true, t: "Guardas las planchas junto a las de bronce y vuelves a la tienda de tu padre." },
      { q: "lehi", t: "Has escrito bien, hijo mío. Ahora escucha: el Señor me ha hablado de lo que ha de venir, y quiero que lo oigáis todos." },
      { narracion: true, t: "Tu padre se pone en pie. La tienda queda en silencio." },
      {
        narracion: true,
        t: "Sabes que lo que viene es más grande que el desierto.",
        ef: { diario: { ref: "1 Nefi 9:1-6", texto: "Nefi hace dos juegos de planchas por mandato del Señor, sin conocer su propósito." } }
      }
    ]
  },

  // ---------- Capítulo 10: el Mesías que ha de venir ----------
  c10_profeta: {
    lineas: [
      { narracion: true, t: "Tu padre se sienta en el suelo de la tienda y habla con la voz serena de quien ha visto." },
      { narracion: true, v: [10, 2, 3], cita: true, enfocar: "lehi" },
      { narracion: true, v: [10, 4], cita: true, sonido: "campana" },
      { q: "lehi", t: "Seiscientos años después de nuestra partida de Jerusalén, el Señor levantará un Profeta entre los-judíos: un Mesías, un Salvador del mundo." },
      { narracion: true, t: "Nadie habla. La promesa es más grande que el desierto." }
    ]
  },
  c10_bautismo: {
    lineas: [
      { narracion: true, v: [10, 5, 6], cita: true },
      { narracion: true, v: [10, 7, 8], cita: true },
      { narracion: true, v: [10, 9, 10], cita: true, sonido: "agua" },
      { q: "nefi", t: "Un Profeta que bautizará en Betábara, del otro lado del Jordán... y bautizará al Mesías con agua." },
      {
        eleccion: [
          {
            t: "Preguntar quién es el Cordero de Dios.",
            ef: { fe: 1 },
            sigue: [{ q: "lehi", t: "El que quita los pecados del mundo, hijo mío. Todo el género humano está perdido y caído, y solo él puede redimirlo." }]
          },
          {
            t: "Guardar las palabras en el corazón.",
            ef: { obediencia: 1 },
            sigue: [{ narracion: true, t: "Callas y guardas cada palabra. Tu padre asiente, como si supiera lo que piensas." }]
          },
          {
            t: "Pensar en tus hermanos, que no han creído.",
            ef: { amor: 1 },
            sigue: [{ narracion: true, t: "Miras a Lamán y a Lemuel, que miran hacia otro lado. Querrías que ellos también lo oyeran." }]
          }
        ]
      },
      {
        narracion: true,
        t: "Tu padre sigue hablando del evangelio que se predicará entre los-judíos.",
        ef: { diario: { ref: "1 Nefi 10:7-10", texto: "Lehi profetiza de un Profeta que preparará el camino del Señor y bautizará al Mesías en Betábara." } }
      }
    ]
  },
  c10_olivo: {
    lineas: [
      { narracion: true, v: [10, 11, 12], cita: true },
      { narracion: true, v: [10, 13], cita: true },
      { narracion: true, v: [10, 14, 15], cita: true, sonido: "campana" },
      { q: "lehi", t: "La casa de Israel es como un olivo: sus ramas serán desgajadas y esparcidas, y después serán injertadas de nuevo. Por eso el Señor nos lleva a una tierra de promisión." },
      {
        eleccion: [
          {
            t: "Preguntar qué es la plenitud del evangelio.",
            ef: { fe: 1 },
            sigue: [{ q: "lehi", t: "Lo que los profetas han hablado desde el principio, hijo mío. Los gentiles lo recibirán, y entonces Israel será recogido." }]
          },
          {
            t: "Preguntar por qué el Señor los lleva a todos juntos.",
            ef: { obediencia: 1 },
            sigue: [{ q: "lehi", t: "Para que se cumpla su palabra: que seríamos conducidos unánimemente a la tierra de promisión." }]
          },
          {
            t: "Mirar a tu familia y pensar en el viaje.",
            ef: { amor: 1 },
            sigue: [{ narracion: true, t: "Miras a tu madre, a tus hermanos, a Ismael y a los suyos. Todos caben en la misma promesa." }]
          }
        ]
      },
      {
        narracion: true,
        t: "El olivo sigue en pie junto al río, como un recordatorio.",
        ef: { diario: { ref: "1 Nefi 10:11-15", texto: "Lehi compara la casa de Israel con un olivo y profetiza que será esparcida y recogida de nuevo, y que la familia será conducida a la tierra de promisión." } }
      }
    ]
  },
  c10_deseo: {
    lineas: [
      { narracion: true, t: "Al terminar, tu padre te mira. Y en tu corazón nace un deseo que no sabes explicar." },
      { narracion: true, v: [10, 17], cita: true, enfocar: "lehi" },
      { narracion: true, v: [10, 18], cita: true },
      { narracion: true, v: [10, 19], cita: true, sonido: "voz" },
      {
        eleccion: [
          {
            t: "Pedir al Señor ver lo que tu padre vio.",
            ef: { fe: 1 },
            sigue: [{ narracion: true, t: "Cierras los ojos y pides con toda tu alma. Sabes que el que busca con diligencia, hallará." }]
          },
          {
            t: "Escribir todo lo que has oído antes de que se te olvide.",
            ef: { obediencia: 1 },
            sigue: [{ narracion: true, t: "Vuelves junto a las planchas y escribes de un tirón, para que no se pierda ni una palabra." }]
          },
          {
            t: "Pedir que tus hermanos entiendan algún día.",
            ef: { amor: 1 },
            sigue: [{ narracion: true, t: "Pides por Lamán y por Lemuel, que oyeron lo mismo y no lo creyeron." }]
          }
        ]
      },
      {
        narracion: true,
        v: [10, 20, 22],
        cita: true,
        ef: { diario: { ref: "1 Nefi 10:17-22", texto: "Nefi desea conocer las cosas que su padre vio; el que con diligencia busca, hallará, y los misterios de Dios le serán descubiertos por el poder del Espíritu Santo." } }
      }
    ]
  },
  c10_cierre: {
    lineas: [
      { narracion: true, v: [10, 16], cita: true },
      { narracion: true, t: "Todo esto ocurrió mientras tu padre vivía en una tienda en el valle de Lemuel." },
      { narracion: true, t: "Te retiras a un lado, con el corazón lleno, y deseas conocer las cosas que tu padre vio." },
      {
        narracion: true,
        t: "El Señor es el mismo ayer, hoy y para siempre.",
        ef: { diario: { ref: "1 Nefi 10:16-19", texto: "Lehi termina de profetizar en el valle de Lemuel y Nefi desea ver las cosas que su padre ha visto." } }
      }
    ]
  },

  // ---------- Capítulo 11: la visión de Nefi ----------
  c11_montana: {
    lineas: [
      { narracion: true, t: "El Espíritu del Señor te arrebata. Estás en una montaña que nadie ha pisado.", fundido: true },
      { narracion: true, v: [11, 1], cita: true, sonido: "voz" },
      { narracion: true, v: [11, 2, 3], cita: true },
      { narracion: true, v: [11, 4, 5], cita: true },
      { narracion: true, v: [11, 6], cita: true, sonido: "campana" },
      {
        narracion: true,
        t: "Una voz exclama desde lo alto: «¡Hosanna al Señor, el Más Alto Dios!» Y sabes que vas a ver lo que has deseado.",
        ef: { diario: { ref: "1 Nefi 11:1-6", texto: "Nefi es arrebatado en el Espíritu a una montaña muy alta, donde el Espíritu le pregunta qué desea y él pide ver lo que vio su padre." } }
      }
    ]
  },
  c11_arbol: {
    lineas: [
      { narracion: true, v: [11, 7], cita: true, enfocar: "angel" },
      { narracion: true, t: "Miras, y ves un árbol. Es semejante al que tu padre vio, pero su belleza es muy superior." },
      { narracion: true, v: [11, 8], cita: true, sonido: "fruto" },
      { narracion: true, v: [11, 9, 11], cita: true },
      { narracion: true, v: [11, 12], cita: true, ocultar: ["angel"] },
      {
        eleccion: [
          {
            t: "Seguir preguntando por el significado del árbol.",
            ef: { fe: 1 },
            sigue: [{ narracion: true, t: "El Espíritu ya no está, pero la pregunta sigue en tu corazón. Y sabes que la respuesta llegará." }]
          },
          {
            t: "Guardar silencio y mirar el árbol.",
            ef: { obediencia: 1 },
            sigue: [{ narracion: true, t: "Miras el árbol. Su fruto es deseable, y su belleza no se parece a nada." }]
          },
          {
            t: "Pensar en tu padre, que lo vio antes que tú.",
            ef: { amor: 1 },
            sigue: [{ narracion: true, t: "Piensas en tu padre, que vio este mismo árbol y no supo explicarlo. Ahora entiendes su silencio." }]
          }
        ]
      },
      {
        narracion: true,
        t: "El Espíritu se ha retirado de tu presencia.",
        ef: { diario: { ref: "1 Nefi 11:7-12", texto: "Nefi ve el árbol que su padre vio, más hermoso que todos, y el Espíritu se retira de su presencia." } }
      }
    ]
  },
  c11_virgen: {
    lineas: [
      { narracion: true, t: "Miras de nuevo: Jerusalén y otras ciudades. Ves Nazaret, y en ella a una virgen.", mostrar: ["maria"], enfocar: "maria" },
      { narracion: true, v: [11, 13], cita: true },
      { narracion: true, v: [11, 14], cita: true, mostrar: ["cielos", "angel"], sonido: "campana" },
      { narracion: true, v: [11, 15, 18], cita: true },
      { narracion: true, v: [11, 19, 20], cita: true, mostrar: ["cordero"], enfocar: "cordero" },
      { narracion: true, v: [11, 21], cita: true },
      { narracion: true, v: [11, 22, 23], cita: true, sonido: "fruto" },
      {
        eleccion: [
          {
            t: "«Es el amor de Dios que se derrama en el corazón de los hombres.»",
            ef: { fe: 2 },
            sigue: [{ narracion: true, t: "Lo dices en voz alta, y lo entiendes: el árbol es el amor de Dios, y ese amor es el Cordero." }]
          },
          {
            t: "Aferrarte a la barra de hierro y seguir mirando.",
            ef: { obediencia: 1 },
            sigue: [{ narracion: true, t: "Te aferras a la barra y miras. La visión no se aparta de ti." }]
          },
          {
            t: "Guardar el fruto en el corazón para tu familia.",
            ef: { amor: 1 },
            sigue: [{ narracion: true, t: "Piensas en tu madre, en Sam, en tu padre. Querrías que todos comieran de este fruto." }]
          }
        ]
      },
      {
        narracion: true,
        t: "El árbol que tu padre vio era el amor de Dios, que se derrama en el corazón de los hijos de los hombres.",
        ocultar: ["cielos"],
        ef: { diario: { ref: "1 Nefi 11:13-23", texto: "Nefi ve a la virgen de Nazaret y al Cordero de Dios, y aprende que el árbol de la vida representa el amor de Dios." } }
      }
    ]
  },
  c11_barra: {
    lineas: [
      { narracion: true, v: [11, 24], cita: true },
      { narracion: true, v: [11, 25], cita: true, enfocar: "angel" },
      {
        eleccion: [
          {
            t: "Aferrarte a la barra con las dos manos.",
            ef: { obediencia: 2 },
            sigue: [{ narracion: true, t: "La barra es fría y firme. Quien la escucha y se aferra a ella no perece." }]
          },
          {
            t: "Preguntar cómo se aferra uno a la palabra de Dios.",
            ef: { fe: 1 },
            sigue: [{ narracion: true, t: "Sabes la respuesta: leyéndola, escuchándola y viviéndola. No hay otro camino." }]
          },
          {
            t: "Pensar en tus hermanos, que no se aferran.",
            ef: { amor: 1 },
            sigue: [{ narracion: true, t: "Piensas en Lamán y en Lemuel, que están al otro lado del río y no quieren cruzar." }]
          }
        ]
      },
      {
        narracion: true,
        t: "La barra de hierro es la palabra de Dios, que conduce a la fuente de aguas vivas.",
        ef: { diario: { ref: "1 Nefi 11:24-25", texto: "Nefi ve al Hijo de Dios entre los hombres y aprende que la barra de hierro representa la palabra de Dios." } }
      }
    ]
  },
  c11_ministerio: {
    lineas: [
      { narracion: true, v: [11, 26, 27], cita: true, mostrar: ["angel"], enfocar: "angel" },
      { narracion: true, v: [11, 28, 29], cita: true },
      { narracion: true, v: [11, 30, 31], cita: true, sonido: "campana" },
      {
        eleccion: [
          {
            t: "Escuchar al Cordero con todo el corazón.",
            ef: { fe: 1 },
            sigue: [{ narracion: true, t: "Las multitudes se reúnen para escucharlo. Tú también te detienes a oír." }]
          },
          {
            t: "Recordar que tú también eres un testigo.",
            ef: { obediencia: 1 },
            sigue: [{ narracion: true, t: "Sabes que lo que ves tendrás que escribirlo, para que otros lo crean." }]
          },
          {
            t: "Desear que tu familia lo viera contigo.",
            ef: { amor: 1 },
            sigue: [{ narracion: true, t: "Deseas que tu padre, tu madre y tus hermanos estuvieran aquí, a tu lado." }]
          }
        ]
      },
      {
        narracion: true,
        t: "El Cordero de Dios va entre los hijos de los hombres, y las multitudes se acercan a él.",
        ef: { diario: { ref: "1 Nefi 11:26-31", texto: "Nefi ve al Redentor ministrar entre el pueblo con poder y gran gloria, y a doce que lo siguen." } }
      }
    ]
  },
  c11_cruz: {
    lineas: [
      { narracion: true, v: [11, 32], cita: true, mostrar: ["cruz"], enfocar: "cruz" },
      { narracion: true, v: [11, 33], cita: true, sonido: "tension" },
      { narracion: true, v: [11, 34, 35], cita: true, mostrar: ["edificio"] },
      { narracion: true, v: [11, 36], cita: true, ocultar: ["cruz", "edificio", "maria", "cordero", "cielos"] },
      {
        narracion: true,
        t: "El grande y espacioso edificio era el orgullo del mundo. Y cayó, y su caída fue grande en extremo.",
        ef: { diario: { ref: "1 Nefi 11:32-36", texto: "Nefi ve al Cordero levantado sobre la cruz y a las multitudes reunidas en el edificio grande y espacioso, que representa el orgullo del mundo y cae." } }
      }
    ]
  },

  // ---------- Capítulo 12: la tierra de promisión ----------
  c12_posteridad: {
    lineas: [
      { narracion: true, v: [12, 1], cita: true, enfocar: "angel" },
      { narracion: true, t: "Al otro lado del mar, la tierra de promisión: un país que el Señor ha preparado para tu familia." },
      { narracion: true, v: [12, 2, 3], cita: true, sonido: "tension" },
      {
        eleccion: [
          {
            t: "Aferrarte a la promesa del Señor.",
            ef: { fe: 1 },
            sigue: [{ narracion: true, t: "Sabes que el Señor cumple sus promesas, aunque el camino sea largo." }]
          },
          {
            t: "Preguntar cuánto durará el viaje.",
            ef: { obediencia: 1 },
            sigue: [{ narracion: true, t: "La respuesta no llega en palabras: llega en la certeza de que el Señor va delante." }]
          },
          {
            t: "Pensar en los hijos que aún no han nacido.",
            ef: { amor: 1 },
            sigue: [{ narracion: true, t: "Piensas en tus hijos, y en los hijos de tus hijos, que vivirán en esa tierra." }]
          }
        ]
      },
      {
        narracion: true,
        t: "La tierra de promisión está al otro lado del mar.",
        ef: { diario: { ref: "1 Nefi 12:1-3", texto: "Nefi ve la tierra de promisión y las guerras y contiendas que habrá en ella." } }
      }
    ]
  },
  c12_tinieblas: {
    lineas: [
      { narracion: true, t: "Un vapor de tinieblas cubre la tierra. Relámpagos, truenos y terremotos: todo se sacude.", sonido: "tinieblas" },
      { narracion: true, v: [12, 4], cita: true },
      { narracion: true, v: [12, 5], cita: true, sonido: "campana" },
      {
        eleccion: [
          {
            t: "Aguantar en la obscuridad hasta que pase.",
            ef: { obediencia: 1 },
            sigue: [{ narracion: true, t: "Aguantas. Y el vapor de tinieblas desaparece de sobre la faz de la tierra." }]
          },
          {
            t: "Clamar al Señor en medio de la tempestad.",
            ef: { fe: 1 },
            sigue: [{ narracion: true, t: "Clamas, y la obscuridad se abre como una cortina." }]
          },
          {
            t: "Buscar a los tuyos en la obscuridad.",
            ef: { amor: 1 },
            sigue: [{ narracion: true, t: "Buscas a tu familia entre las sombras, y la obscuridad no te vence." }]
          }
        ]
      },
      {
        narracion: true,
        t: "El vapor de tinieblas desapareció de sobre la faz de la tierra.",
        ef: { diario: { ref: "1 Nefi 12:4-5", texto: "Nefi ve un vapor de tinieblas sobre la tierra de promisión, con relámpagos, truenos y terremotos, y ve que después desaparece." } }
      }
    ]
  },
  c12_cordero: {
    lineas: [
      { narracion: true, v: [12, 6], cita: true, mostrar: ["cielos"], sonido: "campana" },
      { narracion: true, v: [12, 7, 8], cita: true },
      { narracion: true, v: [12, 9, 10], cita: true, enfocar: "angel" },
      {
        narracion: true,
        t: "Los doce discípulos del Cordero juzgarán a tu posteridad, y son justos para siempre a causa de su fe.",
        ocultar: ["cielos"],
        ef: { diario: { ref: "1 Nefi 12:6-10", texto: "Nefi ve al Cordero de Dios descender del cielo y a doce discípulos escogidos para ministrar a los de su descendencia." } }
      }
    ]
  },
  c12_guerras: {
    lineas: [
      { narracion: true, v: [12, 11, 12], cita: true },
      { narracion: true, v: [12, 13, 15], cita: true, sonido: "tension" },
      {
        eleccion: [
          {
            t: "Preguntar por qué permite el Señor que haya guerra.",
            ef: { fe: 1 },
            sigue: [{ narracion: true, t: "Sabes que el Señor no quita la libertad: deja que los hombres elijan, y ellos eligen la guerra." }]
          },
          {
            t: "Aceptar lo que el ángel te muestra.",
            ef: { obediencia: 1 },
            sigue: [{ narracion: true, t: "Asientes en silencio. Lo que ves es lo que será." }]
          },
          {
            t: "Llorar por los que sufren.",
            ef: { amor: 1 },
            sigue: [{ narracion: true, t: "Lloras por los que caen, y tu llanto es una oración." }]
          }
        ]
      },
      {
        narracion: true,
        t: "Las generaciones pasan en guerras y contiendas en la tierra de promisión.",
        ef: { diario: { ref: "1 Nefi 12:11-15", texto: "Nefi ve morir en rectitud a tres generaciones y a la posteridad de sus hermanos contender contra la suya." } }
      }
    ]
  },
  c12_edificio: {
    lineas: [
      { narracion: true, v: [12, 16], cita: true },
      { narracion: true, v: [12, 17], cita: true, sonido: "tinieblas" },
      { narracion: true, v: [12, 18], cita: true, mostrar: ["edificio"], enfocar: "edificio" },
      {
        eleccion: [
          {
            t: "Apartar la vista del edificio y mirar al árbol.",
            ef: { obediencia: 2 },
            sigue: [{ narracion: true, t: "Apartas la vista. El edificio se queda atrás, con su ruido." }]
          },
          {
            t: "Preguntar cómo se vence el orgullo.",
            ef: { fe: 1 },
            sigue: [{ narracion: true, t: "La respuesta es la barra de hierro: la palabra de Dios, aferrada con firmeza." }]
          },
          {
            t: "Recordar a tus hermanos, que miran el edificio.",
            ef: { amor: 1 },
            sigue: [{ narracion: true, t: "Piensas en Lamán y en Lemuel, que siempre miran hacia donde no deben." }]
          }
        ]
      },
      {
        narracion: true,
        t: "El río de aguas sucias, los vapores de tinieblas y el edificio: todo lo has entendido.",
        ocultar: ["edificio"],
        ef: { diario: { ref: "1 Nefi 12:16-18", texto: "El ángel explica a Nefi que la fuente de aguas sucias es la inmundicia, los vapores son las tentaciones del diablo y el edificio las vanas ilusiones y el orgullo de los hombres." } }
      }
    ]
  },
  c12_degeneracion: {
    lineas: [
      { narracion: true, v: [12, 19, 21], cita: true },
      { narracion: true, v: [12, 22, 23], cita: true, sonido: "tension" },
      {
        narracion: true,
        t: "Los de la posteridad de tus hermanos vencen a los tuyos, y degeneran en la incredulidad.",
        ef: { diario: { ref: "1 Nefi 12:19-23", texto: "Nefi ve que la posteridad de sus hermanos vence a la suya y que, después, degeneran en la incredulidad." } }
      }
    ]
  },

  // La labor del capitulo 12: el vapor de tinieblas. No hay que mirar atras.
  c12_no_mirar: {
    lineas: [
      { narracion: true, t: "El vapor se te echa encima. Detras de ti algo se mueve, y una voz susurra tu nombre.", ref: "1 Nefi 12:4-5" }
    ]
  },
  c12_no_mirar_exito: {
    lineas: [
      { narracion: true, t: "El Señor te ha sostenido donde estabas. El vapor pasa de largo y no has mirado atras.", ef: { fe: 1 } }
    ]
  },
  c12_no_mirar_fallo: {
    lineas: [
      { narracion: true, t: "Has mirado atras. El vapor te alcanza y todo se vuelve negro." }
    ]
  },

  // ---------- Capítulo 13: la gran iglesia y el libro ----------
  c13_naciones: {
    lineas: [
      { narracion: true, v: [13, 1, 3], cita: true, enfocar: "angel" },
      { narracion: true, v: [13, 4], cita: true },
      { narracion: true, t: "Entre las naciones de los gentiles ves formarse una iglesia que no es la del Cordero." },
      {
        eleccion: [
          {
            t: "Preguntar cómo se reconoce esa iglesia.",
            ef: { fe: 1 },
            sigue: [{ narracion: true, t: "El ángel te lo dirá: por sus obras." }]
          },
          {
            t: "Escuchar sin interrumpir.",
            ef: { obediencia: 1 },
            sigue: [{ narracion: true, t: "Callas y miras. El ángel sigue hablando." }]
          },
          {
            t: "Pensar en los que serán engañados.",
            ef: { amor: 1 },
            sigue: [{ narracion: true, t: "Piensas en los que creerán en ella, y en cómo advertirlos." }]
          }
        ]
      },
      {
        narracion: true,
        t: "Las naciones y los reinos de los gentiles se levantan sobre la tierra.",
        ef: { diario: { ref: "1 Nefi 13:1-4", texto: "Nefi ve muchas naciones y reinos de los gentiles, y entre ellos la formación de una grande iglesia." } }
      }
    ]
  },
  c13_iglesia: {
    lineas: [
      { narracion: true, v: [13, 5, 6], cita: true, mostrar: ["edificio"], enfocar: "edificio" },
      { narracion: true, v: [13, 7, 9], cita: true, sonido: "tension" },
      {
        eleccion: [
          {
            t: "Reconocer el oro y la plata como su fuerza.",
            ef: { fe: 1 },
            sigue: [{ narracion: true, t: "Lo entiendes: no es la fe lo que la sostiene, sino las alabanzas del mundo." }]
          },
          {
            t: "Apartarte de sus puertas.",
            ef: { obediencia: 1 },
            sigue: [{ narracion: true, t: "Te apartas del edificio y de su música." }]
          },
          {
            t: "Recordar a los santos que mata.",
            ef: { amor: 1 },
            sigue: [{ narracion: true, t: "Piensas en los que mueren por su fe, y tu corazón se entristece." }]
          }
        ]
      },
      {
        narracion: true,
        t: "El diablo es el fundador de esa iglesia.",
        ocultar: ["edificio"],
        ef: { diario: { ref: "1 Nefi 13:5-9", texto: "Nefi ve la grande y abominable iglesia, fundada por el diablo, que mata a los santos de Dios y se gloría del oro, la plata y las sedas del mundo." } }
      }
    ]
  },
  c13_aguas: {
    lineas: [
      { narracion: true, v: [13, 10, 12], cita: true, sonido: "agua" },
      { narracion: true, v: [13, 13, 15], cita: true },
      { narracion: true, v: [13, 16, 19], cita: true, sonido: "campana" },
      {
        narracion: true,
        t: "Un hombre cruza las muchas aguas, y el Espíritu de Dios obra sobre los gentiles.",
        ef: { diario: { ref: "1 Nefi 13:10-19", texto: "Nefi ve las muchas aguas que separan a los gentiles de la posteridad de sus hermanos, y a un hombre que cruza esas aguas con el Espíritu de Dios." } }
      }
    ]
  },
  c13_libro: {
    lineas: [
      { narracion: true, v: [13, 20, 22], cita: true, enfocar: "libro" },
      { narracion: true, v: [13, 23, 25], cita: true, sonido: "escribir" },
      {
        eleccion: [
          {
            t: "Preguntar de dónde viene el libro.",
            ef: { fe: 1 },
            sigue: [{ narracion: true, t: "El ángel te lo dice: proviene de la boca de un judío, y contiene el evangelio." }]
          },
          {
            t: "Leer el libro con atención.",
            ef: { obediencia: 1 },
            sigue: [{ narracion: true, t: "Te inclinas sobre el libro y lees. Es la historia de un pueblo, escrita con la mano de Dios." }]
          },
          {
            t: "Desear que tu familia lo leyera.",
            ef: { amor: 1 },
            sigue: [{ narracion: true, t: "Piensas en tu padre, que daría su vida por estas palabras." }]
          }
        ]
      },
      {
        narracion: true,
        t: "El libro que ves entre los gentiles salió de la boca de un judío.",
        ef: { diario: { ref: "1 Nefi 13:20-25", texto: "Nefi ve un libro entre los gentiles, que proviene de la boca de un judío y contiene la historia de la creación y de los profetas." } }
      }
    ]
  },
  c13_plenitud: {
    lineas: [
      { narracion: true, v: [13, 26, 28], cita: true },
      { narracion: true, v: [13, 29, 32], cita: true, sonido: "tension" },
      {
        eleccion: [
          {
            t: "Preguntar si el libro se ha perdido para siempre.",
            ef: { fe: 1 },
            sigue: [{ narracion: true, t: "El ángel te dice que no: los gentiles no permanecerán siempre en esa ceguedad." }]
          },
          {
            t: "Guardar la promesa del Señor.",
            ef: { obediencia: 1 },
            sigue: [{ narracion: true, t: "Guardas la promesa: el Cordero será misericordioso con los gentiles." }]
          },
          {
            t: "Sentir el dolor de los que no conocen el evangelio.",
            ef: { amor: 1 },
            sigue: [{ narracion: true, t: "Sientes el dolor de los que caminan a ciegas, y deseas que vean." }]
          }
        ]
      },
      {
        narracion: true,
        t: "Del libro se han quitado cosas claras y de gran valor, pero el Señor no abandonará a los gentiles.",
        ef: { diario: { ref: "1 Nefi 13:26-32", texto: "Nefi ve que la grande y abominable iglesia quita del libro cosas claras y de gran valor, y que el Señor no permitirá que los gentiles permanezcan siempre en esa ceguedad." } }
      }
    ]
  },
  c13_restauracion: {
    lineas: [
      { narracion: true, v: [13, 33, 36], cita: true, sonido: "campana" },
      { narracion: true, v: [13, 37, 39], cita: true },
      { narracion: true, v: [13, 40, 42], cita: true, sonido: "voz" },
      {
        narracion: true,
        t: "El Cordero se manifestará a todas las naciones, y los últimos anales establecerán la verdad de los primeros.",
        ef: { diario: { ref: "1 Nefi 13:33-42", texto: "Nefi ve que el Cordero se manifestará a la posteridad de sus hermanos, que se escribirá su evangelio y que los últimos anales establecerán la verdad de los primeros." } }
      }
    ]
  },

  // ---------- Capítulo 14: las dos iglesias ----------
  c14_gentiles: {
    lineas: [
      { narracion: true, v: [14, 1, 2], cita: true, enfocar: "angel" },
      { narracion: true, v: [14, 3, 4], cita: true },
      { narracion: true, v: [14, 5, 6], cita: true, sonido: "tension" },
      {
        eleccion: [
          {
            t: "Pedir que los gentiles se arrepientan.",
            ef: { amor: 1 },
            sigue: [{ narracion: true, t: "Lo pides en tu corazón: que ablanden el corazón y no rechacen al Cordero." }]
          },
          {
            t: "Aferrarte a la promesa del Señor.",
            ef: { fe: 1 },
            sigue: [{ narracion: true, t: "Si escuchan al Cordero, serán contados entre la posteridad de tu padre." }]
          },
          {
            t: "Escribir la advertencia para los tuyos.",
            ef: { obediencia: 1 },
            sigue: [{ narracion: true, t: "Sabes que tendrás que escribirla: «¡Ay de los gentiles, si endurecen sus corazones!»" }]
          }
        ]
      },
      {
        narracion: true,
        t: "Si los gentiles escuchan al Cordero, serán contados entre la posteridad de tu padre.",
        ef: { diario: { ref: "1 Nefi 14:1-6", texto: "Nefi ve que si los gentiles escuchan al Cordero serán contados entre la posteridad de su padre, y que si endurecen sus corazones les sobrevendrá el mal." } }
      }
    ]
  },
  c14_obra: {
    lineas: [
      { narracion: true, v: [14, 7], cita: true, sonido: "campana" },
      { narracion: true, v: [14, 8], cita: true },
      {
        eleccion: [
          {
            t: "Preguntar cómo será esa obra.",
            ef: { fe: 1 },
            sigue: [{ narracion: true, t: "El ángel te dice que será una obra grande y maravillosa, y que nadie la podrá destruir." }]
          },
          {
            t: "Escribir lo que has visto.",
            ef: { obediencia: 1 },
            sigue: [{ narracion: true, t: "Escribes: el Señor hará una obra grande y maravillosa entre los hijos de los hombres." }]
          },
          {
            t: "Deseas que tus hijos la vean.",
            ef: { amor: 1 },
            sigue: [{ narracion: true, t: "Piensas en los hijos que tendrás, que vivirán cuando esa obra se cumpla." }]
          }
        ]
      },
      {
        narracion: true,
        t: "El Señor hará una obra grande y maravillosa entre los hijos de los hombres.",
        ef: { diario: { ref: "1 Nefi 14:7-8", texto: "Nefi ve que el Señor hará una obra grande y maravillosa entre los hijos de los hombres, y que el Padre se acordará de los convenios con la casa de Israel." } }
      }
    ]
  },
  c14_dosiglesias: {
    lineas: [
      { narracion: true, v: [14, 9], cita: true },
      { narracion: true, v: [14, 10], cita: true, mostrar: ["edificio"], enfocar: "edificio" },
      { narracion: true, v: [14, 11, 13], cita: true, sonido: "tension" },
      {
        eleccion: [
          {
            t: "Preguntar cuál es la iglesia del Cordero.",
            ef: { fe: 1 },
            sigue: [{ narracion: true, t: "Es la que guarda los mandamientos y no tiene por fuerza el número, sino la fe." }]
          },
          {
            t: "Apartarte de la ramera de toda la tierra.",
            ef: { obediencia: 1 },
            sigue: [{ narracion: true, t: "Te apartas de ella y de sus muchas aguas." }]
          },
          {
            t: "Compadecer a los que siguen el engaño.",
            ef: { amor: 1 },
            sigue: [{ narracion: true, t: "Sientes compasión por los que siguen el engaño, y deseas que se arrepientan." }]
          }
        ]
      },
      {
        narracion: true,
        t: "No hay más que dos iglesias: la del Cordero de Dios y la del diablo.",
        ocultar: ["edificio"],
        ef: { diario: { ref: "1 Nefi 14:9-13", texto: "Nefi ve que no hay más que dos iglesias, la del Cordero de Dios y la del diablo, y que la ramera de toda la tierra se asienta sobre muchas aguas." } }
      }
    ]
  },
  c14_ira: {
    lineas: [
      { narracion: true, v: [14, 14, 15], cita: true },
      { narracion: true, v: [14, 16, 17], cita: true, sonido: "tension" },
      {
        narracion: true,
        t: "La ira de Dios se derrama sobre la grande y abominable iglesia.",
        ef: { diario: { ref: "1 Nefi 14:14-17", texto: "Nefi ve que el poder del Cordero desciende sobre los santos y que la ira de Dios se derrama sobre la grande y abominable iglesia, con guerras y rumores de guerras." } }
      }
    ]
  },
  c14_juan: {
    lineas: [
      { narracion: true, v: [14, 18, 20], cita: true, mostrar: ["juan"], enfocar: "juan" },
      { narracion: true, v: [14, 21, 23], cita: true },
      { narracion: true, v: [14, 24, 27], cita: true, sonido: "escribir" },
      {
        narracion: true,
        t: "El nombre del apóstol del Cordero era Juan.",
        ocultar: ["juan"],
        ef: { diario: { ref: "1 Nefi 14:18-27", texto: "Nefi ve a un hombre vestido con un manto blanco, uno de los doce apóstoles del Cordero, cuyo nombre era Juan, que escribirá el resto de estas cosas." } }
      }
    ]
  },
  c14_testimonio: {
    lineas: [
      { narracion: true, v: [14, 28], cita: true },
      { narracion: true, v: [14, 29], cita: true, sonido: "campana" },
      { narracion: true, v: [14, 30], cita: true },
      {
        eleccion: [
          {
            t: "Dar testimonio de lo que has visto.",
            ef: { fe: 2 },
            sigue: [{ narracion: true, t: "Lo dices en voz alta: viste las cosas que tu padre vio, y el ángel del Señor te las hizo saber." }]
          },
          {
            t: "Escribir solo lo que se te permite.",
            ef: { obediencia: 2 },
            sigue: [{ narracion: true, t: "Escribes lo que se te ha mandado, y callas lo que se te ha prohibido." }]
          },
          {
            t: "Agradecer que tu padre lo vio antes que tú.",
            ef: { amor: 1 },
            sigue: [{ narracion: true, t: "Agradeces que tu padre haya visto lo mismo, y que no estés solo en esto." }]
          }
        ]
      },
      {
        narracion: true,
        t: "Cesas de hablar de las cosas que viste cuando fuiste llevado en el Espíritu.",
        ef: { diario: { ref: "1 Nefi 14:28-30", texto: "Nefi da testimonio de que vio las cosas que su padre vio, y que se le prohíbe escribir el resto." } }
      }
    ]
  },

  // ---------- Capítulo 15: el olivo y la barra ----------
  c15_vuelta: {
    lineas: [
      { narracion: true, t: "Vuelves a la tienda de tu padre. Todo sigue igual, pero tú ya no eres el mismo.", fundido: true },
      { narracion: true, v: [15, 1], cita: true },
      { narracion: true, v: [15, 2, 3], cita: true },
      { narracion: true, v: [15, 4, 5], cita: true, sonido: "tension" },
      {
        narracion: true,
        t: "Tus hermanos disputan entre sí. A ti te toca escucharlos.",
        ef: { diario: { ref: "1 Nefi 15:1-5", texto: "Nefi vuelve a la tienda de su padre, apesadumbrado por la dureza de sus hermanos, que disputan sobre las cosas que Lehi les ha hablado." } }
      }
    ]
  },
  c15_disputa: {
    lineas: [
      { narracion: true, v: [15, 6, 7], cita: true, enfocar: "laman" },
      { q: "laman", t: "No podemos comprender las palabras de nuestro padre sobre las ramas naturales del olivo." },
      { narracion: true, v: [15, 8, 9], cita: true },
      { narracion: true, v: [15, 10, 11], cita: true, sonido: "tension" },
      {
        eleccion: [
          {
            t: "«¿Habéis preguntado al Señor?»",
            ef: { fe: 1 },
            sigue: [{ narracion: true, t: "Se lo preguntas, y ellos callan. No han orado, porque no creen que el Señor les hable." }]
          },
          {
            t: "Explicarles con paciencia.",
            ef: { amor: 1 },
            sigue: [{ narracion: true, t: "Les hablas despacio, como a un niño que no entiende. Algunos escuchan." }]
          },
          {
            t: "Advertirles del peligro de endurecer el corazón.",
            ef: { obediencia: 1 },
            sigue: [{ narracion: true, t: "Les adviertes: si endurecen el corazón, el Señor no les dará a conocer sus misterios." }]
          }
        ]
      },
      {
        narracion: true,
        t: "Tus hermanos no han perguntado al Señor, y por eso no comprenden.",
        ef: { diario: { ref: "1 Nefi 15:6-11", texto: "Nefi pregunta a sus hermanos si han consultado al Señor, y les recuerda que si no endurecen el corazón y piden con fe, el Espíritu Santo les Manifestará la verdad." } }
      }
    ]
  },
  c15_olivo: {
    lineas: [
      { narracion: true, v: [15, 12, 13], cita: true },
      { narracion: true, v: [15, 14, 16], cita: true, sonido: "campana" },
      { narracion: true, v: [15, 17, 20], cita: true },
      {
        eleccion: [
          {
            t: "Explicar el injerto con una rama de olivo.",
            ef: { fe: 1 },
            sigue: [{ narracion: true, t: "Lo explicas con las manos: la rama, el injerto, el fruto. Es obra de Dios." }]
          },
          {
            t: "Repetirles las palabras de Isaías.",
            ef: { obediencia: 1 },
            sigue: [{ narracion: true, t: "Les repites las palabras de Isaías, y ellos escuchan en silencio." }]
          },
          {
            t: "Decirles que la promesa es también para ellos.",
            ef: { amor: 1 },
            sigue: [{ narracion: true, t: "Les dices que la promesa no es solo para ti: es para toda la casa de Israel, y también para ellos." }]
          }
        ]
      },
      {
        narracion: true,
        t: "La casa de Israel fue comparada a un olivo, y sus ramas serán injertadas de nuevo.",
        ef: { diario: { ref: "1 Nefi 15:12-20", texto: "Nefi explica a sus hermanos el olivo: las ramas naturales serán injertadas por medio de la plenitud del evangelio, y el resto de la posteridad sabrá que es de la casa de Israel." } }
      }
    ]
  },
  c15_barra: {
    lineas: [
      { narracion: true, v: [15, 21, 22], cita: true },
      { narracion: true, v: [15, 23, 25], cita: true, sonido: "campana" },
      { narracion: true, v: [15, 26, 30], cita: true, sonido: "agua" },
      {
        eleccion: [
          {
            t: "«La barra de hierro es la palabra de Dios.»",
            ef: { obediencia: 2 },
            sigue: [{ narracion: true, t: "Lo dices con toda el alma: quien oye la palabra de Dios y se aferra a ella no perece." }]
          },
          {
            t: "Explicarles qué es el río.",
            ef: { fe: 1 },
            sigue: [{ narracion: true, t: "El agua que tu padre vio es la inmundicia, el abismo que separa del árbol de la vida." }]
          },
          {
            t: "Pedirles que se aferren a la barra.",
            ef: { amor: 1 },
            sigue: [{ narracion: true, t: "Les pides, con el corazón partido, que se aferren a la barra y no se suelten." }]
          }
        ]
      },
      {
        narracion: true,
        t: "La barra de hierro es la palabra de Dios, y el río es la inmundicia que separa a los inicuos del árbol.",
        ef: { diario: { ref: "1 Nefi 15:21-30", texto: "Nefi explica a sus hermanos que la barra de hierro es la palabra de Dios, y que el río de agua representa la inmundicia y el abismo que separa a los inicuos del árbol de la vida." } }
      }
    ]
  },
  c15_abismo: {
    lineas: [
      { narracion: true, v: [15, 31, 33], cita: true },
      { narracion: true, v: [15, 34, 36], cita: true, sonido: "tinieblas" },
      {
        eleccion: [
          {
            t: "Advertirles del infierno.",
            ef: { obediencia: 1 },
            sigue: [{ narracion: true, t: "Les adviertes: el reino de Dios no es inmundo, y ninguna cosa impura puede entrar en él." }]
          },
          {
            t: "Pedir al Señor que ablande sus corazones.",
            ef: { fe: 1 },
            sigue: [{ narracion: true, t: "Oras por ellos en silencio, como lo has hecho desde niño." }]
          },
          {
            t: "Abrazar a tus hermanos.",
            ef: { amor: 2 },
            sigue: [{ narracion: true, t: "Los abrazas. No te rechazan del todo." }]
          }
        ]
      },
      {
        narracion: true,
        t: "Los malos son desechados de entre los justos, y también de aquel árbol de la vida.",
        ef: { diario: { ref: "1 Nefi 15:31-36", texto: "Nefi explica que el abismo representa el infierno preparado para los inicuos, y que ninguna cosa impura puede entrar en el reino de Dios." } }
      }
    ]
  },

  // ---------- Capítulo 16: la Liahona y el arco ----------
  c16_bodas: {
    lineas: [
      { narracion: true, v: [16, 1, 2], cita: true },
      { narracion: true, v: [16, 3, 5], cita: true },
      { narracion: true, v: [16, 6, 8], cita: true },
      { narracion: true, t: "Tus hermanos se han humillado. Tú tomas por esposa a una hija de Ismael, y ellos a las otras." },
      {
        narracion: true,
        t: "La familia crece antes de partir.",
        ef: { diario: { ref: "1 Nefi 16:1-8", texto: "Los hermanos de Nefi se humillan ante el Señor, y Nefi y sus hermanos se casan con las hijas de Ismael." } }
      }
    ]
  },
  c16_esfera: {
    lineas: [
      { narracion: true, v: [16, 9], cita: true, sonido: "voz" },
      { narracion: true, v: [16, 10], cita: true, sonido: "liahona", ef: { objeto: "liahona" } },
      { narracion: true, v: [16, 11, 12], cita: true },
      {
        eleccion: [
          {
            t: "Mirar la esfera con atención.",
            ef: { fe: 1 },
            sigue: [{ narracion: true, t: "La esfera es de bronce, y en ella hay dos agujas. Señala el camino que el Señor ha preparado." }]
          },
          {
            t: "Recoger todo lo que hay que llevar.",
            ef: { obediencia: 1 },
            sigue: [{ narracion: true, t: "Recoges las provisiones que el Señor no ha prohibido, y lo dejas todo ordenado." }]
          },
          {
            t: "Despedirse del valle donde habéis vivido.",
            ef: { amor: 1 },
            sigue: [{ narracion: true, t: "Miras el río, el altar y el huerto. Ha sido vuestro hogar durante mucho tiempo." }]
          }
        ]
      },
      {
        narracion: true,
        t: "La Liahona señala el camino.",
        ef: { diario: { ref: "1 Nefi 16:9-12", texto: "El Señor habla a Lehi de noche y, a la mañana siguiente, aparece una esfera de bronce en la entrada de la tienda: la Liahona, que los guiará por el desierto." } }
      }
    ]
  },
  c16_partida: {
    lineas: [
      { narracion: true, v: [16, 13], cita: true, sonido: "amanecer" },
      { narracion: true, v: [16, 14, 15], cita: true },
      { narracion: true, v: [16, 16, 17], cita: true, sonido: "liahona" },
      {
        eleccion: [
          {
            t: "Seguir las indicaciones de la esfera.",
            ef: { obediencia: 2 },
            sigue: [{ narracion: true, t: "La esfera os dirige por los parajes más fértiles del desierto. La seguís sin dudar." }]
          },
          {
            t: "Dar gracias por el camino.",
            ef: { fe: 1 },
            sigue: [{ narracion: true, t: "Das gracias: el Señor no os ha dejado solos en la arena." }]
          },
          {
            t: "Ayudar a los más pequeños y a los mayores.",
            ef: { amor: 1 },
            sigue: [{ narracion: true, t: "Cargas con los fardos de los niños y de los abuelos. Nadie se queda atrás." }]
          }
        ]
      },
      {
        narracion: true,
        t: "Seguís las indicaciones de la esfera por los parajes más fértiles del desierto.",
        ef: { diario: { ref: "1 Nefi 16:13-17", texto: "La familia parte más allá del río Lamán y sigue las indicaciones de la esfera, que los dirige por los parajes más fértiles del desierto." } }
      }
    ]
  },
  c16_arco: {
    lineas: [
      { narracion: true, v: [16, 18], cita: true, sonido: "tension" },
      { narracion: true, v: [16, 19, 20], cita: true },
      { narracion: true, v: [16, 21, 22], cita: true },
      {
        eleccion: [
          {
            t: "Afligirte con tus hermanos.",
            ef: { amor: 1 },
            sigue: [{ narracion: true, t: "Te afliges con ellos, porque sabes lo que es el hambre." }]
          },
          {
            t: "No murmurar contra el Señor.",
            ef: { fe: 1 },
            sigue: [{ narracion: true, t: "Callas. Sabes que el Señor no los ha abandonado." }]
          },
          {
            t: "Buscar madera para hacer un arco nuevo.",
            ef: { obediencia: 1 },
            sigue: [{ narracion: true, t: "Te pones en marcha: un arco de madera y una flecha de un palo recto." }]
          }
        ]
      },
      {
        narracion: true,
        t: "Tu arco de acero fino se ha roto, y las familias vuelven sin alimento.",
        ef: { diario: { ref: "1 Nefi 16:18-22", texto: "Nefi rompe su arco de acero fino y las familias sufren hambre; Lamán, Lemuel y los hijos de Ismael murmuran." } }
      }
    ]
  },
  c16_arconuevo: {
    lineas: [
      { narracion: true, v: [16, 23], cita: true, sonido: "madera" },
      { narracion: true, v: [16, 24, 25], cita: true, sonido: "voz" },
      {
        eleccion: [
          {
            t: "Armarte con el arco y la flecha.",
            ef: { obediencia: 1 },
            sigue: [{ narracion: true, t: "Te armas con el arco de madera y una flecha de palo. Es poco, pero es lo que tienes." }]
          },
          {
            t: "Pedir al Señor que bendiga tu trabajo.",
            ef: { fe: 1 },
            sigue: [{ narracion: true, t: "Pides al Señor que bendiga tus manos, y el Señor responde a tu padre." }]
          },
          {
            t: "Repartir la poca comida que queda.",
            ef: { amor: 1 },
            sigue: [{ narracion: true, t: "Repartes lo poco que queda entre los niños y los enfermos." }]
          }
        ]
      },
      {
        narracion: true,
        t: "Haces un arco de madera y una flecha de un palo recto.",
        ef: { objeto: "arco", diario: { ref: "1 Nefi 16:23-25", texto: "Nefi hace un arco de madera y una flecha de un palo recto, y el Señor reprende a Lehi por haber murmurado." } }
      }
    ]
  },
  c16_cima: {
    lineas: [
      { narracion: true, v: [16, 26, 27], cita: true, sonido: "liahona" },
      { narracion: true, v: [16, 28, 29], cita: true },
      { narracion: true, v: [16, 30, 31], cita: true, sonido: "tension" },
      { narracion: true, v: [16, 32], cita: true },
      {
        eleccion: [
          {
            t: "Bajar la caza y repartirla.",
            ef: { amor: 1 },
            sigue: [{ narracion: true, t: "Bajas con los animales que has cazado y los repartes entre las familias. Todos comen." }]
          },
          {
            t: "Dar gracias al Señor por el alimento.",
            ef: { fe: 1 },
            sigue: [{ narracion: true, t: "Das gracias. El Señor ha proveído otra vez." }]
          },
          {
            t: "Volver a la esfera y leer lo que escribe.",
            ef: { obediencia: 1 },
            sigue: [{ narracion: true, t: "Vuelves a la esfera. La escritura nueva es fácil de leer, y os da entendimiento." }]
          }
        ]
      },
      {
        narracion: true,
        t: "Subes a la cima de la montaña, como indica la esfera, y cazas para las familias.",
        ef: { diario: { ref: "1 Nefi 16:26-32", texto: "Nefi ve que las agujas de la esfera funcionan de acuerdo con la fe y la diligencia, sube a la cima de la montaña y caza para su familia." } }
      }
    ]
  },
  c16_nahom: {
    lineas: [
      { narracion: true, v: [16, 33, 34], cita: true },
      { narracion: true, v: [16, 35, 36], cita: true, sonido: "tension" },
      { narracion: true, v: [16, 37, 38], cita: true },
      { narracion: true, v: [16, 39], cita: true, sonido: "voz" },
      {
        eleccion: [
          {
            t: "Consolar a las hijas de Ismael.",
            ef: { amor: 2 },
            sigue: [{ narracion: true, t: "Lloras con ellas. No hay palabras, pero estás ahí." }]
          },
          {
            t: "No responder a la amenaza.",
            ef: { obediencia: 1 },
            sigue: [{ narracion: true, t: "Callas. El Señor está con vosotros, y la voz del Señor los amonesta." }]
          },
          {
            t: "Confiar en que el Señor los protegerá.",
            ef: { fe: 1 },
            sigue: [{ narracion: true, t: "Sabes que el Señor no los abandonará, aunque ellos quieran volver a Jerusalén." }]
          }
        ]
      },
      {
        narracion: true,
        t: "Ismael muere en Nahom, y sus hijas se lamentan. El Señor está con vosotros.",
        ef: { diario: { ref: "1 Nefi 16:33-39", texto: "Muere Ismael en Nahom, sus hijas se lamentan y Lamán y los hijos de Ismael quieren volver a Jerusalén; la voz del Señor los amonesta." } }
      }
    ]
  },

  // La labor del capitulo 16: el arco de madera y la flecha.
  c16_talar: {
    lineas: [
      { narracion: true, t: "El arco de acero se ha roto. Hay que hacer otro de madera, y la flecha de un palo recto.", ref: "1 Nefi 16:15" }
    ]
  },
  c16_talar_exito: {
    lineas: [
      { narracion: true, t: "El arco nuevo queda tenso y la flecha, recta. Ya se puede cazar.", ef: { fe: 1 } }
    ]
  },
  c16_talar_fallo: {
    lineas: [
      { narracion: true, t: "El hacha se ha resbalado y la madera se ha partido. Otra vez." }
    ]
  },

  // La labor del capitulo 16: la caza para dar de comer a las familias.
  c16_cazar: {
    lineas: [
      { narracion: true, t: "Las familias tienen hambre. Sal a cazar, y no espantes la presa.", ref: "1 Nefi 16:1" }
    ]
  },
  c16_cazar_exito: {
    lineas: [
      { narracion: true, t: "La caza ha sido buena: la familia tendrá qué comer.", ef: { fe: 1 } }
    ]
  },
  c16_cazar_fallo: {
    lineas: [
      { narracion: true, t: "La presa se ha escapado y la flecha se ha ido al aire. Vuelve a intentarlo." }
    ]
  },

  // ---------- Capítulo 17: el barco ----------
  c17_abundancia: {
    lineas: [
      { narracion: true, v: [17, 1, 2], cita: true, sonido: "olas" },
      { narracion: true, v: [17, 3, 4], cita: true },
      { narracion: true, v: [17, 5, 6], cita: true },
      {
        eleccion: [
          {
            t: "Dar gracias por llegar al mar.",
            ef: { fe: 1 },
            sigue: [{ narracion: true, t: "Das gracias. Ocho años de desierto, y el Señor los ha llevado hasta aquí." }]
          },
          {
            t: "Plantar las tiendas junto al mar.",
            ef: { obediencia: 1 },
            sigue: [{ narracion: true, t: "Plantas las tiendas a orillas del mar, como el Señor lo ha mandado." }]
          },
          {
            t: "Repartir la fruta y la miel silvestre.",
            ef: { amor: 1 },
            sigue: [{ narracion: true, t: "Repartes la fruta y la miel entre los niños. Comen hasta saciarse por primera vez." }]
          }
        ]
      },
      {
        narracion: true,
        t: "Después de ocho años en el desierto, llegáis a la tierra de Abundancia.",
        ef: { diario: { ref: "1 Nefi 17:1-6", texto: "La familia viaja ocho años por el desierto y llega a la tierra de Abundancia, a orillas del mar, donde planta sus tiendas." } }
      }
    ]
  },
  c17_mandato: {
    lineas: [
      { narracion: true, v: [17, 7], cita: true, sonido: "voz" },
      { narracion: true, v: [17, 8], cita: true, sonido: "campana" },
      { narracion: true, v: [17, 9, 10], cita: true },
      {
        eleccion: [
          {
            t: "«Señor, ¿a dónde debo ir para encontrar el mineral?»",
            ef: { obediencia: 1 },
            sigue: [{ narracion: true, t: "Lo preguntas, y el Señor te dice a dónde ir. Nunca te deja sin respuesta." }]
          },
          {
            t: "Aceptar el mandato sin dudar.",
            ef: { fe: 2 },
            sigue: [{ narracion: true, t: "Aceptas. No sabes cómo se construye un barco, pero sabes quién te lo mostrará." }]
          },
          {
            t: "Pensar en tu familia, que cruzará el mar.",
            ef: { amor: 1 },
            sigue: [{ narracion: true, t: "Piensas en tu familia, y en la tierra que los espera al otro lado." }]
          }
        ]
      },
      {
        narracion: true,
        t: "El Señor te manda construir un barco según la manera que él te mostrará.",
        ef: { diario: { ref: "1 Nefi 17:7-10", texto: "El Señor manda a Nefi construir un barco según la manera que él le mostrará, y le indica dónde encontrar el mineral para hacer herramientas." } }
      }
    ]
  },
  c17_fuelle: {
    lineas: [
      { narracion: true, v: [17, 11], cita: true, sonido: "tension" },
      { narracion: true, v: [17, 12, 13], cita: true },
      { narracion: true, v: [17, 14, 16], cita: true, sonido: "madera" },
      {
        eleccion: [
          {
            t: "Trabajar sin descanso en las herramientas.",
            ef: { obediencia: 2 },
            sigue: [{ narracion: true, t: "Trabajas día y noche. El metal fundido de la roca se convierte en herramientas." }]
          },
          {
            t: "Agradecer que el Señor sea vuestra luz.",
            ef: { fe: 1 },
            sigue: [{ narracion: true, t: "Agradeces: el Señor ha sido vuestra luz en el desierto, y lo será en el mar." }]
          },
          {
            t: "Enseñar a los jóvenes el oficio.",
            ef: { amor: 1 },
            sigue: [{ narracion: true, t: "Enseñas a los jóvenes a fundir y a forjar. El saber no se pierde si se comparte." }]
          }
        ]
      },
      {
        narracion: true,
        t: "Haces un fuelle con pieles de animales y herramientas con el metal que fundes de la roca.",
        ef: { diario: { ref: "1 Nefi 17:11-16", texto: "Nefi hace un fuelle con pieles de animales para avivar el fuego y fabrica herramientas con el metal que funde de la roca." } }
      },
      {
        narracion: true,
        t: "Con las herramientas en la mano, el Señor te muestra la manera de construir el barco y te pide que empieces a trabajar en él.",
        mostrar: ["barco"],
        sonido: "madera"
      }
    ]
  },
  c17_murmuracion: {
    lineas: [
      { narracion: true, v: [17, 17, 18], cita: true, enfocar: "laman" },
      { narracion: true, v: [17, 19, 21], cita: true, sonido: "tension" },
      { narracion: true, v: [17, 22], cita: true },
      {
        eleccion: [
          {
            t: "Afligirte por la dureza de sus corazones.",
            ef: { amor: 1 },
            sigue: [{ narracion: true, t: "Te afliges. No es el trabajo lo que te duele, sino su incredulidad." }]
          },
          {
            t: "Seguir construyendo.",
            ef: { obediencia: 1 },
            sigue: [{ narracion: true, t: "Vuelves al barco. El Señor te ha mandado, y eso basta." }]
          },
          {
            t: "Responder con la palabra de Dios.",
            ef: { fe: 1 },
            sigue: [{ narracion: true, t: "Les respondes con las Escrituras: el Señor estima a toda carne igual." }]
          }
        ]
      },
      {
        narracion: true,
        t: "Tus hermanos murmuran contra ti y no quieren trabajar.",
        ef: { diario: { ref: "1 Nefi 17:17-22", texto: "Los hermanos de Nefi murmuran contra él, no quieren trabajar y no creen que sea capaz de construir un barco." } }
      }
    ]
  },
  c17_moises: {
    lineas: [
      { narracion: true, v: [17, 23, 25], cita: true },
      { narracion: true, v: [17, 26, 29], cita: true, sonido: "campana" },
      { narracion: true, v: [17, 30, 35], cita: true },
      { narracion: true, v: [17, 36, 41], cita: true },
      { narracion: true, v: [17, 42, 47], cita: true, sonido: "tension" },
      {
        eleccion: [
          {
            t: "«El Señor estima a toda carne igual.»",
            ef: { fe: 1 },
            sigue: [{ narracion: true, t: "Lo dices con fuerza: el que es justo es favorecido de Dios, sea de la nación que sea." }]
          },
          {
            t: "Recordarles el mar Rojo y el maná.",
            ef: { obediencia: 1 },
            sigue: [{ narracion: true, t: "Les recuerdas el mar Rojo, el maná y la roca que dio agua. El Señor siempre abre camino." }]
          },
          {
            t: "Decirles que tu alma se parte por ellos.",
            ef: { amor: 2 },
            sigue: [{ narracion: true, t: "Se lo dices con el corazón roto: temes que sean desechados." }]
          }
        ]
      },
      {
        narracion: true,
        t: "Les hablas de Moisés y del poder de Dios, y tus hermanos se enojan contigo.",
        ef: { diario: { ref: "1 Nefi 17:23-47", texto: "Nefi recuerda a sus hermanos la salida de Egipto, el maná y la roca que dio agua, y les dice que el Señor estima a toda carne igual; ellos se enojan y quieren arrojarlo al mar." } }
      }
    ]
  },
  c17_mano: {
    lineas: [
      { narracion: true, v: [17, 48], cita: true, sonido: "tension" },
      { narracion: true, v: [17, 49, 51], cita: true },
      { narracion: true, v: [17, 52], cita: true },
      { narracion: true, v: [17, 53, 54], cita: true, sonido: "campana" },
      { narracion: true, v: [17, 55], cita: true, sonido: "madera" },
      {
        eleccion: [
          {
            t: "Extender la mano con fe.",
            ef: { fe: 2 },
            sigue: [{ narracion: true, t: "Extiendes la mano. El Señor los sacude, y no se consumen delante de ti." }]
          },
          {
            t: "No guardarles rencor.",
            ef: { amor: 2 },
            sigue: [{ narracion: true, t: "No les guardas rencor. Son tus hermanos." }]
          },
          {
            t: "Volver al trabajo del barco.",
            ef: { obediencia: 1 },
            sigue: [{ narracion: true, t: "Vuelves al astillero. Ahora tus hermanos trabajan contigo." }]
          }
        ]
      },
      {
        narracion: true,
        t: "Tus hermanos dicen: «Sabemos con certeza que el Señor está contigo».",
        mostrar: ["barcoTerminado"],
        ocultar: ["barco"],
        ef: { objeto: "barco", diario: { ref: "1 Nefi 17:48-55", texto: "Nefi extiende su mano hacia sus hermanos y el Señor los sacude; ellos reconocen que el Señor está con él y adoran al Señor." } }
      }
    ]
  },

  // Las labores del capitulo 17: el mineral de la mina y las velas del barco.
  c17_minar: {
    lineas: [
      { narracion: true, t: "La veta corre por debajo de la roca. Hay que saber el camino antes de bajar el pico.", ref: "1 Nefi 17:17" }
    ]
  },
  c17_minar_exito: {
    lineas: [
      { narracion: true, t: "Has bajado el mineral que hace falta para las herramientas: hierro, cobre y acero.", ef: { fe: 1 } }
    ]
  },
  c17_minar_fallo: {
    lineas: [
      { narracion: true, t: "El pico se ha dado contra la piedra. La veta se ha perdido." }
    ]
  },
  c17_coser: {
    lineas: [
      { narracion: true, t: "Las velas del barco hay que coserlas. Una puntada mal puesta y la lona se abre con el oleaje.", ref: "1 Nefi 17:8" }
    ]
  },
  c17_coser_exito: {
    lineas: [
      { narracion: true, t: "Las velas quedan cosidas y firmes. El barco podrá zarpar cuando el Señor lo mande.", ef: { fe: 1 } }
    ]
  },
  c17_coser_fallo: {
    lineas: [
      { narracion: true, t: "La costura se ha abierto. La vela se ha rajado." }
    ]
  },

  // ---------- Capítulo 18: la travesía ----------
  c18_construccion: {
    lineas: [
      { narracion: true, t: "El barco está en la arena, con la proa al mar. Es más grande de lo que parecía." },
      { narracion: true, v: [18, 1], cita: true, sonido: "madera" },
      { narracion: true, v: [18, 2], cita: true },
      { narracion: true, v: [18, 3], cita: true, sonido: "voz" },
      { narracion: true, v: [18, 4], cita: true },
      {
        eleccion: [
          {
            t: "Mirar el barco terminado.",
            ef: { fe: 1 },
            sigue: [{ narracion: true, t: "Lo miras. No se parece a ningún barco que hayas visto, pero es bueno, y tus hermanos lo saben." }]
          },
          {
            t: "Subir al monte a orar.",
            ef: { obediencia: 1 },
            sigue: [{ narracion: true, t: "Subes al monte, como lo has hecho tantas veces, y el Señor te manifiesta grandes cosas." }]
          },
          {
            t: "Llamar a tu familia para que se preparen.",
            ef: { amor: 1 },
            sigue: [
              {
                narracion: true,
                t: "Los llamas a todos. Se juntan en la orilla, con sus fardos y sus niños, y se quedan mirando el barco. Pero nadie sube a bordo: la orden del Señor no ha llegado."
              }
            ]
          }
        ]
      },
      {
        narracion: true,
        t: "El barco está terminado, conforme a la palabra del Señor.",
        ef: { diario: { ref: "1 Nefi 18:1-4", texto: "Nefi y sus hermanos labran los maderos, y el Señor le muestra cómo construir el barco; cuando está acabado, sus hermanos ven que es bueno." } }
      }
    ]
  },
  c18_embarque: {
    lineas: [
      { narracion: true, v: [18, 5], cita: true, sonido: "voz" },
      {
        narracion: true,
        t: "Y suben todos. Lehi con Saria; los hermanos con sus mujeres; los hijos de Ismael con su madre; Zoram; y Jacob y José, los pequeños, en brazos. Los fardos, la miel y las semillas quedan cargados en la cubierta.",
        ref: "1 Nefi 18:6",
        // De la orilla se van al barco: en la cubierta apareceran al zarpar.
        ocultar: ABARCAN
      },
      {
        narracion: true,
        t: "La proa del barco queda en la arena, con la vela recogida. Todavía no se ha movido: nadie suelta las amarras hasta que lo mande el Señor.",
        ref: "1 Nefi 18:6"
      },
      {
        narracion: true,
        t: "Toda la familia está en el barco, con las provisiones y las semillas.",
        ef: { diario: { ref: "1 Nefi 18:5-6", texto: "La voz del Señor manda a la familia levantarse y entrar en el barco, con todas sus cargas y Jacob y José, los hijos de Lehi." } }
      }
    ]
  },
  // La zarpada: el barco ya esta en el mar, con toda la familia a bordo.
  c18_zarpa: {
    lineas: [
      { narracion: true, v: [18, 7], cita: true },
      { narracion: true, v: [18, 8], cita: true, sonido: "olas" },
      {
        eleccion: [
          {
            t: "Cuidar de Jacob y de José, que son pequeños.",
            ef: { amor: 2 },
            sigue: [{ narracion: true, t: "Los acomodas junto a tu madre. Son demasiado pequeños para este viaje, y necesitan todo el cuidado." }]
          },
          {
            t: "Revisar las provisiones.",
            ef: { obediencia: 1 },
            sigue: [{ narracion: true, t: "Revisas la fruta, la carne y la miel. Está todo en orden." }]
          },
          {
            t: "Mirar el mar abierto.",
            ef: { fe: 1 },
            sigue: [{ narracion: true, t: "Miras el mar. No se ve la otra orilla, pero el Señor sí la ve." }]
          }
        ]
      },
      {
        narracion: true,
        t: "El viento os empuja. La tierra prometida queda al otro lado del mar, y el barco va hacia ella.",
        ef: { diario: { ref: "1 Nefi 18:6-8", texto: "Toda la familia embarca con sus provisiones y con Jacob y José, los hijos de Lehi; y el viento los lleva hacia la tierra prometida." } }
      }
    ]
  },
  c18_rebelion: {
    lineas: [
      { narracion: true, v: [18, 9], cita: true, sonido: "tension" },
      { narracion: true, v: [18, 10], cita: true },
      { narracion: true, v: [18, 11], cita: true, sonido: "cadenas" },
      { narracion: true, v: [18, 12], cita: true },
      {
        eleccion: [
          {
            t: "No murmurar contra el Señor.",
            ef: { obediencia: 2 },
            sigue: [{ narracion: true, t: "No murmuras. Sabes que el Señor lo permite, y que él sabe por qué." }]
          },
          {
            t: "Orar en silencio, atado como estás.",
            ef: { fe: 2 },
            sigue: [{ narracion: true, t: "Oras en silencio. Nadie te ve, pero el Señor te oye." }]
          },
          {
            t: "Pensar en tu familia, que te necesita.",
            ef: { amor: 1 },
            sigue: [{ narracion: true, t: "Piensas en Jacob y en José, que lloran, y en tu madre, que no sabe qué hacer." }]
          }
        ]
      },
      {
        narracion: true,
        t: "Lamán y Lemuel te atan con cuerdas, y la brújula deja de funcionar.",
        ef: { diario: { ref: "1 Nefi 18:9-12", texto: "Lamán y Lemuel atan a Nefi con cuerdas y lo maltratan; la brújula que el Señor había preparado deja de funcionar." } }
      }
    ]
  },
  c18_tempestad: {
    lineas: [
      { narracion: true, v: [18, 13], cita: true, sonido: "tormenta" },
      { narracion: true, v: [18, 14, 15], cita: true, sonido: "tormenta" },
      {
        eleccion: [
          {
            t: "Aguantar el embate sin perder la fe.",
            ef: { fe: 1 },
            sigue: [{ narracion: true, t: "El barco se sacude como una cáscara. Aguantas." }]
          },
          {
            t: "No culpar a tus hermanos.",
            ef: { amor: 1 },
            sigue: [{ narracion: true, t: "No los culpas. Sabes que el Señor los perdonará si se arrepienten." }]
          },
          {
            t: "Seguir orando.",
            ef: { obediencia: 1 },
            sigue: [{ narracion: true, t: "Sigues orando. Es lo único que puedes hacer." }]
          }
        ]
      },
      {
        narracion: true,
        t: "Se desata una fuerte tempestad, y estáis a punto de ser tragados por el mar.",
        ef: { diario: { ref: "1 Nefi 18:13-15", texto: "Al no funcionar la brújula, se desata una fuerte tempestad y la familia está a punto de ser tragada por el mar." } }
      }
    ]
  },
  // El reto de la tempestad: olas y rayos contra el barco.
  c18_tempestad_reto: {
    lineas: [
      { narracion: true, t: "Las olas se levantan sobre el barco y caen los rayos. Aguantad hasta el amanecer.", ef: { diario: { ref: "1 Nefi 18:12-16", texto: "En la travesía, una tempestad con rayos y olas enormes sacudió el barco, y la familia hubo de aferrarse a la barra de hierro hasta el amanecer." } } }
    ]
  },
  c18_tempestad_exito: {
    lineas: [
      { narracion: true, t: "El barco resiste el embate. El mar os arrastra, pero no os hunde." }
    ]
  },
  c18_tempestad_fallo: {
    lineas: [
      { narracion: true, t: "El mar se cierra sobre el barco. Vuelve a intentarlo." }
    ]
  },
  c18_oracion: {
    lineas: [
      { narracion: true, v: [18, 16], cita: true, sonido: "campana" },
      { narracion: true, v: [18, 17, 18], cita: true, sonido: "tension" },
      { narracion: true, v: [18, 19, 20], cita: true },
      {
        eleccion: [
          {
            t: "Alabar al Señor todo el día.",
            ef: { fe: 2 },
            sigue: [{ narracion: true, t: "Lo alabas. Atado, sin poder moverte, tu voz es lo único que te queda, y la usas para alabarlo." }]
          },
          {
            t: "No murmurar de tus aflicciones.",
            ef: { obediencia: 2 },
            sigue: [{ narracion: true, t: "No murmuras. El Señor lo ve, y te sostiene." }]
          },
          {
            t: "Pedir por Jacob y por José.",
            ef: { amor: 1 },
            sigue: [{ narracion: true, t: "Pides por los pequeños, que se acongojan sin entender nada." }]
          }
        ]
      },
      {
        narracion: true,
        t: "Acudes a tu Dios y lo alabas todo el día, y no murmuras contra el Señor.",
        ef: { diario: { ref: "1 Nefi 18:16-20", texto: "Atado, Nefi acude a su Dios y lo alaba todo el día; Jacob y José se acongojan, y el poder de Dios amenaza destruirlos." } }
      }
    ]
  },
  c18_liberacion: {
    lineas: [
      { narracion: true, v: [18, 21], cita: true, sonido: "desatado" },
      { narracion: true, v: [18, 22], cita: true, sonido: "liahona" },
      {
        eleccion: [
          {
            t: "Tomar la brújula y dirigir el barco.",
            ef: { obediencia: 2 },
            sigue: [{ narracion: true, t: "Tomas la brújula. Funciona a tu deseo, y diriges el barco a la tierra prometida." }]
          },
          {
            t: "Perdonar a tus hermanos.",
            ef: { amor: 2 },
            sigue: [{ narracion: true, t: "Los perdonas. No hay otra manera de seguir adelante." }]
          },
          {
            t: "Dar gracias por la liberación.",
            ef: { fe: 1 },
            sigue: [{ narracion: true, t: "Das gracias: el Señor los ha librado de las profundidades del mar." }]
          }
        ]
      },
      {
        narracion: true,
        t: "Te sueltan, tomas la brújula y diriges el barco hacia la tierra prometida.",
        ef: { diario: { ref: "1 Nefi 18:20-22", texto: "Al ver que perecerían, los hermanos sueltan a Nefi; él toma la brújula, que funciona conforme a sus deseos, y dirige el barco hacia la tierra prometida." } }
      }
    ]
  },
  c18_llegada: {
    lineas: [
      { narracion: true, v: [18, 23], cita: true, sonido: "olas" },
      { narracion: true, v: [18, 24], cita: true },
      { narracion: true, v: [18, 25], cita: true, sonido: "amanecer" },
      {
        eleccion: [
          {
            t: "Bajar a tierra y besar el suelo.",
            ef: { amor: 1 },
            sigue: [{ narracion: true, t: "Bajas a tierra y pones la mano en el suelo. Es la tierra que el Señor les ha dado." }]
          },
          {
            t: "Sembrar las semillas que trajisteis.",
            ef: { obediencia: 1 },
            sigue: [{ narracion: true, t: "Sembráis todas las semillas que trajisteis. La tierra es buena, y el Señor la ha preparado." }]
          },
          {
            t: "Dar gracias por haber llegado.",
            ef: { fe: 2 },
            sigue: [{ narracion: true, t: "Das gracias. El Señor ha cumplido su promesa: los ha llevado a la tierra prometida." }]
          }
        ]
      },
      {
        narracion: true,
        t: "Habéis llegado a la tierra prometida.",
        ef: { diario: { ref: "1 Nefi 18:23-25", texto: "Después de navegar muchos días, la familia llega a la tierra prometida, donde cultivan la tierra, plantan sus semillas y encuentran animales de toda especie y minerales." } }
      }
    ]
  },

  // ---------- Los capitulos 19 y 20: las planchas y la viña del Señor ----------

  // El mandato de escribir: las planchas de bronce del ministerio.
  c19_planchas: {
    lineas: [
      { narracion: true, t: "En la explanada del tabernáculo huele a bronce. Sobre el altar, unas planchas y el punzón." },
      { narracion: true, v: [19, 1], cita: true },
      { narracion: true, t: "El Señor no te pide un registro de guerras, sino el ministerio y las profecías.", ref: "1 Nefi 19:3-5" },
      { narracion: true, t: "Y hay una parte que te pesa: la de Jerusalén, que has visto con tus propios ojos.", ref: "1 Nefi 19:20" },
      {
        eleccion: [
          {
            t: "Empezar por la historia de tu padre.",
            ef: { fe: 1 },
            sigue: [
              { narracion: true, t: "Empiezas por el principio: la visión de Lehi, el libro y la promesa de salir." },
              { narracion: true, t: "Lo escribes despacio, con el pulso quieto de quien sabe que lo que escribe lo leerán otros.", ref: "1 Nefi 19:2" }
            ]
          },
          {
            t: "Grabar primero el ministerio y las profecías, como te mandan.",
            ef: { obediencia: 1 },
            sigue: [
              { narracion: true, t: "Tocas el metal con el punzón y grabas lo primero, sin añadir nada." },
              { narracion: true, t: "Las letras quedan hundidas en el bronce. Lo primero que se escribe no se puede perder." }
            ]
          },
          {
            t: "Preguntar a tu padre cómo se soportan estas cosas.",
            ef: { amor: 1 },
            sigue: [
              { q: "lehi", t: "Hijo, no las soportamos: las escribimos. El Señor no te ha dado una tarea fácil, sino una tarea que se sostiene con la obediencia." },
              { narracion: true, t: "Le das las gracias. Desde hoy entiendes por qué su voz se endurecía." }
            ]
          }
        ]
      },
      { narracion: true, t: "Al caer la tarde, las planchas quedan cubiertas de polvo de bronce.", ef: { diario: { ref: "1 Nefi 19:1-5", texto: "Nefi hace unas planchas de metal para grabar la historia de su pueblo, el ministerio y las profecías.", sonido: "escribir" } } }
    ]
  },
  // El altar: dos juegos de planchas, la historia y el ministerio.
  c19_altar: {
    lineas: [
      { narracion: true, t: "El altar está frío. Sobre la piedra, las planchas recién hechas y el buril." },
      { narracion: true, v: [19, 3], cita: true },
      { narracion: true, t: "Hacen falta dos juegos: la historia y las guerras, y el ministerio y las profecías.", ref: "1 Nefi 19:4" },
      { q: "lehi", t: "Escribe lo sagrado, hijo, y deja lo demás. Si yerras, erraron también los antiguos, pero no escribas por vanidad: escribe por lo que el Señor te ha confiado." },
      { narracion: true, t: "Guardas el buril con cuidado. Lo que hoy grabas tú será lo que lean tus hijos.", ref: "1 Nefi 19:5-6" },
      { narracion: true, t: "Los dos juegos quedan listos, y el bronce empieza a llevar la memoria del pueblo.", ef: { diario: { ref: "1 Nefi 19:3-4", texto: "Nefi prepara dos juegos de planchas: uno para la historia del pueblo y otro para el ministerio y las profecías.", sonido: "escribir" } } }
    ]
  },
  // El árbol de la vida: la señal de su muerte.
  c19_arbol: {
    lineas: [
      { narracion: true, t: "El árbol de la vida se alza en la ladera. Su tronco es fuerte y las hojas brillan como metal pulido." },
      { narracion: true, v: [19, 10], cita: true },
      { narracion: true, t: "La señal es esa: el Señor visitará a su pueblo con su voz, y con truenos y fuego a otros.", ref: "1 Nefi 19:11-12" },
      { q: "juan", t: "Nefi, lo que vi en el libro era mayor que una vida. Era una muerte y una resurrección, y una señal para las islas del mar." },
      {
        eleccion: [
          {
            t: "Pedirle a Juan que te cuente lo que vio.",
            ef: { fe: 1 },
            sigue: [
              { narracion: true, t: "Juan te lo cuenta despacio: un cordero manso, una cruz, los muertos de pie." },
              { narracion: true, t: "Y luego añade una cosa que no esperabas: que el Cordero caminaba delante, solo." }
            ]
          },
          {
            t: "Callar y mirar el árbol en silencio.",
            ef: { obediencia: 1 },
            sigue: [
              { narracion: true, t: "Te quedas quieto junto al tronco. El viento mueve las hojas: es un bosque lleno de gente." },
              { narracion: true, t: "La visión se queda grabada. No la entiendes todavía, y por eso mismo no se te va." }
            ]
          },
          {
            t: "Escribir la señal tal y como la has visto.",
            ef: { amor: 1 },
            sigue: [
              { narracion: true, t: "Escribes sin adornarlo, para los que están en la cautividad.", ref: "1 Nefi 19:18-19" }
            ]
          }
        ]
      },
      { narracion: true, t: "Bajo el árbol, el bronce guarda la primera noticia de su muerte.", ef: { diario: { ref: "1 Nefi 19:10-12", texto: "Nefi escribe la señal de la muerte del Mesías: tres días de tinieblas, truenos y montañas que se levantan.", sonido: "escribir" } } }
    ]
  },
  // La lectura a los hermanos: Isaías comparado con ellos.
  c19_lectura: {
    lineas: [
      { narracion: true, t: "Tus hermanos se han sentado en círculo sobre la tierra. En el centro, las planchas abiertas." },
      { narracion: true, v: [19, 22], cita: true },
      { narracion: true, t: "Les lees lo de Moisés y lo de Isaías, y comparáis las Escrituras entre vosotros.", ref: "1 Nefi 19:23" },
      { narracion: true, v: [19, 24], cita: true },
      { q: "sam", t: "Hermano, ¿qué quiere decir que somos una rama que ha sido desgajada?" },
      { q: "nefi", t: "Que sois un resto que guarda la promesa, aunque el mundo os ha echado de su casa. Comparad las Escrituras con vosotros mismos y tendréis esperanza, como vuestros hermanos de quienes habéis sido separados." },
      { narracion: true, t: "Y Sam asiente despacio. Aquella tarde nadie se marcha hasta que se acaba la lectura.", ef: { diario: { ref: "1 Nefi 19:22-24", texto: "Nefi lee a sus hermanos lo que está grabado en las planchas de bronce y les pide que comparen las Escrituras con ellos mismos.", sonido: "escribir" } } }
    ]
  },
  // La conversación con Lehi: los convenios que el Señor no olvida.
  c19_lehi: {
    lineas: [
      { narracion: true, t: "Tu padre se acerca despacio. El pelo más blanco, las manos temblorosas, la voz firme." },
      { q: "lehi", t: "Has tomado las planchas del ministerio. Eso es lo que el Señor me dijo que harías, y lo que hicieron los antiguos profetas antes de ti." },
      { narracion: true, v: [19, 15], cita: true },
      { q: "lehi", t: "El Señor no olvida sus convenios. Algún día los de Jerusalén dejarán de apartar el corazón, y entonces él se acordará de su pueblo." },
      { q: "nefi", t: "¿Y qué será de nosotros, padre?" },
      { q: "lehi", t: "Que de ti hablen. Escríbelo, hijo, y escríbelo hasta que se cumpla: de una generación a otra, de un profeta a otro, hasta que recibas mandamientos nuevos del Señor." },
      { narracion: true, t: "Te pone la mano en el hombro. La mano le tiembla, pero el gesto es el de siempre.", ref: "1 Nefi 19:4", ef: { fe: 1, diario: { ref: "1 Nefi 19:15-16", texto: "Lehi recuerda a Nefi que el Señor se acordará de los convenios con la casa de Israel, y que las planchas se pasarán de generación en generación." } } }
    ]
  },
  // Las montañas que se levantarán.
  c19_montanas: {
    lineas: [
      { narracion: true, t: "Al norte, más allá de la loma, la tierra se rompe en riscos y canteras." },
      { narracion: true, v: [19, 12], cita: true },
      { narracion: true, t: "Los reyes de las islas del mar, pueblos que aún no sabes nombrar. Gritarán por el Espíritu." },
      {
        eleccion: [
          {
            t: "Escribir la profecía tal como la has visto.",
            ef: { obediencia: 1 },
            sigue: [
              { narracion: true, t: "Escribes la hendidura y el gemido de los reyes, sin arreglar nada." }
            ]
          },
          {
            t: "Subir hasta el risco más alto y mirar hacia las islas.",
            ef: { fe: 1 },
            sigue: [
              { narracion: true, t: "Desde el risco se ve el mar, y más allá, una raya de tierra: las islas de Isaías.", ref: "1 Nefi 19:16" }
            ]
          },
          {
            t: "Volver con tu padre y contárselo.",
            ef: { amor: 1 },
            sigue: [
              { narracion: true, t: "Bajas corriendo a contárselo. Tu padre asiente: los antiguos profetas vieron lo mismo." }
            ]
          }
        ]
      },
      { narracion: true, t: "La tierra tiembla bajo tus pies. No es un temblor: es una promesa, y tú la has escrito.", ef: { diario: { ref: "1 Nefi 19:11-12", texto: "Nefi escribe la profecía de las montañas que se levantarán y de las rocas de la tierra que se henderán." } } }
    ]
  },
  // Las cumbres: la recogida de las cuatro partes de la tierra.
  c19_cumbres: {
    lineas: [
      { narracion: true, t: "Desde la cumbre se ve la tierra prometida, el mar al sur y las islas al otro lado." },
      { narracion: true, v: [19, 16], cita: true },
      { narracion: true, v: [19, 17], cita: true },
      { q: "juan", t: "Cuatro partes de la tierra, dice el profeta. Y ninguna de ellas está lejos, si el Señor ha de recoger a su pueblo." },
      { narracion: true, t: "Escribes hasta que se acaba la luz. La montaña se queda con la tinta húmeda.", ref: "1 Nefi 19:21", ef: { fe: 1, diario: { ref: "1 Nefi 19:16-17", texto: "Nefi escribe que el Señor recogerá a los de la casa de Israel de las cuatro partes de la tierra y que toda la tierra verá su salvación." } } }
    ]
  },

  // ---------- El capitulo 20: la viña del Señor ----------
  c20_fuente: {
    lineas: [
      { narracion: true, t: "La fuente brota entre las rocas con el agua tan clara que se ve el fondo." },
      { narracion: true, v: [20, 21], cita: true },
      { narracion: true, t: "Esa es la voz del Señor a los que saca del cautiverio: agua donde no la había.", ref: "1 Nefi 20:17-18" },
      {
        eleccion: [
          {
            t: "Beber de la fuente.",
            ef: { fe: 1 },
            sigue: [
              { narracion: true, t: "El agua está fría y sabe a piedra. Bebe despacio, y algo dentro de ti afloja." }
            ]
          },
          {
            t: "Llenar la vasija para la familia.",
            ef: { amor: 1 },
            sigue: [
              { narracion: true, t: "Llenas la vasija y la tapas con un paño mojado. Pan, agua y una promesa." }
            ]
          },
          {
            t: "Buscar la grieta por donde sale el agua.",
            ef: { obediencia: 1 },
            sigue: [
              { narracion: true, t: "Levantas las piedras. El agua no empuja: sale. Como la palabra del Señor." }
            ]
          }
        ]
      },
      { narracion: true, t: "Dejas la fuente llena y el odre al lado, para el que tenga sed.", ef: { diario: { ref: "1 Nefi 20:21", texto: "En la viña del Señor hay una fuente que brota de la roca, como las aguas que el Señor dio a su pueblo en el desierto." } } }
    ]
  },
  // La torre: el Señor que es el primero y el postrero.
  c20_torre: {
    lineas: [
      { narracion: true, t: "La torre de la viña se alza sobre la ladera. Desde arriba se ve la plantación, fila tras fila." },
      { narracion: true, v: [20, 12], cita: true },
      { narracion: true, t: "Y antes te dijo por qué: por obstinado, de tendón de hierro y frente de bronce.", ref: "1 Nefi 20:4-5, 10" },
      { q: "apostol1", t: "El Señor no deja a su gente como está. La limpia en el horno de la aflicción para que su nombre, y no el del mundo, sea el que se glorie." },
      { narracion: true, t: "En la torre hay una hornilla apagada y un cuenco de barro. Aquí se vigilaba la viña." },
      { narracion: true, t: "Desde la torre se ve el mar al fondo, y la tierra que el Señor dio a tu padre.", ef: { diario: { ref: "1 Nefi 20:4-10", texto: "Nefi escribe que el Señor purifica a su pueblo en el horno de la aflicción, aunque sea de cerviz de hierro.", sonido: "escribir" } } }
    ]
  },
  // El lagar: el nombre que no ha de ser raído.
  c20_lagar: {
    lineas: [
      { narracion: true, t: "El lagar está junto a la prensa. El mosto correrá por la piedra como sangre." },
      { narracion: true, v: [20, 19], cita: true },
      { narracion: true, t: "La viña no se salva sola: la podan, la riegan y la vendorean. El pueblo, igual." },
      { narracion: true, v: [20, 20], cita: true },
      { q: "nefi", t: "¿Ha de ser nuestro el canto, o el de los que todavía no nos oyen?" },
      { q: "lehi", t: "El canto es vuestro, hijo. A los que no nos oyen les llegará el día en que sea tarde, y su canto ya no les servirá de nada.", ref: "1 Nefi 20:20" },
      { narracion: true, t: "Lavas la piedra del lagar y te quedas un rato mirando la prensa, pensando en la uva que falta.", ef: { diario: { ref: "1 Nefi 20:19-20", texto: "Nefi escribe que el Señor redimió a Jacob y que su nombre no ha de ser cortado ni raído de su presencia." } } }
    ]
  },
  // La sentencia: no hay paz para los inicuos.
  c20_sentencia: {
    lineas: [
      { narracion: true, t: "Al pie de la torre hay una explanada de piedra. Es donde se dicta la sentencia sobre la viña." },
      { narracion: true, v: [20, 22], cita: true },
      { narracion: true, t: "No hay paz para los inicuos. Ni en la viña, ni en la tierra, ni en la casa." },
      {
        eleccion: [
          {
            t: "Preguntar por qué el Señor difiere su ira.",
            ef: { fe: 1 },
            sigue: [
              { narracion: true, t: "La respuesta está escrita: por causa de su nombre, para que su honra no se dé a otro.", ref: "1 Nefi 20:9-11" }
            ]
          },
          {
            t: "Volver a las hileras y quitar las malezas.",
            ef: { obediencia: 1 },
            sigue: [
              { narracion: true, t: "Arrancas las malas hierbas. Es un trabajo sin final, y por eso el Señor habla de él." }
            ]
          },
          {
            t: "Buscar a tu madre y a Sam para que te ayuden.",
            ef: { amor: 1 },
            sigue: [
              { narracion: true, t: "Tu madre y Sam se quedan sin aliento, y las hileras se acaban antes." }
            ]
          }
        ]
      },
      { narracion: true, t: "La sentencia está escrita. Y en la sentencia hay, para los que la oyen, una promesa escondida.", ef: { diario: { ref: "1 Nefi 20:22", texto: "Nefi escribe que, aun después de todo lo que el Señor ha hecho, no hay paz para los inicuos." } } }
    ]
  },
  // Los doce apóstoles en la ladera.
  c20_apostoles: {
    lineas: [
      { narracion: true, t: "En la ladera, los doce sentados en fila, como en la visión. No hablan: esperan." },
      { narracion: true, v: [20, 6], cita: true },
      { narracion: true, t: "Ellos no escriben: escuchan y lo guardan. Lo de los gentiles también les llega.", ref: "1 Nefi 20:6-8" },
      { q: "apostol2", t: "Nefi, Nosotros ya tenemos nuestro camino. Lo nuestro es dar testimonio." },
      { q: "nefi", t: "Lo que el Señor os ha dado: que seáis sus testigos en las islas del mar, donde aún no ha llegado nuestra voz." },
      { narracion: true, t: "El apóstol asiente. Se levanta, se sacude la tierra de la tunica, y vuelve a sentarse a esperar.", ef: { diario: { ref: "1 Nefi 20:6-8", texto: "El Señor promete poner a su siervo por luz de los gentiles, y los doce apóstoles esperan el testimonio que les toca." } } }
    ]
  },
  // La viña misma: el horno de la aflicción.
  c20_vina: {
    lineas: [
      { narracion: true, t: "Las hileras suben y bajan con la ladera. El fruto todavía está verde, y el mosto todavía no corre." },
      { narracion: true, v: [20, 10], cita: true },
      { narracion: true, v: [20, 9], cita: true },
      { narracion: true, t: "El Señor no te ha escogido por ser mejor: te ha escogido después de la aflicción.", ref: "1 Nefi 20:9-11" },
      {
        eleccion: [
          {
            t: "Trabajar la viña un día entero.",
            ef: { obediencia: 1 },
            sigue: [
              { narracion: true, t: "Poda, liga, riega. Cuando cae el sol te duelen los hombros y la viña está mejor que antes." }
            ]
          },
          {
            t: "Preguntar a tu padre por qué el Señor difiere su ira.",
            ef: { fe: 1 },
            sigue: [
              { q: "lehi", t: "Porque su nombre vale más que nuestra impaciencia, hijo. Y porque un pueblo que no ha aprendido a esperar no ha aprendido a ser suyo." }
            ]
          },
          {
            t: "Traer a tu madre a ver la viña.",
            ef: { amor: 1 },
            sigue: [
              { narracion: true, t: "Tu madre sube mirando las hileras. De esta tierra no se hace una promesa; al revés, sí." }
            ]
          }
        ]
      },
      { narracion: true, t: "Escribes el resto con el sol alto: te he purificado, te he escogido.", ef: { diario: { ref: "1 Nefi 20:9-10", texto: "El Señor dice que ha purificado a su siervo y lo ha escogido en el horno de la aflicción." } } }
    ]
  },

  // ---------- Los capitulos 21 y 22: las islas del mar y el significado ----------

  // La isla: el Señor llama a las islas.
  c21_isla: {
    lineas: [
      { narracion: true, t: "La isla es pequeña: arena, matorral y una roca en la bruma. Al otro lado, la tierra prometida." },
      { narracion: true, v: [21, 1], cita: true },
      { narracion: true, v: [21, 3], cita: true },
      { narracion: true, t: "No es una carta para un pueblo: es un encargo para las islas del mar y los pueblos lejanos.", ref: "1 Nefi 21:1, 21:6-8" },
      {
        eleccion: [
          {
            t: "Buscar señales de otros pueblos entre las piedras del claro.",
            ef: { fe: 1 },
            sigue: [
              { narracion: true, t: "Conchas pulidas, una red secada al sol y una piedra con un dibujo. Alguien más pisó la isla." },
              { narracion: true, t: "Guardas el dibujo. Si el Señor recoge a su pueblo, aquí habrá de llegar alguien.", ref: "1 Nefi 21:16" }
            ]
          },
          {
            t: "Escribir el mandato en la piedra de la orilla.",
            ef: { obediencia: 1 },
            sigue: [
              { narracion: true, t: "Grabas con un punzón de piedra, para que lo lea quien llegue después de ti." }
            ]
          },
          {
            t: "Volver a casa con la familia y contarlo.",
            ef: { amor: 1 },
            sigue: [
              { narracion: true, t: "Sam pregunta si las islas tienen nombre. Tienen uno: las islas del mar." }
            ]
          }
        ]
      },
      { narracion: true, t: "El viento trae olor de sal y de otra tierra. Aquí empieza lo que debes escribir.", ef: { diario: { ref: "1 Nefi 21:1-3", texto: "El Señor llama a las islas del mar y a la casa de Israel, y a su siervo le dice: en ti seré glorificado." } } }
    ]
  },
  // El mar: el que tiene misericordia de ellos los guiará.
  c21_mar: {
    lineas: [
      { narracion: true, t: "El mar se levanta y se calma. Las olas dejan espuma en la arena y luego se la llevan." },
      { narracion: true, v: [21, 10], cita: true },
      { narracion: true, t: "El Señor no solo saca de la cautividad: da de comer, de beber y aparta el sol.", ref: "1 Nefi 21:9-11" },
      { narracion: true, v: [21, 11], cita: true },
      { narracion: true, t: "Y hasta el monte se mueve, si hace falta, para que el camino de su gente sea llano." },
      {
        eleccion: [
          {
            t: "Coger agua del mar y probarla.",
            ef: { fe: 1 },
            sigue: [
              { narracion: true, t: "Es salada. Pero en la grieta de la roca hay una vena dulce: la fuente va al lado." }
            ]
          },
          {
            t: "Recoger leña seca para la noche.",
            ef: { obediencia: 1 },
            sigue: [
              { narracion: true, t: "La madera de la orilla está seca. Con una rama tierna se consigue fuego." }
            ]
          },
          {
            t: "Buscar un lugar alto donde dormir y mirar a los demás.",
            ef: { amor: 1 },
            sigue: [
              { narracion: true, t: "Eliges un sitio donde el viento no llega y lo dejas preparado antes de que oscurezca." }
            ]
          }
        ]
      },
      { narracion: true, t: "La noche cae sobre el agua. Aquí el hambre, la sed y el sol no tienen ya nada que hacer.", ef: { diario: { ref: "1 Nefi 21:9-11", texto: "El Señor promete a los presos de las tinieblas que saldrán, que no tendrán hambre ni sed, y que los guiará a manantiales de aguas." } } }
    ]
  },
  // El claro de las doce piedras: el convenio con el pueblo.
  c21_iglesia: {
    lineas: [
      { narracion: true, t: "En lo alto hay un claro con doce piedras en pie, y entre ellas un paso abierto." },
      { narracion: true, v: [21, 8], cita: true },
      { narracion: true, t: "Te has vuelto convenio: las islas oirán la palabra, y la tierra desolada tendrá dueño.", ref: "1 Nefi 21:8-9" },
      { q: "apostol2", t: "Aquí es donde nos reuniremos. Doce piedras, doce testigos, y el paso abierto para el que llegue de fuera." },
      { q: "nefi", t: "Y el que llegue no tendrá que traer nada, solo escucharlo." },
      { narracion: true, t: "Te sientas entre dos piedras. El sol da de lleno y no hace falta sombra todavía.", ef: { diario: { ref: "1 Nefi 21:8-9", texto: "El Señor conserva a su siervo y lo da por convenio del pueblo, para establecer la tierra y hacer heredar las desoladas heredades." } } }
    ]
  },

  // La tierra de promisión: la tiene grabada en las palmas de las manos.
  c21_promision: {
    lineas: [
      { narracion: true, t: "Al sur, al otro lado del agua, la tierra de promisión. Las colinas bajas hasta la orilla." },
      { narracion: true, v: [21, 16], cita: true },
      { narracion: true, v: [21, 18], cita: true },
      { narracion: true, t: "No estás solo: viene gente, los que el Señor sacó de la cautividad y los que no tienen sitio.", ref: "1 Nefi 21:17-20" },
      { narracion: true, v: [21, 23], cita: true },
      {
        eleccion: [
          {
            t: "Mirar el otro lado del agua hasta que se cierre la luz.",
            ef: { fe: 1 },
            sigue: [
              { narracion: true, t: "La tierra se vuelve gris, luego azul, y al final una línea de oro." }
            ]
          },
          {
            t: "Contar las barcas que hay en la orilla.",
            ef: { obediencia: 1 },
            sigue: [
              { narracion: true, t: "Hay seis barcas de madera, dos remendadas con tablones. Las redes se secan al sol." },
              { narracion: true, t: "Apuntas las cuentas en el canto de una tablilla. Las cifras de un puerto se guardan en la memoria." }
            ]
          },
          {
            t: "Ir a buscar a tu madre para que vea la tierra con sus propios ojos.",
            ef: { amor: 1 },
            sigue: [
              { narracion: true, t: "Tu madre mira un rato largo. Dice que la tierra es buena si por ella se puede dar." }
            ]
          }
        ]
      },
      { narracion: true, t: "A lo lejos, una barca se aleja de la costa. Todavía no trae a nadie, pero ya trae a alguien.", ef: { diario: { ref: "1 Nefi 21:16-18", texto: "El Señor tiene a su pueblo grabado en las palmas de sus manos, y los que fueron arrojados lejos se acercarán de nuevo." } } }
    ]
  },
  // Juan junto al agua.
  c21_juan: {
    lineas: [
      { narracion: true, t: "Juan baja de las piedras y se queda contigo mirando el mar." },
      { q: "juan", t: "Yo vi al Cordero y a los que le siguen. Y vi que su camino era el mismo que el nuestro, solo que por delante iba él." },
      { narracion: true, v: [21, 15], cita: true },
      { q: "nefi", t: "Entonces, ¿cómo cumplimos lo que se nos ha encargado?" },
      { q: "juan", t: "Escribiendo. Lo que el Señor ha grabado en las palmas de sus manos no se pierde por escribirlo: se asegura. Mañana habrá más manos que lo lean." },
      { narracion: true, t: "El agua sube y baja en la roca. En el claro, los doce siguen esperando que los llamen.", ef: { diario: { ref: "1 Nefi 21:15-16", texto: "El Señor dice que nunca olvidará a la casa de Israel, que tiene grabada en las palmas de sus manos." } } }
    ]
  },
  // El apóstol joven: los reyes se levantarán.
  c21_apostol: {
    lineas: [
      { narracion: true, t: "El apóstol más joven sigue mirando el mar. Es el único que no se ha sentado." },
      { q: "apostol1", t: "Escribe, Nephi. Nosotros ya tenemos el testimonio; lo que nos toca es el camino, y el camino pasa por el mar." },
      { narracion: true, v: [21, 7], cita: true },
      { narracion: true, t: "Un día los reyes de la tierra se levantarán ante este Siervo. Por eso hay que escribirlo bien." },
      { q: "nefi", t: "¿Y si no lo leen?" },
      { q: "apostol1", t: "Entonces otro lo leerá por nosotros, como tú lees hoy a Isaías. La palabra no se queda en quien la oyó: busca a quien la necesita." },
      { narracion: true, t: "El apóstol señala el mar. Una naveza con las velas desplegadas: en la proa cabe un pueblo.", ef: { diario: { ref: "1 Nefi 21:6-7", texto: "El Señor pondrá a su siervo por luz de las naciones, y los reyes se levantarán y los príncipes adorarán a causa del Señor que es fiel." } } }
    ]
  },

  // ---------- El capitulo 22: el significado de las profecias ----------

  // La explanada: los hermanos preguntan qué significan estas cosas.
  c22_explanada: {
    lineas: [
      { narracion: true, t: "En la explanada te esperan tus hermanos: Sam, Lemuel y Lamán, los tres juntos." },
      { narracion: true, v: [22, 1], cita: true },
      { narracion: true, v: [22, 2], cita: true },
      { q: "lemuel", t: "¿Y de quién hablan esas cosas, Nefi? ¿De nosotros?" },
      { q: "nefi", t: "De nosotros y de todos los que vendrán después. Lo que está escrito es verdad, y tiene que ver con la carne y con el espíritu a la vez." },
      { narracion: true, t: "Y entonces Lemuel se sienta en el suelo, porque esa respuesta le ha quitado el aire.", ref: "1 Nefi 22:2-3" },
      {
        eleccion: [
          {
            t: "Explicarles lo de la casa de Israel dispersada por todas las naciones.",
            ef: { fe: 1 },
            sigue: [
              { narracion: true, t: "Les cuentas que Jerusalén llevará a cautividad y que las tribus ya están dispersas.", ref: "1 Nefi 22:4-5" },
              { narracion: true, t: "Sam pregunta por qué el Señor se lo cuenta antes de tiempo. Para que se preparen." }
            ]
          },
          {
            t: "Hablar del libro del Cordero y del que lo abre.",
            ef: { obediencia: 1 },
            sigue: [
              { narracion: true, t: "Les hablas del libro final y de la vara de hierro, a la que los justos se agarran.", ref: "1 Nefi 22:29" },
              { narracion: true, t: "Lamán pregunta quién sostiene la vara: el Santo de Israel, que juzga con justicia.", ref: "1 Nefi 22:21" }
            ]
          },
          {
            t: "Contarles lo que has aprendido de tu padre y de tus hermanos.",
            ef: { amor: 1 },
            sigue: [
              { narracion: true, t: "Les cuentas la huida, el barco, la tempestad y el milagro de las ligaduras." }
            ]
          }
        ]
      },
      { narracion: true, t: "Cuando se hace de noche, los tres se van a sus casas. Han entendido lo que pueden, que no es poco.", ef: { diario: { ref: "1 Nefi 22:1-3", texto: "Los hermanos de Nefi le preguntan qué significan las cosas que ha leído, y él les responde que la voz del Espíritu las manifestó al profeta." } } }
    ]
  },
  // La viña vieja: la grande y abominable iglesia.
  c22_vid: {
    lineas: [
      { narracion: true, t: "Una viña vieja cubre la ladera norte. Es la gran vid de las profecías, y sus uvas son casi negras." },
      { narracion: true, v: [22, 13], cita: true },
      { narracion: true, t: "La gran iglesia abominable, la ramera de toda la tierra. Ya escribe su historia en lo que lees.", ref: "1 Nefi 22:13-14" },
      { q: "juan", t: "La que se levanta contra el Cordero acaba cayendo, y grande será su caída." },
      { narracion: true, t: "Mientras habla, un pájaro oscuro se lleva una uva de la parra más alta y echa a volar hacia el sur." }
    ]
  },
  // La vara de hierro: el profeta semejante a Moisés.
  c22_vara: {
    lineas: [
      { narracion: true, t: "Una vara de hierro se alza junto a la explanada, con el brillo frío del metal recién forjado." },
      { narracion: true, v: [22, 20], cita: true },
      { narracion: true, v: [22, 21], cita: true },
      { narracion: true, t: "La vara no se suelta. Por eso los justos se agarran a ella cuando la niebla los ciega: para no caer.", ref: "1 Nefi 22:20-21" },
      {
        eleccion: [
          {
            t: "Aferrarte a la vara con las dos manos.",
            ef: { fe: 1 },
            sigue: [
              { narracion: true, t: "El metal está frío y vibra un poco, como si algo pasara por dentro. No sueltas." }
            ]
          },
          {
            t: "Ensayar en voz alta el mensaje para el pueblo.",
            ef: { obediencia: 1 },
            sigue: [
              { narracion: true, t: "Lo repites tres veces. A la tercera sale limpio: ya no lo repites por rutina." }
            ]
          },
          {
            t: "Volver a la explanada y buscar a tus hermanos.",
            ef: { amor: 1 },
            sigue: [
              { narracion: true, t: "Les lees lo de la vara. Lemuel la mira mucho rato y asiente sin decir nada." }
            ]
          }
        ]
      },
      { narracion: true, t: "La vara de hierro queda ahí, plantada en la tierra, esperando a los que la necesiten.", ef: { diario: { ref: "1 Nefi 22:20-21", texto: "El Señor preparará una vía para su pueblo y levantará un profeta semejante a Moisés, que es el Santo de Israel y juzgará con justicia." } } }
    ]
  },

  // El campo de los muertos: el que no perecerá.
  c22_resucitados: {
    lineas: [
      { narracion: true, t: "En el campo del oeste la tierra está removida. Muchos han sido enterrados aquí." },
      { narracion: true, v: [22, 18], cita: true },
      { narracion: true, v: [22, 19], cita: true },
      { narracion: true, t: "Viene un tiempo de sangre, de fuego y de humo sobre esta tierra." },
      {
        eleccion: [
          {
            t: "Ponerte en el lugar de los que están bajo la tierra.",
            ef: { fe: 1 },
            sigue: [
              { narracion: true, t: "Piensas en los que yacen aquí: los que creyeron y los que no. La tierra no distingue." }
            ]
          },
          {
            t: "Marcar las lápidas para saber cuántas quedan.",
            ef: { obediencia: 1 },
            sigue: [
              { narracion: true, t: "Cuentas las piedras de pie y las ya tumbadas. Es un trabajo largo." }
            ]
          },
          {
            t: "Llevar agua a los que trabajan en el campo.",
            ef: { amor: 1 },
            sigue: [
              { narracion: true, t: "Dejas el cántaro en el borde y beben. Uno te saluda con la cabeza." }
            ]
          }
        ]
      },
      { narracion: true, t: "El viento sopla entre las lápidas. La tierra guarda a todos igual; el Señor, no.", ef: { diario: { ref: "1 Nefi 22:18-19", texto: "Nefi escribe que el tiempo de sangre, fuego y humo vendrá sobre la superficie de la tierra, y que los justos no perecerán." } } }
    ]
  },
  // El templo: el redil, el pastor y el Santo de Israel.
  c22_templo: {
    lineas: [
      { narracion: true, t: "El templo se alza al fondo del llano. Es el único edificio alto, y no tiene puertas." },
      { narracion: true, v: [22, 24], cita: true },
      { narracion: true, v: [22, 25], cita: true },
      { narracion: true, t: "Un redil y un pastor. Y ovejas que lo conocen, que se dejan conducir en vez de tirar de la correa.", ref: "1 Nefi 22:25-26" },
      { q: "apostol3", t: "Yo estuve en la visión, Nefi. Y vi a los que caminaban hacia el redil. No iban arrastrados: iban solos, y sabían a dónde iban." },
      {
        eleccion: [
          {
            t: "Subir los escalones y entrar en el templo.",
            ef: { fe: 1 },
            sigue: [
              { narracion: true, t: "Dentro está vacío y la luz entra por las rendijas. Aquí se predicará un día." }
            ]
          },
          {
            t: "Medir la fachada con pasos, como si ya tuvieras que construirla.",
            ef: { obediencia: 1 },
            sigue: [
              { narracion: true, t: "Dieciocho pasos de ancho, veintidós de fondo. Los números no importan." }
            ]
          },
          {
            t: "Esperar a tus hermanos en la sombra del templo.",
            ef: { amor: 1 },
            sigue: [
              { narracion: true, t: "Llegan los tres juntos, como siempre. Y esta vez se quedan contigo hasta que el sol se pone." }
            ]
          }
        ]
      },
      { narracion: true, t: "Desde los escalones se ve el llano entero, con la vara de hierro brillando a lo lejos.", ef: { diario: { ref: "1 Nefi 22:24-25", texto: "El Santo de Israel ha de reinar con dominio y fuerza, y ha de recoger a sus hijos de las cuatro partes de la tierra y contar sus ovejas." } } }
    ]
  },
  // Juan al pie de la escalera: las últimas palabras de este capítulo.
  c22_juan: {
    lineas: [
      { narracion: true, t: "Juan te espera al pie de la escalera, con el mar a la espalda y el sol ya bajo." },
      { narracion: true, v: [22, 30], cita: true },
      { narracion: true, v: [22, 31], cita: true },
      { q: "juan", t: "Entonces las planchas no son solo para nosotros. Cada generación las recibirá y las llevará adelante, y ninguna se quedará sin leer." },
      { q: "nefi", t: "¿Y si alguno la deja sin leer?" },
      { q: "juan", t: "Habrá otro que la lea. Eso es lo que significan las cuatro partes de la tierra: que la palabra no conoce fronteras." },
      { narracion: true, t: "La luz se va del cielo poco a poco. Y así acaba la historia de Nefi: con una tarea." },
      { narracion: true, t: "Y así es. Amén.", ef: { fe: 1, obediencia: 1, diario: { ref: "1 Nefi 22:30-31", texto: "Nefi escribe que las cosas de las planchas de bronce son verdaderas, y que los que son obedientes y perseveran hasta el fin serán salvos en el postrer día." } } }
    ]
  },

  // ---------- Oraciones opcionales ----------
  oracion_1: {
    lineas: [
      { narracion: true, t: "Te arrodillas y clamas al Señor en silencio.", gesto: { nefi: "arrodillado" } },
      { narracion: true, t: "Una paz serena llena tu corazón. Sabes que el Señor te escucha.", sonido: "campana", ef: { fe: 1 } },
      { narracion: true, t: "Te levantas con más fe.", gesto: { nefi: "quieto" } }
    ]
  },
  oracion_2: {
    lineas: [
      { narracion: true, t: "Te detienes y elevas el corazón al Señor.", gesto: { nefi: "orar" } },
      { narracion: true, t: "Recuerdas las palabras de tu padre: el Señor no deja perecer a los que acuden a él.", ref: "1 Nefi 1:14", sonido: "campana", ef: { fe: 1 } },
      { narracion: true, t: "Sigues tu camino con el ánimo más firme.", gesto: { nefi: "quieto" } }
    ]
  },
  // La misma oración, pero de rodillas: en los valles, Nefi se hinca para orar.
  oracion_3: {
    lineas: [
      { narracion: true, t: "Te arrodillas y elevas el corazón al Señor.", gesto: { nefi: "arrodillado" } },
      { narracion: true, t: "Recuerdas las palabras de tu padre: el Señor no deja perecer a los que acuden a él.", ref: "1 Nefi 1:14", sonido: "campana", ef: { fe: 1 } },
      { narracion: true, t: "Te levantas con el ánimo más firme.", gesto: { nefi: "quieto" } }
    ]
  },
  // La labor del capitulo 18: mantener la derrota en la travesia.
  c18_remar: {
    lineas: [
      { narracion: true, t: "El viento os lleva mar adentro, pero el oleaje empuja. Agarra el timón y mantened la derrota.", ref: "1 Nefi 18:6-8" }
    ]
  },
  c18_remar_exito: {
    lineas: [
      { narracion: true, t: "El barco ha seguido la derrota y nadie se ha mareado.", ef: { fe: 1 } }
    ]
  },
  c18_remar_fallo: {
    lineas: [
      { narracion: true, t: "El barco se ha ido de rumbo y ha escorado. Enderezad la proa." }
    ]
  },

  // El objeto del capitulo 1: monedas.
  c1_objeto: {
    lineas: [
      { narracion: true, t: "El saquito de las monedas sigue donde lo dejaron, junto a la puerta de la casa." },
      { narracion: true, t: "Tu padre lo mira un momento y lo deja ahí: no nos han dado nada, pero tampoco nos han quitado nada.", ef: { fe: 1 } }
    ]
  },

  // El objeto del capitulo 2: semillas.
  c2_objeto: {
    lineas: [
      { narracion: true, t: "El odre de las semillas está a la orilla del agua, donde levantaron el altar." },
      { narracion: true, t: "Dentro hay semillas de toda especie. Con ellas, un huerto es posible.", ef: { fe: 1 } }
    ]
  },

  // El objeto del capitulo 3: llave.
  c3_objeto: {
    lineas: [
      { narracion: true, t: "La llave de la casa de Labán está en la oquedad, entre las piedras." },
      { narracion: true, t: "Sirve para una casa que ya no es vuestra. Aun así, la guardas.", ef: { fe: 1 } }
    ]
  },

  // El objeto del capitulo 4: espada.
  c4_objeto: {
    lineas: [
      { narracion: true, t: "La espada de Labán está donde estaba el tesoro, junto a la roca." },
      { narracion: true, t: "Nefi se la ciñe. El peso del acero va con el peso de la muerte.", ef: { fe: 1 } }
    ]
  },

  // El objeto del capitulo 5: semillas todas.
  c5_objeto: {
    lineas: [
      { narracion: true, t: "Las semillas de toda especie están en los montoncitos del huerto." },
      { narracion: true, t: "Tu padre las cuenta una a una, como se cuenta lo que se ha de sembrar.", ef: { fe: 1 } }
    ]
  },

  // El objeto del capitulo 6: punzon.
  c6_objeto: {
    lineas: [
      { narracion: true, t: "El punzón de escribir está junto al atril, donde se grabaron las planchas." },
      { narracion: true, t: "Con él, las planchas dejan de ser solo metal y empiezan a ser historia.", ef: { fe: 1 } }
    ]
  },

  // El objeto del capitulo 7: ligaduras.
  c7_objeto: {
    lineas: [
      { narracion: true, t: "El cordel cortado está donde te ataron, en el desierto." },
      { narracion: true, t: "Las cuerdas se soltaron solas. Nadie las cortó.", ef: { fe: 1 } }
    ]
  },

  // El objeto del capitulo 8: fruto.
  c8_objeto: {
    lineas: [
      { narracion: true, t: "El fruto del árbol de la vida cuelga de la rama que da al manantial." },
      { narracion: true, t: "Está tibio todavía, como el agua que mana al pie del árbol.", ef: { fe: 1 } }
    ]
  },

  // El objeto del capitulo 9: ascendencia.
  c9_objeto: {
    lineas: [
      { narracion: true, t: "El rollo de la ascendencia está junto al atril, donde se copia el linaje." },
      { narracion: true, t: "En el están los antepasados: Abraham, Isaac, Jacob y su posteridad.", ef: { fe: 1 } }
    ]
  },

  // El objeto del capitulo 10: aceituna.
  c10_objeto: {
    lineas: [
      { narracion: true, t: "La aceituna está en el olivo, junto al altar." },
      { narracion: true, t: "Tu padre dice que una casa es como un olivo, y que el olivo puede sanar.", ef: { fe: 1 } }
    ]
  },

  // El objeto del capitulo 11: vara.
  c11_objeto: {
    lineas: [
      { narracion: true, t: "La vara de hierro está en la orilla del río de la visión." },
      { narracion: true, t: "El ángel te la da: la vara que sostiene a los que se quedan firmes.", ef: { fe: 1 } }
    ]
  },

  // El objeto del capitulo 12: piedra nombre.
  c12_objeto: {
    lineas: [
      { narracion: true, t: "La piedra con el nombre está al borde del camino." },
      { narracion: true, t: "El nombre es Nephihah: los que cantan el nombre son los que la llaman.", ef: { fe: 1 } }
    ]
  },

  // El objeto del capitulo 13: libro.
  c13_objeto: {
    lineas: [
      { narracion: true, t: "El libro de los gentiles está donde el judío lo sacaba de su pecho." },
      { narracion: true, t: "Lo que se guarda en ese libro es para los gentiles.", ef: { fe: 1 } }
    ]
  },

  // El objeto del capitulo 14: estandarte.
  c14_objeto: {
    lineas: [
      { narracion: true, t: "El estandarte de la gran iglesia está a la orilla de las muchas aguas." },
      { narracion: true, t: "Debajo de él hay quienes no conocen al Cordero.", ef: { fe: 1 } }
    ]
  },

  // El objeto del capitulo 15: barra.
  c15_objeto: {
    lineas: [
      { narracion: true, t: "La barra de hierro está donde el olivo da la sombra." },
      { narracion: true, t: "La que no perece: quien oye la palabra de Dios y se aferra a ella.", ef: { fe: 1 } }
    ]
  },

  // El objeto del capitulo 16: flecha.
  c16_objeto: {
    lineas: [
      { narracion: true, t: "La flecha nueva está en el suelo, donde la dejaste al tallar el arco." },
      { narracion: true, t: "Recta y sola, como debe ser una flecha.", ef: { fe: 1 } }
    ]
  },

  // El objeto del capitulo 17: mineral.
  c17_objeto: {
    lineas: [
      { narracion: true, t: "El lingote de mineral está en la boca de la mina, junto a la fragua." },
      { narracion: true, t: "Hierro, cobre y acero: con esto se hacen las herramientas del barco.", ef: { fe: 1 } }
    ]
  },

  // El objeto del capitulo 18: timon.
  c18_objeto: {
    lineas: [
      { narracion: true, t: "El timón de madera está en la proa, donde lo tallasteis." },
      { narracion: true, t: "Con cuatro palos y una deriva, el barco obedece al timonero.", ef: { fe: 1 } }
    ]
  },

  // El objeto del capitulo 19: tabernaculo.
  c19_objeto: {
    lineas: [
      { narracion: true, t: "La piedra del tabernáculo está en la ladera, donde las montañas se levantan." },
      { narracion: true, t: "Sobre ella se levanta el tabernáculo del Señor.", ef: { fe: 1 } }
    ]
  },

  // El objeto del capitulo 20: copa.
  c20_objeto: {
    lineas: [
      { narracion: true, t: "La copa de las aguas de vida está junto a la fuente de la viña." },
      { narracion: true, t: "El agua brota de la roca y da de beber al que tiene sed.", ef: { fe: 1 } }
    ]
  },

  // El objeto del capitulo 21: angular.
  c21_objeto: {
    lineas: [
      { narracion: true, t: "La piedra angular está en la base de la ciudad." },
      { narracion: true, t: "Donde se juntará el templo: la casa de todos los que son uno.", ef: { fe: 1 } }
    ]
  },

  // El objeto del capitulo 22: vida.
  c22_objeto: {
    lineas: [
      { narracion: true, t: "El libro de la vida está cerca de la explanada del juicio." },
      { narracion: true, t: "En él están escritos los nombres de los que aceptan al Cordero.", ef: { fe: 1 } }
    ]
  },
};

export const TEXTO_FINAL = [
  "Has llegado al final de los capítulos 1 a 22 de 1 Nefi. La familia de Lehi ha cruzado el mar y está en la tierra prometida, después de ocho años de desierto, de la esfera de bronce que la guió, del arco de madera y del barco que construiste con tus manos.",
  "Lo último que has hecho es escribir: en unas planchas de bronce has grabado la historia de tu pueblo, el ministerio y las profecías, y has leído a tus hermanos las palabras de Isaías. Son palabras para los que están en la cautividad, y también para los que vendrán después.",
  "Lo que sigue en las Escrituras: Jacob, que recibe las planchas menores y predica en la tierra de Sión; Enós, Jarom y Omni, que anotan los anales; y Mosíah, que reúne a su pueblo y le enseña a guardar los mandamientos. Y al final de tus días ungirás a otro que sea rey sobre el pueblo de Dios.",
  "Puedes volver a recorrer cualquier capítulo desde el menú."
];
