// Outil de test (développement seulement) : exécute des étapes dans l'interface et enregistre des captures.
// WORKOS_CAPTURE=dossier  WORKOS_CAPTURE_SCRIPT=fichier.json  (liste de { attente, js?, nom? })
// N'est jamais actif dans l'app installée.

import { app, BrowserWindow, desktopCapturer, screen } from 'electron'
import { readFileSync, writeFileSync, mkdirSync } from 'fs'
import { join } from 'path'

export async function lancerCapture(w: BrowserWindow) {
  const dossier = process.env.WORKOS_CAPTURE
  if (!dossier || app.isPackaged) return
  mkdirSync(dossier, { recursive: true })
  const etapes: { attente: number; js?: string; nom?: string; fenetre?: string; ecran?: [number, number, number, number] }[] = process.env.WORKOS_CAPTURE_SCRIPT
    ? JSON.parse(readFileSync(process.env.WORKOS_CAPTURE_SCRIPT, 'utf8'))
    : [{ attente: 4000, nom: 'accueil' }]
  const journal: string[] = []
  w.webContents.on('console-message', (e: any) => journal.push(`[${e.level ?? ''}] ${e.message ?? ''}`))
  for (const e of etapes) {
    await new Promise((r) => setTimeout(r, e.attente))
    const toutes = BrowserWindow.getAllWindows()
    if (e.fenetre) journal.push('fenetres> ' + toutes.map((x) => `${x.webContents.getURL().slice(-30)} visible=${x.isVisible()}`).join(' | '))
    const cible = e.fenetre ? toutes.find((x) => x.webContents.getURL().includes(e.fenetre!)) ?? w : w
    if (e.js) {
      try {
        const r = await cible.webContents.executeJavaScript(e.js, true)
        journal.push(`js> ${JSON.stringify(r)?.slice(0, 2000)}`)
      } catch (err) {
        journal.push(`js! ${(err as Error).message}`)
      }
    }
    if (e.nom && e.ecran) {
      // capture de l'écran réel (pour voir le verre acrylique des fenêtres) : zone [x, y, largeur, hauteur] depuis le bas si y < 0
      const d = screen.getPrimaryDisplay()
      const f = d.scaleFactor
      const s = await desktopCapturer.getSources({ types: ['screen'], thumbnailSize: { width: d.size.width * f, height: d.size.height * f } })
      const [x, y, w, h] = e.ecran
      const yy = y < 0 ? d.size.height + y : y
      writeFileSync(join(dossier, e.nom + '.png'), s[0].thumbnail.crop({ x: x * f, y: yy * f, width: w * f, height: h * f }).toPNG())
    } else if (e.nom) {
      const img = await cible.webContents.capturePage()
      writeFileSync(join(dossier, e.nom + '.png'), img.toPNG())
    }
  }
  writeFileSync(join(dossier, 'journal.txt'), journal.join('\n'))
  app.exit(0)
}
