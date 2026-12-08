# El viaje de Nefi

Juego de rol 3D en el navegador basado en **1 Nefi, capítulos 1 a 8** del Libro de Mormón.

Navegas un mundo tridimensional mientras recorres la historia de Nefi: las visiones de Lehi,
la partida al desierto, las planchas de bronce, la casa de Labán, la persecución, el regreso al
valle con las planchas, los anales, el viaje a casa de Ismael y el árbol de la vida. Las decisiones
que tomas no cambian las Escrituras, pero sí lo que aprendes en el camino.

La partida completa cubre los ocho capítulos. Cada uno tiene su propio mundo, su propia música de
fondo y sus efectos de sonido.

Todo el texto citado procede de 1 Nefi.

## Cómo jugar

No hay build ni dependencias que instalar: es HTML + CSS + JavaScript con módulos ES nativos.
Sólo necesitas servir la carpeta por HTTP (los módulos ES no funcionan con `file://`).

```bash
npm start          # python3 tools/servidor.py 8766
```

Luego abre <http://127.0.0.1:8766/>.

### Controles

| Acción | Tecla |
| --- | --- |
| Mover | `WASD` o flechas |
| Correr | `Mayús` |
| Hablar / interactuar | `E` |
| Mover la cámara | arrastrar con el ratón |
| Diario | `J` |
| Menú / pausa | `Esc` |

En móvil aparece un joystick virtual y botones táctiles.

## Pruebas

Las pruebas cubren datos, lógica de juego y geometría. No necesitan navegador: el mundo 3D se
construye con un lienzo simulado.

```bash
npm test
```

Estado actual: **1547 comprobaciones, 0 fallos**.

La suite tiene siete secciones:

| Sección | Qué comprueba |
| --- | --- |
| 1. Validación del guion | Que cada capítulo, paso y diálogo esté bien formado y que las citas sean de 1 Nefi |
| 2. Recorrido simulado | Que los ocho capítulos se puedan jugar de principio a fin |
| 3. Geometría | Que los personajes, las zonas y las salidas sean alcanzables a pie |
| 4. La Liahona y el árbol de la vida | El surco de la Liahona, el árbol, la barra y el río |
| 5. Los mundos nuevos de los capítulos 5 a 8 | El campamento, el desierto del sur y el valle de la visión, con su ambiente y sus efectos |
| 6. Los modelos 3D de los personajes | Que cada personaje con modelo lo declare y que los `.glb` traigan sus animaciones |
| 7. El ángel, los animales y la tentación | Los modelos del ángel, Labán y Zoram, los tipos de esqueleto, los 15 animales repartidos y el paso del mercader con sus tres opciones |
| 8. La decoración de los escenarios | Que cada escena tenga sus props, que la ciudad de noche se quede sin mercado y que ningún personaje quede dentro de un obstáculo |
| 9. Las elecciones del diálogo | Que el diálogo del Espíritu ofrezca sus dos opciones y que ningún fundido deje la pantalla a oscuras para siempre |

La sección 7 lee además el contenido de los archivos `.glb` para comprobar que las animaciones
que el motor pide —`dormido`, `flotar`, `aparecer`, `ladrar`, `pastar`, `volar` y `picotear`—
existen de verdad en el archivo.

## Estructura

```
index.html            Estructura del documento y toda la interfaz (HUD, diálogos, menú)
estilos.css           Estilos de la interfaz y del lienzo
src/
  main.js             Motor principal: bucle, cámara, jugador, eventos, pasos y guardado
  juego.js            Lógica pura del juego (sin three.js): pasos, eventos, atributos
  escenas.js          Construcción y liberación de las escenas 3D
  motor/              Entrada, audio, guardado, mundo, personajes, UI, ruido, colisiones, ambientes
                      modelos3d.js: carga y animacion de los modelos .glb de los personajes
  datos/              Guion y diálogos, mapa de escenas, fichas de personajes, versículos
tools/
  servidor.py         Servidor local de desarrollo, sin caché
  pruebas.mjs         Suite de pruebas sin navegador
modelos/              Los 19 modelos .glb: la familia, la gente de la ciudad, los animales,
                      Zoram, Labán y el ángel
vendor/
  three.module.js     three.js r187 (MIT), servido en local para evitar CDN
  three.core.js
  addons/             GLTFLoader y sus utilidades, tambien en local
```

