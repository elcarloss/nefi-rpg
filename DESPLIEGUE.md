# Publicar una versión nueva del juego

Estos son los pasos que hay que hacer **en el servidor que tiene el túnel de
Cloudflare**, una vez que el cambio ya está subido a GitHub. La idea es que el
código se despliega desde el mismo sitio donde vive el juego, para que el
túnel y el Worker sirvan siempre la misma versión.

Antes de nada: este repositorio está en <https://github.com/elcarloss/nefi-rpg>.

## 1. Traer el commit nuevo

```bash
cd /ruta/al/nefi-rpg
git pull origin main
git log --oneline -1
```

La última línea tiene que ser el commit del cambio que quieres publicar. Para
los capítulos 19 a 22:

```
3779bb1 Capitulos 19 a 22 de 1 Nefi: las planchas, la vina, las islas y el juicio
```

## 2. Comprobar que el código está sano

```bash
npm test
```

Debe terminar con `comprobaciones, 0 fallos`. Si salen fallos, no sigas: el
juego se publicaría roto. (Es una prueba sin navegador: no necesita nada
abierto ni ninguna clave.)

## 3. Volver a desplegar el Worker

El Worker sirve **dos cosas**: la API de las cuentas y el propio juego como
archivos estáticos. Es lo que vive en
<https://nefi-rpg.davburgos7.workers.dev>, así que también necesita el
commit nuevo:

```bash
cd nube
wrangler deploy
```

La primera vez sube el juego entero (unos 10 MB con los modelos); las
siguientes solo lo que cambió.

Para comprobar que el Worker está en pie:

```bash
curl https://nefi-rpg.davburgos7.workers.dev/api/salud
# {"ok":true,"servicio":"nefi-rpg"}
```

Y para ver que ya sirve la versión nueva:

```bash
curl -s https://nefi-rpg.davburgos7.workers.dev/ | grep -o "capítulos 1 a 22"
```

Si sigue diciendo `capítulos 1 a 18`, el despliegue no se hizo o se subió una
versión vieja: repite el paso 3.

## 4. Reiniciar el servidor del juego

El servidor local (**`tools/servidor.py`**) sirve los archivos del juego
leyéndolos del disco en cada petición, así que el `git pull` ya basta para el
juego. Pero **la API de cuentas vive en Python** y su código cambia con
commits como el que endurece los topes de registro: por eso hay que reiniciar
el proceso.

Si corre como servicio de systemd, basta con recargar:

```bash
sudo systemctl restart nefi-rpg
sudo systemctl status nefi-rpg
```

Si corre a mano (con un túnel de Cloudflare delante), hay que pararlo y
volverlo a levantar:

```bash
# el que sirve el juego y la API local
npm start          # python3 tools/servidor.py 8766

# y, en otra terminal, el túnel hacia ese puerto
cloudflared tunnel run <nombre-del-tunel>
```

El túnel tiene que apuntar al puerto del servidor. Si el túnel usa otro
puerto, arranca el servidor con ese puerto:

```bash
python3 tools/servidor.py <puerto>
```

## 5. Comprobar que todo está en su sitio

Por el túnel, en un navegador:

- La portada dice **«1 Nefi, capítulos 1 a 22»**.
- «1 Nefi» abre la lista de los 22 capítulos, con «19. Las planchas del
  ministerio», «20. La viña del Señor», «21. Las islas del mar» y «22. El
  significado de las profecías».
- Se puede entrar en una cuenta y que la partida se guarde (prueba en una
  ventana privada para no tocar la partida de verdad).

Desde la línea de órdenes:

```bash
curl -s https://<tu-dominio-del-tunel>/ | grep -o "capítulos 1 a 22"
```

## Si algo va mal

| Síntoma | Causa probable |
| --- | --- |
| El Worker sigue en «capítulos 1 a 18» | No se redesplegó, o se desplegó desde una copia vieja del repo |
| La API responde `{"ok":true}` pero el juego no cambia | El túnel está apuntando a otro puerto o a otro servicio |
| `wrangler deploy` pide iniciar sesión | `wrangler login` (o `wrangler login --device` si la máquina no tiene navegador) |
| La partida no se guarda | El navegador no puede llamar a la API: comprueba la metaetiqueta `nube` del `index.html` |

## La app de Android

La app lleva el juego dentro del APK, así que no se actualiza sola. Para
publicar una versión nueva en la app hay que recompilarla:

```bash
cd android
./compilar.sh debug
```

Y para que la app hable con la API del Worker, la metaetiqueta `nube` del
`index.html` que se copia dentro del APK tiene que apuntar al Worker:

```html
<meta name="nube" content="https://nefi-rpg.davburgos7.workers.dev">
```

Sin esa linea la app sigue funcionando, pero se juega en modo invitado: sin
guardar.
