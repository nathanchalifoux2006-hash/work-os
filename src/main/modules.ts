// Liste des modules qui tournent en arrière-plan (suivi du temps, navigateur, kiosque…).
// Chaque phase ajoute son module ici.

export interface ModuleWorkOS {
  nom: string
  demarrer?: (o: { modeDev: boolean; kiosque: boolean }) => void | Promise<void>
  seconde?: () => void
  verrouEcran?: (verrouille: boolean) => void
  arreter?: () => void
  /** WorkOS passe en arrière-plan (true) ou revient (false) : l'interface se met en pause, le suivi continue. */
  arrierePlan?: (actif: boolean) => void
}

export const modules: ModuleWorkOS[] = []
