# La nube de las cuentas

Aqui vive la parte del juego que necesita internet: las cuentas y las partidas
guardadas. Todo lo demas (el juego, los modelos, la musica) sigue siendo local.

## Que hay aqui

| Archivo | Que es |
| --- | --- |
| `src/index.js` | El Worker: la API de las cuentas y el juego servido como archivos estaticos |
| `wrangler.toml` | La configuracion del despliegue |
| `../.assetsignore` | Lo que no se publica (la app de Android, las herramientas, los datos de este equipo) |

## Como se guarda

El Worker no sabe leer la partida. En el navegador, de la clave del usuario se
derivan dos claves con PBKDF2-HMAC-SHA256 (600.000 vueltas):

- **La clave de cifrado** (AES-GCM) cifra la partida. Se queda en el equipo del
  jugador.
- **La huella** demuestra que quien entra es el dueno de la cuenta. Via al
  servidor, que la guarda.

El servidor guarda la sal, las iteraciones, la huella y el texto cifrado. Con
eso puede comprobar una clave, pero **no puede abrir la partida** sin la clave
del usuario. La partida se comprime antes de cifrarla: una partida completa
pasa de 16 KB a unos 6 KB.

## Los espacios de KV

| Clave | Que guarda | Caduca |
| --- | --- | --- |
| `u:<usuario>` | La ficha: sal, iteraciones y huella | No |
| `s:<token>` | La sesion abierta | 30 dias |
| `p:<usuario>` | La partida cifrada | No |
| `n:<dia>` | Cuantas cuentas se han creado ese dia, en todo el mundo | 2 dias |
| `rl:<ip>:<dia>` | Cuantas cuentas se han creado desde ese equipo | 2 dias |
| `fi:<ip>:<dia>` | Cuantos intentos han fallado desde ese equipo | 2 dias |
| `vi:<ip>:<dia>` | Cuantos avisos de visita han llegado desde ese equipo | 2 dias |
| `v:<sesion>` | Las visitas al juego: usuario, IP, pais, navegador y tiempo | 30 dias |

Las claves `u:` y `v:` llevan en sus metadatos un resumen de lo que guardan (la fecha de alta; el usuario, la IP, el pais y el tiempo de la visita). Asi las estadisticas salen de una lista de claves, sin leer cada ficha.

## La API

| Ruta | Que hace |
| --- | --- |
| `GET /api/salud` | Dice que el Worker esta en pie (no hace falta sesion) |
| `POST /api/registro` | Crea la cuenta y abre la sesion. Recibe usuario, sal, iteraciones y huella |
| `GET /api/usuario/<nombre>` | Devuelve la sal y las iteraciones (publicas) |
| `POST /api/sesion` | Entra: recibe el usuario y la huella, devuelve un token |
| `GET /api/progreso` | Devuelve la partida cifrada (con el token) |
| `POST /api/progreso` | Guarda la partida cifrada (con el token) |
| `DELETE /api/progreso` | Borra la partida del usuario (con el token) |
| `POST /api/visita` | Registra el inicio, los latidos y el fin de una visita. Lleva el token de la sesion: el servidor saca de ahi de quien es la visita |
| `GET /api/estadisticas` | Devuelve las estadisticas del juego: solo con la sesion de calarcon (401 sin sesion, 403 con otra) |

El token va en la cabecera `Authorization: Bearer <token>`.

## Desplegarlo

```bash
# 1. Instalar wrangler (una vez). Sin instalar tambien vale con npx wrangler
npm install -g wrangler

# 2. Entrar en Cloudflare: abre el navegador y da permiso
wrangler login

# Si la maquina no tiene navegador (contenedor, escritorio remoto), se usa el
# flujo por codigo: wrangler imprime una direccion y un codigo, y despues de
# aprobarlos en el panel ya se puede seguir:
wrangler login --device

# 3. Crear el espacio de KV (desde la carpeta nube/)
cd nube
wrangler kv namespace create NEFI --update-config --binding NEFI
```

