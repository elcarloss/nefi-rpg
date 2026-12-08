// Ruido determinista (datos puros, sin three.js).
export function hash(x, z, semilla) {
  const h = Math.sin(x * 127.1 + z * 311.7 + semilla * 74.7) * 43758.5453;
  return h - Math.floor(h);
}

export function ruido(x, z, semilla = 0) {
  const xi = Math.floor(x);
  const zi = Math.floor(z);
  const xf = x - xi;
  const zf = z - zi;
  const u = xf * xf * (3 - 2 * xf);
  const v = zf * zf * (3 - 2 * zf);
  const a = hash(xi, zi, semilla);
  const b = hash(xi + 1, zi, semilla);
  const c = hash(xi, zi + 1, semilla);
  const d = hash(xi + 1, zi + 1, semilla);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

export function ruidoFbm(x, z, semilla = 0, octavas = 3) {
  let suma = 0;
  let amplitud = 0.5;
  let frecuencia = 1;
  let norma = 0;
  for (let i = 0; i < octavas; i++) {
    suma += ruido(x * frecuencia, z * frecuencia, semilla + i * 17) * amplitud;
    norma += amplitud;
    amplitud *= 0.5;
    frecuencia *= 2;
  }
  return suma / norma;
}
