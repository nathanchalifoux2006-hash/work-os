// Applis épinglées dans la barre du bas, comme la barre des tâches de Windows :
// - elles restent dans la barre même fermées, dans l'ordre que tu choisis (glisser pour réordonner) ;
// - clic : ouverte → elle passe devant (ou se réduit si elle y est déjà) ; fermée → elle se lance ;
// - Maj + clic ou clic du milieu : nouvelle fenêtre ;
// - clic droit : menu de Windows (nouvelle fenêtre, épingler / désépingler, fermer la fenêtre).
// Épingler depuis le clic droit d'une appli ouverte dans la barre, ou depuis le menu Démarrer.
// Gardé dans les réglages (« barreEpingles »).

import { app, BrowserWindow, Menu, shell } from 'electron'
import { resultatScan } from './detection'
import { forcerFermeture, peutForcer } from './forcerFermeture'
import { gerer } from './ipc'
import { modules } from './modules'
import { reglages, modifierReglages } from './reglages'
import { fermerFenetre } from './helper'
import { lancerIdDemarrer } from './demarrer'
import { fenetreDock } from './dock'

export interface Epingle {
  /** clé : chemin du programme en minuscules (ou 'appx:<AppID>' pour une appli du Microsoft Store) */
  cle: string
  chemin?: string
  nom: string
  /** comment la lancer : id du menu Démarrer ('lnk:…', 'wos:…', 'appx:…'), sinon 'exe:<chemin>' */
  lancer: string
  icone?: string
}

export const epingles = (): Epingle[] => (reglages().barreEpingles ?? []) as Epingle[]
const icones = new Map<string, string>()

function sauver(l: Epingle[]) {
  const r = modifierReglages({ barreEpingles: l })
  for (const w of BrowserWindow.getAllWindows()) if (!w.isDestroyed()) w.webContents.send('reglages', r)
  envoyer()
}

/** Icônes des applis épinglées (celle de leur programme), envoyées à la barre. */
async function envoyer() {
  const l = epingles()
  await Promise.all(
    l.map(async (e) => {
      if (e.icone || !e.chemin || icones.has(e.cle)) return
      try {
        icones.set(e.cle, (await app.getFileIcon(e.chemin, { size: 'large' })).toDataURL())
      } catch {
        icones.set(e.cle, '')
      }
    })
  )
  fenetreDock()?.webContents.send(
    'dock-epingles',
    l.map((e) => ({ ...e, icone: e.icone || icones.get(e.cle) || undefined }))
  )
}

export function epingler(e: Omit<Epingle, 'cle'> & { cle?: string }, oui: boolean) {
  const cle = (e.cle || e.chemin || e.lancer).toLowerCase()
  const l = epingles().filter((x) => x.cle !== cle)
  if (oui) l.push({ cle, chemin: e.chemin, nom: e.nom, lancer: e.lancer || 'exe:' + e.chemin, icone: e.icone })
  sauver(l)
}

const lancer = (cle: string, chemin?: string) => {
  const e = epingles().find((x) => x.cle === cle)
  return lancerIdDemarrer(e?.lancer ?? 'exe:' + chemin)
}

modules.push({
  nom: 'barreEpingles',
  demarrer() {
    gerer('dock:epingles', () => (envoyer(), true))
    gerer('dock:epingler', (e: Epingle, oui: boolean) => epingler(e, oui))
    gerer('dock:lancer-epingle', (cle: string, chemin?: string) => lancer(cle, chemin))
    // menu Démarrer → clic droit → « Épingler à la barre des tâches »
    gerer('dock:epingler-demarrer', (id: string, nom: string, icone: string | undefined, oui: boolean) => {
      let chemin: string | undefined
      if (id.startsWith('lnk:'))
        try {
          chemin = shell.readShortcutLink(id.slice(4)).target || undefined
        } catch {
          /* raccourci d'appli moderne */
        }
      if (id.startsWith('wos:')) chemin = resultatScan()?.logiciels.find((l) => l.id === id.slice(4))?.cible
      if (chemin && !/\.exe$/i.test(chemin)) chemin = undefined
      epingler({ cle: (chemin ?? id).toLowerCase(), chemin, nom, lancer: id, icone }, oui)
    })
    gerer('dock:est-epinglee', (id: string) => epingles().some((e) => e.lancer === id))
    gerer('dock:ordre-epingles', (cles: string[]) => {
      const l = epingles()
      sauver([...cles.map((c) => l.find((x) => x.cle === c)).filter(Boolean), ...l.filter((x) => !cles.includes(x.cle))] as Epingle[])
    })
    // clic droit sur une icône de la barre : le menu de la barre des tâches de Windows
    gerer('dock:menu-app', (d: { cle: string; chemin?: string; nom: string; hwnds: number[] }) => {
      const dock = fenetreDock()
      if (!dock) return
      const epinglee = epingles().some((x) => x.cle === d.cle)
      const peutLancer = epinglee || !!d.chemin
      const menu = Menu.buildFromTemplate([
        { label: d.nom, enabled: peutLancer, click: () => lancer(d.cle, d.chemin) },
        { type: 'separator' },
        epinglee
          ? { label: 'Désépingler de la barre des tâches', click: () => epingler({ cle: d.cle, nom: d.nom, lancer: '' }, false) }
          : { label: 'Épingler à la barre des tâches', enabled: !!d.chemin, click: () => epingler({ chemin: d.chemin, nom: d.nom, lancer: 'exe:' + d.chemin }, true) },
        ...(d.hwnds.length
          ? ([
              { type: 'separator' },
              { label: d.hwnds.length > 1 ? 'Fermer toutes les fenêtres' : 'Fermer la fenêtre', click: () => d.hwnds.forEach((h) => fermerFenetre(h)) },
              // logiciel bloqué (« Ne répond pas ») : arrêter son processus, comme « Fin de tâche »
              { label: 'Forcer la fermeture', enabled: d.hwnds.some(peutForcer), click: () => forcerFermeture(d.hwnds.find(peutForcer)!) }
            ] as Electron.MenuItemConstructorOptions[])
          : [])
      ])
      menu.popup({ window: dock })
    })
    setTimeout(envoyer, 3000)
  }
})
