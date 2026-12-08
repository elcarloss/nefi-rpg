// Guion del juego: capítulos, pasos y diálogos. Las líneas con "v" citan el texto
// exacto de 1 Nefi (se resuelve desde datos/versiculos.js).
export const OBJETOS = {
  bienes: "Oro, plata y objetos preciosos",
  espada: "Espada de Labán",
  ropas: "Ropas de Labán",
  planchas: "Planchas de bronce"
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
      "Primer año del reinado de Sedequías, rey de Judá. Lehi, padre de Nefi, ha vivido toda su vida en Jerusalén. Muchos profetas anuncian que la gran ciudad será destruida si el pueblo no se arrepiente. Nefi, el menor de cuatro hermanos, busca a su padre, que salió a orar.",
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
        eventos: [{ tipo: "zona", id: "plaza", dialogo: "c1_predica", esperar: "lehi" }]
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
        eventos: [{ tipo: "zona", id: "puerta", dialogo: "c1_salida" }]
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
        mover: { lehi: { x: -6.5, z: -6.5, yaw: 0.2 } },
        eventos: [{ tipo: "zona", id: "rio", dialogo: "c2_rio", esperar: "lehi" }]
      },
      {
        id: "poder",
        objetivo: "Tu padre quiere hablar a todos sus hijos. Reúnete con él.",
        guia: { npc: "lehi" },
        mover: {
          lehi: { x: 1, z: -12, yaw: 3.14 },
          laman: { x: -3, z: -10, yaw: 1.2 },
          lemuel: { x: -4.5, z: -12.5, yaw: 1.0 },
          sam: { x: 0.5, z: -9, yaw: 3.0 }
        },
        eventos: [{ tipo: "hablar", id: "lehi", dialogo: "c2_poder" }]
      },
      {
        id: "sam",
        objetivo: "Habla con Sam, tu hermano.",
        guia: { npc: "sam" },
        eventos: [{ tipo: "hablar", id: "sam", dialogo: "c2_sam" }]
      },
      {
        id: "orar",
        objetivo: "Clama al Señor junto al altar.",
        guia: { zona: "altar" },
        eventos: [{ tipo: "zona", id: "altar", dialogo: "c2_senor" }]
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
        eventos: [{ tipo: "zona", id: "oquedad", dialogo: "c3_oquedad" }]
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
        eventos: [{ tipo: "hablar", id: "zoram", dialogo: "c4_zoram1" }]
      },
      {
        id: "salir",
        objetivo: "Sal de la ciudad y ve donde están tus hermanos.",
        guia: { zona: "hermanos" },
        seguir: ["zoram"],
        eventos: [{ tipo: "zona", id: "hermanos", dialogo: "c4_hermanos" }]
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
        eventos: [{ tipo: "zona", id: "arboles", dialogo: "c5_huerto" }]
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
        objetivo: "Escucha a tu padre mientras explica el propósito de sus anales.",
        guia: { npc: "lehi" },
        eventos: [{ tipo: "hablar", id: "lehi", dialogo: "c6_proposito" }]
      },
      {
        ambiente: "amanecer",
        id: "mandato",
        objetivo: "Tu padre te pide que te sientes y escuches sus palabras.",
        guia: { npc: "lehi" },
        mover: { lehi: { x: 6, z: -14, yaw: 3.14 } },
        eventos: [{ tipo: "hablar", id: "lehi", dialogo: "c6_mandato" }]
      },
      {
        id: "genealogia",
        objetivo: "Tu padre ha hablado de sus antepasados: los planes del Señor no fallan. Pregúntale por la promesa.",
        guia: { npc: "lehi" },
        mover: { lehi: { x: 2, z: -8, yaw: 3.0 } },
        eventos: [{ tipo: "hablar", id: "lehi", dialogo: "c6_genealogia" }]
      },
      {
        ambiente: "dia",
        id: "escritura",
        objetivo: "Tu padre te pide que escribas y que leas en voz alta lo que has puesto.",
        guia: { zona: "altar" },
        eventos: [{ tipo: "zona", id: "altar", dialogo: "c6_escritura" }]
      },
      {
        id: "silencio",
        objetivo: "Los anales están completos. Habla con tu padre una última vez.",
        guia: { npc: "lehi" },
        mover: { lehi: { x: 5, z: -12, yaw: 3.14 } },
        eventos: [{ tipo: "hablar", id: "lehi", dialogo: "c6_silencio" }]
      }
    ]
  },
  {
    id: 7,
    titulo: "El viaje a casa de Ismael",
    cita: "1 Nefi 7",
    escena: "desiertoSur",
    ambiente: "amanecer",
    inicio: { x: 0, z: -88, yaw: 0 },
    intro:
      "El Señor le ha hablado a tu padre: no conviene llevar a la familia sola al desierto; sus hijos deben tomar mujeres por esposas para levantar posteridad. Y a ti, Nefi, te manda volver a Jerusalén y llevar allí a Ismael y a su familia.",
    pasos: [
      {
        id: "mision",
        objetivo: "Tu padre te ha dado un mandate: ve a casa de Ismael.",
        guia: { npc: "lehi" },
        eventos: [{ tipo: "hablar", id: "lehi", dialogo: "c7_mision" }]
      },
      {
        id: "regreso",
        objetivo: "Has vuelto a Jerusalén y encontrado a Ismael. Háblale.",
        guia: { npc: "ismael" },
        mover: { ismael: { x: 6, z: -70, yaw: -1.4 }, ismaelHijo: { x: 8, z: -73, yaw: -1.4 }, ismaelEsposa: { x: 9.5, z: -68, yaw: -1.4 } },
        eventos: [{ tipo: "hablar", id: "ismael", dialogo: "c7_ismael" }]
      },
      {
        id: "partida",
        objetivo: "Ismael y su familia se han unido a la tuya. Espera junto a la tienda del campamento.",
        guia: { zona: "tiendaIsmael" },
        mover: { lehi: { x: -3, z: -68, yaw: 0.6 }, saria: { x: -4.5, z: -71, yaw: 0.6 } },
        eventos: [{ tipo: "zona", id: "tiendaIsmael", dialogo: "c7_partida" }]
      },
      {
        ambiente: "dia",
        id: "rebelion",
        objetivo: "La Liahona señala el camino. Acércate a ella y oye a Lamán.",
        guia: { zona: "liahona" },
        liahona: [[1.5, -60], [2, -48], [3, -34], [4, -22]],
        mover: { laman: { x: -5, z: -62, yaw: 1.2 }, lemuel: { x: -7, z: -63, yaw: 1.4 } },
        eventos: [{ tipo: "zona", id: "liahona", dialogo: "c7_rebelion" }]
      },
      {
        ambiente: "tarde",
        id: "atado",
        objetivo: "Te han atado con cuerdas. Clama al Señor.",
        guia: { zona: "manantial" , sonido: "cadenas" },
        mover: { laman: { x: -4, z: -46, yaw: 1.2 }, lemuel: { x: -6, z: -47, yaw: 1.4 } },
        eventos: [{ tipo: "zona", id: "manantial", dialogo: "c7_atado" }]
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
        objetivo: "La familia de Ismael se ha unido a la tuya. Vuelve a la tienda de tu padre.",
        guia: { zona: "tiendaIsmael" },
        eventos: [{ tipo: "zona", id: "tiendaIsmael", dialogo: "c7_vuelta" }]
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
        objetivo: "En la visión caminas por un desierto obscuro. Sigue la voz del hombre de manto blanco.",
        guia: { zona: "vapor" },
        mover: { lehi: { x: 5, z: -22, yaw: 0.4 } },
        eventos: [{ tipo: "zona", id: "vapor", dialogo: "c8_desierto" }]
      },
      {
        ambiente: "dia",
        id: "arbol",
        objetivo: "En la visión hay un gran árbol. Acércate a su manantial.",
        guia: { zona: "arbol" },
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
        eventos: [{ tipo: "zona", id: "ribera", dialogo: "c8_vapor" }]
      },
      {
        id: "preocupacion",
        objetivo: "Tu padre teme por Lamán y Lemuel. Ve con él.",
        guia: { npc: "lehi" },
        mover: { lehi: { x: 4, z: -20, yaw: 3.0 } },
        eventos: [{ tipo: "hablar", id: "lehi", dialogo: "c8_preocupacion" }]
      }
    ]
  }
