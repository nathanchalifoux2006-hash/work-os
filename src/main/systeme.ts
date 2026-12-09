// Centre de contrôle : ce que Windows met dans sa barre des tâches et qui disparaît quand WorkOS remplace le bureau
// (volume, réseau, batterie côté interface, alimentation).

import { execFile, spawn } from 'child_process'
import { net, shell } from 'electron'
import { cpus, freemem, totalmem, uptime } from 'os'
import { statfsSync } from 'fs'
import { join } from 'path'
import { gerer } from './ipc'
import { modules } from './modules'
import { definirMuet, definirVolume, lireVolume, processus, radios, definirRadio, luminosite, definirLuminosite, themeSombreWindows, definirThemeSombreWindows } from './helper'
import { kiosqueActif } from './kiosque'

interface Reseau {
  type: 'ethernet' | 'wifi' | 'aucun'
  nom: string
  signal?: number
  internet: boolean
}

let reseau: Reseau = { type: 'aucun', nom: '', internet: false }

function lireReseau() {
  const script =
    "$p = Get-NetConnectionProfile -ErrorAction SilentlyContinue | Select-Object -First 1; $w = (netsh wlan show interfaces 2>$null | Out-String); " +
    "$ssid = if ($w -match '(?m)^\\s+SSID\\s+:\\s(.+)$') { $Matches[1].Trim() } else { '' }; $sig = if ($w -match '(?m)^\\s+Sign\\w*\\s+:\\s(\\d+)') { [int]$Matches[1] } else { $null }; " +
    "@{ alias = \"$($p.InterfaceAlias)\"; nom = \"$($p.Name)\"; internet = \"$($p.IPv4Connectivity)\"; ssid = $ssid; signal = $sig } | ConvertTo-Json -Compress"
  execFile('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', script], { windowsHide: true, timeout: 15000, encoding: 'utf8' }, (_e, out) => {
    try {
      const j = JSON.parse(String(out).trim())
      const wifi = !!j.ssid || /wi-?fi|wlan|sans fil/i.test(j.alias)
      reseau = { type: j.alias ? (wifi ? 'wifi' : 'ethernet') : 'aucun', nom: j.ssid || j.nom || j.alias || '', signal: j.signal ?? undefined, internet: j.internet === 'Internet' || net.isOnline() }
    } catch {
      reseau = { ...reseau, internet: net.isOnline() }
    }
  })
}

modules.push({
  nom: 'systeme',
  demarrer() {
    lireReseau()
    setInterval(lireReseau, 30_000)
    gerer('systeme:etat', async () => ({ reseau, son: (await lireVolume()) ?? { volume: 0, muet: false } }))
    gerer('systeme:volume', (v: number) => definirVolume(v))
    // Moniteur du PC : applis qui consomment le plus, et infos de la machine
    gerer('moniteur:processus', () => processus())
    gerer('moniteur:machine', () => {
      let disque: { libre: number; total: number } | null = null
      try {
        const s = statfsSync('C:/')
        disque = { libre: s.bavail * s.bsize, total: s.blocks * s.bsize }
      } catch {
        /* ignore */
      }
      return { processeur: cpus()[0]?.model?.trim(), coeurs: cpus().length, ramTotale: totalmem(), ramLibre: freemem(), disque, demarreDepuis: uptime() }
    })
    // Widget « Ressources » de la barre : processeur (moyenne depuis la dernière mesure) et mémoire
    let avant = cpus().map((c) => c.times)
    gerer('systeme:ressources', () => {
      const maintenant = cpus().map((c) => c.times)
      let occupe = 0
      let total = 0
      maintenant.forEach((t, i) => {
        const a = avant[i] ?? t
        const tot = t.user + t.nice + t.sys + t.idle + t.irq - (a.user + a.nice + a.sys + a.idle + a.irq)
        occupe += tot - (t.idle - a.idle)
        total += tot
      })
      avant = maintenant
      return { cpu: total ? Math.round((occupe / total) * 100) : 0, ram: Math.round((1 - freemem() / totalmem()) * 100) }
    })
    gerer('systeme:muet', (m: boolean) => definirMuet(m))
    gerer('systeme:reseau-parametres', () => shell.openExternal('ms-settings:network'))
    // Commandes rapides (comme le centre de contrôle de l'iPhone) : Bluetooth, Wi-Fi, mode avion, luminosité, thème
    gerer('systeme:rapides', async () => {
      const [r, l, t] = await Promise.all([radios(), luminosite().catch(() => null), themeSombreWindows().catch(() => null)])
      return { radios: r, luminosite: typeof l === 'number' ? l : null, themeSombre: t === true }
    })
    gerer('systeme:radio', (type: string, actif: boolean) => definirRadio(/^(WiFi|Bluetooth|MobileBroadband|\*)$/.test(type) ? type : 'Bluetooth', !!actif))
    gerer('systeme:luminosite', (v: number) => definirLuminosite(Number(v) || 0))
    gerer('systeme:theme-sombre', (s: boolean) => definirThemeSombreWindows(!!s))
    // Ouvre un outil ou une page des Paramètres de Windows (capture d'écran, projection, Bluetooth…)
    gerer('systeme:ouvrir', (quoi: string) => {
      if (quoi === 'capture') return shell.openExternal('ms-screenclip:')
      if (quoi === 'projeter') return void spawn(join(process.env.SystemRoot ?? 'C:/Windows', 'System32', 'DisplaySwitch.exe'), [], { detached: true, stdio: 'ignore' }).unref()
      if (quoi === 'clavier') return void spawn('osk.exe', [], { detached: true, stdio: 'ignore', shell: true }).unref()
      if (/^ms-settings:[a-z0-9-]*$/i.test(quoi)) return shell.openExternal(quoi)
      throw new Error('Inconnu')
    })
    gerer('systeme:alimentation', (action: 'verrouiller' | 'veille' | 'redemarrer' | 'eteindre' | 'deconnexion') => {
      const cmd: Record<string, [string, string[]]> = {
        verrouiller: ['rundll32.exe', ['user32.dll,LockWorkStation']],
        veille: ['rundll32.exe', ['powrprof.dll,SetSuspendState', '0,1,0']],
        redemarrer: ['shutdown.exe', ['/r', '/t', '0']],
        eteindre: ['shutdown.exe', ['/s', '/t', '0']],
        deconnexion: ['shutdown.exe', ['/l']]
      }
      const c = cmd[action]
      if (!c) throw new Error('Action inconnue')
      void kiosqueActif
      spawn(c[0], c[1], { detached: true, stdio: 'ignore', windowsHide: true }).unref()
      return true
    })
  }
})
