// Script injecté dans les pages du navigateur intégré (YouTube surtout).
// Il lit les métadonnées des vidéos et masque les distractions. Rempli en phase 4.

import { ipcRenderer } from 'electron'

window.addEventListener('DOMContentLoaded', () => {
  ipcRenderer.sendToHost('page-prete', location.href)
})
