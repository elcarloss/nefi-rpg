# El viaje de Nefi

Juego de rol 3D en el navegador basado en **1 Nefi, capítulos 1 a 8** del Libro de Mormón.

Navegas un mundo tridimensional mientras recorres la historia de Nefi: las visiones de Lehi,
la partida al desierto, las planchas de bronce, la casa de Labán, la persecución, el viaje a casa
de Ismael y el árbol de la vida. Las decisiones que tomas no cambian las Escrituras, pero sí lo que
aprendes en el camino.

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

Estado actual: **985 comprobaciones, 0 fallos**.

## Estructura

```
index.html            Estructura del documento y toda la interfaz (HUD, diálogos, menú)
estilos.css           Estilos de la interfaz y del lienzo
src/
  main.js             Motor principal: bucle, cámara, jugador, eventos, pasos y guardado
  juego.js            Lógica pura del juego (sin three.js): pasos, eventos, atributos
  escenas.js          Construcción y liberación de las escenas 3D
  motor/              Entrada, audio, guardado, mundo, personajes, UI, ruido, colisiones, ambientes
  datos/              Guion y diálogos, mapa de escenas, fichas de personajes, versículos
tools/
  servidor.py         Servidor local de desarrollo, sin caché
  pruebas.mjs         Suite de pruebas sin navegador
vendor/
  three.module.js     three.js r187 (MIT), servido en local para evitar CDN
  three.core.js
```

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