### Los modelos 3D de los personajes

Todos los personajes con los que interactúa la familia tienen su propio modelo 3D en
`modelos/`. Son archivos `.glb` con una jerarquia de articulaciones, y el motor elige la
animación segun lo que hace el personaje. **Ninguno queda con la figura de primitivas**:
las 26 fichas de `src/datos/fichas.js` declaran su modelo.

| Modelo | Quién | Animaciones |
| --- | --- | --- |
| `nefi`, `lehi`, `sariah`, `laman`, `lemuel`, `sam` | La familia | idle, caminar, correr, saltar, saludar |
| `zoram` | Zoram, el que libera a Nefi | idle, caminar, correr, saltar, saludar |
| `laban` | Labán, y Labán dormido | las anteriores, más `dormido` |
| `angel` | El ángel | las anteriores, más `flotar` y `aparecer` |
| `nino`, `panadera`, `aguadora`, `pastor`, `mercader`, `sacerdote` | La gente de la ciudad | idle, caminar, correr, saltar, saludar |
| `perro` | El perro | idle, caminar, correr, `ladrar` |
| `vaca` | La vaca | idle, caminar, correr, `pastar` |
| `cuervo`, `paloma` | Las aves | idle, caminar, `volar`, `picotear` |

El motor reconoce tres tipos de esqueleto —humanoide, cuadrúpedo y ave— y reproduce la animación
que corresponde a cada uno. Los animales tienen sus gestos propios (`picotear`, `pastar`,
`ladrar`), y el ángel flota sobre el suelo mientras está en escena.

Labán Dormido no es un modelo aparte: es el mismo `laban.glb` reproducido con la animación
`dormido`, que se activa con el gesto `acostado` del capítulo 4.

```
modelos/
  nefi.glb     lehi.glb      sariah.glb   laman.glb
  lemuel.glb   sam.glb       zoram.glb     laban.glb
  angel.glb    nino.glb      panadera.glb  aguadora.glb
  pastor.glb   mercader.glb  sacerdote.glb perro.glb
  vaca.glb     cuervo.glb    paloma.glb
```

Para que el juego funcione sin red, el cargador `GLTFLoader` va incluido en `vendor/addons/`, junto
con los modulos de los que depende.

Cuando un modelo llega, sustituye a la figura de primitivas sin que se note. Si el archivo no se
puede cargar, el juego continua con la figura de primitivas: nunca se queda un personaje sin
dibujar.

Los 15 animales repartidos por los escenarios son instancias de estos mismos modelos, así que
reutilizan el mismo camino de carga y de animación que los personajes:

| Escenario | NPCs | Animales |
| --- | --- | --- |
| `ciudad1` — Jerusalén | 17 | paloma, paloma, cuervo, perro |
| `ciudad3` — Jerusalén | 9 | nino, perro, cuervo |
| `ciudad4` — Jerusalén de noche | 7 | nino, paloma |
| `desierto` | 5 | — |
| `valle` | 10 | nino, aguadora, paloma, cuervo |
| `liahona` | 8 | — |
| `arbol` | 6 | — |
| `campamento` | 9 | — |
| `desiertoSur` | 14 | nino, panadera, pastor, vaca, perro, paloma |
| `vision` | 12 | nino, panadera, pastor, vaca, paloma, cuervo |

### Los mundos del juego

Cada capítulo ocurre en un lugar distinto, construido a partir de los datos de `src/datos/mapa.js`:

