// Temps d'écran : création, distraction, reste, et ce que la distraction représente sur une vie.

export interface Projection {
  /** années entières (24 h sur 24) */
  anneesPleines: number
  /** années éveillées (journées de 16 h) */
  anneesEveillees: number
  /** jours entiers */
  jours: number
}

/** Si tu gardes ce rythme (secondes de distraction par jour) pendant anneesRestantes années. */
export function projectionVie(distractionParJour: number, anneesRestantes: number): Projection {
  const total = Math.max(0, distractionParJour) * 365.25 * Math.max(0, anneesRestantes)
  return { anneesPleines: total / (365.25 * 86400), anneesEveillees: total / (365.25 * 16 * 3600), jours: total / 86400 }
}

/** Années qui restent : espérance de vie moins ton âge ; 60 ans si ton âge n'est pas connu. */
export function anneesRestantes(age?: number, esperance = 80): number {
  if (!age || age <= 0 || age >= esperance) return age && age >= esperance ? 5 : 60
  return esperance - age
}

/** Un segment de temps compte-t-il comme distraction ? (site ou vidéo de divertissement, appli de loisir) */
export function estDistraction(seg: { cle: string; categorie: string; creation: number | boolean }, applisLoisir: Set<string>): boolean {
  if (seg.creation) return false
  if (seg.categorie === 'divertissement') return true
  return seg.cle.startsWith('exe:') && applisLoisir.has(seg.cle.slice(4).toLowerCase())
}
