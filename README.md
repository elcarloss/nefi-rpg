# El viaje de Nefi

Juego de rol 3D en el navegador basado en **1 Nefi, capítulos 1 a 22** del Libro de Mormón.

Navegas un mundo tridimensional mientras recorres la historia de Nefi: las visiones de Lehi,
la partida al desierto, las planchas de bronce, la casa de Labán, la persecución, el regreso al
valle con las planchas, los anales, el viaje a casa de Ismael, el árbol de la vida, la visión de
Nefi, la Liahona y el arco de madera, el barco y la travesía hasta la tierra prometida. Las
decisiones que tomas no cambian las Escrituras, pero sí lo que aprendes en el camino.

La partida completa cubre los veintidós capítulos de 1 Nefi. Cada uno tiene su propio mundo,
su propia música de fondo y sus efectos de sonido.

Todo el texto citado procede de 1 Nefi.

El plan para que el juego deje de ser una historia contada y pase a ser algo que se quiere
jugar —el gancho central, los sistemas, el mapa de mecánicas por capítulo y la hoja de
ruta— está en [`JUEGO.md`](JUEGO.md).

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

## Android

El juego también se puede instalar como una app de Android: un APK que lleva dentro todos los
archivos y funciona sin servidor y sin internet. El proyecto está en `android/`: una sola
pantalla (`MainActivity`) con un WebView que sirve los archivos del APK desde un origen `https`
propio, para que los módulos ES y los modelos `.glb` carguen igual que en un servidor web.

- Pide solo permiso de internet, y unicamente para la sincronizacion de la cuenta; el juego funciona igual sin ella.
- Va a pantalla completa y en horizontal, y separa los controles de la muesca.
- El botón de atrás abre el menú, lo cierra, cierra el diario o sale desde el título.
- El sonido se detiene cuando la app pasa a segundo plano.
- Las partidas se guardan en el propio teléfono.
- Requiere Android 8.0 o superior.

Para compilarlo hace falta un JDK 17 o superior (con `javac`) y el SDK de Android:

```bash
android/compilar.sh debug     # genera android/app/build/outputs/apk/debug/app-debug.apk
android/compilar.sh release   # genera android/app/build/outputs/apk/release/app-release.apk
```

Los archivos del juego se copian dentro del APK en cada compilación (la tarea
`sincronizarJuego`), así que el APK siempre lleva la última versión de `index.html`,
`estilos.css`, `favicon.svg`, `favicon.ico`, `src/`, `vendor/` y `modelos/`: no hay una copia de ellos en el repositorio.

Para instalarlo en un teléfono, activa «Instalar apps desconocidas» y abre el APK, o con el
teléfono conectado por USB:

```bash
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
```

El APK de depuración está firmado con la clave de pruebas de Android: sirve para instalarlo
directamente, no para Google Play.

### La firma de release

El APK de release se firma con una clave propia, que es la que sirve para publicar. Las
credenenciales viven en `android/keystore.properties`, que **no se versiona** (está en el
`.gitignore`, junto con `*.jks` y `*.keystore`). Si ese archivo no existe, el APK sale sin
firmar y se puede probar, pero no se instala.

El archivo tiene cuatro líneas:

```properties
storeFile=/ruta/a/tu/clave.jks
storePassword=...
keyAlias=nefi
keyPassword=...
```

Para generar la clave desde cero:

```bash
keytool -genkeypair -v -keystore ~/.android/keystores/nefi-release.jks -alias nefi \
        -keyalg RSA -keysize 2048 -validity 10000
```

Para Google Play hay que generar además un `.aab` (`./gradlew bundleRelease`) y subirlo al
Play Console.

### Los dos APKconviven

La versión en inglés (`nefi-rpg-en`) usa un `applicationId` distinto
(`com.comoasiapps.nephisjourney` frente a `com.comoasiapps.viajedenefi`), así que las dos
apps se pueden tener instaladas a la vez en el mismo teléfono.

## Las cuentas y la partida en la nube

El juego tiene dos modos de jugar:

- **Con cuenta**: se crea una cuenta con un usuario y una clave, y la partida se
  guarda **en este equipo y en la nube**, cifrada. Se puede seguir en otro
  equipo: se entra con el mismo usuario y la misma clave.
- **Como invitado**: se juega sin cuenta y **la partida no se guarda en ninguna
  parte**: se pierde al cerrar la pestana. El titulo lo avisa antes de empezar.

Cada cuenta tiene su propia casilla, asi que varias personas pueden jugar en el
mismo equipo sin pisarse.

### La clave nunca sale del navegador

De la clave del usuario se derivan dos claves con PBKDF2-HMAC-SHA256 (600.000
vueltas):

- Una **cifra** la partida con AES-GCM. Se queda en el equipo del jugador.
- La otra es una **huella** que demuestra que quien entra es el dueno de la
  cuenta. Esa es la unica que va al servidor.

El servidor guarda la sal, las iteraciones, la huella y el texto cifrado: puede
comprobar una clave pero **no puede abrir la partida**. La partida se comprime
antes de cifrarla, asi que una partida completa pasa de 16 KB a unos 6 KB.

### Donde vive la nube

La API es un **Worker de Cloudflare** con un espacio de KV, que ademas sirve el
juego: el juego y la API estan en el mismo origen, asi que no hace falta
configurar nada. La guia de despliegue esta en [`nube/README.md`](nube/README.md).

Esta desplegado en **<https://nefi-rpg.davburgos7.workers.dev>**: ahi se juega
y ahi esta la API de las cuentas. El espacio de KV se llama `NEFI`.

Para publicar una version nueva (traer el commit, redesplegar el Worker y
reiniciar el servidor del tunel) esta el paso a paso en
[`DESPLIEGUE.md`](DESPLIEGUE.md).

Mientras tanto, el servidor local (`tools/servidor.py`) trae la misma API
guardada en `nube_local.json`, para poder probarlo todo en este equipo sin
desplegar nada.

### Las estadísticas del juego

La sección de estadísticas solo la ve el usuario **calarcon**: el boton aparece
en el titulo y en el menu de pausa cuando la sesion es la suya, y el servidor
solo entrega los datos a esa sesion (`GET /api/estadisticas`).

Muestra:

- **Visitas** y **visitantes** (direcciones IP distintas).
- **Usuarios registrados**, con su fecha de alta, sus visitas y su tiempo.
- **Tiempo conectado** de cada sesion: cuenta solo mientras la pestana esta a
  la vista.
- **De donde se conectan**: la IP de cada visita, el pais que da Cloudflare y
  el navegador. Una visita que cambia de red a mitad de partida cuenta en su
  ultima IP.

Cada aviso de visita lleva la sesion con la que se juega: el servidor comprueba
de quien es y no se cree un nombre que le mande el navegador. Las visitas viven
30 dias. Las direcciones IP son datos personales: se guardan para poder
geolocalizar en el futuro y solo las ve calarcon.

### El geolocalizador

El juego sabe en que parte del mundo esta cada jugador. Hay dos caminos, y los dos
terminan en el mismo mapa:

- **Por IP**: cada visita nueva se manda al geolocalizador, que consulta de que
  pais y ciudad viene esa direccion. Es una estimacion: da la ciudad, no la calle.
- **Por GPS**: el jugador elige «Compartir ubicacion» en el menu (o en el titulo).
  Ahi esta su consentimiento: hasta que no lo elige, el juego no pide nada. Se
  guardan las coordenadas y la precision, y nada mas.

