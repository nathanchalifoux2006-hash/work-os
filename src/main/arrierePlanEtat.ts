// WorkOS en arrière-plan : tu as quitté WorkOS, son interface (accueil, barre du bas, touche Windows, fond d'écran…)
// est en pause, mais le suivi du temps continue (applis et sites). Fichier minuscule pour éviter les imports circulaires.

let actif = false
let reveil: (() => void) | null = null

export const enArrierePlan = () => actif
export function definirArrierePlan(v: boolean) {
  actif = v
}
/** Appelé par montrerAccueil : rouvrir WorkOS sort de l'arrière-plan. */
export function surReveil(f: () => void) {
  reveil = f
}
export function reveiller() {
  if (actif) reveil?.()
}
