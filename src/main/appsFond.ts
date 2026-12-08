// Applis qui tournent en arrière-plan (icônes près de l'horloge : Steam, Discord, Epic, Teams, iCloud…).
// WorkOS les liste avec la mémoire qu'elles prennent. Tu peux les fermer d'un clic, ou choisir celles à fermer
// automatiquement au démarrage de WorkOS. Rien n'est fermé sans ton choix, et seules les applis de cette liste
// (sans risque à fermer) sont concernées : jamais les pilotes, l'antivirus ou Windows.
// Tu les rouvres quand tu veux depuis WorkOS (catalogue) : elles démarrent normalement.

import { execFile } from 'child_process'
import { app, shell } from 'electron'
import { gerer } from './ipc'
import { modules } from './modules'
import { reglages, modifierReglages } from './reglages'

interface AppFond {
  id: string
  nom: string
  processus: string[] // noms de processus, sans .exe
}

const APPS: AppFond[] = [
  { id: 'steam', nom: 'Steam', processus: ['steam', 'steamwebhelper', 'steamservice'] },
  { id: 'discord', nom: 'Discord', processus: ['Discord'] },
  { id: 'epic', nom: 'Epic Games Launcher', processus: ['EpicGamesLauncher', 'EpicWebHelper'] },
  { id: 'teams', nom: 'Microsoft Teams', processus: ['ms-teams', 'Teams'] },
  { id: 'icloud', nom: 'iCloud', processus: ['iCloudHome', 'iCloudDrive', 'iCloudServices', 'iCloudPhotos', 'APSDaemon'] },
  { id: 'spotify', nom: 'Spotify', processus: ['Spotify'] },
  { id: 'chatgpt', nom: 'ChatGPT', processus: ['ChatGPT'] },
  { id: 'onedrive', nom: 'OneDrive', processus: ['OneDrive'] },
  { id: 'dropbox', nom: 'Dropbox', processus: ['Dropbox'] },
  { id: 'adobecc', nom: 'Adobe Creative Cloud', processus: ['Creative Cloud', 'CCXProcess', 'Adobe Desktop Service', 'CCLibrary', 'AdobeIPCBroker'] },
  { id: 'battlenet', nom: 'Battle.net', processus: ['Battle.net', 'Agent'] },
  { id: 'ea', nom: 'EA app', processus: ['EADesktop', 'EABackgroundService'] },
  { id: 'ubisoft', nom: 'Ubisoft Connect', processus: ['upc', 'UplayWebCore'] },
  { id: 'riot', nom: 'Riot Client', processus: ['RiotClientServices', 'RiotClientUx'] },
  { id: 'whatsapp', nom: 'WhatsApp', processus: ['WhatsApp'] },
  { id: 'messenger', nom: 'Messenger', processus: ['Messenger'] },
  { id: 'telegram', nom: 'Telegram', processus: ['Telegram'] },
  { id: 'zoom', nom: 'Zoom', processus: ['Zoom'] },
  { id: 'overwolf', nom: 'Overwolf', processus: ['Overwolf', 'OverwolfBrowser'] },
  { id: 'medal', nom: 'Medal', processus: ['Medal'] },
  { id: 'wallpaperengine', nom: 'Wallpaper Engine', processus: ['wallpaper32', 'wallpaper64'] },
  { id: 'opera', nom: 'Opera GX', processus: ['opera'] },
  { id: 'notion', nom: 'Notion', processus: ['Notion'] },
  { id: 'gog', nom: 'GOG Galaxy', processus: ['GalaxyClient', 'GalaxyClient Helper'] }
]

interface Info {
  Name: string
  Id: number
  MainWindowHandle: number
  WorkingSet64: number
}

function processusActuels(): Promise<Info[]> {
  const noms = APPS.flatMap((a) => a.processus)
    .map((n) => `'${n.replace(/'/g, "''")}'`)
    .join(',')
  const script = `Get-Process -Name ${noms} -ErrorAction SilentlyContinue | Select-Object Name, Id, @{n='MainWindowHandle';e={[long]$_.MainWindowHandle}}, WorkingSet64 | ConvertTo-Json -Compress`
  return new Promise((ok) =>
    execFile('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', script], { windowsHide: true, timeout: 15000, encoding: 'utf8' }, (_e, out) => {
      try {
        const r = JSON.parse(out || '[]')
        ok(Array.isArray(r) ? r : [r])
      } catch {
        ok([])
      }
    })
  )
}

export async function appsEnFond() {
  const liste = await processusActuels()
  const auto = new Set<string>(reglages().appsFondAFermer ?? [])
  return APPS.map((a) => {
    const p = liste.filter((x) => a.processus.some((n) => n.toLowerCase() === String(x.Name).toLowerCase()))
    return {
      id: a.id,
      nom: a.nom,
      ouvert: p.length > 0,
      // aucune fenêtre visible : elle tourne seulement en arrière-plan
      arrierePlan: p.length > 0 && p.every((x) => !x.MainWindowHandle),
      memoireMo: Math.round(p.reduce((s, x) => s + (x.WorkingSet64 || 0), 0) / 1024 / 1024),
      auto: auto.has(a.id)
    }
  }).filter((a) => a.ouvert || a.auto)
}

function fermer(id: string): Promise<void> {
  const a = APPS.find((x) => x.id === id)
  if (!a) return Promise.resolve()
  const args = a.processus.flatMap((n) => ['/IM', `${n}.exe`])
  return new Promise((ok) =>
    // d'abord poliment, puis de force si l'appli n'a pas de fenêtre pour recevoir la demande
    execFile('taskkill', [...args, '/T'], { windowsHide: true }, () =>
      setTimeout(() => execFile('taskkill', [...args, '/T', '/F'], { windowsHide: true }, () => ok()), 2500)
    )
  )
}

modules.push({
  nom: 'appsFond',
  demarrer({ kiosque }) {
    gerer('appsfond:liste', () => appsEnFond())
    gerer('appsfond:fermer', (id: string) => fermer(id))
    gerer('appsfond:auto', (id: string, actif: boolean) => {
      const l = new Set<string>(reglages().appsFondAFermer ?? [])
      actif ? l.add(id) : l.delete(id)
      modifierReglages({ appsFondAFermer: [...l] })
      return [...l]
    })
    gerer('appsfond:demarrage-windows', () => shell.openExternal('ms-settings:startupapps'))
    // Au démarrage de WorkOS : on ferme celles que tu as choisies, si elles tournent seulement en arrière-plan
    if (kiosque || process.env.WORKOS_CAPTURE || !app.isPackaged) return
    const choisies: string[] = reglages().appsFondAFermer ?? []
    if (!choisies.length) return
    setTimeout(async () => {
      for (const a of await appsEnFond()) if (a.auto && a.ouvert) await fermer(a.id)
    }, 20_000)
  }
})
