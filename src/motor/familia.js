// La familia: las tres virtues no son numeros decorativos, son el estado de la
// casa.
//
//  - `obediencia` alta: la familia te sigue, te espera y te avisa.
//  - `obediencia` baja: Laman y Lemuel se te adelantan y el mundo cambia sin ti.
//  - `amor` alto: te cuentan cosas (las pistas y los avisos).
//  - `amor` bajo: nadie te dice nada.
//  - `fe` alta: sabes el versiculo de memoria y la crisis se calma sola.
// El umbral a partir del cual la virtue cuenta como alta.
export const UMBRAL_ALTO = 2;
// Con la fe alta te dan una pista en la crisis; con la fe muy alta, la crisis
// se calma sola, porque sabes el versiculo de memoria.
export const UMBRAL_PISTA = 3;
export const UMBRAL_FE = 8;

// Como esta la familia ahora mismo, segun los tres atributos.
export function estadoDeLaFamilia(estado) {
  const fe = (estado && estado.fe) || 0;
  const obediencia = (estado && estado.obediencia) || 0;
  const amor = (estado && estado.amor) || 0;
  return {
    fe,
    obediencia,
    amor,
    // La unidad de la familia: te siguen o se van por su cuenta.
    unidad: obediencia >= UMBRAL_ALTO,
    // Laman y Lemuel se te adelantan cuando la obediencia se resiente.
    seAdelantan: obediencia < UMBRAL_ALTO,
    // Nadie te avisa de nada si el amor se ha enfriado.
    teAvisa: amor >= UMBRAL_ALTO,
    // Con la fe alta te dan una pista en la crisis.
    pistaEnCrisis: fe >= UMBRAL_PISTA,
    // Con la fe muy alta sabes el verso: la crisis se resuelve sin elegir.
    rezaSinCrisis: fe >= UMBRAL_FE
  };
}

// Los que se van por delante cuando la familia no te hace caso.
export const SE_ADELANTAN = ["laman", "lemuel"];

// Si este personaje se va por delante de ti (porque la obediencia esta baja).
export function seAdelanta(id, estado) {
  if (!SE_ADELANTAN.includes(id)) return false;
  return estadoDeLaFamilia(estado).seAdelantan;
}

// Si la familia te avisa (las pistas, los avisos, losallos).
export function teAvisan(estado) {
  return estadoDeLaFamilia(estado).teAvisa;
}

// Si puedes rezar sin crisis.
export function rezaSinCrisis(estado) {
  return estadoDeLaFamilia(estado).rezaSinCrisis;
}

// El resumen para el diario y el HUD.
export function resumenDeLaFamilia(estado) {
  const f = estadoDeLaFamilia(estado);
  const partes = [];
  partes.push(f.unidad ? "La familia te sigue." : f.seAdelantan ? "Laman y Lemuel se han adelantado." : "La familia va a su aire.");
  partes.push(f.teAvisa ? "Te avisan de lo que pasa." : "Nadie te avisa de nada.");
  if (f.rezaSinCrisis) partes.push("Sabes los versículos de memoria.");
  return partes.join(" ");
}