El comando imprime el `id` del espacio y, con `--update-config`, lo deja
escrito en `wrangler.toml` solo, donde antes ponia
`REEMPLAZAR_CON_EL_ID_DEL_NAMESPACE`:

```toml
[[kv_namespaces]]
binding = "NEFI"
id = "0000000000000000000000000000000f"
```

Si no se usa `--update-config`, ese id se copia a mano.

```bash
# 4. Desplegar
wrangler deploy
```

La primera vez sube el juego entero (unos 10 MB con los modelos). Al terminar
imprime la direccion:

```
Deployed nefi-rpg to https://nefi-rpg.<tu-subdominio>.workers.dev
```

Esa direccion es la del juego **y** la de la API: no hay que configurar nada
mas, porque la metaetiqueta `nube` del `index.html` va vacia y el juego habla
con su propio origen.

### Donde esta desplegado

Ahora mismo el Worker vive en la cuenta `Davburgos7@gmail.com's Account`, en
**<https://nefi-rpg.davburgos7.workers.dev>**, con el espacio de KV `NEFI`
(`f35665be5d744719863d2da3f876cb48`). Para volver a subirlo:

```bash
cd nube
wrangler deploy
```

Y para probar que el Worker esta en pie, sin sesion:

```bash
curl https://nefi-rpg.davburgos7.workers.dev/api/salud
# {"ok":true,"servicio":"nefi-rpg"}
```

### Un dominio propio

En el panel de Cloudflare (Workers & Pages → tu Worker → Settings → Domains &
Routes) se anade el dominio. El juego seguira sirviendo desde ahi y la API
contestara en la misma direccion.

### La app de Android

La app carga el juego desde su propio origen (`https://appassets...`), asi que
para sincronizar con el Worker hay que poner la direccion del Worker en la
metaetiqueta del `index.html` que se copia dentro del APK:

```html
<meta name="nube" content="https://nefi-rpg.<tu-subdominio>.workers.dev">
```

Y volver a compilar el APK (`android/compilar.sh debug`). Sin esa linea, la app
sigue funcionando: se juega en modo invitado, sin guardar.

## Probarlo en local

Sin desplegar nada, el servidor del juego (`tools/servidor.py`) trae la misma
API guardada en `nube_local.json`, en la raiz del proyecto:

```bash
npm start
```

Las cuentas que se creen ahi no salen de esta computadora: ese archivo no se
versiona ni se sirve por HTTP.

Para probar el Worker de verdad, con su propio KV local:

```bash
cd nube
wrangler dev
```

## Limites

- El plan gratuito de Workers da 100.000 peticiones al dia, y el de KV 100.000
  lecturas al dia pero solo 1.000 escrituras al dia. Cada aviso de visita gasta
  dos escrituras (el tope por equipo y la visita), asi que unas cuatro horas de
  juego al dia entre todos los jugadores agotan el cupo: a partir de ahi, las
  visitas de ese dia no se guardan.
- Las estadisticas no gastan escrituras: salen de una o dos listas de claves.
  Las visitas anteriores a los resumenes se leen una a una, con tope de 500.
- Se pueden crear 200 cuentas por dia en todo el mundo y 5 por equipo y dia.
- **Solo gastan cuota las cuentas que se crean de verdad.** Un nombre repetido
  o una clave incorrecta cuentan como intento fallido, con su propio tope (30
  por equipo y dia), y no acaban con las plazas del equipo. Asi un error de
  tecleo no deja al jugador sin poder crear su cuenta.
- El cuerpo de una peticion se lee con un tope de 300 KB (la partida, de 250 KB),
  y se cuenta por trozos: quitar la cabecera `content-length` no abre la puerta.
- Los avisos de visita se topan por equipo (2.000 al dia): sin tope, cualquiera
  podria llenar el KV de claves nuevas mandando avisos.
- El KV se lee de forma eventual: una cuenta recién creada puede tardar unos
  segundos en verse desde otro equipo. Al registrarse, la sesion se abre en la
  misma peticion, asi que ese caso no nota la espera.
- Quien tenga el espacio de KV puede ver las huellas y las partidas cifradas,
  pero no puede abrirlas sin la clave del usuario.
