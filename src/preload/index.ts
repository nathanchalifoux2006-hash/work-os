// Pont sécurisé entre l'interface et Electron : l'interface n'a accès qu'à ces fonctions.

import { contextBridge, ipcRenderer, webUtils } from 'electron'

async function appeler(canal: string, ...args: any[]) {
  const r = await ipcRenderer.invoke(canal, ...args)
  if (!r?.ok) throw new Error(r?.erreur ?? 'Erreur inconnue')
  return r.v
}

contextBridge.exposeInMainWorld('workos', {
  appeler,
  ecouter(canal: string, f: (d: any) => void) {
    const g = (_e: unknown, d: any) => f(d)
    ipcRenderer.on(canal, g)
    return () => ipcRenderer.removeListener(canal, g)
  },
  glisserFichier(chemin: string) {
    ipcRenderer.send('fichiers:glisser', chemin)
  },
  cheminFichier(f: File) {
    return webUtils.getPathForFile(f)
  },
  preloadWebview: __dirname.replace(/\\/g, '/') + '/webview.js'
})