El boton se llama «Compartir ubicacion» porque es lo que hace: el jugador decide.
El juego nunca pide la posicion al abrirse.

Quien mira el resultado es el administrador: en el panel de estadisticas hay un
mapa del mundo con un punto por visitante. Los celestes son los que se supieron
por la IP; los naranjas, los que compartieron su posicion. El punto de cada
navegador se guarda con una cookie, para que el mismo jugador no aparezca como
uno nuevo cada vez que abre el juego.

El geolocalizador es un servicio aparte (`../geolocalizador`), con su base de
datos y su propio panel. Este servidor local habla con el mediante dos rutas:

| Ruta | Qué hace |
| --- | --- |
| `POST /api/ubicacion` | Guarda la posicion que el jugador compartio. Exige `consent: true` y coordenadas validas |
| `GET /api/ubicaciones` | Los puntos del mapa. Desde este equipo se ven sin token; desde otro, o por el tunel, hace falta la sesion de calarcon |

El identificador del visitante es un codigo al azar (la cookie `nefi_visitante`),
no un nombre ni una cuenta: con el se puede saber que es la misma persona sin
saber quien es. Las visitas por IP se mandan en segundo plano, sin ralentizar el
juego, y las IPs locales o privadas no se mandan: no se pueden geolocalizar.

En la nube el geolocalizador no esta: el Worker responde `503` y el panel avisa
de que los puntos solo se ven en el equipo donde corre el servicio.

Las peticiones que llegan por el tunel de Cloudflare cuentan como si vinieran de
otra maquina (entran desde `127.0.0.1`, pero con cabeceras de Cloudflare): por
el tunel, los puntos del mapa tambien piden la sesion de calarcon.

La direccion y la clave del servicio salen del entorno:

```bash
GEO_URL=http://127.0.0.1:8098   # donde vive el geolocalizador
GEO_KEY=gpk_...                 # la clave del proyecto (si no, se lee del archivo)
```

### En la app de Android

La app pide permiso de internet solo para la sincronizacion de la cuenta; el
juego funciona igual sin el. Para que la app hable con el Worker hay que poner
su direccion en la metaetiqueta `nube` del `index.html` y recompilar el APK.

## Pruebas

Las pruebas cubren datos, lógica de juego y geometría. No necesitan navegador: el mundo 3D se
construye con un lienzo simulado.

```bash
npm test
```

Estado actual: **8580 comprobaciones, 0 fallos**.

La suite tiene treinta y tres secciones:

| Sección | Qué comprueba |
| --- | --- |
| 1. Validación del guion | Que cada capítulo, paso y diálogo esté bien formado y que las citas sean de 1 Nefi |
| 2. Recorrido simulado | Que los veintidós capítulos se puedan jugar de principio a fin |
| 3. Geometría | Que los personajes, las zonas y las salidas sean alcanzables a pie |
| 4. La Liahona y el árbol de la vida | Que la Liahona no aparezca antes del capítulo 16, el árbol, la barra y el río |
| 5. Los mundos nuevos de los capítulos 5 a 8 | El campamento, el desierto del sur y el valle de la visión, con su ambiente y sus efectos |
| 6. Los modelos 3D de los personajes | Que cada personaje con modelo lo declare y que los `.glb` traigan sus animaciones |
| 7. El ángel, los animales y la tentación | Los modelos del ángel, Labán y Zoram, el cabello de los ángeles en las dos representaciones, los tipos de esqueleto, los 17 animales repartidos y el paso del mercader con sus tres opciones |
| 8. La decoración de los escenarios | Que cada escena tenga sus props, que la ciudad de noche se quede sin mercado y que ningún personaje quede dentro de un obstáculo |
| 9. Las elecciones del diálogo | Que el diálogo del Espíritu ofrezca sus dos opciones y que ningún fundido deje la pantalla a oscuras para siempre |
| 10. Las texturas de detalle de los personajes | Que cada pieza lleve la textura de su rol, que las UVs no crucen la costura, que los materiales que brillan no reciban mapa de normales y que el cambio de ropas se vea en el modelo |
| 11. Los capítulos 9 a 22 | Que cada capítulo nuevo tenga su escena y sus versículos completos, que ningún capítulo empiece dentro de la zona de su primer diálogo y que Zoram no aparezca antes del capítulo 4 |
| 12. Ismael | Que Ismael sea un hombre mayor y que su casa esté a las afueras de Jerusalén |
| 13. Las ligaduras de Nefi | Que lo aten, que clame y que sea suelto |
| 14. Los retos | Que no se pase de nivel sin superarlos |
| 15. La música | Las pistas nuevas de los capítulos 1 a 3, la música de acción, la intensidad de la persecución y el volumen del polvo |
| 16. La ropa, las hitboxes y la misión del capítulo 1 | Las ropas de Labán, los bancos y los puestos con hitbox, y que cada personaje cuente una sola vez |
| 17. La oración hincada, la tienda de Lehi y la barra de hierro | Las posturas de rodillas y de sentado, el agarre de la mano, la tienda con sus salidas, y la barra con los que caminan tomados de ella |
| 18. Las cuentas, la nube y el modo invitado | Que la clave derive dos claves distintas, que la partida se cifre y solo se abra con su clave, que sin cuenta no se guarde nada, que cada cuenta tenga su casilla y que el Worker no devuelva la huella del usuario |
| 19. El Worker de la nube | Que el Worker cree cuentas, abra sesiones y guarde partidas contra un KV de mentira, que un nombre repetido no gaste la cuota, que el tope del cuerpo no se salte quitando la cabecera de largo, que las visitas y los intentos fallidos se topen, y que el servidor local lleve los mismos topes |
| 20. Los capítulos 19 a 22 | Que los cuatro capítulos que cierran 1 Nefi tengan su mundo, sus pasos y sus citas; que el capítulo 19 salte del santuario a las montanas; que los nuevos mundos traigan su árbol, su vara y su voz; que los apóstoles tengan modelo 3D; y que ningún terreno se dispare hasta romper la malla |
| 21. Las estadísticas del juego | Que solo la sesión de calarcon vea las estadísticas, que cada visita guarde usuario, IP y país, que el tiempo conectado y los usuarios registrados se cuenten bien, que una visita que cambia de red cuente en su última IP y que el servidor local lleve el mismo endpoint |
| 22. Elegir Nivel por libros | Que los capítulos se agrupen por el libro del que vienen (1 Nefi, con sus 22 capítulos), que una cita que abarca dos capítulos siga siendo del mismo libro y que «Elegir Nivel» muestre primero los libros y después los niveles de ese libro |
| 23. El panel de visitas | Que la columna «País» reemplace a «Equipo», que solo se consulten en ipwho.is las IPs públicas, que lo consultado se guarde en el navegador y que un 429 deje de consultar hasta que pase el tiempo de Retry-After |
| 24. La ubicación que comparte el jugador | Que el módulo de la ubicación mande el consentimiento y las coordenadas, que rechace una posición imposible, que avise en vez de romper el juego, que no pida dos posiciones a la vez, que el servidor exija el consentimiento y topa las ubicaciones, y que el panel traiga el mapa |
| 25. Las texturas del escenario | Que cada textura salga clara, que solo matice el color del material y que las que llevan relieve lo tengan |
| 26. Las hitbox de los enseres | Que el cesto, la jarra, el fardo, el árbol y la tienda bloqueen el paso, y que la tienda deje la puerta libre |
| 28. La sensación del juego | Que la cámara encuadre a quien habla, que los personajes se giren y saluden, que el texto se escriba con cursor, que el objetivo se escriba solo, que las barras se muevan con sonido y que todas las narraciones del guion quepan en una línea |
| 33. La familia y el coste de fallar | Que la obediencia, el amor y la fe decidan si la familia te sigue, si te avisa y si rezas sin crisis, que el capítulo 7 tenga dos versiones, y que fallar cueste comida, fe o un hermano (una sola vez) |

