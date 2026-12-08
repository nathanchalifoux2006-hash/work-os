// Appli « Fichiers » de WorkOS : un explorateur de fichiers intégré (WorkOS remplace le bureau Windows).

import { app, ipcMain, nativeImage, shell } from 'electron'
import { existsSync, readdirSync, statSync, statfsSync, mkdirSync, renameSync, cpSync, openSync, readSync, closeSync, readFileSync, unlinkSync } from 'fs'
import { basename, dirname, extname, join } from 'path'
import { gerer } from './ipc'
import { modules } from './modules'
import { lancerFichier } from './lanceur'
import { mettreDevantQuandPret } from './premierPlan'
import { listerProjets } from './projets'

const CACHES = /^(desktop\.ini|thumbs\.db|ntuser\..*|\$recycle\.bin|system volume information|\$windows\..*|pagefile\.sys|hiberfil\.sys|swapfile\.sys|dumpstack\.log.*|config\.msi|recovery)$/i

// Fichiers de projet : ouverts dans le bon logiciel (et la bonne version d'Unreal) avec l'écran de lancement
const EXT_LOGICIEL: Record<string, string> = {
  '.uproject': 'unreal', '.uefnproject': 'uefn', '.blend': 'blender', '.psd': 'photoshop', '.ai': 'illustrator', '.prproj': 'premiere',
  '.aep': 'aftereffects', '.kra': 'krita', '.spp': 'substancepainter', '.c4d': 'c4d', '.ma': 'maya', '.mb': 'maya', '.max': '3dsmax',
  '.hip': 'houdini', '.hipnc': 'houdini', '.flp': 'flstudio', '.als': 'ableton', '.rpp': 'reaper', '.ztl': 'zbrush', '.clip': 'clipstudio',
  '.aseprite': 'aseprite', '.drp': 'resolve', '.pur': 'pureref', '.indd': 'indesign'
}

export interface Element {
  nom: string
  chemin: string
  dossier: boolean
  taille: number
  modifie: number
  ext: string
}

function lister(dossier: string): Element[] {
  const res: Element[] = []
  for (const nom of readdirSync(dossier)) {
    if (CACHES.test(nom) || nom.startsWith('.')) continue
    const chemin = join(dossier, nom)
    try {
      const s = statSync(chemin)
      res.push({ nom, chemin, dossier: s.isDirectory(), taille: s.isDirectory() ? 0 : s.size, modifie: s.mtimeMs, ext: extname(nom).toLowerCase() })
    } catch {
      /* fichier verrouillé ou sans droits */
    }
  }
  return res.sort((a, b) => Number(b.dossier) - Number(a.dossier) || a.nom.localeCompare(b.nom, 'fr', { numeric: true, sensitivity: 'base' }))
}

function racines() {
  const p = (n: Parameters<typeof app.getPath>[0]) => {
    try {
      return app.getPath(n)
    } catch {
      return ''
    }
  }
  const docs = p('documents')
  const rapides = [
    { nom: 'Bureau', chemin: p('desktop'), icone: 'maison' },
    { nom: 'Documents', chemin: docs, icone: 'fichier' },
    { nom: 'Téléchargements', chemin: p('downloads'), icone: 'archive' },
    { nom: 'Images', chemin: p('pictures'), icone: 'image' },
    { nom: 'Vidéos', chemin: p('videos'), icone: 'video' },
    { nom: 'Musique', chemin: p('music'), icone: 'note' },
    { nom: 'Projets Unreal', chemin: join(docs, 'Unreal Projects'), icone: 'manette' },
    { nom: 'Projets UEFN', chemin: join(docs, 'Fortnite Projects'), icone: 'manette' }
  ].filter((r) => r.chemin && existsSync(r.chemin))
  const lecteurs: { nom: string; chemin: string; total: number; libre: number }[] = []
  for (const l of 'CDEFGHIJKLMNOPQRSTUVWXYZ') {
    const c = `${l}:\\`
    if (!existsSync(c)) continue
    try {
      const s = statfsSync(c)
      lecteurs.push({ nom: `Disque ${l}:`, chemin: c, total: s.blocks * s.bsize, libre: s.bavail * s.bsize })
    } catch {
      lecteurs.push({ nom: `Lecteur ${l}:`, chemin: c, total: 0, libre: 0 })
    }
  }
  return { rapides, lecteurs }
}

function chercher(dossier: string, texte: string, max = 300): Element[] {
  const t = texte.toLowerCase()
  const res: Element[] = []
  const pile: [string, number][] = [[dossier, 0]]
  const debut = Date.now()
  while (pile.length && res.length < max && Date.now() - debut < 4000) {
    const [d, prof] = pile.shift()!
    let noms: string[] = []
    try {
      noms = readdirSync(d)
    } catch {
      continue
    }
    for (const nom of noms) {
      if (CACHES.test(nom) || nom.startsWith('.') || /^(node_modules|Intermediate|DerivedDataCache|Saved|Binaries|\$Recycle\.Bin|Windows|Program Files.*|AppData)$/i.test(nom)) continue
      const chemin = join(d, nom)
      let s
      try {
        s = statSync(chemin)
      } catch {
        continue
      }
      if (nom.toLowerCase().includes(t)) res.push({ nom, chemin, dossier: s.isDirectory(), taille: s.isDirectory() ? 0 : s.size, modifie: s.mtimeMs, ext: extname(nom).toLowerCase() })
      if (s.isDirectory() && prof < 6) pile.push([chemin, prof + 1])
    }
  }
  return res
}

