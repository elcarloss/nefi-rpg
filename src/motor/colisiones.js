// Colisiones simples: límites, círculos y cajas.
// Las cajas pueden estar alineadas a los ejes ({ minX, maxX, minZ, maxZ })
// o giradas ({ tipo: "caja", x, z, ancho, fondo, rot }), como los bancos y
// los puestos de mercado, que no siempre miran al norte.

// ¿Es una caja girada? Las alineadas se distinguen por sus extremos.
function esGirada(o) {
  return o.ancho !== undefined;
}

// Mundo -> ejes de la caja. El giro es el mismo que rotation.y de three.js.
function aLocal(o, x, z) {
  const dx = x - o.x;
  const dz = z - o.z;
  const c = Math.cos(o.rot || 0);
  const s = Math.sin(o.rot || 0);
  return [dx * c - dz * s, dx * s + dz * c];
}

// Ejes de la caja -> mundo.
function aMundo(o, lx, lz) {
  const c = Math.cos(o.rot || 0);
  const s = Math.sin(o.rot || 0);
  return [o.x + lx * c + lz * s, o.z - lx * s + lz * c];
}

// Saca un punto de una caja por el lado más cercano. Si ya está fuera, lo deja.
function sacarDeCaja(lx, lz, minX, maxX, minZ, maxZ) {
  if (!(lx > minX && lx < maxX && lz > minZ && lz < maxZ)) return [lx, lz];
  const a = lx - minX;
  const b = maxX - lx;
  const c = lz - minZ;
  const d = maxZ - lz;
  const m = Math.min(a, b, c, d);
  if (m === a) return [minX, lz];
  if (m === b) return [maxX, lz];
  if (m === c) return [lx, minZ];
  return [lx, maxZ];
}

// Distancia máxima de cada paso cuando se recorre un trayecto. Con pasos
// cortos, el punto que entra en una caja sale por el lado por el que entró:
// ningún salto, por grande que sea, atraviesa un banco de lado a lado.
const PASO_MAXIMO = 0.2;
const PASOS_MAXIMOS = 200;

// Resuelve la posición (x, z) de un círculo de radio r contra los límites y
// los obstáculos. Si se indica de dónde se viene (origen = [x, z]), el
// trayecto se recorre en pasos cortos y se resuelve cada uno: así un empujón
// o un tirón del reloj no meten al jugador al otro lado de un obstáculo.
export function resolverColision(x, z, r, limites, obstaculos, origen) {
  if (origen) {
    const dx = x - origen[0];
    const dz = z - origen[1];
    const d = Math.hypot(dx, dz);
    const pasos = Math.min(PASOS_MAXIMOS, Math.ceil(d / PASO_MAXIMO));
    if (pasos > 1) {
      // Cada paso sale de donde quedó el anterior: si un obstáculo lo frena,
      // los pasos que siguen chocan con él y no lo saltan.
      const paso = d / pasos;
      const ux = dx / d;
      const uz = dz / d;
      let px = origen[0];
      let pz = origen[1];
      for (let i = 0; i < pasos; i++) {
        [px, pz] = resolverColision(px + ux * paso, pz + uz * paso, r, limites, obstaculos);
      }
      return [px, pz];
    }
  }
  x = Math.max(limites.minX + r, Math.min(limites.maxX - r, x));
  z = Math.max(limites.minZ + r, Math.min(limites.maxZ - r, z));
  for (const o of obstaculos) {
    if (o.tipo === "circulo") {
      const dx = x - o.x;
      const dz = z - o.z;
      const d = Math.hypot(dx, dz);
      const min = o.r + r;
      if (d < min && d > 1e-5) {
        x = o.x + (dx / d) * min;
        z = o.z + (dz / d) * min;
      }
    } else if (esGirada(o)) {
      const [lx, lz] = aLocal(o, x, z);
      const [sx, sz] = sacarDeCaja(lx, lz, -o.ancho / 2 - r, o.ancho / 2 + r, -o.fondo / 2 - r, o.fondo / 2 + r);
      if (sx !== lx || sz !== lz) [x, z] = aMundo(o, sx, sz);
    } else {
      const minX = o.minX - r;
      const maxX = o.maxX + r;
      const minZ = o.minZ - r;
      const maxZ = o.maxZ + r;
      if (x > minX && x < maxX && z > minZ && z < maxZ) {
        const a = x - minX;
        const b = maxX - x;
        const c = z - minZ;
        const d = maxZ - z;
        const m = Math.min(a, b, c, d);
        if (m === a) x = minX;
        else if (m === b) x = maxX;
        else if (m === c) z = minZ;
        else z = maxZ;
      }
    }
  }
  return [x, z];
}

export function estaLibre(x, z, r, obstaculos) {
  for (const o of obstaculos) {
    if (o.tipo === "circulo") {
      if (Math.hypot(x - o.x, z - o.z) < o.r + r) return false;
    } else if (esGirada(o)) {
      const [lx, lz] = aLocal(o, x, z);
      if (lx > -o.ancho / 2 - r && lx < o.ancho / 2 + r && lz > -o.fondo / 2 - r && lz < o.fondo / 2 + r) return false;
    } else if (x > o.minX - r && x < o.maxX + r && z > o.minZ - r && z < o.maxZ + r) {
      return false;
    }
  }
  return true;
}
