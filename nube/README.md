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
| `n:<dia>` | Cuantas cuentas se han creado ese dia | 2 dias |
| `rl:<ip>:<dia>` | Cuantas cuentas se han creado desde ese equipo | 2 dias |
| `v:<sesion>` | Las visitas al juego | 30 dias |

## La API

| Ruta | Que hace |
| --- | --- |
| `POST /api/registro` | Crea la cuenta y abre la sesion. Recibe usuario, sal, iteraciones y huella |
| `GET /api/usuario/<nombre>` | Devuelve la sal y las iteraciones (publicas) |
| `POST /api/sesion` | Entra: recibe el usuario y la huella, devuelve un token |
| `GET /api/progreso` | Devuelve la partida cifrada (con el token) |
| `POST /api/progreso` | Guarda la partida cifrada (con el token) |
| `DELETE /api/progreso` | Borra la partida del usuario (con el token) |
| `POST /api/visita` | Registra el inicio, los latidos y el fin de una visita |

El token va en la cabecera `Authorization: Bearer <token>`.

## Desplegarlo

```bash
# 1. Instalar wrangler (una vez)
npm install -g wrangler

# 2. Entrar en Cloudflare: abre el navegador y da permiso
wrangler login

# 3. Crear el espacio de KV (desde la carpeta nube/)
cd nube
wrangler kv namespace create NEFI
```

El comando imprime el `id` del espacio. Copialo en `wrangler.toml`, donde ahora
pone `REEMPLAZAR_CON_EL_ID_DEL_NAMESPACE`:

```toml
[[kv_namespaces]]
binding = "NEFI"
id = "0000000000000000000000000000000f"
```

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

- El plan gratuito de Workers da 100.000 peticiones al dia y el de KV 100.000
  escrituras al dia: de sobra para una familia.
- Se pueden crear 200 cuentas por dia y 5 por equipo y dia.
- El KV se lee de forma eventual: una cuenta recién creada puede tardar unos
  segundos en verse desde otro equipo. Al registrarse, la sesion se abre en la
  misma peticion, asi que ese caso no nota la espera.
- Quien tenga el espacio de KV puede ver las huellas y las partidas cifradas,
  pero no puede abrirlas sin la clave del usuario.