function nomLibre(dossier: string, nom: string) {
  let c = join(dossier, nom)
  if (!existsSync(c)) return c
  const ext = extname(nom)
  const base = basename(nom, ext)
  for (let i = 2; i < 1000; i++) {
    c = join(dossier, `${base} (${i})${ext}`)
    if (!existsSync(c)) return c
  }
  return c
}

modules.push({
  nom: 'fichiers',
  demarrer() {
    gerer('fichiers:racines', () => racines())
    gerer('fichiers:lister', (d: string) => lister(d))
    gerer('fichiers:chercher', (d: string, t: string) => chercher(d, t))
    gerer('fichiers:ouvrir', async (chemin: string) => {
      const ext = extname(chemin).toLowerCase()
      const logiciel = EXT_LOGICIEL[ext]
      if (logiciel) return { ...lancerFichier(chemin, logiciel), logiciel }
      const err = await shell.openPath(chemin)
      if (err) throw new Error(err)
      return { ok: true }
    })
    gerer('fichiers:renommer', (chemin: string, nom: string) => {
      if (!nom || /[\\/:*?"<>|]/.test(nom)) throw new Error('Nom invalide (ces caractères sont interdits : \\ / : * ? " < > |)')
      const dest = join(dirname(chemin), nom)
      if (existsSync(dest)) throw new Error('Un élément porte déjà ce nom.')
      renameSync(chemin, dest)
      return dest
    })
    gerer('fichiers:nouveauDossier', (dossier: string) => {
      const c = nomLibre(dossier, 'Nouveau dossier')
      mkdirSync(c)
      return c
    })
    gerer('fichiers:corbeille', async (chemins: string[]) => {
      for (const c of chemins) await shell.trashItem(c)
    })
    gerer('fichiers:coller', (chemins: string[], dossier: string, couper: boolean) => {
      for (const c of chemins) {
        const dest = nomLibre(dossier, basename(c))
        if (couper) {
          try {
            renameSync(c, dest)
          } catch {
            cpSync(c, dest, { recursive: true })
            shell.trashItem(c)
          }
        } else cpSync(c, dest, { recursive: true, errorOnExist: false })
      }
    })
    gerer('fichiers:apercu', async (chemin: string, taille = 200) => {
      try {
        const img = await nativeImage.createThumbnailFromPath(chemin, { width: taille, height: taille })
        return img.isEmpty() ? null : img.toDataURL()
      } catch {
        return null
      }
    })
    // Coup d'œil (barre d'espace) : début d'un fichier texte, 48 Ko au plus
    gerer('fichiers:texte', (chemin: string) => {
      const fd = openSync(chemin, 'r')
      try {
        const buf = Buffer.alloc(48 * 1024)
        const n = readSync(fd, buf, 0, buf.length, 0)
        const t = buf.subarray(0, n)
        if (t.includes(0)) return null // fichier binaire
        return t.toString('utf8')
      } finally {
        closeSync(fd)
      }
    })
    // Étagère de téléchargements : écoute d'un son avant de l'utiliser (fichiers de 15 Mo au plus)
    gerer('fichiers:dataurl', (chemin: string) => {
      const ext = extname(chemin).toLowerCase().slice(1)
      const types: Record<string, string> = { mp3: 'audio/mpeg', wav: 'audio/wav', ogg: 'audio/ogg', flac: 'audio/flac', m4a: 'audio/mp4', aac: 'audio/aac' }
      if (!types[ext] || statSync(chemin).size > 15 * 1024 * 1024) return null
      return 'data:' + types[ext] + ';base64,' + readFileSync(chemin).toString('base64')
    })
    // « Ranger dans le projet » : le fichier téléchargé va dans le dossier du projet (Sons, Images ou Ressources)
    gerer('telechargement:ranger', (chemin: string, projetId: number) => {
      const p = listerProjets().find((x) => x.id === projetId)
      if (!p) throw new Error('Projet introuvable.')
      const base = p.fichiers.map((f) => (existsSync(f) && statSync(f).isDirectory() ? f : dirname(f))).find((d) => existsSync(d))
      if (!base) throw new Error('Ajoute d’abord un dossier ou un fichier au projet (page du projet → + Dossier).')
      const ext = extname(chemin).toLowerCase()
      const sous = /^.(mp3|wav|ogg|flac|m4a|aac|aif|aiff)$/.test(ext) ? 'Sons' : /^.(png|jpe?g|webp|gif|tga|tiff?|exr|hdr|psd|svg)$/.test(ext) ? 'Images' : 'Ressources'
      const dossier = join(base, sous)
      mkdirSync(dossier, { recursive: true })
      const dest = nomLibre(dossier, basename(chemin))
      try {
        renameSync(chemin, dest)
      } catch {
        cpSync(chemin, dest)
        unlinkSync(chemin)
      }
      return dest
    })
    gerer('fichiers:icone', async (chemin: string) => {
      try {
        return (await app.getFileIcon(chemin, { size: 'normal' })).toDataURL()
      } catch {
        return null
      }
    })
    gerer('fichiers:explorateur', (chemin: string) => {
      shell.showItemInFolder(chemin)
      mettreDevantQuandPret('explorateur')
    })
    // Glisser un fichier de WorkOS vers un logiciel (ex. une texture dans Blender ou Unreal)
    ipcMain.on('fichiers:glisser', async (e, chemin: string) => {
      let icone = nativeImage.createEmpty()
      try {
        icone = await app.getFileIcon(chemin, { size: 'normal' })
      } catch {
        /* icône par défaut */
      }
      e.sender.startDrag({ file: chemin, icon: icone })
    })
  }
})
