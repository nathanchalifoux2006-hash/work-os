// Espace Projets : projets, sections, tâches, couverture, projets récents.

import { desktopCapturer, nativeImage } from 'electron'
import { existsSync, readdirSync, readFileSync, statSync } from 'fs'
import { basename, extname, join } from 'path'
import { execFile } from 'child_process'
import { bd, kvLire, kvEcrire, evenement } from './db'
import { gerer } from './ipc'
import { lancerFichier } from './lanceur'
import { definirProjetActif, bus } from './etat'
import { jourLocal } from './logique/score'
import type { Projet, ProjetRecent, Section, Tache } from '../shared/types'

interface LigneProjet {
  id: number
  nom: string
  couverture: string | null
  couleur: string
  logiciel: string | null
  fichiers: string
  version_unreal: string | null
  archive: number
  cree: number
}

export function listerProjets(): Projet[] {
  const db = bd()
  const projets = db.prepare('SELECT * FROM projets ORDER BY archive, ordre, cree DESC').all() as LigneProjet[]
  const sections = db.prepare('SELECT * FROM sections ORDER BY ordre, id').all() as { id: number; projet_id: number; nom: string; ordre: number }[]
  const taches = db.prepare('SELECT * FROM taches ORDER BY ordre, id').all() as { id: number; section_id: number; texte: string; fait: number; ordre: number; echeance: string | null }[]
  const temps = db.prepare("SELECT cle, SUM(secondes) s FROM suivi WHERE type = 'projet' GROUP BY cle").all() as { cle: string; s: number }[]
  return projets.map((p) => {
    const secs: Section[] = sections
      .filter((s) => s.projet_id === p.id)
      .map((s) => ({
        id: s.id,
        projetId: p.id,
        nom: s.nom,
        ordre: s.ordre,
        taches: taches.filter((t) => t.section_id === s.id).map((t): Tache => ({ id: t.id, sectionId: s.id, texte: t.texte, fait: !!t.fait, ordre: t.ordre, echeance: t.echeance }))
      }))
    const toutes = secs.flatMap((s) => s.taches)
    return {
      id: p.id,
      nom: p.nom,
      couverture: p.couverture,
      couleur: p.couleur,
      logiciel: p.logiciel,
      fichiers: JSON.parse(p.fichiers || '[]'),
      versionUnreal: p.version_unreal,
      archive: !!p.archive,
      cree: p.cree,
      sections: secs,
      tachesTotal: toutes.length,
      tachesFaites: toutes.filter((t) => t.fait).length,
      secondes: temps.find((t) => t.cle === String(p.id))?.s ?? 0
    }
  })
}

const SECTIONS_PAR_DEFAUT: Record<string, string[]> = {
  unreal: ['Level design', 'Éclairage', 'Cinématique', 'Son', 'Rendu'],
  uefn: ['Île et terrain', 'Gameplay (Verse)', 'Interface', 'Tests'],
  blender: ['Modélisation', 'Textures', 'Animation', 'Rendu'],
  resolve: ['Dérushage', 'Montage', 'Étalonnage', 'Son', 'Export'],
  premiere: ['Dérushage', 'Montage', 'Son', 'Export']
}

