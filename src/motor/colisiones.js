// Colisiones simples: límites, círculos y cajas alineadas a los ejes.
export function resolverColision(x, z, r, limites, obstaculos) {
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
    } else if (x > o.minX - r && x < o.maxX + r && z > o.minZ - r && z < o.maxZ + r) {
      return false;
    }
  }
  return true;
}