| 32. Los objetos escondidos | Que cada capitulo tenga su objeto, que el paso lo pida como evento (sin el, el capitulo no se acaba), que el dialogo exista, que el objeto se pueda alcanzar desde donde marca el paso y que no este dentro de ningun obstaculo |

| 31. Las labores | Que el catálogo de trabajos tenga texto y recompensa, que en cada labor se pueda acertar y fallar (talar, minar, coser, no mirar, cazar, sembrar y remar), que los siete pasos con labor tengan sus tres diálogos, y que la labor se anote en la partida y dé su material |

| 30. El río del valle de Lemuel | Que el cauce del río sea ancho y hondo, que la zona del río quede en la orilla y no bajo el agua, que ningún personaje de la familia se quede dentro del agua ni dentro de una tienda, que los animales no lleven nombre encima y que Zoram no aparezca en la casa de Labán hasta que Nefi va por el tesoro |

| 29. El versículo como munición | Que las referencias del diario se lean bien (rangos, listas y capítulos heredados), que cada crisis tenga su versículo, que las opciones sean siempre las mismas, que rezar suba o baje la fe, y que el versículo que responde a cada crisis ya esté leído cuando llega |

| 27. Los detalles finos de la ropa | Que la falda tenga pliegues y orla, la túnica costura y doble cuello, el manto orla y broche, y la manga un puño |

La sección 7 lee además el contenido de los archivos `.glb` para comprobar que las animaciones
que el motor pide —`dormido`, `flotar`, `aparecer`, `ladrar`, `pastar`, `volar` y `picotear`—
existen de verdad en el archivo.

## Estructura

```
index.html            Estructura del documento y toda la interfaz (HUD, diálogos, menú)
estilos.css           Estilos de la interfaz y del lienzo
favicon.svg           La Liahona: el icono de las pestañas del navegador
favicon.ico           El mismo icono, para los navegadores que no admiten SVG
src/
  main.js             Motor principal: bucle, cámara, jugador, eventos, pasos y guardado
  juego.js            Lógica pura del juego (sin three.js): pasos, eventos, atributos
  escenas.js          Construcción y liberación de las escenas 3D
  motor/              Entrada, audio, guardado, mundo, personajes, UI, ruido, colisiones, ambientes
                      cuenta.js: cuentas de usuario, cifrado en el navegador y API de la nube
                      visitas.js: avisos de inicio, latido y fin de cada visita, con su sesión
                      ubicacion.js: la posición que el jugador comparte, solo cuando él lo pide
                      estadisticas.js: la sección de estadísticas (solo calarcon) y su formato
                      modelos3d.js: carga y animacion de los modelos .glb de los personajes
                      texturas.js: texturas procedurales de tela, piel, pelo, pelaje, cuero y madera
                      texturasEscenario.js: texturas procedurales del escenario (suelo, piedra, lona, mimbre, barro, madera y hoja)
                      versiculos.js: qué versículo responde a cada crisis y cómo se leen las referencias
                      rezar.js: la regla de rezar (acierto, fallo, rendirse y consultar el diario)
                      labores.js: el catálogo de trabajos: su texto, sus parámetros y su recompensa
                      objetos.js: el catálogo de los objetos escondidos y su pieza en el mundo
                      familia.js: el estado de la casa según las tres virtudes
                      costes.js: lo que se pierde cuando fallas (comida, fe o un hermano)
                      atado.js: las ligaduras de Nefi (solo las cuerdas)
                      posturas.js: hincado, sentado y agarre de los modelos 3D (orar, la barra)
  datos/              Guion y diálogos, mapa de escenas, fichas de personajes, versículos
                      mundo.geojson: el mapa del mundo del panel de estadísticas
  panel/              Lógica de las páginas del panel: cuenta, tablas, países y mapa
tools/
  servidor.py         Servidor local de desarrollo, sin caché, con la API de cuentas
  geolocalizador.py   Cliente del servicio de geolocalización (visitas por IP y GPS)
  pruebas.mjs         Suite de pruebas sin navegador
  pruebas_servidor.py Pruebas del servidor local con un geolocalizador de mentira
nube/                 El Worker de Cloudflare: la API de cuentas y el despliegue
                      src/index.js: el Worker; wrangler.toml: la configuración
android/              Proyecto de Android: el APK con el juego dentro (ver «Android»)
modelos/              Los 32 modelos .glb: la familia, la gente de la ciudad, los animales,
                      Zoram, Labán, el ángel, las esposas y los hijos de Lehi
tools/generar_modelos.py  El script que dibuja la geometría de los personajes
tools/visor.html      Un visor para mirar un modelo suelto, sin abrir el juego
vendor/
  leaflet.js          Leaflet (BSD-2-Clause), para el mapa del panel
  leaflet.css
  three.module.js     three.js r187 (MIT), servido en local para evitar CDN
  three.core.js
  addons/             GLTFLoader y sus utilidades, tambien en local
```

### Los modelos 3D de los personajes

Todos los personajes con los que interactúa la familia tienen su propio modelo 3D en
`modelos/`. Son archivos `.glb` con una jerarquia de articulaciones, y el motor elige la
animación segun lo que hace el personaje. **Ninguno queda con la figura de primitivas**:
las 37 fichas de `src/datos/fichas.js` declaran su modelo.

| Modelo | Quién | Animaciones |
| --- | --- | --- |
| `nefi`, `lehi`, `sariah`, `laman`, `lemuel`, `sam` | La familia (y María, la virgen de Nazaret) | idle, caminar, correr, saltar, saludar |
| `zoram` | Zoram, el que libera a Nefi | idle, caminar, correr, saltar, saludar |
| `laban` | Labán, y Labán dormido | las anteriores, más `dormido` |
| `angel` | El ángel (con su cabello castaño), y Juan, el apóstol del Cordero | las anteriores, más `flotar` y `aparecer` |
| `ismael` | Ismael, el padre de la familia que Nefi va a buscar a Jerusalén: un hombre mayor, de pelo y barba canos | idle, caminar, correr, saltar, saludar |
| `nino` | Los niños: los de la ciudad, el hijo de Ismael, Jacob, José y el Cordero de Dios | idle, caminar, correr, saltar, saludar |
| `maria` | María, la virgen de Nazaret: joven, de pelo oscuro | idle, caminar, correr, saltar, saludar |
| `escritor` | El escriba de la ciudad: un hombre con barba corta | idle, caminar, correr, saltar, saludar |
| `esposaNefi`, `esposaLaman`, `esposaLemuel`, `esposaSam`, `esposaZoram` | Las esposas de los hermanos: cada una con su cara, su pelo y su velo | idle, caminar, correr, saltar, saludar |
| `hijaLehi1`, `hijaLehi2` | Las hijas de Lehi del desierto: con una diadema sobre el pelo suelto | idle, caminar, correr, saltar, saludar |
| `jacob`, `jose` | Los hijos de Lehi del desierto | idle, caminar, correr, saltar, saludar |
| `guia` | El hombre del manto blanco de la visión de Lehi (1 Nefi 8) | idle, caminar, correr, saltar, saludar |
| `panadera`, `aguadora`, `pastor`, `mercader`, `sacerdote` | La gente de la ciudad, la familia de Ismael, el escriba y los siervos de Labán | idle, caminar, correr, saltar, saludar |
| `pastor`, `sacerdote`, `mercader`, `ismael` | Los cuatro apóstoles de la viña, de las islas y del juicio, que reutilizan modelos de la ciudad y del desierto | idle, caminar, correr, saltar, saludar |
| `perro` | El perro | idle, caminar, correr, `ladrar` |
| `vaca` | La vaca | idle, caminar, correr, `pastar` |
| `cuervo`, `paloma` | Las aves | idle, caminar, `volar`, `picotear` |