| Capítulo | Mundo | Qué ocurre allí |
| --- | --- | --- |
| 1 | `ciudad1` — Jerusalén | Las visiones de Lehi junto a la roca y la predicación en la plaza |
| 2 | `desierto` — junto al mar Rojo | La partida al desierto y el valle de Lemuel |
| 3 | `ciudad3` — Jerusalén | Las suertes, la amenaza de Labán y la huida |
| 4 | `ciudad4` — Jerusalén de noche | El tesoro de Labán y la liberación de Zoram |
| 5 | `campamento` — el valle de Lemuel | El regreso, la lectura de las planchas y el huerto sembrado |
| 6 | `campamento` — el valle de Lemuel | El propósito de los anales y la genealogía de los antepasados |
| 7 | `desiertoSur` — el desierto del sur | La partida con la familia de Ismael, la rebelión y la Liahona |
| 8 | `vision` — el valle de la visión | El árbol de la vida, el fruto, el río y el vapor de tinieblas |

Los tres últimos mundos son propios de esta segunda mitad de la historia: el **campamento** incluye
el altar de las planchas, un atril y un huerto de árboles de fruta; el **desierto del sur** tiene el
campamento de Ismael y el surco por donde avanza la Liahona; el **valle de la visión** reúne el árbol
de la vida, la barra de hierro y la masa de tinieblas del oeste.
El guion vive en `src/datos/guion.js`: **8 capítulos, 54 pasos y 59 diálogos**. Cada capítulo
tiene su escena, su ambiente musical y su texto de entrada; cada paso indica un objetivo y el
evento que lo completa.

| Capítulo | Pasos |
| --- | --- |
| 1. Las visiones de Lehi | 6 (`vision`, `predica`, `mercader`, `sueno`, `familia`, `salida`) |
| 2. El desierto y el valle de Lemuel | 9 |
| 3. Las suertes y la huida | 8 |
| 4. El tesoro de Labán | 5 |
| 5. El regreso al valle | 6 |
| 6. El propósito de los anales | 5 |
| 7. La partida con la familia de Ismael | 7 |
| 8. El árbol de la vida | 8 |

### La decoración de los escenarios

Cada mundo está poblado, no vacío. `src/escenas.js` coloca los props de cada lugar y
`src/motor/mundo.js` los construye con geometría:

| Prop | Qué es |
| --- | --- |
| `crearPuesto` | Un puesto de mercado con toldo, cuatro postes y vasijas de barro sobre la mesa |
| `crearCesto` | Un cesto de mimbre con fruta asomando |
| `crearJarra` | Una jarra grande de barro con asa |
| `crearBanco` | Un banco de madera con respaldo |
| `crearAlfombra` | Una alfombra tendida en el suelo |
| `crearFardo` | Un fardo de grano atado, de los que se guardan en los anales |
| `crearLetrero` | Un letrero de madera con el nombre del oficio |
| `crearEscalera` | Una escalera de piedra ante la puerta |
| `crearFarol` | Un farol de aceite para las calles de noche |
| `crearCamello` | Un camello con sus jorobas y sus cargas |
| `crearHierba` / `crearArbusto` | Matas de hierba y arbustos que rompen el suelo liso |

El reparto:

| Escenario | Qué tiene además del terreno |
| --- | --- |
| `ciudad1` | Mercado con ocho puestos, cestos, jarras, bancos, alfombras, escaleras, letreros, camellos y vegetación |
| `ciudad4` | Lo mismo, pero **sin mercado**: de noche Nefi entra a hurtadillas en casa de Labán y un mercado abierto delataria el movimiento. Solo quedan los faroles |
| `desierto` | Tiendas del viaje, camellos, fardos y cestas |
| `valle` | El campamento de Lehi: tiendas, camellos, enseres y pradera |
| `liahona` | El campamento de Ismael con sus cestas, jarras y camellos |
| `arbol` | Los enseres del huerto de semillas y los camellos de la familia |
| `campamento` | Fardos de grano, cestas, jarras, un puesto de guardia, bancos, alfombras y el letrero del campamento |
| `desiertoSur` | El campamento de Ismael con sus enseres, camellos, un puesto de guardia y la vegetación rala de la arena |
| `vision` | El huerto de semillas con sus fardos y cestas, un puesto junto a la tienda y la vegetación luminosa del valle |

La luz importa tanto como los objetos: los ambientes `ocaso` y `atardecer` tienen el sol bajo,
y con el filtro de cine de three.js el suelo se leía casi negro. El sol está más alto y menos
saturado, la exposición sube a 1.35 y las antorchas y el pilar de fuego tienen un alcance corto,
para que la noche sea una sucesión de charcos de luz y no un baño de color.

