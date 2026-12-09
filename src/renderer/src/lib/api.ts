// Accès aux fonctions du processus principal (voir src/preload/index.ts).

interface PontWorkOS {
  appeler: (canal: string, ...args: any[]) => Promise<any>
  ecouter: (canal: string, f: (d: any) => void) => () => void
  cheminFichier: (f: File) => string
  glisserFichier?: (chemin: string) => void
  preloadWebview: string
}

declare global {
  interface Window {
    workos: PontWorkOS
  }
}

// Hors Electron (aperçu dans un navigateur), on renvoie des valeurs vides pour ne pas planter.
const pont: PontWorkOS =
  typeof window !== 'undefined' && window.workos
    ? window.workos
    : {
        appeler: async () => null,
        ecouter: () => () => {},
        cheminFichier: () => '',
        preloadWebview: ''
      }

export const api = pont.appeler
export const ecouter = pont.ecouter
export const cheminFichier = pont.cheminFichier
export const preloadWebview = pont.preloadWebview

/** Effet de reflet qui suit la souris sur un panneau de verre. */
export function reflet(e: React.MouseEvent<HTMLElement>) {
  const el = e.currentTarget
  const r = el.getBoundingClientRect()
  el.style.setProperty('--mx', e.clientX - r.left + 'px')
  el.style.setProperty('--my', e.clientY - r.top + 'px')
}

export function rgba(hex: string, a: number) {
  if (!hex.startsWith('#')) return hex
  const n = parseInt(hex.slice(1), 16)
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`
}

export function formatDuree(s: number) {
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  if (h > 0) return `${h} h ${String(m).padStart(2, '0')}`
  return `${m} min`
}

export function formatMinuteur(s: number) {
  const m = Math.floor(s / 60)
  const ss = Math.floor(s % 60)
  return `${String(m).padStart(2, '0')}:${String(ss).padStart(2, '0')}`
}

export function initiales(nom: string): string {
  const w = nom.replace(/[()]/g, '').split(/[\s/]+/).filter(Boolean)
  if (w.length === 0) return '?'
  if (/^[A-Z0-9]{2,4}$/.test(w[0])) return w[0]
  if (w.length > 1) return (w[0][0] + w[1][0]).toUpperCase()
  return w[0][0].toUpperCase() + (w[0][1] || '').toLowerCase()
}

export function salutation(prenom: string, d = new Date()) {
  const h = d.getHours()
  const debut = h < 5 ? 'Bonne nuit' : h < 12 ? 'Bon matin' : h < 18 ? 'Bon après-midi' : 'Bonne soirée'
  return `${debut}, ${prenom}`
}

export function heureVersMinutes(hhmm: string) {
  const [h, m] = (hhmm || '0:0').split(':').map(Number)
  return h * 60 + (m || 0)
}

/** Vrai si l'heure actuelle est dans la plage [debut, fin[ (la plage peut passer minuit). */
/** Mode nuit automatique en ce moment (réglage « à partir de » jusqu'au matin) ? */
export function nuitAutomatique(reglages: any, d = new Date()) {
  const n = reglages?.nuit ?? {}
  return n.actif !== false && dansPlage(n.debut ?? '21:00', reglages?.theme?.sombreFin ?? '07:00', d)
}

/**
 * Mode nuit réel : ton choix manuel (centre de contrôle) gagne jusqu'au prochain changement automatique.
 * Avant, l'accueil remettait l'automatique chaque minute : le mode nuit désactivé se rallumait tout seul.
 */
export function nuitVoulue(reglages: any, d = new Date()) {
  const auto = nuitAutomatique(reglages, d)
  const m = reglages?.nuitManuelle
  return m && m.auto === auto ? !!m.valeur : auto
}

/** Allume ou éteint le mode nuit à la main (gardé jusqu'au prochain changement automatique). */
export function basculerModeNuit(reglages: any) {
  return api('reglages:modifier', { nuitManuelle: { valeur: !nuitVoulue(reglages), auto: nuitAutomatique(reglages) } })
}

export function dansPlage(debut: string, fin: string, d = new Date()) {
  const n = d.getHours() * 60 + d.getMinutes()
  const a = heureVersMinutes(debut)
  const b = heureVersMinutes(fin)
  return a <= b ? n >= a && n < b : n >= a || n < b
}