El motor reconoce tres tipos de esqueleto —humanoide, cuadrúpedo y ave— y reproduce la animación
que corresponde a cada uno. Los animales tienen sus gestos propios (`picotear`, `pastar`,
`ladrar`), y el ángel flota sobre el suelo mientras está en escena.

Las fichas de la visión llevan `repintar`: el mismo modelo cambia de túnica y de manto, y así
María va de blanco y azul, el Cordero de blanco y Juan de blanco.

Las fichas de los ángeles (`angel` y `angelArbol`) llevan `cabello`: la figura de primitivas
construye el pelo con ese color y el modelo 3D repinta el suyo, para que se distinga bien de la
piel y de la túnica blanca. Juan, que usa el mismo modelo, conserva su pelo dorado original.

Labán Dormido no es un modelo aparte: es el mismo `laban.glb` reproducido con la animación
`dormido`, que se activa con el gesto `acostado` del capítulo 4.

```
modelos/
  nefi.glb     lehi.glb      sariah.glb   laman.glb
  lemuel.glb   sam.glb       zoram.glb     laban.glb
  angel.glb    nino.glb      ismael.glb    panadera.glb
  aguadora.glb  pastor.glb   mercader.glb  sacerdote.glb
  maria.glb    escritor.glb  guia.glb      perro.glb
  vaca.glb     cuervo.glb    paloma.glb
  esposaNefi.glb  esposaLaman.glb  esposaLemuel.glb
  esposaSam.glb   esposaZoram.glb
  hijaLehi1.glb   hijaLehi2.glb
  jacob.glb       jose.glb
```

Para que el juego funcione sin red, el cargador `GLTFLoader` va incluido en `vendor/addons/`, junto
con los modulos de los que depende.

#### Cómo se rehacen los modelos

La geometría de los personajes no está a mano: la construye `tools/generar_modelos.py`, que
dibuja las piezas con figuras simples y las guarda en un `.glb` (esqueleto, materiales y
animaciones). Así las cabezas tienen cráneo, mandíbula, mentón, ojos, nariz, boca, orejas y pelo
en vez de ser bolas; los torsos tienen hombros, cuello y cintura; y las manos tienen palma,
dedos y pulgar.

El brazo de la mujer lleva el color del manto, como el del hombre, y el hombro se hunde hacia
el cuerpo: si la manga sale de debajo del manto con su propio color, el hombro parece una caja.

La ropa también se teje con detalle: la falda tiene pliegues que se abren hacia el bajo y una
orla que la remata; la túnica lleva pliegues por el pecho, dos vueltas de ribete en el cuello
y una costura central; el manto cae con una orla en los dos bordes de la abertura y se cierra
con un broche sobre el pecho; el cinturón tiene nudo, dos cabos y una segunda correa más fina;
y las mangas se rematan con un puño.

```bash
python3 tools/generar_modelos.py                    # rehace los 22 modelos humanos
python3 tools/generar_modelos.py --solo nefi,angel  # sólo algunos
python3 tools/generar_modelos.py --salida /tmp      # a otra carpeta (para comparar)
```

El script **no toca el esqueleto ni las animaciones**: copia tal cual las articulaciones, sus
poses y los clips del `.glb` original, y sólo rehace las mallas. Por eso las cinco animaciones
siguen encajando y por eso la paleta se mantiene: el motor sigue repintando la túnica y el manto
por color. Los accesorios (las flechas de Nefi, la cesta de la panadera, las alas del ángel, la
corona de Labán) se copian del modelo anterior.

Los modelos anteriores a esta versión están en el historial de git (`git show HEAD~1:modelos/nefi.glb`),
y el script también puede escribir a otra carpeta para comparar sin tocar los del juego:

```bash
python3 tools/generar_modelos.py --salida /tmp/modelos-nuevos
```

Para mirar un modelo sin abrir el juego, `tools/visor.html` los carga y los enseña; con un
servidor cualquiera en la raíz del proyecto:

```bash
python3 -m http.server 8799
# http://127.0.0.1:8799/tools/visor.html?m=nefi.glb&z=2.4
```

Cuando un modelo llega, sustituye a la figura de primitivas sin que se note. Si el archivo no se
puede cargar, el juego continua con la figura de primitivas: nunca se queda un personaje sin
dibujar.

Los 20 animales repartidos por los escenarios son instancias de estos mismos modelos, así que
reutilizan el mismo camino de carga y de animación que los personajes:

| Escenario | NPCs | Animales |
| --- | --- | --- |
| `ciudad1` — Jerusalén | 17 | paloma, paloma, cuervo, perro |
| `ciudad3` — Jerusalén | 9 | perro, cuervo |
| `ciudad4` — Jerusalén de noche | 7 | paloma |
| `desierto` | 5 | — |
| `valle` | 9 | paloma, cuervo |
| `liahona` | 8 | — |
| `arbol` | 6 | — |
| `campamento` | 11 | — |
| `casaIsmael` | 8 | perro, paloma |
| `desiertoSur` | 14 | vaca, perro, paloma |
| `vision` | 12 | vaca, paloma, cuervo |
| `visionNefi` | 3 | — |
| `desiertoLiahona` | 10 | — |
| `costa` | 10 | — |
| `travesia` | 12 | — |
| `santuario` | 8 | — |
| `montes` | 5 | cuervo |
| `vina` | 12 | paloma |
| `islas` | 7 | paloma |
| `juicio` | 7 | — |

### Las texturas de detalle de los personajes

Los `.glb` son marionetas de piezas rígidas sin UVs ni texturas. `src/motor/texturas.js` las
viste por código: genera en un lienzo texturas de 256×256, repetibles y con su mapa de normales,
y las reparte según el papel de cada pieza.

| Rol | Qué lleva | Dónde |
| --- | --- | --- |
| `tela` | Trama de hilos y pliegues suaves | Túnicas, mantos y bandas |
| `piel` | Poro muy fino | Caras, manos y pies |
| `pelo` | Mechones direccionales | Pelo, barba y plumas |
| `pelaje` | Motas isótropas, sin dirección | Perro, vaca y camellos |
| `cuero` | Grano irregular | Sandalias, correas y fardos |
| `madera` | Veta alargada | Báculos y remos |
| `neutro` | Sin trama | Ojos, dientes y piezas sueltas |