,];

export const DIALOGOS = {
  // El huerto de semillas: la familia prepara el futuro en el valle.
  c5_huerto: {
    lineas: [
      { narracion: true, t: "Detrás de las tiendas hay un huerto recién plantado. Tu padre ha abierto surcos en la tierra y sembrado semillas de toda especie: granos, fruits y árboles." },
      { narracion: true, v: [5, 1], cita: true },
      { narracion: true, t: "Tu padre se acerca con el Rostro cansado y mira la tierra removida.", ref: "1 Nefi 5:1", gesto: { lehi: "arrodillado" } },
      { q: "lehi", t: "Hemos recogido toda suerte de semillas de toda especie. Si el Señor nos guarda la vida en el desierto, estas semillas nos darán comida y, con el tiempo, un huerto como el de Jerusalén." },
      {
        eleccion: [
          {
            t: "Ayudar a tu padre a sembrar.",
            ef: { obediencia: 1 },
            sigue: [
              { narracion: true, t: "Te arrodillas junto a él y cavas. Trabaja callado, pero te pone la mano en el hombro antes de seguir." },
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
              { narracion: true, t: "Vuelves por tu madre y por Sam. Vuelven contigo y se ponen a trabajar sin que tengas que pedírselo dos veces." }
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
      { narracion: true, t: "Tu padre se acerca al atril y vuelve la mirada a las planchas de bronce que descansan sobre la madera." },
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
              { narracion: true, t: "Escribes desde el principio: el pilar de fuego, la roca, el libro, la huida. Escribes despacio, para que no se equivoque ninguna palabra." , sonido: "escribir" }
            ]
          },
          {
            t: "Escribir sobre el amor de Dios hacia tu familia.",
            ef: { amor: 1 },
            sigue: [
              { narracion: true, t: "Escribes lo que el Señor ha hecho: el pan en el desierto, la Liahona, la mano que te desató las ligaduras. Tu padre te mira y asiente." }
            ]
          },
          {
            t: "Escribir lo que él te ha pedido: llevar a la gente al Dios de Abraham.",
            ef: { obediencia: 1 },
            sigue: [
              { narracion: true, t: "Escribes el propósito que tu padre ha declarado: persuadir a los hombres a que vengan al Dios de Abraham, al Dios de Isaac y al Dios de Jacob." }
            ]
          }
        ]
      },
      { narracion: true, v: [6, 4], cita: true },
      { q: "lehi", t: "Eso es. No escribo lo que agrada al mundo, sino lo que agrada a Dios y a los que no son del mundo." },
      { narracion: true, t: "Terminas la página. Tu padre la lee en voz alta, despacio, y no cambia ni una palabra." }
    ]
  },
  // La partida del campamento: las dos familias se unen para el viaje.
  c7_partida: {
    lineas: [
      { narracion: true, t: "El campamento se levanta temprano. Las tiendas se desmontan y las cargas se reparten entre las bestias de carga." },
      { narracion: true, v: [7, 5], cita: true },
      { narracion: true, t: "Ismael y los suyos se han unido a los tuyos. Doce familias caminan juntas por el desierto." },
      { q: "ismael", t: "El Señor ha ablandado mi corazón y el de mi casa. Iremos con vosotros hasta la tienda de vuestro padre." },
      { q: "lehi", t: "Sea así. Y que el Señor vaya delante de nosotros, como ha ido delante de nosotros hasta aquí." },
      {
        eleccion: [
          {
            t: "Acercarte a las hijas de Ismael y a sus dos hijos.",
            ef: { amor: 1 },
            sigue: [
              { narracion: true, t: "Los saludas uno por uno. Las dos hijas de Ismael se rien de algo que dice su hermano; los dos hijos llevan las cargas con orgullo." }
            ]
          },
          {
            t: "Comprobar que las bestias de carga están bien alimentadas.",
            ef: { obediencia: 1 },
            sigue: [
              { narracion: true, t: "Repartes el agua y el forraje. Un voyageero te da las gracias." }
            ]
          },
          {
            t: "Orar por la partida antes de salir.",
            ef: { fe: 1 },
            sigue: [
              { narracion: true, t: "Pides al Señor que bendiga el camino y proteja a las familias. Tu padre te pone la mano en el hombro." }
            ]
          }
        ]
      },
      { narracion: true, t: "El campamento echa a andar. Al sur, la Liahona espera." , sonido: "liahona" },
      { narracion: true, v: [7, 6], cita: true },
      { narracion: true, t: "Y he aquí que, mientras vais por el desierto, unos cuantos de entre los tuyos se rebelaron contra ti y contra Sam e Ismael. Alguien ha susurrado que quieren volver a Jerusalén.", ef: { diario: { ref: "1 Nefi 7:5-6", texto: "Ismael y su familia se unen al campamento. En el camino, algunos de los hermanos se rebelan y quieren volver a Jerusalén." } } }
    ]
  },
  // El desierto obscuro de la vision y el hombre de manto blanco.
  c8_desierto: {
    lineas: [
      { narracion: true, t: "Cierras los ojos para escuchar a tu padre, y de pronto te parece estar caminando. El aire cambia: es un aire seco, sin luna y sin camino." },
      { narracion: true, v: [8, 7], cita: true, fundido: true },
      { narracion: true, t: "Un hombre vestido con un manto blanco se pone delante de ti y te hace una seña para que lo sigas.", sonido: "voz" },
      { narracion: true, v: [8, 5, 6], cita: true },
      { narracion: true, t: "Lo sigues. Caminas muchas horas en la obscuridad y el aire se vuelve pesado, como si algo estuviera delante de ti y no lo vieras.", sonido: "tinieblas" },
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
              { narracion: true, t: "Caminas un rato más. Entonces, delante, el terreno se abre y aparece un campo grande y espacioso.", ref: "1 Nefi 8:9" }
            ]
          },
          {
            t: "Mirar atrás, para ver si alguien te sigue.",
            ef: { amor: 1 },
            sigue: [
              { narracion: true, t: "No hay nadie. Estás solo en la obscuridad. Alargas la mano hacia el hombre del manto blanco y sigues adelante.", ref: "1 Nefi 8:8-9" }
            ]
          }
        ]
      },
      { narracion: true, t: "A lo lejos, algo brilla. No es una luz de ciudad: es un árbol." }
    ]
  },

  // ---------- Capítulo 1 ----------
  c1_vision: {
    lineas: [
      { narracion: true, t: "Sales de la ciudad y encuentras a tu padre de rodillas junto a una roca, orando al Señor con todo su corazón.", ref: "1 Nefi 1:5", gesto: { lehi: "arrodillado" } },
      { narracion: true, v: [1, 6], cita: true, mostrar: ["pilar"], sonido: "campana" },
      { narracion: true, v: [1, 8], cita: true, enfocar: "pilar" },
      { narracion: true, v: [1, 9], cita: true },
      { narracion: true, v: [1, 10], cita: true, mostrar: ["angel"], enfocar: "angel" },
      { narracion: true, v: [1, 11], cita: true },
      { narracion: true, v: [1, 13], cita: true, ocultar: ["angel", "pilar"], enfocar: "lehi" },
      { narracion: true, v: [1, 14], cita: true, ef: { fe: 1 } },
      { narracion: true, t: "Tu padre vuelve a su casa, dominado por el Espíritu, y se echa sobre su lecho. Tú guardas en el corazón lo que has visto.", ref: "1 Nefi 1:7", gesto: { lehi: "quieto" }, ef: { diario: { ref: "1 Nefi 1:5-14", texto: "Lehi ora junto a una roca, ve un pilar de fuego y es arrebatado en una visión. Un mensajero le da un libro y le manda leerlo." } } }
    ]
  },
  c1_predica: {
    lineas: [
      { narracion: true, v: [1, 18], cita: true, enfocar: "lehi", gesto: { lehi: "alabar" } },
      { q: "lehi", t: "¡Arrepentíos, pueblo de Jerusalén! El Señor me ha mostrado que esta gran ciudad será destruida si no os arrepentís.", ref: "1 Nefi 1:13" },
      { q: "vecino", t: "¿Quién es este para hablarnos así? Dice que ha visto visiones y que ha leído un libro." },
      { q: "escriba", t: "Los profetas de antaño fueron apedreados por menos. Que se calle." },
      { narracion: true, v: [1, 19], cita: true },
      { narracion: true, v: [1, 20], cita: true, sonido: "tension" },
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
      { narracion: true, t: "La gente se dispersa. Tu padre se queda un momento en silencio, mirando hacia el templo.", ef: { diario: { ref: "1 Nefi 1:18-20", texto: "Lehi profetiza en la plaza. Los judíos se burlan de él y procuran quitarle la vida." } } }
    ]
  },
  // Un mercader intenta apartar a Nefi en Jerusalem: la tentacion de quedarse.
  // La eleccion decide si Nefi se aparta de su proposito o lo afirma.
  c1_mercader: {
    lineas: [
      { narracion: true, t: "Un mercader te corta el paso en la plaza. Detrás de él, un carro cargado de sedas y de vasijas de barro." },
      { q: "mercader", t: "Tú eres el hijo de Lehi, el visionario. Todo lo cuenta la ciudad: le han visto arder los ojos y hablar solo." },
      { q: "nefi", t: "Así es. Mi padre ha recibido una visión." },
      { q: "mercader", t: "Escucha, muchacho. Si tu padre tiene visiones, yo tengo comercio. Tengo un cargamento de sedas de fuera que no puedo vender solo, y necesito a alguien de confianza que me lo lleve." },
      { narracion: true, t: "Cuenta con los dedos las piezas de plata. El número es alto. Detrás, los vecinos se han quedado a escuchar." },
      { q: "mercader", t: "Tres piezas de plata para ti ahora, y una parte para cada viaje. No tendrás que depender de lo que tu padre ve en sus sueños. Tu padre predica y tú proporcionas: yo sé lo que se lleva bien." },
      {
        eleccion: [
          {
            t: "Aceptar: la plata te resolvería la vida.",
            ef: { amor: 1 },
            sigue: [
              { narracion: true, t: "Extiendes la mano. El mercader pone tres piezas de plata en tu palma: están calientes del fuego de su carro." },
              { q: "mercader", t: "Bien hecho. Mañana al amanecer, aquí. Y no hables de esto con nadie." },
              { narracion: true, t: "Guardas la plata. Pero al volver la vista hacia el sur, algo dentro de ti se resiste. Tu padre va a salir de la ciudad, y hay algo en su voz que no es de este mundo." },
              { q: "nefi", t: "Yo no soy de los que se quedan, señor. Mi padre tiene un mandamiento y yo voy con él." },
              { q: "mercader", t: "Así se pierde una buena oportunidad, muchacho. Pero las puertas de mi casa siguen abiertas para ti." },
              { narracion: true, t: "Le devuelves las piezas de plata. Él se encoge de hombros y vuelve a su carro. Algo menos que partir contigo, pero algo más libre.", ef: { diario: { ref: "1 Nefi 1:15-16", texto: "Un mercader de Jerusalem ofrecio a Nefi tres piezas de plata para llevarle un cargamento de sedas. Nefi lo rechazo y elijo seguir a su padre al desierto." } } }
            ]
          },
          {
            t: "Rechazar: tu padre te ha llamado para algo más grande.",
            ef: { fe: 1, obediencia: 1 },
            sigue: [
              { q: "nefi", t: "Mi padre no me ha llamado para cargar sedas. El Señor le ha mostrado algo, y yo voy donde él vaya, aunque no me diga todavía qué es." },
              { q: "mercader", t: "Un muchacho con fe. Con fe se pasa hambre. Aquí hay plata de verdad, no promesas." },
              { q: "nefi", t: "La plata se gasta. La fe no." },
              { narracion: true, t: "El mercader te mira largo, asiente y vuelve a su carro sin una palabra. La plaza sigue llena de gente que escuche a tu padre.", ef: { diario: { ref: "1 Nefi 1:15-16", texto: "Un mercader de Jerusalem ofrecio a Nefi tres piezas de plata y una parte de las ventas para que le llevara un cargamento de sedas. Nefi lo rechazo: la plata se gasta, la fe no." } } }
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
      { narracion: true, t: "Dejas la plaza. Al sur, la puerta de la ciudad y el camino del desierto. Al norte, las sedas y la plata. Tú eliges el sur." }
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
            sigue: [{ narracion: true, t: "Tu madre suspira y te abraza. Al cabo de un momento, empieza a reunir lo necesario para el camino." }]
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
      { narracion: true, t: "Cruzáis la puerta del sur. Detrás quedan las murallas de Jerusalén. Delante, el desierto y el mar Rojo.", ef: { diario: { ref: "1 Nefi 2:4-5", texto: "Lehi y su familia salen de Jerusalén hacia el desierto, junto al mar Rojo." } } }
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
      { narracion: true, t: "Al caer la tarde, tu padre se detiene y levanta la mano. A lo lejos se distingue un valle con un río." },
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
      { narracion: true, t: "Lamán y Lemuel callan, pero sus rostros siguen duros. Murmuran contra su padre porque no conocen la manera de proceder del Señor.", ref: "1 Nefi 2:11-12", ef: { diario: { ref: "1 Nefi 2:8-12", texto: "Lehi nombra al río Lamán y exhorta a Lamán y a Lemuel a ser como el río y como el valle." } } }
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
      { narracion: true, t: "Lamán entra en la casa de Labán y le pide los anales que están grabados sobre las planchas de bronce.", ref: "1 Nefi 3:12", enfocar: "laban" },
      { narracion: true, v: [3, 13], cita: true, gesto: { laban: "reprender" }, sonido: "tension" },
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
      { narracion: true, v: [4, 10], cita: true, sonido: "tension" },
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
      { narracion: true, v: [4, 32], cita: true },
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

  // ---------- Capítulo 6 ----------
  c6_proposito: {
    lineas: [
      { narracion: true, t: "Tu padre se sienta junto a las planchas de bronce, con el day's de su escritura casi terminado.", ref: "1 Nefi 6:1" },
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
      { narracion: true, v: [7, 3], cita: true },
      { narracion: true, v: [7, 4], cita: true },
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
              { q: "lehi", t: "Entonces volveré a hablar con él. El Señor no manda nada sin preparar la vía." },
              { narracion: true, v: [7, 5], cita: true }
            ]
          }
        ]
      },
      { narracion: true, t: "Miras hacia el sur, hacia la tierra deulfur que una vez fue de Labán.", ef: { diario: { ref: "1 Nefi 7:2-5", texto: "Nefi parte hacia la casa de Ismael; el Señor ablanda el corazón de Ismael y su familia para que viajen al desierto." } } }
    ]
  },
  c7_ismael: {
    lineas: [
      { narracion: true, t: "La casa de Ismael está en las afueras de la ciudad. Un hombre de barba gris te espera en la puerta." },
      { q: "ismael", t: "Tú eres el que ha venido de parte del Señor, el que vive en el desierto.", ref: "1 Nefi 7:4" },
      { narracion: true, v: [7, 5], cita: true },
      { q: "ismael", t: "Mis hijos y mi esposa escucharán tu mandato. Lo que el Señor ha dicho, lo cumplen." },
      {
        eleccion: [
          {
            t: "«El Señor os ha elegido a vosotros.»",
            ef: { fe: 1, obediencia: 1 },
            sigue: [
              { q: "ismael", t: "No nos ha elegido a nosotros. Nos ha pedido que le prestemos oído." },
              { narracion: true, t: "Ismael llama a su esposa y a sus hijos. Todos se arrodillan a la voz de su padre." }
            ]
          },
          {
            t: "«Venid con nosotros al desierto.»",
            ef: { amor: 2 },
            sigue: [{ narracion: true, t: "La familia de Ismael se dispose a abandonar la ciudad sin mirar atrás." }]
          }
        ]
      },
      { narracion: true, t: "Partís de regreso al desierto con la familia de Ismael.", ef: { diario: { ref: "1 Nefi 7:4-5", texto: "Ismael y su familia aceptan el mandato del Señor y parten con el desierto con Lehi." } } }
    ]
  },
  c7_rebelion: {
    lineas: [
      { narracion: true, t: "En medio del desierto, el grupo se detiene. Lamán y Lemuel miran hacia atrás, hacia las murallas que se pierden en el horizonte." },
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
      { narracion: true, t: "De pronto, Lamán te agarra. Te atan con cuerdas.", ref: "1 Nefi 7:16", ef: { diario: { ref: "1 Nefi 7:6-7, 15-16", texto: "Lamán, Lemuel y los hijos de Ismael se rebelan contra Nefi y contra Sam, y lo atan con cuerdas para abandonarlo en el desierto." } } }
    ]
  },
  c7_atado: {
    lineas: [
      { narracion: true, t: "Las cuerdas aprietan tus muñecas. Los que se han rebelado se alejan para no mirar atrás." },
      { narracion: true, v: [7, 17], cita: true },
      {
        eleccion: [
          {
            t: "«¡Oh Señor, líbrame de las manos de mis hermanos!»",
            ef: { fe: 2 },
            sigue: [
              { narracion: true, v: [7, 18], cita: true },
              { narracion: true, t: "Las ligaduras de tus manos y de tus pies caen al suelo." , sonido: "desatado" }
            ]
          },
          {
            t: "«¡Oh Señor, dame fuerzas para romper estas ligaduras!»",
            ef: { fe: 1, obediencia: 2 },
            sigue: [
              { narracion: true, v: [7, 17], cita: true },
              { narracion: true, t: "Las cuerdas se aflojan. Te levantas solo." }
            ]
          }
        ]
      },
      { narracion: true, t: "Tus hermanos vuelven a enfurecerse y se lanzan sobre ti.", ef: { diario: { ref: "1 Nefi 7:17-18", texto: "Nefi ora al Señor y las ligaduras de sus manos y pies son sueltas; los programas de sus hermanos se rompen." } } }
    ]
  },
  c7_perdono: {
    lineas: [
      { narracion: true, t: "Una de las hijas de Ismael, con su madre, se interpone entre tú y tus hermanos. Arrodillan." },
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
      { narracion: true, t: "Por primera vez en el desierto, hay dos familias en un solo campamento: los hijos de Lehi y los hijos de Ismael.", ef: { diario: { ref: "1 Nefi 7:22", texto: "Toda la casa de Ismael llega a la tienda de Lehi y le ofrece sacrificios y holocaustos al Señor." } } }
    ]
  },

  // ---------- Capítulo 8 ----------
  c8_semillas: {
    lineas: [
      { narracion: true, t: "Un año después, el campamento se ha emptied de gente. Entre las tiendas hay pequeñas semillas guardadas en recipientes." },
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
      { narracion: true, t: "El manantial es claro y fresco. En la orilla, como en la visión, alguien ha estado esperando." , sonido: "agua" },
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
              { q: "laman", t: "No. Déjalo, Nefi. Cada uno tiene sus ideas." },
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
      { narracion: true, t: "Al otro lado del río se levanta un edificio grande y espacioso, lleno de gente que señala con el dedo.", ref: "1 Nefi 8:26-28", ef: { diario: { ref: "1 Nefi 8:20-28", texto: "Un vapor de tinieblas cubre el sendero; quienes se agarran a la barra de hierro atraviesan la obscuridad y comen del fruto, mientras otros se pierden." } } }
    ]
  },
  c8_preocupacion: {
    lineas: [
      { narracion: true, t: "De vuelta en el campamento, tu padre te espera con el rostro serio." },
      { narracion: true, v: [8, 36], cita: true },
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
  }
};

export const TEXTO_FINAL = [
  "Has llegado al final de los capítulos 1 a 8 de 1 Nefi. La familia de Lehi está en el valle con las planchas de bronce, con Zoram y con la familia de Ismael. Tu padre ha contado su visión del árbol de la vida, y tú has comido de su fruto.",
  "Lo que sigue en las Escrituras: los hermanos se rebelan y te atan con cuerdas (1 Nefi 7); en el desierto aparece la esfera de bronce, la Liahona, que señala el camino (1 Nefi 16); llegan a la tierra de Abundancia y Nefi construye un barco (1 Nefi 17 y 18); y cruzan el mar hasta la tierra prometida (1 Nefi 18:23).",
  "Puedes volver a recorrer cualquier capítulo desde el menú."
];
