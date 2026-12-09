// Mode nuit façon veilleuse de Windows : on baisse la température de couleur de l'écran (moins de bleu).

/** Intensité 0…1 → température en kelvins (6500 K = normal, 3400 K = le plus chaud sans réglage spécial de Windows). */
export function temperatureDepuisIntensite(intensite: number): number {
  return Math.round(6500 - Math.max(0, Math.min(1, intensite)) * 3100)
}

/** Multiplicateurs rouge, vert, bleu d'une température (approximation du corps noir, comme f.lux / la veilleuse). */
export function couleurTemperature(kelvin: number): [number, number, number] {
  const t = Math.max(1000, Math.min(6500, kelvin)) / 100
  const r = t <= 66 ? 255 : 329.698727446 * Math.pow(t - 60, -0.1332047592)
  const g = t <= 66 ? 99.4708025861 * Math.log(t) - 161.1195681661 : 288.1221695283 * Math.pow(t - 60, -0.0755148492)
  const b = t >= 66 ? 255 : t <= 19 ? 0 : 138.5177312231 * Math.log(t - 10) - 305.0447927307
  const n = (x: number) => Math.max(0, Math.min(1, x / 255))
  // à 6500 K le calcul donne presque (1, 1, 1) : on recale pour que « normal » soit exactement neutre
  const ref = [255, 99.4708025861 * Math.log(65) - 161.1195681661, 138.5177312231 * Math.log(55) - 305.0447927307]
  return [n((r / ref[0]) * 255), n((g / ref[1]) * 255), n((b / ref[2]) * 255)]
}