Las UVs se proyectan de forma cilíndrica, duplicando los vértices de la costura para que ningún
triángulo cruce de un extremo a otro de la textura. Los materiales se clonan una vez por material
de origen, así que el cambio de ropas de Nefi (`aspecto`) repinta también el modelo 3D.

### Los mundos del juego

Cada capítulo ocurre en un lugar distinto, construido a partir de los datos de `src/datos/mapa.js`:

| Capítulo | Mundo | Qué ocurre allí |
| --- | --- | --- |
| 1 | `ciudad1` — Jerusalén | Las visiones de Lehi junto a la roca, la predicación en la plaza y la gran visión que cierra el capítulo |
| 2 | `desierto` — junto al mar Rojo | La partida al desierto y el valle de Lemuel |
| 3 | `ciudad3` — Jerusalén | Las suertes, la amenaza de Labán y la huida |
| 4 | `ciudad4` — Jerusalén de noche | El tesoro de Labán y la liberación de Zoram |
| 5 | `campamento` — el valle de Lemuel | El regreso, la lectura de las planchas y el huerto sembrado |
| 6 | `campamento` — el valle de Lemuel | El propósito de los anales y la genealogía de los antepasados |
| 7 | `campamento`, `casaIsmael` y `desiertoSur` | El mandato de Lehi, la casa de Ismael a las afueras de Jerusalén, la vuelta con su familia y la rebelión |
| 8 | `vision` — el valle de la visión | El árbol de la vida, el fruto, el río y el vapor de tinieblas |
| 9 | `campamento` — el valle de Lemuel | Las dos planchas que Nefi debe grabar |
| 10 | `campamento` — el valle de Lemuel | El Mesías que ha de venir, el bautismo y el olivo |
| 11 | `visionNefi` — la visión de Nefi | La montaña, el árbol, la virgen y el Cordero, la barra y la cruz |
| 12 | `visionNefi` — la visión de Nefi | La tierra de promisión, el vapor de tinieblas y las guerras |
| 13 | `visionNefi` — la visión de Nefi | La gran iglesia, las muchas aguas y el libro de los gentiles |
| 14 | `visionNefi` — la visión de Nefi | Las dos iglesias, la ira de Dios y el apóstol Juan |
| 15 | `campamento` — el valle de Lemuel | El olivo, la barra de hierro y el abismo |
| 16 | `campamento` y `desiertoLiahona` | Las bodas, la esfera de bronce, el arco de madera y Nahom |
| 17 | `costa` — la tierra de Abundancia | La mina, la fragua, el barco en construcción y la mano extendida |
| 18 | `costa` y `travesia` — el barco en la orilla y luego en el mar | El barco terminado, el embarque, la zarpada, la rebelión, la tempestad y la llegada |
| 19 | `santuario` y `montes` — el tabernáculo y las cumbres | Las planchas del ministerio, el árbol de la vida, la lectura de Isaías y las montañas que se levantarán |
| 20 | `vina` — la viña del Señor | La fuente de las aguas de vida, la torre, el lagar y los doce apóstoles en la ladera |
| 21 | `islas` — la isla del mar | El mandato a las islas, el mar, el claro de las doce piedras y la tierra de promisión |
| 22 | `juicio` — la explanada del juicio | El significado de las profecías, la gran iglesia abominable, la vara de hierro y el Santo de Israel |

Los mundos de la segunda mitad son propios de esta parte de la historia: el **campamento** incluye
el altar de las planchas, un atril y un huerto de árboles de fruta; el **desierto del sur** tiene el
campamento de Ismael y el camino marcado entre las dunas; la **casa de Ismael** está a las
afueras de Jerusalén, con la muralla y su puerta al fondo, el patio amurallado, el pozo y los
camellos cargados para el viaje; el **valle de la visión** reúne el árbol
de la vida, la barra de hierro y la masa de tinieblas del oeste; la **visión de Nefi** añade la
montaña donde es arrebatado, los cielos que se abren, la cruz, el edificio flotante y el mar del sur
con la tierra de promisión al fondo; el **desierto de la Liahona** tiene la montaña de la caza y el
sepulcro de Nahom; la **costa** trae la playa, la mina, la fragua y el barco a medio hacer; y la
**travesía** es el barco terminado, con la cubierta por donde camina el jugador y la tempestad
oculta hasta que el guion la desata.

El **valle de Lemuel** tiene su río: el cauce es ancho y de fondo hondo, con las orillas marcadas
por los juncos, y el agua se ve desde el campamento. Cuando Lehi lo nombra (1 Nefi 2:8-10, el río
y el valle que dan nombre a Lamán y Lemuel), el jugador está en la orilla, con su padre
señalándolo; la aguadora está con el agua en la mano, un poco más allá. El mismo río aparece en
el **campamento** de los capítulos 5 y 6: es el mismo valle.

El capítulo 18 **no empieza en el mar**: empieza en la costa, con el barco terminado varado en
la arena y toda la familia en tierra. El capítulo tiene su propio punto de entrada en la escena
(`inicioEscena`): Nefi aparece en la orilla, con el barco delante y el mar detrás, tal como
cuenta la introducción. Los pasos son tres antes de zarpar:

| Paso | Escena | Qué pasa |
| --- | --- | --- |
| `construccion` | `costa` | El barco está acabado en la orilla. Nadie ha subido a bordo: el Señor todavía no ha mandado embarcar |
| `embarque` | `costa` | La voz del Señor manda entrar en el barco (1 Nefi 18:5). La familia sube: la lista está en `ABARCAN` (`src/datos/guion.js`) |
| `zarpa` | `travesia` | El corte al mar: el barco ya está en el agua, con los diecinueve a bordo, y el viento los lleva (1 Nefi 18:6-8) |

El cambio de escena lo hace el motor con un fundido (`completarPaso`), así que de la orilla al
barco se pasa a oscuras y se vuelve a la luz en el mar. Cada paso posterior vuelve a mostrar la
familia, para que una partida retomada a mitad de travesía no los deje en tierra.

Los cinco mundos con que se cierra 1 Nefi son de este último tramo: el **santuario** tiene el
tabernáculo en la loma, el altar de bronce con las planchas, el árbol de la vida y las cumbres
nevadas al fondo; las **montañas** son el valle entre dos cordilleras donde la voz del Señor
resuena; la **viña** tiene las hileras de vides, la torre, el lagar, la fuente de las aguas de
vida y los doce apóstoles sentados en la ladera; las **islas** son la isla del mar con la
tierra de promisión al otro lado del canal y el claro de las doce piedras; y el **juicio** es la
explanada delante del templo, con la vara de hierro, la gran vid y el campo de los muertos.

El guion vive en `src/datos/guion.js`: **22 capítulos, 139 pasos y 157 diálogos**. Cada capítulo
tiene su escena, su ambiente musical y su texto de entrada; cada paso indica un objetivo y el
evento que lo completa.

