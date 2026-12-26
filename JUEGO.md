# Diseño del juego — Nefi RPG (1 Nefi)

Este documento es el plan para que el juego deje de ser una historia contada y pase a ser
algo que se quiere jugar. Describe el problema, la idea central, los sistemas, el mapa de las
22 mecánicas por capítulo y la hoja de ruta con costes.

No es un documento de "ideas bonitas": cada sección dice **qué se cambia, dónde y cuánto
cuesta**. Al final hay una lista de fases que se pueden ir haciendo una a una, con el juego
siempre en estado jugable.

---

## 0. Resumen en una página

**El problema.** El bucle actual es *caminar hasta un punto → Enter → leer → repetir*. El
jugador no hace nada que el relato no le cuente, no puede fallar de verdad, y las tres
métricas (`fe`, `obediencia`, `amor`) no cambian nada. El final además ya se sabe: el juego
se titula "1 Nefi".

**La idea.** Se gana **sabiendo el libro**. El texto de 1 Nefi deja de ser la explicación de
lo que pasa y pasa a ser la **munición** del jugador: en los momentos de miedo, tentación o
decisión, se reza eligiendo un versículo de los que ya has leído. Si aciertas, la fe sube y
la crisis se calma. Después de un rato jugando, el niño que lo juega repite 1 Nefi sin
querer y quiere seguir leyendo no por la tarea, sino por el poder.

**El bucle de juego** (30 segundos):

```
explorar ──► encontrar algo (un secreto, una pista, un NPC)
   │
   ├─► actuar  (rezar un versículo / trabajar / hablar / obrar)
   └─► ver     (el mundo cambia: una puerta, un diálogo nuevo, una familia más cerca)
```

**El bucle de sesión** (5–10 minutos): un episodio = un objetivo claro + una complicación
+ una recompensa + un gancho para el siguiente.

**Lo que cambia respecto a hoy:**

| Hoy | Después |
| --- | --- |
| Los textos cuentan | El texto **pregunta**: eliges y aciertas |
| `fe`/`obediencia`/`amor` suman y nada más | Ordenan la familia: te Ayudan, te Ignoran o te Traicionan |
| Los retos salen en 3 capítulos | Hay **una labor o reto por capítulo** |
| El marcador te lleva | Los indicios te describen el sitio y tú lo encuentras |
| Se puede fallar y se reintenta | Se puede fallar y **perder algo** (fe, provisiones, confianza) |
| 22 capítulos de pasillo | 22 episodios + un campamento (hub) + mundo abierto entre ellos |

---

## 1. El problema, en detalle

1. **Cero agencia.** Todo lo que el jugador hace está escrito de antemano. Las decisiones
   (`eleccion` en `src/datos/guion.js`) dan `fe`/`obediencia`/`amor` y nada lee esos números:
   son decorativos.
2. **Cero riesgo.** Los cuatro retos (`proteger`, `esquivar`, `liberarse`, `resistir`) se
   pueden reintentar sin coste. No hay nada que perder.
3. **Cero curiosidad.** El paso tiene `guia: { zona: ... }` y un marcador en pantalla. El
   juego no espera que el jugador mire nada por su cuenta.
4. **Cero construcción.** `fe`, `obediencia` y `amor` no abren puertas, no desbloquean, no
   cambian una escena. Son tres números que nadie mira.
