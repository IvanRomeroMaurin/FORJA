const LB_PER_KG = 2.2046226218;
const MI_PER_KM = 0.6213711922;

function roundTo(value: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

export function kgToLb(kg: number, decimals = 2): number {
  if (kg < 0) {
    throw new RangeError('El peso en kg no puede ser negativo.');
  }
  return roundTo(kg * LB_PER_KG, decimals);
}

export function lbToKg(lb: number, decimals = 2): number {
  if (lb < 0) {
    throw new RangeError('El peso en lb no puede ser negativo.');
  }
  return roundTo(lb / LB_PER_KG, decimals);
}

export function kmToMi(km: number, decimals = 2): number {
  if (km < 0) {
    throw new RangeError('La distancia en km no puede ser negativa.');
  }
  return roundTo(km * MI_PER_KM, decimals);
}

export function miToKm(mi: number, decimals = 2): number {
  if (mi < 0) {
    throw new RangeError('La distancia en millas no puede ser negativa.');
  }
  return roundTo(mi / MI_PER_KM, decimals);
}