| Capítulo | Pasos |
| --- | --- |
| 1. Las visiones de Lehi | 6 (`vision`, `predica`, `mercader`, `sueno`, `familia`, `salida`) |
| 2. El desierto y el valle de Lemuel | 9 |
| 3. Las planchas de bronce | 8 |
| 4. La casa de Labán | 5 |
| 5. El regreso al valle | 6 |
| 6. Los anales y la promesa | 5 |
| 7. El viaje a casa de Ismael | 8 (`mision`, `casa`, `patio`, `partida`, `rebelion`, `atado`, `perdono`, `vuelta`) |
| 8. El árbol de la vida | 8 |
| 9. Las dos planchas | 5 |
| 10. El Mesías que ha de venir | 5 |
| 11. La visión de Nefi | 6 |
| 12. La tierra de promisión | 6 |
| 13. La gran iglesia y el libro | 6 |
| 14. Las dos iglesias | 6 |
| 15. El olivo y la barra | 5 |
| 16. La Liahona y el arco | 7 |
| 17. El barco | 6 |
| 18. La travesía | 8 (construccion, embarque, zarpa, rebelion, tempestad, oracion, liberacion, llegada) |
| 19. Las planchas del ministerio | 7 (planchas, altar, arbol, lectura, lehi, montanas, cumbres) |
| 20. La viña del Señor | 6 |
| 21. Las islas del mar | 6 |
| 22. El significado de las profecías | 6 |

### La gran visión: el cierre del capítulo 1 (1 Nefi 1:6-14)

El capítulo 1 se cierra con su propia visión. Al cruzar la puerta del sur, la visión de Lehi
—el pilar de fuego, el trono, el que descendía del cielo y el «¡ay de ti, Jerusalén!»— vuelve
sobre Nefi: el paso `salida` enciende el pilar de fuego en la pantalla y cuenta lo que ve,
como el capítulo 1 cuenta lo que vio Lehi junto a la roca.

Aquí **no hay minijuego**: la visión se cuenta y se aguanta, como en el texto. El reto de tipo
`resistir` que hubo antes (la luz que se cierra y los empujes) se quitó por ser demasiado
difícil; el motor lo conserva (`src/motor/reto.js`), por si algún día se quiere usar para otra
cosa.

Lo que el jugador ve al cruzar la puerta:

- El **pilar de fuego** se enciende delante (el especial `pilar` de la escena) con el sonido
  de la campana, y la cámara lo enfoca.
- Las citas de 1 Nefi 1:8 y 1 Nefi 1:13 salen con la visión.
- El pilar se apaga al terminar, y el capítulo se acaba con Lehi asintiendo: ahora son cinco los
  que van detrás de él.

### Las ligaduras de Nefi (1 Nefi 7:16-18)

En el capítulo 7, cuando Lamán y Lemuel se rebelan, **atan a Nefi de verdad**, con su animación.
La escena vive en `src/motor/atado.js` (las cuerdas) y en `src/motor/posturas.js` (las posturas), y la dirige `src/main.js`:

- Los hermanos **corren** hasta los lados de Nefi, le sujetan las muñecas y suenan las cadenas.
- Nefi adopta la **postura de atado** (las manos a la espalda, los pies juntos, la cabeza baja) y
  le aparecen las **cuerdas** en las muñecas y en los tobillos.
- Mientras está atado **no puede caminar**: el paso `atado` cambia la guía por un evento
  `clamar`, así que la única acción posible es «Clamar al Señor».
- Al clamar, las ligaduras **caen al suelo** y Nefi queda libre; después sus hermanos vuelven a
  lanzarse sobre él y la familia de Ismael se interpone.

El guion lo dirige con tres directivas de línea: `atado: true` (lo atan; `por` indica quién),
`atado: false` (las ligaduras caen) y `acercar` (los personajes que se lanzan sobre él o se
interponen). Si se retoma una partida guardada en mitad del episodio, Nefi sigue atado.

### La oración de rodillas, la tienda de Lehi y la barra de hierro

**Orar de rodillas.** Las posturas de los modelos 3D viven en `src/motor/posturas.js`: una
postura completa (las ligaduras, orar de rodillas), una postura base que se aplica encima de la
animación (estar sentado en el suelo) y un agarre que lleva la mano a un punto del mundo (la barra
de hierro). Cuando Nefi ora en los valles del árbol de la vida (`arbol` y `vision`) se usa el
diálogo `oracion_3`, que pide el gesto `arrodillado`: las rodillas y las espinillas en el suelo,
el cuerpo vencido, las manos juntas delante del pecho y una respiración lenta. En los demás
lugares la oración sigue de pie (`oracion_1` y `oracion_2`). La figura de primitivas, que se
dibuja mientras llega el modelo, resuelve la postura con su propio gesto.

**La tienda de Lehi.** Las pláticas de Lehi a la familia ya no ocurren en el descampado: pasan a
la escena `tienda`, el interior de la tienda de Lehi, construida en `src/escenas.js` a partir de
los datos de `src/datos/mapa.js`. La lona va tejida a franjas y solo se dibuja por dentro, así
que la cámara, que queda fuera, ve el interior como si la tienda estuviera abierta en canal. La
familia está sentada en semicírculo sobre las alfombras; Lehi habla desde el fondo, junto al
atril de las planchas de bronce cuando Nefi ya las trae. Hay un candil con luz animada, jarras,
cestos y fardos, y todo ello tiene su hitbox. Los pasos que ocurren en la tienda son el `poder`
del capítulo 2; `proposito`, `mandato`, `genealogia` y `silencio` del 6; `escucha` del 9;
`profeta` del 10; `vuelta` y `disputa` del 15; y `bodas` del 16. Zoram y la familia de Ismael
empiezan ocultos y el guion los muestra cuando están con ellos.

Al salir de la tienda se aparece junto a su puerta en el valle o en el campamento
(`salidas.tienda`), mirando hacia ella y con la cámara fuera: la tienda queda detrás de Nefi,
nunca entre él y la cámara. Mientras alguien habla, la cámara se centra en el que habla y, si
Nefi, que está de pie, queda entre la cámara y él, se abre a un lado para que no lo tape.

**La barra de hierro.** `crearBarraHierro` (en `src/motor/mundo.js`) levanta un tubo redondo de
hierro claro sobre postes con remate, que sigue el terreno desde el vapor de tinieblas del oeste
hasta el árbol de la vida, por la orilla del lado del árbol. No estorba el paso: se camina a su
lado, tomándola con la mano. En la visión del capítulo 8, tres personajes de la escena —el niño,
la panadera y el pastor— caminan asidos a la barra con la mano derecha (`caminantes` en los datos
de la escena), la sueltan al llegar al árbol, toman el fruto que cuelga más a mano, se lo comen y
vuelven por el otro lado de la barra para empezar de nuevo.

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
| `crearBarco` | El casco con su cubierta, el mástil y, si está terminado, la vela; en el astillero se ve con las cuadernas |
| `crearEdificio` | El edificio grande y espacioso, que flota en el aire |
| `crearCielos` | Los cielos que se abren sobre la virgen |
| `crearTormenta` | Lluvia, velo oscuro sobre el mar y relámpago |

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
| `casaIsmael` | La muralla de Jerusalén con su puerta, la casa de Ismael y las de sus vecinos, el patio con sus muros bajos, el pozo, jarras, cestos, bancos, alfombras, el letrero de la casa, camellos y fardos |
| `desiertoSur` | El campamento de Ismael con sus enseres, camellos, un puesto de guardia y la vegetación rala de la arena |
| `vision` | El huerto de semillas con sus fardos y cestas, un puesto junto a la tienda y la vegetación luminosa del valle |
| `visionNefi` | El árbol de la vida, la barra de hierro, el vapor de tinieblas, la cruz, el atril del libro, el edificio oculto y, al sur, el mar con la tierra de promisión |
| `desiertoLiahona` | El campamento de la caravana, la Liahona, la montaña con sus rocas y el sepulcro de Nahom |
| `costa` | Las tiendas de las dos familias, la mina, la fragua con su fuelle, el barco en construcción, palmeras, camellos, fardos y cestos |
| `travesia` | El barco terminado con su vela, la carga sobre la cubierta y la tierra prometida al fondo |