5. **Todo el texto va en pantalla.** Para un jugador joven, leer párrafos largos es la vía
   rápida a pulsar Enter sin leer. Y si pulsa Enter sin leer, **no pasa nada**: el juego
   avanza igual. Eso es exactamente lo que un jugador joven detecta ("aquí no importa lo que
   haga").

El arreglo no es añadir más texto ni más capítulos: es **cambiar lo que el jugador hace**.

---

## 2. La idea central: se gana sabiendo el libro

### 2.1 El verso es munición

Nuevo sistema `rezar` (módulo nuevo `src/motor/rezar.js`):

- El juego guarda qué versículos ha desbloqueado el jugador (`1 Nefi 1:1`, `1 Nefi 2:5`…),
  tomados del `diario` que ya se rellena con `ef.diario`.
- En los momentos críticos (desierto de noche, la tentación del arco, la tormenta, el
  juicio) se abre una pantalla de **elección de versículo**: 3 opciones, una es la que
  corresponde a la situación, las otras dos son de otros capítulos.
- El jugador puede **consultar** el diario durante la elección (con penalty: se consume un
  poco de fe), así que el juego no castiga al que no se sabe el texto de memoria: castiga al
  que no quiere mirar.
- Si aciertas: `fe` sube, la crisis se calma, y se desbloquea un ** eco** (una frase corta
  que el juego repite en un momento clave posterior).
- Si fallas: la crisis te golpea (pierdes vida, o pierdes `fe`, o se adelanta un hermano).

Esto hace que leer el texto tenga un motivo *dentro* del juego, y que la experiencia se
pegue a 1 Nefi de una forma que ningún otro juego de la Biblia puede.

### 2.2 El diario es la colección

El `diario` actual (`src/motor/ui.js`) es una lista de entradas. Se convierte en:

- **Versículos aprendidos** (con el texto y la referencia).
- **Secretos encontrados** (con una imagen del objeto).
- **Personas conocidas** (con su estado actual de ánimo).
- **La familia** (una ficha por miembro, con su `fe` hacia ti).

Es a la vez un diario de la partida y una guía de colección. Y es lo que el jugador abre
cuando tiene un rato muerto: pura información que le dice qué le falta.

### 2.3 El indicador se convierte en brújula

El `guia: { zona: ... }` y el marcador en pantalla se sustituyen por **indicios**:

- En vez de "Ve al astillero", el juego dice: *"El barco está en la arena, con la proa
  apuntando al mar. Está al norte de donde campáis, y desde allí se oye el martillo."*
- La Liahona (`aplicarLiahona` en `src/main.js`) puede dar la ruta literal cuando el jugador
  ya ha desbloqueado esa capacidad.

El jugador pequeño no tiene GPS: hay que darle **pistas del mundo**, no coordenadas.

---

## 3. Estructura del juego

### 3.1 Episodios

Cada capítulo de 1 Nefi se reescribe como un episodio de 5–10 minutos con esta forma:

| Parte | Qué es | Duración |
| --- | --- | --- |
| **Objetivo** | Una frase en el HUD ("Tala los maderos del barco") | 5 s de lectura |
| **Complicación** | Un evento que cambia el plan (Laman pregunta por el fruto, llega la tormenta) | 1–3 min |
| **Decisión** | Una elección que **cuesta algo** | 30 s |
| **Recompensa** | Un objeto, un secreto, un verso nuevo, una mejora de la familia | 30 s |
| **Gancho** | La escena siguiente planteada como pregunta, no como resumen | 10 s |

Cambio de rotulación: la cabecera deja de decir "1 Nefi 18 — La travesía" y pasa a decir
"La travesía" con la cita del versículo *dentro* del diario. Etiquetar cada escena como
"capítulo bíblico" convierte cualquier escena en "lectura".

### 3.2 El campamento: hub

El campamento (o la tienda) es el lugar al que se vuelve:

- **Hablar con cada uno**: Laman, Lemuel, Sam, Zoram, las mujeres, los hijos. Cada uno tiene
  un estado (contento, inquieto, resentido) derivado de tus métricas y de lo que hiciste.
- **Labores**: tareas cortas que dan recursos (talar, llevar agua, remendar, costura, cazar).
  Cada labor es un minigame distinto y una razón para volver.
- **El mástil**: punto de guardado y pantalla de progreso (capítulo, recursos, verso del día).
- **La vigilia**: cada noche se decide quién hace qué al día siguiente. Si mandas a Laman a
  talar y no le gusta, `obediencia` baja.

### 3.3 Mundo abierto entre episodios

El desierto, la costa y la ciudad tienen que poder visitarse **fuera** del guion:

- Recursos (leña, agua, mineral, semillas) repartidos por el mapa.
- Puntos de interés que dan pistas sobre lo que viene (un fantasma que va a un lugar, una
  cuerda cortada, huellas).
- Los NPC con rutas propias: Laman va a la mina cuando está inquieto. Si llegas allí antes
  que él, pasa algo.

---

## 4. Los sistemas

### 4.1 Las tres virtudes se convierten en estados de la familia

`fe`, `obediencia` y `amor` pasan de ser contadores a ser **tres estados con efectos
observables**:

| Virtud | Qué representa | Si está alta | Si está baja |
| --- | --- | --- | --- |
| `fe` | La confianza en el Señor | Puedes rezar en cualquier crisis; la `Liahona` te guía | La `Liahona` se apaga; las crisis te pillan con más fuerza |
| `obediencia` | La unidad de la familia | Te esperan, te siguen, te avisan | **Se te adelantan**: Laman y Lemuel hacen lo que quieren (y el mundo cambia sin ti) |
| `amor` | El vínculo con la familia | Te cuentan secretos, tetois comparten objetos | Nadie te ayuda; lasLaboratory de las mujeres se cierran |

**El primer branching real**: el capítulo 7 (las ligaduras) tiene dos versiones del mismo
paso según `obediencia`. En la alta, Laman te escucha y hay un diálogo. En la baja, te
dispara mientras caminas y el episodio cambia de estructura. Con eso, el mismo capítulo se
juega distinto en cada partida, y el jugador lo nota en los primeros minutos.

### 4.2 El rezo (núcleo)

```
rezar(versiculos, situacion) → { acierto, fe, eco }
```

- El jugador elige de entre 3–4 versículos que ha desbloqueado.
- El acierto se decide por **etiquetas** (el verso declara `temas: ["miedo", "desierto"]`),
  no por texto libre: así funciona con cualquier cantidad de contenido nuevo.
- Rezar **cuesta tiempo** en el mundo (2–4 s de animación con las manos juntas) → es una
  decisión de ritmo, no un menú.
- Cada rezo acertado deja un **eco**: una frase que se repite en un momento clave (el barco
  varado, la entrega de las planchas, el juicio). Eso convierte el versículo en un recuerdo
  personal del jugador.

### 4.3 Recursos y labores

Cuatro recursos, cero complicación:

| Recurso | Para qué | Dónde sale |
| --- | --- | --- |
| `leña` | Fuego, cal, cocina | Labor en el bosque |
| `agua` | Sed (mecánica del desierto) | Río, pozo, lluvia |
| `semillas` | Huerto (cap. 5), provisiones del barco | Huerto, seeds del mercado |
| `mineral` | Herramientas, fragua (cap. 17) | Mina |

El desierto lleva **sed**: un medidor que sube si no bebes. Beber cuesta tiempo. Beber con la
familia reunida sube `amor`. Beber solo, de noche, baja `fe`. Cada decisión pequeña importa
un poco: es la textura del juego.

### 4.4 Peligro y fracaso

Hoy casi nada puede salir mal. Se introducen tres formas de perder:

1. **Peligro físico** (el desierto, las flechas del cap. 7, la tormenta del cap. 18): si
   fallas, pierdes vida; si mueres, el episodio te devuelve al último campfire **con una
   pérdida concreta** (un día de comida, la mitad de la `fe`, o un hermano que se marcha).
2. **Pérdida moral**: mentir, robar, tomar el arco (cap. 8) → `obediencia` baja y la familia
   se entera. Se puede recuperar, pero cuesta.
3. **Pérdida de recursos**: sin leña no hay fuego y no se puede rezar de noche.

### 4.5 Secretos

Cada escena con 3–5 objetos escondidos, detectables por cercanía (el mismo sistema que las
zonas) o por mirar (`camera` + foco). Se registran en el diario con su texto. Hay **una
colección** (50–80 piezas) y cada capítulo tiene 1 secreto que **cambia algo** (un atajo, un
objeto, un diálogo, un final alternativo del episodio).

Los secretos son la razón principal para explorar, y explorar es lo que convierte una
escena en un sitio.

### 4.6 Progresión

Un **árbol de virtudes** (nodos con coste de `fe`/`obediencia`/`amor`):

- 3 puertas de fe: *Oración en el desierto* (rezar sin crise), *Ojo de la Liahona* (la brújula
  activa), *Palabra de corrección* (diálogo con opción extra).
- 3 de obediencia: *Mando* (redistribuir labores), *Vanguardia* (ir delante de los hermanos),
  *Pacto* (los hermanos te cubren en las crises).
- 3 de amor: *Confesión* (pistas ocultas), *Hoguera compartida* (subir `amor` en grupo),
  *Manos que sostienen* (salvar a un miembro en una crisis).

Los desbloqueables de pago: **ropas** (las de Labán ya existen: `repintar`), **escenas
extra** del mapa, **companions** (un perro, el cuervo), **modos** (see §7).

---

## 5. Catálogo de minigames

Los retos existentes (`src/motor/reto.js`) se reutilizan; se añaden tipos nuevos con el mismo
esqueleto (`crearBatalla` → `TIPOS_RETO`):

| Tipo | Mecánica | Dónde | Qué da |
| --- | --- | --- | --- |
| `talar` | Golpes a ritmo, la madera se astilla con cada golpe | Cap. 16 (hecho) | `leña` |
| `minar` | Memorizar el camino de la veta bajo tierra | Cap. 17 (hecho) | `mineral` |
| `coser` | Coser una vela: ritmo y precisión | Cap. 17 (hecho) | `leña` |
| `remar` | Mantener la proa con el oleaje | Cap. 18 (hecho) | `obediencia` |
| `cazar` | Aiming con el arco (y la tentación de usarlo) | Cap. 8 | `amor`/`obediencia` |
| `esquivar` | Flechas de Laman (ya existe) | Cap. 7 | vida |
| `resistir` | La gran visión (ya existe) | Cap. 1 | `fe` |
| `no_mirar` | El árbol: no hagas nada durante X segundos | Cap. 12 (hecho) | `fe` |
| `sembrar` | Sembrar el huerto, montoncito por montoncito | Cap. 5 (hecho) | semillas |
| `seguir_rastro` | Seguir huellas sin pisarlas | Cap. 4–6 | pistas |
| — | El objeto escondido del capítulo: uno por capítulo, con pista | Cap. 1–22 (hecho) | colección |
| `rezar` | Elegir versículo bajo presión | crisis | `fe`, eco |

Regla de diseño: **un minigame por episodio**, en el momento de más tensión, y que nunca
pueda resolverse con Enter.

---

## 6. Presentación: lo que hace que se sienta "jugable"

Barato y enorme impacto. Es la Fase 0 de la hoja de ruta.

1. **Cortar el texto en pantalla.** La narración va a 2 líneas como mucho; lo que explica se
   dice con voz, cámara y animación. El texto largo vive en el diario.
2. **Cámara con intención.** Hoy la cámara es un tres píxeles detrás. Que se acerque en una
   visión, que se aparte cuando la familia camina, que mire a quien habla.
3. **Los NPC hablan con el cuerpo.** Las animaciones ya existen (`idle`, `caminar`, `correr`,
   `saltar`, `saludar`) y `posturas.js` tiene `orar`, `arrodillado`, `sentado`. Que el NPC se
   gire a ti al hablar, que se acerque, que mire lo que miras.
4. **Sonido por acción**, no solo por texto: pasos, madera, agua, viento, la voz del Señor.
   Ya hay `audio.ambiente` y sonidos por línea (`sonido: "voz"`); el trabajo es ponerlos en los
   sitios donde faltan.
5. **HUD con movimiento**: las barras de `fe`/`obediencia`/`amor` se mueven al cambiar, con
   sonido y destello; el objetivo se escribe letra a letra; los números grandes son para
   cuando importan, no siempre.
6. **Transiciones vivas**: el fundido a negro es correcto para el cambio de escena del barco,
   pero dentro de una escena el paso de un paso a otro debe ser una *cámara* que te lleva.
7. **Sacudidas y feedback** en los retos: hoy una pérdida de vida se refleja en una barra.
   Que la pantalla vibre, que el sonido golpee.

---

## 7. Modo difícil: las reglas del libro

Un modo opcional (un interruptor en el menú, o el segundo playthrough) donde el juego aplica
las reglas del texto:

- **Mentir** cuesta `fe` (y hay.dialogos donde la mentira es la única salida).
- **No hay reintentos gratuitos** en los retos: si fallas, mueres y vuelves al campfire.
- **La `Liahona` solo funciona si te has порado bien**: rezar es gratis una vez al día.
- Los hermanos vigilan: si te salts un mandamiento, se enteran.

Este modo es lo que convierte el texto en reglas y hace que conocer el libro importe de
verdad.

---

## 8. Social (fase tardía, solo si hay comunidad)

La infraestructura ya está (`nube/src/index.js`, el Worker con KV, el panel de visitas con
mapa). Con la base de jugadores que hay hoy, lo social no es prioritario; pero si lo hay:

- **El templo común**: todos los jugadores dejan una ofrenda en un templo que se construye
  entre todos (el KV ya sabe contar y agrupar).
- **Citas del día**: cada día el juego sugiere un versículo; los jugadores pueden dejar su
  versión y se ven las de otros.
- **Tabla de lectura**: quién ha leído más capítulos, sin{#es} de⬜ sin nada.

Nada de esto toca el núcleo del juego: es una capa encima.

---

## 9. Diseño técnico

### 9.1 Datos nuevos

En `src/datos/guion.js`:

```js
// Un episodio gana un "reto" de labor y un objetivo claro:
{
  id: 17,
  titulo: "La fragua",
  labor: { tipo: "talar", zona: "astillero", dialogo: "c17_talar" },
  objetivo: "Tala los maderos que faltan para el barco",
  ...
}

// Un dialogo puede exigir un versiculo (crisis):
c17_peligro: {
  crisis: { rezar: true, situacion: "miedo" },
  lineas: [ ... ]
}

// Las elecciones pueden costar de verdad:
{ t: "Coger el arco", ef: { obediencia: -2, objeto: "arco" }, sigue: [ ... ] }
```

En `src/datos/mapa.js`:

```js
costa: {
  ...
  secretos: [ { id: "concha", x: -6, z: 22, texto: "..." } ],
  recursos: [ { tipo: "leña", x: 8, z: -18, cantidad: 2 } ],
  rutinas: { laman: [ { x: 20, z: 14 } ] },
}
```

### 9.2 Módulos nuevos

| Módulo | Responsabilidad |
| --- | --- |
| `src/motor/rezar.js` | Elección de versículo, acierto por temas, eco, coste |
| `src/motor/versiculos.js` | Índice de versículos con temas, y qué versículo sirve para cada crisis |
| `src/motor/labores.js` | Labores y minigames nuevos (`talar`, `minar`, `coser`, `remar`, `no_mirar`) |
| `src/motor/secretos.js` | Detección, registro y catálogo |
| `src/motor/recursos.js` | Recursos, sed/hambre, inventario ampliado |
| `src/motor/familia.js` | Estado de cada miembro, rutinas, reacciones a tus decisiones |
| `src/motor/arbol.js` | Árbol de virtudes y desbloqueables |

Los retos de `src/motor/reto.js` siguen siendo el sitio natural para las nuevas mecánicas:
`crearBatalla` ya tiene la estructura (datos, azar, `actualizar`), y `retoUI.js` ya sabe
dibujar cuatro tipos. Añadir `talar` es añadir un `case` y su dibujo.

### 9.3 El estado de la partida

`src/juego.js` (`estadoInicialDe`) ya guarda: capítulo, paso, progreso, inventario, y las
tres métricas. Se amplía con:

```js
versiculos: [],      // refs desbloqueadas
secretos: [],        // ids encontrados
recursos: { leña: 0, agua: 0, semillas: 0, mineral: 0 },
ecos: [],            // frases que el jugador ha ganado
arbol: [],           // ids de virtudes desbloqueadas
familia: {},         // estado por miembro
```

Todo eso se guarda solo en la nube (el `guardado.js` ya serializa el estado entero) y es
retrocompatible: los estados viejos no tienen esas claves y el juego usa valores por defecto.

### 9.4 Qué NO se toca

- El **esqueleto y las animaciones** de los 32 modelos (los genera `tools/generar_modelos.py`).
- La **nube** (Worker + KV) y el **panel de visitas**: se les puede añadir cosas, no hay que
  rehacerlos.
- La **carga de textos** (`DIALOGOS`, `CAPITULOS`): el formato actual ya admite casi todo lo
  que se necesita (`ef`, `ef.diario`, `ef.objeto`, `reto`, `liahona`, `mostrar`, `ocultar`).

---

## 10. Hoja de ruta

Cada fase deja el juego mejor y jugable; ninguna depende de que se terminen las anteriores.

| Fase | Qué es | Coste | Entregable | Estado |
| --- | --- | --- | --- | --- |
| **0. Sensación** | Recortar texto, cámara con intención, gestos al hablar, sonido, HUD con movimiento | 2–3 días | El juego se siente jugable aunque el contenido siga igual | Hecha |
| **1. El verso** | `rezar.js` + `versiculos.js`: elegir versículo en 4–6 crisis del cap. 1–8 | 5 días | El gancho único: se gana sabiendo el libro | Hecha: seis crisis |
| **2. Las métricas importan** | Estados de la familia + una rama real (cap. 7) | 7 días | Dos partidas distintas en el mismo capítulo | Empezada: la familia obedece y el cap. 7 tiene dos versiones |
| **3. Labores** | `labores.js`: 4 minigames nuevos + 1 labor por capítulo | 7 días | Un reto por episodio, sin Enter | Empezada: 7 labores (cap. 5, 12, 16, 17 y 18) |
| **4. Secretos** | `secretos.js` + 3–5 por escena + diario-colección | 5 días | Razón para explorar | Empezada: un objeto por capítulo y el diario-colección |
| **5. El campamento** | Hub: familiares con estado, labores, mástil | 7 días | Un sitio al que volver |
| **6. Peligro** | Sed, flechas, arco con tentación, modo difícil | 7 días | Se puede fallar y perder algo | Empezada: fallar cuesta comida, fe o un hermano |
| **7. Social** | Templo común, citas del día | 5 días | Solo si hay comunidad |

**Orden recomendado:** 0 → 1 → 3 → 2 → 4 → 5 → 6. La Fase 0 es la más barata y la que más
cambia la percepción; la Fase 1 es la que da identidad al juego.

---

## 11. Cómo se sabe si funciona

Sin métricas esto es opinión. Con estas se puede decidir:

| Métrica | Objetivo |
| --- | --- |
| Minutos por sesión | > 12 (hoy, por capítulo,Probably está en 3–4) |
| % de capítulos con un fallo | > 40 % (que el jugador falle al menos una vez) |
| % de sesiones que usan `rezar` | > 50 % tras unlocked |
| Secretos encontrados por partida | 6–10 (de ~60) |
| Rejugabilidad: partidas que llegan al cap. 12 | > 25 % |
| Pregunta de salida a 10 años: "¿quieres seguir jugando?" | "sí" |

La métrica que más importa es la última: un niño al que le dicen "puedes leer más 1 Nefi"
en el juego y lo lee por su cuenta. Eso es el objetivo final del proyecto.