export function creerProjet(d: { nom: string; couleur?: string; logiciel?: string | null; fichiers?: string[]; versionUnreal?: string | null; couverture?: string | null; sectionsParDefaut?: boolean }): number {
  const db = bd()
  const r = db
    .prepare('INSERT INTO projets (nom, couleur, logiciel, fichiers, version_unreal, couverture, cree) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .run(d.nom.trim() || 'Nouveau projet', d.couleur ?? '#2F6BFF', d.logiciel ?? null, JSON.stringify(d.fichiers ?? []), d.versionUnreal ?? null, d.couverture ?? null, Date.now())
  const id = Number(r.lastInsertRowid)
  if (d.sectionsParDefaut !== false) {
    const noms = SECTIONS_PAR_DEFAUT[d.logiciel ?? ''] ?? ['À faire', 'En cours']
    const st = db.prepare('INSERT INTO sections (projet_id, nom, ordre) VALUES (?, ?, ?)')
    noms.forEach((n, i) => st.run(id, n, i))
  }
  evenement(jourLocal(), 'projet-cree', { id })
  return id
}

export function modifierProjet(id: number, d: Partial<{ nom: string; couleur: string; logiciel: string | null; fichiers: string[]; versionUnreal: string | null; couverture: string | null; archive: boolean }>) {
  const champs: string[] = []
  const vals: any[] = []
  const map: Record<string, string> = { nom: 'nom', couleur: 'couleur', logiciel: 'logiciel', versionUnreal: 'version_unreal', couverture: 'couverture' }
  for (const [k, col] of Object.entries(map))
    if (k in d) {
      champs.push(`${col} = ?`)
      vals.push((d as any)[k])
    }
  if ('fichiers' in d) {
    champs.push('fichiers = ?')
    vals.push(JSON.stringify(d.fichiers ?? []))
  }
  if ('archive' in d) {
    champs.push('archive = ?')
    vals.push(d.archive ? 1 : 0)
  }
  if (!champs.length) return
  bd().prepare(`UPDATE projets SET ${champs.join(', ')} WHERE id = ?`).run(...vals, id)
}

function verifierProjetTermine(projetId: number) {
  const r = bd()
    .prepare('SELECT COUNT(*) total, SUM(t.fait) faites FROM taches t JOIN sections s ON s.id = t.section_id WHERE s.projet_id = ?')
    .get(projetId) as { total: number; faites: number | null }
  if (r.total > 0 && r.faites === r.total) {
    const deja = kvLire<number[]>('projetsTermines', [])
    if (!deja.includes(projetId)) {
      kvEcrire('projetsTermines', [...deja, projetId])
      bus.emit('projet-termine', projetId)
    }
    return true
  }
  return false
}

export function enregistrerIpcProjets() {
  gerer('projets:liste', () => listerProjets())
  gerer('projets:creer', (d) => creerProjet(d))
  gerer('projets:modifier', (id: number, d) => modifierProjet(id, d))
  gerer('projets:supprimer', (id: number) => bd().prepare('DELETE FROM projets WHERE id = ?').run(id))
  gerer('projets:ordre', (ids: number[]) => {
    const st = bd().prepare('UPDATE projets SET ordre = ? WHERE id = ?')
    bd().transaction(() => ids.forEach((id, i) => st.run(i, id)))()
  })
  gerer('projets:lancer', (id: number, fichier?: string) => {
    const p = listerProjets().find((x) => x.id === id)
    if (!p) throw new Error('Projet introuvable')
    const f = fichier ?? p.fichiers[0]
    definirProjetActif(id)
    evenement(jourLocal(), 'projet-lance', { id })
    if (!f) return { ok: false, raison: 'Ajoute un fichier à lancer dans le projet.' }
    return lancerFichier(f, p.logiciel, p.versionUnreal)
  })

  gerer('sections:creer', (projetId: number, nom: string) => {
    const o = (bd().prepare('SELECT COALESCE(MAX(ordre), -1) + 1 o FROM sections WHERE projet_id = ?').get(projetId) as { o: number }).o
    return Number(bd().prepare('INSERT INTO sections (projet_id, nom, ordre) VALUES (?, ?, ?)').run(projetId, nom, o).lastInsertRowid)
  })
  gerer('sections:renommer', (id: number, nom: string) => bd().prepare('UPDATE sections SET nom = ? WHERE id = ?').run(nom, id))
  gerer('sections:supprimer', (id: number) => bd().prepare('DELETE FROM sections WHERE id = ?').run(id))
  gerer('sections:ordre', (ids: number[]) => {
    const st = bd().prepare('UPDATE sections SET ordre = ? WHERE id = ?')
    bd().transaction(() => ids.forEach((id, i) => st.run(i, id)))()
  })

  gerer('taches:creer', (sectionId: number, texte: string, echeance?: string | null) => {
    const o = (bd().prepare('SELECT COALESCE(MAX(ordre), -1) + 1 o FROM taches WHERE section_id = ?').get(sectionId) as { o: number }).o
    return Number(bd().prepare('INSERT INTO taches (section_id, texte, ordre, echeance, cree_ts) VALUES (?, ?, ?, ?, ?)').run(sectionId, texte, o, echeance ?? null, Date.now()).lastInsertRowid)
  })
  gerer('taches:modifier', (id: number, d: { texte?: string; echeance?: string | null }) => {
    if (d.texte !== undefined) bd().prepare('UPDATE taches SET texte = ? WHERE id = ?').run(d.texte, id)
    if (d.echeance !== undefined) bd().prepare('UPDATE taches SET echeance = ? WHERE id = ?').run(d.echeance, id)
  })
  gerer('taches:cocher', (id: number, fait: boolean) => {
    bd().prepare('UPDATE taches SET fait = ?, fait_ts = ? WHERE id = ?').run(fait ? 1 : 0, fait ? Date.now() : null, id)
    const p = bd().prepare('SELECT s.projet_id p FROM taches t JOIN sections s ON s.id = t.section_id WHERE t.id = ?').get(id) as { p: number } | undefined
    if (fait) bus.emit('tache-cochee', id)
    return { projetTermine: p ? verifierProjetTermine(p.p) : false }
  })
  gerer('taches:supprimer', (id: number) => bd().prepare('DELETE FROM taches WHERE id = ?').run(id))
  // Réordonner, y compris déplacer une tâche dans une autre section
  gerer('taches:ordre', (sectionId: number, ids: number[]) => {
    const st = bd().prepare('UPDATE taches SET ordre = ?, section_id = ? WHERE id = ?')
    bd().transaction(() => ids.forEach((id, i) => st.run(i, sectionId, id)))()
  })

  gerer('projets:couverture-fichier', (chemin: string) => imageVersDataUrl(nativeImage.createFromPath(chemin)))
  gerer('projets:fenetres-capturables', async () => {
    const s = await desktopCapturer.getSources({ types: ['window', 'screen'], thumbnailSize: { width: 640, height: 400 } })
    return s
      .filter((x) => !/WorkOS|Mini-barre/i.test(x.name) && !x.thumbnail.isEmpty())
      .slice(0, 16)
      .map((x) => ({ id: x.id, nom: x.name, image: x.thumbnail.toDataURL() }))
  })
  gerer('projets:capturer', async (sourceId: string) => {
    const s = await desktopCapturer.getSources({ types: ['window', 'screen'], thumbnailSize: { width: 1280, height: 800 } })
    const x = s.find((y) => y.id === sourceId)
    if (!x) throw new Error('Fenêtre introuvable')
    return imageVersDataUrl(x.thumbnail)
  })

  gerer('projets:recents', () => projetsRecents())
  gerer('projets:ignorer-recent', (chemin: string) => kvEcrire('projetsIgnores', [...kvLire<string[]>('projetsIgnores', []), chemin.toLowerCase()]))
}

function imageVersDataUrl(img: Electron.NativeImage): string {
  if (img.isEmpty()) throw new Error('Image illisible')
  const { width } = img.getSize()
  const r = width > 960 ? img.resize({ width: 960, quality: 'good' }) : img
  return 'data:image/jpeg;base64,' + r.toJPEG(82).toString('base64')
}

// ---------------- Projets récents ----------------

const EXTENSIONS: Record<string, string> = {
  '.uproject': 'unreal',
  '.uefnproject': 'uefn',
  '.blend': 'blender',
  '.prproj': 'premiere',
  '.aep': 'aftereffects',
  '.psd': 'photoshop',
  '.kra': 'krita',
  '.spp': 'substancepainter',
  '.c4d': 'c4d',
  '.ma': 'maya',
  '.mb': 'maya',
  '.max': '3dsmax',
  '.hip': 'houdini',
  '.hipnc': 'houdini',
  '.flp': 'flstudio',
  '.als': 'ableton',
  '.rpp': 'reaper',
  '.ztl': 'zbrush',
  '.clip': 'clipstudio',
  '.aseprite': 'aseprite',
  '.godot': 'godot',
  '.drp': 'resolve',
  '.fig': 'figma'
}

function fichiersIniUnreal(): string[] {
  const res: string[] = []
  const base = join(process.env.LOCALAPPDATA ?? '', 'UnrealEngine')
  try {
    for (const v of readdirSync(base)) {
      const f = join(base, v, 'Saved', 'Config', 'WindowsEditor', 'EditorSettings.ini')
      if (existsSync(f)) res.push(f)
    }
  } catch {
    /* pas d'Unreal */
  }
  const uefn = join(process.env.LOCALAPPDATA ?? '', 'UnrealEditorFortnite', 'Saved', 'Config', 'WindowsEditor', 'EditorSettings.ini')
  if (existsSync(uefn)) res.push(uefn)
  return res
}

function recentsWindows(): Promise<string[]> {
  // Raccourcis du dossier « Récent » de Windows (lecture seule).
  const script = `$s=New-Object -ComObject WScript.Shell; Get-ChildItem "$env:APPDATA\\Microsoft\\Windows\\Recent" -Filter *.lnk | Sort-Object LastWriteTime -Descending | Select-Object -First 300 | ForEach-Object { $s.CreateShortcut($_.FullName).TargetPath }`
  return new Promise((ok) =>
    execFile('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', script], { windowsHide: true, timeout: 20000, encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 }, (_e, out) =>
      ok(
        String(out || '')
          .split(/\r?\n/)
          .map((l) => l.trim())
          .filter(Boolean)
      )
    )
  )
}