Los props tienen hitbox, porque son cosas con peso: las tiendas son de lona y no se
atraviesan (la puerta queda libre para entrar), y los cestos, las jarras, los fardos, los
faroles, los letreros y los arboles de fruta bloquean el paso. Cuando un enser se quedaba
justo debajo de alguien, se ha apartado un poco, y los personajes se han movido lo justo
para que ninguno acabe dentro de una hitbox.

La luz importa tanto como los objetos: los ambientes `ocaso` y `atardecer` tienen el sol bajo,
y con el filtro de cine de three.js el suelo se leía casi negro. El sol está más alto y menos
saturado, la exposición sube a 1.35 y las antorchas y el pilar de fuego tienen un alcance corto,
para que la noche sea una sucesión de charcos de luz y no un baño de color.

### Las texturas de detalle del escenario

Los personajes ya traían su textura (tela, piel, pelo...). El scenery no: el suelo era una
llanura de color plano y las tiendas, las casas y las vasijas, manchas de un solo tono.
`src/motor/texturasEscenario.js` dibuja nueve texturas por código —terreno, piedra,
ladrillo, lona, mimbre, barro, madera, hoja y agua— y las multiplica sobre el color del
material: cada zona conserva su paleta y solo gana trama, grano y relieve. Los mapas de
normales dan el relieve de los sillares, de las juntas del adobe y del mimbre; el suelo y
el agua lo llevan muy suave, para que no se note la junta entre baldosa y baldosa.

Como las de los personajes, estas texturas no se descargan: se dibujan una sola vez en un
lienzo. Las copias con otra repetición (una baldosa mas apretada para una muralla larga)
comparten la imagen, así que repetir la trama no cuesta memoria.

### La música y los efectos

Todo el sonido se sintetiza con WebAudio, sin ficheros de audio externos. `src/motor/ambientes.js`
define diecisiete temas musicales y el motor los elige por capítulo:

| Tema | Capítulo | Carácter |
| --- | --- | --- |
| `plaza` | 1 | Modo frigio en fa, ritmo de maqsum y arpegio punteado: el mercado de día |
| `arena` | 2 | Pentatónica con bordón de fa y do y paso de camello: la marcha por el desierto |
| `mision` | 3 | Frigio oscuro, ritmo de said y arpegio continuo: el regreso por las planchas |
| `accion` | Retos | Malfuf a 156 pulsos por minuto, bajo en negras y melodía aguda |
| `tension` | 4 | Frigio acelerado, con pulso marcado |
| `campamento` | 5 y 10 | Apertura luminosa al regresar al valle |
| `anales` | 6 y 9 | Tema pausado de lectura |
| `liahona` | 7 y 16 | Arpegio tenso, con acento grave |
| `tinieblas` | 8 | Grave y anónima, para la obscuridad de la visión |
| `revelacion` | 11 a 14 | Amplio y luminoso, para la visión de Nefi |
| `valle` | 15 | Sereno, para la conversación en la tienda |
| `astillero` | 17 | Ritmo de trabajo, con golpes de madera |
| `travesia` | 18 | Balanceo de mar abierto |

Las pistas de los capítulos 1 a 3 van por secciones (A, B y vuelta a A), cada una con su melodía,
su bajo, su arpegio y su percusión, y duran entre 38 y 46 s antes de repetirse. La música se
programa por adelantado (unos 0,4 s), así que puede cambiar a mitad de compás.

Cuando empieza un reto, la música del capítulo se sustituye por `accion` y vuelve al terminar.
Cuando los siervos de Labán persiguen a Nefi, la intensidad sube con la cercanía: la melodía suena
una octava más aguda y entra una percusión tensa; con los siervos encima se añade un arpegio rápido
de tónica y quinta y el tempo sube un 12 %.

Los temas `jerusalen` y `desierto` (los que sonaban antes en los capítulos 1 a 3) y `arbol` y
`fruto` están en el motor pero ningún capítulo los usa: se guardan para cuando el guion quiera
cambiar de música a mitad de capítulo.

Sobre la música se superpone el paisaje continuo (viento, polvo y animales según la hora y el
lugar) y los efectos puntuales: `campana`, `tension`, `liahona`, `agua`, `fruto`, `escribir`,
`amanecer`, `cadenas`, `desatado`, `tinieblas`, `sembrar`, `voz`, `madera`, `olas` y
`tormenta`. El lecho de polvo del desierto suena a la mitad que antes (ganancia 0,035).

### La sensación: cámara, gestos, texto y HUD

El juego se juega en tercera persona, así que la cámara es parte de la narración:

- **Encuadre de a dos**: cuando alguien habla, la cámara se coloca sola detrás de Nefi y se aparta
  un poco a un lado, para que se vea la cara del que habla y no solo la nuca de Nefi. Después
  manda el jugador: puede girar la cámara cuando quiera.
- **Los cuerpos acompañan a la voz**: el que habla se vuelve hacia Nefi, y Nefi se vuelve hacia él.
  La primera vez que alguien habla en un diálogo, saluda (el gesto `alabar`, que en los modelos 3D
  es la animación `saludar`).
- **El texto se escribe**: las líneas salen letra a letra con un cursor, y el cartel de *Continuar*
  solo aparece cuando la línea está entera (antes, pulsando la tecla de acción, la línea se
  termina de golpe).
- **La narración es corta en todo el juego**: las 428 narraciones caben en una sola línea de
  la caja de diálogo (la más larga, 100 caracteres) y lo que sobra no se pierde: se va al
  diario, que es donde el jugador puede leer el detalle. Una prueba lo vigila para que las
  narraciones no vuelvan a crecer.
- **El objetivo se escribe solo** cuando cambia, y las barras de `fe`, `obediencia` y `amor` se
  mueven al subir o al bajar, con un sonido breve.
- **La cámara tiembla** cuando te cogen (los siervos de Labán) o cuando te atan, y **caminar suena**:
  un paso corto cada poco. En la travesía, la madera del barco cruje con el oleaje.
- **El nombre baja a los pies** cuando la cámara se acerca: sobre la cabeza tapaba la cara en los
  primeros planos. A distancia, el nombre sigue donde estaba, sobre la cabeza.

### La familia te hace caso: las tres virtues mandan

`fe`, `obediencia` y `amor` ya no son números que suman y no importan. Ahora son el estado de la casa:

| Virtud | Alta | Baja |
| --- | --- | --- |
| `obediencia` | La familia te sigue, te espera y el capítulo va a tu ritmo | **Laman y Lemuel se te adelantan**: no te siguen y llegas solo |
| `amor` | Te avisan: las pistas de los objetos y los avisos salen | **Nadie te dice nada**: los objetos se encuentran mirando |
| `fe` | En las crisis te señalan el versículo bueno, y con la fe muy alta sabes el verso de memoria y la crisis se calma sola | Tienes que elegir entre los versículos |

