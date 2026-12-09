// Le vinyle du widget Musique évolue avec ton temps d'écoute total (gardé d'une session à l'autre).

export interface NiveauVinyle {
  niveau: number
  nom: string
  /** heures d'écoute pour l'atteindre */
  heures: number
}

export const NIVEAUX_VINYLE: NiveauVinyle[] = [
  { niveau: 0, nom: 'Vinyle noir', heures: 0 },
  { niveau: 1, nom: 'Étiquette colorée', heures: 2 },
  { niveau: 2, nom: 'Vinyle translucide', heures: 10 },
  { niveau: 3, nom: 'Vinyle or', heures: 30 },
  { niveau: 4, nom: 'Vinyle holographique', heures: 75 },
  { niveau: 5, nom: 'Vinyle en feu', heures: 150 }
]

/** Niveau atteint et progression vers le suivant (0…1). */
export function niveauVinyle(secondes: number): { actuel: NiveauVinyle; suivant: NiveauVinyle | null; progression: number } {
  const h = Math.max(0, secondes) / 3600
  let i = 0
  while (i + 1 < NIVEAUX_VINYLE.length && h >= NIVEAUX_VINYLE[i + 1].heures) i++
  const actuel = NIVEAUX_VINYLE[i]
  const suivant = NIVEAUX_VINYLE[i + 1] ?? null
  const progression = suivant ? (h - actuel.heures) / (suivant.heures - actuel.heures) : 1
  return { actuel, suivant, progression: Math.max(0, Math.min(1, progression)) }
}