export async function projetsRecents(): Promise<ProjetRecent[]> {
  const chemins = new Set<string>()
  // Unreal et UEFN : fichiers EditorSettings.ini
  for (const f of fichiersIniUnreal()) {
    try {
      const t = readFileSync(f, 'utf8')
      for (const m of t.matchAll(/([A-Za-z]:[\\/][^"\r\n,)]+?\.(?:uproject|uefnproject))/g)) chemins.add(m[1].replace(/\//g, '\\'))
    } catch {
      /* ignore */
    }
  }
  // UEFN : Documents\Fortnite Projects
  const docs = join(process.env.USERPROFILE ?? '', 'Documents', 'Fortnite Projects')
  try {
    for (const d of readdirSync(docs)) {
      const dir = join(docs, d)
      try {
        for (const f of readdirSync(dir)) if (f.endsWith('.uefnproject')) chemins.add(join(dir, f))
      } catch {
        /* ignore */
      }
    }
  } catch {
    /* pas de projets UEFN */
  }
  // Blender : recent-files.txt
  const bl = join(process.env.APPDATA ?? '', 'Blender Foundation', 'Blender')
  try {
    for (const v of readdirSync(bl)) {
      const f = join(bl, v, 'config', 'recent-files.txt')
      if (existsSync(f))
        readFileSync(f, 'utf8')
          .split(/\r?\n/)
          .filter((l) => l.endsWith('.blend'))
          .forEach((l) => chemins.add(l.trim()))
    }
  } catch {
    /* pas de Blender */
  }
  // Fichiers récents de Windows
  for (const c of await recentsWindows()) if (EXTENSIONS[extname(c).toLowerCase()]) chemins.add(c)

  const ignores = new Set(kvLire<string[]>('projetsIgnores', []))
  const deja = new Set(listerProjets().flatMap((p) => p.fichiers.map((f) => f.toLowerCase())))
  const res: ProjetRecent[] = []
  for (const c of chemins) {
    const k = c.toLowerCase()
    if (ignores.has(k) || deja.has(k) || !existsSync(c)) continue
    let modifie = 0
    try {
      modifie = statSync(c).mtimeMs
    } catch {
      continue
    }
    res.push({ chemin: c, nom: basename(c, extname(c)), logiciel: EXTENSIONS[extname(c).toLowerCase()] ?? '', modifie })
  }
  return res.sort((a, b) => b.modifie - a.modifie).slice(0, 12)
}