### La música y los efectos

Todo el sonido se sintetiza con WebAudio, sin ficheros de audio externos. `src/motor/ambientes.js`
define diez temas musicales y el motor los elige por capítulo:

| Tema | Capítulo | Carácter |
| --- | --- | --- |
| `jerusalen` | 1 y 3 | Modo frigio, solemne y antiguo |
| `desierto` | 2 | Pentatónica menor, árida y solitaria |
| `tension` | 4 | Frigio acelerado, con pulso marcado |
| `campamento` | 5 | Apertura luminosa al regresar al valle |
| `anales` | 6 | Tema pausado de lectura |
| `liahona` | 7 | Arpegio tenso, con acento grave |
| `tinieblas` | 8 | Grave y anónima, para la obscuridad de la visión |

Sobre la música se superpone el paisaje continuo (viento, polvo y animales según la hora y el
lugar) y los efectos puntuales: `campana`, `tension`, `liahona`, `agua`, `fruto`, `escribir`,
`amanecer`, `cadenas`, `desatado`, `tinieblas`, `sembrar` y `voz`.

### La tentación: el mercader de la plaza

En el capítulo 1, entre la predicación de Lehi y la conversación con su padre, un mercader
corta a Nefi el paso en la plaza. Ofrece **tres piezas de plata** y una parte de las ventas por
llevarle un cargamento de sedas a lo largo del mar: un trato que lo ataría a la ciudad y lo
apartaría del mandato de su padre. La tentación no interrumpe la historia —el paso es normal y
el juego continúa— pero sí cambia lo que Nefi aprende.

El diálogo `c1_mercader` ofrece tres respuestas, y las tres dejan una entrada en el diario
citando 1 Nefi 1:15-16:

| Respuesta | Atributos | Lo que pasa |
| --- | --- | --- |
| Aceptar | `amor` +1 | Toma la plata y, al ver a su padre en el sur, se la devuelve: «Yo no soy de los que se quedan» |
| Rechazar | `fe` +1, `obediencia` +1 | «La plata se gasta. La fe no.» El mercader vuelve a su carro sin decir nada |
| Preguntar por las visiones | `fe` +1 | El mercader habla de un libro y de una voz en la cabeza de Lehi; Nefi responde que no va a ser de los que quieren |

Al final del diálogo, Nefi mira al sur, hacia la puerta de la ciudad y el camino del desierto, y
elige el sur. Es la primera decisión del juego en la que el mundo externo —el comercio, la plata,
lo que la ciudad ofrece— compite con el propósito de Nefi.

### Decisiones de diseño

- **Sin dependencias de npm.** `package.json` sólo agrupa los scripts; three.js va en `vendor/`
  para que el juego funcione sin red y sin paso de instalación.
- **Lógica separada del render.** `src/juego.js` y `src/datos/` no importan three.js, así que se
  pueden probar en Node sin navegador.
- **Progreso persistente.** La partida se guarda en `localStorage`; el diario registra lo que has
  hecho y los atributos (fe, obediencia, amor) acumulan según tus decisiones.
- **Los modelos no bloquean el juego.** Los `.glb` se cargan en segundo plano y sustituyen a la
  figura de primitivas cuando llegan. Si una carga falla, el juego sigue con la figura de
  primitivas: nunca se queda un personaje sin dibujar.
- **Un solo modelo, muchos personajes.** La familia, la gente de la ciudad y los animales se
  reparten los 19 `.glb`; quien comparte modelo comparte también escala. La escala de cada
  modelo se midió en el navegador para que los seis personajes de la familia midieran lo
  mismo (1.75) y los demás conservaran las proporciones de su propio cuerpo.

## Licencia

El código del juego está bajo licencia MIT (ver `LICENSE`). Dos notas dentro de ese archivo:

- **three.js r187** (`vendor/`) está bajo licencia MIT de three.js Authors.
- El texto de 1 Nefi citado en `src/datos/versiculos.js` es propiedad de Intellectual Reserve, Inc.
  y se cita para uso no comercial con atribución.
