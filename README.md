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

Estado actual: **1520 comprobaciones, 0 fallos**.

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
modelos/              Los seis modelos .glb de los personajes principales
vendor/
  three.module.js     three.js r187 (MIT), servido en local para evitar CDN
  three.core.js
  addons/             GLTFLoader y sus utilidades, tambien en local
```

### Los modelos 3D de los personajes

Todos los personajes con los que interactúa la familia tienen su propio modelo 3D en
`modelos/`. Son archivos `.glb` con una jerarquia de articulaciones, y el motor elige la
animación segun lo que hace el personaje.

| Modelo | Quién | Animaciones |
| --- | --- | --- |
| `nefi`, `lehi`, `sariah`, `laman`, `lemuel`, `sam` | La familia | idle, caminar, correr, saltar, saludar |
| `zoram`, `laban`, `angel` | Zoram, Labán y el ángel | las anteriores, más `dormido`, `flotar` y `aparecer` |
| `nino`, `panadera`, `aguadora`, `pastor`, `mercader`, `sacerdote` | La gente de la ciudad | idle, caminar, correr, saltar, saludar |
| `perro`, `vaca` | Animales de cuatro patas | idle, caminar, correr, `ladrar` o `pastar` |
| `cuervo`, `paloma` | Aves | idle, caminar, `volar`, `picotear` |

El motor reconoce tres tipos de esqueleto —humanoide, cuadrúpedo y ave— y reproduce la animación
que corresponde a cada uno. Los animales tienen sus gestos propios (`picotear`, `pastar`,
`ladrar`), y el ángel flota sobre el suelo mientras está en escena.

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

### Decisiones de diseño

- **Sin dependencias de npm.** `package.json` sólo agrupa los scripts; three.js va en `vendor/`
  para que el juego funcione sin red y sin paso de instalación.
- **Lógica separada del render.** `src/juego.js` y `src/datos/` no importan three.js, así que se
  pueden probar en Node sin navegador.
- **Progreso persistente.** La partida se guarda en `localStorage`; el diario registra lo que has
  hecho y los atributos (fe, obediencia, amor) acumulan según tus decisiones.

## Licencia

El código del juego está bajo licencia MIT (ver `LICENSE`). Dos notas dentro de ese archivo:

- **three.js r187** (`vendor/`) está bajo licencia MIT de three.js Authors.
- El texto de 1 Nefi citado en `src/datos/versiculos.js` es propiedad de Intellectual Reserve, Inc.
  y se cita para uso no comercial con atribución.