La primera rama real está en el **capítulo 7**, el de las ligaduras: con la obediencia alta, Laman te
escucha y hay diálogo; con la obediencia baja, **no te hacen caso y te disparan** (otro diálogo y
otro reto). El mismo capítulo se juega de dos maneras.

### Fallar cuesta: no hay reintento gratis

Si pierdes un reto o una labor, no vuelves a intentarlo como si nada. Se paga un coste, **una vez
por capítulo**, y en este orden:

1. **Comida**: un día menos de comida (las Familias tienen que comer).
2. **La fe**: se queda a la mitad.
3. **Un hermano se marcha**: la obediencia baja y te quedas sin él (una sola vez en toda la partida).

### Los objetos escondidos: uno por capítulo

En cada capítulo hay **una cosa escondida** que hay que encontrar para poder seguir. No es un
adorno: el paso **no se acaba** hasta que la has encontrado, así que hay que mirar el mundo de
verdad en vez de ir de marca en marca.

Cada objeto es algo de la familia, y lo que dice el texto del capítulo:

| Capítulo | Objeto | Capítulo | Objeto |
| --- | --- | --- | --- |
| 1 | el saquito de las monedas | 12 | la piedra con el nombre |
| 2 | el odre de las semillas | 13 | el libro de los gentiles |
| 3 | la llave de la casa de Labán | 14 | el estandarte de la gran iglesia |
| 4 | la espada de Labán | 15 | la barra de hierro |
| 5 | las semillas de toda especie | 16 | la flecha nueva |
| 6 | el punzón de escribir | 17 | el lingote de mineral |
| 7 | el cordel cortado | 18 | el timón de madera |
| 8 | el fruto del árbol de la vida | 19 | la piedra del tabernáculo |
| 9 | el rollo de la ascendencia | 20 | la copa de las aguas de vida |
| 10 | la aceituna | 21 | la piedra angular |
| 11 | la vara de hierro | 22 | el libro de la vida |

**Cómo se encuentra**: el objeto brilla suavemente en el mundo, cerca de donde el paso te lleva. Si
tardas más de cuarenta segundos, la familia te dice por dónde mirar y el marcador se pone encima.
Nunca se queda atascado nadie.

**El diario** lleva ahora dos bloques nuevos: *Lo que has encontrado* (la colección del viaje) y
*Lo que te falta* (con la pista de la familia).

### Las labores: un trabajo por capítulo

En siete pasos repartidos por cinco capítulos hay un trabajo de verdad, y no se puede resolver con
Enter: hay que jugar.

| Capítulo | Paso | Labor | Cómo se juega | Qué da |
| --- | --- | --- | --- | --- |
| 12 | El vapor de tinieblas | **No mirar atrás** | El vapor sube desde atrás y cualquier movimiento del corazón es mirar atrás: hay que aguantar quieto | `fe` +2 |
| 16 | El arco de madera | **Talar** | El tronco tiene una veta que sube y baja: hay que dar el golpe con el hacha cuando el corazón está sobre la veta | `fe` +1, `obediencia` +1, 2 de leña |
| 17 | La mina | **Minar** | La veta se enciende casilla por casilla y luego hay que repetir el camino con el pico, sin meterse en la casilla equivocada | `fe` +1, `obediencia` +1, 2 de mineral |
| 17 | El astillero | **Coser las velas** | La costura sube y baja y en ella hay un roto: la aguja tiene que estar dentro de la costura y fuera del roto | `fe` +1, `obediencia` +1, 1 de leña |
| 5 | El huerto | **Sembrar** | Las semillas van una a una: hay que pisar cada montoncito del campo y sembrarlo | `fe` +1, `obediencia` +1, 3 semillas |
| 16 | La caza | **Cazar** | La presa huye del corazón: hay que acercarse sin espantarla y disparar cuando está a tiro | `fe` +1, `amor` +1, 2 de comida |
| 18 | La zarpada | **Remar** | El oleaje empuja el barco: el corazón es el timón y hay que mantenerlo en la línea de la derrota | `fe` +1, `obediencia` +1, 1 de comida |

Las labores se juegan en la misma caja que los retos, con el mismo corazón, y dan su recompensa al
terminarlas: los atributos suben y el material se guarda en la partida. Si se fallan, se puede
volver a intentarlo (el coste de fallar será el paso 9 del plan).

El catálogo está en `src/motor/labores.js`: cada labor tiene su texto, sus parámetros y su
recompensa; el guion dice solo dónde se hace el trabajo y con qué dialogues.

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

### El versículo como munición

En los momentos duros el juego deja de contar la historia y te la pregunta. Seis veces, en los
capítulos 1 a 8, se abre una **crisis**: de los versículos que ya has leído eliges el que te
sostiene, y el juego decide si has acertado.

- **Aciertas**: la fe sube (+2), la crisis se calma y te quedas con un **eco**: una frase que el
  juego te repite después (aparece en el diario y en la pantalla final).
- **Fallas**: la crisis te golpea y la fe baja (−2). La fe puede quedar por debajo de cero: dudar
  también es parte del camino.
- **Consultas el diario**: te enseña los versículos que llevas, pero cuesta fe (−1) y solo puedes
  hacerlo una vez por crisis.
- **Te rindes**: no rezas, y la crisis te golpea igual (−1).

Los versículos se desbloquean al leerlos: los que el juego cita en pantalla y los que anota en el
diario. En el diario hay ahora un bloque nuevo, *Los versículos que llevas*, que es tu munición.

| Crisis | Situación | Versículo que la responde |
| --- | --- | --- |
| La predicación de Lehi en la plaza | Temor | 1 Nefi 1:6 |
| Labán amenaza con matarte | Miedo | 1 Nefi 3:7 |
| El Espíritu te aprieta el pecho | Duda | 1 Nefi 4:3 |
| Zoram no te cree | Confianza | 1 Nefi 4:6 |
| Atado en el desierto | Peligro | 1 Nefi 7:17 |
| Tu padre llora sobre sus hijos | Aflicción | 1 Nefi 8:8 |

Las tres opciones que se ofrecen son siempre las mismas para los mismos versículos: el juego no
tira dados. Los dos distractores son versículos que ya has leído, y el acierto nunca sale
siempre en el mismo sitio.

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
  reparten los 20 `.glb`; quien comparte modelo comparte también escala. La escala de cada
  modelo se midió en el navegador para que los seis personajes de la familia midieran lo
  mismo (1.75) y los demás conservaran las proporciones de su propio cuerpo.
- **Texturas por código, no por archivos.** Las texturas de detalle se generan en un lienzo al
  arrancar: no hay imágenes que descargar ni licencias de terceros que respetar, y el juego
  sigue funcionando sin red.
- **Zoram aparece cuando le toca.** Está en la casa de Labán (capítulo 4), pero no asoma hasta que
  Nefi va por el tesoro y pide las planchas a su siervo: hasta entonces, en casa de Labán,
  estabas tú solo. De ahí en adelante acompaña a la familia; no aparece en los capítulos anteriores.

## Licencia

El código del juego está bajo licencia MIT (ver `LICENSE`). Dos notas dentro de ese archivo:

- **three.js r187** (`vendor/`) está bajo licencia MIT de three.js Authors.
- El texto de 1 Nefi citado en `src/datos/versiculos.js` es propiedad de Intellectual Reserve, Inc.
  y se cita para uso no comercial con atribución.
