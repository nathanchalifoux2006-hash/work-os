// Fond d'écran de Windows : pendant que WorkOS tourne, on met le fond de WorkOS (taches de couleur du thème)
// comme fond d'écran de Windows. Ainsi l'affichage des tâches (Win+Tab, Alt+Tab) ne montre plus ton ancien bureau.
// Ton fond d'écran est mémorisé et remis exactement comme avant à la fermeture, même après un plantage
// (il est remis au démarrage suivant). Réglage : « fondEcranWorkOS » (Réglages → Démarrage).

import { enArrierePlan } from './arrierePlanEtat'
let fondVoulu = false
import { app } from 'electron'
import { gerer } from './ipc'
import { join } from 'path'
import { writeFileSync } from 'fs'
import { modules } from './modules'
import { kvLire, kvEcrire } from './db'
import { reglages } from './reglages'
import { lireFondEcran, definirFondEcran, definirFondSynchrone } from './helper'
import { fenetrePrincipale } from './fenetres'

let actif = false
let attendre: ((d: string) => void) | null = null
let dernierePalette = ''

async function appliquer() {
  const w = fenetrePrincipale
  if (!w || w.isDestroyed()) return
  const palette = reglages().palette ?? 'verre'
  if (palette === dernierePalette) return
  // L'interface dessine l'image (mêmes couleurs que le thème) et nous la renvoie
  const image: string | null = await new Promise((ok) => {
    const t = setTimeout(() => ok(null), 8000)
    attendre = (d) => (clearTimeout(t), ok(d))
    w.webContents.send('fond:generer')
  })
  if (!image?.startsWith('data:image/png;base64,')) return
  const chemin = join(app.getPath('userData'), `fond-workos-${palette}.png`)
  writeFileSync(chemin, Buffer.from(image.split(',')[1], 'base64'))
  if (await definirFondEcran(chemin)) {
    dernierePalette = palette
    actif = true
  }
}

export function restaurerFondEcran() {
  const origine = kvLire<string | null>('fondOrigine', null)
  if (origine === null) return
  definirFondSynchrone(origine)
  kvEcrire('fondOrigine', null)
  actif = false
}

modules.push({
  nom: 'fondEcran',
  async demarrer({ kiosque }) {
    gerer('fond:image', (d: string) => {
      attendre?.(d)
      attendre = null
    })
    // Plantage la dernière fois : on remet d'abord le vrai fond
    if (kvLire<string | null>('fondOrigine', null) !== null && reglages().fondEcranWorkOS === false) restaurerFondEcran()
    // jamais en développement (sauf test explicite) : on ne touche pas à ton fond d'écran pendant les essais
    if (kiosque || process.env.WORKOS_CAPTURE || (!app.isPackaged && !process.env.WORKOS_TEST_FOND) || reglages().fondEcranWorkOS === false) return
    fondVoulu = true
    if (kvLire<string | null>('fondOrigine', null) === null) {
      const origine = await lireFondEcran().catch(() => null)
      if (origine === null || origine === undefined) return
      kvEcrire('fondOrigine', origine)
    }
    const w = fenetrePrincipale
    const lancer = () => setTimeout(() => appliquer().catch(() => {}), 1500)
    if (w?.webContents.isLoading()) w.webContents.once('did-finish-load', lancer)
    else lancer()
    // le thème change : nouveau fond
    setInterval(() => actif && !enArrierePlan() && appliquer().catch(() => {}), 10_000)
    app.on('will-quit', restaurerFondEcran)
    process.on('exit', restaurerFondEcran)
  },
  arreter() {
    restaurerFondEcran()
  },
  async arrierePlan(actif) {
    if (actif) return restaurerFondEcran()
    if (!fondVoulu) return
    if (kvLire<string | null>('fondOrigine', null) === null) {
      const origine = await lireFondEcran().catch(() => null)
      if (origine === null || origine === undefined) return
      kvEcrire('fondOrigine', origine)
    }
    appliquer().catch(() => {})
  }
})
